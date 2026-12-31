/* RED BOUNCE — a modern rolling-ball platformer.
   Collect every ring to open the exit gate. Spikes pop the ball. Yellow spring blocks launch you. */
(() => {
  const T = 32, R = 12;
  const LEVELS = [["############################################################", "#                                                          #", "#                                                          #", "#                                                          #", "#                                   O                      #", "#                                   o                      #", "#                   O                                      #", "#                   o                                      #", "#                 #####                  ####              #", "#       O                                        O      E  #", "# S     o    ^^                C    R            o      e  #", "##########################  ################################", "##########################^^################################", "############################################################"], ["####################################################################################", "#                                       vvvvvvvvv                                  #", "#                                                                                  #", "#                O                                        O                        #", "#                oL                                       o                        #", "#               ####                                     ####                      #", "#                             O                                         O          #", "#                             o                                         o          #", "#             ######        #####       ###            ######         #####        #", "#        O                                   O                                  E  #", "# S      o            ^^          C ^^       o    ^^C            ^^          R  e  #", "########################  ####################  ##############   ###################", "########################^^####################^^##############^^^###################", "####################################################################################"], ["################################################################################################", "#                       vvvvvvv                           vvvvvvvvv                            #", "#                                                                     O                        #", "#             O                     O                                 o                        #", "#             o                     L                                                          #", "#            ####                  ####                                                        #", "#                          O                                  O                     O          #", "#                        ^^o                                  o                     o          #", "#          ######        #####    ####                      #####                 #####        #", "#      O                                          O                                         E  #", "# S    o           ^^^                  CR  ^^^   o    ^^ C           R     ^^^ C           e  #", "####################  #########   #############  #################   ###################  ######", "####################^^#########^^^#############^^#################^^^###################^^######", "################################################################################################"], ["##########################################################################################", "#                                                                                        #", "#                                                                                        #", "#                                                                                        #", "#                                                                                        #", "#              O              O                O                    O                    #", "#              o              o                o                    o                    #", "#                                                                                        #", "#        ####   ####    ####   ####      ####   ####          ####   ####                #", "#                                                                                     E  #", "# S                                  C                  ^                  C          e  #", "##############  #############  ###############  ###################  ##########  #########", "##############^^#############^^###############^^###################^^##########^^#########", "##########################################################################################"], ["####################################################################################################", "#                             vvvvvvv                                             vvvvvvv          #", "#                  O                                                            O                  #", "#                  o                                                            o                  #", "#                                                                                                  #", "#                                             O                       O                            #", "#          O                                  o                       o                            #", "#          o                                                                                       #", "#        ####                           ####   ####             ####   ####                        #", "#                                 O                                                   O         E  #", "# S       ^^       R          C   o                         C                   R     o   C     e  #", "#########################  ##################  ########  ############  #############################", "#########################^^##################^^########^^############^^#############################", "####################################################################################################"], ["##############################################################################################################", "#                                                      vvvvvvv                                               #", "#                                                                         O                                  #", "#                    O                                                    o          O                       #", "#                    o                                                               o                       #", "#                  #####             O                                             #####                     #", "#                                    o          O                                                            #", "#                                               o                                                            #", "#               ######         ####   ####    #####                             ######                       #", "#                                                                                              O          E  #", "# S                        C                          C                   R                C   o          e  #", "#########  #########################  ####################  #####   ##########################################", "#########^^#########################^^####################^^#####^^^##########################################", "##############################################################################################################"], ["###################################################################################################################", "#                                                                  vvvvvvv                         vvvvvvv        #", "#         O                                                                                                       #", "#         o                                                  O                                                    #", "#                                                            o L                                                  #", "#                                                          #####                                    O             #", "#                          O                                                          O             o             #", "#                          o                                                          o                           #", "#                       ######                          ######                     ######     ####   ####         #", "#                                    O     O                           O     O                                 E  #", "# S       R              ^^^^    C   o     o                       C   o     o      ^^^^                   C   e  #", "################   ##############################  ################################################  ##############", "################^^^##############################^^################################################^^##############", "###################################################################################################################"], ["########################################################################################################################", "#                                                              vvvvvvv      vvvvvvv                                    #", "#                                                                                                                      #", "#                                     O                  O                    O                     O                  #", "#                                     o                  o                    o L                   o                  #", "#                     O             #####              #####                #####                 #####                #", "#                     o                                                                                                #", "#                                                                                                                      #", "#               ####   ####      ######             ######               ######                ######                  #", "#                                             O                    O                                        O       E  #", "# S      ^^                  C                o                C   o                       C                o       e  #", "#####################  ###############################################################  ################################", "#####################^^###############################################################^^################################", "########################################################################################################################"], ["##################################################################################################################################", "#                                                vvvvvvv                                                                         #", "#                                  O                                  O                                                          #", "#                                  o                                  o                                                          #", "#                                                                                                                                #", "#                     O                                                                                O                         #", "#                     o                    O        O                                                  o                         #", "#                                          o        o                                                                            #", "#               ####    ####             ####     ####                                           ####    ####                    #", "#                                                                           O              O                                  E  #", "# S                           C    R               ^^    C            R     o          C   o                     ^^^   C      e  #", "#########  ##########   #####################################   ##################  ##################   #########################", "#########^^##########^^^#####################################^^^##################^^##################^^^#########################", "##################################################################################################################################"], ["############################################################################################################################################", "#             vvvvvvv         vvvvvvv        vvvvvvv                                vvvvvvv                   vvvvvvv                      #", "#                                                                                                                                          #", "#                                              O                                      O                                      O             #", "#                                              o L                                    o                                      o             #", "#                             O              #####           O                      #####                     O            #####           #", "#                             o                              o                                                o                            #", "#                                                                                                                                          #", "#                       ####    ####      ######       ####    ####              ######                 ####    ####    ######             #", "#                                                                                                                                       E  #", "# S                                   C                              C                              C                              C    e  #", "#########   #####  ##########   ############################   ##########   ##################   ############   ############################", "#########^^^#####^^##########^^^############################^^^##########^^^##################^^^############^^^############################", "############################################################################################################################################"]];
  const NAMES = ['Twilight Isles', 'Spike Hollow', 'Spring Heights', 'Fern Steps', 'Cloud Bridge', 'Moonlit Pits', 'Bouncy Canyon', 'Thorn Garden', 'Star Spire', 'Sky Citadel'];
  const ACC = 1500, MAXV = 270, GRAV = 1500, JV = 640, RUBBER = 900;

  function sky(c, w, h, camx) {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5b4bd6'); g.addColorStop(0.55, '#c27ae0'); g.addColorStop(1, '#ffc2a8'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,240,220,.9)'; c.beginPath(); c.arc(w * 0.78, h * 0.28, 46, 0, 7); c.fill();
    const hills = [[0.15, 'rgba(120,80,200,.45)', 0.62, 140], [0.3, 'rgba(90,60,170,.55)', 0.72, 90], [0.5, 'rgba(60,40,130,.7)', 0.82, 60]];
    for (const [par, col, base, amp] of hills) { c.fillStyle = col; c.beginPath(); c.moveTo(0, h);
      for (let x = 0; x <= w; x += 16) c.lineTo(x, h * base + Math.sin((x + camx * par) / (amp * 1.6)) * amp * 0.4 + Math.sin((x + camx * par) / 47) * 6); c.lineTo(w, h); c.fill(); }
  }
  const SOLID = ch => ch === '#' || ch === 'R';
  function block(c, map, x, y) {
    const at = (xx, yy) => (map[yy] && map[yy][xx] !== undefined) ? map[yy][xx] : '#';
    const px = x * T, py = y * T, up = !SOLID(at(x, y - 1)), left = !SOLID(at(x - 1, y)), right = !SOLID(at(x + 1, y)), down = !SOLID(at(x, y + 1));
    const g = c.createLinearGradient(0, py, 0, py + T); g.addColorStop(0, '#3a3f8f'); g.addColorStop(1, '#2a2d6a');
    c.fillStyle = g; D.rr(c, px, py, T, T, [up && left ? 10 : 0, up && right ? 10 : 0, down && right ? 10 : 0, down && left ? 10 : 0]); c.fill();
    if (up) { c.fillStyle = '#5ef0b4'; D.rr(c, px, py, T, 9, [left ? 9 : 0, right ? 9 : 0, 3, 3]); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(px + (left ? 6 : 0), py + 2, T - (left ? 6 : 0) - (right ? 6 : 0), 2); }
    c.fillStyle = 'rgba(255,255,255,.05)'; c.beginPath(); c.arc(px + T * 0.3, py + T * 0.65, 3, 0, 7); c.arc(px + T * 0.72, py + T * 0.45, 2, 0, 7); c.fill();
  }
  function spikes(c, x, y, up) {
    for (let i = 0; i < 2; i++) { const bx = x + i * 16; const g = c.createLinearGradient(bx, 0, bx + 16, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#ff7aa8');
      c.fillStyle = g; c.beginPath(); if (up) { c.moveTo(bx + 1, y + T); c.lineTo(bx + 8, y + 10); c.lineTo(bx + 15, y + T); } else { c.moveTo(bx + 1, y); c.lineTo(bx + 8, y + T - 10); c.lineTo(bx + 15, y); } c.closePath(); c.fill(); }
    c.fillStyle = 'rgba(255,90,140,.25)'; c.fillRect(x, up ? y + T - 3 : y, T, 3);
  }
  function ball(c, x, y, rot, s = 1) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = 'rgba(0,0,0,.18)'; D.ell(c, 2, R + 1, R * 0.8, 3); c.fill();
    const g = c.createRadialGradient(-4, -5, 2, 0, 0, R); g.addColorStop(0, '#ff8a7a'); g.addColorStop(1, '#c1121f'); c.fillStyle = g; D.ell(c, 0, 0, R, R); c.fill();
    c.strokeStyle = '#6a0a12'; c.lineWidth = 1.5; c.stroke();
    c.rotate(rot); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, R * 0.6, -0.6, 0.6); c.stroke();
    c.rotate(-rot); c.fillStyle = 'rgba(255,255,255,.8)'; D.ell(c, -4, -5, 3, 2.2, -0.5); c.fill(); c.restore();
  }

  Arcade.register({
    id: 'bounce', name: 'Red Bounce', genre: 'Rolling-ball platformer', color: '#5ef0b4', touch: 'pad', three: true, buttons: [{ a: 'a', label: 'Jump' }],
    about: 'Roll the red ball through ten floating-island levels. Pass through every gold ring to open the exit gate. Spikes pop the ball, yellow spring blocks bounce you sky-high, and crystals save your progress.',
    controls: [['Roll', '<kbd>←</kbd> <kbd>→</kbd> <kbd>A</kbd> <kbd>D</kbd>', '<kbd>D-pad</kbd> / stick', '◀ ▶'], ['Jump', '<kbd>Space</kbd> <kbd>↑</kbd> <kbd>W</kbd>', '<kbd>A</kbd>', 'Jump or ▲']],
    cheats: [
      { id: 'god', label: 'Tough ball', desc: 'Spikes cannot pop the ball.' },
      { id: 'fly', label: 'Moon jump', desc: 'Hold jump to float upward.' },
      { id: 'lives', label: 'Infinite lives', desc: 'Losing a ball costs nothing.' },
      { id: 'rings', label: 'Collect all rings', desc: 'Opens the exit gate right away.', action: true },
      { id: 'skip', label: 'Skip level', desc: 'Jumps to the next level.', action: true },
    ],
    music: { bpm: 116, root: 55, scale: [0, 2, 4, 5, 7, 9], wave: 'square' },
    thumb(c, w, h, t) {
      sky(c, w, h, t * 40); const m = ['        ', '   ##   ', '        ', '########']; const ox = -((t * 40) % T);
      c.save(); c.translate(ox, h - 4 * T); for (let y = 0; y < 4; y++) for (let x = 0; x < 13; x++) { const row = y === 3 || (y === 1 && (x === 4 || x === 5)); if (row) block(c, [m[0].padEnd(13), y === 1 ? '    ##       ' : '             ', '             ', '#############'].map(r => r.split('')), x, y); }
      spikes(c, 8 * T, 2 * T, true); c.restore();
      c.strokeStyle = '#ffd84a'; c.lineWidth = 4; c.shadowColor = '#ffd84a'; c.shadowBlur = 10; D.ell(c, w * 0.72, h - T - 30, 8, 26); c.stroke(); c.shadowBlur = 0;
      ball(c, 80, h - T - R - Math.abs(Math.sin(t * 3)) * 40, t * 6, 1.4);
    },
    create(api) {
      let li = 0, map, rings, got, cp, b, lives = 3, score = 0, t = 0, camx = 0, camy = 0, dead = 0, parts = [], done = false, levelT = 0, jumpBuf = 0;
      const tile = (x, y) => (map[y] && map[y][x]) || '#';
      const solid = ch => ch === '#' || ch === 'R';
      function load(i) {
        li = i; map = LEVELS[i].map(r => r.split('')); rings = []; got = new Set(); levelT = 0;
        map.forEach((row, y) => row.forEach((ch, x) => { if (ch === 'O') rings.push([x, y]); if (ch === 'S') cp = [x, y]; }));
        spawn(); api.banner(`Level ${i + 1}`, NAMES[i]);
      }
      function spawn() { b = { x: cp[0] * T + T / 2, y: cp[1] * T + T - R, vx: 0, vy: 0, ground: false, rot: 0 }; dead = 0; }
      function pop() {
        if (dead) return; dead = 0.9; api.sfx('die'); api.rumble(0.6, 0.4, 200);
        if (S3) S3.parts.forEach(q => { q.l = 0.8; q.vx = (Math.random() - 0.5) * 10; q.vy = Math.random() * 10; q.m.position.set(b.x / T, map.length - b.y / T, 0); q.m.visible = true; });
        if (!api.cheat('lives')) lives--;
      }
      function collide(axis) {
        const x0 = Math.floor((b.x - R) / T), x1 = Math.floor((b.x + R - 0.01) / T), y0 = Math.floor((b.y - R) / T), y1 = Math.floor((b.y + R - 0.01) / T);
        for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
          const ch = tile(tx, ty); if (!solid(ch)) continue;
          if (axis === 'x') { if (b.vx > 0) b.x = tx * T - R; else if (b.vx < 0) b.x = tx * T + T + R; b.vx = 0; }
          else {
            if (b.vy > 0) { b.y = ty * T - R;
              if (ch === 'R') { b.vy = -RUBBER; api.sfx('bounce'); }
              else if (b.vy > 420) { b.vy = -b.vy * 0.32; api.sfx('bounce'); } else { b.vy = 0; b.ground = true; } }
            else if (b.vy < 0) { b.y = ty * T + T + R; b.vy = 0; }
          }
          return;
        }
      }
      const { G, M, MG, ADD, part, glow } = TK;
      const st3 = api.stage({ fov: 38, sky: ['#4b3bc6', '#c27ae0', '#ffc2a8'], fog: ['#d8a0d0', 30, 90] }); const scene = st3.scene;
      st3.lights({ sky: '#ffe6f0', ground: '#3a2a6a', hemi: 1.2, sun: '#fff0e0', sunI: 2.3, shadow: 18 });
      let S3 = null;
      // effects: a far procedural range, a mirror lake behind the course, mist and bubbles, sun rays
      const range = FX.scrollTerrain(scene, { axis: 'x', tile: 220, d: 70, pos: [0, -2, -95], height: 30, scale: 0.02, ridge: 0.7, seed: 17,
        colors: { low: '#3a2a7a', mid: '#5a3a9a', high: '#8a5ab8', peak: '#ffc2e0', cliff: '#4a3488' } });
      const water = new THREE.Mesh(new THREE.PlaneGeometry(600, 60), M('#5a3ab0', { flatShading: false, roughness: 0.1, metalness: 0.2 })); water.rotation.x = -Math.PI / 2; water.position.set(0, -0.2, -31); scene.add(water);
      const waterMirror = FX.mirror(600, 60, { strength: 0.8, blur: 0.08, base: 0.35, tint: '#e8c8ff' }); waterMirror.rotation.x = -Math.PI / 2; waterMirror.position.set(0, -0.19, -31); scene.add(waterMirror);
      const follow = new THREE.Group(); scene.add(follow);
      FX.particles(follow, { preset: 'mist', box: [0, 1, -12, 70, 2, 16], count: 40 });
      FX.particles(follow, { preset: 'bubbles', box: [0, 3, 1.5, 30, 6, 2], count: 70, color: ['#ffe8f8', '#ffd0f0', '#d8c8ff'] });
      const sunS = FX.sun(scene, [0, 26, -140], '#ffe0c8', 46);
      st3.fx = { sun: sunS, rays: 0.5, rayColor: '#ffd8e8', bloom: 0.6, threshold: 0.9 };
      const ballTex = Stage.canvasTex(128, 64, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ff7a6a'); g.addColorStop(1, '#c1121f'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(0, h * 0.45, w, h * 0.1); c.fillRect(w * 0.48, 0, w * 0.06, h); });
      function build3d() {
        if (S3) scene.remove(S3.g);
        const g = new THREE.Group(); scene.add(g); const rows = map.length, cols = map[0].length;
        const solid = (x, y) => { const ch = (map[y] || [])[x]; return ch === '#' || ch === 'R' || ch === undefined; };
        const cells = [], caps = [], springs = [], spikesU = [], spikesD = [];
        map.forEach((row, y) => row.forEach((ch, x) => { if (ch === '#') { cells.push([x, y]); if (!solid(x, y - 1)) caps.push([x, y]); } if (ch === 'R') springs.push([x, y]); if (ch === '^') spikesU.push([x, y]); if (ch === 'v') spikesD.push([x, y]); }));
        const inst = (geo, mat, list, f) => { const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)); const o = new THREE.Object3D(); list.forEach(([x, y], i) => { f(o, x, y); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.count = list.length; m.castShadow = m.receiveShadow = true; g.add(m); return m; };
        inst(G.box, M('#3a3f8f', { flatShading: false }), cells, (o, x, y) => { o.position.set(x + 0.5, rows - y - 0.5, 0); o.scale.set(1, 1, 1.6); o.rotation.set(0, 0, 0); });
        inst(G.box, M('#5ef0b4', { flatShading: false, roughness: 0.6 }), caps, (o, x, y) => { o.position.set(x + 0.5, rows - y - 0.08, 0); o.scale.set(1.02, 0.18, 1.64); });
        inst(G.box, M('#ffcf3f', { emissive: '#ff9f1c', emissiveIntensity: 0.35, flatShading: false }), springs, (o, x, y) => { o.position.set(x + 0.5, rows - y - 0.55, 0); o.scale.set(0.92, 0.9, 1.3); });
        const spk = []; spikesU.forEach(([x, y]) => { for (const dx of [0.25, 0.75]) for (const dz of [-0.35, 0.35]) spk.push([x + dx, rows - y - 1, dz, 1]); }); spikesD.forEach(([x, y]) => { for (const dx of [0.25, 0.75]) for (const dz of [-0.35, 0.35]) spk.push([x + dx, rows - y, dz, -1]); });
        const sm = new THREE.InstancedMesh(G.cone4, M('#ffd6e6', { metalness: 0.4, roughness: 0.3 }), Math.max(1, spk.length)); const o = new THREE.Object3D();
        spk.forEach(([x, y, z, dir], i) => { o.position.set(x, y + dir * 0.32, z); o.rotation.set(dir > 0 ? 0 : Math.PI, Math.PI / 4, 0); o.scale.set(0.2, 0.64, 0.2); o.updateMatrix(); sm.setMatrixAt(i, o.matrix); }); sm.count = spk.length; sm.castShadow = true; g.add(sm);
        const ringMat = MG('#ffd84a', 1.4), ringDone = M('#8a8aa8', { transparent: true, opacity: 0.4 });
        const rs = rings.map(([x, y]) => { const m = part(g, G.torus, ringMat, [x + 0.5, rows - y - 1, 0], [0.32, 0.92, 1.6], [0, 1.25, 0], false); return { m, x, key: x + ',' + y }; });
        const lifes = [], gates = [], cps = [];
        const doorShut = M('#22255a'), doorOpen = MG('#5ef0b4', 1.5), cpOff = M('#d8d8f0', { transparent: true, opacity: 0.8 }), cpOn = MG('#5ef0b4', 1.6);
        map.forEach((row, y) => row.forEach((ch, x) => {
          if (ch === 'L') { const m = new THREE.Mesh(G.sph, M('#e8222f', { flatShading: false, roughness: 0.3 })); m.scale.setScalar(0.28); m.position.set(x + 0.5, rows - y - 0.5, 0); g.add(m); lifes.push({ m, x, y }); }
          if (ch === 'C') { const m = part(g, G.octa, cpOff, [x + 0.5, rows - y - 0.55, 0], [0.26, 0.42, 0.26]); cps.push({ m, x, y }); }
          if (ch === 'E') { const gg = new THREE.Group(); gg.position.set(x + 0.5, rows - y - 2, 0); g.add(gg);
            part(gg, G.box, M('#2a2550'), [0, 1.05, -0.2], [1.5, 2.3, 0.4]); const door = part(gg, G.box, doorShut, [0, 1, 0.05], [1, 1.9, 0.12], [0, 0, 0], false);
            const bars = new THREE.Group(); gg.add(bars); for (let i = 0; i < 4; i++) part(bars, G.cyl, M('#b8bcd8', { metalness: 0.7 }), [-0.36 + i * 0.24, 1, 0.16], [0.04, 1.8, 0.04]); gates.push({ door, bars }); }
        }));
        // scenery: distant floating islands and hills that drift with the camera (parallax)
        const far = [];
        for (let i = 0; i < 14; i++) { const h = 10 + Math.random() * 12; const m = part(g, G.cone5, M(i % 2 ? '#5a46b0' : '#6a52c0'), [0, h / 2 - 2, -55 - Math.random() * 25], [10 + Math.random() * 8, h, 9], [0, Math.random() * 3, 0], false); far.push({ o: m, x0: i * 16 - 30, f: 0.55 }); }
        for (let i = 0; i < 8; i++) { const isl = new THREE.Group(); part(isl, G.cone5, M('#5a3a8a'), [0, -1.2, 0], [1.6, 2.4, 1.6], [Math.PI, 0, 0], false); part(isl, G.cyl, M('#5ef0b4', { flatShading: false }), [0, 0.05, 0], [1.6, 0.25, 1.6], [0, 0, 0], false);
          isl.position.set(0, 9 + Math.random() * 3, -14 - Math.random() * 6); g.add(isl); far.push({ o: isl, x0: i * 22, f: 0.3 }); }
        const ball = new THREE.Mesh(new THREE.SphereGeometry(R / T, 28, 20), new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.25, metalness: 0.05 })); ball.castShadow = true; g.add(ball);
        const shadow = new THREE.Mesh(G.disc, new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.3, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.scale.setScalar(0.32); g.add(shadow);
        const partsM = []; for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(G.sph, M('#e8222f')); m.scale.setScalar(0.08); m.visible = false; g.add(m); partsM.push({ m, l: 0, vx: 0, vy: 0 }); }
        S3 = { g, li, ball, shadow, rings: rs, lifes, gates, cps, far, ringMat, ringDone, doorShut, doorOpen, cpOn, cpOff, parts: partsM };
      }
      load(0);
      return {
        update(dt) {
          if (done) return; t += dt; levelT += dt;
          for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 900 * dt; p.l -= dt; } parts = parts.filter(p => p.l > 0);
          if (dead) { dead -= dt; if (dead <= 0) { if (lives <= 0) { done = true; api.gameOver({ score, reason: 'Out of balls', title: 'Red Bounce', stats: [['Level', li + 1]] }); return; } spawn(); } return; }
          const dir = (api.held('right') ? 1 : 0) - (api.held('left') ? 1 : 0);
          b.vx += dir * ACC * (b.ground ? 1 : 0.7) * dt;
          if (!dir) b.vx *= Math.exp(-(b.ground ? 5 : 1) * dt);
          b.vx = Math.max(-MAXV, Math.min(MAXV, b.vx));
          if (api.pressed('a') || api.pressed('up')) jumpBuf = 0.12; jumpBuf -= dt;
          if (jumpBuf > 0 && b.ground) { b.vy = -JV; b.ground = false; jumpBuf = 0; api.sfx('jump'); }
          if (api.cheat('fly') && (api.held('a') || api.held('up'))) b.vy = Math.max(b.vy - 2600 * dt, -320);
          if (!(api.held('a') || api.held('up')) && b.vy < -JV * 0.45 && b.vy > -JV - 1) b.vy = -JV * 0.45; // short hop on tap
          b.vy = Math.min(b.vy + GRAV * dt, 900);
          b.ground = false;
          b.x += b.vx * dt; collide('x'); b.y += b.vy * dt; collide('y');
          if (!b.ground) { const below = tile(Math.floor(b.x / T), Math.floor((b.y + R + 1) / T)); if (solid(below) && b.vy >= 0 && (b.y + R) % T < 1) b.ground = true; }
          b.rot += b.vx * dt / R;
          // hazards & pickups around the ball
          const cx0 = Math.floor((b.x - R) / T), cx1 = Math.floor((b.x + R) / T), cy0 = Math.floor((b.y - R) / T), cy1 = Math.floor((b.y + R) / T);
          for (let ty = cy0; ty <= cy1; ty++) for (let tx = cx0; tx <= cx1; tx++) {
            const ch = tile(tx, ty), rx = tx * T, ry = ty * T;
            const hit = (x, y, w, h) => { const px = Math.max(x, Math.min(b.x, x + w)), py = Math.max(y, Math.min(b.y, y + h)); return (px - b.x) ** 2 + (py - b.y) ** 2 < (R - 2) ** 2; };
            if (ch === '^' && hit(rx + 3, ry + 14, T - 6, T - 14) && !api.cheat('god')) pop();
            if (ch === 'v' && hit(rx + 3, ry, T - 6, T - 14) && !api.cheat('god')) pop();
            if (ch === 'C' && (cp[0] !== tx || cp[1] !== ty)) { cp = [tx, ty]; api.sfx('power'); api.toast('Checkpoint'); }
            if (ch === 'L' && hit(rx, ry, T, T)) { map[ty][tx] = ' '; lives++; api.sfx('power'); api.toast('Extra ball'); }
          }
          for (const [rx, ry] of rings) { const k = rx + ',' + ry; if (got.has(k)) continue;
            if (Math.abs(b.x - (rx * T + T / 2)) < 14 && b.y > ry * T + 6 && b.y < ry * T + 2 * T - 6) { got.add(k); score += 100; api.sfx('ring'); if (got.size === rings.length) { api.banner('Gate open', 'Head for the exit'); api.sfx('power'); } } }
          // exit
          if (got.size === rings.length) map.forEach((row, y) => row.forEach((ch, x) => { if (ch === 'E' && Math.abs(b.x - (x * T + T / 2)) < T && b.y > y * T && b.y < y * T + 2 * T) {
            score += Math.max(0, 1000 - Math.floor(levelT * 5)); api.sfx('win');
            if (li + 1 < LEVELS.length) load(li + 1); else { done = true; api.win({ score, title: 'All levels cleared', reason: 'Red Bounce', stats: [['Balls left', lives]] }); } } }));
          if (b.y > map.length * T + 100) pop();
          api.hud({ score, chips: [`Level ${li + 1}`, `Rings ${got.size}/${rings.length}`, `Balls ${api.cheat('lives') ? '∞' : lives}`] });
        },
        render() {
          const v = api.view; if (!S3 || S3.li !== li) build3d();
          const rows = map.length, vh = rows + 0.6, aspect = v.w / v.h, vw = vh * aspect;
          const bx = b.x / T, by = rows - b.y / T;
          camx += ((bx - vw * 0.42 + vw / 2) - camx) * 0.12; camx = Math.max(vw / 2, Math.min(map[0].length - vw / 2, camx));
          st3.frame(v, camx, rows / 2, vw, vh, { top: 0, bottom: 0, margin: 1 });
          st3.sun.position.set(camx - 6, 20, 14); st3.sun.target.position.set(camx, 5, 0);
          for (const it of S3.far) { it.o.position.x = it.x0 + camx * it.f; }
          range.group.position.x = camx; range.set(camx * 0.85); water.position.x = waterMirror.position.x = follow.position.x = camx; sunS.position.x = camx + 14;
          // ball
          S3.ball.visible = !dead; S3.ball.position.set(bx, by, 0); S3.ball.rotation.z = -b.rot;
          S3.shadow.position.set(bx, Math.floor(by - 0.38) + 0.02, 0); S3.shadow.visible = !dead;
          // rings, life balls, gate
          S3.rings.forEach(r => { const k = got.has(r.key); r.m.material = k ? S3.ringDone : S3.ringMat; r.m.rotation.y = 1.25 + Math.sin(t * 2 + r.x) * 0.1; });
          S3.lifes.forEach(l => { l.m.visible = map[l.y][l.x] === 'L'; l.m.position.y = rows - l.y - 0.5 + Math.sin(t * 4) * 0.1; });
          const open = got.size === rings.length; S3.gates.forEach(g => { g.door.material = open ? S3.doorOpen : S3.doorShut; g.bars.visible = !open; });
          S3.cps.forEach(c => { const on = cp[0] === c.x && cp[1] === c.y; c.m.material = on ? S3.cpOn : S3.cpOff; c.m.rotation.y = t * 2; });
          for (const q of S3.parts) { q.l -= 1 / 60; q.m.position.x += q.vx / 60; q.m.position.y += q.vy / 60; q.vy -= 20 / 60; q.m.visible = q.l > 0; }
          st3.render(v);
        },
        cheat(id) { if (id === 'skip') { if (li + 1 < LEVELS.length) load(li + 1); else load(0); } if (id === 'rings') { rings.forEach(([x, y]) => got.add(x + ',' + y)); api.sfx('power'); } },
      };
    },
  });
})();
