// Tes Roamwright untuk Desa Kemang — still saja, bukan video.
// Skala meter sungguhan: tokoh v3 1,75 m, pintu Roamwright 2,1 m,
// dinding rumah 1 lantai 2,9 m, kenaikan atap 1,5 m, jendela 0,9x1,2 m.
// Semua grup (rumah, prop, pagar, pintu warung, lampu, tokoh) terpisah
// dan digerakkan dari nomor frame saja (seek deterministik, tanpa jam).
import * as THREE from 'three';
import { createDaylightSky } from 'roamwright/rendering/daylight-sky.js';
import { createHouseKit } from 'roamwright/geometry/house-kit.js';
import { createHouseKitMaterials, createHouseKitMeshes } from 'roamwright/rendering/house-kit-meshes.js';
import { createNoise } from 'roamwright/math/noise.js';
import { createRenderContext } from 'roamwright/rendering/context.js';
import { createUnitShapes } from 'roamwright/geometry/primitives.js';
import { mulberry32, createHash } from 'roamwright/math/random.js';
import { createProps } from 'roamwright/geometry/props.js';
import { broadleafTree, acaciaTree, palmTree, shrub } from './vegetation.js';
import { drawChar4, CHAR4_CANVAS } from './char4.js';
import { buildWarung } from './warung.js';
import { buildSetDetail } from './set-detail.js';
import { buildPosRonda } from './pos-ronda.js';
import { buildMusala } from './musala.js';
import { buildJembatan } from './jembatan.js';
import { buildSumur, WELL } from './sumur.js';
import { buildBengkel, BENGKEL } from './bengkel.js';
import { buildSekolah, SEKOLAH } from './sekolah.js';
import { buildSawah, SAWAH } from './sawah.js';
import { buildKeramba, KERAMBA } from './keramba.js';
import { buildPemakaman, PEMAKAMAN } from './pemakaman.js';
import { buildInterior, INTERIOR } from './interior.js';
import { createProof, PROOF_FRAMES } from './proof-anim.js';
import { createLegProof, LEGPROOF_FRAMES } from './leg-proof.js';
import { createEpisode2 } from './episode2-foto.js';
import { createEpisode2Anim, EP2_FRAMES } from './episode2-anim.js';
import { createEpisode6Stills } from './episode6-stills.js';
import { createEpisode6Anim, EP6_FRAMES } from './episode6-anim.js';
import { createEpisode8Stills } from './episode8-stills.js';
import { createEpisode8Anim } from './episode8-anim.js';
import { EP8_FRAMES } from './timing-ep8.js';
import { roadTexture, yardTexture, plasterTexture, bambooTexture, tileTexture } from './textures.js';
import { applyPolish } from './polish.js';

// Varian malam: buka index.html?malam — grading malam di atas set yang sama,
// versi siang/subuh (tanpa parameter) tidak berubah sama sekali.
// Varian waktu (arah bos 17 Des malam): horor hangat tidak harus malam
// terus — kejadian malam, pagi warga membahas, senja penyelesaian hangat.
// ?malam = malam (utama), ?pagi = pagi lembut, ?senja = golden hour;
// tanpa parameter = siang/subuh lama tidak berubah. Pagi/senja memakai
// set+dressing+lampu malam yang sama (NIGHT=true) dengan langit, matahari,
// fog, intensitas lampu, dan grading berbeda — set yang sama, waktu beda.
const _params = new URLSearchParams(location.search);
const WAKTU = _params.has('pagi') ? 'pagi' : _params.has('sore') ? 'sore' : _params.has('senja') ? 'senja'
  : _params.has('malam') ? 'malam' : 'siang';
const NIGHT = WAKTU !== 'siang';
// Profil load per tahap (hanya ?profil): untuk optimasi load v4.
const PROFIL = new URLSearchParams(location.search).has('profil');
const _t0 = performance.now(); const _marks = [];
const mark = n => { if (PROFIL) _marks.push([n, Math.round(performance.now() - _t0)]); };
mark('import');
const canvas = document.getElementById('c');
const { renderer, camera, scene, worldGroup } = createRenderContext(canvas, { fov: 42 });
renderer.setSize(1080, 1920, false);
camera.aspect = 1080 / 1920; camera.updateProjectionMatrix();

const seed = 17, random = mulberry32(seed), noise = createNoise(seed);
const hash = createHash(seed), shapes = createUnitShapes(noise.fbm);

// Gaya kampung: tanpa timber/jetty/balkon Eropa, jendela skala manusia.
const styles = {
  kampung: { material: 'wall', storey: 2.9, timber: 0, jetty: 0, shutters: 0.35,
    shops: 0, balconies: 0, windowW: 0.9, windowH: 1.2,
    frame: 0x5a4230, door: 0x4a3423, trim: 0xe8dcc4 },
};
const houseKit = createHouseKit({ shapes, styles });
const materials = createHouseKitMaterials({ roughness: 0.92 });
materials.glass = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, emissive: 0xcc7722, emissiveIntensity: NIGHT ? 1.15 : 0.55 });
// V3: dinding rumah kit bertekstur plester (mengalikan warna vertex),
// atap kit dapat bump genteng — permukaan tidak lagi warna polos.
{
  const plaster = plasterTexture(43);
  materials.wall.map = plaster;
  materials.wall.bumpMap = plaster.userData.bump; materials.wall.bumpScale = 0.45;
  // V5: dinding tetangga jangan terang rata — tint penurun di atas warna
  // vertex + plester; variasi per rumah di bawah (materialOf per rumah).
  if (NIGHT) materials.wall.color.set(0xb2a894);
  const roofBump = tileTexture(11).userData.bump;
  materials.roof.bumpMap = roofBump; materials.roof.bumpScale = 0.9;
  materials.wood.bumpMap = bambooTexture(47).userData.bump; materials.wood.bumpScale = 0.35;
}
const { kitMeshes, kitStatic } = createHouseKitMeshes({ materials });
mark('material+tekstur-awal');

// ---- tanah: jalan tanah bersih koridor utara-selatan (sumbu z), rumput ----
const mat = (c, r = 0.95) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
function plane(w, d, c, x, z, y = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat(c));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true;
  worldGroup.add(m); return m;
}
function planeTex(w, d, tex, x, z, y = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d),
    new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex.userData.bump,
      bumpScale: 0.55, roughness: 0.97 }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true;
  worldGroup.add(m); return m;
}
planeTex(90, 120, yardTexture(31), 0, 0, -0.02); // halaman rumput/tanah bertekstur
planeTex(4.6, 120, roadTexture(23), 0, 0, 0);    // jalan tanah: bekas roda, kerikil
plane(0.5, 120, 0x7d6c4f, -2.55, 0, 0.005);       // bahu jalan
plane(0.5, 120, 0x7d6c4f, 2.55, 0, 0.005);
mark('tanah');

// ---- rumah segaris dua sisi jalan, menghadap jalan, setback sama ----
// Depan rumah Roamwright menghadap +z pada rot 0; sisi timur rot -90°
// (menghadap -x ke jalan), sisi barat rot +90° (menghadap +x).
const linear = hex => new THREE.Color(hex).toArray();
const houses = [
  // x, z, rot, form, dinding, atap, shop
  [7.6, -9.5, -Math.PI / 2, 'gable',   0xf0e2c4, 0x9c4a32, false], // rumah Galih
  [7.6, -1.5, -Math.PI / 2, 'gable', 0xf6ecd2, 0x7a4a34, true],  // warung Bu Sari
  [7.6,  6.5, -Math.PI / 2, 'gable',   0xdfe6da, 0x8a4430, false],
  [7.6, 14.5, -Math.PI / 2, 'gable', 0xe9d8e8, 0x6e4a3a, false],
  [-7.6, -5.5, Math.PI / 2, 'gable', 0xd8e2ea, 0x707880, false], // rumah Hendra (seng)
  [-7.6,  2.5, Math.PI / 2, 'gable',   0xf2e4bc, 0x9c4a32, false],
  [-7.6, 10.5, Math.PI / 2, 'gable', 0xe6dcc8, 0x7a4a34, false],
  [7.6, 22.5, -Math.PI / 2, 'gable', 0xe2d4b8, 0x8a4430, false],
  [-7.6, 18.5, Math.PI / 2, 'gable', 0xdce4d2, 0x6e4a3a, false],
  [-7.6, -13.5, Math.PI / 2, 'gable', 0xf0e0cc, 0x9c4a32, false],
];
const houseGroups = [];
// V5: variasi per rumah malam — tint dinding beda-beda (tidak seragam terang)
// dan cahaya jendela bervariasi: ada yang redup, satu biru TV (rumah timur
// z=6,5, tetangga warung di medium). materialOf kitMeshes per rumah.
const wallTints = [0xa89e8e, 0x948a7a, 0x8d8576, 0x9c9280, 0x828a7e, 0xa19682, 0x948c7e];
const glassVariants = [0.8, 1.15, 0.62, 0.95, 0.5, 1.0, 0.72].map(k =>
  new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25,
    emissive: 0xcc7722, emissiveIntensity: k }));
const tvGlass = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2,
  emissive: 0x6f9fd8, emissiveIntensity: 0.85 }); // cahaya TV biru
houses.forEach(([x, z, rot, form, wall, roof, shop], i) => {
  if (i === 1) return; // warung Bu Sari: bangunan custom detail (warung.js)
  const spec = { x, y: 0, z, w: 6.4, d: 5.2, h: 2.9, n: 1, rot, rise: 1.5,
    form, style: 'kampung', col: linear(wall), rc: linear(roof),
    brick: linear(0xa37658), party: [0, 0, 0], seed: seed * 31 + i,
    streetLit: true, shop: false, door: { w: 1.0, h: 2.1 } };
  const g = new THREE.Group(); g.name = 'rumah-' + i;
  if (NIGHT) {
    const wallMat = materials.wall.clone();
    wallMat.color.set(wallTints[i % wallTints.length]);
    const glassMat = i === 2 ? tvGlass : glassVariants[i % glassVariants.length];
    kitMeshes(houseKit.housesFromSpecs([spec]).kits, g,
      k => k === 'wall' ? wallMat : k === 'glass' ? glassMat : materials[k]);
  } else {
    kitMeshes(houseKit.housesFromSpecs([spec]).kits, g);
  }
  worldGroup.add(g); houseGroups.push(g);
});

// ---- pagar rendah sejajar jalan + gerbang (grup sendiri, bisa digeser) ----
function fence(x, z0, z1, gates) {
  const g = new THREE.Group();
  const bambooTex = bambooTexture(47);
  const wood = new THREE.MeshStandardMaterial({ map: bambooTex,
    bumpMap: bambooTex.userData.bump, bumpScale: 0.4, color: 0xcbb894, roughness: 0.9 });
  const gateList = (Array.isArray(gates) ? gates : [gates])
    .map(gt => typeof gt === 'number' ? { z: gt, hw: 0.8 } : gt);
  const inGate = z => gateList.some(gt => Math.abs(z - gt.z) < gt.hw);
  for (let z = z0; z <= z1; z += 0.9) {
    if (inGate(z)) continue;
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.95, 0.09), wood);
    p.position.set(x, 0.475, z); p.castShadow = true; g.add(p);
  }
  // rel pagar dipotong di tiap gerbang
  const cuts = [z0, ...gateList.flatMap(gt => [gt.z - gt.hw, gt.z + gt.hw]), z1];
  for (const y of [0.35, 0.8]) {
    for (let i = 0; i < cuts.length; i += 2) {
      const a = cuts[i], b = cuts[i + 1];
      if (b - a < 0.2) continue;
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, b - a), wood);
      r.position.set(x, y, (a + b) / 2); r.castShadow = true; g.add(r);
    }
  }
  for (const gt of gateList) for (const dz of [-gt.hw - 0.05, gt.hw + 0.05]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.13, 1.18, 0.13), mat(0x6e5133));
    p.position.set(x, 0.59, gt.z + dz); p.castShadow = true; g.add(p);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.12, 4), mat(0x8a4a30));
    cap.position.set(x, 1.24, gt.z + dz); cap.rotation.y = Math.PI / 4; g.add(cap);
  }
  worldGroup.add(g); return g;
}
mark('rumah');
const fenceE = fence(3.4, -33.5, 27, [-21.5, -9.5, -1.5, 6.5, 14.5, { z: 18.5, hw: 2.35 }, 22.5, 25.6]); // bukaan lebar pos ronda besar + gerbang rumah Mas Dedi selatan
const fenceW = fence(-3.4, -33.5, 27, [{ z: -29.5, hw: 1.75 }, { z: -21.5, hw: 3.15 }, -13.5, -5.5, { z: -1.5, hw: 1.05 }, 2.5, 10.5, 18.5]); // mulut gang selatan sekolah + gerbang gang barat + bukaan lebar muka bengkel
// jalan setapak batu gerbang warung -> teras
for (let i = 0; i < 4; i++) plane(0.7, 0.55, 0xb8ab90, 4.0 + i * 0.85, -1.5, 0.01);

// ---- warung Bu Sari custom detail (warung.js) + detail set (set-detail.js) ----
mark('pagar');
const warung = buildWarung(NIGHT);
worldGroup.add(warung.group);
const doorPivot = warung.doorPivot;
mark('warung');
const setDetail = buildSetDetail(NIGHT);
worldGroup.add(setDetail.group);
mark('detail-set-awal');
// Tahap 1 set v5: pos ronda detail penuh (pos-ronda.js), posisi denah
// tepi timur jalan di mulut gang jembatan, utara warung.
const posRonda = buildPosRonda(NIGHT);
worldGroup.add(posRonda.group);
// Tahap 2 set v5: musala + rumah Pak Wiryo (musala.js), timur laut pos
// ronda di gang jembatan, menghadap barat ke gang.
const musala = buildMusala(NIGHT);
worldGroup.add(musala.group);
// Tahap 3 set v5: jembatan kecil + sungai (jembatan.js), timur kampung
// menyeberang dari gang musala ke landing seberang (sawah/keramba nanti).
const jembatan = buildJembatan(NIGHT);
worldGroup.add(jembatan.group);
// Tahap 4 set v5: gang barat + sumur tua (sumur.js), ujung barat kampung
// seberang warung; rumah Bu Painem penanda gang, setapak ke kebun/
// pemakaman barat laut disiapkan.
const sumur = buildSumur(NIGHT);
worldGroup.add(sumur.group);
// Tahap 5 set v5: bengkel Mas Dedi ujung selatan barat + rumahnya
// seberang jalan timur (bengkel.js); neon putih dingin satu-satunya.
const bengkel = buildBengkel(NIGHT);
worldGroup.add(bengkel.group);
// Tahap 6 set v5: sekolah SDN DESA KEMANG ujung gang selatan barat +
// rumah Bu Tini sisi selatan gang (sekolah.js).
const sekolah = buildSekolah(NIGHT);
worldGroup.add(sekolah.group);
// Tahap 7 set v5: sawah + saung + rumah Pak Karto seberang sungai
// timur laut (sawah.js); setapak selatan ke keramba disiapkan.
const sawah = buildSawah(NIGHT);
worldGroup.add(sawah.group);
// Tahap 8 set v5: keramba Pak Darma danau tenggara seberang sungai
// (keramba.js) lewat setapak selatan tepi sungai tahap 7.
const keramba = buildKeramba(NIGHT);
worldGroup.add(keramba.group);
// Tahap 9 set v5: kebun + pemakaman barat laut belakang sumur tua
// (pemakaman.js) lewat setapak barat laut plaza sumur tahap 4.
const pemakaman = buildPemakaman(NIGHT);
worldGroup.add(pemakaman.group);
// Tahap 10 set v5: interior rumah Galih + Hendra (interior.js) di dalam
// footprint kit yang ada. Dibangun MALAS saat view interior pertama dan
// hanya tampil di view interior; eksterior kit + dressing teras rumah
// itu disembunyikan khusus view interior (cutaway panggung), supaya
// still/hash view lain tidak berubah sama sekali.
const interiors = {};
function ensureInterior(kind) {
  if (!interiors[kind]) {
    interiors[kind] = buildInterior(kind, NIGHT);
    worldGroup.add(interiors[kind].group);
  }
  return interiors[kind];
}
const houseByName = n => houseGroups.find(h => h.name === n);
function dressGroupAt(zc, side) {
  let found = null;
  setDetail.group.children.forEach(ch => {
    if (ch.name !== 'dandan-rumah' || found) return;
    const c = new THREE.Box3().setFromObject(ch).getCenter(new THREE.Vector3());
    if (Math.abs(c.z - zc) < 1.6 && Math.sign(c.x) === side) found = ch;
  });
  return found;
}
const galihDress = dressGroupAt(-9.5, 1), hendraDress = dressGroupAt(-5.5, -1);
// Vegetasi/prop halaman depan rumah (pisang, pepaya, jemuran, semak)
// menutup cutaway dari jalan: disembunyikan khusus view interior
// rumah itu (konvensi panggung), view lain utuh.
function yardOccluders(x0, x1, z0, z1) {
  const out = [];
  const cand = [...setDetail.group.children, ...trees,
    propGroups.cart, propGroups.well];
  for (const ch of cand) {
    const bb = new THREE.Box3().setFromObject(ch);
    const c = bb.getCenter(new THREE.Vector3());
    const size = bb.getSize(new THREE.Vector3());
    if (size.x < 4 && size.z < 4 && c.x > x0 && c.x < x1 && c.z > z0 && c.z < z1)
      out.push(ch);
  }
  return out;
}
let galihOccluders = null, hendraOccluders = null;
function applyInteriorVisibility(kind) {
  for (const k of ['galih', 'hendra'])
    if (interiors[k]) interiors[k].group.visible = k === kind;
  houseByName('rumah-0').visible = kind !== 'galih';
  houseByName('rumah-4').visible = kind !== 'hendra';
  if (galihDress) galihDress.visible = kind !== 'galih';
  if (hendraDress) hendraDress.visible = kind !== 'hendra';
  if (!galihOccluders) {
    galihOccluders = yardOccluders(3.2, 5.4, -13, -6);
    hendraOccluders = yardOccluders(-5.4, -3.2, -9, -2);
  }
  galihOccluders.forEach(o => { o.visible = kind !== 'galih'; });
  hendraOccluders.forEach(o => { o.visible = kind !== 'hendra'; });
  mango.visible = kind !== 'galih'; // kanopi mangga menutup cutaway Galih
  lamps.forEach(l => {
    const p = l.g.position;
    if (Math.abs(p.z + 9.5) < 0.1 && p.x > 3) l.g.visible = kind !== 'galih';
    if (Math.abs(p.z + 5.5) < 0.1 && p.x < -3) l.g.visible = kind !== 'hendra';
  });
  if (moths) moths.visible = false; // tanpa partikel titik (aturan bos)
}

// ---- lampu teras hangat (grup + PointLight, intensitas per frame) ----
const lamps = [];
const poolTex = (() => { // gradien radial untuk pool cahaya palsu + bayangan tokoh
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.42)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();
function lamp(x, y, z, real = true) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffb45e, emissiveIntensity: NIGHT ? 3.4 : 2.4 }));
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.14, 12), mat(0x3a3f46, 0.6));
  cap.position.y = 0.13; g.add(bulb, cap);
  let light;
  if (real) {
    light = new THREE.PointLight(0xffb45e, NIGHT ? 8.4 : 10, 9.5, 1.8); g.add(light);
  } else {
    // Lampu jauh: pool hangat di tanah + glow di dinding fasad, kedipnya
    // mengikuti antarmuka intensitas lampu sungguhan.
    const poolMat = new THREE.MeshBasicMaterial({ map: poolTex, color: 0xffa050,
      transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending,
      depthWrite: false, fog: false });
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 6.8), poolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(-Math.sign(x) * 0.7, -y + 0.025, 0); pool.renderOrder = 1;
    g.add(pool);
    const wallMat = poolMat.clone(); wallMat.opacity = 0.24;
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 2.5), wallMat);
    wall.position.set(Math.sign(x) * 0.84, -0.25, 0);
    wall.rotation.y = -Math.sign(x) * Math.PI / 2; wall.renderOrder = 1;
    g.add(wall);
    light = { _v: 14, set intensity(v) { this._v = v;
        poolMat.opacity = 0.2 * v / 14; wallMat.opacity = 0.24 * v / 14; },
      get intensity() { return this._v; } };
  }
  worldGroup.add(g); lamps.push({ g, light, bulb, base: real ? (NIGHT ? 8.4 : 10) : 14 }); return g;
}
lamp(-4.8, 2.45, -5.5); lamp(4.8, 2.45, -9.5); // Hendra + Galih; warung punya lampu sendiri
if (NIGHT) { // lampu teras tiap rumah: dekat = PointLight, jauh = pool palsu
  lamp(4.8, 2.45, 6.5); lamp(-4.8, 2.45, 2.5);
  lamp(4.8, 2.45, 14.5, false); lamp(-4.8, 2.45, 10.5, false);
  lamp(4.8, 2.45, 22.5, false); lamp(-4.8, 2.45, 18.5, false);
  // Lampu digeser menjauhi dinding (4,8 -> 4,35): di 0,2 m dari dinding
  // hotspot-nya membakar dinding putih di sekitar bohlam.
  lamps.forEach(l => { l.g.position.x = Math.sign(l.g.position.x) * 4.12; });
}
lamps.push(...warung.lamps, ...setDetail.lamps, ...posRonda.lamps, ...musala.lamps, ...jembatan.lamps, ...sumur.lamps, ...bengkel.lamps, ...sekolah.lamps, ...sawah.lamps, ...keramba.lamps, ...pemakaman.lamps);
// Skala lampu per waktu: pagi lampu mati/nyaris, senja mulai menyala,
// malam penuh (base lama). Halo sprite diskala sesudah dibuat di bawah.
const LAMP_SCALE = WAKTU === 'pagi' ? 0.10 : WAKTU === 'sore' ? 0.30 : WAKTU === 'senja' ? 0.55 : 1;
if (LAMP_SCALE !== 1) {
  for (const l of lamps) { l.base *= LAMP_SCALE; l.light.intensity = l.base;
    if (l.bulb) l.bulb.material.emissiveIntensity = WAKTU === 'pagi' ? 0.25 : 1.9; }
  materials.glass.emissiveIntensity = WAKTU === 'pagi' ? 0.08 : WAKTU === 'sore' ? 0.35 : 0.75;
}
mark('detail-set');
// Halo atmosfer di tiap bohlam: sprite radial aditif lembut, menyatu kabut.
{
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,196,120,0.85)');
  grad.addColorStop(0.35, 'rgba(255,170,90,0.32)');
  grad.addColorStop(1, 'rgba(255,160,80,0)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 128, 128);
  const glowTex = new THREE.CanvasTexture(c);
  for (const l of lamps) {
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex,
      transparent: true, opacity: (NIGHT ? 0.42 : 0.28) * (WAKTU === 'pagi' ? 0.15 : WAKTU === 'senja' ? 0.7 : 1),
      blending: THREE.AdditiveBlending, depthWrite: false }));
    spr.scale.setScalar(l.g.name.includes('jembatan') || l.g.name.includes('sumur') || l.g.name.includes('bengkel') || l.g.name.includes('sekolah') || l.g.name.includes('sawah') || l.g.name.includes('keramba') || l.g.name.includes('pemakaman') ? 0.85 : 1.5);
    spr.position.y = -0.04;
    const wide = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex,
      transparent: true, opacity: (NIGHT ? 0.13 : 0.07) * (WAKTU === 'pagi' ? 0.15 : WAKTU === 'senja' ? 0.7 : 1),
      blending: THREE.AdditiveBlending, depthWrite: false }));
    wide.scale.setScalar(l.g.name.includes('jembatan') || l.g.name.includes('sumur') || l.g.name.includes('bengkel') || l.g.name.includes('sekolah') || l.g.name.includes('sawah') || l.g.name.includes('keramba') || l.g.name.includes('pemakaman') ? 1.9 : 3.6);
    wide.position.y = -0.04;
    l.g.add(spr, wide);
  }
}

// Ngengat/debu halus mengitari bohlam (malam): titik kecil hangat, posisi
// fungsi nomor frame saja (deterministik). Di still terbaca bintik hidup
// di sekitar lampu, bukan bintang/salju.
let moths = null;
if (NIGHT) {
  const per = 7, n = lamps.length * per;
  const pos = new Float32Array(n * 3);
  const seeds = [];
  let ms = 12345; const mrnd = () => ((ms = (ms * 1664525 + 1013904223) >>> 0) / 4294967296);
  lamps.forEach(l => {
    for (let i = 0; i < per; i++)
      seeds.push({ c: l.g.getWorldPosition(new THREE.Vector3()), r: 0.14 + mrnd() * 0.34,
        sp: 1.6 + mrnd() * 2.6, ph: mrnd() * Math.PI * 2, yo: (mrnd() - 0.5) * 0.3 });
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  moths = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffd9a8,
    size: 0.032, sizeAttenuation: true, transparent: true, opacity: 0.75,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  moths.name = 'ngengat-lampu'; moths.frustumCulled = false;
  moths.userData = { seeds, pos };
  worldGroup.add(moths);
}

// ---- prop Roamwright, tiap prop grup sendiri (bisa digeser/diputar) ----
const props = createProps({ houseKit, shapes, vnoise: noise.vnoise, hash, horse: () => {} });
const propGroups = {};
function addProp(name, x, z, yaw, build) {
  const kit = houseKit.kitNew();
  houseKit.kitAt(kit, 0, 0, 0, 0, false, build, mulberry32(seed + name.length));
  const g = new THREE.Group(); g.name = name; g.position.set(x, 0, z); g.rotation.y = yaw;
  kitStatic(kit, g); worldGroup.add(g); propGroups[name] = g; return g;
}
// Lapak payung + krat lama dibuang: warung custom sudah punya etalase sendiri.
mark('lampu');
addProp('cart', -4.1, 0.6, 0.5, props.propCart);
addProp('well', -4.4, -9.2, 0.2, props.propWell);

// ---- pohon, palem, semak custom berlapis (vegetation.js) ----
const trees = []; // registry untuk goyang daun halus di proof animasi
function plant(tree, x, z, scale, name) {
  tree.position.set(x, -0.05, z); tree.scale.setScalar(scale);
  if (name) tree.name = name;
  worldGroup.add(tree); trees.push(tree); return tree;
}
const mango = plant(broadleafTree(11, 5.9), 5.2, -7.6, 0.85, 'pohon-mangga');
plant(broadleafTree(23, 5.6), -5.4, 5.6, 0.82);
plant(acaciaTree(31, 6.4), -5.6, -12.5, 0.75);
plant(broadleafTree(41, 5.8), 5.6, 10.8, 0.88);
plant(broadleafTree(53, 6.1), -6.0, 15.5, 0.95);
plant(acaciaTree(67, 6.6), 10.85, 26.9, 0.78); // utara musala, bukan koridor gang/kamera
plant(broadleafTree(71, 6.4), -5.5, 27, 1.05);
plant(broadleafTree(83, 6.6), 5.8, 29, 1.1);
plant(acaciaTree(97, 7.0), 0.5, 34, 1.1);
plant(broadleafTree(103, 6.8), -4.6, 31.5, 1.15);
plant(broadleafTree(113, 7.0), 7.4, 32.5, 1.2);
plant(acaciaTree(127, 7.2), -0.6, 36, 1.2);
plant(broadleafTree(131, 6.2), 6.4, 24.5, 0.95);
const palm = plant(palmTree(137, 6.6), 5.0, 4.6, 0.8, 'palem');
if (NIGHT) palm.position.set(6.2, -0.05, 4.2); // jangan seolah tertanam di atap di medium
[[3.9, -6.2], [3.9, 3.4], [-3.9, -3.2], [-3.9, 8.2], [3.9, 12.6]].forEach(([x, z], i) =>
  plant(shrub(200 + i * 7, 1.05), x, z, 1.05));

// POLISH seluruh kampung: cahaya teal, kabut, paving basah, prop hidup.
const polishGroup = NIGHT ? applyPolish({ scene, worldGroup, lamps, renderer, waktu: WAKTU }) : null;
mark('polish-kampung');

// ---- tokoh v3, tinggi 1,75 m (pintu 2,1 m lebih tinggi wajar) ----
function rimTextureOf(src) {
  // Siluet didilasi lalu diwarnai gradasi hangat (atas/kanan, sisi lampu
  // warung) ke sejuk (bawah/kiri), bagian asli dilubangi: sisa cincin tepi.
  const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
  const g = c.getContext('2d');
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2;
    g.drawImage(src, Math.cos(a) * 4, Math.sin(a) * 4);
  }
  g.globalCompositeOperation = 'source-in';
  const grad = g.createLinearGradient(c.width, 0, 0, c.height);
  grad.addColorStop(0, 'rgba(255,178,102,0.95)');
  grad.addColorStop(0.55, 'rgba(255,150,84,0.55)');
  grad.addColorStop(1, 'rgba(110,140,190,0.35)');
  g.fillStyle = grad; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'destination-out';
  g.drawImage(src, c.width * 0.004, c.height * 0.004, c.width * 0.992, c.height * 0.992);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
// Kanvas tokoh per ekspresi/kedip/pandang, di-cache: proof animasi menukar
// tekstur kartu mengikuti beat (kedip, melirik, reaksi) tanpa menggambar
// ulang tiap frame. Desain v3 sama persis, hanya parameter wajah char4.
const charTexCache = new Map();
function charCanvas(who, o = {}) {
  const c = document.createElement('canvas');
  c.width = CHAR4_CANVAS.width * 0.8; c.height = CHAR4_CANVAS.height * 0.8;
  const g = c.getContext('2d'); g.setTransform(0.8, 0, 0, 0.8, 0, 0);
  drawChar4(g, { who, expr: o.expr || 'smile', pose: o.pose, blink: o.blink || 0,
    gazeX: o.gazeX || 0, gazeY: o.gazeY || 0, turn: o.turn || 0,
    headTilt: o.headTilt || 0, walk: o.walk || null, sitK: o.sitK,
    bob: o.bob || 0, lean: o.lean || 0, armL: o.armL, armR: o.armR,
    mouth: o.mouth, mouthShape: o.mouthShape, elbowL: o.elbowL, elbowR: o.elbowR,
    noProp: o.noProp, holdL: o.holdL, holdR: o.holdR });
  if (NIGHT) {
    // V5: kulit/baju tokoh agak jenuh kena grade hangat — desaturasi +
    // dinginkan sedikit di kanvasnya (desain v3 tidak diubah, hanya warna
    // cahaya malam), tetap hangat menyatu, tidak jadi abu.
    const tmp = document.createElement('canvas');
    tmp.width = c.width; tmp.height = c.height;
    tmp.getContext('2d').drawImage(c, 0, 0);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    g.filter = WAKTU === 'pagi' ? 'saturate(0.96) brightness(1.0)' : WAKTU === 'sore' ? 'saturate(0.88) brightness(0.995)' : 'saturate(0.72) brightness(0.985)';
    g.drawImage(tmp, 0, 0);
    g.filter = 'none';
    // cahaya adegan terbakar halus: atas hangat tipis, kaki jatuh sejuk
    g.globalCompositeOperation = 'source-atop';
    const grad = g.createLinearGradient(c.width * 0.85, 0, c.width * 0.15, c.height);
    grad.addColorStop(0, 'rgba(255,186,110,0.045)');
    grad.addColorStop(0.5, 'rgba(255,186,110,0.01)');
    grad.addColorStop(1, 'rgba(24,36,66,0.18)');
    g.fillStyle = grad; g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'source-over';
  }
  return c;
}
function charTexture(who, o = {}) {
  const bucket = v => Math.round((v || 0) * 4) / 4;
  // Langkah kaki di-bucket 24 fase/siklus + amp/lateral kasar: tekstur
  // digambar sekali per bucket lalu di-cache (render GH per shard tetap
  // ringan), gerakan terbaca mulus di 30 fps, seek deterministik.
  const w = o.walk && o.walk.amp > 0.01 ? {
    phase: Math.round((((o.walk.phase % 1) + 1) % 1) * 24) / 24,
    amp: Math.round(o.walk.amp * 4) / 4,
    lateral: Math.round((o.walk.lateral || 0) * 4) / 4,
  } : null;
  const sitK = o.sitK !== undefined ? Math.round(o.sitK * 12) / 12 : undefined;
  const bob = Math.round((o.bob || 0) / 4) * 4;
  const lean = Math.round((o.lean || 0) * 20) / 20;
  const armQ = a => a ? a.map(v => Math.round(v / 4) * 4) : null;
  const armL = armQ(o.armL), armR = armQ(o.armR);
  const elbowL = o.elbowL !== undefined ? Math.round(o.elbowL / 4) * 4 : undefined;
  const elbowR = o.elbowR !== undefined ? Math.round(o.elbowR / 4) * 4 : undefined;
  const key = [who, o.expr || 'smile', o.pose || '', bucket(o.blink), bucket(o.gazeX),
    bucket(o.gazeY), bucket(o.turn), bucket(o.headTilt),
    w ? `w${w.phase},${w.amp},${w.lateral}` : '', sitK ?? '', bob, lean,
    o.mouth !== undefined ? Math.round(o.mouth * 8) / 8 : '', o.mouthShape || '',
    armL ? armL.join(',') : '', armR ? armR.join(',') : '', o.noProp ? 'np' : '', o.holdL || '', o.holdR || '',
    elbowL ?? '', elbowR ?? ''].join('|');
  if (!charTexCache.has(key)) {
    const tex = new THREE.CanvasTexture(charCanvas(who,
      { ...o, blink: bucket(o.blink), gazeX: bucket(o.gazeX),
        gazeY: bucket(o.gazeY), turn: bucket(o.turn), headTilt: bucket(o.headTilt),
        walk: w, sitK, bob, lean, armL, armR, elbowL, elbowR }));
    tex.colorSpace = THREE.SRGBColorSpace;
    charTexCache.set(key, tex);
  }
  return charTexCache.get(key);
}
function makeChar(who, expr, pose) {
  const h = 1.75;
  const c = charCanvas(who, { expr, pose });
  const tex = charTexture(who, { expr, pose });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(
    h * CHAR4_CANVAS.width / CHAR4_CANVAS.designHeight,
    h * CHAR4_CANVAS.height / CHAR4_CANVAS.designHeight),
    // Malam: kartu ditint hangat-redup supaya menyatu dengan lampu teras,
    // tidak menyala putih seperti ditempel; tetap opak (alphaTest sama).
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.45,
      color: WAKTU === 'pagi' ? 0xffffff : WAKTU === 'sore' ? 0xf6e3c8 : WAKTU === 'senja' ? 0xf2ddc4 : NIGHT ? 0xd0c0ac : 0xffffff,
      depthWrite: true, fog: false, toneMapped: false, side: THREE.DoubleSide }));
  m.geometry.translate(0, h * ((CHAR4_CANVAS.height / 2 - CHAR4_CANVAS.padBottom) / CHAR4_CANVAS.designHeight), 0);
  m.castShadow = true;
  if (NIGHT) { // rim hangat di tepi siluet, sisi lampu warung
    const rim = new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({
      map: rimTextureOf(c), transparent: true, opacity: 0.2,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
      toneMapped: false, side: THREE.DoubleSide }));
    rim.position.z = -0.02; rim.scale.setScalar(1.015); rim.renderOrder = 3;
    m.add(rim);
  }
  const grp = new THREE.Group(); grp.add(m); grp.userData.card = m;
  grp.userData.setPose = o => { m.material.map = charTexture(who, { pose, ...o }); };
  grp.userData.setFace = grp.userData.setPose;
  if (NIGHT) {
    // pool cahaya hangat di kaki + bayangan kontak lembut dua lapis:
    // tokoh menapak di tanah, bukan melayang di atas elips hitam keras
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.45),
      new THREE.MeshBasicMaterial({ map: poolTex, color: 0xff9a4e, transparent: true,
        opacity: WAKTU === 'pagi' ? 0.03 : WAKTU === 'sore' ? 0.06 : WAKTU === 'senja' ? 0.10 : 0.15, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    pool.rotation.x = -Math.PI / 2; pool.position.set(0.14, 0.012, 0.1);
    pool.renderOrder = 1; grp.add(pool);
    const soft = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.72),
      new THREE.MeshBasicMaterial({ map: poolTex, color: 0x05080f, transparent: true,
        opacity: 0.5, depthWrite: false, fog: false }));
    soft.rotation.x = -Math.PI / 2; soft.position.y = 0.018; soft.renderOrder = 2;
    const core = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.4),
      new THREE.MeshBasicMaterial({ map: poolTex, color: 0x03050a, transparent: true,
        opacity: 0.55, depthWrite: false, fog: false }));
    core.rotation.x = -Math.PI / 2; core.position.y = 0.024; core.renderOrder = 2;
    grp.add(soft, core);
  } else {
    const sh = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20),
      new THREE.MeshBasicMaterial({ color: 0x1a2416, transparent: true, opacity: 0.35, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.015; grp.add(sh);
  }
  worldGroup.add(grp); return grp;
}
const galih = makeChar('galih', 'smile'); galih.position.set(0.9, 0, -4.4);
const hendra = makeChar('hendra', 'smile'); hendra.position.set(-1.0, 0, -3.4);
const sari = makeChar('sari', 'smile'); sari.position.set(5.05, 0.19, -1.32); // di balik etalase, wajah utuh di bawah papan

// ---- langit: subuh (bawaan) atau malam Desa Kemang (?malam) ----
// Malam: zenith biru tua (bukan hitam pekat), horizon biru-abu lebih terang,
// bintang tipis, cahaya bulan biru redup sebagai fill, fog malam biru tua
// di belakang tokoh (kartu tokoh fog:false, tidak pernah tertutup fog).
// Sumber cahaya utama malam = lampu teras/jendela hangat di atas.
mark('tokoh');
if (WAKTU === 'pagi') {
  // Pagi: langit biru lembut, matahari timur rendah hangat, fog tipis
  // terangkat, lampu kampung nyaris mati (diskala di bawah).
  const rig = createDaylightSky({ scene, renderer, noise,
    sky: { zenith: [0.16, 0.42, 0.82], horizon: [0.78, 0.86, 0.90],
      ground: [0.42, 0.40, 0.34], cloudColor: [0.99, 0.96, 0.90],
      sunGlow: [1.0, 0.82, 0.55], sunDir: [0.78, 0.30, 0.25],
      cloudCover: 0.58, stars: 0, width: 1024, height: 512 },
    sunPosition: [46, 20, 15], sunColor: 0xffe3b8, sunIntensity: 3.0,
    skyColor: 0xcfe0f2, groundColor: 0x8a7a5e, hemiIntensity: 1.0,
    shadowRadius: 34, shadowFar: 120, staticShadows: false,
    fogColor: 0xd7e6ee, fogDensity: 0.0055 });
  rig.sun.shadow.intensity = 0.75;
} else if (WAKTU === 'sore') {
  // Sore: langit biru-emas, matahari barat lebih tinggi dari senja,
  // bayangan memanjang, lampu warung mulai menyala (skala 0,30).
  const rig = createDaylightSky({ scene, renderer, noise,
    sky: { zenith: [0.14, 0.32, 0.62], horizon: [0.96, 0.68, 0.42],
      ground: [0.30, 0.24, 0.18], cloudColor: [0.98, 0.80, 0.62],
      sunGlow: [1.0, 0.72, 0.40], sunDir: [-0.80, 0.28, 0.18],
      cloudCover: 0.55, stars: 0, width: 1024, height: 512 },
    sunPosition: [-48, 20, 11], sunColor: 0xffc98a, sunIntensity: 2.6,
    skyColor: 0x9ab4d8, groundColor: 0x6a563e, hemiIntensity: 0.8,
    shadowRadius: 34, shadowFar: 120, staticShadows: false,
    fogColor: 0xb08a7a, fogDensity: 0.009 });
  rig.sun.shadow.intensity = 0.8;
} else if (WAKTU === 'senja') {
  // Senja/golden hour: langit jingga-ungu, matahari barat sangat rendah
  // bayangan panjang, lampu mulai menyala (diskala separuh di bawah).
  const rig = createDaylightSky({ scene, renderer, noise,
    sky: { zenith: [0.16, 0.22, 0.46], horizon: [0.98, 0.55, 0.28],
      ground: [0.16, 0.12, 0.10], cloudColor: [0.96, 0.62, 0.48],
      sunGlow: [1.0, 0.55, 0.25], sunDir: [-0.85, 0.10, 0.18],
      cloudCover: 0.60, stars: 0.08, width: 1024, height: 512 },
    sunPosition: [-52, 8, 11], sunColor: 0xff9a4e, sunIntensity: 2.1,
    skyColor: 0x7a6a9a, groundColor: 0x4a3423, hemiIntensity: 0.55,
    shadowRadius: 34, shadowFar: 120, staticShadows: false,
    fogColor: 0x8a6a72, fogDensity: 0.011 });
  rig.sun.shadow.intensity = 0.85;
} else if (NIGHT) {
  const rig = createDaylightSky({ scene, renderer, noise,
    sky: { zenith: [0.02, 0.10, 0.16], horizon: [0.10, 0.22, 0.28],
      ground: [0.03, 0.05, 0.09], cloudColor: [0.09, 0.14, 0.27],
      sunGlow: [0.45, 0.56, 0.80], sunDir: [-0.45, 0.55, 0.70],
      cloudCover: 0.62, stars: 0.35, width: 1024, height: 512 },
    sunPosition: [-30, 42, 38], sunColor: 0x8fd4dc, sunIntensity: 0.65,
    skyColor: 0x2a5a66, groundColor: 0x14201e, hemiIntensity: 0.75,
    shadowRadius: 34, shadowFar: 120, staticShadows: false,
    fogColor: 0x14303c, fogDensity: 0.015 });
  rig.sun.shadow.intensity = 0.45; // bayangan bulan lembut, bukan bercak hitam
} else {
  createDaylightSky({ scene, renderer, noise,
    sky: { sunDir: [0.85, 0.10, 0.30] }, sunPosition: [48, 7, 18],
    shadowRadius: 34, shadowFar: 120, staticShadows: false,
    fogColor: 0x8fa5c0, fogDensity: 0.016 });
}


// ---- grade malam sinematik (hanya ?malam; siang jalur lama) ----
// Adegan dirender linear HDR ke render target, bloom dari area terang
// (lampu/jendela; ambang tinggi supaya teks papan tidak wash), lalu
// composite: exposure, kurva filmic, split-tone bayangan teal-biru vs
// highlight hangat, saturasi, vignette, grain tipis ber-seed frame.
let gradePass = null;
if (NIGHT) {
  renderer.toneMapping = THREE.NoToneMapping; // filmic dilakukan di composite
  const rtScene = new THREE.WebGLRenderTarget(1080, 1920,
    { type: THREE.HalfFloatType, samples: 4 });
  const rtA = new THREE.WebGLRenderTarget(270, 480, { type: THREE.HalfFloatType });
  const rtB = new THREE.WebGLRenderTarget(270, 480, { type: THREE.HalfFloatType });
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quadScene = new THREE.Scene();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null);
  quad.frustumCulled = false; quadScene.add(quad);
  const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const brightMat = new THREE.ShaderMaterial({ vertexShader: VERT, depthTest: false, depthWrite: false,
    uniforms: { tSrc: { value: null } },
    fragmentShader: `varying vec2 vUv; uniform sampler2D tSrc;
      void main(){
        vec3 c = texture2D(tSrc, vUv).rgb;
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        float k = smoothstep(0.72, 1.25, l);
        gl_FragColor = vec4(c * k, 1.0);
      }` });
  const blurMat = new THREE.ShaderMaterial({ vertexShader: VERT, depthTest: false, depthWrite: false,
    uniforms: { tSrc: { value: null }, uDir: { value: new THREE.Vector2(1, 0) },
      uTexel: { value: new THREE.Vector2(1 / 270, 1 / 480) }, uRadius: { value: 1 } },
    fragmentShader: `varying vec2 vUv; uniform sampler2D tSrc;
      uniform vec2 uDir; uniform vec2 uTexel; uniform float uRadius;
      void main(){
        vec2 step = uDir * uTexel * uRadius;
        vec3 c = texture2D(tSrc, vUv).rgb * 0.227;
        c += (texture2D(tSrc, vUv + step).rgb + texture2D(tSrc, vUv - step).rgb) * 0.194;
        c += (texture2D(tSrc, vUv + step * 2.0).rgb + texture2D(tSrc, vUv - step * 2.0).rgb) * 0.121;
        c += (texture2D(tSrc, vUv + step * 3.0).rgb + texture2D(tSrc, vUv - step * 3.0).rgb) * 0.054;
        c += (texture2D(tSrc, vUv + step * 4.0).rgb + texture2D(tSrc, vUv - step * 4.0).rgb) * 0.016;
        gl_FragColor = vec4(c, 1.0);
      }` });
  const compMat = new THREE.ShaderMaterial({ vertexShader: VERT, depthTest: false, depthWrite: false,
    uniforms: { tScene: { value: null }, tBloom: { value: null },
      uExposure: { value: WAKTU === 'pagi' ? 1.09 : WAKTU === 'sore' ? 1.02 : WAKTU === 'senja' ? 1.06 : 1.04 },
      uSat: { value: WAKTU === 'pagi' ? 1.03 : WAKTU === 'sore' ? 1.0 : 0.94 },
      uVig: { value: WAKTU === 'pagi' ? 0.16 : WAKTU === 'sore' ? 0.26 : 0.42 },
      uSplit: { value: WAKTU === 'pagi' ? 0.25 : WAKTU === 'sore' ? 0.5 : 1.0 },
      uFrame: { value: 0 } },
    fragmentShader: `varying vec2 vUv;
      uniform sampler2D tScene; uniform sampler2D tBloom;
      uniform float uExposure; uniform float uFrame; uniform float uSat; uniform float uVig; uniform float uSplit;
      vec3 aces(vec3 x){
        return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
      }
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){
        vec3 c = texture2D(tScene, vUv).rgb;
        c += texture2D(tBloom, vUv).rgb * 0.14; // bloom lembut lampu/jendela
        c = aces(c * uExposure);
        c = pow(c, vec3(0.4545)); // linear -> sRGB aproksimasi
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = mix(vec3(l), c, uSat);
        c = mix(c, c * c * (3.0 - 2.0 * c), 0.16); // kontras S lembut
        // split-tone: bayangan teal-biru, highlight hangat
        c += vec3(0.004, 0.028, 0.042) * uSplit * pow(1.0 - l, 2.0);
        c *= mix(vec3(1.0), vec3(1.03, 0.995, 0.95), smoothstep(0.45, 0.95, l));
        // vignette
        float d = distance(vUv, vec2(0.5, 0.46));
        c *= 1.0 - uVig * smoothstep(0.42, 0.95, d);
        // grain + dither anti-banding, deterministik dari nomor frame
        float g = hash(vUv * vec2(1080.0, 1920.0) + uFrame * 17.31) - 0.5;
        c += g * 0.016 * (0.35 + 0.65 * (1.0 - l));
        gl_FragColor = vec4(c, 1.0);
      }` });
  const pass = (mat, target) => {
    quad.material = mat;
    renderer.setRenderTarget(target);
    renderer.render(quadScene, quadCam);
  };
  gradePass = frame => {
    renderer.setRenderTarget(rtScene);
    renderer.render(scene, camera);
    brightMat.uniforms.tSrc.value = rtScene.texture;
    pass(brightMat, rtA);
    let src = rtA, dst = rtB;
    for (const radius of [1.0, 2.3]) {
      blurMat.uniforms.uRadius.value = radius;
      blurMat.uniforms.tSrc.value = src.texture;
      blurMat.uniforms.uDir.value.set(1, 0);
      pass(blurMat, dst); [src, dst] = [dst, src];
      blurMat.uniforms.tSrc.value = src.texture;
      blurMat.uniforms.uDir.value.set(0, 1);
      pass(blurMat, dst); [src, dst] = [dst, src];
    }
    compMat.uniforms.tScene.value = rtScene.texture;
    compMat.uniforms.tBloom.value = src.texture;
    compMat.uniforms.uFrame.value = frame;
    pass(compMat, null);
  };
  if (PROFIL) console.log('PROFIL grade hdr-float ' +
    renderer.extensions.has('EXT_color_buffer_float'));
}

// ---- seek deterministik: semua gerak fungsi nomor frame saja ----
const VIEWS = NIGHT ? {
  // Wide v2: kamera turun + maju — foreground jalan tidak lagi seperempat
  // frame kosong (genangan pantulan + tokoh lebih dekat), ujung jalan
  // ditutup pos ronda/gapura/pohon dalam fog.
  wide:   { eye: [0, 2.7, -13.8], tgt: [0.3, 1.6, 5] },
  // Medium v2: fasad warung custom mendominasi, papan terbaca penuh,
  // Galih + Hendra utuh sejajar skala sama, Bu Sari di balik etalase.
  medium: { eye: [-3.4, 2.45, -12.6], tgt: [3.4, 1.8, -1.3] },
  // Close v2: etalase + rak barang + Bu Sari, detail display warung.
  close:  { eye: [0.55, 1.82, -10.3], tgt: [5.3, 1.32, -2.45] },
  // Cek vegetasi: rumpun pisang timur + pepaya barat (QA, bukan deliverable)
  vegetasi: { eye: [-1.6, 2.1, -13.5], tgt: [3.6, 1.7, -6.2] },
  // Tahap 1 pos ronda: wide dari utara (pos di depan, jalan mundur ke
  // arah warung di selatan), medium fasad + tokoh skala, close kentongan
  // + papan jadwal.
  'pos-wide':   { eye: [-1.6, 3.4, 4.5], tgt: [3.8, 1.4, 18.7] },
  'pos-medium': { eye: [-2.4, 2.7, 10.5], tgt: [3.9, 1.4, 18.8] },
  'pos-close':  { eye: [-1.8, 2.0, 12.8], tgt: [4.2, 1.55, 17.2] },
  // Bukti kapasitas pos besar: 12 tokoh di dalam panggung.
  'pos-capacity': { eye: [-4.6, 2.1, 14.6], tgt: [4.0, 1.35, 18.7] },
  // Tahap 2 musala: wide gang dari barat daya (pos ronda foreground,
  // gang memimpin ke musala), medium fasad + tokoh skala, kapasitas
  // 12 tokoh serambi/aula, close papan + jadwal salat + wudu/sandal.
  'musala-wide':     { eye: [26.2, 5.4, 9.2], tgt: [12.2, 2.7, 18.3] },
  'musala-medium':   { eye: [5.35, 2.85, 18.5], tgt: [14.2, 2.85, 18.5] },
  'musala-capacity': { eye: [5.35, 2.65, 18.5], tgt: [15.2, 1.6, 18.5] },
  'musala-close':    { eye: [10.45, 2.65, 12.65], tgt: [13.9, 2.25, 16.9] },
  // Tahap 3 jembatan+sungai: wide dari tenggara (jembatan diagonal, gang
  // + arah musala di latar barat laut), medium sepanjang dek (pegangan
  // tidak membelah tokoh), kapasitas 12 tokoh di dek dari ujung barat,
  // close papan dek/pegangan/pantulan air.
  'jembatan-wide':     { eye: [40.6, 4.7, -1.8], tgt: [29.2, 1.5, 14.9] },
  'jembatan-medium':   { eye: [23.8, 3.2, 6.4], tgt: [32.4, 1.55, 13.4] },
  'jembatan-capacity': { eye: [23.0, 7.0, -0.4], tgt: [33.4, 1.15, 13.7] },
  'jembatan-close':    { eye: [21.0, 2.7, 5.9], tgt: [29.8, 1.15, 13.1] },
  // Tahap 4 gang barat + sumur tua: wide dari jalan utama menyusuri gang
  // (mulut sempit, lampu sumur di ujung), medium bibir sumur + tokoh
  // skala, kapasitas 12 tokoh dua busur di plaza, close kerekan/ember.
  'sumur-wide':     { eye: [2.6, 3.15, -1.5], tgt: [-24.5, 1.5, -1.5] },
  'sumur-medium':   { eye: [-17.9, 2.3, -1.5], tgt: [-25.8, 1.25, -1.5] },
  'sumur-capacity': { eye: [-10.2, 9.4, -1.5], tgt: [-25.7, 0.5, -1.5] },
  'sumur-close':    { eye: [-23.05, 1.95, -4.75], tgt: [-25.85, 1.12, -1.45] },
  // Tahap 5 bengkel: wide jalan selatan (bengkel barat, rumah Dedi
  // timur), medium fasad + papan + tokoh skala, kapasitas 12 tokoh di
  // area kerja, close motor servis + meja alat.
  'bengkel-wide':     { eye: [4.4, 4.0, -11.0], tgt: [-3.4, 1.4, -22.0] },
  'bengkel-medium':   { eye: [5.8, 3.2, -15.5], tgt: [-5.0, 1.7, -21.8] },
  'bengkel-capacity': { eye: [5.6, 3.0, -13.8], tgt: [-6.0, 1.15, -21.9] },
  'bengkel-close':    { eye: [-0.2, 2.2, -17.2], tgt: [-7.2, 1.05, -22.9] },
  // Tahap 6 sekolah: wide gang selatan dari jalan utama (gang memimpin
  // ke halaman + gedung), medium fasad + papan + tokoh skala, kapasitas
  // 12 tokoh di halaman, kelas 12 tokoh duduk di meja ganda, close
  // papan + tiang bendera + jendela kelas.
  'sekolah-wide':     { eye: [3.0, 4.1, -25.2], tgt: [-16.8, 1.9, -31.2] },
  'sekolah-medium':   { eye: [-12.8, 3.0, -23.4], tgt: [-19.8, 1.9, -32.2] },
  'sekolah-capacity': { eye: [-14.2, 6.2, -16.8], tgt: [-19.6, 0.8, -30.9] },
  'sekolah-kelas':    { eye: [-19.5, 2.42, -32.0], tgt: [-19.5, 1.0, -37.9] },
  'sekolah-close':    { eye: [-12.8, 4.05, -19.4], tgt: [-19.9, 3.25, -31.6] },
  // Tahap 7 sawah: wide dari landing jembatan (setapak -> rumah Karto
  // -> petak -> saung), medium saung + tokoh skala, kapasitas 12 di
  // panggung saung dari selatan, close pematang/bibit/orang-orangan.
  'sawah-wide':     { eye: [37.0, 8.5, 7.0], tgt: [54.0, 1.0, 24.5] },
  'sawah-medium':   { eye: [47.4, 3.3, 14.6], tgt: [52.0, 1.8, 25.2] },
  'sawah-capacity': { eye: [51.5, 4.4, 9.0], tgt: [51.5, 1.7, 25.4] },
  'sawah-close':    { eye: [54.7, 1.8, 14.7], tgt: [57.9, 1.05, 18.7] },
  'hook-orang-orangan': { eye: [52.7, 2.05, 10.4], tgt: [58.0, 1.05, 18.4] },
  // Tahap 8 keramba: wide dari setapak dermaga (papan + platform +
  // baris petak + kabut danau), medium gubuk + tokoh skala di dek,
  // kapasitas 12 di platform utama dari selatan, close petak jaring +
  // perahu + ember pakan.
  'keramba-wide':     { eye: [38.5, 6.4, -26.5], tgt: [54.8, 0.7, -11.8] },
  'keramba-medium':   { eye: [44.6, 2.7, -18.6], tgt: [51.2, 1.7, -11.6] },
  'keramba-capacity': { eye: [49.7, 4.9, -27.0], tgt: [50.0, 1.05, -12.2] },
  'keramba-close':    { eye: [51.8, 2.9, -21.6], tgt: [58.2, 0.6, -13.4] },
  // Tahap 9 kebun+pemakaman: wide dari plaza sumur menyusuri setapak
  // barat laut (gerbang + kebun + pendopo + makam + beringin), medium
  // gerbang/papan + tokoh skala, kapasitas 12 di pendopo dari tenggara,
  // close nisan + kamboja + lentera.
  'pemakaman-wide':     { eye: [-26.0, 3.4, -5.5], tgt: [-38.0, 1.3, 8.5] },
  'pemakaman-medium':   { eye: [-25.8, 2.7, 6.5], tgt: [-34.3, 1.5, 6.5] },
  'pemakaman-capacity': { eye: [-26.2, 3.7, -4.6], tgt: [-39.0, 1.2, 6.7] },
  'pemakaman-close':    { eye: [-35.6, 1.5, 8.4], tgt: [-39.9, 0.5, 11.1] },
  // Tahap 10 interior Galih/Hendra: cutaway dari arah jalan (fov 54
  // khusus interior, lihat renderStill), medium ruang tamu + tokoh
  // skala, kapasitas 12 tokoh di ruang tamu, close radio+jam Hendra.
  'galih-medium':    { eye: [-1.6, 2.95, -13.4], tgt: [7.4, 1.2, -9.3] },
  'galih-capacity':  { eye: [-3.2, 3.9, -9.5], tgt: [7.6, 1.1, -9.5] },
  'hendra-medium':   { eye: [1.8, 2.95, -1.2], tgt: [-7.4, 1.2, -6.1] },
  'hendra-capacity': { eye: [3.2, 3.9, -5.5], tgt: [-7.6, 1.1, -5.5] },
  'interior-close':  { eye: [-2.6, 2.2, -6.55], tgt: [-8.05, 1.55, -7.05] },
  // Polish kampung: eksterior rumah Galih/Hendra + wide seluruh kampung.
  'rumah-galih':  { eye: [-1.8, 2.7, -16.5], tgt: [5.6, 1.6, -9.3] },
  'rumah-hendra': { eye: [1.8, 2.7, 1.6], tgt: [-5.6, 1.6, -5.3] },
  'kampung-wide': { eye: [76, 68, -76], tgt: [1, 0, 1] },
} : {
  wide:   { eye: [0, 3.0, -16.5], tgt: [0, 1.7, 2] },
  medium: { eye: [-4.4, 2.2, -9.6], tgt: [4.4, 1.6, -1.0] },
  close:  { eye: [-0.9, 1.9, -6.8], tgt: [4.6, 1.3, 0.8] },
};
function updateMoths(t) { // ngengat mengorbit bohlam, murni fungsi frame
  if (!moths) return;
  const { seeds, pos } = moths.userData;
  seeds.forEach((s, i) => {
    const a = s.ph + t * s.sp;
    pos[i * 3] = s.c.x + Math.cos(a) * s.r;
    pos[i * 3 + 1] = s.c.y - 0.05 + s.yo + Math.sin(t * s.sp * 1.7 + s.ph) * 0.09;
    pos[i * 3 + 2] = s.c.z + Math.sin(a) * s.r;
  });
  moths.geometry.attributes.position.needsUpdate = true;
}

// ---- proof animasi gaya Lorong Sebelas (proof-anim.js) ----
// Dressing khusus proof: bank kabut di ujung jalan utara (di belakang
// Galih saat ia masuk dari kedalaman; kabut tidak pernah di depan tokoh).
// Dibangun malas saat frame proof pertama diminta supaya still v5 tidak
// berubah sama sekali.
let proof = null;
function initProof() {
  // Jam dinding diangkat 16 cm + digeser ke selatan khusus proof: muka jam
  // separuh bawahnya berada di dalam panel punggung rak dan balok plafon
  // z-1,9 memotong angkanya di insert.
  warung.group.traverse(o => {
    if (o.isMesh && Math.abs(o.position.y - 2.62) < 0.01 &&
      Math.abs(o.position.z + 2.0) < 0.01 && o.position.x > 7.3) {
      o.position.y += 0.16; o.position.z -= 1.7;
    }
    // Sapu digeser ke ujung utara teras khusus proof: gagang diagonalnya
    // membelah wajah Galih di medium/close-up dari barat laut.
    if (Math.abs(o.position.x - 3.98) < 0.01 &&
      Math.abs(o.position.y - 0.14) < 0.01 && Math.abs(o.position.z - 0.22) < 0.01)
      o.position.set(4.35, 0.14, 0.95);
  });
  const fogBanks = [];
  for (const [x, y, z, sx, sy, o] of [[0, 2.6, 20, 16, 7, 0.09],
    [-2, 3.0, 25, 20, 8, 0.12]]) {
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: poolTex,
      color: 0x7e97bd, transparent: true, opacity: o, depthWrite: false, fog: false }));
    spr.position.set(x, y, z); spr.scale.set(sx, sy, 1);
    spr.userData = { x0: x, o0: o };
    worldGroup.add(spr); fogBanks.push(spr);
  }
  proof = createProof({ galih, hendra, sari, camera, scene, lamps, doorPivot,
    trees, warung, fogBanks, updateMoths });
}
// ---- proof langkah kaki (leg-proof.js): dressing sama keluarga proof
// pengarahan (bank kabut utara + sapu ujung teras), dibangun malas. ----
let legProof = null;
function initLegProof() {
  warung.group.traverse(o => {
    if (Math.abs(o.position.x - 3.98) < 0.01 &&
      Math.abs(o.position.y - 0.14) < 0.01 && Math.abs(o.position.z - 0.22) < 0.01)
      o.position.set(4.35, 0.14, 0.95);
  });
  const fogBanks = [];
  for (const [x, y, z, sx, sy, o] of [[0, 2.6, 20, 16, 7, 0.09],
    [-2, 3.0, 25, 20, 8, 0.12]]) {
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: poolTex,
      color: 0x7e97bd, transparent: true, opacity: o, depthWrite: false, fog: false }));
    spr.position.set(x, y, z); spr.scale.set(sx, sy, 1);
    spr.userData = { x0: x, o0: o };
    worldGroup.add(spr); fogBanks.push(spr);
  }
  legProof = createLegProof({ galih, hendra, sari, camera, scene, lamps,
    doorPivot, trees, warung, fogBanks, updateMoths });
}
// ---- bukti kapasitas pos ronda besar: seluruh 12 tokoh di panggung ----
// Dibangun malas saat view pos-capacity pertama diminta dan disembunyikan
// di view lain, supaya still v5/proof tidak berubah. Duduk = pose 'sit'
// char4 (lutut menekuk, telapak menapak lantai panggung y 0,55).
let ensemble = null;
function ensureEnsemble() {
  if (ensemble) return ensemble;
  ensemble = [];
  const add = (who, pose, x, z) => {
    const ch = makeChar(who, 'smile', pose);
    ch.position.set(x, 0.55, z); ch.name = 'ensemble-' + who;
    ensemble.push(ch); return ch;
  };
  // Bertingkat seperti foto grup: duduk bangku depan (kepala rendah),
  // berdiri baris belakang (kepala tinggi terlihat di atasnya).
  add('lastri', 'sit', 2.98, 17.2); add('tini', 'sit', 2.98, 17.9);
  add('painem', 'sit', 2.98, 19.1); add('rani', 'sit', 2.98, 19.8);
  // berdiri belakang: Sari/Darma/Wiryo/Dedi (Galih/Hendra tokoh utama)
  add('sari', null, 4.35, 18.34); add('darma', null, 4.35, 19.06);
  add('wiryo', null, 4.35, 19.78); add('dedi', null, 4.35, 20.5);
  // ujung panggung: Karto selatan, Dimas utara
  add('karto', null, 3.6, 16.5); add('dimas', null, 3.6, 20.55);
  return ensemble;
}
// Susun ensemble per bukti kapasitas: pos ronda (panggung y 0,55) atau
// musala (lantai y 0,18; duduk serambi, berdiri aula; Sari duplikat
// disembunyikan karena Bu Sari utama ikut baris tengah = total 12).
function positionEnsemble(mode) {
  const byName = {};
  ensureEnsemble().forEach(ch => { byName[ch.name.replace('ensemble-', '')] = ch; });
  if (mode === 'musala') {
    const seats = [['lastri', 17.23], ['tini', 18.08], ['painem', 18.93], ['rani', 19.78]];
    seats.forEach(([who, z]) => byName[who].position.set(12.85, 0.18, z));
    byName.darma.position.set(15.15, 0.18, 18.93);
    byName.wiryo.position.set(15.15, 0.18, 19.78);
    byName.dedi.position.set(16.95, 0.18, 18.08);
    byName.karto.position.set(16.95, 0.18, 18.93);
    byName.dimas.position.set(16.95, 0.18, 19.78);
    byName.sari.visible = false;
  } else {
    byName.lastri.position.set(2.98, 0.55, 17.2); byName.tini.position.set(2.98, 0.55, 17.9);
    byName.painem.position.set(2.98, 0.55, 19.1); byName.rani.position.set(2.98, 0.55, 19.8);
    byName.sari.position.set(4.35, 0.55, 18.34); byName.darma.position.set(4.35, 0.55, 19.06);
    byName.wiryo.position.set(4.35, 0.55, 19.78); byName.dedi.position.set(4.35, 0.55, 20.5);
    byName.karto.position.set(3.6, 0.55, 16.5); byName.dimas.position.set(3.6, 0.55, 20.55);
    byName.sari.visible = true;
  }
}
// Bukti kapasitas jembatan: 9 tokoh pendamping BERDIRI (pose duduk
// ensemble pos/musala tidak cocok di dek tanpa bangku) + Galih/Hendra/
// Bu Sari utama = 12 di dek. Dibangun malas, disembunyikan di view lain.
let bridgeEnsemble = null;
function ensureBridgeEnsemble() {
  if (bridgeEnsemble) return bridgeEnsemble;
  bridgeEnsemble = [];
  for (const who of ['darma', 'wiryo', 'dedi', 'lastri', 'tini', 'painem',
      'rani', 'karto', 'dimas']) {
    const ch = makeChar(who, 'smile');
    ch.name = 'jembatan-ensemble-' + who;
    bridgeEnsemble.push(ch);
  }
  return bridgeEnsemble;
}
// Bukti kapasitas ruang kelas: 12 tokoh DUDUK di 6 meja ganda kelas
// tengah (pose sit char4). Dibangun malas, disembunyikan di view lain;
// tokoh utama disembunyikan di view kelas supaya tidak dobel.
let sekolahEnsemble = null;
function ensureSekolahEnsemble() {
  if (sekolahEnsemble) return sekolahEnsemble;
  sekolahEnsemble = [];
  for (const who of ['galih', 'hendra', 'sari', 'darma', 'wiryo', 'dedi',
      'lastri', 'tini', 'painem', 'rani', 'karto', 'dimas']) {
    const ch = makeChar(who, 'smile', 'sit');
    ch.name = 'sekolah-ensemble-' + who;
    sekolahEnsemble.push(ch);
  }
  return sekolahEnsemble;
}
let episode2 = null;
let episode2Anim = null;
let episode6Stills = null;
let episode6Anim = null;
let episode8Stills = null;
let episode8Anim = null;
function initEpisode8Anim() {
  const karto = makeChar('karto', 'worried');
  const dimas = makeChar('dimas', 'smile');
  const painem = makeChar('painem', 'smile');
  episode8Anim = createEpisode8Anim({ galih, karto, dimas, painem, camera,
    scene, lamps, updateMoths, jembatan, sawah });
}
function initEpisode8Stills() {
  const karto = makeChar('karto', 'worried');
  const dimas = makeChar('dimas', 'smile');
  const painem = makeChar('painem', 'smile');
  episode8Stills = createEpisode8Stills({ galih, karto, dimas, painem, camera,
    scene, lamps, updateMoths, jembatan, sawah });
}
function initEpisode6Anim() {
  const darma = makeChar('darma', 'worried');
  const karto = makeChar('karto', 'worried');
  episode6Anim = createEpisode6Anim({ galih, darma, karto, camera,
    scene, lamps, updateMoths, jembatan, keramba, sawah });
}
function initEpisode6Stills() {
  const darma = makeChar('darma', 'worried');
  const karto = makeChar('karto', 'worried');
  episode6Stills = createEpisode6Stills({ galih, darma, karto, camera,
    scene, lamps, updateMoths, jembatan, keramba, sawah });
}
function initEpisode2Anim() {
  warung.group.traverse(o => {
    if (Math.abs(o.position.x - 3.98) < 0.01 &&
      Math.abs(o.position.y - 0.14) < 0.01 && Math.abs(o.position.z - 0.22) < 0.01)
      o.position.set(4.35, 0.14, 0.95);
  });
  const fogBanks = [];
  for (const [x, y, z, sx, sy, o] of [[0, 2.6, 20, 16, 7, 0.09],
    [-2, 3.0, 25, 20, 8, 0.12]]) {
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: poolTex,
      color: 0x7e97bd, transparent: true, opacity: o, depthWrite: false, fog: false }));
    spr.position.set(x, y, z); spr.scale.set(sx, sy, 1);
    spr.userData = { x0: x, o0: o };
    worldGroup.add(spr); fogBanks.push(spr);
  }
  const helper = makeChar('karto', 'smile');
  const child = makeChar('dimas', 'worried');
  const darma = makeChar('darma', 'smile');
  const lastri = makeChar('lastri', 'smile');
  episode2Anim = createEpisode2Anim({ galih, hendra, sari, helper, child,
    darma, lastri, camera, scene, lamps, doorPivot, trees, warung,
    fogBanks, updateMoths });
}
window.renderStill = (view, frame = 0) => {
  const t = frame / 30;
  if (view === 'ep8anim') {
    if (!episode8Anim) initEpisode8Anim();
    applyInteriorVisibility(null);
    camera.fov = 42; camera.updateProjectionMatrix();
    hendra.visible = false; sari.visible = false;
    const info = episode8Anim.apply(frame);
    const t0 = performance.now();
    if (gradePass) gradePass(frame); else renderer.render(scene, camera);
    return { ms: performance.now() - t0, ...info };
  }
  if (view.startsWith('ep8-')) {
    if (!episode8Stills) initEpisode8Stills();
    applyInteriorVisibility(null);
    camera.fov = 42; camera.updateProjectionMatrix();
    hendra.visible = false; sari.visible = false;
    const info = episode8Stills.apply(view.slice(4), frame);
    const t0 = performance.now();
    if (gradePass) gradePass(frame); else renderer.render(scene, camera);
    return { ms: performance.now() - t0, ...info };
  }
  if (view.startsWith('ep6-')) {
    if (!episode6Stills) initEpisode6Stills();
    applyInteriorVisibility(null);
    camera.fov = 42; camera.updateProjectionMatrix();
    hendra.visible = false; sari.visible = false;
    const info = episode6Stills.apply(view.slice(4), frame);
    const t0 = performance.now();
    if (gradePass) gradePass(frame); else renderer.render(scene, camera);
    return { ms: performance.now() - t0, ...info };
  }
  if (view === 'ep6anim') {
    if (!episode6Anim) initEpisode6Anim();
    applyInteriorVisibility(null);
    camera.fov = 42; camera.updateProjectionMatrix();
    hendra.visible = false; sari.visible = false;
    const info = episode6Anim.apply(frame);
    const t0 = performance.now();
    if (gradePass) gradePass(frame); else renderer.render(scene, camera);
    return { ms: performance.now() - t0, ...info };
  }
  if (view === 'ep2anim') {
    if (!episode2Anim) initEpisode2Anim();
    applyInteriorVisibility(null);
    camera.fov = 42; camera.updateProjectionMatrix();
    const info = episode2Anim.apply(frame);
    const t0 = performance.now();
    if (gradePass) gradePass(frame); else renderer.render(scene, camera);
    return { ms: performance.now() - t0, ...info,
      groups: worldGroup.children.map(o => o.name || o.type) };
  }
  if (view.startsWith('ep2-')) {
    if (!episode2) episode2 = createEpisode2({ galih, hendra, sari, camera, scene, lamps });
    applyInteriorVisibility(null);
    camera.fov = 42; camera.updateProjectionMatrix();
    episode2.apply(view, frame);
    const t0 = performance.now();
    if (gradePass) gradePass(frame); else renderer.render(scene, camera);
    return { ms: performance.now() - t0,
      groups: worldGroup.children.map(o => o.name || o.type) };
  }
  if (view === 'proof' || view === 'legproof') {
    if (view === 'proof' && !proof) initProof();
    if (view === 'legproof' && !legProof) initLegProof();
    applyInteriorVisibility(null); // eksterior utuh untuk proof
    camera.fov = 42; camera.updateProjectionMatrix();
    (view === 'proof' ? proof : legProof).apply(frame);
    const t0 = performance.now();
    if (gradePass) gradePass(frame); else renderer.render(scene, camera);
    return { ms: performance.now() - t0,
      groups: worldGroup.children.map(o => o.name || o.type) };
  }
  doorPivot.rotation.y = 0.5 * (0.5 + 0.5 * Math.sin(t * 0.9)); // pintu membuka-menutup
  lamps.forEach((l, i) => { l.light.intensity = l.base + 1.6 * LAMP_SCALE * Math.sin(t * 7 + i * 1.7); });
  updateMoths(t);
  propGroups.cart.position.x = -4.1 + 0.25 * Math.sin(t * 0.5);
  mango.rotation.z = 0.012 * Math.sin(t * 0.8);
  warung.gantung.children.forEach((o, i) => { // rentengan sachet bergoyang halus
    if (o.name.startsWith('sachet')) o.rotation.x = 0.05 * Math.sin(t * 1.6 + i);
  });
  posRonda.kentonganPivot.rotation.x = 0.045 * Math.sin(t * 1.35);
  posRonda.kentonganPivot.rotation.z = 0.03 * Math.sin(t * 1.35 + 0.8);
  // pintu musala berayun mikro dari posisi terbuka + toa bergoyang halus
  musala.doorPivots.forEach((p, i) => {
    p.rotation.y = (i === 0 ? -1 : 1) * (2.82 + 0.035 * Math.sin(t * 0.8 + i * 1.3));
  });
  musala.toa.rotation.z = 0.006 * Math.sin(t * 1.1);
  jembatan.update(t); // air/kabut/lampu jembatan fungsi nomor frame
  sumur.update(t); // ember/kabut/lampu sumur fungsi nomor frame
  bengkel.update(t); // neon berkedip halus/kabut selatan fungsi frame
  sekolah.update(t); // bendera/ayunan/bel/pintu kelas fungsi frame
  sawah.update(t); // air petak/bibit/kabut/lampu saung fungsi frame
  keramba.update(t); // air danau/ilalang/kabut/perahu/lampu gubuk fungsi frame
  pemakaman.update(t); // lampu/lentera makam/pohon/kabut fungsi frame
  // Tahap 10 interior: bangun malas, cutaway hanya di view interior,
  // fov 54 khusus interior (ruang 6,1 m terbaca dari jalan), selain
  // itu fov 42 seperti semula.
  const interiorKind = view.startsWith('galih-') ? 'galih'
    : (view.startsWith('hendra-') || view === 'interior-close') ? 'hendra' : null;
  if (interiorKind) ensureInterior(interiorKind);
  applyInteriorVisibility(interiorKind);
  camera.fov = interiorKind ? 54 : 42; camera.updateProjectionMatrix();
  for (const k in interiors) interiors[k].update(t);
  const capacityView = view === 'pos-capacity' || view === 'musala-capacity';
  if (ensemble) ensemble.forEach(ch => { ch.visible = capacityView; });
  if (bridgeEnsemble) bridgeEnsemble.forEach(ch => {
    ch.visible = view === 'jembatan-capacity' || view === 'sumur-capacity' ||
      view === 'bengkel-capacity' || view === 'sekolah-capacity' ||
      view === 'sawah-capacity' || view === 'keramba-capacity' ||
      view === 'pemakaman-capacity' || view === 'galih-capacity' ||
      view === 'hendra-capacity';
  });
  if (sekolahEnsemble) sekolahEnsemble.forEach(ch => {
    ch.visible = view === 'sekolah-kelas';
  });
  sari.visible = view !== 'pos-capacity' && !view.startsWith('musala') &&
    !view.startsWith('jembatan') && !view.startsWith('sumur') &&
    !view.startsWith('bengkel') && !view.startsWith('sekolah') &&
    !view.startsWith('sawah') && !view.startsWith('keramba') &&
    !view.startsWith('pemakaman') && !view.startsWith('galih-') &&
    !view.startsWith('hendra-') && view !== 'interior-close';
  if (view !== 'sekolah-medium' && view !== 'sekolah-capacity')
    sari.position.set(5.05, 0.19, -1.32); // posisi asal di balik etalase warung
  if (NIGHT && (view === 'galih-capacity' || view === 'hendra-capacity')) {
    // 12 tokoh dua baris di ruang tamu (lantai y 0,12): baris depan
    // Galih/Hendra/Sari/Darma/Wiryo/Dedi, belakang Lastri/Tini/Painem/
    // Rani/Karto/Dimas digeser setengah jarak. Meja rendah di antara
    // baris tidak menyentuh kaki tokoh.
    ensureBridgeEnsemble().forEach(ch => { ch.visible = true; });
    const byName = {};
    bridgeEnsemble.forEach(ch => { byName[ch.name.replace('jembatan-ensemble-', '')] = ch; });
    const front = [galih, hendra, sari, byName.darma, byName.wiryo, byName.dedi];
    const back = [byName.lastri, byName.tini, byName.painem, byName.rani,
      byName.karto, byName.dimas];
    const o = INTERIOR[view === 'galih-capacity' ? 'galih' : 'hendra'];
    const dir = view === 'galih-capacity' ? 1 : -1;
    front.forEach((ch, i) => ch.position.set(o.x + dir * 1.15, o.floorY, o.z - 2.3 + i * 0.92));
    back.forEach((ch, i) => ch.position.set(o.x + dir * 2.35, o.floorY, o.z - 1.84 + i * 0.92));
    sari.visible = true;
  } else if (NIGHT && view === 'galih-medium') { // di ruang tamu dekat meja/sofa
    galih.position.set(6.35, INTERIOR.galih.floorY, -10.2);
    hendra.position.set(6.6, INTERIOR.galih.floorY, -8.85);
  } else if (NIGHT && view === 'hendra-medium') { // dekat radio/jam, skala sama
    hendra.position.set(-6.7, INTERIOR.hendra.floorY, -5.75);
    galih.position.set(-6.35, INTERIOR.hendra.floorY, -4.65);
  } else if (NIGHT && view === 'interior-close') {
    galih.position.set(0.6, 0, -5.5); hendra.position.set(1.4, 0, -4.4); // di belakang kamera
  } else if (NIGHT && view === 'pemakaman-capacity') {
    // 12 tokoh dua baris di lantai pendopo menghadap kamera tenggara,
    // kaki di lantai papan, tidak menginjak makam.
    ensureBridgeEnsemble().forEach(ch => { ch.visible = true; });
    const byName = {};
    bridgeEnsemble.forEach(ch => { byName[ch.name.replace('jembatan-ensemble-', '')] = ch; });
    const front = [galih, hendra, sari, byName.darma, byName.wiryo, byName.dedi];
    const back = [byName.lastri, byName.tini, byName.painem, byName.rani,
      byName.karto, byName.dimas];
    front.forEach((ch, i) => ch.position.set(PEMAKAMAN.pendopoX - 2.3 + i * 0.92, PEMAKAMAN.floorY, PEMAKAMAN.pendopoZ - 0.85));
    back.forEach((ch, i) => ch.position.set(PEMAKAMAN.pendopoX - 1.84 + i * 0.92, PEMAKAMAN.floorY, PEMAKAMAN.pendopoZ + 0.55));
    sari.visible = true;
  } else if (NIGHT && view === 'pemakaman-wide') {
    galih.position.set(-35.2, PEMAKAMAN.floorY, 6.3); hendra.position.set(-33.4, 0, 6.5);
  } else if (NIGHT && view === 'pemakaman-medium') { // di depan gerbang, skala sama
    galih.position.set(-31.9, 0, 5.85); hendra.position.set(-31.9, 0, 7.15);
  } else if (NIGHT && view === 'pemakaman-close') {
    galih.position.set(-30.0, 0, 1.0); hendra.position.set(-31.2, 0, 2.6); // di luar frame close
  } else if (NIGHT && view === 'keramba-capacity') {
    // 12 tokoh dua baris di dek platform utama menghadap kamera selatan.
    ensureBridgeEnsemble().forEach(ch => { ch.visible = true; });
    const byName = {};
    bridgeEnsemble.forEach(ch => { byName[ch.name.replace('jembatan-ensemble-', '')] = ch; });
    const front = [galih, hendra, sari, byName.darma, byName.wiryo, byName.dedi];
    const back = [byName.lastri, byName.tini, byName.painem, byName.rani,
      byName.karto, byName.dimas];
    front.forEach((ch, i) => ch.position.set(KERAMBA.deckX - 3.1 + i * 0.88, KERAMBA.deckY, KERAMBA.deckZ - 1.45));
    back.forEach((ch, i) => ch.position.set(KERAMBA.deckX - 2.66 + i * 0.88, KERAMBA.deckY, KERAMBA.deckZ - 0.05));
    sari.visible = true;
  } else if (NIGHT && view === 'keramba-wide') {
    galih.position.set(KERAMBA.deckX - 2.3, KERAMBA.deckY, KERAMBA.deckZ - 1.2); hendra.position.set(KERAMBA.deckX - 1.0, KERAMBA.deckY, KERAMBA.deckZ - 0.6);
  } else if (NIGHT && view === 'keramba-medium') { // di dek gubuk, skala sama
    galih.position.set(KERAMBA.deckX - 1.55, KERAMBA.deckY, KERAMBA.deckZ - 1.3);
    hendra.position.set(KERAMBA.deckX + 0.55, KERAMBA.deckY, KERAMBA.deckZ - 0.7);
  } else if (NIGHT && view === 'keramba-close') {
    galih.position.set(41.0, 0.50, -5.5); hendra.position.set(41.0, 0.50, -3.8); // di luar frame close
  } else if (NIGHT && view === 'hook-orang-orangan') {
    // Frame pertama hook ep8: orang-orangan besar tengah-kanan, Galih
    // kaget besar kiri depan, tiga jejak lumpur basah menuju tiang,
    // sarang kecil + burung pipit di caping (bukti kedua, belum dijelaskan).
    hendra.visible = false;
    galih.position.set(54.65, 0.42, 14.45);
    galih.scale.setScalar(0.8);
    galih.userData.setPose({ expr: 'surprised', gazeX: 0.7, gazeY: 0.2 });
    if (!window.__hookProps) {
      const g = new THREE.Group(); g.name = 'hook-jejak-sarang';
      const mud = new THREE.MeshBasicMaterial({ color: 0x2e2114, transparent: true, opacity: 0.88, depthWrite: false });
      // tiga jejak lumpur segar dari lubang lama ke posisi tiang sekarang
      [[56.55, 16.15, 0.5], [57.05, 16.95, 0.35], [57.5, 17.7, 0.2]].forEach(([x, z, r]) => {
        const f = new THREE.Mesh(new THREE.CircleGeometry(0.17, 18), mud);
        f.scale.set(0.62, 1.35, 1); f.rotation.x = -Math.PI / 2; f.rotation.z = r;
        f.position.set(x, 0.46, z); f.renderOrder = 2; g.add(f);
        const heel = new THREE.Mesh(new THREE.CircleGeometry(0.1, 14), mud);
        heel.scale.set(0.8, 1, 1); heel.rotation.x = -Math.PI / 2; heel.rotation.z = r;
        heel.position.set(x - 0.06, 0.465, z - 0.3); heel.renderOrder = 2; g.add(heel);
      });
      // lubang tiang lama yang kosong di belakang jejak pertama
      const hole = new THREE.Mesh(new THREE.CircleGeometry(0.16, 18),
        new THREE.MeshBasicMaterial({ color: 0x140d07, transparent: true, opacity: 0.95, depthWrite: false }));
      hole.rotation.x = -Math.PI / 2; hole.position.set(56.15, 0.455, 15.55); hole.renderOrder = 2; g.add(hole);
      // sarang di caping orang-orangan (57.8, 18.3; caping ~y2.15)
      const nest = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.075, 8, 18),
        new THREE.MeshStandardMaterial({ color: 0x8a6a3e, roughness: 1 }));
      nest.rotation.x = Math.PI / 2.25; nest.position.set(57.62, 2.22, 18.42); nest.castShadow = true; g.add(nest);
      const birdMat = new THREE.MeshStandardMaterial({ color: 0x6e5638, roughness: 0.95 });
      const bird = new THREE.Group(); bird.position.set(57.62, 2.3, 18.42); bird.rotation.y = -0.7;
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), birdMat);
      body.scale.set(1.25, 0.85, 0.8); body.castShadow = true; bird.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), birdMat);
      head.position.set(0.13, 0.07, 0); bird.add(head);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.1, 8),
        new THREE.MeshStandardMaterial({ color: 0xe0a52e, roughness: 0.8 }));
      beak.rotation.z = -Math.PI / 2; beak.position.set(0.23, 0.07, 0); bird.add(beak);
      g.add(bird);
      worldGroup.add(g); window.__hookProps = g;
    }
    window.__hookProps.visible = true;
  } else if (NIGHT && view === 'sawah-capacity') {
    // 12 tokoh dua baris di panggung saung menghadap kamera selatan.
    ensureBridgeEnsemble().forEach(ch => { ch.visible = true; });
    const byName = {};
    bridgeEnsemble.forEach(ch => { byName[ch.name.replace('jembatan-ensemble-', '')] = ch; });
    const front = [galih, hendra, sari, byName.darma, byName.wiryo, byName.dedi];
    const back = [byName.lastri, byName.tini, byName.painem, byName.rani,
      byName.karto, byName.dimas];
    front.forEach((ch, i) => ch.position.set(SAWAH.saungX - 2.3 + i * 0.92, SAWAH.floorY, SAWAH.saungZ - 0.85));
    back.forEach((ch, i) => ch.position.set(SAWAH.saungX - 1.84 + i * 0.92, SAWAH.floorY, SAWAH.saungZ + 0.55));
    sari.visible = true;
  } else if (NIGHT && view === 'sawah-wide') {
    galih.position.set(47.4, 0.50, 15.8); hendra.position.set(46.7, 0.50, 14.2);
  } else if (NIGHT && view === 'sawah-medium') { // di panggung saung, skala sama
    galih.position.set(SAWAH.saungX - 0.75, SAWAH.floorY, SAWAH.saungZ - 1.05);
    hendra.position.set(SAWAH.saungX + 0.55, SAWAH.floorY, SAWAH.saungZ - 0.55);
  } else if (NIGHT && view === 'sawah-close') { // di pematang dekat orang-orangan
    galih.position.set(47.4, 0.50, 13.0); hendra.position.set(46.2, 0.50, 12.2); // di luar frame close
  } else if (NIGHT && view === 'sekolah-kelas') {
    // 12 tokoh duduk di 6 meja ganda kelas tengah, 2 per meja.
    ensureSekolahEnsemble().forEach(ch => { ch.visible = true; });
    let i = 0;
    for (const dz of SEKOLAH.deskRows) for (const dx of SEKOLAH.deskCols)
      for (const s of [-1, 1])
        sekolahEnsemble[i++].position.set(dx + s * 0.38, SEKOLAH.classY, dz + 0.52);
    galih.visible = hendra.visible = sari.visible = false;
  } else if (NIGHT && view === 'sekolah-capacity') {
    // 12 tokoh dua baris di halaman menghadap kamera timur laut.
    ensureBridgeEnsemble().forEach(ch => { ch.visible = true; });
    const byName = {};
    bridgeEnsemble.forEach(ch => { byName[ch.name.replace('jembatan-ensemble-', '')] = ch; });
    const front = [galih, hendra, sari, byName.darma, byName.wiryo, byName.dedi];
    const back = [byName.lastri, byName.tini, byName.painem, byName.rani,
      byName.karto, byName.dimas];
    front.forEach((ch, i) => ch.position.set(-21.55 + i * 0.92, SEKOLAH.yardY, -28.75));
    back.forEach((ch, i) => ch.position.set(-21.09 + i * 0.92, SEKOLAH.yardY, -29.95));
    sari.visible = true;
  } else if (NIGHT && view === 'sekolah-wide') {
    galih.position.set(-8.2, 0, -30.1); hendra.position.set(-9.6, 0, -28.35);
  } else if (NIGHT && view === 'sekolah-medium') { // di halaman depan serambi, skala sama
    galih.position.set(-17.75, SEKOLAH.yardY, -29.45);
    hendra.position.set(-19.0, SEKOLAH.yardY, -29.15);
    sari.visible = true; sari.position.set(-20.35, SEKOLAH.classY, -31.5);
  } else if (NIGHT && view === 'sekolah-close') {
    galih.position.set(-17.9, SEKOLAH.yardY, -29.2);
    hendra.position.set(-16.7, SEKOLAH.yardY, -29.9);
  } else if (NIGHT && view === 'bengkel-capacity') {
    // 12 tokoh dua baris di area kerja menghadap kamera timur: depan
    // Galih/Hendra/Sari/Darma/Wiryo/Dedi, belakang Lastri/Tini/Painem/
    // Rani/Karto/Dimas digeser setengah jarak, kaki di lantai beton.
    ensureBridgeEnsemble().forEach(ch => { ch.visible = true; });
    const byName = {};
    bridgeEnsemble.forEach(ch => { byName[ch.name.replace('jembatan-ensemble-', '')] = ch; });
    const front = [galih, hendra, sari, byName.darma, byName.wiryo, byName.dedi];
    const back = [byName.lastri, byName.tini, byName.painem, byName.rani,
      byName.karto, byName.dimas];
    front.forEach((ch, i) => ch.position.set(-4.85, BENGKEL.floorY, -18.55 - i * 0.88));
    back.forEach((ch, i) => ch.position.set(-6.3, BENGKEL.floorY, -18.99 - i * 0.88));
    sari.visible = true;
  } else if (NIGHT && view === 'bengkel-wide') {
    galih.position.set(0.9, 0, -16.4); hendra.position.set(-0.9, 0, -18.2);
  } else if (NIGHT && view === 'bengkel-medium') { // di apron depan bengkel, skala sama
    galih.position.set(0.7, 0, -19.6); hendra.position.set(-1.1, 0, -18.6);
  } else if (NIGHT && view === 'bengkel-close') {
    galih.position.set(0.6, 0, -15.8); hendra.position.set(-0.7, 0, -16.6);
  } else if (NIGHT && view === 'sumur-capacity') {
    // 12 tokoh dua busur timur plaza menghadap kamera: busur depan
    // Galih/Hendra/Sari/Darma/Wiryo/Dedi, busur belakang Lastri/Tini/
    // Painem/Rani/Karto/Dimas, kaki di plaza y 0,04.
    ensureBridgeEnsemble().forEach(ch => { ch.visible = true; });
    const byName = {};
    bridgeEnsemble.forEach(ch => { byName[ch.name.replace('jembatan-ensemble-', '')] = ch; });
    const front = [galih, hendra, sari, byName.darma, byName.wiryo, byName.dedi];
    const back = [byName.lastri, byName.tini, byName.painem, byName.rani,
      byName.karto, byName.dimas];
    const arc = (list, r, angs) => list.forEach((ch, i) => {
      const a = angs[i] * Math.PI / 180;
      ch.position.set(WELL.x + r * Math.cos(a), 0.04, WELL.z + r * Math.sin(a));
    });
    arc(front, 2.7, [-36, -22, -7, 7, 22, 36]);
    arc(back, 3.9, [-30, -18, -6, 6, 18, 30]);
    sari.visible = true;
  } else if (NIGHT && view === 'sumur-wide') { // menyusuri gang ke sumur
    galih.position.set(-10.8, 0, -1.15); hendra.position.set(-12.7, 0, -1.85);
  } else if (NIGHT && view === 'sumur-medium') { // di bibir sumur, skala sama
    galih.position.set(-24.55, 0.04, -0.8); hendra.position.set(-24.55, 0.04, -2.2);
  } else if (NIGHT && view === 'sumur-close') {
    galih.position.set(-18.5, 0, -1.2); hendra.position.set(-19.5, 0, -1.9);
  } else if (NIGHT && view === 'jembatan-capacity') {
    // 12 tokoh dua baris di dek: selatan Galih/Hendra/Sari/Darma/Wiryo/
    // Dedi, utara Lastri/Tini/Painem/Rani/Karto/Dimas, kaki di arc dek.
    const xs = [29.4, 30.85, 32.3, 33.75, 35.2, 36.65];
    const south = [galih, hendra, sari];
    ensureBridgeEnsemble().forEach(ch => { ch.visible = true; });
    const byName = {};
    bridgeEnsemble.forEach(ch => { byName[ch.name.replace('jembatan-ensemble-', '')] = ch; });
    south.push(byName.darma, byName.wiryo, byName.dedi);
    const north = [byName.lastri, byName.tini, byName.painem, byName.rani,
      byName.karto, byName.dimas];
    south.forEach((ch, i) => ch.position.set(xs[i], jembatan.deckYAt(xs[i]), 12.68));
    north.forEach((ch, i) => ch.position.set(xs[i] + 0.72, jembatan.deckYAt(xs[i] + 0.72), 13.92));
    sari.visible = true;
  } else if (NIGHT && view === 'jembatan-wide') {
    galih.position.set(32.6, jembatan.deckYAt(32.6), 13.8);
    hendra.position.set(29.3, jembatan.deckYAt(29.3), 12.85);
  } else if (NIGHT && view === 'jembatan-medium') { // di dek, skala sama
    galih.position.set(30.75, jembatan.deckYAt(30.75), 12.82);
    hendra.position.set(34.35, jembatan.deckYAt(34.35), 13.95);
  } else if (NIGHT && view === 'jembatan-close') {
    galih.position.set(40.6, 0.49, 13.9); hendra.position.set(41.5, 0.49, 12.8);
  } else if (NIGHT && view === 'musala-capacity') {
    positionEnsemble('musala');
    ensemble.forEach(ch => { if (ch.name !== 'ensemble-sari') ch.visible = true; });
    sari.visible = true;
    galih.position.set(15.15, 0.18, 17.23); sari.position.set(15.15, 0.18, 18.08);
    hendra.position.set(16.95, 0.18, 17.23);
  } else if (NIGHT && view === 'musala-wide') {
    galih.position.set(8.6, 0, 18.15); hendra.position.set(7.4, 0, 18.9);
  } else if (NIGHT && view === 'musala-medium') { // di halaman depan serambi, skala sama
    galih.position.set(11.95, 0, 17.95); hendra.position.set(11.95, 0, 19.05);
  } else if (NIGHT && view === 'musala-close') {
    galih.position.set(4.5, 0, 15.5); hendra.position.set(4.2, 0, 14.2);
  } else if (NIGHT && view === 'pos-capacity') {
    positionEnsemble('pos');
    ensemble.forEach(ch => { ch.visible = true; });
    galih.position.set(4.35, 0.55, 16.9); hendra.position.set(4.35, 0.55, 17.62);
  } else if (NIGHT && view === 'pos-wide') {
    galih.position.set(0.8, 0, 14.2); hendra.position.set(-0.6, 0, 15.4);
  } else if (NIGHT && view === 'pos-medium') { // di jalan depan pos, skala sama
    galih.position.set(1.9, 0, 17.6); hendra.position.set(1.9, 0, 18.9);
  } else if (NIGHT && view === 'pos-close') {
    galih.position.set(-2.4, 0, 12.4); hendra.position.set(-2.6, 0, 13.6);
  } else if (NIGHT && view === 'wide') {
    galih.position.set(1.05, 0, -7.1 + 0.3 * Math.sin(t * 0.45));
    hendra.position.set(-0.95, 0, -6.3);
  } else if (NIGHT && view === 'medium') { // two-shot sejajar di jalan depan warung
    galih.position.set(1.5, 0, -5.0); hendra.position.set(-0.18, 0, -5.0); // skala sama
  } else if (view === 'close') {
    galih.position.set(-2.6, 0, -8.6); hendra.position.set(-2.8, 0, -7.6);
  } else {
    galih.position.set(0.9, 0, -4.4 + 0.35 * Math.sin(t * 0.45));
    hendra.position.set(-1.0, 0, -3.4);
  }
  if (view !== 'sekolah-kelas') galih.visible = hendra.visible = true;
  const v = VIEWS[view];
  if (scene.fog) scene.fog.density = view === 'kampung-wide' ? 0.0022 : WAKTU === 'pagi' ? 0.0055 : WAKTU === 'sore' ? 0.0065 : 0.015;
  if (polishGroup) polishGroup.traverse(o => {
    if (o.name === 'kabut-polish') o.visible = view !== 'kampung-wide';
  });
  camera.position.set(...v.eye); camera.lookAt(...v.tgt);
  for (const ch of [galih, hendra, sari, ...(ensemble || []), ...(bridgeEnsemble || []), ...(sekolahEnsemble || [])]) {
    const c = ch.userData.card;
    c.rotation.y = Math.atan2(camera.position.x - ch.position.x, camera.position.z - ch.position.z);
  }
  const t0 = performance.now();
  if (gradePass) gradePass(frame); else renderer.render(scene, camera);
  return { ms: performance.now() - t0,
    groups: worldGroup.children.map(o => o.name || o.type) };
};
renderer.toneMappingExposure = NIGHT ? 1.0 : 0.82;
mark('langit+vignette');
if (PROFIL) console.log('PROFIL ' + JSON.stringify(_marks));
// Render per frame GitHub Actions: ?view=legproof untuk proof langkah
// kaki, bawaan proof pengarahan lama.
const RENDER_VIEW = _params.get('view') === 'legproof' ? 'legproof'
  : _params.get('view') === 'ep2anim' ? 'ep2anim'
  : _params.get('view') === 'ep6anim' ? 'ep6anim'
  : _params.get('view') === 'ep8anim' ? 'ep8anim' : 'proof';
window.TOTAL_FRAMES = RENDER_VIEW === 'legproof' ? LEGPROOF_FRAMES
  : RENDER_VIEW === 'ep2anim' ? EP2_FRAMES
  : RENDER_VIEW === 'ep6anim' ? EP6_FRAMES
  : RENDER_VIEW === 'ep8anim' ? EP8_FRAMES : PROOF_FRAMES;
window.renderFrame = frame => window.renderStill(RENDER_VIEW, frame);
window.ready = true;
