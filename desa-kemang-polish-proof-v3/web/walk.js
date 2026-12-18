// walk.js — sistem langkah kaki Desa Kemang (perbaikan bos untuk episode 2).
// Fase langkah diturunkan dari JARAK TEMPUH (meter), bukan waktu: frekuensi
// dan panjang langkah otomatis sinkron kecepatan jalan, telapak stance
// bergerak mundur relatif badan seirama badan maju (anti-meluncur sebisa
// kartu frontal chibi). Semua fungsi murni dari nomor frame/jarak —
// seek deterministik, kompatibel render per frame GitHub Actions.
//
// Pakai di pengarahan episode:
//   const w = createPathWalker([[x,z],...], { t0, t1, stride: 0.72 });
//   const s = w.at(t, cameraRight); // {x,z,dist,speed,amp,lateral,phase}
//   ch.position.set(s.x, groundY, s.z); // bob internal char4: kaki tetap menapak
//   ch.userData.setPose({ expr, blink, walk: s.walk, bob: s.bobUnits });
//   card.rotation.z = s.roll;
// Berhenti: amp meluruh mengikuti kecepatan (langkah mengecil, kaki
// merapat sendiri karena amp->0 mengembalikan pose berdiri char4).
// Berputar di tempat: turnSteps(t, t0, t1) memberi fase+amp langkah kecil.

const clamp01 = v => Math.max(0, Math.min(1, v));
const smooth = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
const lerp = (a, b, k) => a + (b - a) * k;

// Profil jarak: ease-in/out halus di ujung, nyaris konstan di tengah —
// tokoh tidak meluncur masuk/keluar langkah.
const distEase = u => u - Math.sin(u * Math.PI * 2) / (Math.PI * 2) * 0.55;
const distEaseDeriv = u => 1 - Math.cos(u * Math.PI * 2) * 0.55;

export function gaitFromDist(dist, speed, lateral, stride = 0.72) {
  // satu siklus penuh = 2 langkah = 2*stride meter
  const phase = dist / (2 * stride);
  // amp mengikuti kecepatan: jalan santai 0,9-1,1 m/s = amp penuh,
  // melambat -> langkah mengecil, berhenti -> kaki merapat (amp 0).
  const amp = clamp01(Math.abs(speed) / 0.85);
  // bob badan: dua puncak per siklus (midstance tiap kaki), 2,8 cm
  const bob = 0.028 * amp * Math.abs(Math.sin(Math.PI * dist / stride));
  // goyang badan menyamping mengikuti tumpuan kaki bergantian
  const roll = 0.02 * amp * Math.sin(2 * Math.PI * phase);
  return {
    phase, amp, bob, roll,
    bobUnits: -bob * 571, // satuan desain char4 (571 u = 1 m), naik = negatif
    walk: amp > 0.01 ? { phase, amp, lateral } : null,
  };
}

// Langkah kecil berputar di tempat: fase maju selama putaran, amp kecil.
export function turnSteps(t, t0, t1, phase0 = 0) {
  const u = clamp01((t - t0) / (t1 - t0));
  const env = Math.sin(Math.PI * u); // masuk/keluar halus
  return {
    phase: phase0 + u * 1.5, // 3 langkah kecil
    amp: 0.45 * env,
    bob: 0.012 * env * Math.abs(Math.sin(u * Math.PI * 3)),
    roll: 0.012 * env * Math.sin(u * Math.PI * 6),
  };
}

export function createPathWalker(points, { t0 = 0, t1 = 1, stride = 0.72 } = {}) {
  const segs = [];
  let len = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const dx = points[i + 1][0] - points[i][0];
    const dz = points[i + 1][1] - points[i][1];
    const l = Math.hypot(dx, dz);
    segs.push({ a: points[i], b: points[i + 1], l, start: len,
      dir: l ? [dx / l, dz / l] : [0, 0] });
    len += l;
  }
  const posAt = (s) => {
    s = Math.max(0, Math.min(len, s));
    for (const seg of segs) {
      if (s <= seg.start + seg.l || seg === segs[segs.length - 1]) {
        const k = seg.l ? (s - seg.start) / seg.l : 0;
        return { x: lerp(seg.a[0], seg.b[0], k), z: lerp(seg.a[1], seg.b[1], k),
          dir: seg.dir };
      }
    }
    const last = points[points.length - 1];
    return { x: last[0], z: last[1], dir: [0, 0] };
  };
  return {
    length: len,
    // cameraRight: [x,z] vektor kanan layar (untuk lateral langkah)
    at(t, cameraRight = [1, 0]) {
      const u = clamp01((t - t0) / (t1 - t0));
      const dist = len * distEase(u);
      const speed = (u <= 0 || u >= 1) ? 0
        : len * distEaseDeriv(u) / (t1 - t0);
      const p = posAt(dist);
      const lateral = p.dir[0] * cameraRight[0] + p.dir[1] * cameraRight[1];
      const gait = gaitFromDist(dist, speed, lateral, stride);
      return { x: p.x, z: p.z, dir: p.dir, dist, speed, lateral,
        moving: speed > 0.03, ...gait };
    },
  };
}

// Transisi duduk<->berdiri: sitK 1.25 (bangku warung 0,355 m) -> 0,
// badan condong ke depan di tengah gerakan. Fungsi murni waktu.
export function standUp(t, t0, t1, sitK0 = 1.25) {
  const u = clamp01((t - t0) / (t1 - t0));
  const k = smooth(u);
  return { sitK: sitK0 * (1 - k), lean: 0.10 * Math.sin(Math.PI * u),
    done: u >= 1, started: u > 0 };
}
export function sitDown(t, t0, t1, sitK1 = 1.25) {
  const u = clamp01((t - t0) / (t1 - t0));
  const k = smooth(u);
  return { sitK: sitK1 * k, lean: 0.10 * Math.sin(Math.PI * u),
    done: u >= 1, started: u > 0 };
}
