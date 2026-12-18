// main.js — proof polesan Desa Kemang V3: set senja ramping di sekitar pos
// ronda, memakai ulang modul resmi v5 (char4 karakter v3, pos-ronda,
// textures, vegetation, walk) + rumah kit Roamwright. File set lama di
// tes-roamwright-desa-kemang tidak diubah; modul disalin ke proyek ini.
// Atribusi Roamwright (MIT): Enes TAYLAN — lihat vendor-roamwright/LICENSE.
import * as THREE from 'three';
import { createDaylightSky } from 'roamwright/rendering/daylight-sky.js';
import { createHouseKit } from 'roamwright/geometry/house-kit.js';
import { createHouseKitMaterials, createHouseKitMeshes } from 'roamwright/rendering/house-kit-meshes.js';
import { createNoise } from 'roamwright/math/noise.js';
import { createRenderContext } from 'roamwright/rendering/context.js';
import { createUnitShapes } from 'roamwright/geometry/primitives.js';
import { mulberry32, createHash } from 'roamwright/math/random.js';
import { broadleafTree, acaciaTree, palmTree, shrub } from './vegetation.js';
import { drawChar4, CHAR4_CANVAS } from './char4.js';
import { drawGalihBack } from './backview.js';
import { buildPosRonda } from './pos-ronda.js';
import { roadTexture, yardTexture, plasterTexture, bambooTexture, tileTexture } from './textures.js';
import { createPolish, POLISH_FRAMES } from './polish.js';

const _q = new URLSearchParams(location.search);
const FAST = _q.has('fast');
const canvas = document.getElementById('c');
const { renderer, camera, scene, worldGroup } = createRenderContext(canvas, { fov: 42 });
renderer.setSize(1080, 1920, false);
camera.aspect = 1080 / 1920; camera.updateProjectionMatrix();

const seed = 17, random = mulberry32(seed), noise = createNoise(seed);
const hash = createHash(seed), shapes = createUnitShapes(noise.fbm);
const mat = (c, r = 0.95) => new THREE.MeshStandardMaterial({ color: c, roughness: r });

// ---- langit senja: oranye-ungu, matahari barat laut rendah ----
// (parameter keluarga ?senja set v5, arah matahari digeser ke barat laut
// supaya glow terbaca di ujung jalan utara pada establishing.)
const rig = createDaylightSky({ scene, renderer, noise,
  sky: { zenith: [0.13, 0.18, 0.42], horizon: [0.90, 0.46, 0.30],
    ground: [0.16, 0.12, 0.10], cloudColor: [0.95, 0.58, 0.45],
    sunGlow: [1.0, 0.55, 0.25], sunDir: [-0.58, 0.09, 0.72],
    cloudCover: 0.55, stars: 0.05, width: 1024, height: 512 },
  sunPosition: [-34, 7, 42], sunColor: 0xff9a4e, sunIntensity: 1.65,
  skyColor: 0x7a6a9a, groundColor: 0x4a3423, hemiIntensity: 0.55,
  shadowRadius: 34, shadowFar: 120, staticShadows: false, shadowMapSize: FAST ? 1024 : 2048,
  fogColor: 0x8a6470, fogDensity: 0.0095 });
rig.sun.shadow.intensity = 0.85;

// ---- tanah: jalan koridor utara-selatan + halaman bertekstur ----
function planeTex(w, d, tex, x, z, y = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d),
    new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex.userData.bump,
      bumpScale: 0.55, roughness: 0.97 }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true;
  worldGroup.add(m); return m;
}
function plane(w, d, c, x, z, y = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat(c));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true;
  worldGroup.add(m); return m;
}
planeTex(90, 120, yardTexture(31), 0, 8, -0.02);
planeTex(4.6, 120, roadTexture(23), 0, 8, 0);
plane(0.5, 120, 0x7d6c4f, -2.55, 8, 0.005);
plane(0.5, 120, 0x7d6c4f, 2.55, 8, 0.005);

// ---- gunung berlapis di belakang (siluet ungu kena fog) ----
function ridge(z, baseY, peaks, color, xOff = 0) {
  const shape = new THREE.Shape();
  shape.moveTo(-90, -2);
  peaks.forEach(([x, y]) => shape.lineTo(x, y));
  shape.lineTo(90, -2); shape.closePath();
  const m = new THREE.Mesh(new THREE.ShapeGeometry(shape),
    new THREE.MeshBasicMaterial({ color, fog: true, side: THREE.DoubleSide }));
  m.position.set(xOff, baseY, z); worldGroup.add(m); return m;
}
ridge(72, 0, [[-70, 8], [-52, 13], [-44, 16], [-33, 12], [-22, 15], [-12, 11], [-2, 19], [8, 14], [18, 12], [28, 16], [38, 17], [50, 12], [60, 10], [72, 13], [82, 14]], 0x3a2c4c, 14);
ridge(54, 0, [[-70, 4.5], [-50, 7], [-38, 9.5], [-27, 6.5], [-16, 8.5], [-5, 6], [4, 10.5], [14, 7.5], [24, 6.5], [35, 9], [46, 10], [58, 7], [72, 5.5]], 0x46324a, 8);

// ---- rumah kampung dua sisi jalan (kit Roamwright, gaya v5) ----
const styles = { kampung: { material: 'wall', storey: 2.9, timber: 0, jetty: 0,
  shutters: 0.35, shops: 0, balconies: 0, windowW: 0.9, windowH: 1.2,
  frame: 0x5a4230, door: 0x4a3423, trim: 0xe8dcc4 } };
const houseKit = createHouseKit({ shapes, styles });
const materials = createHouseKitMaterials({ roughness: 0.92 });
{
  const plaster = plasterTexture(43);
  materials.wall.map = plaster;
  materials.wall.bumpMap = plaster.userData.bump; materials.wall.bumpScale = 0.45;
  materials.wall.color.set(0xb2a894);
  const genteng = tileTexture(11); materials.roof.map = genteng;
  materials.roof.bumpMap = genteng.userData.bump; materials.roof.bumpScale = 0.9;
  materials.wood.bumpMap = bambooTexture(47).userData.bump; materials.wood.bumpScale = 0.35;
}
const { kitMeshes } = createHouseKitMeshes({ materials });
const linear = hex => new THREE.Color(hex).toArray();
const houses = [
  [7.6, 6.5, -Math.PI / 2, 0xdfe6da, 0x8a4430],
  [7.6, 14.5, -Math.PI / 2, 0xe9d8e8, 0x6e4a3a],   // tetangga selatan pos
  [7.6, 22.5, -Math.PI / 2, 0xe2d4b8, 0x8a4430],   // tetangga utara pos
  [-7.6, 2.5, Math.PI / 2, 0xf2e4bc, 0x9c4a32],
  [-7.6, 10.5, Math.PI / 2, 0xe6dcc8, 0x7a4a34],
  [-7.6, 18.5, Math.PI / 2, 0xdce4d2, 0x6e4a3a],   // seberang pos ronda
  [-7.6, 26.5, Math.PI / 2, 0xf0e0cc, 0x9c4a32],
];
const wallTints = [0xa89e8e, 0x948a7a, 0x8d8576, 0x9c9280, 0x828a7e, 0xa19682, 0x948c7e];
const glassVariants = [0.95, 0.7, 1.15, 0.6, 1.0, 0.85, 0.55].map(k =>
  new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25,
    emissive: 0xcc7722, emissiveIntensity: k }));
houses.forEach(([x, z, rot, wall, roof], i) => {
  const spec = { x, y: 0, z, w: 6.4, d: 5.2, h: 2.9, n: 1, rot, rise: 1.5,
    form: 'gable', style: 'kampung', col: linear(wall), rc: linear(roof),
    brick: linear(0xa37658), party: [0, 0, 0], seed: seed * 31 + i,
    streetLit: true, shop: false, door: { w: 1.0, h: 2.1 } };
  const g = new THREE.Group(); g.name = 'rumah-' + i;
  const wallMat = materials.wall.clone();
  wallMat.color.set(wallTints[i % wallTints.length]);
  kitMeshes(houseKit.housesFromSpecs([spec]).kits, g,
    k => k === 'wall' ? wallMat : k === 'glass' ? glassVariants[i] : materials[k]);
  worldGroup.add(g);
});

// ---- pagar bambu sejajar jalan + gerbang ----
function fence(x, z0, z1, gates) {
  const g = new THREE.Group();
  const bambooTex = bambooTexture(47);
  const wood = new THREE.MeshStandardMaterial({ map: bambooTex,
    bumpMap: bambooTex.userData.bump, bumpScale: 0.4, color: 0xcbb894, roughness: 0.9 });
  const inGate = z => gates.some(gt => Math.abs(z - gt.z) < gt.hw);
  for (let z = z0; z <= z1; z += 0.9) {
    if (inGate(z)) continue;
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.95, 0.09), wood);
    p.position.set(x, 0.475, z); p.castShadow = true; g.add(p);
  }
  const cuts = [z0, ...gates.flatMap(gt => [gt.z - gt.hw, gt.z + gt.hw]), z1];
  for (const y of [0.35, 0.8]) {
    for (let i = 0; i < cuts.length; i += 2) {
      const a = cuts[i], b = cuts[i + 1];
      if (b - a < 0.2) continue;
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, b - a), wood);
      r.position.set(x, y, (a + b) / 2); r.castShadow = true; g.add(r);
    }
  }
  for (const gt of gates) for (const dz of [-gt.hw - 0.05, gt.hw + 0.05]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.13, 1.18, 0.13), mat(0x6e5133));
    p.position.set(x, 0.59, gt.z + dz); p.castShadow = true; g.add(p);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.12, 4), mat(0x8a4a30));
    cap.position.set(x, 1.24, gt.z + dz); cap.rotation.y = Math.PI / 4; g.add(cap);
  }
  worldGroup.add(g); return g;
}
fence(3.4, 1, 29, [{ z: 6.5, hw: 0.8 }, { z: 14.5, hw: 0.8 },
  { z: 18.5, hw: 2.35 }, { z: 22.5, hw: 0.8 }]); // bukaan lebar muka pos ronda
fence(-3.4, 1, 29, [{ z: 2.5, hw: 0.8 }, { z: 10.5, hw: 0.8 },
  { z: 18.5, hw: 0.8 }, { z: 26.5, hw: 0.8 }]);

// ---- pos ronda resmi v5 (kentongan, papan, lampu gantung) ----
const posRonda = buildPosRonda(true);
worldGroup.add(posRonda.group);
const lamps = [...posRonda.lamps];
lamps.forEach(l => { l.base *= 0.62; l.light.intensity = l.base; });

// ---- cahaya praktis: lampu jalan + lampu teras + halo ----
const poolTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.42)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();
const glowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,196,120,0.85)');
  grad.addColorStop(0.35, 'rgba(255,170,90,0.32)');
  grad.addColorStop(1, 'rgba(255,160,80,0)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();
function addGlow(parent, scale, opacity) {
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex,
    transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  spr.scale.setScalar(scale); parent.add(spr); return spr;
}
function porchLamp(x, z, real) {
  const g = new THREE.Group(); g.position.set(x, 2.45, z);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffb45e, emissiveIntensity: 1.9 }));
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.14, 12), mat(0x3a3f46, 0.6));
  cap.position.y = 0.13; g.add(bulb, cap);
  let light, base;
  if (real) { light = new THREE.PointLight(0xffb45e, 5.2, 9.5, 1.8); base = 5.2; g.add(light); }
  else {
    const poolMat = new THREE.MeshBasicMaterial({ map: poolTex, color: 0xffa050,
      transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending,
      depthWrite: false, fog: false });
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 6.4), poolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(-Math.sign(x) * 0.7, -2.42, 0); pool.renderOrder = 1; g.add(pool);
    light = { _v: 10, set intensity(v) { this._v = v; poolMat.opacity = 0.16 * v / 10; },
      get intensity() { return this._v; } };
    base = 10;
  }
  addGlow(g, 1.35, 0.30); addGlow(g, 3.2, 0.09).position.y = -0.04;
  worldGroup.add(g); lamps.push({ g, light, bulb, base }); return g;
}
porchLamp(4.12, 14.5, true); porchLamp(-4.12, 18.5, true);
porchLamp(4.12, 22.5, false); porchLamp(-4.12, 2.5, false); porchLamp(4.12, 6.5, false);
// lampu jalan dekat pos ronda (praktis utama adegan)
function streetLamp(x, z, real) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 4.3, 10), mat(0x3c4148, 0.6));
  pole.position.y = 2.15; pole.castShadow = true; g.add(pole);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.15, 8), mat(0x3c4148, 0.6));
  arm.rotation.z = Math.PI / 2 - 0.18; arm.position.set(-Math.sign(x) * 0.52, 4.32, 0); g.add(arm);
  const head = new THREE.Group(); head.position.set(-Math.sign(x) * 1.05, 4.22, 0); g.add(head);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.18, 14, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x2e4a3a, roughness: 0.55, side: THREE.DoubleSide }));
  head.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xffe2b0, emissive: 0xffb45e, emissiveIntensity: 3.2 }));
  bulb.position.y = -0.1; head.add(bulb);
  let light, base;
  if (real) { light = new THREE.PointLight(0xffb45e, 11, 13, 1.8); light.position.y = -0.16; base = 11; head.add(light); }
  else { light = { intensity: 8 }; base = 8; }
  addGlow(head, 1.7, 0.34).position.y = -0.1;
  addGlow(head, 4.0, 0.10).position.y = -0.1;
  worldGroup.add(g); lamps.push({ g: head, light, bulb, base }); return g;
}
streetLamp(2.95, 13.0, true); // timur jalan, selatan pos: terbaca di frame
// halo untuk lampu pos ronda
for (const l of posRonda.lamps) { addGlow(l.g, 1.25, 0.30).position.y = -0.3; addGlow(l.g, 3.0, 0.09).position.y = -0.3; }

// ---- tiang + kabel listrik menyusuri jalan (lapisan atas) ----
{
  const poleMat = mat(0x4a3a28, 0.9), wireMat = mat(0x1c1a20, 0.7);
  const tops = [];
  for (const z of [4, 12, 20, 28]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 6.2, 8), poleMat);
    p.position.set(-6.8, 3.1, z); p.castShadow = true; worldGroup.add(p);
    const cross = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.07, 0.07), poleMat);
    cross.position.set(-6.8, 5.85, z); worldGroup.add(cross);
    tops.push(z);
  }
  for (const dx of [-0.45, 0, 0.45]) {
    for (let i = 0; i < tops.length - 1; i++) {
      const a = new THREE.Vector3(-6.8 + dx, 5.85, tops[i]);
      const b = new THREE.Vector3(-6.8 + dx, 5.85, tops[i + 1]);
      const mid = a.clone().add(b).multiplyScalar(0.5); mid.y -= 0.55;
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
      const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.016, 5), wireMat);
      worldGroup.add(wire);
    }
  }
}

// ---- vegetasi berlapis ----
const trees = [];
function plant(tree, x, z, scale) {
  tree.position.set(x, -0.05, z); tree.scale.setScalar(scale);
  worldGroup.add(tree); trees.push(tree); return tree;
}
plant(broadleafTree(53, 6.1), -6.9, 16.5, 0.85);
plant(broadleafTree(41, 5.8), 5.9, 10.6, 0.85);
plant(broadleafTree(131, 6.2), 7.3, 26.2, 0.8);
plant(broadleafTree(71, 6.4), -5.5, 27.5, 1.0);
plant(acaciaTree(97, 7.0), 7.6, 38.5, 0.85);   // ujung jalan utara, digeser timur
plant(broadleafTree(103, 6.8), -7.2, 32.5, 0.95);
plant(palmTree(137, 6.6), 5.2, 3.8, 0.8);
[[3.9, 12.4], [-3.9, 8.2], [3.9, 21.4], [-3.9, 20.6], [-3.9, 13.4], [3.9, 4.6]]
  .forEach(([x, z], i) => plant(shrub(200 + i * 7, 1.05), x, z, 1.05));

// jemuran di halaman timur selatan pos (hidup, bukan prop warung)
const clothes = [];
{
  const g = new THREE.Group(); g.position.set(5.3, 0, 12.3); g.rotation.y = 0.25;
  for (const dx of [-1.1, 1.1]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.9, 8), mat(0x6e5133));
    p.position.set(dx, 0.95, 0); p.castShadow = true; g.add(p);
  }
  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 2.2, 6), mat(0x2a2a2e, 0.7));
  line.rotation.z = Math.PI / 2; line.position.y = 1.82; g.add(line);
  const cols = [0xd8cfc0, 0x7a9ab8, 0xc46a5a];
  cols.forEach((c, i) => {
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.7, 1, 3),
      new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, side: THREE.DoubleSide }));
    cloth.geometry.translate(0, -0.35, 0);
    cloth.position.set(-0.7 + i * 0.68, 1.82, 0); cloth.castShadow = true;
    g.add(cloth); clothes.push(cloth);
  });
  worldGroup.add(g);
}

// ---- bank kabut lembut DI BELAKANG tokoh (utara pos, ujung jalan) ----
const fogBanks = [];
{
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,0.85)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0.35)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 128, 128);
  const fogTex = new THREE.CanvasTexture(c);
  [[-1.5, 1.1, 27, 13, 0.16], [2.5, 0.9, 30, 16, 0.20], [0, 1.4, 35, 20, 0.24],
   [6, 1.0, 24, 10, 0.12]].forEach(([x, y, z, s, o]) => {
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: fogTex,
      color: 0xc8988a, transparent: true, opacity: o, depthWrite: false, fog: false }));
    spr.position.set(x, y, z); spr.scale.set(s, s * 0.32, 1);
    spr.userData = { x0: x, o0: o };
    worldGroup.add(spr); fogBanks.push(spr);
  });
}

// ---- Kang Galih v3 resmi (char4), kartu opak, bayangan kontak ----
function rimTextureOf(src) {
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
const charTexCache = new Map();
function charCanvas(o = {}) {
  const c = document.createElement('canvas');
  c.width = CHAR4_CANVAS.width * 0.8; c.height = CHAR4_CANVAS.height * 0.8;
  const g = c.getContext('2d'); g.setTransform(0.8, 0, 0, 0.8, 0, 0);
  if (o.view === 'back') drawGalihBack(g, o);
  else drawChar4(g, { who: o.who || 'galih', expr: o.expr || 'smile', blink: o.blink || 0,
    gazeX: o.gazeX || 0, gazeY: o.gazeY || 0, turn: o.turn || 0,
    headTilt: o.headTilt || 0, walk: o.walk || null, bob: o.bob || 0,
    armL: o.armL, armR: o.armR, elbowL: o.elbowL, elbowR: o.elbowR });
  const tmp = document.createElement('canvas');
  tmp.width = c.width; tmp.height = c.height;
  tmp.getContext('2d').drawImage(c, 0, 0);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, c.width, c.height);
  g.filter = 'saturate(0.78) brightness(0.99)';
  g.drawImage(tmp, 0, 0); g.filter = 'none';
  g.globalCompositeOperation = 'source-atop';
  const grad = g.createLinearGradient(c.width * 0.85, 0, c.width * 0.15, c.height);
  grad.addColorStop(0, 'rgba(255,186,110,0.05)');
  grad.addColorStop(0.5, 'rgba(255,186,110,0.01)');
  grad.addColorStop(1, 'rgba(24,36,66,0.16)');
  g.fillStyle = grad; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'source-over';
  return c;
}
function charTexture(o = {}) {
  // V3: bucket HALUS. V2 meng-cache pose dengan bucket kasar (fase
  // langkah 1/24, bahu/lengan/kepala 1/4, bob 4 unit) sehingga gerak
  // tokoh melompat antar-pose = rasa robotik utama. Sekarang fase 1/72,
  // amp/pose 1/24, bob 1 unit: gerak nyaris kontinu per frame.
  const bucket = (v, n = 24) => Math.round((v || 0) * n) / n;
  const w = o.walk && o.walk.amp > 0.01 ? {
    phase: Math.round((((o.walk.phase % 1) + 1) % 1) * 72) / 72,
    amp: bucket(o.walk.amp),
    lateral: bucket(o.walk.lateral || 0, 12),
  } : null;
  const bob = Math.round(o.bob || 0);
  const key = [o.who || 'galih', o.view || 'front', o.expr || 'smile',
    bucket(o.blink, 12), bucket(o.gazeX, 12), bucket(o.gazeY, 12),
    bucket(o.turn, 12), bucket(o.headTilt), bucket(o.armRaise),
    bucket(o.shoulder), bucket(o.headTurn), bucket(o.bandSway, 40),
    bucket(o.hemSway, 2), bucket(o.breath, 12),
    o.armL ? 'aL' + o.armL.map(v => Math.round(v / 6)).join(',') : '',
    o.armR ? 'aR' + o.armR.map(v => Math.round(v / 6)).join(',') : '',
    w ? `w${w.phase},${w.amp},${w.lateral}` : '', bob].join('|');
  if (!charTexCache.has(key)) {
    const tex = new THREE.CanvasTexture(charCanvas({ ...o,
      blink: bucket(o.blink, 12), gazeX: bucket(o.gazeX, 12),
      gazeY: bucket(o.gazeY, 12), turn: bucket(o.turn, 12),
      headTilt: bucket(o.headTilt), walk: w, bob,
      armRaise: bucket(o.armRaise), shoulder: bucket(o.shoulder),
      headTurn: bucket(o.headTurn), bandSway: bucket(o.bandSway, 40),
      hemSway: bucket(o.hemSway, 2), breath: bucket(o.breath, 12) }));
    tex.colorSpace = THREE.SRGBColorSpace;
    charTexCache.set(key, tex);
  }
  return charTexCache.get(key);
}
function makeGalih() {
  const h = 1.75;
  const c = charCanvas({ expr: 'smile' });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(
    h * CHAR4_CANVAS.width / CHAR4_CANVAS.designHeight,
    h * CHAR4_CANVAS.height / CHAR4_CANVAS.designHeight),
    new THREE.MeshBasicMaterial({ map: charTexture({ expr: 'smile' }),
      transparent: true, alphaTest: 0.45, color: 0xf2ddc4,
      depthWrite: true, fog: false, toneMapped: false, side: THREE.DoubleSide }));
  m.geometry.translate(0, h * ((CHAR4_CANVAS.height / 2 - CHAR4_CANVAS.padBottom)
    / CHAR4_CANVAS.designHeight), 0);
  m.castShadow = true;
  const rim = new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({
    map: rimTextureOf(c), transparent: true, opacity: 0.30,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
    toneMapped: false, side: THREE.DoubleSide }));
  rim.position.z = -0.02; rim.scale.setScalar(1.015); rim.renderOrder = 3;
  m.add(rim);
  const grp = new THREE.Group(); grp.add(m); grp.userData.card = m;
  grp.userData.setPose = o => { m.material.map = charTexture(o); };
  // pool hangat + bayangan kontak lembut dua lapis: kaki menapak
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.45),
    new THREE.MeshBasicMaterial({ map: poolTex, color: 0xff9a4e, transparent: true,
      opacity: 0.17, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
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
  // bayangan panjang senja menjauhi lampu jalan/pos (ke barat daya):
  // bidang gelap memanjang dari kaki, arah diatur polish per posisi.
  const longShadow = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 3.4),
    new THREE.MeshBasicMaterial({ map: poolTex, color: 0x0a0d1c, transparent: true,
      opacity: 0.34, depthWrite: false, fog: false }));
  longShadow.rotation.x = -Math.PI / 2; longShadow.renderOrder = 1;
  const lsPivot = new THREE.Group(); lsPivot.add(longShadow);
  longShadow.position.set(0, 0.014, 1.55);
  grp.add(lsPivot);
  grp.userData.rim = rim; grp.userData.longShadow = lsPivot;
  grp.userData.pool = pool;
  worldGroup.add(grp); return grp;
}
const galih = makeGalih();


// ---- detail set hidup v2: pot, sepeda, kayu, ember, papan jalan ----
{
  const potMat = mat(0x9a5638, 0.9), leafMat = mat(0x3f6b3a, 0.95);
  const pot = (x, z, sc = 1) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(sc);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.15, 0.34, 12), potMat);
    body.position.y = 0.17; body.castShadow = true; g.add(body);
    const rimP = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.07, 12), potMat);
    rimP.position.y = 0.36; g.add(rimP);
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.5, 6), leafMat);
      leaf.position.set(Math.cos(a) * 0.1, 0.58, Math.sin(a) * 0.1);
      leaf.rotation.set(Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55);
      leaf.castShadow = true; g.add(leaf);
    }
    worldGroup.add(g);
  };
  pot(3.85, 15.2); pot(3.85, 21.9, 1.15); pot(-3.85, 17.6); pot(-3.85, 12.1, 0.9);
  pot(4.0, 10.2, 0.85); pot(-4.0, 23.4, 1.1); pot(3.9, 6.9);
  // sepeda sandar pagar barat dekat pos
  const bike = new THREE.Group(); bike.position.set(-3.15, 0, 20.8); bike.rotation.y = 0.12;
  const tyre = mat(0x22242a, 0.7), frameM = mat(0x7a2e2e, 0.5);
  for (const dz of [-0.52, 0.52]) {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.028, 8, 24), tyre);
    wheel.position.set(0, 0.34, dz); wheel.castShadow = true; bike.add(wheel);
    for (let i = 0; i < 3; i++) {
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.64, 5), mat(0xb8bcc2, 0.4));
      spoke.position.set(0, 0.34, dz); spoke.rotation.x = i * Math.PI / 3; bike.add(spoke);
    }
  }
  const tube = (a, b) => {
    const d = new THREE.Vector3().subVectors(b, a), len = d.length();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, len, 7), frameM);
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    m.castShadow = true; bike.add(m);
  };
  tube(new THREE.Vector3(0, 0.34, -0.52), new THREE.Vector3(0, 0.78, -0.18));
  tube(new THREE.Vector3(0, 0.78, -0.18), new THREE.Vector3(0, 0.72, 0.38));
  tube(new THREE.Vector3(0, 0.72, 0.38), new THREE.Vector3(0, 0.34, 0.52));
  tube(new THREE.Vector3(0, 0.34, -0.52), new THREE.Vector3(0, 0.38, 0.02));
  tube(new THREE.Vector3(0, 0.38, 0.02), new THREE.Vector3(0, 0.72, 0.38));
  tube(new THREE.Vector3(0, 0.38, 0.02), new THREE.Vector3(0, 0.78, -0.18));
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.26), mat(0x4a3423, 0.8));
  saddle.position.set(0, 0.82, -0.2); bike.add(saddle);
  const bars = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.44, 7), mat(0x8a8f96, 0.4));
  bars.rotation.z = Math.PI / 2; bars.position.set(0, 0.86, 0.42); bike.add(bars);
  bike.rotation.z = 0.10; worldGroup.add(bike);
  // tumpukan kayu bakar + ember di halaman timur
  const logMat = mat(0x7a5a38, 0.95);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.85, 9), logMat);
    log.rotation.x = Math.PI / 2;
    log.position.set(4.55 + (i - (3 - r) / 2) * 0.2, 0.1 + r * 0.17, 12.9);
    log.castShadow = true; worldGroup.add(log);
  }
  const ember = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.36, 14, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x2e6b8a, roughness: 0.6, side: THREE.DoubleSide }));
  ember.position.set(-3.8, 0.18, 15.0); ember.castShadow = true; worldGroup.add(ember);
  // papan nama jalan kayu
  const signC = document.createElement('canvas'); signC.width = 512; signC.height = 128;
  const sg = signC.getContext('2d');
  sg.fillStyle = '#4a3423'; sg.fillRect(0, 0, 512, 128);
  sg.strokeStyle = '#e8dcc4'; sg.lineWidth = 6; sg.strokeRect(10, 10, 492, 108);
  sg.fillStyle = '#f2e8d0'; sg.font = '700 52px system-ui, sans-serif';
  sg.textAlign = 'center'; sg.fillText('JL. KEMANG', 256, 84);
  const signTex = new THREE.CanvasTexture(signC); signTex.colorSpace = THREE.SRGBColorSpace;
  const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 2.0, 8), mat(0x5a4230));
  signPost.position.set(2.95, 1.0, 8.6); signPost.castShadow = true; worldGroup.add(signPost);
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.29, 0.04),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.9 }));
  signBoard.position.set(2.95, 1.78, 8.6); signBoard.rotation.y = -0.5;
  signBoard.castShadow = true; worldGroup.add(signBoard);
}

// ---- warga latar hidup (tanpa dialog): Bu Sari menyapu, Pak Hendra
// pulang bawa belanjaan, Dimas lari kecil di ujung jalan ----
function makeWarga(who, h) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(
    h * CHAR4_CANVAS.width / CHAR4_CANVAS.designHeight,
    h * CHAR4_CANVAS.height / CHAR4_CANVAS.designHeight),
    new THREE.MeshBasicMaterial({ map: charTexture({ who, expr: 'smile' }),
      transparent: true, alphaTest: 0.45, color: 0xe8d2b8,
      depthWrite: true, fog: false, toneMapped: false, side: THREE.DoubleSide }));
  m.geometry.translate(0, h * ((CHAR4_CANVAS.height / 2 - CHAR4_CANVAS.padBottom)
    / CHAR4_CANVAS.designHeight), 0);
  m.castShadow = true;
  const grp = new THREE.Group(); grp.add(m); grp.userData.card = m;
  grp.userData.setPose = o => { m.material.map = charTexture({ who, ...o }); };
  const soft = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.62),
    new THREE.MeshBasicMaterial({ map: poolTex, color: 0x05080f, transparent: true,
      opacity: 0.45, depthWrite: false, fog: false }));
  soft.rotation.x = -Math.PI / 2; soft.position.y = 0.016; soft.renderOrder = 2;
  grp.add(soft); worldGroup.add(grp); return grp;
}
const sari = makeWarga('sari', 1.62);
const hendra = makeWarga('hendra', 1.72);
const dimas = makeWarga('dimas', 1.18);
// sapu lidi Bu Sari (menempel tangan, digerakkan polish)
const broom = new THREE.Group();
{
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.25, 7), mat(0x8a6a3a));
  stick.position.y = -0.4; broom.add(stick);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 9), mat(0xb89a58, 1));
  head.position.y = -1.18; head.rotation.x = Math.PI; broom.add(head);
}
worldGroup.add(broom);
// kantong belanja Pak Hendra
const bag = new THREE.Group();
{
  const sack = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, 0.24), mat(0xc46a3a, 0.9));
  sack.position.y = -0.28; sack.castShadow = true; bag.add(sack);
  const greens = new THREE.Mesh(new THREE.SphereGeometry(0.15, 9, 7), mat(0x4a7d3a, 0.95));
  greens.position.y = -0.02; greens.scale.y = 0.7; bag.add(greens);
}
worldGroup.add(bag);

// ---- daun foreground blur di tepi frame (lapisan depan) ----
// Siluet daun gelap digambar + blur di kanvas, menempel kamera; opasitas
// diatur per shot di polish.js. Bukan partikel titik.
const fgLeaf = (() => {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920;
  const g = c.getContext('2d');
  let s = 987; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const leaf = (x, y, len, ang, col) => {
    g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = col;
    g.beginPath(); g.ellipse(len / 2, 0, len / 2, len * 0.16, 0, 0, Math.PI * 2); g.fill();
    g.restore();
  };
  const cluster = (cx, cy, spread, n, baseAng) => {
    for (let i = 0; i < n; i++) {
      const a = baseAng + (rnd() - 0.5) * 1.5;
      leaf(cx + (rnd() - 0.5) * spread, cy + (rnd() - 0.5) * spread,
        150 + rnd() * 200, a, `rgba(${18 + rnd() * 22},${30 + rnd() * 26},${22 + rnd() * 18},${0.75 + rnd() * 0.25})`);
    }
  };
  cluster(-110, 30, 260, 20, 0.7);       // kiri atas
  cluster(1190, 120, 240, 14, 2.5);      // kanan atas
  cluster(-140, 1840, 300, 16, -0.5);    // kiri bawah
  cluster(1210, 1900, 280, 12, 3.6);     // kanan bawah
  const blurred = document.createElement('canvas');
  blurred.width = 1080; blurred.height = 1920;
  const bg = blurred.getContext('2d');
  bg.filter = 'blur(18px)'; bg.drawImage(c, 0, 0); bg.filter = 'none';
  const tex = new THREE.CanvasTexture(blurred);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.51, 0.905),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.8,
      depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
  m.position.set(0, 0, -1.16); m.renderOrder = 40;
  scene.add(camera); camera.add(m);
  return m;
})();

// ---- grade senja sinematik: bloom lampu, filmic, split-tone, vignette ----
renderer.toneMapping = THREE.NoToneMapping;
const rtScene = new THREE.WebGLRenderTarget(1080, 1920,
  { type: THREE.HalfFloatType, samples: FAST ? 0 : 2 });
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
    uExposure: { value: 0.99 }, uFrame: { value: 0 } },
  fragmentShader: `varying vec2 vUv;
    uniform sampler2D tScene; uniform sampler2D tBloom;
    uniform float uExposure; uniform float uFrame;
    vec3 aces(vec3 x){
      return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
    }
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    void main(){
      vec3 c = texture2D(tScene, vUv).rgb;
      c += texture2D(tBloom, vUv).rgb * 0.34;
      c = aces(c * uExposure);
      c = pow(c, vec3(0.4545));
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, 1.0);
      c = mix(c, c * c * (3.0 - 2.0 * c), 0.16);
      // split-tone senja: bayangan ungu-biru, highlight oranye hangat
      c += vec3(0.014, 0.006, 0.034) * pow(1.0 - l, 2.0);
      c *= mix(vec3(1.0), vec3(1.045, 0.99, 0.94), smoothstep(0.45, 0.95, l));
      float d = distance(vUv, vec2(0.5, 0.46));
      c *= 1.0 - 0.40 * smoothstep(0.42, 0.95, d);
      float g = hash(vUv * vec2(1080.0, 1920.0) + uFrame * 17.31) - 0.5;
      c += g * 0.013 * (0.35 + 0.65 * (1.0 - l));
      gl_FragColor = vec4(c, 1.0);
    }` });
const pass = (m, target) => {
  quad.material = m; renderer.setRenderTarget(target);
  renderer.render(quadScene, quadCam);
};
function gradePass(frame) {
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
}

if (FAST) {
  // Mode render cepat lokal: 2 point light sungguhan saja (lampu depan
  // pos + lampu jalan), sisanya pool/glow palsu; bump dimatikan.
  // Bayangan dibekukan 15 frame, MSAA RT mati (lihat di atas).
  lamps.forEach((l, i) => {
    if (l.light.isPointLight && i !== 0 && !l.g.name.includes('head')) {
      // lampu pos kedua + teras: matikan cahaya sungguhan
      if (l.base < 10) l.light.visible = false;
    }
  });
  scene.traverse(o => {
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    ms.forEach(m => { if (m && m.bumpMap) { m.bumpMap = null; m.needsUpdate = true; } });
  });
}
if (_q.has('lambert')) scene.traverse(o => {
  const conv = m => {
    if (!m || !m.isMeshStandardMaterial) return m;
    const l = new THREE.MeshLambertMaterial({ map: m.map || null,
      color: m.color, emissive: m.emissive, emissiveMap: m.emissiveMap || null,
      emissiveIntensity: m.emissiveIntensity, transparent: m.transparent,
      opacity: m.opacity, alphaTest: m.alphaTest, side: m.side,
      vertexColors: m.vertexColors, fog: m.fog });
    return l;
  };
  o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material);
});
if (_q.has('noshadow')) { renderer.shadowMap.enabled = false;
  scene.traverse(o => { const ms = Array.isArray(o.material) ? o.material : [o.material];
    ms.forEach(m => { if (m) m.needsUpdate = true; }); }); }
if (_q.has('noaniso')) scene.traverse(o => {
  const ms = Array.isArray(o.material) ? o.material : [o.material];
  ms.forEach(m => { if (m) for (const k in m) { const v = m[k];
    if (v && v.isTexture) v.anisotropy = 1; } }); });
if (_q.has('notrees')) trees.forEach(t => { t.visible = false; });
if (_q.has('nohouse')) worldGroup.children.forEach(o => { if (o.name.startsWith('rumah')) o.visible = false; });
const polish = createPolish({ galih, camera, scene, lamps, trees,
  posRonda, fogBanks, clothes, fgLeaf, sari, hendra, dimas, broom, bag });
window.TOTAL_FRAMES = POLISH_FRAMES;
if (FAST) renderer.shadowMap.autoUpdate = false;
window.renderFrame = frame => {
  if (FAST && frame % 15 === 0) renderer.shadowMap.needsUpdate = true;
  const t0 = performance.now();
  const info = polish.apply(frame);
  if (_q.has('nograde')) renderer.render(scene, camera); else gradePass(frame);
  return { ms: performance.now() - t0, ...info };
};
window.ready = true;
