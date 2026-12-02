// Shot plan "Kentongan Mbah Karso" v2 — Alur 3 Pewaris (2026-12-02).
// 19 shot, 2565 frame @ 30 fps (85.5 s @ 4.5 dtk/adegan, VO belum ada).
// S1 0-134, S2 135-269, S3 270-404, S4 405-539, S5 540-674, S6 675-809,
// S7 810-944, S8 945-1079, S9 1080-1214, S10 1215-1349, S11 1350-1484,
// S12 1485-1619, S13 1620-1754, S14 1755-1889, S15 1890-2024, S16 2025-2159,
// S17 2160-2294, S18 2295-2429, S19 2430-2564.
// STILLS SAJA: frame tengah tiap shot (f = (n-1)*135 + 67).
// Alur Pewaris: Bagas menabuh sendiri tapi warga tidak bangun — twist-nya bukan
// fungsi benda, melainkan tangan yang menabuhnya; akhir serah terima, bukan pemulihan.
// TIDAK ada caption/teks di dalam gambar.
// GSAP (2026-12-02): S11 memakai G.* dari motion.js untuk 3 pukulan kentongan
// (lihat hitCycle di bawah). Shot lain tidak disentuh — stills v2 mereka tetap berlaku.
import { G } from './motion.js';
export const FPS = 30, TOTAL = 2565, DECK = 0;
export const SHOTS = [
  { id: 's1', a: 0, b: 134, light: 'malam' },
  { id: 's2', a: 135, b: 269, light: 'malam' },
  { id: 's3', a: 270, b: 404, light: 'malam' },
  { id: 's4', a: 405, b: 539, light: 'malam' },
  { id: 's5', a: 540, b: 674, light: 'malam' },
  { id: 's6', a: 675, b: 809, light: 'malam' },
  { id: 's7', a: 810, b: 944, light: 'sore' },
  { id: 's8', a: 945, b: 1079, light: 'sore' },
  { id: 's9', a: 1080, b: 1214, light: 'malamApi' },
  { id: 's10', a: 1215, b: 1349, light: 'malamApi' },
  { id: 's11', a: 1350, b: 1484, light: 'malamApi' },
  { id: 's12', a: 1485, b: 1619, light: 'malam' },
  { id: 's13', a: 1620, b: 1754, light: 'malamApi' },
  { id: 's14', a: 1755, b: 1889, light: 'malamApi' },
  { id: 's15', a: 1890, b: 2024, light: 'malam' },
  { id: 's16', a: 2025, b: 2159, light: 'malam' },
  { id: 's17', a: 2160, b: 2294, light: 'malamApi' },
  { id: 's18', a: 2295, b: 2429, light: 'malam' },
  { id: 's19', a: 2430, b: 2564, light: 'fajar' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));

// ---------- S11: 3 pukulan kentongan Bagas (GSAP) ----------
// 45 frame per pukulan; impact di frame lokal 22, 67, 112 (f 1372, 1417, 1462).
// Frame tengah still (f1417) tepat di impact ke-2: lengan sudah menghantam,
// badan condong ke depan, kentongan bergetar, kamera menendang.
// Per pukulan: angkat lengan 0-17f (power2.out, antisipasi), hantam 17-22f
// (power3.in, cepat), settle 22-45f (elastic.out, kenyal).
const HIT_LEN = 45, HIT_WINDUP = 17, HIT_STRIKE = 22;
const hitCycle = (f) => {
  const L = f - 1350, c = ((L % HIT_LEN) + HIT_LEN) % HIT_LEN;
  let dImpact = 99;
  for (const k of [0, 1, 2]) { const d = L - (22 + k * HIT_LEN); if (d >= 0 && d < dImpact) dImpact = d; }
  let lift, tilt, squash, bob;
  if (c < HIT_WINDUP) { // angkat lengan
    const p = G.power2Out(c / HIT_WINDUP);
    lift = p; tilt = lerp(5, -2, p); squash = 1; bob = 0;
  } else if (c < HIT_STRIKE) { // hantam ke bawah
    const p = G.ease('power3.in')((c - HIT_WINDUP) / (HIT_STRIKE - HIT_WINDUP));
    lift = 1 - p; tilt = lerp(-2, 11, p); squash = 1; bob = -0.02 * p;
  } else { // impact + settle kenyal
    const p = (c - HIT_STRIKE) / (HIT_LEN - HIT_STRIKE);
    const e = Math.min(1, G.elasticOut(p));
    lift = 0; tilt = lerp(11, 5, e); squash = 1 - 0.04 * (1 - e); bob = -0.02 * (1 - p);
  }
  return { lift, tilt, squash, bob, dImpact };
};

// ---------- lights ----------
export const LIGHTS = {
  malam: { az: 250, el: 30, sky: '#8a94b8', ground: '#3a3644', hemi: 1.05, sun: '#a8b8d8', sunI: 1.2, fog: '#2a2a40', fogNear: 40, fogFar: 420,
    skyTop: '#141c38', skyHor: '#3a3a55', sunDisc: '#e8ecf8', sunSize: 0.004, sat: 1.0, gain: '#c8c8e0', vig: 0.3, shadowExt: 14 },
  malamApi: { az: 230, el: 25, sky: '#a89890', ground: '#4a3a34', hemi: 0.95, sun: '#ff9a4a', sunI: 1.7, fog: '#3a2a28', fogNear: 40, fogFar: 400,
    skyTop: '#241a30', skyHor: '#5a3a28', sunDisc: '#ffb060', sunSize: 0.004, sat: 1.05, gain: '#e8d0c0', vig: 0.3, shadowExt: 14 },
  sore: { az: 210, el: 38, sky: '#cfe8ff', ground: '#7a6a55', hemi: 1.35, sun: '#ffe0a8', sunI: 2.8, fog: '#e8d8b8', fogNear: 45, fogFar: 480,
    skyTop: '#4a86d8', skyHor: '#ffd9a0', sunDisc: '#fffbe8', sunSize: 0.003, sat: 1.1, gain: '#ffffff', vig: 0.22, shadowExt: 14 },
  fajar: { az: 260, el: 16, sky: '#ffd9a8', ground: '#6a5a48', hemi: 1.15, sun: '#ffb87a', sunI: 2.2, fog: '#e8c8a8', fogNear: 45, fogFar: 480,
    skyTop: '#5a7ab8', skyHor: '#ffb87a', sunDisc: '#fff3c4', sunSize: 0.004, sat: 1.1, gain: '#ffe8d0', vig: 0.26, shadowExt: 14 },
};
export const lightFor = (S, f) => ({ ...LIGHTS[S.light] });

// ---------- cameras ----------
// Pos ronda di (0, -4.5); kentongan tergantung di (0, 1.6, -3.58); warung di (-3.4, -8.2).
const CAMS = {
  s1: [ // Slow Push-In: Mbah menabuh kentongan di pos ronda
    { f: 0, pos: [0.3, 1.8, 1.2], look: [0.2, 1.4, -4.2], fov: 46 },
    { f: 134, pos: [0.3, 1.75, 0.5], look: [0.2, 1.4, -4.2], fov: 44 },
  ],
  s2: [ // Quick Punch-In: close-up kentongan + jam dinding pukul 2 (jam di tiang kiri)
    { f: 135, pos: [-0.5, 1.8, 0.8], look: [-0.55, 1.75, -3.55], fov: 48 },
    { f: 269, pos: [-0.5, 1.78, 0.4], look: [-0.55, 1.75, -3.55], fov: 46 },
  ],
  s3: [ // Pan Right, wide: warga bergerombol berbisik di ujung gang
    { f: 270, pos: [-0.8, 2.0, 5.0], look: [0, 1.2, -6.0], fov: 50 },
    { f: 404, pos: [0.0, 1.9, 4.0], look: [0.3, 1.2, -6.5], fov: 48 },
  ],
  s4: [ // Slow Push-In: INTERIOR kamar Bagas, terbangun menutup telinga (kamera di sudut kamar)
    { f: 405, pos: [-5.2, 1.7, -5.0], look: [-7.0, 1.1, -7.2], fov: 48 },
    { f: 539, pos: [-5.4, 1.68, -5.1], look: [-7.0, 1.1, -7.2], fov: 46 },
  ],
  s5: [ // CLOSE-UP Bagas protes menunjuk, Mbah tenang di latar (kamera mundur)
    { f: 540, pos: [0.9, 1.95, -0.2], look: [1.1, 1.85, -3.6], fov: 42 },
    { f: 674, pos: [0.9, 1.93, -0.6], look: [1.1, 1.85, -3.6], fov: 41 },
  ],
  s6: [ // CLOSE-UP Mbah tersenyum misterius, tangan di pinggang (kamera geser kanan)
    { f: 675, pos: [0.6, 1.95, -1.0], look: [0.8, 1.95, -3.8], fov: 44 },
    { f: 809, pos: [0.6, 1.93, -1.3], look: [0.8, 1.95, -3.8], fov: 43 },
  ],
  s7: [ // Pan Left: Mbah BERJALAN pergi ke pasar, Bagas mengintip dari balik pagar
    { f: 810, pos: [0.7, 1.8, 2.4], look: [0.5, 1.3, -5.0], fov: 46 },
    { f: 944, pos: [-0.1, 1.75, 1.8], look: [0.3, 1.3, -5.5], fov: 44 },
  ],
  s8: [ // Quick Punch-In: Bagas mengendap membawa kentongan ke gudang
    { f: 945, pos: [0.6, 1.7, -0.5], look: [2.4, 1.0, -5.8], fov: 46 },
    { f: 1079, pos: [0.9, 1.65, -1.2], look: [2.4, 1.0, -5.8], fov: 44 },
  ],
  s9: [ // Slow Push-In: warung Bu Siti terbakar, api + asap (kamera dari gang, pos ronda di luar frame)
    { f: 1080, pos: [1.8, 2.1, 1.5], look: [-3.4, 1.4, -8.2], fov: 50 },
    { f: 1214, pos: [1.8, 2.05, 1.0], look: [-3.4, 1.4, -8.2], fov: 48 },
  ],
  s10: [ // Slow Push-In, wide: gang berasap, jendela tertutup, pos ronda kosong
    { f: 1215, pos: [0.2, 2.0, 3.0], look: [0, 1.3, -4.5], fov: 48 },
    { f: 1349, pos: [0.2, 1.95, 2.4], look: [0, 1.3, -4.5], fov: 46 },
  ],
  s11: [ // Quick Punch-In: Bagas panik menabuh keras-keras di pos ronda (di kanan kentongan)
    { f: 1350, pos: [0.6, 1.85, -0.6], look: [0.55, 1.4, -3.9], fov: 42 },
    { f: 1484, pos: [0.6, 1.83, -1.0], look: [0.55, 1.4, -3.9], fov: 41 },
  ],
  s12: [ // Slow Push-In: gang tetap sunyi, Bagas menoleh bingung
    { f: 1485, pos: [0.2, 1.9, 1.0], look: [0.2, 1.3, -4.0], fov: 46 },
    { f: 1619, pos: [0.2, 1.88, 0.5], look: [0.2, 1.3, -4.0], fov: 44 },
  ],
  s13: [ // Quick Punch-In: Mbah pulang tenang di tengah asap, Bagas kaget (kamera mundur)
    { f: 1620, pos: [0.6, 1.9, 0.2], look: [0.45, 1.5, -3.6], fov: 46 },
    { f: 1754, pos: [0.6, 1.88, -0.2], look: [0.45, 1.5, -3.6], fov: 45 },
  ],
  s14: [ // Medium: tangan Mbah memegang pemukul, kentongan di latar (kamera jauh & rendah)
    { f: 1755, pos: [0.6, 1.55, -0.4], look: [0.6, 1.3, -3.7], fov: 40 },
    { f: 1889, pos: [0.6, 1.53, -0.8], look: [0.6, 1.3, -3.7], fov: 39 },
  ],
  s15: [ // Slow Push-In: Bagas menunduk menyerahkan kentongan kembali
    { f: 1890, pos: [0.5, 1.8, -1.0], look: [0.55, 1.3, -3.7], fov: 40 },
    { f: 2024, pos: [0.5, 1.78, -1.4], look: [0.55, 1.3, -3.7], fov: 39 },
  ],
  s16: [ // Quick Punch-In: Mbah menabuh tiga kali, jendela menyala satu per satu
    { f: 2025, pos: [0.3, 1.85, -0.8], look: [0.5, 1.4, -4.0], fov: 42 },
    { f: 2159, pos: [0.3, 1.83, -1.2], look: [0.5, 1.4, -4.0], fov: 41 },
  ],
  s17: [ // Wide: warga berhamburan membawa ember ke warung, api padam (kamera jauh & tinggi)
    { f: 2160, pos: [-1.0, 2.6, 1.5], look: [-3.0, 1.3, -7.2], fov: 52 },
    { f: 2294, pos: [-1.0, 2.55, 1.0], look: [-3.0, 1.3, -7.2], fov: 50 },
  ],
  s18: [ // Slow Push-In: Mbah mengajari Bagas memegang pemukul (kamera jauh)
    { f: 2295, pos: [0.2, 1.85, 0.8], look: [0.0, 1.4, -4.0], fov: 48 },
    { f: 2429, pos: [0.2, 1.83, 0.4], look: [0.0, 1.4, -4.0], fov: 47 },
  ],
  s19: [ // Slow Push-In: dua pasang tangan menabuh bersama, fajar (kamera jauh)
    { f: 2430, pos: [0.2, 1.8, 1.2], look: [0.0, 1.2, -4.0], fov: 48 },
    { f: 2564, pos: [0.2, 1.75, 0.7], look: [0.0, 1.2, -4.0], fov: 46 },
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
  if (S.id === 's11') { // tendangan kamera tiap impact (GSAP decay, 8 frame)
    const h = hitCycle(f);
    if (h.dImpact < 8) { const env = 1 - G.power2Out(h.dImpact / 8); c.roll = (c.roll || 0) + 1.0 * Math.cos(h.dImpact * 0.9) * env; }
  }
  c.flash = 0;
  c.shadowAt = [0.5, 1, -3.5];
  return c;
};

// ---------- lens ----------
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const FOCUS = {
  s1: [0.3, 1.4, -4.0], s2: [0.3, 1.7, -3.58], s3: [0, 1.2, -6.0], s4: [-6.9, 1.2, -7.0],
  s5: [0.4, 1.9, -3.6], s6: [1.0, 1.95, -3.9], s7: [0.5, 1.3, -5.0], s8: [2.4, 1.0, -5.8],
  s9: [-3.2, 1.4, -8.0], s10: [0, 1.3, -4.5], s11: [0.3, 1.4, -3.9], s12: [0.3, 1.3, -3.9],
  s13: [0.6, 1.5, -3.6], s14: [0.9, 1.55, -3.6], s15: [0.8, 1.3, -3.7], s16: [0.3, 1.4, -4.3],
  s17: [-2.5, 1.2, -7.5], s18: [0.5, 1.4, -4.0], s19: [0.5, 1.2, -4.0],
};
export const dofAt = (f) => {
  const C = camAt(f), id = shotAt(f).id;
  const cinf = (id === 's5' || id === 's6' || id === 's14') ? 9 : 5;
  return { focus: dist(C.pos, FOCUS[id]), cinf };
};

// ---------- world state ----------
// S11: kentongan bergetar tiap impact (dibaca main.js -> kentongan.rotation.z).
export const worldAt = (f) => {
  const S = shotAt(f);
  if (S.id !== 's11') return {};
  const h = hitCycle(f);
  if (h.dImpact >= 10) return {};
  return { kentonganShake: 0.05 * Math.cos(h.dImpact * 0.9) * (1 - G.power2Out(h.dImpact / 10)) };
};

// ---------- actors ----------
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const R = (T, who, o, pos, extra = {}) => ({ key: who + JSON.stringify(o), draw: (p) => T.romanFront(p, who, o), x: pos[0], y: pos[1], z: pos[2], ...extra });
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
const idle = (f, seed) => ({
  bob: q(0.05 * Math.sin((f + seed * 11) * 0.11), 3),
  tilt: q(5 * Math.sin((f + seed * 7) * 0.05), 1),
  headTilt: q(5.5 * Math.sin((f + seed * 5) * 0.037 + 1), 1),
  blink: blinkAt(f, seed),
});
const walkPhase = (f, a, speed = 1.0, stride = 0.7) => ((Math.max(0, f - a) / 30 * speed / (2 * stride)) % 1);
const walkLerp = (f, a, b, x0, z0, x1, z1) => { const t = clamp((f - a) / (b - a)); return { x: lerp(x0, x1, t), z: lerp(z0, z1, t), t }; };

export const actorsAt = (f, T) => {
  const S = shotAt(f), out = [];
  const u = (f - S.a) / (S.b - S.a); // 0..1 di dalam shot
  const mbah = (pos, expr, opts = {}) => out.push(R(T, 'mbah', { seed: 11, expr, look: 0.2, facing: 0, ...idle(f, 11), ...opts },
    pos, { s: opts.s || 0.95, tint: '#ffe8d0' }));
  const bagas = (pos, expr, opts = {}) => out.push(R(T, 'bagas', { seed: 7, expr, look: 0.2, facing: 0, ...idle(f, 7), ...opts },
    pos, { s: opts.s || 0.95, tint: '#ffe8d0' }));
  const warga = (outfit, seed, pos, expr, opts = {}) => out.push(R(T, outfit, { seed, expr, look: 0.2, facing: opts.facing || 0, ...idle(f, seed), ...opts },
    pos, { s: opts.s || 0.85, tint: '#ffe8d0' }));
  switch (S.id) {
    case 's1': // Mbah menabuh kentongan di pos ronda
      mbah([0.55, DECK, -4.0], 'neutral', { R: 'reach', L: 'hang', tilt: 4 });
      break;
    case 's2': break; // close-up kentongan + jam (tanpa karakter)
    case 's3': // Warga bergerombol berbisik, Mbah menabuh di latar
      mbah([0.55, DECK, -4.0], 'neutral', { R: 'reach', L: 'hang', tilt: 4, s: 0.8 });
      warga('civB', 31, [-1.4, DECK, -8.5], 'neutral', { L: 'temple', facing: 0.5, s: 0.75 });
      warga('civC', 33, [-0.5, DECK, -8.8], 'neutral', { L: 'cheek', facing: -0.5, s: 0.75 });
      warga('workA', 35, [0.6, DECK, -8.6], 'neutral', { R: 'point', facing: 0.4, s: 0.75 });
      break;
    case 's4': // Bagas terbangun di kamar, menutup telinga dengan bantal (dua tangan ke telinga)
      bagas([-6.9, DECK, -7.0], 'stubborn', { L: 'cheek', R: 'cheek', s: 1.0 });
      break;
    case 's5': // CLOSE-UP Bagas protes menunjuk, Mbah tenang di latar
      bagas([0.95, DECK, -3.5], 'stubborn', { R: 'point', L: 'hang', s: 1.15 });
      mbah([1.7, DECK, -4.0], 'neutral', { s: 0.85 });
      break;
    case 's6': // CLOSE-UP Mbah tersenyum misterius, tangan di pinggang; Bagas bingung
      mbah([0.75, DECK, -3.9], 'smile_closed', { L: 'hip', R: 'hang', s: 1.15 });
      bagas([1.05, DECK, -3.5], 'neutral', { s: 0.8, headTilt: 7 });
      break;
    case 's7': { // Mbah BERJALAN pergi ke pasar, Bagas mengintip dari balik pagar
      const w = walkLerp(f, 810, 944, 0.6, -3.0, 0.6, -6.4);
      const ph = walkPhase(f, 810, 0.9, 0.7);
      mbah([w.x, DECK, w.z], 'neutral', { R: 'hang', L: 'hang', step: q(ph, 2), tilt: 4, s: 0.9, bob: q(0.05 * Math.abs(Math.sin(Math.PI * 2 * ph)), 3) });
      bagas([1.1, DECK, -3.5], 'stubborn', { L: 'temple', R: 'hang', s: 0.9, headTilt: 8 });
      break; }
    case 's8': { // Bagas mengendap membawa kentongan ke gudang
      const w = walkLerp(f, 945, 1079, 1.2, -4.6, 2.4, -6.2);
      const ph = walkPhase(f, 945, 1.0, 0.7);
      bagas([w.x, DECK, w.z], 'stubborn', { R: 'lift', L: 'hang', step: q(ph, 2), tilt: 6, s: 0.95, bob: q(0.05 * Math.abs(Math.sin(Math.PI * 2 * ph)), 3) });
      break; }
    case 's9': break; // warung terbakar, tanpa karakter
    case 's10': break; // gang berasap, pos ronda kosong, tanpa karakter
    case 's11': { // Bagas panik menabuh keras-keras di pos ronda (GSAP: 3 pukulan)
      const h = hitCycle(f);
      bagas([0.75, DECK, -3.8], 'shock', {
        R: 'reach', L: 'hang', lift: q(h.lift, 2), tilt: q(h.tilt, 1),
        bob: q(h.bob, 3), s: q(0.95 * h.squash, 3), blink: 0,
      });
      break; }
    case 's12': // Gang sunyi, Bagas menoleh bingung
      bagas([0.3, DECK, -3.9], 'sad', { headTilt: 8 });
      break;
    case 's13': // Mbah pulang tenang di tengah asap, Bagas kaget
      mbah([0.7, DECK, -3.6], 'neutral', { s: 1.0 });
      bagas([0.0, DECK, -3.2], 'shock', { s: 0.85, blink: 0 });
      break;
    case 's14': // Medium: Mbah memegang pemukul, kentongan di latar kiri
      mbah([0.6, DECK, -3.7], 'neutral', { R: 'reach', L: 'hang', s: 1.0 });
      break;
    case 's15': // Bagas menunduk menyerahkan kentongan kembali
      bagas([0.2, DECK, -3.5], 'sad', { R: 'hang', L: 'hang', tilt: 6 });
      mbah([0.9, DECK, -3.9], 'neutral', {});
      break;
    case 's16': // Mbah menabuh tiga kali, jendela menyala (di kanan kentongan)
      mbah([0.8, DECK, -4.0], 'neutral', { R: 'reach', L: 'hang', tilt: 3 });
      break;
    case 's17': // Warga berhamburan membawa ember ke warung (di depan etalase, bukan di dalam warung)
      warga('civB', 31, [-2.8, DECK, -6.2], 'shock', { R: 'up', s: 0.85 });
      warga('civC', 33, [-4.0, DECK, -6.4], 'shock', { R: 'up', s: 0.85 });
      warga('workA', 35, [-2.0, DECK, -6.0], 'shock', { R: 'reach', s: 0.85 });
      bagas([0.0, DECK, -4.0], 'shock', { s: 0.85, blink: 0 });
      mbah([0.9, DECK, -4.2], 'neutral', { s: 0.85 });
      break;
    case 's18': // Mbah mengajari Bagas memegang pemukul di kentongan (renggang, kentongan di tengah)
      mbah([0.8, DECK, -4.0], 'neutral', { R: 'reach', L: 'hang' });
      bagas([-0.8, DECK, -3.8], 'neutral', { R: 'reach', L: 'hang', headTilt: 4 });
      break;
    case 's19': // Berdiri berdampingan, dua pasang tangan menabuh (renggang, kentongan di tengah)
      mbah([0.8, DECK, -4.0], 'neutral', { R: 'reach', L: 'hang' });
      bagas([-0.8, DECK, -3.8], 'neutral', { R: 'reach', L: 'hang' });
      break;
  }
  return out;
};

// ---------- FX: api + asap ----------
// Kartu api/asap digambar tiap frame (kunci = nomor frame, jadi polanya bergerak).
export const fxAt = (f, T) => {
  const S = shotAt(f), out = [];
  const flame = (x, y, z, s) => out.push({ key: 'flame' + S.id + f, draw: (p) => {
    const g = p.g; g.save();
    const fl = (cx, cy, w, h, col) => {
      g.fillStyle = col; g.beginPath();
      g.moveTo(cx - w, cy);
      g.quadraticCurveTo(cx - w * 0.9, cy - h * 0.6, cx, cy - h);
      g.quadraticCurveTo(cx + w * 0.9, cy - h * 0.6, cx + w, cy);
      g.quadraticCurveTo(cx + w * 0.4, cy + h * 0.15, cx, cy + h * 0.1);
      g.quadraticCurveTo(cx - w * 0.4, cy + h * 0.15, cx - w, cy);
      g.fill();
    };
    const wob = Math.sin(f * 0.3) * 8;
    fl(300 + wob, 880, 150, 260, '#e85a1a');
    fl(300 - wob, 900, 110, 200, '#ff9a2a');
    fl(300, 920, 70, 140, '#ffd23a');
    g.restore();
  }, x, y, z, s, blob: false, shadow: false, order: 10, tint: '#ffffff' });
  const smoke = (key, x, y, z, s, a) => out.push({ key: 'smoke' + key + f, draw: (p) => {
    const g = p.g; g.save(); g.globalAlpha = a;
    for (let i = 0; i < 6; i++) {
      const px = 150 + i * 60, py = 300 + (i % 3) * 130;
      g.fillStyle = i % 2 ? '#8a8a8a' : '#6a6a6a';
      g.beginPath(); g.ellipse(px, py, 130, 90, 0, 0, Math.PI * 2); g.fill();
    }
    g.restore();
  }, x, y, z, s, blob: false, shadow: false, order: 9, tint: '#ffffff' });
  if (S.id === 's9') { flame(-3.0, 1.85, -6.3, 1.5); smoke('a', -3.4, 3.4, -7.2, 2.2, 0.75); }
  if (S.id === 's10') { smoke('a', 0, 2.0, -5.0, 2.5, 0.55); smoke('b', -1.5, 2.2, -7.0, 2.0, 0.5); }
  if (S.id === 's11') { flame(-3.4, 1.9, -6.3, 1.1); smoke('a', -3.4, 3.4, -7.2, 2.0, 0.6); }
  if (S.id === 's13') { flame(-3.4, 1.9, -6.3, 0.9); smoke('a', -2.0, 2.2, -6.0, 2.2, 0.5); smoke('b', 0.5, 2.0, -5.0, 2.0, 0.4); }
  if (S.id === 's17') { smoke('a', -3.4, 3.0, -7.4, 1.8, 0.35); }
  return out;
};
