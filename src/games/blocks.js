/* FOSSIL BLOCKS — falling-block puzzle with SRS rotation, hold, ghost and a 5-piece preview */
(() => {
  const COLS = 10, ROWS = 22, VIS = 20, CELL = 30;
  const SHAPES = {
    I: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]], O: [[1, 1], [1, 1]],
    T: [[0, 1, 0], [1, 1, 1], [0, 0, 0]], S: [[0, 1, 1], [1, 1, 0], [0, 0, 0]], Z: [[1, 1, 0], [0, 1, 1], [0, 0, 0]],
    J: [[1, 0, 0], [1, 1, 1], [0, 0, 0]], L: [[0, 0, 1], [1, 1, 1], [0, 0, 0]],
  };
  const COLORS = { I: '#3fd3e0', O: '#ffd35a', T: '#a77bff', S: '#6fdc7a', Z: '#ff6b6b', J: '#5a8cff', L: '#ff9f43' };
  const KJ = { '0>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]], '1>0': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]], '1>2': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]], '2>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    '2>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]], '3>2': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]], '3>0': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]], '0>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]] };
  const KI = { '0>1': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]], '1>0': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]], '1>2': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]], '2>1': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
    '2>3': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]], '3>2': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]], '3>0': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]], '0>3': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]] };
  // Public-domain melodies. One per level, cycling.
  const bar3 = r => [[r, 1], [r + 12, 1], [r + 7, 1]], bar4 = r => [[r, .5], [r + 12, .5], [r, .5], [r + 12, .5], [r, .5], [r + 12, .5], [r, .5], [r + 12, .5]];
  const SONGS = [
    { name: 'Korobeiniki', by: 'Russian folk song, 1861', song: { bpm: 150, wave: 'square',
      lead: (() => { const A = [[76, 1], [71, .5], [72, .5], [74, 1], [72, .5], [71, .5], [69, 1], [69, .5], [72, .5], [76, 1], [74, .5], [72, .5],
          [71, 1.5], [72, .5], [74, 1], [76, 1], [72, 1], [69, 1], [69, 2], [null, .5], [74, 1], [77, .5], [81, 1], [79, .5], [77, .5],
          [76, 1.5], [72, .5], [76, 1], [74, .5], [72, .5], [71, 1], [71, .5], [72, .5], [74, 1], [76, 1], [72, 1], [69, 1], [69, 1], [null, 1]];
        const B = [[76, 2], [72, 2], [74, 2], [71, 2], [72, 2], [69, 2], [68, 2], [71, 2], [76, 2], [72, 2], [74, 2], [71, 2], [72, 1], [76, 1], [81, 2], [80, 4]];
        return [...A, ...A, ...B]; })(),
      bass: (() => { const A = [40, 45, 40, 45, 38, 36, 40, 45].flatMap(bar4), B = [45, 44, 45, 44, 45, 44, 45, 44].flatMap(bar4); return [...A, ...A, ...B]; })() } },
    { name: 'Minuet in G', by: 'Petzold, from the Bach notebook, 1725', song: { bpm: 132, wave: 'triangle',
      lead: (() => { const a = [[74, 1], [67, .5], [69, .5], [71, .5], [72, .5], [74, 1], [67, 1], [67, 1], [76, 1], [72, .5], [74, .5], [76, .5], [78, .5], [79, 1], [67, 1], [67, 1],
          [72, 1], [74, .5], [72, .5], [71, .5], [69, .5], [71, 1], [72, .5], [71, .5], [69, .5], [67, .5]];
        return [...a, [66, 1], [67, .5], [69, .5], [71, .5], [67, .5], [69, 3], ...a, [69, 1], [71, .5], [69, .5], [67, .5], [66, .5], [67, 3]]; })(),
      bass: [43, 43, 48, 43, 45, 43, 38, 38, 43, 43, 48, 43, 45, 43, 38, 43].flatMap(bar3) } },
    { name: 'In the Hall of the Mountain King', by: 'Grieg, 1875', song: { bpm: 140, wave: 'sawtooth',
      lead: (() => { const ph = k => [[59 + k, .5], [61 + k, .5], [62 + k, .5], [64 + k, .5], [66 + k, .5], [62 + k, .5], [66 + k, 1], [65 + k, .5], [61 + k, .5], [65 + k, 1], [64 + k, .5], [60 + k, .5], [64 + k, 1],
          [59 + k, .5], [61 + k, .5], [62 + k, .5], [64 + k, .5], [66 + k, .5], [62 + k, .5], [66 + k, .5], [71 + k, .5], [69 + k, .5], [66 + k, .5], [62 + k, .5], [66 + k, .5], [69 + k, 2]];
        return [...ph(12), ...ph(12), ...ph(19), ...ph(24)]; })(),
      bass: [...[35, 35, 35, 35, 35, 35, 35, 35], ...[42, 42, 42, 42], ...[47, 47, 47, 47]].flatMap(bar4) } },
    { name: 'Ode to Joy', by: 'Beethoven, 1824', song: { bpm: 150, wave: 'square',
      lead: (() => { const l1 = [76, 76, 77, 79, 79, 77, 76, 74, 72, 72, 74, 76].map(n => [n, 1]), l2 = [...l1];
        return [...l1, [76, 1.5], [74, .5], [74, 2], ...l2, [74, 1.5], [72, .5], [72, 2],
          [74, 1], [74, 1], [76, 1], [72, 1], [74, 1], [76, .5], [77, .5], [76, 1], [72, 1], [74, 1], [76, .5], [77, .5], [76, 1], [74, 1], [72, 1], [74, 1], [67, 2],
          ...l2, [74, 1.5], [72, .5], [72, 2]]; })(),
      bass: [48, 43, 48, 43, 48, 43, 48, 48, 43, 48, 43, 43, 48, 43, 48, 48].flatMap(bar4) } },
  ];
  const THEMES = [
    { name: 'Amber Cave', sky: ['#1a0f0a', '#3a1d10'], frame: '#ffaa50', back: '#24160e', light: '#ffd9b0' },
    { name: 'Glacier Hall', sky: ['#081626', '#2a4a6e'], frame: '#7ee0ff', back: '#0e2238', light: '#d8f0ff' },
    { name: 'Fern Jungle', sky: ['#07140a', '#1d3a20'], frame: '#6fdc7a', back: '#0e2414', light: '#e0ffd8' },
    { name: 'Lava Forge', sky: ['#1a0505', '#4a1010'], frame: '#ff5a1f', back: '#2a0a0a', light: '#ffc0a0' },
    { name: 'Neon Orbit', sky: ['#05041a', '#2a0b4f'], frame: '#ff2fd0', back: '#120a2a', light: '#e0c8ff' },
    { name: 'Desert Dusk', sky: ['#2b1a46', '#7a3a5a'], frame: '#ffd35a', back: '#2a1830', light: '#ffe8c8' },
  ];
  const rot = m => m[0].map((_, i) => m.map(r => r[i]).reverse());
  function states(k) { const s = [SHAPES[k]]; for (let i = 0; i < 3; i++) s.push(rot(s[i])); return s; }
  const STATES = Object.fromEntries(Object.keys(SHAPES).map(k => [k, states(k)]));

  function block(c, x, y, s, col, alpha = 1) {
    c.globalAlpha = alpha; const g = c.createLinearGradient(x, y, x + s, y + s); g.addColorStop(0, D.shade(col, 0.25)); g.addColorStop(1, D.shade(col, -0.2));
    D.rr(c, x + 1, y + 1, s - 2, s - 2, s * 0.22); c.fillStyle = g; c.fill();
    c.fillStyle = 'rgba(255,255,255,.35)'; D.rr(c, x + s * 0.18, y + s * 0.14, s * 0.5, s * 0.16, s * 0.08); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1.5; D.rr(c, x + 1, y + 1, s - 2, s - 2, s * 0.22); c.stroke();
    c.fillStyle = 'rgba(0,0,0,.12)'; c.beginPath(); c.arc(x + s * 0.62, y + s * 0.62, s * 0.16, 0, 7); c.fill();
    c.globalAlpha = 1;
  }
  function mini(c, k, cx, cy, s) { if (!k) return; const m = STATES[k][0]; const cells = []; m.forEach((r, y) => r.forEach((v, x) => v && cells.push([x, y])));
    const minX = Math.min(...cells.map(p => p[0])), maxX = Math.max(...cells.map(p => p[0])), minY = Math.min(...cells.map(p => p[1])), maxY = Math.max(...cells.map(p => p[1]));
    const w = (maxX - minX + 1) * s, h = (maxY - minY + 1) * s; for (const [x, y] of cells) block(c, cx - w / 2 + (x - minX) * s, cy - h / 2 + (y - minY) * s, s, COLORS[k]); }

  Arcade.register({
    id: 'blocks', name: 'Fossil Blocks', genre: 'Falling-block puzzle', color: '#a77bff', touch: 'pad', three: true, dpad: true,
    buttons: [{ a: 'b', label: '⟲' }, { a: 'a', label: '⟳' }, { a: 'x', label: 'Hold' }],
    touchHint: '◀ ▶ move · ▼ soft drop · ▲ hard drop',
    about: 'Fill complete rows to clear them. Clear four at once for a big bonus. Every 10 rows the level goes up: pieces fall faster and the world and music change (Korobeiniki, Minuet in G, In the Hall of the Mountain King, Ode to Joy).',
    controls: [['Move', '<kbd>←</kbd> <kbd>→</kbd>', '<kbd>D-pad</kbd>', '◀ ▶'], ['Soft drop', '<kbd>↓</kbd>', '<kbd>↓</kbd>', '▼'], ['Hard drop', '<kbd>Space</kbd>', '<kbd>↑</kbd>', '▲'],
      ['Rotate', '<kbd>↑</kbd> <kbd>X</kbd> / <kbd>Z</kbd>', '<kbd>A</kbd> / <kbd>B</kbd>', '⟳ ⟲'], ['Hold piece', '<kbd>C</kbd> <kbd>Shift</kbd>', '<kbd>X</kbd> <kbd>LB</kbd> <kbd>RB</kbd>', 'Hold']],
    cheats: [
      { id: 'nograv', label: 'No gravity', desc: 'Pieces only fall when you drop them.' },
      { id: 'ionly', label: 'Long bars only', desc: 'Every new piece is the straight 4-block bar.' },
      { id: 'nolose', label: 'Can’t top out', desc: 'Reaching the top clears the board instead of ending the game.' },
      { id: 'clear', label: 'Clear bottom rows', desc: 'Removes the bottom four rows.', action: true },
    ],
    music: SONGS[0],
    thumb(c, w, h, t) {
      c.fillStyle = '#17122a'; c.fillRect(0, 0, w, h);
      const s = 18, ox = w / 2 - 5 * s, oy = h - 9 * s;
      c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect(ox, 0, 10 * s, h);
      const rows = ['IIII.OOTTT', 'JJ.SSOOLT.', 'JZZSS.LLL.', 'J.ZZTTTIII', 'LLL.JJJIOO'];
      rows.forEach((r, y) => [...r].forEach((k, x) => k !== '.' && block(c, ox + x * s, h - (rows.length - y) * s, s, COLORS[k])));
      const fy = ((t * 50) % (h - 5 * s)) - s; const T = STATES.T[Math.floor(t) % 4]; T.forEach((r, y) => r.forEach((v, x) => v && block(c, ox + (4 + x) * s, fy + y * s, s, COLORS.T)));
    },
    create(api) {
      let wasSoft = false, board, bag, queue, cur, hold, canHold, score, lines, level, over, clearing, gravT, lockT, lockResets, das, arr, softT, t = 0, flash = [];
      function reset() {
        board = Array.from({ length: ROWS }, () => Array(COLS).fill(null)); bag = []; queue = []; hold = null; canHold = true;
        score = 0; lines = 0; level = 1; over = false; clearing = null; gravT = 0; lockT = 0; lockResets = 0; das = { dir: 0, t: 0 }; softT = 0;
        fill(); spawn();
      }
      function fill() { while (queue.length < 6) { if (!bag.length) bag = Object.keys(SHAPES).sort(() => Math.random() - 0.5); queue.push(bag.pop()); } }
      function spawn(k) {
        if (!k) { k = api.cheat('ionly') ? 'I' : queue.shift(); fill(); }
        cur = { k, r: 0, x: k === 'O' ? 4 : 3, y: 1 }; lockT = 0; lockResets = 0; gravT = 0;
        if (collide(cur.x, cur.y, cur.r)) {
          if (api.cheat('nolose')) { board = Array.from({ length: ROWS }, () => Array(COLS).fill(null)); api.toast('Board cleared (cheat)'); }
          else { over = true; api.gameOver({ score, reason: 'Topped out', title: 'Fossil Blocks', stats: [['Lines', lines], ['Level', level]] }); }
        }
      }
      const cells = (x, y, r, k = cur.k) => { const out = []; STATES[k][r].forEach((row, dy) => row.forEach((v, dx) => v && out.push([x + dx, y + dy]))); return out; };
      const collide = (x, y, r) => cells(x, y, r).some(([cx, cy]) => cx < 0 || cx >= COLS || cy >= ROWS || (cy >= 0 && board[cy][cx]));
      function move(dx) { if (!collide(cur.x + dx, cur.y, cur.r)) { cur.x += dx; api.sfx('tick'); touchLock(); return true; } return false; }
      function rotate(dir) {
        if (cur.k === 'O') return; const nr = (cur.r + dir + 4) % 4, key = `${cur.r}>${nr}`; const kicks = (cur.k === 'I' ? KI : KJ)[key];
        for (const [kx, ky] of kicks) if (!collide(cur.x + kx, cur.y - ky, nr)) { cur.x += kx; cur.y -= ky; cur.r = nr; api.sfx('rotate'); touchLock(); return; }
      }
      function touchLock() { if (onFloor() && lockResets < 15) { lockT = 0; lockResets++; } }
      const onFloor = () => collide(cur.x, cur.y + 1, cur.r);
      const ghostY = () => { let y = cur.y; while (!collide(cur.x, y + 1, cur.r)) y++; return y; };
      function lock() {
        for (const [x, y] of cells(cur.x, cur.y, cur.r)) if (y >= 0) board[y][x] = cur.k;
        api.sfx('drop'); canHold = true;
        const full = []; board.forEach((row, y) => row.every(Boolean) && full.push(y));
        if (full.length) { clearing = { rows: full, t: 0 }; api.sfx(full.length === 4 ? 'tetra' : 'line'); if (full.length === 4) { api.banner('Quad clear', '+' + 800 * level); api.rumble(0.5, 0.5, 200); } }
        else spawn();
      }
      function finishClear() {
        const n = clearing.rows.length; board = board.filter((_, y) => !clearing.rows.includes(y)); while (board.length < ROWS) board.unshift(Array(COLS).fill(null));
        score += [0, 100, 300, 500, 800][n] * level; lines += n; const nl = 1 + Math.floor(lines / 10); if (nl > level) { level = nl; applyLevel(); }
        clearing = null; spawn();
      }
      const gravity = () => Math.pow(0.8 - (level - 1) * 0.007, level - 1);
      const { G, M, MG, ADD, part } = TK;
      const st3 = api.stage({ fov: 36, sky: THEMES[0].sky }); const scene = st3.scene;
      st3.lights({ sky: '#ffffff', ground: '#2a2030', hemi: 0.9, sun: '#ffffff', sunI: 2.2, sunPos: [-6, 10, 16], shadow: 14 });
      const cubeGeo = new THREE.BoxGeometry(1, 1, 1); const cubes = new THREE.InstancedMesh(cubeGeo, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3, metalness: 0.05 }), 260);
      cubes.castShadow = cubes.receiveShadow = true; cubes.frustumCulled = false; scene.add(cubes); for (let i = 0; i < 260; i++) cubes.setColorAt(i, new THREE.Color('#fff'));
      const ghost = new THREE.InstancedMesh(cubeGeo, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.16, depthWrite: false }), 4); ghost.frustumCulled = false; scene.add(ghost);
      const back = part(scene, G.box, M('#24160e', { flatShading: false }), [0, 0, -0.6], [COLS + 0.4, VIS + 0.4, 0.2], [0, 0, 0], false); back.receiveShadow = true;
      const gridTex = Stage.canvasTex(COLS * 32, VIS * 32, (c, w, h) => { c.strokeStyle = 'rgba(255,255,255,.06)'; c.lineWidth = 2; for (let x = 0; x <= w; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y <= h; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } });
      const grid = new THREE.Mesh(new THREE.PlaneGeometry(COLS, VIS), new THREE.MeshBasicMaterial({ map: gridTex, transparent: true })); grid.position.z = -0.49; scene.add(grid);
      const frameMat = MG('#ffaa50', 1.2); for (const [x, y, w, h] of [[-COLS / 2 - 0.25, 0, 0.3, VIS + 0.8], [COLS / 2 + 0.25, 0, 0.3, VIS + 0.8], [0, -VIS / 2 - 0.25, COLS + 0.8, 0.3]]) part(scene, G.box, frameMat, [x, y, -0.1], [w, h, 1.1]);
      const pad = (cx, cy, w, h) => { const m = part(scene, G.box, M('#ffffff', { transparent: true, opacity: 0.06, flatShading: false }), [cx, cy, -0.6], [w, h, 0.1], [0, 0, 0], false); return m; };
      pad(-8.3, 7.4, 3.6, 3); pad(8.3, 2.4, 3.6, 13.6);
      const holdDim = part(scene, G.box, new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.45 }), [-8.3, 7.4, 0.6], [3.4, 2.8, 0.05], [0, 0, 0], false);
      const lblMat = t => new THREE.MeshBasicMaterial({ map: Stage.canvasTex(256, 64, (c, w, h) => { c.fillStyle = 'rgba(255,255,255,.7)'; c.font = '700 30px "JetBrains Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, w / 2, h / 2); }), transparent: true });
      const lbl = (t, x, y) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), lblMat(t)); m.position.set(x, y, -0.5); scene.add(m); }; lbl('HOLD', -8.3, 9.4); lbl('NEXT', 8.3, 9.6);
      // effects per theme: a landscape behind the well, glossy floor, themed particles, light shafts
      const FXT = { 'Amber Cave': { c: ['#1a0f0a', '#3a2214', '#6a3a1a', '#ffaa50', '#24140c'], p: 'embers' }, 'Glacier Hall': { c: ['#0e2238', '#2a4a6e', '#8ab4d8', '#ffffff', '#1a3450'], p: 'snow' },
        'Fern Jungle': { c: ['#0a1a0c', '#1d3a20', '#3a6a2a', '#a8e07a', '#12260f'], p: 'fireflies' }, 'Lava Forge': { c: ['#1a0505', '#3a0e0a', '#6a1a10', '#ff5a1f', '#200808'], p: 'embers' },
        'Neon Orbit': { c: ['#05041a', '#160a3a', '#3a1a7a', '#ff2fd0', '#0a0628'], p: 'dust' }, 'Desert Dusk': { c: ['#2a1830', '#6a3a4a', '#c87a4a', '#ffd35a', '#3a2030'], p: 'dust' } };
      const fxSets = {};
      function themeFx(th) {
        for (const k in fxSets) fxSets[k].g.visible = false;
        if (!fxSets[th.name]) { const g = new THREE.Group(); scene.add(g); const d = FXT[th.name];
          FX.backdrop(g, { cx: 0, cy: -2, w: 90, h: 60, holeW: COLS + 10, holeH: VIS + 2, z: -14, height: 12, rim: 10, seed: 40 + Object.keys(fxSets).length, ridge: 0.65,
            colors: { low: d.c[0], mid: d.c[1], high: d.c[2], peak: d.c[3], cliff: d.c[4] }, colorMax: 9 });
          const floorM = new THREE.Mesh(new THREE.PlaneGeometry(40, 14), M(th.back, { flatShading: false, roughness: 0.35 })); floorM.rotation.x = -Math.PI / 2; floorM.position.set(0, -VIS / 2 - 0.42, 5); g.add(floorM);
          const mir = FX.mirror(40, 14, { strength: 0.55, blur: 0.2, base: 0.2 }); mir.rotation.x = -Math.PI / 2; mir.position.set(0, -VIS / 2 - 0.41, 5); g.add(mir);
          const sys = FX.particles(g, { preset: d.p, box: [0, 1, 1, 30, 24, 8], count: 150, color: d.p === 'dust' ? [d.c[3], d.c[3], d.c[2]] : undefined });
          fxSets[th.name] = { g, sys }; }
        fxSets[th.name].g.visible = true;
        st3.fx = { sun: new THREE.Vector3(0, 14, -40), rays: 0.5, rayColor: th.frame, bloom: 0.8, threshold: 0.8 };
      }
      function applyLevel() {
        themeFx(THEMES[(level - 1) % THEMES.length]);
        const th = THEMES[(level - 1) % THEMES.length], song = SONGS[(level - 1) % SONGS.length];
        st3.setSky(th.sky); frameMat.color.set(th.frame); frameMat.emissive.set(th.frame); back.material = M(th.back, { flatShading: false }); st3.hemi.color.set(th.light);
        if (level > 1) { api.music(song); api.tempo(1 + Math.min(0.3, Math.floor((level - 1) / SONGS.length) * 0.1)); api.banner(`Level ${level} · ${th.name}`, song.name); }
      }
      reset(); applyLevel();
      return {
        update(dt) {
          t += dt; if (over) return;
          flash = flash.filter(f => (f.t -= dt) > 0);
          if (clearing) { clearing.t += dt; if (clearing.t > 0.28) finishClear(); return; }
          const kb = api.inputMode() === 'kb';
          // hold
          if ((api.pressed('x') || api.pressed('l') || api.pressed('r')) && canHold) { const k = cur.k; if (hold) spawn(hold); else spawn(); hold = k; canHold = false; api.sfx('select'); return; }
          if (kb ? (api.pressed('up') || api.keyPressed('KeyX')) : api.pressed('a')) rotate(1);
          if (kb ? api.keyPressed('KeyZ') : api.pressed('b')) rotate(-1);
          // horizontal with DAS / ARR
          const dir = (api.held('right') ? 1 : 0) - (api.held('left') ? 1 : 0);
          if (dir !== das.dir) { das = { dir, t: 0 }; if (dir) move(dir); }
          else if (dir) { das.t += dt; if (das.t > 0.16) { while (das.t > 0.16 + 0.045) { das.t -= 0.045; move(dir); } } }
          // hard drop
          if (kb ? api.keyPressed('Space') : api.pressed('up')) { const gy = ghostY(); for (const [x, y] of cells(cur.x, gy, cur.r)) flash.push({ x, y, t: 0.15 }); cur.y = gy; lock(); return; }
          // gravity / soft drop
          const soft = api.held('down'); const g = api.cheat('nograv') && !soft ? Infinity : soft ? Math.min(0.05, gravity()) : gravity();
          if (soft && !wasSoft) gravT = 0; wasSoft = soft;
          gravT = Math.min(gravT + dt, g === Infinity ? 0 : g * 1.5);
          while (gravT >= g) { gravT -= g; if (!onFloor()) { cur.y++; } else break; }
          if (onFloor()) { lockT += dt; if (lockT > 0.5) lock(); } else lockT = 0;
          api.hud({ score, chips: [`Level ${level}`, `Lines ${lines}`] });
        },
        render() {
          const v = api.view; st3.frame(v, 0, 0, 20, 21, { margin: 1.02, tilt: 0.12, bottom: api.inputMode() === 'touch' ? 150 : 10 });
          const o = new THREE.Object3D(), col = new THREE.Color(); let n = 0, gn = 0;
          const put = (x, y, c, k = 1) => { o.position.set(x - COLS / 2 + 0.5, VIS / 2 - (y - 2) - 0.5, 0); o.scale.setScalar(0.92 * k); o.rotation.set(0, 0, 0); o.updateMatrix(); cubes.setMatrixAt(n, o.matrix); cubes.setColorAt(n, col.set(c)); n++; };
          for (let y = 2; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (board[y][x]) { const fl = clearing && clearing.rows.includes(y); put(x, y, fl ? '#ffffff' : COLORS[board[y][x]], fl ? 1 - clearing.t / 0.35 : 1); }
          if (cur && !over && !clearing) {
            const gy = ghostY(); for (const [x, y] of cells(cur.x, gy, cur.r)) if (y >= 2) { o.position.set(x - COLS / 2 + 0.5, VIS / 2 - (y - 2) - 0.5, 0); o.scale.setScalar(0.9); o.updateMatrix(); ghost.setMatrixAt(gn++, o.matrix); }
            for (const [x, y] of cells(cur.x, cur.y, cur.r)) if (y >= 2) put(x, y, COLORS[cur.k]);
          }
          // previews: hold on the left, next five on the right
          const preview = (k, cx, cy, sc) => { if (!k) return; const m = STATES[k][0], pts = []; m.forEach((row, yy) => row.forEach((vv, xx) => vv && pts.push([xx, yy])));
            const mx = (Math.min(...pts.map(q => q[0])) + Math.max(...pts.map(q => q[0]))) / 2, my = (Math.min(...pts.map(q => q[1])) + Math.max(...pts.map(q => q[1]))) / 2;
            for (const [xx, yy] of pts) { o.position.set(cx + (xx - mx) * sc, cy - (yy - my) * sc, 0); o.scale.setScalar(0.9 * sc); o.updateMatrix(); cubes.setMatrixAt(n, o.matrix); cubes.setColorAt(n, col.set(COLORS[k])); n++; } };
          preview(hold, -8.3, 7.4, 0.75); queue.slice(0, 5).forEach((k, i) => preview(api.cheat('ionly') ? 'I' : k, 8.3, 7.6 - i * 2.6, i ? 0.6 : 0.75));
          holdDim.visible = !canHold && !!hold;
          cubes.count = n; ghost.count = gn; cubes.instanceMatrix.needsUpdate = ghost.instanceMatrix.needsUpdate = true; if (cubes.instanceColor) cubes.instanceColor.needsUpdate = true;
          for (const f of flash) { /* hard-drop flash handled by brief scale pulse */ }
          st3.render(v);
        },
        cheat(id) { if (id === 'clear') { board.splice(ROWS - 4, 4); while (board.length < ROWS) board.unshift(Array(COLS).fill(null)); api.sfx('tetra'); } },
      };
    },
  });
})();
