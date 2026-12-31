/* METEOR PINBALL — flippers, pop bumpers, slingshots, rollover lanes and a meteor crater kicker */
(() => {
  const LW = 480, LH = 830, BR = 10, G = 980;
  const LP = [140, 712], RP = [320, 712], FL = 74;
  const L_REST = 0.5, L_UP = -0.45, R_REST = Math.PI - 0.5, R_UP = Math.PI + 0.45;
  function arc(cx, cy, r, a0, a1, n) { const pts = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return pts; }
  const SEGS = [];
  const seg = (a, b, o = {}) => SEGS.push(Object.assign({ a, b, e: 0.45, kick: 0 }, o));
  const poly = (pts, o) => { for (let i = 0; i < pts.length - 1; i++) seg(pts[i], pts[i + 1], o); };
  poly([[30, 640], [30, 230]]);
  poly(arc(250, 230, 220, Math.PI, Math.PI * 2, 30));
  poly([[470, 230], [470, 800], [430, 800]]);
  seg([430, 800], [430, 300]);
  seg([430, 300], [470, 282], { oneway: true });
  seg([30, 640], [138, 708]); seg([430, 640], [322, 708]);
  // slingshots
  seg([78, 560], [78, 628]); seg([78, 628], [124, 660]); seg([80, 558], [126, 658], { kick: 300, sling: 'L' });
  seg([382, 560], [382, 628]); seg([382, 628], [336, 660]); seg([380, 558], [334, 658], { kick: 300, sling: 'R' });
  const BUMPERS = [{ x: 170, y: 232, r: 26 }, { x: 290, y: 232, r: 26 }, { x: 230, y: 312, r: 26 }, { x: 58, y: 430, r: 17 }, { x: 402, y: 430, r: 17 }];
  const POSTS = [{ x: 140, y: 120, r: 6 }, { x: 200, y: 120, r: 6 }, { x: 260, y: 120, r: 6 }, { x: 320, y: 120, r: 6 }];
  const LANES = [170, 230, 290], CRATER = { x: 74, y: 330, r: 15 };

  function drawTable(c, t, st) {
    const g = c.createLinearGradient(0, 0, 0, LH); g.addColorStop(0, '#1d0f3a'); g.addColorStop(1, '#2a0f24');
    c.fillStyle = g; c.beginPath(); c.moveTo(30, 640); c.lineTo(30, 230); c.arc(250, 230, 220, Math.PI, 0); c.lineTo(470, 800); c.lineTo(30, 800); c.closePath(); c.fill();
    // playfield art
    c.save(); c.globalAlpha = 0.18; c.strokeStyle = '#ff8a5c'; c.lineWidth = 2; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(230, 470, 60 + i * 26, 0, 7); c.stroke(); } c.restore();
    c.fillStyle = 'rgba(255,138,92,.12)'; D.text(c, 'METEOR', 230, 470, 30, 'rgba(255,138,92,.35)');
    // lanes
    LANES.forEach((x, i) => { const on = st.lanes[i]; c.fillStyle = on ? '#ffcf3f' : 'rgba(255,255,255,.15)'; if (on) { c.shadowColor = '#ffcf3f'; c.shadowBlur = 14; }
      D.rr(c, x - 9, 136, 18, 26, 6); c.fill(); c.shadowBlur = 0; D.mono(c, 'REX'[i], x, 150, 12, on ? '#2a1a00' : 'rgba(255,255,255,.5)'); });
    // crater kicker
    c.fillStyle = '#0a0612'; D.ell(c, CRATER.x, CRATER.y, 18, 18); c.fill(); c.strokeStyle = st.crater > 0 ? '#ff5a1f' : '#ff8a5c'; c.lineWidth = 3; c.shadowColor = '#ff5a1f'; c.shadowBlur = st.crater > 0 ? 20 : 6; c.stroke(); c.shadowBlur = 0;
    // walls (neon)
    c.lineCap = 'round'; c.shadowColor = '#7ee0ff'; c.shadowBlur = 8; c.strokeStyle = '#7ee0ff'; c.lineWidth = 4;
    for (const s of SEGS) { if (s.sling) continue; c.globalAlpha = s.oneway ? 0.4 : 1; c.beginPath(); c.moveTo(...s.a); c.lineTo(...s.b); c.stroke(); } c.globalAlpha = 1;
    // slingshots
    for (const side of ['L', 'R']) { const s = SEGS.find(x => x.sling === side); const fl = st.sling[side] > 0;
      c.fillStyle = fl ? 'rgba(255,207,63,.5)' : 'rgba(126,224,255,.15)'; c.beginPath(); c.moveTo(side === 'L' ? 78 : 382, 560); c.lineTo(side === 'L' ? 78 : 382, 628); c.lineTo(side === 'L' ? 124 : 336, 660); c.closePath(); c.fill();
      c.strokeStyle = fl ? '#ffcf3f' : '#ff8ad8'; c.shadowColor = c.strokeStyle; c.lineWidth = 5; c.beginPath(); c.moveTo(...s.a); c.lineTo(...s.b); c.stroke(); }
    c.shadowBlur = 0;
    // bumpers
    BUMPERS.forEach((b, i) => { const fl = st.bump[i] > 0;
      c.fillStyle = 'rgba(0,0,0,.35)'; D.ell(c, b.x + 3, b.y + 4, b.r, b.r); c.fill();
      c.fillStyle = fl ? '#fff2c0' : '#ff8a5c'; c.shadowColor = '#ff8a5c'; c.shadowBlur = fl ? 30 : 10; D.ell(c, b.x, b.y, b.r, b.r); c.fill(); c.shadowBlur = 0;
      c.fillStyle = fl ? '#ffcf3f' : '#3a1a4a'; D.ell(c, b.x, b.y, b.r * 0.62, b.r * 0.62); c.fill();
      c.fillStyle = '#fff'; if (b.r > 20) D.mono(c, '100', b.x, b.y + 1, 10, fl ? '#3a1a00' : '#ffcf3f'); });
    for (const p of POSTS) { c.fillStyle = '#c9bfd6'; D.ell(c, p.x, p.y, p.r, p.r); c.fill(); }
    // plunger
    const pull = st.charge * 26; c.fillStyle = '#3a2f4a'; c.fillRect(434, 800, 32, 30);
    c.strokeStyle = '#c9bfd6'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 6; i++) { const y = 802 + pull + i * (24 - pull) / 6; c.moveTo(438, y); c.lineTo(462, y + 2); } c.stroke();
    c.fillStyle = '#ff6b6b'; c.fillRect(436, 798 + pull, 28, 6);
  }
  function flipper(c, p, a, col) {
    c.save(); c.translate(p[0], p[1]); c.rotate(a); c.fillStyle = col; c.strokeStyle = D.INK; c.lineWidth = 2;
    c.beginPath(); c.arc(0, 0, 11, Math.PI / 2, Math.PI * 1.5); c.lineTo(FL, -5); c.arc(FL, 0, 5, -Math.PI / 2, Math.PI / 2); c.lineTo(0, 11); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#ff8a5c'; D.ell(c, 0, 0, 4, 4); c.fill(); c.restore();
  }

  Arcade.register({
    id: 'pinball', name: 'Meteor Pinball', genre: 'Pinball table', color: '#ff8ad8', touch: 'zones', three: true, zones: [[0, 0.5, ['left']], [0.5, 1, ['right', 'down']]],
    touchHint: 'Left side = left flipper · right side = right flipper and plunger',
    about: 'Hold the plunger to charge it and release to launch. Keep the ball alive with the flippers. Light R-E-X for a score multiplier, and sink the ball in the meteor crater for a big bonus.',
    controls: [['Left flipper', '<kbd>←</kbd> <kbd>A</kbd> <kbd>Q</kbd> <kbd>L-Shift</kbd>', '<kbd>LB</kbd> <kbd>LT</kbd> <kbd>←</kbd>', 'Left side'], ['Right flipper', '<kbd>→</kbd> <kbd>D</kbd> <kbd>E</kbd> <kbd>R-Shift</kbd>', '<kbd>RB</kbd> <kbd>RT</kbd> <kbd>→</kbd>', 'Right side'],
      ['Plunger: hold, release', '<kbd>↓</kbd> <kbd>Space</kbd>', '<kbd>A</kbd> <kbd>↓</kbd>', 'Hold right side']],
    cheats: [
      { id: 'save', label: 'Ball saver forever', desc: 'Drained balls come straight back.' },
      { id: 'multi', label: 'Multiball', desc: 'Launches an extra ball.', action: true },
      { id: 'points', label: '+10,000 points', desc: 'Adds ten thousand to your score.', action: true },
    ],
    music: { bpm: 126, root: 48, scale: [0, 3, 5, 7, 10], wave: 'sawtooth' },
    thumb(c, w, h, t) {
      c.fillStyle = '#12091f'; c.fillRect(0, 0, w, h); c.save(); c.translate(w / 2 - 70, -10); c.scale(0.3, 0.3);
      drawTable(c, t, { lanes: [1, 0, 1], bump: [Math.sin(t * 6) > 0.6 ? 1 : 0, 0, 0, 0, 0], sling: { L: 0, R: 0 }, charge: 0, crater: 0 });
      flipper(c, LP, L_REST, '#f6efe0'); flipper(c, RP, R_REST, '#f6efe0');
      c.fillStyle = '#e8ecf5'; D.ell(c, 230 + Math.cos(t * 2) * 90, 420 + Math.sin(t * 3) * 120, BR, BR); c.fill(); c.restore();
    },
    create(api) {
      let balls = [], ballNo = 1, score = 0, mult = 1, t = 0, charge = 0, saveT = 0, over = false;
      const st = { lanes: [0, 0, 0], bump: [0, 0, 0, 0, 0], sling: { L: 0, R: 0 }, charge: 0, crater: 0 };
      const fl = { L: { a: L_REST, w: 0 }, R: { a: R_REST, w: 0 } };
      let holdBall = null;
      function newBall(auto) { const b = { x: 450, y: 789, vx: 0, vy: 0, inLane: true }; balls.push(b); if (auto) { b.vy = -1500; b.inLane = false; api.sfx('launch'); } return b; }
      function add(n) { score += n * mult; }
      function segHit(b, ax, ay, bx, by, rad, e, kick, sv) {
        const dx = bx - ax, dy = by - ay; const tt = Math.max(0, Math.min(1, ((b.x - ax) * dx + (b.y - ay) * dy) / (dx * dx + dy * dy)));
        const px = ax + dx * tt, py = ay + dy * tt; let nx = b.x - px, ny = b.y - py; const d = Math.hypot(nx, ny);
        if (d >= BR + rad || d === 0) return false; nx /= d; ny /= d; b.x = px + nx * (BR + rad); b.y = py + ny * (BR + rad);
        const svx = sv ? sv(px, py)[0] : 0, svy = sv ? sv(px, py)[1] : 0; const vn = (b.vx - svx) * nx + (b.vy - svy) * ny;
        if (vn < 0) { b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; if (kick) { b.vx += nx * kick; b.vy += ny * kick; } return true; }
        return false;
      }
      function circHit(b, cx, cy, r, e, kick) {
        let nx = b.x - cx, ny = b.y - cy; const d = Math.hypot(nx, ny); if (d >= BR + r || d === 0) return false; nx /= d; ny /= d; b.x = cx + nx * (BR + r); b.y = cy + ny * (BR + r);
        const vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; } b.vx += nx * kick; b.vy += ny * kick; return true;
      }
      function stepBall(b, h) {
        if (b === holdBall) return;
        b.vy += G * h; const sp = Math.hypot(b.vx, b.vy); if (sp > 1900) { b.vx *= 1900 / sp; b.vy *= 1900 / sp; }
        b.x += b.vx * h; b.y += b.vy * h;
        for (const s of SEGS) {
          if (s.oneway && !(b.vy > 0 && b.y < Math.max(s.a[1], s.b[1]) && b.x > 430)) continue;
          if (segHit(b, s.a[0], s.a[1], s.b[0], s.b[1], 2, s.e, s.kick)) { if (s.sling) { st.sling[s.sling] = 0.15; add(10); api.sfx('bumper'); } }
        }
        BUMPERS.forEach((bp, i) => { if (circHit(b, bp.x, bp.y, bp.r, 0.6, 420)) { st.bump[i] = 0.15; add(100); api.sfx('bumper'); if (sparks) sparks.burst(new THREE.Vector3(b.x / 40, -b.y / 40, 0.5), 26, { color: '#ffcf3f', vel: [[-3, -3, 1], [3, 3, 5]] }); api.rumble(0.1, 0.3, 40); } });
        for (const p of POSTS) circHit(b, p.x, p.y, p.r, 0.5, 0);
        for (const [k, P, sign] of [['L', LP, 1], ['R', RP, -1]]) {
          const f = fl[k], tip = [P[0] + Math.cos(f.a) * FL, P[1] + Math.sin(f.a) * FL];
          segHit(b, P[0], P[1], tip[0], tip[1], 8, 0.25, 0, (px, py) => [-f.w * (py - P[1]), f.w * (px - P[0])]);
        }
        LANES.forEach((x, i) => { if (Math.abs(b.x - x) < 10 && Math.abs(b.y - 149) < 14 && !st.lanes[i] && b.vy < 0) { st.lanes[i] = 1; add(50); api.sfx('coin');
          if (st.lanes.every(Boolean)) { mult = Math.min(5, mult + 1); st.lanes = [0, 0, 0]; add(1000); api.banner('R-E-X!', `Multiplier ×${mult}`); api.sfx('win'); } } });
        if (!holdBall && Math.hypot(b.x - CRATER.x, b.y - CRATER.y) < CRATER.r && Math.hypot(b.vx, b.vy) < 900) { holdBall = b; b.x = CRATER.x; b.y = CRATER.y; b.vx = b.vy = 0; st.crater = 0.9; add(2500); api.banner('Meteor crater', '+' + 2500 * mult); api.sfx('explode'); api.rumble(0.6, 0.4, 200); }
        if (b.x < 430 && b.inLane && b.y < 300) b.inLane = false;
      }
      newBall();
      // ---------- 3D table ----------
      const U = 40; let lastSig = null;
      const { G: GEO, M, MG, ADD, part, glow } = TK;
      const st3 = api.stage({ fov: 34, sky: ['#06030c', '#140a22'] }); const scene = st3.scene;
      st3.lights({ sky: '#d8c8ff', ground: '#1a0a20', hemi: 0.8, sun: '#ffffff', sunI: 1.8, sunPos: [2, 2, 20], shadow: 14 });
      st3.sun.position.set(LW / 2 / U - 3, -LH / 2 / U + 4, 18); st3.sun.target.position.set(LW / 2 / U, -LH / 2 / U, 0);
      const artCanvas = document.createElement('canvas'); artCanvas.width = LW * 2; artCanvas.height = LH * 2;
      const artTex = new THREE.CanvasTexture(artCanvas); artTex.colorSpace = THREE.SRGBColorSpace; artTex.anisotropy = 8;
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(LW / U, LH / U), new THREE.MeshStandardMaterial({ map: artTex, transparent: true, roughness: 0.5, metalness: 0.1 }));
      floor.position.set(LW / 2 / U, -LH / 2 / U, 0); floor.receiveShadow = true; scene.add(floor);
      // effects: glass reflections over the playfield, star dust, light shafts from the top and sparks from bumpers
      const mirror = FX.mirror(LW / U, LH / U, { strength: 0.32, blur: 0.15, base: 0.12 }); mirror.position.set(LW / 2 / U, -LH / 2 / U, 0.005); scene.add(mirror);
      FX.backdrop(scene, { cx: LW / 2 / U, cy: -LH / 2 / U, w: LW / U * 5, h: LH / U * 3, holeW: LW / U + 1.2, holeH: LH / U + 1, z: -6, height: 6, seed: 31, ridge: 0.7,
        colors: { low: '#0a0614', mid: '#1c0e30', high: '#3a1a5a', peak: '#ff8ad8', cliff: '#140a20' }, colorMax: 5 });
      FX.particles(scene, { preset: 'dust', up: 'z', box: [LW / 2 / U, -LH / 2 / U, 2, LW / U, LH / U, 4], count: 120, color: ['#d8c8ff', '#ffd8f4', '#a8e4ff'] });
      var sparks = FX.particles(scene, { preset: 'sparks', up: 'z', ground: 0.05, count: 300 });
      st3.fx = { sun: new THREE.Vector3(LW / 2 / U, 2, -20), rays: 0.4, rayColor: '#e8c8ff', bloom: 0.95, threshold: 0.75 };
      const cab = part(scene, GEO.box, M('#1a0f2a', { flatShading: false }), [LW / 2 / U, -LH / 2 / U, -0.3], [LW / U + 1.2, LH / U + 1, 0.5], [0, 0, 0], false); cab.receiveShadow = true;
      const neon = MG('#7ee0ff', 1.3), pink = MG('#ff8ad8', 1.6);
      for (const sg of SEGS) { const [ax, ay] = sg.a, [bx, by] = sg.b, len = Math.hypot(bx - ax, by - ay) / U; if (len < 0.01) continue;
        const m = part(scene, GEO.box, sg.sling ? pink : sg.oneway ? ADD('#7ee0ff', 0.4) : neon, [(ax + bx) / 2 / U, -(ay + by) / 2 / U, 0.25], [len + 0.06, 0.12, 0.5], [0, 0, -Math.atan2(by - ay, bx - ax)]); }
      const capMat = MG('#ff8a5c', 1.2), capFlash = MG('#fff2c0', 3);
      const bumperMs = BUMPERS.map(b => { const g = new THREE.Group(); g.position.set(b.x / U, -b.y / U, 0); scene.add(g);
        part(g, GEO.cyl, M('#3a1a4a', { flatShading: false }), [0, 0, 0.3], [b.r / U * 0.8, 0.6, b.r / U * 0.8], [Math.PI / 2, 0, 0]);
        const cap = part(g, GEO.cyl, capMat, [0, 0, 0.66], [b.r / U, 0.14, b.r / U], [Math.PI / 2, 0, 0]); part(g, GEO.torus, MG('#ffcf3f', 1.5), [0, 0, 0.15], [b.r / U * 0.95, b.r / U * 0.95, 1.5], [0, 0, 0], false);
        return { g, cap }; });
      for (const pt of POSTS) part(scene, GEO.cyl, M('#c9bfd6', { metalness: 0.5, flatShading: false }), [pt.x / U, -pt.y / U, 0.25], [pt.r / U, 0.5, pt.r / U], [Math.PI / 2, 0, 0]);
      // flippers: extruded rounded bars pivoting at their base
      const fshape = new THREE.Shape(); { const r1 = 11 / U, r2 = 5 / U, L = FL / U; fshape.absarc(0, 0, r1, Math.PI / 2, Math.PI * 1.5, false); fshape.lineTo(L, -r2); fshape.absarc(L, 0, r2, -Math.PI / 2, Math.PI / 2, false); fshape.lineTo(0, r1); }
      const fgeo = new THREE.ExtrudeGeometry(fshape, { depth: 0.38, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 });
      const fmat = M('#f6efe0', { flatShading: false, roughness: 0.4 });
      const flMeshes = {}; for (const [k, P0] of [['L', LP], ['R', RP]]) { const m = new THREE.Mesh(fgeo, fmat); m.position.set(P0[0] / U, -P0[1] / U, 0.04); m.castShadow = true; scene.add(m);
        part(m, GEO.cyl, MG('#ff8a5c', 1.5), [0, 0, 0.42], [0.1, 0.06, 0.1], [Math.PI / 2, 0, 0], false); flMeshes[k] = m; }
      const ballMs = []; for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(GEO.sph, new THREE.MeshStandardMaterial({ color: '#f4f6fb', metalness: 0.35, roughness: 0.2, emissive: '#5a5a66' })); m.scale.setScalar(BR / U); m.castShadow = true; m.visible = false; scene.add(m); ballMs.push(m); }
      const plungerM = part(scene, GEO.box, M('#ff6b6b', { flatShading: false }), [450 / U, -800 / U, 0.2], [0.7, 0.16, 0.3], [0, 0, 0]);
      const craterRing = part(scene, GEO.torus, MG('#ff5a1f', 1.5), [CRATER.x / U, -CRATER.y / U, 0.06], [0.48, 0.48, 1.5], [0, 0, 0], false);
      return {
        update(dt) {
          if (over) return; t += dt; saveT -= dt;
          for (const k in st.bump) st.bump[k] -= dt; st.sling.L -= dt; st.sling.R -= dt;
          if (st.crater > 0) { st.crater -= dt; if (st.crater <= 0 && holdBall) { holdBall.vx = 260; holdBall.vy = -380; holdBall.y -= 20; holdBall.x += 20; holdBall = null; api.sfx('launch'); } }
          const lH = api.held('left') || api.held('l'), rH = api.held('right') || api.held('r');
          if (api.pressed('left') || api.pressed('l')) { api.sfx('flipper'); st.lanes.unshift(st.lanes.pop()); }
          if (api.pressed('right') || api.pressed('r')) { api.sfx('flipper'); st.lanes.push(st.lanes.shift()); }
          // plunger
          const laneBall = balls.find(b => b.inLane && b.y > 770 && Math.abs(b.vy) < 60);
          const plungeHeld = api.held('down') || api.held('a') || (api.inputMode() === 'touch' && api.held('right'));
          if (laneBall && plungeHeld) { charge = Math.min(1, charge + dt * 1.2); }
          else if (laneBall && charge > 0) { laneBall.vy = -(820 + charge * 900); charge = 0; saveT = 6; api.sfx('launch'); }
          else if (!laneBall) charge = 0;
          st.charge = charge;
          const N = 10, h = dt / N;
          for (let i = 0; i < N; i++) {
            for (const [k, held, up, rest] of [['L', lH, L_UP, L_REST], ['R', rH, R_UP, R_REST]]) {
              const f = fl[k], target = held ? up : rest, dir = Math.sign(target - f.a), speed = held ? 24 : 14;
              const na = f.a + dir * speed * h; const reached = dir > 0 ? na >= target : na <= target;
              if (reached || dir === 0) { f.a = target; f.w = 0; } else { f.a = na; f.w = dir * speed; }
            }
            for (const b of balls) stepBall(b, h);
          }
          // un-stick: a ball that sits still away from the plunger gets a nudge
          for (const b of balls) { if (b === holdBall || b.inLane) { b.still = 0; continue; }
            if (Math.hypot(b.vx, b.vy) < 45) { b.still = (b.still || 0) + dt; if (b.still > 0.8) { b.vx = (b.x < 230 ? 1 : -1) * (120 + Math.random() * 120); b.vy = -320; b.still = 0; api.sfx('bumper'); } } else b.still = 0; }
          // drains
          for (const b of balls) if (b.y > LH + 20) b.gone = true;
          const lost = balls.filter(b => b.gone).length; balls = balls.filter(b => !b.gone);
          if (lost && !balls.length) {
            if (saveT > 0 || api.cheat('save')) { api.banner('Ball saved', ''); newBall(); api.sfx('power'); }
            else { ballNo++; api.sfx('die'); api.rumble(0.6, 0.4, 200); mult = 1; if (ballNo > 3) { over = true; api.gameOver({ score, reason: 'Last ball drained', title: 'Meteor Pinball' }); return; } api.banner(`Ball ${ballNo}`, ''); newBall(); }
          }
          api.hud({ score, chips: [`Ball ${Math.min(ballNo, 3)}/3`, `×${mult}`, ...(saveT > 0 ? ['Ball save'] : []), ...(balls.length > 1 ? [`${balls.length} balls`] : [])] });
        },
        render() {
          const v = api.view; st3.frame(v, LW / 2 / U, -(LH / 2 + 10) / U, LW / U, (LH - 20) / U, { tilt: 0.62, margin: 1.02, top: v.top, bottom: 6 });
          // repaint the playfield art only when its lights change
          const sig = st.lanes.join('') + st.bump.map(b => b > 0 ? 1 : 0).join('') + (st.sling.L > 0 ? 1 : 0) + (st.sling.R > 0 ? 1 : 0) + (st.crater > 0 ? 1 : 0);
          if (sig !== lastSig) { lastSig = sig; const c = artCanvas.getContext('2d'); c.setTransform(2, 0, 0, 2, 0, 0); c.clearRect(0, 0, LW, LH); drawTable(c, t, Object.assign({}, st, { charge: 0 })); artTex.needsUpdate = true; }
          flMeshes.L.rotation.z = -fl.L.a; flMeshes.R.rotation.z = -fl.R.a;
          bumperMs.forEach((m, i) => { const f = st.bump[i] > 0; m.cap.material = f ? capFlash : capMat; m.g.scale.setScalar(f ? 1.12 : 1); });
          ballMs.forEach((m, i) => { const bl = balls[i]; m.visible = !!bl; if (bl) { m.position.set(bl.x / U, -bl.y / U, BR / U + 0.02); m.rotation.x += bl.vy * 0.0003; m.rotation.y += bl.vx * 0.0003; } });
          plungerM.position.y = -(800 + st.charge * 26) / U - 0.25;
          api.prompt(balls.some(bl => bl.inLane && bl.y > 770) && !charge ? (api.inputMode() === 'touch' ? 'Hold the right side to launch' : api.inputMode() === 'pad' ? 'Hold A to launch' : 'Hold ↓ or Space to launch') : null);
          st3.render(v);
        },
        destroy() { api.prompt(null); },
        cheat(id) { if (id === 'multi') newBall(true); if (id === 'points') score += 10000; },
      };
    },
  });
})();
