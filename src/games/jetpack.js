/* JETPACK JAX — a jetpack pilot flies through a volcano lab: zappers, homing missiles and laser walls */
(() => {
  const LH = 540, FLOOR = 470, CEIL = 64, PX = 230, PR = 20;
  function lab(c, LW, scroll, t) {
    const g = c.createLinearGradient(0, 0, 0, LH); g.addColorStop(0, '#1a1f2e'); g.addColorStop(1, '#2a2233'); c.fillStyle = g; c.fillRect(0, 0, LW, LH);
    // far windows with lava glow
    for (let i = -1; i < LW / 300 + 2; i++) { const x = i * 300 - (scroll * 0.3) % 300;
      const wg = c.createLinearGradient(0, 130, 0, 330); wg.addColorStop(0, '#3a0d10'); wg.addColorStop(1, '#ff6a2a'); c.fillStyle = wg; D.rr(c, x + 40, 130, 180, 200, 14); c.fill();
      c.fillStyle = '#2a0b0e'; c.beginPath(); c.moveTo(x + 40, 330); c.lineTo(x + 110, 220); c.lineTo(x + 150, 250); c.lineTo(x + 220, 330); c.fill();
      c.strokeStyle = '#3d4458'; c.lineWidth = 8; D.rr(c, x + 40, 130, 180, 200, 14); c.stroke(); c.beginPath(); c.moveTo(x + 130, 130); c.lineTo(x + 130, 330); c.stroke(); }
    // wall panels
    c.fillStyle = 'rgba(255,255,255,.04)'; for (let i = -1; i < LW / 120 + 2; i++) { const x = i * 120 - (scroll * 0.6) % 120; c.fillRect(x, CEIL, 3, FLOOR - CEIL); }
    // pipes at the ceiling and floor
    c.fillStyle = '#3d4458'; c.fillRect(0, 0, LW, CEIL); c.fillStyle = '#4c5470'; c.fillRect(0, CEIL - 12, LW, 12);
    for (let i = -1; i < LW / 80 + 2; i++) { const x = i * 80 - scroll % 80; c.fillStyle = '#ffcf3f'; c.fillRect(x, CEIL - 12, 40, 4); }
    c.fillStyle = '#2b2f40'; c.fillRect(0, FLOOR, LW, LH - FLOOR); c.fillStyle = '#4c5470'; c.fillRect(0, FLOOR, LW, 8);
    for (let i = -1; i < LW / 60 + 2; i++) { const x = i * 60 - scroll % 60; c.fillStyle = 'rgba(255,207,63,.6)'; c.beginPath(); c.moveTo(x, FLOOR + 8); c.lineTo(x + 20, FLOOR + 8); c.lineTo(x + 10, FLOOR + 22); c.lineTo(x - 10, FLOOR + 22); c.fill(); }
    // ceiling lamps
    for (let i = -1; i < LW / 240 + 2; i++) { const x = i * 240 - (scroll * 0.6) % 240 + 60; c.fillStyle = 'rgba(255,240,200,.08)'; c.beginPath(); c.moveTo(x - 10, CEIL); c.lineTo(x + 10, CEIL); c.lineTo(x + 60, FLOOR); c.lineTo(x - 60, FLOOR); c.fill(); c.fillStyle = '#fff2c0'; c.fillRect(x - 12, CEIL, 24, 5); }
  }
  function zapper(c, z, t) {
    const [ax, ay, bx, by] = zEnds(z);
    c.strokeStyle = 'rgba(126,224,255,.3)'; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
    c.strokeStyle = '#e6fbff'; c.lineWidth = 3; c.beginPath(); c.moveTo(ax, ay);
    const n = 8; for (let i = 1; i < n; i++) { const k = i / n; c.lineTo(ax + (bx - ax) * k + (Math.random() - 0.5) * 10, ay + (by - ay) * k + (Math.random() - 0.5) * 10); } c.lineTo(bx, by); c.stroke();
    for (const [x, y] of [[ax, ay], [bx, by]]) { c.fillStyle = '#3d4458'; D.ell(c, x, y, 13, 13); c.fill(); c.fillStyle = '#7ee0ff'; c.shadowColor = '#7ee0ff'; c.shadowBlur = 14; D.ell(c, x, y, 7, 7); c.fill(); c.shadowBlur = 0; }
  }
  const zEnds = z => [z.x - Math.cos(z.a) * z.len / 2, z.y - Math.sin(z.a) * z.len / 2, z.x + Math.cos(z.a) * z.len / 2, z.y + Math.sin(z.a) * z.len / 2];
  function segDist(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(px - ax - dx * t, py - ay - dy * t); }

  Arcade.register({
    id: 'jetpack', name: 'Jetpack Jax', genre: 'Hold-to-fly runner', color: '#ffcf3f', touch: 'tap', three: true, touchHint: 'Hold anywhere to fly',
    about: 'Jax test-flies a jetpack through a volcano lab. Hold to fire the jetpack and let go to drop. Dodge electric zappers, homing missiles (watch the warning on the right) and laser walls. Grab coins on the way.',
    controls: [['Fly (hold)', '<kbd>Space</kbd> <kbd>↑</kbd> or hold mouse', '<kbd>A</kbd> / <kbd>✕</kbd>', 'Hold anywhere']],
    cheats: [
      { id: 'god', label: 'Invincible', desc: 'Zappers, missiles and lasers pass harmlessly.' },
      { id: 'magnet', label: 'Coin magnet', desc: 'Coins fly to you from across the screen.' },
      { id: 'shield', label: 'Give shield', desc: 'Adds a bubble that absorbs one hit.', action: true },
    ],
    music: { bpm: 136, root: 45, scale: [0, 3, 5, 7, 10], wave: 'sawtooth' },
    thumb(c, w, h, t) {
      c.save(); c.scale(w / 540, h / 304); lab(c, 540, t * 200, t); zapper(c, { x: 360, y: 200, len: 140, a: t }, t);
      for (let i = 0; i < 6; i++) D.gem(c, 220 + i * 28, 130 + Math.sin(i) * 10, 8, t + i, '#ffcf3f');
      Sprites.draw(c, 'jax', 120, 300 + Math.sin(t * 2) * 30, 120, { mode: 'air', t, shadow: false }); c.restore();
    },
    create(api) {
      const U = 40, wy = ly => (LH - ly) / U, wx = lx => lx / U;
      const { G, M, MG, ADD, part, glow } = TK;
      const st3 = api.stage({ fov: 34, sky: ['#141826', '#241c2e'] }); const { scene } = st3;
      st3.lights({ sky: '#c8d4ff', ground: '#2a2030', hemi: 0.9, sun: '#fff0d8', sunI: 1.6, sunPos: [-4, 14, 12], shadow: 26 });
      // corridor: back wall, windows, floor, ceiling, lamps (all scroll)
      const wallTex = Stage.canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#1e2333'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2c3348'; c.lineWidth = 6; for (let x = 0; x < w; x += 128) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y < h; y += 128) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } c.fillStyle = '#2a3046'; for (let x = 0; x < w; x += 128) for (let y = 0; y < h; y += 128) { c.beginPath(); c.arc(x + 10, y + 10, 4, 0, 7); c.fill(); } });
      wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping; wallTex.repeat.set(12, 3);
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(120, 30), new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.9 })); wall.position.set(20, 7, -3); wall.receiveShadow = true; scene.add(wall);
      const lavaTex = Stage.canvasTex(256, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3a0d10'); g.addColorStop(1, '#ff6a2a'); c.fillStyle = g; c.fillRect(0, 0, w, h);
        c.fillStyle = '#2a0b0e'; c.beginPath(); c.moveTo(0, h); c.lineTo(w * 0.35, h * 0.45); c.lineTo(w * 0.5, h * 0.55); c.lineTo(w * 0.62, h * 0.4); c.lineTo(w, h); c.fill(); c.fillStyle = '#ffb060'; c.fillRect(w * 0.33, h * 0.44, 18, 6); });
      const stripeTex = Stage.canvasTex(256, 64, (c, w, h) => { c.fillStyle = '#2b2f40'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffcf3f'; for (let x = -64; x < w; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 32, 0); c.lineTo(x + 64, h); c.lineTo(x + 32, h); c.fill(); } });
      stripeTex.wrapS = THREE.RepeatWrapping; stripeTex.repeat.set(30, 1);
      const floor = part(scene, G.box, M('#3a4058', { flatShading: false }), [20, 0.75, 0], [120, 2, 7], [0, 0, 0], false); floor.receiveShadow = true;
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(120, 0.5), new THREE.MeshStandardMaterial({ map: stripeTex })); strip.position.set(20, 1.5, 3.51); scene.add(strip);
      part(scene, G.box, M('#3d4458', { flatShading: false }), [20, 13.4, 0], [120, 3, 7], [0, 0, 0], false);
      const pipeRow = part(scene, G.cyl, M('#59607a', { metalness: 0.5, roughness: 0.4, flatShading: false }), [20, 11.7, -1.5], [0.35, 120, 0.35], [0, 0, Math.PI / 2], false);
      const scrollers = [];
      for (let i = 0; i < 10; i++) { const g = new THREE.Group(); part(g, G.box, M('#3d4458'), [0, 0, 0], [5.4, 5.6, 0.4], [0, 0, 0], false);
        const win = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.8), new THREE.MeshBasicMaterial({ map: lavaTex })); win.position.z = 0.21; g.add(win); part(g, G.box, M('#3d4458'), [0, 0, 0.25], [0.2, 4.8, 0.1], [0, 0, 0], false);
        g.position.set(i * 8, 6.8, -2.8); scene.add(g); scrollers.push({ o: g, f: 0.6, span: 80 }); }
      for (let i = 0; i < 8; i++) { const g = new THREE.Group(); part(g, G.box, MG('#fff2c0', 2), [0, 0, 0], [1.2, 0.15, 0.6], [0, 0, 0], false);
        const beam = part(g, G.cone, ADD('#fff2c8', 0.06), [0, -4.8, 0], [2.6, 9.6, 1.2], [0, 0, 0], false); g.position.set(i * 10, 11.85, 0.8); scene.add(g); scrollers.push({ o: g, f: 1, span: 80 }); }
      // effects: polished floor, volumetric lamp shafts, embers off the lava windows, dust, exhaust sparks
      const floorMirror = FX.mirror(120, 7, { strength: 0.5, blur: 0.25, base: 0.12 }); floorMirror.rotation.x = -Math.PI / 2; floorMirror.position.set(20, 1.76, 0); scene.add(floorMirror);
      for (const s of scrollers) if (s.f === 1) { FX.lightShaft(s.o, { height: 10, top: 0.45, bottom: 2.8, color: '#fff0c8', intensity: 0.28 }); s.o.children[1].visible = false; }
      const follow = new THREE.Group(); scene.add(follow);
      FX.particles(follow, { preset: 'embers', box: [6, 5, -2.4, 50, 3, 0.6], count: 140, vel: [[-0.6, 0.4, 0], [0.2, 1.4, 0.3]] });
      FX.particles(follow, { preset: 'dust', box: [6, 7, 0, 50, 10, 6], count: 120 });
      const exhaust = FX.particles(scene, { preset: 'sparks', ground: 1.76, count: 360, color: ['#ffffff', '#9ff4ff', '#4ad8ff'] }); const _ev = new THREE.Vector3();
      st3.fx = { sun: new THREE.Vector3(26, 13, -2), rays: 0.35, rayColor: '#ffe8c8', bloom: 0.75, threshold: 0.85 };
      // hero
      const hero = Models.create('jax', { height: 1.9, yaw: -0.35 }); scene.add(hero.root);
      // exhaust glows ride on the torso so they follow every lean and wobble
      const tor = hero.joints.torso, flame = [glow(tor, '#7ef3ff', 0.9, 0.9, [-0.3, -0.42, 0], false), glow(tor, '#ffffff', 0.5, 1, [-0.3, -0.36, 0], false)];
      const shieldM = new THREE.Mesh(G.sph, new THREE.MeshStandardMaterial({ color: '#7ee0ff', emissive: '#3fb8ff', emissiveIntensity: 0.6, transparent: true, opacity: 0.25, depthWrite: false })); shieldM.scale.set(0.95, 1.05, 0.6); shieldM.position.y = 0.8; hero.root.add(shieldM);
      // game objects
      const coinGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.06, 18), coinMat = M('#ffcf3f', { metalness: 0.4, roughness: 0.3, emissive: '#c88a10', emissiveIntensity: 1.1, flatShading: false });
      function zapMesh(z) { const g = new THREE.Group(); const len = z.len / U;
        for (const s of [-1, 1]) { part(g, G.sph, M('#3d4458', { metalness: 0.6 }), [s * len / 2, 0, 0], 0.32); part(g, G.sph, MG('#7ee0ff', 3), [s * len / 2, 0, 0.12], 0.17, [0, 0, 0], false); glow(g, '#7ee0ff', 1.4, 0.8, [s * len / 2, 0, 0.2]); }
        z._beam = part(g, G.cyl, ADD('#9ff4ff', 0.45), [0, 0, 0], [0.18, len, 0.18], [0, 0, Math.PI / 2], false); z._core = part(g, G.cyl, MG('#e6fbff', 3), [0, 0, 0], [0.05, len, 0.05], [0, 0, Math.PI / 2], false);
        scene.add(g); return g; }
      function missileMesh() { const g = new THREE.Group(); part(g, G.capsule, M('#c9ced9', { metalness: 0.5, flatShading: false }), [0, 0, 0], [0.4, 0.55, 0.4], [0, 0, Math.PI / 2]); part(g, G.cone, M('#ff5050'), [-0.75, 0, 0], [0.2, 0.4, 0.2], [0, 0, Math.PI / 2]);
        glow(g, '#ffb03a', 1.2, 0.9, [0.75, 0, 0]); scene.add(g); return g; }
      const warnTex = Stage.canvasTex(64, 64, (c) => { c.fillStyle = '#ff5050'; c.beginPath(); c.moveTo(32, 4); c.lineTo(62, 58); c.lineTo(2, 58); c.closePath(); c.fill(); c.fillStyle = '#1a1f2e'; c.font = 'bold 40px sans-serif'; c.textAlign = 'center'; c.fillText('!', 32, 52); });
      function laserMesh(l) { const g = new THREE.Group(); l._beam = part(g, G.box, MG('#ff5050', 3), [0, 0, 0], [200, 0.12, 0.12], [0, 0, 0], false); l._glow = part(g, G.box, ADD('#ff4040', 0.3), [0, 0, 0], [200, 0.6, 0.6], [0, 0, 0], false);
        l._warn = part(g, G.box, ADD('#ff5050', 0.25), [0, 0, 0], [200, 0.04, 0.04], [0, 0, 0], false); scene.add(g); return g; }
      let LW = 960, scroll = 0, speed = 330, dist = 0, coins = 0, st = 'play', deadT = 0, t = 0, shield = false;
      const p = { y: FLOOR - 1, vy: 0, ground: true };
      let zaps = [], coinsArr = [], missiles = [], lasers = [], parts3 = [], nextObs = 600, nextCoin = 300, nextMissile = 6, nextLaser = 14, nextPower = 20, powers = [];
      function spawnZap() {
        const len = 90 + Math.random() * 130, a = [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4][Math.floor(Math.random() * 4)];
        const half = Math.abs(Math.sin(a)) * len / 2 + 16; const y = CEIL + half + Math.random() * (FLOOR - CEIL - half * 2);
        const z = { x: LW + len, y, len, a, w: Math.random() < 0.2 + Math.min(0.3, dist / 8000) ? (Math.random() < 0.5 ? 1.4 : -1.4) : 0 }; z.mesh = zapMesh(z); zaps.push(z);
      }
      function addCoin(x, y) { const m = new THREE.Mesh(coinGeo, coinMat); m.rotation.x = Math.PI / 2; scene.add(m); coinsArr.push({ x, y, m }); }
      function spawnCoins() {
        const kind = Math.floor(Math.random() * 3), y0 = CEIL + 60 + Math.random() * (FLOOR - CEIL - 160);
        for (let i = 0; i < 10; i++) {
          if (kind === 0) addCoin(LW + 40 + i * 30, y0);
          else if (kind === 1) addCoin(LW + 40 + i * 30, y0 + Math.sin(i / 9 * Math.PI) * -60);
          else for (let r = 0; r < 3; r++) if (i < 6) addCoin(LW + 40 + i * 30, y0 + r * 30);
        }
      }
      function hurt() { if (api.cheat('god') || st !== 'play') return; if (shield) { shield = false; api.sfx('hit'); api.rumble(0.4, 0.3, 120); return true; }
        st = 'dead'; deadT = 0; api.sfx('die'); api.rumble(0.9, 0.7, 350); p.vy = -300; return true; }
      const rm = o => scene.remove(o);
      return {
        update(dt) {
          t += dt; const thrust = api.held('a') || api.held('up'); let mv = 0;
          if (st === 'play') {
            speed = Math.min(620, 330 + dist / 30); mv = speed * dt; scroll += mv; dist += mv;
            p.vy += (thrust ? -2300 : 1500) * dt; p.vy = Math.max(-520, Math.min(700, p.vy)); p.y += p.vy * dt;
            if (p.y > FLOOR - 1) { p.y = FLOOR - 1; p.vy = 0; p.ground = true; } else p.ground = false;
            if (p.y < CEIL + PR * 2 + 4) { p.y = CEIL + PR * 2 + 4; p.vy = Math.max(0, p.vy); }
            if (thrust) { hero.joints.torso.localToWorld(_ev.set(-0.3, -0.5, 0)); exhaust.burst(_ev, 3, { vel: [[-4, -6, -1], [-1, -2, 1]] }); for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(G.sph, ADD(Math.random() < 0.5 ? '#9ff4ff' : '#ffffff', 0.8)); m.scale.setScalar(0.12); scene.add(m);
              parts3.push({ m, x: wx(PX - 12), y: wy(p.y - 18), vx: -2 - Math.random() * 2, vy: -6 - Math.random() * 4, l: 0.3 }); } if (Math.random() < 0.15) api.sfx('whoosh'); }
            nextObs -= mv; if (nextObs <= 0) { spawnZap(); nextObs = 260 + Math.random() * 260 - Math.min(120, dist / 100); }
            nextCoin -= mv; if (nextCoin <= 0) { spawnCoins(); nextCoin = 500 + Math.random() * 400; }
            nextMissile -= dt; if (nextMissile <= 0 && dist > 1500) { const m = { warn: 1.4, x: LW + 60, y: p.y - PR }; m.mesh = missileMesh(); m.sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: warnTex, depthTest: false })); m.sign.scale.set(0.9, 0.9, 1); scene.add(m.sign); missiles.push(m); api.sfx('warn'); nextMissile = 4 + Math.random() * 5; }
            nextLaser -= dt; if (nextLaser <= 0 && dist > 3000) { const l = { y: CEIL + 40 + Math.random() * (FLOOR - CEIL - 80), warn: 1.3, on: 1.0 }; l.mesh = laserMesh(l); lasers.push(l); nextLaser = 10 + Math.random() * 8; api.sfx('warn'); }
            nextPower -= dt; if (nextPower <= 0) { const pw = { x: LW + 40, y: CEIL + 80 + Math.random() * 280 }; pw.m = new THREE.Mesh(G.sph, new THREE.MeshStandardMaterial({ color: '#7ee0ff', emissive: '#3fb8ff', emissiveIntensity: 1, transparent: true, opacity: 0.6 })); pw.m.scale.setScalar(0.45); scene.add(pw.m); powers.push(pw); nextPower = 22 + Math.random() * 10; }
            const cy = p.y - PR;
            for (const z of zaps) { z.x -= mv; z.a += z.w * dt; const [ax, ay, bx, by] = zEnds(z); if (segDist(PX, cy, ax, ay, bx, by) < PR + 6) { if (hurt()) z.hit = true; } }
            zaps = zaps.filter(z => { const keep = z.x > -z.len && !z.hit; if (!keep) rm(z.mesh); return keep; });
            for (const co of coinsArr) { co.x -= mv; if (api.cheat('magnet')) { const dx = PX - co.x, dy = cy - co.y, d = Math.hypot(dx, dy); if (d < 400) { co.x += dx / d * 900 * dt; co.y += dy / d * 900 * dt; } }
              if (Math.hypot(co.x - PX, co.y - cy) < PR + 10) { co.got = true; coins++; api.sfx('coin'); } }
            coinsArr = coinsArr.filter(co => { const keep = !co.got && co.x > -20; if (!keep) rm(co.m); return keep; });
            for (const pw of powers) { pw.x -= mv; if (Math.hypot(pw.x - PX, pw.y - cy) < PR + 16) { pw.got = true; shield = true; api.sfx('power'); api.toast('Shield'); } }
            powers = powers.filter(pw => { const keep = !pw.got && pw.x > -30; if (!keep) rm(pw.m); return keep; });
            for (const m of missiles) { if (m.warn > 0) { m.warn -= dt; m.y += (cy - m.y) * Math.min(1, dt * 4); } else { if (m.sign) { rm(m.sign); m.sign = null; } m.x -= 950 * dt; if (Math.hypot(m.x - PX, m.y - cy) < PR + 10) { if (hurt()) { m.x = -999; api.sfx('explode'); } } } }
            missiles = missiles.filter(m => { const keep = m.x > -80; if (!keep) { rm(m.mesh); if (m.sign) rm(m.sign); } return keep; });
            for (const l of lasers) { if (l.warn > 0) l.warn -= dt; else { if (!l.zapped) { l.zapped = true; api.sfx('laser'); } l.on -= dt; if (Math.abs(cy - l.y) < PR + 6) hurt(); } }
            lasers = lasers.filter(l => { const keep = l.on > 0; if (!keep) rm(l.mesh); return keep; });
          } else if (st === 'dead') {
            deadT += dt; p.vy += 1500 * dt; p.y = Math.min(FLOOR - 1, p.y + p.vy * dt); mv = speed * dt * Math.max(0, 1 - deadT); scroll += mv;
            if (deadT > 1.3) { st = 'done'; const m = Math.floor(dist / 30); api.gameOver({ score: m + coins * 5, reason: 'Crashed', title: 'Jetpack Jax', stats: [['Distance', m + ' m'], ['Coins', coins]] }); }
          }
          follow.position.x = st3.target.x - 20; st3.fx.sun.x = st3.target.x + 6;
          for (const s of scrollers) { s.o.position.x -= mv / U * s.f; if (s.o.position.x < st3.target.x - 30) s.o.position.x += s.span; }
          wallTex.offset.x = (scroll / U * 0.6 / 120 * 12) % 1; stripeTex.offset.x = (scroll / U / 120 * 30) % 1;
          for (const q of parts3) { q.x += q.vx * dt; q.y += q.vy * dt; q.l -= dt; q.m.position.set(q.x, q.y, 0.2); q.m.material.opacity = Math.max(0, q.l / 0.3); }
          parts3 = parts3.filter(q => { if (q.l > 0) return true; rm(q.m); return false; });
          api.hud({ score: Math.floor(dist / 30) + coins * 5, chips: [`${Math.floor(dist / 30)} m`, `Coins ${coins}`, ...(shield ? ['Shield'] : [])] });
        },
        render() {
          const v = api.view; LW = v.w / v.h * LH;
          st3.frame(v, LW / 2 / U, LH / 2 / U, LW / U, LH / U, { top: 0, bottom: 0, margin: 1 });
          st3.sun.target.position.set(st3.target.x, 2, 0); st3.sun.position.set(st3.target.x - 4, 14, 12);
          for (const z of zaps) { z.mesh.position.set(wx(z.x), wy(z.y), 0); z.mesh.rotation.z = -z.a; z._beam.scale.x = z._beam.scale.z = 0.14 + Math.random() * 0.1; }
          for (const co of coinsArr) { co.m.position.set(wx(co.x), wy(co.y), 0); co.m.rotation.z = t * 4 + co.x * 0.01; }
          for (const pw of powers) pw.m.position.set(wx(pw.x), wy(pw.y), 0);
          for (const m of missiles) { m.mesh.position.set(wx(m.warn > 0 ? LW + 200 : m.x), wy(m.y), 0); if (m.sign) { m.sign.position.set(wx(LW) - 0.7, wy(m.y), 1); m.sign.material.opacity = 0.5 + 0.5 * Math.sin(t * 24); } }
          for (const l of lasers) { l.mesh.position.set(st3.target.x, wy(l.y), 0); const on = l.warn <= 0; l._beam.visible = l._glow.visible = on; l._warn.visible = !on; l._warn.material.opacity = 0.3 + 0.3 * Math.sin(t * 20); }
          const dead = st !== 'play';
          hero.root.position.set(wx(PX), wy(p.y), 0.4); hero.root.rotation.z = 0;
          const thrusting = !dead && (api.held('a') || api.held('up'));
          hero.update(dead ? { mode: 'dead', yaw: -0.35 } : p.ground && !thrusting ? { mode: 'run', speed: 1.1, yaw: -0.35 } : { mode: 'float', thrust: thrusting, vy: -p.vy / 90, yaw: -0.35 });
          const thr = !dead && (api.held('a') || api.held('up')); flame.forEach((f, i) => { f.visible = thr; f.scale.setScalar((i ? 0.5 : 0.9) * (0.8 + Math.random() * 0.4)); });
          shieldM.visible = shield;
          st3.render(v);
        },
        cheat(id) { if (id === 'shield') { shield = true; api.sfx('power'); } },
      };
    },
  });
})();
