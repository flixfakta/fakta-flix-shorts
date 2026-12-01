// Shot plan for "Lampu Gang" (storybook-code-test) — 1 shot, 10 s, 300 frames, 30 fps.
// Hook (satu kalimat): "Lampu gang itu menyala sendiri, padahal tidak ada yang menyalakannya."
// Kamera: slow push-in selama 10 detik. Caption putih tebal di bawah, digambar sebagai card.
export const FPS = 30, TOTAL = 300, DECK = 0;
export const SHOTS = [{ id: 'hook', a: 0, b: 299, light: 'senja' }];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));

// ---------- lights ----------
export const LIGHTS = {
  senja: { az: 270, el: 14, sky: '#e8a06a', ground: '#6a4c40', hemi: 1.25, sun: '#ffb46c', sunI: 2.8, fog: '#f0a56e', fogNear: 45, fogFar: 480,
    skyTop: '#4a3f7a', skyHor: '#ff9e5e', sunDisc: '#fff3c4', sunSize: 0.003, sat: 1.15, gain: '#ffe8d0', vig: 0.28, shadowExt: 14 },
};
export const lightFor = (S, f) => ({ ...LIGHTS[S.light] });

// ---------- cameras: slow push-in 10 detik ----------
const BOY = [0.2, 1.3, -2.6];
const CAMS = {
  hook: [
    { f: 0, pos: [0.4, 1.85, 8.0], look: [0.4, 1.5, -4.0], fov: 50 },
    { f: 299, pos: [0.4, 1.78, 5.2], look: [0.4, 1.45, -4.2], fov: 46 },
  ],
};
export const camAt = (f) => {
  const S = shotAt(f), K = CAMS[S.id];
  let c;
  if (f <= K[0].f) c = { ...K[0] };
  else if (f >= K[K.length - 1].f) c = { ...K[K.length - 1] };
  else { const t = smooth((f - K[0].f) / (K[1].f - K[0].f)); c = { pos: lerp3(K[0].pos, K[1].pos, t), look: lerp3(K[0].look, K[1].look, t), fov: lerp(K[0].fov, K[1].fov, t), roll: 0 }; }
  c.flash = 0;
  c.shadowAt = [0, 1, -3];
  return c;
};

// ---------- lens: fokus di Dito ----------
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => { const C = camAt(f); return { focus: dist(C.pos, BOY), cinf: 5 }; };

// ---------- world state ----------
export const worldAt = (f) => ({ lamp: 1 });

// ---------- actors ----------
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const R = (T, who, o, pos, extra = {}) => ({ key: who + JSON.stringify(o), draw: (p) => T.romanFront(p, who, o), x: pos[0], y: pos[1], z: pos[2], ...extra });
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;

/** Caption putih tebal di bawah, digambar sebagai card di depan kamera (pola chatCard). */
const drawCaption = (p) => {
  const g = p.g;
  g.save();
  g.fillStyle = 'rgba(20,12,8,0.55)';
  g.beginPath(); g.roundRect(28, 812, 544, 168, 18); g.fill();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '700 47px Arial, sans-serif';
  g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = '#1a1210';
  g.fillStyle = '#ffffff';
  g.strokeText('Lampu gang itu', 300, 862);
  g.fillText('Lampu gang itu', 300, 862);
  g.strokeText('menyala sendiri,', 300, 928);
  g.fillText('menyala sendiri,', 300, 928);
  g.restore();
};
const captionCard = (cam) => {
  const dx = cam.look[0] - cam.pos[0], dy = cam.look[1] - cam.pos[1], dz = cam.look[2] - cam.pos[2];
  const len = Math.hypot(dx, dy, dz) || 1;
  const d = 3.0;
  return {
    key: 'caption-lampu',
    draw: drawCaption,
    x: cam.pos[0] + (dx / len) * d,
    y: cam.look[1] - 0.80,
    z: cam.pos[2] + (dz / len) * d,
    s: 1.0, blob: false, shadow: false, order: 10, tint: '#ffffff',
  };
};

export const actorsAt = (f, T) => {
  const out = [];
  const idleBob = 0.006 * Math.sin((f + 5 * 11) * 0.11);
  const idleTilt = 1.2 * Math.sin((f + 5 * 7) * 0.05);
  const idleHead = 1.5 * Math.sin((f + 5 * 5) * 0.037 + 1);
  out.push(R(T, 'dito', { seed: 5, expr: 'neutral', look: 0.4, facing: 0, blink: blinkAt(f, 5), bob: q(idleBob, 3), tilt: q(idleTilt, 1), headTilt: q(idleHead, 1) },
    [BOY[0], DECK, BOY[2]], { s: 0.72, tint: '#ffe8d0' }));
  out.push(captionCard(camAt(f)));
  return out;
};

export const fxAt = (f, T) => [];
