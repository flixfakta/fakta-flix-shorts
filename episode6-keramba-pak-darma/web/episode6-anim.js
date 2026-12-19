// Episode 6 "Keramba Pak Darma" — animasi penuh 14 shot, senja.
// Semua gerak fungsi murni nomor frame + timing DATA VO asli
// (episode6-timing.js): seek deterministik, frame sama = pose sama
// urutan apa pun. Satu suara: lip-sync hanya tokoh dialog, mulut
// tertutup (mouth:0) selama narasi. Kata penting dianimasikan pada
// momen kata diucapkan (posisi kata dalam kalimat timing).
// Set resmi Desa Kemang v5 saja; jalur tokoh lewat dek/dermaga/
// panggung saung, tidak menembus pagar/jaring/tiang/gubuk.
import * as THREE from 'three';
import { createPathWalker } from './walk.js';
import { deckYAt } from './jembatan.js';
import { EP6_TIMING, EP6_FRAMES } from './episode6-timing.js';

export { EP6_FRAMES };
const FPS = 30;
const clamp01 = v => Math.max(0, Math.min(1, v));
const smooth = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
const lerp = (a, b, k) => a + (b - a) * k;
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const S = EP6_TIMING.sentences;
const SHOTS = EP6_TIMING.shots;
const sent = n => S[n - 1];
// Waktu kata diucapkan: posisi kata dalam kalimat x durasi kalimat.
function wordTime(n, word) {
  const s = sent(n), words = s.text.split(' ');
  const i = words.findIndex(w => w.toLowerCase().replace(/[.,?]/g, '') === word.toLowerCase());
  return i < 0 ? s.s : s.s + (i + 0.5) / words.length * (s.e - s.s);
}
function blinkAt(t, ph) { const l = (t + ph) % 3.7; return l < 0.16 ? Math.sin(Math.PI * l / 0.16) : 0; }
// Lip-sync dialog saja (pola episode 2): bukaan+vokal dari teks.
function lip(s, t) {
  if (!s || !/^(Galih|Pak Darma|Pak Karto)$/.test(s.speaker)) return {};
  const local = Math.max(0, t - s.s);
  const vowels = (s.text.match(/[aiueo]/gi) || ['a']).map(c => c.toLowerCase());
  const idx = Math.floor(local * 7) % vowels.length;
  return { mouth: 0.18 + 0.72 * Math.abs(Math.sin(local * 10.5 + idx)), mouthShape: vowels[idx] };
}
// Kata kunci subtitle: highlight menyala saat kata itu diucapkan.
const KEYWORDS = { 1: 'berhenti', 2: 'berhenti bersamaan', 3: 'Jangan',
  5: 'menyeberangi jembatan', 7: 'menghitung', 8: 'dua puluh tujuh',
  10: 'lima kurang dua menit', 11: 'makin rapat, makin pelan',
  12: 'tepat jam lima', 13: 'menghadap ke barat', 14: 'lempar',
  15: 'Tidak satu pun menoleh', 17: 'menggenggam ember lebih erat',
  19: 'saung Pak Karto, kosong', 20: 'lonceng kecil yang tidak bergerak',
  21: 'membawa cangkul', 22: 'lonceng itu yang berbunyi',
  24: 'meninggal dua puluh tujuh hari', 25: 'menunduk',
  27: 'menyentuh lonceng itu sekali', 28: 'semua ikan langsung bergerak',
  29: 'menabur pakan sambil tersenyum', 30: 'berebut makan',
  31: 'paling kecil tetap menghadap saung', 32: 'menyisihkan segenggam pakan',
  33: 'Besok jam lima', 34: 'menunggu loncengnya' };

const FISH_C = [58.2, -14.8];           // petak keramba terdekat dek
const WEST = Math.PI * 0.78;            // hadap barat (still Stage A)
const SAUNG_DIR = -Math.PI * 0.72;      // hadap barat laut ke saung
const DECK_Y = 0.55, SAUNG_Y = 0.75;
const BELL_POS = [48.48, 2.72, 23.08];  // pivot gantungan di balok tiang saung

export function createEpisode6Anim(refs) {
  const { galih, darma, karto, camera, scene, lamps, updateMoths,
    jembatan, keramba, sawah } = refs;

  // ---- 27 ikan (bentuk sama still Stage A) + riak cincin lembut ----
  const fishGroup = new THREE.Group(); fishGroup.name = 'ep6-ikan'; scene.add(fishGroup);
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xd8e4e8, roughness: 0.35, metalness: 0.25 });
  const backMat = new THREE.MeshStandardMaterial({ color: 0x3d6b7a, roughness: 0.45, metalness: 0.15 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xe8a34e, roughness: 0.6, side: THREE.DoubleSide });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x101418 });
  const fishes = [], tails = [];
  for (let i = 0; i < 27; i++) {
    const f = new THREE.Group();
    const sc = i === 26 ? 0.62 : 0.9 + (i % 5) * 0.07;
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), bodyMat);
    body.scale.set(1.9, 0.55, 0.72); f.add(body);
    const back = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 8), backMat);
    back.scale.set(1.75, 0.4, 0.6); back.position.y = 0.045; f.add(back);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.24, 4), tailMat);
    tail.rotation.z = Math.PI / 2; tail.scale.z = 0.25; tail.position.x = -0.38; f.add(tail);
    for (const dz of [-0.085, 0.085]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat);
      eye.position.set(0.2, 0.045, dz); f.add(eye);
    }
    f.scale.setScalar(sc); fishGroup.add(f); fishes.push(f); tails.push(tail);
  }
  const rings = [];
  for (const r of [1.15, 1.55, 1.95]) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.035, r, 64),
      new THREE.MeshBasicMaterial({ color: 0xf6e3c8, transparent: true,
        opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.09;
    fishGroup.add(ring); rings.push(ring);
  }
  const fishBase = fishes.map((f, i) => {
    const ring = i < 9 ? 0.72 : i < 19 ? 1.18 : 1.62;
    const idx = i < 9 ? i : i < 19 ? i - 9 : i - 19;
    const cnt = i < 9 ? 9 : i < 19 ? 10 : 8;
    return { r: ring, a: (idx / cnt) * Math.PI * 2 + ring,
      seed: Math.sin(i * 127.1) * 43758.5453 % 1 };
  });
  const angBlend = (a, b, k) => {
    let d = (b - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
    return a + d * k;
  };
  // o: {cx,cz,phase,radiusK,westK,heading,scatter,frenzy,sepK,ringO,tailAmp}
  function layoutFish(t, o) {
    fishGroup.position.set(o.cx, 0, o.cz);
    fishes.forEach((f, i) => {
      const b = fishBase[i];
      if (i === 26 && o.sepK > 0) {
        // ikan terkecil terpisah di sudut barat daya petak, hadap saung
        const a = b.a + o.phase, r = b.r * o.radiusK;
        const px = Math.cos(a) * r, pz = Math.sin(a) * r * 0.82;
        f.position.set(lerp(px, -1.58, o.sepK),
          0.1 + 0.015 * Math.sin(t * 1.7), lerp(pz, 0.98, o.sepK));
        f.rotation.y = angBlend(o.heading, SAUNG_DIR, o.sepK);
      } else {
        const jit = o.frenzy * 0.35 * Math.sin(t * 2.3 + i * 2.39);
        const a = b.a + o.phase + jit * 0.4;
        const r = b.r * o.radiusK * (1 + o.scatter * (0.25 + 0.45 * Math.abs(b.seed)));
        f.position.set(Math.cos(a) * r + o.frenzy * 0.18 * Math.sin(t * 3.1 + i * 1.7),
          0.1 + 0.02 * Math.sin(t * 2.1 + i * 1.31) * (0.4 + o.tailAmp),
          Math.sin(a) * r * 0.82 + o.frenzy * 0.14 * Math.cos(t * 2.7 + i * 2.1));
        // arah renang tangensial lingkaran, dibaur ke hadap barat/saung
        const tangent = Math.atan2(-Math.cos(a), -Math.sin(a));
        f.rotation.y = angBlend(tangent + jit, o.heading, o.westK);
      }
      tails[i].rotation.y = o.tailAmp * 0.55 * Math.sin(t * (5 + o.frenzy * 6) + i * 1.93);
    });
    rings.forEach((r, i) => {
      r.visible = o.ringO > 0.02;
      r.material.opacity = o.ringO * (0.35 - i * 0.07);
      const s = o.radiusK * (1 + 0.02 * Math.sin(t * 0.9 + i));
      r.scale.set(s, s * 0.82, 1);
    });
  }
  // Keadaan ikan per shot: fase lingkaran melambat->berhenti pada kata
  // kunci, lalu diam menghadap barat sampai lonceng dibunyikan.
  function fishState(t, shot) {
    const base = { cx: FISH_C[0], cz: FISH_C[1], phase: 0, radiusK: 1,
      westK: 0, heading: WEST, scatter: 0, frenzy: 0, sepK: 0,
      ringO: 0.9, tailAmp: 1 };
    const stop1 = wordTime(1, 'berhenti');
    switch (shot) {
      case 1: { // sudah bergerak frame 0, berhenti pada kata 'berhenti'
        base.phase = 0.9 * (1 - Math.exp(-(t + 0.6) / 1.6));
        base.westK = smooth((t - (stop1 - 0.6)) / 1.3);
        base.tailAmp = 1 - 0.92 * smooth((t - (stop1 - 0.4)) / 1.1);
        base.ringO = 0.9 - 0.55 * smooth((t - stop1) / 1.4);
        base.radiusK = 1.02 - 0.14 * smooth((t - wordTime(1, 'tujuh')) / 2.2);
        break; }
      case 2: case 9: // lingkaran diam menghadap barat
        base.phase = 0.86; base.westK = 1; base.tailAmp = 0.08;
        base.ringO = 0.35; base.radiusK = 0.88; break;
      case 4: case 5: // kilas sebelum jam lima: berenang normal
        base.phase = 0.3 * (t - SHOTS[3].s); base.radiusK = 1.05; break;
      case 6: { // melingkar makin rapat, makin pelan
        const dt = t - SHOTS[5].s, rapat = wordTime(11, 'rapat,');
        base.phase = 3.28 + 0.08 * dt + 0.24 * (1 - Math.exp(-0.9 * dt));
        base.radiusK = lerp(1.08, 0.84, smooth((t - (rapat - 0.8)) / 2.0));
        base.westK = 0.45 * smooth((t - wordTime(11, 'melingkar,')) / 2.4);
        base.tailAmp = lerp(1, 0.45, smooth(dt / 4));
        break; }
      case 7: case 8: case 10: { // berhenti tepat jam lima, hadap barat
        const dt = t - SHOTS[6].s, berhenti = wordTime(12, 'berhenti.');
        base.phase = 3.95 + 0.32 * (1 - Math.exp(-dt / 1.35));
        base.westK = lerp(0.45, 1, smooth((t - (berhenti - 0.7)) / 1.6));
        base.tailAmp = lerp(0.45, 0.06, smooth((t - (berhenti - 0.5)) / 1.2));
        base.ringO = lerp(0.85, 0.3, smooth((t - berhenti) / 1.6));
        base.radiusK = 0.84 - 0.04 * smooth(dt / 3);
        break; }
      case 12: { // lonceng berbunyi: bergerak ke arah saung
        const gerak = wordTime(28, 'bergerak');
        const k = smooth((t - (gerak - 0.5)) / 1.8);
        base.phase = 4.27 + 0.3 * k; base.westK = 1;
        base.heading = angBlend(WEST, SAUNG_DIR, k);
        base.cx = lerp(FISH_C[0], FISH_C[0] - 0.55, k);
        base.radiusK = lerp(0.8, 0.96, k);
        base.tailAmp = lerp(0.06, 0.9, k);
        base.ringO = lerp(0.3, 0.85, k);
        break; }
      case 13: { // berebut makan, lingkaran pecah; terkecil tetap diam
        const berebut = wordTime(30, 'berebut');
        const k = smooth((t - (berebut - 0.4)) / 1.2);
        base.phase = 4.57 + 0.22 * (t - SHOTS[12].s) + 0.5 * k * (t - berebut > 0 ? Math.min(t - berebut, 2.5) : 0);
        base.westK = lerp(1, 0.12, k); base.heading = SAUNG_DIR;
        base.radiusK = lerp(0.96, 1.28, k); base.scatter = k;
        base.frenzy = k; base.sepK = smooth((t - SHOTS[12].s) / 2.5);
        base.tailAmp = lerp(0.9, 1.5, k); base.ringO = lerp(0.85, 0.25, k);
        break; }
      case 14: { // terkecil tetap menghadap saung, lingkaran mereda (loop)
        const dt = t - SHOTS[13].s;
        base.phase = 6.4 + 0.34 * (1 - Math.exp(-dt / 3.2));
        base.westK = lerp(0.12, 0.72, smooth(dt / 9));
        base.heading = WEST;
        base.radiusK = lerp(1.28, 1.0, smooth(dt / 10));
        base.scatter = 1 - smooth(dt / 8);
        base.frenzy = 1 - smooth(dt / 6);
        base.sepK = 1; base.tailAmp = lerp(1.3, 0.35, smooth(dt / 8));
        base.ringO = lerp(0.25, 0.6, smooth(dt / 9));
        break; }
      default: base.phase = 0.86; base.westK = 1; base.tailAmp = 0.08;
    }
    return base;
  }

  // ---- prop: ember Galih, pakan, lonceng, jam (ember Darma + cangkul
  // Karto sudah tergambar menyatu di kartu tokoh char4) ----
  const mkBucket = color => {
    const g = new THREE.Group(); scene.add(g);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.16, 0.34, 16),
      new THREE.MeshStandardMaterial({ color, roughness: 0.6 }));
    body.position.y = 0.17; body.castShadow = true; g.add(body);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.05, 16),
      new THREE.MeshStandardMaterial({ color: 0x9a7a4a, roughness: 1 }));
    top.position.y = 0.35; g.add(top);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.014, 6, 20, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0x3a3f46, roughness: 0.5, metalness: 0.6 }));
    handle.position.y = 0.34; g.add(handle);
    return g;
  };
  const bucket2 = mkBucket(0x3a6b8c);      // ember titipan Bu Sari (Galih)
  // Segenggam pakan: gumpalan pelet terbaca, bukan partikel titik.
  const feed = new THREE.Group(); scene.add(feed);
  const feedMat = new THREE.MeshStandardMaterial({ color: 0xc9a45e, roughness: 1 });
  const pellets = [];
  for (let i = 0; i < 14; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.038 + (i % 3) * 0.01, 8, 7), feedMat);
    p.castShadow = true; feed.add(p);
    pellets.push({ m: p, ox: Math.sin(i * 2.39) * 0.16, oz: Math.cos(i * 1.71) * 0.16,
      oy: (i % 4) * 0.02, lag: (i % 5) * 0.035 });
  }
  const splash = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.22, 40),
    new THREE.MeshBasicMaterial({ color: 0xf6e3c8, transparent: true, opacity: 0,
      side: THREE.DoubleSide, depthWrite: false }));
  splash.rotation.x = -Math.PI / 2; scene.add(splash);
  function feedArc(t, t0, from, to, sinkT = 0) {
    // lemparan parabola + tenggelam; murni fungsi waktu
    let any = false;
    for (const p of pellets) {
      const u = (t - t0 - p.lag) / 0.85;
      if (u < 0 || u > 2.6) { p.m.visible = false; continue; }
      any = true; p.m.visible = true;
      if (u <= 1) {
        p.m.position.set(lerp(from[0], to[0], u) + p.ox * u,
          lerp(from[1], to[1], u) + Math.sin(Math.PI * u) * 0.85 + p.oy,
          lerp(from[2], to[2], u) + p.oz * u);
      } else { // mendarat lalu tenggelam perlahan
        const v = Math.min(1, (u - 1) / Math.max(0.2, sinkT));
        p.m.position.set(to[0] + p.ox, to[1] - v * 0.3 + p.oy * (1 - v), to[2] + p.oz);
      }
    }
    const su = (t - t0 - 0.8) / 1.5;
    if (su > 0 && su < 1) {
      splash.visible = true;
      splash.position.set(to[0], 0.1, to[2]);
      const s = 1 + su * 3.2; splash.scale.set(s, s, 1);
      splash.material.opacity = 0.55 * (1 - su);
    } else splash.visible = false;
    feed.visible = any;
    return any;
  }
  function feedPile(x, y, z, k) { // segenggam disisihkan di dekat ikan terkecil
    feed.visible = k > 0; splash.visible = false;
    pellets.forEach((p, i) => {
      p.m.visible = k > i / pellets.length;
      p.m.position.set(x + p.ox * 0.8, y + p.oy + 0.02 * Math.sin(i), z + p.oz * 0.8);
    });
  }
  // Lonceng saung: pivot di balok tiang, badan+tali berayun dari pivot.
  const bellPivot = new THREE.Group();
  bellPivot.position.set(...BELL_POS); scene.add(bellPivot);
  const bellRope = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.5, 6),
    new THREE.MeshStandardMaterial({ color: 0x6a4a2c, roughness: 1 }));
  bellRope.position.y = -0.25; bellPivot.add(bellRope);
  const bellBody = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.38, 18),
    new THREE.MeshStandardMaterial({ color: 0xd8b25e, roughness: 0.3, metalness: 0.75 }));
  bellBody.position.y = -0.66; bellBody.castShadow = true; bellPivot.add(bellBody);
  const bellLip = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.028, 8, 20),
    bellBody.material);
  bellLip.rotation.x = Math.PI / 2; bellLip.position.y = -0.85; bellPivot.add(bellLip);
  const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0x6a4a2c, roughness: 0.7 }));
  clapper.position.y = -0.9; bellPivot.add(clapper);
  function bellSwing(t, shot) {
    // diam mutlak sampai disentuh; ingatan kilas shot 11 goyang sangat kecil
    let a = 0;
    if (shot === 11) {
      const bunyi = wordTime(23, 'membunyikannya');
      const diam = wordTime(24, 'diam.');
      const env = smooth((t - bunyi) / 0.8) * (1 - smooth((t - (diam - 0.6)) / 0.9));
      a = 0.05 * env * Math.sin((t - bunyi) * 4.4);
    } else if (shot === 12 || shot === 13 || shot === 14) {
      const touch = wordTime(27, 'menyentuh') + 0.55;
      const dt = t - touch;
      if (dt > 0) a = 0.34 * Math.exp(-dt / 2.6) * Math.sin(dt * 5.2)
        + (shot === 14 ? 0.02 * Math.sin(t * 1.1) : 0);
    }
    bellPivot.rotation.z = a;
    bellPivot.rotation.x = a * 0.45;
  }
  // Jam dinding gubuk (insert shot 6, terbaca di hook): muka kanvas +
  // jarum mesh berputar sesuai menit cerita.
  const clockGrp = new THREE.Group();
  clockGrp.position.set(53.14, 2.04, -12.07); clockGrp.rotation.y = Math.PI;
  scene.add(clockGrp);
  {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#f4ecd8'; g.beginPath(); g.arc(128, 128, 122, 0, 7); g.fill();
    g.strokeStyle = '#3a2c1c'; g.lineWidth = 10; g.stroke();
    g.fillStyle = '#3a2c1c'; g.font = '700 44px system-ui'; g.textAlign = 'center';
    g.fillText('12', 128, 52); g.fillText('6', 128, 238);
    g.fillText('3', 222, 142); g.fillText('9', 36, 142);
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      g.beginPath(); g.lineWidth = 6;
      g.moveTo(128 + Math.sin(a) * 100, 128 - Math.cos(a) * 100);
      g.lineTo(128 + Math.sin(a) * 112, 128 - Math.cos(a) * 112); g.stroke();
    }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.23, 32),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }));
    clockGrp.add(face);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.022, 8, 32),
      new THREE.MeshStandardMaterial({ color: 0x5e4630, roughness: 0.8 }));
    clockGrp.add(rim);
  }
  const handMat = new THREE.MeshBasicMaterial({ color: 0x241a12 });
  const mkHand = (len, w) => {
    const h = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.008), handMat);
    h.geometry.translate(0, len / 2 - 0.02, 0); h.position.z = 0.012;
    clockGrp.add(h); return h;
  };
  const hourHand = mkHand(0.125, 0.028), minHand = mkHand(0.19, 0.02);
  function setClock(minutes) { // menit sejak 16.00
    minHand.rotation.z = -(minutes % 60) / 60 * Math.PI * 2;
    hourHand.rotation.z = -((4 + minutes / 60) % 12) / 12 * Math.PI * 2;
  }
  // Cangkul Pak Karto
  const cangkul = new THREE.Group(); scene.add(cangkul);
  {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 1.18, 8),
      new THREE.MeshStandardMaterial({ color: 0x8a6a42, roughness: 0.9 }));
    handle.position.y = 0.59; handle.castShadow = true; cangkul.add(handle);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.26, 0.03),
      new THREE.MeshStandardMaterial({ color: 0x8b9096, roughness: 0.45, metalness: 0.65 }));
    blade.position.set(0.05, 1.16, 0); blade.rotation.z = 0.5; cangkul.add(blade);
  }

  // ---- subtitle kalimat utuh maks 2 baris seimbang + highlight kata ----
  const subCanvas = document.createElement('canvas');
  subCanvas.width = 1080; subCanvas.height = 1920;
  const subTex = new THREE.CanvasTexture(subCanvas);
  subTex.colorSpace = THREE.SRGBColorSpace;
  subTex.generateMipmaps = false; subTex.minFilter = THREE.LinearFilter; // hindari mipmap basi saat subtitle kosong (seek deterministik)
  scene.add(camera);
  const subPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.51, 0.905),
    new THREE.MeshBasicMaterial({ map: subTex, transparent: true,
      depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
  subPlane.position.set(0, 0, -1.18); subPlane.renderOrder = 50;
  camera.add(subPlane);
  // Dissolve lembut antar lokasi (bidang fade menempel kamera)
  const fadePlane = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.93),
    new THREE.MeshBasicMaterial({ color: 0x140f0a, transparent: true, opacity: 0,
      depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
  fadePlane.position.set(0, 0, -1.17); fadePlane.renderOrder = 49;
  camera.add(fadePlane);
  const FADES = [SHOTS[2].s - 0.45,               // ke kilas jembatan
    wordTime(19, 'saung'),                        // arah hadap -> saung
    wordTime(28, 'ikan'),                         // lonceng -> ikan bergerak
    SHOTS[12].s - 0.45];                          // kembali ke keramba
  let subKey = '';
  function drawSubtitle(s, t) {
    const kw = s ? KEYWORDS[s.n] : null;
    const kwOn = !!(s && kw && t >= wordTime(s.n, kw.split(' ')[0]));
    const key = s ? s.n + (kwOn ? '|k' : '') : '';
    subPlane.visible = !!s; // jeda antar kalimat: bidang mati, bukan tekstur kosong (anti ghost saat seek)
    if (key === subKey) return; subKey = key;
    const g = subCanvas.getContext('2d');
    g.clearRect(0, 0, 1080, 1920);
    if (s) {
      const words = s.text.split(' '); let lines = [s.text];
      if (s.text.length > 30 && words.length > 1) {
        let best = null;
        for (let i = 1; i < words.length; i++) {
          const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
          const score = Math.max(a.length, b.length);
          if (!best || score < best.score) best = { score, lines: [a, b] };
        }
        lines = best.lines;
      }
      let fs = 46; g.textAlign = 'left';
      const setFont = () => { g.font = `600 ${fs}px system-ui, sans-serif`; };
      setFont();
      while (fs > 28 && Math.max(...lines.map(l => g.measureText(l).width)) > 920) { fs -= 2; setFont(); }
      const kwStart = kwOn ? s.text.toLowerCase().indexOf(kw.toLowerCase()) : -1;
      const kwEnd = kwStart >= 0 ? kwStart + kw.length : -1;
      const y0 = 1920 - 150 - (lines.length - 1) * 58;
      let offset = 0;
      lines.forEach((ln, li) => {
        const w = g.measureText(ln).width, x0 = 540 - w / 2;
        g.fillStyle = 'rgba(8,10,16,0.55)';
        g.beginPath(); g.roundRect(x0 - 22, y0 + li * 58 - 46, w + 44, 62, 14); g.fill();
        // gambar per kata supaya rentang kata kunci bisa di-highlight
        let x = x0, pos = offset;
        for (const word of ln.split(' ')) {
          const inKw = kwStart >= 0 && pos + word.length > kwStart && pos < kwEnd;
          g.fillStyle = inKw ? '#ffd166' : '#fff8ec';
          g.fillText(word, x, y0 + li * 58);
          x += g.measureText(word + ' ').width;
          pos += word.length + 1;
        }
        offset += ln.length + 1;
      });
    }
    subTex.needsUpdate = true;
  }

  // ---- penempatan tokoh (pola episode 2) ----
  const billboard = (ch, off = 0) => {
    ch.userData.card.rotation.y = Math.atan2(
      camera.position.x - ch.position.x, camera.position.z - ch.position.z) + off;
  };
  const idle = (ch, t, ph, amp = 1) => {
    const c = ch.userData.card;
    c.rotation.z = 0.008 * amp * Math.sin(t * 0.9 + ph); c.rotation.x = 0;
    c.scale.set(1 - 0.003 * amp * Math.sin(t * 1.45 + ph),
      1 + 0.005 * amp * Math.sin(t * 1.45 + ph), 1);
  };
  const place = (ch, x, y, z, pose, off = 0, t = 0, ph = 0, amp = 1) => {
    ch.visible = true; ch.position.set(x, y, z);
    ch.userData.card.scale.set(1, 1, 1);
    ch.userData.setPose({ mouth: 0, ...pose }); // narasi: mulut tertutup
    idle(ch, t, ph, amp); billboard(ch, off);
  };
  // Lengan char4 = offset tangan [dx,dy] satuan desain dari bahu
  // (dy negatif = tangan terangkat), bukan sudut.
  const HOLD = { armL: [46, 110], elbowL: -16, armR: [-46, 110], elbowR: 16 };
  // Ember dipegang di depan badan menghadap kamera (menyentuh tangan)
  const holdBucket = (b, ch, lift = 0.4, tremble = 0, t = 0) => {
    const dx = camera.position.x - ch.position.x, dz = camera.position.z - ch.position.z;
    const l = Math.hypot(dx, dz) || 1;
    b.visible = true;
    b.position.set(ch.position.x + dx / l * 0.4 + tremble * Math.sin(t * 56),
      ch.position.y + lift + tremble * 0.6 * Math.sin(t * 63 + 1),
      ch.position.z + dz / l * 0.4 + tremble * Math.cos(t * 49));
    b.rotation.y = Math.atan2(dx, dz);
  };
  const walkPose = (ch, ws, y, pose, off, t, ph) => {
    ch.visible = true; ch.position.set(ws.x, y, ws.z);
    ch.userData.card.scale.set(1, 1, 1);
    ch.userData.setPose({ mouth: 0, ...pose, walk: ws.walk, bob: ws.bobUnits });
    ch.userData.card.rotation.z = ws.roll;
    billboard(ch, off);
  };

  // ---- walker per shot (waktu absolut dari timing) ----
  const galihStop = createPathWalker([[49.0, -13.15], [51.45, -13.9]],
    { t0: SHOTS[1].s - 0.7, t1: wordTime(3, 'Jangan') + 0.6, stride: 0.68 });
  const galihBridge = createPathWalker([[28.4, 13.0], [37.7, 13.55]],
    { t0: SHOTS[2].s - 0.4, t1: SHOTS[2].e - 0.3, stride: 0.72 });
  const galihDock = createPathWalker([[44.55, -12.4], [47.4, -12.5], [50.6, -12.9]],
    { t0: SHOTS[3].s - 0.2, t1: SHOTS[3].e - 0.15, stride: 0.7 });
  const kartoIn = createPathWalker([[47.35, 25.0], [48.55, 24.8], [49.9, 24.55]],
    { t0: SHOTS[10].s + 0.25, t1: wordTime(21, 'terdiam') + 0.5, stride: 0.66 });
  const darmaBell = createPathWalker([[52.7, 24.3], [50.7, 23.8], [49.35, 23.62]],
    { t0: wordTime(27, 'berjalan'), t1: wordTime(27, 'menyentuh') + 0.45, stride: 0.66 });
  const galihBell = createPathWalker([[51.3, 23.6], [50.35, 23.95]],
    { t0: wordTime(27, 'berjalan') + 0.35, t1: wordTime(27, 'menyentuh') + 0.7, stride: 0.68 });

  // Kamera keyframe per shot: [waktu, eye, target], interpolasi smooth.
  const CAM = {
    1: [[0, [63.7, 4.8, -22.1], [56.5, 0.8, -13.9]],
        [SHOTS[0].e, [62.1, 4.3, -20.8], [56.9, 0.65, -13.8]]],
    2: [[SHOTS[1].s - 1, [61.9, 3.9, -21.4], [54.0, 0.95, -13.5]],
        [SHOTS[1].e, [61.1, 3.7, -20.8], [54.2, 0.95, -13.6]]],
    // dermaga dari tenggara: Galih masuk jalan papan, Darma menghitung
    // (papan KERAMBA PAK DARMA di latar kanan; insert papan dari barat
    // tertutup pohon tepi danau, jadi tidak dipaksakan)
    4: [[SHOTS[3].s - 1, [59.3, 3.8, -21.3], [52.9, 0.9, -13.5]],
        [SHOTS[3].e, [58.4, 3.55, -20.5], [53.25, 0.9, -13.65]]],
    5: [[SHOTS[4].s - 1, [58.9, 3.65, -20.9], [53.1, 0.9, -13.6]],
        [SHOTS[4].e, [58.2, 3.5, -20.3], [53.4, 0.9, -13.7]]],
    6: [[SHOTS[5].s - 1, [55.9, 2.75, -16.6], [53.25, 2.0, -12.1]],
        [sent(11).s - 0.3, [55.5, 2.65, -16.1], [53.2, 2.02, -12.1]],
        [sent(11).s + 1.7, [62.9, 5.3, -20.9], [57.7, 0.4, -14.6]],
        [SHOTS[5].e, [62.4, 5.0, -20.4], [57.8, 0.4, -14.7]]],
    7: [[SHOTS[6].s - 1, [63.3, 5.0, -21.7], [56.4, 0.8, -14.1]],
        [SHOTS[6].e, [62.2, 4.65, -20.8], [56.5, 0.8, -14.15]]],
    8: [[SHOTS[7].s - 1, [62.6, 4.1, -20.9], [55.9, 0.85, -13.8]],
        [SHOTS[7].e, [62.0, 3.95, -20.4], [56.1, 0.8, -13.9]]],
    9: [[SHOTS[8].s - 1, [58.3, 2.85, -17.9], [53.3, 1.25, -13.4]],
        [SHOTS[8].e, [57.5, 2.7, -17.2], [53.35, 1.2, -13.45]]],
    10: [[SHOTS[9].s - 1, [61.9, 3.9, -20.3], [56.2, 0.9, -13.8]],
        [wordTime(19, 'saung') - 0.35, [60.6, 3.7, -19.6], [55.2, 1.0, -13.6]],
        [wordTime(19, 'saung') + 0.35, [45.7, 3.15, 15.4], [51.3, 1.6, 24.5]],
        [sent(20).s + 0.4, [45.85, 3.05, 15.7], [50.4, 1.8, 24.1]],
        [SHOTS[9].e, [46.95, 2.4, 20.15], [48.55, 1.95, 23.15]]],
    11: [[SHOTS[10].s - 1, [45.8, 3.1, 15.2], [51.2, 1.55, 24.4]],
        [sent(23).e, [46.05, 3.0, 15.65], [51.3, 1.5, 24.35]],
        [SHOTS[10].e, [46.35, 2.9, 16.05], [51.6, 1.42, 24.25]]],
    12: [[SHOTS[11].s - 1, [45.8, 3.05, 15.45], [51.1, 1.5, 24.25]],
        [wordTime(27, 'menyentuh') + 0.8, [47.6, 2.75, 18.6], [49.0, 1.8, 23.5]],
        [wordTime(28, 'ikan') - 0.35, [47.6, 2.75, 18.6], [48.9, 1.85, 23.45]],
        [wordTime(28, 'ikan') + 0.35, [62.7, 4.8, -21.3], [57.4, 0.55, -14.5]],
        [SHOTS[11].e, [62.2, 4.6, -20.9], [57.5, 0.55, -14.5]]],
    13: [[SHOTS[12].s - 1, [62.7, 5.0, -21.7], [55.8, 0.85, -13.95]],
        [SHOTS[12].e, [61.9, 4.75, -21.0], [56.0, 0.8, -14.0]]],
    14: [[SHOTS[13].s - 1, [61.9, 4.0, -20.5], [55.7, 0.85, -14.05]],
        [sent(34).s, [61.0, 3.6, -19.8], [55.75, 0.85, -14.15]],
        [EP6_TIMING.duration, [60.7, 3.45, -19.5], [55.8, 0.85, -14.2]]],
  };
  function camAt(shot, t) {
    const keys = CAM[shot];
    if (!keys) return null;
    if (t <= keys[0][0]) return [keys[0][1], keys[0][2]];
    for (let i = 1; i < keys.length; i++) {
      if (t <= keys[i][0]) {
        const k = smooth((t - keys[i - 1][0]) / Math.max(0.01, keys[i][0] - keys[i - 1][0]));
        return [lerp3(keys[i - 1][1], keys[i][1], k), lerp3(keys[i - 1][2], keys[i][2], k)];
      }
    }
    const last = keys[keys.length - 1];
    return [last[1], last[2]];
  }

  function apply(frame) {
    const t = frame / FPS;
    // ambient hidup (fungsi frame)
    const saungLampK = 1 + 0.7 * smooth((t - wordTime(19, 'menyala.')) / 1.2);
    lamps.forEach((l, i) => {
      const boost = (l.g.name || '').includes('sawah') ? saungLampK : 1;
      l.light.intensity = l.base * boost * (1 + 0.04 * Math.sin(t * 2.1 + i * 1.7));
    });
    updateMoths(t);
    if (jembatan) jembatan.update(t);
    if (keramba) keramba.update(t);
    if (sawah) sawah.update(t);
    fadePlane.material.opacity = 0.92 * Math.max(0, ...FADES.map(c =>
      Math.max(0, 1 - Math.abs(t - c) / 0.42)));

    const active = S.find(s => t >= s.s && t <= s.e + 0.15);
    const cur = active || [...S].reverse().find(s => t > s.e) || S[0];
    const shotObj = SHOTS.find(s => t < s.e + 0.45) || SHOTS[13];
    const shot = shotObj.shot;
    drawSubtitle(t < S[0].s ? S[0] : (active || null), t);
    const lipFor = who => (active && active.speaker === who ? lip(active, t) : {});
    const blink = ph => blinkAt(t, ph);

    for (const ch of [galih, darma, karto]) ch.visible = false;
    bucket2.visible = false;
    feed.visible = false; splash.visible = false; cangkul.visible = false;
    fishGroup.visible = ![3, 11].includes(shot) &&
      !(shot === 10 && t > wordTime(19, 'saung')) &&
      !(shot === 12 && t < wordTime(28, 'ikan'));
    if (fishGroup.visible) layoutFish(t, fishState(t, shot));
    bellSwing(t, shot);
    // jam gubuk: 16.52 kilas, 16.58 shot 6, 17.00 sesudahnya
    setClock(shot <= 2 ? 60 : shot <= 5 ? 52
      : shot === 6 ? lerp(58, 59.6, smooth((t - SHOTS[5].s) / 3)) : 60);

    // kamera (shot 3 follow Galih di jembatan)
    if (shot === 3) {
      const gs = galihBridge.at(t, [1, 0]);
      const dip = smooth((t - wordTime(6, 'bayangan')) / 1.4)
        * (1 - smooth((t - wordTime(6, 'arus.')) / 1.2));
      camera.position.set(gs.x - 4.6, 3.15 - dip * 0.35, gs.z - 7.4);
      camera.lookAt(gs.x + 0.9, 1.2 - dip * 0.75, gs.z + 0.4);
    } else {
      const [eye, tgt] = camAt(shot, t);
      // napas kamera sangat pelan
      camera.position.set(eye[0] + 0.035 * Math.sin(t * 0.42),
        eye[1] + 0.025 * Math.sin(t * 0.57 + 1), eye[2] + 0.03 * Math.cos(t * 0.38));
      camera.lookAt(tgt[0] + 0.02 * Math.sin(t * 0.31), tgt[1], tgt[2]);
    }

    const darmaDeck = (expr, pose = {}, x = 53.9, z = -13.85, amp = 1) =>
      place(darma, x, DECK_Y, z, { expr, gazeX: 0.45, gazeY: 0.35,
        blink: blink(1.8), ...HOLD, ...pose, ...lipFor('Pak Darma') }, 0, t, 1.1, amp);
    const galihDeck = (expr, pose = {}, x = 52.1, z = -12.8, amp = 1) =>
      place(galih, x, DECK_Y, z, { expr, gazeX: 0.5, gazeY: 0.35,
        blink: blink(0.7), ...pose, ...lipFor('Galih') }, 0, t, 0.4, amp);

    switch (shot) {
      case 1: { // HOOK: lingkaran ikan besar + wajah Darma utuh kanan
        const hold = smooth((t - wordTime(1, 'berhenti')) / 1.2);
        darmaDeck('worried', { gazeX: 0.35, gazeY: 0.4 }, 53.95, -13.8, 1 - 0.85 * hold);
        break; }
      case 2: { // "Jangan diberi makan dulu" — tangan menahan, Galih berhenti
        const jangan = wordTime(3, 'Jangan');
        const raise = smooth((t - (jangan - 0.25)) / 0.45)
          * (1 - smooth((t - sent(4).s) / 1.1));
        const dip = smooth((t - wordTime(4, 'tidak')) / 0.9);
        darmaDeck('worried', { gazeX: -0.55, gazeY: 0.15,
          armR: [lerp(-46, -15, raise), lerp(110, -165, raise)], elbowR: lerp(16, 4, raise) },
          53.55, -13.6);
        darma.userData.setPose({ mouth: 0, expr: 'worried', gazeX: -0.55, gazeY: 0.15, blink: blink(1.8), armL: [46, 110 + 55 * dip], elbowL: -16, armR: [lerp(-46, -15, raise), lerp(110, -165, raise)], elbowR: lerp(16, 4, raise), ...lipFor('Pak Darma') });
        const gs = galihStop.at(t, [1, 0]);
        walkPose(galih, gs, DECK_Y, { expr: t > jangan ? 'surprised' : 'smile',
          gazeX: 0.65, gazeY: 0.1, turn: 0.25, blink: blink(0.7), ...HOLD }, 0.1, t, 0.4);
        holdBucket(bucket2, galih, 0.42, 0, t);
        break; }
      case 3: { // Galih menyeberangi jembatan membawa pakan
        const gs = galihBridge.at(t, [1, 0]);
        const lookDown = smooth((t - wordTime(6, 'bayangan')) / 1.2);
        walkPose(galih, gs, deckYAt(gs.x), { expr: lookDown > 0.5 ? 'worried' : 'smile',
          gazeX: 0.55, gazeY: lerp(0.05, 0.55, lookDown), turn: 0.3,
          blink: blink(0.7), ...HOLD }, 0.12, t, 0.4);
        holdBucket(bucket2, galih, 0.42, 0, t);
        break; }
      case 4: { // dermaga: papan terbaca, Darma menghitung dengan jari
        const gs = galihDock.at(t, [1, 0]);
        walkPose(galih, gs, gs.x < 47.2 ? 0.47 : DECK_Y,
          { expr: 'smile', gazeX: 0.6, gazeY: 0.15, turn: 0.25,
            blink: blink(0.7), ...HOLD }, 0.1, t, 0.4);
        holdBucket(bucket2, galih, 0.42, 0, t);
        const hitung = wordTime(7, 'menghitung');
        const counting = smooth((t - (hitung - 0.3)) / 0.6);
        const tap = counting * Math.abs(Math.sin((t - hitung) * 4.6));
        darmaDeck('worried', { gazeX: lerp(0.2, 0.75, counting), gazeY: 0.4,
          armR: [lerp(-46, 102, counting), lerp(110, 62, counting) - tap * 17],
          elbowR: lerp(16, 8, counting),
          armL: [46, 110], elbowL: -16 }, 52.65, -13.45);
        break; }
      case 5: { // dialog hitungan 27, jari menunjuk satu-satu
        galihDeck('surprised', { gazeX: 0.7, gazeY: 0.1, turn: 0.3 }, 51.55, -12.7);
        bucket2.visible = true; bucket2.position.set(51.15, DECK_Y, -13.65);
        const tap = Math.abs(Math.sin(t * 4.6));
        const shake = active && active.n === 9
          ? 0.16 * Math.sin((t - active.s) * 7) * Math.exp(-(t - active.s) / 0.8) : 0;
        darmaDeck('worried', { gazeX: 0.72, gazeY: 0.42, turn: shake,
          armR: [102, 62 - tap * 17], elbowR: 8 }, 53.15, -13.5);
        break; }
      case 6: { // insert jam 16.58 -> lingkaran makin rapat makin pelan
        const toFish = smooth((t - sent(11).s) / 1.7);
        if (toFish < 0.85) {
          darmaDeck('worried', { gazeX: 0.3, gazeY: -0.15 }, 52.2, -13.3);
          galihDeck('worried', { gazeX: 0.55, gazeY: -0.1 }, 50.9, -12.75);
        } else {
          darmaDeck('worried', {}, 52.7, -13.85);
          galihDeck('surprised', {}, 51.35, -13.15);
        }
        break; }
      case 7: { // tepat jam lima lingkaran berhenti, hadap barat
        const hold = smooth((t - wordTime(12, 'berhenti.')) / 1.2);
        darmaDeck('worried', { gazeX: 0.4, gazeY: 0.42 }, 53.15, -13.85, 1 - 0.85 * hold);
        galihDeck('surprised', { gazeX: 0.55, gazeY: 0.42 }, 51.8, -13.2, 1 - 0.7 * hold);
        break; }
      case 8: { // uji pakan: lempar sisi lain, tidak satu pun menoleh
        const lempar = wordTime(14, 'lempar');
        const wind = smooth((t - (lempar - 0.55)) / 0.5) * (1 - smooth((t - lempar) / 0.35));
        const follow = smooth((t - lempar) / 0.4) * (1 - smooth((t - sent(15).s) / 1.4));
        galihDeck('surprised', { gazeX: 0.6, gazeY: lerp(0.3, 0.55, follow),
          armR: [lerp(-46, 112, wind) - follow * 185, lerp(110, -112, wind) + follow * 72],
          elbowR: lerp(16, -26, wind) }, 54.12, -13.72);
        feedArc(t, lempar + 0.12, [54.35, DECK_Y + 1.25, -14.05],
          [56.65, 0.12, -16.15], 2.2);
        darmaDeck('sad', { gazeX: 0.45, gazeY: 0.42 }, 53.05, -13.35);
        break; }
      case 9: { // reaksi Darma close: tidak menjawab, ember bergetar
        const grip = smooth((t - wordTime(17, 'menggenggam')) / 0.8);
        // close-up reaksi Darma saja (Galih di luar frame)
        darmaDeck('sad', { gazeX: 0.42, gazeY: 0.45,
          headTilt: 0.1 * grip }, 53.3, -13.55, 1 - 0.6 * grip);
        darma.userData.setPose({ mouth: 0, expr: 'sad', gazeX: 0.42, gazeY: 0.45, headTilt: 0.1 * grip, blink: blink(1.8), armL: [46 + grip * 7 * Math.sin(t * 56), 110 + grip * 6 * Math.sin(t * 63)], elbowL: -16, armR: [-46, 110], elbowR: 16 });
        break; }
      case 10: { // ikuti arah hadap -> saung kosong, lampu, lonceng diam
        if (t <= wordTime(19, 'saung')) {
          galihDeck('worried', { gazeX: 0.8, gazeY: 0.3, turn: 0.35 }, 53.6, -13.55);
          darmaDeck('sad', {}, 52.3, -13.4);
        }
        break; }
      case 11: { // Karto masuk bawa cangkul, dialog lonceng, Darma menunduk
        const ks = kartoIn.at(t, [1, 0]);
        const ky = ks.x < 48.4 ? 0.52 : SAUNG_Y;
        const plant = smooth((t - sent(22).s) / 1.2);
        walkPose(karto, ks, ky, { expr: 'worried', gazeX: 0.55, gazeY: 0.15,
          turn: 0.25, blink: blink(2.4),
          armR: [lerp(72, 55, plant), lerp(88, 150, plant)], elbowR: 16,
          ...lipFor('Pak Karto') }, 0.08, t, 1.9);
        cangkul.visible = false; // cangkul sudah tergambar di kartu Karto
        if (plant < 1) {
          cangkul.position.set(ks.x + 0.34, ky + 0.12 * (1 - plant), ks.z + 0.18);
          cangkul.rotation.set(0.15, 0.4, lerp(0.55, 0.22, plant));
        } else {
          cangkul.position.set(50.4, SAUNG_Y, 24.85);
          cangkul.rotation.set(0.1, 0.4, 0.24);
        }
        const bow = smooth((t - wordTime(25, 'menunduk,')) / 1.1)
          * (1 - 0.55 * smooth((t - sent(26).s) / 1.0));
        const gazeDown = smooth((t - wordTime(24, 'meninggal')) / 1.2);
        place(darma, 52.7, SAUNG_Y, 24.3, { expr: 'sad',
          gazeX: 0.3, gazeY: lerp(0.2, 0.75, Math.max(gazeDown, bow)),
          headTilt: 0.34 * bow, lean: 0.13 * bow, blink: blink(1.8),
          ...HOLD, ...lipFor('Pak Darma') }, 0, t, 1.1, 1 - 0.5 * bow);
        { const tr = smooth((t - wordTime(25, 'bergetar')) / 0.7);
          darma.userData.setPose({ mouth: 0, expr: 'sad', gazeX: 0.3,
            gazeY: lerp(0.2, 0.75, Math.max(gazeDown, bow)),
            headTilt: 0.34 * bow, lean: 0.13 * bow, blink: blink(1.8),
            armL: [46 + tr * 6 * Math.sin(t * 56), 110 + 40 * bow + tr * 5 * Math.sin(t * 63)],
            elbowL: -16, armR: [-46, 110], elbowR: 16, ...lipFor('Pak Darma') }); }
        place(galih, 51.3, SAUNG_Y, 23.6, { expr: 'worried',
          gazeX: -0.55, gazeY: 0.2, turn: -0.3, blink: blink(0.7),
          ...lipFor('Galih') }, -0.05, t, 0.4);
        break; }
      case 12: { // berjalan ke lonceng, menyentuh sekali, ikan bergerak
        if (t < wordTime(28, 'ikan')) {
          const ds = darmaBell.at(t, [1, 0]);
          const touch = smooth((t - wordTime(27, 'menyentuh')) / 0.55)
            * (1 - smooth((t - (wordTime(27, 'menyentuh') + 1.5)) / 1.0));
          walkPose(darma, ds, SAUNG_Y, { expr: 'sad', gazeX: -0.5,
            gazeY: lerp(0.35, -0.25, touch), turn: -0.3, blink: blink(1.8),
            armR: [lerp(-46, 30, touch), lerp(110, -192, touch)],
            elbowR: lerp(16, 6, touch), armL: [46, 110], elbowL: -16,
            ...lipFor('Pak Darma') }, -0.08, t, 1.1);
          const gs = galihBell.at(t, [1, 0]);
          walkPose(galih, gs, SAUNG_Y, { expr: 'worried', gazeX: -0.55,
            gazeY: 0.1, turn: -0.3, blink: blink(0.7) }, -0.05, t, 0.4);
          place(karto, 49.9, SAUNG_Y, 24.55, { expr: 'worried',
            gazeX: -0.6, gazeY: 0.1, turn: -0.3, blink: blink(2.4) }, -0.05, t, 1.9);
        } else {
          darmaDeck('surprised', { gazeX: 0.45, gazeY: 0.4 }, 53.15, -13.85);
          galihDeck('surprised', {}, 51.8, -13.2);
        }
        break; }
      case 13: { // menabur pakan tersenyum, ikan berebut, lingkaran pecah
        const tabur = wordTime(29, 'menabur');
        const smileK = smooth((t - wordTime(29, 'tersenyum')) / 0.8);
        const sweep = Math.sin((t - tabur) * 3.4) * smooth((t - tabur) / 0.6)
          * (1 - smooth((t - sent(30).e) / 1.2));
        darmaDeck(smileK > 0.4 ? 'smile' : 'worried',
          { gazeX: 0.5, gazeY: 0.42, armR: [72 + sweep * 58, 28 - Math.abs(sweep) * 46], elbowR: 8,
            armL: [46, 110], elbowL: -16 }, 53.55, -13.85);
        // tiga taburan pakan berurutan ke petak
        const burst = [tabur + 0.25, tabur + 1.55, wordTime(30, 'berebut') + 0.2]
          .find(b => t >= b && t <= b + 2.4);
        if (burst !== undefined)
          feedArc(t, burst, [54.15, DECK_Y + 1.3, -14.1],
            [57.3 + (burst % 1), 0.12, -15.3 - (burst % 0.7)], 1.6);
        galihDeck(smileK > 0.4 ? 'smile' : 'surprised', {}, 52.0, -13.1);
        place(karto, 50.75, DECK_Y, -13.9, { expr: smileK > 0.4 ? 'smile' : 'worried',
          gazeX: 0.6, gazeY: 0.35, blink: blink(2.4) }, 0.05, t, 1.9);
        break; }
      default: { // 14 ending: ikan terkecil, pakan disisihkan, pertanyaan
        const aside = smooth((t - wordTime(32, 'menyisihkan')) / 1.0);
        const bend = aside * (1 - smooth((t - sent(33).s) / 1.2));
        darmaDeck(t > sent(33).s ? 'smile' : 'worried',
          { gazeX: 0.42, gazeY: lerp(0.42, 0.62, bend), lean: 0.16 * bend,
            headTilt: 0.14 * bend,
            armR: [lerp(-46, 86, bend), lerp(110, 168, bend)], elbowR: 12,
            armL: [46, 110], elbowL: -16 }, 53.55, -13.85, 0.85);
        feedPile(56.3, 0.13, -13.5, aside);
        galihDeck('smile', { gazeX: 0.5, gazeY: 0.42 }, 51.95, -13.2, 0.85);
        break; }
    }
    return { shot, sentence: cur.n, fish: fishes.length };
  }
  return { apply };
}
