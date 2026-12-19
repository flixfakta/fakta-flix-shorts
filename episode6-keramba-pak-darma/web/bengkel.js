// Bengkel Mas Dedi + rumah Mas Dedi (tahap 5 set v5, 17 Des 2026,
// still saja). Denah terkunci: bengkel sisi barat jalan utama ujung
// selatan kampung (gerbang masuk dari kota), rumah Mas Dedi sisi timur
// seberang bengkel. Ciri denah: atap seng lebar miring, ban bekas
// bertumpuk, motor dibongkar, kompresor, papan "BENGKEL — TAMBAL BAN",
// neon putih dingin satu-satunya di kampung. Scene: sumbu bengkel
// z -21,5, muka terbuka menghadap timur ke jalan (x -3,7), area kerja
// x -9,7..-3,7 (6,0 m) x z -25,3..-17,7 (7,6 m); rumah Dedi pusat
// (7,6, -21,5) fasad barat x 5,0 segaris rumah timur lain.
// Aturan bos: proporsional (tokoh 1,75 m; eave depan 2,78 m, motor
// panjang 2,05 m tinggi stang 1,08 m, pintu rumah 2,1 m) + kapasitas
// 12 tokoh di area kerja (bukti still bengkel-capacity) + nol tembus.
// Neon berkedip halus, lampu hangat, kabut selatan: fungsi frame.
import * as THREE from 'three';
import { plankTexture, bambooTexture, concreteTexture, plasterTexture,
  tileTexture, signTexture, curtainTexture, labelTexture } from './textures.js';
import { shrub, pottedPlant, farTree } from './vegetation.js';

const plankTex = plankTexture('#8a6844', '#6e5133', 7);
const bambooTex = bambooTexture(47);
const concreteTex = concreteTexture(41);
const floorTex = concreteTex.clone();
floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
floorTex.repeat.set(2.2, 2.8); floorTex.needsUpdate = true;
const plasterTex = plasterTexture(43);
const tileTex = tileTexture(11);
const roofTex = tileTex.clone(); roofTex.repeat.set(3, 2); roofTex.needsUpdate = true;
const bumped = (tex, extra = {}) => new THREE.MeshStandardMaterial({
  map: tex, bumpMap: tex.userData.bump, bumpScale: 0.5, roughness: 0.93, ...extra });
const M = {
  plank: bumped(plankTex, { color: 0xa68d6c }),
  wood: new THREE.MeshStandardMaterial({ color: 0x7a5a38, roughness: 0.9 }),
  woodDark: new THREE.MeshStandardMaterial({ color: 0x4e3822, roughness: 0.92 }),
  bamboo: bumped(bambooTex, { color: 0xd8c49a, bumpScale: 0.35 }),
  concrete: new THREE.MeshStandardMaterial({ map: floorTex,
    bumpMap: concreteTex.userData.bump, bumpScale: 0.6, color: 0x9a9284, roughness: 0.97 }),
  stone: bumped(concreteTex, { color: 0x8f887a, bumpScale: 0.7, roughness: 0.97 }),
  wall: bumped(plasterTex, { color: 0xb8a888, bumpScale: 0.45 }),
  wallDirty: bumped(plasterTex, { color: 0x8d8272, bumpScale: 0.55 }),
  zinc: new THREE.MeshStandardMaterial({ color: 0x8e979c, roughness: 0.48,
    metalness: 0.55, side: THREE.DoubleSide }),
  zincDark: new THREE.MeshStandardMaterial({ color: 0x6e777c, roughness: 0.55,
    metalness: 0.5, side: THREE.DoubleSide }),
  metal: new THREE.MeshStandardMaterial({ color: 0xa8b0b4, roughness: 0.38, metalness: 0.65 }),
  steelDark: new THREE.MeshStandardMaterial({ color: 0x3c4148, roughness: 0.5, metalness: 0.6 }),
  rubber: new THREE.MeshStandardMaterial({ color: 0x1e2022, roughness: 0.96 }),
  oil: new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.25, metalness: 0.2 }),
  redPaint: new THREE.MeshStandardMaterial({ color: 0x8e3226, roughness: 0.45, metalness: 0.25 }),
  bluePaint: new THREE.MeshStandardMaterial({ color: 0x2e5a7a, roughness: 0.45, metalness: 0.25 }),
  seat: new THREE.MeshStandardMaterial({ color: 0x2a2320, roughness: 0.85 }),
  chrome: new THREE.MeshStandardMaterial({ color: 0xc8d2d8, roughness: 0.22, metalness: 0.85 }),
  tile: new THREE.MeshStandardMaterial({ map: roofTex, bumpMap: tileTex.userData.bump,
    bumpScale: 1.0, color: 0xa87a5c, roughness: 0.94, side: THREE.DoubleSide }),
};
const matCache = new Map();
function mat(c, r = 0.92) {
  const k = c + '/' + r;
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r }));
  return matCache.get(k);
}
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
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
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), material);
  m.position.copy(A).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  m.castShadow = true; parent.add(m); return m;
}

export const BENGKEL = { x: -6.7, z: -21.5, floorY: 0.12 };

// Motor bebek proporsional: panjang 2,05 m (sumbu lokal z, depan +z),
// roda r 0,31, stang y 1,08, jok y 0,78. Semua bagian tersambung:
// garpu ke roda depan, rangka ke mesin/jok/tangki, knalpot ke mesin.
function motorcycle(parent, x, y, z, ry, paint, opts = {}) {
  const b = new THREE.Group(); b.name = opts.name || 'motor';
  b.position.set(x, y, z); b.rotation.y = ry; parent.add(b);
  const lift = opts.onStand ? 0.09 : 0;
  const wheel = (wz, r = 0.31) => {
    const w = new THREE.Group(); w.position.set(0, r + lift, wz); b.add(w);
    const tire = new THREE.Mesh(new THREE.TorusGeometry(r - 0.055, 0.058, 10, 26), M.rubber);
    tire.rotation.y = Math.PI / 2; tire.castShadow = true; w.add(tire);
    const hub = cyl(w, 0.055, 0.055, 0.09, M.metal, 0, 0, 0, 10);
    hub.rotation.z = Math.PI / 2;
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI;
      tube(w, [0, Math.sin(a) * (r - 0.09), Math.cos(a) * (r - 0.09)],
        [0, -Math.sin(a) * (r - 0.09), -Math.cos(a) * (r - 0.09)], 0.011, M.chrome);
    }
    return w;
  };
  wheel(0.74); wheel(-0.74, 0.30);
  // garpu depan miring + stang + lampu + spakbor
  tube(b, [-0.07, 0.31 + lift, 0.74], [-0.07, 1.02, 0.52], 0.026, M.chrome);
  tube(b, [0.07, 0.31 + lift, 0.74], [0.07, 1.02, 0.52], 0.026, M.chrome);
  tube(b, [0, 0.98, 0.54], [0, 1.08, 0.47], 0.032, M.steelDark);
  tube(b, [-0.34, 1.08, 0.44], [0.34, 1.08, 0.44], 0.022, M.chrome);
  tube(b, [-0.34, 1.08, 0.44], [-0.4, 1.06, 0.36], 0.028, M.rubber);
  tube(b, [0.34, 1.08, 0.44], [0.4, 1.06, 0.36], 0.028, M.rubber);
  for (const s of [-1, 1]) { // spion
    tube(b, [s * 0.3, 1.08, 0.44], [s * 0.38, 1.24, 0.42], 0.011, M.steelDark);
    box(b, 0.13, 0.09, 0.025, M.steelDark, s * 0.39, 1.26, 0.42);
  }
  const lampM = cyl(b, 0.085, 0.07, 0.11, M.chrome, 0, 0.94, 0.6, 14);
  lampM.rotation.x = Math.PI / 2 - 0.18;
  const lampGlass = cyl(b, 0.068, 0.068, 0.02,
    new THREE.MeshStandardMaterial({ color: 0xfff2cc, emissive: 0xffd98a,
      emissiveIntensity: opts.lampOn ? 1.6 : 0.12, roughness: 0.3 }), 0, 0.95, 0.655, 14);
  lampGlass.rotation.x = Math.PI / 2 - 0.18;
  const fenderF = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.035, 8, 18, 1.9), paint);
  fenderF.position.set(0, 0.31 + lift, 0.74); fenderF.rotation.y = Math.PI / 2;
  fenderF.rotation.x = 0.5; fenderF.scale.x = 1; fenderF.castShadow = true; b.add(fenderF);
  // sayap/dek depan + rangka tengah + mesin
  box(b, 0.3, 0.52, 0.1, paint, 0, 0.66, 0.5, 0, 0, 0.32);
  tube(b, [0, 0.92, 0.5], [0, 0.52, -0.05], 0.04, paint);
  tube(b, [0, 0.52, -0.05], [0, 0.72, -0.62], 0.038, paint);
  box(b, 0.34, 0.3, 0.52, M.steelDark, 0, 0.36 + lift * 0.4, -0.08); // mesin
  box(b, 0.38, 0.1, 0.4, M.metal, 0, 0.24 + lift * 0.4, -0.08);
  tube(b, [-0.09, 0.3 + lift, -0.74], [-0.09, 0.42, -0.2], 0.03, M.steelDark);
  tube(b, [0.09, 0.3 + lift, -0.74], [0.09, 0.42, -0.2], 0.03, M.steelDark);
  // tangki/bodi + jok panjang + behel + lampu belakang
  const tank = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), paint);
  tank.scale.set(0.72, 0.62, 1.55); tank.position.set(0, 0.72, 0.08);
  tank.castShadow = true; b.add(tank);
  box(b, 0.3, 0.34, 0.62, paint, 0, 0.58, -0.52, 0, 0, -0.1);
  box(b, 0.3, 0.09, 0.74, M.seat, 0, 0.79, -0.42, 0, 0, -0.04);
  tube(b, [-0.14, 0.78, -0.82], [0.14, 0.78, -0.82], 0.02, M.chrome);
  box(b, 0.16, 0.09, 0.05, mat(0xa83226, 0.4), 0, 0.68, -0.86);
  const fenderR = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.034, 8, 18, 1.7), paint);
  fenderR.position.set(0, 0.3 + lift, -0.74); fenderR.rotation.y = Math.PI / 2;
  fenderR.rotation.x = -0.4; fenderR.castShadow = true; b.add(fenderR);
  // knalpot kanan + standar
  tube(b, [0.17, 0.3, -0.05], [0.19, 0.34, -0.62], 0.035, M.chrome);
  const muffler = cyl(b, 0.045, 0.052, 0.36, M.chrome, 0.19, 0.36, -0.7, 12);
  muffler.rotation.x = Math.PI / 2;
  if (opts.onStand) {
    tube(b, [-0.12, 0.34, -0.25], [-0.3, 0.0, -0.42], 0.024, M.steelDark);
    tube(b, [0.12, 0.34, -0.25], [0.3, 0.0, -0.42], 0.024, M.steelDark);
    tube(b, [-0.3, 0.02, -0.42], [0.3, 0.02, -0.42], 0.02, M.steelDark);
  } else {
    tube(b, [-0.1, 0.36, -0.18], [-0.34, 0.0, -0.3], 0.022, M.steelDark);
    b.rotation.z = 0.055; // miring di standar samping
  }
  return b;
}

export function buildBengkel(night) {
  const g = new THREE.Group(); g.name = 'bengkel-mas-dedi';
  const bengkel = new THREE.Group(); bengkel.name = 'bengkel';
  const rumah = new THREE.Group(); rumah.name = 'rumah-mas-dedi';
  const prop = new THREE.Group(); prop.name = 'bengkel-prop';
  g.add(bengkel, rumah, prop);
  const R = rng(20261219);
  const lamps = [];
  const CZ = BENGKEL.z, FY = BENGKEL.floorY;

  // ---- lantai beton area kerja + apron ke jalan + noda oli ----
  const floor = box(bengkel, 6.3, 0.12, 7.9, M.concrete, -6.62, 0.06, CZ);
  floor.castShadow = false;
  box(bengkel, 1.15, 0.07, 7.9, M.stone, -3.05, 0.035, CZ).castShadow = false; // apron
  for (const [ox, oz, s] of [[-6.9, -23.9, 0.85], [-5.4, -20.2, 0.55],
      [-8.3, -19.4, 0.45], [-4.6, -24.6, 0.5]]) {
    const stain = new THREE.Mesh(new THREE.CircleGeometry(s, 20), M.oil);
    stain.rotation.x = -Math.PI / 2; stain.position.set(ox, FY + 0.006, oz);
    stain.scale.set(1.3, 0.75, 1); stain.receiveShadow = true; bengkel.add(stain);
  }
  // garis cat lantai kuning pudar di tepi area kerja
  box(bengkel, 0.09, 0.012, 7.5, mat(0xb89a3e, 0.9), -3.85, FY + 0.006, CZ).castShadow = false;

  // ---- dinding belakang + sisi (separuh), muka terbuka ke jalan ----
  box(bengkel, 0.18, 3.35, 7.9, M.wallDirty, -9.72, FY + 1.675, CZ); // belakang
  box(bengkel, 6.3, 1.05, 0.16, M.wallDirty, -6.62, FY + 0.525, CZ - 3.92); // sisi selatan bawah
  box(bengkel, 6.3, 1.05, 0.16, M.wallDirty, -6.62, FY + 0.525, CZ + 3.92); // sisi utara bawah
  // papan atas dinding sisi (setengah terbuka untuk cahaya/udara)
  for (const s of [-1, 1]) { // papan atas sisi penuh + celah ventilasi tipis
    for (let band = 0; band < 4; band++)
      box(bengkel, 6.3, 0.54, 0.1, M.wall, -6.62, FY + 1.42 + band * 0.52, CZ + s * 3.92);
    for (let i = 0; i < 8; i++)
      box(bengkel, 0.09, 1.55, 0.13, M.woodDark, -9.55 + i * 0.84, FY + 2.35, CZ + s * 3.92);
  }
  // tiang depan + balok muka
  for (const pz of [CZ - 3.75, CZ, CZ + 3.75])
    box(bengkel, 0.15, 2.78, 0.15, M.woodDark, -3.78, FY + 1.39, pz);
  box(bengkel, 0.14, 0.18, 7.9, M.woodDark, -3.78, FY + 2.72, CZ);
  for (const pz of [CZ - 3.75, CZ + 3.75])
    tube(bengkel, [-3.78, FY + 2.05, pz], [-4.55, FY + 2.72, pz], 0.04, M.wood);

  // ---- atap seng lebar miring: tinggi belakang, rendah depan ----
  const roofGrp = new THREE.Group(); roofGrp.name = 'atap-seng'; bengkel.add(roofGrp);
  const roofLen = 7.55, roofW = 8.55;
  const roof = box(roofGrp, roofLen, 0.055, roofW, M.zinc, -6.62, 3.42, CZ, 0, -0.125);
  roof.castShadow = true;
  // gelombang seng: rusuk tipis memanjang arah kemiringan (instanced murah)
  const ribGeo = new THREE.BoxGeometry(roofLen, 0.035, 0.045);
  const ribs = new THREE.InstancedMesh(ribGeo, M.zincDark, 42);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 42; i++) {
    dummy.position.set(-6.62, 3.465, CZ - roofW / 2 + 0.12 + i * (roofW - 0.24) / 41);
    dummy.rotation.set(0, 0, -0.125); dummy.updateMatrix();
    ribs.setMatrixAt(i, dummy.matrix);
  }
  ribs.castShadow = ribs.receiveShadow = true; roofGrp.add(ribs);
  // kasau bawah atap + lisplang depan
  for (let i = 0; i < 7; i++)
    box(roofGrp, 6.9, 0.09, 0.09, M.wood, -6.62, 3.3, CZ - 3.6 + i * 1.2, 0, -0.125);
  box(roofGrp, 0.07, 0.24, roofW, M.woodDark, -2.92, 2.94, CZ);
  box(roofGrp, 0.07, 0.2, roofW, M.zincDark, -10.32, 3.86, CZ);

  // ---- papan nama di muka, terbaca dari jalan ----
  const signTex = signTexture('BENGKEL MAS DEDI', 'TAMBAL BAN • SERVIS • OLI', '#1f4a6e', '#ffffff');
  const sign = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.74, 4.2),
    [new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.8,
        emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: night ? 0.34 : 0 }),
     M.woodDark, M.woodDark, M.woodDark, M.woodDark, M.woodDark]);
  sign.position.set(-3.62, 2.58, CZ); sign.castShadow = true;
  sign.name = 'papan-bengkel'; bengkel.add(sign);
  box(bengkel, 0.1, 0.08, 4.35, M.woodDark, -3.62, 2.99, CZ);
  for (const sz of [CZ - 2.2, CZ + 2.2])
    tube(bengkel, [-3.78, FY + 2.72, sz], [-3.62, 2.83, sz], 0.03, M.woodDark);

  // ---- neon putih dingin di bawah atap depan (satu-satunya di kampung) ----
  const neonGrp = new THREE.Group(); neonGrp.name = 'neon-bengkel';
  neonGrp.position.set(-4.7, 2.34, CZ); bengkel.add(neonGrp);
  box(neonGrp, 0.16, 0.07, 3.9, M.steelDark, 0, 0.09, 0);
  const neonMat = new THREE.MeshStandardMaterial({ color: 0xeaf4ff,
    emissive: 0xcfe6ff, emissiveIntensity: night ? 2.6 : 1.0, roughness: 0.3 });
  const neonTube = cyl(neonGrp, 0.032, 0.032, 3.7, neonMat, 0, 0, 0, 10);
  neonTube.rotation.x = Math.PI / 2; neonTube.castShadow = false;
  for (const nz of [-1.6, 0, 1.6])
    tube(neonGrp, [0, 0.05, nz], [-0.55, 0.42, nz], 0.014, M.steelDark);
  const neonLight = new THREE.PointLight(0xd6e9ff, night ? 16 : 6, 13.5, 1.7);
  neonLight.position.set(-5.1, 2.45, CZ); bengkel.add(neonLight);
  // lampu hangat sekunder di belakang (meja kerja)
  const warmGrp = new THREE.Group(); warmGrp.name = 'lampu-bengkel';
  warmGrp.position.set(-8.9, 2.78, CZ - 1.4); bengkel.add(warmGrp);
  tube(warmGrp, [0, 0.3, 0], [0, 0, 0], 0.011, mat(0x2a2a2e, 0.7));
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.17, 16, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x2e4a3a, roughness: 0.55, side: THREE.DoubleSide }));
  shade.position.y = -0.04; shade.castShadow = true; warmGrp.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xffe2b0, emissive: 0xffb45e,
      emissiveIntensity: night ? 4.0 : 2.4 }));
  bulb.position.y = -0.13; warmGrp.add(bulb);
  const warmLight = new THREE.PointLight(0xffb45e, night ? 5.2 : 3.6, 10, 1.85);
  warmLight.position.y = -0.18; warmGrp.add(warmLight);
  const anchor = new THREE.Group(); anchor.name = 'lampu-bengkel-anchor';
  anchor.position.set(-8.9, 2.65, CZ - 1.4); g.add(anchor);
  lamps.push({ g: anchor, light: warmLight, bulb, base: night ? 5.2 : 3.6, swing: warmGrp });

  // ---- meja kerja belakang + alat + kotak perkakas ----
  const bench = new THREE.Group(); bench.name = 'meja-kerja';
  bench.position.set(-9.05, FY, CZ - 1.55); bengkel.add(bench);
  box(bench, 0.85, 0.09, 3.1, M.plank, 0, 0.92, 0);
  for (const [lx, lz] of [[-0.34, -1.42], [0.34, -1.42], [-0.34, 1.42], [0.34, 1.42]])
    box(bench, 0.09, 0.9, 0.09, M.woodDark, lx, 0.45, lz);
  box(bench, 0.75, 0.07, 2.9, M.plank, 0, 0.28, 0);
  box(bench, 0.62, 0.3, 0.85, M.redPaint, 0, 1.12, -0.95); // kotak perkakas
  box(bench, 0.66, 0.07, 0.89, M.steelDark, 0, 1.3, -0.95);
  tube(bench, [-0.16, 1.34, -0.95], [0.16, 1.34, -0.95], 0.02, M.steelDark);
  // kunci pas siluet di atas meja + obeng + tang
  for (let i = 0; i < 4; i++) {
    const wz = -0.25 + i * 0.34;
    tube(bench, [-0.22, 0.985, wz], [0.24, 0.985, wz + 0.1], 0.02, M.chrome);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.018, 7, 14), M.chrome);
    ring.rotation.x = Math.PI / 2; ring.position.set(0.27, 0.985, wz + 0.11);
    bench.add(ring);
  }
  for (let i = 0; i < 3; i++) {
    tube(bench, [-0.2, 0.985, 0.85 + i * 0.2], [0.08, 0.985, 0.9 + i * 0.2], 0.014, M.chrome);
    tube(bench, [0.08, 0.985, 0.9 + i * 0.2], [0.3, 0.985, 0.93 + i * 0.2], 0.028,
      mat([0xb83a2a, 0x2a5a9c, 0xd8a02a][i], 0.6));
  }
  cyl(bench, 0.09, 0.09, 0.24, mat(0x2a4a7a, 0.6), -0.18, 1.09, 1.32, 12); // kaleng oli
  // papan alat gantung di dinding belakang di atas meja
  box(bengkel, 0.06, 1.05, 2.6, M.plank, -9.58, FY + 1.95, CZ - 1.55);
  for (let i = 0; i < 6; i++) {
    const tz = CZ - 2.6 + i * 0.42;
    tube(bengkel, [-9.5, FY + 2.32, tz], [-9.5, FY + 1.82, tz + 0.06], 0.018, M.chrome);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.016, 7, 12), M.chrome);
    ring.rotation.y = Math.PI / 2; ring.position.set(-9.5, FY + 1.78, tz + 0.06);
    bengkel.add(ring);
  }
  // kalender + poster di dinding belakang utara
  const calTex = labelTexture('2026', '#b83a2a');
  const cal = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.68),
    new THREE.MeshStandardMaterial({ map: calTex, roughness: 0.9,
      emissive: 0xffffff, emissiveMap: calTex, emissiveIntensity: night ? 0.14 : 0 }));
  cal.rotation.y = Math.PI / 2; cal.position.set(-9.61, FY + 2.0, CZ + 1.15);
  bengkel.add(cal);
  const posterTex = labelTexture('OLI', '#1f4a6e');
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.74),
    new THREE.MeshStandardMaterial({ map: posterTex, roughness: 0.9,
      emissive: 0xffffff, emissiveMap: posterTex, emissiveIntensity: night ? 0.16 : 0 }));
  poster.rotation.y = Math.PI / 2; poster.position.set(-9.61, FY + 1.95, CZ + 2.15);
  bengkel.add(poster);

  // ---- rak suku cadang dinding belakang utara + botol oli berlabel ----
  const shelf = new THREE.Group(); shelf.name = 'rak-suku-cadang';
  shelf.position.set(-9.25, FY, CZ + 2.55); bengkel.add(shelf);
  for (const sz of [-1.05, 1.05]) box(shelf, 0.5, 2.05, 0.08, M.woodDark, 0, 1.03, sz);
  const oilWords = ['OLI', 'REM', 'RANTAI', 'BUSI'];
  for (let lvl = 0; lvl < 4; lvl++) {
    box(shelf, 0.52, 0.06, 2.25, M.plank, 0, 0.32 + lvl * 0.52, 0);
    for (let i = 0; i < 5; i++) {
      if ((lvl * 5 + i) % 7 === 3) continue; // celah kosong wajar
      const bz = -0.88 + i * 0.44;
      if (lvl === 3) { // dus suku cadang atas
        box(shelf, 0.36, 0.3, 0.38, mat([0xa8895e, 0x8a9a7a, 0xb8a888][i % 3], 0.95),
          0, 0.35 + lvl * 0.52 + 0.15, bz);
      } else {
        const bot = cyl(shelf, 0.085, 0.095, 0.3,
          mat([0x2a4a7a, 0xb83a2a, 0x2e6b46, 0xd8a02a][(lvl + i) % 4], 0.55),
          0, 0.35 + lvl * 0.52 + 0.15, bz, 12);
        cyl(shelf, 0.035, 0.035, 0.07, M.steelDark, 0, 0.35 + lvl * 0.52 + 0.335, bz, 8);
        if (i === 1) { // satu label terbaca per tingkat
          const lt = labelTexture(oilWords[lvl], '#1f4a6e');
          const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.19),
            new THREE.MeshStandardMaterial({ map: lt, roughness: 0.85,
              emissive: 0xffffff, emissiveMap: lt, emissiveIntensity: night ? 0.18 : 0 }));
          lab.rotation.y = Math.PI / 2;
          lab.position.set(0.098, 0.35 + lvl * 0.52 + 0.15, bz); shelf.add(lab);
        }
        bot.castShadow = false;
      }
    }
  }

  // ---- kompresor utara belakang + selang ke area kerja + gauge ----
  const comp = new THREE.Group(); comp.name = 'kompresor';
  comp.position.set(-8.75, FY, CZ + 3.05); bengkel.add(comp);
  const tankC = cyl(comp, 0.34, 0.34, 1.25, M.bluePaint, 0, 0.48, 0, 18);
  tankC.rotation.x = Math.PI / 2;
  for (const cz of [-0.45, 0.45]) {
    box(comp, 0.5, 0.08, 0.12, M.steelDark, 0, 0.12, cz);
    for (const cx of [-0.2, 0.2]) {
      const w = cyl(comp, 0.11, 0.11, 0.06, M.rubber, cx, 0.11, cz, 14);
      w.rotation.z = Math.PI / 2;
    }
  }
  box(comp, 0.42, 0.34, 0.55, M.steelDark, 0, 0.98, -0.18); // motor
  cyl(comp, 0.16, 0.16, 0.3, M.redPaint, 0, 0.95, 0.32, 14); // pompa
  tube(comp, [0.18, 0.85, 0.32], [0.3, 0.62, 0.1], 0.022, M.chrome);
  const gauge = cyl(comp, 0.085, 0.085, 0.045, M.chrome, 0.36, 0.78, 0.28, 16);
  gauge.rotation.z = Math.PI / 2;
  const gaugeFace = cyl(comp, 0.068, 0.068, 0.012, mat(0xf2ead8, 0.5), 0.39, 0.78, 0.28, 16);
  gaugeFace.rotation.z = Math.PI / 2;
  tube(comp, [0.4, 0.78, 0.28], [0.4, 0.83, 0.24], 0.008, mat(0xb83a2a, 0.5));
  // selang angin melingkar di lantai ke arah motor servis
  const hosePts = [[-8.4, FY + 0.55, CZ + 2.8], [-7.7, FY + 0.08, CZ + 2.2],
    [-7.0, FY + 0.05, CZ + 1.2], [-7.5, FY + 0.05, CZ + 0.2],
    [-6.8, FY + 0.05, CZ - 0.7], [-7.2, FY + 0.05, CZ - 1.7]];
  for (let i = 0; i < hosePts.length - 1; i++)
    tube(bengkel, hosePts[i], hosePts[i + 1], 0.026, mat(0xb83a2a, 0.7));

  // ---- ban bekas bertumpuk + ban gantung + tabung gas + ember + sapu ----
  const tireStack = (x, z, n) => {
    for (let i = 0; i < n; i++) {
      const t = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.105, 10, 24), M.rubber);
      t.rotation.x = Math.PI / 2; t.rotation.z = R() * 0.6;
      t.position.set(x + (R() - 0.5) * 0.05, FY + 0.11 + i * 0.2, z + (R() - 0.5) * 0.05);
      t.castShadow = t.receiveShadow = true; prop.add(t);
    }
  };
  tireStack(-4.15, CZ + 3.55, 4);   // sudut utara depan
  tireStack(-9.05, CZ - 3.35, 3);   // sudut selatan belakang
  for (let i = 0; i < 3; i++) {     // ban gantung dinding sisi selatan
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.1, 10, 24), M.rubber);
    t.position.set(-8.75 + i * 0.82, FY + 1.95, CZ - 3.78);
    t.castShadow = true; prop.add(t);
    tube(prop, [t.position.x, FY + 2.62, CZ - 3.86],
      [t.position.x, t.position.y + 0.35, CZ - 3.78], 0.014, M.steelDark);
  }
  const gas = cyl(prop, 0.17, 0.17, 0.58, mat(0x2e7a4a, 0.55), -4.35, FY + 0.29, CZ - 3.45, 16);
  cyl(prop, 0.07, 0.1, 0.12, mat(0x2e7a4a, 0.55), -4.35, FY + 0.64, CZ - 3.45, 12);
  cyl(prop, 0.19, 0.145, 0.32, M.zinc, -5.15, FY + 0.16, CZ - 3.5, 16); // ember
  tube(prop, [-5.34, FY + 0.32, CZ - 3.5], [-5.15, FY + 0.5, CZ - 3.5], 0.011, M.metal);
  tube(prop, [-4.96, FY + 0.32, CZ - 3.5], [-5.15, FY + 0.5, CZ - 3.5], 0.011, M.metal);
  tube(prop, [-3.95, FY + 0.02, CZ + 2.55], [-4.08, FY + 1.28, CZ + 2.62], 0.02, M.bamboo);
  const broomHead = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 10), mat(0xb39a5e, 0.98));
  broomHead.position.set(-3.93, FY + 0.2, CZ + 2.54); broomHead.rotation.z = 0.12;
  broomHead.castShadow = true; prop.add(broomHead);
  // dongkrak + bak oli + kain lap di dekat motor servis
  box(prop, 0.5, 0.16, 0.28, M.redPaint, -6.55, FY + 0.08, CZ - 2.15);
  tube(prop, [-6.75, FY + 0.16, CZ - 2.15], [-6.35, FY + 0.42, CZ - 2.15], 0.028, M.steelDark);
  cyl(prop, 0.3, 0.24, 0.13, M.steelDark, -7.15, FY + 0.065, CZ - 2.95, 18);
  box(prop, 0.42, 0.035, 0.3, mat(0x7a8a9a, 0.98), -6.2, FY + 0.02, CZ - 3.15, 0.4);

  // ---- motor dibongkar di standar (selatan area kerja) ----
  motorcycle(bengkel, -7.55, FY, CZ - 2.85, 0.5, M.redPaint,
    { name: 'motor-servis', onStand: true });
  // tutup bodi dilepas bersandar meja + roda cadangan bersandar dinding
  box(prop, 0.05, 0.42, 0.68, M.redPaint, -8.45, FY + 0.24, CZ - 2.2, 0, 0.28);
  const spare = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.1, 10, 24), M.rubber);
  spare.position.set(-9.35, FY + 0.37, CZ - 3.55); spare.rotation.y = Math.PI / 2;
  spare.rotation.x = 0.18; spare.castShadow = true; prop.add(spare);

  // ---- rumah Mas Dedi seberang jalan (timur, fasad barat x 5,0) ----
  const wallMatD = bumped(plasterTex, { color: 0xd8c8a8, bumpScale: 0.45 });
  box(rumah, 5.2, 0.22, 6.4, M.stone, 7.6, 0.11, CZ);
  box(rumah, 5.2, 2.9, 6.4, wallMatD, 7.6, 1.67, CZ);
  for (const s of [-1, 1]) { // atap pelana bubungan sumbu z
    const slab = box(rumah, 3.55, 0.07, 7.1, M.tile, 7.6 + s * 1.42, 3.72, CZ, 0, s * 0.46);
    slab.castShadow = true;
    const shape = new THREE.Shape();
    shape.moveTo(-2.6, 0); shape.lineTo(2.6, 0); shape.lineTo(0, 1.2); shape.closePath();
    const gab = new THREE.Mesh(new THREE.ExtrudeGeometry(shape,
      { depth: 0.12, bevelEnabled: false }), wallMatD);
    gab.position.set(7.6, 3.12, CZ + s * 3.14 - 0.06);
    gab.castShadow = gab.receiveShadow = true; rumah.add(gab);
  }
  box(rumah, 0.24, 0.09, 7.15, M.woodDark, 7.6, 4.32, CZ);
  // pintu 0,95 x 2,1 + jendela menyala bergorden + jendela redup
  box(rumah, 0.1, 2.24, 1.09, M.woodDark, 4.97, 1.34, CZ - 1.5);
  box(rumah, 0.07, 2.1, 0.95, bumped(plankTex, { color: 0x9a7a52 }), 4.93, 1.27, CZ - 1.5);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), M.metal);
  knob.position.set(4.87, 1.25, CZ - 1.16); rumah.add(knob);
  box(rumah, 0.5, 0.14, 1.2, M.stone, 4.68, 0.07, CZ - 1.5);
  const curtain = curtainTexture();
  for (const [wz, lit] of [[CZ + 1.35, true], [CZ + 2.65, false]]) {
    box(rumah, 0.09, 1.32, 1.02, M.woodDark, 4.97, 1.68, wz);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.2),
      lit ? new THREE.MeshStandardMaterial({ map: curtain, roughness: 0.4,
          emissive: 0xffb45e, emissiveMap: curtain, emissiveIntensity: night ? 0.85 : 0.25 })
        : new THREE.MeshStandardMaterial({ color: 0x1c2a3e, roughness: 0.3,
            emissive: 0x35507a, emissiveIntensity: night ? 0.22 : 0.05 }));
    glass.rotation.y = -Math.PI / 2; glass.position.set(4.915, 1.68, wz);
    rumah.add(glass);
    box(rumah, 0.04, 1.2, 0.05, M.woodDark, 4.9, 1.68, wz);
    box(rumah, 0.04, 0.05, 0.9, M.woodDark, 4.9, 1.68, wz);
  }
  // teras + tiang + kanopi + bangku + pot + lampu teras hangat
  box(rumah, 1.3, 0.14, 4.6, M.stone, 4.35, 0.07, CZ).castShadow = false;
  for (const pz of [CZ - 2.1, CZ + 2.1])
    box(rumah, 0.11, 2.35, 0.11, M.woodDark, 3.85, 1.3, pz);
  box(rumah, 1.55, 0.06, 5.0, M.tile, 4.3, 2.62, CZ, 0, -0.24);
  box(rumah, 0.36, 0.08, 1.5, M.plank, 4.55, 0.48, CZ + 0.9);
  box(rumah, 0.32, 0.42, 0.09, M.woodDark, 4.55, 0.25, CZ + 0.28);
  box(rumah, 0.32, 0.42, 0.09, M.woodDark, 4.55, 0.25, CZ + 1.52);
  for (const pz of [CZ - 2.45, CZ + 2.45]) {
    const pot = pottedPlant(700 + pz * 11, 0.95);
    pot.position.set(4.15, 0.12, pz); rumah.add(pot);
  }
  const dediLamp = new THREE.Group(); dediLamp.name = 'lampu-dedi';
  dediLamp.position.set(4.05, 2.42, CZ - 1.5); rumah.add(dediLamp);
  const dBulb = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xffe2b0, emissive: 0xffb45e,
      emissiveIntensity: night ? 4.0 : 2.4 }));
  dBulb.position.y = -0.1; dediLamp.add(dBulb);
  const dShade = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.16, 16, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x2e4a3a, roughness: 0.55, side: THREE.DoubleSide }));
  dediLamp.add(dShade);
  const dLight = new THREE.PointLight(0xffb45e, night ? 4.6 : 3.2, 10, 1.85);
  dLight.position.y = -0.16; dediLamp.add(dLight);
  const dAnchor = new THREE.Group(); dAnchor.name = 'lampu-bengkel-anchor';
  dAnchor.position.set(4.05, 2.32, CZ - 1.5); g.add(dAnchor);
  lamps.push({ g: dAnchor, light: dLight, bulb: dBulb, base: night ? 4.6 : 3.2, swing: dediLamp });
  // motor Dedi parkir di halaman sendiri + jemuran samping
  motorcycle(rumah, 4.35, 0.14, CZ - 2.95, -0.12, M.bluePaint, { name: 'motor-dedi' });
  tube(rumah, [5.6, 1.55, CZ + 3.55], [8.6, 1.55, CZ + 3.55], 0.012, mat(0xc9b489, 0.95));
  for (let i = 0; i < 4; i++)
    box(rumah, 0.52, 0.68, 0.03, mat([0x3a5a7a, 0xb8c4cc, 0x6e4a3a, 0x4a6e5a][i], 0.95),
      6.05 + i * 0.62, 1.18, CZ + 3.55, (R() - 0.5) * 0.08);
  // setapak batu gerbang -> teras Dedi + gerbang bengkel apron
  for (let i = 0; i < 3; i++)
    box(prop, 0.62, 0.05, 0.5, i % 2 ? M.stone : M.concrete, 3.15 - i * 0.0, 0.025, CZ - 1.5)
      .position.x = 2.95 + i * 0.62;

  // ---- vegetasi + penutup horizon selatan (jalan ke sekolah nanti) ----
  for (const [x, z, s] of [[-4.1, CZ - 4.6, 1.0], [-10.3, CZ + 4.5, 1.05],
      [4.05, CZ + 3.6, 0.9], [-3.95, CZ + 4.7, 0.95]]) {
    const sh = shrub(800 + x * 5 + z, s); sh.position.set(x, 0, z); prop.add(sh);
  }
  for (const pz of [CZ - 4.35, CZ + 4.35]) {
    const pot = pottedPlant(900 + pz * 7, 1.0);
    pot.position.set(-3.55, FY, pz); prop.add(pot);
  }
  for (let i = 0; i < 7; i++) {
    const t = farTree(2100 + i * 23, 6.2 + R() * 2.0);
    t.position.set(-19 + i * 6.2 + (R() - 0.5) * 2, 0, CZ - 20 - R() * 4); t.scale.setScalar(0.82);
    t.rotation.y = R() * Math.PI * 2; prop.add(t);
  }
  // bank kabut selatan di belakang bengkel/ujung jalan
  const fogTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.45, 'rgba(255,255,255,0.4)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();
  const fogBanks = [];
  for (const [x, y, z, sx, sy, o] of [[0, 1.9, CZ - 12.5, 15, 4.2, 0.13],
      [-7, 2.3, CZ - 15, 17, 5, 0.15], [7, 1.7, CZ - 11, 11, 3.4, 0.1]]) {
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: fogTex,
      color: 0x7e97bd, transparent: true, opacity: night ? o : o * 0.6,
      depthWrite: false, fog: false }));
    spr.position.set(x, y, z); spr.scale.set(sx, sy, 1);
    spr.userData = { x0: x, z0: z, o0: spr.material.opacity };
    prop.add(spr); fogBanks.push(spr);
  }

  // Semua gerak fungsi nomor frame: neon berkedip sangat halus (bukan
  // strobo), lampu gantung berayun mikro, kabut drift.
  function update(t) {
    const flick = 0.94 + 0.06 * Math.sin(t * 23.0) * Math.sin(t * 3.7 + 1.3);
    neonMat.emissiveIntensity = (night ? 2.6 : 1.0) * flick;
    neonLight.intensity = (night ? 16 : 6) * (0.92 + 0.08 * flick);
    lamps.forEach((l, i) => {
      l.swing.rotation.x = 0.024 * Math.sin(t * 1.2 + i * 2.1);
      l.swing.rotation.z = 0.018 * Math.sin(t * 1.0 + i * 1.5);
    });
    fogBanks.forEach((spr, i) => {
      spr.position.x = spr.userData.x0 + Math.sin(t * 0.1 + i * 1.9) * 0.6;
      spr.material.opacity = spr.userData.o0 * (0.85 + 0.15 * Math.sin(t * 0.21 + i * 2.2));
    });
  }
  update(0);
  return { group: g, lamps, update };
}
