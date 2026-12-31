/* CAVE PUSHER — a caveman pushes every boulder onto a glowing rune circle. Box-pushing puzzle with undo, restart and a built-in solver (cheat). */
(() => {
  const LEVELS = [
    ['#######', '#@ $ .#', '#######'],
    [' ######', '##    #', '#  ## #', '# $$.@#', '#  . ##', '######'],
    ['  #####', '  #   #', '### $ #', '#  $ .#', '# @ #.#', '#   ###', '#####'],
    ['  ######', '  #    #', '### $$ #', '#  .#. #', '# @ $ .#', '##   ###', ' #####'],
    ['########', '#  .   #', '# #$## #', '# $@.  #', '## #$# #', ' #  .  #', ' #######'],
    ['#######', '#.  ..#', '# $$  #', '#  #$ #', '## @ ##', ' #####'],
    ['   ####', '####  #', '#  $  #', '# #.  #', '# .$@##', '#   ##', '#####'],
    ['#######', '#.   .#', '# $*$ #', '#  @  #', '# $ $ #', '#.   .#', '#######'],
    ['########', '#   #  #', '# $  $ #', '#  ##  #', '#@ ..  #', '########'],
    ['  #####', '###@  #', '#  $. #', '# $#. #', '#  $. #', '##   ##', ' #####'],
    ['#########', '#.  #  .#', '# $   $ #', '#  #@#  #', '# $   $ #', '#.  #  .#', '#########'],
    ['#########', '#   #   #', '# $ . $ #', '#  .@.  #', '# $ . $ #', '#   #   #', '#########'],
    ['  #####', '###   #', '#.@$  #', '### $.#', '#.##$ #', '# # . ##', '#$ *$$.#', '#   .  #', '########'],
    ['########', '#.  #  #', '#.$ $  #', '#.$##  #', '#  @   #', '########'],
  ];
  function parse(lv) {
    const walls = new Set(), goals = new Set(), boxes = []; let p = null, w = 0;
    lv.forEach((row, y) => { w = Math.max(w, row.length); [...row].forEach((ch, x) => { const k = x + ',' + y;
      if (ch === '#') walls.add(k); if ('.+*'.includes(ch)) goals.add(k); if ('$*'.includes(ch)) boxes.push([x, y]); if ('@+'.includes(ch)) p = [x, y]; }); });
    // floor = cells reachable from the player (for drawing)
    const floor = new Set(), q = [p]; floor.add(p.join(','));
    while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (x + dx) + ',' + (y + dy); if (!walls.has(k) && !floor.has(k) && x + dx >= 0 && y + dy >= 0 && x + dx < w && y + dy < lv.length) { floor.add(k); q.push([x + dx, y + dy]); } } }
    return { walls, goals, boxes, p, w, h: lv.length, floor };
  }
  const DIRS = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
  function solve(L, boxes, p) { // BFS over (player, boxes); fine for these small levels
    const key = (p, b) => p.join(',') + '|' + b.map(x => x.join(',')).sort().join(';');
    const dead = ([x, y]) => { const k = x + ',' + y; if (L.goals.has(k)) return false; const W = (a, b) => L.walls.has(a + ',' + b);
      return (W(x - 1, y) || W(x + 1, y)) && (W(x, y - 1) || W(x, y + 1)); };
    const start = { p, b: boxes.map(x => x.slice()), path: '' }; const seen = new Set([key(p, boxes)]); let q = [start], n = 0;
    while (q.length && n < 400000) { const nq = [];
      for (const s of q) { n++;
        if (s.b.every(([x, y]) => L.goals.has(x + ',' + y))) return s.path;
        for (const [m, [dx, dy]] of Object.entries(DIRS)) {
          const np = [s.p[0] + dx, s.p[1] + dy]; if (L.walls.has(np.join(','))) continue;
          let nb = s.b; const bi = s.b.findIndex(b => b[0] === np[0] && b[1] === np[1]);
          if (bi >= 0) { const b2 = [np[0] + dx, np[1] + dy]; if (L.walls.has(b2.join(',')) || s.b.some(b => b[0] === b2[0] && b[1] === b2[1]) || dead(b2)) continue; nb = s.b.map((b, i) => i === bi ? b2 : b); }
          const k = key(np, nb); if (seen.has(k)) continue; seen.add(k); nq.push({ p: np, b: nb, path: s.path + m });
        } }
      q = nq; }
    return null;
  }

  // stone rune circle target
  function rune(c, x, y, s, lit, t) {
    c.save(); c.translate(x + s / 2, y + s / 2);
    c.fillStyle = lit ? 'rgba(126,224,255,.18)' : 'rgba(255,170,80,.12)'; D.ell(c, 0, 0, s * 0.4, s * 0.4); c.fill();
    c.strokeStyle = lit ? '#7ee0ff' : '#ffaa50'; c.lineWidth = s * 0.05; c.shadowColor = c.strokeStyle; c.shadowBlur = s * (lit ? 0.5 : 0.2 + 0.1 * Math.sin(t * 3));
    c.beginPath(); c.arc(0, 0, s * 0.36, 0, 7); c.stroke(); c.shadowBlur = 0;
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + t * 0.3; c.save(); c.rotate(a); c.beginPath(); c.moveTo(0, -s * 0.3); c.lineTo(s * 0.04, -s * 0.24); c.lineTo(-s * 0.04, -s * 0.24); c.closePath(); c.fillStyle = c.strokeStyle; c.fill(); c.restore(); }
    c.restore();
  }
  Arcade.register({
    id: 'pusher', name: 'Cave Pusher', genre: 'Box-pushing puzzle', color: '#ffaa50', touch: 'pad', three: true, buttons: [{ a: 'b', label: 'Undo' }, { a: 'y', label: 'Reset' }],
    screenButtons: [{ a: 'b', label: '↶ Undo', key: 'U' }, { a: 'y', label: '⟲ Restart', key: 'R' }],
    about: 'Help the caveman roll every boulder onto a glowing rune circle. You can only push, never pull, and only one boulder at a time. Undo as often as you like. Your best score is the highest level you have cleared.',
    controls: [['Walk · push', '<kbd>Arrows</kbd> <kbd>WASD</kbd>', '<kbd>D-pad</kbd> / stick', '◀ ▲ ▼ ▶'], ['Undo', '<kbd>U</kbd> <kbd>X</kbd> <kbd>Backspace</kbd>', '<kbd>B</kbd>', 'Undo'], ['Restart level', '<kbd>R</kbd>', '<kbd>Y</kbd>', 'Reset']],
    cheats: [
      { id: 'solve', label: 'Solve it for me', desc: 'Finds the shortest solution from where you stand and plays it.', action: true },
      { id: 'skip', label: 'Skip level', desc: 'Moves on to the next puzzle.', action: true },
      { id: 'prev', label: 'Previous level', desc: 'Goes back one puzzle.', action: true },
    ],
    noSlow: true,
    music: { bpm: 92, root: 60, scale: [0, 2, 4, 7, 9], wave: 'triangle', drums: false },
    thumb(c, w, h, t) {
      c.fillStyle = '#1b1612'; c.fillRect(0, 0, w, h); const s = 34, ox = w / 2 - 3.5 * s, oy = h / 2 - 1.5 * s;
      for (let y = 0; y < 3; y++) for (let x = 0; x < 7; x++) { const wall = y !== 1 || x === 0 || x === 6; c.fillStyle = wall ? '#4a3f37' : ((x + y) % 2 ? '#6b5440' : '#634d3a'); D.rr(c, ox + x * s + 1, oy + y * s + 1, s - 2, s - 2, wall ? 8 : 2); c.fill(); }
      rune(c, ox + 5 * s, oy + s, s, false, t); const ex = 3 + Math.min(1, (t % 2)); D.boulder(c, ox + ex * s + s / 2, oy + s * 1.5, s * 0.38, t);
      Sprites.draw(c, 'caveman', ox + (ex - 1) * s + s / 2, oy + 2 * s - 2, 46, { t: t * 10, mode: 'push' });
    },
    create(api) {
      let walkT = 0, pushT = 0, pending = null, li = Math.min(api.data('level') || 0, LEVELS.length - 1), L, boxes, p, hist, moves, pushes, t = 0, anim = null, auto = null, done = false, holdT = {}, face = 'd';
      function load(i) { rebuild = true; li = (i + LEVELS.length) % LEVELS.length; L = parse(LEVELS[li]); boxes = L.boxes.map(b => b.slice()); p = L.p.slice(); hist = []; moves = 0; pushes = 0; auto = null; done = false; anim = null; api.banner(`Level ${li + 1}`, `${boxes.length} boulder${boxes.length > 1 ? 's' : ''}`); }
      const at = (x, y) => boxes.findIndex(b => b[0] === x && b[1] === y);
      function tryMove(m) {
        if (done) return; const [dx, dy] = DIRS[m]; const nx = p[0] + dx, ny = p[1] + dy; face = m;
        if (L.walls.has(nx + ',' + ny)) return;
        const bi = at(nx, ny); let pushed = null;
        if (bi >= 0) { const bx = nx + dx, by = ny + dy; if (L.walls.has(bx + ',' + by) || at(bx, by) >= 0) return; pushed = [bi, boxes[bi].slice()]; boxes[bi] = [bx, by]; pushes++; api.sfx('push'); } else api.sfx('step');
        walkT = 0.22; if (pushed) pushT = 0.3; hist.push({ p: p.slice(), pushed }); anim = { from: p.slice(), box: pushed ? [pushed[0], pushed[1]] : null, t: 0 }; p = [nx, ny]; moves++;
        if (boxes.every(([x, y]) => L.goals.has(x + ',' + y))) { done = true; const best = Math.max(api.data('level') || 0, li + 1); api.data('level', Math.min(best, LEVELS.length - 1));
          setTimeout(() => { if (alive && done) api.win({ score: li + 1, title: `Level ${li + 1} solved`, reason: 'Every rune is lit', stats: [['Moves', moves], ['Pushes', pushes]], next: true, nextLabel: li + 1 < LEVELS.length ? 'Next level' : 'Back to level 1' }); }, 650); }
      }
      function undo() { const h = hist.pop(); if (!h) return; if (h.pushed) boxes[h.pushed[0]] = h.pushed[1]; p = h.p; moves--; if (h.pushed) pushes--; anim = null; api.sfx('back'); done = false; }
      let alive = true, S3 = null, rebuild = true;
      const { G, M, MG, ADD, part, glow } = TK;
      const st3 = api.stage({ fov: 38, sky: ['#120e0c', '#2a1e18'] }); const scene = st3.scene;
      st3.lights({ sky: '#ffe2c0', ground: '#2a1a12', hemi: 0.9, sun: '#ffd9a8', sunI: 2.4, sunPos: [-3, 6, 12], shadow: 12 });
      const torchL = new THREE.PointLight('#ff9a4a', 30, 18, 2); scene.add(torchL);
      // effects (rebuilt with each level): cave walls, polished stone, a sunbeam through the roof, dust and torch embers
      let fxg = null;
      function buildFx(w, h) {
        if (fxg) { fxg.sys.forEach(s => s.dispose()); scene.remove(fxg.g); }
        const g = new THREE.Group(); scene.add(g); const sys = [];
        FX.backdrop(g, { cx: w / 2, cy: -h / 2, w: w * 4 + 20, h: h * 4 + 20, holeW: w, holeH: h, z: -1.2, height: 7, rim: 3, seed: 21, ridge: 0.4, lift: 1.4,
          colors: { low: '#2a2018', mid: '#4a3a2c', high: '#6e5c4c', peak: '#8a7a68', cliff: '#3a2e24' }, colorMax: 6 });
        const mirror = FX.mirror(w, h, { strength: 0.3, blur: 0.45, base: 0.08, tint: '#ffd8b0' }); mirror.position.set(w / 2, -h / 2, 0.003); g.add(mirror);
        const beam = FX.lightShaft(g, { color: '#ffe2b0', top: 0.6, bottom: Math.max(w, h) * 0.32, height: 9, intensity: 0.22 }); beam.rotation.x = -Math.PI / 2; beam.position.set(w * 0.4, -h * 0.45, 9);
        sys.push(FX.particles(g, { preset: 'dust', up: 'z', box: [w * 0.4, -h * 0.45, 2.5, w * 0.7, h * 0.7, 5], count: 120 }));
        for (const [x, y] of [[-0.6, 0.6], [w + 0.6, 0.6]]) { const fire = new THREE.Group(); fire.position.set(x, y - h - 0.6 + (y > 0 ? h : 0), 0); g.add(fire);
          part(fire, G.cyl, M('#3a2a20'), [0, 0, 0.45], [0.18, 0.9, 0.18], [Math.PI / 2, 0, 0]); TK.glow(fire, '#ff8a3a', 2.4, 0.8, [0, 0, 1.05]);
          sys.push(FX.particles(fire, { preset: 'embers', up: 'z', box: [0, 0, 1.0, 0.25, 0.25, 0.2], count: 70, vel: [[-0.2, 0.8, -0.2], [0.2, 1.6, 0.2]] })); }
        fxg = { g, sys };
      }
      st3.fx = { rays: 0.6, rayColor: '#ffd8a8', bloom: 0.8, threshold: 0.85 };
      function build3d() {
        if (S3) scene.remove(S3.g);
        const g = new THREE.Group(); scene.add(g);
        const rockMat = M('#9a9488'), rockLit = M('#a8c4e0', { emissive: '#3a7ab0', emissiveIntensity: 0.5 }), wallMat = M('#5a4a3e'), wallTop = M('#6e5c4c');
        const runeOn = MG('#7ee0ff', 2.5), runeOff = MG('#ffaa50', 1.6);
        for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) { const key = x + ',' + y;
          if (L.walls.has(key)) { const h = 0.75 + ((x * 7 + y * 3) % 5) * 0.06; const w = part(g, G.box, wallMat, [x + 0.5, -(y + 0.5), h / 2], [0.98, 0.98, h]); part(g, G.ico1, wallTop, [x + 0.5, -(y + 0.5), h], [0.42, 0.42, 0.18], [0, 0, x + y], false); }
          else if (L.floor.has(key)) { const f = part(g, G.box, M((x + y) % 2 ? '#7a6048' : '#6e5641', { flatShading: false }), [x + 0.5, -(y + 0.5), -0.05], [1, 1, 0.1], [0, 0, 0], false); f.receiveShadow = true; }
        }
        const runes = []; for (const key of L.goals) { const [x, y] = key.split(',').map(Number);
          const disc = part(g, G.disc, new THREE.MeshBasicMaterial({ color: '#ffb060', transparent: true, opacity: 0.25 }), [x + 0.5, -(y + 0.5), 0.02], 0.42, [0, 0, 0], false);
          const ring = part(g, G.torus, runeOff, [x + 0.5, -(y + 0.5), 0.03], [0.36, 0.36, 0.5], [0, 0, 0], false); runes.push({ x, y, ring, disc }); }
        const rocks = boxes.map(() => { const m = new THREE.Mesh(G.ico1, rockMat); m.scale.setScalar(0.42); m.castShadow = true; g.add(m); return m; });
        boxes.forEach((b, i) => rocks[i].position.set(b[0] + 0.5, -(b[1] + 0.5), 0.42));
        const hero = Models.create('caveman', { height: 1.35, yaw: -Math.PI / 2 }); g.add(hero.root); hero.root.rotation.x = Math.PI / 2; // stand up on the board (board z = up)
        torchL.position.set(L.w / 2, -L.h / 2, 4); buildFx(L.w, L.h); st3.fx.sun = new THREE.Vector3(L.w * 0.4, -L.h * 0.45, 20);
        S3 = { g, rocks, runes, hero, rockMat, rockLit, runeOn, runeOff, li };
      }
      load(li);
      return {
        update(dt) {
          t += dt; walkT -= dt; pushT -= dt; if (anim) { anim.t += dt / 0.13; if (anim.t >= 1) anim = null; }
          if (auto) { auto.t -= dt; if (auto.t <= 0 && !anim) { if (auto.i < auto.path.length) { tryMove(auto.path[auto.i++]); auto.t = 0.12; } else auto = null; } api.hud({ score: li + 1, scoreLabel: 'Level', chips: ['Auto-solving', `Moves ${moves}`] }); return; }
          if (api.pressed('b') || api.keyPressed('KeyU') || api.keyPressed('Backspace')) undo();
          if (api.pressed('y') || api.keyPressed('KeyR')) { load(li); api.sfx('back'); }
          for (const [a, m] of [['up', 'u'], ['down', 'd'], ['left', 'l'], ['right', 'r']]) if (anim && api.pressed(a)) pending = m;
          if (!anim && pending) { const m = pending; pending = null; tryMove(m); }
          if (!anim) for (const [a, m] of [['up', 'u'], ['down', 'd'], ['left', 'l'], ['right', 'r']]) {
            if (api.pressed(a)) { tryMove(m); holdT[a] = 0.28; break; }
            if (api.held(a)) { holdT[a] -= dt; if (holdT[a] <= 0) { tryMove(m); holdT[a] = 0.13; break; } }
          }
          const home = boxes.filter(([x, y]) => L.goals.has(x + ',' + y)).length;
          api.hud({ score: li + 1, scoreLabel: 'Level', chips: [`Boulders ${home}/${boxes.length}`, `Moves ${moves}`, `Pushes ${pushes}`] });
        },
        render() {
          const v = api.view;
          if (!S3 || rebuild) { build3d(); rebuild = false; }
          st3.frame(v, L.w / 2, -L.h / 2, L.w, L.h, { tilt: 0.62, margin: 1.12, bottom: api.inputMode() === 'touch' ? 150 : 80 });
          const k = anim ? 1 - Math.pow(1 - Math.min(1, anim.t), 3) : 1;
          boxes.forEach((b, i) => { const m = S3.rocks[i]; let bx = b[0], by = b[1];
            if (anim && anim.box && anim.box[0] === i) { bx = anim.box[1][0] + (b[0] - anim.box[1][0]) * k; by = anim.box[1][1] + (b[1] - anim.box[1][1]) * k; }
            const nx = bx + 0.5, ny = -(by + 0.5), dx = nx - m.position.x, dy = ny - m.position.y, d = Math.hypot(dx, dy);
            if (d > 1e-4 && d < 2) { const axis = new THREE.Vector3(-dy, dx, 0).normalize(); m.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(axis, d / 0.42)); }
            m.position.set(nx, ny, 0.42); const home = L.goals.has(b[0] + ',' + b[1]); m.material = home ? S3.rockLit : S3.rockMat; });
          S3.runes.forEach(r => { const lit = boxes.some(b => b[0] === r.x && b[1] === r.y); r.ring.material = lit ? S3.runeOn : S3.runeOff; r.ring.rotation.z = t * 0.6; r.disc.material.opacity = lit ? 0.5 : 0.18 + 0.08 * Math.sin(t * 3); });
          let px = p[0], py = p[1]; if (anim) { px = anim.from[0] + (p[0] - anim.from[0]) * k; py = anim.from[1] + (p[1] - anim.from[1]) * k; }
          // faces the way he walked: right, up (away from camera), left, down (towards camera)
          const yaw = { r: 0, l: Math.PI, u: Math.PI / 2, d: -Math.PI / 2 }[face];
          S3.hero.root.position.set(px + 0.5, -(py + 0.5), 0.02);
          const moving = !!anim || walkT > 0, pushing = pushT > 0 || (anim && anim.box);
          S3.hero.update({ mode: pushing ? 'push' : moving ? 'run' : 'idle', speed: pushing ? 0.6 : 0.75, yaw, turnRate: 20 });
          st3.render(v);
        },
        next() { load(li + 1); },
        cheat(id) {
          if (id === 'skip') load(li + 1); if (id === 'prev') load(li - 1);
          if (id === 'solve') { const path = solve(L, boxes, p); if (path) { auto = { path, i: 0, t: 0.4 }; api.toast(`Solution: ${path.length} moves`); } else api.toast('No solution from here. Undo or restart first.'); }
        },
        destroy() { alive = false; },
      };
    },
  });
})();
