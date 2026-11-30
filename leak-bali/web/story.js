// Shot plan for "Penyihir Bali yang Bukan Sekadar Jahat" — timed to voice.mp3 (49.01 s, 30 fps).
// Sentences: S1 0.00-3.96 | S2 4.14-10.43 | S3 11.03-16.35 | S4 16.94-20.49 |
// S5 20.71-24.27 | S6 24.94-28.68 | S7 29.30-33.95 | S8 34.49-38.21 | S9 38.74-41.66 | S10 42.20-48.78
export const FPS = 30, TOTAL = 1470, DECK = 6;
export const SHOTS = [
  { id: 'hook', a: 0, b: 118, light: 'day' },
  { id: 'day', a: 119, b: 312, light: 'day' },
  { id: 'night', a: 313, b: 490, light: 'night' },
  { id: 'cauldron', a: 491, b: 614, light: 'night' },
  { id: 'animals', a: 615, b: 728, light: 'night' },
  { id: 'pivot', a: 729, b: 860, light: 'day' },
  { id: 'rwa', a: 861, b: 1018, light: 'golden' },
  { id: 'darklight', a: 1019, b: 1146, light: 'golden' },
  { id: 'balance', a: 1147, b: 1249, light: 'golden' },
  { id: 'payoff', a: 1250, b: 1469, light: 'golden' },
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
    { f: 0, pos: [0, 14, 30], look: [0, 7, -4], fov: 50 },
    { f: 57, pos: [0, 11, 24], look: [0, 7, -2], fov: 46 },
    { f: 118, pos: [0, 12, 26], look: [0, 7, -4], fov: 48 },
  ],
  day: [
    { f: 119, pos: [0, 7.8, 12], look: [0, 7.4, 3.5], fov: 40 },
    { f: 312, pos: [0, 7.7, 11], look: [0, 7.4, 3.5], fov: 38 },
  ],
  night: [
    { f: 313, pos: [27, 7.8, 7], look: [24, 7.2, 0], fov: 42 },
    { f: 400, pos: [24, 7.8, 7], look: [20.96, 7.2, 0], fov: 42 },
    { f: 490, pos: [21, 7.8, 7], look: [17.8, 7.2, 0], fov: 42 },
  ],
  cauldron: [
    { f: 491, pos: [21, 8.5, 11], look: [15, 7.0, 1.0], fov: 42 },
    { f: 614, pos: [20, 8.2, 9.5], look: [15, 7.0, 1.0], fov: 40 },
  ],
  animals: [
    { f: 615, pos: [14.5, 8, 11], look: [14.5, 7.5, 1.5], fov: 40 },
    { f: 728, pos: [14.5, 7.9, 10], look: [14.5, 7.5, 1.5], fov: 38 },
  ],
  pivot: [
    { f: 729, pos: [0, 10, 20], look: [0, 7.5, -6], fov: 46 },
    { f: 860, pos: [0, 9.5, 18], look: [0, 7.5, -4], fov: 44 },
  ],
  rwa: [
    { f: 861, pos: [0, 9.5, 12], look: [0, 7.8, -8.5], fov: 42 },
    { f: 1018, pos: [0, 9, 10], look: [0, 7.8, -8.5], fov: 40 },
  ],
  darklight: [
    { f: 1019, pos: [0, 7.8, 13.5], look: [0, 7.4, 3.5], fov: 40 },
    { f: 1146, pos: [0, 7.7, 13], look: [0, 7.4, 3.5], fov: 38 },
  ],
  balance: [
    { f: 1147, pos: [0, 8, 14], look: [0, 7.4, 3.5], fov: 38, roll: 0 },
    { f: 1249, pos: [0, 7.8, 11.5], look: [0, 7.4, 3.5], fov: 36, roll: 2 },
  ],
  payoff: [
    { f: 1250, pos: [0, 12, 26], look: [0, 7, -6], fov: 48, roll: 0 },
    { f: 1469, pos: [0, 14, 30], look: [0, 7, -6], fov: 48, roll: 3 },
  ],
};
const KICKS = [{ f: 653, a: 0.04 }, { f: 691, a: 0.05 }, { f: 1250, a: 0.04 }, { f: 1420, a: 0.05 }];
const FLASHES = [[615, 6], [653, 3], [691, 3], [729, 6]];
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
  if (S.id === 'night' || S.id === 'cauldron' || S.id === 'animals') c.shadowAt = [18, 7, 0];
  if (S.id === 'rwa') c.shadowAt = [0, 7, -8.5];
  return c;
};

// ---------- lens ----------
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const S = shotAt(f), C = camAt(f);
  switch (S.id) {
    case 'hook': return { focus: dist(C.pos, C.look), cinf: 4 };
    case 'day': return { focus: dist(C.pos, [0, 7.4, 3.5]), cinf: 8 };
    case 'night': { const lx = 24 - (f - 313) * 0.035; return { focus: dist(C.pos, [lx, 7.3, 0]), cinf: 6 }; }
    case 'cauldron': return { focus: dist(C.pos, [15, 7.0, 1.0]), cinf: 12 };
    case 'animals': return { focus: dist(C.pos, [14.5, 7.5, 1.5]), cinf: 9 };
    case 'pivot': return { focus: dist(C.pos, [0, 7.5, 3.5]), cinf: 7 };
    case 'rwa': return { focus: dist(C.pos, [0, 7.8, -8.5]), cinf: 8 };
    case 'darklight': return { focus: dist(C.pos, [0, 7.4, 3.5]), cinf: 9 };
    case 'balance': return { focus: dist(C.pos, [0, 7.4, 3.5]), cinf: 8 };
    case 'payoff': return { focus: dist(C.pos, [0, 7.4, 3.5]), cinf: 5 };
  }
  return { focus: 10, cinf: 0 };
};

// ---------- world state ----------
export const worldAt = (f) => {
  const S = shotAt(f);
  return { transform: S.id === 'animals' ? ramp(f, 615, 660) : 0 };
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
      out.push(R(T, 'leakDay', { seed: 11, R: 'wave', expr: 'smile', wv: q(f * 0.5, 1), blink: blinkAt(f, 11) }, [0, DECK, 3.5], { tint }));
      out.push(R(T, 'villager', { seed: 12, R: 'thumb', expr: 'grin', facing: -1, blink: blinkAt(f, 12) }, [-3, DECK, 2.5], { tint }));
      out.push(R(T, 'villager2', { seed: 13, L: 'wave', expr: 'smile', facing: 1, wv: q(f * 0.45 + 2, 1), blink: blinkAt(f, 13) }, [3, DECK, 1.5], { tint }));
      break;
    }
    case 'day': {
      out.push(R(T, 'leakDay', { seed: 11, R: 'wave', expr: 'smile', wv: q(f * 0.5, 1), blink: blinkAt(f, 11) }, [-1, DECK, 3.5], { tint }));
      out.push(R(T, 'villager', { seed: 12, R: 'thumb', expr: 'grin', facing: -1, blink: blinkAt(f, 12) }, [1.6, DECK, 3.5], { tint }));
      out.push(R(T, 'villager2', { seed: 13, expr: 'smile', facing: -1, blink: blinkAt(f, 13) }, [3.2, DECK, 1.2], { tint }));
      break;
    }
    case 'night': {
      const x = 24 - (f - 313) * 0.035;
      out.push(R(T, 'leakNight', { seed: 11, expr: 'stern', facing: 1, step: q(((f - 313) * 0.12) % 1, 2), blink: blinkAt(f, 11) }, [x, DECK, 0], { tint }));
      break;
    }
    case 'cauldron': {
      out.push(R(T, 'leakNight', { seed: 11, R: 'reach', expr: 'grin', facing: 1, blink: blinkAt(f, 11) }, [14.2, DECK, 1.8], { tint }));
      break;
    }
    case 'animals': {
      if (f < 653) out.push(card(T, 'tigerCard', 'tiger', [14, DECK, 2.5], { s: 1.1, tint }));
      else if (f < 691) out.push(card(T, 'boarCard', 'boar', [14, DECK, 2.5], { s: 1.05, tint }));
      else {
        const rise = smooth(ramp(f, 691, 720));
        out.push(card(T, 'rangdaCard', 'rangda', [14, DECK + (1 - rise) * 0.3, 2.5], { s: 1.15, tint }));
      }
      break;
    }
    case 'pivot': {
      const ex = f > 800 ? 'smile' : 'nervous';
      out.push(R(T, 'leakDay', { seed: 11, R: 'point', expr: 'smile', facing: 1, blink: blinkAt(f, 11) }, [0, DECK, 3.5], { tint }));
      out.push(R(T, 'villager', { seed: 12, expr: ex, facing: -1, blink: blinkAt(f, 12) }, [-2.5, DECK, 2.5], { tint }));
      out.push(R(T, 'villager2', { seed: 13, expr: ex, facing: 1, blink: blinkAt(f, 13) }, [2.5, DECK, 2.5], { tint }));
      break;
    }
    case 'rwa': {
      out.push(R(T, 'villager', { seed: 12, R: 'point', expr: 'neutral', facing: 1, blink: blinkAt(f, 12) }, [-1.2, DECK + 1.2, -8.0], { tint, ground: DECK + 1.2 }));
      out.push(R(T, 'villager2', { seed: 13, L: 'point', expr: 'neutral', facing: -1, blink: blinkAt(f, 13) }, [1.2, DECK + 1.2, -8.0], { tint, ground: DECK + 1.2 }));
      break;
    }
    case 'darklight': {
      out.push(R(T, 'leakNight', { seed: 11, expr: 'stern', facing: 1, blink: blinkAt(f, 11) }, [-1.4, DECK, 3.5], { tint }));
      out.push(card(T, 'barongCard', 'barong', [1.4, DECK, 3.5], { s: 1.1, tint }));
      break;
    }
    case 'balance': {
      const bob = q(0.02 * Math.sin(f * 0.3), 2);
      out.push(R(T, 'leakNight', { seed: 11, expr: 'smile', facing: 1, bob, blink: blinkAt(f, 11) }, [-1.4, DECK, 3.5], { tint }));
      out.push(card(T, 'barongCard', 'barong', [1.4, DECK + bob, 3.5], { s: 1.1, tint }));
      break;
    }
    case 'payoff': {
      out.push(R(T, 'leakDay', { seed: 11, R: 'wave', expr: 'smile', wv: q(f * 0.5, 1), blink: blinkAt(f, 11) }, [0, DECK, 3.5], { tint }));
      out.push(card(T, 'barongCard', 'barong', [-2.6, DECK, 2.5], { s: 1.05, tint }));
      out.push(R(T, 'villager', { seed: 12, R: 'wave', expr: 'grin', wv: q(f * 0.45, 1), blink: blinkAt(f, 12) }, [2.6, DECK, 2.5], { tint }));
      out.push(R(T, 'villager2', { seed: 13, expr: 'smile', facing: -1, blink: blinkAt(f, 13) }, [-4.2, DECK, 1.2], { tint }));
      break;
    }
  }
  return out;
};

// ---------- 2D effects ----------
const FX = (key, draw, pos, s, extra = {}) => ({ key, draw, x: pos[0], y: pos[1], z: pos[2], s, blob: false, shadow: false, order: 5, ...extra });
export const fxAt = (f, T) => {
  const S = shotAt(f), out = [];
  if (S.id === 'hook' || S.id === 'payoff') { // frangipani petals drifting
    for (let i = 0; i < 9; i++) {
      const t = ((f * 0.012 + i / 9) % 1), cols = ['#ffffff', '#f2a0b8', '#e8c268'];
      const x = -8 + t * 16 + Math.sin(i * 3.1) * 0.6, y = DECK + 3.2 - t * 3.4 + Math.sin(t * 9 + i) * 0.25, z = -1.5 + i * 0.45;
      out.push(FX('petal' + i % 3, (p) => T.fxLeaf(p, cols[i % 3]), [x, y, z], 0.12, { roll: q(t * 8 + i, 1) }));
    }
  }
  if (S.id === 'night' || S.id === 'cauldron' || S.id === 'animals') { // fireflies
    for (let i = 0; i < 8; i++) {
      const t = ((f * 0.02 + i * 0.13) % 1);
      const x = 14 + Math.sin(i * 2.7 + f * 0.03) * 5, y = DECK + 1.5 + Math.sin(f * 0.05 + i) * 0.8, z = -2 + Math.cos(i * 1.9 + f * 0.02) * 3;
      out.push(FX('fly' + i, (p) => { p.ell(300, 500, 26, 26, '#b8ff7a', 0); p.ell(300, 500, 60, 60, '#b8ff7a22', 0); }, [x, y, z], 0.14 + 0.06 * Math.sin(f * 0.2 + i)));
    }
  }
  if (S.id === 'cauldron') { // green bubbles rising from the brew
    for (let i = 0; i < 5; i++) {
      const t = ((f * 0.03 + i / 5) % 1);
      out.push(FX('bub' + i, (p) => { p.ell(300, 500, 30, 30, '#7dff5e', 0); }, [16 + Math.sin(i * 2.2) * 0.3, DECK + 1.5 + t * 1.2, 0.5], 0.2 + t * 0.25));
    }
  }
  if (S.id === 'animals' && (f === 653 || f === 691)) { // transformation poof
    out.push(FX('poof', (p) => T.fxDust(p, 0.3, '#b8ff7a'), [14, DECK + 1, 2.5], 1.2));
  }
  return out;
};
