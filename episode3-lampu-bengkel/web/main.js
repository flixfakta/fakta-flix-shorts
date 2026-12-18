// Episode 3 Desa Kemang "Lampu Bengkel Mas Dedi" — STILLS gerbang
// persetujuan bos (18 Des 2026). Bukan render episode. Gaya proof v3:
// kamera lambat bernafas, shot ditahan, tampak belakang/over-shoulder,
// cahaya praktis, grading filmic. Set bengkel v5 (buildBengkel) +
// karakter v3 (char4/backview). VO bos 94,44 dtk, 25 kalimat.
// Atribusi Roamwright (MIT): Enes TAYLAN.
import * as THREE from 'three';
import { drawChar4, CHAR4_CANVAS } from './char4.js';
import { drawGalihBack } from './backview.js';
import { buildBengkel, BENGKEL } from './bengkel.js';
// Set resmi Desa Kemang v5 (modul asli tes-roamwright-desa-kemang,
// disalin persis 18 Des malam setelah bos menangkap still kilas balik
// memakai sekolah/jembatan versi sederhana — konsistensi denah aturan).
import { buildSekolah } from './sekolah.js';
import { buildJembatan, deckYAt } from './jembatan.js';
import { buildSawah } from './sawah.js';
import { buildRumahWarga, buildPagarWarga } from './rumah-warga.js';
import { roadTexture, yardTexture, plasterTexture, tileTexture, signTexture } from './textures.js';
import { broadleafTree, palmTree, shrub, pottedPlant, farTree } from './vegetation.js';

const CZ = BENGKEL.z, FY = BENGKEL.floorY;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(1080, 1920, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101a33);
scene.fog = new THREE.FogExp2(0x16213d, 0.011);
const camera = new THREE.PerspectiveCamera(42, 1080 / 1920, 0.1, 220);
scene.add(camera);
const mat = (c, r = 0.95) => new THREE.MeshStandardMaterial({ color: c, roughness: r });

// ---- langit gradien + bulan (tanpa partikel titik) ----
const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color(0x0b1430) }, hor: { value: new THREE.Color(0x2a3a63) } },
  vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `varying vec3 vP; uniform vec3 top; uniform vec3 hor;
    void main(){ float k = smoothstep(-0.05, 0.55, normalize(vP).y);
      gl_FragColor = vec4(mix(hor, top, k), 1.0); }` });
scene.add(new THREE.Mesh(new THREE.SphereGeometry(150, 24, 16), skyMat));
const moon = new THREE.Mesh(new THREE.CircleGeometry(3.4, 32),
  new THREE.MeshBasicMaterial({ color: 0xf4ecd8, fog: false, toneMapped: false }));
moon.position.set(-38, 34, -95); scene.add(moon);
const moonGlow = new THREE.Mesh(new THREE.CircleGeometry(6.5, 32),
  new THREE.MeshBasicMaterial({ color: 0xcfd8ee, transparent: true, opacity: 0.16, fog: false, toneMapped: false }));
moonGlow.position.copy(moon.position).z -= 0.5; scene.add(moonGlow);

// ---- cahaya dasar (preset per shot) ----
const hemi = new THREE.HemisphereLight(0x8aa3cc, 0x2c241c, 0.5); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xaac4ee, 0.55);
sun.position.set(-26, 30, -14); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -26; sun.shadow.camera.right = 26;
sun.shadow.camera.top = 26; sun.shadow.camera.bottom = -26;
sun.shadow.camera.far = 90; sun.shadow.bias = -0.0006;
sun.target.position.set(-4, 0, CZ); scene.add(sun, sun.target);

// ---- tanah: jalan N-S + halaman ----
function planeTex(w, d, tex, x, z, y = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d),
    new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex.userData.bump, bumpScale: 0.5, roughness: 0.97 }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true;
  scene.add(m); return m;
}
planeTex(140, 220, yardTexture(31), 0, CZ + 38, -0.02);
planeTex(4.6, 220, roadTexture(23), 0, CZ + 38, 0);

// ---- set bengkel v5 + rumah Mas Dedi ----
const bengkel = buildBengkel(true);
scene.add(bengkel.group);
// set resmi v5 di koordinat denah asli: jembatan dek x27,6..38,4 z13,3;
// sawah seberang sungai timur laut petak x48,6..67,2 z15,2..35;
// sekolah ujung gang selatan x-26..-13 z-38,2..-30,6, gang z-29,5.
const jembatanResmi = buildJembatan(true);
const sawahResmi = buildSawah(true);
const sekolahResmi = buildSekolah(true);
scene.add(jembatanResmi.group, sawahResmi.group, sekolahResmi.group);

// ---- rumah tetangga sederhana dua sisi (kedalaman desa hidup) ----
function house(x, z, rotY, wallC, roofC, lit) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY;
  const plaster = plasterTexture(43);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(5.4, 2.9, 6.2),
    new THREE.MeshStandardMaterial({ map: plaster, color: wallC, roughness: 0.94 }));
  wall.position.y = 1.45; wall.castShadow = wall.receiveShadow = true; g.add(wall);
  const genteng = tileTexture(11);
  for (const s of [-1, 1]) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.08, 7.0),
      new THREE.MeshStandardMaterial({ map: genteng, color: roofC, roughness: 0.94 }));
    slab.position.set(s * 1.45, 3.68, 0); slab.rotation.z = s * 0.46;
    slab.castShadow = true; g.add(slab);
  }
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.1, 0.95), mat(0x4a3423));
  door.position.set(-2.72, 1.05, -1.2); g.add(door);
  for (const wz of [0.7, 2.0]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.15),
      new THREE.MeshStandardMaterial({ color: lit ? 0xffc98a : 0x24344e,
        emissive: lit ? 0xffa64e : 0x2c4468, emissiveIntensity: lit ? 0.95 : 0.25, roughness: 0.4 }));
    win.rotation.y = -Math.PI / 2; win.position.set(-2.72, 1.65, wz); g.add(win);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.27, 1.02), mat(0x5a4230));
    fr.position.set(-2.7, 1.65, wz); g.add(fr);
    win.position.x = -2.74;
  }
  scene.add(g); return g;
}
house(7.8, CZ - 8.6, 0, 0xb8a888, 0x8a5a40, true);
house(7.8, CZ + 8.8, 0, 0xa89c86, 0x7a4a34, false);
house(-8.2, CZ + 9.4, Math.PI, 0xb2a184, 0x8a4430, true);
house(-8.4, CZ - 10.5, Math.PI, 0x9c9280, 0x6e4a3a, false);

// pohon + semak + pot (lapisan depan/belakang)
for (const [x, z, s, palm] of [[-11.5, CZ + 5.5, 6.4, 0], [6.2, CZ - 6.2, 5.6, 0],
    [-5.2, CZ + 12.5, 7.0, 1], [9.5, CZ + 4.2, 6.0, 0], [-12, CZ - 6, 6.8, 0]]) {
  const t = palm ? palmTree(300 + x, s) : broadleafTree(200 + x * 3 + z, s);
  t.position.set(x, 0, z); scene.add(t);
}
for (const [x, z] of [[3.4, CZ - 5.2], [-3.3, CZ + 5.6], [3.5, CZ + 6.4], [-3.2, CZ - 6.0]]) {
  const sh = shrub(500 + x * 7 + z, 0.95); sh.position.set(x, 0, z); scene.add(sh);
  const pot = pottedPlant(600 + x * 5, 0.9); pot.position.set(x * 1.06, 0, z + 1.1); scene.add(pot);
}
// tiang listrik + kabel menyusuri jalan
for (const pz of [CZ - 12, CZ - 2, CZ + 8]) {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 6.4, 8), mat(0x4c3a28));
  pole.position.set(3.1, 3.2, pz); pole.castShadow = true; scene.add(pole);
  const cross = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 0.08), mat(0x4c3a28));
  cross.position.set(3.1, 5.9, pz); scene.add(cross);
}
{
  const pts = [];
  for (const dx of [-0.55, 0.55]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(3.1 + dx, 5.9, CZ - 12), new THREE.Vector3(3.1 + dx, 5.45, CZ - 7),
      new THREE.Vector3(3.1 + dx, 5.9, CZ - 2), new THREE.Vector3(3.1 + dx, 5.45, CZ + 3),
      new THREE.Vector3(3.1 + dx, 5.9, CZ + 8)]);
    pts.push(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.016, 5), mat(0x1c1e24, 0.7)));
  }
  pts.forEach(p => scene.add(p));
}
// lampu jalan hangat di seberang bengkel
const streetLamp = new THREE.Group(); streetLamp.position.set(2.9, 0, CZ + 3.4);
{
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 4.4, 8), mat(0x3c4148, 0.6));
  pole.position.y = 2.2; pole.castShadow = true; streetLamp.add(pole);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.1, 7), mat(0x3c4148, 0.6));
  arm.rotation.z = Math.PI / 2.4; arm.position.set(-0.42, 4.42, 0); streetLamp.add(arm);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xffe2b0, emissive: 0xffb45e, emissiveIntensity: 4.2 }));
  bulb.position.set(-0.85, 4.62, 0); streetLamp.add(bulb);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.22, 14, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x2e4a3a, roughness: 0.55, side: THREE.DoubleSide }));
  shade.position.set(-0.85, 4.78, 0); streetLamp.add(shade);
}
const streetLight = new THREE.PointLight(0xffb45e, 14, 17, 1.8);
streetLight.position.set(2.05, 4.5, CZ + 3.4); scene.add(streetLamp, streetLight);

// ---- kartu karakter v3 ----
const poolTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(0.5, 'rgba(255,255,255,.38)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();
function charCanvas(o) {
  const c = document.createElement('canvas');
  c.width = CHAR4_CANVAS.width * 0.8; c.height = CHAR4_CANVAS.height * 0.8;
  const g = c.getContext('2d'); g.setTransform(0.8, 0, 0, 0.8, 0, 0);
  if (o.view === 'back') drawGalihBack(g, o);
  else drawChar4(g, { who: o.who || 'galih', expr: o.expr || 'smile', blink: o.blink || 0,
    gazeX: o.gazeX || 0, gazeY: o.gazeY || 0, turn: o.turn || 0, headTilt: o.headTilt || 0,
    walk: o.walk || null, bob: o.bob || 0, armL: o.armL, armR: o.armR,
    elbowL: o.elbowL, elbowR: o.elbowR, mouthOpen: o.mouthOpen || 0, noProp: o.who === 'dimas' });
  return c;
}
function makeChar(who, h) {
  const tex = new THREE.CanvasTexture(charCanvas({ who }));
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(
    h * CHAR4_CANVAS.width / CHAR4_CANVAS.designHeight,
    h * CHAR4_CANVAS.height / CHAR4_CANVAS.designHeight),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.45,
      color: 0xf2ddc4, depthWrite: true, fog: false, toneMapped: false, side: THREE.DoubleSide }));
  m.geometry.translate(0, h * ((CHAR4_CANVAS.height / 2 - CHAR4_CANVAS.padBottom)
    / CHAR4_CANVAS.designHeight), 0);
  m.castShadow = true;
  const grp = new THREE.Group(); grp.add(m); grp.userData.card = m;
  grp.userData.setPose = o => {
    const t = new THREE.CanvasTexture(charCanvas({ who, ...o }));
    t.colorSpace = THREE.SRGBColorSpace;
    m.material.map.dispose(); m.material.map = t;
  };
  const soft = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.66),
    new THREE.MeshBasicMaterial({ map: poolTex, color: 0x05080f, transparent: true,
      opacity: 0.5, depthWrite: false, fog: false }));
  soft.rotation.x = -Math.PI / 2; soft.position.y = 0.018; soft.renderOrder = 2;
  const core = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.38),
    new THREE.MeshBasicMaterial({ map: poolTex, color: 0x03050a, transparent: true,
      opacity: 0.55, depthWrite: false, fog: false }));
  core.rotation.x = -Math.PI / 2; core.position.y = 0.024; core.renderOrder = 2;
  grp.add(soft, core); scene.add(grp); return grp;
}
const galih = makeChar('galih', 1.75);
const dedi = makeChar('dedi', 1.72);
const dimas = makeChar('dimas', 1.18);
// tas sekolah Dimas menempel punggung kartu
const bag = new THREE.Group();
{
  const sack = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.34, 0.16), mat(0x2e5aa8, 0.85));
  sack.castShadow = true; bag.add(sack);
  const flap = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.13, 0.18), mat(0xd63a2e, 0.85));
  flap.position.y = 0.13; bag.add(flap);
}
bag.position.set(0.36, 0.62, -0.06); dimas.add(bag);
const murid1 = makeChar('murid1', 1.22);
const murid2 = makeChar('murid2', 1.16);

// ---- BAYANGAN MEMALU di dinding belakang bengkel (horor utama) ----
// Siluet digambar di kanvas: laki-laki profil, lengan + palu terangkat,
// tepi lembut (blur), semi-transparan gelap di atas dinding terang neon.
function shadowCanvas(armUp) {
  const c = document.createElement('canvas'); c.width = 640; c.height = 800;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(5,6,12,1)'; g.strokeStyle = 'rgba(5,6,12,1)';
  g.lineCap = 'round'; g.lineJoin = 'round';
  const line = (pts, w) => { g.lineWidth = w; g.beginPath();
    pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
  // kaki menekuk seperti mekanik bekerja
  line([[300, 470], [262, 620], [238, 772]], 74);
  line([[340, 470], [392, 606], [436, 768]], 74);
  // badan miring ke depan
  line([[322, 478], [356, 300]], 128);
  // kepala + topi terbalik (ciri Mas Dedi)
  g.beginPath(); g.ellipse(372, 218, 72, 80, 0.12, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(330, 168, 78, 34, -0.25, 0, Math.PI * 2); g.fill();
  line([[268, 150], [196, 128]], 30); // lidah topi ke belakang
  // lengan kiri menahan benda di meja
  line([[352, 330], [452, 452], [520, 486]], 56);
  // lengan kanan memalu: terangkat tinggi / turun memukul
  if (armUp) {
    line([[344, 322], [452, 212], [528, 108]], 58);
    line([[528, 108], [592, 44]], 30);            // gagang palu
    g.save(); g.translate(596, 40); g.rotate(0.7);
    g.beginPath(); g.roundRect(-58, -30, 116, 60, 14); g.fill(); g.restore();
  } else {
    line([[344, 322], [470, 380], [548, 452]], 58);
    line([[548, 452], [606, 500]], 30);
    g.save(); g.translate(612, 506); g.rotate(0.7);
    g.beginPath(); g.roundRect(-58, -30, 116, 60, 14); g.fill(); g.restore();
  }
  const blurred = document.createElement('canvas');
  blurred.width = 640; blurred.height = 800;
  const bg = blurred.getContext('2d');
  bg.filter = 'blur(5px)'; bg.drawImage(c, 0, 0); bg.filter = 'none';
  return blurred;
}
const shadowTexUp = new THREE.CanvasTexture(shadowCanvas(true));
const shadowTexDown = new THREE.CanvasTexture(shadowCanvas(false));
const wallShadow = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 2.9),
  new THREE.MeshBasicMaterial({ map: shadowTexUp, transparent: true, opacity: 0.97,
    depthWrite: false, fog: false, toneMapped: false }));
wallShadow.position.set(-5.45, 1.52, CZ - 3.8);
wallShadow.renderOrder = 3; scene.add(wallShadow);
// cahaya sumber bayangan: lampu hangat belakang meja menyorot dinding
const shadowLight = new THREE.PointLight(0xffc98a, 9, 11, 1.7);
shadowLight.position.set(-5.9, 2.6, CZ - 1.2); scene.add(shadowLight);

// ---- sepeda kecil Dimas (sudah diperbaiki: rantai+ban baru, bel) ----
function bicycle(scale = 1, paint = 0x2e7ab8) {
  const bike = new THREE.Group();
  const tyre = mat(0x1e2022, 0.85), frameM = mat(paint, 0.45), chrome = mat(0xc8d2d8, 0.3);
  for (const dz of [-0.46, 0.46]) {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.032, 9, 26), tyre);
    wheel.position.set(0, 0.3, dz); wheel.castShadow = true; bike.add(wheel);
    for (let i = 0; i < 4; i++) {
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.57, 5), chrome);
      spoke.position.set(0, 0.3, dz); spoke.rotation.x = i * Math.PI / 4; bike.add(spoke);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.07, 10), chrome);
    hub.rotation.z = Math.PI / 2; hub.position.set(0, 0.3, dz); bike.add(hub);
  }
  const tube = (a, b, r = 0.024, m = frameM) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const d = B.clone().sub(A);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), m);
    mesh.position.copy(A).addScaledVector(d, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    mesh.castShadow = true; bike.add(mesh); return mesh;
  };
  tube([0, 0.3, -0.46], [0, 0.72, -0.16]); tube([0, 0.72, -0.16], [0, 0.66, 0.34]);
  tube([0, 0.66, 0.34], [0, 0.3, 0.46]); tube([0, 0.3, -0.46], [0, 0.34, 0.02]);
  tube([0, 0.34, 0.02], [0, 0.66, 0.34]); tube([0, 0.34, 0.02], [0, 0.72, -0.16]);
  tube([0, 0.66, 0.34], [0, 0.75, 0.38], 0.02, chrome);
  const bars = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 7), chrome);
  bars.rotation.z = Math.PI / 2; bars.position.set(0, 0.76, 0.38); bike.add(bars);
  for (const s of [-1, 1]) {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.11, 8), mat(0x2a2320, 0.8));
    grip.rotation.z = Math.PI / 2; grip.position.set(s * 0.19, 0.76, 0.38); bike.add(grip);
  }
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xd8a02a, roughness: 0.25, metalness: 0.8 }));
  bell.position.set(0.09, 0.78, 0.38); bike.add(bell);
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.05, 0.24), mat(0x4a3423, 0.8));
  saddle.position.set(0, 0.76, -0.18); bike.add(saddle);
  // rantai baru mengkilap + gir
  const chain = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.011, 6, 24),
    new THREE.MeshStandardMaterial({ color: 0xb8bcc2, roughness: 0.3, metalness: 0.8 }));
  chain.rotation.y = Math.PI / 2; chain.scale.set(1, 0.5, 2.1);
  chain.position.set(0.045, 0.32, -0.22); bike.add(chain);
  const crank = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.025, 16), chrome);
  crank.rotation.z = Math.PI / 2; crank.position.set(0.045, 0.34, 0.02); bike.add(crank);
  tube([0.06, 0.34, 0.02], [0.1, 0.2, 0.12], 0.016, chrome);
  tube([0.06, 0.34, 0.02], [0.1, 0.48, -0.08], 0.016, chrome);
  // standar + keranjang depan
  tube([0, 0.34, -0.05], [0.16, 0.0, -0.18], 0.014, chrome);
  const basket = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.24, 0.26),
    new THREE.MeshStandardMaterial({ color: 0x8a6a3a, roughness: 0.95, wireframe: false }));
  basket.position.set(0, 0.55, 0.56); basket.castShadow = true; bike.add(basket);
  bike.scale.setScalar(scale);
  scene.add(bike); return bike;
}
const bike = bicycle(1.0);
// stand perbaikan bengkel: tiang + lengan penjepit + kaki tripod,
// sepeda terangkat setinggi pinggang mekanik (bukan di lantai)
const repairStand = new THREE.Group();
{
  const steel = mat(0x8a2e22, 0.45), dark = mat(0x3c4148, 0.5);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.25, 10), steel);
  post.position.y = 0.62; post.castShadow = true; repairStand.add(post);
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2 + 0.5;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.85, 8), dark);
    leg.position.set(Math.cos(a) * 0.26, 0.16, Math.sin(a) * 0.26);
    leg.rotation.z = Math.cos(a) * 0.72; leg.rotation.x = -Math.sin(a) * 0.72;
    leg.castShadow = true; repairStand.add(leg);
  }
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.55, 9), steel);
  arm.rotation.z = Math.PI / 2; arm.position.set(0.24, 1.22, 0); repairStand.add(arm);
  const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.09), dark);
  clamp.position.set(0.52, 1.22, 0); repairStand.add(clamp);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), dark);
  knob.position.set(0, 1.3, 0); repairStand.add(knob);
}
repairStand.visible = false; scene.add(repairStand);

// ---- palu tergeletak di lantai (bukti horor) ----
const hammer = new THREE.Group();
{
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.42, 9), mat(0x9a6a3a, 0.8));
  handle.rotation.z = Math.PI / 2; handle.castShadow = true; hammer.add(handle);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.24), mat(0x4a5058, 0.4));
  head.position.set(0.24, 0.01, 0); head.castShadow = true; hammer.add(head);
}
hammer.position.set(-5.45, FY + 0.09, CZ - 2.65); hammer.rotation.y = 1.2; hammer.scale.setScalar(1.8);
scene.add(hammer);

// ---- timer lampu di tiang depan bengkel (bukti penjelasan) ----
const timerGrp = new THREE.Group();
{
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#e8e2d2'; g.beginPath(); g.arc(128, 128, 122, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#2a2e38'; g.lineWidth = 10; g.stroke();
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * Math.PI * 2, r0 = i % 6 === 0 ? 88 : 100;
    g.lineWidth = i % 6 === 0 ? 9 : 5; g.beginPath();
    g.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0);
    g.lineTo(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112); g.stroke();
  }
  g.fillStyle = '#b83a2a'; g.beginPath();
  g.moveTo(128, 128); g.arc(128, 128, 96, -Math.PI / 2, -Math.PI / 2 + 0.55); g.closePath(); g.fill();
  g.fillStyle = '#2a2e38'; g.font = '700 34px system-ui'; g.textAlign = 'center';
  g.fillText('TIMER', 128, 196);
  g.beginPath(); g.arc(128, 128, 15, 0, Math.PI * 2); g.fill();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const bodyM = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.34, 0.3), mat(0x3c4148, 0.55));
  bodyM.castShadow = true; timerGrp.add(bodyM);
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.125, 28),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5,
      emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.32 }));
  dial.rotation.y = Math.PI / 2; dial.position.x = 0.055; timerGrp.add(dial);
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.1, 6), mat(0x1c1e24, 0.7));
  cable.position.y = 0.68; timerGrp.add(cable);
}
timerGrp.position.set(-3.66, 1.62, CZ); scene.add(timerGrp);

// ---- kusen pintu samping (bingkai mengintip shot 3) + pintu belakang ----
const doorFrame = new THREE.Group();
{
  for (const s of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.5, 0.14), mat(0x3a2a1a));
    post.position.set(0, 1.25, s * 0.78); post.castShadow = true; doorFrame.add(post);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.3, 0.5),
      new THREE.MeshStandardMaterial({ color: 0x6e5133, roughness: 0.92 }));
    leaf.position.set(-0.55, 1.15, s * 1.45); leaf.rotation.y = s * 1.25;
    leaf.castShadow = true; doorFrame.add(leaf);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 1.2), mat(0x3a2a1a));
  lintel.position.y = 2.52; doorFrame.add(lintel);
}
doorFrame.position.set(-3.72, FY, CZ - 3.1); scene.add(doorFrame);
// jendela belakang bercahaya (sumber bayangan penjelasan shot 11)
const backWindow = new THREE.Group();
{
  // kaca bercahaya hangat dengan siluet laki-laki bertopi terbalik di
  // dalamnya: sumber bayangan terbaca jelas dari jalan
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.85),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.15, 0.82, 0.45),
      toneMapped: false, fog: false, side: THREE.DoubleSide }));
  glow.rotation.y = Math.PI / 2; backWindow.add(glow);
  // siluet laki-laki memalu di kaca (tekstur bayangan yang sama dgn shot 2)
  const winSil = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 1.68),
    new THREE.MeshBasicMaterial({ map: shadowTexUp, transparent: true,
      opacity: 1.0, depthWrite: false, depthTest: false, fog: false, toneMapped: false, side: THREE.DoubleSide }));
  winSil.rotation.y = Math.PI / 2; winSil.position.set(0.05, -0.12, 0);
  winSil.renderOrder = 6; backWindow.add(winSil);
  const winLight = new THREE.PointLight(0xffb45e, 8, 10, 1.8);
  winLight.position.set(0.7, 0, 0); backWindow.add(winLight);
  for (const [w, h, y, z] of [[0.07, 1.95, 0, -0.78], [0.07, 1.95, 0, 0.78],
      [0.07, 0.09, 0.95, 0], [0.07, 0.09, -0.95, 0], [0.05, 1.85, 0, 0], [0.05, 0.07, 0, 0]]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.07, h, w === 0.07 && h > 1 ? 0.1 : 1.62), mat(0x3a2a1a));
    bar.position.set(0.03, y, z); backWindow.add(bar);
  }
}
backWindow.position.set(-9.35, 2.1, CZ - 1.55); scene.add(backWindow);



// ---- tekstur alam kilas balik: sawah, air sungai, gunung berkabut ----
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
let _seed = 4242; const srnd = () => ((_seed = (_seed * 1664525 + 1013904223) >>> 0) / 4294967296);
function paddyTexture(base, water) {
  return canvasTex(256, 256, (g) => {
    g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) { // rumpun padi bervariasi
      const x = srnd() * 256, y = srnd() * 256, l = 5 + srnd() * 9;
      g.strokeStyle = `rgba(${40 + srnd() * 60},${110 + srnd() * 80},${30 + srnd() * 40},0.55)`;
      g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (srnd() - 0.5) * 4, y - l); g.stroke();
    }
    if (water) for (let i = 0; i < 26; i++) { // pantulan air antar baris
      g.fillStyle = `rgba(190,220,235,${0.10 + srnd() * 0.16})`;
      g.fillRect(srnd() * 200, srnd() * 256, 30 + srnd() * 70, 2.5);
    }
  });
}
const riverTex = canvasTex(256, 256, (g) => {
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#7fb6c9'); grad.addColorStop(0.5, '#4e8aa8'); grad.addColorStop(1, '#6aa4bc');
  g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) { // riak memanjang arah aliran
    g.strokeStyle = `rgba(240,250,255,${0.12 + srnd() * 0.3})`;
    g.lineWidth = 1 + srnd() * 2;
    const y = srnd() * 256, x = srnd() * 160;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 40 + srnd() * 90, y + (srnd() - 0.5) * 6); g.stroke();
  }
});
riverTex.repeat.set(6, 1);
// Punggungan gunung: siluet bergerigi halus berlapis, tekstur gradasi
// hijau-ungu + bercak hutan + pita kabut — bukan kerucut/piramida.
function mountainRidge(width, height, seed, topCol, botCol, mistAlpha) {
  let sd = seed; const r = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296);
  const shape = new THREE.Shape();
  const peaks = [];
  const n = 26;
  for (let i = 0; i <= n; i++) {
    const x = -width / 2 + width * i / n;
    const env = Math.max(0, Math.sin(Math.PI * i / n)) ** 0.65; // membumbung di tengah
    const y = height * env * (0.55 + 0.45 * Math.abs(Math.sin(i * 1.7 + seed)) * (0.6 + r() * 0.55));
    peaks.push([x, Math.max(0.4, y)]);
  }
  shape.moveTo(-width / 2, -2);
  peaks.forEach(([x, y], i) => {
    if (i === 0) shape.lineTo(x, y);
    else { const [px, py] = peaks[i - 1];
      shape.quadraticCurveTo(px + (x - px) * 0.5, Math.max(py, y) * 1.04, x, y); }
  });
  shape.lineTo(width / 2, -2); shape.closePath();
  const tex = canvasTex(512, 256, (g) => {
    const grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, topCol); grad.addColorStop(1, botCol);
    g.fillStyle = grad; g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 5200; i++) { // bercak hutan
      g.fillStyle = `rgba(${20 + srnd() * 40},${50 + srnd() * 55},${35 + srnd() * 40},${0.10 + srnd() * 0.2})`;
      g.beginPath(); g.arc(srnd() * 512, srnd() * 256, 1.5 + srnd() * 5, 0, 7); g.fill();
    }
    for (const my of [0.42, 0.62, 0.82]) { // pita kabut melintang
      const mg = g.createLinearGradient(0, 256 * my - 16, 0, 256 * my + 16);
      mg.addColorStop(0, 'rgba(240,242,248,0)');
      mg.addColorStop(0.5, `rgba(240,242,248,${mistAlpha})`);
      mg.addColorStop(1, 'rgba(240,242,248,0)');
      g.fillStyle = mg; g.fillRect(0, 256 * my - 16, 512, 32);
    }
  });
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  const geo = new THREE.ShapeGeometry(shape, 4);
  const uv = geo.attributes.uv, pos = geo.attributes.position;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, (pos.getX(i) + width / 2) / width, Math.max(0, pos.getY(i)) / height);
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, fog: true, side: THREE.DoubleSide }));
}

// ---- SET KILAS BALIK perjalanan Dimas ke sekolah (revisi bos 18 Des) ----
// Tiga area di jalan selatan jauh dari bengkel: rumah Dimas (z=18),
// jembatan+sawah (z=34), gerbang SDN Desa Kemang (z=52).
const fbRumah = new THREE.Group(), fbJembatan = new THREE.Group(), fbSekolah = new THREE.Group();
scene.add(fbRumah, fbJembatan, fbSekolah);
function fbBox(g, w, h, d, m, x, y, z, ry = 0) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y, z); b.rotation.y = ry; b.castShadow = b.receiveShadow = true;
  g.add(b); return b;
}
{ // rumah Dimas = rumah warga v5 RESMI denah timur z=22,5 (houseKit
  // Roamwright gaya kampung, sama dengan rumah Galih/Hendra/tetangga),
  // tetangga resmi timur z=14,5 + barat z=18,5/10,5, pagar resmi,
  // pohon, lampu teras menyala subuh. Bukan gambar sederhana lagi
  // (bos 18 Des 21:47 "Ini apa").
  const g = fbRumah;
  g.add(buildRumahWarga({ x: 7.6, z: 22.5, rot: -Math.PI / 2, wall: 0xe2d4b8, roof: 0x8a4430, i: 7 }));
  g.add(buildRumahWarga({ x: 7.6, z: 14.5, rot: -Math.PI / 2, wall: 0xe9d8e8, roof: 0x6e4a3a, i: 3 }));
  g.add(buildRumahWarga({ x: -7.6, z: 18.5, rot: Math.PI / 2, wall: 0xdce4d2, roof: 0x6e4a3a, i: 8 }));
  g.add(buildRumahWarga({ x: -7.6, z: 10.5, rot: Math.PI / 2, wall: 0xe6dcc8, roof: 0x7a4a34, i: 6 }));
  g.add(buildPagarWarga(3.4, 9, 28, [14.5, 22.5]));
  g.add(buildPagarWarga(-3.4, 5, 24, [10.5, 18.5]));
  // gerbang rumah Dimas terbuka, Dimas baru keluar pintu menuju jalan
  const gate = fbBox(g, 0.05, 0.85, 1.3, mat(0x8a6a42), 3.05, 0.45, 23.35); gate.rotation.y = 0.9;
  for (const [x, z, sc, palm] of [[5.6, 17.8, 5.8, 0], [-9.5, 13.5, 6.2, 0],
      [10.8, 27.5, 6.6, 1], [-10.5, 25.5, 6.4, 0], [6.0, 9.8, 5.6, 0], [-11.5, 19.5, 6.8, 0]]) {
    const t = palm ? palmTree(910 + x, sc) : broadleafTree(900 + x * 3 + z, sc);
    t.position.set(x, 0, z); g.add(t);
  }
  for (let i = 0; i < 6; i++) { // garis pohon latar utara, horizon tidak kosong
    const ft = farTree(920 + i * 9, 6.5 + (i % 3) * 1.3);
    ft.position.set(-16 + i * 6.5, 0, 34 + (i % 2) * 4); g.add(ft);
  }
}
{ // jembatan sungai + sawah: Dimas kecil, jarak jauh terbaca
  const g = fbJembatan, Z = 34;
  const water = new THREE.Mesh(new THREE.PlaneGeometry(90, 8.6),
    new THREE.MeshStandardMaterial({ map: riverTex, roughness: 0.18, metalness: 0.05,
      emissive: 0x9fc8dc, emissiveMap: riverTex, emissiveIntensity: 0.42 }));
  water.rotation.x = -Math.PI / 2; water.position.set(0, 0.012, Z); g.add(water);
  for (let i = 0; i < 14; i++) { // batu sungai + rumpun rumput tepi air
    const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16 + srnd() * 0.3, 0),
      mat(0x8a8d90, 0.95));
    rock.position.set((srnd() - 0.5) * 26, 0.03, Z + (srnd() - 0.5) * 6.4);
    rock.scale.y = 0.55; rock.castShadow = rock.receiveShadow = true; g.add(rock);
  }
  for (const [gx, gz] of [[-4.6, Z - 3.4], [4.8, Z + 3.6], [-5.4, Z + 3.2], [5.2, Z - 3.8]]) {
    const tuft = shrub(840 + gx * 3, 0.62); tuft.position.set(gx, 0, gz); g.add(tuft);
  }
  for (const sd of [-1, 1]) { // tebing sungai
    const bank = fbBox(g, 70, 1.0, 1.6, mat(0x5c6e3e), 0, -0.45, Z + sd * 4.3);
    bank.castShadow = false;
  }
  fbBox(g, 4.8, 0.32, 10.5, mat(0x9a948a), 0, 0.02, Z); // dek jembatan
  for (const sd of [-1, 1]) {
    fbBox(g, 0.12, 0.1, 10.5, mat(0xd8d2c4), sd * 2.25, 1.02, Z);
    fbBox(g, 0.08, 0.08, 10.5, mat(0xc4bdaa), sd * 2.25, 0.58, Z);
    for (let i = 0; i < 7; i++) fbBox(g, 0.11, 1.0, 0.11, mat(0xd8d2c4), sd * 2.25, 0.55, Z - 4.8 + i * 1.6);
  }
  // sawah berundak dua sisi: tekstur rumpun padi + pantulan air,
  // pematang tanah membulat, petak miring tak seragam
  const paddyCols = [['#5d9c3e', true], ['#6fae46', false], ['#4f8f3a', true], ['#7fb84e', false]];
  for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) {
    const tex = paddyTexture(paddyCols[i][0], paddyCols[i][1]);
    tex.repeat.set(3, 1.2);
    const px = sd * (10.2 + i * 1.5), pz = Z + 8.6 + i * 4.5, py = 0.04 + i * 0.17;
    const paddy = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.22 + i * 0.14, 4.7),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5,
        emissive: 0x88a868, emissiveMap: tex, emissiveIntensity: 0.13 }));
    paddy.rotation.y = sd * 0.035 * (i % 2 ? 1 : -1);
    paddy.position.set(px, py - 0.08, pz);
    paddy.receiveShadow = true; g.add(paddy);
    const bund = fbBox(g, 14.5, 0.13, 0.42, mat(0x77683f, 0.98), px, py + 0.06, pz - 2.45);
    bund.rotation.y = sd * 0.035 * (i % 2 ? 1 : -1);
    const bundTop = fbBox(g, 14.5, 0.09, 0.34, mat(0x5f7a3c, 0.98), px, py + 0.17, pz - 2.45);
    bundTop.rotation.y = bund.rotation.y;
    fbBox(g, 0.5, 0.2, 4.7, mat(0x77683f, 0.98), px - sd * 7.3, py + 0.05, pz); // pematang sisi jalan
  }
  // hamparan hijau penutup horizon sampai kaki gunung
  const horizon = new THREE.Mesh(new THREE.PlaneGeometry(190, 85),
    new THREE.MeshStandardMaterial({ map: paddyTexture('#5c8f42', false), roughness: 0.9 }));
  horizon.material.map.repeat.set(10, 4);
  horizon.rotation.x = -Math.PI / 2; horizon.position.set(0, -0.04, Z + 58);
  horizon.receiveShadow = true; g.add(horizon);
  // saung sawah + gunung latar
  fbBox(g, 1.7, 0.1, 1.7, mat(0x8a6a42), -8.5, 0.5, Z + 11);
  for (const [px, pz] of [[-9.2, Z + 10.3], [-7.8, Z + 10.3], [-9.2, Z + 11.7], [-7.8, Z + 11.7]])
    fbBox(g, 0.09, 1.75, 0.09, mat(0x5a4230), px, 0.88, pz);
  const saungRoof = new THREE.Mesh(new THREE.ConeGeometry(1.7, 0.8, 4), mat(0x9a7a48));
  saungRoof.position.set(-8.5, 2.12, Z + 11); saungRoof.rotation.y = Math.PI / 4;
  saungRoof.castShadow = true; g.add(saungRoof);
  // gunung berlapis tiga punggungan berkabut (jauh ungu pucat -> dekat hijau)
  const ridgeFar = mountainRidge(230, 34, 1234, '#8d9cc4', '#6d7fae', 0.34);
  ridgeFar.position.set(-6, 0, Z + 118); g.add(ridgeFar);
  const ridgeMid = mountainRidge(200, 25, 5678, '#5d7d8c', '#42604e', 0.26);
  ridgeMid.position.set(10, 0, Z + 92); g.add(ridgeMid);
  const ridgeNear = mountainRidge(170, 16, 9012, '#44684a', '#2f5234', 0.16);
  ridgeNear.position.set(-14, 0, Z + 70); g.add(ridgeNear);
  for (let i = 0; i < 11; i++) { // garis pohon kaki gunung
    const ft = farTree(850 + i * 7, 6.5 + (i % 3) * 1.4);
    ft.position.set(-40 + i * 8, 0, Z + 38 + (i % 2) * 6); g.add(ft);
  }
  const t = palmTree(821, 6.4); t.position.set(5.6, 0, Z + 6.5); g.add(t);
  const t2 = broadleafTree(822, 5.6); t2.position.set(-5.8, 0, Z - 6.8); g.add(t2);
}
{ // gerbang SDN Desa Kemang: pilar, papan nama, pagar, gedung, tiang bendera
  const g = fbSekolah, Z = 52;
  for (const sd of [-1, 1]) {
    fbBox(g, 0.55, 2.9, 0.55, mat(0xe8e0cc), sd * 2.9, 1.45, Z);
    fbBox(g, 0.75, 0.22, 0.75, mat(0x2e6b46), sd * 2.9, 3.0, Z);
    fbBox(g, 6.5, 0.09, 0.09, mat(0x3c5a46), sd * 6.4, 1.12, Z);
    for (let i = 0; i < 9; i++) fbBox(g, 0.07, 1.15, 0.07, mat(0x3c5a46), sd * (3.5 + i * 0.72), 0.58, Z);
  }
  const signTex = signTexture('SDN DESA KEMANG', 'SEKOLAH DASAR NEGERI', '#2e6b46', '#ffffff');
  const sign = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.05, 0.12),
    [mat(0x2e4a38), mat(0x2e4a38), mat(0x2e4a38), mat(0x2e4a38),
     mat(0x2e4a38), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.8 })]);
  sign.position.set(0, 3.35, Z); sign.castShadow = true; g.add(sign);
  // gedung sekolah kuning pita hijau di belakang gerbang (barat)
  const plaster = plasterTexture(73);
  const school = new THREE.Mesh(new THREE.BoxGeometry(13, 3.4, 6),
    new THREE.MeshStandardMaterial({ map: plaster, color: 0xf0dc9e, roughness: 0.94 }));
  school.position.set(-4, 1.7, Z + 11); school.castShadow = school.receiveShadow = true; g.add(school);
  fbBox(g, 13, 0.7, 6.05, mat(0x2e7d5b), -4, 0.55, Z + 11);
  const genteng = tileTexture(19);
  for (const sd of [-1, 1]) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.09, 3.9),
      new THREE.MeshStandardMaterial({ map: genteng, color: 0x9a5638, roughness: 0.94 }));
    slab.position.set(-4, 4.15, Z + 11 + sd * 1.55); slab.rotation.x = -sd * 0.42;
    slab.castShadow = true; g.add(slab);
  }
  for (let i = 0; i < 5; i++) {
    fbBox(g, 0.95, 2.1, 0.08, mat(0x3a5a3a), -9.2 + i * 2.6, 1.05, Z + 7.96);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.2),
      new THREE.MeshStandardMaterial({ color: 0xbfe0f2, emissive: 0x8ab8d8, emissiveIntensity: 0.3, roughness: 0.35 }));
    win.position.set(-7.9 + i * 2.6, 2.1, Z + 7.97); win.rotation.y = Math.PI; g.add(win);
  }
  // tiang bendera + bendera merah putih
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 6.8, 8), mat(0xd8d8d8, 0.4));
  pole.position.set(3.6, 3.4, Z + 6); pole.castShadow = true; g.add(pole);
  fbBox(g, 1.25, 0.42, 0.03, mat(0xc62828, 0.85), 4.25, 6.45, Z + 6);
  fbBox(g, 1.25, 0.42, 0.03, mat(0xf6f2e8, 0.85), 4.25, 6.03, Z + 6);
  const yardTex = yardTexture(37); yardTex.repeat.set(3, 2);
  const yard = new THREE.Mesh(new THREE.PlaneGeometry(24, 15),
    new THREE.MeshStandardMaterial({ map: yardTex, color: 0xc7a878, roughness: 0.98 }));
  yard.rotation.x = -Math.PI / 2; yard.position.set(0, 0.015, Z + 6.5); yard.receiveShadow = true; g.add(yard);
  // jalan setapak gerbang -> teras sekolah
  const walkway = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 8.5), mat(0x9a7c58, 0.98));
  walkway.rotation.x = -Math.PI / 2; walkway.position.set(0, 0.03, Z + 4.2);
  walkway.receiveShadow = true; g.add(walkway);
  const t = broadleafTree(831, 6.8); t.position.set(7.4, 0, Z + 3.2); g.add(t);
  const t2 = broadleafTree(832, 6.0); t2.position.set(-9.8, 0, Z + 2.6); g.add(t2);
  const t3 = palmTree(833, 7.2); t3.position.set(11.5, 0, Z + 8); g.add(t3);
  // bayangan rimbun pohon jatuh di halaman (bercak daun, bukan blok)
  const dappleTex = canvasTex(256, 256, (gg) => {
    gg.clearRect(0, 0, 256, 256);
    for (let i = 0; i < 240; i++) {
      gg.fillStyle = `rgba(38,44,26,${0.10 + srnd() * 0.22})`;
      gg.beginPath(); gg.ellipse(srnd() * 256, srnd() * 256,
        6 + srnd() * 22, 4 + srnd() * 13, srnd() * 3, 0, 7); gg.fill();
    }
  });
  dappleTex.wrapS = dappleTex.wrapT = THREE.ClampToEdgeWrapping;
  for (const [dx, dz, ds] of [[5.6, Z + 4.6, 9], [-8.2, Z + 4.2, 8]]) {
    const dap = new THREE.Mesh(new THREE.PlaneGeometry(ds, ds * 0.72),
      new THREE.MeshBasicMaterial({ map: dappleTex, transparent: true, depthWrite: false }));
    dap.rotation.x = -Math.PI / 2; dap.position.set(dx, 0.045, dz); dap.renderOrder = 2; g.add(dap);
  }
  for (const [px, pz] of [[-4.6, Z + 1.2], [4.6, Z + 1.2], [-7.5, Z + 6.5], [8.8, Z + 7]]) {
    const pot = pottedPlant(860 + px, 1.05); pot.position.set(px, 0, pz); g.add(pot);
    const sh = shrub(870 + px, 0.9); sh.position.set(px * 1.15, 0, pz + 1.4); g.add(sh);
  }
}
const bike2 = bicycle(0.92, 0xc63a2e);
const bike3 = bicycle(0.88, 0x2e8a6a);

// ---- daun foreground blur tepi frame (lapisan depan v3) ----
const fgLeaf = (() => {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920;
  const g = c.getContext('2d');
  let s = 987; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const leaf = (x, y, len, ang, col) => { g.save(); g.translate(x, y); g.rotate(ang);
    g.fillStyle = col; g.beginPath();
    g.ellipse(len / 2, 0, len / 2, len * 0.16, 0, 0, Math.PI * 2); g.fill(); g.restore(); };
  const cluster = (cx, cy, spread, n, baseAng) => {
    for (let i = 0; i < n; i++)
      leaf(cx + (rnd() - 0.5) * spread, cy + (rnd() - 0.5) * spread,
        150 + rnd() * 200, baseAng + (rnd() - 0.5) * 1.5,
        `rgba(${16 + rnd() * 20},${28 + rnd() * 24},${20 + rnd() * 16},${0.75 + rnd() * 0.25})`);
  };
  cluster(-110, 30, 260, 20, 0.7); cluster(1190, 120, 240, 14, 2.5);
  cluster(-140, 1840, 300, 16, -0.5); cluster(1210, 1900, 280, 12, 3.6);
  const blurred = document.createElement('canvas');
  blurred.width = 1080; blurred.height = 1920;
  const bg = blurred.getContext('2d');
  bg.filter = 'blur(18px)'; bg.drawImage(c, 0, 0); bg.filter = 'none';
  const tex = new THREE.CanvasTexture(blurred); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.51, 0.905),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.75,
      depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
  m.position.set(0, 0, -1.16); m.renderOrder = 40; camera.add(m); return m;
})();

// ---- subtitle kalimat utuh 2 baris seimbang ----
const subCanvas = document.createElement('canvas');
subCanvas.width = 1080; subCanvas.height = 1920;
const subTex = new THREE.CanvasTexture(subCanvas); subTex.colorSpace = THREE.SRGBColorSpace;
const subPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.51, 0.905),
  new THREE.MeshBasicMaterial({ map: subTex, transparent: true, depthTest: false,
    depthWrite: false, fog: false, toneMapped: false }));
subPlane.position.set(0, 0, -1.18); subPlane.renderOrder = 50; camera.add(subPlane);
function drawSubtitle(lines) {
  const g = subCanvas.getContext('2d');
  g.clearRect(0, 0, 1080, 1920);
  let fs = 46; g.textAlign = 'center';
  const setFont = () => { g.font = `600 ${fs}px system-ui, sans-serif`; };
  setFont();
  while (fs > 30 && Math.max(...lines.map(l => g.measureText(l).width)) > 880) { fs -= 2; setFont(); }
  const y0 = 1920 - 168 - (lines.length - 1) * 58;
  lines.forEach((ln, i) => {
    const w = g.measureText(ln).width;
    g.fillStyle = 'rgba(10,10,18,0.52)';
    g.beginPath(); g.roundRect(540 - w / 2 - 24, y0 + i * 58 - 47, w + 48, 64, 15); g.fill();
    g.fillStyle = '#fff6e6'; g.fillText(ln, 540, y0 + i * 58);
  });
  subTex.needsUpdate = true;
}

// ---- grade filmic v3 (bloom + ACES + split-tone + vignette) ----
const rtScene = new THREE.WebGLRenderTarget(1080, 1920, { type: THREE.HalfFloatType, samples: 2 });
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
    void main(){ vec3 c = texture2D(tSrc, vUv).rgb;
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      gl_FragColor = vec4(c * smoothstep(0.72, 1.25, l), 1.0); }` });
const blurMat = new THREE.ShaderMaterial({ vertexShader: VERT, depthTest: false, depthWrite: false,
  uniforms: { tSrc: { value: null }, uDir: { value: new THREE.Vector2(1, 0) },
    uTexel: { value: new THREE.Vector2(1 / 270, 1 / 480) }, uRadius: { value: 1 } },
  fragmentShader: `varying vec2 vUv; uniform sampler2D tSrc;
    uniform vec2 uDir; uniform vec2 uTexel; uniform float uRadius;
    void main(){ vec2 step = uDir * uTexel * uRadius;
      vec3 c = texture2D(tSrc, vUv).rgb * 0.227;
      c += (texture2D(tSrc, vUv + step).rgb + texture2D(tSrc, vUv - step).rgb) * 0.194;
      c += (texture2D(tSrc, vUv + step * 2.0).rgb + texture2D(tSrc, vUv - step * 2.0).rgb) * 0.121;
      c += (texture2D(tSrc, vUv + step * 3.0).rgb + texture2D(tSrc, vUv - step * 3.0).rgb) * 0.054;
      c += (texture2D(tSrc, vUv + step * 4.0).rgb + texture2D(tSrc, vUv - step * 4.0).rgb) * 0.016;
      gl_FragColor = vec4(c, 1.0); }` });
const compMat = new THREE.ShaderMaterial({ vertexShader: VERT, depthTest: false, depthWrite: false,
  uniforms: { tScene: { value: null }, tBloom: { value: null },
    uExposure: { value: 0.99 }, uFrame: { value: 0 } },
  fragmentShader: `varying vec2 vUv;
    uniform sampler2D tScene; uniform sampler2D tBloom;
    uniform float uExposure; uniform float uFrame;
    vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    void main(){
      vec3 c = texture2D(tScene, vUv).rgb;
      c += texture2D(tBloom, vUv).rgb * 0.34;
      c = aces(c * uExposure); c = pow(c, vec3(0.4545));
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(c, c * c * (3.0 - 2.0 * c), 0.16);
      c += vec3(0.014, 0.006, 0.034) * pow(1.0 - l, 2.0);
      c *= mix(vec3(1.0), vec3(1.045, 0.99, 0.94), smoothstep(0.45, 0.95, l));
      float d = distance(vUv, vec2(0.5, 0.46));
      c *= 1.0 - 0.40 * smoothstep(0.42, 0.95, d);
      c += (hash(vUv * vec2(1080.0, 1920.0) + uFrame * 17.31) - 0.5) * 0.013 * (0.35 + 0.65 * (1.0 - l));
      gl_FragColor = vec4(c, 1.0); }` });
const pass = (m, target) => { quad.material = m; renderer.setRenderTarget(target);
  renderer.render(quadScene, quadCam); };
function gradePass(frame) {
  renderer.setRenderTarget(rtScene); renderer.render(scene, camera);
  brightMat.uniforms.tSrc.value = rtScene.texture; pass(brightMat, rtA);
  let src = rtA, dst = rtB;
  for (const radius of [1.0, 2.3]) {
    blurMat.uniforms.uRadius.value = radius;
    blurMat.uniforms.tSrc.value = src.texture; blurMat.uniforms.uDir.value.set(1, 0);
    pass(blurMat, dst); [src, dst] = [dst, src];
    blurMat.uniforms.tSrc.value = src.texture; blurMat.uniforms.uDir.value.set(0, 1);
    pass(blurMat, dst); [src, dst] = [dst, src];
  }
  compMat.uniforms.tScene.value = rtScene.texture;
  compMat.uniforms.tBloom.value = src.texture;
  compMat.uniforms.uFrame.value = frame;
  pass(compMat, null);
}

// ---- preset waktu ----
const PRESETS = {
  malam: { bg: 0x101a33, fog: 0x16213d, fogD: 0.011, top: 0x0b1430, hor: 0x2a3a63,
    hemiSky: 0x8aa3cc, hemiGnd: 0x2c241c, hemi: 0.5, sunC: 0xaac4ee, sun: 0.55,
    sunPos: [-26, 30, -14], expo: 0.99, moon: true, neon: 1, street: 14, charTint: 0xf2ddc4 },
  subuh: { bg: 0x7a86b8, fog: 0xa89ab0, fogD: 0.008, top: 0x3a4a86, hor: 0xf2a868,
    hemiSky: 0xa8b4dc, hemiGnd: 0x5c4a3c, hemi: 0.78, sunC: 0xffb47a, sun: 1.25,
    sunPos: [34, 7, 20], expo: 0.96, moon: false, neon: 0.3, street: 5, charTint: 0xffe8d2 },
  pagi: { bg: 0x9fc4e8, fog: 0xc4d8ea, fogD: 0.006, top: 0x5a96d8, hor: 0xf2d9ae,
    hemiSky: 0xcfe4ff, hemiGnd: 0x8a7a5c, hemi: 0.95, sunC: 0xffe0b0, sun: 2.1,
    sunPos: [30, 26, -6], expo: 0.94, moon: false, neon: 0.12, street: 0, charTint: 0xffffff },
  siang: { bg: 0x8fc0ec, fog: 0xbfd9ee, fogD: 0.005, top: 0x4a8cd4, hor: 0xd8ecf6,
    hemiSky: 0xd8ecff, hemiGnd: 0x9a8a68, hemi: 1.05, sunC: 0xfff2d8, sun: 2.4,
    sunPos: [14, 38, 10], expo: 0.92, moon: false, neon: 0.08, street: 0, charTint: 0xffffff },
  sore: { bg: 0xe8a878, fog: 0xd89878, fogD: 0.0075, top: 0x5a5a9a, hor: 0xf29a5a,
    hemiSky: 0xf2c49a, hemiGnd: 0x6a4a34, hemi: 0.72, sunC: 0xff9a4e, sun: 1.7,
    sunPos: [-32, 9, 16], expo: 0.97, moon: false, neon: 0.45, street: 7, charTint: 0xffe4c4 },
};
const neonMats = [], bengkelLights = [];
bengkel.group.traverse(o => {
  if (o.isPointLight) bengkelLights.push({ light: o, base: o.intensity });
  const ms = Array.isArray(o.material) ? o.material : [o.material];
  ms.forEach(m => { if (m && m.emissiveIntensity > 1.8) neonMats.push({ m, base: m.emissiveIntensity }); });
});
function applyPreset(name) {
  const p = PRESETS[name];
  scene.background.set(p.bg); scene.fog.color.set(p.fog); scene.fog.density = p.fogD;
  skyMat.uniforms.top.value.set(p.top); skyMat.uniforms.hor.value.set(p.hor);
  hemi.color.set(p.hemiSky); hemi.groundColor.set(p.hemiGnd); hemi.intensity = p.hemi;
  sun.color.set(p.sunC); sun.intensity = p.sun; sun.position.set(...p.sunPos);
  sun.userData.offset = p.sunPos;
  compMat.uniforms.uExposure.value = p.expo;
  moon.visible = moonGlow.visible = p.moon;
  neonMats.forEach(({ m, base }) => { m.emissiveIntensity = base * p.neon; });
  bengkelLights.forEach(({ light, base }) => { light.intensity = base * (0.25 + 0.75 * p.neon); });
  streetLight.intensity = p.street;
  [galih, dedi, dimas, murid1, murid2].forEach(ch => ch.userData.card.material.color.set(p.charTint));
  shadowLight.intensity = name === 'malam' ? 9 : 2.5;
}

// ---- storyboard 14 shot, timing dari VO 94,44 dtk ----
// Durasi per kalimat sebanding jumlah kata (total 94,44), shot = gabungan.
const SHOTS = [
  { n: 1, kal: '1-2', t: '0,0-6,6', waktu: 'malam',
    isi: 'Establishing jalan malam: lampu neon bengkel menyala sendiri, papan BENGKEL MAS DEDI terbaca, Galih tampak belakang kecil di jalan berhenti menatap.',
    sub: ['Tengah malam, lampu bengkel Mas Dedi', 'menyala sendiri.'],
    cam: [5.6, 3.1, CZ + 13.5], look: [-4.6, 1.6, CZ - 0.5],
    chars: { galih: { pos: [0.9, 0, CZ + 6.2], pose: { view: 'back', shoulder: 0.35, headTurn: -0.3 } } },
    show: {} },
  { n: 2, kal: '3', t: '6,6-10,3', waktu: 'malam',
    isi: 'Over-shoulder Galih: di dinding belakang bengkel kosong, bayangan laki-laki memalu, palu terangkat. Horor utama.',
    sub: ['Di dinding, bayangan seorang laki-laki', 'sedang memalu.'],
    cam: [2.6, 2.3, CZ + 1.6], look: [-5.8, 1.5, CZ - 3.9],
    chars: { galih: { pos: [-0.6, 0, CZ - 0.7], pose: { view: 'back', shoulder: 0.75, armRaise: 0.55, headTurn: -0.55 } } },
    show: { shadow: 'up' } },
  { n: 3, kal: '4-5', t: '10,3-17,9', waktu: 'malam',
    isi: 'Mengintip lewat celah pintu samping: bengkel kosong, palu tergeletak di lantai tanpa tangan, meja kerja dan motor di latar.',
    sub: ['Palunya tergeletak di lantai, tidak ada', 'tangan yang memegangnya.'],
    cam: [0.1, 1.8, CZ - 2.55], look: [-6.9, 0.55, CZ - 2.05],
    chars: {},
    show: { door: true, hammer: true } },
  { n: 4, kal: '6-7', t: '17,9-23,4', waktu: 'malam',
    isi: 'Reaksi Galih mundur ketakutan, bayangan memalu masih bergerak di dinding bengkel di belakangnya.',
    sub: ['Tapi bayangan di dinding', 'masih bergerak.'],
    cam: [3.6, 2.2, CZ + 4.6], look: [-3.2, 1.3, CZ - 1.6],
    chars: { galih: { pos: [0.2, 0, CZ + 1.2], pose: { expr: 'surprised', gazeX: -0.8, turn: -0.35, headTilt: 0.12 } } },
    show: { shadow: 'down' } },
  { n: 5, kal: '8', t: '23,4-26,4', waktu: 'pagi',
    isi: 'Pagi: Galih menceritakan ke Mas Dedi di depan bengkel, tangan Galih menunjuk bengkel, Dedi mendengar.',
    sub: ['Besok paginya, aku ceritakan', 'ke Mas Dedi.'],
    cam: [4.6, 2.5, CZ + 7.6], look: [-2.6, 1.2, CZ - 0.4],
    chars: { galih: { pos: [-0.35, 0, CZ + 1.9], pose: { expr: 'worried', gazeX: -0.7, turn: -0.4, armL: [-70, -30] } },
             dedi: { pos: [-3.0, 0, CZ + 0.7], pose: { expr: 'smile', gazeX: 0.7, turn: 0.35 } } },
    show: {} },
  { n: 6, kal: '9', t: '26,4-29,5', waktu: 'pagi',
    isi: 'Mas Dedi diam lama menunduk, lalu mengajak masuk dengan gerakan tangan ke arah bengkel.',
    sub: ['Mas Dedi diam lama, lalu', 'mengajakku masuk.'],
    cam: [2.8, 2.2, CZ + 5.2], look: [-3.2, 1.25, CZ - 0.6],
    chars: { dedi: { pos: [-2.5, 0, CZ - 0.2], pose: { expr: 'sad', gazeY: 0.5, headTilt: 0.14, armL: [-85, 10] } },
             galih: { pos: [-0.4, 0, CZ + 1.3], pose: { view: 'back', shoulder: 0.2, headTurn: -0.4 } } },
    show: {} },
  { n: 7, kal: '10-11', t: '29,5-36,0', waktu: 'pagi',
    isi: 'Insert sepeda kecil Dimas di dalam bengkel: rantai dan ban baru mengkilap, bel kuning, keranjang. Galih+Dedi di sisi.',
    sub: ['Di meja kerja, ada sepeda kecil', 'yang sudah diperbaiki.'],
    cam: [-1.1, 2.2, CZ + 3.6], look: [-6.7, 1.0, CZ - 0.9],
    chars: { dedi: { pos: [-7.0, 0.12, CZ + 1.05], pose: { expr: 'smile', gazeX: 0.45, gazeY: 0.3, turn: 0.3, armR: [95, -60] } } },
    show: { bike: [-6.15, FY + 0.52, CZ - 0.75, 0.5], stand: true } },
  { n: 8, kal: '12', t: '36,0-40,6', waktu: 'subuh',
    isi: 'KILAS BALIK 1: subuh, Dimas keluar rumah bawa tas sekolah, lampu teras menyala, jalan desa masih sepi. Ia menutup gerbang dan mulai jalan sendiri.',
    sub: ['Itu sepeda Dimas, anak yang ayahnya', 'meninggal tahun lalu.'],
    cam: [-2.6, 2.9, 13.2], look: [5.0, 1.3, 22.6],
    chars: { dimas: { pos: [3.15, 0, 21.55], pose: { expr: 'sad', gazeY: 0.35, walk: { phase: 0.25, amp: 0.75 } } } },
    show: { bag: true, fb: 'rumah' } },
  { n: 9, kal: '13', t: '40,6-45,2', waktu: 'pagi',
    isi: 'KILAS BALIK 2: Dimas kecil menyeberangi jembatan sungai, matahari naik, sawah dan gunung di latar. Langkah kecil, jarak terasa jauh.',
    sub: ['Selama ini Dimas jalan kaki', 'tiga kilometer ke sekolah.'],
    cam: [23.5, 2.9, 4.6], look: [34.5, 1.25, 14.6],
    chars: { dimas: { pos: [33.0, 1.14, 13.3], pose: { expr: 'sad', gazeY: 0.45, walk: { phase: 0.6, amp: 0.85 } } } },
    show: { bag: true, fb: 'jembatan' } },
  { n: 10, kal: '13', t: '45,2-49,8', waktu: 'pagi',
    isi: 'KILAS BALIK 3: Dimas melewati sawah berundak dan saung, landmark lewat satu-satu, tubuh kecil di frame lebar, langkah mulai lelah.',
    sub: ['Selama ini Dimas jalan kaki', 'tiga kilometer ke sekolah.'],
    cam: [43.8, 3.2, 31.5], look: [48.8, 0.8, 20.0],
    chars: { dimas: { pos: [47.4, 0.5, 23.8], pose: { expr: 'worried', gazeY: 0.55, headTilt: 0.1, walk: { phase: 0.1, amp: 0.7 } } } },
    show: { bag: true, fb: 'sawah' } },
  { n: 11, kal: '13', t: '49,8-54,4', waktu: 'siang',
    isi: 'KILAS BALIK 4: sampai gerbang SDN Desa Kemang, teman-teman bersepeda lewat masuk, Dimas jalan kaki masuk gerbang di belakang mereka.',
    sub: ['Selama ini Dimas jalan kaki', 'tiga kilometer ke sekolah.'],
    cam: [-18.6, 4.6, -13.2], look: [-18.4, 1.25, -29.8],
    chars: { dimas: { pos: [-20.6, 0.03, -27.2], pose: { expr: 'sad', gazeX: -0.5, gazeY: 0.3, walk: { phase: 0.45, amp: 0.8 } } },
             murid1: { pos: [-16.0, 0.23, -28.4], pose: { expr: 'happy', gazeX: 0.3, walk: { phase: 0.2, amp: 0.9 }, armL: [-18, -18], armR: [18, -18] } },
             murid2: { pos: [-17.7, 0.23, -25.4], pose: { expr: 'smile', gazeX: -0.3, walk: { phase: 0.65, amp: 0.9 }, armL: [-18, -18], armR: [18, -18] } } },
    show: { bag: true, fb: 'sekolah', bike2: [-16.0, 0.03, -28.15, -1.5], bike3: [-17.7, 0.03, -25.15, -1.65] } },

  { n: 12, kal: '14-15', t: '54,4-61,0', waktu: 'malam',
    isi: 'Flashback tengah malam: Mas Dedi diam-diam memperbaiki sepeda Dimas di bengkel, lampu hangat, wajah malu-malu.',
    sub: ['Mas Dedi memperbaikinya diam-diam', 'setiap tengah malam.'],
    cam: [-0.9, 2.15, CZ + 4.0], look: [-7.0, 1.1, CZ - 1.0],
    chars: { dedi: { pos: [-6.6, 0.12, CZ + 0.55], pose: { expr: 'smile', gazeX: -0.5, gazeY: 0.45, turn: -0.3, armL: [-55, -25], armR: [50, 30] } } },
    show: { bike: [-6.15, FY + 0.52, CZ - 0.7, 0.5], stand: true, hammer: true } },
  { n: 13, kal: '16', t: '61,0-64,0', waktu: 'malam',
    isi: 'Insert timer lampu di tiang bengkel, jarum di tengah malam, neon menyala di latar. Bukti penjelasan.',
    sub: ['Lampu menyala karena timer', 'yang ia pasang sendiri.'],
    cam: [-1.55, 1.95, CZ + 2.15], look: [-3.72, 1.6, CZ],
    chars: {},
    show: { timer: true } },
  { n: 14, kal: '17-19', t: '64,0-73,6', waktu: 'malam',
    isi: 'Penjelasan visual: bayangan Dedi dari jendela belakang bercahaya, Dedi keluar pintu belakang sementara Galih mengintip di depan.',
    sub: ['Bayangan yang kulihat, bayangannya sendiri', 'dari jendela belakang.'],
    cam: [7.6, 2.6, CZ - 4.6], look: [-7.2, 1.6, CZ - 0.6],
    chars: { galih: { pos: [2.2, 0, CZ - 3.1], pose: { view: 'back', shoulder: 0.4, headTurn: -0.35 } },
             dedi: { pos: [-5.6, 0.12, CZ + 0.7], pose: { expr: 'smile', gazeX: 0.6, turn: 0.3, walk: { phase: 0.15, amp: 0.7 } } } },
    show: { shadow: 'up', backWindow: true } },
  { n: 15, kal: '20', t: '73,6-77,0', waktu: 'sore',
    isi: 'Sore: Dimas menerima sepedanya di depan bengkel, mata berkaca-kaca, memegang stang. Dedi dan Galih di sisi.',
    sub: ['Sore itu, Dimas menerima sepedanya', 'sambil menangis.'],
    cam: [4.4, 2.4, CZ + 7.8], look: [-2.5, 1.0, CZ - 0.3],
    chars: { dimas: { pos: [-1.15, 0, CZ + 2.35], pose: { expr: 'happy', gazeX: -0.4, armL: [-125, -115], armR: [30, 60] } },
             dedi: { pos: [-3.15, 0, CZ - 0.55], pose: { expr: 'smile', gazeX: 0.65, turn: 0.35 } },
             galih: { pos: [0.15, 0, CZ + 1.9], pose: { expr: 'smile', gazeX: -0.65, turn: -0.35 } } },
    show: { bike: [-2.35, 0, CZ + 2.05, 1.32] } },
  { n: 16, kal: '21', t: '77,0-80,1', waktu: 'sore',
    isi: 'Dialog Mas Dedi close: "Hati-hati di jalan." Dimas menatapnya, sepeda di antara mereka. Lip-sync hanya Dedi.',
    sub: ['Mas Dedi hanya bilang,', '"Hati-hati di jalan."'],
    cam: [3.2, 2.1, CZ + 6.4], look: [-2.7, 1.15, CZ + 0.2],
    chars: { dedi: { pos: [-2.85, 0, CZ - 0.45], pose: { expr: 'smile', gazeX: 0.7, gazeY: 0.3, turn: 0.4, mouthOpen: 0.6 } },
             dimas: { pos: [-1.15, 0, CZ + 2.35], pose: { expr: 'happy', gazeX: -0.7, gazeY: -0.3, turn: -0.25, armL: [-125, -115], armR: [30, 60] } } },
    show: { bike: [-2.35, 0, CZ + 2.05, 1.32] } },
  { n: 17, kal: '22-25', t: '80,1-94,4', waktu: 'malam',
    isi: 'Penutup loop: malam lagi, lampu bengkel menyala, Galih tampak belakang tenang menatap, tidak takut. Ditahan lama.',
    sub: ['Melainkan orang baik yang tidak', 'mau disebut namanya.'],
    cam: [5.4, 3.0, CZ + 12.6], look: [-4.8, 1.6, CZ - 0.6],
    chars: { galih: { pos: [0.8, 0, CZ + 5.6], pose: { view: 'back', shoulder: 0.05, headTurn: -0.2 } } },
    show: { shadow: 'down' } },
];

const CHARS = { galih, dedi, dimas, murid1, murid2 };
function applyShot(shot) {
  applyPreset(shot.waktu);
  camera.position.set(...shot.cam);
  camera.lookAt(...shot.look);
  sun.target.position.set(shot.look[0], 0, shot.look[2]);
  const so = sun.userData.offset || [0, 30, 0];
  sun.position.set(shot.look[0] + so[0], so[1], shot.look[2] + so[2]);
  for (const [name, ch] of Object.entries(CHARS)) {
    const spec = shot.chars[name];
    ch.visible = !!spec;
    if (spec) {
      ch.position.set(...spec.pos);
      ch.userData.setPose(spec.pose || {});
      ch.userData.card.rotation.y = Math.atan2(
        camera.position.x - ch.position.x, camera.position.z - ch.position.z);
    }
  }
  bag.visible = !!shot.show.bag;
  wallShadow.visible = !!shot.show.shadow;
  if (shot.show.shadow)
    wallShadow.material.map = shot.show.shadow === 'up' ? shadowTexUp : shadowTexDown;
  doorFrame.visible = !!shot.show.door;
  hammer.visible = !!shot.show.hammer;
  timerGrp.visible = !!shot.show.timer;
  backWindow.visible = !!shot.show.backWindow;
  fbRumah.visible = shot.show.fb === 'rumah';
  fbJembatan.visible = false; // versi sederhana, diganti set resmi v5
  fbSekolah.visible = false;  // versi sederhana, diganti set resmi v5
  jembatanResmi.group.visible = shot.show.fb === 'jembatan' || shot.show.fb === 'sawah';
  sawahResmi.group.visible = shot.show.fb === 'jembatan' || shot.show.fb === 'sawah';
  sekolahResmi.group.visible = shot.show.fb === 'sekolah';
  jembatanResmi.update(1.3); sawahResmi.update(1.3); sekolahResmi.update(1.3);
  bike2.visible = !!shot.show.bike2;
  if (shot.show.bike2) { const [x, y, z, ry] = shot.show.bike2;
    bike2.position.set(x, y, z); bike2.rotation.y = ry; }
  bike3.visible = !!shot.show.bike3;
  if (shot.show.bike3) { const [x, y, z, ry] = shot.show.bike3;
    bike3.position.set(x, y, z); bike3.rotation.y = ry; }
  bike.visible = !!shot.show.bike;
  if (shot.show.bike) {
    const [x, y, z, ry] = shot.show.bike;
    bike.position.set(x, y, z); bike.rotation.y = ry;
  }
  repairStand.visible = !!shot.show.stand;
  if (shot.show.stand && shot.show.bike) {
    const [x, y, z, ry] = shot.show.bike;
    // tiang stand di samping sepeda, lengan penjepit ke rangka tengah
    repairStand.position.set(x + Math.cos(ry) * 0.62, FY, z - Math.sin(ry) * 0.62);
    repairStand.rotation.y = -ry + Math.PI;
  }
  fgLeaf.material.opacity = shot.waktu === 'malam' ? 0.75 : 0.45;
  drawSubtitle(shot.sub);
  bengkel.update(1.3);
}

window.SHOTS = SHOTS.map(s => ({ n: s.n, kal: s.kal, t: s.t, isi: s.isi, sub: s.sub }));
window.renderShot = n => {
  const t0 = performance.now();
  applyShot(SHOTS[n - 1]);
  gradePass(n * 37);
  return { ms: performance.now() - t0, shot: n };
};
applyShot(SHOTS[0]); gradePass(0);
window.ready = true;

// ================= ANIMASI EPISODE PENUH (gaya proof v3) =================
// Deterministik per nomor frame: kamera lag/handheld mikro, easing
// smootherstep, aksi per beat narasi, lip-sync hanya dialog Dedi.
const FPS = 30, DUR = 95.94; // VO 94,44 + tahan penutup 1,5 dtk
window.TOTAL_FRAMES = Math.round(DUR * FPS); // 2833
// Timing diukur dari VO ASLI (deteksi jeda 45 segmen frasa -> 25 kalimat):
// kal mulai: 0, 5.10, 9.94, 14.52, 18.22, 22.82, 25.46, 29.36, 33.04,
// 36.92, 41.02, 43.98, 50.14, 53.76, 57.44, 61.12, 64.48, 68.10, 72.10,
// 75.40, 79.46, 83.02, 85.38, 87.30, 91.62 (akhir 94.36). Potongan shot
// 0,2 dtk sebelum kalimatnya di jeda, aksi mulai bersama suara.
const SHOT_T = [[0,9.74],[9.74,14.32],[14.32,22.62],[22.62,29.16],[29.16,32.84],
  [32.84,36.72],[36.72,43.78],[43.78,49.94],[49.94,51.20],[51.20,52.40],[52.40,53.56],
  [53.56,60.92],[60.92,64.28],[64.28,75.20],[75.20,79.26],[79.26,82.82],[82.82,95.94]];
// subtitle per kalimat: [detik mulai VO asli, baris1, baris2]
const SUBS = [
  [0.00,'Tengah malam, lampu bengkel Mas Dedi','menyala sendiri.'],
  [5.10,'Dari dalam terdengar bunyi palu,','pelan, teratur.'],
  [9.94,'Di dinding, bayangan seorang laki-laki','sedang memalu.'],
  [14.52,'Aku mengintip dari celah pintu,','bengkelnya kosong.'],
  [18.22,'Palunya tergeletak di lantai, tidak ada','tangan yang memegangnya.'],
  [22.82,'Tapi bayangan di dinding','masih bergerak.'],
  [25.46,'Aku mundur, jantungku','berdebar keras.'],
  [29.36,'Besok paginya, aku ceritakan','ke Mas Dedi.'],
  [33.04,'Mas Dedi diam lama, lalu','mengajakku masuk.'],
  [36.92,'Di meja kerja, ada sepeda kecil','yang sudah diperbaiki.'],
  [41.02,'Rantai baru, ban baru, belnya','berbunyi nyaring.'],
  [43.98,'Itu sepeda Dimas, anak yang ayahnya','meninggal tahun lalu.'],
  [50.14,'Selama ini Dimas jalan kaki','tiga kilometer ke sekolah.'],
  [53.76,'Mas Dedi memperbaikinya diam-diam','setiap tengah malam.'],
  [57.44,'Ia malu ketahuan, takut dikira','pamer kebaikan.'],
  [61.12,'Lampu menyala karena timer','yang ia pasang sendiri.'],
  [64.48,'Bunyi palu memang dari tangannya,','sebelum aku datang.'],
  [68.10,'Bayangan yang kulihat, bayangannya sendiri','dari jendela belakang.'],
  [72.10,'Ia sudah pulang lewat pintu belakang','saat aku mengintip.'],
  [75.40,'Sore itu, Dimas menerima sepedanya','sambil menangis.'],
  [79.46,'Mas Dedi hanya bilang,','"Hati-hati di jalan."'],
  [83.02,'Malam ini lampu bengkel','menyala lagi.'],
  [85.38,'Kali ini aku tidak takut.',''],
  [87.30,'Karena di Desa Kemang, yang bekerja','tengah malam bukan hantu.'],
  [91.62,'Melainkan orang baik yang tidak','mau disebut namanya.'],
];
const clamp01 = v => Math.max(0, Math.min(1, v));
const sstep = v => { v = clamp01(v); return v * v * v * (v * (v * 6 - 15) + 10); };
const lerp = (a, b, k) => a + (b - a) * k;
const seg = (u, a, b) => sstep((u - a) / (b - a));
// pose cache terkuantisasi: hindari redraw kanvas tiap frame bila sama
const poseCache = new Map();
function setPoseQ(name, pose) {
  const q = {};
  for (const [k, v] of Object.entries(pose)) {
    if (v && typeof v === 'object') q[k] = { phase: Math.round((v.phase||0)*48)/48, amp: Math.round((v.amp||0)*12)/12 };
    else if (typeof v === 'number') q[k] = Math.round(v * 24) / 24;
    else q[k] = v;
  }
  const key = name + JSON.stringify(q);
  if (poseCache.get(name) === key) return;
  poseCache.set(name, key);
  CHARS[name].userData.setPose(q);
}
let lastSub = '';
window.renderFrame = f => {
  const t0 = performance.now();
  const t = Math.min(DUR - 0.001, f / FPS);
  let si = SHOT_T.findIndex(([a, b]) => t >= a && t < b);
  if (si < 0) si = 16;
  const shot = SHOTS[si], [ta, tb] = SHOT_T[si];
  const u = clamp01((t - ta) / (tb - ta));
  const e = sstep(u);
  if (si !== window.__lastSi) { applyShot(shot); window.__lastSi = si; lastSub='__reset'; }
  poseCache.clear();
  // ---- kamera: push-in pelan + drift lateral + handheld mikro ----
  const push = [0.10,0.13,0.16,0.05,0.07,0.09,0.14,0.06,0.05,0.05,0.06,0.10,0.18,0.07,0.08,0.10,0.12][si];
  const cam0 = new THREE.Vector3(...shot.cam), look0 = new THREE.Vector3(...shot.look);
  const cam = cam0.clone().lerp(look0, push * e);
  cam.x += Math.sin(u * Math.PI) * 0.22 * (si % 2 ? -1 : 1);
  cam.y += Math.sin(u * Math.PI * 0.7) * 0.10;
  cam.x += Math.sin(t * 0.9) * 0.018 + Math.sin(t * 2.17) * 0.006;
  cam.y += Math.sin(t * 1.13 + 1.7) * 0.014;
  const look = look0.clone();
  look.x += Math.sin(t * 0.53) * 0.03; look.y += Math.sin(t * 0.71 + 2) * 0.02;
  camera.position.copy(cam); camera.lookAt(look);
  camera.rotation.z += Math.sin(t * 0.61) * 0.0016;
  // kedip + napas generik
  const blink = (t % 3.7) > 3.58 ? 1 : 0;
  const breath = Math.sin(t * 1.6) * 0.012;
  const P = {};
  for (const [name, spec] of Object.entries(shot.chars)) {
    P[name] = { ...(spec.pose || {}), blink: spec.pose && spec.pose.view === 'back' ? 0 : blink,
      bob: breath };
    CHARS[name].position.set(...spec.pos);
  }
  const faceCam = name => { const ch = CHARS[name];
    ch.userData.card.rotation.y = Math.atan2(camera.position.x - ch.position.x,
      camera.position.z - ch.position.z); };
  // ayunan palu bayangan: siklus 0,95 dtk, terangkat -> memukul
  const hammerSwing = tt => {
    const ph = (tt % 0.95) / 0.95;
    return ph < 0.62 ? 'up' : 'down';
  };
  const n = si + 1;
  if (n === 1) { // Galih jalan mendekat lalu berhenti, neon berkedip awal
    const k = seg(u, 0.05, 0.72);
    galih.position.z = lerp(CZ + 8.6, CZ + 6.2, k);
    galih.position.x = lerp(1.25, 0.9, k);
    P.galih.walk = { phase: k * 3.2, amp: 0.85 * Math.sin(Math.min(1, u / 0.72) * Math.PI) };
    P.galih.shoulder = 0.15 + 0.45 * seg(u, 0.68, 0.9);
    P.galih.armRaise = 0.5 * seg(u, 0.72, 0.95);
    const flick = t < 1.6 ? (Math.sin(t * 31) > 0.2 ? 1 : 0.25) : 1;
    neonMats.forEach(({ m, base }) => { m.emissiveIntensity = base * flick; });
    bengkelLights.forEach(({ light, base }) => { light.intensity = base * flick; });
  } else if (n === 2) { // bayangan memalu, bahu Galih naik
    wallShadow.material.map = hammerSwing(t) === 'up' ? shadowTexUp : shadowTexDown;
    const ph = (t % 0.95) / 0.95;
    wallShadow.scale.y = 1 - 0.03 * Math.max(0, Math.sin(ph * Math.PI * 2));
    P.galih.shoulder = 0.45 + 0.5 * seg(u, 0.1, 0.8);
    P.galih.armRaise = 0.35 + 0.45 * seg(u, 0.2, 0.85);
    P.galih.headTurn = -0.35 - 0.3 * e;
  } else if (n === 3) { // intip: cahaya dalam berdenyut pelan
    shadowLight.intensity = 7 + Math.sin(t * 2.2) * 1.6;
    hammer.rotation.y = 1.2 + Math.sin(u * Math.PI) * 0.04;
  } else if (n === 4) { // Galih mundur kaget
    const k = seg(u, 0.12, 0.55);
    galih.position.z = lerp(CZ + 0.4, CZ + 1.9, k);
    galih.position.x = lerp(0.0, 0.45, k);
    P.galih.walk = { phase: k * 1.6, amp: 0.7 * Math.sin(seg(u, 0.12, 0.55) * Math.PI) };
    P.galih.expr = u < 0.6 ? 'surprised' : 'worried';
    wallShadow.material.map = hammerSwing(t) === 'up' ? shadowTexUp : shadowTexDown;
  } else if (n === 5) { // Galih bercerita menunjuk, Dedi mengangguk
    P.galih.armL = [-70 + Math.sin(t * 2.4) * 14, -30 + Math.cos(t * 2.4) * 10];
    P.galih.headTilt = Math.sin(t * 1.8) * 0.07;
    P.dedi.headTilt = 0.05 + Math.sin(t * 1.5 + 1) * 0.05;
    P.dedi.expr = u > 0.55 ? 'worried' : 'smile';
  } else if (n === 6) { // Dedi menunduk lama lalu mengajak masuk
    const invite = seg(u, 0.55, 0.9);
    P.dedi.gazeY = lerp(0.55, 0.1, invite);
    P.dedi.headTilt = lerp(0.16, 0.03, invite);
    P.dedi.armL = [lerp(-15, -88, invite), lerp(-10, 12, invite)];
    P.dedi.expr = u < 0.55 ? 'sad' : 'smile';
    galih.position.z = lerp(CZ + 1.7, CZ + 1.15, seg(u, 0.7, 1));
    P.galih.walk = { phase: seg(u, 0.7, 1) * 0.8, amp: 0.6 * Math.sin(seg(u, 0.7, 1) * Math.PI) };
  } else if (n === 7) { // Dedi menunjuk sepeda, bel bergetar di akhir
    P.dedi.armR = [95 + Math.sin(t * 1.7) * 8, -60];
    if (u > 0.62) bike.rotation.z = Math.sin(t * 26) * 0.006 * (1 - u);
  } else if (n === 8) { // Dimas keluar gerbang jalan ke jalan desa
    const k = seg(u, 0.03, 0.97);
    dimas.position.x = lerp(3.6, 2.15, k);
    dimas.position.z = lerp(22.3, 20.9, k);
    P.dimas.walk = { phase: k * 4.4, amp: 0.8 };
    P.dimas.gazeY = 0.35 - 0.15 * e;
  } else if (n === 9) { // Dimas menyeberang jembatan resmi
    const k = seg(u, 0.02, 0.98);
    dimas.position.x = lerp(31.4, 34.8, k);
    dimas.position.y = 1.14 + Math.sin(k * Math.PI) * 0.22;
    dimas.position.z = 13.3;
    P.dimas.walk = { phase: k * 2.6, amp: 0.85 };
  } else if (n === 10) { // Dimas di pematang sawah, langkah lelah
    const k = seg(u, 0.02, 0.98);
    dimas.position.z = lerp(25.2, 22.4, k);
    dimas.position.x = lerp(47.9, 47.1, k);
    P.dimas.walk = { phase: k * 2.4, amp: 0.62 };
    P.dimas.headTilt = 0.08 + Math.sin(t * 1.3) * 0.05;
    P.dimas.bob = Math.sin(k * Math.PI * 9.2) * 0.02;
  } else if (n === 11) { // gerbang SDN: teman bersepeda melintas, Dimas jalan
    const k = seg(u, 0.02, 0.98);
    dimas.position.z = lerp(-26.9, -28.5, k);
    dimas.position.x = lerp(-20.6, -20.3, k);
    P.dimas.walk = { phase: k * 2.2, amp: 0.78 };
    const k1 = seg(u, 0.0, 0.9), k2 = seg(u, 0.12, 1.0);
    murid1.position.z = lerp(-26.6, -29.4, k1); bike2.position.z = murid1.position.z + 0.25;
    murid2.position.z = lerp(-25.4, -28.4, k2); bike3.position.z = murid2.position.z + 0.25;
    P.murid1.walk = { phase: k1 * 7, amp: 0.9 };
    P.murid2.walk = { phase: k2 * 7, amp: 0.9 };
  } else if (n === 12) { // Dedi memperbaiki sepeda: lengan memalu bergantian
    const ph = (t % 0.95) / 0.95;
    const strike = ph < 0.62 ? sstep(ph / 0.62) : 1 - sstep((ph - 0.62) / 0.38);
    P.dedi.armR = [lerp(20, 95, strike), lerp(45, -35, strike)];
    P.dedi.armL = [-55 + Math.sin(t * 2.1) * 6, -25];
    P.dedi.headTilt = 0.1 + strike * 0.05;
    if (ph > 0.6 && ph < 0.7) bike.rotation.z = Math.sin(t * 40) * 0.004;
  } else if (n === 13) { // timer: neon menyala di beat akhir
    const on = seg(u, 0.55, 0.75);
    neonMats.forEach(({ m, base }) => { m.emissiveIntensity = base * (0.15 + 0.85 * on); });
    bengkelLights.forEach(({ light, base }) => { light.intensity = base * (0.2 + 0.8 * on); });
    timerGrp.rotation.x = Math.sin(t * 1.4) * 0.01;
  } else if (n === 14) { // Dedi keluar belakang, siluet jendela memalu
    const k = seg(u, 0.25, 0.95);
    dedi.position.x = lerp(-6.4, -4.4, k);
    dedi.position.z = lerp(CZ + 0.2, CZ + 1.15, k);
    P.dedi.walk = { phase: k * 3.4, amp: 0.75 * Math.sin(Math.min(1, k + 0.15) * Math.PI) };
    wallShadow.material.map = hammerSwing(t) === 'up' ? shadowTexUp : shadowTexDown;
    P.galih.shoulder = 0.55 - 0.4 * seg(u, 0.6, 1);
    P.galih.headTurn = -0.45 + 0.25 * e;
  } else if (n === 15) { // Dimas menerima sepeda, haru, bel berbunyi
    P.dimas.bob = Math.abs(Math.sin(t * 3.2)) * 0.03 * seg(u, 0.15, 0.5);
    P.dimas.expr = u < 0.35 ? 'sad' : 'happy';
    P.dedi.headTilt = Math.sin(t * 1.4) * 0.05;
    P.galih.headTilt = Math.sin(t * 1.4 + 0.8) * 0.05;
    if (u > 0.45) bike.rotation.z = Math.sin(t * 24) * 0.005 * (1 - u);
  } else if (n === 16) { // dialog Dedi saja yang lip-sync
    const talk = seg(u, 0.50, 0.56) * (1 - seg(u, 0.72, 0.78)); // 'Hati-hati di jalan' 81,10-81,88 VO asli
    P.dedi.mouthOpen = talk * (0.35 + 0.4 * Math.abs(Math.sin(t * 7.5)));
    P.dedi.headTilt = Math.sin(t * 2.0) * 0.04;
    P.dimas.headTilt = 0.06 * seg(u, 0.55, 0.8);
    P.dimas.mouthOpen = 0;
  } else if (n === 17) { // penutup loop: tenang, bayangan lembut, ditahan
    const k = seg(u, 0.02, 0.4);
    galih.position.z = lerp(CZ + 6.6, CZ + 5.6, k);
    P.galih.walk = { phase: k * 1.8, amp: 0.7 * Math.sin(k * Math.PI) };
    P.galih.shoulder = 0.3 - 0.28 * seg(u, 0.3, 0.8);
    P.galih.armRaise = 0.25 * (1 - seg(u, 0.3, 0.8));
    wallShadow.material.map = hammerSwing(t) === 'up' ? shadowTexUp : shadowTexDown;
    wallShadow.material.opacity = 0.55 + 0.3 * seg(u, 0.1, 0.5);
  }
  for (const name of Object.keys(P)) { setPoseQ(name, P[name]); faceCam(name); }
  if (n !== 17) wallShadow.material.opacity = 0.97;
  if (n !== 2) wallShadow.scale.y = 1;
  bengkel.update(t); jembatanResmi.update(t); sawahResmi.update(t); sekolahResmi.update(t);
  // subtitle kalimat aktif
  let sub = null;
  for (const s of SUBS) if (t >= s[0]) sub = s;
  const key = sub ? sub[1] + sub[2] : '';
  if (key !== lastSub) { lastSub = key; drawSubtitle(sub ? [sub[1], sub[2]].filter(Boolean) : []); }
  gradePass(f);
  return { ms: performance.now() - t0, t, shot: n };
};
