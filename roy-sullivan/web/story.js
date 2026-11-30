// Shot plan for "Roy Sullivan: Disambar Petir 7 Kali" — timed to voice.mp3 (69.799 s, 30 fps).
// Sentences: S1 0.00-3.86 | S2 4.36-7.87 | S3 8.57-14.27 | S4 14.81-19.39 |
// S5 20.04-27.04 | S6 27.20-31.13 | S7 31.55-37.42 | S8 37.55-40.85 | S9 41.38-49.51 |
// S10 49.73-57.65 | S11 58.41-59.93 | S12 60.53-63.49 | S13 63.72-69.65
export const FPS = 30, TOTAL = 2094, DECK = 6;
export const SHOTS = [
  { id: 'hook', a: 0, b: 115, light: 'storm' },
  { id: 'intro', a: 130, b: 236, light: 'day' },
  { id: 'tower', a: 257, b: 581, light: 'storm' },
  { id: 'truck', a: 601, b: 933, light: 'storm' },
  { id: 'montage', a: 946, b: 1122, light: 'storm' },
  { id: 'fishing', a: 1126, b: 1485, light: 'dusk' },
  { id: 'count', a: 1492, b: 1729, light: 'day' },
  { id: 'record', a: 1752, b: 1904, light: 'golden' },
  { id: 'payoff', a: 1911, b: 2093, light: 'dusk' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));

// ---------- lights ----------
export const LIGHTS = {
  day: { az: 140, el: 46, sky: '#c4d6f2', ground: '#8a8262', hemi: 1.15, sun: '#fff1dc', sunI: 2.5, fog: '#cadcf0', fogNear: 70, fogFar: 900,
    skyTop: '#3f80d4', skyHor: '#c3daf2', sat: 1.1, vig: 0.2, shadowExt: 18 },
  golden: { az: 8, el: 9, sky: '#9a90c8', ground: '#6a4c40', hemi: 1.0, sun: '#ffb46c', sunI: 2.9, fog: '#f0b88c', fogNear: 60, fogFar: 760,
    skyTop: '#6f6eb0', skyHor: '#ffc27e', sunDisc: '#fff0c8', sunSize: 0.0035, sat: 1.12, gain: '#fff2e2', vig: 0.26, shadowExt: 18 },
  night: { az: 200, el: 32, sky: '#1a2340', ground: '#232338', hemi: 0.6, sun: '#a8c0ff', sunI: 1.0, fog: '#1c2440', fogNear: 60, fogFar: 700,
    skyTop: '#0d1430', skyHor: '#2c3a5e', sunDisc: '#e8eeff', sunSize: 0.004, sat: 1.05, vig: 0.35, shadowExt: 18 },
  storm: { az: 200, el: 22, sky: '#3a4152', ground: '#2e3338', hemi: 0.7, sun: '#c8d0e0', sunI: 1.3, fog: '#454c5c', fogNear: 55, fogFar: 650,
    skyTop: '#1c2230', skyHor: '#5d6578', sunDisc: '#dfe6f2', sunSize: 0.002, sat: 1.02, vig: 0.3, shadowExt: 18 },
  dusk: { az: 260, el: 12, sky: '#7a6a9a', ground: '#5a4a44', hemi: 0.95, sun: '#ff9a7a', sunI: 2.4, fog: '#c98a7a', fogNear: 60, fogFar: 760,
    skyTop: '#54486e', skyHor: '#ff9a7a', sunDisc: '#fff0c8', sunSize: 0.004, sat: 1.12, gain: '#ffe8dc', vig: 0.26, shadowExt: 18 },
};
export const lightFor = (S, f) => {
  const L = { ...LIGHTS[S.light] };
  if (S.id === 'hook') L.shadowExt = lerp(8, 45, smooth(ramp(f, 14, 58)));
  if (S.id === 'payoff') { L.shadowExt = 22; }
  return L;
};

// ---------- cameras ----------
const CAMS = {
  // Round A fixes: hook/intro/count cameras pulled closer (Roy was tiny);
  // tower end now looks at Roy's run end (-5.5,-2) instead of past him;
  // truck cameras track the truck's x so it never sits at the frame edge;
  // montage is HOLD per beat with a fast 6-frame whip between beats
  // (round A: the continuous whip left mid-beat frames looking at empty valley).
  hook: [
    { f: 0, pos: [0, 9, 16], look: [0, 8, -2], fov: 48 },
    { f: 115, pos: [0, 8.5, 13], look: [0, 8, -2], fov: 46 },
  ],
  intro: [
    { f: 130, pos: [0, 9.5, 16], look: [0, 7.2, 1], fov: 46 },
    { f: 236, pos: [0, 9, 14], look: [0, 7.2, 1], fov: 46 },
  ],
  tower: [
    { f: 257, pos: [-4, 10, 4], look: [-10, 11, -18], fov: 46 },
    { f: 430, pos: [-6, 9.5, 0], look: [-10, 10, -18], fov: 44 },
    { f: 581, pos: [-2, 8.5, 6], look: [-5.5, 7, -2], fov: 44 },
  ],
  truck: [
    { f: 601, pos: [-10, 8.5, 16], look: [-10, 7, 6], fov: 44 },
    { f: 700, pos: [-6, 8.5, 15], look: [-4, 7, 6], fov: 44 },
    { f: 780, pos: [2, 8.5, 15], look: [6, 7, 6], fov: 44 },
    { f: 933, pos: [5, 8, 13], look: [6, 7, 6], fov: 44 },
  ],
  // Round C: montage beats 1-2 moved OUT of the houses (Roy was inside the
  // house/guardhouse meshes); fishing camera now aims at Roy on the bank
  // (round B: Roy sat 16 deg off the 9:16 horizontal axis = off-frame).
  montage: [
    { f: 946, pos: [-9, 8.5, 5], look: [-11, 7, -2], fov: 44 },
    { f: 984, pos: [-9, 8.5, 5], look: [-11, 7, -2], fov: 44 },
    { f: 990, pos: [6, 8.5, 0], look: [8, 7, -6.5], fov: 44 },
    { f: 1028, pos: [6, 8.5, 0], look: [8, 7, -6.5], fov: 44 },
    { f: 1034, pos: [-2, 8.5, 14], look: [0, 7, 6], fov: 44 },
    { f: 1072, pos: [-2, 8.5, 14], look: [0, 7, 6], fov: 44 },
    { f: 1078, pos: [10, 8.5, 10], look: [12, 7, 2], fov: 44 },
    { f: 1116, pos: [10, 8.5, 10], look: [12, 7, 2], fov: 44 },
    { f: 1122, pos: [11, 8.5, 9], look: [12, 7, 2], fov: 44 },
  ],
  // Round D: fishing end camera pulled back so Roy (5 m away in round C)
  // no longer fills the right edge cut off, and the bear stays in frame.
  fishing: [
    { f: 1126, pos: [5, 8.5, 9], look: [12, 7, 1], fov: 46 },
    { f: 1485, pos: [7, 8, 6], look: [12, 7, 1], fov: 44 },
  ],
  count: [
    { f: 1492, pos: [0, 10, 18], look: [0, 7.5, 0], fov: 46 },
    { f: 1729, pos: [0, 12, 22], look: [0, 7.5, 0], fov: 44 },
  ],
  record: [
    { f: 1752, pos: [0, 10, 18], look: [0, 7.2, 2], fov: 44 },
    { f: 1904, pos: [0, 9, 15], look: [0, 7.2, 2], fov: 46 },
  ],
  payoff: [
    { f: 1911, pos: [0, 10, 20], look: [0, 7.2, 3], fov: 48, roll: 0 },
    { f: 2093, pos: [0, 8, 12], look: [0, 7.2, 3], fov: 44, roll: 3 },
  ],
};
const KICKS = [{ f: 1911, a: 0.04 }, { f: 810, a: 0.06 }, { f: 1330, a: 0.06 }, { f: 480, a: 0.05 }];
const FLASHES = [[257, 6], [601, 6], [990, 3], [1034, 3], [1078, 3], [1126, 6], [800, 4], [1330, 4]];
export const camAt = (f) => {
  const S = shotAt(f), K = CAMS[S.id];
  let c;
  if (f <= K[0].f) c = { ...K[0] };
  else if (f >= K[K.length - 1].f) c = { ...K[K.length - 1] };
  else for (let i = 0; i < K.length - 1; i++) if (f >= K[i].f && f <= K[i + 1].f) {
    const t = smooth((f - K[i].f) / (K[i + 1].f - K[i].f)), a = K[i], b = K[i + 1];
    c = { pos: lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t), roll: lerp(a.roll || 0, b.roll || 0, t) };
  }
  for (const k of KICKS) { const d = f - k.f; if (d >= 0 && d < 7) { const s = (d % 2 ? -1 : 1) * k.a * (1 - d / 7); c.look = [c.look[0], c.look[1] + s * 3, c.look[2] + s * 2]; c.roll = (c.roll || 0) + s * 20; } }
  c.flash = 0;
  for (const [a, n] of FLASHES) if (f >= a && f < a + n) c.flash = (1 - (f - a) / n) * 0.85;
  if (S.id === 'tower') c.shadowAt = [-10, 8, -16];
  if (S.id === 'truck') c.shadowAt = [0, 7, 6];
  if (S.id === 'fishing') c.shadowAt = [12, 7, 0];
  return c;
};

// ---------- lens ----------
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const S = shotAt(f), C = camAt(f);
  switch (S.id) {
    case 'hook': return { focus: dist(C.pos, C.look), cinf: 4 };
    case 'intro': return { focus: dist(C.pos, C.look), cinf: 5 };
    case 'tower': return { focus: dist(C.pos, [-10, 10, -18]), cinf: 8 };
    case 'truck': return { focus: dist(C.pos, [2, 7, 6]), cinf: 8 };
    case 'montage': return { focus: dist(C.pos, C.look), cinf: 6 };
    case 'fishing': return { focus: dist(C.pos, [12, 7, 0]), cinf: 9 };
    case 'count': return { focus: dist(C.pos, [0, 7.5, 0]), cinf: 5 };
    case 'record': return { focus: dist(C.pos, [0, 7.2, 2]), cinf: 10 };
    case 'payoff': return { focus: dist(C.pos, [0, 7.2, 3]), cinf: 6 };
  }
  return { focus: 10, cinf: 0 };
};

// ---------- world state ----------
export const worldAt = (f) => {
  const S = shotAt(f);
  return {
    towerRun: S.id === 'tower' ? smooth(ramp(f, 480, 570)) : 0,
    truck: S.id === 'truck' ? smooth(ramp(f, 620, 780)) : 0,
    boltTruck: S.id === 'truck' && f >= 800 && f < 830 ? 1 - (f - 800) / 30 : 0,
    boltFish: S.id === 'fishing' && f >= 1330 && f < 1360 ? 1 - (f - 1330) / 30 : 0,
    boltHook: S.id === 'hook' ? (f % 48 < 6 ? 1 - (f % 48) / 6 : 0) : 0,
  };
};

// ---------- actors (2D cards) ----------
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const R = (T, who, o, pos, extra = {}) => ({ key: who + JSON.stringify(o), draw: (p) => T.romanFront(p, who, o), x: pos[0], y: pos[1], z: pos[2], ...extra });
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
const card = (T, fn, key, pos, extra = {}) => ({ key, draw: (p) => T[fn](p), x: pos[0], y: pos[1], z: pos[2], blob: false, shadow: true, ...extra });

export const actorsAt = (f, T) => {
  const S = shotAt(f), W = worldAt(f), out = [];
  const tint = S.light === 'golden' ? '#ffe2c8' : S.light === 'storm' ? '#c8cdd8' : S.light === 'dusk' ? '#ffd8c0' : '#ffffff';
  switch (S.id) {
    case 'hook': {
      // giant bolt behind Roy, flickering with the storm
      // Round D: bolt moved left/forward of the pine canopies (round C: the
      // pine at (2,-8) hid it behind its canopy) so it reads over Roy.
      out.push(card(T, 'boltCard', 'bolt-big', [-3, DECK + 5, -4], { s: 2.4, alpha: 0.7 + 0.3 * W.boltHook, tint: '#ffe9a8' }));
      out.push(R(T, 'roy', { seed: 31, expr: 'stern', facing: 1, blink: blinkAt(f, 31) }, [0, DECK, 2], { tint }));
      break;
    }
    case 'intro': {
      out.push(R(T, 'roy', { seed: 31, R: 'wave', expr: 'smile', wv: q(f * 0.5, 1), blink: blinkAt(f, 31) }, [0, DECK, 3], { tint }));
      out.push(R(T, 'hiker', { seed: 32, expr: 'grin', facing: -1, blink: blinkAt(f, 32) }, [2.6, DECK, 1.5], { tint }));
      break;
    }
    case 'tower': {
      // Roy runs out of the burning tower toward the camera as the bolt hits
      const rx = -10 + W.towerRun * 4.5, rz = -14 + W.towerRun * 12;
      out.push(R(T, 'roy', { seed: 31, expr: f < 480 ? 'nervous' : 'shock', facing: 1, step: W.towerRun > 0 ? (f % 12) / 12 : 0, blink: blinkAt(f, 31) }, [rx, DECK, rz], { tint }));
      if (f >= 470) out.push(card(T, 'boltCard', 'bolt-tower', [-10, DECK + 6, -18], { s: 2.2, alpha: f < 486 ? 1 : 0.4, tint: '#ffe9a8' }));
      break;
    }
    case 'truck': {
      const tx = -14 + W.truck * 20;
      out.push(card(T, 'truckCard', 'truck', [tx, DECK, 6], { s: 1.3, tint }));
      if (W.boltTruck > 0) out.push(card(T, 'boltCard', 'bolt-truck', [tx + 0.5, DECK + 4, 5], { s: 1.8, alpha: W.boltTruck, tint: '#ffe9a8' }));
      if (f >= 830) {
        // Roy slumped in FRONT of the stopped truck, on the camera axis
        // (round A: beside the truck he was 3.2 m off-axis = out of frame)
        out.push(R(T, 'roy', { seed: 31, expr: 'nervous', facing: 1, tilt: 6, blink: blinkAt(f, 31) }, [6, DECK, 4.5], { tint }));
      }
      break;
    }
    case 'montage': {
      // one beat per place; a bolt flashes at each beat's start
      const beats = [
        { a: 946, pos: [-11, DECK, -2], expr: 'shock' },
        { a: 990, pos: [8, DECK, -6.5], expr: 'shock' },
        { a: 1034, pos: [0, DECK, 6], expr: 'nervous' },
        { a: 1078, pos: [12, DECK, 2], expr: 'shock' },
      ];
      const bi = Math.min(3, Math.floor((f - 946) / 44));
      const b = beats[bi];
      out.push(R(T, 'roy', { seed: 31, expr: b.expr, facing: 1, blink: blinkAt(f, 31) }, b.pos, { tint }));
      if ((f - b.a) < 12) out.push(card(T, 'boltCard', 'bolt-mont' + bi, [b.pos[0] + 0.5, DECK + 4, b.pos[2] - 1], { s: 1.6, alpha: 1 - (f - b.a) / 12, tint: '#ffe9a8' }));
      break;
    }
    case 'fishing': {
      // Roy on the grassy bank at the lake's near edge (round A: he stood
      // in the lake plane and the 1977 sign blocked the camera)
      out.push(R(T, 'roy', { seed: 31, R: 'reach', expr: f < 1330 ? 'smile' : 'shock', facing: 1, blink: blinkAt(f, 31) }, [12, DECK, 1.5], { tint }));
      if (W.boltFish > 0) out.push(card(T, 'boltCard', 'bolt-fish', [12, DECK + 4.5, -2], { s: 1.9, alpha: W.boltFish, tint: '#ffe9a8' }));
      if (f >= 1400) out.push(card(T, 'bearCard', 'bear', [14, DECK, 0], { s: 0.9, tint }));
      break;
    }
    case 'count': {
      out.push(R(T, 'roy', { seed: 31, expr: 'grin', facing: 1, blink: blinkAt(f, 31) }, [0, DECK, 3], { tint }));
      // seven bolts light up one by one across the sky
      for (let i = 0; i < 7; i++) {
        if (f >= 1492 + i * 30) out.push(card(T, 'boltCard', 'bolt-count' + i, [-6 + i * 2, DECK + 5.5, -4], { s: 1.0, alpha: 0.95, tint: '#ffe9a8' }));
      }
      break;
    }
    case 'record': {
      out.push(R(T, 'roy', { seed: 31, expr: 'smile', facing: 1, blink: blinkAt(f, 31) }, [-0.8, DECK, 3], { tint }));
      out.push(card(T, 'bookCard', 'guinness', [1.8, DECK, 2.5], { s: 0.9, tint }));
      break;
    }
    case 'payoff': {
      out.push(R(T, 'roy', { seed: 31, R: 'point', expr: 'smile', facing: 1, blink: blinkAt(f, 31) }, [0, DECK, 3], { tint }));
      break;
    }
  }
  return out;
};

// ---------- 2D effects ----------
const FX = (key, draw, pos, s, extra = {}) => ({ key, draw, x: pos[0], y: pos[1], z: pos[2], s, blob: false, shadow: false, order: 5, ...extra });
export const fxAt = (f, T) => {
  const S = shotAt(f), W = worldAt(f), out = [];
  if (S.light === 'storm') { // rain streaks
    for (let i = 0; i < 14; i++) {
      const t = ((f * 0.06 + i * 0.071) % 1);
      const x = -10 + ((i * 2.7 + f * 0.05) % 20), y = DECK + 12 - t * 11, z = -4 + (i % 5) * 2.5;
      out.push(FX('rain' + i, (p) => { p.stroke([[300, 400], [280, 620]], 7, '#b8c8e0'); }, [x, y, z], 0.5));
    }
  }
  if (S.id === 'tower' && f >= 470) { // fire + smoke from the burning tower cabin
    for (let i = 0; i < 3; i++) {
      const t = ((f * 0.03 + i / 3) % 1);
      out.push(FX('fire' + i, (p) => T.fxDust(p, t, '#e8802a'), [-10 + (i - 1) * 0.8, DECK + 9.5 + t * 1.6, -18], 0.5 + t * 0.5));
      out.push(FX('smoke' + i, (p) => T.fxDust(p, t, '#5a5a60'), [-10 + (i - 1) * 1.1, DECK + 11 + t * 2, -18], 0.6 + t * 0.6));
    }
  }
  if (S.id === 'truck' && f >= 830) { // smoke from Roy's singed hair
    const t = ((f * 0.04) % 1);
    out.push(FX('hairsmoke', (p) => T.fxDust(p, t, '#8a8a90'), [6, DECK + 2.4 + t * 0.8, 4.5], 0.25 + t * 0.25));
  }
  if (S.id === 'intro' || S.id === 'count') { // leaves drifting over the valley
    for (let i = 0; i < 8; i++) {
      const t = ((f * 0.012 + i / 8) % 1), cols = ['#8fb86a', '#e8c268', '#ffffff'];
      const x = -8 + t * 16 + Math.sin(i * 3.1) * 0.6, y = DECK + 3.2 - t * 3.4 + Math.sin(t * 9 + i) * 0.25, z = -1.5 + i * 0.45;
      out.push(FX('leaf' + i % 3, (p) => T.fxLeaf(p, cols[i % 3]), [x, y, z], 0.12, { roll: q(t * 8 + i, 1) }));
    }
  }
  if (S.id === 'fishing') { // lake sparkles
    for (let i = 0; i < 6; i++) {
      const t = ((f * 0.02 + i * 0.16) % 1);
      out.push(FX('spark' + i, (p) => { p.ell(300, 500, 20, 20, '#ffd9a0', 0); p.ell(300, 500, 44, 44, '#ffd9a055', 0); }, [12 + i * 1.2, DECK + 0.3 + Math.sin(f * 0.1 + i) * 0.1, -6 + (i % 3)], 0.12 + 0.05 * Math.sin(f * 0.2 + i)));
    }
  }
  if (S.id === 'record') { // golden motes
    for (let i = 0; i < 7; i++) {
      const t = ((f * 0.015 + i * 0.14) % 1);
      out.push(FX('mote' + i, (p) => { p.ell(300, 500, 22, 22, '#ffe9a8', 0); }, [Math.sin(i * 2.7 + f * 0.03) * 5, DECK + 1.5 + Math.sin(f * 0.05 + i) * 0.8, -2 + Math.cos(i * 1.9 + f * 0.02) * 3], 0.14));
    }
  }
  return out;
};
