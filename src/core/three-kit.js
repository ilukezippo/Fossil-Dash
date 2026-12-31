/* Shared Three.js helpers: cached materials, unit geometries, parts, glows, toon shading and outlines. */
const TK = (() => {
  const cache = new Map();
  const memo = (k, make) => { if (!cache.has(k)) cache.set(k, make()); return cache.get(k); };

  // Flat-shaded standard material for scenery and props
  // (High/Ultra: smooth shading on the finer geometry, and a micro-surface normal map on Ultra)
  const HQ = Quality.level !== 'low', S = n => Math.max(n, Math.round(n * Quality.P.seg));
  const M = (color, o = {}) => memo('M' + color + JSON.stringify(o), () => {
    const m = new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.78, metalness: 0.02, flatShading: !HQ }, o));
    if (Quality.P.detail && !o.map && !o.transparent && !(o.emissiveIntensity > 0)) { m.normalMap = FX.detailNormal(); m.normalScale.set(0.35, 0.35); }
    return m; });
  // Glowing material
  const MG = (color, i = 1.6) => M(color, { emissive: color, emissiveIntensity: i, flatShading: false, roughness: 0.4 });
  // Additive transparent (beams, warnings)
  const ADD = (color, opacity = 0.5) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });

  // Three-band toon ramp for characters
  const toonRamp = (() => {
    const d = new Uint8Array([110, 110, 110, 255, 190, 190, 190, 255, 255, 255, 255, 255]);
    const t = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;
  })();
  const T = (color, o = {}) => memo('T' + color + JSON.stringify(o), () => new THREE.MeshToonMaterial(Object.assign({ color, gradientMap: toonRamp }, o)));

  const G = {
    box: HQ ? roundedBox(0.04) : new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(1, 1, 1, S(14)), cyl7: new THREE.CylinderGeometry(1, 1.12, 1, 7),
    cone: new THREE.ConeGeometry(1, 1, S(12)), cone5: new THREE.ConeGeometry(1, 1, 5), cone4: new THREE.ConeGeometry(1, 1, 4),
    sph: new THREE.SphereGeometry(1, S(28), S(20)),
    // rocks: noise-sculpted high-poly boulders on High/Ultra
    ico0: HQ ? FX.rockGeometry(Quality.level === 'ultra' ? 4 : 3, 2, 0.3) : new THREE.IcosahedronGeometry(1, 0),
    ico1: HQ ? FX.rockGeometry(Quality.level === 'ultra' ? 4 : 3, 5, 0.18) : new THREE.IcosahedronGeometry(1, 1),
    ico2: HQ ? FX.rockGeometry(Quality.level === 'ultra' ? 5 : 4, 9, 0.12) : new THREE.IcosahedronGeometry(1, 2),
    dodec: HQ ? FX.rockGeometry(3, 11, 0.22) : new THREE.DodecahedronGeometry(1, 0), octa: new THREE.OctahedronGeometry(1, 0),
    torus: new THREE.TorusGeometry(1, 0.09, S(10), S(48)), ring: new THREE.RingGeometry(0.75, 1, S(40)), disc: new THREE.CircleGeometry(1, S(40)),
    plate: new THREE.CylinderGeometry(1, 1, 1, 3), smile: new THREE.TorusGeometry(1, 0.16, S(8), S(16), Math.PI),
    capsule: new THREE.CapsuleGeometry(0.5, 1, S(6), S(14)),
  };

  // unit box with bevelled edges (catches highlights like a real object)
  function roundedBox(r) {
    const g = new THREE.BoxGeometry(1, 1, 1, 6, 6, 6), p = g.attributes.position, v = new THREE.Vector3(), h = 0.5 - r;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const c = new THREE.Vector3(Math.max(-h, Math.min(h, v.x)), Math.max(-h, Math.min(h, v.y)), Math.max(-h, Math.min(h, v.z)));
      v.sub(c); if (v.lengthSq() > 0) v.setLength(r); v.add(c); p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); return g;
  }
  function part(parent, geo, mat, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0], shadow = true) {
    const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.scale.set(...(typeof s === 'number' ? [s, s, s] : s)); m.rotation.set(...r);
    m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
  }
  function pivot(parent, p) { const g = new THREE.Group(); g.position.set(...p); parent.add(g); return g; }

  const glowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  function glow(parent, color, size, opacity = 0.9, p = [0, 0, 0], shared = true) {
    const mk = () => new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const mat = shared ? memo('glow' + color + opacity, mk) : mk();
    const s = new THREE.Sprite(mat); s.scale.set(size, size, 1); s.position.set(...p); parent.add(s); return s;
  }

  // Inverted-hull outline: a slightly larger back-face copy of each mesh
  const OUTLINE = new THREE.MeshBasicMaterial({ color: '#1d1426', side: THREE.BackSide });
  function outline(root, k = 0.024) {
    const list = []; root.traverse(m => { if (m.isMesh && !m.userData.noOutline) list.push(m); });
    for (const m of list) {
      const s = m.scale; if (Math.min(s.x, s.y, s.z) < 0.035) continue;
      const o = new THREE.Mesh(m.geometry, OUTLINE); o.userData.noOutline = true; o.castShadow = false;
      o.scale.set(1 + k / s.x, 1 + k / s.y, 1 + k / s.z); m.add(o);
    }
    return root;
  }
  return { M, MG, ADD, T, G, part, pivot, glow, glowTex, outline };
})();
