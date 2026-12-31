/* ============================================================
   FOSSIL ARCADE CORE
   Hub, shared input (keyboard, gamepad, touch), audio, HUD, pause, cheats, game lifecycle.
   Games register with Arcade.register({ id, name, ..., create(api) }) and get an `api` object.
   ============================================================ */
const Arcade = (() => {
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const games = [], byId = {};

  /* ---------- save (best-effort localStorage) ---------- */
  const SAVE_KEY = 'fossilarcade.v1';
  const save = { best: {}, data: {}, cheats: {}, settings: { sfx: true, music: true, rumble: true } };
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s) { Object.assign(save, s); save.settings = Object.assign({ sfx: true, music: true, rumble: true }, s.settings || {}); } } catch (e) {}
  const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} if (typeof Cloud !== 'undefined') Cloud.touch(); };

  /* ---------- audio ---------- */
  const Sound = {
    ac: null, step: 0, nextT: 0, pat: null,
    init() {
      if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      this.ac = new AC(); const ac = this.ac;
      this.out = ac.createGain(); this.out.gain.value = 0.7; this.out.connect(ac.destination);
      this.sfx = ac.createGain(); this.sfx.connect(this.out); this.mus = ac.createGain(); this.mus.connect(this.out); this.apply();
      const len = ac.sampleRate * 0.6; this.nb = ac.createBuffer(1, len, ac.sampleRate); const d = this.nb.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      setInterval(() => this.schedule(), 25);
    },
    apply() { if (!this.ac) return; this.sfx.gain.value = save.settings.sfx ? 0.75 : 0; this.mus.gain.value = save.settings.music ? 0.28 : 0; },
    tone(f, dur, type = 'square', vol = 0.2, slide = 0, when = 0, dest) {
      if (!this.ac) return; const t = this.ac.currentTime + when, o = this.ac.createOscillator(), g = this.ac.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(dest || this.sfx); o.start(t); o.stop(t + dur + 0.02);
    },
    noise(dur, vol = 0.3, freq = 1500, when = 0, dest) {
      if (!this.ac) return; const t = this.ac.currentTime + when, s = this.ac.createBufferSource(); s.buffer = this.nb;
      const f = this.ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(60, t + dur);
      const g = this.ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(dest || this.sfx); s.start(t); s.stop(t + dur);
    },
    play(n) {
      const T = (...a) => this.tone(...a), N = (...a) => this.noise(...a);
      switch (n) {
        case 'move': T(880, 0.04, 'square', 0.05); break;
        case 'select': T(660, 0.07, 'square', 0.08); T(990, 0.09, 'square', 0.08, 0, 0.05); break;
        case 'back': T(440, 0.08, 'square', 0.07, -120); break;
        case 'jump': T(320, 0.15, 'square', 0.1, 360); break;
        case 'flap': T(500, 0.08, 'triangle', 0.14, 300); N(0.05, 0.08, 3000); break;
        case 'coin': T(1320, 0.06, 'square', 0.08); T(1760, 0.12, 'square', 0.08, 0, 0.05); break;
        case 'eat': T(660, 0.05, 'square', 0.1); T(990, 0.06, 'square', 0.08, 0, 0.04); break;
        case 'hit': N(0.12, 0.25, 2500); T(200, 0.12, 'square', 0.1, -80); break;
        case 'die': N(0.45, 0.4, 2200); T(240, 0.5, 'sawtooth', 0.16, -190); break;
        case 'power': [523, 659, 784, 1046].forEach((f, i) => T(f, 0.1, 'triangle', 0.14, 0, i * 0.055)); break;
        case 'win': [523, 659, 784, 1046, 1318].forEach((f, i) => T(f, 0.2, 'square', 0.09, 0, i * 0.09)); break;
        case 'lose': [392, 330, 262, 196].forEach((f, i) => T(f, 0.22, 'triangle', 0.14, 0, i * 0.12)); break;
        case 'bounce': T(220, 0.08, 'sine', 0.2, 180); break;
        case 'bumper': T(700, 0.08, 'square', 0.1, -300); N(0.05, 0.1, 5000); break;
        case 'flipper': N(0.05, 0.15, 900); T(120, 0.05, 'square', 0.06); break;
        case 'launch': N(0.3, 0.25, 1200); T(150, 0.3, 'sawtooth', 0.08, 400); break;
        case 'line': T(784, 0.08, 'square', 0.1); T(1046, 0.14, 'square', 0.1, 0, 0.07); break;
        case 'tetra': [784, 988, 1175, 1568].forEach((f, i) => T(f, 0.12, 'square', 0.1, 0, i * 0.06)); break;
        case 'rotate': T(1200, 0.03, 'square', 0.04); break;
        case 'tick': T(600, 0.025, 'square', 0.04); break;
        case 'drop': N(0.08, 0.2, 700); break;
        case 'brick': T(900 + Math.random() * 300, 0.05, 'square', 0.08); break;
        case 'paddle': T(330, 0.05, 'square', 0.08); break;
        case 'laser': T(1600, 0.08, 'sawtooth', 0.05, -1200); break;
        case 'push': N(0.08, 0.15, 500); T(110, 0.06, 'triangle', 0.1); break;
        case 'step': T(300, 0.025, 'triangle', 0.05); break;
        case 'ring': [988, 1318].forEach((f, i) => T(f, 0.12, 'sine', 0.14, 0, i * 0.06)); break;
        case 'zap': T(1500, 0.06, 'sawtooth', 0.05, -900); break;
        case 'warn': T(880, 0.1, 'square', 0.07); T(880, 0.1, 'square', 0.07, 0, 0.16); break;
        case 'explode': N(0.6, 0.45, 1600); T(90, 0.4, 'sawtooth', 0.12, -40); break;
        case 'whoosh': N(0.25, 0.15, 3000); break;
        case 'cheat': [1046, 1318, 1568].forEach((f, i) => T(f, 0.08, 'triangle', 0.1, 0, i * 0.04)); break;
      }
    },
    music(cfg) {
      if (!cfg) { this.pat = null; return; }
      if (cfg.song) { // composed song: { bpm, wave, lead: [[midi|null, beats]...], bass: [[midi, beats]...] }
        const toSteps = seq => { const m = new Map(); let s = 0; for (const [n, b] of seq) { if (n != null) m.set(s, { n, d: b }); s += Math.round(b * 4); } return [m, s]; };
        const [lead, len] = toSteps(cfg.song.lead), [bass] = toSteps(cfg.song.bass);
        this.pat = { song: true, lead, bass, len, cfg: Object.assign({ bpm: 140, wave: 'square' }, cfg.song) }; this.step = 0; return;
      }
      const r = seeded(cfg.seed || 1); const arp = [], bass = [];
      for (let s = 0; s < 32; s++) {
        arp.push(r() < (s % 2 ? 0.4 : 0.85) ? cfg.scale[Math.floor(r() * cfg.scale.length)] + 12 * (r() < 0.3 ? 2 : 1) : null);
        bass.push(s % 8 === 0 ? 0 : s % 8 === 6 ? cfg.scale[1 + Math.floor(r() * 3)] : (s % 4 === 2 && r() < 0.5 ? 0 : null));
      }
      this.pat = { arp, bass, cfg }; this.step = 0;
    },
    schedule() {
      if (!this.ac || !this.pat || state !== 'play') return;
      const { arp, bass, cfg } = this.pat, stepDur = 60 / (cfg.bpm * (this.tempo || 1)) / 4;
      if (this.nextT < this.ac.currentTime) this.nextT = this.ac.currentTime + 0.05;
      if (this.pat.song) {
        const hz = n => 440 * Math.pow(2, (n - 69) / 12), P = this.pat;
        while (this.nextT < this.ac.currentTime + 0.12) {
          const s = this.step % P.len, w = this.nextT - this.ac.currentTime, l = P.lead.get(s), b = P.bass.get(s);
          if (l) { const d = l.d * 4 * stepDur; this.tone(hz(l.n), d * 0.92, cfg.wave, 0.07, 0, w, this.mus); this.tone(hz(l.n) * 1.005, d * 0.9, 'triangle', 0.03, 0, w, this.mus); }
          if (b) this.tone(hz(b.n), b.d * 4 * stepDur * 0.8, 'triangle', 0.2, 0, w, this.mus);
          if (s % 8 === 0) this.noise(0.06, 0.18, 200, w, this.mus); if (s % 8 === 4) this.noise(0.05, 0.08, 5000, w, this.mus);
          this.step++; this.nextT += stepDur;
        }
        return;
      }
      const midi = n => 440 * Math.pow(2, (cfg.root + n - 69) / 12);
      while (this.nextT < this.ac.currentTime + 0.12) {
        const s = this.step % 32, w = this.nextT - this.ac.currentTime;
        if (arp[s] != null) this.tone(midi(arp[s]), stepDur * 1.5, cfg.wave || 'square', 0.05, 0, w, this.mus);
        if (bass[s] != null) this.tone(midi(bass[s] - 12), stepDur * 3, 'triangle', 0.18, 0, w, this.mus);
        if (cfg.drums !== false) { if (s % 8 === 0) this.noise(0.08, 0.3, 180, w, this.mus); if (s % 8 === 4) this.noise(0.1, 0.12, 4000, w, this.mus); }
        this.step++; this.nextT += stepDur;
      }
    },
  };
  function seeded(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

  /* ---------- input ---------- */
  const KEYS = {
    left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'],
    a: ['Space', 'KeyZ', 'KeyK'], b: ['KeyX', 'KeyL'], x: ['KeyC', 'KeyJ'], y: ['KeyV', 'KeyI'],
    l: ['KeyQ', 'ShiftLeft'], r: ['KeyE', 'ShiftRight'], start: ['Escape', 'KeyP'],
  };
  const codeToActs = {}; for (const [a, cs] of Object.entries(KEYS)) for (const c of cs) (codeToActs[c] = codeToActs[c] || []).push(a);
  const Input = {
    mode: matchMedia('(pointer: coarse)').matches ? 'touch' : 'kb',
    keys: new Set(), keyPressed: new Set(), touch: new Set(), pad: {}, padPrev: {}, padRepeat: {},
    held: new Set(), prev: new Set(), injected: new Set(),
    ptr: { x: 0, y: 0, down: false, pressed: false, released: false, moved: false, sx: 0, sy: 0, t0: 0, id: null },
    frame() {
      this.prev = this.held; const h = new Set();
      for (const c of this.keys) for (const a of codeToActs[c] || []) h.add(a);
      for (const a of this.touch) h.add(a);
      for (const [k, v] of Object.entries(this.pad)) if (v && k[0] !== '_') h.add(k);
      this.held = h;
    },
    isHeld(a) { return this.held.has(a); },
    isPressed(a) { return (this.held.has(a) && !this.prev.has(a)) || this.injected.has(a); },
    endFrame() { this.injected.clear(); this.keyPressed.clear(); this.ptr.pressed = this.ptr.released = false; },
    setMode(m) { if (this.mode !== m) { this.mode = m; UI.prompts(); UI.touchLayer(); } },
  };
    addEventListener('keydown', e => {
    Sound.init(); Input.setMode('kb');
    if (ext() && !overlayOpen()) return;
    if (e.code === 'F11') { e.preventDefault(); toggleFullscreen(); return; }
    if (overlayOpen()) { menuKey(e); return; }
    if (state === 'hub') { menuKey(e); return; }
    if (state === 'play') {
      if (e.code === 'F2' || e.code === 'Backquote') { e.preventDefault(); pause(); openCheats(); return; }
      if (codeToActs[e.code] || e.code.startsWith('Arrow')) e.preventDefault();
      if (KEYS.start.includes(e.code)) { pause(); return; }
      if (!e.repeat) { Input.keyPressed.add(e.code); for (const ac of codeToActs[e.code] || []) Input.injected.add(ac); }
      Input.keys.add(e.code);
    }
  });
  addEventListener('keyup', e => Input.keys.delete(e.code));
  addEventListener('blur', () => { Input.keys.clear(); Input.touch.clear(); if (state === 'play') pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') pause(); });
  function menuKey(e) {
    e.stopImmediatePropagation();
    const dirs = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right' };
    if (dirs[e.code]) { e.preventDefault(); UI.nav(dirs[e.code]); }
    else if (e.code === 'Escape' || e.code === 'Backspace') { e.preventDefault(); UI.back(); }
    else if (e.code === 'F2' && state === 'paused') { e.preventDefault(); openCheats(); }
    else if ((e.code === 'Enter' || e.code === 'Space') && !(document.activeElement && document.activeElement.matches('button'))) { e.preventDefault(); UI.activate(); }
  }

  // pointer / touch on the game canvases
  const touchZones = id => byId[id] && byId[id].touch;
  function ptrDown(e) {
    Sound.init(); if (e.pointerType === 'touch') Input.setMode('touch');
    if (state !== 'play') return;
    const p = Input.ptr; p.x = e.clientX; p.y = e.clientY; p.down = true; p.pressed = true; p.sx = e.clientX; p.sy = e.clientY; p.t0 = performance.now(); p.id = e.pointerId;
    const t = touchZones(cur);
    if (t === 'tap' || (e.pointerType === 'mouse' && t !== 'pointer' && t !== 'zones' && t !== 'swipe')) { Input.touch.add('a'); Input.injected.add('a'); }
    if (t === 'zones' && e.pointerType !== 'mouse') for (const z of byId[cur].zones) if (e.clientX / innerWidth >= z[0] && e.clientX / innerWidth < z[1]) { z[2].forEach(a => Input.touch.add(a)); (p.zone = p.zone || {})[e.pointerId] = z[2]; }
  }
  function ptrMove(e) { const p = Input.ptr; p.x = e.clientX; p.y = e.clientY; p.moved = true; }
  function ptrUp(e) {
    const p = Input.ptr; if (p.id !== e.pointerId && !(p.zone && p.zone[e.pointerId])) return;
    const t = touchZones(cur);
    if (p.zone && p.zone[e.pointerId]) { p.zone[e.pointerId].forEach(a => Input.touch.delete(a)); delete p.zone[e.pointerId]; }
    if (p.id !== e.pointerId) return;
    p.down = false; p.released = true; Input.touch.delete('a');
    if (state === 'play' && (t === 'swipe' || t === 'pointer')) {
      const dx = e.clientX - p.sx, dy = e.clientY - p.sy, dist = Math.hypot(dx, dy), dtm = performance.now() - p.t0;
      if (t === 'swipe' && dist > 28 && dtm < 600) Input.injected.add(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
      else if (dist < 14 && dtm < 350) Input.injected.add('a');
    }
  }
  for (const id of ['c2d', 'c3d']) { const c = $(id); c.addEventListener('pointerdown', ptrDown); c.addEventListener('pointermove', ptrMove); ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => c.addEventListener(t, ptrUp)); }
  document.addEventListener('contextmenu', e => e.preventDefault());

  // gamepad
  addEventListener('gamepadconnected', e => { Input.setMode('pad'); toast(`Controller connected · ${padName(e.gamepad.id)}`); });
  addEventListener('gamepaddisconnected', () => { toast('Controller disconnected'); if (state === 'play') pause(); });
  const padName = id => /xbox|xinput|045e/i.test(id) ? 'Xbox' : /054c|dualsense|dualshock|playstation/i.test(id) ? 'PlayStation' : /057e|switch|pro controller/i.test(id) ? 'Switch Pro' : /28de|steam/i.test(id) ? 'Steam' : (id.split('(')[0].trim().slice(0, 28) || 'Gamepad');
  function pollPad(dt) {
    Input.padPrev = Input.pad; const c = {};
    for (const g of (navigator.getGamepads ? navigator.getGamepads() : [])) {
      if (!g || !g.connected) continue;
      const b = i => !!(g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > 0.5)); const ax = g.axes[0] || 0, ay = g.axes[1] || 0;
      c.a ||= b(0); c.b ||= b(1); c.x ||= b(2); c.y ||= b(3); c.l ||= b(4) || b(6); c.r ||= b(5) || b(7);
      c._select ||= b(8); c.start ||= b(9);
      c.up ||= b(12) || ay < -0.55; c.down ||= b(13) || ay > 0.55; c.left ||= b(14) || ax < -0.55; c.right ||= b(15) || ax > 0.55;
      c._pad = g;
    }
    Input.pad = c;
    const pr = k => c[k] && !Input.padPrev[k];
    if (Object.keys(c).some(k => k !== '_pad' && c[k])) { Input.setMode('pad'); Sound.init(); }
    if (ext() && !overlayOpen()) return;
    if (state === 'play') {
      if (pr('start')) pause();
      if (pr('_select')) { pause(); openCheats(); }
    } else if (state === 'hub' || overlayOpen()) {
      for (const d of ['up', 'down', 'left', 'right']) {
        if (pr(d)) { UI.nav(d); Input.padRepeat[d] = 0.36; }
        else if (c[d]) { Input.padRepeat[d] -= dt; if (Input.padRepeat[d] <= 0) { UI.nav(d); Input.padRepeat[d] = 0.1; } }
      }
      if (pr('a')) UI.activate();
      if (pr('b')) UI.back();
      if (pr('start')) { if (state === 'paused' && UI.top() === 'g-pause') resume(); else UI.activate(); }
      if (pr('_select') && state === 'paused') openCheats();
    }
  }
  function rumble(strong, weak, ms) {
    if (!save.settings.rumble) return;
    try { const g = Input.pad._pad; if (g && g.vibrationActuator) g.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak }); } catch (e) {}
    try { if (Input.mode === 'touch' && navigator.vibrate) navigator.vibrate(Math.min(ms, 120)); } catch (e) {}
  }
  async function toggleFullscreen() {
    try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); else await document.exitFullscreen?.(); } catch (e) { toast('Fullscreen is not available here'); }
    setTimeout(UI.refreshSettings, 200);
  }

  /* ---------- 2D canvas ---------- */
  const c2d = $('c2d'), ctx = c2d.getContext('2d'), c3d = $('c3d');
  const view = { w: innerWidth, h: innerHeight, dpr: 1, top: 64 };
  let fitT = { s: 1, ox: 0, oy: 0 };
  function resize() {
    view.dpr = Math.min(devicePixelRatio || 1, 2); view.w = innerWidth; view.h = innerHeight;
    view.top = view.h < 480 ? 54 : 70;
    c2d.width = Math.round(view.w * view.dpr); c2d.height = Math.round(view.h * view.dpr);
    if (inst && inst.resize) inst.resize(view);
  }
  addEventListener('resize', resize);
  function fit(lw, lh, o = {}) {
    const top = o.top ?? view.top, bottom = o.bottom ?? (Input.mode === 'touch' && byId[cur] && byId[cur].touch === 'pad' ? 150 : 12), side = o.side ?? 12;
    const aw = view.w - side * 2, ah = view.h - top - bottom;
    const s = Math.min(aw / lw, ah / lh, o.max ?? Infinity); const ox = (view.w - lw * s) / 2, oy = top + (ah - lh * s) / 2;
    fitT = { s, ox, oy }; ctx.setTransform(view.dpr * s, 0, 0, view.dpr * s, view.dpr * ox, view.dpr * oy); return fitT;
  }
  const screen = () => ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  const toLocal = (x, y) => ({ x: (x - fitT.ox) / fitT.s, y: (y - fitT.oy) / fitT.s });

  /* ---------- lifecycle ---------- */
  let state = 'hub', cur = null, inst = null, run = null, timeScale = 1;
  const ext = () => state === 'external';
  const overlayOpen = () => UI.stack.length > 0;
  function makeApi(def) {
    const api = {
      ctx, view, fit, screen, toLocal, Sound, rumble, toast, seeded,
      held: a => Input.isHeld(a), pressed: a => Input.isPressed(a), key: c => Input.keys.has(c), keyPressed: c => Input.keyPressed.has(c),
      pointer: () => { const p = Input.ptr, l = toLocal(p.x, p.y); return { x: l.x, y: l.y, sx: p.x, sy: p.y, down: p.down, pressed: p.pressed, released: p.released, mouse: Input.mode !== 'touch' }; },
      inputMode: () => Input.mode,
      sfx: n => Sound.play(n), tempo: k => { Sound.tempo = k; }, music: cfg => Sound.music(cfg),
      cheat: id => !!(save.cheats[def.id] && save.cheats[def.id][id]),
      hud: o => UI.hud(o),
      data: (k, v) => { const d = (save.data[def.id] = save.data[def.id] || {}); if (v === undefined) return d[k]; d[k] = v; persist(); },
      best: () => save.best[def.id] || 0,
      gameOver: o => end(o, false), win: o => end(o, true),
      banner: (a, b) => UI.banner(a, b),
      canvas3d: c3d, stage: o => Stage.make(o), prompt: t => UI.prompt(t),
    };
    return api;
  }
  function launch(id) {
    const def = byId[id]; if (!def) return;
    Sound.init(); cur = id; UI.closeAll(); $('hub').hidden = true;
    if (def.external) { state = 'external'; Sound.music(null); def.start(); return; }
    c2d.hidden = !!def.three; c3d.hidden = !def.three;
    Sound.tempo = 1; run = { cheated: cheatsActive(id) }; timeScale = cheatOn(id, 'slow') ? 0.5 : 1; Input.keys.clear(); Input.touch.clear();
    UI.hudOn(def); state = 'play';
    inst = def.create(makeApi(def)); resize();
    UI.touchLayer(); Sound.music(def.music ? Object.assign({ seed: games.indexOf(def) * 77 + 5 }, def.music) : null);
    document.activeElement?.blur?.();
  }
  function restart() { const id = cur; destroy(); UI.prompt(null); launch(id); }
  function destroy() { if (inst) { try { inst.destroy?.(); } catch (e) {} inst = null; } }
  function toHub() {
    if (state === 'external' && byId[cur]) byId[cur].stop();
    destroy(); state = 'hub'; cur = null; Sound.music(null); Sound.tempo = 1; UI.prompt(null);
    UI.closeAll(); UI.hudOff(); UI.touchLayer(); c2d.hidden = false; c3d.hidden = true;
    $('hub').hidden = false; Hub.refresh(); Hub.focus();
  }
  function pause() { if (state !== 'play') return; state = 'paused'; Input.keys.clear(); Input.touch.clear(); UI.open('g-pause'); }
  function resume() { if (state !== 'paused') return; UI.closeAll(); state = 'play'; }
  function end(o, won) {
    if (state !== 'play') return;
    state = 'over'; const def = byId[cur]; const score = o.score ?? 0;
    const cheated = run.cheated || cheatsActive(cur);
    let note = o.note || '';
    if (!cheated && def.scoreMode !== 'none') {
      const prev = save.best[cur] || 0;
      if (score > prev) { save.best[cur] = score; if (prev > 0) note = (note ? note + ' ' : '') + 'New best!'; }
      persist();
    } else if (cheated) note = (note ? note + ' ' : '') + 'Cheats were on, so this score is not saved as a best.';
    $('go-eyebrow').textContent = o.reason || (won ? 'Cleared' : 'Game over');
    $('go-title').textContent = o.title || (won ? 'Well played' : def.name);
    const stats = [['Score', score], ['Best', save.best[cur] || 0], ...(o.stats || [])].slice(0, 4);
    $('go-stats').innerHTML = stats.map(([k, v]) => `<div><span class="k">${k}</span><b>${v}</b></div>`).join('');
    $('go-note').textContent = note;
    $('go-next').hidden = !o.next; $('go-next').textContent = o.nextLabel || 'Next level';
    $('go-retry').textContent = o.retryLabel || (won ? 'Play again' : 'Retry');
    UI.open('g-over');
    Sound.play(won ? 'win' : 'lose'); if (!won) rumble(0.8, 0.6, 300);
  }
  function cheatsActive(id) { const c = save.cheats[id]; return !!c && Object.values(c).some(Boolean); }

  /* ---------- cheats ---------- */
  const SLOW = { id: 'slow', label: 'Slow motion', desc: 'Runs the game at half speed.' };
  function cheatList(id) { const d = byId[id]; return [...(d.cheats || []), ...(d.noSlow ? [] : [SLOW])]; }
  let cheatReturn = null;
  function openCheats(id = cur, onClose) {
    const def = byId[id]; if (!def) return; cheatReturn = onClose || null;
    $('ch-title').textContent = `${def.name} cheats`;
    const list = $('ch-list'); list.innerHTML = '';
    for (const c of cheatList(id)) {
      const b = document.createElement('button'); b.className = 'b toggle';
      const on = () => !!(save.cheats[id] && save.cheats[id][c.id]);
      const paint = () => { b.innerHTML = `<span><span class="cl">${c.label}</span><small class="cd">${c.desc || ''}</small></span><span class="v">${c.action ? 'RUN' : on() ? 'ON' : 'OFF'}</span>`; b.classList.toggle('on', !c.action && on()); };
      paint();
      b.addEventListener('click', () => {
        Sound.play('cheat');
        if (c.action) { if (def.external) def.cheat?.(c.id); else inst?.cheat?.(c.id); if (run) run.cheated = true; toast(`${c.label}: done`); }
        else { const s = (save.cheats[id] = save.cheats[id] || {}); s[c.id] = !s[c.id]; persist(); if (s[c.id] && run) run.cheated = true; paint(); if (c.id === 'slow') timeScale = s.slow ? 0.5 : 1; inst?.cheatChanged?.(c.id, s[c.id]); def.cheatChanged?.(c.id, s[c.id]); }
      });
      list.appendChild(b);
    }
    UI.open('g-cheats');
  }
  function cheatOn(id, c) { return !!(save.cheats[id] && save.cheats[id][c]); }

  /* ---------- toast & banner ---------- */
  let toastT;
  function toast(msg) { const t = $('g-toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200); }

  /* ---------- UI (overlays, HUD, nav) ---------- */
  const UI = {
    stack: [], lastFocus: {}, _h: {},
    top() { return this.stack[this.stack.length - 1]; },
    open(id) { if (this.top() === id) return; this.stack.push(id); this.paint(); },
    close() { const id = this.stack.pop(); this.paint(); if (id === 'g-cheats' && cheatReturn) { const f = cheatReturn; cheatReturn = null; f(); } },
    closeAll() { this.stack = []; this.paint(); },
    paint() {
      document.querySelectorAll('.g-ov').forEach(o => o.hidden = o.id !== this.top());
      const t = this.top(); const root = t ? $(t) : (state === 'hub' ? $('hub') : null);
      if (root) { const rem = this.lastFocus[root.id]; const items = this.items();
        const f = rem && items.includes(rem) ? rem : root.querySelector('[data-default]:not([hidden])') || items[0]; f?.focus({ preventScroll: true }); }
    },
    root() { const t = this.top(); return t ? $(t) : state === 'hub' ? $('hub') : null; },
    items() { const r = this.root(); if (!r) return []; return [...r.querySelectorAll('button:not(:disabled)')].filter(b => !b.hidden && b.offsetParent !== null); },
    nav(dir) {
      const items = this.items(); if (!items.length) return;
      const curEl = document.activeElement; if (!items.includes(curEl)) { items[0].focus(); return; }
      const a = curEl.getBoundingClientRect(), ac = [a.left + a.width / 2, a.top + a.height / 2]; let best = null, bs = Infinity;
      for (const el of items) { if (el === curEl) continue; const r = el.getBoundingClientRect(), c = [r.left + r.width / 2, r.top + r.height / 2], dx = c[0] - ac[0], dy = c[1] - ac[1];
        const ok = dir === 'up' ? dy < -4 : dir === 'down' ? dy > 4 : dir === 'left' ? dx < -4 : dx > 4; if (!ok) continue;
        const v = dir === 'up' || dir === 'down', sc = (v ? Math.abs(dy) : Math.abs(dx)) + (v ? Math.abs(dx) : Math.abs(dy)) * 2.2; if (sc < bs) { bs = sc; best = el; } }
      if (!best) best = items[(items.indexOf(curEl) + (dir === 'down' || dir === 'right' ? 1 : -1) + items.length) % items.length];
      best.focus({ preventScroll: false }); best.scrollIntoView?.({ block: 'nearest' }); this.lastFocus[this.root().id] = best; Sound.play('move');
    },
    activate() { const el = document.activeElement; if (el && this.items().includes(el)) el.click(); else this.items()[0]?.focus(); },
    back() {
      Sound.play('back'); const t = this.top();
      if (!t) return;
      if (t === 'g-pause') return resume();
      if (t === 'g-over') return toHub();
      this.close();
      if (!this.top() && state === 'paused') this.open('g-pause');
    },
    hudOn(def) { $('ghud').classList.add('on'); $('gh-name').textContent = def.name; $('gh-score-k').textContent = 'Score'; $('gh-chips').innerHTML = ''; this._h = {}; this.hud({ score: 0 }); },
    hudOff() { $('ghud').classList.remove('on'); },
    hud(o) {
      const set = (id, v) => { if (this._h[id] !== v) { this._h[id] = v; $(id).innerHTML = v; } };
      if (o.score !== undefined) set('gh-score', String(o.score));
      set('gh-best', String(save.best[cur] || 0));
      const chips = [...(o.chips || []), ...(cheatsActive(cur) ? ['<span class="chip cheat">CHEATS ON</span>'] : [])];
      if (o.chips !== undefined || true) set('gh-chips', chips.map(c => c.startsWith('<') ? c : `<span class="chip">${c}</span>`).join(''));
      if (o.scoreLabel) set('gh-score-k', o.scoreLabel);
    },
    prompt(t) { const el = $('g-prompt'); if (el._t !== t) { el._t = t; el.innerHTML = t || ''; el.classList.toggle('on', !!t); } },
    banner(a, b) { $('g-banner-a').textContent = a; $('g-banner-b').textContent = b || ''; $('g-banner').classList.add('on'); clearTimeout(this._bt); this._bt = setTimeout(() => $('g-banner').classList.remove('on'), 1600); },
    touchLayer() {
      const def = byId[cur], show = state !== 'hub' && state !== 'external' && def && Input.mode === 'touch' && def.touch === 'pad';
      const vp = $('vpad'); vp.hidden = !show;
      if (show && vp.dataset.game !== cur) { vp.dataset.game = cur;
        $('vp-btns').innerHTML = (def.buttons || [{ a: 'a', label: 'A' }]).map(b => `<button class="vb" data-act="${b.a}">${b.label}</button>`).join('');
        $('vp-dpad').hidden = def.dpad === false; }
      $('g-hint').textContent = def && Input.mode === 'touch' ? (def.touchHint || '') : '';
      const gb = $('gbtns'), showB = state !== 'hub' && state !== 'external' && def && def.screenButtons && !(Input.mode === 'touch' && def.touch === 'pad');
      gb.hidden = !showB;
      if (showB && gb.dataset.game !== cur) { gb.dataset.game = cur; gb.innerHTML = def.screenButtons.map(b => `<button class="b" data-sb="${b.a}">${b.label}${b.key ? `<kbd>${b.key}</kbd>` : ''}</button>`).join(''); }
    },
    prompts() {
      const m = Input.mode;
      $('hub-prompt').innerHTML = m === 'pad' ? '<kbd>A</kbd> play · <kbd>D-pad</kbd> choose'
        : m === 'touch' ? 'Tap a game to play'
        : '<kbd>Arrows</kbd> choose · <kbd>Enter</kbd> play';
    },
    refreshSettings() {
      const s = save.settings, on = v => v ? 'ON' : 'OFF';
      $('st-sfx').textContent = on(s.sfx); $('st-music').textContent = on(s.music); $('st-rumble').textContent = on(s.rumble); $('st-full').textContent = on(!!document.fullscreenElement);
      $('st-gfx').textContent = Quality.label();
    },
  };
  document.addEventListener('focusin', e => { const r = UI.root(); if (r && r.contains(e.target)) UI.lastFocus[r.id] = e.target; });

  // virtual pad
  const vp = $('vpad');
  const vpDown = e => { const b = e.target.closest('[data-act]'); if (!b) return; e.preventDefault(); Sound.init(); b.setPointerCapture?.(e.pointerId); Input.touch.add(b.dataset.act); b.classList.add('down'); b._pid = e.pointerId; };
  const vpUp = e => { const b = e.target.closest('[data-act]'); if (!b) return; Input.touch.delete(b.dataset.act); b.classList.remove('down'); };
  vp.addEventListener('pointerdown', vpDown);
  $('gbtns').addEventListener('pointerdown', e => { const b = e.target.closest('[data-sb]'); if (!b || state !== 'play') return; e.preventDefault(); e.stopPropagation(); Input.injected.add(b.dataset.sb); }); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => vp.addEventListener(t, vpUp));

  // overlay buttons
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-cmd]'); if (!b) return; Sound.init();
    const c = b.dataset.cmd; if (c !== 'back') Sound.play('select');
    switch (c) {
      case 'resume': resume(); break;
      case 'restart': UI.closeAll(); restart(); break;
      case 'next': UI.closeAll(); state = 'play'; inst?.next?.(); break;
      case 'cheats': openCheats(); break;
      case 'controls': Controls.show(cur); break;
      case 'hub': toHub(); break;
      case 'back': UI.back(); break;
      case 'settings': UI.refreshSettings(); UI.open('g-settings'); break;
      case 's-sfx': save.settings.sfx = !save.settings.sfx; Sound.apply(); persist(); UI.refreshSettings(); break;
      case 's-music': save.settings.music = !save.settings.music; Sound.apply(); persist(); UI.refreshSettings(); break;
      case 's-gfx': Quality.set(Quality.next()); break;
      case 's-rumble': save.settings.rumble = !save.settings.rumble; persist(); UI.refreshSettings(); rumble(0.5, 0.5, 150); break;
      case 's-full': toggleFullscreen(); break;
      case 'quit': window.fossil?.quit?.(); break;
      case 'account': Account.show(); break;
      case 'g-google': Cloud.signIn('google'); break;
      case 'g-facebook': Cloud.signIn('facebook'); break;
      case 'g-signout': Cloud.signOut(); break;
      case 'g-sync': Cloud.sync().catch(() => {}); break;
    }
  });
  $('gh-pause').addEventListener('pointerdown', e => { e.stopPropagation(); pause(); });
  let secretTaps = [];
  $('gh-name').addEventListener('pointerdown', e => { e.stopPropagation(); const now = performance.now(); secretTaps = secretTaps.filter(t => now - t < 2000); secretTaps.push(now);
    if (secretTaps.length >= 5) { secretTaps = []; if (state === 'play') pause(); if (state === 'paused' || state === 'over') openCheats(); } });

  const Controls = {
    show(id) {
      const d = byId[id]; $('ct-title').textContent = `${d.name} controls`;
      $('ct-table').innerHTML = '<tr><th>Action</th><th>Keyboard</th><th>Controller</th><th>Touch</th></tr>' +
        (d.controls || []).map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('') +
        '<tr><td>Pause</td><td><kbd>Esc</kbd> <kbd>P</kbd></td><td><kbd>Start</kbd></td><td>II button</td></tr>';
      $('ct-about').textContent = d.about || '';
      UI.open('g-controls');
    }
  };

  /* ---------- account (cloud save) ---------- */
  const Account = {
    paint() {
      if (typeof Cloud === 'undefined') return; const u = Cloud.user, av = Cloud.available();
      $('ac-status').textContent = !av ? (Cloud.hosted() ? 'Cloud save works in the desktop and mobile apps. This web preview keeps progress in this browser.' : 'Cloud save is not set up in this build yet. Add your Firebase keys to src/cloud-config.js (see the README).')
        : u ? `Signed in as ${u.displayName || u.email || 'player'}. ${Cloud.status || 'Progress syncs automatically.'}` : (Cloud.status || 'Sign in to keep your progress on every device.');
      $('ac-google').hidden = !av || !!u || !Cloud.providers().includes('google'); $('ac-facebook').hidden = !av || !!u || !Cloud.providers().includes('facebook'); $('ac-signout').hidden = $('ac-sync').hidden = !u;
      $('hub-account').innerHTML = u ? `${(u.displayName || 'Signed in').split(' ')[0]} <small>Synced</small>` : 'Sign in';
    },
    show() { this.paint(); UI.open('g-account'); },
  };

  /* ---------- hub ---------- */
  const Hub = {
    cards: [], t: 0,
    build() {
      const g = $('hub-grid'); g.innerHTML = '';
      games.forEach((d, i) => {
        const b = document.createElement('button'); b.className = 'card'; b.style.setProperty('--c', d.color);
        if (i === 0) b.dataset.default = '';
        b.innerHTML = `<canvas width="320" height="180"></canvas><div class="cm"><span class="ck">${d.genre}</span><span class="cn">${d.name}</span><span class="cb">Best <b>${save.best[d.id] || 0}</b></span></div>`;
        b.addEventListener('click', () => { Sound.play('select'); launch(d.id); });
        g.appendChild(b); this.cards.push({ el: b, cv: b.querySelector('canvas'), def: d });
      });
      this.drawAll(0);
    },
    refresh() { this.cards.forEach(c => c.el.querySelector('.cb b').textContent = c.def.scoreMode === 'none' ? '—' : (save.best[c.def.id] || 0)); this.drawAll(this.t); },
    focus() { UI.paint(); },
    drawAll(t) { for (const c of this.cards) this.draw(c, t); },
    draw(c, t) { const x = c.cv.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 320, 180); try { c.def.thumb(x, 320, 180, t); } catch (e) { } },
    tick(dt) { this.t += dt; const f = document.activeElement; for (const c of this.cards) if (c.el === f || c.el.matches(':hover')) this.draw(c, this.t); },
  };

  /* ---------- main loop ---------- */
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    pollPad(dt); Input.frame();
    if (state === 'hub') Hub.tick(dt);
    if (inst && !ext()) {
      if (state === 'play') { const sdt = Math.min(dt, 1 / 30) * timeScale; inst.update(sdt); }
      ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
      inst.render(ctx, state === 'play' ? dt : 0);
    }
    Input.endFrame();
    requestAnimationFrame(frame);
  }

  function register(def) { games.push(def); byId[def.id] = def; }
  function boot() {
    resize(); Hub.build(); UI.prompts(); UI.touchLayer(); Account.paint();
    // cloud.js loads after this file, so listen for sign-in changes once everything is loaded
    if (typeof Cloud !== 'undefined') Cloud.on(() => Account.paint());
    if (window.fossil?.quit) $('hub-quit').hidden = false;
    state = 'hub'; UI.paint(); requestAnimationFrame(frame);
    // Native shells (Capacitor)
    const Cap = window.Capacitor && window.Capacitor.Plugins;
    if (Cap) {
      try { Cap.StatusBar?.hide?.(); } catch (e) {}
      try { Cap.App?.addListener?.('backButton', () => {
        if (state === 'external') byId[cur].back?.();
        else if (state === 'play') pause(); else if (overlayOpen()) UI.back(); else if (state === 'hub') Cap.App.exitApp?.();
      }); } catch (e) {}
      try { Cap.App?.addListener?.('pause', () => { if (state === 'play') pause(); else if (state === 'external') byId[cur].pause?.(); }); } catch (e) {}
    }
  }

  return {
    refreshHub: () => { Hub.refresh(); }, register, boot, launch, toHub, openCheats, overlayOpen, cheatOn, Sound, toast, rumble, save, persist,
    get state() { return state; }, get inst() { return inst; }, games, byId, _ui: UI,
  };
})();
