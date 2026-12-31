/* FLAPPY PTERO — one-button flyer through fossil columns */
(() => {
  const LH = 640, GROUND_Y = 560, R = 15;
  // Prehistoric sky phases: day, amber dusk, volcanic night, dawn
  const PHASES = [['#6cc4c8', '#f3e6b0', '#4f8a4a'], ['#e07a4a', '#ffd08a', '#6a6a3a'], ['#2a1838', '#7a2a2a', '#2e3a2a'], ['#5a6aa8', '#ffc8a0', '#4a7a4a']];
  function skyFor(score) { const p = (score / 15) % PHASES.length, i = Math.floor(p), k = p - i, a = PHASES[i], b = PHASES[(i + 1) % PHASES.length];
    const m = (x, y) => { const A = parseInt(x.slice(1), 16), B = parseInt(y.slice(1), 16); const ch = s => Math.round(((A >> s) & 255) * (1 - k) + ((B >> s) & 255) * k);
      return `rgb(${ch(16)},${ch(8)},${ch(0)})`; }; return [m(a[0], b[0]), m(a[1], b[1]), m(a[2], b[2])]; }
  const wrap = (x, span) => ((x % span) + span) % span;

  function volcano(c, x, base, w, h, t) {
    c.fillStyle = '#5a3a3a'; c.beginPath(); c.moveTo(x - w / 2, base); c.lineTo(x - w * 0.09, base - h); c.lineTo(x + w * 0.09, base - h); c.lineTo(x + w / 2, base); c.fill();
    c.fillStyle = 'rgba(255,110,40,.85)'; c.beginPath(); c.moveTo(x - w * 0.09, base - h); c.lineTo(x + w * 0.09, base - h); c.lineTo(x + w * 0.02, base - h + 40); c.lineTo(x - w * 0.05, base - h + 24); c.fill();
    for (let i = 0; i < 6; i++) { const k = ((t * 0.15 + i / 6) % 1); c.fillStyle = `rgba(90,80,90,${0.45 * (1 - k)})`; D.ell(c, x + k * 70 + Math.sin(i) * 10, base - h - 20 - k * 150, 22 + k * 40, 16 + k * 26); c.fill(); }
  }
  function brachio(c, x, y, s, t) { // distant long-neck silhouette
    c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = 'rgba(40,60,50,.55)';
    D.ell(c, 0, 0, 40, 18); c.fill(); c.beginPath(); c.moveTo(25, -8); c.quadraticCurveTo(48, -40, 52, -78); c.lineTo(62, -80); c.quadraticCurveTo(56, -40, 36, 2); c.fill(); D.ell(c, 60, -82, 10, 6); c.fill();
    c.beginPath(); c.moveTo(-36, -2); c.quadraticCurveTo(-70, 4, -84, 16); c.quadraticCurveTo(-60, 6, -34, 8); c.fill();
    const l = Math.sin(t * 2) * 4; for (const [lx, d] of [[-24, l], [-12, -l], [16, -l], [28, l]]) c.fillRect(lx + d * 0.3, 8, 8, 26);
    c.restore();
  }
  function cycad(c, x, y, s) { // prehistoric palm
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = '#6b4a2a'; for (let i = 0; i < 6; i++) { D.ell(c, Math.sin(i) * 2, -i * 14, 9 - i * 0.6, 8); c.fill(); }
    c.strokeStyle = '#2f7a3a'; c.lineWidth = 5; c.lineCap = 'round';
    for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.42; c.beginPath(); c.moveTo(0, -80); c.quadraticCurveTo(Math.cos(a) * 40, -80 + Math.sin(a) * 30, Math.cos(a) * 70, -80 + Math.sin(a) * 10 + 20); c.stroke(); }
    c.restore();
  }
  function fern(c, x, y, s, col = '#3f8a3a') {
    c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = col; c.lineWidth = 3; c.lineCap = 'round';
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.5; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(Math.cos(a) * 14, Math.sin(a) * 24, Math.cos(a) * 26, Math.sin(a) * 22 + 6); c.stroke();
      for (let k = 1; k < 5; k++) { const px = Math.cos(a) * 26 * k / 5, py = (Math.sin(a) * 22 + 6) * k / 5 - k; c.beginPath(); c.moveTo(px, py); c.lineTo(px + 5, py - 5); c.moveTo(px, py); c.lineTo(px - 5, py - 3); c.stroke(); } }
    c.restore();
  }
  function scene(c, LW, t, score, groundX) {
    const [top, bot, hill] = skyFor(score);
    D.sky(c, LW, LH, top, bot, 0, GROUND_Y);
    const night = Math.max(0, Math.min(1, ((score / 15) % 4) - 1.5)) * (((score / 15) % 4) < 3.2 ? 1 : 0);
    if (night > 0) { c.globalAlpha = night; for (let i = 0; i < 60; i++) { c.fillStyle = '#fff'; c.fillRect((i * 97) % LW, (i * 53) % 260, 1.6, 1.6); } c.globalAlpha = 1; }
    c.fillStyle = 'rgba(255,240,200,.85)'; c.beginPath(); c.arc(LW * 0.8, 120, 34, 0, 7); c.fill();
    // pterosaur flock in the distance
    c.strokeStyle = 'rgba(40,40,50,.5)'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { const x = wrap(i * 230 - t * 30, LW + 200) - 100, y = 90 + i * 22 + Math.sin(t + i) * 6, f = Math.sin(t * 6 + i) * 4;
      c.beginPath(); c.moveTo(x - 10, y - f); c.quadraticCurveTo(x - 4, y - 4, x, y); c.quadraticCurveTo(x + 4, y - 4, x + 10, y - f); c.stroke(); }
    // volcanoes
    const vspan = LW + 700; for (let i = 0; i < 2; i++) volcano(c, wrap(260 + i * 520 - groundX * 0.08, vspan) - 200, 470, 380 + i * 80, 210 + i * 40, t + i * 3);
    // far jungle hills + long-necks
    c.fillStyle = hill; c.globalAlpha = 0.5; c.beginPath(); c.moveTo(0, GROUND_Y);
    for (let x = 0; x <= LW; x += 16) c.lineTo(x, 440 + Math.sin((x + groundX * 0.18) / 90) * 26 + Math.sin((x + groundX * 0.18) / 37) * 9); c.lineTo(LW, GROUND_Y); c.fill(); c.globalAlpha = 1;
    for (let i = 0; i < 2; i++) brachio(c, wrap(300 + i * 640 - groundX * 0.25, LW + 400) - 150, 470, 0.7, t);
    c.fillStyle = hill; c.beginPath(); c.moveTo(0, GROUND_Y); for (let x = 0; x <= LW; x += 12) c.lineTo(x, 505 + Math.sin((x + groundX * 0.45) / 60) * 14); c.lineTo(LW, GROUND_Y); c.fill();
    for (let i = 0; i < 6; i++) cycad(c, wrap(i * 210 - groundX * 0.6, LW + 300) - 100, GROUND_Y + 4, 0.8 + (i % 3) * 0.15);
    // ground: mud with grass and ferns
    const g = c.createLinearGradient(0, GROUND_Y, 0, LH); g.addColorStop(0, '#7a5a3a'); g.addColorStop(1, '#4a3320'); c.fillStyle = g; c.fillRect(0, GROUND_Y, LW, LH - GROUND_Y);
    c.fillStyle = '#5a9a3a'; c.fillRect(0, GROUND_Y, LW, 10); c.fillStyle = '#3f7a2e'; c.fillRect(0, GROUND_Y + 10, LW, 4);
    c.fillStyle = 'rgba(40,25,10,.35)'; for (let x = -wrap(groundX, 46); x < LW; x += 46) { D.ell(c, x + 12, GROUND_Y + 34, 9, 4); c.fill(); D.ell(c, x + 34, GROUND_Y + 56, 6, 3); c.fill(); }
    for (let x = -wrap(groundX, 90); x < LW + 40; x += 90) fern(c, x + 20, GROUND_Y + 6, 0.9);
  }
  // Giant prehistoric horsetail stalk: segmented like a pipe, with a frond whorl at the open end
  function pillar(c, x, y0, y1, w, cap) {
    const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#3f7a2e'); g.addColorStop(0.35, '#8fd06a'); g.addColorStop(1, '#2f5a22');
    c.fillStyle = g; c.fillRect(x, y0, w, y1 - y0); c.strokeStyle = D.INK; c.lineWidth = 3; c.strokeRect(x, y0, w, y1 - y0);
    // nodes
    const start = cap === 'top' ? y1 : y0;
    for (let k = 0; ; k++) { const y = cap === 'top' ? start - 30 - k * 58 : start + 30 + k * 58; if (y < y0 || y > y1) break;
      c.fillStyle = '#244a1a'; c.fillRect(x - 2, y - 4, w + 4, 8); c.fillStyle = '#c9a34a'; for (let i = 0; i < 6; i++) c.fillRect(x + 2 + i * (w - 4) / 6, y - 4, 3, 8); }
    c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(x + 8, y0, 5, y1 - y0);
    // cap ring and frond whorl
    const cy = cap === 'top' ? y1 - 22 : y0; D.rr(c, x - 7, cy, w + 14, 22, 8); const cg = c.createLinearGradient(x, 0, x + w, 0); cg.addColorStop(0, '#5a9a3a'); cg.addColorStop(0.4, '#a8e07a'); cg.addColorStop(1, '#3f7a2e'); c.fillStyle = cg; c.fill(); c.stroke();
    const fy = cap === 'top' ? y1 : y0, dirY = cap === 'top' ? 1 : -1;
    c.strokeStyle = '#4f9a36'; c.lineWidth = 3; c.lineCap = 'round';
    for (let i = 0; i < 7; i++) { const sx = x + w / 2, ang = (i - 3) * 0.35; c.beginPath(); c.moveTo(sx, fy); c.quadraticCurveTo(sx + Math.sin(ang) * 30, fy + dirY * 14, sx + Math.sin(ang) * 46, fy + dirY * (6 + Math.abs(ang) * 18)); c.stroke(); }
  }
  Arcade.register({
    id: 'flappy', name: 'Flappy Ptero', genre: 'One-tap flyer', color: '#7ee0ff', touch: 'tap', three: true, touchHint: 'Tap anywhere to flap',
    about: 'Fly a pterosaur through the gaps between giant prehistoric horsetail stalks, past smoking volcanoes and grazing long-necks. Every gap you pass is a point, and the sky turns to volcanic night as your score climbs.',
    controls: [['Flap', '<kbd>Space</kbd> <kbd>↑</kbd> <kbd>W</kbd> or click', '<kbd>A</kbd> / <kbd>✕</kbd>', 'Tap']],
    cheats: [
      { id: 'god', label: 'Ghost wings', desc: 'Fly through stalks and bounce off the ground.' },
      { id: 'wide', label: 'Wide gaps', desc: 'Makes every gap much taller.' },
      { id: 'skip', label: '+10 points', desc: 'Adds ten to your score.', action: true },
    ],
    music: { bpm: 120, root: 57, scale: [0, 2, 4, 7, 9], wave: 'triangle' },
    thumb(c, w, h, t) {
      c.save(); c.scale(w / 560, h / 315); scene(c, 560, t, 3, t * 120);
      pillar(c, 300 - (t * 60) % 300, 0, 180, 60, 'top'); pillar(c, 300 - (t * 60) % 300, 340, 560, 60, 'bottom');
      Sprites.draw(c, 'ptero', 170, 330 + Math.sin(t * 3) * 14, 110, { flap: t * 8 }); c.restore();
    },
    create(api) {
      const U = 40, wy = ly => (LH - ly) / U, wx = lx => lx / U;
      const { G, M, MG, part, glow } = TK;
      const st3 = api.stage({ fov: 36, sky: ['#6cc4c8', '#f3e6b0'], fog: ['#f3e6b0', 60, 280] });
      const { scene } = st3; st3.lights({ sky: '#fff4dc', ground: '#4f6a3a', hemi: 1.2, sun: '#ffe2b0', sunI: 2.4, sunPos: [-6, 22, 14], shadow: 30 });
      st3.sun.target.position.set(12, 2, 0);
      // ground slab, grass lip and mud
      const ground = part(scene, G.box, M('#6b4a2c', { flatShading: false }), [0, 0.5, -10], [400, 3, 30], [0, 0, 0], false); ground.receiveShadow = true;
      part(scene, G.box, M('#5a9a3a', { flatShading: false }), [0, 2.02, -10], [400, 0.12, 30], [0, 0, 0], false).receiveShadow = true;
      // canvas-drawn props as upright cards (cycads, ferns) and animated sprites (long-necks, distant pterosaurs)
      const cycTex = Stage.canvasTex(256, 256, (c) => { c.translate(128, 250); cycad(c, 0, 0, 2.6); });
      const fernTex = Stage.canvasTex(128, 96, (c) => { fern(c, 64, 92, 2.2); fern(c, 34, 94, 1.4, '#2f7a2e'); fern(c, 96, 94, 1.5, '#4f9a36'); });
      const items = [];
      const cardMat = t => new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide });
      const add = (o, z, wrapW) => { o.position.z = z; scene.add(o); items.push({ o, z, wrapW }); return o; };
      for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), cardMat(cycTex)); m.geometry.translate(0, 2.5, 0); m.position.set(i * 7 + Math.random() * 3, 2, 0); add(m, -5 - Math.random() * 6, 70); }
      for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.8), cardMat(fernTex)); m.geometry.translate(0, 0.9, 0); m.position.set(i * 4 + Math.random() * 2, 2, 0); add(m, 1.5 + Math.random() * 1.5, 64); }
      for (let i = 0; i < 14; i++) { const h = 6 + Math.random() * 8; const m = part(scene, G.ico2, M(i % 2 ? '#4f8a4a' : '#5f9a52'), [i * 14, 1, 0], [10 + Math.random() * 8, h, 8], [0, Math.random() * 3, 0], false); add(m, -30 - Math.random() * 15, 196); }
      const volc = [];
      for (let i = 0; i < 3; i++) { const g = new THREE.Group(); part(g, G.cone5, M('#5a3a3a'), [0, 18, 0], [26, 36, 22], [0, i, 0], false); part(g, G.cyl, MG('#ff6a2a', 2), [0, 35.6, 0], [4.2, 0.8, 4.2], [0, 0, 0], false);
        glow(g, '#ff7a3a', 22, 0.5, [0, 37, 0]); g.position.set(i * 90 + 20, 0, 0); add(g, -110 - i * 15, 270); volc.push({ g, smoke: [] });
        for (let k = 0; k < 6; k++) { const sm = new THREE.Mesh(G.sph, new THREE.MeshBasicMaterial({ color: '#6a6070', transparent: true, opacity: 0.4, depthWrite: false })); g.add(sm); volc[i].smoke.push(sm); } }
      const herd = []; for (let i = 0; i < 3; i++) { const sp = Models.create('bo', { height: 5, shadow: false, tint: '#2f4a40', castShadow: false, yaw: -0.3 }); sp.root.position.set(i * 30, 2, 0); add(sp.root, -22, 100); herd.push(sp); }
      const flock = []; for (let i = 0; i < 4; i++) { const sp = Models.create('ptero', { height: 1.2, shadow: false, tint: '#3a3048', castShadow: false, yaw: -0.2 }); sp.root.position.set(i * 9, 22 + i, 0); add(sp.root, -40, 60); flock.push(sp); }
      const sunM = new THREE.Mesh(G.disc, new THREE.MeshBasicMaterial({ color: '#fff4d8', fog: false })); sunM.scale.setScalar(7); scene.add(sunM); glow(sunM, '#ffe2a0', 6, 0.5);
      // effects: procedural hills, a mirror lake, pollen drifting in the sun, god rays from the sun
      const hills = FX.scrollTerrain(scene, { axis: 'x', tile: 240, d: 90, pos: [0, 1.6, -80], height: 26, scale: 0.018, ridge: 0.35, seed: 7,
        colors: { low: '#5f9a48', mid: '#4f8a40', high: '#7a8a5a', peak: '#c8c0a0', cliff: '#6a5a44' }, flat: (x, z) => Math.min(1, Math.max(0, (-z - 8) / 30)) });
      const lake = new THREE.Mesh(new THREE.PlaneGeometry(400, 7), M('#3a8ab0', { flatShading: false, roughness: 0.15, metalness: 0.1 })); lake.rotation.x = -Math.PI / 2; lake.position.set(0, 2.1, -20); scene.add(lake);
      const lakeMirror = FX.mirror(400, 7, { strength: 0.75, blur: 0.1, base: 0.3, tint: '#bfe8ff' }); lakeMirror.rotation.x = -Math.PI / 2; lakeMirror.position.set(0, 2.11, -20); scene.add(lakeMirror);
      const follow = new THREE.Group(); scene.add(follow);
      FX.particles(follow, { preset: 'dust', box: [8, 10, -2, 50, 16, 14], count: 150, color: ['#fff8d0', '#ffe8a0', '#ffffff'], wind: [-0.6, 0, 0], size: [0.05, 0.11] });
      let hillOff = 0;
      st3.fx = { sun: sunM, rays: 0.55, rayColor: '#ffe8b8', bloom: 0.55, threshold: 0.95 };
      // the pterosaur
      const hero = Models.create('ptero', { height: 1.25, shadow: false, yaw: -0.3 }); scene.add(hero.root);
      // horsetail stalks
      function stalk(len, capUp) {
        const g = new THREE.Group(), r = 0.72, mat = M('#6fb04a', { flatShading: false, roughness: 0.6 }), node = M('#2f5a22', { flatShading: false }), cap = M('#9fdc6a', { flatShading: false });
        part(g, G.cyl, mat, [0, len / 2, 0], [r, len, r]);
        for (let y = 1.4; y < len - 0.4; y += 1.45) part(g, G.torus, node, [0, capUp ? y : len - y, 0], [r * 1.05, r * 1.05, 2.2], [Math.PI / 2, 0, 0]);
        const cy = capUp ? len : 0; part(g, G.cyl, cap, [0, cy + (capUp ? -0.25 : 0.25), 0], [r * 1.22, 0.55, r * 1.22]);
        for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; part(g, G.cone, M('#4f9a36'), [Math.cos(a) * 0.5, cy + (capUp ? 0.55 : -0.55), Math.sin(a) * 0.5], [0.07, 1.1, 0.07], [capUp ? Math.sin(a) * 0.9 : Math.PI - Math.sin(a) * 0.9, 0, capUp ? -Math.cos(a) * 0.9 : Math.cos(a) * 0.9]); }
        g.traverse(m => { if (m.isMesh) m.castShadow = true; });
        return g;
      }
      // game state (logical units, same rules as before)
      let st = 'ready', t = 0, score = 0, deadT = 0, groundX = 0, speed = 165, next = 0, LW = 640, lastPhase = -1;
      const bird = { x: 150, y: 300, vy: 0, rot: 0, flap: 0 };
      let pipes = [];
      const gap = () => api.cheat('wide') ? 260 : Math.max(140, 172 - score * 0.6);
      function flap() { bird.vy = -470; bird.flap = 0.25; api.sfx('flap'); }
      function die() { if (st !== 'play') return; st = 'dead'; deadT = 0; api.sfx('hit'); api.rumble(0.6, 0.4, 200); bird.vy = Math.min(bird.vy, -200); }
      api.hud({ score: 0, chips: [] });
      const hint = () => api.inputMode() === 'touch' ? 'Tap to flap' : api.inputMode() === 'pad' ? 'Press A to flap' : 'Press Space to flap';
      api.prompt(`<b>Flappy Ptero</b>${hint()}`);
      return {
        update(dt) {
          t += dt; const tap = api.pressed('a') || api.pressed('up'); let mv = 0;
          if (st === 'ready') { bird.y = 300 + Math.sin(t * 3) * 10; mv = speed * dt; if (tap) { st = 'play'; flap(); next = LW + 60; api.prompt(null); } }
          else if (st === 'play') {
            if (tap) flap();
            bird.vy = Math.min(bird.vy + 1550 * dt, 640); bird.y += bird.vy * dt;
            mv = speed * dt; next -= mv;
            for (const p of pipes) p.x -= mv;
            if (next <= LW + 60) { const g = gap(), p = { x: next + 40, gy: 120 + Math.random() * (GROUND_Y - 240 - g) + g / 2, g, done: false };
              p.top = stalk(wy(-60) - wy(p.gy - g / 2), false); p.bot = stalk(wy(p.gy + g / 2) - wy(GROUND_Y) + 0.1, true); scene.add(p.top, p.bot); pipes.push(p); next += 245; }
            pipes = pipes.filter(p => { if (p.x > -120) return true; scene.remove(p.top, p.bot); return false; });
            for (const p of pipes) {
              if (!p.done && p.x + 30 < bird.x) { p.done = true; score++; api.sfx('coin'); speed = Math.min(240, 165 + score * 2); if (score % 15 === 0) api.banner('Score ' + score, ['Amber dusk', 'Volcanic night', 'Dawn', 'Morning'][(score / 15 - 1) % 4]); }
              const inX = bird.x + R - 4 > p.x && bird.x - R + 4 < p.x + 60, inGap = bird.y - R + 4 > p.gy - p.g / 2 && bird.y + R - 4 < p.gy + p.g / 2;
              if (inX && !inGap && !api.cheat('god')) die();
            }
            if (bird.y < -40) { bird.y = -40; bird.vy = 0; }
            if (bird.y + R > GROUND_Y) { if (api.cheat('god')) { bird.y = GROUND_Y - R; bird.vy = -520; } else { bird.y = GROUND_Y - R; die(); } }
          } else if (st === 'dead') {
            deadT += dt; bird.vy += 1800 * dt; bird.y = Math.min(GROUND_Y - R, bird.y + bird.vy * dt);
            if (deadT > 0.9) { st = 'done'; const medal = score >= 40 ? 'Gold' : score >= 20 ? 'Silver' : score >= 10 ? 'Bronze' : 'None';
              api.gameOver({ score, reason: 'Hit a horsetail stalk', title: 'Flappy Ptero', stats: [['Medal', medal]] }); }
          }
          groundX += mv;
          hillOff += mv / U * 0.25; hills.group.position.x = st3.target.x; hills.set(hillOff); lake.position.x = lakeMirror.position.x = follow.position.x = st3.target.x;
          for (const it of items) { it.o.position.x -= mv / U; const left = st3.target.x - 40 - (it.z < -60 ? 120 : 0); if (it.o.position.x < left) it.o.position.x += it.wrapW; }
          bird.rot = st === 'ready' ? 0 : Math.max(-0.5, Math.min(1.3, bird.vy / 500)); bird.flap = Math.max(0, bird.flap - dt);
          api.hud({ score, chips: [] });
        },
        render() {
          const v = api.view; LW = v.w / v.h * LH;
          st3.frame(v, LW / 2 / U, LH / 2 / U, LW / U, LH / U, { top: 0, bottom: 0, margin: 1 });
          // sky phase
          const ph = Math.floor(score / 3); if (ph !== lastPhase) { lastPhase = ph; const [a, b2] = skyFor(score); st3.setSky([a, b2]); scene.fog.color.set(b2);
            const night = ((score / 15) % 4) > 1.6 && ((score / 15) % 4) < 3.2; st3.hemi.intensity = night ? 0.7 : 1.2; st3.sun.intensity = night ? 1.2 : 2.4; }
          sunM.position.set(st3.target.x + 20, 26, -200);
          for (const p of pipes) { p.top.position.set(wx(p.x + 30), wy(p.gy - p.g / 2), 0); p.bot.position.set(wx(p.x + 30), wy(GROUND_Y), 0); }
          for (const vv of volc) vv.smoke.forEach((m, i) => { const k = (t * 0.12 + i / 6) % 1; m.position.set(k * 12, 38 + k * 22, 0); m.scale.setScalar(2 + k * 6); m.material.opacity = 0.45 * (1 - k); });
          herd.forEach((h, i) => h.update({ mode: 'run', speed: 0.35, yaw: -0.3 })); flock.forEach((f, i) => f.update({ mode: 'fly', flapRate: 2.6 + i * 0.3, vy: Math.sin(t + i) * 2, yaw: -0.2 }));
          hero.root.position.set(wx(bird.x), wy(bird.y) - 0.5, 0.3); hero.root.rotation.z = -bird.rot * 0.45;
          hero.update(st === 'play' ? { mode: 'fly', flapRate: bird.flap > 0 ? 7 : bird.vy > 250 ? 0.8 : 3.4, vy: -bird.vy / 60, yaw: -0.3 } : st === 'ready' ? { mode: 'fly', flapRate: 3, vy: Math.cos(t * 3) * 2, yaw: -0.3 } : { mode: 'dead', yaw: -0.3 });
          st3.render(v);
        },
        cheat(id) { if (id === 'skip') { score += 10; } },
        destroy() { api.prompt(null); },
      };
    },
  });
})();
