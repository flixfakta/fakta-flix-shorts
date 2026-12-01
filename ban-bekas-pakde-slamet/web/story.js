// Shot plan "Ban Bekas Pakde Slamet" — V3 (perbaikan bos, 2026-12-01).
// 19 shot, 2473 frame @ 30 fps (82.44 s VO). Shot boundaries = midpoints of pauses
// between sentences (timing.py phrases.json, merged to 19 sentences).
// S1 0-121, S2 122-256, S3 257-350, S4 351-517, S5 518-658, S6 659-761, S7 762-902, S8 903-1031,
// S9 1032-1166, S10 1167-1300, S11 1301-1433, S12 1434-1576, S13 1577-1694, S14 1695-1821,
// S15 1822-1963, S16 1964-2078, S17 2079-2207, S18 2208-2347, S19 2348-2472.
// V3 vs V2: (1) gerak nyata — jalan/lari/membungkuk/angkat, lengan berubah dalam shot,
// idle diperbesar (bob 0.05, tilt 5, headTilt 5.5); (2) set variatif — interior rumah
// Pakde (S10/S11), beranda (S8), pintu rumah (S16), sepeda tua (S4), keranjang (S12/S17),
// warga figuran (S2/S14) + petugas truk (S13); (3) hujan VISUAL lewat fxAt —
// garis hujan jatuh + cipratan, tanah basah, air mengalir (S9 cahaya hujan rintik,
// BUKAN pagi lagi); (4) close-up wajah S6/S7/S17 + mouth flap (buka-tutup mengikuti
// segmen suara, bukan lip-sync fonem); (5) ikut storyboard baris demi baris.
// TIDAK ada caption/teks di dalam gambar.
export const FPS = 30, TOTAL = 2473, DECK = 0;
// Rain v2 (procedural-weather, web/rain.js) AKTIF: hujan 2D lama di fxAt dimatikan
// supaya perbandingan lama vs baru bersih. Ubah ke false untuk kembali ke hujan lama.
export const RAIN_V2 = true;
export const SHOTS = [
  { id: 's1', a: 0, b: 121, light: 'pagi' },
  { id: 's2', a: 122, b: 256, light: 'pagi' },
  { id: 's3', a: 257, b: 350, light: 'pagi' },
  { id: 's4', a: 351, b: 517, light: 'pagi' },
  { id: 's5', a: 518, b: 658, light: 'pagi' },
  { id: 's6', a: 659, b: 761, light: 'pagi' },
  { id: 's7', a: 762, b: 902, light: 'pagi' },
  { id: 's8', a: 903, b: 1031, light: 'pagi' },
  { id: 's9', a: 1032, b: 1166, light: 'hujanRintik' }, // V3: cahaya hujan, ban tetap terbaca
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
  hujanRintik: { az: 230, el: 25, sky: '#a8a094', ground: '#5a5048', hemi: 1.1, sun: '#d8c8a8', sunI: 1.7, fog: '#a89e8e', fogNear: 40, fogFar: 420,
    skyTop: '#7a94b8', skyHor: '#d8c8a8', sunDisc: '#fff3c4', sunSize: 0.002, sat: 1.05, gain: '#ffe8d0', vig: 0.27, shadowExt: 14 },
  hujan: { az: 220, el: 20, sky: '#8a8a80', ground: '#4a4a44', hemi: 0.9, sun: '#c8c8c8', sunI: 1.1, fog: '#6a6a66', fogNear: 40, fogFar: 400,
    skyTop: '#3a4450', skyHor: '#7a7a72', sunDisc: '#000000', sunSize: 0, sat: 0.95, gain: '#d8d8d8', vig: 0.3, shadowExt: 14 },
  reda: { az: 260, el: 18, sky: '#ffd9a8', ground: '#6a5a48', hemi: 1.15, sun: '#ffc98a', sunI: 2.4, fog: '#f0c890', fogNear: 45, fogFar: 480,
    skyTop: '#6a8fc8', skyHor: '#ffd9a8', sunDisc: '#fff3c4', sunSize: 0.003, sat: 1.12, gain: '#ffe8d0', vig: 0.26, shadowExt: 14 },
};
export const lightFor = (S, f) => ({ ...LIGHTS[S.light] });

// ---------- cameras ----------
const CAMS = {
  s1: [ // Slow Push-In: Pakde membungkuk lalu mengangkat ban
    { f: 0, pos: [0.2, 1.8, 3.5], look: [1.5, 1.2, -4.0], fov: 46 },
    { f: 121, pos: [0.2, 1.75, 2.6], look: [1.5, 1.2, -3.8], fov: 44 },
  ],
  s2: [ // Pan Right, wide: warga bergerombol di ujung gang, Pakde bekerja di latar depan
    { f: 122, pos: [-0.8, 2.0, 5.0], look: [0, 1.2, -6.0], fov: 50 },
    { f: 256, pos: [0.0, 1.9, 4.0], look: [0.3, 1.2, -6.5], fov: 48 },
  ],
  s3: [
    { f: 257, pos: [0.6, 1.5, 0.5], look: [2.6, 0.5, -4.4], fov: 46 },
    { f: 350, pos: [0.9, 1.4, -0.3], look: [2.6, 0.5, -4.4], fov: 44 },
  ],
  s4: [ // Quick Punch-In ke ban merah, sepeda tua di belakang kanan
    { f: 351, pos: [0.6, 1.4, 0.2], look: [2.6, 0.6, -4.4], fov: 44 },
    { f: 381, pos: [0.9, 1.3, -0.6], look: [2.6, 0.6, -4.4], fov: 40 },
    { f: 517, pos: [1.05, 1.28, -0.9], look: [2.6, 0.6, -4.4], fov: 39 },
  ],
  s5: [ // Pan Left mengikuti Andi BERJALAN (kanan ke kiri)
    { f: 518, pos: [0.8, 1.7, 0.8], look: [0.9, 1.3, -3.2], fov: 44 },
    { f: 658, pos: [-0.8, 1.65, -0.2], look: [-0.9, 1.3, -3.2], fov: 44 },
  ],
  s6: [ // CLOSE-UP Andi protes (kepala + bahu, tangan menunjuk masuk frame), mouth flap
    { f: 659, pos: [0.45, 1.95, -0.2], look: [0.4, 1.95, -3.2], fov: 34 },
    { f: 761, pos: [0.45, 1.93, -0.35], look: [0.4, 1.95, -3.2], fov: 33 },
  ],
  s7: [ // CLOSE-UP Pakde tersenyum misterius, mouth flap
    { f: 762, pos: [1.0, 1.95, -0.4], look: [1.0, 1.95, -3.4], fov: 34 },
    { f: 902, pos: [1.0, 1.93, -0.55], look: [1.0, 1.95, -3.4], fov: 33 },
  ],
  s8: [ // Pan Right: Andi di BERANDA rumah kayu tua, mengusir nyamuk
    { f: 903, pos: [1.0, 1.7, -6.0], look: [3.4, 1.3, -9.4], fov: 44 },
    { f: 1031, pos: [1.2, 1.65, -6.6], look: [3.4, 1.3, -9.4], fov: 43 },
  ],
  s9: [ // Slow Push-In: hujan rintik di selokan, air mengalir di balik ban
    { f: 1032, pos: [0.4, 1.9, 2.2], look: [2.2, 0.6, -4.2], fov: 46 },
    { f: 1166, pos: [0.4, 1.85, 1.6], look: [2.2, 0.6, -4.2], fov: 44 },
  ],
  s10: [ // Slow Push-In: INTERIOR rumah Pakde, foto di dinding belakang
    { f: 1167, pos: [-3.2, 1.6, -7], look: [-7.2, 1.5, -7], fov: 44 },
    { f: 1300, pos: [-3.6, 1.58, -7], look: [-7.2, 1.5, -7], fov: 42 },
  ],
  s11: [ // Quick Punch-In: close-up foto banjir (warga mengangkat barang)
    { f: 1301, pos: [-5.0, 1.75, -7], look: [-8.3, 1.85, -7], fov: 32 },
    { f: 1331, pos: [-5.4, 1.73, -7], look: [-8.3, 1.85, -7], fov: 30 },
    { f: 1433, pos: [-5.5, 1.72, -7], look: [-8.3, 1.85, -7], fov: 29 },
  ],
  s12: [ // Pan Left: Pakde BERJALAN pergi ke pasar, Andi mengintip dari balik pagar
    { f: 1434, pos: [0.7, 1.8, 2.4], look: [0.5, 1.3, -5.0], fov: 46 },
    { f: 1576, pos: [-0.1, 1.75, 1.8], look: [0.3, 1.3, -5.5], fov: 44 },
  ],
  s13: [ // Quick Punch-In: Andi + petugas mengangkat ban ke bak truk
    { f: 1577, pos: [0.2, 1.9, 3.2], look: [0.0, 1.2, -5.0], fov: 50 },
    { f: 1617, pos: [0.2, 1.85, 2.4], look: [0.0, 1.2, -5.0], fov: 49 },
    { f: 1694, pos: [0.25, 1.83, 2.2], look: [0.0, 1.2, -5.0], fov: 48 },
  ],
  s14: [ // Slow Push-In, wide: langit mendung, hujan deras, warga menutup jendela
    { f: 1695, pos: [0.2, 2.2, 5.0], look: [0, 1.4, -6.0], fov: 50 },
    { f: 1821, pos: [0.2, 2.1, 4.2], look: [0, 1.4, -6.0], fov: 48 },
  ],
  s15: [ // Quick Punch-In: Andi LARI dari longsor, air meluap (kamera mengikuti larinya)
    { f: 1822, pos: [0.0, 2.15, 2.2], look: [0.6, 0.8, -3.9], fov: 46 },
    { f: 1862, pos: [-0.1, 2.1, 1.6], look: [0.6, 0.8, -3.9], fov: 44 },
    { f: 1963, pos: [-0.15, 2.08, 1.5], look: [0.6, 0.8, -3.9], fov: 43 },
  ],
  s16: [ // Slow Push-In: Andi di AMBANG PINTU menahan pintu, air hampir masuk
    { f: 1964, pos: [0.3, 1.85, -0.4], look: [0.35, 1.25, -3.7], fov: 42 },
    { f: 2078, pos: [0.3, 1.83, -0.8], look: [0.35, 1.25, -3.7], fov: 41 },
  ],
  s17: [ // CLOSE-UP Pakde pulang basah kuyup, "Ban itu tanggulnya", mouth flap
    { f: 2079, pos: [0.9, 1.95, -0.4], look: [0.9, 1.95, -3.4], fov: 34 },
    { f: 2207, pos: [0.9, 1.93, -0.55], look: [0.9, 1.95, -3.4], fov: 33 },
  ],
  s18: [ // Pan Right: Andi BERLARI mengambil ban, lalu menyusun kembali, Pakde membantu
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
  // Petir jauh di S14: kilat singkat setiap ~110 frame.
  if (S.id === 's14') { const ph = (f - 1695) % 110; if (ph < 3) c.flash = 0.35; else if (ph < 6) c.flash = 0.12; }
  c.shadowAt = [0.5, 1, -3.5];
  return c;
};

// ---------- lens ----------
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const FOCUS = {
  s1: [1.3, 1.3, -3.4], s2: [0, 1.2, -6.0], s3: [2.6, 0.6, -4.4], s4: [2.6, 0.6, -4.4],
  s5: [0, 1.3, -3.2], s6: [0.4, 1.95, -3.2], s7: [1.0, 1.95, -3.4], s8: [3.4, 1.4, -9.4],
  s9: [2.2, 0.6, -4.2], s10: [-7, 1.5, -7], s11: [-8.3, 1.85, -7], s12: [0.15, 1.3, -4.5],
  s13: [0.3, 1.2, -5.0], s14: [0, 1.4, -6.0], s15: [0.6, 1.2, -3.8], s16: [0.35, 1.3, -3.6],
  s17: [0.9, 1.95, -3.4], s18: [1.8, 0.8, -4.2], s19: [0.8, 1.2, -3.5],
};
export const dofAt = (f) => {
  const C = camAt(f), id = shotAt(f).id;
  // Close-up wajah: DOF lebih kuat, fokus di mata.
  const cinf = (id === 's6' || id === 's7' || id === 's11' || id === 's17') ? 9 : 5;
  return { focus: dist(C.pos, FOCUS[id]), cinf };
};

// ---------- world state ----------
export const worldAt = (f) => ({ lamp: 1 });

// ---------- actors ----------
// V3 idle diperbesar (bob 0.018 -> 0.05, tilt 2.8 -> 5, headTilt 3.2 -> 5.5)
// supaya napas / goyang kepala TERLIHAT, bukan cuma angka di kode.
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const R = (T, who, o, pos, extra = {}) => ({ key: who + JSON.stringify(o), draw: (p) => T.romanFront(p, who, o), x: pos[0], y: pos[1], z: pos[2], ...extra });
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
const idle = (f, seed) => ({
  bob: q(0.05 * Math.sin((f + seed * 11) * 0.11), 3),
  tilt: q(5 * Math.sin((f + seed * 7) * 0.05), 1),
  headTilt: q(5.5 * Math.sin((f + seed * 5) * 0.037 + 1), 1),
  blink: blinkAt(f, seed),
});
// Fase langkah jalan/lari: 0..1 per langkah, dipakai opts.step romanFront (kaki bergantian).
const walkPhase = (f, a, speed = 1.0, stride = 0.7) => ((Math.max(0, f - a) / 30 * speed / (2 * stride)) % 1);
const walkLerp = (f, a, b, x0, z0, x1, z1) => { const t = clamp((f - a) / (b - a)); return { x: lerp(x0, x1, t), z: lerp(z0, z1, t), t }; };

// Mouth flap: jendela bicara (frame) dari phrases.json.
// S6 Andi 22.27-25.05 dtk, S7 Pakde 25.76-27.74 + 28.19-29.78 dtk, S17 Pakde 71.86-73.28 dtk.
const SPEECH = { s6: [[668, 752]], s7: [[773, 833], [846, 893]], s17: [[2156, 2198]] };
const FLAP = {
  stubborn: ['talk_stubborn_open', 'talk_stubborn_mid', 'stubborn'],
  smile_closed: ['talk_smile_open', 'talk_smile_mid', 'smile_closed'],
  neutral: ['talk_neutral_open', 'talk_neutral_mid', 'neutral'],
};
const flap = (f, base) => {
  const wins = SPEECH[shotAt(f).id] || [];
  if (!wins.some(([a, b]) => f >= a && f <= b)) return base;
  return FLAP[base][Math.floor(f / 4) % 3]; // mulut berganti tiap 4 frame: buka / setengah / tutup
};

export const actorsAt = (f, T) => {
  const S = shotAt(f), out = [];
  const u = (f - S.a) / (S.b - S.a); // 0..1 di dalam shot
  const pakde = (pos, expr, opts = {}) => out.push(R(T, 'pakde', { seed: 11, expr, look: 0.2, facing: 0, ...idle(f, 11), ...opts },
    pos, { s: opts.s || 0.95, tint: '#ffe8d0' }));
  const andi = (pos, expr, opts = {}) => out.push(R(T, 'andi', { seed: 7, expr, look: 0.2, facing: 0, ...idle(f, 7), ...opts },
    pos, { s: opts.s || 0.95, tint: '#ffe8d0' }));
  // Warga figuran / petugas: outfit reuse dari roman.js.
  const warga = (outfit, seed, pos, expr, opts = {}) => out.push(R(T, outfit, { seed, expr, look: 0.2, facing: opts.facing || 0, ...idle(f, seed), ...opts },
    pos, { s: opts.s || 0.85, tint: '#ffe8d0' }));
  switch (S.id) {
    case 's1': { // Pakde MEMBUNGKUK lalu MENGANGKAT ban (lengan + badan berubah di tengah shot)
      if (u < 0.45) pakde([1.3, DECK, -3.4], 'neutral', { R: 'reach', L: 'hang', tilt: 12 });
      else pakde([1.3, DECK, -3.4], 'neutral', { R: 'lift', L: 'hang', tilt: 2 });
      break; }
    case 's2': // Warga BERGEROMBOL berbisik di ujung gang, Pakde bekerja membungkuk di latar depan
      pakde([1.3, DECK, -3.4], 'neutral', { R: 'lift', L: 'hang', tilt: 9, s: 0.95 });
      warga('civB', 31, [-1.2, DECK, -8.5], 'neutral', { L: 'temple', facing: 0.5, s: 0.75 });
      warga('civC', 33, [-0.4, DECK, -8.8], 'neutral', { L: 'cheek', facing: -0.5, s: 0.75 });
      warga('workA', 35, [0.5, DECK, -8.6], 'neutral', { R: 'point', facing: 0.4, s: 0.75 });
      break;
    case 's3': break; // insert tumpukan ban (+ sepeda di belakang, S4)
    case 's4': break; // insert ban merah + sepeda tua
    case 's5': { // Andi BERJALAN (kanan ke kiri) sambil menutup hidung
      const w = walkLerp(f, 518, 658, 1.1, -3.2, -1.1, -3.2);
      const ph = walkPhase(f, 518, 1.1, 0.7);
      andi([w.x, DECK, w.z], 'stubborn', { L: 'cheek', R: 'hang', step: q(ph, 2), tilt: 6, bob: q(0.05 * Math.abs(Math.sin(Math.PI * 2 * ph)), 3) });
      break; }
    case 's6': // CLOSE-UP Andi protes + mouth flap, Pakde tenang di latar
      andi([0.4, DECK, -3.2], flap(f, 'stubborn'), { R: 'point', L: 'hang', s: 1.15 });
      pakde([1.35, DECK, -3.7], 'neutral', { s: 0.8 });
      break;
    case 's7': // CLOSE-UP Pakde tersenyum misterius + mouth flap, Andi bingung
      pakde([1.0, DECK, -3.4], flap(f, 'smile_closed'), { L: 'hip', R: 'hang', s: 1.15 });
      andi([0.0, DECK, -3.0], 'neutral', { s: 0.8, headTilt: 7 });
      break;
    case 's8': // Andi di BERANDA, mengusir nyamuk (tangan wave)
      andi([3.4, 0.18, -9.4], 'stubborn', { R: 'wave', wv: f * 0.35, L: 'hang' });
      break;
    case 's9': break; // hujan rintik di selokan, tanpa karakter
    case 's10': // INTERIOR rumah Pakde, Pakde menatap foto, Sedih
      pakde([-7.0, DECK, -7.2], 'sad', { s: 0.95, tilt: 2 });
      break;
    case 's11': break; // close-up foto banjir (warga mengangkat barang, di kanvas foto)
    case 's12': { // Pakde BERJALAN pergi membawa keranjang, Andi mengintip dari balik pagar
      const w = walkLerp(f, 1434, 1576, 0.15, -3.0, 0.15, -6.4);
      const ph = walkPhase(f, 1434, 0.9, 0.7);
      pakde([w.x, DECK, w.z], 'neutral', { R: 'hang', L: 'hang', step: q(ph, 2), tilt: 4, s: 0.9, bob: q(0.05 * Math.abs(Math.sin(Math.PI * 2 * ph)), 3) });
      andi([1.1, DECK, -3.5], 'stubborn', { L: 'temple', R: 'hang', s: 0.9, headTilt: 8 });
      break; }
    case 's13': // Andi DAN petugas mengangkat ban ke bak truk
      andi([1.2, DECK, -3.6], 'stubborn', { R: 'lift', L: 'hang', tilt: 8, s: 0.9 });
      warga('workB', 21, [-1.0, DECK, -3.6], 'stubborn', { R: 'lift', L: 'hang', tilt: 8, s: 0.9 }); // di depan sudut kiri truk, jangan di belakang kabin
      break;
    case 's14': // Warga menutup jendela (2 orang di depan rumah)
      warga('civB', 31, [-2.0, DECK, -7.5], 'neutral', { R: 'up', s: 0.85 });
      warga('workA', 35, [2.0, DECK, -8.0], 'neutral', { R: 'up', s: 0.85 });
      break;
    case 's15': { // Andi LARI dari longsor menuju kamera/pintu
      const w = walkLerp(f, 1822, 1963, -0.3, -4.6, 0.9, -3.0);
      const ph = walkPhase(f, 1822, 1.9, 0.8);
      andi([w.x, DECK, w.z], 'shock', { R: 'up', L: 'up', step: q(ph, 2), tilt: 9, s: 0.9, blink: 0, bob: q(0.06 * Math.abs(Math.sin(Math.PI * 2 * ph)), 3) });
      break; }
    case 's16': // Andi di AMBANG PINTU, tangan menahan pintu
      andi([0.35, DECK, -3.2], 'shock', { R: 'reach', L: 'hang', s: 0.9, blink: 0, tilt: 3 });
      break;
    case 's17': // CLOSE-UP Pakde pulang basah kuyup + mouth flap, Andi kaget di tepi
      pakde([0.9, DECK, -3.4], flap(f, 'neutral'), { s: 1.15 });
      andi([0.0, DECK, -3.0], 'shock', { s: 0.85, blink: 0 });
      break;
    case 's18': { // Andi BERLARI mengambil ban, lalu menyusun kembali; Pakde membantu
      if (u < 0.55) {
        const w = walkLerp(f, 2208, 2284, -1.0, -3.2, 1.6, -3.8);
        const ph = walkPhase(f, 2208, 1.6, 0.7);
        andi([w.x, DECK, w.z], 'sad', { R: 'up', L: 'up', step: q(ph, 2), tilt: 8, s: 0.9, bob: q(0.05 * Math.abs(Math.sin(Math.PI * 2 * ph)), 3) });
      } else {
        andi([1.6, DECK, -3.8], 'sad', { R: 'lift', L: 'hang', tilt: u < 0.75 ? 10 : 3, s: 0.9 });
      }
      pakde([2.3, DECK, -4.2], 'neutral', { R: 'lift', L: 'hang', tilt: 8, s: 0.9 });
      break; }
    case 's19': // Berdiri berdampingan di tepi selokan, hujan reda (kartu tidak bisa duduk)
      pakde([1.15, DECK, -3.6], 'neutral', { s: 0.9 });
      andi([0.3, DECK, -3.4], 'sad', { s: 0.9 });
      break;
  }
  return out;
};

// ---------- FX: hujan visual + nyamuk ----------
// Kartu hujan: garis-garis jatuh + cipratan, digambar tiap frame (kunci = nomor frame,
// jadi polanya bergerak). Ditempatkan 2.3 m di depan kamera, menutupi seluruh frame.
export const fxAt = (f, T) => {
  const S = shotAt(f), out = [];
  if (S.id === 's8') { // nyamuk berterbangan di dekat kepala Andi di beranda
    out.push({ key: 'mosq' + f, draw: (p) => {
      const g = p.g; g.save(); g.fillStyle = '#2b2b2b';
      for (let i = 0; i < 3; i++) {
        const x = 300 + 175 * Math.cos(f * 0.07 + i * 2.1), y = 700 + 75 * Math.sin(f * 0.11 + i * 1.7);
        g.beginPath(); g.ellipse(x, y, 14, 10, 0, 0, Math.PI * 2); g.fill(); // nyamuk 2x lebih besar, orbit di sekitar kepala (dulu menempel di pipi)
      }
      g.restore();
    }, x: 3.4, y: 1.35, z: -9.2, s: 0.55, blob: false, shadow: false, order: 10, tint: '#ffffff' });
  }
  const rain = { s9: 'light', s14: 'heavy', s15: 'heavy', s16: 'heavy', s17: 'heavy' }[S.id];
  if (rain && !RAIN_V2) { // hujan 2D lama — dimatikan saat Rain v2 aktif
    const C = camAt(f);
    const dx = C.look[0] - C.pos[0], dy = C.look[1] - C.pos[1], dz = C.look[2] - C.pos[2];
    const len = Math.hypot(dx, dy, dz) || 1, d = 2.3, heavy = rain === 'heavy';
    out.push({ key: 'rain' + f, draw: (p) => {
      const g = p.g; g.save();
      g.strokeStyle = 'rgba(205,225,245,0.85)'; g.lineWidth = 3; g.lineCap = 'round';
      const n = heavy ? 60 : 40;
      for (let i = 0; i < n; i++) {
        const x = (i * 173 + f * 7) % 600, y0 = (i * 269 + f * (heavy ? 26 : 15)) % 1050 - 50, l2 = heavy ? 55 : 38;
        g.beginPath(); g.moveTo(x, y0); g.lineTo(x + 7, y0 + l2); g.stroke();
      }
      g.fillStyle = 'rgba(205,225,245,0.7)'; // cipratan di tanah (bawah frame)
      for (let i = 0; i < 10; i++) {
        const x = (i * 211 + f * 13) % 600, y = 920 + ((i * 67) % 60);
        g.beginPath(); g.ellipse(x, y, 10 + ((f + i) % 8), 4, 0, 0, Math.PI * 2); g.fill();
      }
      g.restore();
    }, x: C.pos[0] + (dx / len) * d, y: C.look[1] - 1.15, z: C.pos[2] + (dz / len) * d, s: 1.1, blob: false, shadow: false, order: 10, tint: '#ffffff' });
  }
  return out;
};
