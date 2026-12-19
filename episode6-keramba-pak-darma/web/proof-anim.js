// Proof animasi Desa Kemang di fondasi Roamwright v5 — gaya pengarahan
// Lorong Sebelas: kuantitas animasi rendah, pengarahan tinggi. Kamera diam/
// sabar (push-in sangat lambat, pan mengikuti penyeberangan, tahan reaksi),
// tokoh masuk dari kedalaman, sebut->insert->reaksi, ending berima dengan
// pembuka. Semua gerak fungsi murni nomor frame (seek deterministik).
// 20,5 detik, 30 fps, 615 frame, tanpa subtitle, tanpa VO (proof gerak).
export const PROOF_FRAMES = 615;
const FPS = 30;

const clamp01 = v => Math.max(0, Math.min(1, v));
const smooth = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
const lerp = (a, b, k) => a + (b - a) * k;
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
// easing kamera: lambat di ujung, nyaris konstan di tengah (tidak "meluncur")
const camEase = u => u - Math.sin(u * Math.PI * 2) / (Math.PI * 2) * 0.22;

// kedip deterministik: periode 3,7 dtk, lebar 0,16 dtk
function blinkAt(t, phase) {
  const local = (t + phase) % 3.7;
  return local < 0.16 ? Math.sin(Math.PI * local / 0.16) : 0;
}

// Jalur Galih: masuk dari kedalaman utara (arah pos ronda, jadwal ronda
// Rabu Galih) menyusuri jalan ke selatan mendekati kamera diam, lalu belok
// masuk gerbang warung (x=3,4, z=-1,5) dan berhenti di tepi teras
// menghadap Bu Sari. Tidak pernah menembus pagar: satu-satunya
// penyeberangan garis pagar adalah lewat gerbang.
const PATH = [
  [-0.6, 4.2], [0.2, 1.9], [1.3, -0.15], [2.5, -0.95],
  [3.4, -1.15], [3.85, -1.0],
];
const SEG = [];
let PATH_LEN = 0;
for (let i = 0; i < PATH.length - 1; i++) {
  const dx = PATH[i + 1][0] - PATH[i][0], dz = PATH[i + 1][1] - PATH[i][1];
  const len = Math.hypot(dx, dz);
  SEG.push({ a: PATH[i], b: PATH[i + 1], len, start: PATH_LEN });
  PATH_LEN += len;
}
function pathAt(s) {
  s = Math.max(0, Math.min(PATH_LEN, s));
  for (const seg of SEG) {
    if (s <= seg.start + seg.len || seg === SEG[SEG.length - 1]) {
      const k = seg.len ? (s - seg.start) / seg.len : 0;
      return [lerp(seg.a[0], seg.b[0], k), lerp(seg.a[1], seg.b[1], k)];
    }
  }
  return PATH[PATH.length - 1];
}

export function createProof(refs) {
  const { galih, hendra, sari, camera, scene, lamps, doorPivot, trees,
    warung, fogBanks, updateMoths } = refs;
  hendra.visible = false; // proof ini Galih + Bu Sari saja
  // Rim hangat ditipiskan: di close-up reaksi rim 0,2 terbaca cincin halo.
  for (const ch of [galih, sari])
    ch.userData.card.children.forEach(r => { r.material.opacity = 0.04; });

  const billboard = (ch, offset = 0) => {
    ch.userData.card.rotation.y =
      Math.atan2(camera.position.x - ch.position.x,
        camera.position.z - ch.position.z) + offset;
  };
  const idle = (ch, t, phase, amp = 1) => {
    const card = ch.userData.card;
    card.rotation.z = 0.008 * amp * Math.sin(t * 0.9 + phase);
    card.scale.set(1 - 0.003 * Math.sin(t * 1.45 + phase),
      1 + 0.005 * Math.sin(t * 1.45 + phase), 1);
  };

  function apply(frame) {
    const t = frame / FPS;

    // ---------- ambient hidup, halus (bukan hiperaktif) ----------
    lamps.forEach((l, i) => {
      l.light.intensity = l.base * (1 + 0.045 * Math.sin(t * 2.1 + i * 1.7)
        + 0.02 * Math.sin(t * 5.3 + i * 3.1));
    });
    doorPivot.rotation.y = 0.07 + 0.025 * Math.sin(t * 0.7); // pintu nyaris tertutup, berderit halus
    trees.forEach((tr, i) => {
      tr.rotation.z = (0.005 + (i % 4) * 0.0016) * Math.sin(t * 0.55 + i * 1.93);
      tr.rotation.x = 0.003 * Math.sin(t * 0.42 + i * 2.71);
    });
    warung.gantung.children.forEach((o, i) => {
      if (o.name.startsWith('sachet')) o.rotation.x = 0.035 * Math.sin(t * 1.25 + i * 0.8);
    });
    if (scene.fog) scene.fog.density = 0.019 * (1 + 0.09 * Math.sin(t * 0.16));
    fogBanks.forEach((b, i) => {
      b.position.x = b.userData.x0 + 0.7 * Math.sin(t * 0.11 + i * 2.2);
      b.material.opacity = b.userData.o0 * (1 + 0.16 * Math.sin(t * 0.13 + i * 1.4));
    });
    updateMoths(t);

    // ---------- Galih: jalan masuk, lalu tahan ----------
    const WALK_T0 = 0.6, WALK_T1 = 7.8;
    const u = clamp01((t - WALK_T0) / (WALK_T1 - WALK_T0));
    const s = PATH_LEN * (u - Math.sin(u * Math.PI * 2) / (Math.PI * 2) * 0.16);
    const [gx, gz] = pathAt(s);
    const walking = u > 0 && u < 1;
    // naik undakan teras sesudah gerbang (x 3,3 -> 3,95): kaki menapak
    // jalan -> undakan -> lantai teras 0,14 m, tidak melayang/menembus
    const stepUp = 0.14 * smooth((gx - 3.25) / 0.4);
    const bob = walking ? 0.032 * Math.abs(Math.sin(Math.PI * s / 0.72)) : 0;
    galih.position.set(gx, stepUp + bob, gz);
    const gCard = galih.userData.card;
    if (walking) {
      gCard.rotation.z = 0.022 * Math.sin(2 * Math.PI * s / 1.44); // langkah bergantian
      gCard.rotation.x = -0.028; // condong jalan halus
      gCard.scale.set(1, 1, 1);
    } else {
      gCard.rotation.x = 0;
      idle(galih, t, 0.4);
    }

    // ---------- wajah: ekspresi/kedip/pandang mengikuti beat ----------
    // Galih: senyum menyusuri jalan -> menoleh ke Bu Sari -> melirik jam
    // (shot 2 akhir) -> reaksi worried (shot 4) -> senyum hangat (loop).
    let gFace;
    if (t < 6.8) gFace = { expr: 'smile', gazeX: 0.35, gazeY: 0.1, turn: 0.25 };
    else if (t < 10.8) {
      const k = smooth((t - 6.8) / 1.2);
      gFace = { expr: 'smile', gazeX: lerp(0.35, 0.75, k),
        gazeY: lerp(0.1, -0.3, k), turn: lerp(0.25, 0.45, k) };
    } else if (t < 14.5) {
      const k = smooth((t - 10.8) / 0.9);
      gFace = { expr: 'smile', gazeX: lerp(0.75, 0.95, k),
        gazeY: lerp(-0.3, -0.75, k), turn: lerp(0.45, 0.58, k) };
    } else if (t < 17.5) {
      const k = smooth((t - 15.7) / 1.1);
      gFace = { expr: 'worried', gazeX: lerp(0.95, 0.3, k),
        gazeY: lerp(-0.75, -0.05, k), turn: lerp(0.58, 0.2, k), headTilt: 0.045 };
    } else gFace = { expr: 'smile', gazeX: 0.65, gazeY: -0.2, turn: 0.4 };
    galih.userData.setFace({ ...gFace, blink: blinkAt(t, 0.7) });

    // Bu Sari: menunduk menghitung -> dengar langkah, menoleh -> terkejut
    // kecil mengenali -> senyum ditahan.
    let sFace;
    if (t < 6.4) sFace = { expr: 'smile', gazeX: -0.15, gazeY: 0.8, turn: -0.1 };
    else if (t < 8.6) {
      const k = smooth((t - 6.4) / 0.9);
      sFace = { expr: 'smile', gazeX: lerp(-0.15, -0.8, k),
        gazeY: lerp(0.8, -0.1, k), turn: lerp(-0.1, -0.45, k) };
    } else if (t < 9.4) sFace = { expr: 'surprised', gazeX: -0.8, gazeY: -0.15, turn: -0.45 };
    else if (t < 10.3) sFace = { expr: 'happy', gazeX: -0.75, gazeY: -0.1, turn: -0.42 };
    else sFace = { expr: 'smile', gazeX: -0.7, gazeY: -0.05, turn: -0.4 };
    sari.userData.setFace({ ...sFace, blink: blinkAt(t, 2.1) });
    sari.position.set(5.05, 0.19, -1.32);
    idle(sari, t, 2.3, 0.8);

    // ---------- kamera per shot (potong bersih di batas shot) ----------
    let eye, tgt;
    if (frame < 240) {           // S1 wide 0-8 dtk: ruang kosong, Galih masuk dari kedalaman utara,
      // kamera push halus + pan mengikuti penyeberangannya sampai fasad warung utuh
      const k = camEase(clamp01(t / 8));
      const kp = smooth(clamp01((t - 1.2) / 6.4)); // pan mengikuti Galih
      eye = lerp3([-0.5, 2.15, -11.7], [-0.2, 2.05, -10.9], k);
      tgt = lerp3([0.1, 1.75, 6], [3.35, 1.65, -1.75], kp);
    } else if (frame < 360) {    // S2 medium 8-12 dtk: two-shot dari barat laut warung,
      // wajah Galih/Bu Sari terpisah, papan utuh, reaksi ditahan
      const k = camEase(clamp01((t - 8) / 4));
      eye = lerp3([0.2, 2.35, 6.8], [0.42, 2.3, 6.35], k);
      tgt = lerp3([4.55, 1.5, -1.7], [4.5, 1.48, -1.72], k);
    } else if (frame < 435) {    // S3 insert 12-14,5 dtk: push lambat ke jam 21.17
      // lewat celah rentengan sachet (z -3,2..-0,9), tidak menabrak gantungan
      const k = camEase(clamp01((t - 12) / 2.5));
      // kamera di timur balok memanjang (x6,28), jam digeser selatan di
      // antara balok plafon agar tidak terpotong balok
      eye = lerp3([5.9, 1.95, -4.55], [6.5, 2.05, -4.35], k);
      tgt = lerp3([7.1, 2.5, -3.75], [7.39, 2.78, -3.7], k);
    } else if (frame < 525) {    // S4 reaksi 14,5-17,5 dtk: wajah Galih ditahan dari
      // dalam halaman teras (tiang gerbang tidak membelah badan), push sangat lambat
      const k = camEase(clamp01((t - 14.5) / 3));
      // kamera timur laut teras: papan + Bu Sari di belakang kamera,
      // latar pagar/jalan bersih untuk reaksi ditahan
      eye = lerp3([4.55, 1.88, 1.0], [4.48, 1.85, 0.82], k);
      tgt = [3.85, 1.25, -1.0];
    } else {                     // S5 loop 17,5-20,5 dtk: pan balik ke framing pembuka, tahan
      const k = camEase(clamp01((t - 17.5) / 2.6));
      eye = lerp3([-0.2, 2.05, -10.9], [-0.5, 2.15, -11.7], k);
      tgt = lerp3([3.35, 1.65, -1.75], [0.1, 1.75, 6], k);
    }
    camera.position.set(...eye);
    camera.lookAt(...tgt);
    billboard(galih, walking ? -0.12 : 0.18);
    billboard(sari, -0.15);
  }
  return { apply };
}
