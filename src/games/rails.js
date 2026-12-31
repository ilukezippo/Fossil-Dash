/* RAIL RUSH — 3D three-lane runner through a canyon rail yard. Dodge trains, jump barriers, roll under gates. */
(() => {
  const LANES = [-2.2, 0, 2.2], SPAWN_Z = -105, TRAIN_H = 3.1;
  let R3 = null; // one renderer reused across runs

  function setup(canvas) {
    const { M, MG, G, part, glow, ADD } = TK;
    const renderer = Stage.R();
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58, 1, 0.1, 400);
    const sky = document.createElement('canvas'); sky.width = 2; sky.height = 256; const sx = sky.getContext('2d'); const sg = sx.createLinearGradient(0, 0, 0, 256);
    sg.addColorStop(0, '#2b1f5c'); sg.addColorStop(0.55, '#f08a5d'); sg.addColorStop(1, '#ffd29a'); sx.fillStyle = sg; sx.fillRect(0, 0, 2, 256);
    const st = new THREE.CanvasTexture(sky); st.colorSpace = THREE.SRGBColorSpace; scene.background = st; scene.fog = new THREE.Fog('#f4a274', 45, 125);
    scene.add(new THREE.HemisphereLight('#ffe0c8', '#5a3a4a', 1.3));
    const sun = new THREE.DirectionalLight('#ffd0a0', 2.4); sun.position.set(-6, 14, 6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 12, bottom: -30, near: 1, far: 60 }); sun.shadow.bias = -0.0006; sun.target.position.set(0, 0, -8); scene.add(sun, sun.target);
    // ground and rails
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 400), M('#b9825a', { flatShading: false })); ground.rotation.x = -Math.PI / 2; ground.position.z = -150; ground.receiveShadow = true; scene.add(ground);
    const bed = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 400), M('#7b5f55', { flatShading: false })); bed.rotation.x = -Math.PI / 2; bed.position.set(0, 0.01, -150); bed.receiveShadow = true; scene.add(bed);
    for (const lx of LANES) for (const s of [-0.55, 0.55]) { const r = new THREE.Mesh(G.box, M('#d6d9e3', { metalness: 0.7, roughness: 0.3 })); r.scale.set(0.09, 0.12, 400); r.position.set(lx + s, 0.16, -150); scene.add(r); }
    const NS = 120, sleepers = new THREE.InstancedMesh(G.box, M('#5a3d2e'), NS * 3); sleepers.receiveShadow = true; scene.add(sleepers);
    // canyon walls and buildings as instanced blocks on both sides
    const NB = 70, blocks = new THREE.InstancedMesh(G.box, M('#a85a48'), NB); blocks.castShadow = false; blocks.receiveShadow = true; scene.add(blocks);
    const bdat = Array.from({ length: NB }, (_, i) => ({ side: i % 2 ? 1 : -1, x: 7 + Math.random() * 8, z: -i * 5, w: 3 + Math.random() * 4, h: 3 + Math.random() * 14, d: 3 + Math.random() * 4, c: new THREE.Color().setHSL(0.03 + Math.random() * 0.05, 0.45, 0.35 + Math.random() * 0.15) }));
    bdat.forEach((b, i) => blocks.setColorAt(i, b.c));
    const far = new THREE.Group(); scene.add(far);
    for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(G.cone5, M('#8a4a5a', { fog: true })); const h = 30 + Math.random() * 40; m.scale.set(20 + Math.random() * 20, h, 16); m.position.set((i % 2 ? 1 : -1) * (40 + Math.random() * 40), h / 2 - 2, -140 - Math.random() * 100); far.add(m); }
    const sunDisc = new THREE.Mesh(G.disc, new THREE.MeshBasicMaterial({ color: '#ffe0a0', fog: false })); sunDisc.scale.setScalar(14); sunDisc.position.set(-30, 40, -300); scene.add(sunDisc); glow(sunDisc, '#ffb070', 5, 0.6);
    // effects: procedural canyon walls along the line, image-based lighting, dust and god rays from the low sun
    const canyon = FX.scrollTerrain(scene, { axis: 'z', tile: 180, d: 180, pos: [0, -0.4, -90], height: 34, scale: 0.03, ridge: 0.75, seed: 9,
      colors: { low: '#b9825a', mid: '#a8603e', high: '#c87a50', peak: '#f0c090', cliff: '#7a3a30' },
      flat: (x) => { const a = Math.max(0, Math.abs(x) - 17) / 22; return Math.min(1, a * a); } });
    FX.environment(renderer, scene, { stops: ['#5a6ab0', '#f4a274', '#7b5f55'], sunDir: new THREE.Vector3(-0.1, 0.13, -1), sunColor: '#ffd0a0' });
    scene.children.forEach(o => { if (o.isHemisphereLight) o.intensity *= 0.6; });
    FX.particles(camera, { preset: 'dust', box: [0, 0, -10, 24, 10, 16], count: 140, color: ['#ffe0b8', '#ffd0a0', '#fff0d8'] }); scene.add(camera);
    const fx = { sun: sunDisc, rays: 0.65, rayColor: '#ffc890', bloom: 0.6, threshold: 0.9 };
    return { renderer, scene, camera, sleepers, blocks, bdat, NS, canyon, fx, w: 0, h: 0 };
  }

  function buildTrain(len, moving) {
    const { M, MG, G, part } = TK; const g = new THREE.Group(); const col = moving ? '#d94f45' : ['#3a7bd5', '#2fb38f', '#f0a030'][Math.floor(Math.random() * 3)];
    part(g, G.box, M(col, { flatShading: false, roughness: 0.5 }), [0, TRAIN_H / 2 + 0.25, -len / 2], [1.9, TRAIN_H - 0.3, len]);
    part(g, G.box, M('#e9ecf2'), [0, TRAIN_H + 0.05, -len / 2], [1.95, 0.15, len]);
    part(g, G.box, M('#24283a'), [0, TRAIN_H * 0.62, 0.02], [1.6, 0.9, 0.05]);
    for (let z = -2; z > -len + 1; z -= 2.4) for (const s of [1, -1]) part(g, G.box, M('#cfe6ff', { emissive: '#3a5a7a', emissiveIntensity: 0.4 }), [0.96 * s, TRAIN_H * 0.6, z], [0.04, 0.8, 1.4], [0, 0, 0], false);
    part(g, G.box, M('#1f2230'), [0, 0.2, -len / 2], [1.7, 0.35, len - 0.6]);
    if (moving) { for (const s of [0.55, -0.55]) part(g, G.sph, MG('#fff2c0', 3), [s, 0.9, 0.06], 0.16, [0, 0, 0], false); }
    else part(g, G.box, M('#ffcf3f'), [0, TRAIN_H * 0.95, 0.03], [1.9, 0.15, 0.04], [0, 0, 0], false);
    return g;
  }
  function buildRamp() { const { M, G, part } = TK; const g = new THREE.Group(); const len = 6;
    const geo = new THREE.BufferGeometry(); const v = [-0.95, 0, 0, 0.95, 0, 0, -0.95, TRAIN_H, -len, 0.95, TRAIN_H, -len, -0.95, 0, -len, 0.95, 0, -len];
    geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.setIndex([0, 1, 3, 0, 3, 2, 0, 2, 4, 1, 5, 3, 2, 3, 5, 2, 5, 4]); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, M('#8a8f9e', { side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; g.add(m);
    for (let i = 1; i < 6; i++) part(g, G.box, M('#ffcf3f'), [0, TRAIN_H * i / 6 + 0.03, -len * i / 6], [1.9, 0.04, 0.12], [Math.atan2(TRAIN_H, len), 0, 0], false);
    return g; }
  function buildBarrier(high) { const { M, G, part } = TK; const g = new THREE.Group();
    if (!high) { part(g, G.box, M('#f2f2f2'), [0, 0.55, 0], [1.8, 0.45, 0.2]); for (let i = 0; i < 4; i++) part(g, G.box, M('#e8463c'), [-0.67 + i * 0.45, 0.55, 0.11], [0.2, 0.45, 0.02], [0, 0, 0.5], false);
      for (const s of [-0.75, 0.75]) part(g, G.box, M('#555a6a'), [s, 0.2, 0], [0.1, 0.4, 0.1]); }
    else { for (const s of [-0.9, 0.9]) part(g, G.box, M('#555a6a'), [s, 1.25, 0], [0.14, 2.5, 0.14]); part(g, G.box, M('#ffcf3f'), [0, 1.55, 0], [1.9, 0.75, 0.16]);
      for (let i = 0; i < 4; i++) part(g, G.box, M('#24283a'), [-0.67 + i * 0.45, 1.55, 0.09], [0.18, 0.75, 0.02], [0, 0, 0.5], false); }
    return g; }

  Arcade.register({
    id: 'rails', name: 'Rail Rush', genre: '3D lane runner', color: '#3a7bd5', touch: 'swipe', three: true, touchHint: 'Swipe left, right, up to jump, down to roll',
    about: 'Run down the rail yard. Switch lanes to avoid trains, jump the striped barriers, roll under yellow gates, and use ramps to run along train roofs. Your runner is the one you picked in Fossil Dash.',
    controls: [['Change lane', '<kbd>←</kbd> <kbd>→</kbd>', '<kbd>D-pad</kbd> / stick', 'Swipe ◀ ▶'], ['Jump', '<kbd>↑</kbd> <kbd>Space</kbd>', '<kbd>A</kbd> / <kbd>↑</kbd>', 'Swipe up'], ['Roll · drop', '<kbd>↓</kbd>', '<kbd>B</kbd> / <kbd>↓</kbd>', 'Swipe down']],
    cheats: [
      { id: 'god', label: 'Ghost runner', desc: 'Run straight through trains and barriers.' },
      { id: 'magnet', label: 'Coin magnet', desc: 'Pulls coins from every lane.' },
      { id: 'jump', label: 'Super sneakers', desc: 'Jump high enough to land on train roofs.' },
    ],
    music: { bpm: 132, root: 47, scale: [0, 2, 4, 7, 9], wave: 'square' },
    thumb(c, w, h, t) {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2b1f5c'); g.addColorStop(0.6, '#f08a5d'); g.addColorStop(1, '#ffd29a'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      const vx = w / 2, vy = h * 0.38; c.fillStyle = '#b9825a'; c.beginPath(); c.moveTo(0, h); c.lineTo(vx - 4, vy); c.lineTo(vx + 4, vy); c.lineTo(w, h); c.fill();
      c.strokeStyle = '#d6d9e3'; c.lineWidth = 2; for (const k of [-1.5, -0.5, 0.5, 1.5]) { c.beginPath(); c.moveTo(vx + k * 4, vy); c.lineTo(vx + k * 90, h); c.stroke(); }
      for (let i = 0; i < 8; i++) { const z = ((i / 8 + t * 0.6) % 1), y = vy + (h - vy) * z * z, hw = 8 + 150 * z * z; c.fillStyle = 'rgba(90,61,46,.8)'; c.fillRect(vx - hw, y, hw * 2, 2 + z * 4); }
      c.fillStyle = '#3a7bd5'; c.fillRect(vx + 18, vy + 14, 34, 40); c.fillStyle = '#e9ecf2'; c.fillRect(vx + 18, vy + 12, 34, 4);
      Sprites.draw(c, 'rexa', vx - 10, h - 14, 62, { mode: 'run' });
    },
    create(api) {
      if (!R3) R3 = setup(api.canvas3d);
      const { scene, camera, renderer } = R3; const world = new THREE.Group(); scene.add(world);
      let charId = 'pip'; try { charId = (JSON.parse(localStorage.getItem('fossildash.v1') || '{}').char) || 'pip'; } catch (e) {}
      const rig = FossilChars.build(charId); scene.add(rig.root);
      const shieldM = new THREE.Mesh(TK.G.sph, new THREE.MeshStandardMaterial({ color: '#7ee0ff', emissive: '#3fb8ff', emissiveIntensity: 0.6, transparent: true, opacity: 0.25, depthWrite: false })); shieldM.scale.set(0.9, 1, 0.9); shieldM.position.y = 0.75; rig.root.add(shieldM);
      const P = { lane: 1, x: 0, y: 0, vy: 0, roll: 0, ground: true, t: 0, dead: false, stumble: 0 };
      let objs = [], coins = [], powers = [], speed = 15, dist = 0, coinN = 0, nextRow = 30, t = 0, st = 'play', deadT = 0, eff = { magnet: 0, jump: 0 }, shield = false, sleepOff = 0;
      const coinGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.08, 18), coinMat = TK.M('#ffcf3f', { metalness: 0.6, roughness: 0.25, emissive: '#7a5200', emissiveIntensity: 0.4, flatShading: false });
      function add(type, lane, z, extra = {}) {
        const o = Object.assign({ type, lane, z, len: 0.4 }, extra);
        o.mesh = type === 'train' ? buildTrain(o.len, o.moving) : type === 'ramp' ? buildRamp() : buildBarrier(type === 'high');
        o.mesh.traverse(m => { if (m.isMesh) m.castShadow = true; });
        if (type === 'ramp') o.len = 6;
        o.mesh.position.set(LANES[lane], 0, z); world.add(o.mesh); objs.push(o); return o;
      }
      function addCoin(lane, z, y) { const m = new THREE.Mesh(coinGeo, coinMat); m.rotation.z = Math.PI / 2; m.position.set(LANES[lane], y, z); m.castShadow = true; world.add(m); coins.push({ lane, z, y, m }); }
      function spawnRow(z = SPAWN_Z) { const kinds = [];
        const r = Math.random();
        if (r < 0.35) { // trains in 1-2 lanes, maybe with a ramp
          const lanes = [0, 1, 2].sort(() => Math.random() - 0.5).slice(0, Math.random() < 0.5 ? 1 : 2);
          for (const l of lanes) { const moving = Math.random() < 0.25 && dist > 300, len = moving ? 12 : 14 + Math.floor(Math.random() * 3) * 6;
            const ramp = !moving && Math.random() < 0.45; if (ramp) { add('ramp', l, z + 6); for (let i = 0; i < 5; i++) addCoin(l, z - 2 - i * 2.4, TRAIN_H + 0.7); }
            add('train', l, z, { len, moving, ramp }); kinds[l] = 'train'; }
        } else {
          for (let l = 0; l < 3; l++) { const q = Math.random(); if (q < 0.3) { add('low', l, z); kinds[l] = 'low'; } else if (q < 0.5) { add('high', l, z); kinds[l] = 'high'; } }
          if (kinds.filter(Boolean).length === 3 && kinds.every(k => k === 'high')) { /* still passable by rolling */ }
        }
        const free = [0, 1, 2].filter(l => kinds[l] !== 'train'); const cl = free[Math.floor(Math.random() * free.length)];
        if (cl !== undefined && Math.random() < 0.8) { const arc = kinds[cl] === 'low'; for (let i = 0; i < 6; i++) addCoin(cl, z + 10 - i * 2, arc ? 0.7 + Math.sin(i / 5 * Math.PI) * 1.6 : 0.7); }
        if (Math.random() < 0.08) { const l = free[0] ?? 1; const k = ['magnet', 'jump', 'shield'][Math.floor(Math.random() * 3)]; const m = new THREE.Group(); TK.part(m, TK.G.octa, TK.MG(k === 'magnet' ? '#ff6b6b' : k === 'jump' ? '#6fdc7a' : '#7ee0ff', 1.5), [0, 0, 0], 0.4, [0, 0, 0], false); TK.glow(m, '#ffffff', 2, 0.5);
          m.position.set(LANES[l], 1.1, z + 20); world.add(m); powers.push({ k, lane: l, z: z + 20, m }); }
        nextRow = Math.max(18, 34 - dist / 200);
      }
      function groundAt(lane, z0 = 0) {
        let h = 0; for (const o of objs) { if (o.lane !== lane) continue;
          if (o.type === 'train' && z0 <= o.z + 0.2 && z0 >= o.z - o.len) h = Math.max(h, TRAIN_H + 0.05);
          if (o.type === 'ramp' && z0 <= o.z && z0 >= o.z - o.len) h = Math.max(h, (o.z - z0) / o.len * TRAIN_H); }
        return h;
      }
      function hit() {
        if (api.cheat('god')) return false;
        if (shield) { shield = false; api.sfx('hit'); api.rumble(0.4, 0.3, 120); P.stumble = 1; return true; }
        P.dead = true; st = 'dead'; deadT = 0; api.sfx('die'); api.rumble(1, 0.8, 400); return true;
      }
      spawnRow(-45); spawnRow(-75); nextRow = 20;
      return {
        update(dt) {
          t += dt;
          if (st === 'dead') { deadT += dt; if (deadT > 1.2 && st !== 'done') { st = 'done'; const m = Math.floor(dist); api.gameOver({ score: m + coinN * 10, reason: 'Crashed', title: 'Rail Rush', stats: [['Distance', m + ' m'], ['Coins', coinN]] }); } return; }
          if (st !== 'play') return;
          speed = Math.min(30, 15 + dist / 120); const mv = speed * dt; dist += mv; sleepOff = (sleepOff + mv) % 1.2;
          for (const k in eff) eff[k] = Math.max(0, eff[k] - dt); P.stumble = Math.max(0, P.stumble - dt);
          // input
          if (api.pressed('left') && P.lane > 0) { const nl = P.lane - 1; if (P.y + 0.1 >= groundAt(nl) || api.cheat('god')) { P.lane = nl; api.sfx('whoosh'); } else { api.sfx('hit'); P.stumble = 0.4; } }
          if (api.pressed('right') && P.lane < 2) { const nl = P.lane + 1; if (P.y + 0.1 >= groundAt(nl) || api.cheat('god')) { P.lane = nl; api.sfx('whoosh'); } else { api.sfx('hit'); P.stumble = 0.4; } }
          const gH = groundAt(P.lane);
          if ((api.pressed('up') || api.pressed('a')) && P.ground) { P.vy = (eff.jump > 0 || api.cheat('jump')) ? 15.5 : 11; P.ground = false; P.roll = 0; api.sfx('jump'); }
          if (api.pressed('down') || api.pressed('b')) { if (!P.ground) P.vy = -22; P.roll = 0.75; api.sfx('whoosh'); }
          P.roll = Math.max(0, P.roll - dt);
          P.x += (LANES[P.lane] - P.x) * Math.min(1, dt * 14);
          P.vy -= 34 * dt; P.y += P.vy * dt;
          if (P.y <= gH) { if (!P.ground && P.vy < -6) api.sfx('drop'); P.y = gH; P.vy = 0; P.ground = true; } else if (P.y > gH + 0.05) P.ground = false;
          // world scroll
          for (const o of objs) { o.z += mv + (o.moving ? 10 * dt : 0); o.mesh.position.z = o.z; }
          for (const c of coins) { c.z += mv; if (eff.magnet > 0 || api.cheat('magnet')) { if (c.z > -14) { c.m.position.x += (P.x - c.m.position.x) * Math.min(1, dt * 8); c.y += (P.y + 0.7 - c.y) * Math.min(1, dt * 8); c.lane = P.lane; } }
            c.m.position.z = c.z; c.m.position.y = c.y; c.m.rotation.y = t * 4; }
          for (const p of powers) { p.z += mv; p.m.position.z = p.z; p.m.rotation.y = t * 3; }
          nextRow -= mv; if (nextRow <= 0) spawnRow();
          R3.canyon.set(dist); for (const b of R3.bdat) { b.z += mv; if (b.z > 10) b.z -= 350; }
          // collisions with obstacles at the player's lane
          const pH = P.roll > 0 ? 0.7 : 1.5;
          for (const o of objs) {
            if (o.lane !== P.lane || o.hitDone) continue;
            const front = o.z + 0.25, back = o.z - (o.type === 'train' ? o.len : o.type === 'ramp' ? o.len : 0.3);
            if (!(front > -0.35 && back < 0.35)) continue;
            if (o.type === 'train' && !(o.ramp && P.y > 1) && P.y < TRAIN_H - 0.6 && o.z + 0.25 - mv * 1.5 < 0.4) { if (hit()) o.hitDone = true; }
            else if (o.type === 'low' && P.y < 0.85) { if (hit()) o.hitDone = true; }
            else if (o.type === 'high' && P.y < 2.0 && P.y + pH > 1.15) { if (hit()) o.hitDone = true; }
          }
          for (const c of coins) if (!c.got && c.lane === P.lane && Math.abs(c.z) < 0.7 && Math.abs(c.y - (P.y + 0.7)) < 1.1) { c.got = true; world.remove(c.m); coinN++; api.sfx('coin'); }
          for (const p of powers) if (!p.got && p.lane === P.lane && Math.abs(p.z) < 0.8) { p.got = true; world.remove(p.m); api.sfx('power');
            if (p.k === 'shield') { shield = true; api.toast('Hoverboard shield'); } else { eff[p.k] = 10; api.toast(p.k === 'magnet' ? 'Coin magnet' : 'Super sneakers'); } }
          const keep = (arr, len) => arr.filter(o => { const gone = o.z - (len(o)) > 12 || o.got; if (gone && !o.got) world.remove(o.mesh || o.m); return !gone; });
          objs = keep(objs, o => o.type === 'train' ? o.len : o.len); coins = keep(coins, () => 0); powers = keep(powers, () => 0);
          const chips = [`${Math.floor(dist)} m`, `Coins ${coinN}`]; if (eff.magnet) chips.push(`Magnet ${Math.ceil(eff.magnet)}s`); if (eff.jump) chips.push(`Sneakers ${Math.ceil(eff.jump)}s`); if (shield) chips.push('Shield');
          api.hud({ score: Math.floor(dist) + coinN * 10, chips });
        },
        render() {
          const R = R3, w = api.view.w, h = api.view.h;
          if (renderer._w !== w || renderer._h !== h) { renderer._w = w; renderer._h = h; renderer._dpr = 0; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); renderer.setSize(w, h, false); } camera.aspect = w / h; camera.fov = w / h < 1 ? 72 : 58; camera.updateProjectionMatrix();
          // sleepers
          const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(1.6, 0.12, 0.28);
          let i = 0; for (const lx of LANES) for (let k = 0; k < R.NS; k++) { v.set(lx, 0.06, -k * 1.2 + sleepOff); m4.compose(v, q, s); R.sleepers.setMatrixAt(i++, m4); } R.sleepers.instanceMatrix.needsUpdate = true;
          R.bdat.forEach((b, j) => { v.set(b.side * (b.x + b.w / 2), b.h / 2, b.z); s.set(b.w, b.h, b.d); m4.compose(v, q, s); R.blocks.setMatrixAt(j, m4); }); R.blocks.instanceMatrix.needsUpdate = true;
          // player
          rig.root.position.set(P.x, P.y, 0); shieldM.visible = shield;
          rig.root.rotation.set(0, 0, 0);
          // runs away from the camera (-z), turning into lane changes
          FossilChars.animate(rig, { dt: st === 'play' || P.dead ? undefined : 0, onGround: P.ground, dead: P.dead, duck: P.roll > 0, vy: P.vy, speed: 0.9 + speed / 40, yaw: Math.PI / 2 - Math.max(-0.6, Math.min(0.6, (LANES[P.lane] - P.x) * 0.45)) });
          const camY = 3.6 + P.y * 0.6, sh = P.stumble > 0 ? Math.sin(t * 60) * 0.06 : 0;
          camera.position.set(P.x * 0.6 + sh, camY, 6.8); camera.lookAt(P.x * 0.4, 1.2 + P.y * 0.5, -8);
          FX.render(renderer, scene, camera, R3.fx);
        },
        destroy() { scene.remove(world); scene.remove(rig.root); },
        debug: { P, add, get objs() { return objs; }, clear() { for (const o of objs) world.remove(o.mesh); objs = []; }, get st() { return st; } },
      };
    },
  });
})();
