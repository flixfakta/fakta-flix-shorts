// Danau Ikan Mati — versi kit kita (pengganti versi Claude yang ditolak bos:
// hook danau malam kosong + karakter kaus oranye). Hook detik pertama: pagi,
// ribuan ikan mati mengambang di keramba + Pak Darma panik mengangkat ikan.
// VO Google TTS Puck 71,40 dtk -> jeda >0,30 dtk dipadatkan jadi 64,72 dtk;
// total 68,2 dtk = VO + tahan penutup ~3,5 dtk, TANPA kartu TAMAT.
// Aturan bos: TANPA titik-titik partikel — gas belerang = kabut lembut
// berlabel; hujan = garis miring; cipratan = cincin air. Aksi-narasi wajib.
import * as THREE from './lib/three.module.js';
import { drawRefChar, charAction, cornerLabel, makePhrases, karaokeTimed, signCanvas } from './refstyle.js';
import { GLTFLoader } from './lib/GLTFLoader.js';
import { palm, leafyTree, bush, mountain, cloudGroup, birds, groundSet,
         particles, skyAt, makeSky, mat, contactShadow, sunDisc,
         placeChar as placeOnGround } from './village.js';

const W = 1080, H = 1920, FPS = 30;
const out = document.getElementById('c'), og = out.getContext('2d');
const glCanvas = document.createElement('canvas'); glCanvas.width = W; glCanvas.height = H;
const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.14;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#d8ecf4', 95, 420);
const camera = new THREE.PerspectiveCamera(46, W / H, 0.1, 1200);
const sky = makeSky(); scene.add(sky);
const hemi = new THREE.HemisphereLight('#eaf6ff', '#8a7a5a', 1.12); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff3d6', 2.9);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, far: 240 });
sun.shadow.bias = -0.0006; scene.add(sun); scene.add(sun.target);
const fill = new THREE.DirectionalLight('#ffe8c8', 0.5); fill.position.set(6, 10, 40); scene.add(fill);

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => { t = clamp01(t); return t * t * (3 - 2 * t); };
const blink = (f, seed = 1) => ((f + seed * 29) % (83 + seed * 17)) < 3 ? 1 : 0;
const osc = (t, hz, ph = 0) => Math.sin((t * hz + ph) * Math.PI * 2);

function makeChar(h = 3.8) {
  const c = document.createElement('canvas'); c.width = 600; c.height = 1000;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(h * 0.6, h),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.03, side: THREE.DoubleSide }));
  mesh.geometry.translate(0, h / 2, 0); mesh.castShadow = true;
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
  mesh.userData.h = h;
  mesh.userData.shadow = contactShadow();
  return mesh;
}
const box = (w, h, d, m, x, y, z, parent) => {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y, z); b.castShadow = b.receiveShadow = true;
  if (parent) parent.add(b); return b;
};
const cyl = (rt, rb, h, m, x, y, z, parent, seg = 16) => {
  const c = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
  c.position.set(x, y, z); c.castShadow = c.receiveShadow = true;
  if (parent) parent.add(c); return c;
};
const sph = (r, m, x, y, z, parent) => {
  const s = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), m);
  s.position.set(x, y, z); s.castShadow = s.receiveShadow = true;
  if (parent) parent.add(s); return s;
};
function sign(lines, w, h, opts = {}) {
  const cw = Math.max(1024, Math.max(...lines.map((l) => l.length)) * 98);
  const tex = new THREE.CanvasTexture(signCanvas(lines, { ...opts, w: cw, h: 256 }));
  tex.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group();
  const board = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12),
    [mat('#6b4a2a'), mat('#6b4a2a'), mat('#6b4a2a'), mat('#6b4a2a'),
     new THREE.MeshLambertMaterial({ map: tex }), mat('#6b4a2a')]);
  board.castShadow = true; g.add(board);
  if (!opts.noLegs) {
    cyl(0.07, 0.07, 1.5, mat('#6b4a2a'), -w / 2 + 0.3, -h / 2 - 0.65, 0, g, 8);
    cyl(0.07, 0.07, 1.5, mat('#6b4a2a'), w / 2 - 0.3, -h / 2 - 0.65, 0, g, 8);
  }
  return g;
}
// kabut lembut (sprite gradien radial) — pengganti partikel titik untuk gas/asap
function fogTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(128, 128, 8, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,255,255,0.85)');
  gr.addColorStop(0.55, 'rgba(255,255,255,0.38)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}
const FOG_TEX = fogTexture();
function fogPuff(color, sx, sy, opacity) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({
    map: FOG_TEX, color, transparent: true, opacity, depthWrite: false }));
  s.scale.set(sx, sy, 1); return s;
}
function fogBank(color, n, w, h, opacity, seed = 1) {
  const g = new THREE.Group(); let s = seed * 7919;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < n; i++) {
    const p = fogPuff(color, w * (0.45 + rnd() * 0.5), h * (0.7 + rnd() * 0.7),
                      opacity * (0.6 + rnd() * 0.6));
    p.position.set((rnd() - 0.5) * w, (rnd() - 0.5) * h, (rnd() - 0.5) * 1.2);
    p.userData = { x0: p.position.x, y0: p.position.y, ph: rnd() * 6.28, op: p.material.opacity };
    g.add(p);
  }
  g.userData.update = (t, k = 1) => {
    g.visible = k > 0.01;
    for (const p of g.children) {
      p.position.x = p.userData.x0 + Math.sin(t * 0.45 + p.userData.ph) * 0.55;
      p.position.y = p.userData.y0 + Math.sin(t * 0.6 + p.userData.ph * 1.7) * 0.22;
      p.material.opacity = p.userData.op * k;
    }
  };
  return g;
}
function arrow(color = '#f2c21b', len = 2.2) {
  const g = new THREE.Group();
  cyl(0.13, 0.13, len, mat(color), 0, 0, 0, g, 10);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.95, 14), mat(color));
  head.position.y = len / 2 + 0.45; head.castShadow = true; g.add(head);
  return g;
}
function ring(x, y, z, parent, color = '#eafcff') {
  const r = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.045, 8, 28),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75 }));
  r.rotation.x = Math.PI / 2; r.position.set(x, y, z); parent.add(r); return r;
}

// ---------- aset Sculta (origin di dasar, y=0; dicek bbox GLB) ----------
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
    obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true;
      if (o.material && o.material.name === 'jaring') { o.material = o.material.clone(); o.material.opacity = 0.2; } } });
    slot.g.add(obj);
  }
}

// ================= DANAU KERAMBA =================
const world = new THREE.Group(); scene.add(world);
const clouds = [], animated = [];
const DOCK_Y = 0.62;
let waterMat, boat, kerambaMain, karungDock, signPadat, signPakan, signPanen;
const deadFish = [], aliveFish = [], rings = [], waveCrests = [];
let sulfurLake, stormFog, rainGroup, harvestNet, netFish = [], handDead, handLive, signSulfurLake;
{
  world.add(groundSet());
  // air danau
  waterMat = new THREE.MeshLambertMaterial({ color: '#2e8fa3' });
  const water = new THREE.Mesh(new THREE.BoxGeometry(190, 0.24, 95), waterMat);
  water.position.set(0, -0.12, -16); water.receiveShadow = true; world.add(water);
  // kilau permukaan: bidang lembut memanjang (bukan titik)
  for (let i = 0; i < 14; i++) {
    const sh = fogPuff('#cfeef5', 7 + (i % 4) * 3, 0.55, 0.16);
    sh.position.set(-34 + i * 5.3, 0.14, -6 - (i * 7) % 26);
    world.add(sh); waveCrests.push(sh);
  }
  const mtn = mountain(260, 46); mtn.position.set(-8, 0, -118); world.add(mtn);
  const mtn2 = mountain(180, 34, '#6d9070'); mtn2.position.set(58, 0, -104); world.add(mtn2);
  // tepi danau belakang: tanah + pohon + rumah kecil
  box(190, 1.1, 16, mat('#7fae56'), 0, 0.2, -46, world);
  for (const [x, z, h, sd] of [[-30, -42, 9, 41], [-18, -44, 8, 42], [20, -43, 9.5, 43],
                               [33, -41, 8, 44], [-42, -38, 10, 45], [45, -39, 9, 46]]) {
    const t = leafyTree(h, sd); t.position.set(x, 0.6, z); world.add(t);
  }
  for (const [x, z, h, lean, sd] of [[-24, -40, 11, 0.14, 51], [26, -41, 11.5, -0.15, 52],
                                     [-38, -30, 10, 0.18, 53], [40, -31, 10.5, -0.18, 54]]) {
    const p = palm(h, lean, sd); p.position.set(x, 0.4, z); world.add(p);
  }
  for (const [x, z, c] of [[-13, -43, '#f6e3bc'], [12, -44, '#f2d7b6'], [2, -45, '#e8f0d8']]) {
    box(5.4, 3.0, 4.2, mat(c), x, 2.1, z, world);
    const roof = box(6.2, 0.24, 3.2, mat('#c7502e'), x, 4.35, z - 1.15, world); roof.rotation.x = 0.62;
    const roof2 = box(6.2, 0.24, 3.2, mat('#c7502e'), x, 4.35, z + 1.15, world); roof2.rotation.x = -0.62;
    box(1.1, 1.7, 0.14, mat('#6b4a2a'), x, 1.5, z + 2.15, world);
  }
  for (const [x, y, z, s, sd] of [[-48, 42, -116, 2.4, 91], [6, 47, -130, 2.9, 92], [54, 40, -108, 2.1, 93]]) {
    const c = cloudGroup(s, sd); c.position.set(x, y, z); world.add(c);
    clouds.push({ c, x, sp: 0.13 + sd % 5 * 0.03 });
  }
  const flock = birds(8, 96); flock.position.set(-12, 25, -58); world.add(flock);
  animated.push((f) => flock.userData.update(f));
  // dermaga kayu depan (tempat tokoh berdiri, kaki menapak + bayangan)
  box(34, 0.5, 11, mat('#9a7448'), 0, 0.37, 10.6, world);
  for (let i = -10; i <= 10; i++) box(0.16, 0.54, 11, mat('#7d5a34'), i * 1.6, 0.38, 10.6, world);
  for (const x of [-13, -6.5, 0, 6.5, 13]) cyl(0.22, 0.22, 1.6, mat('#6b4a2a'), x, -0.2, 5.7, world, 10);
  // tepi rumput kiri-kanan depan
  box(26, 0.8, 12, mat('#84b45c'), -27, 0.1, 9, world);
  box(26, 0.8, 12, mat('#84b45c'), 27, 0.1, 9, world);
  for (const [x, z, sd] of [[-19, 7, 61], [19.5, 7.5, 62], [-23, 11, 63], [23, 11, 64]]) {
    const b = bush(1.15, sd); b.position.set(x, 0.5, z); world.add(b);
  }
  const signDanau = sign(['KERAMBA PAK DARMA', 'danau • ikan nila'], 4.3, 1.25, { bg: '#14506e' });
  signDanau.position.set(-4.15, 3.1, 4.2); signDanau.rotation.y = 0.24; world.add(signDanau);
}
// keramba utama + tetangga (menyatu: drum+jalan+jaring+gubuk satu aset)
kerambaMain = scultaSlot('keramba.glb', 0, -0.3, -2.6, world, 1.32);
const kerambaL = scultaSlot('keramba.glb', -14.5, -0.32, -10, world, 1.15); kerambaL.rotation.y = 0.35;
const kerambaR = scultaSlot('keramba.glb', 14.5, -0.32, -11, world, 1.15); kerambaR.rotation.y = -0.3;
const kerambaB = scultaSlot('keramba.glb', -4, -0.35, -24, world, 1.0); kerambaB.rotation.y = 0.12;
boat = scultaSlot('perahu.glb', 8.6, -0.18, 3.4, world, 1.25); boat.rotation.y = -0.5;
const boat2 = scultaSlot('perahu.glb', -11.5, -0.2, -4, world, 1.05); boat2.rotation.y = 0.9;
karungDock = scultaSlot('karung-pakan.glb', 4.7, DOCK_Y, 8.6, world, 0.9);
const karung2 = scultaSlot('karung-pakan.glb', -6.8, DOCK_Y, 8.6, world, 0.9); karung2.rotation.y = 0.7;
// ember + jaring gulung di dermaga
{
  const ember = cyl(0.55, 0.42, 0.85, mat('#e53935'), -6.6, DOCK_Y + 0.43, 8.8, world, 16);
  const roll = cyl(0.42, 0.42, 2.6, mat('#1e6e5a'), 8.8, DOCK_Y + 0.42, 6.4, world, 14);
  roll.rotation.z = Math.PI / 2;
}
// ikan mati mengambang (perut ke atas) memenuhi keramba + sekitar — HOOK
{
  let s = 12345; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 40; i++) {
    const inK = i < 16;
    const x = inK ? -3.6 + rnd() * 7.2 : -8.5 + rnd() * 17;
    const z = inK ? -4.6 + rnd() * 3.9 : 0.9 + rnd() * 3.6;
    const f = scultaSlot('ikan-mati.glb', x, 0.06, z, world, 1.45 + rnd() * 0.6);
    f.scale.y *= 0.85;
    f.rotation.set(0, rnd() * 6.28, 2.5); // miring terbalik: perut + ekor terbaca
    f.userData = { x, z, ph: rnd() * 6.28, ry: f.rotation.y };
    deadFish.push(f);
  }
  for (let i = 0; i < 12; i++) { // ikan hidup di keramba (adegan tenang/pencegahan)
    const f = scultaSlot('ikan-hidup.glb', -3.4 + rnd() * 6.8, 0.05, -4.3 + rnd() * 3.4,
                         world, 1.15 + rnd() * 0.45);
    f.rotation.y = rnd() * 6.28;
    f.userData = { x: f.position.x, z: f.position.z, ph: rnd() * 6.28 };
    aliveFish.push(f);
  }
  for (let i = 0; i < 7; i++) rings.push(ring(-6 + i * 2.1, 0.1, -2.5 + (i % 3) * 1.6, world));
}
handDead = scultaSlot('ikan-mati.glb', 0, 3, 8, world, 1.15);
handLive = scultaSlot('ikan-hidup.glb', 0, 3, 8, world, 1.05);
// kabut belerang di permukaan (adegan air naik) + kabut badai + hujan garis
sulfurLake = fogBank('#c9d66a', 16, 15, 2.6, 0.5, 7);
sulfurLake.position.set(0, 1.1, -2.4); world.add(sulfurLake);
stormFog = fogBank('#9fb4c0', 14, 34, 5, 0.42, 11);
stormFog.position.set(0, 6.5, -14); world.add(stormFog);
{
  rainGroup = new THREE.Group(); world.add(rainGroup);
  const rainMat = new THREE.MeshBasicMaterial({ color: '#cfe8f2', transparent: true, opacity: 0.55 });
  let s = 999; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 90; i++) {
    const streak = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.5, 0.035), rainMat);
    streak.position.set(-20 + rnd() * 40, rnd() * 15, -14 + rnd() * 22);
    streak.rotation.z = 0.42; // miring tertiup angin — garis, bukan titik
    rainGroup.add(streak);
  }
  rainGroup.visible = false;
}
// jaring panen diangkat (adegan penutup)
{
  harvestNet = new THREE.Group(); harvestNet.position.set(0.6, 0, 1.6); world.add(harvestNet);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.09, 10, 32), mat('#6b4a2a'));
  rim.rotation.x = Math.PI / 2; rim.position.y = 2.6; rim.castShadow = true; harvestNet.add(rim);
  const net = new THREE.Mesh(new THREE.ConeGeometry(1.85, 1.9, 24, 1, true),
    new THREE.MeshLambertMaterial({ color: '#1e6e5a', transparent: true, opacity: 0.42, side: THREE.DoubleSide }));
  net.rotation.x = Math.PI; net.position.y = 1.68; harvestNet.add(net);
  for (const a of [0.4, 2.5, 4.6]) {
    const rope = cyl(0.035, 0.035, 2.6, mat('#8a6a3a'),
                     Math.cos(a) * 0.95, 3.85, Math.sin(a) * 0.95, harvestNet, 6);
    rope.rotation.z = Math.cos(a) * 0.62; rope.rotation.x = -Math.sin(a) * 0.62;
  }
  for (let i = 0; i < 5; i++) {
    const f = scultaSlot('ikan-hidup.glb', Math.cos(i * 1.7) * 0.8, 1.15 + (i % 2) * 0.35,
                         Math.sin(i * 1.7) * 0.8, harvestNet, 0.95);
    f.rotation.y = i * 1.3; netFish.push(f);
  }
  harvestNet.visible = false;
}
// papan pencegahan (muncul berurutan)
signPadat = sign(['JANGAN TERLALU PADAT'], 4.7, 1.05, { bg: '#8a2a1a' });
signPadat.position.set(0.3, 4.7, 2.8); signPadat.rotation.y = 0; world.add(signPadat);
signPakan = sign(['PAKAN SECUKUPNYA'], 4.7, 1.05, { bg: '#4a6e14' });
signPakan.position.set(0.3, 4.7, 2.8); signPakan.rotation.y = 0; world.add(signPakan);
signSulfurLake = sign(['GAS BELERANG', 'naik dari dasar danau'], 5.0, 1.45, { bg: '#6e6414' });
signSulfurLake.position.set(-4.3, 3.6, 2.2); signSulfurLake.rotation.y = 0.22; world.add(signSulfurLake);
signPanen = sign(['PANEN LEBIH AWAL'], 4.7, 1.05, { bg: '#14506e' });
signPanen.position.set(0, 5.9, 2.4); world.add(signPanen);

// ================= CUTAWAY DANAU (x=90): lapisan seperti kue lapis =================
const cut = new THREE.Group(); cut.position.set(90, 0, 0); cut.scale.x = 0.8; scene.add(cut);
let topLayer, botLayer, topMat, botMat, sulfurCut, o2Fog, wasteMound, feedClumps = [],
    cutFish = [], upArrows = [], labelTop, labelBot, labelSulfur, labelWaste, cutKeramba;
const CUT = { topY: 6.1, botY: 2.7, h: 3.3 };
{
  box(34, 0.3, 24, mat('#a8906a'), 0, -0.15, 5, cut);
  // panggung depan tempat tokoh berdiri menunjuk lapisan
  box(26, 0.55, 10.5, mat('#9a7448'), 0, 0.28, 9.2, cut);
  for (let i = -8; i <= 8; i++) box(0.16, 0.58, 10.5, mat('#7d5a34'), i * 1.6, 0.29, 9.2, cut);
  // rangka bak potongan danau
  box(16.4, 0.5, 4.6, mat('#5a4632'), 0, 0.8, 0, cut);            // dasar bak
  box(0.5, 8.6, 4.6, mat('#5a4632'), -8.0, 4.9, 0, cut);
  box(0.5, 8.6, 4.6, mat('#5a4632'), 8.0, 4.9, 0, cut);
  box(16.4, 0.45, 4.6, mat('#5a4632'), 0, 9.35, 0, cut);
  // tebing tanah kiri-kanan bak (menyatu, bukan panel melayang)
  const cliffL = box(4.5, 9.2, 5.2, mat('#8a6a48'), -10.2, 4.6, -0.2, cut); cliffL.rotation.z = 0.06;
  const cliffR = box(4.5, 9.2, 5.2, mat('#8a6a48'), 10.2, 4.6, -0.2, cut); cliffR.rotation.z = -0.06;
  box(5.2, 0.7, 5.6, mat('#84b45c'), -10.2, 9.45, -0.2, cut);
  box(5.2, 0.7, 5.6, mat('#84b45c'), 10.2, 9.45, -0.2, cut);
  const t1 = leafyTree(6.5, 71); t1.position.set(-11, 9.7, -1); cut.add(t1);
  const t2 = palm(7.5, -0.14, 72); t2.position.set(11.2, 9.7, -1); cut.add(t2);
  // lapisan atas hangat kaya oksigen / dasar dingin miskin oksigen
  topLayer = new THREE.Group(); topLayer.position.y = CUT.topY; cut.add(topLayer);
  topMat = new THREE.MeshLambertMaterial({ color: '#3fa8c9', transparent: true, opacity: 0.92 });
  const topBox = box(15.4, CUT.h, 3.9, topMat, 0, 0, 0, topLayer);
  box(15.4, 0.22, 3.9, mat('#bfeaf5'), 0, CUT.h / 2 + 0.08, 0, topLayer); // permukaan
  o2Fog = fogBank('#dff6ff', 10, 13, 2.2, 0.4, 21); o2Fog.position.set(0, 0.3, 2.1); topLayer.add(o2Fog);
  botLayer = new THREE.Group(); botLayer.position.y = CUT.botY; cut.add(botLayer);
  botMat = new THREE.MeshLambertMaterial({ color: '#1d4e63', transparent: true, opacity: 0.96 });
  box(15.4, CUT.h, 3.9, botMat, 0, 0, 0, botLayer);
  box(15.4, 0.55, 3.9, mat('#4a3a28'), 0, -CUT.h / 2 + 0.27, 0, botLayer); // lumpur dasar
  sulfurCut = fogBank('#c9d66a', 18, 14, 2.6, 0.55, 31);
  sulfurCut.position.set(0, -0.2, 2.15); botLayer.add(sulfurCut);
  // gundukan sisa pakan + kotoran di dasar (tumbuh saat narasi)
  wasteMound = sph(1.5, mat('#5a3f20'), 0, -CUT.h / 2 + 0.3, 1.55, botLayer);
  wasteMound.scale.set(1.9, 0.42, 0.8);
  for (let i = 0; i < 6; i++) {
    const c = sph(0.36, mat('#7a5528'), -4.5 + i * 1.8, 8, 2.45, cut);
    c.scale.y = 0.75; feedClumps.push(c);
  }
  // keramba mini di permukaan bak + ikan hidup berenang di lapisan atas
  cutKeramba = scultaSlot('keramba.glb', -4.9, CUT.topY + CUT.h / 2 - 0.05, 1.1, cut, 0.42);
  for (let i = 0; i < 6; i++) {
    const f = scultaSlot('ikan-hidup.glb', -5.6 + i * 1.45, 0, 2.45, topLayer, 1.05);
    f.userData = { ph: i * 1.13, x0: -5.6 + i * 1.45 };
    cutFish.push(f);
  }
  // label lapisan (papan menempel di muka bak)
  labelTop = sign(['ATAS: HANGAT', 'kaya oksigen'], 4.7, 1.4, { bg: '#14607e', noLegs: true });
  labelTop.position.set(3.3, 1.1, 2.3); topLayer.add(labelTop);
  labelBot = sign(['DASAR: DINGIN', 'miskin oksigen'], 4.7, 1.4, { bg: '#24343e', noLegs: true });
  labelBot.position.set(3.3, -1.05, 2.3); botLayer.add(labelBot);
  labelSulfur = sign(['GAS BELERANG', 'beracun bagi ikan'], 4.9, 1.4, { bg: '#6e6414', noLegs: true });
  labelSulfur.position.set(-4.3, 0.85, 2.35); botLayer.add(labelSulfur);
  labelWaste = sign(['SISA PAKAN + KOTORAN'], 5.4, 1.1, { bg: '#5a3a14', noLegs: true });
  labelWaste.position.set(-2.8, -1.2, 2.4); botLayer.add(labelWaste);
  const title = sign(['POTONGAN DANAU', 'lapisan seperti kue lapis'], 6.6, 1.7, { bg: '#14506e' });
  title.position.set(0, 11.3, 0.5); cut.add(title);
  for (let i = 0; i < 3; i++) {
    const a = arrow('#f2c21b', 1.9); a.position.set(-4.8 + i * 4.8, 4.4, 2.6);
    cut.add(a); upArrows.push(a);
  }
}

// ================= KARAKTER =================
const GALIH = { shirt: '#ffffff', stripes: false, pants: '#1d2a52', headband: true };
const DARMA = { shirt: '#2a7d5f', pants: '#5a4632', towel: true };
const galih = makeChar(3.95); scene.add(galih); scene.add(galih.userData.shadow);
const darma = makeChar(3.85); scene.add(darma); scene.add(darma.userData.shadow);
const crowdBases = [
  { shirt: '#3a7bd5', pants: '#264653', towel: true },
  { shirt: '#e76f51', pants: '#4a2a3a', hijab: '#f2c21b' },
  { shirt: '#7b6fd0', pants: '#2a2a4a' },
];
const crowd = crowdBases.map((base) => {
  const mesh = makeChar(3.7); scene.add(mesh); scene.add(mesh.userData.shadow);
  return { mesh, base };
});
const ACTION = {
  laugh: (t) => charAction('laugh', t),
  ask: (t) => charAction('confused', t),
  santai: (t) => charAction('idle', t, { expr: 'smile' }),
  talk: (t) => charAction('talk', t),
  point: (t, s) => charAction('point', t, { dir: s.dir ?? 1 }),
  show: (t, s) => ({ ...charAction('wave', t, { dir: s.dir ?? 1 }), expr: 'happy' }),
  scatter: (t, s) => charAction('scatterFish', t, { dir: s.dir ?? 1 }),
  walk: (t, s) => charAction('walk', t, { dir: s.dir ?? 1 }),
  shock: (t) => ({ ...charAction('idle', t, { expr: 'panic', symbol: 'shock' }),
    lean: -0.09, bob: -6 + Math.abs(osc(t, 2.2)) * 10,
    armR: [118, -96], elbowR: 30, armL: [-118, -96], elbowL: -30 }),
  panicLift: (t) => { // membungkuk mengangkat ikan mati, lalu menunjukkannya panik
    const cyc = (t % 2.4) / 2.4, lift = Math.sin(Math.min(1, cyc * 1.6) * Math.PI * 0.5);
    return { ...charAction('idle', t, { expr: 'panic', symbol: 'shock' }),
      lean: 0.3 - lift * 0.36, bob: 66 - lift * 58, headDY: 24 - lift * 30,
      armR: [104, 120 - lift * 190], elbowR: 24, armL: [-104, 120 - lift * 190], elbowL: -24,
      legSpread: 68 };
  },
  shrug: (t) => ({ ...charAction('idle', t, { expr: 'confused', symbol: '?!' }),
    headTilt: osc(t, 0.9) * 0.12, armR: [128, -38 + osc(t, 1.1) * 14], elbowR: 52,
    armL: [-128, -38 - osc(t, 1.1) * 14], elbowL: -52, bob: 10 }),
  holdHead: (t) => ({ ...charAction('idle', t, { expr: 'panic', symbol: 'sweat' }),
    lean: osc(t, 1.4) * 0.08, bob: 14 + Math.abs(osc(t, 1.4)) * 12,
    armR: [66, -168], elbowR: 74, armL: [-66, -168], elbowL: -74, legSpread: 64 }),
  stopHand: (t, s) => ({ ...charAction('idle', t, { expr: 'smile' }),
    lean: (s.dir ?? 1) * 0.05, armR: [(s.dir ?? 1) * 142, -52 + osc(t, 1.6) * 8], elbowR: 6,
    armL: [-70, 110], elbowL: -24 }),
  pullNet: (t) => { // menarik jaring panen: condong ke belakang berirama
    const p = osc(t, 0.75);
    return { ...charAction('idle', t, { expr: 'happy' }),
      lean: -0.1 - Math.max(0, p) * 0.14, bob: 20 + Math.abs(p) * 26, headDY: 8,
      armR: [96, -30 - p * 66], elbowR: 30, armL: [-96, -30 - p * 66], elbowL: -30,
      legSpread: 72, legL: [-26, 0], legR: [30, 0] };
  },
  scoopSmall: (t) => { // menyendok pakan sedikit, hati-hati
    const cyc = (t % 2.0) / 2.0, k = Math.sin(cyc * Math.PI);
    return { ...charAction('idle', t, { expr: 'smile' }),
      lean: 0.08 + k * 0.14, bob: 22 + k * 30, headDY: k * 14,
      armR: [110, 30 - k * 110], elbowR: 36, armL: [-72, 96], elbowL: -28 };
  },
};

// ================= ADEGAN (timing frasa VO terpadatkan, 17 adegan) =================
const WALK_Y = 0.78; // jalan bambu keramba utama
const SHOTS = [
  { t0: 0, t1: 2.46, zone: 'lake', sky: [0.05, 0.07], angle: 'HOOK wide pagi: ikan mati memenuhi keramba',
    label: { text: 'Pagi ini di danau', sub: 'ribuan ikan mengambang mati!', icon: 'sun' },
    cam: [[0, 7.6, 25.5], [0.6, 7.0, 22.5]], look: [[0.2, 3.3, -1], [0.6, 3.3, -1]],
    galih: { p: [-3.3, 6.9], y: DOCK_Y, pose: 'ask' },
    darma: { p: [3.1, 0.3], y: WALK_Y, pose: 'panicLift' },
    crowd: [{ p: [-5.0, 9.4], y: DOCK_Y, pose: 'shock' }, { p: [4.9, 9.2], y: DOCK_Y, pose: 'shock' }] },
  { t0: 2.46, t1: 5.0, zone: 'lake', sky: [0.07, 0.09], angle: 'push-in Pak Darma mengangkat ikan mati',
    label: { text: 'Ikan Pak Darma mati semua', sub: 'semalam masih sehat', icon: 'sun' },
    cam: [[6.4, 7.4, 21], [5.6, 6.9, 18.5]], look: [[2.4, 2.8, 0], [2.5, 2.9, 0]],
    galih: { p: [-3.6, 6.8], y: DOCK_Y, pose: 'ask' },
    darma: { p: [3.1, 0.3], y: WALK_Y, pose: 'panicLift' }, crowd: [] },
  { t0: 5.0, t1: 8.36, zone: 'lake', sky: [0.09, 0.11], angle: 'jembatan: tidak ada limbah, gimana sih Kang?',
    label: { text: 'Tidak ada limbah, tidak ada racun', sub: 'Gimana sih, Kang?', icon: 'pin' },
    cam: [[0, 8.2, 26], [0, 7.7, 23.5]], look: [[0.2, 3.1, 2.6], [0.2, 3.1, 2.6]],
    galih: { p: [-2.6, 7.4], y: DOCK_Y, pose: 'ask' },
    darma: { p: [2.4, 7.4], y: DOCK_Y, pose: 'shrug' },
    crowd: [{ p: [7.4, 8.2], y: DOCK_Y, pose: 'shrug' }] },
  { t0: 8.36, t1: 11.8, zone: 'cut', sky: [0.1, 0.11], angle: 'cutaway lapisan seperti kue lapis',
    label: { text: 'Danau punya lapisan air', sub: 'seperti kue lapis', icon: 'pin' },
    cam: [[90, 9.2, 34], [90, 8.8, 31]], look: [[90, 5.9, 0], [90, 5.9, 0]],
    galih: { p: [86.1, 6.4], y: 0.56, pose: 'point', dir: 1 },
    darma: { p: [94.0, 6.4], y: 0.56, pose: 'ask' }, crowd: [] },
  { t0: 11.8, t1: 14.37, zone: 'cut', sky: [0.11, 0.12], angle: 'lapisan atas hangat kaya oksigen, ikan berenang',
    label: { text: 'Atasnya hangat', sub: 'kaya oksigen, ikan senang', icon: 'sun' },
    cam: [[90, 9.4, 28], [90, 9.1, 26]], look: [[90, 6.3, 0], [90, 6.3, 0]],
    galih: { p: [86.1, 6.4], y: 0.56, pose: 'point', dir: 1 },
    darma: { p: [94.0, 6.4], y: 0.56, pose: 'santai' }, crowd: [] },
  { t0: 14.37, t1: 17.71, zone: 'cut', sky: [0.12, 0.13], angle: 'dasar dingin berat miskin oksigen',
    label: { text: 'Dasarnya dingin dan berat', sub: 'miskin oksigen', icon: 'moon' },
    cam: [[90, 7.8, 28], [90, 7.5, 26]], look: [[90, 5.1, 0], [90, 5.1, 0]],
    galih: { p: [86.1, 6.4], y: 0.56, pose: 'point', dir: 1 },
    darma: { p: [94.0, 6.4], y: 0.56, pose: 'ask' }, crowd: [] },
  { t0: 17.71, t1: 21.41, zone: 'cut', sky: [0.13, 0.14], angle: 'sisa pakan + kotoran menumpuk di dasar',
    label: { text: 'Sisa pakan menumpuk', sub: 'plus kotoran dari keramba', icon: 'pin' },
    cam: [[90, 8.8, 30], [90, 8.4, 27.5]], look: [[90, 5.7, 0], [90, 5.7, 0]],
    galih: { p: [86.1, 6.4], y: 0.56, pose: 'talk' },
    darma: { p: [94.0, 6.4], y: 0.56, pose: 'scatter', dir: -1 }, crowd: [] },
  { t0: 21.41, t1: 27.7, zone: 'cut', sky: [0.14, 0.16], angle: 'kuman membusukkan, kabut belerang berlabel',
    label: { text: 'Gas belerang terbentuk', sub: 'beracun bagi ikan', icon: 'pin' },
    cam: [[90, 8.2, 29], [90, 7.9, 26.5]], look: [[90, 5.4, 0], [90, 5.4, 0]],
    galih: { p: [86.1, 6.4], y: 0.56, pose: 'point', dir: 1 },
    darma: { p: [94.0, 6.4], y: 0.56, pose: 'shock' }, crowd: [] },
  { t0: 27.7, t1: 32.68, zone: 'lake', sky: [0.12, 0.15], angle: 'biasanya tidak bercampur: danau tenang, ikan hidup',
    label: { text: 'Biasanya tidak bercampur', sub: 'air hangat tetap di atas', icon: 'sun' },
    cam: [[-8.2, 8.4, 26], [-7.4, 8.0, 23.5]], look: [[0.6, 3.0, 0], [0.6, 3.0, 0]],
    galih: { p: [-4.6, 7.4], y: DOCK_Y, pose: 'point', dir: 1 },
    darma: { p: [2.9, 0.3], y: WALK_Y, pose: 'scatter', dir: -1 },
    crowd: [{ p: [8.4, 7.8], y: DOCK_Y, pose: 'santai' }] },
  { t0: 32.68, t1: 35.46, zone: 'lake', sky: [0.3, 0.42], angle: 'angin kencang + hujan deras, perahu bergoyang',
    label: { text: 'Lalu datang badai!', sub: 'angin kencang, hujan deras', icon: 'moon' },
    cam: [[7.2, 8.0, 25], [6.4, 7.6, 22.5]], look: [[0.4, 3.2, 0], [0.4, 3.2, 0]],
    galih: { p: [-4.2, 7.4], y: DOCK_Y, pose: 'holdHead' },
    darma: { p: [3.0, 0.3], y: WALK_Y, pose: 'holdHead' },
    crowd: [{ p: [-8.8, 8.0], y: DOCK_Y, pose: 'holdHead' }] },
  { t0: 35.46, t1: 39.3, zone: 'cut', sky: [0.34, 0.3], angle: 'permukaan mendingin, jadi lebih berat',
    label: { text: 'Permukaan mendingin', sub: 'jadi lebih berat dari bawahnya', icon: 'moon' },
    cam: [[90, 9.4, 31], [90, 9.0, 28.5]], look: [[90, 6.1, 0], [90, 6.1, 0]],
    galih: { p: [86.1, 6.4], y: 0.56, pose: 'point', dir: 1 },
    darma: { p: [94.0, 6.4], y: 0.56, pose: 'holdHead' }, crowd: [] },
  { t0: 39.3, t1: 44.82, zone: 'cut', sky: [0.26, 0.2], angle: 'UPWELLING: lapisan bertukar tempat',
    label: { text: 'Lapisan pun terbalik!', sub: 'ini disebut upwelling', icon: 'pin' },
    cam: [[90, 9.0, 32], [90, 8.6, 29]], look: [[90, 5.9, 0], [90, 5.9, 0]],
    galih: { p: [86.1, 6.4], y: 0.56, pose: 'show', dir: 1 },
    darma: { p: [94.0, 6.4], y: 0.56, pose: 'shock' }, crowd: [] },
  { t0: 44.82, t1: 48.45, zone: 'lake', sky: [0.2, 0.22], angle: 'air belerang naik ke keramba, ikan megap-megap',
    label: { text: 'Air dasar naik ke atas', sub: 'membawa belerang, tanpa oksigen', icon: 'pin' },
    cam: [[-7.0, 7.8, 24], [-6.2, 7.4, 21.5]], look: [[0.8, 3.0, -0.6], [0.8, 3.0, -0.6]],
    galih: { p: [-4.4, 7.4], y: DOCK_Y, pose: 'point', dir: 1 },
    darma: { p: [3.0, 0.3], y: WALK_Y, pose: 'shock' }, crowd: [] },
  { t0: 48.45, t1: 53.29, zone: 'lake', sky: [0.22, 0.24], angle: 'dalam hitungan jam ikan lemas dan mati',
    label: { text: 'Dalam hitungan jam', sub: 'ikan lemas, lalu mati', icon: 'clock' },
    cam: [[6.2, 7.4, 22], [5.4, 6.9, 19.5]], look: [[2.3, 2.9, 0], [2.4, 3.0, 0]],
    galih: { p: [-3.8, 7.0], y: DOCK_Y, pose: 'ask' },
    darma: { p: [3.1, 0.3], y: WALK_Y, pose: 'panicLift' },
    crowd: [{ p: [8.6, 8.0], y: DOCK_Y, pose: 'shock' }] },
  { t0: 53.29, t1: 57.97, zone: 'cut', sky: [0.18, 0.16], angle: 'punchline: danau membalik isi perutnya',
    label: { text: 'Bukan racun misterius', sub: 'danau membalik isi perutnya!', icon: 'pin' },
    cam: [[90, 9.2, 34], [90, 8.8, 31]], look: [[90, 5.9, 0], [90, 5.9, 0]],
    galih: { p: [86.1, 6.4], y: 0.56, pose: 'laugh' },
    darma: { p: [94.0, 6.4], y: 0.56, pose: 'shrug' }, crowd: [] },
  { t0: 57.97, t1: 61.91, zone: 'lake', sky: [0.15, 0.17], angle: 'pencegahan: jangan padat, pakan secukupnya',
    label: { text: 'Cara mencegahnya', sub: 'jangan padat, pakan secukupnya', icon: 'sun' },
    cam: [[-6.2, 7.8, 24], [-5.4, 7.4, 21.5]], look: [[0.8, 3.1, 3.2], [0.8, 3.1, 3.2]],
    galih: { p: [-2.8, 7.4], y: DOCK_Y, pose: 'stopHand', dir: 1 },
    darma: { p: [2.9, 7.4], y: DOCK_Y, pose: 'scoopSmall' }, crowd: [] },
  { t0: 61.91, t1: 68.2, zone: 'lake', sky: [0.17, 0.26], angle: 'panen lebih awal, penutup ditahan pull-back',
    label: { text: 'Panen lebih awal', sub: 'sebelum cuaca ekstrem datang', icon: 'sun' },
    cam: [[0.4, 8.2, 25], [0, 9.4, 30.5]], look: [[0.2, 3.2, 1.4], [0, 3.3, 1.0]],
    galih: { p: [-3.4, 7.6], y: DOCK_Y, pose: 'pullNet' },
    darma: { p: [3.6, 7.6], y: DOCK_Y, pose: 'pullNet' },
    crowd: [{ p: [-7.0, 8.6], y: DOCK_Y, pose: 'laugh' }, { p: [7.2, 8.6], y: DOCK_Y, pose: 'show', dir: -1 }] },
];
const TOTAL_SECONDS = 68.2;

let WORDS = [], PHRASES = [];
async function loadWords() {
  try { const r = await fetch('words.json'); if (r.ok) WORDS = await r.json(); } catch {}
  PHRASES = makePhrases(WORDS);
  window.TOTAL = Math.ceil(TOTAL_SECONDS * FPS);
}
function applySky(t) {
  const s = skyAt(t);
  sky.userData.u.top.value.copy(s.top); sky.userData.u.mid.value.copy(s.mid);
  sky.userData.u.hor.value.copy(s.hor);
  scene.fog.color.copy(s.fog); hemi.intensity = s.hemi;
  hemi.color.copy(s.mid).lerp(new THREE.Color('#ffffff'), 0.55);
  sun.color.copy(s.sun); sun.intensity = s.sunI;
  const el = lerp(0.92, 0.12, clamp01((t - 0.25) / 0.62));
  const dir = new THREE.Vector3(Math.cos(el) * Math.sin(-0.72), Math.sin(el),
                                Math.cos(el) * Math.cos(-0.72) * 0.55).normalize();
  sun.position.copy(dir).multiplyScalar(90).add(camera.position.clone().setY(0));
  sun.target.position.copy(camera.position).setY(2).add(new THREE.Vector3(0, 0, -16));
  fill.intensity = lerp(0.5, 0.16, t);
  renderer.toneMappingExposure = lerp(1.14, 0.96, clamp01((t - 0.35) / 0.55));
}
function placeChar(mesh, base, spec, f, seed, shot) {
  mesh.visible = !!spec;
  mesh.userData.shadow.visible = !!spec;
  if (!spec) return;
  const tAct = f / FPS - shot.t0;
  mesh.scale.setScalar(shot.zone === 'cut' ? 1.18 : 1);
  placeOnGround(mesh, mesh.userData.shadow, spec.p[0], spec.p[1], spec.y ?? DOCK_Y, mesh.userData.h * mesh.scale.x, 0);
  const opts = { ...base, blink: blink(f, seed), t: f / FPS,
                 ...(ACTION[spec.pose] || ACTION.santai)(tAct, spec) };
  mesh.userData.set(opts);
  mesh.userData.faceCam();
}
const C = (h) => new THREE.Color(h);
function updateProps(t, shot) {
  const storm = t >= 32.68 && t < 39.3;
  const sulfurTime = t >= 44.82 && t < 57.97;
  // ---- danau ----
  const deadOn = t < 8.36 || (t >= 48.45 && t < 57.97);
  deadFish.forEach((f, i) => {
    f.visible = deadOn;
    if (deadOn) {
      f.position.y = 0.02 + Math.sin(t * 1.6 + f.userData.ph) * 0.045;
      f.rotation.z = 2.5 + Math.sin(t * 1.3 + f.userData.ph) * 0.09;
      f.rotation.y = f.userData.ry + Math.sin(t * 0.22 + i) * 0.05;
    }
  });
  const aliveOn = (t >= 27.7 && t < 48.45) || t >= 57.97;
  const gasp = t >= 44.82 && t < 48.45;
  aliveFish.forEach((f, i) => {
    f.visible = aliveOn;
    if (!aliveOn) return;
    const swim = gasp ? 0.12 : 0.55;
    f.position.x = f.userData.x + Math.sin(t * swim + f.userData.ph) * 0.8;
    f.position.z = f.userData.z + Math.cos(t * swim * 0.8 + f.userData.ph) * 0.45;
    f.position.y = gasp ? 0.16 + Math.abs(Math.sin(t * 3.2 + i * 1.7)) * 0.3
                        : 0.05 + Math.abs(Math.sin(t * 1.8 + i * 2.1)) * 0.12;
    f.rotation.y = Math.atan2(Math.cos(t * swim + f.userData.ph), 1) + f.userData.ph;
    f.rotation.z = gasp ? Math.sin(t * 3.2 + i) * 0.5 : Math.sin(t * 2 + i) * 0.12;
  });
  rings.forEach((r, i) => {
    const k = ((t * 0.55 + i * 0.23) % 1);
    r.visible = aliveOn || t >= 61.91;
    r.scale.setScalar(0.6 + k * (gasp ? 2.6 : 1.7));
    r.material.opacity = 0.75 * (1 - k);
    r.position.y = 0.1 + (storm ? Math.sin(t * 4 + i) * 0.06 : 0);
  });
  waveCrests.forEach((w, i) => {
    w.material.opacity = storm ? 0.3 : 0.15;
    w.scale.x = (7 + (i % 4) * 3) * (storm ? 1.25 : 1);
  });
  waterMat.color.copy(storm ? C('#3d6e80') : sulfurTime ? C('#4a8a6e') : C('#2e8fa3'));
  boat.position.y = -0.18 + Math.sin(t * (storm ? 2.6 : 1.1)) * (storm ? 0.16 : 0.05);
  boat.rotation.z = Math.sin(t * (storm ? 2.2 : 0.9)) * (storm ? 0.13 : 0.03);
  kerambaMain.position.y = -0.3 + Math.sin(t * (storm ? 2.4 : 1.0) + 1) * (storm ? 0.09 : 0.03);
  kerambaMain.rotation.z = Math.sin(t * (storm ? 2.0 : 0.8)) * (storm ? 0.02 : 0.006);
  signSulfurLake.visible = sulfurTime;
  sulfurLake.userData.update(t, sulfurTime ? ease((t - 44.82) / 2.2) * (t > 53.29 ? 0.45 : 1) : 0);
  stormFog.userData.update(t, storm ? 1 : 0);
  rainGroup.visible = t >= 32.68 && t < 35.46;
  if (rainGroup.visible) rainGroup.children.forEach((s, i) => {
    const base = (i * 37 % 150) / 10;
    s.position.y = 15 - ((base + t * 11) % 15);
  });
  // ikan mati di tangan Pak Darma (mengikuti siklus angkat)
  const liftScenes = (t < 5.0) || (t >= 48.45 && t < 53.29);
  handDead.visible = liftScenes && shot.zone === 'lake';
  if (handDead.visible && shot.darma) {
    const tAct = t - shot.t0, cyc = (tAct % 2.4) / 2.4;
    const lift = Math.sin(Math.min(1, cyc * 1.6) * Math.PI * 0.5);
    handDead.position.set(shot.darma.p[0] + 0.9, (shot.darma.y ?? DOCK_Y) + lerp(0.55, 2.35, lift),
                          shot.darma.p[1] + 0.75);
    handDead.rotation.set(0, 0.95, 2.5 - lift * 0.5);
  }
  handLive.visible = false;
  // pencegahan + panen
  signPadat.visible = t >= 58.99 && t < 60.76;
  signPakan.visible = t >= 60.76 && t < 61.91;
  signPanen.visible = t >= 62.19;
  harvestNet.visible = t >= 61.91;
  if (harvestNet.visible) {
    const k = ease((t - 61.91) / 2.6);
    harvestNet.position.y = lerp(-1.15, 0.25, k) + Math.sin(t * 1.7) * 0.07;
    harvestNet.rotation.y = Math.sin(t * 0.6) * 0.1;
    netFish.forEach((f, i) => { f.rotation.z = Math.sin(t * 6 + i * 2.2) * 0.45; });
  }
  karungDock.visible = t >= 57.97;
  // ---- cutaway ----
  const swap = t < 39.3 ? 0 : ease((t - 39.3) / 3.06);
  const arc = Math.sin(swap * Math.PI);
  topLayer.position.y = lerp(CUT.topY, CUT.botY, swap);
  topLayer.position.x = -arc * 2.4;
  botLayer.position.y = lerp(CUT.botY, CUT.topY, swap);
  botLayer.position.x = arc * 2.4;
  const cool = ease((t - 35.46) / 3.4);
  topMat.color.copy(C('#3fa8c9')).lerp(C('#2a6e8a'), cool);
  const sulfurK = t < 21.41 ? 0.16 : t < 27.7 ? lerp(0.16, 1, ease((t - 21.41) / 4.5)) : 1;
  sulfurCut.userData.update(t, sulfurK);
  o2Fog.userData.update(t, 1 - swap * 0.55);
  labelSulfur.visible = t >= 22.73;
  labelWaste.visible = t >= 17.71 && t < 27.7;
  const wasteK = t < 17.71 ? 0.35 : t < 21.41 ? lerp(0.35, 1, ease((t - 17.71) / 3.4)) : 1;
  wasteMound.visible = swap < 0.6;
  wasteMound.scale.set(1.55 * wasteK, 0.38 * wasteK + 0.1, 0.75);
  feedClumps.forEach((c, i) => {
    c.visible = t >= 17.71 && t < 21.41;
    if (c.visible) {
      const k = ((t - 17.71) * 0.42 + i * 0.17) % 1;
      c.position.y = lerp(8.7, 1.85, ease(k));
      c.position.x = -4.5 + i * 1.8 + Math.sin(t * 2 + i * 2) * 0.18;
    }
  });
  cutFish.forEach((f, i) => {
    f.position.x = f.userData.x0 + Math.sin(t * 0.7 + f.userData.ph) * 1.1;
    // ikan tetap dekat permukaan walau lapisannya tenggelam (megap-megap)
    f.position.y = (CUT.topY - topLayer.position.y) + 0.25 +
                   Math.abs(Math.sin(t * (swap > 0.4 ? 3.4 : 1.6) + i * 1.9)) * 0.22;
    f.rotation.y = Math.cos(t * 0.7 + f.userData.ph) > 0 ? 0 : Math.PI;
    f.rotation.z = swap > 0.4 ? Math.sin(t * 3.4 + i) * 0.45 : Math.sin(t * 2 + i) * 0.1;
  });
  upArrows.forEach((a, i) => {
    a.visible = (t >= 39.3 && t < 44.82) || (t >= 53.29 && t < 57.97);
    a.position.y = 4.4 + Math.sin(t * 2.6 + i * 1.2) * 0.35;
  });
}
window.renderFrame = (f) => {
  const t = f / FPS;
  og.clearRect(0, 0, W, H);
  const shot = SHOTS.find((s) => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
  const k = ease((t - shot.t0) / Math.max(0.01, shot.t1 - shot.t0));
  world.visible = shot.zone === 'lake';
  cut.visible = shot.zone === 'cut';
  for (const a of animated) a(f);
  for (const cl of clouds) cl.c.position.x = cl.x + ((t * cl.sp) % 26);
  camera.position.set(...shot.cam[0].map((v, i) => lerp(v, shot.cam[1][i], k)));
  camera.lookAt(...shot.look[0].map((v, i) => lerp(v, shot.look[1][i], k)));
  applySky(lerp(shot.sky[0], shot.sky[1], k));
  placeChar(galih, GALIH, shot.galih, f, 1, shot);
  placeChar(darma, DARMA, shot.darma, f, 3, shot);
  crowd.forEach((c, i) => placeChar(c.mesh, c.base, (shot.crowd || [])[i], f, 5 + i * 2, shot));
  updateProps(t, shot, k);
  sky.position.copy(camera.position);
  renderer.render(scene, camera);
  og.drawImage(glCanvas, 0, 0);
  if (shot.label) cornerLabel(og, W, H, { ...shot.label, progress: (t - shot.t0) * FPS / 12 });
  karaokeTimed(og, W, H, WORDS, t, PHRASES);
  return true;
};
Promise.all([loadWords(), loadSculta()]).then(() => { window.ready = true; })
  .catch((e) => { window.err = String(e); console.log('ERR load', e); });
