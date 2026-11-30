// Shot plan for "Lawang Sewu" — timed to voice.mp3 (60.996 s, 30 fps).
// Sentences: S1 0.00-4.82 | S2 5.34-13.84 | S3 14.44-21.05 | S4 21.61-25.21 |
// S5 25.74-29.95 | S6 30.52-34.90 | S7 35.42-40.49 | S8 41.07-48.79 | S9 49.26-60.79
export const FPS = 30, TOTAL = 1830, DECK = 6;
export const SHOTS = [
  { id: 'hook', a: 0, b: 144, light: 'day' },
  { id: 'count', a: 145, b: 415, light: 'day' },
  { id: 'build', a: 416, b: 631, light: 'golden' },
  { id: 'day', a: 632, b: 799, light: 'day' },
  { id: 'night', a: 800, b: 1046, light: 'night' },
  { id: 'prison', a: 1047, b: 1214, light: 'night' },
  { id: 'battle', a: 1215, b: 1463, light: 'golden' },
  { id: 'payoff', a: 1464, b: 1829, light: 'golden' },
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
};
export const lightFor = (S, f) => {
  const L = { ...LIGHTS[S.light] };
  if (S.id === 'hook') L.shadowExt = lerp(8, 45, smooth(ramp(f, 14, 58)));
  if (S.id === 'payoff') { L.shadowExt = 22; }
  return L;
};

// ---------- cameras ----------
const CAMS = {
  hook: [
    { f: 0, pos: [0, 14, 30], look: [0, 7.5, -8], fov: 50 },
    { f: 72, pos: [0, 12, 26], look: [0, 7.5, -6], fov: 47 },
    { f: 144, pos: [0, 11, 24], look: [0, 7.5, -6], fov: 46 },
  ],
  count: [
    { f: 145, pos: [-5, 8.2, 5], look: [-5, 8, -10.5], fov: 42 },
    { f: 280, pos: [0, 8.5, 4], look: [0, 9.5, -10.5], fov: 41 },
    { f: 415, pos: [4, 8.8, 3], look: [0, 11.5, -10.5], fov: 40 },
  ],
  build: [
    { f: 416, pos: [0, 10, 20], look: [0, 8, -10], fov: 46 },
    { f: 631, pos: [0, 12, 26], look: [0, 8, -10], fov: 48 },
  ],
  day: [
    { f: 632, pos: [0, 7.8, 14], look: [0, 7.4, 3.5], fov: 44 },
    { f: 799, pos: [0, 7.7, 13], look: [0, 7.4, 3.5], fov: 42 },
  ],
  night: [
    { f: 800, pos: [0, 8.4, 13.5], look: [0, 8, -4], fov: 46 },
    { f: 1046, pos: [0, 8.2, 12.5], look: [0, 8, -4], fov: 44 },
  ],
  prison: [
    { f: 1047, pos: [21, 8.5, 12], look: [21, 7.3, 0], fov: 48 },
    { f: 1214, pos: [21, 8.2, 10.5], look: [21, 7.2, 0], fov: 46 },
  ],
  battle: [
    { f: 1215, pos: [7, 7.3, 8], look: [14, 6.8, 4], fov: 42, roll: 0 },
    { f: 1463, pos: [9, 7.1, 6.5], look: [14, 6.8, 4], fov: 40, roll: 2 },
  ],
  payoff: [
    { f: 1464, pos: [0, 12, 26], look: [0, 7, -8], fov: 48, roll: 0 },
    { f: 1829, pos: [0, 14, 30], look: [0, 7, -8], fov: 48, roll: 3 },
  ],
};
const KICKS = [{ f: 1712, a: 0.04 }, { f: 1320, a: 0.05 }];
const FLASHES = [[416, 6], [800, 6], [1215, 6]];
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
  if (S.id === 'prison') c.shadowAt = [21, 7, 0];
  if (S.id === 'battle') c.shadowAt = [14, 7, 4];
  return c;
};

// ---------- lens ----------
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const S = shotAt(f), C = camAt(f);
  switch (S.id) {
    case 'hook': return { focus: dist(C.pos, C.look), cinf: 4 };
    case 'count': return { focus: dist(C.pos, C.look), cinf: 8 };
    case 'build': return { focus: dist(C.pos, [0, 8, -10]), cinf: 7 };
    case 'day': return { focus: dist(C.pos, [0, 7.4, 3.5]), cinf: 8 };
    case 'night': return { focus: dist(C.pos, [0, 8, -4]), cinf: 6 };
    case 'prison': return { focus: dist(C.pos, [21, 7.3, 0]), cinf: 12 };
    case 'battle': return { focus: dist(C.pos, [14, 6.9, 4]), cinf: 9 };
    case 'payoff': return { focus: dist(C.pos, [0, 7.4, 3.5]), cinf: 5 };
  }
  return { focus: 10, cinf: 0 };
};

// ---------- world state ----------
export const worldAt = (f) => {
  const S = shotAt(f);
  return { train: S.id === 'build' ? smooth(ramp(f, 430, 580)) : 0 };
};

// ---------- actors (2D cards) ----------
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const R = (T, who, o, pos, extra = {}) => ({ key: who + JSON.stringify(o), draw: (p) => T.romanFront(p, who, o), x: pos[0], y: pos[1], z: pos[2], ...extra });
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
const card = (T, fn, key, pos, extra = {}) => ({ key, draw: (p) => T[fn](p), x: pos[0], y: pos[1], z: pos[2], blob: false, shadow: true, ...extra });

export const actorsAt = (f, T) => {
  const S = shotAt(f), out = [];
  const tint = S.light === 'golden' ? '#ffe2c8' : S.light === 'night' ? '#c8d4f0' : '#ffffff';
  switch (S.id) {
    case 'hook': {
      out.push(R(T, 'pemandu', { seed: 21, R: 'wave', expr: 'smile', wv: q(f * 0.5, 1), blink: blinkAt(f, 21) }, [0, DECK, 3.5], { tint }));
      out.push(R(T, 'civA', { seed: 22, R: 'thumb', expr: 'grin', facing: -1, blink: blinkAt(f, 22) }, [-3, DECK, 2.5], { tint }));
      out.push(R(T, 'civB', { seed: 23, L: 'wave', expr: 'smile', facing: 1, wv: q(f * 0.45 + 2, 1), blink: blinkAt(f, 23) }, [3, DECK, 1.5], { tint }));
      break;
    }
    case 'count': {
      // architecture-only: the tracking camera passes through the cast's plane,
      // so no actor is ever in frame here; the "429 PINTU" sign + doors carry it.
      break;
    }
    case 'build': {
      const tx = -12 + worldAt(f).train * 14;
      out.push(card(T, 'trainCard', 'train', [tx, DECK, 2], { s: 1.0, tint }));
      out.push(R(T, 'belanda', { seed: 25, R: 'point', expr: 'smile', facing: 1, blink: blinkAt(f, 25) }, [0, DECK, 3.5], { tint }));
      break;
    }
    case 'day': {
      out.push(R(T, 'pemandu', { seed: 21, R: 'wave', expr: 'smile', wv: q(f * 0.5, 1), blink: blinkAt(f, 21) }, [-0.9, DECK, 3.5], { tint }));
      out.push(R(T, 'civA', { seed: 22, R: 'thumb', expr: 'grin', facing: -1, blink: blinkAt(f, 22) }, [1.3, DECK, 3.5], { tint }));
      out.push(R(T, 'civB', { seed: 23, expr: 'smile', facing: -1, blink: blinkAt(f, 23) }, [1.9, DECK, 2.0], { tint }));
      break;
    }
    case 'night': {
      const bob = q(0.15 * Math.sin(f * 0.12), 2);
      out.push(card(T, 'ghostCard', 'ghost', [0, DECK + 1.0 + bob, -2], { s: 1.1, tint }));
      out.push(R(T, 'pemandu', { seed: 21, expr: 'nervous', facing: 1, blink: blinkAt(f, 21) }, [-1.8, DECK, 3], { tint }));
      out.push(R(T, 'civA', { seed: 22, expr: 'shock', facing: -1, blink: blinkAt(f, 22) }, [1.8, DECK, 2.5], { tint }));
      break;
    }
    case 'prison': {
      const bob = q(0.12 * Math.sin(f * 0.15 + 2), 2);
      out.push(R(T, 'pemandu', { seed: 21, expr: 'stern', facing: 1, blink: blinkAt(f, 21) }, [20.2, DECK, 3.0], { tint }));
      out.push(card(T, 'ghostCard', 'ghost', [22.2, DECK + 0.8 + bob, 0.8], { s: 0.9, tint }));
      out.push(R(T, 'civA', { seed: 22, expr: 'nervous', facing: 1, blink: blinkAt(f, 22) }, [19.6, DECK, 3.6], { tint }));
      break;
    }
    case 'battle': {
      out.push(R(T, 'amka', { seed: 26, R: 'spear', expr: 'stern', facing: 1, blink: blinkAt(f, 26) }, [12.5, DECK, 4.5], { tint }));
      out.push(R(T, 'amka2', { seed: 27, R: 'spear', expr: 'stern', facing: -1, blink: blinkAt(f, 27) }, [15.5, DECK, 4.5], { tint }));
      break;
    }
    case 'payoff': {
      const bob = q(0.12 * Math.sin(f * 0.12), 2);
      out.push(R(T, 'pemandu', { seed: 21, R: 'point', expr: 'smile', facing: 1, blink: blinkAt(f, 21) }, [0, DECK, 3.5], { tint }));
      out.push(card(T, 'ghostCard', 'ghost', [-2.8, DECK + 0.8 + bob, 2.5], { s: 0.95, tint }));
      out.push(R(T, 'amka', { seed: 26, R: 'wave', expr: 'grin', wv: q(f * 0.45, 1), blink: blinkAt(f, 26) }, [2.8, DECK, 2.5], { tint }));
      out.push(R(T, 'civB', { seed: 23, expr: 'smile', facing: -1, blink: blinkAt(f, 23) }, [-4.2, DECK, 1.2], { tint }));
      break;
    }
  }
  return out;
};

// ---------- 2D effects ----------
const FX = (key, draw, pos, s, extra = {}) => ({ key, draw, x: pos[0], y: pos[1], z: pos[2], s, blob: false, shadow: false, order: 5, ...extra });
export const fxAt = (f, T) => {
  const S = shotAt(f), out = [];
  if (S.id === 'hook' || S.id === 'day' || S.id === 'payoff') { // leaves drifting over the lawn
    for (let i = 0; i < 9; i++) {
      const t = ((f * 0.012 + i / 9) % 1), cols = ['#8fb86a', '#e8c268', '#ffffff'];
      const x = -8 + t * 16 + Math.sin(i * 3.1) * 0.6, y = DECK + 3.2 - t * 3.4 + Math.sin(t * 9 + i) * 0.25, z = -1.5 + i * 0.45;
      out.push(FX('leaf' + i % 3, (p) => T.fxLeaf(p, cols[i % 3]), [x, y, z], 0.12, { roll: q(t * 8 + i, 1) }));
    }
  }
  if (S.id === 'night' || S.id === 'prison') { // pale night motes
    for (let i = 0; i < 8; i++) {
      const t = ((f * 0.02 + i * 0.13) % 1);
      const x = (S.id === 'prison' ? 21 : 0) + Math.sin(i * 2.7 + f * 0.03) * 5, y = DECK + 1.5 + Math.sin(f * 0.05 + i) * 0.8, z = -2 + Math.cos(i * 1.9 + f * 0.02) * 3;
      out.push(FX('mote' + i, (p) => { p.ell(300, 500, 26, 26, '#a8c0ff', 0); p.ell(300, 500, 60, 60, '#a8c0ff22', 0); }, [x, y, z], 0.14 + 0.06 * Math.sin(f * 0.2 + i)));
    }
  }
  if (S.id === 'prison') { // water drips at the barred doorway
    for (let i = 0; i < 3; i++) {
      const t = ((f * 0.03 + i / 3) % 1);
      out.push(FX('drip' + i, (p) => T.fxDrip(p), [20 + i, DECK + 2.2 - t * 1.6, 0.6], 0.5));
    }
  }
  if (S.id === 'build') { // train smoke puffs
    const tx = -12 + worldAt(f).train * 14;
    for (let i = 0; i < 3; i++) {
      const t = ((f * 0.03 + i / 3) % 1);
      out.push(FX('smoke' + i, (p) => T.fxDust(p, t, '#d8d8d8'), [tx + 0.4, DECK + 2.6 + t * 1.4, 2], 0.5 + t * 0.5));
    }
  }
  if (S.id === 'battle' && f === 1320) { // dust kick at the barricade
    out.push(FX('poof', (p) => T.fxDust(p, 0.3, '#e8dcc4'), [14, DECK + 1, 4], 1.2));
  }
  return out;
};
