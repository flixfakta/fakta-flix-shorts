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
import { createProof, PROOF_FRAMES } from './proof-anim.js';
import { roadTexture, yardTexture, plasterTexture, bambooTexture, tileTexture } from './textures.js';

// Varian malam: buka index.html?malam — grading malam di atas set yang sama,
// versi siang/subuh (tanpa parameter) tidak berubah sama sekali.
const NIGHT = new URLSearchParams(location.search).has('malam');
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
  const gateList = Array.isArray(gates) ? gates : [gates];
  const inGate = z => gateList.some(gz => Math.abs(z - gz) < 0.8);
  for (let z = z0; z <= z1; z += 0.9) {
    if (inGate(z)) continue;
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.95, 0.09), wood);
    p.position.set(x, 0.475, z); p.castShadow = true; g.add(p);
  }
  // rel pagar dipotong di tiap gerbang
  const cuts = [z0, ...gateList.flatMap(gz => [gz - 0.8, gz + 0.8]), z1];
  for (const y of [0.35, 0.8]) {
    for (let i = 0; i < cuts.length; i += 2) {
      const a = cuts[i], b = cuts[i + 1];
      if (b - a < 0.2) continue;
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, b - a), wood);
      r.position.set(x, y, (a + b) / 2); r.castShadow = true; g.add(r);
    }
  }
  for (const gz of gateList) for (const dz of [-0.85, 0.85]) { // tiang gerbang
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.13, 1.18, 0.13), mat(0x6e5133));
    p.position.set(x, 0.59, gz + dz); p.castShadow = true; g.add(p);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.12, 4), mat(0x8a4a30));
    cap.position.set(x, 1.24, gz + dz); cap.rotation.y = Math.PI / 4; g.add(cap);
  }
  worldGroup.add(g); return g;
}
mark('rumah');
const fenceE = fence(3.4, -14, 27, [-9.5, -1.5, 6.5, 14.5, 22.5, 25.6]);
const fenceW = fence(-3.4, -17, 27, [-13.5, -5.5, 2.5, 10.5, 18.5]);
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
lamps.push(...warung.lamps, ...setDetail.lamps);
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
      transparent: true, opacity: NIGHT ? 0.42 : 0.28,
      blending: THREE.AdditiveBlending, depthWrite: false }));
    spr.scale.setScalar(1.5); spr.position.y = -0.04;
    const wide = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex,
      transparent: true, opacity: NIGHT ? 0.13 : 0.07,
      blending: THREE.AdditiveBlending, depthWrite: false }));
    wide.scale.setScalar(3.6); wide.position.y = -0.04;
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
      seeds.push({ c: l.g.position, r: 0.14 + mrnd() * 0.34,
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
plant(acaciaTree(67, 6.6), 6.2, 18.0, 0.9);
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
  drawChar4(g, { who, expr: o.expr || 'smile', blink: o.blink || 0,
    gazeX: o.gazeX || 0, gazeY: o.gazeY || 0, turn: o.turn || 0,
    headTilt: o.headTilt || 0 });
  if (NIGHT) {
    // V5: kulit/baju tokoh agak jenuh kena grade hangat — desaturasi +
    // dinginkan sedikit di kanvasnya (desain v3 tidak diubah, hanya warna
    // cahaya malam), tetap hangat menyatu, tidak jadi abu.
    const tmp = document.createElement('canvas');
    tmp.width = c.width; tmp.height = c.height;
    tmp.getContext('2d').drawImage(c, 0, 0);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    g.filter = 'saturate(0.72) brightness(0.985)';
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
  const key = [who, o.expr || 'smile', bucket(o.blink), bucket(o.gazeX),
    bucket(o.gazeY), bucket(o.turn), bucket(o.headTilt)].join('|');
  if (!charTexCache.has(key)) {
    const tex = new THREE.CanvasTexture(charCanvas(who,
      { ...o, blink: bucket(o.blink), gazeX: bucket(o.gazeX),
        gazeY: bucket(o.gazeY), turn: bucket(o.turn), headTilt: bucket(o.headTilt) }));
    tex.colorSpace = THREE.SRGBColorSpace;
    charTexCache.set(key, tex);
  }
  return charTexCache.get(key);
}
function makeChar(who, expr) {
  const h = 1.75;
  const c = charCanvas(who, { expr });
  const tex = charTexture(who, { expr });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(
    h * CHAR4_CANVAS.width / CHAR4_CANVAS.designHeight,
    h * CHAR4_CANVAS.height / CHAR4_CANVAS.designHeight),
    // Malam: kartu ditint hangat-redup supaya menyatu dengan lampu teras,
    // tidak menyala putih seperti ditempel; tetap opak (alphaTest sama).
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.45,
      color: NIGHT ? 0xd0c0ac : 0xffffff,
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
  grp.userData.setFace = o => { m.material.map = charTexture(who, o); };
  if (NIGHT) {
    // pool cahaya hangat di kaki + bayangan kontak lembut dua lapis:
    // tokoh menapak di tanah, bukan melayang di atas elips hitam keras
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.45),
      new THREE.MeshBasicMaterial({ map: poolTex, color: 0xff9a4e, transparent: true,
        opacity: 0.15, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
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
if (NIGHT) {
  const rig = createDaylightSky({ scene, renderer, noise,
    sky: { zenith: [0.035, 0.085, 0.21], horizon: [0.15, 0.23, 0.41],
      ground: [0.03, 0.05, 0.09], cloudColor: [0.09, 0.14, 0.27],
      sunGlow: [0.45, 0.56, 0.80], sunDir: [-0.45, 0.55, 0.70],
      cloudCover: 0.62, stars: 0.35, width: 1024, height: 512 },
    sunPosition: [-30, 42, 38], sunColor: 0x9db8e8, sunIntensity: 0.55,
    skyColor: 0x33496e, groundColor: 0x2a2118, hemiIntensity: 0.6,
    shadowRadius: 34, shadowFar: 120, staticShadows: false,
    fogColor: 0x2c4066, fogDensity: 0.019 });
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
      uExposure: { value: 1.04 }, uFrame: { value: 0 } },
    fragmentShader: `varying vec2 vUv;
      uniform sampler2D tScene; uniform sampler2D tBloom;
      uniform float uExposure; uniform float uFrame;
      vec3 aces(vec3 x){
        return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
      }
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){
        vec3 c = texture2D(tScene, vUv).rgb;
        c += texture2D(tBloom, vUv).rgb * 0.34; // bloom lembut lampu/jendela
        c = aces(c * uExposure);
        c = pow(c, vec3(0.4545)); // linear -> sRGB aproksimasi
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = mix(vec3(l), c, 1.03); // saturasi
        c = mix(c, c * c * (3.0 - 2.0 * c), 0.16); // kontras S lembut
        // split-tone: bayangan teal-biru, highlight hangat
        c += vec3(0.008, 0.020, 0.036) * pow(1.0 - l, 2.0);
        c *= mix(vec3(1.0), vec3(1.03, 0.995, 0.95), smoothstep(0.45, 0.95, l));
        // vignette
        float d = distance(vUv, vec2(0.5, 0.46));
        c *= 1.0 - 0.42 * smoothstep(0.42, 0.95, d);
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
window.renderStill = (view, frame = 0) => {
  const t = frame / 30;
  if (view === 'proof') {
    if (!proof) initProof();
    proof.apply(frame);
    const t0 = performance.now();
    if (gradePass) gradePass(frame); else renderer.render(scene, camera);
    return { ms: performance.now() - t0,
      groups: worldGroup.children.map(o => o.name || o.type) };
  }
  doorPivot.rotation.y = 0.5 * (0.5 + 0.5 * Math.sin(t * 0.9)); // pintu membuka-menutup
  lamps.forEach((l, i) => { l.light.intensity = l.base + 1.6 * Math.sin(t * 7 + i * 1.7); });
  updateMoths(t);
  propGroups.cart.position.x = -4.1 + 0.25 * Math.sin(t * 0.5);
  mango.rotation.z = 0.012 * Math.sin(t * 0.8);
  warung.gantung.children.forEach((o, i) => { // rentengan sachet bergoyang halus
    if (o.name.startsWith('sachet')) o.rotation.x = 0.05 * Math.sin(t * 1.6 + i);
  });
  if (NIGHT && view === 'wide') {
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
  const v = VIEWS[view];
  camera.position.set(...v.eye); camera.lookAt(...v.tgt);
  for (const ch of [galih, hendra, sari]) {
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
window.TOTAL_FRAMES = PROOF_FRAMES;
window.renderFrame = frame => window.renderStill('proof', frame);
window.ready = true;
