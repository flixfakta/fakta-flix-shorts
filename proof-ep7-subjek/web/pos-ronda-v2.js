// Pos ronda Desa Kemang BESAR (tahap 1 revisi kapasitas, 17 Des 2026).
// Perintah bos: bangunan harus muat banyak karakter, kalau bisa seluruh
// karakter muat di semua bangunan — tetap proporsional skala manusia.
// Denah terkunci: tepi timur jalan, utara warung, mulut gang jembatan
// (scene: x 3,88, z 18,5, depan menghadap -x ke jalan, gang ke timur di
// belakangnya). Plot timur-barat sempit (parit x2,98, pagar x3,4, fasad
// rumah tetangga x5,0) jadi panggung memanjang sejajar jalan:
//   panggung 2,2 (x) x 4,6 m (z), lantai y 0,55 — luas 10,1 m2
//   (versi kecil 1,9 x 2,2 = 4,2 m2); tiang 0,12 m;
//   ruang kepala di atas panggung 2,0 m (eave y 2,55), bubungan y 3,36;
//   bangku duduk y 0,97 (0,42 di atas lantai), meja y 1,0;
//   kentongan 0,78 m diameter 0,18; papan jadwal 0,95 x 0,75 m;
//   lampu gantung y 2,3; jam diameter 0,34 m. Eave timur berakhir
//   x 4,93 < fasad tetangga 5,0: tidak menembus dinding rumah.
// Kapasitas terbukti still pos-capacity: 12 tokoh (inti 4 + 8 warga)
// duduk bangku belakang/depan + berdiri, tanpa tembus. Subgrup terpisah
// (struktur/atap/kentongan/papan/lampu/prop), gerak fungsi nomor frame.
import * as THREE from 'three';
import { plankTexture, tileTexture, concreteTexture, bambooTexture,
  signTexture, clockTexture } from './textures.js';
import { pottedPlant, shrub, hangingVine } from './vegetation.js';

const plankTex = plankTexture('#8a6844', '#6e5133', 7);
const tileTex = tileTexture(11);
const concreteTex = concreteTexture(41);
const bambooTex = bambooTexture(47);
const bumped = (tex, extra = {}) => new THREE.MeshStandardMaterial({
  map: tex, bumpMap: tex.userData.bump, bumpScale: 0.7, roughness: 0.92, ...extra });
function plankMat(tint, ox, oy, roughness = 0.92) {
  const map = plankTex.clone(); map.offset.set(ox, oy); map.needsUpdate = true;
  const bump = plankTex.userData.bump.clone(); bump.offset.set(ox, oy); bump.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 0.7,
    color: tint, roughness });
}
const roofTex = tileTex.clone(); roofTex.repeat.set(2.2, 3); roofTex.needsUpdate = true;
const M = {
  plank: plankMat(0xe8dcc6, 0.11, 0.33),
  plankWarm: plankMat(0xeccfa4, 0.52, 0.17),
  plankDark: plankMat(0x9a7c5c, 0.29, 0.61, 0.95),
  tile: new THREE.MeshStandardMaterial({ map: roofTex, bumpMap: tileTex.userData.bump,
    bumpScale: 1.1, roughness: 0.94 }),
  concrete: bumped(concreteTex, { color: 0x8d8474, bumpScale: 0.5, roughness: 0.96 }),
  bamboo: bumped(bambooTex, { color: 0xf0d8a8, bumpScale: 0.4, roughness: 0.85,
    emissive: 0x8a6a3a, emissiveMap: bambooTex, emissiveIntensity: 0.22 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x7a5a38, roughness: 0.9 }),
  woodDark: new THREE.MeshStandardMaterial({ color: 0x543d24, roughness: 0.92 }),
  woodLight: new THREE.MeshStandardMaterial({ color: 0xa37f52, roughness: 0.88 }),
  metal: new THREE.MeshStandardMaterial({ color: 0x9aa0a4, roughness: 0.45, metalness: 0.55 }),
  greenMetal: new THREE.MeshStandardMaterial({ color: 0x2e4a3a, roughness: 0.55, side: THREE.DoubleSide }),
};
const matCache = new Map();
function mat(c, r = 0.9) {
  const k = c + '/' + r;
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r }));
  return matCache.get(k);
}
function box(parent, w, h, d, material, x, y, z, ry = 0, rz = 0, rx = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
function cyl(parent, r0, r1, h, material, x, y, z, seg = 14) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), material);
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
function tube(parent, a, b, r, material) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const dir = B.clone().sub(A), len = dir.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 7), material);
  m.position.copy(A).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  m.castShadow = true; parent.add(m); return m;
}

// Papan jadwal ronda: cat kapur di papan hijau tua, teks besar terbaca.
function scheduleTexture(night) {
  const c = document.createElement('canvas'); c.width = 640; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#274435'; g.fillRect(0, 0, 640, 512);
  let s = 4242; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 260; i++) { // serat + cat mengelupas
    g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '220,205,170'},${0.03 + r() * 0.08})`;
    g.fillRect(r() * 640, r() * 512, 3 + r() * 26, 2);
  }
  g.strokeStyle = 'rgba(255,240,200,0.9)'; g.lineWidth = 6;
  g.strokeRect(18, 18, 604, 476);
  g.fillStyle = '#ffe9a8'; g.textAlign = 'center';
  g.font = 'bold 64px sans-serif'; g.fillText('JADWAL RONDA', 320, 96);
  g.fillStyle = 'rgba(255,240,200,0.75)'; g.fillRect(60, 122, 520, 4);
  const rows = [['Senin', 'Hendra'], ['Rabu', 'Galih'], ['Jumat', 'Wiryo']];
  rows.forEach(([day, name], i) => {
    const y = 216 + i * 104;
    g.fillStyle = '#ffffff'; g.font = 'bold 58px sans-serif';
    g.textAlign = 'left'; g.fillText(day, 72, y);
    g.textAlign = 'right'; g.fillStyle = '#ffe9a8'; g.fillText(name, 568, y);
    if (i < 2) { g.fillStyle = 'rgba(255,240,200,0.35)'; g.fillRect(60, y + 34, 520, 3); }
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8; return t;
}
// Pengumuman kecil di dinding belakang.
function noticeTexture() {
  const c = document.createElement('canvas'); c.width = 320; c.height = 420;
  const g = c.getContext('2d');
  g.fillStyle = '#f0e6ce'; g.fillRect(0, 0, 320, 420);
  g.fillStyle = '#a83226'; g.fillRect(0, 0, 320, 74);
  g.fillStyle = '#ffffff'; g.textAlign = 'center';
  g.font = 'bold 40px sans-serif'; g.fillText('PENGUMUMAN', 160, 52);
  g.fillStyle = '#3a2e20'; g.font = 'bold 34px sans-serif';
  ['Ronda mulai', '22.00 WIB', '', 'Kentongan hanya', 'untuk darurat'].forEach((ln, i) =>
    g.fillText(ln, 160, 140 + i * 52));
  let s = 777; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 160; i++) {
    g.fillStyle = `rgba(110,84,44,${r() * 0.14})`;
    g.fillRect(r() * 320, r() * 420, 3 + r() * 12, 2);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8; return t;
}
// Papan catur kecil di bangku.
function chessTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    g.fillStyle = (x + y) % 2 ? '#6e4a2c' : '#e8d4ae';
    g.fillRect(x * 32, y * 32, 32, 32);
  }
  g.strokeStyle = '#4a3420'; g.lineWidth = 10; g.strokeRect(5, 5, 246, 246);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}


export function buildPosRonda(night) {
  const g = new THREE.Group(); g.name = 'pos-ronda';
  g.position.set(3.88, 0, 18.5); // tepi timur jalan, mulut gang jembatan
  const struktur = new THREE.Group(); struktur.name = 'pos-ronda-struktur';
  const atap = new THREE.Group(); atap.name = 'pos-ronda-atap';
  const papan = new THREE.Group(); papan.name = 'pos-ronda-papan';
  const prop = new THREE.Group(); prop.name = 'pos-ronda-prop';
  g.add(struktur, atap, papan, prop);
  const DECK = 0.55; // tinggi lantai panggung
  // Panggung 2,2 x 4,6 m: x lokal -1,1..1,1 (dunia 2,78..4,98),
  // z lokal -2,3..2,3 (dunia 16,2..20,8), memanjang sejajar jalan.

  // ---- alas: pelat beton + batu setapak menyeberangi parit ----
  box(struktur, 2.9, 0.09, 5.3, M.concrete, 0.1, 0.045, 0);
  for (let i = 0; i < 3; i++) // batu setapak jalan -> tangga
    box(struktur, 0.55, 0.05, 0.8, mat(0x8f8271, 0.95), -1.75 - i * 0.52, 0.028, (i % 2 ? 0.06 : -0.05));
  // gang jembatan ke timur di belakang pos (koridor bersih, mulai di
  // belakang dinding pos, tidak tertutup panggung)
  const alley = box(struktur, 5.4, 0.04, 1.7, mat(0x8a7454, 0.97), 4.0, 0.02, 0);
  alley.castShadow = false;

  // ---- kaki + lantai panggung papan ----
  for (const dx of [-0.95, 0.95]) for (const dz of [-2.1, -0.7, 0.7, 2.1])
    box(struktur, 0.13, DECK, 0.13, M.woodDark, dx, DECK / 2, dz);
  box(struktur, 2.2, 0.07, 4.6, M.plankWarm, 0, DECK - 0.035, 0); // lantai
  box(struktur, 2.28, 0.09, 4.68, M.woodDark, 0, DECK - 0.11, 0); // balok tepi
  for (const dz of [-2.1, 2.1]) // sokongan diagonal kaki depan sudut
    tube(struktur, [-0.95, 0.06, dz], [-0.95, 0.5, dz * 0.76], 0.035, M.woodDark);
  // tangga depan tengah lebar 1,0 m (dua anak tangga)
  box(struktur, 0.3, 0.06, 1.0, M.plank, -1.28, 0.37, 0);
  box(struktur, 0.3, 0.06, 1.0, M.plank, -1.56, 0.18, 0);
  for (const dz of [-0.44, 0.44]) {
    box(struktur, 0.07, 0.37, 0.07, M.woodDark, -1.28, 0.185, dz);
    box(struktur, 0.07, 0.18, 0.07, M.woodDark, -1.56, 0.09, dz);
  }

  // ---- tiang + balok atas (ruang kepala 2,0 m di atas lantai) ----
  for (const dx of [-1.0, 1.0]) for (const dz of [-2.15, 0, 2.15])
    box(struktur, 0.12, 2.0, 0.12, M.woodDark, dx, DECK + 1.0, dz);
  box(struktur, 0.1, 0.13, 4.44, M.woodDark, -1.0, 2.49, 0); // balok depan
  box(struktur, 0.1, 0.13, 4.44, M.woodDark, 1.0, 2.49, 0);  // balok belakang
  for (const dz of [-2.15, 0, 2.15])
    box(struktur, 2.12, 0.13, 0.1, M.woodDark, 0, 2.49, dz);  // balok melintang
  for (const dz of [-2.15, 2.15]) // sokongan diagonal tiang depan sudut
    tube(struktur, [-1.0, 1.98, dz], [-1.0, 2.46, dz * 0.78], 0.032, M.woodDark);

  // ---- dinding belakang papan (timur) + papan jadwal/jam/pengumuman ----
  box(struktur, 0.06, 2.0, 4.6, plankMat(0xb9ac96, 0.41, 0.23), 1.07, DECK + 1.0, 0);
  box(struktur, 0.08, 0.1, 4.64, M.woodDark, 1.07, DECK + 0.05, 0); // skirting
  const schedTex = scheduleTexture(night);
  const sched = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.75, 0.95),
    [M.woodDark, new THREE.MeshStandardMaterial({ map: schedTex, roughness: 0.85,
      emissive: 0xffffff, emissiveMap: schedTex, emissiveIntensity: night ? 0.34 : 0 }),
     M.woodDark, M.woodDark, M.woodDark, M.woodDark]);
  sched.position.set(1.0, 1.95, -1.55); sched.castShadow = true; // di atas sandaran bangku
  sched.name = 'papan-jadwal'; papan.add(sched);
  box(papan, 0.04, 0.83, 1.03, M.woodDark, 1.04, 1.95, -1.55); // bingkai belakang
  const clockTex = clockTexture();
  const clock = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.045, 24),
    [M.woodDark, new THREE.MeshStandardMaterial({ map: clockTex,
      roughness: 0.7, emissive: 0xffffff, emissiveMap: clockTex,
      emissiveIntensity: night ? 0.3 : 0 }), M.woodDark]);
  clock.rotation.z = Math.PI / 2; // muka jam menghadap -x (jalan)
  clock.position.set(1.01, 2.05, 1.75); clock.name = 'jam-dinding'; papan.add(clock);
  const noticeTex = noticeTexture();
  const notice = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.45),
    new THREE.MeshStandardMaterial({ map: noticeTex, roughness: 0.9,
      emissive: 0xffffff, emissiveMap: noticeTex, emissiveIntensity: night ? 0.26 : 0 }));
  notice.rotation.y = -Math.PI / 2; // muka depan tiang depan-utara, terbaca dari jalan
  notice.position.set(-1.07, 1.55, 2.15); notice.name = 'pengumuman'; papan.add(notice);

  // ---- pagar sandaran samping + depan (celah tangga di tengah) ----
  const rail = (x0, z0, x1, z1) => {
    tube(struktur, [x0, DECK + 0.58, z0], [x1, DECK + 0.58, z1], 0.032, M.wood);
    tube(struktur, [x0, DECK + 0.3, z0], [x1, DECK + 0.3, z1], 0.024, M.wood);
    const n = Math.max(2, Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.28));
    for (let i = 1; i < n; i++) {
      const t = i / n;
      box(struktur, 0.045, 0.58, 0.045, M.wood,
        x0 + (x1 - x0) * t, DECK + 0.29, z0 + (z1 - z0) * t);
    }
  };
  rail(-1.0, -2.15, 1.0, -2.15);  // selatan
  rail(-1.0, 2.15, 1.0, 2.15);    // utara
  rail(-1.0, -2.15, -1.0, -0.55); // depan selatan tangga
  rail(-1.0, 0.55, -1.0, 2.15);   // depan utara tangga

  // ---- bangku: belakang panjang 4,0 m + depan dua segmen 1,5 m ----
  // Dudukan y 0,97 = 0,42 di atas lantai (tinggi duduk manusia).
  box(struktur, 0.42, 0.06, 4.0, M.plankWarm, 0.72, 0.97, 0); // bangku belakang
  for (const dz of [-1.8, -0.9, 0, 0.9, 1.8])
    box(struktur, 0.36, 0.39, 0.07, M.woodDark, 0.72, 0.745, dz);
  const backrest = box(struktur, 0.05, 0.42, 4.0, M.plank, 0.95, 1.31, 0);
  backrest.rotation.z = -0.1;
  for (const cz of [-0.95, 0.95]) { // bangku depan hadap jalan (sandaran timur)
    box(struktur, 0.4, 0.06, 1.5, M.plankWarm, -0.68, 0.97, cz);
    for (const dz of [cz - 0.6, cz, cz + 0.6])
      box(struktur, 0.34, 0.39, 0.07, M.woodDark, -0.68, 0.745, dz);
    const br = box(struktur, 0.05, 0.4, 1.5, M.plank, -0.45, 1.29, cz);
    br.rotation.z = 0.1;
  }
  // ---- dua meja di ujung tengah panggung ----
  for (const cz of [-1.78, 1.78]) {
    box(struktur, 0.55, 0.05, 0.62, M.plankWarm, 0.12, 1.0, cz);
    for (const [dx, dz] of [[-0.08, -0.24], [0.32, -0.24], [-0.08, 0.24], [0.32, 0.24]])
      box(struktur, 0.06, 0.45, 0.06, M.woodDark, dx, 0.775, cz + dz);
  }

  // ---- atap genteng pelana memanjang: bubungan utara-selatan ----
  // Eave barat x -1,5 y 2,52; bubungan x -0,15 y 3,36; eave timur
  // x 1,05 (dunia 4,93) y 2,62 — berhenti sebelum fasad tetangga 5,0.
  const slopeW = Math.atan2(0.84, 1.35);
  const roofW = box(atap, Math.hypot(1.35, 0.84) + 0.08, 0.06, 5.3, M.tile,
    -0.825, 2.94, 0, 0, slopeW);
  const slopeE = Math.atan2(0.74, 1.2);
  const roofE = box(atap, Math.hypot(1.2, 0.74) + 0.06, 0.06, 5.3, M.tile,
    0.45, 2.99, 0, 0, -slopeE);
  roofW.name = 'atap-barat'; roofE.name = 'atap-timur';
  box(atap, 0.16, 0.09, 5.34, mat(0x8a4430, 0.94), -0.15, 3.39, 0); // bubungan
  box(atap, 0.05, 0.16, 5.3, M.woodDark, -1.5, 2.49, 0);  // lisplang depan
  box(atap, 0.05, 0.16, 5.3, M.woodDark, 1.05, 2.59, 0);  // lisplang belakang
  for (let z = -2.45; z <= 2.46; z += 0.49) // kasau ekor bawah eave depan
    box(atap, 0.66, 0.05, 0.06, M.woodDark, -1.24, 2.5, z, 0, slopeW);
  for (const dz of [-2.32, 2.32]) { // segitiga gable papan ujung
    const shape = new THREE.Shape();
    shape.moveTo(-1.08, 0); shape.lineTo(1.08, 0); shape.lineTo(-0.15, 0.8); shape.closePath();
    const tri = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false }),
      M.plankDark);
    tri.position.set(0, 2.55, dz - 0.025);
    tri.castShadow = tri.receiveShadow = true; atap.add(tri);
    box(atap, 0.07, 0.07, 0.07, M.woodDark, -0.15, 2.95, dz); // tiang gable
  }
  // papan nama POS RONDA di bawah eave depan, terbaca dari jalan
  const signTex = signTexture('POS RONDA', null, '#4a3a26', '#ffe9a8');
  const sign = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.32, 1.9),
    [M.woodDark, new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.85,
      emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: night ? 0.36 : 0 }),
     M.woodDark, M.woodDark, M.woodDark, M.woodDark]);
  sign.position.set(-1.56, 2.34, 1.35); sign.castShadow = true;
  sign.name = 'papan-pos-ronda'; papan.add(sign);
  for (const dz of [0.55, 2.15]) // gantungan papan ke lisplang depan
    tube(papan, [-1.5, 2.52, dz], [-1.56, 2.5, dz], 0.014, M.metal);

  // ---- kentongan bambu di tiang depan-selatan (pivot ayun) ----
  const kentonganPivot = new THREE.Group();
  kentonganPivot.name = 'kentongan';
  kentonganPivot.position.set(-1.18, 2.49, -2.15); // di luar jalur panggung
  g.add(kentonganPivot);
  // penopang terlihat jelas: balok kayu dari tiang pos ke titik gantung,
  // cincin besi, dua tali tebal membentuk V ke kepala kentongan.
  // Kentongan TIDAK melayang: tali+balok harus terbaca di insert.
  box(g, 0.09, 0.09, 0.85, M.woodDark, -1.18, 2.53, -1.78); // balok ke tiang
  box(g, 0.07, 0.5, 0.07, M.woodDark, -1.18, 2.3, -1.45, 0, 0, 0.5); // sokong diagonal
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.016, 8, 18), M.metal);
  ring.position.set(0, -0.02, 0); ring.castShadow = true; kentonganPivot.add(ring);
  tube(kentonganPivot, [0, 0, 0], [-0.075, -0.36, 0], 0.026, mat(0xe0c898, 0.95));
  tube(kentonganPivot, [0, 0, 0], [0.075, -0.36, 0], 0.026, mat(0xe0c898, 0.95));
  tube(kentonganPivot, [0, 0, 0], [0, -0.34, 0], 0.02, mat(0xcbb894, 0.95));
  const kentBody = cyl(kentonganPivot, 0.082, 0.095, 0.78, M.bamboo, 0, -0.73, 0, 16);
  kentBody.name = 'badan-kentongan';
  cyl(kentonganPivot, 0.098, 0.098, 0.05, M.woodDark, 0, -0.37, 0, 16);
  cyl(kentonganPivot, 0.1, 0.1, 0.05, M.woodDark, 0, -1.09, 0, 16);
  box(kentonganPivot, 0.018, 0.46, 0.04, mat(0x2a1c0e, 0.97), -0.082, -0.73, 0);
  tube(kentonganPivot, [0, -0.02, 0.05], [0.02, -0.52, 0.24], 0.018, mat(0xe0c898, 0.95));
  const striker = cyl(kentonganPivot, 0.02, 0.026, 0.3, M.woodLight, 0.02, -0.67, 0.24, 10);
  striker.rotation.z = 0.12; striker.name = 'pemukul-kentongan';

  // ---- dua lampu gantung hangat: depan tengah + dalam utara ----
  const lamps = [];
  const makeLamp = (x, z, name) => {
    const lampGrp = new THREE.Group(); lampGrp.name = name;
    lampGrp.position.set(x, 2.49, z); g.add(lampGrp);
    tube(lampGrp, [0.14, 0.02, 0], [0, -0.02, 0], 0.016, M.woodDark);
    tube(lampGrp, [0, 0, 0], [0, -0.16, 0], 0.01, mat(0x2a2a2e, 0.7));
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.16, 18, 1, true), M.greenMetal);
    shade.position.y = -0.2; shade.castShadow = true; lampGrp.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xffe2b0, emissive: 0xffb45e,
        emissiveIntensity: night ? 4.2 : 2.6 }));
    bulb.position.y = -0.28; lampGrp.add(bulb);
    const light = new THREE.PointLight(0xffb45e, night ? 13 : 9, 12, 1.9);
    light.position.y = -0.32; lampGrp.add(light);
    lamps.push({ g: lampGrp, light, bulb, base: night ? 13 : 9 });
  };
  makeLamp(-1.16, 0.95, 'lampu-pos-ronda');       // depan, di luar tepi panggung
  makeLamp(-0.15, -1.78, 'lampu-pos-ronda-dalam'); // dalam, di atas meja selatan (bukan di atas kepala tokoh)

  // ---- prop: termos + gelas di meja selatan, catur meja utara ----
  const thermos = cyl(prop, 0.055, 0.06, 0.3, mat(0x2e6b8a, 0.4), -0.14, 1.18, -1.9, 14);
  thermos.name = 'termos';
  cyl(prop, 0.045, 0.045, 0.05, mat(0xd8d2c4, 0.5), -0.14, 1.355, -1.9, 14);
  for (const [dx, dz] of [[0.14, -1.68], [0.18, -1.92]]) { // gelas kopi
    cyl(prop, 0.035, 0.028, 0.07, mat(0xe8e2d2, 0.5), dx, 1.06, dz, 12);
    cyl(prop, 0.031, 0.031, 0.008, mat(0x2a1608, 0.35), dx, 1.092, dz, 12);
  }
  const chess = box(prop, 0.36, 0.03, 0.36,
    new THREE.MeshStandardMaterial({ map: chessTexture(), roughness: 0.8 }), 0.02, 1.04, 1.78);
  chess.name = 'papan-catur';
  for (let i = 0; i < 7; i++) {
    const px = -0.1 + (i % 3) * 0.11, pz = 1.65 + Math.floor(i / 3) * 0.12;
    cyl(prop, 0.016, 0.022, 0.05 + (i % 2) * 0.025,
      mat(i % 2 ? 0x3a2a18 : 0xe8d4ae, 0.7), px, 1.08 + (i % 2) * 0.012, pz, 9);
  }
  // sandal sepasang di tanah samping tangga
  for (const dz of [0.68, 0.84]) {
    const sole = cyl(prop, 0.055, 0.055, 0.022, mat(0x2e4a6a, 0.85), -1.5, 0.102, dz, 12);
    sole.scale.set(1.9, 1, 0.85); sole.rotation.y = dz > 0.7 ? 0.16 : -0.08;
    box(prop, 0.1, 0.018, 0.035, mat(0x2e4a6a, 0.85), -1.54, 0.128, dz, sole.rotation.y);
  }
  // sapu bersandar tiang depan-utara, di luar pagar
  const broom = new THREE.Group(); broom.name = 'sapu';
  broom.position.set(-1.24, 0.09, 2.42); broom.rotation.z = 0.22; prop.add(broom);
  cyl(broom, 0.016, 0.02, 1.25, M.woodLight, 0, 0.82, 0, 8);
  const bristle = cyl(broom, 0.035, 0.11, 0.42, mat(0xc9a85e, 0.97), 0, 0.21, 0, 10);
  bristle.scale.z = 0.55;
  cyl(broom, 0.045, 0.045, 0.05, mat(0x8a4a30, 0.9), 0, 0.44, 0, 10);
  // ember + gayung di tanah sisi utara
  cyl(prop, 0.16, 0.13, 0.28, mat(0x37474f, 0.7), -0.7, 0.23, 2.52, 14);
  cyl(prop, 0.055, 0.045, 0.07, mat(0xc94a3a, 0.7), -0.7, 0.4, 2.52, 11);

  // ---- tanaman: pot sudut depan, semak sisi gang, rambatan tiang ----
  for (const [dx, dz, seed] of [[-1.42, -2.5, 301], [-1.42, 2.56, 307]]) {
    cyl(prop, 0.17, 0.13, 0.3, mat(0xa0522d, 0.9), dx, 0.24, dz, 12);
    const plant = pottedPlant(seed, 1.12); plant.position.set(dx, 0.36, dz); prop.add(plant);
  }
  const bush = shrub(313, 1.15); bush.position.set(1.5, 0, -2.6); prop.add(bush);
  const vine = hangingVine(317, 1.15); vine.position.set(-1.06, 2.47, 2.22); prop.add(vine);

  return { group: g, lamps, kentonganPivot };
}
