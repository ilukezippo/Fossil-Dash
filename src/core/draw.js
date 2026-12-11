/* Shared 2D drawing helpers: rounded rects, skies, and a vector chibi dinosaur that matches the 3D cast. */
const D = (() => {
  const INK = '#1d1426';
  function rr(c, x, y, w, h, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); }
  function sky(c, w, h, top, bot, y0 = 0, y1 = h) { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, top); g.addColorStop(1, bot); c.fillStyle = g; c.fillRect(0, 0, w, h); }
  function ell(c, x, y, rx, ry, rot = 0) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2); }
  function shade(hex, k) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); return `rgb(${f(r)},${f(g)},${f(b)})`; }
  const pal = id => (typeof FossilChars !== 'undefined' ? FossilChars.byId(id).pal : { body: '#5fd38f', belly: '#e4f9cf', dark: '#2f8a5e', accent: '#ff8a5c' });

  // Chibi dino in side view, facing right. (x, y) = feet centre. s = scale (1 ≈ 60 px tall).
  // o: { id, t (anim time), pose: 'run'|'idle'|'fly'|'jet', blink, squash, rot, dead }
  function dino(c, x, y, s, o = {}) {
    const p = o.pal || pal(o.id || 'pip'), t = o.t || 0, pose = o.pose || 'run';
    c.save(); c.translate(x, y); c.rotate(o.rot || 0); c.scale(s * (o.flip ? -1 : 1), s * (o.squash || 1));
    c.lineWidth = 2.4 / Math.max(0.6, s) * 0.9; c.lineJoin = 'round'; c.strokeStyle = INK;
    const run = pose === 'run' ? Math.sin(t * 18) : 0, bob = pose === 'run' ? Math.abs(Math.sin(t * 18)) * 2 : 0;
    const fill = (col) => { c.fillStyle = col; c.fill(); c.stroke(); };
    // tail
    c.beginPath(); c.moveTo(-10, -26 - bob); c.quadraticCurveTo(-30, -24 - bob + run * 2, -36, -14 - bob); c.quadraticCurveTo(-24, -14 - bob, -8, -14 - bob); c.closePath(); fill(p.body);
    // far leg
    if (pose !== 'fly') { c.save(); c.translate(0, -16 - bob); c.rotate(-run * 0.6); rr(c, -5, 0, 10, 15, 4); fill(shade(p.body, -0.12)); ell(c, 2, 15, 7, 4); fill(p.dark); c.restore(); }
    // jetpack
    if (pose === 'jet') { rr(c, -24, -40 - bob, 12, 22, 4); fill('#8a8fa8'); rr(c, -22, -20 - bob, 8, 5, 2); fill('#4a4e63'); }
    // body
    ell(c, 0, -26 - bob, 19, 17); fill(p.body);
    ell(c, 5, -23 - bob, 11, 11); c.fillStyle = p.belly; c.fill();
    // spikes / species accents
    c.fillStyle = p.accent; for (let i = 0; i < 4; i++) { const a = -2.2 + i * 0.35; const bx = Math.cos(a) * 19, by = -26 - bob + Math.sin(a) * 17;
      c.beginPath(); c.moveTo(bx - 4 * Math.sin(a), by + 4 * Math.cos(a)); c.lineTo(bx + 7 * Math.cos(a), by + 7 * Math.sin(a)); c.lineTo(bx + 4 * Math.sin(a), by - 4 * Math.cos(a)); c.closePath(); c.fill(); c.stroke(); }
    // near leg
    if (pose !== 'fly') { c.save(); c.translate(4, -15 - bob); c.rotate(run * 0.6); rr(c, -5, 0, 10, 15, 4); fill(p.body); ell(c, 2, 15, 7, 4); fill(p.dark); c.restore(); }
    else { ell(c, -2, -10, 6, 4, 0.4); fill(p.dark); }
    // wing (fly pose)
    if (pose === 'fly') { const f = Math.sin((o.flap ?? t) * 14); c.beginPath(); c.moveTo(-6, -30); c.quadraticCurveTo(-20, -36 - f * 18, -34, -30 - f * 22); c.quadraticCurveTo(-18, -24 - f * 4, -2, -22); c.closePath(); fill(p.accent); }
    // arm
    ell(c, 15, -22 - bob, 5, 3.4, -0.5); fill(p.body);
    // head
    const hy = -46 - bob;
    ell(c, 12, hy, 17, 15); fill(p.body);
    ell(c, 26, hy + 5, 11, 8); fill(p.body);
    ell(c, 12, hy + 2, 12, 9); c.fillStyle = p.body; c.fill();
    // eye
    if (o.dead) { c.beginPath(); c.moveTo(12, hy - 6); c.lineTo(20, hy + 2); c.moveTo(20, hy - 6); c.lineTo(12, hy + 2); c.stroke(); }
    else { ell(c, 17, hy - 3, 6, 7); c.fillStyle = '#fff'; c.fill(); c.stroke(); ell(c, 19, hy - 2.5, 3.6, 4.4); c.fillStyle = INK; c.fill(); ell(c, 20.4, hy - 4.6, 1.3, 1.3); c.fillStyle = '#fff'; c.fill(); }
    // cheek + smile + nostril
    ell(c, 13, hy + 6, 4, 2.5); c.fillStyle = 'rgba(255,120,150,.55)'; c.fill();
    c.beginPath(); c.arc(28, hy + 6, 4, 0.2, Math.PI - 0.6); c.lineWidth *= 0.8; c.stroke();
    ell(c, 34, hy + 2, 1.2, 1.2); c.fillStyle = INK; c.fill();
    c.restore();
  }
  // Small ember / coin gem
  function gem(c, x, y, r, t = 0, col = '#ffb52e') {
    const k = Math.abs(Math.cos(t * 3)) * 0.6 + 0.4;
    c.save(); c.translate(x, y); c.shadowColor = col; c.shadowBlur = r * 1.2;
    c.fillStyle = col; c.beginPath(); c.moveTo(0, -r); c.lineTo(r * 0.7 * k, 0); c.lineTo(0, r); c.lineTo(-r * 0.7 * k, 0); c.closePath(); c.fill();
    c.shadowBlur = 0; c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.moveTo(0, -r); c.lineTo(r * 0.25 * k, 0); c.lineTo(0, r * 0.4); c.lineTo(-r * 0.6 * k, 0); c.closePath(); c.fill();
    c.restore();
  }
  function text(c, s, x, y, size, col = '#f6f1e7', align = 'center', font = 'Unbounded') {
    c.font = `800 ${size}px "${font}", "Arial Black", sans-serif`; c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, x, y);
  }
  function mono(c, s, x, y, size, col = '#f6f1e7', align = 'center') {
    c.font = `700 ${size}px "JetBrains Mono", ui-monospace, monospace`; c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, x, y);
  }

  // Pterosaur in flight, facing right. flap: wing phase. (x, y) = body centre.
  function ptero(c, x, y, s, o = {}) {
    const p = o.pal || { body: '#f07a98', belly: '#ffe4ec', dark: '#a83a5a', wing: '#ffb3c6', crest: '#7ee0ff', beak: '#ffd08a' };
    const f = Math.sin((o.flap ?? 0) * 14);
    c.save(); c.translate(x, y); c.rotate(o.rot || 0); c.scale(s, s); c.lineJoin = 'round'; c.lineWidth = 2.2; c.strokeStyle = INK;
    const fill = col => { c.fillStyle = col; c.fill(); c.stroke(); };
    // far wing
    c.beginPath(); c.moveTo(-4, -4); c.quadraticCurveTo(-10, -26 - f * 18, -34, -34 - f * 26); c.quadraticCurveTo(-24, -14 - f * 8, -18, 2); c.closePath(); fill(D.shade(p.wing, -0.18));
    // tail
    c.beginPath(); c.moveTo(-14, 2); c.lineTo(-30, 6); c.lineTo(-14, 8); c.closePath(); fill(p.body);
    // body
    ell(c, 0, 2, 17, 11, -0.15); fill(p.body); ell(c, 4, 6, 10, 6, -0.15); c.fillStyle = p.belly; c.fill();
    // tucked legs
    c.beginPath(); c.moveTo(-6, 11); c.lineTo(-12, 18); c.moveTo(0, 12); c.lineTo(-5, 19); c.stroke();
    // head: crest back, long beak forward
    c.beginPath(); c.moveTo(12, -10); c.lineTo(-6, -26); c.lineTo(16, -18); c.closePath(); fill(p.crest);
    ell(c, 16, -10, 11, 9); fill(p.body);
    c.beginPath(); c.moveTo(24, -14); c.lineTo(48, -6); c.lineTo(24, -4); c.closePath(); fill(p.beak);
    c.beginPath(); c.moveTo(25, -9); c.lineTo(44, -6.5); c.stroke();
    if (o.dead) { c.beginPath(); c.moveTo(15, -15); c.lineTo(21, -9); c.moveTo(21, -15); c.lineTo(15, -9); c.stroke(); }
    else { ell(c, 18, -12, 4.5, 5); c.fillStyle = '#fff'; c.fill(); c.stroke(); ell(c, 19.5, -11.5, 2.6, 3.2); c.fillStyle = INK; c.fill(); ell(c, 20.5, -13, 1, 1); c.fillStyle = '#fff'; c.fill(); }
    ell(c, 13, -6, 3, 2); c.fillStyle = 'rgba(255,120,150,.6)'; c.fill();
    // near wing (membrane with finger bone)
    c.beginPath(); c.moveTo(2, -4); c.quadraticCurveTo(-2, -28 - f * 20, -26, -40 - f * 30); c.quadraticCurveTo(-14, -18 - f * 10, -10, 4); c.closePath(); fill(p.wing);
    c.beginPath(); c.moveTo(2, -4); c.quadraticCurveTo(-2, -28 - f * 20, -26, -40 - f * 30); c.lineWidth = 3; c.strokeStyle = p.dark; c.stroke();
    c.restore();
  }

  // T-rex with an optional jetpack. (x, y) = feet centre, facing right.
  function rex(c, x, y, s, o = {}) {
    const p = o.pal || { body: '#38b3a6', belly: '#fff2c4', dark: '#1f7a72', stripe: '#2a9488' }, t = o.t || 0, pose = o.pose || 'run';
    const run = pose === 'run' ? Math.sin(t * 18) : 0, bob = pose === 'run' ? Math.abs(Math.sin(t * 18)) * 2 : 0;
    c.save(); c.translate(x, y); c.rotate(o.rot || 0); c.scale(s, s); c.lineJoin = 'round'; c.lineWidth = 2.4; c.strokeStyle = INK;
    const fill = col => { c.fillStyle = col; c.fill(); c.stroke(); };
    const legs = (near) => { c.save(); c.translate(near ? 2 : -6, -20 - bob); c.rotate((near ? 1 : -1) * run * 0.6 + (pose === 'jet' ? 0.5 : 0));
      c.beginPath(); c.moveTo(-6, 0); c.quadraticCurveTo(-8, 12, -2, 18); c.lineTo(8, 18); c.lineTo(6, 12); c.quadraticCurveTo(6, 4, 6, 0); c.closePath(); fill(near ? p.body : D.shade(p.body, -0.15)); c.restore(); };
    legs(false);
    if (pose === 'jet') { rr(c, -30, -50 - bob, 16, 28, 5); fill('#9aa0b8'); rr(c, -28, -24 - bob, 12, 6, 2); fill('#4a4e63'); c.fillStyle = '#ff6b6b'; c.fillRect(-27, -46 - bob, 10, 4); }
    // tail
    c.beginPath(); c.moveTo(-12, -38 - bob); c.quadraticCurveTo(-34, -36 - bob + run * 2, -44, -26 - bob); c.quadraticCurveTo(-30, -24 - bob, -10, -22 - bob); c.closePath(); fill(p.body);
    // body
    ell(c, -2, -32 - bob, 18, 16, -0.3); fill(p.body); ell(c, 5, -28 - bob, 10, 11, -0.3); c.fillStyle = p.belly; c.fill();
    for (let i = 0; i < 3; i++) { c.fillStyle = p.stripe; ell(c, -12 + i * 7, -44 - bob + i * 1.5, 2.6, 5, 0.3); c.fill(); }
    legs(true);
    // big head with jaw
    const hy = -56 - bob;
    c.beginPath(); c.moveTo(0, hy + 10); c.quadraticCurveTo(-2, hy - 12, 18, hy - 14); c.quadraticCurveTo(40, hy - 14, 42, hy + 2); c.lineTo(40, hy + 8); c.lineTo(8, hy + 12); c.closePath(); fill(p.body);
    c.beginPath(); c.moveTo(10, hy + 10); c.lineTo(38, hy + 8); c.quadraticCurveTo(36, hy + 18, 18, hy + 19); c.quadraticCurveTo(8, hy + 18, 6, hy + 12); c.closePath(); fill(p.belly);
    c.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(20 + i * 5, hy + 8); c.lineTo(22 + i * 5, hy + 12); c.lineTo(24 + i * 5, hy + 8); c.fill(); }
    if (o.dead) { c.beginPath(); c.moveTo(18, hy - 8); c.lineTo(25, hy - 1); c.moveTo(25, hy - 8); c.lineTo(18, hy - 1); c.stroke(); }
    else { ell(c, 22, hy - 4, 5, 5.5); c.fillStyle = '#fff'; c.fill(); c.stroke(); ell(c, 23.5, hy - 3.5, 2.8, 3.4); c.fillStyle = INK; c.fill(); ell(c, 24.6, hy - 5.2, 1, 1); c.fillStyle = '#fff'; c.fill(); }
    c.beginPath(); c.moveTo(16, hy - 11); c.lineTo(27, hy - 9); c.lineWidth = 3; c.stroke(); c.lineWidth = 2.4;
    ell(c, 38, hy - 4, 1.2, 1.2); c.fillStyle = INK; c.fill();
    // tiny arms
    c.beginPath(); c.moveTo(12, -34 - bob); c.lineTo(20, -30 - bob + Math.sin(t * 20) * 2); c.lineTo(19, -26 - bob); c.stroke();
    c.restore();
  }

  // Caveman. (x, y) = feet centre. o.dir: 'down' | 'up' | 'left' | 'right'. o.walk: animate legs/arms. o.push: arms forward.
  function caveman(c, x, y, s, o = {}) {
    const dir = o.dir || (o.flip ? 'left' : 'right');
    if (dir === 'left' || dir === 'right') return cavemanSide(c, x, y, s, Object.assign({}, o, { flip: dir === 'left' }));
    const t = o.t || 0, walk = o.walk ? Math.sin(t * 16) : 0, bob = o.walk ? Math.abs(Math.sin(t * 16)) * 1.5 : 0, back = dir === 'up';
    const skin = '#e9a66f', hair = '#4a2b1a', fur = '#f0a030';
    c.save(); c.translate(x, y); c.scale(s, s); c.lineJoin = 'round'; c.lineWidth = 2.2; c.strokeStyle = INK;
    const fill = col => { c.fillStyle = col; c.fill(); c.stroke(); };
    c.fillStyle = 'rgba(0,0,0,.25)'; ell(c, 0, 1, 14, 3.5); c.fill();
    // legs (alternate lifting)
    for (const k of [-1, 1]) { const lift = Math.max(0, k * walk) * 4; rr(c, k * 6 - 4, -16 - lift, 8, 15, 3); fill(skin); ell(c, k * 6, -1 - lift, 6, 3); fill('#7a4a2a'); }
    // arms: swing, or reach up/down when pushing
    for (const k of [-1, 1]) { const sw = o.push ? (back ? -10 : 6) : k * walk * 5;
      c.beginPath(); c.moveTo(k * 11, -38 - bob); c.lineTo(k * 15, -26 - bob + sw); c.lineWidth = 6; c.strokeStyle = INK; c.stroke(); c.lineWidth = 4; c.strokeStyle = skin; c.stroke(); c.lineWidth = 2.2; c.strokeStyle = INK;
      ell(c, k * 15, -25 - bob + sw, 3.6, 3.6); fill(skin); }
    // tunic
    c.beginPath(); c.moveTo(-12, -16 - bob); c.lineTo(-11, -40 - bob); c.quadraticCurveTo(0, -45 - bob, 11, -40 - bob); c.lineTo(12, -16 - bob); c.lineTo(5, -12 - bob); c.lineTo(0, -16 - bob); c.lineTo(-6, -12 - bob); c.closePath(); fill(fur);
    c.fillStyle = '#7a4a1a'; for (const [a, b2] of [[-6, -30], [5, -24], [-2, -20], [6, -36], [-7, -36], [1, -33]]) { ell(c, a, b2 - bob, 2.2, 1.6); c.fill(); }
    // head
    ell(c, 0, -52 - bob, 12, 12); fill(skin);
    if (back) { c.beginPath(); c.arc(0, -54 - bob, 13, Math.PI * 0.9, Math.PI * 2.1); c.quadraticCurveTo(10, -38 - bob, 0, -40 - bob); c.quadraticCurveTo(-10, -38 - bob, -12.8, -51 - bob); fill(hair); }
    else {
      c.beginPath(); c.moveTo(-12, -50 - bob); c.quadraticCurveTo(-13, -68 - bob, 0, -66 - bob); c.quadraticCurveTo(13, -68 - bob, 12, -50 - bob); c.quadraticCurveTo(6, -60 - bob, 0, -58 - bob); c.quadraticCurveTo(-6, -60 - bob, -12, -50 - bob); fill(hair);
      for (const k of [-1, 1]) { ell(c, k * 4.5, -53 - bob, 2.2, 2.8); c.fillStyle = INK; c.fill(); }
      c.beginPath(); c.moveTo(-8, -58 - bob); c.lineTo(-2, -57 - bob); c.moveTo(8, -58 - bob); c.lineTo(2, -57 - bob); c.stroke();
      c.beginPath(); c.moveTo(-8, -46 - bob); c.quadraticCurveTo(0, -36 - bob, 8, -46 - bob); c.quadraticCurveTo(4, -41 - bob, 0, -41 - bob); c.quadraticCurveTo(-4, -41 - bob, -8, -46 - bob); fill(hair);
    }
    c.restore();
  }
  function cavemanSide(c, x, y, s, o = {}) {
    const t = o.t || 0, walk = o.walk ? Math.sin(t * 16) : 0, bob = o.walk ? Math.abs(Math.sin(t * 16)) * 1.5 : 0;
    c.save(); c.translate(x, y); c.scale(s * (o.flip ? -1 : 1), s); c.lineJoin = 'round'; c.lineWidth = 2.2; c.strokeStyle = INK;
    const fill = col => { c.fillStyle = col; c.fill(); c.stroke(); };
    const skin = '#e9a66f', hair = '#4a2b1a', fur = '#f0a030';
    c.fillStyle = 'rgba(0,0,0,.25)'; ell(c, 0, 1, 14, 3.5); c.fill();
    for (const k of [-1, 1]) { c.save(); c.translate(k * 3, -16); c.rotate(k * walk * 0.6); rr(c, -4, 0, 8, 15, 3); fill(D.shade(skin, k < 0 ? -0.12 : 0)); ell(c, 2, 15, 6, 3); fill('#7a4a2a'); c.restore(); }
    c.save(); c.translate(0, -bob);
    c.beginPath(); c.moveTo(-12, -16); c.lineTo(-10, -40); c.quadraticCurveTo(0, -46, 12, -40); c.lineTo(13, -16); c.lineTo(4, -12); c.lineTo(-4, -16); c.lineTo(-12, -14); c.closePath(); fill(fur);
    c.fillStyle = '#7a4a1a'; for (const [a, b2] of [[-5, -30], [5, -24], [-2, -20], [7, -36], [-8, -36]]) { ell(c, a, b2, 2.2, 1.6); c.fill(); }
    const reach = o.push ? 1 : 0, sw = o.push ? 0 : walk * 4;
    c.beginPath(); c.moveTo(4, -38); c.lineTo(12 + reach * 10, -28 - reach * 3 + sw); c.lineWidth = 6; c.strokeStyle = INK; c.stroke(); c.lineWidth = 4; c.strokeStyle = skin; c.stroke(); c.lineWidth = 2.2; c.strokeStyle = INK;
    ell(c, 13 + reach * 10, -28 - reach * 3 + sw, 3.6, 3.6); fill(skin);
    ell(c, 2, -52, 12, 12); fill(skin);
    c.beginPath(); c.moveTo(-12, -50); c.quadraticCurveTo(-14, -68, 2, -66); c.quadraticCurveTo(16, -68, 14, -56); c.quadraticCurveTo(8, -60, 2, -58); c.quadraticCurveTo(-6, -58, -8, -48); c.closePath(); fill(hair);
    c.beginPath(); c.moveTo(-8, -46); c.quadraticCurveTo(2, -36, 12, -46); c.quadraticCurveTo(8, -40, 2, -40); c.quadraticCurveTo(-4, -40, -8, -46); fill(hair);
    ell(c, 8, -53, 2.4, 2.8); c.fillStyle = INK; c.fill(); c.beginPath(); c.moveTo(4, -58); c.lineTo(11, -57); c.stroke();
    ell(c, 13, -50, 2.4, 2); fill(skin);
    c.restore(); c.restore();
  }
  // Round boulder
  function boulder(c, x, y, r, t = 0, lit = false) {
    c.save(); c.translate(x, y);
    c.fillStyle = 'rgba(0,0,0,.28)'; ell(c, 2, r * 0.85, r * 0.9, r * 0.22); c.fill();
    const g = c.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r); g.addColorStop(0, lit ? '#d7e3f0' : '#b9b3a8'); g.addColorStop(1, lit ? '#6b7f99' : '#6d665c');
    c.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, rr2 = r * (0.9 + ((i * 37) % 7) / 60); c.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } c.closePath();
    c.fillStyle = g; c.fill(); c.strokeStyle = INK; c.lineWidth = r * 0.07; c.stroke();
    c.strokeStyle = 'rgba(40,30,20,.45)'; c.lineWidth = r * 0.05; c.beginPath(); c.moveTo(-r * 0.3, -r * 0.1); c.lineTo(0, r * 0.15); c.lineTo(r * 0.25, r * 0.05); c.stroke();
    c.fillStyle = 'rgba(120,170,80,.7)'; ell(c, -r * 0.2, -r * 0.6, r * 0.3, r * 0.12); c.fill();
    if (lit) { c.strokeStyle = '#7ee0ff'; c.lineWidth = r * 0.06; c.shadowColor = '#7ee0ff'; c.shadowBlur = r * 0.6; c.beginPath(); c.moveTo(-r * 0.3, r * 0.1); c.lineTo(0, -r * 0.3); c.lineTo(r * 0.3, r * 0.1); c.stroke(); c.shadowBlur = 0; }
    c.restore();
  }

  // Futuristic pilot in a flight suit with a glowing visor and jetpack. (x, y) = feet centre.
  function astro(c, x, y, s, o = {}) {
    const t = o.t || 0, pose = o.pose || 'run', run = pose === 'run' ? Math.sin(t * 16) : 0, bob = pose === 'run' ? Math.abs(Math.sin(t * 16)) * 2 : 0;
    const suit = '#e8eef7', trim = '#2fd3e8', dark = '#2a3346', visor = '#36f0ff';
    c.save(); c.translate(x, y); c.rotate(o.rot || 0); c.scale(s, s); c.lineJoin = 'round'; c.lineWidth = 2.2; c.strokeStyle = INK;
    const fill = col => { c.fillStyle = col; c.fill(); c.stroke(); };
    const leg = (k, near) => { c.save(); c.translate(k * 4, -26 - bob); c.rotate(pose === 'jet' ? (near ? 0.35 : 0.55) : k * run * 0.6);
      rr(c, -5, 0, 10, 22, 4); fill(near ? suit : D.shade(suit, -0.15)); c.fillStyle = trim; c.fillRect(-5, 9, 10, 3); rr(c, -6, 19, 14, 7, 3); fill(dark); c.restore(); };
    leg(-1, false);
    // jetpack
    rr(c, -24, -60 - bob, 14, 30, 5); fill('#c9d2e3'); rr(c, -22, -32 - bob, 5, 6, 2); fill(dark); rr(c, -16, -32 - bob, 5, 6, 2); fill(dark);
    c.fillStyle = trim; c.fillRect(-21, -54 - bob, 8, 3);
    if (pose === 'jet') for (const fx of [-19.5, -13.5]) { const fl = 10 + Math.random() * 8; const g = c.createLinearGradient(0, -26 - bob, 0, -26 - bob + fl);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, '#7ef3ff'); g.addColorStop(1, 'rgba(47,211,232,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(fx - 3, -26 - bob); c.lineTo(fx + 3, -26 - bob); c.lineTo(fx, -26 - bob + fl); c.fill(); }
    // torso
    rr(c, -11, -60 - bob, 22, 36, 8); fill(suit);
    c.fillStyle = dark; c.fillRect(-11, -36 - bob, 22, 4); c.fillStyle = trim; c.beginPath(); c.moveTo(-2, -58 - bob); c.lineTo(6, -48 - bob); c.lineTo(-2, -38 - bob); c.fill();
    ell(c, 4, -46 - bob, 3, 3); c.fillStyle = '#ffcf3f'; c.fill();
    leg(1, true);
    // arm
    c.save(); c.translate(4, -54 - bob); c.rotate(pose === 'jet' ? -0.3 : -run * 0.5); rr(c, -4, 0, 8, 18, 4); fill(suit); rr(c, -4.5, 15, 9, 6, 3); fill(dark); c.restore();
    // helmet
    ell(c, 2, -72 - bob, 13, 13); fill(suit);
    c.beginPath(); c.moveTo(-1, -78 - bob); c.quadraticCurveTo(16, -80 - bob, 15, -70 - bob); c.quadraticCurveTo(14, -63 - bob, 2, -65 - bob); c.closePath();
    const vg = c.createLinearGradient(0, -80 - bob, 0, -64 - bob); vg.addColorStop(0, '#b8fbff'); vg.addColorStop(1, '#0f8fa8'); c.fillStyle = o.dead ? '#556' : vg; c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.75)'; ell(c, 8, -75 - bob, 3, 1.4, -0.2); c.fill();
    c.fillStyle = trim; c.fillRect(-12, -74 - bob, 4, 7); c.beginPath(); c.moveTo(-8, -84 - bob); c.lineTo(-6, -92 - bob); c.stroke(); ell(c, -6, -93 - bob, 2, 2); c.fillStyle = '#ff6b6b'; c.fill();
    c.restore();
  }
  return { INK, rr, sky, ell, shade, pal, dino, gem, text, mono, ptero, rex, caveman, boulder, astro };
})();
