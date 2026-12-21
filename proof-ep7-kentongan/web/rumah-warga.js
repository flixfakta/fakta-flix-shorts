// Rumah warga Desa Kemang v5 RESMI — diekstrak persis dari scene utama
// tes-roamwright-desa-kemang/web/main.js (houseKit Roamwright gaya
// kampung + material plester/genteng + spec rumah segaris) dan
// set-detail.js dressHouse (kanopi teras, pelat, bangku, pot, batu).
// Bukan gambar sederhana: parameter sama dengan rumah Galih/Hendra/
// tetangga di denah (w 6,4 d 5,2 h 2,9 rise 1,5 pintu 1,0x2,1).
// Atribusi Roamwright (MIT): Enes TAYLAN.
import * as THREE from 'three';
import { createHouseKit } from 'roamwright/geometry/house-kit.js';
import { createHouseKitMaterials, createHouseKitMeshes } from 'roamwright/rendering/house-kit-meshes.js';
import { createNoise } from 'roamwright/math/noise.js';
import { createUnitShapes } from 'roamwright/geometry/primitives.js';
import { plasterTexture, tileTexture, bambooTexture } from './textures.js';
import { shrub, pottedPlant } from './vegetation.js';

const seed = 17;
const noise = createNoise(seed);
const shapes = createUnitShapes(noise.fbm);
const styles = {
  kampung: { material: 'wall', storey: 2.9, timber: 0, jetty: 0, shutters: 0.35,
    shops: 0, balconies: 0, windowW: 0.9, windowH: 1.2,
    frame: 0x5a4230, door: 0x4a3423, trim: 0xe8dcc4 },
};
const houseKit = createHouseKit({ shapes, styles });
const materials = createHouseKitMaterials({ roughness: 0.92 });
materials.glass = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25,
  emissive: 0xcc7722, emissiveIntensity: 1.0 });
{
  const plaster = plasterTexture(43);
  materials.wall.map = plaster;
  materials.wall.bumpMap = plaster.userData.bump; materials.wall.bumpScale = 0.45;
  materials.wall.color.set(0xcabfa8);
  const roofBump = tileTexture(11).userData.bump;
  materials.roof.bumpMap = roofBump; materials.roof.bumpScale = 0.9;
  materials.wood.bumpMap = bambooTexture(47).userData.bump; materials.wood.bumpScale = 0.35;
}
const { kitMeshes } = createHouseKitMeshes({ materials });
const linear = hex => new THREE.Color(hex).toArray();
const mat = (c, r = 0.92) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
function box(g, w, h, d, m, x, y, z) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b); return b;
}

// Satu rumah warga resmi di koordinat denah: sisi timur x=7,6 rot -90
// (menghadap -x ke jalan), sisi barat x=-7,6 rot +90. spec identik
// main.js resmi; i = indeks rumah di denah (seed variasi sama).
export function buildRumahWarga({ x, z, rot, wall, roof, i, lampOn = true }) {
  const g = new THREE.Group(); g.name = 'rumah-warga-' + i;
  const spec = { x, y: 0, z, w: 6.4, d: 5.2, h: 2.9, n: 1, rot, rise: 1.5,
    form: 'gable', style: 'kampung', col: linear(wall), rc: linear(roof),
    brick: linear(0xa37658), party: [0, 0, 0], seed: seed * 31 + i,
    streetLit: true, shop: false, door: { w: 1.0, h: 2.1 } };
  kitMeshes(houseKit.housesFromSpecs([spec]).kits, g);

  // dandanan teras resmi (set-detail dressHouse): fasad x=side*5,0
  const side = Math.sign(x), fx = side * 5.0, dir = -side, zc = z;
  const wood = mat(0x7a5a38, 0.9), woodDark = mat(0x4e3822, 0.92);
  const awnTex = tileTexture(11).clone();
  awnTex.repeat.set(2, 1.2); awnTex.needsUpdate = true;
  const awn = box(g, 1.15, 0.06, 2.5, new THREE.MeshStandardMaterial({
    map: awnTex, roughness: 0.92, emissive: 0x9a6a44,
    emissiveMap: awnTex, emissiveIntensity: 0.05 }), fx + dir * 0.52, 2.52, zc);
  awn.rotation.z = side * 0.32;
  for (const dz of [-1.12, 1.12])
    box(g, 0.08, 2.32, 0.08, woodDark, fx + dir * 1.02, 1.16, zc + dz);
  box(g, 1.1, 0.1, 2.6, mat(0x9b9182, 0.96), fx + dir * 0.52, 0.05, zc);
  box(g, 0.34, 0.06, 1.25, wood, fx + dir * 0.62, 0.44, zc + 0.95);
  for (const dz of [0.45, 1.45]) box(g, 0.3, 0.42, 0.07, woodDark, fx + dir * 0.62, 0.21, zc + dz);
  for (const dz of [-1.35, 1.5]) {
    const pot = pottedPlant(700 + i * 13 + dz * 10, 0.95);
    pot.position.set(fx + dir * 0.85, 0, zc + dz); g.add(pot);
  }
  for (let k = 0; k < 3; k++)
    box(g, 0.52, 0.035, 0.62, mat(0xb0a28a, 0.95), side * (3.72 + k * 0.42), 0.018, zc);
  const sh = shrub(720 + i * 17, 0.95);
  sh.position.set(fx + dir * 0.9, 0, zc - 2.1); g.add(sh);

  // lampu teras resmi: bohlam + kap di x=side*4,12 y2,45 + PointLight
  if (lampOn) {
    const lg = new THREE.Group(); lg.position.set(side * 4.12, 2.45, zc);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffb45e, emissiveIntensity: 3.4 }));
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.14, 12), mat(0x3a3f46, 0.6));
    cap.position.y = 0.13;
    const light = new THREE.PointLight(0xffb45e, 3.2, 9.5, 1.8);
    lg.add(bulb, cap, light); g.add(lg);
  }
  return g;
}

// Pagar bambu resmi sejajar jalan (main.js fence): x=+-3,4, gerbang
// selebar 1,6 di z yang disebut.
export function buildPagarWarga(x, z0, z1, gates) {
  const g = new THREE.Group();
  const bambooTex = bambooTexture(47);
  const wood = new THREE.MeshStandardMaterial({ map: bambooTex,
    bumpMap: bambooTex.userData.bump, bumpScale: 0.4, color: 0xcbb894, roughness: 0.9 });
  const inGate = z => gates.some(gt => Math.abs(z - gt) < 0.8);
  for (let z = z0; z <= z1; z += 0.9) {
    if (inGate(z)) continue;
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.95, 0.09), wood);
    p.position.set(x, 0.475, z); p.castShadow = true; g.add(p);
  }
  const cuts = [z0, ...gates.flatMap(gt => [gt - 0.8, gt + 0.8]), z1];
  for (const y of [0.35, 0.8]) for (let k = 0; k < cuts.length; k += 2) {
    const a = cuts[k], b = cuts[k + 1];
    if (b - a < 0.2) continue;
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, b - a), wood);
    r.position.set(x, y, (a + b) / 2); r.castShadow = true; g.add(r);
  }
  for (const gt of gates) for (const dz of [-0.85, 0.85]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.13, 1.18, 0.13), mat(0x6e5133));
    p.position.set(x, 0.59, gt + dz); p.castShadow = true; g.add(p);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.12, 4), mat(0x8a4a30));
    cap.position.set(x, 1.24, gt + dz); cap.rotation.y = Math.PI / 4; g.add(cap);
  }
  return g;
}
