// Pisang Pasar Bu Sari — storytelling edukasi, lokasi PASAR (anti-monoton,
// perintah bos 2026-12-14: lokasi jangan itu-itu saja, pola misteri/observasi,
// BUKAN Pak Hendra mengejek). VO Google TTS Puck 73,64 dtk -> jeda dipadatkan
// jadi 65,07 dtk; total 68,6 dtk = VO + tahan penutup 3,5 dtk, TANPA kartu TAMAT.
// Aset Sculta: pisang hijau/kuning, karung, lapak 3 warna, timbangan,
// keranjang, payung. Checklist Pak Slamet + aksi-narasi wajib.
import * as THREE from './lib/three.module.js';
import { drawRefChar, charAction, cornerLabel, makePhrases, karaokeTimed, signCanvas } from './refstyle.js';
import { GLTFLoader } from './lib/GLTFLoader.js';
import { palm, leafyTree, banana, bush, mountain, cloudGroup, birds,
         groundSet, powerPole, wire, bucket, particles, skyAt, makeSky, mat,
         contactShadow, sunDisc, placeChar as placeOnGround, avoidObstacles } from './village.js';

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
scene.fog = new THREE.Fog('#d8ecf4', 95, 400);
const camera = new THREE.PerspectiveCamera(46, W / H, 0.1, 1200);
const sky = makeSky(); scene.add(sky);
const hemi = new THREE.HemisphereLight('#eaf6ff', '#8a7a5a', 1.12); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff3d6', 2.9);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, far: 220 });
sun.shadow.bias = -0.0006; scene.add(sun); scene.add(sun.target);
const fill = new THREE.DirectionalLight('#ffe8c8', 0.5); fill.position.set(6, 10, 40); scene.add(fill);

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => { t = clamp01(t); return t * t * (3 - 2 * t); };
const blink = (f, seed = 1) => ((f + seed * 29) % (83 + seed * 17)) < 3 ? 1 : 0;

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
  const s = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 11), m);
  s.position.set(x, y, z); s.castShadow = s.receiveShadow = true;
  if (parent) parent.add(s); return s;
};
function sign(lines, w, h, opts = {}) {
  const tex = new THREE.CanvasTexture(signCanvas(lines, opts));
  tex.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group();
  const board = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12),
    [mat('#6b4a2a'), mat('#6b4a2a'), mat('#6b4a2a'), mat('#6b4a2a'),
     new THREE.MeshLambertMaterial({ map: tex }), mat('#6b4a2a')]);
  board.castShadow = true; g.add(board);
  cyl(0.07, 0.07, 1.6, mat('#6b4a2a'), -w / 2 + 0.3, -h / 2 - 0.7, 0, g, 8);
  cyl(0.07, 0.07, 1.6, mat('#6b4a2a'), w / 2 - 0.3, -h / 2 - 0.7, 0, g, 8);
  return g;
}

// ---------- aset Sculta ----------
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
    // Origin aset pisang Sculta ada ~1,5 satuan di bawah sisirnya (geometri
    // y +0,95..+2,05); geser ke tengah sisir supaya posisi grup = posisi pisang.
    // Tanpa ini pisang tampil melayang jauh di atas tangan/meja/karung.
    if (slot.file.startsWith('pisang-')) obj.position.y = -1.5;
    obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    slot.g.add(obj);
  }
}

// ================= PASAR =================
const world = new THREE.Group(); scene.add(world);
const clouds = [], animated = [];
{
  world.add(groundSet());
  // lantai pasar: paving hangat menyatu, bukan tanah kosong
  box(64, 0.22, 42, mat('#c9b18c'), 0, 0.11, 2, world);
  for (let i = -7; i <= 7; i++) box(0.14, 0.24, 42, mat('#b89c72'), i * 4.4, 0.12, 2, world);
  for (let i = -4; i <= 4; i++) box(64, 0.24, 0.14, mat('#b89c72'), 0, 0.12, 2 + i * 4.4, world);
  const mtn = mountain(240, 40); mtn.position.set(-6, 0, -110); world.add(mtn);
  for (const [x, z, h, sd] of [[-26, -26, 8, 41], [24, -27, 8.5, 42], [-34, -14, 7, 43], [34, -15, 7.5, 44]]) {
    const t = leafyTree(h, sd); t.position.set(x, 0, z); world.add(t);
  }
  for (const [x, z, h, lean, sd] of [[-20, -20, 10, 0.15, 51], [20, -21, 10.5, -0.16, 52]]) {
    const p = palm(h, lean, sd); p.position.set(x, 0, z); world.add(p);
  }
  for (const [x, y, z, s, sd] of [[-46, 40, -112, 2.3, 91], [8, 45, -126, 2.8, 92], [52, 38, -104, 2.0, 93]]) {
    const c = cloudGroup(s, sd); c.position.set(x, y, z); world.add(c);
    clouds.push({ c, x, sp: 0.14 + sd % 5 * 0.035 });
  }
  const flock = birds(8, 96); flock.position.set(-10, 24, -55); world.add(flock);
  animated.push((f) => flock.userData.update(f));
  const pole1 = powerPole(9.2); pole1.position.set(19, 0, 6); world.add(pole1);
  const pole2 = powerPole(9.2); pole2.position.set(-19, 0, 7); world.add(pole2);
  world.add(wire(new THREE.Vector3(-19, 8.7, 7), new THREE.Vector3(19, 8.7, 6), 1.1));
}
// bunting bendera warna-warni melintang pasar
{
  const cols = ['#e53935', '#f2c21b', '#2a9d8f', '#3a7bd5', '#e76f51', '#7b6fd0'];
  for (const [z, y] of [[6.5, 10.2], [-9, 10.6]]) {
    for (let i = 0; i < 17; i++) {
      const x = -17 + i * 2.12, sag = Math.sin(i / 16 * Math.PI) * -0.9;
      const flag = box(0.8, 1.0, 0.05, mat(cols[i % 6]), x, y + sag - 0.6, z, world);
      flag.rotation.z = Math.cos(i / 16 * Math.PI) * 0.14;
    }
    world.add(wire(new THREE.Vector3(-18, y, z), new THREE.Vector3(18, y, z), 0.95));
  }
}
// krat buah/sayur prosedural (isi bola warna) untuk lapak tetangga
function krat(x, z, ry, colors, parent = world, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0.22, z); g.rotation.y = ry; g.scale.setScalar(s);
  parent.add(g);
  box(2.2, 0.75, 1.5, mat('#a9743c'), 0, 0.38, 0, g);
  box(2.3, 0.14, 1.6, mat('#8a5a2e'), 0, 0.8, 0, g);
  let n = 0;
  for (let ix = -2; ix <= 2; ix++) for (let iz = -1; iz <= 1; iz++) {
    sph(0.3, mat(colors[n++ % colors.length]), ix * 0.42 + (iz % 2) * 0.12, 1.05, iz * 0.44, g);
  }
  return g;
}
// lapak tetangga kiri-kanan + belakang (menyatu: meja+tiang+terpal satu aset)
const lapakKiri = scultaSlot('lapak-biru.glb', -12.5, 0.22, -5.5, world, 1.55);
lapakKiri.rotation.y = 0.42;
const lapakKanan = scultaSlot('lapak-hijau.glb', 12.5, 0.22, -5.5, world, 1.55);
lapakKanan.rotation.y = -0.42;
const lapakBelakang1 = scultaSlot('lapak-hijau.glb', -8.5, 0.22, -15, world, 1.4);
lapakBelakang1.rotation.y = 0.15;
const lapakBelakang2 = scultaSlot('lapak-biru.glb', 8.5, 0.22, -15, world, 1.4);
lapakBelakang2.rotation.y = -0.15;
const payung1 = scultaSlot('payung.glb', -17.5, 0.22, 2.5, world, 1.35);
const payung2 = scultaSlot('payung.glb', 17.5, 0.22, 2.0, world, 1.35);
payung2.rotation.y = 1.2;
krat(-12.2, -2.6, 0.4, ['#e53935', '#f28c28', '#f2c21b']);
krat(-14.6, -4.4, 0.5, ['#43a047', '#7cb342', '#c0ca33']);
krat(12.2, -2.6, -0.4, ['#fb8c00', '#fdd835', '#e53935']);
krat(14.6, -4.4, -0.5, ['#8e24aa', '#5e35b1', '#3949ab']);
krat(-8.5, -12.4, 0.15, ['#e53935', '#43a047', '#fdd835'], world, 0.9);
krat(8.5, -12.4, -0.15, ['#fb8c00', '#e53935', '#7cb342'], world, 0.9);
krat(-16.8, 5.2, 0.3, ['#43a047', '#fdd835', '#fb8c00'], world, 0.95);
krat(16.8, 5.6, -0.3, ['#e53935', '#f28c28', '#8e24aa'], world, 0.95);
const signSayur = sign(['SAYUR SEGAR'], 3.6, 0.95, { bg: '#14506e' });
signSayur.position.set(-12.5, 4.6, -3.4); signSayur.rotation.y = 0.42; world.add(signSayur);
const signBuah = sign(['BUAH MANIS'], 3.6, 0.95, { bg: '#1e6e35' });
signBuah.position.set(12.5, 4.6, -3.4); signBuah.rotation.y = -0.42; world.add(signBuah);
const signPasar = sign(['PASAR PAGI', 'buka tiap hari'], 5.2, 1.5, { bg: '#7a3a14' });
signPasar.position.set(0, 7.6, -14.5); world.add(signPasar);

// ---- lapak utama Bu Sari (merah-putih) ----
const lapakSari = scultaSlot('lapak-merah.glb', 0, 0.22, -2.2, world, 1.7);
const TABLE_Y = 0.22 + 1.61 * 1.7; // permukaan meja ~2,96
const signSari = sign(['LAPAK BU SARI', 'pisang • buah segar'], 4.6, 1.25, { bg: '#8a2a1a' });
signSari.position.set(0, 5.35, -0.35); world.add(signSari);
// tumpukan pisang hijau di meja (diganti kuning setelah karung dibuka)
const greenPile = [], yellowPile = [];
for (const [x, z, ry] of [[-2.7, -1.15, 0.4], [-0.95, -1.05, -0.3], [0.85, -1.2, 0.9], [2.55, -1.1, -0.7], [-1.85, -2.55, 1.2], [1.55, -2.6, 0.2]]) {
  const b = scultaSlot('pisang-hijau.glb', x, TABLE_Y + 0.3, z, world, 0.98);
  b.rotation.set(-1.38, ry, 0); greenPile.push(b);
  const y = scultaSlot('pisang-kuning.glb', x, TABLE_Y + 0.3, z, world, 0.98);
  y.rotation.set(-1.38, ry, 0); y.visible = false; yellowPile.push(y);
}
const timbangan = scultaSlot('timbangan.glb', 3.1, TABLE_Y, -2.9, world, 0.85);
timbangan.rotation.y = Math.PI;
const keranjang1 = scultaSlot('keranjang.glb', -2.0, 0.22, 0.95, world, 1.15);
const keranjang2 = scultaSlot('keranjang.glb', 4.9, 0.22, 0.6, world, 1.0);
keranjang2.rotation.y = 0.8;
const bucket1 = bucket('#e53935', 0.5, 0.75); bucket1.position.set(-5.6, 0.22, -0.6); world.add(bucket1);
// karung utama + pisang yang dipegang/dimasukkan (posisi diatur per adegan)
const karung = scultaSlot('karung.glb', 4.3, 0.22, 2.6, world, 1.25);
const bunchYellowHand = scultaSlot('pisang-kuning.glb', 0, 3, 4, world, 0.95);
const bunchGreenHand = scultaSlot('pisang-hijau.glb', 0, 3, 4, world, 0.95);
const bunchReveal = scultaSlot('pisang-kuning.glb', 4.3, 2.4, 2.6, world, 1.05);
bunchReveal.visible = false;
const glowReveal = sunDisc(2.6); glowReveal.position.set(4.3, 3.6, 1.8); world.add(glowReveal);
glowReveal.visible = false;

// ================= CUTAWAY DALAM KARUNG (x=90) =================
const cut = new THREE.Group(); cut.position.set(90, 0, 0); scene.add(cut);
const cutGreen = [], cutYellow = [];
let gasParticles;
{
  box(26, 0.3, 14, mat('#a8906a'), 0, -0.15, 1, cut);
  // karung raksasa terbuka: badan goni silinder + bibir, isi terlihat dari depan
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(4.6, 3.9, 6.4, 36, 1, true, 0.78, Math.PI * 2 - 1.56),
    new THREE.MeshLambertMaterial({ color: '#c2a06e', side: THREE.DoubleSide }));
  body.position.set(0, 3.2, -1.2); body.castShadow = body.receiveShadow = true; cut.add(body);
  const bottom = cyl(3.95, 3.95, 0.25, mat('#a8845a'), 0, 0.12, -1.2, cut, 28);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.32, 12, 36), mat('#a8845a'));
  rim.rotation.x = Math.PI / 2; rim.position.set(0, 6.4, -1.2); rim.castShadow = true; cut.add(rim);
  const rope = new THREE.Mesh(new THREE.TorusGeometry(4.35, 0.14, 10, 36), mat('#d84315'));
  rope.rotation.x = Math.PI / 2; rope.position.set(0, 5.5, -1.2); cut.add(rope);
  const patch = box(1.7, 1.5, 0.12, mat('#8fae9c'), 2.6, 2.2, 3.1, cut); patch.rotation.y = 0.5;
  // pisang matang di tengah (sumber etilen), hijau mengelilingi -> berubah kuning
  const center = scultaSlot('pisang-kuning.glb', 0, 2.55, 0.75, cut, 1.45);
  center.rotation.set(-0.18, 0.3, Math.PI);
  for (const [x, y, z, ry] of [[-2.45, 1.05, 0.35, 0.7], [2.45, 1.05, 0.35, -0.7], [-1.55, 2.1, -0.55, 1.1], [1.55, 2.1, -0.55, -1.1], [0, 1.0, 1.15, 0.2]]) {
    const g = scultaSlot('pisang-hijau.glb', x, y, z, cut, 1.25);
    g.rotation.set(-0.15, ry, Math.PI); cutGreen.push(g);
    const yb = scultaSlot('pisang-kuning.glb', x, y, z, cut, 1.25);
    yb.rotation.set(-0.15, ry, Math.PI); yb.visible = false; cutYellow.push(yb);
  }
  gasParticles = particles(520, { color: '#c6e86a', size: 0.17, opacity: 0.85 });
  cut.add(gasParticles);
  const s1 = sign(['GAS ETILEN', 'dari pisang matang'], 5.4, 1.6, { bg: '#4a6e14' });
  s1.position.set(0, 10.6, 0.5); cut.add(s1);
  const s2 = sign(['DI KARUNG', 'tertutup rapat'], 4.6, 1.3, { bg: '#7a3a14' });
  s2.position.set(0, 8.7, 0.5); s2.scale.setScalar(0.9); cut.add(s2);
}
// ================= PERBANDINGAN (x=180): karung tertutup vs udara terbuka =================
const comp = new THREE.Group(); comp.position.set(180, 0, 0); scene.add(comp);
{
  box(26, 0.3, 14, mat('#a8906a'), 0, -0.15, 1, comp);
  const k1 = scultaSlot('karung.glb', -4.3, 0, 0.5, comp, 1.9);
  const y1 = scultaSlot('pisang-kuning.glb', -4.3, 4.62, 0.5, comp, 1.3);
  y1.rotation.set(-0.15, 0.4, Math.PI);
  const s1 = sign(['KARUNG TERTUTUP', 'kuning semalaman'], 4.7, 1.4, { bg: '#4a6e14' });
  s1.position.set(-4.3, 8.4, 0.5); comp.add(s1);
  // meja udara terbuka dengan pisang tetap hijau
  box(5.6, 0.3, 3.2, mat('#a9743c'), 4.3, 2.2, 0.5, comp);
  for (const [dx, dz] of [[-2.9, -1.3], [2.9, -1.3], [-2.9, 1.3], [2.9, 1.3]])
    box(0.22, 2.2, 0.22, mat('#8a5a2e'), 4.3 + dx * 0.85, 1.1, 0.5 + dz, comp);
  for (const [x, ry] of [[2.9, 0.5], [4.3, -0.4], [5.7, 0.9]]) {
    const g = scultaSlot('pisang-hijau.glb', x, 2.62, 0.5, comp, 1.05);
    g.rotation.set(-1.38, ry, 0);
  }
  const s2 = sign(['UDARA TERBUKA', 'tetap hijau'], 4.7, 1.4, { bg: '#5a6a72' });
  s2.position.set(4.3, 8.4, 0.5); comp.add(s2);
  const sunC = sunDisc(5); sunC.position.set(0, 14, -26); comp.add(sunC);
}

// ================= KARAKTER =================
const GALIH = { shirt: '#ffffff', stripes: false, pants: '#1d2a52', headband: true };
const SARI = { shirt: '#e76f51', pants: '#6a3a5a', hijab: '#f2c21b', apron: '#2a7d8f' };
const galih = makeChar(3.95); scene.add(galih); scene.add(galih.userData.shadow);
const sari = makeChar(3.8); scene.add(sari); scene.add(sari.userData.shadow);
const crowdBases = [
  { shirt: '#2a9d8f', pants: '#264653', hijab: '#e76f51' },
  { shirt: '#7b6fd0', pants: '#2a2a4a' },
  { shirt: '#f2c21b', pants: '#3a3a44', hijab: '#3a7bd5' },
  { shirt: '#43a047', pants: '#37474f' },
  { shirt: '#e53935', pants: '#4a2a3a', hijab: '#7b6fd0' },
];
const crowd = crowdBases.map((base) => {
  const mesh = makeChar(3.65 + Math.random() * 0.001);
  scene.add(mesh); scene.add(mesh.userData.shadow);
  return { mesh, base };
});
const osc = (t, f, ph = 0) => Math.sin((t * f + ph) * Math.PI * 2);
// AKSI-NARASI: tiap aksi kalimat divisualkan sinkron timing VO.
const ACTION = {
  laugh: (t) => charAction('laugh', t),
  ask: (t) => charAction('confused', t),
  santai: (t) => charAction('idle', t, { expr: 'smile' }),
  talk: (t) => charAction('talk', t),
  point: (t, s) => charAction('point', t, { dir: s.dir ?? 1 }),
  show: (t, s) => ({ ...charAction('wave', t, { dir: s.dir ?? 1 }), expr: 'happy' }),
  shakeNo: (t) => ({ ...charAction('idle', t, { expr: 'annoyed' }),
    headTilt: osc(t, 1.6) * 0.14, armR: [70, 60], elbowR: 40, armL: [-70, 60], elbowL: -40 }),
  complain: (t) => ({ ...charAction('shout', t, { dir: -1 }), symbol: 'anger' }),
  take: (t) => { // mengambil sisir pisang: meraih ke meja lalu mengangkat
    const k = ease(Math.min(1, t / 1.6)), lift = ease(Math.max(0, Math.min(1, (t - 1.6) / 1.2)));
    return { ...charAction('idle', t, { expr: 'smile' }), lean: 0.16 * k - 0.05 * lift,
      bob: 26 * k - 8 * lift, headDY: 14 * k,
      armR: [60 + k * 70 - lift * 30, 40 - lift * 150], elbowR: 20,
      armL: [-66, 110], elbowL: -24 };
  },
  holdUp: (t) => ({ ...charAction('talk', t, { expr: 'happy' }),
    armR: [96, -118 + osc(t, 0.9) * 10], elbowR: 12, armL: [-80, 70], elbowL: -36,
    lean: -0.04, bob: 6 }),
  putIn: (t) => { // memasukkan pisang ke karung: membungkuk berulang
    const cyc = (t % 1.5) / 1.5, bend = Math.sin(cyc * Math.PI);
    return { ...charAction('idle', t, { expr: 'smile' }), lean: 0.1 + bend * 0.2,
      bob: 18 + bend * 42, headDY: bend * 22,
      armR: [148, -6 - bend * 46], elbowR: 18, armL: [64, 16 - bend * 40], elbowL: -30,
      legSpread: 64 };
  },
  tie: (t) => { // mengikat karung: dua tangan memutar tali
    const a = t * Math.PI * 2 * 1.1;
    return { ...charAction('idle', t, { expr: 'smile' }), lean: 0.22, bob: 52,
      headDY: 26, armR: [52 + Math.cos(a) * 44, 92 + Math.sin(a) * 34], elbowR: 34,
      armL: [-52 - Math.cos(a) * 44, 92 - Math.sin(a) * 34], elbowL: -34, legSpread: 66 };
  },
  openSlow: (t) => { // membuka karung pelan-pelan: bungkuk, tangan menarik bibir karung
    const k = ease(Math.min(1, t / 2.6));
    return { ...charAction('peek', t, { dir: 1, expr: 'curious', symbol: null }),
      lean: 0.3 - k * 0.14, bob: 74 - k * 34, headDY: 26 - k * 12,
      armR: [92, 96 - k * 66], elbowR: 26, armL: [-40, 96 - k * 50], elbowL: -30 };
  },
  shock: (t) => ({ ...charAction('idle', t, { expr: 'panic', symbol: 'shock' }),
    lean: -0.09, bob: -6 + Math.abs(osc(t, 2.2)) * 10, headTilt: osc(t, 2.2) * 0.05,
    armR: [118, -96], elbowR: 30, armL: [-118, -96], elbowL: -30 }),
  serve: (t) => { // melayani pembeli: tangan bergantian menyodorkan + timbang
    const s = osc(t, 0.85);
    return { ...charAction('talk', t, { expr: 'happy' }), lean: osc(t, 0.85) * 0.05,
      armR: [92 + s * 26, -8 - Math.abs(s) * 44], elbowR: 22,
      armL: [-92 - s * 26, -8 - Math.abs(osc(t, 0.85, 0.5)) * 44], elbowL: -22, bob: 10 };
  },
  walk: (t, s) => charAction('walk', t, { dir: s.dir ?? 1 }),
  crowdIn: (t, s) => ({ ...charAction('walk', t, { dir: s.dir ?? -1 }), expr: 'happy',
    armR: [84, -70 + osc(t, 1.8) * 22], elbowR: 20 }),
};
const OBSTACLES = [{ minX: -4.2, maxX: 4.2, minZ: -4.4, maxZ: -0.2 }];

// ================= ADEGAN (timing kalimat VO terpadatkan) =================
// mulai kalimat: 0, 4.35, 9.24, 12.99, 17.07, 19.95, 24.13, 27.23, 31.32,
// 34.55, 39.22, 42.69, 46.72, 50.49, 55.08, 58.32, 60.79; VO habis 65.07.
const SHOTS = [
  { t0: 0, t1: 4.35, zone: 'pasar', sky: [0.05, 0.09], angle: 'wide pasar push-in hook paradoks',
    label: { text: 'Pasar pagi', sub: 'pisang hijau masuk karung?', icon: 'pin' },
    cam: [[0, 7.6, 27], [0.8, 6.8, 23]], look: [[0.2, 3.4, 0], [0.8, 3.5, 0]],
    galih: { p: [-3.0, 5.6], pose: 'ask' }, sari: { p: [3.4, 4.6], pose: 'putIn' },
    crowd: [{ p: [-11, 7.5], p2: [-7, 7.0], pose: 'walk', dir: 1, bobWalk: true },
            { p: [12, 8.5], p2: [8.5, 8.0], pose: 'walk', dir: -1, bobWalk: true }] },
  { t0: 4.35, t1: 9.24, zone: 'pasar', sky: [0.09, 0.13], angle: 'wide lapak Bu Sari penuh hijau',
    label: { text: 'Lapak Bu Sari', sub: 'penuh pisang hijau keras', icon: 'sun' },
    cam: [[-8.5, 6.4, 20], [-7.4, 6.0, 18]], look: [[0.4, 3.2, -0.6], [0.4, 3.3, -0.6]],
    galih: { p: [-5.4, 5.2], pose: 'santai' }, sari: { p: [0.4, 1.9], pose: 'show', dir: -1 },
    crowd: [{ p: [9.5, 6.5], pose: 'shakeNo' }, { p: [-11.5, 8.8], p2: [-13.5, 8.4], pose: 'walk', dir: -1, bobWalk: true }] },
  { t0: 9.24, t1: 12.99, zone: 'pasar', sky: [0.13, 0.16], angle: 'medium pembeli menolak push-in',
    label: { text: 'Yang hijau tidak laku!', sub: 'pembeli maunya kuning', icon: 'sun' },
    cam: [[7.2, 5.0, 16.5], [6.4, 4.7, 14.5]], look: [[2.6, 2.8, 1.6], [2.6, 2.9, 1.6]],
    galih: { p: [-4.6, 5.4], pose: 'santai' }, sari: { p: [1.2, 2.2], pose: 'complain' },
    crowd: [{ p: [5.6, 5.8], pose: 'shakeNo' }, { p: [8.6, 7.4], pose: 'shakeNo' }] },
  { t0: 12.99, t1: 17.07, zone: 'pasar', sky: [0.16, 0.19], angle: 'medium Galih mengambil pisang kuning',
    label: { text: 'Satu sisir kuning', sub: 'Kang Galih mengambilnya', icon: 'pin' },
    cam: [[-6.8, 5.2, 16], [-5.8, 4.9, 14]], look: [[-2.2, 3.0, 0.8], [-2.2, 3.1, 0.8]],
    galih: { p: [-3.4, 3.4], pose: 'take' }, sari: { p: [2.6, 2.4], pose: 'ask' },
    crowd: [{ p: [8.8, 7.6], pose: 'santai' }] },
  { t0: 17.07, t1: 19.95, zone: 'pasar', sky: [0.19, 0.22], angle: 'over-shoulder jembatan pisang matang',
    label: { text: 'Pisang matang ini kuncinya', sub: 'kata Kang Galih', icon: 'clock' },
    cam: [[3.2, 5.4, 15.5], [2.7, 5.1, 14]], look: [[-2.4, 3.2, 1.4], [-2.5, 3.2, 1.4]],
    galih: { p: [-3.2, 4.2], pose: 'holdUp' }, sari: { p: [0.9, 5.8], pose: 'ask' },
    crowd: [] },
  { t0: 19.95, t1: 24.13, zone: 'pasar', sky: [0.22, 0.3], angle: 'wide memasukkan pisang ke karung',
    label: { text: 'Masuk karung yang sama', sub: 'hijau + matang', icon: 'clock' },
    cam: [[8.8, 6.2, 20], [8.0, 5.9, 18]], look: [[2.8, 2.8, 1.2], [2.8, 2.9, 1.2]],
    galih: { p: [-3.2, 5.0], pose: 'santai' }, sari: { p: [3.2, 4.4], pose: 'putIn' },
    crowd: [{ p: [-11, 8.6], p2: [-8, 8.2], pose: 'walk', dir: 1, bobWalk: true }] },
  { t0: 24.13, t1: 27.23, zone: 'pasar', sky: [0.3, 0.44], angle: 'medium mengikat karung sore',
    label: { text: 'Diikat rapat', sub: 'ditaruh di pojok lapak', icon: 'clock' },
    cam: [[7.8, 4.9, 15], [7.2, 5.2, 16.5]], look: [[3.6, 2.4, 2.0], [3.6, 2.5, 2.0]],
    galih: { p: [-4.2, 5.2], pose: 'point', dir: 1 }, sari: { p: [3.0, 4.6], pose: 'tie' },
    crowd: [] },
  { t0: 27.23, t1: 31.32, zone: 'pasar', sky: [0.04, 0.08], angle: 'medium pagi membuka karung push-in',
    label: { text: 'Keesokan paginya', sub: 'karung dibuka pelan-pelan', icon: 'sun' },
    cam: [[7.9, 5.2, 16], [6.9, 4.8, 13.5]], look: [[3.8, 2.6, 2.2], [3.9, 2.7, 2.2]],
    galih: { p: [-4.4, 5.4], pose: 'santai' }, sari: { p: [2.9, 4.7], pose: 'openSlow' },
    crowd: [{ p: [-11.5, 8.4], p2: [-9, 8.0], pose: 'walk', dir: 1, bobWalk: true }] },
  { t0: 31.32, t1: 34.55, zone: 'pasar', sky: [0.08, 0.11], reveal: true, angle: 'push-in kuning keemasan',
    label: { text: 'Kuning keemasan!', sub: 'semua pisang berubah', icon: 'sun' },
    cam: [[6.0, 5.1, 14.5], [5.3, 4.8, 12.5]], look: [[3.6, 3.0, 2.0], [3.7, 3.1, 2.0]],
    galih: { p: [-3.8, 5.2], pose: 'show', dir: 1 }, sari: { p: [1.6, 4.9], pose: 'shock' },
    crowd: [] },
  { t0: 34.55, t1: 39.22, zone: 'pasar', sky: [0.11, 0.14], reveal: true, angle: 'wide kerumunan pembeli',
    label: { text: 'Kok bisa?!', sub: 'lapak dikerubungi pembeli', icon: 'pin' },
    cam: [[0, 7.4, 25], [0.6, 6.8, 22]], look: [[0.4, 3.4, 0.6], [0.6, 3.5, 0.6]],
    galih: { p: [-4.1, 6.4], pose: 'laugh' }, sari: { p: [0.2, 2.0], pose: 'serve' },
    crowd: [{ p: [6.2, 8.6], p2: [3.9, 6.6], pose: 'crowdIn', dir: -1, bobWalk: true },
            { p: [-6.8, 9.0], p2: [-3.4, 7.4], pose: 'crowdIn', dir: 1, bobWalk: true },
            { p: [4.6, 10.0], p2: [1.9, 7.8], pose: 'crowdIn', dir: -1, bobWalk: true },
            { p: [-4.8, 10.6], p2: [-1.6, 8.4], pose: 'crowdIn', dir: 1, bobWalk: true }] },
  { t0: 39.22, t1: 42.69, zone: 'cut', sky: [0.1, 0.09], angle: 'cutaway karung gas etilen',
    label: { text: 'Gas etilen', sub: 'dari pisang matang', icon: 'pin' },
    cam: [[90, 6.8, 21], [90, 6.5, 19]], look: [[90, 5.4, 0], [90, 5.4, 0]],
    galih: null, sari: null, crowd: [] },
  { t0: 42.69, t1: 46.72, zone: 'cut', sky: [0.09, 0.1], angle: 'cutaway sinyal matang menyebar',
    label: { text: 'Sinyal untuk ikut matang', sub: 'gas menyebar ke pisang hijau', icon: 'pin' },
    cam: [[87.8, 6.2, 19], [89, 6.4, 17.5]], look: [[90, 5.0, 0.6], [90, 5.1, 0.6]],
    galih: null, sari: null, crowd: [] },
  { t0: 46.72, t1: 50.49, zone: 'cut', sky: [0.55, 0.72], angle: 'cutaway semalaman berubah kuning',
    label: { text: 'Terkumpul semalaman', sub: 'bekerja di karung tertutup', icon: 'moon' },
    cam: [[90, 7.2, 22], [90, 6.8, 20]], look: [[90, 5.6, 0], [90, 5.6, 0]],
    galih: null, sari: null, crowd: [] },
  { t0: 50.49, t1: 55.08, zone: 'comp', sky: [0.1, 0.12], angle: 'perbandingan karung vs udara terbuka',
    label: { text: 'Satu pisang matang', sub: 'mematangkan satu karung penuh', icon: 'sun' },
    cam: [[180, 7.4, 30], [180, 7.0, 27.5]], look: [[180, 4.9, 0.4], [180, 4.9, 0.4]],
    galih: { p: [186.8, 4.8], y: 0, pose: 'point', dir: -1 },
    sari: { p: [173.2, 4.8], y: 0, pose: 'shock' }, crowd: [] },
  { t0: 55.08, t1: 58.32, zone: 'pasar', sky: [0.2, 0.26], reveal: true, sold: true, angle: 'wide siang habis terjual',
    label: { text: 'Siangnya habis terjual', sub: 'lapak Bu Sari laris', icon: 'sun' },
    cam: [[-8.0, 6.6, 21], [-7.2, 6.3, 19]], look: [[0.4, 3.3, 0.2], [0.4, 3.4, 0.2]],
    galih: { p: [-5.8, 6.0], pose: 'laugh' }, sari: { p: [0.2, 2.0], pose: 'serve' },
    crowd: [{ p: [4.8, 6.2], pose: 'show', dir: -1 }, { p: [-3.4, 7.4], pose: 'show', dir: 1 },
            { p: [7.6, 8.2], p2: [11, 8.8], pose: 'walk', dir: 1, bobWalk: true }] },
  { t0: 58.32, t1: 60.79, zone: 'pasar', sky: [0.26, 0.32], reveal: true, sold: true, angle: 'medium Bu Sari minta lagi pull-back',
    label: { text: 'Besok bawa lagi ya, Kang!', sub: 'kata Bu Sari', icon: 'clock' },
    cam: [[5.4, 5.2, 16], [5.9, 5.5, 17.5]], look: [[-0.6, 3.0, 2.2], [-0.7, 3.0, 2.2]],
    galih: { p: [-4.4, 5.6], pose: 'santai' }, sari: { p: [1.4, 4.8], pose: 'plead2' },
    crowd: [] },
  { t0: 60.79, t1: 68.6, zone: 'pasar', sky: [0.32, 0.42], reveal: true, sold: true, angle: 'wide penutup lelucon ditahan',
    label: { text: 'Siap, Bu!', sub: 'yang hijau nanti kangen', icon: 'sun' },
    cam: [[0.2, 6.8, 22], [0, 7.4, 26]], look: [[-0.4, 3.2, 1.4], [-0.5, 3.3, 1.2]],
    galih: { p: [-3.6, 5.8], pose: 'laugh' }, sari: { p: [1.2, 5.4], pose: 'laugh' },
    crowd: [{ p: [6.4, 7.8], pose: 'laugh' }, { p: [-8.2, 8.6], pose: 'laugh' }] },
];
ACTION.plead2 = (t) => charAction('holdJar', t, { expr: 'happy', prop: null });
const TOTAL_SECONDS = 68.6;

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
function placeChar(mesh, base, spec, f, k, seed, shot) {
  mesh.visible = !!spec;
  mesh.userData.shadow.visible = !!spec;
  if (!spec) return;
  let x = spec.p2 ? lerp(spec.p[0], spec.p2[0], ease(k)) : spec.p[0];
  let z = spec.p2 ? lerp(spec.p[1], spec.p2[1], ease(k)) : spec.p[1];
  if (shot.zone === 'pasar' && spec.y === undefined) [x, z] = avoidObstacles(x, z, OBSTACLES, 0.5);
  const tAct = f / FPS - shot.t0;
  const bobY = spec.bobWalk ? Math.abs(Math.sin(tAct * 1.55 * Math.PI * 2)) * 0.05 : 0;
  placeOnGround(mesh, mesh.userData.shadow, x, z, spec.y ?? 0.22, mesh.userData.h, bobY);
  const opts = { ...base, blink: blink(f, seed), t: f / FPS,
                 ...(ACTION[spec.pose] || ACTION.santai)(tAct, spec) };
  if (spec.expr) opts.expr = spec.expr;
  mesh.userData.set(opts);
  mesh.userData.faceCam();
}
// properti mengikuti narasi
function updateProps(t, shot, k) {
  const reveal = t >= 31.32;
  greenPile.forEach((g, i) => { g.visible = !reveal; });
  yellowPile.forEach((y, i) => { y.visible = reveal && !(shot.sold && i % 2 === 0); });
  bunchReveal.visible = t >= 31.32 && t < 39.22;
  glowReveal.visible = bunchReveal.visible;
  if (glowReveal.visible) glowReveal.material.opacity = 0.65 + Math.sin(t * 5) * 0.25;
  if (bunchReveal.visible) {
    // Sisir kuning bertumpu di mulut karung: batang di dalam mulut (y~2,9),
    // ujung pisang ke atas. Naik sedikit dari dalam karung saat reveal.
    const kk = ease((t - 31.32) / 1.4);
    bunchReveal.position.set(4.3, lerp(3.05, 3.42, kk), 2.6);
    bunchReveal.rotation.set(-0.12, 0.4 + Math.sin(t * 2) * 0.05, Math.PI);
  }
  // Pisang dipegang batangnya: batang di tangan, ujung ke atas (rotasi z = PI),
  // tengah sisir ~0,55 di atas titik genggam tangan.
  // Kuning: rebah di keranjang -> diangkat Galih (adegan 4) -> dipegang tinggi
  // (adegan 5) -> rebah di tepi meja -> diambil Bu Sari -> masuk karung (adegan 6).
  bunchYellowHand.visible = t < 22.9;
  if (t < 14.2) { // rebah di keranjang di samping Galih
    bunchYellowHand.position.set(-2.0, 1.62, 0.95);
    bunchYellowHand.rotation.set(-1.25, 0.5, 0);
  } else if (t < 17.07) { // diangkat dari keranjang ke tangan Galih
    const kk = ease((t - 14.2) / 2.2);
    bunchYellowHand.position.set(
      lerp(-2.0, -2.32, kk),
      lerp(1.62, 2.12, kk) + Math.sin(kk * Math.PI) * 0.3,
      lerp(0.95, 3.62, kk));
    bunchYellowHand.rotation.set(lerp(-1.25, -0.15, kk), 0.45, lerp(0, Math.PI, kk));
  } else if (t < 19.95) { // dipegang tinggi, batang menempel tangan Galih
    bunchYellowHand.position.set(-2.32, 2.28 + Math.sin(t * 5.6) * 0.06, 3.95);
    bunchYellowHand.rotation.set(-0.15, 0.45, Math.PI);
  } else if (t < 20.7) { // rebah di tepi meja dekat karung
    bunchYellowHand.position.set(2.55, TABLE_Y + 0.55, -1.1);
    bunchYellowHand.rotation.set(-1.38, -0.7, 0);
  } else if (t < 21.6) { // diambil Bu Sari dari meja ke tangannya
    const kk = ease((t - 20.7) / 0.9);
    bunchYellowHand.position.set(
      lerp(2.55, 3.35, kk),
      lerp(TABLE_Y + 0.55, 2.3, kk) + Math.sin(kk * Math.PI) * 0.25,
      lerp(-1.1, 3.85, kk));
    bunchYellowHand.rotation.set(lerp(-1.38, -0.2, kk), -0.2, lerp(0, Math.PI, kk));
  } else if (t < 22.9) { // dimasukkan ke mulut karung lalu tenggelam
    const kk = ease((t - 21.6) / 1.3);
    bunchYellowHand.position.set(
      lerp(3.35, 4.3, kk),
      lerp(2.3, 2.5, kk) + Math.sin(kk * Math.PI) * 0.2,
      lerp(3.85, 2.62, kk));
    bunchYellowHand.rotation.set(lerp(-0.2, -1.5, kk), -0.2, Math.PI);
  }
  // Hijau dimasukkan Bu Sari adegan 1 (hook) & 6: batang selalu di tangannya,
  // bergerak mengikuti ayunan membungkuk menuju mulut karung dan kembali.
  bunchGreenHand.visible = (t < 4.35) || (t >= 19.95 && t < 24.13);
  if (bunchGreenHand.visible) {
    const cyc = ((t < 4.35 ? t : t - 19.95) % 1.5) / 1.5, bend = Math.sin(cyc * Math.PI);
    bunchGreenHand.position.set(
      lerp(3.3, 4.22, bend),
      lerp(2.18, 2.48, bend),
      lerp(3.95, 2.78, bend));
    bunchGreenHand.rotation.set(lerp(-0.2, -1.35, bend), 0.25, Math.PI);
  }
  // karung: pojok lapak setelah diikat; sisanya di samping lapak
  if (t >= 24.13 && t < 27.23) {
    const kk = ease((t - 25.6) / 1.4);
    karung.position.set(lerp(4.3, 5.6, kk), 0.22, lerp(2.6, -0.4, kk));
  } else if (t >= 27.23 && t < 31.32) karung.position.set(4.3, 0.22, 2.6);
  else if (t >= 31.32) karung.position.set(4.3, 0.22, 2.6);
  else karung.position.set(4.3, 0.22, 2.6);
  karung.rotation.y = 0.4;
  // cutaway: hijau berubah kuning bertahap adegan 11-13
  if (shot.zone === 'cut') {
    const prog = t < 42.69 ? 0 : t < 46.72 ? (t - 42.69) / 4.03 * 0.55 : 0.55 + (t - 46.72) / 3.77 * 0.45;
    cutGreen.forEach((g, i) => { g.visible = prog < (i + 1) / (cutGreen.length + 0.5); });
    cutYellow.forEach((y, i) => { y.visible = prog >= (i + 1) / (cutYellow.length + 0.5); });
    gasParticles.userData.update((i, r0, r1, r2) => {
      const tt = (t * 0.16 + r0) % 1, ang = r1 * Math.PI * 2 + tt * 2.4;
      const rad = 0.5 + tt * 3.4;
      return [Math.cos(ang) * rad, 2.7 + Math.sin(tt * Math.PI) * 2.4 + (r2 - 0.5), 0.75 + Math.sin(ang) * rad * 0.55];
    });
  }
}
window.renderFrame = (f) => {
  const t = f / FPS;
  og.clearRect(0, 0, W, H);
  const shot = SHOTS.find((s) => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
  const k = ease((t - shot.t0) / Math.max(0.01, shot.t1 - shot.t0));
  world.visible = shot.zone === 'pasar';
  cut.visible = shot.zone === 'cut';
  comp.visible = shot.zone === 'comp';
  for (const a of animated) a(f);
  for (const cl of clouds) cl.c.position.x = cl.x + ((t * cl.sp) % 26);
  camera.position.set(...shot.cam[0].map((v, i) => lerp(v, shot.cam[1][i], k)));
  camera.lookAt(...shot.look[0].map((v, i) => lerp(v, shot.look[1][i], k)));
  applySky(lerp(shot.sky[0], shot.sky[1], k));
  placeChar(galih, GALIH, shot.galih, f, k, 1, shot);
  placeChar(sari, SARI, shot.sari, f, k, 3, shot);
  crowd.forEach((c, i) => placeChar(c.mesh, c.base, (shot.crowd || [])[i], f, k, 5 + i * 2, shot));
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
