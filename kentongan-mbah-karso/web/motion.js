// Motion helpers: smooth, continuous, "animated" movement for cameras and cards.
// Import in story.js:  import { M, G } from './motion.js';
// GSAP 3.13.0 lives in web/lib/gsap.min.js and MUST be loaded in index.html
// with a classic <script src="./lib/gsap.min.js"></script> BEFORE main.js.
// See the G section below for the one rule that matters: never play in real time.
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
export const ramp = (f, a, b) => clamp((f - a) / (b - a));
export const M = {
  smooth: (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); },           // smootherstep (glides)
  easeOut: (t) => 1 - Math.pow(1 - clamp(t), 3),                                          // fast start, soft land (reference "burst" moves)
  easeIn: (t) => Math.pow(clamp(t), 3),
  back: (t, s = 1.7) => { t = clamp(t) - 1; return t * t * ((s + 1) * t + s) + 1; },        // overshoot then settle (pops, arrivals)
  anticip: (t, s = 0.12) => { t = clamp(t); return t < 0.25 ? -s * Math.sin(t / 0.25 * Math.PI) : M.back((t - 0.25) / 0.75); }, // wind-up then go
  spring: (t, freq = 3, damp = 5) => { t = Math.max(0, t); return 1 - Math.exp(-damp * t) * Math.cos(freq * 2 * Math.PI * t); },  // settle wobble (t in s)
};
// ---------- GSAP (G) — easing + timeline, deterministic per frame ----------
// ATURAN PENTING (2026-12-02, tes GSAP lolos): GSAP normal jalan pakai waktu
// nyata (requestAnimationFrame) -> TIDAK deterministik untuk render frame demi
// frame di GitHub Actions, hasilnya bisa acak tiap shard. Di kit ini GSAP
// HANYA dipakai dengan 2 cara, keduanya di-seek dari nomor frame:
//   1. G.ease("back.out(1.7)") -> fungsi easing murni (t 0..1) -> angka.
//      Signature sama dengan M.easeOut, jadi bisa ganti satu-satu di story.js.
//   2. G.timeline(state, steps) -> timeline yang di-PAUSE; tiap frame panggil
//      tl.seekFrame(f). Jangan pernah .play() di render. Timeline ini dihitung
//      sendiri dari easing GSAP (bukan gsap.timeline), jadi tetap jalan walau
//      window.gsap tidak ada — easing-nya jatuh ke rumus lokal di bawah.
// Kalau window.gsap ada, easing diambil dari gsap.parseEase (persis GSAP).
const _gsap = () => (typeof window !== 'undefined' ? window.gsap : null);
const _localEase = {
  'back.out(1.7)': (t) => { t = clamp(t) - 1; return t * t * 2.7 * t + t * t * 1.7 + 1; },
  'back.out(2)': (t) => { t = clamp(t) - 1; return t * t * 3 * t + t * t * 2 + 1; },
  'elastic.out(1, 0.35)': (t) => { t = clamp(t); return t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI / 3)) + 1; },
  'elastic.out(1, 0.4)': (t) => { t = clamp(t); return t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI / 3)) + 1; },
  'bounce.out': (t) => { t = clamp(t); const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; },
  'power2.out': (t) => 1 - Math.pow(1 - clamp(t), 2),
  'power2.in': (t) => Math.pow(clamp(t), 2),
  'power3.in': (t) => Math.pow(clamp(t), 3),
  'power2.inOut': (t) => { t = clamp(t); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; },
  'power3.out': (t) => 1 - Math.pow(1 - clamp(t), 3),
  'power3.inOut': (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
  'expo.out': (t) => { t = clamp(t); return t === 1 ? 1 : 1 - Math.pow(2, -10 * t); },
  'sine.inOut': (t) => -(Math.cos(Math.PI * clamp(t)) - 1) / 2,
  'circ.out': (t) => Math.sqrt(1 - Math.pow(clamp(t) - 1, 2)),
};
const _easeCache = new Map();
const _ease = (name) => {
  if (!_easeCache.has(name)) {
    let fn = null; const g = _gsap();
    if (g) { try { fn = g.parseEase(name); } catch (e) { fn = null; } }
    _easeCache.set(name, fn || _localEase[name] || M.easeOut);
  }
  return _easeCache.get(name);
};
export const G = {
  /** true kalau gsap.min.js berhasil dimuat (window.gsap ada). */
  available: () => !!_gsap(),
  /** Fungsi easing GSAP berdasarkan nama, mis. G.ease("back.out(1.7)")(t). */
  ease: (name) => _ease(name),
  backOut: (t, s = 1.7) => _ease(`back.out(${s})`)(t),
  elasticOut: (t) => _ease('elastic.out(1, 0.35)')(t),
  bounceOut: (t) => _ease('bounce.out')(t),
  power2InOut: (t) => _ease('power2.inOut')(t),
  power3InOut: (t) => _ease('power3.inOut')(t),
  power2Out: (t) => _ease('power2.out')(t),
  power3Out: (t) => _ease('power3.out')(t),
  expoOut: (t) => _ease('expo.out')(t),
  sineInOut: (t) => _ease('sine.inOut')(t),
  /** Timeline deterministik: steps = [{at: detik, to: {prop: nilai}, duration: detik, ease: "nama GSAP"}].
   *  Nilai awal tiap prop diambil dari `state` saat timeline dibuat. Kembalikan
   *  {seek(tDetik), seekFrame(f, fps=30), duration}. Contoh:
   *    const tl = G.timeline(s, [{at: 0, to: {y: 0}, duration: 0.8, ease: "back.out(1.7)"}]);
   *    // di renderFrame(f): tl.seekFrame(f);
   *  Props yang tidak disebut di step manapun tidak disentuh. */
  timeline: (state, steps) => {
    const segs = []; let end = 0;
    const initial = { ...state }; // seek() harus idempotent: frame boleh
    const cur = { ...state };     // dipanggil urutan acak (stills, shard render)
    // Urutkan per waktu dulu: nilai awal (from) tiap prop harus diambil dari
    // step sebelumnya SECARA KRONOLOGIS, dan apply() harus melewati step yang
    // belum mulai — kalau tidak, from step masa depan menimpa nilai sekarang.
    for (const st of [...steps].sort((a, b) => (a.at || 0) - (b.at || 0))) {
      const at = st.at || 0, dur = st.duration || 0.5;
      const from = {}, to = {};
      for (const k of Object.keys(st.to)) { from[k] = cur[k]; to[k] = st.to[k]; cur[k] = st.to[k]; }
      segs.push({ at, dur, from, to, ease: _ease(st.ease || 'power2.out') });
      end = Math.max(end, at + dur);
    }
    const apply = (t) => {
      Object.assign(state, initial); // mulai dari nilai awal tiap seek
      for (const s of segs) {
        if (t < s.at) continue; // step belum mulai: jangan sentuh state
        const p = clamp((t - s.at) / s.dur), e = s.ease(p);
        for (const k of Object.keys(s.to)) state[k] = lerp(s.from[k], s.to[k], e);
      }
      return state;
    };
    return { seek: apply, seekFrame: (f, fps = 30) => apply(f / fps), duration: end };
  },
};
/** Centripetal Catmull-Rom through 3D points; u in [0,1] over the whole path (constant-ish speed). */
export const spline = (pts, u) => {
  const n = pts.length - 1, x = clamp(u) * n, i = Math.min(n - 1, Math.floor(x)), t = x - i;
  const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n, i + 2)];
  return p1.map((_, k) => 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t * t * t));
};
/** Camera from keys {f,pos,look,fov,roll,ease?}. 3+ keys inside one glide use a spline (no corners).
 *  Every hold creeps (push-in) so nothing ever freezes; add kicks for impacts. */
export const camFromKeys = (K, f, { creep = 0.0012, kicks = [] } = {}) => {
  let c;
  if (f <= K[0].f) c = { ...K[0] };
  else if (f >= K[K.length - 1].f) c = { ...K[K.length - 1] };
  else {
    const i = K.findIndex((k, j) => f >= k.f && f <= K[j + 1].f), a = K[i], b = K[i + 1];
    const ease = M[b.ease || 'smooth'], t = ease((f - a.f) / (b.f - a.f));
    if (b.path) { // optional via-points for curved moves: b.path = [[x,y,z], ...]
      const pts = [a.pos, ...b.path, b.pos]; c = { pos: spline(pts, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t), roll: lerp(a.roll || 0, b.roll || 0, t) };
    } else c = { pos: lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t), roll: lerp(a.roll || 0, b.roll || 0, t) };
  }
  c.fov *= 1 - creep * Math.max(0, f - K[0].f) * 0.15; // gentle push-in during holds
  for (const k of kicks) { const d = f - k.f; if (d >= 0 && d < 7) { const s = (d % 2 ? -1 : 1) * k.a * (1 - d / 7); c.look = [c.look[0], c.look[1] + s * 3, c.look[2] + s * 2]; c.roll = (c.roll || 0) + s * 20; } }
  return c;
};
/** Idle life for a card: breathing bob + small sway, deterministic per seed. Use on EVERY on-screen character. */
export const idle = (f, seed = 1) => ({
  bob: 0.006 * Math.sin((f + seed * 11) * 0.11),
  tilt: 1.2 * Math.sin((f + seed * 7) * 0.05),
  headTilt: 1.5 * Math.sin((f + seed * 5) * 0.037 + 1),
});
/** Blink: 4-frame lid every 0.5-2.3 s. */
export const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
/** Walk: phase for step cycles + planted travel. speed m/s, stride m. */
export const walk = (f, f0, speed = 1.1, stride = 0.8) => { const t = Math.max(0, f - f0) / 30; return { dist: t * speed, phase: (t * speed / (2 * stride)) % 1 }; };
/** Round values used in card keys so canvas redraws happen only when the pose visibly changes. */
export const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
