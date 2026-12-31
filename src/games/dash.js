/* ============================================================
   FOSSIL DASH — the 2.5D runner, hosted by the arcade.
   ============================================================ */
const Dash = (() => {
let ACTIVE = false;
/* ============================================================
   FOSSIL DASH 2.5D
   Gameplay runs in a 2D logical space (360 units tall, x to the right, y down, ground at 296).
   Three.js renders it as a 3D side-on scene: 1 world unit = 40 logical units = 1 metre.
   ============================================================ */

const H = 360, GROUND = 296, PX_PER_M = 40, U = 40;
const GRAV = 2600, JUMP_V = 780, HOLD_TIME = 0.18, HOLD_GRAV = 0.5, CUT_V = 260, MIN_HOLD = 0.05;
const $ = id => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const irand = (a, b) => Math.floor(rand(a, b + 1));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const wx = lx => lx / U, wy = ly => (GROUND - ly) / U;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
function seeded(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
let W = 640;

/* ---------- worlds ---------- */
const BIOMES = [
  { id: 'dunes', name: 'Ember Dunes', sub: 'World 1', sky: ['#3a2358', '#f39a68'], sun: '#ffd58a',
    far: '#7c4467', mid: '#b8606f', ground: '#e7a46c', groundTop: '#f8cc98', groundDark: '#b5774a',
    obA: '#3f9a6e', obB: '#2c6a4f', accent: '#ff8a5c', fx: 'dust', fxColor: '#ffe2b8',
    light: { sky: '#ffd6b5', gnd: '#6e3c63', hemi: 1.25, sun: '#ffc98a', sunI: 2.7, stars: 0 },
    goal: 800, speed: [430, 580], pool: { cactus: 5, rock: 2, ptero: 2 },
    music: { bpm: 104, root: 45, scale: [0, 3, 5, 7, 10], wave: 'triangle' } },
  { id: 'canyon', name: 'Basalt Canyon', sub: 'World 2', sky: ['#0f2a36', '#6aa5a6'], sun: '#f4e6c4',
    far: '#2b5560', mid: '#7a5a52', ground: '#5a4f5c', groundTop: '#7d7286', groundDark: '#3a3340',
    obA: '#8a7684', obB: '#5a4758', accent: '#ffb347', fx: 'dust', fxColor: '#d9efe9',
    light: { sky: '#cfe8e6', gnd: '#2e3a40', hemi: 1.05, sun: '#ffe8c0', sunI: 2.5, stars: 0.5 },
    goal: 1000, speed: [470, 640], pool: { rock: 2, boulder: 3, ptero: 2, stalactite: 3, cactus: 1 },
    music: { bpm: 112, root: 43, scale: [0, 2, 3, 7, 8], wave: 'sawtooth' } },
  { id: 'glacier', name: 'Glacier Shelf', sub: 'World 3', sky: ['#6aa6e6', '#e6f2ff'], sun: '#ffffff',
    far: '#b9d4ef', mid: '#86acd6', ground: '#eef6ff', groundTop: '#ffffff', groundDark: '#a9c3e2',
    obA: '#6c9fe6', obB: '#3c67b0', accent: '#3d63ff', fx: 'snow', fxColor: '#ffffff',
    light: { sky: '#ffffff', gnd: '#8fb3d9', hemi: 1.2, sun: '#ffffff', sunI: 2.1, stars: 0 },
    goal: 1200, speed: [510, 700], pool: { spikes: 3, stalactite: 3, pit: 3, ptero: 2, boulder: 1 },
    music: { bpm: 96, root: 50, scale: [0, 2, 4, 7, 9], wave: 'sine' } },
  { id: 'caldera', name: 'Caldera', sub: 'World 4', sky: ['#120608', '#6a1a14'], sun: '#ff6a2a',
    far: '#3a1214', mid: '#5a1d1e', ground: '#3a2228', groundTop: '#5e3036', groundDark: '#1c0e10', edge: '#ff5a1f',
    obA: '#4a3438', obB: '#2a1c20', accent: '#ff5a1f', fx: 'ember', fxColor: '#ff8a3c',
    light: { sky: '#ffa080', gnd: '#3a1010', hemi: 1.15, sun: '#ff9a5a', sunI: 2.7, stars: 0.7 },
    goal: 1400, speed: [550, 760], pool: { geyser: 3, meteor: 2, pit: 2, rock: 2, boulder: 2, ptero: 1 },
    music: { bpm: 124, root: 40, scale: [0, 1, 5, 7, 8], wave: 'sawtooth' } },
  { id: 'neon', name: 'Neon Orbit', sub: 'World 5', sky: ['#05041a', '#3a0f63'], sun: '#ff5fd2',
    far: '#1e1048', mid: '#2c1560', ground: '#151233', groundTop: '#1f1a48', groundDark: '#07061a', edge: '#00e5ff',
    obA: '#ff2fd0', obB: '#5a2ab0', accent: '#00e5ff', fx: 'motes', fxColor: '#7ff3ff',
    light: { sky: '#9a7bff', gnd: '#100830', hemi: 0.9, sun: '#ff8ae0', sunI: 1.7, stars: 1 },
    goal: 1600, speed: [600, 840], pool: { drone: 3, laser: 3, spikes: 2, pit: 2, meteor: 1, stalactite: 1 },
    music: { bpm: 132, root: 47, scale: [0, 3, 5, 7, 10], wave: 'square' } },
];

const CHARS = FossilChars.CHARS; const charById = FossilChars.byId;

/* ---------- persistence (best-effort) ---------- */
const SAVE_KEY = 'fossildash.v1';
const save = { unlocked: 1, stars: [0, 0, 0, 0, 0], bestLevel: [0, 0, 0, 0, 0], bestEndless: 0, bestEndlessScore: 0,
  embers: 0, owned: ['pip'], char: 'pip',
  settings: { music: true, sfx: true, shake: !reducedMotion, rumble: true, quality: coarse ? 'balanced' : 'high' } };
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s) Object.assign(save, s, { settings: Object.assign(save.settings, s.settings || {}) }); } catch (e) {}
if (!save.owned.includes('pip')) save.owned.push('pip');
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} if (typeof Cloud !== 'undefined') Cloud.touch(); }

/* ============================================================
   AUDIO — tiny synth for SFX and a per-world step sequencer
   ============================================================ */
const Audio = {
  ac: null, step: 0, nextT: 0, biome: 0, pattern: null,
  init() {
    if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    this.ac = new AC();
    this.master = this.ac.createGain(); this.master.gain.value = 0.7; this.master.connect(this.ac.destination);
    this.music = this.ac.createGain(); this.music.gain.value = save.settings.music ? 0.32 : 0; this.music.connect(this.master);
    this.sfx = this.ac.createGain(); this.sfx.gain.value = save.settings.sfx ? 0.8 : 0; this.sfx.connect(this.master);
    const len = this.ac.sampleRate * 0.5; this.noiseBuf = this.ac.createBuffer(1, len, this.ac.sampleRate);
    const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.setBiome(this.biome, true);
    setInterval(() => this.schedule(), 25);
  },
  apply() { if (!this.ac) return; const t = this.ac.currentTime;
    this.music.gain.setTargetAtTime(save.settings.music ? 0.32 : 0, t, 0.05);
    this.sfx.gain.setTargetAtTime(save.settings.sfx ? 0.8 : 0, t, 0.05); },
  tone(f, dur, type = 'square', vol = 0.3, slide = 0, when = 0, dest) {
    if (!this.ac) return; const t = this.ac.currentTime + when;
    const o = this.ac.createOscillator(), g = this.ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || this.sfx); o.start(t); o.stop(t + dur + 0.02);
  },
  noise(dur, vol = 0.3, freq = 1200, when = 0, dest) {
    if (!this.ac) return; const t = this.ac.currentTime + when;
    const s = this.ac.createBufferSource(); s.buffer = this.noiseBuf;
    const f = this.ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(80, t + dur);
    const g = this.ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || this.sfx); s.start(t); s.stop(t + dur);
  },
  play(name) {
    switch (name) {
      case 'hop': this.tone(300, 0.1, 'square', 0.1, 200); break;
      case 'jump': this.tone(330, 0.16, 'square', 0.12, 380); break;
      case 'dbl': this.tone(520, 0.14, 'triangle', 0.2, 500); this.tone(780, 0.12, 'triangle', 0.12, 400, 0.05); break;
      case 'land': this.noise(0.06, 0.12, 900); break;
      case 'shard': this.tone(1320, 0.07, 'sine', 0.16); this.tone(1980, 0.12, 'sine', 0.12, 0, 0.05); break;
      case 'power': [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.12, 'triangle', 0.16, 0, i * 0.06)); break;
      case 'shield': this.noise(0.25, 0.3, 4000); this.tone(880, 0.25, 'sine', 0.2, -500); break;
      case 'die': this.noise(0.5, 0.45, 2500); this.tone(220, 0.5, 'sawtooth', 0.2, -170); break;
      case 'clear': [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.22, 'square', 0.1, 0, i * 0.09)); break;
      case 'revive': [392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.18, 'triangle', 0.16, 0, i * 0.07)); break;
      case 'buy': [659, 880, 1318].forEach((f, i) => this.tone(f, 0.15, 'square', 0.1, 0, i * 0.07)); break;
      case 'deny': this.tone(200, 0.15, 'square', 0.1, -60); break;
      case 'smash': this.noise(0.3, 0.45, 1800); this.tone(120, 0.25, 'square', 0.15, -60); break;
      case 'charge': this.tone(160, 0.3, 'sawtooth', 0.12, 300); break;
      case 'move': this.tone(880, 0.04, 'square', 0.05); break;
      case 'ok': this.tone(660, 0.08, 'square', 0.08); this.tone(990, 0.1, 'square', 0.08, 0, 0.05); break;
      case 'back': this.tone(440, 0.08, 'square', 0.07, -120); break;
      case 'quake': this.noise(0.35, 0.3, 300); break;
      case 'erupt': this.noise(0.4, 0.18, 1500); break;
      case 'zap': this.tone(1500, 0.05, 'sawtooth', 0.05, -900); break;
    }
  },
  setBiome(i, force) {
    if (!force && i === this.biome && this.pattern) return;
    this.biome = i; const m = BIOMES[i].music; const r = seeded(i * 1009 + 3);
    const notes = m.scale; const arp = []; const bass = [];
    for (let s = 0; s < 32; s++) {
      arp.push(r() < (s % 2 ? 0.45 : 0.85) ? notes[Math.floor(r() * notes.length)] + 12 * (r() < 0.3 ? 2 : 1) : null);
      bass.push(s % 8 === 0 ? 0 : s % 8 === 6 ? notes[Math.floor(r() * 3) + 1] : s % 4 === 2 && r() < 0.5 ? 0 : null);
    }
    this.pattern = { arp, bass, m };
  },
  schedule() {
    if (!ACTIVE || !this.ac || !this.pattern) return;
    const { arp, bass, m } = this.pattern; const stepDur = 60 / m.bpm / 4;
    if (this.nextT < this.ac.currentTime) this.nextT = this.ac.currentTime + 0.05;
    while (this.nextT < this.ac.currentTime + 0.12) {
      const s = this.step % 32, when = this.nextT - this.ac.currentTime;
      const midi = n => 440 * Math.pow(2, (m.root + n - 69) / 12);
      if (Game.state === 'play' || Game.state === 'menu') {
        if (arp[s] != null) this.tone(midi(arp[s]), stepDur * 1.6, m.wave, Game.state === 'menu' ? 0.05 : 0.07, 0, when, this.music);
        if (bass[s] != null) this.tone(midi(bass[s] - 12), stepDur * 3, 'triangle', 0.22, 0, when, this.music);
        if (Game.state === 'play') { if (s % 4 === 0) this.noise(0.08, s % 8 === 0 ? 0.35 : 0.12, s % 8 === 0 ? 180 : 6000, when, this.music);
          if (s % 8 === 4) this.noise(0.12, 0.18, 3000, when, this.music); }
      }
      this.step++; this.nextT += stepDur;
    }
  }
};

/* ============================================================
   INPUT — keyboard, gamepad, touch unified into actions
   ============================================================ */
const Input = {
  mode: coarse ? 'touch' : 'kb',
  jumpHeld: false, duckHeld: false, jumpPressed: false, abilityPressed: false,
  keys: new Set(), touchJump: new Set(), touchDuck: new Set(),
  pad: { prev: {}, cur: {}, repeat: {} },
  setMode(m) { if (this.mode !== m) { this.mode = m; UI.prompts(); $('touch').classList.toggle('on', m === 'touch' && Game.state === 'play'); } },
};
const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']), DUCK_KEYS = new Set(['ArrowDown', 'KeyS', 'ControlLeft', 'ControlRight']), ABILITY_KEYS = new Set(['KeyE', 'ShiftLeft', 'ShiftRight']);

addEventListener('keydown', e => {
  if (!ACTIVE || Arcade.overlayOpen()) return;
  Audio.init(); Input.setMode('kb');
  if (e.code === 'F2' || e.code === 'Backquote') { e.preventDefault(); openCheats(); return; }
  if (e.code === 'F11' || (e.code === 'KeyF' && Game.state !== 'play')) { e.preventDefault(); toggleFullscreen(); return; }
  if (Game.state === 'play') {
    if (JUMP_KEYS.has(e.code)) { e.preventDefault(); if (!e.repeat) Input.jumpPressed = true; }
    if (ABILITY_KEYS.has(e.code) && !e.repeat) Input.abilityPressed = true;
    if (DUCK_KEYS.has(e.code)) e.preventDefault();
    if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); Game.pause(); }
    Input.keys.add(e.code);
  } else if (Game.state === 'dead' || Game.state === 'clearing') {
    Input.keys.add(e.code);
  } else {
    const dirs = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
    if (dirs[e.code]) { e.preventDefault(); UI.nav(dirs[e.code]); }
    else if (e.code === 'Escape' || e.code === 'Backspace') { e.preventDefault(); UI.back(); }
    else if ((e.code === 'Enter' || e.code === 'Space') && !(document.activeElement && document.activeElement.matches('button'))) { e.preventDefault(); UI.activate(); }
  }
});
addEventListener('keyup', e => Input.keys.delete(e.code));
addEventListener('blur', () => { if (!ACTIVE) return; Input.keys.clear(); if (Game.state === 'play') Game.pause(); });
document.addEventListener('visibilitychange', () => { if (ACTIVE && document.hidden && Game.state === 'play') Game.pause(); });

const cv = $('cv');
cv.addEventListener('pointerdown', e => {
  Audio.init();
  if (e.pointerType === 'touch') Input.setMode('touch');
  if (Game.state !== 'play') return;
  if (e.pointerType === 'mouse') { Input.jumpPressed = true; Input.touchJump.add(e.pointerId); return; }
  if (e.clientX < innerWidth * 0.4) Input.touchDuck.add(e.pointerId);
  else { Input.touchJump.add(e.pointerId); Input.jumpPressed = true; }
  setTimeout(() => $('touch').classList.add('faded'), 2500);
});
const endTouch = e => { Input.touchJump.delete(e.pointerId); Input.touchDuck.delete(e.pointerId); };
['pointerup', 'pointercancel', 'pointerleave'].forEach(t => cv.addEventListener(t, endTouch));
$('abilityBtn').addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); Input.abilityPressed = true; });
document.addEventListener('contextmenu', e => e.preventDefault());

addEventListener('gamepadconnected', e => { if (!ACTIVE) return; Input.setMode('pad'); UI.toast(`Controller connected · ${shortPadName(e.gamepad.id)}`); });
addEventListener('gamepaddisconnected', () => { if (!ACTIVE) return; UI.toast('Controller disconnected'); if (Game.state === 'play') Game.pause(); });
function shortPadName(id) { if (/xbox|xinput|045e/i.test(id)) return 'Xbox'; if (/054c|dualsense|dualshock|playstation/i.test(id)) return 'PlayStation'; if (/057e|switch|pro controller/i.test(id)) return 'Switch Pro'; if (/28de|steam/i.test(id)) return 'Steam'; return id.split('(')[0].trim().slice(0, 28) || 'Gamepad'; }
function pollPad(dt) {
  const P_ = Input.pad; P_.prev = P_.cur; const c = {};
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const g of pads) {
    if (!g || !g.connected) continue;
    const b = i => !!(g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > 0.5));
    const ax = g.axes[0] || 0, ay = g.axes[1] || 0;
    c.a = c.a || b(0); c.b = c.b || b(1); c.x = c.x || b(2); c.y = c.y || b(3);
    c.rb = c.rb || b(5); c.start = c.start || b(9); c.select = c.select || b(8);
    c.up = c.up || b(12) || ay < -0.55; c.down = c.down || b(13) || ay > 0.55;
    c.left = c.left || b(14) || ax < -0.55; c.right = c.right || b(15) || ax > 0.55;
    c.dup = c.dup || b(12); c.trig = c.trig || b(6) || b(7);
    c._pad = g;
  }
  P_.cur = c;
  if (Arcade.overlayOpen()) return;
  const pressed = k => c[k] && !P_.prev[k];
  if (Object.keys(c).some(k => k !== '_pad' && c[k])) { if (Input.mode !== 'pad') Input.setMode('pad'); Audio.init(); }
  if (pressed('select')) openCheats();
  if (Game.state === 'play') {
    if (pressed('a') || pressed('dup')) Input.jumpPressed = true;
    if (pressed('y') || pressed('rb')) Input.abilityPressed = true;
    if (pressed('start')) Game.pause();
  } else if (['menu', 'paused', 'over', 'clear'].includes(Game.state)) {
    for (const d of ['up', 'down', 'left', 'right']) {
      if (pressed(d)) { UI.nav(d); P_.repeat[d] = 0.38; }
      else if (c[d]) { P_.repeat[d] -= dt; if (P_.repeat[d] <= 0) { UI.nav(d); P_.repeat[d] = 0.11; } }
    }
    if (pressed('a')) UI.activate();
    if (pressed('b')) UI.back();
    if (pressed('start')) { if (Game.state === 'paused') Game.resume(); else UI.activate(); }
  }
}
const padHeld = k => !!Input.pad.cur[k];
function rumble(strong, weak, ms) {
  if (!save.settings.rumble) return; const g = Input.pad.cur._pad;
  try { if (g && g.vibrationActuator) g.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak }); } catch (e) {}
  try { if (Input.mode === 'touch' && navigator.vibrate) navigator.vibrate(Math.min(ms, 120)); } catch (e) {}
}
function readHeld() {
  const k = Input.keys;
  Input.jumpHeld = [...JUMP_KEYS].some(c => k.has(c)) || padHeld('a') || padHeld('dup') || Input.touchJump.size > 0;
  Input.duckHeld = [...DUCK_KEYS].some(c => k.has(c)) || padHeld('b') || padHeld('x') || padHeld('down') || padHeld('trig') || Input.touchDuck.size > 0;
}
async function toggleFullscreen() {
  try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); else await document.exitFullscreen?.(); }
  catch (e) { UI.toast('Fullscreen is not available here'); }
  setTimeout(UI.refreshSettings, 200);
}

/* ============================================================
   3D ENGINE SETUP
   ============================================================ */
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { $('nogl').style.display = 'grid'; throw e; }
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 600);
const world = new THREE.Group(); scene.add(world);           // obstacles, pickups
const hemi = new THREE.HemisphereLight('#ffffff', '#444444', 1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffffff', 2.5); sun.castShadow = true; scene.add(sun); scene.add(sun.target);
sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.02;
scene.fog = new THREE.Fog('#000', 60, 330);
const CAM = { x: 8, y: 2.9, dist: 13, vw: 16, vh: 9, aspect: 16 / 9, tan: Math.tan(THREE.MathUtils.degToRad(18)) };

/* shared kit */
const { M, MG, ADD, G, part, pivot, glow } = TK; const MS = TK.T;
/* sky gradient as background texture */
const skyCanvas = document.createElement('canvas'); skyCanvas.width = 2; skyCanvas.height = 256;
const skyTex = new THREE.CanvasTexture(skyCanvas); skyTex.colorSpace = THREE.SRGBColorSpace; scene.background = skyTex;
function paintSky(top, bottom) { const x = skyCanvas.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, top); g.addColorStop(0.62, bottom); g.addColorStop(1, bottom); x.fillStyle = g; x.fillRect(0, 0, 2, 256); skyTex.needsUpdate = true; }

/* stars + sun disc (screen-anchored, far away) */
const skyRig = new THREE.Group(); scene.add(skyRig);
const sunDisc = new THREE.Mesh(G.disc, new THREE.MeshBasicMaterial({ color: '#ffd58a', fog: false })); sunDisc.scale.setScalar(9); skyRig.add(sunDisc);
const sunGlow = glow(skyRig, '#ffd58a', 70, 0.55);
const starGeo = new THREE.BufferGeometry(); { const a = []; const r = seeded(7); for (let i = 0; i < 400; i++) a.push((r() - 0.5) * 900, r() * 260 + 10, 0); starGeo.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); }
const starMat = new THREE.PointsMaterial({ color: '#ffffff', size: 1.6, sizeAttenuation: true, transparent: true, opacity: 0, fog: false, depthWrite: false });
const stars = new THREE.Points(starGeo, starMat); skyRig.add(stars);

/* ground: track of instanced tiles (so pits can open), plus a backdrop plain */
const TRACK_Z0 = -2.6, TRACK_Z1 = 1.6, TRACK_D = TRACK_Z1 - TRACK_Z0, TRACK_ZC = (TRACK_Z0 + TRACK_Z1) / 2, NSEG = 10;
const trackMat = M('#ffffff', { flatShading: false, roughness: 0.95 }), trackTopMat = M('#ffffff', { flatShading: false, roughness: 0.9 });
const edgeMat = M('#ffffff', { flatShading: false, roughness: 0.5 });
const segs = Array.from({ length: NSEG }, () => {   // ground is split into solid segments only where pits open
  const body = new THREE.Mesh(G.box, trackMat), top = new THREE.Mesh(G.box, trackTopMat), edge = new THREE.Mesh(G.box, edgeMat);
  body.receiveShadow = top.receiveShadow = true; scene.add(body, top, edge); return { body, top, edge }; });
const plainMat = M('#ffffff', { flatShading: false, roughness: 1 });
const plain = new THREE.Mesh(new THREE.PlaneGeometry(1400, 500), plainMat); plain.rotation.x = -Math.PI / 2; plain.position.set(0, -0.06, TRACK_Z0 - 250); plain.receiveShadow = true; scene.add(plain);
const grid = new THREE.GridHelper(400, 200, '#ff2fd0', '#ff2fd0'); grid.material.transparent = true; grid.material.opacity = 0; grid.position.set(0, -0.03, TRACK_Z0 - 200); scene.add(grid);
// ground pebbles for texture (instanced, scroll with the world)
const NPEB = 46; const pebbles = new THREE.InstancedMesh(G.ico0, M('#ffffff'), NPEB); pebbles.receiveShadow = true; scene.add(pebbles); pebbles.frustumCulled = false;
const pebbleData = Array.from({ length: NPEB }, () => ({ x: rand(-10, 40), z: rand(TRACK_Z0 + 0.2, TRACK_Z1 - 0.2), s: rand(0.03, 0.09) }));

/* particles (instanced cubes) */
const NPART = 500;
const partMesh = new THREE.InstancedMesh(G.box, new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), NPART); partMesh.frustumCulled = false; scene.add(partMesh);
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), _e = new THREE.Euler();
for (let i = 0; i < NPART; i++) partMesh.setColorAt(i, _c.set('#ffffff'));
let parts = [];
function puff(lx, ly, n, col, spd = 80, z = 0.3) {
  for (let i = 0; i < n && parts.length < NPART; i++) parts.push({ x: wx(lx), y: wy(ly), z: z + rand(-0.4, 0.4), vx: rand(-spd, spd * 0.4) / U, vy: rand(-spd * 0.2, spd) / U, vz: rand(-1, 1),
    life: rand(0.35, 0.8), t: 0, s: rand(0.05, 0.12), c: new THREE.Color(col), rot: rand(0, 6) });
  if (typeof sparkFx !== 'undefined' && n >= 6) sparkFx.burst(new THREE.Vector3(wx(lx), wy(ly), z), Math.min(30, n * 2), { color: col, vel: [[-spd / U, 0.5, -1.5], [spd / U * 0.4, spd / U * 1.2, 1.5]] });
}

/* weather points */
const NW = 260; const wGeo = new THREE.BufferGeometry(); wGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NW * 3), 3));
const wMat = new THREE.PointsMaterial({ color: '#ffffff', size: 0.09, transparent: true, opacity: 0.8, depthWrite: false });
const weather = new THREE.Points(wGeo, wMat); weather.frustumCulled = false; scene.add(weather);
const wData = Array.from({ length: NW }, () => ({ x: rand(-5, 35), y: rand(-0.5, 9), z: rand(-12, 5), v: rand(0.3, 1), ph: rand(0, 6) }));

/* graphics effects: per-world procedural ranges, a reflective wet band, simulated particles, god rays, image-based light */
const FXD = { terr: {}, sys: {}, off: 0, envFor: -1 };
const fxFollow = new THREE.Group(); scene.add(fxFollow);
const wetMirror = FX.mirror(220, 9, { strength: 0.5, blur: 0.18, base: 0.15 }); wetMirror.rotation.x = -Math.PI / 2; wetMirror.position.set(0, -0.05, TRACK_Z0 - 7); fxFollow.add(wetMirror);
const sparkFx = FX.particles(scene, { preset: 'sparks', ground: 0.02, count: 420 });
const FX_PRESET = { dust: 'dust', snow: 'snow', ember: 'embers', motes: 'fireflies' };
function biomeFx(bi) {
  const B = BIOMES[bi];
  if (!FXD.terr[bi]) {
    const peak = B.id === 'glacier' ? '#ffffff' : B.id === 'caldera' ? '#ff6a2a' : B.id === 'neon' ? '#ff5fd2' : B.sky[1];
    FXD.terr[bi] = FX.scrollTerrain(scene, { axis: 'x', tile: 260, d: 140, pos: [0, -0.3, TRACK_Z0 - 95], height: B.id === 'dunes' ? 18 : B.id === 'neon' ? 22 : 40,
      scale: B.id === 'dunes' ? 0.012 : 0.022, ridge: B.id === 'dunes' ? 0.05 : B.id === 'glacier' ? 0.8 : 0.6, seed: 50 + bi, faceted: B.id === 'neon',
      colors: { low: B.groundDark, mid: B.mid, high: B.far, peak, cliff: B.far }, flat: (x, z) => Math.min(1, Math.max(0, (z + 60) / -40 + 1.2)) });
    const extra = B.fx === 'ember' ? FX.particles(fxFollow, { preset: 'ash', box: [0, 6, -4, 40, 12, 14], count: 120 }) : null;
    const main = FX.particles(fxFollow, { preset: FX_PRESET[B.fx] || 'dust', box: [0, 4.5, -3, 40, 10, 14], count: B.fx === 'snow' ? 320 : 180,
      color: B.fx === 'motes' ? ['#7ff3ff', '#ff5fd2', '#c8a8ff'] : B.fx === 'dust' ? [B.fxColor, B.fxColor, '#ffffff'] : undefined, wind: B.fx === 'snow' ? [-1.2, 0, 0] : [-0.6, 0, 0] });
    FXD.sys[bi] = [main, extra].filter(Boolean);
  }
  for (const k in FXD.terr) { const on = +k === bi; FXD.terr[k].group.visible = on; FXD.sys[k].forEach(s => s.points.visible = on); }
}
const dashFx = { sun: sunDisc, rays: 0.5, rayColor: '#ffd8a0', bloom: 0.65, threshold: 0.9 };

function buildChar(id) { const R = FossilChars.build(id); R.aura = glow(R.root, charById(id).pal.accent, 2.2, 0.0, [0.3, 0.6, 0], false); return R; }
let Rig = null, rigId = null;
const playerRoot = new THREE.Group(); scene.add(playerRoot);
const shieldMesh = new THREE.Mesh(G.sph, new THREE.MeshStandardMaterial({ color: '#7ee0ff', emissive: '#3fb8ff', emissiveIntensity: 0.6, transparent: true, opacity: 0.22, depthWrite: false }));
shieldMesh.visible = false; playerRoot.add(shieldMesh);
function setRig(id) {
  if (rigId === id) return; if (Rig) playerRoot.remove(Rig.root);
  Rig = buildChar(id); rigId = id; playerRoot.add(Rig.root);
}

/* ============================================================
   SCENERY — per-world 3D props in depth bands; they scroll at world speed so
   perspective gives true parallax. Each world's set enters from the right when it becomes active.
   ============================================================ */
function sceneryFor(b, bi) {
  const grp = new THREE.Group(); const items = []; const r = seeded(bi * 131 + 9);
  const add = (obj, z, rad) => { obj.position.z = z; grp.add(obj); items.push({ o: obj, z, rad }); };
  const sp = (z) => { const hw = (CAM.dist - z) * CAM.tan * CAM.aspect + 20; return hw; };
  const g = () => new THREE.Group();
  const far = M(b.far, { fog: true }), mid = M(b.mid);
  const place = (n, zA, zB, make) => { for (let i = 0; i < n; i++) { const z = lerp(zA, zB, r()); const hw = sp(z); const o = make(z); o.position.x = CAM.x + lerp(-hw, hw, (i + r() * 0.8) / n); add(o, z, 0); } };
  if (b.id === 'dunes') {
    place(10, -150, -210, () => { const o = g(); part(o, G.ico2, far, [0, -2, 0], [rand(18, 28), rand(7, 12), 14], [0, r() * 3, 0], false); return o; });
    place(14, -45, -80, () => { const o = g(); part(o, G.ico2, mid, [0, -1, 0], [rand(7, 12), rand(3, 5), 6], [0, r() * 3, 0], false); return o; });
    place(16, -6, -16, () => { const o = g(); if (r() < 0.55) { const h = rand(0.8, 1.6); part(o, G.cyl, M(b.obA), [0, h / 2, 0], [0.12, h, 0.12]); part(o, G.cyl, M(b.obA), [0.18, h * 0.6, 0], [0.07, h * 0.35, 0.07]); }
      else part(o, G.ico0, M('#c98a5a'), [0, 0, 0], [rand(0.3, 0.7), rand(0.2, 0.4), 0.4], [0, r() * 3, 0]); return o; });
  } else if (b.id === 'canyon') {
    place(9, -150, -220, () => { const o = g(); const h = rand(14, 30); part(o, G.cyl7, far, [0, h / 2 - 2, 0], [rand(8, 16), h, 8], [0, r() * 3, 0], false); return o; });
    place(10, -40, -80, () => { const o = g(); const h = rand(5, 11); part(o, G.cyl7, mid, [0, h / 2 - 1, 0], [rand(3, 7), h, 3.5], [0, r() * 3, 0]);
      part(o, G.cyl7, M('#9a7466'), [0, h - 1, 0], [rand(3.2, 7.2), 0.4, 3.7]); return o; });
    place(14, -6, -16, () => { const o = g(); part(o, G.ico0, M(b.obB), [0, 0, 0], [rand(0.3, 1.0), rand(0.3, 0.8), 0.6], [r(), r() * 3, 0]); return o; });
  } else if (b.id === 'glacier') {
    place(12, -150, -230, () => { const o = g(); const h = rand(20, 40); part(o, G.cone5, far, [0, h / 2 - 2, 0], [rand(10, 18), h, 10], [0, r() * 3, 0], false); return o; });
    place(12, -40, -80, () => { const o = g(); const h = rand(6, 14); part(o, G.cone5, mid, [0, h / 2 - 1, 0], [rand(4, 7), h, 4], [0, r() * 3, 0]);
      part(o, G.cone5, M('#ffffff'), [0, h * 0.8 - 1, 0], [rand(1.5, 2.5), h * 0.4, 1.6], [0, r() * 3, 0]); return o; });
    place(14, -6, -16, () => { const o = g(); if (r() < 0.5) part(o, G.octa, M('#a8d8ff', { transparent: true, opacity: 0.85, roughness: 0.15, metalness: 0.1 }), [0, 0.4, 0], [0.25, rand(0.5, 0.9), 0.25], [0, r() * 3, r() * 0.4]);
      else part(o, G.ico1, M('#ffffff'), [0, -0.1, 0], [rand(0.5, 1.2), rand(0.3, 0.5), 0.8]); return o; });
  } else if (b.id === 'caldera') {
    place(4, -170, -220, () => { const o = g(); const h = rand(30, 46); part(o, G.cone5, far, [0, h / 2 - 2, 0], [rand(26, 38), h, 22], [0, r() * 3, 0], false);
      part(o, G.cyl7, MG('#ff4a1a', 2), [0, h - 3.5, 0], [4, 1, 4], [0, 0, 0], false); glow(o, '#ff5a1f', 40, 0.5, [0, h, 0]); return o; });
    place(12, -40, -90, () => { const o = g(); const h = rand(5, 12); part(o, G.cone4, mid, [0, h / 2 - 1, 0], [rand(3, 6), h, 3], [0, r() * 3, 0]); return o; });
    place(14, -6, -16, () => { const o = g(); part(o, G.ico0, M(b.obB), [0, 0, 0], [rand(0.4, 1.0), rand(0.3, 0.7), 0.6], [r(), r() * 3, 0]);
      if (r() < 0.5) part(o, G.box, MG('#ff6a2a', 2.5), [0, 0.02, 0.2], [0.6, 0.03, 0.06], [0, r(), 0], false); return o; });
  } else if (b.id === 'neon') {
    place(16, -140, -220, () => { const o = g(); const h = rand(20, 70), w = rand(5, 10); part(o, G.box, far, [0, h / 2 - 2, 0], [w, h, w], [0, 0, 0], false);
      part(o, G.box, MG(r() < 0.5 ? '#ff2fd0' : '#00e5ff', 2), [0, h - 2, w / 2 + 0.05], [w * 0.9, 0.4, 0.1], [0, 0, 0], false); return o; });
    place(14, -35, -80, () => { const o = g(); const h = rand(6, 22), w = rand(2.5, 5); part(o, G.box, mid, [0, h / 2 - 1, 0], [w, h, w * 0.8]);
      for (let k = 0; k < 4; k++) part(o, G.box, MG(k % 2 ? '#ff2fd0' : '#00e5ff', 1.6), [0, h * (0.25 + k * 0.17), w * 0.4 + 0.03], [w * 0.7, 0.12, 0.05], [0, 0, 0], false); return o; });
    place(10, -6, -16, () => { const o = g(); const h = rand(1, 2.6); part(o, G.cyl, M('#2a2350'), [0, h / 2, 0], [0.07, h, 0.07]);
      part(o, G.sph, MG('#00e5ff', 3), [0, h, 0], 0.12, [0, 0, 0], false); glow(o, '#00e5ff', 1.2, 0.6, [0, h, 0]); return o; });
  }
  grp.traverse(m => { if (m.isMesh) { m.castShadow = false; } });
  return { grp, items, bi };
}
const sceneries = BIOMES.map((b, i) => sceneryFor(b, i));
let activeScenery = [];
function activateScenery(bi, enter) {
  const s = sceneries[bi];
  for (const old of activeScenery) old.leaving = true;
  if (!activeScenery.includes(s)) { scene.add(s.grp); activeScenery.push(s); }
  s.leaving = false;
  if (enter) for (const it of s.items) it.o.position.x += hwAt(it.z) * 2;   // start off-screen right, scroll in
}
function hwAt(z) { return (CAM.dist - z) * CAM.tan * CAM.aspect + 20; }
function scrollScenery(move) {
  for (const s of activeScenery) {
    let anyVisible = false;
    for (const it of s.items) {
      it.o.position.x -= move; const hw = hwAt(it.z);
      if (!s.leaving && it.o.position.x < CAM.x - hw) it.o.position.x += hw * 2;
      if (it.o.position.x > CAM.x - hw) anyVisible = true;
    }
    if (s.leaving && !anyVisible) { scene.remove(s.grp); s.done = true; }
  }
  activeScenery = activeScenery.filter(s => !s.done || (s.done = false));
}

/* atmosphere blending between worlds */
const Atmo = { from: 0, to: 0, t: 1 };
const col = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
function applyAtmo(dt) {
  Atmo.t = Math.min(1, Atmo.t + dt / 1.8);
  const A = BIOMES[Atmo.from], B = BIOMES[Atmo.to], t = Atmo.t;
  const key = Atmo.from + '>' + Atmo.to + ':' + t.toFixed(3);
  if (Atmo._k === key) return; Atmo._k = key;
  const skyTop = col(A.sky[0], B.sky[0], t), skyBot = col(A.sky[1], B.sky[1], t);
  paintSky(skyTop, skyBot); scene.fog.color.set(skyBot);
  hemi.color.set(col(A.light.sky, B.light.sky, t)); hemi.groundColor.set(col(A.light.gnd, B.light.gnd, t)); hemi.intensity = lerp(A.light.hemi, B.light.hemi, t);
  sun.color.set(col(A.light.sun, B.light.sun, t)); sun.intensity = lerp(A.light.sunI, B.light.sunI, t);
  sunDisc.material.color.set(col(A.sun, B.sun, t)); sunGlow.material.color.set(col(A.sun, B.sun, t));
  starMat.opacity = lerp(A.light.stars, B.light.stars, t);
  trackMat.color.set(col(A.ground, B.ground, t)); plainMat.color.set(col(A.groundDark, B.groundDark, t));
  trackTopMat.color.set(col(A.groundTop, B.groundTop, t));
  edgeMat.color.set(col(A.edge || A.groundTop, B.edge || B.groundTop, t));
  edgeMat.emissive.set(col(A.edge || '#000000', B.edge || '#000000', t)); edgeMat.emissiveIntensity = 2.5;
  pebbles.material.color.set(col(A.groundDark, B.groundDark, t));
  grid.material.opacity = lerp(A.id === 'neon' ? 0.35 : 0, B.id === 'neon' ? 0.35 : 0, t);
  wMat.color.set(B.fxColor); wMat.opacity = B.fx === 'snow' ? 0.95 : B.fx === 'dust' ? 0.35 : 0.85; wMat.size = B.fx === 'snow' ? 0.11 : 0.07;
  renderer.toneMappingExposure = B.id === 'glacier' ? lerp(1, 0.92, t) : 1;
  if (FXD.shown !== Atmo.to) { FXD.shown = Atmo.to; biomeFx(Atmo.to); }
  dashFx.rayColor = B.sun; dashFx.rays = B.id === 'neon' ? 0.35 : B.id === 'glacier' ? 0.4 : 0.6; dashFx.bloom = B.id === 'neon' || B.id === 'caldera' ? 0.95 : 0.6;
  wetMirror.material && wetMirror.material.uniforms && wetMirror.material.uniforms.strength && (wetMirror.material.uniforms.strength.value = B.id === 'glacier' ? 0.75 : B.id === 'neon' ? 0.65 : 0.4);
  if (t >= 1 && FXD.envFor !== Atmo.to && Quality.level !== 'low') { FXD.envFor = Atmo.to;
    FX.environment(renderer, scene, { stops: [B.sky[0], B.sky[1], B.groundDark], sunDir: new THREE.Vector3(0.5, 0.35, -1), sunColor: B.sun }); }
  if (Quality.level !== 'low') hemi.intensity *= 0.6;
  document.documentElement.style.setProperty('--accent', B.accent);
}
function setBiomeVisual(bi, instant) {
  if (Atmo.to === bi && !instant) return;
  Atmo.from = instant ? bi : Atmo.to; Atmo.to = bi; Atmo.t = instant ? 1 : 0; Atmo._k = null;
  if (instant) { for (const s of activeScenery) scene.remove(s.grp); activeScenery = []; for (const s of sceneries) { s.leaving = false; }
    const s = sceneries[bi]; const r = seeded(bi + 1);
    for (const it of s.items) { const hw = hwAt(it.z); it.o.position.x = CAM.x + lerp(-hw, hw, r()); }
    scene.add(s.grp); activeScenery.push(s);
  } else activateScenery(bi, true);
}

/* ============================================================
   OBSTACLES — logic in logical space, each builds its own 3D mesh
   spawn(run) -> props, update(o,dt), boxes(o) -> [x,y,w,h][], build(o,p) -> Group, sync(o)
   ============================================================ */
const OB = {
  cactus: {
    spawn(run) {
      const n = Math.random() < 0.25 + run.diff * 0.35 ? irand(2, 3) : 1; const ps = []; let x = 0;
      for (let i = 0; i < n; i++) { const w = irand(16, 22), h = irand(36, 60) - (n > 1 ? 6 : 0); ps.push({ dx: x, w, h, arm: Math.random() }); x += w + irand(4, 10); }
      return { w: x - 6, parts: ps, smashable: true };
    },
    build(o, p) { const g = new THREE.Group();
      for (const c of o.parts) { const r = c.w / U / 2, h = c.h / U, x = (c.dx + c.w / 2) / U;
        part(g, G.cyl, M(p.obA), [x, h / 2 - r / 2, 0], [r, h - r, r]); part(g, G.sph, M(p.obA), [x, h - r, 0], r * 1.0);
        for (let k = 0; k < 6; k++) part(g, G.box, M(p.obB), [x + Math.cos(k) * r * 0.98, 0.15 + (k / 6) * (h - 0.3), Math.sin(k) * r * 0.98], [0.02, 0.06, 0.02], [0, -k, 0], false);
        if (c.arm > 0.3) { part(g, G.cyl, M(p.obA), [x - r - 0.12, h * 0.42, 0], [0.06, 0.2, 0.06], [0, 0, Math.PI / 2]); part(g, G.cyl, M(p.obA), [x - r - 0.22, h * 0.55, 0], [0.06, h * 0.28, 0.06]); part(g, G.sph, M(p.obA), [x - r - 0.22, h * 0.55 + h * 0.14, 0], 0.06); }
        if (c.arm < 0.7) { part(g, G.cyl, M(p.obA), [x + r + 0.12, h * 0.55, 0], [0.06, 0.2, 0.06], [0, 0, Math.PI / 2]); part(g, G.cyl, M(p.obA), [x + r + 0.22, h * 0.68, 0], [0.06, h * 0.22, 0.06]); part(g, G.sph, M(p.obA), [x + r + 0.22, h * 0.68 + h * 0.11, 0], 0.06); }
        if (Math.random() < 0.4) part(g, G.sph, M('#ff7ab0'), [x, h - r * 0.2, 0], r * 0.45, [0, 0, 0], false);
      } return g; },
    boxes(o) { return o.parts.map(c => [o.x + c.dx + 2, GROUND - c.h + 3, c.w - 4, c.h - 3]); }
  },
  rock: {
    spawn() { return { w: irand(34, 52), h: irand(20, 30), smashable: true }; },
    build(o, p) { const g = new THREE.Group(); part(g, G.ico0, M(p.obA), [o.w / U / 2, 0, 0], [o.w / U / 2, o.h / U, 0.5], [0, rand(0, 3), 0]);
      part(g, G.ico0, M(p.obB), [o.w / U * 0.8, 0, 0.25], [0.18, 0.2, 0.18], [0, rand(0, 3), 0]); return g; },
    boxes(o) { return [[o.x + 4, GROUND - o.h + 4, o.w - 8, o.h - 4]]; }
  },
  ptero: {
    spawn(run) { const lanes = run.diff > 0.25 ? [GROUND - 22, GROUND - 46, GROUND - 46, GROUND - 92] : [GROUND - 46, GROUND - 22, GROUND - 92];
      return { w: 46, y: pick(lanes), t: rand(0, 6), vx: rand(30, 90) }; },
    update(o, dt) { o.t += dt * 9; o.x -= o.vx * dt; },
    build(o, p) { const g = new THREE.Group();
      part(g, G.sph, M(p.obA, { flatShading: false }), [0.55, 0, 0], [0.42, 0.15, 0.15]);
      part(g, G.sph, M(p.obA, { flatShading: false }), [0.95, 0.08, 0], [0.16, 0.13, 0.12]);
      part(g, G.cone, M('#ffd08a'), [1.2, 0.05, 0], [0.05, 0.34, 0.05], [0, 0, -Math.PI / 2]);
      part(g, G.cone4, M(p.obB), [0.8, 0.22, 0], [0.04, 0.3, 0.03], [0, 0, 0.9]);
      part(g, G.sph, MS('#ffffff'), [1.0, 0.12, 0.1], 0.04);
      o._w = []; for (const s of [1, -1]) { const wp = pivot(g, [0.55, 0.05, 0.1 * s]); part(wp, G.box, M(p.obB), [0, 0, 0.5 * s], [0.38, 0.03, 1.0]); o._w.push({ wp, s }); }
      return g; },
    sync(o) { o.mesh.position.y = wy(o.y) - 0.0; for (const { wp, s } of o._w) wp.rotation.x = Math.sin(o.t) * 0.8 * s; },
    boxes(o) { return [[o.x + 6, o.y - 6, 34, 12]]; },
    yOff: true
  },
  boulder: {
    spawn() { const r = irand(18, 24); return { w: r * 2, r, rot: 0, vx: rand(120, 200), quaked: false, smashable: true }; },
    update(o, dt) { o.x -= o.vx * dt; o.rot -= (Game.run.speed + o.vx) * dt / o.r; if (!o.quaked && o.x < W - 40) { o.quaked = true; Game.shake(3); }
      if (Math.random() < 0.5) puff(o.x + o.w, GROUND - 2, 1, Game.run.pal.fxColor, 40); },
    build(o, p) { const g = new THREE.Group(); o._b = part(g, G.dodec, M(p.obA), [o.r / U, o.r / U, 0], o.r / U); return g; },
    sync(o) { o._b.rotation.z = o.rot; },
    boxes(o) { const s = o.r * 1.4; return [[o.x + o.r - s / 2, GROUND - o.r - s / 2, s, s]]; }
  },
  stalactite: {
    spawn() { return { w: irand(36, 60), bottom: GROUND - irand(40, 44) }; },
    build(o, p) { const g = new THREE.Group(); const w = o.w / U, b = wy(o.bottom);
      const icy = p.id === 'glacier', neon = p.id === 'neon';
      const mat = icy ? M('#bfe3ff', { transparent: true, opacity: 0.9, roughness: 0.1, metalness: 0.1, emissive: '#5aa0ff', emissiveIntensity: 0.25 }) : neon ? M('#3a2a6e', { metalness: 0.6, roughness: 0.3 }) : M(p.obA);
      part(g, neon ? G.cyl : G.cone5, mat, [w / 2, b + 5, 0], neon ? [w / 2, 10, w / 2] : [w / 2 * 1.2, 10, w / 2], neon ? [0, 0, 0] : [Math.PI, 0, 0]);
      if (!neon) { part(g, G.cone5, mat, [w * 0.2, b + 5.4, 0.15], [w * 0.25, 9, w * 0.2], [Math.PI, 0, 0]); part(g, G.cone5, mat, [w * 0.85, b + 5.6, -0.1], [w * 0.22, 9, w * 0.2], [Math.PI, 0, 0]); }
      else { part(g, G.box, MG('#ff2fd0', 3), [w / 2, b + 0.05, 0], [w * 1.02, 0.08, w * 1.02], [0, 0, 0], false); glow(g, '#ff2fd0', 1.5, 0.6, [w / 2, b, 0]); }
      o._warn = part(g, G.box, ADD(p.accent, 0.5), [w / 2, 0.02, TRACK_ZC], [w, 0.02, TRACK_D * 0.9], [0, 0, 0], false);
      return g; },
    sync(o) { o._warn.material.opacity = 0.25 + 0.2 * Math.sin(Game.time * 8); },
    boxes(o) { return [[o.x + 2, 0, o.w - 4, o.bottom - 12], [o.x + o.w * 0.3, o.bottom - 12, o.w * 0.4, 12]]; }
  },
  spikes: {
    spawn() { const n = irand(3, 6); return { w: n * 14, n, h: irand(20, 26), smashable: true }; },
    build(o, p) { const g = new THREE.Group(); const neon = p.id === 'neon';
      const mat = neon ? M('#d0d6ff', { metalness: 0.8, roughness: 0.25 }) : p.id === 'glacier' ? M('#a8d4ff', { transparent: true, opacity: 0.92, roughness: 0.1 }) : M(p.obA);
      for (let i = 0; i < o.n; i++) for (const z of [-0.2, 0.2]) { const h = (o.h + (i % 2) * 4) / U * rand(0.85, 1.05); part(g, G.cone4, mat, [(i * 14 + 7) / U, h / 2, z], [0.17, h, 0.17], [0, Math.PI / 4, 0]); }
      if (neon) part(g, G.box, MG('#ff2fd0', 2.5), [o.w / U / 2, 0.02, 0], [o.w / U, 0.04, 0.7], [0, 0, 0], false);
      return g; },
    boxes(o) { return [[o.x + 3, GROUND - o.h + 6, o.w - 6, o.h - 6]]; }
  },
  pit: {
    spawn(run) { return { w: irand(64, 84 + run.diff * 40), pit: true }; },
    build(o, p) { const g = new THREE.Group(); const w = o.w / U;
      part(g, G.box, M('#07050a', { flatShading: false }), [w / 2, -4.2, TRACK_ZC], [w + 0.02, 8, TRACK_D - 0.02], [0, 0, 0], false);
      part(g, G.box, M(p.groundDark), [0.02, -1.2, TRACK_ZC], [0.04, 2.4, TRACK_D], [0, 0, 0], false);
      part(g, G.box, M(p.groundDark), [w - 0.02, -1.2, TRACK_ZC], [0.04, 2.4, TRACK_D], [0, 0, 0], false);
      if (p.id === 'caldera') { part(g, G.box, MG('#ff4a14', 2.2), [w / 2, -1.6, TRACK_ZC], [w, 0.1, TRACK_D], [0, 0, 0], false); glow(g, '#ff5a1f', w * 2.4, 0.55, [w / 2, -0.6, TRACK_Z1]); }
      return g; },
    boxes() { return []; }
  },
  geyser: {
    spawn() { return { w: 34, t: rand(0, 1.0), period: 2.0, warn: 0.55, on: 0.7, h: 0, erupted: false, smashable: false }; },
    update(o, dt) {
      o.t += dt; const ph = o.t % o.period, active = ph > o.period - o.on;
      o.h = active ? Math.min(112, o.h + dt * 900) : Math.max(0, o.h - dt * 700);
      if (active && !o.erupted && o.x < W && o.x > -40) { o.erupted = true; Audio.play('erupt'); }
      if (!active) o.erupted = false;
      o.warnOn = !active && ph > o.period - o.on - o.warn;
      if (o.h > 0 && Math.random() < 0.7) puff(o.x + rand(6, 28), GROUND - o.h * rand(0.6, 1), 1, '#ffb25a', 120, 0);
    },
    build(o, p) { const g = new THREE.Group(); const c = 17 / U;
      part(g, G.cyl7, M(p.obA), [c, 0.12, 0], [0.5, 0.26, 0.5]);
      o._ring = part(g, G.cyl, MG(p.accent, 1), [c, 0.26, 0], [0.26, 0.04, 0.26], [0, 0, 0], false);
      o._col = part(g, G.cyl, MG('#ffb03a', 2.4), [c, 0, 0], [0.24, 1, 0.24], [0, 0, 0], false);
      o._core = part(g, G.cyl, MG('#fff2c0', 3), [c, 0, 0], [0.1, 1, 0.1], [0, 0, 0], false);
      o._glow = glow(g, '#ff7a2a', 3, 0.7, [c, 0, 0.3]); return g; },
    sync(o) { const h = o.h / U; o._col.visible = o._core.visible = o._glow.visible = h > 0.05;
      o._col.scale.y = o._core.scale.y = Math.max(0.01, h); o._col.position.y = o._core.position.y = h / 2; o._glow.position.y = h;
      o._ring.material.emissiveIntensity = o.warnOn ? 2 + 2 * Math.sin(Game.time * 30) : 0.8; },
    boxes(o) { return o.h > 18 ? [[o.x + 8, GROUND - o.h, 18, o.h]] : [[o.x + 4, GROUND - 10, 26, 10]]; }
  },
  meteor: {
    spawn(run) { const land = Math.max(P.x + 280, W * 0.62); const T = Math.max(0.5, (W + 40 - land) / run.speed);
      return { w: 30, T, t: 0, landed: false, sx: 300, sy: -60, smashable: false }; },
    update(o, dt) { if (!o.landed) { o.t += dt; if (o.t >= o.T) { o.landed = true; o.smashable = true; Game.shake(7); Audio.play('quake'); rumble(0.5, 0.3, 160); puff(o.x + 15, GROUND - 4, 22, Game.run.pal.accent, 220); } } },
    build(o, p) { const g = new THREE.Group();
      o._target = part(g, G.ring, ADD(p.accent, 0.7), [15 / U, 0.03, 0], [0.5, 0.5, 0.5], [-Math.PI / 2, 0, 0], false);
      o._rock = new THREE.Group(); g.add(o._rock);
      part(o._rock, G.ico0, MG('#ffd27a', 1.5), [0, 0, 0], 0.28); glow(o._rock, p.accent, 2.4, 0.9);
      const tr = part(o._rock, G.cone, ADD(p.accent, 0.55), [0.9, 0.9, 0], [0.24, 2.4, 0.24], [0, 0, -Math.PI / 4], false);
      o._crater = new THREE.Group(); g.add(o._crater); o._crater.visible = false;
      part(o._crater, G.ico0, M(p.obA), [15 / U, 0.1, 0], [0.38, 0.4, 0.4]); part(o._crater, G.box, MG(p.accent, 2.2), [15 / U, 0.2, 0.3], [0.3, 0.04, 0.05], [0, 0, 0.4], false);
      part(o._crater, G.cyl, M('#1a1012'), [15 / U, 0.01, 0], [0.6, 0.02, 0.6], [0, 0, 0], false);
      return g; },
    sync(o) {
      if (!o.landed) { const k = o.t / o.T, mx = o.x + 15 + o.sx * (1 - k), my = lerp(o.sy, GROUND - 14, k * k);
        o._m = [mx - 10, my - 10, 20, 20]; o._rock.position.set(wx(mx) - wx(o.x), wy(my), 0);
        o._target.material.opacity = 0.4 + 0.4 * Math.sin(Game.time * 14); o._target.scale.setScalar(0.4 + k * 0.3); }
      else { o._rock.visible = false; o._target.visible = false; o._crater.visible = true; }
    },
    boxes(o) { return o.landed ? [[o.x + 4, GROUND - 20, 22, 20]] : (o._m ? [o._m] : []); }
  },
  drone: {
    spawn() { return { w: 38, t: rand(0, 6.28), base: GROUND - 58, amp: 30, vx: rand(0, 60), y: GROUND - 58 }; },
    update(o, dt) { o.t += dt * 3.4; o.x -= o.vx * dt; o.y = o.base + Math.sin(o.t) * o.amp; },
    build(o, p) { const g = new THREE.Group(); o._d = new THREE.Group(); g.add(o._d);
      part(o._d, G.sph, M('#2a2350', { metalness: 0.6, roughness: 0.3, flatShading: false }), [0.47, 0, 0], [0.42, 0.18, 0.34]);
      part(o._d, G.sph, MG(p.obA, 3), [0.8, 0, 0.12], 0.08); glow(o._d, p.obA, 1.4, 0.8, [0.8, 0, 0.2]);
      o._rot = []; for (const x of [0.15, 0.8]) { part(o._d, G.cyl, M('#555'), [x, 0.2, 0], [0.02, 0.12, 0.02]); o._rot.push(part(o._d, G.box, M('#ccd', { metalness: 0.5 }), [x, 0.27, 0], [0.5, 0.015, 0.06])); }
      o._beam = part(g, G.cone, ADD(p.obA, 0.12), [0.47, 0, 0], [0.3, 1, 0.3], [0, 0, 0], false);
      return g; },
    sync(o) { const y = wy(o.y); o._d.position.y = y; o._rot.forEach((r, i) => r.rotation.y = Game.time * 40 * (i ? 1 : -1));
      o._beam.scale.y = y; o._beam.position.y = y / 2; },
    boxes(o) { return [[o.x + 2, o.y - 9, 34, 18]]; }
  },
  laser: {
    spawn() { return { w: irand(30, 46), low: Math.random() < 0.5, t: 0 }; },
    update(o, dt) { o.t += dt; if (Math.random() < 0.02 && o.x < W) Audio.play('zap'); },
    build(o, p) { const g = new THREE.Group(); const w = o.w / U, post = M('#2c2456', { metalness: 0.7, roughness: 0.3 });
      o._beams = [];
      if (o.low) { for (const x of [0, w]) { part(g, G.box, post, [x, 0.33, 0], [0.16, 0.66, 0.4]); part(g, G.sph, MG(p.obA, 3), [x, 0.68, 0], 0.07); }
        o._beams.push(part(g, G.box, MG(p.obA, 4), [w / 2, 0.44, 0], [w, 0.07, 0.07], [0, 0, 0], false), part(g, G.box, ADD(p.obA, 0.35), [w / 2, 0.44, 0], [w, 0.3, 0.3], [0, 0, 0], false)); }
      else { for (const x of [0, w]) { part(g, G.box, post, [x, 1.35 + 5, 0], [0.16, 10, 0.4]); part(g, G.sph, MG(p.obA, 3), [x, 1.32, 0], 0.07); }
        for (const y of [wy(GROUND - 58), wy(GROUND - 42)]) o._beams.push(part(g, G.box, MG(p.obA, 4), [w / 2, y, 0], [w, 0.06, 0.06], [0, 0, 0], false), part(g, G.box, ADD(p.obA, 0.3), [w / 2, y, 0], [w, 0.26, 0.26], [0, 0, 0], false));
        o._warn = part(g, G.box, ADD(p.obA, 0.4), [w / 2, 0.02, TRACK_ZC], [w, 0.02, TRACK_D * 0.9], [0, 0, 0], false); }
      return g; },
    sync(o) { const f = 0.75 + 0.25 * Math.sin(Game.time * 40); o._beams.forEach((b, i) => { if (i % 2) b.material.opacity = 0.35 * f; }); if (o._warn) o._warn.material.opacity = 0.2 + 0.15 * Math.sin(Game.time * 8); },
    boxes(o) { return o.low ? [[o.x - 4, GROUND - 24, o.w + 8, 24]] : [[o.x - 4, 0, o.w + 8, GROUND - 40]]; }
  },
};

/* pickups */
const EMBER_MAT = MG('#ffb52e', 2.2);
function buildPick(p) {
  const g = new THREE.Group();
  if (p.k === 'shard') { p._gem = part(g, G.octa, EMBER_MAT, [0, 0, 0], [0.13, 0.2, 0.13], [0, 0, 0], false); glow(g, '#ffaa33', 0.9, 0.8); }
  else if (p.k === 'shield') { part(g, G.sph, new THREE.MeshStandardMaterial({ color: '#7ee0ff', emissive: '#3fb8ff', emissiveIntensity: 0.8, transparent: true, opacity: 0.45 }), [0, 0, 0], 0.32, [0, 0, 0], false);
    p._gem = part(g, G.octa, MG('#ffffff', 1.5), [0, 0, 0], 0.12, [0, 0, 0], false); glow(g, '#7ee0ff', 1.6, 0.7); }
  else { p._gem = part(g, G.cone, MG('#ffe17a', 1.2), [0, 0, 0], [0.1, 0.5, 0.03], [0, 0, -0.6], false); glow(g, '#ffe17a', 1.6, 0.7);
    part(g, G.torus, MG('#ffffff', 1), [0, 0, 0], 0.32, [0, 0, 0], false); }
  return g;
}

/* portal at the end of a world */
const portal = new THREE.Group(); scene.add(portal); portal.visible = false;
const portalRing = part(portal, G.torus, MG('#ffffff', 3), [0, 0, 0], [1.1, 1.7, 1.1], [0, 0, 0], false);
const portalRing2 = part(portal, G.torus, MG('#ffffff', 2), [0, 0, 0], [0.9, 1.45, 0.9], [0, 0, 0], false);
const portalDisc = part(portal, G.disc, ADD('#ffffff', 0.55), [0, 0, 0], [1.0, 1.6, 1], [0, 0, 0], false);
const portalGlow = glow(portal, '#ffffff', 6, 0.6);

/* ============================================================
   PLAYER
   ============================================================ */
const P = { x: 96, y: GROUND, vy: 0, onGround: true, duck: false, holdT: 0, jumpT: 9, coyote: 0, buffer: 0, airJumps: 0,
  anim: 0, squash: 1, dead: false, fallDeath: false, inv: 0, shield: false, feather: 0, regen: 0, charge: 0, chargeCd: 0, gliding: false, deadRot: 0 };
let C = CHARS[0];
function resetPlayer() {
  C = charById(save.char);
  Object.assign(P, { y: GROUND, vy: 0, onGround: true, duck: false, holdT: 0, jumpT: 9, coyote: 0, buffer: 0, anim: 0, squash: 1, dead: false, fallDeath: false,
    inv: 0, shield: C.id === 'bo', feather: 0, regen: 0, charge: 0, chargeCd: 0, gliding: false, deadRot: 0 });
  P.airJumps = baseAirJumps();
}
const baseAirJumps = () => (C.id === 'rexa' ? 1 : 0) + (P.feather > 0 ? 1 : 0);
function playerBox() { return P.duck ? [P.x + 4, P.y - 28, 48, 26] : [P.x + 8, P.y - 50, 30, 47]; }

/* ============================================================
   GAME
   ============================================================ */
const Game = {
  state: 'menu', time: 0, run: null, shakeAmt: 0, menuBiome: 0, menuBiomeT: 0, preview: null,
  newRun(mode, level = 0) {
    for (const o of this.run?.obs || []) world.remove(o.mesh);
    for (const p of this.run?.picks || []) world.remove(p.mesh);
    const b = mode === 'level' ? level : 0;
    this.run = { mode, level, biome: b, pal: BIOMES[b], speed: BIOMES[b].speed[0], dist: 0, px: 0,
      shards: 0, shardsTotal: 0, score: 0, obs: [], picks: [], gap: 600, nextPower: rand(260, 420), time: 0, diff: 0,
      goalPx: mode === 'level' ? BIOMES[b].goal * PX_PER_M : Infinity, deathWhy: '', continues: 0 };
    parts = []; resetPlayer(); setRig(C.id); Audio.setBiome(b); setBiomeVisual(b, true);
    this.state = 'play'; UI.show(null); UI.hud(true); UI.banner(BIOMES[b].sub, BIOMES[b].name);
    document.activeElement?.blur?.();
    $('touch').classList.toggle('on', Input.mode === 'touch'); $('touch').classList.remove('faded');
    Atmo._k = null; $('abilityBtn').hidden = C.id !== 'tank'; $('abilityBtn').textContent = C.ability;
  },
  restart() { const r = this.run; this.newRun(r ? r.mode : 'endless', r ? r.level : 0); },
  pause() { if (this.state !== 'play') return; this.state = 'paused'; Input.keys.clear(); UI.show('s-pause'); $('pauseWhere').textContent = this.run.pal.name; },
  resume() { if (this.state !== 'paused') return; UI.show(null); this.state = 'play'; },
  shake(a) { if (save.settings.shake) this.shakeAmt = Math.max(this.shakeAmt, a); },
  continueCost() { return 30 * Math.pow(2, this.run ? this.run.continues : 0); },

  spawn(run) {
    const pool = run.pal.pool;
    const entries = Object.entries(pool); const total = entries.reduce((a, [, w]) => a + w, 0); let r = Math.random() * total, type = entries[0][0];
    for (const [k, w] of entries) { if ((r -= w) <= 0) { type = k; break; } }
    const o = Object.assign({ type, x: W + 40 }, OB[type].spawn(run)); o.pal = run.pal;
    o.mesh = OB[type].build(o, run.pal); o.mesh.traverse(m => { if (m.isMesh && m.castShadow !== false) m.castShadow = true; }); world.add(o.mesh); run.obs.push(o);
    if (Math.random() < 0.6) {
      const n = 5, top = ['ptero', 'drone', 'laser', 'stalactite'].includes(type) ? null : 1;
      for (let i = 0; i < n; i++) {
        const k = i / (n - 1), x = top ? o.x + o.w / 2 - 70 + k * 140 : o.x - 160 + i * 26;
        const y = top ? GROUND - 30 - Math.sin(k * Math.PI) * 70 : GROUND - 16;
        this.addPick({ k: 'shard', x, y, t: rand(0, 6) }); run.shardsTotal++;
      }
    }
    const base = 150 + run.speed * 0.5;
    run.gap = o.w + base * rand(0.95, 1.55) + (type === 'pit' ? 60 : 0) + (type === 'meteor' ? 80 : 0);
  },
  addPick(p) { p.mesh = buildPick(p); world.add(p.mesh); this.run.picks.push(p); },

  update(dt) {
    this.time += dt;
    if (this.state === 'menu' || !this.run) { this.updateMenu(dt); return; }
    const run = this.run;
    if (this.state === 'paused' || this.state === 'over' || this.state === 'clear') { this.shakeAmt = 0; return; }
    let sdt = dt;
    if (this.state === 'dead') { this.deadT += dt; sdt = dt * Math.max(0.08, 1 - this.deadT * 3); if (this.deadT > 0.9) this.showOver(); }
    if (this.state === 'clearing') { this.clearT += dt; sdt = dt * Math.max(0.2, 1 - this.clearT); if (this.clearT > 1.3) this.showClear(); }
    run.time += sdt;

    if (run.mode === 'level') { const k = clamp(run.px / run.goalPx, 0, 1); run.diff = k; run.speed = lerp(run.pal.speed[0], run.pal.speed[1], k); }
    else { run.diff = clamp(run.dist / 3000, 0, 1); run.speed = Math.min(1050, 440 + run.dist * 0.2);
      const nb = Math.floor(run.dist / 700) % BIOMES.length;
      if (nb !== run.biome) { run.biome = nb; run.pal = BIOMES[nb]; Audio.setBiome(nb); setBiomeVisual(nb); UI.banner(`${Math.floor(run.dist)} m`, BIOMES[nb].name); }
    }
    const move = this.state === 'play' || this.state === 'clearing' ? run.speed * sdt : (this.state === 'dead' ? run.speed * sdt * 0.3 : 0);
    run.px += move; run.dist = run.px / PX_PER_M; this.scroll = (this.scroll || 0) + move;
    run.score = Math.floor(run.dist) + run.shards * 25;
    scrollScenery(move / U);

    const remaining = run.goalPx - run.px;
    if (this.state === 'play' && run.time > 1.4 && remaining > W + 200) {
      run.gap -= move; if (run.gap <= 0) this.spawn(run);
      run.nextPower -= move / PX_PER_M;
      if (run.nextPower <= 0) { run.nextPower = rand(380, 620) * (C.id === 'pip' ? 0.5 : 1);
        const k = Math.random() < 0.5 ? 'shield' : 'feather'; this.addPick({ k, x: W + 60, y: GROUND - rand(30, 90), t: 0 }); }
    }
    if (run.mode === 'level' && this.state === 'play' && run.px >= run.goalPx) { this.state = 'clearing'; this.clearT = 0; Audio.play('clear'); rumble(0.2, 0.6, 300); puff(P.x + 20, P.y - 30, 40, '#ffcf5a', 220); }

    for (const o of run.obs) { o.x -= move; OB[o.type].update?.(o, sdt, run); }
    run.obs = run.obs.filter(o => { if (o.x + o.w > -300) return true; world.remove(o.mesh); return false; });
    for (const p of run.picks) { p.x -= move; p.t += sdt; }

    if (this.state === 'play' || this.state === 'clearing') this.updatePlayer(sdt, run);
    else if (this.state === 'dead') { P.vy += GRAV * sdt; P.y = Math.min(P.fallDeath ? H + 200 : GROUND, P.y + P.vy * sdt); P.deadRot = Math.min(Math.PI / 2, P.deadRot + sdt * 8); }

    // pickups
    const pb = playerBox(), pcx = pb[0] + pb[2] / 2, pcy = pb[1] + pb[3] / 2;
    run.picks = run.picks.filter(p => {
      if (p.x < -40) { world.remove(p.mesh); return false; }
      if (C.id === 'sol' && p.k === 'shard' && this.state === 'play') { const dx = pcx - p.x, dy = pcy - p.y, d = Math.hypot(dx, dy);
        if (d < 130 && d > 1) { const s = Math.min(d, 700 * sdt); p.x += dx / d * s; p.y += dy / d * s; } }
      const r = p.k === 'shard' ? 11 : 16;
      if (this.state !== 'dead' && pb[0] < p.x + r && pb[0] + pb[2] > p.x - r && pb[1] < p.y + r && pb[1] + pb[3] > p.y - r) {
        world.remove(p.mesh);
        if (p.k === 'shard') { run.shards++; save.embers++; Audio.play('shard'); puff(p.x, p.y, 7, '#ffc24a', 90); }
        else { Audio.play('power'); puff(p.x, p.y, 18, '#ffffff', 160); rumble(0.1, 0.4, 100);
          if (p.k === 'shield') { P.shield = true; P.regen = 0; UI.toast('Shield ready · absorbs one hit'); } else { P.feather = 12; P.airJumps = baseAirJumps(); UI.toast('Feather · double jump for 12 s'); } }
        return false;
      }
      return true;
    });

    if (this.state === 'play' && P.inv <= 0 && !Arcade.cheatOn('dash', 'god')) {
      outer: for (const o of run.obs) {
        for (const b of OB[o.type].boxes(o)) {
          if (pb[0] < b[0] + b[2] && pb[0] + pb[2] > b[0] && pb[1] < b[1] + b[3] && pb[1] + pb[3] > b[1]) {
            if ((P.charge > 0 || C.id === 'kobi') && o.smashable) { this.smash(o); continue outer; }
            this.hit(o); break outer;
          }
        }
      }
    }
    this.shakeAmt = Math.max(0, this.shakeAmt - sdt * 30);
    UI.hudTick(run);
  },
  smash(o) {
    const run = this.run; run.obs = run.obs.filter(x => x !== o); world.remove(o.mesh);
    Audio.play('smash'); this.shake(6); rumble(0.6, 0.4, 140); puff(o.x + o.w / 2, GROUND - 20, 30, o.pal.obA, 260); run.score += 10;
  },

  updatePlayer(dt, run) {
    readHeld();
    const canAct = this.state === 'play';
    if (Input.jumpPressed) { P.buffer = 0.13; Input.jumpPressed = false; }
    if (Input.abilityPressed) { Input.abilityPressed = false;
      if (canAct && C.id === 'tank' && P.chargeCd <= 0) { P.charge = 1.0; P.chargeCd = 6; Audio.play('charge'); rumble(0.3, 0.2, 200); } }
    P.buffer -= dt; P.inv -= dt; P.jumpT += dt; P.charge = Math.max(0, P.charge - dt); P.chargeCd = Math.max(0, P.chargeCd - dt);
    if (P.feather > 0) { P.feather -= dt; if (P.feather <= 0) { P.feather = 0; P.airJumps = Math.min(P.airJumps, baseAirJumps()); } }
    if (C.id === 'bo' && !P.shield) { P.regen += dt; if (P.regen >= 40) { P.shield = true; P.regen = 0; Audio.play('power'); UI.toast('Thick hide regrew'); } }
    if (P.onGround) P.coyote = 0.09; else P.coyote -= dt;

    if (canAct && P.buffer > 0 && (P.onGround || P.coyote > 0)) {
      P.vy = -JUMP_V; P.onGround = false; P.coyote = 0; P.buffer = 0; P.holdT = 0; P.jumpT = 0; P.squash = 1.22;
      Audio.play(Input.jumpHeld ? 'jump' : 'hop'); puff(P.x + 18, GROUND - 2, 6, run.pal.fxColor, 70);
    } else if (canAct && P.buffer > 0 && !P.onGround && P.airJumps > 0) {
      P.vy = -JUMP_V * 0.9; P.airJumps--; P.buffer = 0; P.holdT = 0; P.jumpT = 0; P.squash = 1.2; Audio.play('dbl'); puff(P.x + 18, P.y - 4, 14, '#ffe17a', 120);
    }
    // Variable jump: holding keeps gravity low for a short window; releasing early cuts the rise.
    let g = GRAV;
    if (!P.onGround && P.vy < 0 && Input.jumpHeld && P.holdT < HOLD_TIME) { g *= HOLD_GRAV; P.holdT += dt; }
    if (!P.onGround && P.vy < -CUT_V && !Input.jumpHeld && P.jumpT >= MIN_HOLD) P.vy = -CUT_V;
    P.gliding = C.id === 'zephyr' && !P.onGround && P.vy > 0 && Input.jumpHeld && canAct;
    if (P.gliding) { g *= 0.18; P.vy = Math.min(P.vy, 110); }
    if (!P.onGround && Input.duckHeld && canAct) g *= 2.8;
    P.vy += g * dt; P.y += P.vy * dt;
    const pit = run.obs.find(o => o.pit && P.x + 22 > o.x + 6 && P.x + 22 < o.x + o.w - 6);
    if (P.y >= GROUND && !pit && P.y < GROUND + 18) {
      if (!P.onGround) { P.squash = 0.8; Audio.play('land'); puff(P.x + 20, GROUND - 2, 6, run.pal.fxColor, 60); }
      P.y = GROUND; P.vy = 0; P.onGround = true; P.airJumps = baseAirJumps();
    } else if (P.y > GROUND) P.onGround = false;
    if (P.y > GROUND + 30 && canAct) { if (Arcade.cheatOn('dash', 'god')) { P.y = GROUND + 20; P.vy = -JUMP_V * 1.1; P.onGround = false; } else { P.fallDeath = true; this.die(pit || { type: 'pit' }); } }
    P.duck = canAct && Input.duckHeld && P.onGround;
    P.squash = lerp(P.squash, 1, Math.min(1, dt * 12));
    P.anim += dt * (run.speed / 500);
    if (P.onGround && Math.random() < (P.charge > 0 ? 1 : 0.3)) puff(P.x + 6, GROUND - 1, P.charge > 0 ? 2 : 1, run.pal.fxColor, 50);
  },

  hit(o) {
    if (P.shield) { P.shield = false; P.regen = 0; P.inv = 1.2; Audio.play('shield'); this.shake(6); rumble(0.4, 0.4, 150); puff(P.x + 22, P.y - 26, 26, '#7ee0ff', 200); return; }
    this.die(o);
  },
  die(o) {
    if (this.state !== 'play') return;
    const why = { cactus: 'Spiked by a cactus', rock: 'Tripped on a rock', ptero: 'Clipped by a pterosaur', boulder: 'Flattened by a boulder', stalactite: 'Bonked by a stalactite',
      spikes: 'Landed on spikes', pit: 'Fell into a chasm', geyser: 'Caught by an eruption', meteor: 'Meteor strike', drone: 'Zapped by a drone', laser: 'Cut by a laser gate' };
    this.run.deathWhy = why[o.type] || 'Ouch';
    this.state = 'dead'; this.deadT = 0; P.dead = true; if (!P.fallDeath) P.vy = -420;
    Audio.play('die'); this.shake(10); rumble(1, 0.8, 380); puff(P.x + 22, P.y - 26, 30, C.pal.body, 220);
    persist();
  },
  revive() {
    const cost = this.continueCost(); if (save.embers < cost) { Audio.play('deny'); return; }
    save.embers -= cost; this.run.continues++; persist();
    const run = this.run;
    run.obs = run.obs.filter(o => { const keep = o.x > P.x + 460 || o.x + o.w < P.x - 80; if (!keep) world.remove(o.mesh); return keep; });
    run.gap = Math.max(run.gap, 200);
    Object.assign(P, { dead: false, fallDeath: false, y: GROUND, vy: 0, onGround: true, inv: 2.5, deadRot: 0, buffer: 0 });
    this.state = 'play'; UI.show(null); UI.hud(true); Audio.play('revive'); puff(P.x + 22, GROUND - 30, 40, '#ffc24a', 200);
    UI.banner('Continue', `${2.5}s safe`); document.activeElement?.blur?.();
    $('touch').classList.toggle('on', Input.mode === 'touch');
  },
  showOver() {
    const r = this.run; this.state = 'over';
    let note = '';
    if (r.mode === 'endless') {
      const best = save.bestEndless; if (r.dist > best) { save.bestEndless = Math.floor(r.dist); note = 'New endless record.'; } else note = `Best: ${best} m. ${Math.max(0, Math.ceil(best - r.dist))} m short.`;
      save.bestEndlessScore = Math.max(save.bestEndlessScore, r.score);
    } else {
      note = `${Math.max(0, Math.ceil(r.pal.goal - r.dist))} m from the exit portal.`;
      save.bestLevel[r.level] = Math.max(save.bestLevel[r.level], Math.floor(r.dist));
    }
    persist(); syncBest();
    const cost = this.continueCost(), can = save.embers >= cost;
    $('contBtn').disabled = !can; $('contCost').textContent = can ? `${cost} embers` : `${cost} embers · need ${cost - save.embers} more`;
    $('overWhy').textContent = r.deathWhy; $('overTitle').textContent = r.mode === 'endless' ? 'Run over' : r.pal.name;
    $('o-dist').textContent = Math.floor(r.dist) + ' m'; $('o-shards').textContent = r.shards; $('o-score').textContent = r.score; $('o-wallet').textContent = save.embers; $('overNote').textContent = note;
    UI.hud(false); $('touch').classList.remove('on'); UI.show('s-over');
  },
  showClear() {
    const r = this.run; this.state = 'clear';
    const pct = r.shardsTotal ? r.shards / r.shardsTotal : 1; const stars = 1 + (pct >= 0.6 ? 1 : 0) + (pct >= 0.9 ? 1 : 0);
    save.stars[r.level] = Math.max(save.stars[r.level], stars); save.bestLevel[r.level] = r.pal.goal;
    if (r.level + 2 > save.unlocked) save.unlocked = Math.min(BIOMES.length, r.level + 2); persist();
    $('clearEy').textContent = `${r.pal.sub} cleared`; $('clearTitle').textContent = r.pal.name;
    $('clearStars').innerHTML = [0, 1, 2].map(i => `<span class="${i < stars ? '' : 'off'}">★</span>`).join('');
    $('c-shards').textContent = `${r.shards}/${r.shardsTotal}`; $('c-time').textContent = r.time.toFixed(1) + ' s'; $('c-score').textContent = r.score; $('c-wallet').textContent = save.embers;
    const last = r.level === BIOMES.length - 1;
    $('clearNote').textContent = last ? 'You outran the end of the world. Endless mode cycles all five worlds.' : stars < 3 ? `Collect ${stars < 2 ? '60' : '90'}% of embers for the next star.` : 'Perfect run.';
    $('nextBtn').hidden = last;
    UI.hud(false); $('touch').classList.remove('on'); UI.show('s-clear');
  },

  updateMenu(dt) {
    this.menuBiomeT += dt;
    const move = 3.2 * dt; this.scroll = (this.scroll || 0) + move * U;
    if (this.menuBiomeT > 12 && UI.current === 's-title') { this.menuBiomeT = 0; this.menuBiome = (this.menuBiome + 1) % BIOMES.length; setBiomeVisual(this.menuBiome); Audio.setBiome(this.menuBiome); }
    scrollScenery(move);
    P.anim += dt * 0.65; P.onGround = true; P.y = GROUND; P.dead = false; P.duck = false; P.fallDeath = false; P.squash = 1; P.deadRot = 0; P.charge = 0; P.gliding = false; P.inv = 0;
    if (Math.random() < 0.3) puff(P.x + 6, GROUND - 1, 1, BIOMES[this.menuBiome].fxColor, 60);
  },

  /* ---------------- 3D sync & render ---------------- */
  render(dt) {
    applyAtmo(dt);
    const run = this.run, menu = this.state === 'menu' || !run;
    const pal = menu ? BIOMES[this.menuBiome] : run.pal;
    // camera with shake and a slight lean toward the action
    const sx = this.shakeAmt ? rand(-1, 1) * this.shakeAmt / U : 0, sy = this.shakeAmt ? rand(-1, 1) * this.shakeAmt / U : 0;
    camera.position.set(CAM.x + sx, CAM.y + 1.7 + sy, CAM.dist);
    camera.lookAt(CAM.x + sx * 0.5, CAM.y + sy * 0.5, 0);
    skyRig.position.set(CAM.x, 0, -300); sunDisc.position.set(CAM.vw * 3.5, 60, 0); sunGlow.position.copy(sunDisc.position);
    stars.position.set(-(this.scroll || 0) / U * 0.02 % 300, 0, -20);
    sun.position.set(CAM.x - 6, 14, 10); sun.target.position.set(CAM.x, 0, 0);
    const sc = sun.shadow.camera, hw = CAM.vw / 2 + 4; if (sc.right !== hw) { sc.left = -hw; sc.right = hw; sc.top = 9; sc.bottom = -6; sc.near = 1; sc.far = 50; sc.updateProjectionMatrix(); }

    // track tiles (hide those over pits)
    const scrollU = (this.scroll || 0) / U, left = CAM.x - CAM.vw / 2 - 8, right = CAM.x + CAM.vw / 2 + 8;
    const pits = menu ? [] : run.obs.filter(o => o.pit).map(o => [wx(o.x), wx(o.x + o.w)]).sort((a, b) => a[0] - b[0]);
    const solid = []; let cur = left;
    for (const [a, b] of pits) { if (b < cur) continue; if (a > cur) solid.push([cur, Math.min(a, right)]); cur = Math.max(cur, b); }
    if (cur < right) solid.push([cur, right]);
    segs.forEach((sg, i) => { const s = solid[i]; sg.body.visible = sg.top.visible = sg.edge.visible = !!s; if (!s) return;
      const w = s[1] - s[0], cx = (s[0] + s[1]) / 2;
      sg.body.position.set(cx, -2.02, TRACK_ZC); sg.body.scale.set(w, 4, TRACK_D);
      sg.top.position.set(cx, -0.02, TRACK_ZC); sg.top.scale.set(w, 0.06, TRACK_D);
      sg.edge.position.set(cx, -0.03, TRACK_Z1 + 0.01); sg.edge.scale.set(w, 0.08, 0.04); });
    const span = CAM.vw + 16;
    for (let i = 0; i < NPEB; i++) { const d = pebbleData[i]; let x = d.x - scrollU; x = ((x - left) % span + span) % span + left;
      const hidden = pits.some(([a, b]) => x > a - 0.1 && x < b + 0.1);
      _v.set(x, 0.06, d.z); _s.setScalar(hidden ? 0 : d.s); _m4.compose(_v, _q.setFromEuler(_e.set(i, i * 2, 0)), _s); pebbles.setMatrixAt(i, _m4); }
    pebbles.instanceMatrix.needsUpdate = true;
    grid.position.x = CAM.x - (scrollU % 2);

    // obstacles & pickups
    if (!menu) {
      for (const o of run.obs) { o.mesh.position.x = wx(o.x); if (OB[o.type].sync) OB[o.type].sync(o); }
      for (const p of run.picks) { p.mesh.position.set(wx(p.x), wy(p.y), 0); if (p._gem) p._gem.rotation.y = this.time * 3 + p.t; p.mesh.position.y += Math.sin(p.t * 4) * 0.04; }
      if (run.mode === 'level') { const x = wx(P.x + 22 + (run.goalPx - run.px)); portal.visible = x < CAM.x + CAM.vw; portal.position.set(x, 1.6, 0);
        const c = run.pal.accent; portalRing.material.color.set(c); portalRing.material.emissive.set(c); portalGlow.material.color.set(c);
        portalRing.rotation.y = this.time * 1.5; portalRing2.rotation.y = -this.time * 2; }
      else portal.visible = false;
    } else portal.visible = false;

    // player
    const inChars = UI.current === 's-chars';
    const id = inChars && this.preview ? this.preview : (menu ? save.char : C.id); setRig(id);
    const px = inChars ? W * 0.24 : P.x;
    const scale = inChars ? 1.6 : 1;
    playerRoot.position.set(wx(px + 22), wy(P.y), inChars ? 1.0 : 0);
    playerRoot.scale.setScalar(scale);
    playerRoot.rotation.set(0, 0, 0); this._inChars = inChars; this._menu = menu;
    playerRoot.visible = !(P.inv > 0 && P.inv < 2.6 && Math.floor(P.inv * 14) % 2 && !P.dead);
    this.animateRig(dt);
    shieldMesh.visible = P.shield && !menu; shieldMesh.position.set(0.05, P.duck ? 0.4 : 0.66, 0); shieldMesh.scale.set(P.duck ? 0.85 : 0.72, P.duck ? 0.5 : 0.75, 0.6);
    shieldMesh.material.opacity = 0.18 + 0.06 * Math.sin(this.time * 6);
    Rig.aura.material.opacity = P.charge > 0 ? 0.6 + 0.3 * Math.sin(this.time * 30) : 0;

    // particles
    const pdt = this.state === 'paused' || this.state === 'over' || this.state === 'clear' ? 0 : dt;
    const moveU = menu ? 3.2 * pdt : ((this.state === 'play' || this.state === 'clearing') ? run.speed / U * pdt : 0);
    let n = 0;
    parts = parts.filter(p => (p.t += pdt) < p.life);
    for (const p of parts) { p.vy -= 7 * pdt; p.x += p.vx * pdt - moveU; p.y += p.vy * pdt; p.z += p.vz * pdt;
      const k = 1 - p.t / p.life; _v.set(p.x, p.y, p.z); _s.setScalar(p.s * k); _m4.compose(_v, _q.setFromEuler(_e.set(p.rot, p.rot + p.t * 4, 0)), _s);
      partMesh.setMatrixAt(n, _m4); partMesh.setColorAt(n, p.c); n++; }
    partMesh.count = n; partMesh.instanceMatrix.needsUpdate = true; if (partMesh.instanceColor) partMesh.instanceColor.needsUpdate = true;

    // weather
    const fx = BIOMES[Atmo.to].fx, pos = wGeo.attributes.position.array, L = CAM.x - CAM.vw / 2 - 4, Wd = CAM.vw + 8;
    for (let i = 0; i < NW; i++) { const f = wData[i];
      if (fx === 'snow') { f.y -= (0.8 + f.v) * pdt; f.x -= moveU * 0.5 + Math.sin(this.time + f.ph) * 0.3 * pdt; }
      else if (fx === 'ember') { f.y += (0.5 + f.v) * pdt; f.x -= moveU * 0.4; }
      else if (fx === 'motes') { f.y += 0.25 * f.v * pdt; f.x -= moveU * 0.3; }
      else { f.x -= moveU * (1 + f.v) + 1.2 * pdt; f.y += Math.sin(this.time * 2 + f.ph) * 0.1 * pdt; }
      if (f.y < -0.5) f.y = 9; if (f.y > 9) f.y = -0.5; f.x = ((f.x - L) % Wd + Wd) % Wd + L;
      pos[i * 3] = f.x; pos[i * 3 + 1] = f.y; pos[i * 3 + 2] = f.z; }
    wGeo.attributes.position.needsUpdate = true;
    weather.visible = Quality.level === 'low'; FXD.off += moveU; fxFollow.position.x = CAM.x; const TT = FXD.terr[Atmo.to]; if (TT) { TT.group.position.x = CAM.x; TT.set(FXD.off * 0.6); }

    FX.render(renderer, scene, camera, dashFx);
  },
  animateRig(dt) {
    if (!Rig) return;
    const still = this.state === 'paused' || this.state === 'over';
    if (this._inChars) { // showroom: idle, turning slowly to show the model, glancing at the camera
      FossilChars.animate(Rig, { dt, mode: 'idle', onGround: true, yaw: -0.55 + Math.sin(this.time * 0.6) * 0.5 }); return; }
    FossilChars.animate(Rig, { dt: still ? 0 : dt, onGround: P.onGround, dead: P.dead && !P.fallDeath, duck: P.duck, vy: -P.vy / 100, gliding: P.gliding, charge: P.charge > 0,
      speed: this._menu ? 0.9 : Math.min(1.5, 0.85 + (this.run ? this.run.speed / 900 : 0.3)) });
  },
};

/* ============================================================
   UI — screens, focus navigation for keyboard + gamepad
   ============================================================ */
const UI = {
  stack: ['s-title'], current: 's-title', lastFocus: {},
  show(id) {
    document.querySelectorAll('.screen').forEach(s => s.hidden = s.id !== id);
    this.current = id;
    if (id) { const s = $(id); const first = s.querySelector('button.primary:not([hidden]):not(:disabled)') || this.items()[0];
      const rem = this.lastFocus[id]; (rem && !rem.disabled && !rem.hidden && s.contains(rem) ? rem : first)?.focus({ preventScroll: true }); }
  },
  go(id) { this.stack.push(id); this.show(id); },
  items() { if (!this.current) return []; return [...$(this.current).querySelectorAll('button:not(:disabled)')].filter(b => !b.hidden && b.offsetParent !== null); },
  nav(dir) {
    const items = this.items(); if (!items.length) return;
    const cur = document.activeElement; if (!items.includes(cur)) { items[0].focus(); return; }
    const a = cur.getBoundingClientRect(), ac = [a.left + a.width / 2, a.top + a.height / 2];
    let best = null, bestScore = Infinity;
    for (const el of items) { if (el === cur) continue;
      const r = el.getBoundingClientRect(), c = [r.left + r.width / 2, r.top + r.height / 2];
      const dx = c[0] - ac[0], dy = c[1] - ac[1];
      const ok = dir === 'up' ? dy < -4 : dir === 'down' ? dy > 4 : dir === 'left' ? dx < -4 : dx > 4; if (!ok) continue;
      const vert = dir === 'up' || dir === 'down', main = vert ? Math.abs(dy) : Math.abs(dx), cross = vert ? Math.abs(dx) : Math.abs(dy);
      const s = main + cross * 2.2; if (s < bestScore) { bestScore = s; best = el; } }
    if (!best) best = items[(items.indexOf(cur) + (dir === 'down' || dir === 'right' ? 1 : -1) + items.length) % items.length];
    if (best) { best.focus({ preventScroll: false }); this.lastFocus[this.current] = best; Audio.play('move'); }
  },
  activate() { const el = document.activeElement; if (el && this.items().includes(el)) el.click(); else this.items()[0]?.focus(); },
  back() {
    Audio.play('back');
    if (Game.state === 'paused' && this.current === 's-pause') return Game.resume();
    if (Game.state === 'paused' && this.current === 's-settings') return this.show('s-pause');
    if (this.current === 's-over' || this.current === 's-clear') return this.toMenu();
    if (this.stack.length > 1) { this.stack.pop(); this.show(this.stack[this.stack.length - 1]); if (this.current === 's-title') { this.refreshTitle(); Atmo._k = null; } }
    else if (this.current === 's-title') Arcade.toHub();
  },
  toMenu() {
    if (Game.run) { for (const o of Game.run.obs) world.remove(o.mesh); for (const p of Game.run.picks) world.remove(p.mesh); }
    Game.state = 'menu'; Game.run = null; parts = []; resetPlayer(); this.hud(false); $('touch').classList.remove('on');
    this.stack = ['s-title']; this.refreshTitle(); this.show('s-title'); Audio.setBiome(Game.menuBiome); setBiomeVisual(Game.menuBiome, true); persist();
  },
  hud(on) { $('hud').classList.toggle('on', on); },
  hudTick(run) {
    $('dist').textContent = Math.floor(run.dist); $('score').textContent = run.score; $('embers').textContent = run.shards;
    $('best').textContent = run.mode === 'endless' ? save.bestEndless : save.bestLevel[run.level];
    $('lvlName').textContent = run.mode === 'endless' ? `Endless · ${run.pal.name}` : `${run.pal.sub} · ${run.pal.name}`;
    $('prog').style.width = (run.mode === 'level' ? clamp(run.px / run.goalPx, 0, 1) * 100 : (run.dist % 700) / 7) + '%';
    const pw = [];
    pw.push(`<div class="chip pw" style="color:${C.pal.body}"><span class="dot"></span>${C.name.toUpperCase()}${C.id === 'tank' ? (P.charge > 0 ? ' · CHARGING' : P.chargeCd > 0 ? ' · ' + Math.ceil(P.chargeCd) + 's' : ' · READY') : ''}</div>`);
    if (P.shield) pw.push('<div class="chip pw" style="color:#7ee0ff"><span class="dot"></span>SHIELD</div>');
    else if (C.id === 'bo') pw.push(`<div class="chip pw" style="color:#7ee0ff;opacity:.6"><span class="dot"></span>HIDE ${Math.ceil(40 - P.regen)}s</div>`);
    if (P.feather > 0) pw.push(`<div class="chip pw" style="color:#ffe17a"><span class="dot"></span>DOUBLE JUMP ${Math.ceil(P.feather)}s</div>`);
    const h = pw.join(''); if ($('powers')._h !== h) { $('powers').innerHTML = h; $('powers')._h = h; }
    const ab = $('abilityBtn'); if (!ab.hidden) { const dis = P.chargeCd > 0; if (ab.disabled !== dis) ab.disabled = dis; }
  },
  banner(ey, t) { $('bannerEy').textContent = ey; $('bannerT').textContent = t; $('banner').classList.add('on'); clearTimeout(this._bt); this._bt = setTimeout(() => $('banner').classList.remove('on'), 1800); },
  toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(this._tt); this._tt = setTimeout(() => t.classList.remove('on'), 2200); },
  prompts() {
    const m = Input.mode;
    $('titlePrompt').innerHTML = m === 'pad' ? 'Controller ready · <kbd>A</kbd> select · <kbd>B</kbd> back' : m === 'touch' ? 'Tap a mode to start' : '<kbd>↑</kbd><kbd>↓</kbd> choose · <kbd>Enter</kbd> select · plug in a controller any time';
  },
  refreshTitle() {
    $('campMeta').textContent = `${save.stars.reduce((a, b) => a + b, 0)}/15 ★`; $('endMeta').textContent = `Best ${save.bestEndless} m`;
    $('charMeta').textContent = charById(save.char).name; $('titleWallet').textContent = `${save.embers} embers`;
  },
  buildLevels() {
    const g = $('levelGrid'); g.innerHTML = '';
    BIOMES.forEach((b, i) => {
      const locked = i + 1 > save.unlocked, st = save.stars[i];
      const el = document.createElement('button'); el.className = 'lvl'; el.disabled = locked;
      el.innerHTML = `<div class="sw" style="background:linear-gradient(180deg, ${b.sky[0]}, ${b.sky[1]})">
        <svg viewBox="0 0 160 64" preserveAspectRatio="none" width="100%" height="64" style="position:absolute;inset:0"><circle cx="118" cy="22" r="9" fill="${b.sun}"/><path d="${({ canyon: 'M0 50 L20 50 L24 30 L60 30 L64 50 L90 50 L94 24 L130 24 L134 50 L160 50 V64 H0Z', neon: 'M0 52 H10 V30 H24 V52 H30 V22 H44 V52 H60 V36 H78 V52 H92 V18 H104 V52 H120 V34 H140 V52 H160 V64 H0Z', glacier: 'M0 52 L22 26 L40 46 L64 16 L88 48 L110 28 L134 50 L160 34 V64 H0Z', caldera: 'M0 54 L50 52 L70 22 L82 22 L104 52 L160 54 V64 H0Z' })[b.id] || 'M0 46 Q40 34 80 46 T160 44 V64 H0Z'}" fill="${b.mid}"/><rect x="0" y="56" width="160" height="8" fill="${b.ground}"/></svg></div>
        <div class="meta"><span class="n">${b.sub} · ${b.goal} m</span><span class="t">${b.name}</span><span class="s">${locked ? 'LOCKED' : '★'.repeat(st) + '<span style="opacity:.25">' + '★'.repeat(3 - st) + '</span>'}</span></div>`;
      el.addEventListener('click', () => { Audio.play('ok'); Game.newRun('level', i); });
      g.appendChild(el);
    });
    $('starTotal').textContent = `${save.stars.reduce((a, b) => a + b, 0)} of 15 stars`;
  },
  buildChars() {
    const g = $('charGrid'); g.innerHTML = '';
    CHARS.forEach(c => {
      const own = save.owned.includes(c.id), sel = save.char === c.id;
      const el = document.createElement('button'); el.className = 'char' + (sel ? ' sel' : ''); el.dataset.id = c.id;
      el.innerHTML = `<div class="chipline" style="background:linear-gradient(90deg, ${c.pal.body}, ${c.pal.accent})"></div><div class="meta"><span class="t">${c.name}</span><span class="n">${c.ability}</span>
        <span class="s ${sel ? 'on' : own ? 'own' : 'price'}">${sel ? 'SELECTED' : own ? 'OWNED' : '◆ ' + c.price}</span></div>`;
      el.addEventListener('focus', () => this.previewChar(c.id));
      el.addEventListener('mouseenter', () => this.previewChar(c.id));
      el.addEventListener('click', () => this.chooseChar(c, el));
      g.appendChild(el);
    });
    $('charWallet').textContent = `${save.embers} embers`;
    this.previewChar(save.char);
  },
  previewChar(id) {
    Game.preview = id; const c = charById(id); const own = save.owned.includes(id);
    $('charInfo').innerHTML = `<span class="ab">${c.kind} · ${c.ability}</span><p>${c.desc}</p><span class="prompt">${save.char === id ? 'Selected' : own ? 'Owned · select to play as ' + c.name : save.embers >= c.price ? 'Unlock for ' + c.price + ' embers' : 'Needs ' + c.price + ' embers · you have ' + save.embers}</span>`;
    document.documentElement.style.setProperty('--accent', c.pal.accent === '#f6e7c8' ? c.pal.body : c.pal.accent);
  },
  chooseChar(c, el) {
    if (save.owned.includes(c.id)) { save.char = c.id; Audio.play('ok'); persist(); }
    else if (save.embers >= c.price) {
      if (el.dataset.armed) { save.embers -= c.price; save.owned.push(c.id); save.char = c.id; Audio.play('buy'); persist(); UI.toast(`${c.name} unlocked`); }
      else { el.dataset.armed = '1'; el.querySelector('.s').textContent = 'PRESS AGAIN TO BUY'; Audio.play('move'); setTimeout(() => { if (el.isConnected) { delete el.dataset.armed; el.querySelector('.s').textContent = '◆ ' + c.price; } }, 3000); return; }
    } else { Audio.play('deny'); UI.toast(`Need ${c.price - save.embers} more embers for ${c.name}`); return; }
    const focusId = c.id; this.buildChars(); $('charGrid').querySelector(`[data-id="${focusId}"]`)?.focus();
  },
  refreshSettings() {
    const s = save.settings, on = v => v ? 'ON' : 'OFF';
    $('v-music').textContent = on(s.music); $('v-sfx').textContent = on(s.sfx); $('v-shake').textContent = on(s.shake); $('v-rumble').textContent = on(s.rumble);
    $('v-full').textContent = on(!!document.fullscreenElement); $('v-quality').textContent = { high: 'HIGH', balanced: 'BALANCED', low: 'LOW' }[s.quality];
  },
};

document.addEventListener('click', e => {
  if (!ACTIVE) return;
  const b = e.target.closest('#dash [data-act]'); if (!b) return; Audio.init();
  const act = b.dataset.act; if (act !== 'back' && act !== 'continue') Audio.play('ok');
  switch (act) {
    case 'campaign': UI.buildLevels(); UI.go('s-levels'); break;
    case 'endless': Game.newRun('endless'); break;
    case 'chars': UI.go('s-chars'); UI.buildChars(); $('charGrid').querySelector(`[data-id="${save.char}"]`)?.focus(); break;
    case 'help': UI.go('s-help'); break;
    case 'settings': UI.refreshSettings(); if (Game.state === 'paused') UI.show('s-settings'); else UI.go('s-settings'); break;
    case 'back': UI.back(); break;
    case 't-music': save.settings.music = !save.settings.music; Audio.apply(); persist(); UI.refreshSettings(); break;
    case 't-sfx': save.settings.sfx = !save.settings.sfx; Audio.apply(); persist(); UI.refreshSettings(); break;
    case 't-shake': save.settings.shake = !save.settings.shake; persist(); UI.refreshSettings(); break;
    case 't-rumble': save.settings.rumble = !save.settings.rumble; persist(); UI.refreshSettings(); if (save.settings.rumble) rumble(0.5, 0.5, 150); break;
    case 't-quality': save.settings.quality = { high: 'balanced', balanced: 'low', low: 'high' }[save.settings.quality]; persist(); applyQuality(); resize(); UI.refreshSettings(); break;
    case 't-full': toggleFullscreen(); break;
    case 'reset':
      if (b.dataset.armed) { Object.assign(save, { unlocked: 1, stars: [0, 0, 0, 0, 0], bestLevel: [0, 0, 0, 0, 0], bestEndless: 0, bestEndlessScore: 0, embers: 0, owned: ['pip'], char: 'pip' }); persist(); $('resetHint').textContent = 'Progress cleared'; delete b.dataset.armed; UI.refreshTitle(); }
      else { b.dataset.armed = '1'; $('resetHint').textContent = 'Press again to confirm'; setTimeout(() => { delete b.dataset.armed; $('resetHint').textContent = ''; }, 3000); }
      break;
    case 'resume': Game.resume(); break;
    case 'restart': Game.restart(); break;
    case 'continue': Game.revive(); break;
    case 'menu': UI.toMenu(); break;
    case 'next': Game.newRun('level', Math.min(BIOMES.length - 1, Game.run.level + 1)); break;
    case 'arcade': Arcade.toHub(); break;
    case 'cheats': openCheats(); break;
  }
});
$('pauseBtn').addEventListener('pointerdown', e => { e.stopPropagation(); Game.pause(); });
let secretTaps = [];
$('lvlName').addEventListener('pointerdown', e => { e.stopPropagation(); const now = performance.now(); secretTaps = secretTaps.filter(t => now - t < 2000); secretTaps.push(now); if (secretTaps.length >= 5) { secretTaps = []; openCheats(); } });
document.addEventListener('focusin', e => { if (UI.current && $(UI.current).contains(e.target)) UI.lastFocus[UI.current] = e.target; });
document.addEventListener('fullscreenchange', () => UI.refreshSettings());

/* ---------- sizing & quality ---------- */
function applyQuality() {
  const q = save.settings.quality;
  renderer.shadowMap.enabled = q !== 'low'; sun.castShadow = q !== 'low';
  const ms = q === 'high' ? 2048 : 1024; if (sun.shadow.mapSize.x !== ms) { sun.shadow.mapSize.set(ms, ms); sun.shadow.map?.dispose(); sun.shadow.map = null; }
  scene.traverse(m => { if (m.material) m.material.needsUpdate = true; });
}
function resize() {
  const cw = innerWidth, ch = innerHeight, q = save.settings.quality;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, q === 'high' ? 2 : q === 'balanced' ? 1.5 : 1));
  renderer.setSize(cw, ch, false);
  const aspect = cw / ch; let vh = 9; W = vh * aspect * U; if (W < 420) { W = 420; vh = W / U / aspect; }
  camera.aspect = aspect; camera.fov = 36; camera.updateProjectionMatrix();
  CAM.tan = Math.tan(THREE.MathUtils.degToRad(18)); CAM.dist = (vh / 2) / CAM.tan; CAM.aspect = aspect;
  CAM.vh = vh; CAM.vw = W / U; CAM.x = CAM.vw / 2; CAM.y = -1.6 + vh / 2;
}
addEventListener('resize', resize); resize(); applyQuality();

/* ---------- main loop ---------- */
let last = performance.now();
function frame(now) {
  if (!ACTIVE) { last = now; requestAnimationFrame(frame); return; }
  const dt = Math.min(0.033, (now - last) / 1000) * (Arcade.cheatOn('dash', 'slow') ? 0.5 : 1); last = now;
  pollPad(dt);
  if (!Arcade.overlayOpen()) Game.update(dt);
  Game.render(dt);
  requestAnimationFrame(frame);
}
resetPlayer(); setRig(save.char); setBiomeVisual(0, true);
UI.prompts(); UI.refreshTitle(); UI.show('s-title');
requestAnimationFrame(frame);


function syncBest() { const b = Math.max(save.bestEndless || 0, ...(save.bestLevel || [0])); if ((Arcade.save.best.dash || 0) < b) { Arcade.save.best.dash = b; Arcade.persist(); } }
function openCheats() {
  if (Game.state === 'play') Game.pause();
  const back = UI.current; UI.show(null);
  Arcade.openCheats('dash', () => { if (!ACTIVE) return; UI.show(Game.state === 'paused' ? 's-pause' : (back || 's-title')); if (Game.state === 'menu') UI.refreshTitle(); });
}
function cheat(id) {
  if (id === 'embers') { save.embers += 500; persist(); UI.refreshTitle(); }
  if (id === 'unlock') { save.unlocked = BIOMES.length; save.owned = CHARS.map(c => c.id); persist(); UI.refreshTitle(); }
  if (id === 'skip' && Game.run && Game.run.mode === 'level') { Game.run.px = Game.run.goalPx; if (Game.state === 'paused') Game.state = 'play'; }
}
return {
  start() { ACTIVE = true; $('dash').hidden = false; resize(); Audio.init(); Audio.setBiome(Game.menuBiome, true); UI.toMenu(); },
  stop() { syncBest(); if (Game.run) UI.toMenu(); ACTIVE = false; $('dash').hidden = true; },
  back() { if (Game.state === 'play') Game.pause(); else UI.back(); },
  pause() { if (Game.state === 'play') Game.pause(); },
  cheat,
  reload() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s) Object.assign(save, s); } catch (e) {} if (Game.state === 'menu') UI.refreshTitle(); },
};
})();

Arcade.register({
  id: 'dash', name: 'Fossil Dash', genre: 'Endless runner · 2.5D', color: '#ff8a5c', external: true,
  start: () => Dash.start(), stop: () => Dash.stop(), back: () => Dash.back(), pause: () => Dash.pause(), cheat: id => Dash.cheat(id),
  cheats: [
    { id: 'god', label: 'God mode', desc: 'Obstacles and chasms cannot hurt you.' },
    { id: 'skip', label: 'Finish this world', desc: 'Jumps to the exit portal in Campaign.', action: true },
    { id: 'embers', label: '+500 embers', desc: 'Adds embers for continues and runners.', action: true },
    { id: 'unlock', label: 'Unlock everything', desc: 'Opens all five worlds and all seven runners.', action: true },
  ],
  thumb(c, w, h, t) {
    D.sky(c, w, h, '#3a2358', '#f39a68', 0, h * 0.75);
    c.fillStyle = '#ffd58a'; c.beginPath(); c.arc(w * 0.74, h * 0.42, 26, 0, 7); c.fill();
    c.fillStyle = '#b8606f'; c.beginPath(); c.moveTo(0, h * 0.72); for (let x = 0; x <= w; x += 20) c.lineTo(x, h * 0.64 + Math.sin((x + t * 40) / 50) * 8); c.lineTo(w, h); c.lineTo(0, h); c.fill();
    c.fillStyle = '#e7a46c'; c.fillRect(0, h * 0.8, w, h * 0.2);
    const cx = ((w + 40) - (t * 120) % (w + 80)); c.fillStyle = '#3f9a6e'; D.rr(c, cx, h * 0.8 - 40, 14, 42, 7); c.fill(); D.rr(c, cx - 9, h * 0.8 - 28, 10, 6, 3); c.fill();
    Sprites.draw(c, 'pip', 70, h * 0.8, 64, { mode: 'run' });
  },
});
