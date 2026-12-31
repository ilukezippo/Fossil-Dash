/* 3D characters: loads the embedded .glb models and animates them procedurally, game-engine style.
   Every model is built from parts hung on pivots (torso, head, tail, legs, arms, wings). Each frame a
   set of animation layers (idle, locomotion, air, push, fly, glide, jetpack float, charge, duck, dead)
   is blended with smoothed weights, like an Animator blend tree, then secondary motion (tail and head
   springs, banking into turns, landing squash, breathing, blinking, glancing around) is added on top.
   Models face +x with feet at y = 0. */
const Models = (() => {
  // ---------------- GLB parsing ----------------
  const N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }, CT = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array };
  function b64(s) { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; }
  function parse(buf) {
    const dv = new DataView(buf); let off = 12, json = null, bin = null;
    while (off < buf.byteLength) { const len = dv.getUint32(off, true), type = dv.getUint32(off + 4, true), st = off + 8;
      if (type === 0x4E4F534A) json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, st, len))); else if (type === 0x004E4942) bin = buf.slice(st, st + len);
      off = st + len; }
    const acc = i => { const a = json.accessors[i], bv = json.bufferViews[a.bufferView], C = CT[a.componentType], o = (bv.byteOffset || 0) + (a.byteOffset || 0);
      return new C(bin.slice(o, o + a.count * N[a.type] * C.BYTES_PER_ELEMENT)); };
    const mats = (json.materials || []).map(m => { const p = m.pbrMetallicRoughness || {}, c = p.baseColorFactor || [1, 1, 1, 1];
      // PBR: physical material on High/Ultra; eyes, visors and shells get a glossy clearcoat
      const glossy = /eye|pupil|glint|highlight|visor|glass|helmet|shell|horn|claw|nail|nozzle/i.test(m.name || '');
      const base = { color: new THREE.Color(c[0], c[1], c[2]), roughness: p.roughnessFactor ?? 0.6, metalness: p.metallicFactor ?? 0, side: m.doubleSided ? THREE.DoubleSide : THREE.FrontSide };
      const mat = Quality.level === 'low' ? new THREE.MeshStandardMaterial(base)
        : new THREE.MeshPhysicalMaterial(Object.assign(base, glossy ? { roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 } : { roughness: Math.max(0.45, base.roughness), clearcoat: 0.3, clearcoatRoughness: 0.45, sheen: 0.4, sheenRoughness: 0.6, sheenColor: new THREE.Color(1, 1, 1) }));
      if (m.alphaMode === 'BLEND' || c[3] < 1) { mat.transparent = true; mat.opacity = c[3]; mat.depthWrite = false; }
      mat.name = m.name || ''; return mat; });
    const meshes = json.meshes.map(m => m.primitives.map(p => { const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(acc(p.attributes.POSITION), 3));
      if (p.attributes.NORMAL != null) g.setAttribute('normal', new THREE.BufferAttribute(acc(p.attributes.NORMAL), 3));
      if (p.indices != null) g.setIndex(new THREE.BufferAttribute(acc(p.indices), 1));
      // high-poly: smooth subdivision of every part on High/Ultra
      return { geo: Quality.P.subdiv && g.index ? FX.subdivide(g, Quality.P.subdiv) : g, mat: mats[p.material] || new THREE.MeshStandardMaterial() }; }));
    const build = i => { const n = json.nodes[i], o = new THREE.Group(); o.name = n.name || '';
      if (n.translation) o.position.fromArray(n.translation); if (n.rotation) o.quaternion.fromArray(n.rotation); if (n.scale) o.scale.fromArray(n.scale);
      if (n.mesh != null) meshes[n.mesh].forEach(p => { const me = new THREE.Mesh(p.geo, p.mat); me.name = o.name; o.add(me); });
      (n.children || []).forEach(c => o.add(build(c))); return o; };
    const scene = json.scenes[json.scene || 0], root = new THREE.Group(); scene.nodes.forEach(i => root.add(build(i)));
    return root.children.length === 1 ? root.children[0] : root;
  }

  // ---------------- template preparation ----------------
  const RX = {
    leg: /^(Back leg|Front leg|Leg pivot) (-?1)$/, arm: /^(Arm|Arm pivot) (-?1)$/, wing: /^Wing pivot (-?1)$/,
    head: /^(Head pivot|Helmet pivot)$/, tail: /^Tail pivot$/, torso: /^Torso$/, eye: /eye|glint|pupil|highlight/i,
  };
  const isJoint = o => RX.leg.test(o.name) || RX.arm.test(o.name) || RX.wing.test(o.name) || RX.head.test(o.name) || RX.tail.test(o.name) || RX.torso.test(o.name) || o.name === '#hips';
  // Merge every static part hanging off a joint into one mesh per material (≈60 draw calls → ≈15 per character).
  function bake(joint) {
    joint.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(joint.matrixWorld).invert(), byMat = new Map(), drop = [];
    const visit = o => { for (const c of o.children.slice()) {
      if (isJoint(c) || RX.eye.test(c.name)) continue;
      c.traverse(m => { if (m.isMesh) { const k = m.material; if (!byMat.has(k)) byMat.set(k, []); byMat.get(k).push({ m, mat: new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld) }); } });
      // keep joints nested inside a static node (none in these models, but be safe)
      let hasJoint = false; c.traverse(m => { if (m !== c && isJoint(m)) hasJoint = true; });
      if (!hasJoint) drop.push(c);
    } };
    visit(joint);
    for (const [mat, list] of byMat) {
      let nv = 0, ni = 0; list.forEach(({ m }) => { nv += m.geometry.attributes.position.count; ni += m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count; });
      const P = new Float32Array(nv * 3), Nn = new Float32Array(nv * 3), I = new Uint32Array(ni); let vo = 0, io = 0;
      const v = new THREE.Vector3(), nm = new THREE.Matrix3();
      for (const { m, mat: M } of list) { const g = m.geometry, p = g.attributes.position, n = g.attributes.normal; nm.getNormalMatrix(M);
        for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); P.set([v.x, v.y, v.z], (vo + i) * 3); if (n) { v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); Nn.set([v.x, v.y, v.z], (vo + i) * 3); } }
        if (g.index) for (let i = 0; i < g.index.count; i++) I[io + i] = g.index.getX(i) + vo; else for (let i = 0; i < p.count; i++) I[io + i] = vo + i;
        vo += p.count; io += g.index ? g.index.count : p.count; }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); geo.setIndex(new THREE.BufferAttribute(I, 1)); geo.computeBoundingSphere();
      const me = new THREE.Mesh(geo, mat); me.name = '#baked'; joint.add(me);
    }
    drop.forEach(c => c.parent.remove(c));
  }
  // Default size of each character (world units ≈ metres in the games) and how it moves.
  const INFO = {
    pip: { h: 1.45, kind: 'biped' }, rexa: { h: 1.45, kind: 'biped' }, sol: { h: 1.4, kind: 'biped' }, bo: { h: 1.95, kind: 'quad' },
    tank: { h: 1.35, kind: 'quad' }, kobi: { h: 1.25, kind: 'quad' }, ptero: { h: 1.0, kind: 'flyer' }, jax: { h: 1.7, kind: 'human' }, caveman: { h: 1.6, kind: 'human' },
  };
  const templates = {};
  function template(id) {
    if (templates[id]) return templates[id];
    const model = parse(b64(MODEL_DATA[id])); model.name = '#model';
    // Re-hang the upper body on a hips pivot so it can lean and sway while the legs stay planted.
    const legs = model.children.filter(c => RX.leg.test(c.name)), torso = model.children.find(c => RX.torso.test(c.name));
    const hipY = legs.length ? legs.reduce((a, l) => a + l.position.y, 0) / legs.length : (torso ? torso.position.y : 0.8);
    const hips = new THREE.Group(); hips.name = '#hips'; hips.position.y = hipY;
    model.children.slice().forEach(c => { if (!RX.leg.test(c.name)) { c.position.y -= hipY; hips.add(c); } }); model.add(hips);
    const joints = []; model.traverse(o => { if (isJoint(o)) joints.push(o); }); joints.forEach(bake);
    model.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(model), size = box.getSize(new THREE.Vector3());
    model.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
    return (templates[id] = { model, hipY, height: box.max.y, size, legLen: legs.length ? hipY : 0 });
  }

  // ---------------- animation helpers ----------------
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const damp = (k, dt) => 1 - Math.exp(-k * dt);
  function spring(s, target, dt, k = 120, c = 14) { const a = (target - s.x) * k - s.v * c; s.v += a * dt; s.x += s.v * dt; return s.x; }

  const MODES = ['idle', 'run', 'push', 'air', 'fly', 'glide', 'float', 'dead'];
  function create(id, opts = {}) {
    const T = template(id), info = INFO[id] || { h: 1.5, kind: 'biped' };
    const model = T.model.clone(true);
    if (opts.tint) { const m = new THREE.MeshLambertMaterial({ color: opts.tint, fog: opts.fog ?? true }); model.traverse(o => { if (o.isMesh) o.material = o.material.transparent ? new THREE.MeshBasicMaterial({ visible: false }) : m; }); }
    if (opts.fog === false) model.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.fog = false; } });
    if (opts.castShadow === false) model.traverse(o => { if (o.isMesh) o.castShadow = false; });
    const root = new THREE.Group(), turn = new THREE.Group(), scaler = new THREE.Group(); root.add(turn); turn.add(scaler); scaler.add(model);
    turn.rotation.order = 'YXZ';
    const height = opts.height || info.h, sc = height / T.height; scaler.scale.setScalar(sc);
    const J = { legs: [], arms: [], wings: [], eyes: [] };
    model.traverse(o => { let m;
      if ((m = RX.leg.exec(o.name))) J.legs.push({ o, side: +m[2], front: m[1] === 'Front leg', len: o.position.y });
      else if ((m = RX.arm.exec(o.name))) J.arms.push({ o, side: +m[2] });
      else if ((m = RX.wing.exec(o.name))) J.wings.push({ o, side: +m[1] });
      else if (RX.head.test(o.name)) J.head = o; else if (RX.tail.test(o.name)) J.tail = o; else if (RX.torso.test(o.name)) J.torso = o;
      else if (o.name === '#hips') J.hips = o;
      if (RX.eye.test(o.name) && !o.isMesh) J.eyes.push({ o, sy: o.scale.y }); });
    const hipsY = J.hips.position.y, torsoBase = J.torso ? J.torso.position.y : 0;
    const quad = J.legs.some(l => l.front), human = info.kind === 'human', flyer = J.wings.length > 0;
    const blob = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.26, depthWrite: false, fog: opts.fog ?? true }));
    blob.rotation.x = -Math.PI / 2; blob.position.y = 0.02; blob.renderOrder = 1;
    const fw = T.size.x * sc, fd = T.size.z * sc; blob.scale.set(fw * 0.45, fd * 0.5, 1); blob.visible = opts.shadow !== false; root.add(blob);

    // state
    const W = {}; MODES.forEach(m => W[m] = m === 'idle' ? 1 : 0);
    const S = { t: Math.random() * 10, phase: 0, flap: 0, spd: 0, yaw: opts.yaw || 0, yawTarget: opts.yaw || 0, yawRate: 0, vy: 0, thrust: 0, duck: 0, charge: 0,
      sq: { x: 0, v: 0 }, tailY: { x: 0, v: 0 }, tailZ: { x: 0, v: 0 }, headZ: { x: 0, v: 0 }, roll: { x: 0, v: 0 },
      blinkT: 1 + Math.random() * 3, blink: 0, look: { y: 0, p: 0, ty: 0, tp: 0, next: 2 }, lastMode: 'idle', last: performance.now() };
    turn.rotation.y = S.yaw;

    function land(k = 0.6) { S.sq.v -= 6 * k; }
    function hit() { S.sq.v += 5; S.roll.v += 12; }

    function update(s = {}) {
      const now = performance.now(); let dt = s.dt ?? (now - S.last) / 1000; S.last = now; dt = clamp(dt, 0, 0.05); S.t += dt;
      let mode = s.mode || 'idle'; if (mode === 'walk') mode = 'run'; if (mode === 'thrust') mode = 'float'; if (mode === 'hover') mode = 'fly';
      if (flyer && mode === 'run') mode = 'fly';
      if (!MODES.includes(mode)) mode = 'idle';
      // landing squash when we touch down
      if ((S.lastMode === 'air' || S.lastMode === 'float') && (mode === 'run' || mode === 'idle' || mode === 'push')) land(clamp(-S.vy / 8, 0.3, 1));
      S.lastMode = mode;
      // crossfade weights (≈0.12 s blend)
      const k = damp(s.instant ? 1e3 : 14, dt); MODES.forEach(m => W[m] += ((m === mode ? 1 : 0) - W[m]) * k);
      const targetSpd = s.speed ?? (mode === 'run' ? 1 : mode === 'push' ? 0.45 : 0);
      S.spd += (targetSpd - S.spd) * damp(6, dt);
      S.vy += ((s.vy ?? 0) - S.vy) * damp(10, dt);
      S.thrust += ((s.thrust ? 1 : 0) - S.thrust) * damp(10, dt);
      S.duck += ((s.duck ? 1 : 0) - S.duck) * damp(16, dt);
      S.charge += ((s.charge ? 1 : 0) - S.charge) * damp(12, dt);
      // facing: smooth turn with banking and the head leading the turn
      if (s.yaw != null) S.yawTarget = s.yaw;
      const err = wrap(S.yawTarget - S.yaw), step = err * damp(s.turnRate || 11, dt); S.yaw += step; S.yawRate = dt > 0 ? step / dt : 0;
      const spd = S.spd, t = S.t;
      // gait clock: bigger animals take slower, longer strides
      const freq = (quad ? 1.3 : 1.7) + spd * (quad ? 1.5 : 1.9) + S.charge * 1.2;
      S.phase += dt * Math.PI * 2 * freq;
      const p = S.phase;
      S.flap += dt * Math.PI * 2 * (s.flapRate ?? (mode === 'fly' ? (s.vy > 2 ? 4.2 : 3) : 0.5));

      // ---------- pose accumulation ----------
      let hipsZ = 0, hipsX = 0, hipsYaw = 0, bob = 0, headZ = 0, headY = 0, headX = 0, tailY = 0, tailZ = 0, torsoY = 0, rootRoll = 0, modelLift = 0, breathe = 0;
      const legA = J.legs.map(() => 0), legX = J.legs.map(() => 0), armZ = J.arms.map(() => 0), armX = J.arms.map(() => 0), wingX = J.wings.map(() => 0), wingY = J.wings.map(() => 0);

      // idle: breathing, weight shift, tail sway, glancing around
      if (W.idle > 0.001) { const w = W.idle;
        breathe += w; hipsX += Math.sin(t * 0.9) * 0.025 * w; hipsZ += Math.sin(t * 1.7) * 0.012 * w;
        tailY += Math.sin(t * 1.4) * 0.22 * w; tailZ += Math.sin(t * 0.8) * 0.05 * w;
        J.arms.forEach((a, i) => { armZ[i] += (Math.sin(t * 1.7 + a.side) * 0.05 + (human ? 0.05 : 0.15)) * w; armX[i] += -a.side * (human ? 0.08 : 0) * w; });
        J.wings.forEach((g, i) => { wingX[i] += -g.side * (0.35 + Math.sin(t * 2.2) * 0.06) * w; wingY[i] += -g.side * 0.55 * w; });
        if (flyer) modelLift += (0.15 + Math.sin(t * 2.2) * 0.04) * w;
      }
      // locomotion: walk → run blend, planted feet, counter-swinging arms, hip sway and twist
      const loco = W.run + W.push;
      if (loco > 0.001) { const w = loco, amp = (W.push > 0.5 ? 0.42 : 0.28 + 0.38 * Math.min(spd, 1.4)) * (1 - S.duck * 0.35);
        let maxA = 0;
        J.legs.forEach((l, i) => { let off = l.side > 0 ? Math.PI : 0; if (quad && l.front) off = (l.side > 0 ? 0 : Math.PI) + 0.35;
          const a = amp * (Math.sin(p + off) + 0.18 * Math.sin(2 * (p + off))); legA[i] += a * w; maxA = Math.max(maxA, Math.abs(a)); });
        const L = T.legLen; bob += -L * (1 - Math.cos(maxA)) * w + (spd > 0.75 ? Math.abs(Math.sin(p)) * 0.05 * (spd - 0.6) * w : 0);
        hipsZ += (-(0.05 + spd * 0.12) - S.charge * 0.18) * w; hipsX += Math.sin(p) * (quad ? 0.025 : 0.05) * w; hipsYaw += Math.sin(p) * (quad ? 0.04 : 0.09) * w;
        J.arms.forEach((a, i) => { const sw = Math.sin(p + (a.side > 0 ? 0 : Math.PI)) * (human ? 0.55 * Math.min(1, spd + 0.3) : 0.25) * w; armZ[i] += sw + (human ? 0 : 0.35) * w; armX[i] += -a.side * (human ? 0.1 : 0) * w; });
        headZ += (0.05 + spd * 0.09 + Math.sin(2 * p) * 0.035) * w; headY += -hipsYaw * 0.6 * w;
        tailY += Math.sin(p + Math.PI / 2) * 0.22 * w; tailZ += (-0.08 * spd + Math.sin(2 * p) * 0.06) * w;
      }
      // pushing: lean in, arms forward, head up, heavy steps
      if (W.push > 0.001) { const w = W.push;
        hipsZ += -0.42 * w; bob += -0.04 * w;
        J.arms.forEach((a, i) => { armZ[i] += 1.45 * w + Math.sin(p + (a.side > 0 ? 0 : Math.PI)) * 0.08 * w; armX[i] += a.side * 0.12 * w; });
        J.legs.forEach((l, i) => { legA[i] += -0.18 * w; });
        headZ += 0.3 * w;
      }
      // airborne: tuck on the way up, reach for the ground on the way down
      if (W.air > 0.001) { const w = W.air, up = clamp(S.vy / 8, -1, 1), rising = Math.max(0, up), falling = Math.max(0, -up);
        J.legs.forEach((l, i) => { const tuck = quad ? (l.front ? 0.55 : -0.45) : (l.side > 0 ? 0.6 : -0.15);
          legA[i] += (tuck * (0.4 + rising * 0.6) + (quad ? (l.front ? 0.25 : 0.2) : 0.3) * falling) * w; legX[i] += -l.side * 0.06 * w; });
        hipsZ += (0.18 * rising - 0.14 * falling) * w;
        J.arms.forEach((a, i) => { armZ[i] += (human ? 0.6 + falling * 1.2 : 0.7) * w; armX[i] += -a.side * (human ? 0.35 + falling * 0.55 + Math.sin(t * 15 + a.side) * 0.12 * falling : 0.2) * w; });
        headZ += (0.12 * rising - 0.22 * falling) * w; tailZ += (0.22 * rising - 0.32 * falling) * w;
      }
      // flying: asymmetric wingbeat (fast downstroke), body rides the beat, pitch follows climb/dive
      if (W.fly > 0.001) { const w = W.fly, f = S.flap, beat = Math.sin(f + 0.35 * Math.sin(f)), dive = clamp(-S.vy / 9, 0, 1);
        J.wings.forEach((g, i) => { wingX[i] += -g.side * (beat * 0.72 * (1 - dive * 0.6) + 0.12) * w; wingY[i] += -g.side * (Math.max(0, Math.cos(f)) * 0.3 + dive * 0.7) * w; });
        torsoY += -beat * 0.05 * w; hipsZ += clamp(S.vy * 0.05, -0.55, 0.45) * w; headZ += -clamp(S.vy * 0.03, -0.3, 0.3) * w; modelLift += 0.1 * w;
      }
      // gliding: wings spread with a slight dihedral, gentle undulation
      if (W.glide > 0.001) { const w = W.glide;
        J.wings.forEach((g, i) => { wingX[i] += -g.side * (0.14 + Math.sin(t * 2.4 + g.side) * 0.05) * w; wingY[i] += -g.side * 0.08 * w; });
        hipsZ += -0.08 * w; hipsX += Math.sin(t * 1.3) * 0.08 * w; modelLift += 0.1 * w;
        J.legs.forEach((l, i) => { legA[i] += -0.4 * w; });
      }
      // jetpack float: legs trail, arms balance; thrust tightens the pose, falling flails
      if (W.float > 0.001) { const w = W.float, th = S.thrust, fall = clamp(-S.vy / 6, 0, 1) * (1 - th);
        J.legs.forEach((l, i) => { legA[i] += (-0.2 - th * 0.25 + Math.sin(t * 3.1 + l.side) * 0.12 * (1 - th) + Math.sin(t * 11 + l.side * 2) * 0.25 * fall) * w; legX[i] += -l.side * (0.08 * (1 - th)) * w; });
        J.arms.forEach((a, i) => { armZ[i] += (0.35 - th * 0.55 + fall * 0.2 + Math.sin(t * 12 + a.side) * 0.3 * fall) * w; armX[i] += -a.side * (0.45 - th * 0.25 + fall * 1.5 + Math.sin(t * 13 + a.side) * 0.2 * fall) * w; });
        hipsZ += (-0.12 - th * 0.18 + fall * 0.1) * w; headZ += (0.1 + th * 0.15) * w; hipsX += Math.sin(t * 1.7) * 0.05 * w;
        if (th > 0.05) hipsX += (Math.random() - 0.5) * 0.02 * th * w; // engine rumble
      }
      // knocked out: tip over onto the side, eyes shut, limbs loose
      if (W.dead > 0.001) { const w = W.dead;
        rootRoll += -1.45 * w; modelLift += T.size.z * 0.35 * w;
        J.legs.forEach((l, i) => { legA[i] += (0.35 * l.side) * w; }); J.arms.forEach((a, i) => { armZ[i] += 0.9 * w; });
        J.wings.forEach((g, i) => { wingX[i] += -g.side * -0.3 * w; }); headZ += -0.25 * w; tailZ += 0.2 * w;
      }
      // overlays
      if (S.duck > 0.01) { hipsZ += -0.28 * S.duck; headZ += -0.25 * S.duck; bob += -0.06 * S.duck; }
      if (S.charge > 0.01) headZ += -0.38 * S.charge;
      if (s.look) { headY += s.look.yaw || 0; headZ += s.look.pitch || 0; }
      // idle glances
      S.look.next -= dt; if (S.look.next < 0) { S.look.next = 1.5 + Math.random() * 3.5; S.look.ty = (Math.random() - 0.5) * 0.9; S.look.tp = (Math.random() - 0.4) * 0.3; }
      S.look.y += (S.look.ty - S.look.y) * damp(4, dt); S.look.p += (S.look.tp - S.look.p) * damp(4, dt);
      headY += S.look.y * W.idle + clamp(err * 0.7, -0.7, 0.7); headZ += S.look.p * W.idle;
      // blinking
      S.blinkT -= dt; if (S.blinkT < 0) { S.blink = 0.14; S.blinkT = 2 + Math.random() * 3.5; if (Math.random() < 0.2) S.blinkT = 0.25; }
      S.blink = Math.max(0, S.blink - dt); const shut = W.dead > 0.5 ? 1 : (S.blink > 0 ? Math.sin((S.blink / 0.14) * Math.PI) : 0);
      J.eyes.forEach(e => e.o.scale.y = e.sy * (1 - 0.9 * shut));

      // ---------- secondary motion ----------
      const bank = clamp(-S.yawRate * 0.045 * (0.3 + spd), -0.35, 0.35);
      tailY += -S.yawRate * 0.06;
      const ty = spring(S.tailY, tailY, dt, 90, 9), tz = spring(S.tailZ, tailZ, dt, 90, 9), hz = spring(S.headZ, headZ, dt, 160, 16);
      const rl = spring(S.roll, bank + rootRoll, dt, 70, 12), sq = spring(S.sq, 0, dt, 260, 13);

      // ---------- apply ----------
      J.legs.forEach((l, i) => { l.o.rotation.set(legX[i], 0, legA[i]); });
      J.arms.forEach((a, i) => { a.o.rotation.set(armX[i], 0, armZ[i]); });
      J.wings.forEach((g, i) => { g.o.rotation.set(wingX[i], wingY[i], 0, 'YXZ'); });
      J.hips.position.y = hipsY; J.hips.rotation.set(hipsX, hipsYaw, hipsZ, 'YXZ');
      if (J.torso) { J.torso.position.y = torsoBase + torsoY + Math.sin(t * 1.6) * 0.012 * breathe; J.torso.scale.set(1, 1 + Math.sin(t * 1.6) * 0.015 * breathe, 1); }
      if (J.head) J.head.rotation.set(headX, clamp(headY, -0.9, 0.9), hz, 'YXZ');
      if (J.tail) J.tail.rotation.set(0, ty, tz, 'YXZ');
      model.position.y = bob + modelLift;
      scaler.scale.set(sc * (1 - sq * 0.5), sc * (1 + sq), sc * (1 - sq * 0.5));
      turn.rotation.set(rl, S.yaw, 0, 'YXZ');
      // shadow shrinks as we leave the ground
      const lift = (s.height || 0); blob.scale.set(fw * 0.45 / (1 + lift * 0.3), fd * 0.5 / (1 + lift * 0.3), 1); blob.material.opacity = 0.26 / (1 + lift * 0.5);
    }
    update({ dt: 0, instant: true });
    return { id, root, turn, model, blob, update, land, hit, height, width: fw, depth: fd, joints: J, setYaw(y) { S.yaw = S.yawTarget = y; turn.rotation.y = y; } };
  }

  // ---------------- 2D thumbnails (hub cards) ----------------
  // Pre-renders a short loop of each character into small canvases with an offscreen renderer.
  let snapR = null; const frames = {};
  function snapshots(id, mode) {
    const key = id + ':' + mode; if (frames[key]) return frames[key];
    try {
      if (!snapR) { snapR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); snapR.setPixelRatio(1); snapR.setSize(220, 220, false); snapR.outputColorSpace = THREE.SRGBColorSpace; snapR.toneMapping = THREE.ACESFilmicToneMapping; }
      const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 0.1, 50);
      sc.add(new THREE.HemisphereLight('#ffffff', '#6a5a70', 1.6)); const sun = new THREE.DirectionalLight('#ffffff', 2.2); sun.position.set(2, 4, 5); sc.add(sun);
      const r = create(id, { shadow: false, height: 1 }); sc.add(r.root); const yaw = mode === 'fly' ? -0.25 : -0.45; r.setYaw(yaw);
      const box = new THREE.Box3().setFromObject(r.root), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
      const span = Math.max(size.x, size.y * 1.05, 1.0); cam.position.set(c.x + 0.2, 0.62, span * 2.3 + 0.6); cam.lookAt(c.x, 0.5, 0);
      const out = [], n = 12;
      for (let i = 0; i < n; i++) {
        const per = mode === 'fly' ? 1 / 3 : mode === 'idle' ? 2 : mode === 'float' ? 2 : 1 / 1.8;
        for (let k = 0; k < 4; k++) r.update({ dt: per / n / 4, mode, speed: mode === 'run' ? 1 : undefined, vy: mode === 'air' ? 3 : 0, yaw, thrust: mode === 'float' });
        snapR.render(sc, cam); const cv = document.createElement('canvas'); cv.width = cv.height = 220; cv.getContext('2d').drawImage(snapR.domElement, 0, 0); out.push(cv);
      }
      out.foot = 0.5 + 0.5 * (() => { const v = new THREE.Vector3(c.x, 0, 0).project(cam); return -v.y; })(); // where y = 0 lands (0..1 from top)
      out.unit = (() => { const a = new THREE.Vector3(c.x, 0, 0).project(cam), b = new THREE.Vector3(c.x, 1, 0).project(cam); return (b.y - a.y) / 2; })();
      return (frames[key] = out);
    } catch (e) { return (frames[key] = []); }
  }
  // Draw a character on a 2D canvas: (x, y) = feet, hpx = height in px. Same options as before: t, mode, flip, rot, flap, shadow.
  const MODE2D = { run: 'run', idle: 'idle', air: 'air', push: 'push', fly: 'fly', float: 'float' };
  function draw(c, id, x, y, hpx, s = {}) {
    let mode = MODE2D[s.mode] || (id === 'ptero' ? 'fly' : 'idle'); if (id === 'ptero') mode = 'fly'; if (id === 'jax' && s.mode === 'air') mode = 'float';
    const f = snapshots(id, mode); if (!f.length) return;
    const tt = performance.now() / 1000 * (mode === 'fly' ? 3 : mode === 'idle' || mode === 'float' ? 0.5 : 1.8);
    const img = f[Math.floor(tt * f.length) % f.length], size = 220 * hpx / (f.unit * 220);
    c.save(); c.translate(x, y); if (s.rot) c.rotate(s.rot); if (s.flip) c.scale(-1, 1);
    if (s.shadow !== false && id !== 'ptero') { c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(0, 2, hpx * 0.4, hpx * 0.07, 0, 0, 7); c.fill(); }
    c.drawImage(img, -size / 2, -f.foot * size, size, size); c.restore();
  }
  return { create, draw, template, INFO, snapshots };
})();
const Sprites = Models; // older name used by the games
