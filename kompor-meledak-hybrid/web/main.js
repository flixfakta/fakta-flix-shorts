// Kompor Meledak Hybrid — footage kejadian jadi hook (0-3,4 dtk, dikomposit
// ffmpeg), Kang Galih masuk frame, lalu animasi dapur menjelaskan mekanisme.
// VO Puck 68,74 -> jeda dipadatkan 64,88; total 68,38 dtk (2052 frame),
// TANPA kartu TAMAT. Aset Sculta: kompor, tabung LPG, regulator+selang,
// saklar, botol air sabun (origin di dasar, bbox dicek saat eval).
import * as THREE from './lib/three.module.js';
import { drawRefChar, charAction, cornerLabel, makePhrases, karaokeTimed, signCanvas } from './refstyle.js';
import { GLTFLoader } from './lib/GLTFLoader.js';
import { mat, contactShadow, placeChar as placeOnGround, sunDisc } from './village.js';

const W = 1080, H = 1920, FPS = 30;
const out = document.getElementById('c'), og = out.getContext('2d');
const glCanvas = document.createElement('canvas'); glCanvas.width = W; glCanvas.height = H;
const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#f3e2c2');
const camera = new THREE.PerspectiveCamera(46, W / H, 0.1, 400);
scene.add(new THREE.HemisphereLight('#fff4e0', '#7a6248', 1.05));
const sun = new THREE.DirectionalLight('#fff0d0', 2.4);
sun.position.set(10, 16, 14); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, far: 80 });
sun.shadow.bias = -0.0006; scene.add(sun); scene.add(sun.target);
const fill = new THREE.DirectionalLight('#ffe8c8', 0.55); fill.position.set(-6, 9, 30); scene.add(fill);
const boomLight = new THREE.PointLight('#ff8c2e', 0, 40); boomLight.position.set(1.6, 4.5, 2); scene.add(boomLight);

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => { t = clamp01(t); return t * t * (3 - 2 * t); };
const blink = (f, seed = 1) => ((f + seed * 29) % (83 + seed * 17)) < 3 ? 1 : 0;
const osc = (t, f, ph = 0) => Math.sin((t * f + ph) * Math.PI * 2);

function makeChar(h = 3.9) {
  const c = document.createElement('canvas'); c.width = 600; c.height = 1000;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(h * 0.6, h),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.03, side: THREE.DoubleSide }));
  mesh.geometry.translate(0, h / 2, 0); mesh.castShadow = true; mesh.renderOrder = 10;
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
  let key = '';
  mesh.userData.set = (opts) => {
    const k = JSON.stringify(opts, (n, v) => typeof v === 'number' ? Math.round(v * 20) / 20 : v);
    if (k === key) return; key = k;
    const g = c.getContext('2d'); g.clearRect(0, 0, 600, 1000);
    drawRefChar(g, opts); tex.needsUpdate = true;
  };
  mesh.userData.faceCam = () => { mesh.rotation.y = Math.atan2(
    camera.position.x - mesh.position.x, camera.position.z - mesh.position.z); };
  mesh.userData.h = h; mesh.userData.shadow = contactShadow();
  return mesh;
}
const box = (w, h, d, m, x, y, z, parent) => {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y, z); b.castShadow = b.receiveShadow = true;
  if (parent) parent.add(b); return b;
};
const cyl = (rt, rb, h, m, x, y, z, parent, seg = 18) => {
  const c = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
  c.position.set(x, y, z); c.castShadow = c.receiveShadow = true;
  if (parent) parent.add(c); return c;
};
function sign(lines, w, h, opts = {}) {
  const tex = new THREE.CanvasTexture(signCanvas(lines, opts));
  tex.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group();
  const board = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.1),
    [mat('#6b4a2a'), mat('#6b4a2a'), mat('#6b4a2a'), mat('#6b4a2a'),
     new THREE.MeshLambertMaterial({ map: tex }), mat('#6b4a2a')]);
  board.castShadow = true; g.add(board); return g;
}

// ---------- aset Sculta (origin dasar z=0, bbox terverifikasi) ----------
const SCULTA_SLOTS = [];
function scultaSlot(file, x, y, z, parent, s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  if (Array.isArray(s)) g.scale.set(...s); else g.scale.setScalar(s);
  parent.add(g); SCULTA_SLOTS.push({ file, g }); return g;
}
async function loadSculta() {
  const loader = new GLTFLoader(); const cache = {};
  for (const slot of SCULTA_SLOTS) {
    if (!cache[slot.file]) cache[slot.file] = await loader.loadAsync('assets/' + slot.file);
    const obj = cache[slot.file].scene.clone(true);
    obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    slot.g.add(obj);
  }
}

// ================= DAPUR (satu struktur menyatu) =================
const world = new THREE.Group(); scene.add(world);
let winL, winR, doorPanel, flame1, flame2, gasLayer, gasTop, gasFog, leakFlow, fireball, shockRing, smokePuffs, sparkFlash, soapFoam;
const COUNTER_Y = 2.25;
{
  // lantai ubin krem + garis nat
  box(30, 0.2, 22, mat('#e8d9b8'), 0, -0.1, 3, world);
  for (let i = -6; i <= 6; i++) box(0.07, 0.02, 22, mat('#c9b489'), i * 2.2, 0.01, 3, world);
  for (let i = -4; i <= 5; i++) box(30, 0.02, 0.07, mat('#c9b489'), 0, 0.01, 3 + i * 2.2, world);
  // dinding belakang + kiri (krem hangat), backsplash keramik hijau muda
  box(30, 13, 0.4, mat('#f6e3bc'), 0, 6.5, -5.2, world);
  box(0.4, 13, 22, mat('#eed9ae'), -11.5, 6.5, 3, world);
  box(17, 3.4, 0.14, mat('#9fc6b8'), 0.5, 3.9, -4.93, world);
  for (let i = 0; i <= 10; i++) box(0.05, 3.4, 0.16, mat('#7fae9e'), -7.5 + i * 1.6, 3.9, -4.92, world);
  box(17, 0.06, 0.16, mat('#7fae9e'), 0.5, 3.9, -4.92, world);
  // meja dapur L: kabinet bawah + permukaan kayu, menyatu ke dinding
  box(15.5, 2.1, 2.6, mat('#2a7d8f'), 0.5, 1.05, -3.55, world);
  box(16.1, 0.22, 3.0, mat('#a9743c'), 0.5, COUNTER_Y - 0.11, -3.45, world);
  for (let i = 0; i < 5; i++) { // pintu kabinet + gagang
    box(2.7, 1.7, 0.08, mat('#3595a8'), -5.6 + i * 3.05, 1.02, -2.21, world);
    cyl(0.045, 0.045, 0.7, mat('#e8e2d2'), -5.6 + i * 3.05, 1.62, -2.12, world, 8).rotation.z = Math.PI / 2;
  }
  // kabinet atas + rak bumbu
  box(7.5, 2.6, 1.7, mat('#e8b04b'), -4.6, 8.6, -4.15, world);
  for (let i = 0; i < 3; i++) box(2.3, 2.3, 0.08, mat('#f2c21b'), -7.1 + i * 2.5, 8.6, -3.26, world);
  box(5.6, 0.16, 1.3, mat('#a9743c'), 5.6, 7.5, -4.3, world);
  const jarCols = ['#e53935', '#f2c21b', '#43a047', '#fb8c00', '#8e24aa'];
  jarCols.forEach((c, i) => {
    cyl(0.3, 0.3, 0.85, mat('#f4ead2'), 3.4 + i * 1.05, 8.0, -4.3, world, 14);
    cyl(0.32, 0.32, 0.16, mat(c), 3.4 + i * 1.05, 8.5, -4.3, world, 14);
  });
  // jendela kanan (panel membuka saat pencegahan) + gorden
  const winFrame = box(4.6, 4.4, 0.24, mat('#8a5a2e'), 7.6, 6.4, -4.95, world);
  box(4.1, 3.9, 0.1, mat('#bfe3f2'), 7.6, 6.4, -4.9, world);
  const mkPanel = (side) => {
    const pivot = new THREE.Group(); pivot.position.set(7.6 + side * 2.05, 6.4, -4.82); world.add(pivot);
    const p = box(2.0, 3.85, 0.09, mat('#d8f0fa'), -side * 1.0, 0, 0, pivot);
    box(2.0, 0.14, 0.12, mat('#8a5a2e'), -side * 1.0, 1.9, 0, pivot);
    box(2.0, 0.14, 0.12, mat('#8a5a2e'), -side * 1.0, -1.9, 0, pivot);
    box(0.14, 3.85, 0.12, mat('#8a5a2e'), -side * 1.95, 0, 0, pivot);
    return pivot;
  };
  winL = mkPanel(-1); winR = mkPanel(1);
  box(0.9, 4.6, 0.14, mat('#e76f51'), 4.95, 6.3, -4.8, world);
  box(0.9, 4.6, 0.14, mat('#e76f51'), 10.25, 6.3, -4.8, world);
  // pintu kiri (membuka saat pencegahan)
  box(3.2, 7.6, 0.24, mat('#8a5a2e'), -9.3, 3.8, -4.95, world);
  const doorPivot = new THREE.Group(); doorPivot.position.set(-10.75, 0, -4.8); world.add(doorPivot);
  doorPanel = box(2.9, 7.3, 0.16, mat('#c98d4e'), 1.45, 3.65, 0, doorPivot);
  box(2.2, 2.6, 0.08, mat('#b57e42'), 1.45, 5.4, 0.1, doorPivot);
  box(2.2, 2.6, 0.08, mat('#b57e42'), 1.45, 1.9, 0.1, doorPivot);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), mat('#e8c85a'));
  knob.position.set(2.6, 3.6, 0.22); doorPivot.add(knob);
  world.userData.doorPivot = doorPivot;
  // kulkas kanan + wastafel kiri di meja
  box(3.0, 7.4, 2.8, mat('#dfe6ea'), 10.6, 3.7, -3.4, world);
  box(3.0, 0.08, 2.84, mat('#b9c4ca'), 10.6, 5.1, -3.4, world);
  cyl(0.05, 0.05, 1.6, mat('#9aa8ae'), 9.35, 4.2, -1.95, world, 8);
  box(2.6, 0.18, 1.9, mat('#c7d2d8'), -5.9, COUNTER_Y + 0.02, -3.45, world);
  cyl(0.09, 0.09, 1.1, mat('#9aa8ae'), -5.9, COUNTER_Y + 0.55, -4.25, world, 10);
  const faucetArm = cyl(0.07, 0.07, 1.0, mat('#9aa8ae'), -5.9, COUNTER_Y + 1.08, -3.8, world, 10);
  faucetArm.rotation.x = Math.PI / 2;
  // panci gantung + jam dinding + papan peringatan
  for (const [x, r] of [[-1.5, 0.55], [0.1, 0.45], [1.5, 0.6]]) {
    cyl(0.04, 0.04, 0.7, mat('#6b4a2a'), x, 9.6, -4.7, world, 8);
    const pan = cyl(r, r * 0.82, 0.22, mat('#4a4e54'), x, 8.95, -4.7, world, 22);
    pan.rotation.x = 0.12;
  }
  const clock = cyl(0.75, 0.75, 0.12, mat('#ffffff'), -7.6, 9.9, -4.9, world, 28);
  clock.rotation.x = Math.PI / 2;
  const warn = sign(['HATI-HATI GAS!', 'cium bau? buka jendela'], 4.4, 1.35, { bg: '#b03024' });
  warn.position.set(-4.4, 6.1, -4.88); world.add(warn);
  // meja makan kecil depan kiri + kursi
  box(4.4, 0.2, 2.6, mat('#a9743c'), -9.4, 1.95, 4.6, world);
  for (const [dx, dz] of [[-1.9, -1.05], [1.9, -1.05], [-1.9, 1.05], [1.9, 1.05]])
    box(0.2, 1.95, 0.2, mat('#8a5a2e'), -9.4 + dx, 0.98, 4.6 + dz, world);
  cyl(0.5, 0.38, 0.14, mat('#ffffff'), -10.2, 2.12, 4.4, world, 20);
  cyl(0.34, 0.26, 0.5, mat('#e53935'), -8.7, 2.3, 4.9, world, 16);
}
// kompor di meja (x=1.7), tabung+regulator di lantai kiri meja, selang ke kompor
const kompor = scultaSlot('kompor.glb', 1.7, COUNTER_Y, -3.35, world, 1.55);
const tabung = scultaSlot('tabung-lpg.glb', -3.6, 0, -2.3, world, 1.3);
const regulator = scultaSlot('regulator-selang.glb', -3.6, 0, -2.3, world, 1.3); // ujung selang tiba di sisi kompor (x~1.7,y~2.26,z~-3.2)
const saklar = scultaSlot('saklar.glb', 6.1, 4.15, -4.88, world, 1.85);
const botol = scultaSlot('botol-sabun.glb', 5.4, COUNTER_Y, -2.9, world, 0.6);
botol.rotation.y = -0.5;
// api biru kecil dua tungku (cone transparan berdenyut)
function makeFlame(x) {
  const g = new THREE.Group(); g.position.set(x, COUNTER_Y + 0.95, -3.35); world.add(g);
  const outer = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.85, 18),
    new THREE.MeshBasicMaterial({ color: '#3a8fe8', transparent: true, opacity: 0.55 }));
  outer.position.y = 0.42; g.add(outer);
  const inner = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.55, 14),
    new THREE.MeshBasicMaterial({ color: '#bfe6ff', transparent: true, opacity: 0.8 }));
  inner.position.y = 0.28; g.add(inner);
  g.visible = false; return g;
}
flame1 = makeFlame(1.7 - 0.62 * 1.55); flame2 = makeFlame(1.7 + 0.62 * 1.55);
// Lapisan gas LPG di lantai: volume kabut bergradasi (pekat di bawah,
// memudar ke atas) + permukaan atas bergelombang + gumpalan kabut lembut
// besar beropacity rendah. BUKAN partikel titik-titik (kritik bos: bintik).
const gasUniforms = { uTime: { value: 0 }, uAmt: { value: 0 } };
gasLayer = new THREE.Mesh(new THREE.BoxGeometry(15, 1, 9), new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: gasUniforms,
  vertexShader: `varying vec3 vP; void main(){ vP = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `varying vec3 vP; uniform float uTime; uniform float uAmt;
    void main(){
      float h = clamp(vP.y + 0.5, 0.0, 1.0);            // 0 lantai, 1 permukaan
      float ex = smoothstep(7.5, 5.6, abs(vP.x));        // tepi kiri-kanan lembut
      float ez = smoothstep(4.5, 3.1, abs(vP.z));        // tepi depan-belakang lembut
      float drift = sin(vP.x * 1.15 + uTime * 0.55) * sin(vP.z * 1.5 - uTime * 0.4)
                  + 0.6 * sin(vP.x * 2.6 - uTime * 0.8 + vP.z * 2.1);
      float body = pow(1.0 - h, 1.35);                    // pekat di lantai
      float a = uAmt * ex * ez * (0.17 + 0.52 * body) * (0.82 + 0.18 * drift);
      vec3 col = mix(vec3(0.52, 0.70, 0.16), vec3(0.84, 0.91, 0.40), h);
      gl_FragColor = vec4(col, a);
    }`,
}));
gasLayer.position.set(0.4, 0.5, 0.6); gasLayer.renderOrder = 2; world.add(gasLayer);
// permukaan atas gas: bidang bergelombang halus, terbaca sebagai permukaan lapisan
gasTop = new THREE.Mesh(new THREE.PlaneGeometry(15, 9, 56, 32),
  new THREE.MeshBasicMaterial({ color: '#b5d63e', transparent: true, opacity: 0,
    depthWrite: false, side: THREE.DoubleSide }));
gasTop.rotation.x = -Math.PI / 2; gasTop.position.set(0.4, 0.3, 0.6);
gasTop.renderOrder = 3; world.add(gasTop);
gasTop.userData.base = gasTop.geometry.attributes.position.array.slice();
// gumpalan kabut lembut (sprite radial besar, opacity sangat rendah)
function softTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  gr.addColorStop(0, 'rgba(255,255,255,0.85)');
  gr.addColorStop(0.55, 'rgba(255,255,255,0.38)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); return t;
}
const GAS_TEX = softTex();
const seeded = (i, salt) => { const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453; return x - Math.floor(x); };
gasFog = new THREE.Group(); world.add(gasFog);
for (let i = 0; i < 64; i++) {
  const m = new THREE.SpriteMaterial({ map: GAS_TEX, color: '#c4dc58', transparent: true,
    opacity: 0, depthWrite: false });
  const sp = new THREE.Sprite(m); sp.renderOrder = 4;
  sp.userData = { x: -6.6 + seeded(i, 1) * 14.2, z: -3.2 + seeded(i, 2) * 7.6,
    hFrac: Math.pow(seeded(i, 3), 1.6), s: 2.6 + seeded(i, 4) * 3.2,
    ph: seeded(i, 5) * Math.PI * 2, o: 0.09 + seeded(i, 6) * 0.13 };
  gasFog.add(sp);
}
// aliran gas dari titik bocor regulator: gumpalan lembut memanjang turun ke
// lantai lalu menyebar ke kanan, arah aliran terbaca (bukan titik-titik)
const LEAK_CURVE = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-3.38, 2.62, -1.55), new THREE.Vector3(-3.28, 1.85, -1.25),
  new THREE.Vector3(-3.00, 1.05, -0.85), new THREE.Vector3(-2.50, 0.45, -0.25),
  new THREE.Vector3(-1.40, 0.32, 0.45), new THREE.Vector3(0.20, 0.32, 1.05),
  new THREE.Vector3(1.90, 0.34, 1.55),
]);
leakFlow = new THREE.Group(); world.add(leakFlow);
for (let i = 0; i < 30; i++) {
  const m = new THREE.SpriteMaterial({ map: GAS_TEX, color: '#c8e052', transparent: true,
    opacity: 0, depthWrite: false });
  const sp = new THREE.Sprite(m); sp.renderOrder = 5; sp.userData.i = i;
  leakFlow.add(sp);
}
// ---- Efek lembut TANPA partikel titik-titik (kritik bos 14 Des) ----
// BOOM: bola api sprite lembut membesar + ring gelombang kejut.
// Asap: gumpalan sprite besar opacity rendah. Sabun: busa bola-bola
// kecil rapat menempel di regulator. Percikan: satu kilatan terarah.
function softSprite(color, opacity) {
  const m = new THREE.SpriteMaterial({ map: GAS_TEX, color, transparent: true,
    opacity, depthWrite: false });
  const sp = new THREE.Sprite(m); return sp;
}
fireball = new THREE.Group(); fireball.position.set(1.7, 3.9, -2.3); world.add(fireball);
for (let i = 0; i < 14; i++) {
  const cols = ['#ff7a1a', '#ff9a2e', '#ffb84d', '#ffd23e'];
  const sp = softSprite(cols[i % 4], 0.55);
  const a = seeded(i, 11) * Math.PI * 2, r = seeded(i, 12) * 1.5;
  sp.position.set(Math.cos(a) * r, Math.sin(a) * r * 0.72, (seeded(i, 13) - 0.5) * 0.8);
  sp.userData = { s: 2.6 + seeded(i, 14) * 2.6, o: 0.4 + seeded(i, 15) * 0.35 };
  sp.renderOrder = 8; fireball.add(sp);
}
const fireCore = softSprite('#fff3c4', 0.95); fireCore.scale.set(4.4, 4.4, 1);
fireCore.renderOrder = 9; fireball.add(fireCore); fireball.userData.core = fireCore;
fireball.visible = false;
shockRing = new THREE.Mesh(new THREE.RingGeometry(0.86, 1.0, 64),
  new THREE.MeshBasicMaterial({ color: '#ffe9b0', transparent: true, opacity: 0,
    depthWrite: false, side: THREE.DoubleSide }));
shockRing.position.set(1.7, 3.9, -2.1); shockRing.renderOrder = 9;
shockRing.visible = false; world.add(shockRing);
smokePuffs = new THREE.Group(); world.add(smokePuffs);
for (let i = 0; i < 12; i++) {
  const sp = softSprite(i % 2 ? '#8a8378' : '#6f6a62', 0);
  sp.userData = { ph: i / 12, x: (seeded(i, 21) - 0.5) * 2.6, s: 2.4 + seeded(i, 22) * 2.2 };
  sp.renderOrder = 7; smokePuffs.add(sp);
}
smokePuffs.visible = false;
sparkFlash = softSprite('#fff2a8', 0);
sparkFlash.position.set(6.1, 5.15, -4.5); sparkFlash.renderOrder = 9;
sparkFlash.visible = false; world.add(sparkFlash);
soapFoam = new THREE.Group(); soapFoam.position.set(-3.6, 2.42, -1.85); world.add(soapFoam);
{
  const foamMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35,
    transparent: true, opacity: 0.96 });
  for (let i = 0; i < 30; i++) {
    const r = 0.07 + seeded(i, 31) * 0.11;
    const b = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), foamMat);
    const a = seeded(i, 32) * Math.PI * 2, rad = Math.pow(seeded(i, 33), 0.6) * 0.34;
    b.position.set(Math.cos(a) * rad, Math.sin(a) * rad * 0.62 + seeded(i, 34) * 0.16,
      (seeded(i, 35) - 0.5) * 0.22);
    b.userData = { s: 1, ph: seeded(i, 36) * Math.PI * 2 };
    soapFoam.add(b);
  }
}
soapFoam.visible = false;
const boomGlow = sunDisc(4.6); boomGlow.position.set(1.7, 4.6, -1.6); world.add(boomGlow);
boomGlow.visible = false;
// label GAS LPG digambar overlay 2D + garis penunjuk (lihat drawGasLabel)

// ================= KARAKTER =================
const GALIH = { shirt: '#ffffff', stripes: false, pants: '#1d2a52', headband: true };
const IBU = { shirt: '#2a9d8f', pants: '#5a3a6a', hijab: '#e76f51', apron: '#f2c21b' };
const galih = makeChar(4.25); scene.add(galih); scene.add(galih.userData.shadow);
const ibu = makeChar(4.05); scene.add(ibu); scene.add(ibu.userData.shadow);
const ACTION = {
  laugh: (t) => charAction('laugh', t),
  ask: (t) => charAction('confused', t),
  santai: (t) => charAction('idle', t, { expr: 'smile' }),
  talk: (t) => charAction('talk', t),
  point: (t, s) => charAction('point', t, { dir: s.dir ?? 1 }),
  walk: (t, s) => charAction('walk', t, { dir: s.dir ?? 1 }),
  sniff: (t) => ({ ...charAction('idle', t, { expr: 'curious', symbol: 'question' }),
    headTilt: osc(t, 1.4) * 0.07, lean: 0.08 + osc(t, 1.4) * 0.03,
    armR: [70, -30 + osc(t, 1.4) * 26], elbowR: 60, armL: [-66, 110], elbowL: -24 }),
  ignore: (t) => ({ ...charAction('idle', t, { expr: 'smile' }),
    armR: [84, 30 + osc(t, 1.1) * 30], elbowR: 30, armL: [-70, 60], elbowL: -40,
    headTilt: osc(t, 0.55) * 0.06 }),
  crouch: (t) => ({ ...charAction('peek', t, { dir: 1, expr: 'curious', symbol: null }),
    lean: 0.3, bob: 80, headDY: 30, armR: [96, 84], elbowR: 24, armL: [-50, 84], elbowL: -30 }),
  turnKnob: (t) => ({ ...charAction('idle', t, { expr: 'smile' }), lean: 0.12, bob: 22,
    armR: [128, 6 + osc(t, 1.8) * 16], elbowR: 16, armL: [-66, 110], elbowL: -24 }),
  pressSwitch: (t) => ({ ...charAction('idle', t, { expr: 'smile' }), lean: -0.03,
    armR: [104, -92 + ease(Math.min(1, t / 0.7)) * 18], elbowR: 10,
    armL: [-66, 110], elbowL: -24, headTilt: -0.05 }),
  shock: (t) => ({ ...charAction('idle', t, { expr: 'panic', symbol: 'shock' }),
    lean: -0.1, bob: -8 + Math.abs(osc(t, 2.4)) * 12,
    armR: [122, -100], elbowR: 28, armL: [-122, -100], elbowL: -28 }),
  stopHand: (t) => ({ ...charAction('idle', t, { expr: 'serious', symbol: 'anger' }),
    armR: [92, -118], elbowR: 6, armL: [-80, 70], elbowL: -36, lean: 0.04 }),
  turnReg: (t) => ({ ...charAction('idle', t, { expr: 'serious' }), lean: 0.26, bob: 64,
    headDY: 24, armR: [110, 52 + osc(t, 1.6) * 22], elbowR: 34,
    armL: [-60, 96], elbowL: -30, legSpread: 64 }),
  openWin: (t) => ({ ...charAction('idle', t, { expr: 'happy' }), lean: 0.05,
    armR: [126, -84 + osc(t, 0.9) * 14], elbowR: 14,
    armL: [-126, -84 - osc(t, 0.9) * 14], elbowL: -14, bob: 8 }),
  spraySoap: (t) => ({ ...charAction('spray', t, { dir: 1 }), expr: 'serious',
    lean: 0.16, bob: 30, headDY: 12 }),
  shakeNo: (t) => ({ ...charAction('idle', t, { expr: 'annoyed' }),
    headTilt: osc(t, 1.6) * 0.14, armR: [70, 60], elbowR: 40, armL: [-70, 60], elbowL: -40 }),
  holdHose: (t) => ({ ...charAction('holdJar', t, { expr: 'happy', prop: null }), lean: 0.03 }),
};

// ================= ADEGAN =================
// Kalimat mulai: 0,4.55,8.72,13.28,17.44,20.13,24.37,29.44,33.20,36.97,
// 40.99,45.15,49.30,52.25,55.93,58.81,61.16; VO habis 64.88; total 68.38.
// Shot 1 (0-4.55) = footage hook + Galih masuk (overlay, dikomposit ffmpeg);
// di animasi ini shot pertama mulai kalimat 2.
const SHOTS = [
  { t0: 4.55, t1: 8.72, angle: 'wide dapur bau gas diabaikan',
    label: { text: 'Berawal dari bau gas', sub: 'yang diabaikan', icon: 'pin' },
    cam: [[0.00, 6.07, 16.10], [0.34, 5.70, 14.35]], look: [[0.2, 3.6, -1.5], [0.3, 3.6, -1.5]],
    galih: { p: [-2.25, 1.6], pose: 'sniff' }, ibu: { p: [2.25, 1.6], pose: 'ignore' } },
  { t0: 8.72, t1: 13.28, angle: 'medium tabung regulator bocor push-in',
    label: { text: 'Selang / regulator bocor', sub: 'gas keluar pelan-pelan', icon: 'clock' },
    cam: [[-5.44, 4.23, 9.10], [-4.76, 3.86, 7.70]], look: [[-2.6, 2.2, -1.2], [-2.7, 2.2, -1.2]],
    galih: { p: [-4.55, 1.7], pose: 'crouch' }, ibu: { p: [2.25, 1.6], pose: 'santai' },
    gas: [0.03, 0.20] },
  { t0: 13.28, t1: 17.44, angle: 'rendah gas turun berkumpul di lantai',
    label: { text: 'Gas LPG turun', sub: 'berkumpul di lantai', icon: 'pin' },
    cam: [[4.93, 3.13, 11.90], [4.42, 2.85, 10.50]], look: [[-0.6, 1.5, -0.8], [-0.6, 1.5, -0.8]],
    galih: { p: [-2.25, 1.6], pose: 'point', dir: 1 }, ibu: { p: [2.25, 1.6], pose: 'ask' },
    gas: [0.20, 0.55] },
  { t0: 17.44, t1: 20.13, angle: 'wide dapur tertutup jendela pintu rapat',
    label: { text: 'Dapur tertutup', sub: 'gas tidak bisa keluar', icon: 'clock' },
    cam: [[0.00, 6.62, 17.50], [0.00, 6.35, 16.10]], look: [[0.2, 3.8, -1.8], [0.2, 3.8, -1.8]],
    galih: { p: [-2.25, 1.6], pose: 'talk' }, ibu: { p: [2.25, 1.6], pose: 'ask' },
    gas: [0.55, 0.75] },
  { t0: 20.13, t1: 24.37, angle: 'medium lapisan gas meninggi',
    label: { text: 'Semakin lama', sub: 'makin mudah terbakar', icon: 'clock' },
    cam: [[-6.29, 4.60, 11.90], [-5.61, 4.42, 10.50]], look: [[0.4, 2.4, -1.2], [0.4, 2.5, -1.2]],
    galih: { p: [-2.25, 1.6], pose: 'point', dir: 1 }, ibu: { p: [2.25, 1.6], pose: 'ask' },
    gas: [0.75, 1.0] },
  { t0: 24.37, t1: 29.44, angle: 'medium nyalakan kompor lalu saklar',
    label: { text: 'Lalu kompor dinyalakan', sub: 'atau saklar dipencet', icon: 'pin' },
    cam: [[5.78, 4.97, 11.20], [5.10, 4.78, 9.80]], look: [[2.8, 3.2, -2.2], [3.4, 3.8, -2.6]],
    galih: { p: [-2.25, 1.6], pose: 'shock' }, ibu: { p: [3.3, -1.0], pose: 'turnKnob' },
    gas: [1.0, 1.0], flame: true },
  { t0: 29.44, t1: 33.20, angle: 'close saklar percikan push-in',
    label: { text: 'Percikan kecil saja', sub: 'cukup menyulut semuanya', icon: 'pin' },
    cam: [[6.46, 5.15, 8.75], [5.87, 5.06, 7.35]], look: [[5.2, 4.6, -3.4], [5.5, 4.8, -3.8]],
    galih: { p: [-2.25, 1.6], pose: 'stopHand' }, ibu: { p: [4.6, -1.5], pose: 'pressSwitch' },
    gas: [1.0, 1.0], spark: true },
  { t0: 33.20, t1: 36.97, angle: 'wide BOOM ledakan animasi shake',
    label: { text: 'BOOM!', sub: 'terbakar sekaligus sekejap', icon: 'pin' },
    cam: [[0.00, 6.26, 16.80], [0.00, 6.26, 17.85]], look: [[0.6, 3.8, -1.6], [0.6, 3.8, -1.6]],
    galih: { p: [-2.25, 1.6], pose: 'shock' }, ibu: { p: [2.25, 1.6], pose: 'shock' },
    boom: true },
  { t0: 36.97, t1: 40.99, angle: 'medium asap sisa bocor kecil ledakan besar',
    label: { text: 'Ledakannya besar', sub: 'padahal bocornya kecil', icon: 'clock' },
    cam: [[-5.78, 5.15, 12.60], [-5.10, 4.97, 11.20]], look: [[0.4, 3.2, -1.6], [0.4, 3.2, -1.6]],
    galih: { p: [-2.25, 1.6], pose: 'talk' }, ibu: { p: [2.25, 1.6], pose: 'ask' },
    smoke: true },
  { t0: 40.99, t1: 45.15, angle: 'medium jangan nyalakan apa pun',
    label: { text: 'Tercium bau gas?', sub: 'jangan nyalakan apa pun', icon: 'pin' },
    cam: [[4.76, 4.97, 11.20], [4.25, 4.78, 10.15]], look: [[-0.8, 3.4, 0.4], [-0.9, 3.4, 0.4]],
    galih: { p: [-2.25, 1.6], pose: 'stopHand' }, ibu: { p: [2.25, 1.6], pose: 'shakeNo' } },
  { t0: 45.15, t1: 49.30, angle: 'wide matikan regulator buka pintu jendela',
    label: { text: 'Matikan regulator', sub: 'buka pintu dan jendela', icon: 'sun' },
    cam: [[0.00, 6.26, 16.10], [0.34, 5.98, 14.70]], look: [[0.2, 3.7, -1.6], [0.3, 3.7, -1.6]],
    galih: { p: [-4.35, 0.3], pose: 'turnReg' }, ibu: { p: [3.35, 0.7], pose: 'openWin' },
    open: true },
  { t0: 49.30, t1: 52.25, angle: 'wide gas keluar jendela pintu terbuka',
    label: { text: 'Biarkan gas keluar', sub: 'sampai baunya hilang', icon: 'sun' },
    cam: [[-5.27, 5.70, 14.00], [-4.76, 5.52, 12.60]], look: [[1.2, 3.6, -1.8], [1.2, 3.6, -1.8]],
    galih: { p: [-2.25, 1.6], pose: 'point', dir: 1 }, ibu: { p: [2.25, 1.6], pose: 'santai' },
    open: true, gasOut: true },
  { t0: 52.25, t1: 55.93, angle: 'medium cek air sabun bukan korek',
    label: { text: 'Cek pakai air sabun', sub: 'bukan korek api!', icon: 'pin' },
    cam: [[-5.10, 4.05, 8.75], [-4.50, 3.77, 7.70]], look: [[-2.5, 2.3, -1.2], [-2.6, 2.3, -1.2]],
    galih: { p: [-4.55, 1.7], pose: 'spraySoap' }, ibu: { p: [2.25, 1.6], pose: 'shakeNo' },
    soap: true },
  { t0: 55.93, t1: 58.81, angle: 'close gelembung di regulator',
    label: { text: 'Muncul gelembung?', sub: 'di situlah bocornya', icon: 'pin' },
    cam: [[-4.17, 3.59, 7.00], [-3.74, 3.50, 6.16]], look: [[-3.0, 2.6, -1.15], [-3.05, 2.65, -1.15]],
    galih: { p: [-2.25, 1.4], pose: 'point', dir: 1 }, ibu: { p: [2.25, 1.6], pose: 'ask' },
    soap: true, bubbles: true },
  { t0: 58.81, t1: 61.16, angle: 'medium ganti selang retak',
    label: { text: 'Ganti selang yang retak', sub: 'sebelum terlambat', icon: 'clock' },
    cam: [[5.44, 4.78, 11.20], [4.93, 4.60, 10.15]], look: [[-0.4, 3.0, -0.6], [-0.5, 3.0, -0.6]],
    galih: { p: [-2.25, 1.6], pose: 'holdHose' }, ibu: { p: [2.25, 1.6], pose: 'talk' } },
  { t0: 61.16, t1: 68.38, angle: 'wide penutup peringatan ditahan pull-back',
    label: { text: 'Bau gas itu peringatan', sub: 'bukan buat diabaikan', icon: 'sun' },
    cam: [[0.17, 6.07, 14.70], [0.00, 6.62, 17.50]], look: [[-0.2, 3.6, -0.8], [-0.2, 3.7, -1.0]],
    galih: { p: [-2.25, 1.6], pose: 'point', dir: 1 }, ibu: { p: [2.25, 1.6], pose: 'laugh' },
    open: true },
];
const TOTAL_SECONDS = 68.38;

let WORDS = [], PHRASES = [];
async function loadWords() {
  try { const r = await fetch('words.json'); if (r.ok) WORDS = await r.json(); } catch {}
  PHRASES = makePhrases(WORDS);
  window.TOTAL = Math.ceil(TOTAL_SECONDS * FPS);
}
function placeChar(mesh, base, spec, f, shot) {
  mesh.visible = !!spec; mesh.userData.shadow.visible = !!spec;
  if (!spec) return;
  const [x, z] = spec.p;
  placeOnGround(mesh, mesh.userData.shadow, x, z, 0, mesh.userData.h, 0);
  const tAct = f / FPS - shot.t0;
  const opts = { ...base, blink: blink(f, mesh === galih ? 1 : 3), t: f / FPS,
                 ...(ACTION[spec.pose] || ACTION.santai)(tAct, spec) };
  mesh.userData.set(opts); mesh.userData.faceCam();
}
function updateFx(t, shot, k) {
  // lapisan gas lantai
  let gasAmt = 0;
  if (shot.gas) gasAmt = lerp(shot.gas[0], shot.gas[1], k);
  if (t >= 33.2 && t < 36.97) gasAmt = Math.max(0, 1 - (t - 33.2) / 0.5);
  if (shot.gasOut) gasAmt = lerp(0.5, 0.05, k);
  const gh = 0.22 + gasAmt * 1.85;
  const gasOn = gasAmt > 0.02;
  gasLayer.visible = gasTop.visible = gasFog.visible = gasOn;
  if (gasOn) {
    gasUniforms.uTime.value = t; gasUniforms.uAmt.value = Math.min(1, gasAmt * 1.15);
    gasLayer.scale.y = gh; gasLayer.position.y = gh / 2;
    // permukaan bergelombang halus (deterministik dari t)
    gasTop.position.y = gh;
    gasTop.material.opacity = 0.30 + gasAmt * 0.36;
    const pos = gasTop.geometry.attributes.position, base = gasTop.userData.base;
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3], y = base[i * 3 + 1];
      const edge = Math.max(0, 1 - Math.pow(Math.abs(x) / 7.5, 6)) *
                   Math.max(0, 1 - Math.pow(Math.abs(y) / 4.5, 6));
      pos.setZ(i, edge * (Math.sin(x * 1.25 + t * 1.15) * 0.075 +
                          Math.sin(y * 1.7 - t * 0.85 + x * 0.6) * 0.06));
    }
    pos.needsUpdate = true;
    // gumpalan kabut: melayang pelan di dalam lapisan, makin pekat ke lantai;
    // saat gasOut bergeser ke arah jendela (kanan-atas)
    const outK = shot.gasOut ? k : 0;
    for (const sp of gasFog.children) {
      const u = sp.userData;
      sp.position.set(
        u.x + Math.sin(t * 0.32 + u.ph) * 0.55 + outK * 3.2,
        0.22 + u.hFrac * Math.max(0.15, gh - 0.25) + outK * u.hFrac * 2.4,
        u.z + Math.cos(t * 0.26 + u.ph) * 0.4);
      const sc = u.s * (0.75 + gasAmt * 0.45);
      sp.scale.set(sc * 1.5, sc * 0.62, 1);
      sp.material.opacity = u.o * Math.min(1, gasAmt * 1.6) * (1 - outK * 0.55);
    }
  }
  // aliran gas dari regulator bocor: turun ke lantai lalu menyebar
  const leakOn = t >= 8.72 && t < 33.2;
  leakFlow.visible = leakOn;
  if (leakOn) {
    const fadeIn = clamp01((t - 8.72) / 0.8);
    for (const sp of leakFlow.children) {
      const u = (t * 0.16 + sp.userData.i / leakFlow.children.length) % 1;
      const pt = LEAK_CURVE.getPoint(u);
      sp.position.copy(pt);
      const grow = 0.75 + u * 3.1;
      sp.scale.set(grow * (u < 0.45 ? 0.62 : 1.55), grow * (u < 0.45 ? 1.25 : 0.6), 1);
      sp.material.opacity = 0.78 * fadeIn * Math.sin(Math.min(1, u * 1.12) * Math.PI);
    }
  }
  // api kompor
  const flameOn = (t >= 26.2 && t < 33.2) || t >= 61.16;
  flame1.visible = flame2.visible = flameOn;
  if (flameOn) {
    const s = 1 + Math.sin(t * 17) * 0.1;
    flame1.scale.set(1, s, 1); flame2.scale.set(1, 2 - s, 1);
  }
  // percikan saklar: satu kilatan kecil terarah, bukan bintik menyebar
  sparkFlash.visible = !!shot.spark && t > 31.6;
  if (sparkFlash.visible) {
    const fl = Math.max(0, Math.sin((t - 31.6) * 22)) ** 3;
    const fs = 0.55 + fl * 1.15;
    sparkFlash.scale.set(fs, fs * 0.82, 1);
    sparkFlash.material.opacity = 0.45 + fl * 0.55;
  }
  // BOOM: bola api membesar + flash + ring gelombang kejut (tanpa titik)
  const boomK = shot.boom ? clamp01((t - 33.2) / 1.1) : 0;
  fireball.visible = !!shot.boom;
  shockRing.visible = !!shot.boom;
  boomGlow.visible = !!shot.boom && boomK < 0.85;
  boomLight.intensity = shot.boom ? Math.max(0, 260 * (1 - boomK)) : 0;
  if (fireball.visible) {
    const grow = 0.85 + ease(boomK) * 1.35;
    fireball.scale.set(grow, grow * 0.88, 1);
    fireball.position.y = 3.9 + boomK * 0.9;
    for (const sp of fireball.children) {
      if (sp === fireball.userData.core) continue;
      sp.scale.set(sp.userData.s, sp.userData.s * 0.85, 1);
      sp.material.opacity = sp.userData.o * 1.05 * Math.sin(Math.min(1, boomK * 1.25) * Math.PI * 0.72);
    }
    fireball.userData.core.material.opacity = 0.95 * Math.max(0, 1 - boomK * 1.15);
    const rs = 0.6 + ease(boomK) * 5.2;
    shockRing.scale.set(rs, rs * 0.72, 1);
    shockRing.material.opacity = 0.9 * Math.max(0, 1 - boomK * 0.78);
    shockRing.lookAt(camera.position);
  }
  if (boomGlow.visible) {
    const s = 0.6 + boomK * 1.9; boomGlow.scale.set(s, s, 1);
    boomGlow.material.opacity = 0.95 * (1 - boomK);
  }
  // asap sisa: gumpalan lembut besar naik perlahan (bukan titik abu-abu)
  smokePuffs.visible = !!shot.smoke;
  if (smokePuffs.visible) {
    for (const sp of smokePuffs.children) {
      const tt = (t * 0.09 + sp.userData.ph) % 1;
      sp.position.set(1.7 + sp.userData.x + tt * 1.3, 3.5 + tt * 4.2, -2.3);
      const sc = sp.userData.s * (0.95 + tt * 1.1);
      sp.scale.set(sc * 1.25, sc * 0.8, 1);
      sp.material.opacity = 0.85 * Math.sin(tt * Math.PI);
    }
  }
  // pintu/jendela membuka
  const openK = shot.open ? (t < 49.3 ? ease((t - 45.15) / 3.4) : 1) : 0;
  winL.rotation.y = -openK * 1.85; winR.rotation.y = openK * 1.85;
  world.userData.doorPivot.rotation.y = -openK * 1.7;
  // botol sabun: di meja -> tangan Galih menyemprot -> kembali
  if (shot.soap) {
    const kk = ease((t - shot.t0) / 1.0);
    botol.position.set(lerp(5.4, -4.15, kk), lerp(COUNTER_Y, 2.5, kk), lerp(-2.9, 0.4, kk));
    botol.rotation.set(0, lerp(-0.5, 2.55, kk), lerp(0, -0.35, kk) + Math.sin(t * 7) * 0.05);
  } else if (t >= 58.81) {
    botol.position.set(5.4, COUNTER_Y, -2.9); botol.rotation.set(0, -0.5, 0);
  }
  // busa sabun menempel di regulator (gumpalan rapat, tidak beterbangan)
  soapFoam.visible = !!shot.bubbles || (shot.soap && t > 54.2);
  soapFoam.scale.setScalar(soapFoam.visible ? 1 : 0.0001); // pastikan benar-benar hilang di adegan lain
  if (soapFoam.visible) {
    const growIn = shot.bubbles ? clamp01((t - shot.t0) / 0.7) : clamp01((t - 54.2) / 0.7);
    for (const b of soapFoam.children) {
      const pulse = 1 + Math.sin(t * 3.2 + b.userData.ph) * 0.13;
      b.scale.setScalar(Math.max(0.01, growIn * pulse));
    }
  }
}

// Label "GAS LPG" overlay dengan garis penunjuk ke permukaan lapisan gas
// (kalimat 4-6). Gaya pill gelap seperti corner label kita.
function drawGasLabel(t, gh) {
  const a = clamp01((t - 13.28) / 0.5) * clamp01((24.37 - t) / 0.5);
  if (a <= 0) return;
  const v = new THREE.Vector3(-0.4, gh + 0.05, 1.7).project(camera);
  const tx = (v.x * 0.5 + 0.5) * W, ty = (-v.y * 0.5 + 0.5) * H;
  const lx = W * 0.72, ly = H * 0.265, lw = 330, lh = 104;
  og.save(); og.globalAlpha = a;
  og.strokeStyle = '#e8f29a'; og.lineWidth = 6; og.lineCap = 'round';
  og.shadowColor = 'rgba(0,0,0,0.45)'; og.shadowBlur = 8;
  og.beginPath(); og.moveTo(lx - 40, ly + lh * 0.72);
  og.lineTo(tx, ty); og.stroke();
  og.fillStyle = '#e8f29a';
  og.beginPath(); og.arc(tx, ty, 13, 0, Math.PI * 2); og.fill();
  og.shadowBlur = 18; og.shadowOffsetY = 6;
  og.fillStyle = 'rgba(28,34,14,0.92)';
  og.beginPath(); og.roundRect(lx - lw / 2, ly - lh / 2, lw, lh, 26); og.fill();
  og.shadowBlur = 0; og.shadowOffsetY = 0;
  og.fillStyle = '#d7e86a'; og.fillRect(lx - lw / 2, ly - lh / 2, 12, lh);
  og.textAlign = 'center';
  og.fillStyle = '#ffffff'; og.font = '800 52px system-ui, sans-serif';
  og.fillText('GAS LPG', lx + 6, ly + 2);
  og.fillStyle = '#e8f29a'; og.font = '600 30px system-ui, sans-serif';
  og.fillText('lebih berat dari udara', lx + 6, ly + 42);
  og.restore();
}
window.renderFrame = (f) => {
  const t = f / FPS;
  og.clearRect(0, 0, W, H);
  const shot = SHOTS.find((s) => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
  const k = ease((t - shot.t0) / Math.max(0.01, shot.t1 - shot.t0));
  camera.position.set(...shot.cam[0].map((v, i) => lerp(v, shot.cam[1][i], k)));
  if (shot.boom) { // guncangan kamera ledakan
    const sh = Math.max(0, 1 - (t - 33.2) / 1.4) * 0.34;
    camera.position.x += Math.sin(t * 61) * sh;
    camera.position.y += Math.cos(t * 53) * sh;
  }
  camera.lookAt(...shot.look[0].map((v, i) => lerp(v, shot.look[1][i], k)));
  placeChar(galih, GALIH, shot.galih, f, shot);
  placeChar(ibu, IBU, shot.ibu, f, shot);
  updateFx(t, shot, k);
  renderer.render(scene, camera);
  og.drawImage(glCanvas, 0, 0);
  if (shot.label) cornerLabel(og, W, H, { ...shot.label, progress: (t - shot.t0) * FPS / 12 });
  drawGasLabel(t, 0.22 + (shot.gas ? lerp(shot.gas[0], shot.gas[1], k) : 0) * 1.85);
  karaokeTimed(og, W, H, WORDS, t, PHRASES);
  return true;
};
Promise.all([loadWords(), loadSculta()]).then(() => { window.ready = true; })
  .catch((e) => { window.err = String(e); console.log('ERR load', e); });
