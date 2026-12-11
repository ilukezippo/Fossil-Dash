/* The playable dinosaurs: 3D models from src/models, animated by models.js.
   Origin at the feet, facing +x. */
const FossilChars = (() => {
  const { T, G, part, pivot, outline } = TK;
  const CHARS = [
    { id: 'pip', name: 'Pip', kind: 'Tyrannosaur', price: 0, ability: 'Lucky', desc: 'Power-ups show up twice as often.',
      pal: { body: '#5fd38f', belly: '#e4f9cf', dark: '#2f8a5e', accent: '#ff8a5c', spot: '#49b876' } },
    { id: 'rexa', name: 'Rexa', kind: 'Raptor', price: 150, ability: 'Double jump', desc: 'Always has a second jump in the air.',
      pal: { body: '#9479f5', belly: '#ece6ff', dark: '#4b36a8', accent: '#ffcf3f', spot: '#6f55d8' } },
    { id: 'sol', name: 'Sol', kind: 'Stegosaurus', price: 250, ability: 'Magnet', desc: 'Pulls in embers from three metres away.',
      pal: { body: '#f6a945', belly: '#fff0d4', dark: '#b06a1c', accent: '#22b5a3', spot: '#e08a2a' } },
    { id: 'bo', name: 'Bo', kind: 'Brachiosaur', price: 350, ability: 'Thick hide', desc: 'Starts every run with a shield. It grows back after 40 seconds.',
      pal: { body: '#5a9be0', belly: '#dcecff', dark: '#28589a', accent: '#ffd166', spot: '#4483c8' } },
    { id: 'zephyr', name: 'Zephyr', kind: 'Pterosaur', price: 450, ability: 'Glide', desc: 'Hold jump while falling to glide over gaps.',
      pal: { body: '#f07a98', belly: '#ffe4ec', dark: '#a83a5a', accent: '#7ee0ff', spot: '#dc5f80' } },
    { id: 'tank', name: 'Tank', kind: 'Triceratops', price: 600, ability: 'Charge', desc: 'Press ability to smash through ground obstacles for one second. Recharges in 6 seconds.',
      pal: { body: '#e0574f', belly: '#ffe0d6', dark: '#8f2a28', accent: '#f6e7c8', spot: '#c4433c' } },
    { id: 'kobi', name: 'Moss', kind: 'Ankylosaurus', price: 800, ability: 'Armor plating', desc: 'Rocks, cacti, spikes and boulders bounce off the armor.',
      pal: { body: '#3f9a8a', belly: '#f0dcb0', dark: '#23665a', accent: '#f0d9a8', spot: '#2f7f72' } },
  ];
  const byId = id => CHARS.find(c => c.id === id) || CHARS[0];
  const ART_ID = { pip: 'pip', rexa: 'rexa', sol: 'sol', bo: 'bo', zephyr: 'ptero', tank: 'tank', kobi: 'kobi' };
  function build(id) {
    const c = byId(id), rig = Models.create(ART_ID[c.id]);
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.add(rig.root);
    return { root, body, sprite: rig, rig, id: c.id, legs: [], wings: [] };
  }
  // Maps a game's player state onto the animation system. vy is up-positive in world units per second.
  function animate(R, s) {
    const fly = R.id === 'zephyr';
    const mode = s.mode || (s.dead ? 'dead' : s.onGround ? 'run' : fly ? (s.gliding ? 'glide' : 'fly') : 'air');
    R.rig.update({ dt: s.dt, mode, speed: s.speed ?? (s.onGround ? 1.15 : 0), vy: s.vy ?? (s.vyUp ? 6 : -6), yaw: s.yaw ?? 0, duck: s.duck, charge: s.charge,
      flapRate: fly ? (s.onGround ? 4 : s.gliding ? 0.6 : 5) : undefined, look: s.look });
    R.body.scale.set(1, s.duck ? 0.78 : 1, 1);
  }
  return { CHARS, byId, build, animate };
})();
