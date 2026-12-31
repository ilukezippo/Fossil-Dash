/* Graphics quality: Low / High / Ultra. Picked per device the first time (phones and tablets: High,
   computers: Ultra, no WebGL 2: Low) and changeable in Settings. Read by the effects (fx.js), the shared
   geometry kit and the character models, so it loads before them. */
const Quality = (() => {
  const KEY = 'fossil.gfx', LEVELS = ['low', 'high', 'ultra'];
  const PRESETS = {
    //        post effects    MSAA     mirror res  particles  model detail  curve detail  terrain grid  rays taps  pixel ratio
    low:   { post: false, msaa: 0, reflect: 0,    particles: 0.35, subdiv: 0, seg: 1,   terrain: 72,  rays: 0,  dpr: 1.25, detail: false },
    high:  { post: true,  msaa: 2, reflect: 0.35, particles: 0.65, subdiv: 1, seg: 1.6, terrain: 128, rays: 40, dpr: 1.75, detail: false },
    ultra: { post: true,  msaa: 4, reflect: 0.6,  particles: 1,    subdiv: 1, seg: 2.4, terrain: 200, rays: 64, dpr: 2,    detail: true },
  };
  function auto() {
    let gl2 = false; try { gl2 = !!document.createElement('canvas').getContext('webgl2'); } catch (e) {}
    if (!gl2) return 'low';
    const touch = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 900);
    return touch ? 'high' : 'ultra';
  }
  let level = null; try { level = localStorage.getItem(KEY); } catch (e) {}
  const chosen = LEVELS.includes(level);
  if (!chosen) level = auto();
  return {
    LEVELS, get level() { return level; }, get chosen() { return chosen; }, get P() { return PRESETS[level]; },
    label: l => ({ low: 'Low', high: 'High', ultra: 'Ultra' })[l || level],
    // Changing the level rebuilds models and geometry, so the page reloads.
    set(l) { if (!LEVELS.includes(l)) return; try { localStorage.setItem(KEY, l); } catch (e) {} location.reload(); },
    next() { return LEVELS[(LEVELS.indexOf(level) + 1) % LEVELS.length]; },
  };
})();
