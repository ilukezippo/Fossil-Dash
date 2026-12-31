/* Shared 3D stage for the 2.5D games: one WebGL renderer on #c3d, a scene/camera per game,
   camera framing that keeps a play area in view below the HUD, gradient skies and canvas textures. */
const Stage = (() => {
  let renderer = null, owner = null;
  function R() {
    if (!renderer) {
      renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c3d'), antialias: true, powerPreference: 'high-performance' });
      renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    return renderer;
  }
  function gradientTex(stops, w = 2, h = 256, vertical = true) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    const g = vertical ? x.createLinearGradient(0, 0, 0, h) : x.createLinearGradient(0, 0, w, 0);
    stops.forEach((s, i) => g.addColorStop(Array.isArray(s) ? s[0] : i / (stops.length - 1), Array.isArray(s) ? s[1] : s)); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t._canvas = c; return t;
  }
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  function make(opts = {}) {
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(opts.fov || 40, 1, 0.1, opts.far || 600);
    let skyStops = opts.sky || null;
    if (opts.sky) scene.background = gradientTex(opts.sky);
    if (opts.fog) scene.fog = new THREE.Fog(opts.fog[0], opts.fog[1], opts.fog[2]);
    const st = {
      scene, camera, target: new THREE.Vector3(),
      // per-game look for the effects pass: { sun: Vector3|light, rays, rayColor, bloom, threshold, density }
      fx: {},
      setSky(stops) { skyStops = stops; if (st.sun) st.env(); if (scene.background && scene.background._canvas) { const c = scene.background._canvas, x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, c.height);
        stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); scene.background.needsUpdate = true; } else scene.background = gradientTex(stops); },
      lights(o = {}) {
        const hemi = new THREE.HemisphereLight(o.sky || '#ffffff', o.ground || '#444455', o.hemi ?? 1.1); scene.add(hemi);
        const sun = new THREE.DirectionalLight(o.sun || '#ffffff', o.sunI ?? 2.2); sun.position.set(...(o.sunPos || [-5, 12, 10]));
        if (o.shadow) { sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); const b = o.shadow; Object.assign(sun.shadow.camera, { left: -b, right: b, top: b, bottom: -b, near: 0.5, far: 80 }); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.02; }
        if (o.shadow) { const s = Quality.level === 'ultra' ? 2048 : Quality.level === 'high' ? 1536 : 1024; sun.shadow.mapSize.set(s, s); }
        scene.add(sun, sun.target); st.hemi = hemi; st.sun = sun; st.env(); return st;
      },
      // PBR sky lighting: an environment map from the sky colours; the hemisphere fill is lowered to match
      env(o = {}) {
        if (Quality.level === 'low') return;
        const stops = skyStops ? [skyStops[0], skyStops[Math.floor(skyStops.length / 2)], skyStops[skyStops.length - 1]] : null;
        const dir = st.sun ? st.sun.position.clone().sub(st.sun.target.position) : undefined;
        FX.environment(R(), scene, { stops: o.stops || (stops && [stops[0], stops[1], o.ground || (st.hemi ? '#' + st.hemi.groundColor.getHexString() : stops[2])]), sunDir: dir, sunColor: st.sun ? '#' + st.sun.color.getHexString() : undefined });
        if (st.hemi && !st._hemiScaled) { st.hemi.intensity *= 0.55; st._hemiScaled = true; }
      },
      // Frame a world rectangle (centre cx, cy on the z = 0 plane; size w × h) under the HUD.
      // tilt > 0 lowers the camera so the far (top) edge recedes, like looking along a table.
      frame(view, cx, cy, w, h, o = {}) {
        const top = o.top ?? view.top, bottom = o.bottom ?? 10, margin = o.margin ?? 1.04, tilt = o.tilt || 0;
        const aspect = view.w / view.h, f = Math.max(0.3, (view.h - top - bottom) / view.h), t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
        const H = (h * margin) / f, d = Math.max((H / 2) / t, (w * margin / 2) / (t * aspect)) * (o.zoom || 1);
        const shift = ((top - bottom) / 2 / view.h) * (2 * d * t);
        st.target.set(cx, cy + shift, 0);
        camera.position.set(cx, cy + shift - Math.sin(tilt) * d, Math.cos(tilt) * d); camera.up.set(0, 1, 0); camera.lookAt(st.target);
        st.dist = d;
      },
      render(view) {
        const r = R(), dpr = Math.min(devicePixelRatio || 1, Quality.P.dpr);
        if (r._w !== view.w || r._h !== view.h || r._dpr !== dpr) { r._w = view.w; r._h = view.h; r._dpr = dpr; r.setPixelRatio(dpr); r.setSize(view.w, view.h, false); }
        camera.aspect = view.w / view.h; camera.updateProjectionMatrix(); owner = st;
        FX.render(r, scene, camera, Object.assign({ sun: st.sun }, st.fx));
      },
      // Screen point (CSS px) → world point on the plane z = zPlane
      unproject(view, sx, sy, zPlane = 0) {
        const v = new THREE.Vector3((sx / view.w) * 2 - 1, -(sy / view.h) * 2 + 1, 0.5).unproject(camera), dir = v.sub(camera.position).normalize();
        const k = (zPlane - camera.position.z) / dir.z; return camera.position.clone().add(dir.multiplyScalar(k));
      },
      dispose() { scene.traverse(o => { if (o.geometry && o.geometry._own) o.geometry.dispose(); }); },
    };
    return st;
  }
  return { R, make, gradientTex, canvasTex };
})();
