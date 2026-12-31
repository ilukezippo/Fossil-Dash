/* NEON SNAKE — the classic snake game with smooth movement and a modern neon look */
(() => {
  const GW = 24, GH = 15, C = 30;
  function board(c, t) {
    const g = c.createLinearGradient(0, 0, GW * C, GH * C); g.addColorStop(0, '#101a2e'); g.addColorStop(1, '#170f2c');
    D.rr(c, -10, -10, GW * C + 20, GH * C + 20, 22); c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(80,255,200,.35)'; c.lineWidth = 2; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.07)'; for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { c.beginPath(); c.arc(x * C + C / 2, y * C + C / 2, 1.6, 0, 7); c.fill(); }
  }
  function snakeBody(c, pts, t, dead) {
    if (pts.length < 1) return;
    // body: stroke the path in pieces so the gradient runs head → tail
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (let pass = 0; pass < 2; pass++) {
      for (let i = pts.length - 1; i > 0; i--) {
        const [ax, ay] = pts[i], [bx, by] = pts[i - 1]; if (Math.hypot(ax - bx, ay - by) > C * 1.5) continue;
        const k = 1 - i / pts.length, w = C * (0.55 + 0.25 * k);
        c.strokeStyle = pass === 0 ? 'rgba(60,255,190,.18)' : (dead ? '#5a6a80' : `hsl(${160 - k * 60}, 85%, ${50 + k * 12}%)`);
        c.lineWidth = pass === 0 ? w + 12 : w; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
      }
    }
    for (let i = 3; i < pts.length; i += 3) { const [x, y] = pts[i]; c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.arc(x, y, C * 0.1, 0, 7); c.fill(); }
  }
  function head(c, x, y, dir, t, dead) {
    c.save(); c.translate(x, y); c.rotate(Math.atan2(dir[1], dir[0]));
    c.fillStyle = dead ? '#6a7a90' : '#b6ff8a'; c.shadowColor = '#5cffc0'; c.shadowBlur = dead ? 0 : 18; c.beginPath(); c.ellipse(0, 0, C * 0.55, C * 0.46, 0, 0, 7); c.fill(); c.shadowBlur = 0;
    if (!dead && Math.sin(t * 9) > 0.4) { c.strokeStyle = '#ff5a8a'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(C * 0.5, 0); c.lineTo(C * 0.8, 0); c.lineTo(C * 0.9, -4); c.moveTo(C * 0.8, 0); c.lineTo(C * 0.9, 4); c.stroke(); }
    for (const s of [-1, 1]) { c.fillStyle = '#fff'; c.beginPath(); c.arc(C * 0.15, s * C * 0.2, C * 0.13, 0, 7); c.fill(); c.fillStyle = '#10132a';
      if (dead) { c.fillRect(C * 0.08, s * C * 0.2 - 1, C * 0.15, 2); } else { c.beginPath(); c.arc(C * 0.2, s * C * 0.2, C * 0.07, 0, 7); c.fill(); } }
    c.restore();
  }
  function fruit(c, x, y, t) {
    const p = 1 + Math.sin(t * 5) * 0.08; c.save(); c.translate(x, y); c.scale(p, p);
    c.shadowColor = '#ff4d8d'; c.shadowBlur = 20; const g = c.createRadialGradient(-4, -4, 1, 0, 0, C * 0.38); g.addColorStop(0, '#ffc0d6'); g.addColorStop(1, '#ff2e74');
    c.fillStyle = g; c.beginPath(); c.arc(0, 2, C * 0.34, 0, 7); c.fill(); c.shadowBlur = 0;
    c.fillStyle = '#5cffc0'; c.beginPath(); c.ellipse(5, -10, 6, 3, -0.6, 0, 7); c.fill(); c.restore();
  }
  function star(c, x, y, t, left) {
    c.save(); c.translate(x, y); c.rotate(t * 2); c.shadowColor = '#ffd84a'; c.shadowBlur = 22; c.fillStyle = '#ffd84a'; c.beginPath();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? C * 0.2 : C * 0.48, a = i / 10 * Math.PI * 2 - Math.PI / 2; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.shadowBlur = 0; c.restore();
    c.strokeStyle = 'rgba(255,216,74,.8)'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, C * 0.66, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left); c.stroke();
  }

  Arcade.register({
    id: 'snake', name: 'Neon Snake', genre: 'Classic snake', color: '#5cffc0', touch: 'swipe', three: true, touchHint: 'Swipe to turn',
    about: 'Eat to grow longer. Do not hit the walls or your own tail. Every fifth fruit a golden star appears for a few seconds. Catch it fast for more points. The snake speeds up as you grow.',
    controls: [['Turn', '<kbd>Arrows</kbd> <kbd>WASD</kbd>', '<kbd>D-pad</kbd> / stick', 'Swipe'], ['Start', 'Any direction', 'Any direction', 'Swipe']],
    cheats: [
      { id: 'ghost', label: 'Ghost snake', desc: 'Pass through walls and your own tail.' },
      { id: 'grow', label: 'Grow by 10', desc: 'Adds ten segments right away.', action: true },
      { id: 'bug', label: 'Spawn a star', desc: 'Calls the golden bonus star now.', action: true },
    ],
    music: { bpm: 112, root: 50, scale: [0, 3, 5, 7, 10], wave: 'triangle' },
    thumb(c, w, h, t) {
      c.fillStyle = '#0d1222'; c.fillRect(0, 0, w, h); c.save(); c.translate(w / 2 - 150, 22); c.scale(0.42, 0.42); board(c, t);
      const pts = []; for (let i = 0; i < 14; i++) { const a = t * 1.5 - i * 0.22; pts.push([360 + Math.cos(a) * 200, 225 + Math.sin(a * 2) * 110]); }
      snakeBody(c, pts, t); head(c, pts[0][0], pts[0][1], [Math.cos(t * 1.5 + 1.6), Math.sin(t * 3 + 1.6)], t); fruit(c, 560, 120, t); c.restore();
    },
    create(api) {
      let st = 'ready', snake, prev, dir, queue, food, bug, eaten, score, level, acc, t = 0, grow, deadT = 0, parts = [], alive = true;
      function reset() { snake = [[8, 7], [7, 7], [6, 7], [5, 7]]; prev = snake.map(s => s.slice()); dir = [1, 0]; queue = []; eaten = 0; score = 0; level = 1; acc = 0; grow = 0; bug = null; place(); }
      const occ = (x, y) => snake.some(s => s[0] === x && s[1] === y);
      function place() { let x, y; do { x = Math.floor(Math.random() * GW); y = Math.floor(Math.random() * GH); } while (occ(x, y) || (bug && bug.x === x && bug.y === y)); food = [x, y]; }
      function spawnStar() { let x, y; do { x = Math.floor(Math.random() * GW); y = Math.floor(Math.random() * GH); } while (occ(x, y) || (food[0] === x && food[1] === y)); bug = { x, y, t: 6 }; api.sfx('warn'); }
      const interval = () => Math.max(0.065, 0.16 - level * 0.009);
      function burst(x, y, col) { if (typeof sparks !== 'undefined') sparks.burst(new THREE.Vector3(x + 0.5, -(y + 0.5), 0.4), 40, { color: col, vel: [[-3, -3, 1], [3, 3, 6]] }); for (let i = 0; i < 12; i++) { const q = parts3[pIdx++ % parts3.length]; q.l = 0.5; q.m.position.set(x + 0.5, -(y + 0.5), 0.5); q.vx = (Math.random() - 0.5) * 8; q.vy = (Math.random() - 0.5) * 8; q.vz = 4 + Math.random() * 4; q.m.material = MG(col, 2); q.m.visible = true; } }
      function step() {
        prev = snake.map(s => s.slice());
        if (queue.length) dir = queue.shift();
        let [hx, hy] = snake[0]; hx += dir[0]; hy += dir[1]; const ghost = api.cheat('ghost');
        if (hx < 0 || hy < 0 || hx >= GW || hy >= GH) { if (ghost) { hx = (hx + GW) % GW; hy = (hy + GH) % GH; } else return die('Hit the wall'); }
        if (!ghost && snake.slice(0, -1).some(s => s[0] === hx && s[1] === hy)) return die('Bit your own tail');
        snake.unshift([hx, hy]); prev.unshift(prev[0].slice());
        if (hx === food[0] && hy === food[1]) { grow++; eaten++; score += 10 + level * 2; api.sfx('eat'); burst(hx, hy, '#ff4d8d'); if (eaten % 5 === 0) { spawnStar(); level++; } place(); }
        else if (bug && hx === bug.x && hy === bug.y) { const pts = 50 + Math.ceil(bug.t * 20); score += pts; grow += 3; api.sfx('power'); burst(hx, hy, '#ffd84a'); api.toast(`Star +${pts}`); bug = null; }
        if (grow > 0) grow--; else { snake.pop(); prev.pop(); }
      }
      function die(why) { st = 'dead'; deadT = 0; api.sfx('die'); api.rumble(0.6, 0.4, 250); setTimeout(() => { if (alive) api.gameOver({ score, reason: why, title: 'Neon Snake', stats: [['Length', snake.length]] }); }, 900); }
      const { G, M, MG, ADD, part, glow } = TK;
      const st3 = api.stage({ fov: 36, sky: ['#070a18', '#1a0c2c'] }); const scene = st3.scene;
      st3.lights({ sky: '#b8c8ff', ground: '#1a1030', hemi: 0.9, sun: '#ffffff', sunI: 1.8, sunPos: [-6, 6, 14], shadow: 16 });
      st3.sun.target.position.set(GW / 2, -GH / 2, 0);
      const boardTex = Stage.canvasTex(GW * 32, GH * 32, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#101a2e'); g.addColorStop(1, '#170f2c'); c.fillStyle = g; c.fillRect(0, 0, w, h);
        c.fillStyle = 'rgba(255,255,255,.12)'; for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { c.beginPath(); c.arc(x * 32 + 16, y * 32 + 16, 2, 0, 7); c.fill(); } });
      const board = new THREE.Mesh(new THREE.BoxGeometry(GW, GH, 0.3), [M('#0c1220'), M('#0c1220'), M('#0c1220'), M('#0c1220'), new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.8 }), M('#0c1220')]);
      board.position.set(GW / 2, -GH / 2, -0.15); board.receiveShadow = true; scene.add(board);
      const edge = MG('#3cffc0', 2); for (const [x, y, w, h] of [[GW / 2, 0.1, GW + 0.4, 0.2], [GW / 2, -GH - 0.1, GW + 0.4, 0.2], [-0.1, -GH / 2, 0.2, GH + 0.4], [GW + 0.1, -GH / 2, 0.2, GH + 0.4]]) part(scene, G.box, edge, [x, y, 0.15], [w, h, 0.3], [0, 0, 0], false);
      // effects: a neon valley far below the board, a glossy board, fireflies and light shafts
      FX.backdrop(scene, { cx: GW / 2, cy: -GH / 2, w: GW * 5, h: GH * 5, holeW: GW, holeH: GH, z: -9, height: 8, seed: 4, ridge: 0.7, roughness: 0.55,
        colors: { low: '#0a0e28', mid: '#141c44', high: '#23356e', peak: '#3cffc0', cliff: '#0c1430' }, colorMax: 6 });
      const mirror = FX.mirror(GW, GH, { strength: 0.6, blur: 0.25, base: 0.18 }); mirror.position.set(GW / 2, -GH / 2, 0.004); scene.add(mirror);
      FX.particles(scene, { preset: 'fireflies', up: 'z', box: [GW / 2, -GH / 2, 1.6, GW + 4, GH + 4, 3], count: 110, color: ['#5cffc0', '#3cffc0', '#7ee0ff'] });
      const sparks = FX.particles(scene, { preset: 'sparks', up: 'z', ground: 0.05, count: 260 });
      st3.fx = { sun: new THREE.Vector3(GW / 2, 6, -30), rays: 0.45, rayColor: '#7affd8', bloom: 0.9, threshold: 0.75 };
      const NB = 900; const body = new THREE.InstancedMesh(G.sph, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35, emissive: '#0a3a2a', emissiveIntensity: 0.6 }), NB); body.castShadow = true; body.frustumCulled = false; scene.add(body);
      for (let i = 0; i < NB; i++) body.setColorAt(i, new THREE.Color('#5cffc0'));
      const head = new THREE.Group(); scene.add(head);
      part(head, G.sph, M('#b6ff8a', { flatShading: false, emissive: '#4a8a2a', emissiveIntensity: 0.5 }), [0, 0, 0], [0.55, 0.47, 0.42]);
      for (const sgn of [-1, 1]) { part(head, G.sph, M('#ffffff', { flatShading: false }), [0.18, sgn * 0.2, 0.25], 0.14, [0, 0, 0], false); part(head, G.sph, M('#10132a', { flatShading: false }), [0.26, sgn * 0.2, 0.33], 0.07, [0, 0, 0], false); }
      const tongue = part(head, G.box, MG('#ff5a8a', 1.5), [0.7, 0, 0.05], [0.4, 0.05, 0.03], [0, 0, 0], false);
      const fruitM = new THREE.Group(); scene.add(fruitM); part(fruitM, G.sph, MG('#ff2e74', 1.1), [0, 0, 0], 0.34); part(fruitM, G.sph, M('#5cffc0'), [0.15, 0.15, 0.3], [0.16, 0.06, 0.08], [0, 0, 0.6], false); glow(fruitM, '#ff4d8d', 1.8, 0.6);
      const starM = part(scene, G.octa, MG('#ffd84a', 2), [0, 0, 0], 0.42); glow(starM, '#ffd84a', 4, 0.6);
      const starRing = part(scene, G.torus, MG('#ffd84a', 1.5), [0, 0, 0], 1, [0, 0, 0], false);
      const parts3 = []; for (let i = 0; i < 24; i++) { const m = part(scene, G.sph, MG('#ff4d8d', 2), [0, 0, 0], 0.07, [0, 0, 0], false); m.visible = false; parts3.push({ m, l: 0, vx: 0, vy: 0, vz: 0 }); }
      let pIdx = 0;
      reset();
      return {
        update(dt) {
          t += dt; for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.l -= dt; } parts = parts.filter(p => p.l > 0);
          const turns = [['up', [0, -1]], ['down', [0, 1]], ['left', [-1, 0]], ['right', [1, 0]]];
          if (st === 'ready') { api.prompt(`<b>Neon Snake</b>${api.inputMode() === 'touch' ? 'Swipe to start' : 'Press a direction to start'}`); const k = turns.find(([a]) => api.pressed(a)); if (k || api.pressed('a')) { st = 'play'; api.prompt(null); if (k && !(k[1][0] === -1)) dir = k[1]; } else return; }
          if (st !== 'play') { deadT += dt; return; }
          for (const [a, d] of turns) if (api.pressed(a)) { const last = queue.length ? queue[queue.length - 1] : dir; if ((last[0] + d[0] !== 0 || last[1] + d[1] !== 0) && (last[0] !== d[0] || last[1] !== d[1]) && queue.length < 2) queue.push(d); }
          if (bug) { bug.t -= dt; if (bug.t <= 0) bug = null; }
          acc += dt; while (acc >= interval() && st === 'play') { acc -= interval(); step(); }
          api.hud({ score, chips: [`Speed ${level}`, `Length ${snake.length}`] });
        },
        render() {
          const v = api.view; const bottom = api.inputMode() === 'touch' ? 40 : 14;
          st3.frame(v, GW / 2, -GH / 2, GW + 1, GH + 1, { tilt: 0.45, margin: 1.06, bottom });
          const k = st === 'play' ? Math.min(1, acc / interval()) : 1;
          const pts = snake.map((sg, i) => { const pv = prev[i] || sg; const jump = Math.abs(pv[0] - sg[0]) + Math.abs(pv[1] - sg[1]) > 1;
            return jump ? [sg[0], sg[1]] : [pv[0] + (sg[0] - pv[0]) * k, pv[1] + (sg[1] - pv[1]) * k]; });
          const dead = st === 'dead', blink = dead && Math.floor(deadT * 8) % 2;
          let n = 0; const o = new THREE.Object3D(), col = new THREE.Color();
          for (let i = 0; i < pts.length && !blink; i++) {
            const seg = [pts[i]]; if (i + 1 < pts.length && Math.abs(pts[i][0] - pts[i + 1][0]) + Math.abs(pts[i][1] - pts[i + 1][1]) <= 1.01) seg.push([(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2]);
            for (const [x, y] of seg) { if (n >= NB) break; const kk = 1 - i / pts.length, r = 0.3 + 0.12 * kk;
              o.position.set(x + 0.5, -(y + 0.5), r); o.scale.setScalar(r); o.updateMatrix(); body.setMatrixAt(n, o.matrix);
              body.setColorAt(n, dead ? col.set('#6a7a90') : col.setHSL((160 - kk * 60) / 360, 0.85, 0.45 + kk * 0.12)); n++; }
          }
          body.count = n; body.instanceMatrix.needsUpdate = true; if (body.instanceColor) body.instanceColor.needsUpdate = true;
          head.visible = !blink; head.position.set(pts[0][0] + 0.5, -(pts[0][1] + 0.5), 0.46); head.rotation.z = Math.atan2(-dir[1], dir[0]);
          tongue.visible = !dead && Math.sin(t * 9) > 0.4;
          fruitM.position.set(food[0] + 0.5, -(food[1] + 0.5), 0.45 + Math.sin(t * 4) * 0.08); fruitM.rotation.z = t;
          starM.visible = !!bug; if (bug) { starM.position.set(bug.x + 0.5, -(bug.y + 0.5), 0.55); starM.rotation.set(t * 2, t * 3, 0); starRing.scale.setScalar(0.7 * Math.max(0.05, bug.t / 6)); starRing.position.copy(starM.position).setZ(0.05); }
          starRing.visible = !!bug;
          for (const q of parts3) { q.l -= 1 / 60; q.m.position.x += q.vx / 60; q.m.position.y += q.vy / 60; q.m.position.z += q.vz / 60; q.vz -= 12 / 60; q.m.visible = q.l > 0; }
          st3.render(v);
        },
        cheat(id) { if (id === 'grow') { grow += 10; api.sfx('power'); } if (id === 'bug') spawnStar(); },
        destroy() { alive = false; api.prompt(null); },
      };
    },
  });
})();
