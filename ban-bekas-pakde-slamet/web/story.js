// Shot plan "Ban Bekas Pakde Slamet" — VIDEO PENUH: 19 shot, 2473 frame @ 30 fps (82.44 s VO).
// Shot boundaries = midpoints of pauses between sentences (timing.py phrases.json, merged to 19 sentences).
// S1 0-121, S2 122-256, S3 257-350, S4 351-517, S5 518-658, S6 659-761, S7 762-902, S8 903-1031,
// S9 1032-1166, S10 1167-1300, S11 1301-1433, S12 1434-1576, S13 1577-1694, S14 1695-1821,
// S15 1822-1963, S16 1964-2078, S17 2079-2207, S18 2208-2347, S19 2348-2472.
// TIDAK ada caption/teks di dalam gambar. Idle motion diperbesar (bob 0.018, tilt 2.8, headTilt 3.2)
// supaya karakter tidak diam/kaku — bos menolak v2 Pesan karena idle terlalu kecil.
export const FPS = 30, TOTAL = 2473, DECK = 0;
export const SHOTS = [
  { id: 's1', a: 0, b: 121, light: 'pagi' },
  { id: 's2', a: 122, b: 256, light: 'pagi' },
  { id: 's3', a: 257, b: 350, light: 'pagi' },
  { id: 's4', a: 351, b: 517, light: 'pagi' },
  { id: 's5', a: 518, b: 658, light: 'pagi' },
  { id: 's6', a: 659, b: 761, light: 'pagi' },
  { id: 's7', a: 762, b: 902, light: 'pagi' },
  { id: 's8', a: 903, b: 1031, light: 'pagi' },
  { id: 's9', a: 1032, b: 1166, light: 'pagi' }, // hujan rintik tapi cahaya pagi: 'hujan' terlalu gelap, ban tidak terbaca
  { id: 's10', a: 1167, b: 1300, light: 'pagi' },
  { id: 's11', a: 1301, b: 1433, light: 'pagi' },
  { id: 's12', a: 1434, b: 1576, light: 'siang' },
  { id: 's13', a: 1577, b: 1694, light: 'siang' },
  { id: 's14', a: 1695, b: 1821, light: 'hujan' },
  { id: 's15', a: 1822, b: 1963, light: 'hujan' },
  { id: 's16', a: 1964, b: 2078, light: 'hujan' },
  { id: 's17', a: 2079, b: 2207, light: 'hujan' },
  { id: 's18', a: 2208, b: 2347, light: 'reda' },
  { id: 's19', a: 2348, b: 2472, light: 'reda' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));

// ---------- lights ----------
export const LIGHTS = {
  pagi: { az: 250, el: 28, sky: '#ffd9a0', ground: '#6a4c40', hemi: 1.25, sun: '#ffcf8e', sunI: 2.6, fog: '#f2c48e', fogNear: 45, fogFar: 480,
    skyTop: '#5a8ac8', skyHor: '#ffcf8e', sunDisc: '#fff3c4', sunSize: 0.003, sat: 1.12, gain: '#ffe8d0', vig: 0.26, shadowExt: 14 },
  siang: { az: 200, el: 45, sky: '#cfe8ff', ground: '#7a6a55', hemi: 1.4, sun: '#fff2d0', sunI: 3.0, fog: '#d8e8f0', fogNear: 45, fogFar: 480,
    skyTop: '#4a86d8', skyHor: '#cfe8ff', sunDisc: '#fffbe8', sunSize: 0.003, sat: 1.1, gain: '#ffffff', vig: 0.22, shadowExt: 14 },
  hujan: { az: 220, el: 20, sky: '#8a8a80', ground: '#4a4a44', hemi: 0.9, sun: '#c8c8c8', sunI: 1.1, fog: '#6a6a66', fogNear: 40, fogFar: 400,
    skyTop: '#3a4450', skyHor: '#7a7a72', sunDisc: '#000000', sunSize: 0, sat: 0.95, gain: '#d8d8d8', vig: 0.3, shadowExt: 14 },
  reda: { az: 260, el: 18, sky: '#ffd9a8', ground: '#6a5a48', hemi: 1.15, sun: '#ffc98a', sunI: 2.4, fog: '#f0c890', fogNear: 45, fogFar: 480,
    skyTop: '#6a8fc8', skyHor: '#ffd9a8', sunDisc: '#fff3c4', sunSize: 0.003, sat: 1.12, gain: '#ffe8d0', vig: 0.26, shadowExt: 14 },
};
export const lightFor = (S, f) => ({ ...LIGHTS[S.light] });

// ---------- cameras (reuse approved stills cams for s1/s3/s5/s10/s13/s15/s17/s19) ----------
const CAMS = {
  s1: [
    { f: 0, pos: [0.2, 1.8, 3.5], look: [1.5, 1.2, -4.0], fov: 46 },
    { f: 121, pos: [0.2, 1.75, 2.6], look: [1.5, 1.2, -3.8], fov: 44 },
  ],
  s2: [ // Pan Right: warga (Andi) menatap Pakde bekerja di latar
    { f: 122, pos: [-0.3, 1.8, 3.0], look: [0.8, 1.2, -3.6], fov: 46 },
    { f: 256, pos: [0.4, 1.75, 2.4], look: [1.4, 1.2, -3.8], fov: 44 },
  ],
  s3: [
    { f: 257, pos: [0.6, 1.5, 0.5], look: [2.6, 0.5, -4.4], fov: 46 },
    { f: 350, pos: [0.9, 1.4, -0.3], look: [2.6, 0.5, -4.4], fov: 44 },
  ],
  s4: [ // Quick Punch-In ke ban merah
    { f: 351, pos: [0.6, 1.4, 0.2], look: [2.6, 0.6, -4.4], fov: 44 },
    { f: 381, pos: [0.9, 1.3, -0.6], look: [2.6, 0.6, -4.4], fov: 40 },
    { f: 517, pos: [1.05, 1.28, -0.9], look: [2.6, 0.6, -4.4], fov: 39 }, // FIX freeze 12.7-16.9s: hold identik -> creep pelan terus
  ],
  s5: [ // Pan Left
    { f: 518, pos: [0.0, 1.7, 1.8], look: [0.4, 1.3, -3.2], fov: 44 },
    { f: 658, pos: [-0.35, 1.65, 1.2], look: [0.3, 1.3, -3.2], fov: 44 },
  ],
  s6: [ // Quick Punch-In: Andi protes, Pakde tenang
    { f: 659, pos: [0.2, 1.8, 2.8], look: [0.7, 1.25, -3.3], fov: 46 },
    { f: 689, pos: [0.2, 1.75, 2.0], look: [0.7, 1.25, -3.3], fov: 44 },
    { f: 761, pos: [0.25, 1.73, 1.9], look: [0.7, 1.25, -3.3], fov: 43 }, // creep pelan (antisipasi freeze)
  ],
  s7: [ // Slow Push-In: Pakde tersenyum misterius
    { f: 762, pos: [0.3, 1.8, 2.6], look: [1.0, 1.25, -3.4], fov: 46 },
    { f: 902, pos: [0.3, 1.75, 1.9], look: [1.0, 1.25, -3.4], fov: 44 },
  ],
  s8: [ // Pan Right: Andi di beranda menatap ban dari jauh
    { f: 903, pos: [-0.4, 1.7, 2.0], look: [0.4, 1.3, -3.2], fov: 44 },
    { f: 1031, pos: [0.1, 1.65, 1.5], look: [0.4, 1.3, -3.2], fov: 44 },
  ],
  s9: [ // Slow Push-In: hujan rintik, air mengalir tenang di balik ban
    { f: 1032, pos: [0.4, 1.9, 2.2], look: [2.2, 0.6, -4.2], fov: 46 },
    { f: 1166, pos: [0.4, 1.85, 1.6], look: [2.2, 0.6, -4.2], fov: 44 },
  ],
  s10: [
    { f: 1167, pos: [-1.3, 1.6, -3.6], look: [-1.1, 1.4, -9.2], fov: 42 },
    { f: 1300, pos: [-1.3, 1.58, -4.2], look: [-1.15, 1.4, -9.2], fov: 40 },
  ],
  s11: [ // Quick Punch-In ke foto banjir
    { f: 1301, pos: [-1.3, 1.6, -4.2], look: [-1.5, 1.7, -9.2], fov: 40 },
    { f: 1331, pos: [-1.4, 1.55, -5.5], look: [-1.5, 1.7, -9.2], fov: 36 },
    { f: 1433, pos: [-1.45, 1.53, -6.0], look: [-1.5, 1.7, -9.2], fov: 35 }, // FIX freeze 44.3-47.8s: hold identik -> creep pelan terus
  ],
  s12: [ // Pan Left: Pakde pergi ke pasar, Andi mengintip
    { f: 1434, pos: [0.5, 1.8, 2.8], look: [0.3, 1.3, -4.0], fov: 46 },
    { f: 1576, pos: [0.0, 1.75, 2.0], look: [0.3, 1.3, -4.0], fov: 44 },
  ],
  s13: [
    { f: 1577, pos: [0.2, 1.9, 3.2], look: [0.3, 1.2, -5.0], fov: 48 },
    { f: 1617, pos: [0.2, 1.85, 2.4], look: [0.3, 1.2, -5.0], fov: 46 },
    { f: 1694, pos: [0.25, 1.83, 2.2], look: [0.3, 1.2, -5.0], fov: 45 }, // creep pelan (freeze marginal 0.43s di 53.9s)
  ],
  s14: [ // Slow Push-In: langit mendung, hujan deras
    { f: 1695, pos: [0.2, 2.0, 4.0], look: [0.5, 1.5, -5.0], fov: 48 },
    { f: 1821, pos: [0.2, 1.9, 3.2], look: [0.5, 1.5, -5.0], fov: 46 },
  ],
  s15: [
    { f: 1822, pos: [0.0, 2.15, 2.2], look: [0.9, 0.65, -4.2], fov: 46 },
    { f: 1862, pos: [-0.2, 2.1, 1.6], look: [0.9, 0.65, -4.2], fov: 44 },
    { f: 1963, pos: [-0.25, 2.08, 1.5], look: [0.9, 0.65, -4.2], fov: 43 }, // creep pelan (antisipasi freeze)
  ],
  s16: [ // Slow Push-In: Andi panik di ambang pintu
    { f: 1964, pos: [0.0, 1.9, 2.4], look: [0.0, 1.2, -3.0], fov: 46 },
    { f: 2078, pos: [0.0, 1.85, 1.8], look: [0.0, 1.2, -3.0], fov: 44 },
  ],
  s17: [
    { f: 2079, pos: [0.5, 1.8, 1.6], look: [0.55, 1.3, -3.4], fov: 44 },
    { f: 2119, pos: [0.5, 1.75, 1.4], look: [0.55, 1.3, -3.4], fov: 42 },
    { f: 2207, pos: [0.55, 1.73, 1.3], look: [0.55, 1.3, -3.4], fov: 41 }, // creep pelan (antisipasi freeze)
  ],
  s18: [ // Pan Right: Andi menyusun ban kembali, Pakde membantu
    { f: 2208, pos: [-0.2, 1.8, 2.4], look: [1.8, 0.8, -4.2], fov: 46 },
    { f: 2347, pos: [0.4, 1.75, 1.8], look: [1.8, 0.8, -4.2], fov: 44 },
  ],
  s19: [
    { f: 2348, pos: [0.4, 1.8, 2.0], look: [1.0, 1.1, -4.0], fov: 46 },
    { f: 2472, pos: [0.4, 1.75, 1.3], look: [1.0, 1.1, -4.0], fov: 44 },
  ],
};
export const camAt = (f) => {
  const S = shotAt(f), K = CAMS[S.id];
  let c;
  if (f <= K[0].f) c = { ...K[0] };
  else if (f >= K[K.length - 1].f) c = { ...K[K.length - 1] };
  else {
    let i = 0; while (i < K.length - 2 && f > K[i + 1].f) i++;
    const t = smooth((f - K[i].f) / (K[i + 1].f - K[i].f));
    c = { pos: lerp3(K[i].pos, K[i + 1].pos, t), look: lerp3(K[i].look, K[i + 1].look, t), fov: lerp(K[i].fov, K[i + 1].fov, t), roll: 0 };
  }
  c.flash = 0;
  c.shadowAt = [0.5, 1, -3.5];
  return c;
};

// ---------- lens ----------
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const FOCUS = {
  s1: [1.3, 1.3, -3.4], s2: [1.0, 1.3, -3.6], s3: [2.6, 0.6, -4.4], s4: [2.6, 0.6, -4.4],
  s5: [0.4, 1.3, -3.2], s6: [0.7, 1.3, -3.3], s7: [1.0, 1.3, -3.4], s8: [0.4, 1.3, -3.2],
  s9: [2.2, 0.6, -4.2], s10: [-1.1, 1.5, -8.0], s11: [-1.5, 1.7, -9.2], s12: [0.3, 1.3, -4.0],
  s13: [0.3, 1.2, -5.0], s14: [0.5, 1.5, -5.0], s15: [0.0, 1.2, -3.0], s16: [0.0, 1.2, -3.0],
  s17: [0.55, 1.3, -3.4], s18: [1.8, 0.8, -4.2], s19: [0.8, 1.2, -3.5],
};
export const dofAt = (f) => { const C = camAt(f); return { focus: dist(C.pos, FOCUS[shotAt(f).id]), cinf: 5 }; };

// ---------- world state ----------
export const worldAt = (f) => ({ lamp: 1 });

// ---------- actors ----------
// Idle diperbesar vs stills (bob 0.006 -> 0.018, tilt 1.2 -> 2.8, headTilt 1.5 -> 3.2)
// supaya gerakan napas / goyang kepala TERLIHAT, bukan cuma angka di kode.
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const R = (T, who, o, pos, extra = {}) => ({ key: who + JSON.stringify(o), draw: (p) => T.romanFront(p, who, o), x: pos[0], y: pos[1], z: pos[2], ...extra });
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
const idle = (f, seed) => ({
  bob: q(0.018 * Math.sin((f + seed * 11) * 0.11), 3),
  tilt: q(2.8 * Math.sin((f + seed * 7) * 0.05), 1),
  headTilt: q(3.2 * Math.sin((f + seed * 5) * 0.037 + 1), 1),
  blink: blinkAt(f, seed),
});

export const actorsAt = (f, T) => {
  const S = shotAt(f), out = [];
  const pakde = (pos, expr, opts = {}) => out.push(R(T, 'pakde', { seed: 11, expr, look: 0.2, facing: 0, ...idle(f, 11), ...opts },
    pos, { s: opts.s || 0.95, tint: '#ffe8d0' }));
  const andi = (pos, expr, opts = {}) => out.push(R(T, 'andi', { seed: 7, expr, look: 0.2, facing: 0, ...idle(f, 7), ...opts },
    pos, { s: opts.s || 0.95, tint: '#ffe8d0' }));
  switch (S.id) {
    case 's1': pakde([1.3, DECK, -3.4], 'neutral', { R: 'lift', L: 'hang' }); break;
    case 's2': pakde([1.3, DECK, -3.4], 'neutral', { R: 'lift', L: 'hang', s: 0.9 }); andi([0.4, DECK, -3.0], 'stubborn', { L: 'hang', R: 'hang', s: 0.95 }); break;
    case 's3': break; // insert tumpukan ban
    case 's4': break; // insert ban merah
    case 's5': andi([0.4, DECK, -3.2], 'stubborn', { L: 'cheek', R: 'hang' }); break;
    case 's6': andi([0.4, DECK, -3.2], 'stubborn', { R: 'point', L: 'hang' }); pakde([1.3, DECK, -3.4], 'neutral', { s: 0.9 }); break;
    case 's7': pakde([1.0, DECK, -3.4], 'neutral', { L: 'hip', R: 'hang' }); andi([0.3, DECK, -3.0], 'neutral', { s: 0.9 }); break;
    case 's8': andi([0.4, DECK, -3.2], 'stubborn', { L: 'hang', R: 'hang' }); break;
    case 's9': break; // hujan rintik di selokan, tanpa karakter
    case 's10': pakde([-0.7, DECK, -8.0], 'sad', { s: 0.8 }); break;
    case 's11': break; // close-up foto banjir
    case 's12': pakde([-0.5, DECK, -5.0], 'neutral', { R: 'hang', L: 'hang', s: 0.9 }); andi([1.2, DECK, -3.0], 'stubborn', { s: 0.9 }); break;
    case 's13': andi([1.2, DECK, -3.6], 'stubborn', { R: 'lift', L: 'hang', s: 0.9 }); break;
    case 's14': break; // langit mendung, gang kosong
    case 's15': andi([0.0, DECK, -2.8], 'shock', { s: 0.9, blink: 0 }); break;
    case 's16': andi([0.0, DECK, -3.0], 'shock', { s: 0.9, blink: 0 }); break;
    case 's17': pakde([0.9, DECK, -3.4], 'neutral', { s: 0.9 }); andi([0.1, DECK, -3.0], 'shock', { s: 0.9, blink: 0 }); break;
    case 's18': andi([1.6, DECK, -3.8], 'sad', { R: 'lift', L: 'hang', s: 0.9 }); pakde([2.2, DECK, -4.2], 'neutral', { R: 'lift', L: 'hang', s: 0.9 }); break;
    case 's19': pakde([1.15, DECK, -3.6], 'neutral', { s: 0.9 }); andi([0.3, DECK, -3.4], 'sad', { s: 0.9 }); break;
  }
  return out;
};

export const fxAt = (f, T) => [];
