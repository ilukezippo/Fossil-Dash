/* AMBER BREAKER — paddle, ball and bricks, with power-ups */
(() => {
  const LW = 600, LH = 760, BW = 46, BH = 20, COLS = 12, TOP = 90, LEFT = (LW - COLS * (BW + 2)) / 2 + 1, PY = 712;
  const LEVELS = [
    ['............', '111111111111', '222222222222', '111111111111', '333333333333', '111111111111', '............'],
    ['S..........S', '.1122332211.', '.1122332211.', '..X......X..', '.3333333333.', '..11....11..', '............'],
    ['1.1.1.1.1.1.', '.2.2.2.2.2.2', '1.1.X.X.1.1.', '.2.2.2.2.2.2', '3S3S3S3S3S3S', '............', '111111111111'],
    ['....3333....', '...322223...', '..32111123..', '.321XXXX123.', '..32111123..', '...322223...', '....3333....'],
    ['SSSS....SSSS', '2222.XX.2222', '1111....1111', '....3333....', '1111....1111', '2222.XX.2222', 'SS..SSSS..SS'],
    ['X1X1X1X1X1X1', '232323232323', '1S1S1S1S1S1S', '333333333333', '222222222222', '111111111111', 'XXXXXXXXXXXX'],
  ];
  const ROWC = ['#ff6b6b', '#ff9f43', '#ffd35a', '#6fdc7a', '#3fd3e0', '#5a8cff', '#a77bff'];
  const PU = { W: ['#5a8cff', 'Wide'], M: ['#ffd35a', 'Multi'], S: ['#6fdc7a', 'Slow'], L: ['#ff6b6b', 'Laser'], C: ['#a77bff', 'Catch'], '+': ['#ff8ad8', 'Life'] };

  function drawBrick(c, b, t) {
    const x = LEFT + b.c * (BW + 2), y = TOP + b.r * (BH + 2);
    if (b.k === 'S') { const g = c.createLinearGradient(x, y, x, y + BH); g.addColorStop(0, '#dfe4f2'); g.addColorStop(1, '#7c84a0'); c.fillStyle = g; D.rr(c, x, y, BW, BH, 4); c.fill();
      c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(x + 4, y + 3, BW - 8, 2); return; }
    const col = b.k === 'X' ? '#ff4d4d' : ROWC[b.r % ROWC.length];
    const g = c.createLinearGradient(x, y, x, y + BH); g.addColorStop(0, D.shade(col, 0.3)); g.addColorStop(1, D.shade(col, -0.2));
    c.fillStyle = g; D.rr(c, x, y, BW, BH, 5); c.fill();
    if (b.k === 'X') { c.shadowColor = '#ff4d4d'; c.shadowBlur = 10 + Math.sin(t * 8) * 4; c.fillStyle = '#fff2c0'; D.ell(c, x + BW / 2, y + BH / 2, 5, 5); c.fill(); c.shadowBlur = 0; }
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x + 5, y + 3, BW - 10, 3);
    if (b.hp < b.max) { c.strokeStyle = 'rgba(30,20,30,.7)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + 10, y + 2); c.lineTo(x + 18, y + 10); c.lineTo(x + 14, y + 18); if (b.hp < b.max - 1) { c.moveTo(x + 34, y + 3); c.lineTo(x + 28, y + 12); c.lineTo(x + 36, y + 18); } c.stroke(); }
  }

  Arcade.register({
    id: 'breaker', name: 'Amber Breaker', genre: 'Brick breaker', color: '#ffd35a', touch: 'pointer', three: true, touchHint: 'Drag to move · tap to launch or fire',
    about: 'Bounce the amber orb off your paddle to break every brick. Grey steel bricks never break. Red bricks explode. Catch falling capsules for power-ups.',
    controls: [['Move paddle', '<kbd>←</kbd> <kbd>→</kbd> or mouse', '<kbd>D-pad</kbd> / stick', 'Drag'], ['Launch · fire laser', '<kbd>Space</kbd> or click', '<kbd>A</kbd>', 'Tap']],
    cheats: [
      { id: 'floor', label: 'Safety floor', desc: 'The orb bounces off the bottom instead of being lost.' },
      { id: 'wide', label: 'Wide paddle', desc: 'Your paddle is always extra wide.' },
      { id: 'laser', label: 'Laser always on', desc: 'Fire lasers at any time.' },
      { id: 'skip', label: 'Skip level', desc: 'Jumps to the next brick layout.', action: true },
    ],
    music: { bpm: 128, root: 50, scale: [0, 3, 5, 7, 10], wave: 'square' },
    thumb(c, w, h, t) {
      c.fillStyle = '#0f1024'; c.fillRect(0, 0, w, h); c.save(); c.translate(w / 2 - 150, 10); c.scale(0.5, 0.5);
      LEVELS[0].forEach((row, r) => [...row].forEach((k, cc) => k !== '.' && drawBrick(c, { r, c: cc, k, hp: 1, max: 1 }, t))); c.restore();
      const px = w / 2 + Math.sin(t * 1.5) * 60; c.fillStyle = '#f6efe0'; D.rr(c, px - 30, h - 22, 60, 9, 5); c.fill();
      c.shadowColor = '#ffb52e'; c.shadowBlur = 12; c.fillStyle = '#ffc24a'; D.ell(c, px + Math.cos(t * 3) * 40, h - 60 - Math.abs(Math.sin(t * 3)) * 40, 6, 6); c.fill(); c.shadowBlur = 0;
    },
    create(api) {
      let level = 0, lives = 3, score = 0, bricks, balls, pad, caps, bolts, parts, eff, t = 0, laserCd = 0, over = false, lastPtrX = null, round = 0;
      const padW = () => (api.cheat('wide') || eff.W > 0) ? 160 : 100;
      function load() {
        bricks = []; LEVELS[level].forEach((row, r) => [...row].forEach((k, cc) => { if (k === '.') return; const hp = k === 'S' ? Infinity : k === 'X' ? 1 : +k; bricks.push({ r, c: cc, k, hp, max: hp }); }));
        pad = { x: LW / 2 }; caps = []; bolts = []; parts = []; eff = { W: 0, S: 0, L: 0, C: 0 }; serve(); api.banner(`Level ${level + 1 + round * LEVELS.length}`, round ? 'Faster' : '');
      }
      function serve() { balls = [{ x: pad.x, y: PY - 10, vx: 0, vy: 0, stuck: true, off: 0, trail: [] }]; }
      const baseSpeed = () => (380 + round * 60 + Math.min(160, t * 2)) * (eff.S > 0 ? 0.65 : 1);
      function launch(b) { const a = (b.off / (padW() / 2)) * 1.0 || -0.25; const sp = baseSpeed(); b.vx = Math.sin(a) * sp; b.vy = -Math.cos(a) * sp; b.stuck = false; api.sfx('paddle'); }
      function hitBrick(b, ball) {
        if (b.k === 'S') { api.sfx('bounce'); return; }
        b.hp--; score += 10; api.sfx('brick');
        if (b.hp <= 0) {
          const x = LEFT + b.c * (BW + 2) + BW / 2, y = TOP + b.r * (BH + 2) + BH / 2; bricks = bricks.filter(o => o !== b); score += 40;
          if (sparks) sparks.burst(new THREE.Vector3(x / U, -y / U, 0.3), 30, { color: b.k === 'X' ? '#ff4d4d' : ROWC[b.r % ROWC.length], vel: [[-3, -3, 1], [3, 3, 6]] });
          for (let i = 0; i < 10; i++) parts.push({ x, y, vx: (Math.random() - 0.5) * 300, vy: (Math.random() - 0.5) * 300, l: 0.6, col: b.k === 'X' ? '#ff4d4d' : ROWC[b.r % ROWC.length] });
          if (Math.random() < 0.16) { const keys = Object.keys(PU); caps.push({ x, y, k: keys[Math.floor(Math.random() * keys.length)] }); }
          if (b.k === 'X') { api.sfx('explode'); api.rumble(0.5, 0.3, 120); const near = bricks.filter(o => o.k !== 'S' && Math.abs(o.r - b.r) <= 1 && Math.abs(o.c - b.c) <= 1); near.forEach(o => { o.hp = 1; hitBrick(o); }); }
        }
      }
      function step(ball, dt) {
        ball.x += ball.vx * dt; ball.y += ball.vy * dt; const r = 7;
        if (ball.x < r) { ball.x = r; ball.vx = Math.abs(ball.vx); api.sfx('bounce'); } if (ball.x > LW - r) { ball.x = LW - r; ball.vx = -Math.abs(ball.vx); api.sfx('bounce'); }
        if (ball.y < 50 + r) { ball.y = 50 + r; ball.vy = Math.abs(ball.vy); api.sfx('bounce'); }
        if (api.cheat('floor') && ball.y > LH - 20) { ball.y = LH - 20; ball.vy = -Math.abs(ball.vy); api.sfx('bounce'); }
        // paddle
        const pw = padW(); if (ball.vy > 0 && ball.y + r > PY - 8 && ball.y < PY + 8 && Math.abs(ball.x - pad.x) < pw / 2 + r) {
          const off = clamp((ball.x - pad.x) / (pw / 2), -1, 1); const a = off * 1.05, sp = Math.max(baseSpeed(), Math.hypot(ball.vx, ball.vy));
          ball.vx = Math.sin(a) * sp; ball.vy = -Math.cos(a) * sp; ball.y = PY - 8 - r; api.sfx('paddle');
          if (eff.C > 0) { ball.stuck = true; ball.off = ball.x - pad.x; ball.trail.length = 0; }
        }
        // bricks
        for (const b of bricks) {
          const bx = LEFT + b.c * (BW + 2), by = TOP + b.r * (BH + 2);
          const cx = clamp(ball.x, bx, bx + BW), cy = clamp(ball.y, by, by + BH), dx = ball.x - cx, dy = ball.y - cy;
          if (dx * dx + dy * dy < r * r) {
            const ox = Math.min(ball.x + r - bx, bx + BW - (ball.x - r)), oy = Math.min(ball.y + r - by, by + BH - (ball.y - r));
            if (ox < oy) { ball.vx = ball.x < bx + BW / 2 ? -Math.abs(ball.vx) : Math.abs(ball.vx); } else { ball.vy = ball.y < by + BH / 2 ? -Math.abs(ball.vy) : Math.abs(ball.vy); }
            hitBrick(b, ball); break;
          }
        }
      }
      const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
      const U = 40, wx = lx => lx / U, wy = ly => -ly / U; let framed = false;
      const { G, M, MG, ADD, part, glow } = TK;
      const st3 = api.stage({ fov: 38, sky: ['#090a1c', '#16163a'] }); const scene = st3.scene;
      st3.lights({ sky: '#c8d0ff', ground: '#1a1a30', hemi: 0.75, sun: '#ffffff', sunI: 1.6, sunPos: [4, 4, 16], shadow: 14 });
      st3.sun.target.position.set(LW / 2 / U, -LH / 2 / U, 0); st3.sun.position.set(LW / 2 / U - 4, -LH / 2 / U + 6, 16);
      const floorTex = Stage.canvasTex(300, 380, (c, w, h) => { c.fillStyle = '#121232'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,211,90,.08)'; for (let x = 0; x < w; x += 15) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } });
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(LW / U, (LH - 40) / U), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.9 })); floor.position.set(LW / 2 / U, -(LH / 2 + 20) / U, 0); floor.receiveShadow = true; scene.add(floor);
      // effects: amber canyon below, mirror-polished floor, dust in the light, sparks from bricks
      const fw = LW / U, fh = (LH - 40) / U, fcx = LW / 2 / U, fcy = -(LH / 2 + 20) / U;
      FX.backdrop(scene, { cx: fcx, cy: fcy, w: fw * 5, h: fh * 4, holeW: fw, holeH: fh, z: -9, height: 9, seed: 12, ridge: 0.6,
        colors: { low: '#1a1030', mid: '#3a2238', high: '#7a4a30', peak: '#ffc06a', cliff: '#2a1a28' }, colorMax: 7 });
      const mirror = FX.mirror(fw, fh, { strength: 0.55, blur: 0.2, base: 0.15 }); mirror.position.set(fcx, fcy, 0.004); scene.add(mirror);
      FX.particles(scene, { preset: 'dust', up: 'z', box: [fcx, fcy, 2, fw + 2, fh + 2, 4], count: 160, color: ['#ffe2a8', '#ffd27a', '#ffb52e'] });
      var sparks = FX.particles(scene, { preset: 'sparks', up: 'z', ground: 0.05, count: 400 });
      st3.fx = { sun: new THREE.Vector3(fcx, 4, -25), rays: 0.5, rayColor: '#ffd8a0', bloom: 0.85, threshold: 0.8 };
      const wallM = MG('#ffd35a', 0.8); for (const [x, y, w, h] of [[-0.15, -(LH / 2 + 20) / U, 0.3, (LH - 40) / U], [LW / U + 0.15, -(LH / 2 + 20) / U, 0.3, (LH - 40) / U], [LW / 2 / U, -40 / U + 0.15, LW / U + 0.6, 0.3]]) part(scene, G.box, wallM, [x, y, 0.3], [w, h, 0.6], [0, 0, 0]);
      const floorGlow = part(scene, G.box, ADD('#7ee0ff', 0.5), [LW / 2 / U, wy(LH - 14), 0.1], [LW / U, 0.08, 0.2], [0, 0, 0], false);
      const brickM = new THREE.InstancedMesh(G.box, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35, metalness: 0.1 }), 120); brickM.castShadow = brickM.receiveShadow = true; brickM.frustumCulled = false; scene.add(brickM);
      for (let i = 0; i < 120; i++) brickM.setColorAt(i, new THREE.Color('#ffffff'));
      const padM = new THREE.Group(); scene.add(padM); const padBody = part(padM, G.capsule, M('#f6efe0', { flatShading: false, roughness: 0.4 }), [0, 0, 0], [0.34, 2, 0.34], [0, 0, Math.PI / 2]);
      const padCore = part(padM, G.box, MG('#ffb52e', 2), [0, 0, 0.12], [0.7, 0.16, 0.12], [0, 0, 0], false);
      const ballMs = [], trailMs = [], capMs = [], boltMs = [], partMs = [];
      for (let i = 0; i < 12; i++) { const m = part(scene, G.sph, MG('#ffd27a', 1.6), [0, 0, 0], 7 / U); glow(m, '#ffb52e', 6, 0.7); m.visible = false; ballMs.push(m); }
      for (let i = 0; i < 60; i++) { const m = part(scene, G.sph, ADD('#ffb52e', 0.35), [0, 0, 0], 0.1, [0, 0, 0], false); m.visible = false; trailMs.push(m); }
      const capMats = {}, letterMats = {}; for (const k in PU) { capMats[k] = M(PU[k][0], { flatShading: false, emissive: PU[k][0], emissiveIntensity: 0.4 }); letterMats[k] = new THREE.MeshBasicMaterial({ map: Stage.canvasTex(64, 64, (c) => { c.fillStyle = '#120d1c'; c.font = 'bold 44px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(k, 32, 34); }), transparent: true }); }
      for (let i = 0; i < 8; i++) { const g = new THREE.Group(); const body = new THREE.Mesh(G.capsule, capMats.W); body.scale.set(0.4, 0.5, 0.4); body.rotation.z = Math.PI / 2; g.add(body);
        const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), letterMats.W); lbl.position.z = 0.42; g.add(lbl); g.visible = false; scene.add(g); capMs.push(g); }
      for (let i = 0; i < 20; i++) { const m = part(scene, G.box, MG('#ff6b6b', 2.5), [0, 0, 0], [0.08, 0.36, 0.08], [0, 0, 0], false); m.visible = false; boltMs.push(m); }
      const pmats = {}; const partMat = c => pmats[c] || (pmats[c] = M(c)); for (let i = 0; i < 80; i++) { const m = part(scene, G.box, partMat('#fff'), [0, 0, 0], 0.13, [0, 0, 0], false); m.visible = false; partMs.push(m); }
      load();
      return {
        update(dt) {
          if (over) return; t += dt; laserCd -= dt; for (const k in eff) eff[k] = Math.max(0, eff[k] - dt);
          // paddle control
          const p = api.pointer(); const pw = padW();
          if (framed && (p.down || (p.mouse && lastPtrX !== null && p.sx !== lastPtrX))) pad.x = st3.unproject(api.view, p.sx, p.sy, 0).x * U; lastPtrX = p.sx;
          const dir = (api.held('right') ? 1 : 0) - (api.held('left') ? 1 : 0); pad.x += dir * 720 * dt;
          pad.x = clamp(pad.x, pw / 2, LW - pw / 2);
          const fire = api.pressed('a');
          for (const b of balls) if (b.stuck) { b.x = pad.x + b.off; b.y = PY - 15; b.trail.length = 0; if (fire) launch(b); }
          if (fire && (eff.L > 0 || api.cheat('laser')) && laserCd <= 0 && !balls.some(b => b.stuck)) { bolts.push({ x: pad.x - pw / 2 + 8, y: PY - 10 }, { x: pad.x + pw / 2 - 8, y: PY - 10 }); laserCd = 0.25; api.sfx('laser'); }
          for (const b of balls) if (!b.stuck) { b.trail.push([b.x, b.y]); if (b.trail.length > 8) b.trail.shift(); for (let i = 0; i < 4; i++) step(b, dt / 4); }
          balls = balls.filter(b => b.y < LH + 20);
          if (!balls.length) { lives--; api.sfx('die'); api.rumble(0.7, 0.5, 250); if (lives <= 0) { over = true; api.gameOver({ score, reason: 'Out of orbs', title: 'Amber Breaker', stats: [['Level', level + 1 + round * LEVELS.length]] }); return; } eff = { W: 0, S: 0, L: 0, C: 0 }; serve(); }
          for (const bo of bolts) { bo.y -= 900 * dt; for (const b of bricks) { const bx = LEFT + b.c * (BW + 2), by = TOP + b.r * (BH + 2); if (bo.x > bx && bo.x < bx + BW && bo.y > by && bo.y < by + BH) { hitBrick(b); bo.y = -99; break; } } }
          bolts = bolts.filter(b => b.y > 40);
          for (const cp of caps) { cp.y += 150 * dt; if (cp.y > PY - 12 && cp.y < PY + 12 && Math.abs(cp.x - pad.x) < padW() / 2 + 14) { cp.y = 9999; api.sfx('power'); score += 100;
            if (cp.k === 'M') { const src = balls[0]; for (let i = 0; i < 2; i++) balls.push({ x: src.x, y: src.y, vx: (i ? 1 : -1) * 220, vy: -300, stuck: false, off: 0, trail: [] }); }
            else if (cp.k === '+') lives++; else eff[cp.k] = 12; api.toast(PU[cp.k][1]); } }
          caps = caps.filter(c => c.y < LH);
          for (const pt of parts) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 500 * dt; pt.l -= dt; } parts = parts.filter(p => p.l > 0);
          if (!bricks.some(b => b.k !== 'S')) { score += 500; api.sfx('win'); level++; if (level >= LEVELS.length) { level = 0; round++; } load(); }
          const chips = [`Level ${level + 1 + round * LEVELS.length}`, `Orbs ${lives}`]; for (const k of ['W', 'S', 'L', 'C']) if (eff[k] > 0) chips.push(`${PU[k][1]} ${Math.ceil(eff[k])}s`);
          api.hud({ score, chips });
        },
        render() {
          const v = api.view; st3.frame(v, LW / 2 / U, -(LH / 2 + 20) / U, LW / U, (LH - 40) / U, { tilt: 0.42, margin: 1.05, bottom: 12 }); framed = true;
          // bricks
          const o = new THREE.Object3D(), col = new THREE.Color(); let n = 0;
          for (const br of bricks) { o.position.set(wx(LEFT + br.c * (BW + 2) + BW / 2), wy(TOP + br.r * (BH + 2) + BH / 2), 0.25); o.scale.set(BW / U - 0.04, BH / U - 0.04, 0.5); o.updateMatrix(); brickM.setMatrixAt(n, o.matrix);
            const base = br.k === 'S' ? '#c8cede' : br.k === 'X' ? '#ff4d4d' : ROWC[br.r % ROWC.length]; col.set(base); if (br.hp < br.max && br.k !== 'S') col.multiplyScalar(0.55 + 0.45 * br.hp / br.max); brickM.setColorAt(n, col); n++; }
          brickM.count = n; brickM.instanceMatrix.needsUpdate = true; if (brickM.instanceColor) brickM.instanceColor.needsUpdate = true;
          // paddle
          const pw = padW(); padM.position.set(wx(pad.x), wy(PY), 0.25); padBody.scale.set(0.34, pw / U - 0.68, 0.34); padCore.material = (eff.L > 0 || api.cheat('laser')) ? MG('#ff6b6b', 2) : eff.C > 0 ? MG('#a77bff', 2) : MG('#ffb52e', 2);
          // balls + trails
          ballMs.forEach((m, i) => { const bl = balls[i]; m.visible = !!bl; if (bl) m.position.set(wx(bl.x), wy(bl.y), 0.22); });
          let ti = 0; for (const bl of balls) if (!bl.stuck) bl.trail.forEach(([x, y], i) => { const m = trailMs[ti++]; if (!m) return; m.visible = true; m.position.set(wx(x), wy(y), 0.2); m.scale.setScalar(0.06 + 0.12 * i / bl.trail.length); });
          for (; ti < trailMs.length; ti++) trailMs[ti].visible = false;
          // capsules, bolts, particles
          capMs.forEach((m, i) => { const cp = caps[i]; m.visible = !!cp; if (cp) { m.position.set(wx(cp.x), wy(cp.y), 0.3); m.rotation.x = t * 3; m.children[0].material = capMats[cp.k]; m.children[1].material = letterMats[cp.k]; } });
          boltMs.forEach((m, i) => { const bo = bolts[i]; m.visible = !!bo; if (bo) m.position.set(wx(bo.x), wy(bo.y), 0.25); });
          partMs.forEach((m, i) => { const pt = parts[i]; m.visible = !!pt; if (pt) { m.position.set(wx(pt.x), wy(pt.y), 0.3); m.material = partMat(pt.col); m.rotation.set(t * 5, t * 4, 0); } });
          floorGlow.visible = api.cheat('floor');
          api.prompt(balls.some(bl => bl.stuck) ? (api.inputMode() === 'touch' ? 'Tap to launch' : api.inputMode() === 'pad' ? 'Press A to launch' : 'Space or click to launch') : null);
          st3.render(v);
        },
        destroy() { api.prompt(null); },
        cheat(id) { if (id === 'skip') { level++; if (level >= LEVELS.length) { level = 0; round++; } load(); } },
      };
    },
  });
})();
