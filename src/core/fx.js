/* Visual effects shared by every game:
   - PBR lighting: a sky environment map (PMREM) so standard/physical materials pick up sky reflections
   - Post-processing: HDR render with MSAA, bloom, volumetric light shafts (god rays), vignette and grain
   - Planar reflections: a mirror overlay for floors, water and glass
   - Particle simulation: embers, dust motes, fireflies, snow, ash, mist and spark bursts with gravity and bounce
   - Procedural terrain: fBm + ridged noise heightfields with slope/height colouring
   - High-poly models: Loop subdivision with smooth normals, and noise-sculpted rock geometry
   Quality (Low / High / Ultra) comes from quality.js. */
const FX = (() => {
  const Q = () => Quality.P;
  const V3 = THREE.Vector3;

  /* ---------------- noise ---------------- */
  // 3D gradient noise (Perlin-style) with a seeded permutation table
  function makeNoise(seed = 1) {
    const p = new Uint8Array(512); const perm = [...Array(256).keys()];
    let s = seed * 9301 + 49297; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
    for (let i = 0; i < 512; i++) p[i] = perm[i & 255];
    const fade = t => t * t * t * (t * (t * 6 - 15) + 10), lerp = (a, b, t) => a + (b - a) * t;
    const grad = (h, x, y, z) => { const u = (h & 15) < 8 ? x : y, v = (h & 15) < 4 ? y : ((h & 15) === 12 || (h & 15) === 14) ? x : z; return ((h & 1) ? -u : u) + ((h & 2) ? -v : v); };
    function n3(x, y, z = 0) {
      const X = Math.floor(x) & 255, Y = Math.floor(y) & 255, Z = Math.floor(z) & 255; x -= Math.floor(x); y -= Math.floor(y); z -= Math.floor(z);
      const u = fade(x), v = fade(y), w = fade(z), A = p[X] + Y, AA = p[A] + Z, AB = p[A + 1] + Z, B = p[X + 1] + Y, BA = p[B] + Z, BB = p[B + 1] + Z;
      return lerp(lerp(lerp(grad(p[AA], x, y, z), grad(p[BA], x - 1, y, z), u), lerp(grad(p[AB], x, y - 1, z), grad(p[BB], x - 1, y - 1, z), u), v),
        lerp(lerp(grad(p[AA + 1], x, y, z - 1), grad(p[BA + 1], x - 1, y, z - 1), u), lerp(grad(p[AB + 1], x, y - 1, z - 1), grad(p[BB + 1], x - 1, y - 1, z - 1), u), v), w);
    }
    const fbm = (x, y, z = 0, oct = 5) => { let a = 0.5, f = 1, s2 = 0; for (let i = 0; i < oct; i++) { s2 += a * n3(x * f, y * f, z * f); f *= 2.02; a *= 0.5; } return s2; };
    const ridged = (x, y, z = 0, oct = 5) => { let a = 0.5, f = 1, s2 = 0, w = 1; for (let i = 0; i < oct; i++) { let n = 1 - Math.abs(n3(x * f, y * f, z * f)); n *= n * w; w = Math.min(1, n * 2); s2 += n * a; f *= 2.1; a *= 0.5; } return s2; };
    return { n3, fbm, ridged };
  }
  const noise = makeNoise(7);

  /* ---------------- PBR environment ---------------- */
  // Renders a sky dome (gradient + sun glow) into a prefiltered environment map, so materials reflect the sky.
  const envCache = new Map();
  function environment(renderer, scene, o = {}) {
    if (!renderer) return null;
    const stops = (o.stops || ['#7fb4ff', '#ffe0b0', '#6a5a50']).slice(0, 3); while (stops.length < 3) stops.push(stops[stops.length - 1]);
    const sunDir = (o.sunDir ? new V3().copy(o.sunDir) : new V3(-0.4, 0.7, 0.6)).normalize();
    const key = stops.join() + sunDir.toArray().map(v => v.toFixed(2)).join() + (o.sunColor || '');
    let tex = envCache.get(key);
    if (!tex) {
      const sc = new THREE.Scene();
      const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
        uniforms: { top: { value: new THREE.Color(stops[0]) }, mid: { value: new THREE.Color(stops[1]) }, bot: { value: new THREE.Color(stops[2]) }, sun: { value: sunDir }, sunCol: { value: new THREE.Color(o.sunColor || '#fff2dc') } },
        vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform vec3 top, mid, bot, sun, sunCol; varying vec3 vDir;
          void main(){ float y = vDir.y; vec3 c = y > 0.0 ? mix(mid, top, pow(y, 0.6)) : mix(mid, bot, pow(-y, 0.5));
            float s = max(dot(normalize(vDir), sun), 0.0); c += sunCol * (pow(s, 600.0) * 30.0 + pow(s, 12.0) * 0.6);
            gl_FragColor = vec4(c, 1.0); }` });
      sc.add(new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), mat));
      const pm = new THREE.PMREMGenerator(renderer); tex = pm.fromScene(sc, 0.02).texture; pm.dispose(); mat.dispose();
      envCache.set(key, tex); if (envCache.size > 12) { const k = envCache.keys().next().value; envCache.get(k).dispose(); envCache.delete(k); }
    }
    scene.environment = tex;
    if (o.intensity != null) scene.traverse(m => { if (m.material && m.material.isMeshStandardMaterial) m.material.envMapIntensity = o.intensity; });
    return tex;
  }

  /* ---------------- detail textures (PBR micro surface) ---------------- */
  let detailTex = null;
  function detailNormal() {
    if (detailTex) return detailTex;
    const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), img = x.createImageData(S, S), n = makeNoise(3);
    const h = (i, j) => n.fbm(i / S * 8, j / S * 8, 0.5, 4) + n.n3(i / S * 40, j / S * 40, 2) * 0.12;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const dx = h(i + 1, j) - h(i - 1, j), dy = h(i, j + 1) - h(i, j - 1), v = new V3(-dx * 6, -dy * 6, 1).normalize(), k = (j * S + i) * 4;
      img.data[k] = (v.x * 0.5 + 0.5) * 255; img.data[k + 1] = (v.y * 0.5 + 0.5) * 255; img.data[k + 2] = (v.z * 0.5 + 0.5) * 255; img.data[k + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    detailTex = new THREE.CanvasTexture(c); detailTex.wrapS = detailTex.wrapT = THREE.RepeatWrapping; detailTex.repeat.set(3, 3); detailTex.colorSpace = THREE.NoColorSpace; detailTex.anisotropy = 4;
    return detailTex;
  }

  /* ---------------- high-poly geometry ---------------- */
  // Loop subdivision: 4x the triangles, smoothed positions, normals averaged across UV seams.
  function subdivide(geo, levels = 1) {
    for (let l = 0; l < levels; l++) geo = loop(geo);
    return geo;
  }
  function loop(src) {
    const g = src.index ? src : THREE.BufferGeometryUtils ? src : src; if (!g.index) return src;
    const P = g.attributes.position, I = g.index.array, NV = P.count, UV = g.attributes.uv;
    // weld duplicates (seams) so smoothing sees one surface
    const weld = new Int32Array(NV), keyMap = new Map(); let nw = 0; const wpos = [];
    for (let i = 0; i < NV; i++) { const k = Math.round(P.getX(i) * 1e4) + ',' + Math.round(P.getY(i) * 1e4) + ',' + Math.round(P.getZ(i) * 1e4);
      let w = keyMap.get(k); if (w === undefined) { w = nw++; keyMap.set(k, w); wpos.push(new V3(P.getX(i), P.getY(i), P.getZ(i))); } weld[i] = w; }
    // welded edges: faces count and opposite vertices
    const ek = (a, b) => a < b ? a * nw + b : b * nw + a, wedges = new Map();
    const T = I.length / 3;
    for (let t = 0; t < T; t++) for (let e = 0; e < 3; e++) {
      const a = weld[I[t * 3 + e]], b = weld[I[t * 3 + (e + 1) % 3]], c = weld[I[t * 3 + (e + 2) % 3]]; if (a === b) continue;
      const k = ek(a, b); let E = wedges.get(k); if (!E) wedges.set(k, E = { a, b, opp: [] }); E.opp.push(c);
    }
    // new positions of original (welded) vertices
    const nbr = Array.from({ length: nw }, () => new Set()), bnd = Array.from({ length: nw }, () => []);
    for (const E of wedges.values()) { nbr[E.a].add(E.b); nbr[E.b].add(E.a); if (E.opp.length !== 2) { bnd[E.a].push(E.b); bnd[E.b].push(E.a); } }
    const newW = wpos.map((v, i) => {
      if (bnd[i].length >= 2) { const a = wpos[bnd[i][0]], b = wpos[bnd[i][1]]; return v.clone().multiplyScalar(0.75).addScaledVector(a, 0.125).addScaledVector(b, 0.125); }
      const n = nbr[i].size; if (n < 3) return v.clone();
      const beta = n === 3 ? 3 / 16 : 3 / (8 * n), s = new V3(); nbr[i].forEach(j => s.add(wpos[j]));
      return v.clone().multiplyScalar(1 - n * beta).addScaledVector(s, beta);
    });
    // build output: original verts + one per (unwelded) edge
    const pos = [], uv = [], wOf = []; const push = (p, u, w) => { pos.push(p.x, p.y, p.z); if (UV) uv.push(u[0], u[1]); wOf.push(w); return wOf.length - 1; };
    for (let i = 0; i < NV; i++) push(newW[weld[i]], UV ? [UV.getX(i), UV.getY(i)] : null, weld[i]);
    const emid = new Map(), out = [];
    const mid = (i, j) => {
      const k = i < j ? i * NV + j : j * NV + i; let m = emid.get(k); if (m !== undefined) return m;
      const a = weld[i], b = weld[j], E = wedges.get(ek(a, b)); let p;
      if (E && E.opp.length === 2) p = wpos[a].clone().add(wpos[b]).multiplyScalar(0.375).addScaledVector(wpos[E.opp[0]], 0.125).addScaledVector(wpos[E.opp[1]], 0.125);
      else p = wpos[a].clone().add(wpos[b]).multiplyScalar(0.5);
      const u = UV ? [(UV.getX(i) + UV.getX(j)) / 2, (UV.getY(i) + UV.getY(j)) / 2] : null;
      // edge points share a weld id with their twin across a seam
      let w = edgeWeld.get(ek(a, b)); if (w === undefined) { w = nw + edgeWeld.size; edgeWeld.set(ek(a, b), w); }
      m = push(p, u, w); emid.set(k, m); return m;
    };
    const edgeWeld = new Map();
    for (let t = 0; t < T; t++) {
      const a = I[t * 3], b = I[t * 3 + 1], c = I[t * 3 + 2]; if (weld[a] === weld[b] || weld[b] === weld[c] || weld[a] === weld[c]) continue;
      const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);
      out.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
    }
    // smooth normals per welded vertex (so seams don't show)
    const nW = nw + edgeWeld.size, acc = new Float32Array(nW * 3), tmp = new V3(), A = new V3(), B = new V3(), C = new V3();
    for (let t = 0; t < out.length; t += 3) {
      A.fromArray(pos, out[t] * 3); B.fromArray(pos, out[t + 1] * 3); C.fromArray(pos, out[t + 2] * 3);
      tmp.subVectors(C, B).cross(A.clone().sub(B));
      for (let k = 0; k < 3; k++) { const w = wOf[out[t + k]]; acc[w * 3] += tmp.x; acc[w * 3 + 1] += tmp.y; acc[w * 3 + 2] += tmp.z; }
    }
    const nor = new Float32Array(pos.length);
    for (let i = 0; i < wOf.length; i++) { const w = wOf[i]; tmp.set(acc[w * 3], acc[w * 3 + 1], acc[w * 3 + 2]).normalize(); nor[i * 3] = tmp.x; nor[i * 3 + 1] = tmp.y; nor[i * 3 + 2] = tmp.z; }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    if (UV) geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(out.length > 65535 ? new THREE.Uint32BufferAttribute(out, 1) : new THREE.Uint16BufferAttribute(out, 1));
    return geo;
  }
  // Noise-sculpted rock: a fine icosphere pushed in and out by fBm, for boulders and pebbles
  function rockGeometry(detail = 4, seed = 1, rough = 0.28) {
    const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, n = makeNoise(seed), v = new V3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize();
      const d = 1 + n.fbm(v.x * 1.6 + seed, v.y * 1.6, v.z * 1.6, 4) * rough * 1.6 + n.ridged(v.x * 3, v.y * 3, v.z * 3 + seed, 3) * rough * 0.35 - rough * 0.15;
      v.multiplyScalar(d); p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); return g;
  }

  /* ---------------- procedural terrain ---------------- */
  // o: w, d (size), seg, height, scale, ridge (0..1), seed, colors {low, mid, high, peak, cliff}, flat(x,z)->0..1 multiplier, water level
  function terrain(o = {}) {
    const w = o.w || 200, d = o.d || 120, seg = Math.round((o.seg || 1) * Q().terrain), segD = Math.max(8, Math.round(seg * d / w));
    const geo = new THREE.PlaneGeometry(w, d, seg, segD); geo.rotateX(-Math.PI / 2);
    const n = makeNoise(o.seed || 1), p = geo.attributes.position, H = o.height ?? 20, sc = o.scale ?? 0.02, ridge = o.ridge ?? 0.5;
    const C = Object.assign({ low: '#5a7a3a', mid: '#7a8a4a', high: '#8a7a6a', peak: '#f4f4f8', cliff: '#6a5a4e' }, o.colors || {});
    const cl = {}; for (const k in C) cl[k] = new THREE.Color(C[k]);
    const hs = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      let h = (n.fbm(x * sc, z * sc, 0.3, 6) * (1 - ridge) * 1.4 + n.ridged(x * sc * 0.8, z * sc * 0.8, 1.7, 6) * ridge) * H;
      if (o.flat) h *= o.flat(x, z);
      if (o.base != null) h += o.base;
      hs[i] = h; p.setY(i, h);
    }
    geo.computeVertexNormals();
    const nor = geo.attributes.normal, col = new Float32Array(p.count * 3), c = new THREE.Color(), hmin = o.colorMin ?? 0, hmax = o.colorMax ?? H;
    for (let i = 0; i < p.count; i++) {
      const t = Math.min(1, Math.max(0, (hs[i] - hmin) / (hmax - hmin))), slope = 1 - nor.getY(i), jitter = n.n3(p.getX(i) * 0.3, p.getZ(i) * 0.3, 5) * 0.08;
      if (t < 0.35) c.copy(cl.low).lerp(cl.mid, t / 0.35); else if (t < 0.7) c.copy(cl.mid).lerp(cl.high, (t - 0.35) / 0.35); else c.copy(cl.high).lerp(cl.peak, Math.min(1, (t - 0.7) / 0.2));
      c.lerp(cl.cliff, Math.min(1, Math.max(0, (slope - 0.25) * 2.2)));
      c.offsetHSL(0, 0, jitter); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: o.roughness ?? 0.92, metalness: 0, flatShading: !!o.faceted, fog: o.fog ?? true, envMapIntensity: 0.6 });
    if (Q().detail) { mat.normalMap = detailNormal(); mat.normalScale.set(0.6, 0.6); }
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.castShadow = false; m.name = 'terrain';
    return m;
  }

  // Landscape behind a board game played on the XY plane (camera looking down -z): the terrain's height points at the
  // camera, flattened into a basin under the board so the board seems to float over a valley.
  function backdrop(scene, o = {}) {
    const w = o.w || 80, h = o.h || 60, hw = (o.holeW || 10) / 2 + 1, hh = (o.holeH || 10) / 2 + 1, cx = o.cx || 0, cy = o.cy || 0;
    const m = terrain(Object.assign({ w, d: h, height: 8, scale: 0.05, ridge: 0.55, seg: 0.8 }, o, {
      flat: (x, z) => { const dx = Math.max(0, Math.abs(x) - hw), dz = Math.max(0, Math.abs(z) - hh), d = Math.hypot(dx, dz); return Math.min(1, d / (o.rim || 8)) * (o.lift ?? 1); } }));
    m.rotation.x = Math.PI / 2; m.position.set(cx, cy, o.z ?? -6); scene.add(m); return m;
  }
  // Endless terrain for runners: three tiles (the middle one mirrored so edges always match) that wrap as you move.
  // axis 'x' (side-scrollers, scroll toward -x) or 'z' (lane runners, scroll toward +z).
  function scrollTerrain(parent, o = {}) {
    const W = o.tile || 160, axis = o.axis || 'x', g = new THREE.Group(); parent.add(g);
    const base = terrain(Object.assign({ w: axis === 'x' ? W : (o.d || 80), d: axis === 'x' ? (o.d || 80) : W }, o));
    const tiles = [base, base.clone(), base.clone()]; tiles[1].scale[axis] = -1;
    tiles.forEach(t => g.add(t)); g.position.set(...(o.pos || [0, 0, 0]));
    const sign = axis === 'x' ? 1 : -1;
    const api = { group: g, mesh: base,
      // offset = distance travelled; tile j sits at j*W - offset, every odd tile mirrored
      set(offset) { const jc = Math.round(offset / W);
        tiles.forEach((t, i) => { const j = jc + i - 1; t.position[axis] = sign * (j * W - offset); t.scale[axis] = (j & 1) ? -1 : 1; }); } };
    api.set(0); return api;
  }
  // A bright sun glow in the sky that the light shafts stream from
  function sun(parent, pos, color = '#fff0c8', size = 40) {
    const m = new THREE.SpriteMaterial({ map: TK.glowTex, color: new THREE.Color(color).multiplyScalar(2.2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const s = new THREE.Sprite(m); s.scale.set(size, size, 1); s.position.set(...pos); parent.add(s);
    const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: TK.glowTex, color: new THREE.Color(color).multiplyScalar(5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    core.scale.set(0.3, 0.3, 1); s.add(core); return s;
  }

  /* ---------------- planar reflection ---------------- */
  // A transparent mirror laid over an existing floor (a plane facing local +z). The floor keeps its own lit material;
  // this adds what the floor reflects, stronger at grazing angles. strength 0..1, blur 0..1, tint colour.
  function mirror(w, h, o = {}) {
    if (!Q().reflect) return new THREE.Group();
    const rt = new THREE.WebGLRenderTarget(64, 64, { type: THREE.HalfFloatType });
    const textureMatrix = new THREE.Matrix4(), cam = new THREE.PerspectiveCamera();
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false,
      uniforms: { tR: { value: rt.texture }, tm: { value: textureMatrix }, strength: { value: o.strength ?? 0.45 }, blur: { value: (o.blur ?? 0.3) * 0.006 }, tint: { value: new THREE.Color(o.tint || '#ffffff') }, base: { value: o.base ?? 0.1 }, mask: { value: o.mask || null }, useMask: { value: !!o.mask } },
      vertexShader: `uniform mat4 tm; varying vec4 vR; varying vec3 vW; varying vec3 vN; varying vec2 vUv;
        void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vR = tm * vec4(position, 1.0); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform sampler2D tR; uniform sampler2D mask; uniform bool useMask; uniform float strength, blur, base; uniform vec3 tint; varying vec4 vR; varying vec3 vW; varying vec3 vN; varying vec2 vUv;
        void main(){ vec2 uv = vR.xy / vR.w; vec3 c = texture2D(tR, uv).rgb * 0.4;
          c += texture2D(tR, uv + vec2(blur, 0.0)).rgb * 0.15 + texture2D(tR, uv - vec2(blur, 0.0)).rgb * 0.15 + texture2D(tR, uv + vec2(0.0, blur)).rgb * 0.15 + texture2D(tR, uv - vec2(0.0, blur)).rgb * 0.15;
          vec3 V = normalize(cameraPosition - vW); float f = base + (1.0 - base) * pow(1.0 - abs(dot(V, vN)), 4.0);
          float a = clamp(strength * f, 0.0, 1.0); if (useMask) a *= texture2D(mask, vUv).r;
          gl_FragColor = vec4(c * tint, a); }` });
    const mesh = new THREE.Mesh(geo, mat); mesh.renderOrder = 2; mesh.name = 'mirror';
    const rp = new V3(), cp = new V3(), rot = new THREE.Matrix4(), nrm = new V3(), view = new V3(), look = new V3(), tgt = new V3(), plane = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4(), sz = new THREE.Vector2();
    mesh.onBeforeRender = (renderer, scene, camera) => {
      if (camera.userData.isMirrorCam) return;
      rp.setFromMatrixPosition(mesh.matrixWorld); cp.setFromMatrixPosition(camera.matrixWorld);
      rot.extractRotation(mesh.matrixWorld); nrm.set(0, 0, 1).applyMatrix4(rot);
      view.subVectors(rp, cp); if (view.dot(nrm) > 0) return;
      view.reflect(nrm).negate().add(rp);
      rot.extractRotation(camera.matrixWorld); look.set(0, 0, -1).applyMatrix4(rot).add(cp);
      tgt.subVectors(rp, look).reflect(nrm).negate().add(rp);
      cam.position.copy(view); cam.up.set(0, 1, 0).applyMatrix4(rot).reflect(nrm); cam.lookAt(tgt);
      cam.far = camera.far; cam.near = camera.near; cam.updateMatrixWorld(); cam.projectionMatrix.copy(camera.projectionMatrix); cam.userData.isMirrorCam = true;
      textureMatrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse).multiply(mesh.matrixWorld);
      plane.setFromNormalAndCoplanarPoint(nrm, rp).applyMatrix4(cam.matrixWorldInverse);
      clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
      const pe = cam.projectionMatrix.elements;
      q.x = (Math.sign(clip.x) + pe[8]) / pe[0]; q.y = (Math.sign(clip.y) + pe[9]) / pe[5]; q.z = -1; q.w = (1 + pe[10]) / pe[14];
      clip.multiplyScalar(2 / clip.dot(q)); pe[2] = clip.x; pe[6] = clip.y; pe[10] = clip.z + 1 - 0.003; pe[14] = clip.w;
      renderer.getDrawingBufferSize(sz); const k = Q().reflect, W = Math.max(64, Math.round(sz.x * k)), Hh = Math.max(64, Math.round(sz.y * k));
      if (rt.width !== W || rt.height !== Hh) rt.setSize(W, Hh);
      const cur = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate; mesh.visible = false; renderer.shadowMap.autoUpdate = false;
      shaftMeshes.forEach(m => { m.userData.v = m.visible; m.visible = false; }); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); shaftMeshes.forEach(m => m.visible = m.userData.v);
      renderer.shadowMap.autoUpdate = auto; renderer.setRenderTarget(cur); mesh.visible = true;
    };
    return mesh;
  }

  /* ---------------- particles ---------------- */
  const PRESETS = {
    embers:    { rate: 30, life: [2.5, 5], size: [0.06, 0.16], color: ['#ffd27a', '#ff5a1f', '#7a1a0a'], blend: 'add', vel: [[-0.3, 0.6, -0.2], [0.3, 1.6, 0.2]], grav: 0.25, drag: 0.4, turb: 1.2, flicker: 8, glow: 2.2 },
    dust:      { rate: 18, life: [5, 9], size: [0.03, 0.08], color: ['#fff2d0', '#fff2d0', '#fff2d0'], blend: 'add', vel: [[-0.08, -0.03, -0.05], [0.08, 0.08, 0.05]], grav: 0, drag: 0.2, turb: 0.25, alpha: 0.45, glow: 1 },
    fireflies: { rate: 6, life: [4, 8], size: [0.07, 0.12], color: ['#e8ff7a', '#b8ff5a', '#6aff8a'], blend: 'add', vel: [[-0.3, -0.1, -0.3], [0.3, 0.2, 0.3]], grav: 0, drag: 0.6, turb: 1.6, flicker: 3, glow: 2.5 },
    snow:      { rate: 60, life: [6, 10], size: [0.05, 0.12], color: ['#ffffff', '#f4f8ff', '#eaf2ff'], blend: 'normal', vel: [[-0.3, -1.0, -0.2], [0.3, -0.5, 0.2]], grav: 0, drag: 0.1, turb: 0.8, alpha: 0.9 },
    ash:       { rate: 30, life: [5, 9], size: [0.04, 0.09], color: ['#8a8070', '#5a5048', '#3a3430'], blend: 'normal', vel: [[-0.4, -0.5, -0.2], [0.2, -0.15, 0.2]], grav: 0, drag: 0.1, turb: 0.9, alpha: 0.7 },
    mist:      { rate: 2.5, life: [8, 14], size: [3, 6], color: ['#ffffff', '#ffffff', '#ffffff'], blend: 'normal', vel: [[-0.15, 0, -0.05], [0.15, 0.03, 0.05]], grav: 0, drag: 0, turb: 0.05, alpha: 0.07, soft: true },
    sparks:    { rate: 0, life: [0.35, 0.9], size: [0.04, 0.1], color: ['#ffffff', '#ffd27a', '#ff7a1f'], blend: 'add', vel: [[-4, 1, -2], [4, 6, 2]], grav: -14, drag: 0.6, bounce: 0.45, glow: 3 },
    bubbles:   { rate: 10, life: [3, 6], size: [0.05, 0.14], color: ['#d8f4ff', '#a8e4ff', '#88d4ff'], blend: 'add', vel: [[-0.05, 0.4, -0.05], [0.05, 0.9, 0.05]], grav: 0.2, drag: 0.5, turb: 0.6, alpha: 0.6 },
  };
  const systems = new Set();
  const PVS = `attribute float aSize; attribute vec4 aCol; varying vec4 vCol; uniform float scale;
    void main(){ vCol = aCol; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aSize * scale / max(0.1, -mv.z); gl_Position = projectionMatrix * mv; }`;
  const PFS = `varying vec4 vCol; uniform bool soft; void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d) * 2.0; if (r > 1.0) discard;
    float a = soft ? pow(max(1.0 - r, 0.0), 2.2) : smoothstep(1.0, 0.0, r) * (0.55 + 0.45 * smoothstep(0.6, 0.0, r)); gl_FragColor = vec4(vCol.rgb, vCol.a * a); }`;
  // particles(parent, { preset, box: [cx, cy, cz, w, h, d], count, ground, wind:[x,y,z], ...preset overrides })
  function particles(parent, o = {}) {
    const P = (() => { const r = Object.assign({}, PRESETS[o.preset || 'dust']); for (const k in o) if (o[k] !== undefined) r[k] = o[k]; return r; })(), N = Math.max(8, Math.round((o.count || 200) * Q().particles));
    const pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), life = new Float32Array(N), max = new Float32Array(N), size0 = new Float32Array(N), sizes = new Float32Array(N), cols = new Float32Array(N * 4), seed = new Float32Array(N);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('aCol', new THREE.BufferAttribute(cols, 4).setUsage(THREE.DynamicDrawUsage));
    const mat = new THREE.ShaderMaterial({ vertexShader: PVS, fragmentShader: PFS, transparent: true, depthWrite: false, uniforms: { scale: { value: 600 }, soft: { value: !!P.soft } },
      blending: P.blend === 'add' ? THREE.AdditiveBlending : THREE.NormalBlending });
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 3; parent.add(pts);
    const C = P.color.map(c => new THREE.Color(c)), tmpC = new THREE.Color(), box = P.box || [0, 2, 0, 10, 4, 6], rnd = (a, b) => a + Math.random() * (b - a);
    let alive = 0, acc = 0, t = 0;
    const spawn = (i, at, v, spread) => {
      if (at) { pos[i * 3] = at.x + rnd(-spread, spread); pos[i * 3 + 1] = at.y + rnd(-spread, spread); pos[i * 3 + 2] = at.z + rnd(-spread, spread); }
      else { pos[i * 3] = box[0] + rnd(-0.5, 0.5) * box[3]; pos[i * 3 + 1] = box[1] + rnd(-0.5, 0.5) * box[4]; pos[i * 3 + 2] = box[2] + rnd(-0.5, 0.5) * box[5]; }
      const vv = v || P.vel, yz = P.up === 'z' && !v; vel[i * 3] = rnd(vv[0][0], vv[1][0]); vel[i * 3 + (yz ? 2 : 1)] = rnd(vv[0][1], vv[1][1]); vel[i * 3 + (yz ? 1 : 2)] = rnd(vv[0][2], vv[1][2]);
      max[i] = rnd(P.life[0], P.life[1]); life[i] = max[i]; size0[i] = rnd(P.size[0], P.size[1]); seed[i] = Math.random() * 100;
    };
    const free = () => { for (let i = 0; i < N; i++) if (life[i] <= 0) return i; return -1; };
    // pre-warm ambient systems so they don't start empty
    if (P.rate > 0 && o.prewarm !== false) for (let i = 0; i < N; i++) { spawn(i); life[i] = Math.random() * max[i]; }
    const sys = {
      points: pts, opts: P,
      burst(at, n = 20, opt = {}) { for (let k = 0; k < n; k++) { const i = free(); if (i < 0) break; spawn(i, at, opt.vel, opt.spread ?? 0.1); if (opt.color) { /* per-burst tint */ seed[i] = -1 - k; } } if (opt.color) sys._tint = new THREE.Color(opt.color); },
      update(dt) {
        if (!pts.parent) return; dt = Math.min(dt, 0.05); t += dt;
        if (P.rate > 0) { acc += P.rate * dt * Q().particles * (o.count ? o.count / 200 : 1); while (acc >= 1) { acc -= 1; const i = free(); if (i < 0) { acc = 0; break; } spawn(i); } }
        const g = P.grav || 0, drag = Math.exp(-(P.drag || 0) * dt), turb = P.turb || 0, wind = P.wind || [0, 0, 0], gy = P.ground, up = P.up === 'z' ? 2 : 1;
        for (let i = 0; i < N; i++) {
          if (life[i] <= 0) { sizes[i] = 0; cols[i * 4 + 3] = 0; continue; }
          life[i] -= dt; const k = 1 - life[i] / max[i], s = seed[i];
          if (turb) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
            vel[i * 3] += noise.n3(x * 0.6 + s, y * 0.6, t * 0.3) * turb * dt; vel[i * 3 + 1] += noise.n3(y * 0.6, z * 0.6 + s, t * 0.3 + 3) * turb * dt * 0.6; vel[i * 3 + 2] += noise.n3(z * 0.6, x * 0.6, t * 0.3 + s) * turb * dt; }
          vel[i * 3 + up] += g * dt; for (let a = 0; a < 3; a++) { vel[i * 3 + a] = vel[i * 3 + a] * drag + wind[a] * dt; pos[i * 3 + a] += vel[i * 3 + a] * dt; }
          if (gy != null && pos[i * 3 + up] < gy) { pos[i * 3 + up] = gy; vel[i * 3 + up] *= -(P.bounce || 0); vel[i * 3 + (up === 1 ? 0 : 0)] *= 0.7; vel[i * 3 + (up === 1 ? 2 : 1)] *= 0.7; }
          // colour over life: C0 -> C1 -> C2
          if (k < 0.5) tmpC.copy(C[0]).lerp(C[1], k * 2); else tmpC.copy(C[1]).lerp(C[2], (k - 0.5) * 2);
          if (s < 0 && sys._tint) tmpC.lerp(sys._tint, 0.7);
          const fade = Math.min(1, k * 6) * Math.min(1, (1 - k) * 3), fl = P.flicker ? 0.6 + 0.4 * Math.sin(t * P.flicker + Math.abs(s) * 7) : 1;
          const gl = P.glow || 1; cols[i * 4] = tmpC.r * gl; cols[i * 4 + 1] = tmpC.g * gl; cols[i * 4 + 2] = tmpC.b * gl; cols[i * 4 + 3] = (P.alpha ?? 1) * fade * fl;
          sizes[i] = size0[i] * (P.soft ? 0.6 + k * 0.8 : 1);
        }
        geo.attributes.position.needsUpdate = geo.attributes.aSize.needsUpdate = geo.attributes.aCol.needsUpdate = true;
      },
      dispose() { systems.delete(sys); pts.parent && pts.parent.remove(pts); geo.dispose(); mat.dispose(); },
    };
    systems.add(sys); return sys;
  }

  /* ---------------- volumetric light shaft ---------------- */
  // A soft additive cone of light with drifting dust noise, for lamps, torches and sunbeams through openings.
  function lightShaft(parent, o = {}) {
    const h = o.height || 6, geo = new THREE.CylinderGeometry(o.top ?? 0.3, o.bottom ?? 2, h, 32, 1, true); geo.translate(0, -h / 2, 0);
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
      uniforms: { color: { value: new THREE.Color(o.color || '#ffe2a8') }, intensity: { value: o.intensity ?? 0.35 }, time: { value: 0 } },
      vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vW; void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform vec3 color; uniform float intensity, time; varying vec2 vUv; varying vec3 vN; varying vec3 vW;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
        void main(){ vec3 V = normalize(cameraPosition - vW); float edge = pow(abs(dot(V, normalize(vN))), 1.6);
          float along = pow(clamp(vUv.y, 0.0, 1.0), 1.4); float dust = 0.75 + 0.25 * n(vec2(vUv.x * 12.0, vUv.y * 4.0 - time * 0.4));
          gl_FragColor = vec4(color * intensity * edge * along * dust, 1.0); }` });
    const m = new THREE.Mesh(geo, mat); m.renderOrder = 4; parent.add(m); shafts.add(mat); shaftMeshes.add(m); return m;
  }
  const shafts = new Set(), shaftMeshes = new Set();

  /* ---------------- post-processing ---------------- */
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadGeo = new THREE.PlaneGeometry(2, 2);
  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  function makePost(renderer) {
    const gl2 = renderer.capabilities.isWebGL2, ht = { type: THREE.HalfFloatType, depthBuffer: false };
    const P = {
      rt: new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: gl2 ? Q().msaa : 0 }),
      a: new THREE.WebGLRenderTarget(4, 4, ht), b: new THREE.WebGLRenderTarget(4, 4, ht), r: new THREE.WebGLRenderTarget(4, 4, ht),
      scene: new THREE.Scene(), quad: null, w: 0, h: 0,
    };
    P.quad = new THREE.Mesh(quadGeo, null); P.quad.frustumCulled = false; P.scene.add(P.quad);
    P.bright = new THREE.ShaderMaterial({ vertexShader: VS, depthTest: false, uniforms: { t: { value: null }, th: { value: 0.9 }, knee: { value: 0.5 } },
      fragmentShader: `uniform sampler2D t; uniform float th, knee; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb; if (!(c.r == c.r && c.g == c.g && c.b == c.b)) c = vec3(0.0); c = clamp(c, 0.0, 6e4); float l = max(c.r, max(c.g, c.b));
        float s = clamp((l - th + knee) / (2.0 * knee), 0.0, 1.0); float w = max(s * s * knee, l - th) / max(l, 1e-4); gl_FragColor = vec4(c * max(w, 0.0), 1.0); }` });
    P.blur = new THREE.ShaderMaterial({ vertexShader: VS, depthTest: false, uniforms: { t: { value: null }, dir: { value: new THREE.Vector2() } },
      fragmentShader: `uniform sampler2D t; uniform vec2 dir; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb * 0.2270270270;
        c += (texture2D(t, vUv + dir * 1.3846153846).rgb + texture2D(t, vUv - dir * 1.3846153846).rgb) * 0.3162162162;
        c += (texture2D(t, vUv + dir * 3.2307692308).rgb + texture2D(t, vUv - dir * 3.2307692308).rgb) * 0.0702702703; gl_FragColor = vec4(c, 1.0); }` });
    P.rays = new THREE.ShaderMaterial({ vertexShader: VS, depthTest: false, defines: { N: Math.max(8, Q().rays || 8) },
      uniforms: { t: { value: null }, sun: { value: new THREE.Vector2(0.5, 0.8) }, density: { value: 0.9 }, decay: { value: 0.965 }, weight: { value: 0.035 } },
      fragmentShader: `uniform sampler2D t; uniform vec2 sun; uniform float density, decay, weight; varying vec2 vUv;
        void main(){ vec2 tc = vUv, d = (vUv - sun) * density / float(N); float il = 1.0; vec3 c = vec3(0.0);
          for (int i = 0; i < N; i++) { tc -= d; c += texture2D(t, clamp(tc, 0.001, 0.999)).rgb * il * weight; il *= decay; }
          gl_FragColor = vec4(c, 1.0); }` });
    P.comp = new THREE.ShaderMaterial({ vertexShader: VS, depthTest: false, toneMapped: true,
      uniforms: { t: { value: null }, bloom: { value: null }, rays: { value: null }, bloomK: { value: 0.6 }, raysK: { value: 0 }, rayCol: { value: new THREE.Color('#fff0d0') }, vign: { value: 0.32 }, grain: { value: 0.025 }, time: { value: 0 } },
      fragmentShader: `uniform sampler2D t, bloom, rays; uniform float bloomK, raysK, vign, grain, time; uniform vec3 rayCol; varying vec2 vUv;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + time) * 43758.5453); }
        void main(){ vec3 c = texture2D(t, vUv).rgb + texture2D(bloom, vUv).rgb * bloomK + texture2D(rays, vUv).rgb * rayCol * raysK;
          vec2 q = vUv - 0.5; c *= 1.0 - vign * dot(q, q) * 2.2; c += (h(vUv * 1000.0) - 0.5) * grain;
          gl_FragColor = vec4(max(c, 0.0), 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    return P;
  }
  const clock = { last: performance.now() }, sz = new THREE.Vector2(), sv = new V3();
  // render(renderer, scene, camera, o): o.sun = world point (or DirectionalLight) the light shafts stream from,
  // o.rays 0..1 (shaft strength), o.rayColor, o.bloom 0..1.5, o.threshold (HDR brightness that glows)
  function render(renderer, scene, camera, o = {}) {
    const now = performance.now(), dt = Math.min(0.05, (now - clock.last) / 1000); clock.last = now;
    systems.forEach(s => s.update(dt)); shafts.forEach(m => m.uniforms.time.value += dt);
    if (!Q().post) { renderer.render(scene, camera); return; }
    const P = renderer.__fx || (renderer.__fx = makePost(renderer));
    renderer.getDrawingBufferSize(sz); const w = sz.x, h = sz.y;
    if (P.w !== w || P.h !== h) { P.w = w; P.h = h; P.rt.setSize(w, h); const hw = Math.max(2, w >> 1), hh = Math.max(2, h >> 1); P.a.setSize(hw, hh); P.b.setSize(hw, hh); P.r.setSize(Math.max(2, w >> 2), Math.max(2, h >> 2)); }
    const pass = (mat, target) => { P.quad.material = mat; renderer.setRenderTarget(target); renderer.render(P.scene, quadCam); };
    renderer.setRenderTarget(P.rt); renderer.clear(); renderer.render(scene, camera);
    P.bright.uniforms.t.value = P.rt.texture; P.bright.uniforms.th.value = o.threshold ?? 0.9; pass(P.bright, P.a);
    // light shafts from the sun's screen position
    let raysK = 0;
    if ((o.rays ?? 0) > 0 && Q().rays) {
      const src = o.sun; if (src) {
        if (src.isDirectionalLight) sv.copy(src.position).sub(src.target.position).normalize().multiplyScalar(camera.far * 0.8).add(camera.position); else sv.copy(src.isObject3D ? src.getWorldPosition(new V3()) : src);
        sv.project(camera); const inFront = sv.z < 1;
        const u = sv.x * 0.5 + 0.5, v = sv.y * 0.5 + 0.5, off = Math.max(0, Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)) - 0.5);
        raysK = inFront ? o.rays * Math.max(0, 1 - off * 1.4) : 0;
        if (raysK > 0) { P.rays.uniforms.t.value = P.a.texture; P.rays.uniforms.sun.value.set(u, v); P.rays.uniforms.density.value = o.density ?? 0.9; pass(P.rays, P.r); }
      }
    }
    // bloom (separable blur, two rounds)
    for (let k = 0; k < 2; k++) {
      P.blur.uniforms.t.value = P.a.texture; P.blur.uniforms.dir.value.set((1 + k) / P.a.width, 0); pass(P.blur, P.b);
      P.blur.uniforms.t.value = P.b.texture; P.blur.uniforms.dir.value.set(0, (1 + k) / P.a.height); pass(P.blur, P.a);
    }
    const U = P.comp.uniforms; U.t.value = P.rt.texture; U.bloom.value = P.a.texture; U.rays.value = P.r.texture; U.raysK.value = raysK;
    U.bloomK.value = o.bloom ?? 0.6; if (o.rayColor) U.rayCol.value.set(o.rayColor); U.vign.value = o.vignette ?? 0.32; U.time.value = (now / 1000) % 100;
    pass(P.comp, null);
  }

  return { noise, makeNoise, environment, detailNormal, subdivide, rockGeometry, terrain, backdrop, scrollTerrain, sun, mirror, particles, lightShaft, render, PRESETS };
})();
