// Warung Bu Sari custom detail (tes Roamwright v2) — bangunan warung kampung
// sungguhan, bukan rumah kit ditempel papan: atap genteng miring ke jalan
// dengan overhang teras, etalase terbuka, rak barang berlapis di interior,
// barang gantung, bangku, lampu praktis hangat. Skala meter: lebar 6,6 m
// (z -4,8..1,8), dinding belakang x 7,55, bukaan depan x 5,05 sejajar fasad
// rumah tetangga, teras sampai x 3,55 di dalam pagar x 3,4. Depan menghadap
// -x ke jalan. Semua subgrup terpisah (struktur/etalase/rak/gantung/pintu/
// lampu) supaya bisa digerakkan per frame.
import * as THREE from 'three';
import { plankTexture, tileTexture, concreteTexture, signTexture,
  posterTexture, packetTexture, sachetTexture, curtainTexture,
  plasterTexture, labelTexture, priceTagTexture, clockTexture } from './textures.js';
import { pottedPlant, hangingVine } from './vegetation.js';

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const R = rng(1701);
const pick = a => a[Math.floor(R() * a.length)];

const plankTex = plankTexture('#8a6844', '#6e5133', 7);
const tileTex = tileTexture(11);
const concreteTex = concreteTexture(41);
const plasterTex = plasterTexture(43);
const bumped = (tex, extra = {}) => new THREE.MeshStandardMaterial({
  map: tex, bumpMap: tex.userData.bump, bumpScale: 0.7, roughness: 0.92, ...extra });
// Varian papan dari satu kanvas: tint warna + offset pola berbeda
function plankMat(tint, ox, oy, roughness = 0.92) {
  const map = plankTex.clone(); map.offset.set(ox, oy); map.needsUpdate = true;
  const bump = plankTex.userData.bump.clone(); bump.offset.set(ox, oy); bump.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 0.7,
    color: tint, roughness });
}
const M = {
  plank: plankMat(0xf2e6d4, 0, 0),
  plankWarm: plankMat(0xf0d0a0, 0.37, 0.21),
  plankCool: plankMat(0xa9b2b4, 0.63, 0.45, 0.95), // dinding dalam: redup/sejuk
  plankDark: plankMat(0x9a7c5c, 0.18, 0.71, 0.95),
  tile: bumped(tileTex, { bumpScale: 1.1, roughness: 0.94 }),
  concrete: bumped(concreteTex, { bumpScale: 0.5, roughness: 0.96 }),
  plaster: bumped(plasterTex, { color: 0xd8cdb6, roughness: 0.96 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x7a5a38, roughness: 0.9 }),
  woodDark: new THREE.MeshStandardMaterial({ color: 0x543d24, roughness: 0.92 }),
  woodLight: new THREE.MeshStandardMaterial({ color: 0xa37f52, roughness: 0.88 }),
  bamboo: new THREE.MeshStandardMaterial({ color: 0xb59a5e, roughness: 0.85 }),
  metal: new THREE.MeshStandardMaterial({ color: 0x9aa0a4, roughness: 0.45, metalness: 0.55 }),
  glass: new THREE.MeshStandardMaterial({ color: 0xcfe4e2, roughness: 0.12, metalness: 0.1,
    transparent: true, opacity: 0.28 }),
  ceiling: new THREE.MeshStandardMaterial({ color: 0x4a3826, roughness: 0.97 }),
};
const matCache = new Map();
function mat(c, r = 0.9) {
  const k = c + '/' + r;
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r }));
  return matCache.get(k);
}
function box(parent, w, h, d, material, x, y, z, ry = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z); m.rotation.y = ry;
  m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
function cyl(parent, r0, r1, h, material, x, y, z, seg = 14) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), material);
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
function plane(parent, w, h, material, x, y, z, ry = 0, rx = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  m.position.set(x, y, z); m.rotation.set(rx, ry, 0);
  m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}

// ---- barang rak: toples, botol, bungkus, kaleng (variasi bentuk/warna) ----
const packetMats = [['#b8542e', '#7c3418', 'KOPI'], ['#2e6b8a', '#1c4356', 'SUSU'],
  ['#c9a227', '#8a6d14', 'TEH'], ['#5d7a3a', '#3d5226', 'GULA'],
  ['#8a3a4a', '#5c2430', 'MIE']].map(([a, b, w]) =>
  new THREE.MeshStandardMaterial({ map: packetTexture(a, b, w), roughness: 0.75 }));
const jarContents = [0xc9853a, 0x9a4a2a, 0xd8b25e, 0x7a8a4a, 0xb56a4a, 0xe0d3ae, 0x8a5a7a];
const lidCols = [0xb03a2a, 0x2e6b46, 0xc9a227, 0x8a8f94, 0x37474f];
const labelMats = [['GULA', '#2e6b46'], ['KOPI', '#7c3418'], ['TEH', '#5d7a3a'],
  ['SUSU', '#2e6b8a'], ['KECAP', '#4a2e16'], ['MINYAK', '#c9a227'],
  ['BERAS', '#8a3a4a'], ['SABUN', '#3a7a8a']].map(([w, c]) =>
  new THREE.MeshStandardMaterial({ map: labelTexture(w, c), roughness: 0.7 }));
function labelBand(parent, r, h, x, y, z) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 14, 1, true), pick(labelMats));
  m.position.set(x, y, z); parent.add(m); return m;
}
function jar(parent, x, yBase, z, s = 1) {
  const r = (0.045 + R() * 0.028) * s, h = (0.13 + R() * 0.09) * s;
  cyl(parent, r, r * 0.94, h, mat(pick(jarContents), 0.55), x, yBase + h / 2, z, 12);
  if (R() < 0.8) labelBand(parent, r * 1.02, h * 0.52, x, yBase + h * 0.46, z);
  cyl(parent, r * 1.04, r * 1.04, 0.022 * s, mat(pick(lidCols), 0.5), x, yBase + h + 0.011 * s, z, 12);
  return r * 2;
}
function bottle(parent, x, yBase, z, s = 1) {
  const r = 0.032 * s, h = (0.17 + R() * 0.07) * s;
  const col = pick([0x6a4a1e, 0x3d5a34, 0x8a2e22, 0xd8cfc0, 0x2e4a6a]);
  cyl(parent, r, r, h * 0.78, mat(col, 0.35), x, yBase + h * 0.39, z, 10);
  if (R() < 0.85) labelBand(parent, r * 1.03, h * 0.4, x, yBase + h * 0.38, z);
  cyl(parent, 0.013 * s, r * 0.92, h * 0.24, mat(col, 0.35), x, yBase + h * 0.89, z, 10);
  cyl(parent, 0.015 * s, 0.015 * s, 0.02 * s, mat(pick(lidCols), 0.5), x, yBase + h + 0.008, z, 8);
  return r * 2;
}
function packet(parent, x, yBase, z, s = 1) {
  const w = (0.085 + R() * 0.04) * s, h = (0.12 + R() * 0.05) * s;
  const m = box(parent, 0.035 * s, h, w, pick(packetMats), x, yBase + h / 2, z);
  m.rotation.z = (R() - 0.5) * 0.06;
  return w;
}
function can(parent, x, yBase, z, s = 1) {
  const r = 0.036 * s, h = (0.09 + R() * 0.05) * s;
  cyl(parent, r, r, h, mat(pick([0xb8bcc0, 0xa03a2a, 0x2e6b8a, 0xc9a227]), 0.4), x, yBase + h / 2, z, 12);
  if (R() < 0.85) labelBand(parent, r * 1.03, h * 0.62, x, yBase + h * 0.48, z);
  cyl(parent, r * 0.92, r * 0.92, 0.008 * s, M.metal, x, yBase + h + 0.004, z, 12);
  return r * 2;
}
function goodsRow(parent, x, yBase, z0, z1, s = 1) {
  let z = z0;
  while (z < z1 - 0.07) {
    const t = R();
    const w = t < 0.38 ? jar(parent, x + (R() - 0.5) * 0.05, yBase, z + 0.05, s)
      : t < 0.62 ? bottle(parent, x + (R() - 0.5) * 0.05, yBase, z + 0.04, s)
      : t < 0.86 ? packet(parent, x, yBase, z + 0.055, s)
      : can(parent, x + (R() - 0.5) * 0.05, yBase, z + 0.045, s);
    z += w + 0.018 + R() * 0.035;
    if (R() < 0.08) z += 0.09; // celah kosong sesekali, rak tidak seragam
  }
}

export function buildWarung(night) {
  const g = new THREE.Group(); g.name = 'warung-bu-sari';
  const struktur = new THREE.Group(); struktur.name = 'warung-struktur';
  const etalase = new THREE.Group(); etalase.name = 'warung-etalase';
  const rak = new THREE.Group(); rak.name = 'warung-rak';
  const gantung = new THREE.Group(); gantung.name = 'warung-gantung';
  const prop = new THREE.Group(); prop.name = 'warung-prop';
  g.add(struktur, etalase, rak, gantung, prop);

  // ---- lantai teras beton + undakan gerbang ----
  box(struktur, 4.15, 0.14, 6.85, M.concrete, 5.6, 0.07, -1.5);
  box(struktur, 0.55, 0.07, 1.15, M.concrete, 3.38, 0.035, -1.5);
  box(struktur, 2.55, 0.05, 6.6, M.plankDark, 6.3, 0.165, -1.5); // lantai dalam kayu

  // ---- dinding belakang + samping (papan), panel atas bukaan ----
  // Dinding dalam lebih redup/sejuk dari fasad supaya interior tidak
  // oranye monoton: papan desaturasi + panel plester bawah + skirting.
  box(struktur, 0.14, 3.45, 6.6, M.plankCool, 7.52, 1.72, -1.5);
  box(struktur, 0.05, 1.08, 6.6, M.plaster, 7.43, 0.68, -1.5);
  box(struktur, 0.07, 0.09, 6.6, M.woodDark, 7.42, 1.25, -1.5);
  box(struktur, 0.07, 0.14, 6.6, M.woodDark, 7.42, 0.21, -1.5);
  // balok plafon gelap melintang: lapisan kedalaman interior
  for (const z of [-4.3, -3.1, -1.9, -0.7, 0.5, 1.5])
    box(struktur, 2.5, 0.13, 0.11, M.woodDark, 6.28, 2.86, z);
  box(struktur, 0.11, 0.13, 6.6, M.woodDark, 6.28, 2.98, -1.5);
  // pintu belakang ke ruang dalam: celah gelap + cahaya biru redup + gorden
  box(struktur, 0.06, 2.06, 0.86, mat(0x1c2129, 0.98), 7.46, 1.17, 1.32);
  const backGlow = plane(struktur, 0.7, 1.9, new THREE.MeshBasicMaterial({
    color: 0x39506e, transparent: true, opacity: night ? 0.55 : 0.25, fog: false }),
    7.42, 1.15, 1.32, -Math.PI / 2);
  backGlow.castShadow = false;
  box(struktur, 0.09, 2.14, 0.09, M.woodDark, 7.42, 1.2, 0.87);
  box(struktur, 0.09, 2.14, 0.09, M.woodDark, 7.42, 1.2, 1.77);
  box(struktur, 0.09, 0.1, 0.99, M.woodDark, 7.42, 2.3, 1.32);
  plane(struktur, 0.34, 1.72, new THREE.MeshStandardMaterial({
    map: curtainTexture(), roughness: 0.95, side: THREE.DoubleSide }),
    7.4, 1.32, 1.58, -Math.PI / 2);
  // jam dinding di atas rak (jarum 21.17)
  const clock = cyl(struktur, 0.21, 0.21, 0.045, M.woodDark, 7.42, 2.62, -2.0, 24);
  clock.rotation.z = Math.PI / 2;
  plane(struktur, 0.39, 0.39, new THREE.MeshStandardMaterial({
    map: clockTexture(), roughness: 0.85, transparent: true }),
    7.39, 2.62, -2.0, -Math.PI / 2);
  const sideShape = new THREE.Shape();
  sideShape.moveTo(5.05, 0); sideShape.lineTo(7.55, 0); sideShape.lineTo(7.55, 3.32);
  sideShape.lineTo(6.35, 4.26); sideShape.lineTo(5.05, 3.58); sideShape.closePath();
  const sideGeo = new THREE.ShapeGeometry(sideShape);
  for (const z of [-4.8, 1.8]) {
    const sideMat = plankMat(0xc9bda6, z < 0 ? 0.29 : 0.81, z < 0 ? 0.53 : 0.07, 0.94);
    sideMat.side = THREE.DoubleSide;
    const side = new THREE.Mesh(sideGeo, sideMat);
    side.position.z = z; side.castShadow = side.receiveShadow = true; struktur.add(side);
  }
  box(struktur, 0.1, 1.0, 6.6, M.plankCool, 5.12, 3.12, -1.5); // panel di atas bukaan
  for (let i = 0; i < 9; i++) // lubang angin slat di panel atas
    box(struktur, 0.04, 0.05, 0.5, M.woodDark, 5.05, 3.32, -4.2 + i * 0.68);

  // ---- tiang teras + tiang bukaan + balok ----
  for (const z of [-4.55, -2.95, 0.05, 1.6])
    box(struktur, 0.12, 3.02, 0.12, M.woodDark, 3.85, 1.51, z);
  for (const z of [-4.55, -2.6, -0.4, 1.55])
    box(struktur, 0.13, 2.62, 0.13, M.woodDark, 5.05, 1.31, z);
  box(struktur, 0.14, 0.16, 6.6, M.woodDark, 3.85, 2.94, -1.5); // balok teras
  box(struktur, 0.14, 0.18, 6.6, M.woodDark, 5.05, 2.66, -1.5); // balok bukaan
  for (const z of [-4.55, 1.6]) { // penyangga diagonal sudut teras
    const brace = box(struktur, 0.07, 0.85, 0.07, M.wood, 4.12, 2.62, z);
    brace.rotation.z = 0.7;
  }

  // ---- atap genteng: lereng depan besar menaungi teras + lereng belakang ----
  const roofFront = new THREE.Mesh(new THREE.BoxGeometry(3.42, 0.07, 7.15),
    [M.woodDark, M.woodDark, M.tile, M.ceiling, M.woodDark, M.woodDark]);
  roofFront.position.set(4.9, 3.58, -1.5); roofFront.rotation.z = Math.atan2(1.44, 2.9);
  roofFront.castShadow = roofFront.receiveShadow = true; struktur.add(roofFront);
  const roofBack = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.07, 7.15),
    [M.woodDark, M.woodDark, M.tile, M.ceiling, M.woodDark, M.woodDark]);
  roofBack.position.set(7.1, 3.8, -1.5); roofBack.rotation.z = -Math.atan2(1.0, 1.5);
  roofBack.castShadow = roofBack.receiveShadow = true; struktur.add(roofBack);
  const ridge = cyl(struktur, 0.1, 0.1, 7.2, mat(0x6e3a28, 0.9), 6.35, 4.33, -1.5, 10);
  ridge.rotation.x = Math.PI / 2;
  box(struktur, 0.06, 0.2, 7.15, M.woodDark, 3.48, 2.82, -1.5); // lisplang depan
  for (let i = 0; i < 12; i++) { // ujung kasau di bawah lisplang
    const rafter = box(struktur, 0.55, 0.06, 0.07, M.wood, 3.72, 2.9, -4.75 + i * 0.6);
    rafter.rotation.z = Math.atan2(1.44, 2.9);
  }

  // ---- papan nama terintegrasi di lisplang, font muat kanvas ----
  const signTex = signTexture('WARUNG BU SARI', 'SEMBAKO • KOPI • GORENGAN');
  const signFace = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.85,
    emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: night ? 0.34 : 0 });
  const signBoard = new THREE.Group(); signBoard.name = 'papan-warung';
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.68, 3.7),
    [M.woodDark, signFace, M.woodDark, M.woodDark, M.woodDark, M.woodDark]);
  board.castShadow = true; signBoard.add(board);
  box(signBoard, 0.1, 0.07, 3.82, M.woodDark, 0, 0.37, 0);
  box(signBoard, 0.1, 0.07, 3.82, M.woodDark, 0, -0.37, 0);
  signBoard.position.set(3.5, 2.42, -1.5);
  struktur.add(signBoard);

  // ---- rak interior dinding belakang, 4 tingkat barang ----
  // Panel punggung gelap di belakang rak: barang terbaca, ada kedalaman.
  box(rak, 0.04, 2.42, 5.3, mat(0x3d2c1c, 0.97), 7.4, 1.36, -1.98);
  const priceMats = ['3RB', '5RB', '2RB', '7RB', '4RB', '10RB'].map(p =>
    new THREE.MeshStandardMaterial({ map: priceTagTexture(p), roughness: 0.9 }));
  for (const y of [0.52, 1.02, 1.52, 2.02]) {
    box(rak, 0.38, 0.045, 5.15, M.woodDark, 7.2, y, -1.98);
    box(rak, 0.03, 0.07, 5.15, M.woodLight, 7.02, y - 0.01, -1.98); // bibir rak
    goodsRow(rak, 7.2, y + 0.023, -4.48, 0.5, y > 1.9 ? 1.12 : 1);
    for (let i = 0; i < 5; i++) // kartu harga kecil di bibir rak
      plane(rak, 0.11, 0.07, pick(priceMats), 7.0, y - 0.015,
        -4.2 + i * 1.08 + R() * 0.3, -Math.PI / 2);
  }
  for (const z of [-4.52, -2.0, 0.52]) box(rak, 0.36, 2.3, 0.05, M.woodDark, 7.2, 1.32, z);
  // karung beras + peti di lantai interior
  const sack = cyl(rak, 0.26, 0.32, 0.62, mat(0xd8cfb8, 0.95), 6.95, 0.5, 0.95, 12);
  sack.scale.z = 0.82;
  cyl(rak, 0.2, 0.24, 0.14, mat(0xe8e0ca, 0.95), 6.95, 0.86, 0.95, 12); // beras menggunung
  box(rak, 0.52, 0.34, 0.52, M.woodLight, 6.9, 0.36, -4.35);
  box(rak, 0.46, 0.3, 0.46, M.wood, 6.92, 0.68, -4.33, 0.16);
  // kalender dinding interior (di samping pintu belakang)
  const cal = plane(rak, 0.4, 0.53, new THREE.MeshStandardMaterial({
    map: posterTexture(['KALENDER', 'DESEMBER', '2026'], '#f2ead8', '#3a2e20', '#b03a2a'), roughness: 0.9 }),
    7.42, 2.2, 0.55, -Math.PI / 2);
  cal.castShadow = false;
  // tumpukan tray telur + jaring bawang + rentengan cabai kering
  for (let i = 0; i < 4; i++)
    box(rak, 0.34, 0.045, 0.34, mat(0xb59a72, 0.95), 6.85, 0.24 + i * 0.055, -3.6, (R() - 0.5) * 0.2);
  for (let i = 0; i < 9; i++) {
    const egg = new THREE.Mesh(new THREE.SphereGeometry(0.028, 9, 8), mat(0xe8dcc2, 0.7));
    egg.position.set(6.76 + (i % 3) * 0.09, 0.49, -3.69 + Math.floor(i / 3) * 0.09);
    egg.scale.y = 1.25; egg.castShadow = true; rak.add(egg);
  }
  const onionNet = new THREE.Group(); onionNet.position.set(6.95, 2.3, 0.62); rak.add(onionNet);
  cyl(onionNet, 0.008, 0.008, 0.3, M.woodDark, 0, 0.12, 0, 6);
  for (let i = 0; i < 11; i++) {
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.042, 9, 8),
      mat(pick([0xc9a0b8, 0xd8c2a8, 0xb88aa0]), 0.8));
    const a = R() * Math.PI * 2;
    o.position.set(Math.cos(a) * 0.07, -0.08 - R() * 0.3, Math.sin(a) * 0.07);
    o.castShadow = true; onionNet.add(o);
  }
  const chili = new THREE.Group(); chili.position.set(6.95, 2.34, -4.35); rak.add(chili);
  cyl(chili, 0.006, 0.006, 0.62, M.woodDark, 0, -0.28, 0, 6);
  for (let i = 0; i < 16; i++) {
    const c = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.055, 3, 7),
      mat(pick([0xb03a22, 0xc94a26, 0x9a2e1c]), 0.65));
    const a = R() * Math.PI * 2;
    c.position.set(Math.cos(a) * 0.045, -0.08 - i * 0.032, Math.sin(a) * 0.045);
    c.rotation.set(R() * 0.9 - 0.45, 0, R() * 0.9 - 0.45);
    c.castShadow = true; chili.add(c);
  }

  // ---- etalase/meja counter kaca + isi + barang di atasnya ----
  box(etalase, 0.5, 0.46, 4.7, M.plankDark, 4.76, 0.37, -2.0); // panel bawah saja
  box(etalase, 0.42, 0.04, 4.55, M.wood, 4.74, 0.62, -2.0); // rak di balik kaca
  box(etalase, 0.04, 0.42, 4.7, M.plankDark, 4.99, 0.81, -2.0); // punggung etalase
  box(etalase, 0.66, 0.06, 4.86, M.woodLight, 4.73, 1.07, -2.0); // daun meja
  plane(etalase, 4.5, 0.52, M.glass, 4.5, 0.72, -2.0, -Math.PI / 2); // kaca depan
  // coretan pantulan diagonal di kaca etalase (kilau lampu, bukan tembus polos)
  const streakC = document.createElement('canvas'); streakC.width = 512; streakC.height = 64;
  {
    const sg = streakC.getContext('2d');
    for (const [x0, wd, al] of [[60, 46, 0.5], [210, 22, 0.34], [380, 60, 0.42]]) {
      const grad = sg.createLinearGradient(x0, 0, x0 + wd, 0);
      grad.addColorStop(0, 'rgba(255,230,190,0)');
      grad.addColorStop(0.5, `rgba(255,230,190,${al})`);
      grad.addColorStop(1, 'rgba(255,230,190,0)');
      sg.fillStyle = grad;
      sg.save(); sg.translate(x0, 0); sg.transform(1, 0, -0.55, 1, 0, 0);
      sg.fillRect(0, -10, wd, 84); sg.restore();
    }
  }
  const streakTex = new THREE.CanvasTexture(streakC);
  streakTex.colorSpace = THREE.SRGBColorSpace;
  const glassStreak = plane(etalase, 4.5, 0.52, new THREE.MeshBasicMaterial({
    map: streakTex, transparent: true, opacity: night ? 0.5 : 0.3,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
    4.485, 0.72, -2.0, -Math.PI / 2);
  glassStreak.castShadow = false;
  box(etalase, 0.03, 0.05, 4.56, M.woodDark, 4.5, 0.99, -2.0);
  box(etalase, 0.03, 0.05, 4.56, M.woodDark, 4.5, 0.45, -2.0);
  goodsRow(etalase, 4.74, 0.64, -4.15, 0.1, 0.82); // toples di balik kaca
  // nampan gorengan
  box(etalase, 0.4, 0.035, 0.62, M.metal, 4.72, 1.12, -3.55);
  for (let i = 0; i < 14; i++) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.045 + R() * 0.02, 8, 7),
      mat(pick([0xc9853a, 0xb56a2a, 0xd8a24e]), 0.8));
    f.position.set(4.6 + R() * 0.24, 1.17, -3.8 + R() * 0.5);
    f.scale.y = 0.72; f.castShadow = true; etalase.add(f);
  }
  // kaleng kerupuk kaca besar
  cyl(etalase, 0.16, 0.16, 0.42, M.glass, 4.72, 1.31, -2.75, 16);
  for (let i = 0; i < 7; i++) {
    const k = cyl(etalase, 0.115, 0.115, 0.018, mat(0xe8d9b0, 0.85),
      4.72 + (R() - 0.5) * 0.05, 1.16 + i * 0.045, -2.75 + (R() - 0.5) * 0.05, 14);
    k.rotation.z = (R() - 0.5) * 0.24;
  }
  cyl(etalase, 0.165, 0.165, 0.035, mat(0xb03a2a, 0.5), 4.72, 1.54, -2.75, 16);
  // ketel + gelas kopi berjejer
  const kettle = new THREE.Group(); kettle.position.set(4.78, 1.1, -1.55); etalase.add(kettle);
  cyl(kettle, 0.085, 0.11, 0.17, M.metal, 0, 0.085, 0, 14);
  cyl(kettle, 0.03, 0.05, 0.05, M.metal, 0, 0.19, 0, 10);
  const spout = cyl(kettle, 0.016, 0.026, 0.13, M.metal, -0.11, 0.12, 0, 8); spout.rotation.z = 0.85;
  for (let i = 0; i < 4; i++) {
    cyl(etalase, 0.032, 0.027, 0.085, M.glass, 4.62, 1.145, -1.15 + i * 0.14, 10);
    cyl(etalase, 0.029, 0.025, 0.045, mat(0x3a2412, 0.35), 4.62, 1.125, -1.15 + i * 0.14, 10);
  }
  // timbangan meja
  box(etalase, 0.3, 0.09, 0.24, mat(0x37474f, 0.55), 4.74, 1.145, -0.35);
  cyl(etalase, 0.02, 0.02, 0.3, M.metal, 4.74, 1.34, -0.35, 8);
  cyl(etalase, 0.13, 0.1, 0.03, M.metal, 4.74, 1.51, -0.35, 14);
  // buku catatan + pulpen di meja
  const book = box(etalase, 0.24, 0.025, 0.32, mat(0x8a2e22, 0.8), 4.66, 1.115, 0.18, 0.2);
  box(etalase, 0.21, 0.012, 0.29, mat(0xf2ead8, 0.9), 4.66, 1.133, 0.18, 0.2);

  // ---- barang gantung di balok bukaan: rentengan sachet, pisang ----
  const sachetMats = [71, 73, 79, 83].map(s => new THREE.MeshStandardMaterial({
    map: sachetTexture(s), roughness: 0.55, side: THREE.DoubleSide }));
  [-4.35, -3.78, -3.2, -0.9, -0.35, 0.15].forEach((z, i) => { // celah di depan Bu Sari
    // strip melengkung (curl) + lapis kedua di belakang: terbaca rentengan
    // bungkus sungguhan, bukan balok warna datar
    const geo = new THREE.PlaneGeometry(0.15, 0.92, 1, 12);
    const pos = geo.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      const yy = pos.getY(v), t = (0.46 - yy) / 0.92;
      pos.setZ(v, Math.sin(t * Math.PI * 1.15) * 0.035 + t * t * 0.05);
    }
    geo.computeVertexNormals();
    const strip = new THREE.Mesh(geo, sachetMats[i % 4]);
    strip.position.set(4.94, 2.1, z);
    strip.rotation.y = -Math.PI / 2 + (R() - 0.5) * 0.16;
    strip.castShadow = true; strip.name = 'sachet-' + i; gantung.add(strip);
    const back = new THREE.Mesh(geo, sachetMats[(i + 2) % 4]);
    back.position.set(5.0, 2.08, z + 0.035);
    back.rotation.y = -Math.PI / 2 + 0.22 + (R() - 0.5) * 0.12;
    back.castShadow = true; back.name = 'sachet-b-' + i; gantung.add(back);
    cyl(gantung, 0.006, 0.006, 0.14, M.woodDark, 4.95, 2.62, z, 6); // tali gantung
  });
  const banana = new THREE.Group(); banana.position.set(4.9, 2.58, 0.42); gantung.add(banana);
  cyl(banana, 0.018, 0.026, 0.22, mat(0x6a7a3a, 0.9), 0, -0.08, 0, 8);
  for (let i = 0; i < 8; i++) {
    const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.13, 3, 8), mat(0xd8b83a, 0.75));
    const a = (i / 8) * Math.PI * 2;
    b.position.set(Math.cos(a) * 0.075, -0.26, Math.sin(a) * 0.075);
    b.rotation.set(Math.sin(a) * 0.55, 0, Math.cos(a) * 0.55);
    b.castShadow = true; banana.add(b);
  }
  // kantong plastik gantung
  for (const z of [-4.6, 0.72]) {
    const bag = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xe8e2d4, roughness: 0.6, transparent: true, opacity: 0.75 }));
    bag.position.set(4.92, 2.28, z); bag.scale.y = 1.35; bag.castShadow = true; gantung.add(bag);
  }

  // ---- bangku panjang depan etalase + meja kecil + dingklik ----
  for (const dx of [-0.13, 0.13]) box(prop, 0.24, 0.05, 2.2, M.wood, 4.12 + dx, 0.47, -3.2);
  for (const z of [-4.15, -3.2, -2.25]) for (const dx of [-0.13, 0.13])
    box(prop, 0.07, 0.45, 0.07, M.woodDark, 4.12 + dx, 0.24, z);
  cyl(prop, 0.4, 0.4, 0.045, M.woodLight, 4.18, 0.72, 0.62, 18);
  cyl(prop, 0.045, 0.06, 0.7, M.woodDark, 4.18, 0.36, 0.62, 10);
  for (const [x, z] of [[3.78, 0.25], [3.82, 1.02], [4.55, 0.95]]) {
    cyl(prop, 0.17, 0.15, 0.05, M.wood, x, 0.45, z, 12);
    cyl(prop, 0.13, 0.16, 0.43, M.woodDark, x, 0.22, z, 10);
  }
  cyl(prop, 0.032, 0.027, 0.085, M.glass, 4.1, 0.79, 0.5, 10);
  cyl(prop, 0.029, 0.025, 0.045, mat(0x3a2412, 0.35), 4.1, 0.77, 0.5, 10);

  // ---- pintu utara berengsel (grup sendiri) + jendela selatan bergorden ----
  const doorPivot = new THREE.Group(); doorPivot.name = 'pintu-warung';
  doorPivot.position.set(5.05, 0.14, 0.72);
  const leaf = box(doorPivot, 0.055, 2.02, 0.88, M.plankDark, 0, 1.01, 0.44);
  box(doorPivot, 0.07, 0.5, 0.6, M.plankWarm, -0.01, 1.55, 0.44); // panel atas
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), M.metal);
  knob.position.set(-0.06, 1.02, 0.78); doorPivot.add(knob);
  g.add(doorPivot);
  box(struktur, 0.1, 2.14, 0.1, M.woodDark, 5.05, 1.2, 0.68);
  box(struktur, 0.1, 2.14, 0.1, M.woodDark, 5.05, 1.2, 1.64);
  box(struktur, 0.1, 0.12, 1.06, M.woodDark, 5.05, 2.3, 1.16);
  // jendela dinding selatan (menghadap kamera medium) + gorden hangat menyala
  const winGlow = new THREE.MeshStandardMaterial({ map: curtainTexture(), roughness: 0.9,
    emissive: 0xffb45e, emissiveMap: curtainTexture(), emissiveIntensity: night ? 0.85 : 0.25 });
  plane(struktur, 0.95, 1.15, winGlow, 6.35, 1.72, -4.83, Math.PI);
  box(struktur, 1.09, 0.08, 0.07, M.woodDark, 6.35, 2.33, -4.83);
  box(struktur, 1.09, 0.08, 0.07, M.woodDark, 6.35, 1.11, -4.83);
  box(struktur, 0.08, 1.3, 0.07, M.woodDark, 5.83, 1.72, -4.83);
  box(struktur, 0.08, 1.3, 0.07, M.woodDark, 6.87, 1.72, -4.83);
  box(struktur, 0.05, 1.15, 0.05, M.woodDark, 6.35, 1.72, -4.84);
  // poster di dinding selatan + papan harga kecil di tiang teras
  plane(prop, 0.52, 0.7, new THREE.MeshStandardMaterial({
    map: posterTexture(['KOPI', 'PANAS', '3 RIBU'], '#f2e4c8', '#4a2e16', '#8a4a26'), roughness: 0.9 }),
    5.45, 1.78, -4.83, Math.PI);
  plane(prop, 0.44, 0.58, new THREE.MeshStandardMaterial({
    map: posterTexture(['GORENGAN', 'SERIBU', 'SATU'], '#e8ecd8', '#33401e', '#5d7a3a'), roughness: 0.9 }),
    3.78, 1.72, -4.5, -Math.PI / 2);

  // ---- prop teras: tabung LPG, krat, sapu, ember, pot tanaman ----
  const lpg = new THREE.Group(); lpg.position.set(4.42, 0.14, 1.52); prop.add(lpg);
  cyl(lpg, 0.155, 0.155, 0.34, mat(0x3d7a44, 0.55), 0, 0.19, 0, 16);
  const lpgTop = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 10), mat(0x3d7a44, 0.55));
  lpgTop.position.y = 0.36; lpgTop.scale.y = 0.55; lpgTop.castShadow = true; lpg.add(lpgTop);
  cyl(lpg, 0.045, 0.045, 0.07, M.metal, 0, 0.47, 0, 10);
  box(prop, 0.46, 0.3, 0.46, mat(0x3a5a6a, 0.8), 4.18, 0.29, -4.52, 0.1);
  box(prop, 0.42, 0.27, 0.42, mat(0x8a4438, 0.8), 4.2, 0.58, -4.5, -0.14);
  for (let i = 0; i < 6; i++) bottle(prop, 4.08 + (i % 3) * 0.13, 0.72, -4.62 + Math.floor(i / 3) * 0.2, 0.9);
  const broom = new THREE.Group(); broom.position.set(3.98, 0.14, 0.22); broom.rotation.z = 0.32; prop.add(broom);
  cyl(broom, 0.018, 0.018, 1.25, M.bamboo, 0, 0.85, 0, 8);
  const bristle = cyl(broom, 0.03, 0.11, 0.34, mat(0xc9a85e, 0.95), 0, 0.17, 0, 10);
  bristle.scale.z = 0.55;
  cyl(prop, 0.17, 0.13, 0.3, mat(0x37474f, 0.7), 3.95, 0.29, 1.35, 14); // ember
  [[3.7, -4.45, 1], [3.72, 1.62, 0.85], [4.6, 1.68, 0.7]].forEach(([x, z, s], i) => {
    cyl(prop, 0.14 * s, 0.105 * s, 0.24 * s, mat(0xa0522d, 0.9), x, 0.14 + 0.12 * s, z, 12);
    const plant = pottedPlant(300 + i * 7, s * 1.25);
    plant.position.set(x, 0.14 + 0.22 * s, z); prop.add(plant);
  });
  // tanaman gantung di balok teras + rambatan menjuntai di tiang sudut
  [-4.2, 1.35].forEach((z, i) => {
    cyl(gantung, 0.008, 0.008, 0.4, M.woodDark, 3.85, 2.72, z, 6);
    cyl(gantung, 0.11, 0.08, 0.16, mat(0xa0522d, 0.9), 3.85, 2.44, z, 12);
    const plant = pottedPlant(340 + i * 11, 1.05);
    plant.position.set(3.85, 2.5, z); gantung.add(plant);
    const vine = hangingVine(360 + i * 13, 0.48);
    vine.position.set(3.72, 2.46, z < 0 ? -4.5 : 1.58); gantung.add(vine);
  });

  // ---- lampu praktis: 2 teras + 1 interior (sumber cahaya utama malam) ----
  const lamps = [];
  function hangLamp(x, y, z, intensity, dist) {
    const grp = new THREE.Group(); grp.position.set(x, y, z); grp.name = 'lampu-warung';
    cyl(grp, 0.008, 0.008, 0.34, M.woodDark, 0, 0.2, 0, 6);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.16, 16, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x2e4a3a, roughness: 0.55, side: THREE.DoubleSide }));
    shade.position.y = 0.05; shade.castShadow = true; grp.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xffe2b0, emissive: 0xffb45e,
        emissiveIntensity: night ? 4.2 : 2.6 }));
    bulb.position.y = -0.04; grp.add(bulb);
    const light = new THREE.PointLight(0xffb45e, intensity, dist, 1.9);
    light.position.y = -0.08; grp.add(light);
    g.add(grp); lamps.push({ g: grp, light, bulb, base: intensity });
    return grp;
  }
  hangLamp(4.3, 2.62, -3.1, night ? 13 : 12, 10);
  hangLamp(4.3, 2.62, 0.35, night ? 11.5 : 11, 10);
  // lampu interior diturunkan + sedikit lebih putih: interior berlapis,
  // sudut jauh jatuh ke bayangan sejuk, bukan oranye rata
  const inner = hangLamp(6.25, 2.55, -1.9, night ? 6.5 : 9, 9);
  inner.children.forEach(o => { if (o.isPointLight) o.color.set(0xffc98a); });
  lamps[lamps.length - 1].base = night ? 6.5 : 9;
  // tumpahan cahaya bulan sejuk dari bukaan depan (rim biru tipis)
  const moonSpill = new THREE.PointLight(0x7d9cc8, night ? 3.2 : 0, 7, 1.9);
  moonSpill.position.set(3.9, 2.3, -1.5); g.add(moonSpill);

  return { group: g, doorPivot, lamps, gantung };
}
