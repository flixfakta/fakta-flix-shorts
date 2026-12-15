// Pilot 1 Kang Galih — "Timbangan Bu Sari" (storyboard.md, 18 adegan).
// Basis kit biasa: village.js (dunia 3D) + refstyle.js (karakter kartu) +
// render.mjs Playwright, gaya visual tes-still-gaya-baru-kit yang disetujui bos:
// kampung 3D lega, wajah besar, caption raksasa 1-3 kata, TANPA label pojok,
// TANPA karaoke, cahaya hangat, kabut lembut (sprite gradien, bukan titik).
// Render penuh: 18 adegan disinkronkan ke timing VO (TIMES di bawah).
import * as THREE from './lib/three.module.js';
import { drawRefChar, charAction } from './refstyle.js';
import { house, warung, leafyTree, fence, mountain, cloudGroup,
         groundSet, dirtRoad, skyAt, makeSky, mat, contactShadow, sunDisc,
         placeChar as placeOnGround } from './village.js';

const W = 1080, H = 1920, FPS = 30;
const out = document.getElementById('c'), og = out.getContext('2d');
const glCanvas = document.createElement('canvas'); glCanvas.width = W; glCanvas.height = H;
const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#e8b287', 75, 340);
const camera = new THREE.PerspectiveCamera(46, W / H, 0.1, 1200);
const sky = makeSky(); scene.add(sky);
const hemi = new THREE.HemisphereLight('#ffe2c4', '#5a4a3a', 0.85); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffb056', 2.1);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, far: 260 });
sun.shadow.bias = -0.0006; scene.add(sun); scene.add(sun.target);
const fill = new THREE.DirectionalLight('#ffe8c8', 0.35); fill.position.set(6, 10, 40); scene.add(fill);

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;

// ---------- karakter kartu (sama seperti tes still) ----------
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
const cyl = (rt, rb, h, m, x, y, z, parent, seg = 12) => {
  const c = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
  c.position.set(x, y, z); c.castShadow = c.receiveShadow = true;
  if (parent) parent.add(c); return c;
};
const sph = (r, m, x, y, z, parent, seg = 16) => {
  const s = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(8, seg * 0.75)), m);
  s.position.set(x, y, z); s.castShadow = s.receiveShadow = true;
  if (parent) parent.add(s); return s;
};

// ---------- kabut lembut (sprite gradien radial, bukan titik partikel) ----------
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
const ANIM_FOG = []; const ANIM_FLAME = [];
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
    p.position.set((rnd() - 0.5) * w, (rnd() - 0.5) * h, (rnd() - 0.5) * 1.6);
    g.add(p);
  }
  ANIM_FOG.push({ g, x: 0, ph: seed * 1.7 });
  return g;
}
function streetLamp(x, z, dir = 1, parent = scene) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  cyl(0.07, 0.1, 4.6, mat('#2e3a42'), 0, 2.3, 0, g, 8);
  const arm = cyl(0.045, 0.045, 1.15, mat('#2e3a42'), dir * 0.52, 4.6, 0, g, 6);
  arm.rotation.z = dir * 1.02;
  const bulb = sph(0.21, new THREE.MeshBasicMaterial({ color: '#ffe2a0' }), dir * 1.02, 4.42, 0, g, 14);
  bulb.castShadow = false;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.34, 12), mat('#22303a'));
  cap.position.set(dir * 1.02, 4.72, 0); cap.castShadow = true; g.add(cap);
  const glow = fogPuff('#ffb45e', 3.4, 3.4, 0.5);
  glow.position.set(dir * 1.02, 4.42, 0); g.add(glow);
  const pl = new THREE.PointLight(0xffb45e, 26, 16, 2);
  pl.position.set(dir * 1.02, 4.35, 0); g.add(pl);
  parent.add(g);
  return g;
}
function puddle(x, z, rx, rz, parent) {
  const p = new THREE.Mesh(new THREE.CircleGeometry(1, 26),
    new THREE.MeshBasicMaterial({ color: '#cfe4f2', transparent: true, opacity: 0.3, depthWrite: false }));
  p.rotation.x = -Math.PI / 2; p.scale.set(rx, rz, 1);
  p.position.set(x, 0.055, z); p.renderOrder = 1; parent.add(p);
  return p;
}

// ================= BENDA BUKTI: TIMBANGAN JARUM + KARUNG + ANAK TIMBANGAN =====
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}
// Piringan jarum: angka 10 tegak di tengah (jarum pas = 10 kg persis).
const dialTex = canvasTex(640, 640, (g) => {
  g.fillStyle = '#fff6dc'; g.beginPath(); g.arc(320, 320, 312, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#24343e'; g.lineWidth = 16; g.stroke();
  g.strokeStyle = 'rgba(36,52,62,.25)'; g.lineWidth = 5;
  g.beginPath(); g.arc(320, 320, 268, 0, Math.PI * 2); g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let v = 8; v <= 12.001; v += 0.2) {
    const a = (v - 10) * 28 * Math.PI / 180; // 0 = tegak lurus ke atas
    const major = Math.abs(v - Math.round(v)) < 0.01;
    const r1 = major ? 196 : 226, r2 = 262;
    g.strokeStyle = v > 10.01 ? '#c62828' : '#24343e';
    g.lineWidth = major ? 13 : 6;
    g.beginPath();
    g.moveTo(320 + Math.sin(a) * r1, 320 - Math.cos(a) * r1);
    g.lineTo(320 + Math.sin(a) * r2, 320 - Math.cos(a) * r2);
    g.stroke();
    if (major) {
      g.fillStyle = v === 10 ? '#c62828' : '#24343e';
      g.font = `900 ${v === 10 ? 86 : 62}px Arial`;
      g.fillText(String(Math.round(v)), 320 + Math.sin(a) * 132, 320 - Math.cos(a) * 132);
    }
  }
  g.fillStyle = '#24343e'; g.font = '900 54px Arial';
  g.fillText('kg', 320, 452);
});
dialTex.center.set(0.5, 0.5); dialTex.rotation = Math.PI / 2;
const labelTexCache = {};
function labelTex(text) {
  if (!labelTexCache[text]) labelTexCache[text] = canvasTex(768, 256, (g) => {
    g.fillStyle = '#24343e'; g.fillRect(0, 0, 768, 256);
    g.strokeStyle = '#ffd21f'; g.lineWidth = 12; g.strokeRect(14, 14, 740, 228);
    g.fillStyle = '#ffd21f'; g.textAlign = 'center'; g.textBaseline = 'middle';
    let fs = 138; g.font = `900 ${fs}px Arial`;
    while (g.measureText(text).width > 690 && fs > 60) { fs -= 8; g.font = `900 ${fs}px Arial`; }
    g.fillText(text, 384, 134);
  });
  return labelTexCache[text];
}
function makeScale() {
  const g = new THREE.Group();
  const iron = mat('#37474f'), ironD = mat('#263238');
  for (const [lx, lz] of [[-1.0, -0.62], [1.0, -0.62], [-1.0, 0.62], [1.0, 0.62]])
    box(0.16, 0.46, 0.16, ironD, lx, 0.23, lz, g);
  box(2.35, 0.18, 1.6, iron, 0, 0.55, 0, g);              // platform, permukaan y=0.64
  box(2.5, 0.1, 1.75, ironD, 0, 0.42, 0, g);
  cyl(0.09, 0.11, 1.95, iron, -0.85, 1.6, -0.42, g, 10);  // tiang jarum
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.2, 36),
    [ironD, new THREE.MeshBasicMaterial({ map: dialTex }), ironD]);
  dial.rotation.x = Math.PI / 2;
  dial.position.set(-0.85, 2.72, -0.42); dial.castShadow = true; g.add(dial);
  const needle = new THREE.Group(); needle.position.set(-0.85, 2.72, -0.28); g.add(needle);
  const nd = box(0.07, 0.78, 0.04, mat('#c62828'), 0, 0.3, 0, needle);
  nd.castShadow = false;
  sph(0.11, ironD, 0, 0, 0.02, needle, 12).castShadow = false;
  const label = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.52, 0.08),
    [ironD, ironD, ironD, ironD,
     new THREE.MeshBasicMaterial({ map: labelTex('10 KG') }), ironD]);
  label.position.set(-0.85, 1.62, -0.3); label.castShadow = true; g.add(label);
  g.userData.set = (value, text) => {
    needle.rotation.z = -(value - 10) * 28 * Math.PI / 180;
    label.material[4].map = labelTex(text); label.material[4].needsUpdate = true;
  };
  return g;
}
const sackFrontTex = canvasTex(512, 640, (g) => {
  g.fillStyle = '#e8dcc0'; g.fillRect(0, 0, 512, 640);
  g.fillStyle = 'rgba(120,90,40,.18)';
  for (let y = 0; y < 640; y += 26) g.fillRect(0, y, 512, 5);
  g.fillStyle = '#2a7d4f'; g.fillRect(0, 120, 512, 150);
  g.fillStyle = '#fff6dc'; g.textAlign = 'center';
  g.font = '900 108px Arial'; g.fillText('BERAS', 256, 238);
  g.fillStyle = '#24343e'; g.font = '900 118px Arial'; g.fillText('10 KG', 256, 420);
  g.fillStyle = '#c62828'; g.font = '900 52px Arial'; g.fillText('PILIHAN', 256, 512);
  g.strokeStyle = 'rgba(90,60,20,.55)'; g.lineWidth = 10; g.strokeRect(16, 16, 480, 608);
});
function makeSack() {
  const side = mat('#ded0ae');
  const m = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.5, 0.72),
    [side, side, mat('#cbb98e'), side,
     new THREE.MeshLambertMaterial({ map: sackFrontTex }), side]);
  m.castShadow = m.receiveShadow = true;
  const g = new THREE.Group(); g.add(m);
  const tie = cyl(0.3, 0.42, 0.24, mat('#c9b183'), 0, 0.86, 0, g, 10); // mulut karung terikat
  tie.scale.z = 0.62;
  return g; // origin = tengah karung; alas di y=-0.75
}
function makeWeight() {
  const g = new THREE.Group();
  const iron = mat('#263238');
  cyl(0.44, 0.5, 0.52, iron, 0, 0.26, 0, g, 20);
  cyl(0.3, 0.38, 0.2, iron, 0, 0.62, 0, g, 16);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 10, 22), iron);
  handle.position.y = 0.92; handle.castShadow = true; g.add(handle);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.34),
    new THREE.MeshBasicMaterial({ map: labelTex('10 KG') }));
  plate.position.set(0, 0.28, 0.5); g.add(plate);
  return g; // origin = alas anak timbangan
}

// ================= ZONA GANG KAMPUNG (x=0) =================
const alley = new THREE.Group(); scene.add(alley);
{
  alley.add(groundSet());
  const road = dirtRoad(120, 4.9);
  road.rotation.z = Math.PI / 2; road.position.set(0, 0.02, -22); alley.add(road);
  const mtn = mountain(280, 34, '#3e5e52'); mtn.position.set(-6, 0, -122); alley.add(mtn);
  const mtn2 = mountain(190, 26, '#4a6e5a'); mtn2.position.set(64, 0, -108); alley.add(mtn2);
  const sd = sunDisc(4.2); sd.position.set(2, 10.5, -114); alley.add(sd);
  for (const [x, y, z, s, seed] of [[-34, 34, -105, 1.5, 4], [30, 40, -115, 1.8, 9], [4, 46, -125, 2.1, 14]]) {
    const cl = cloudGroup(s, seed); cl.position.set(x, y, z); alley.add(cl);
  }
  const houses = [
    [-6.9, 4, Math.PI / 2, '#f6e3bc', '#d8542a', 3, true],
    [6.9, 0, -Math.PI / 2, '#dfe8d8', '#8a4a3a', 7, true],
    [-7.1, -6.5, Math.PI / 2, '#f2d8b8', '#b23c1e', 11, true],
    [7.1, -10.5, -Math.PI / 2, '#e8e0c8', '#c65a30', 15, false],
    [-7.3, -17, Math.PI / 2, '#e2ecd8', '#9a4a34', 19, true],
    [7.3, -21, -Math.PI / 2, '#f6e3bc', '#d8542a', 23, true],
    [-7.5, -28, Math.PI / 2, '#efe0c0', '#a84a2e', 27, false],
    [7.5, -32, -Math.PI / 2, '#dfe8d8', '#8a4a3a', 31, false],
  ];
  for (const [x, z, ry, wall, roof, seed, porch] of houses) {
    const h = house({ wall, roof, seed, porch, antenna: seed % 3 === 0 });
    h.position.set(x, 0, z); h.rotation.y = ry; alley.add(h);
  }
  for (const [x, z, h, seed] of [[-6.1, -3.5, 5.9, 5], [6.2, -15.5, 6.3, 9],
                                 [-6.2, -24, 5.6, 13], [6.3, 3.5, 5.8, 17],
                                 [-6.4, -12, 6.0, 29], [6.5, -27, 5.6, 33]]) {
    const t = leafyTree(h, seed); t.position.set(x, 0, z); alley.add(t);
  }
  for (const [x, z, len, seed] of [[-4.45, -4.5, 9, 4], [4.45, -9, 9, 8],
                                   [-4.45, -13, 8, 12], [4.45, -18, 8, 16]]) {
    const f = fence(len, seed); f.position.set(x, 0, z); f.rotation.y = Math.PI / 2; alley.add(f);
  }
  streetLamp(-3.3, 6.5, 1, alley); streetLamp(3.3, -3.5, -1, alley);
  streetLamp(-3.3, -13.5, 1, alley); streetLamp(3.3, -23.5, -1, alley);
  const fog1 = fogBank('#f4d9b8', 9, 15, 2.6, 0.30, 3); fog1.position.set(0, 1.15, -4); alley.add(fog1);
  const fog2 = fogBank('#f7e3c4', 11, 20, 3.4, 0.34, 7); fog2.position.set(0, 1.5, -17); alley.add(fog2);
  puddle(-1.1, 3.4, 1.5, 0.8, alley); puddle(1.3, -1.5, 1.8, 0.9, alley);
  puddle(-0.6, -7, 2.1, 1.0, alley);
}

// ================= ZONA WARUNG BU SARI (x=90) =================
const warungZone = new THREE.Group(); scene.add(warungZone);
{
  const yard = new THREE.Mesh(new THREE.BoxGeometry(34, 0.08, 30), mat('#8a9a5e'));
  yard.position.set(90, -0.02, -2); yard.receiveShadow = true; warungZone.add(yard);
  const path = dirtRoad(30, 5.2); path.position.set(90, 0.03, 6.5); warungZone.add(path);
  const wr = warung(['WARUNG BU SARI', 'BERAS • KOPI • GORENGAN']);
  wr.position.set(90, 0, -6.2); warungZone.add(wr);
  const hL = house({ wall: '#e2ecd8', roof: '#9a4a34', seed: 41, porch: false });
  hL.position.set(81.8, 0, -11); hL.rotation.y = 0.32; warungZone.add(hL);
  const hR = house({ wall: '#f2d8b8', roof: '#b23c1e', seed: 43, porch: false });
  hR.position.set(98.2, 0, -11.5); hR.rotation.y = -0.3; warungZone.add(hR);
  const t1 = leafyTree(6.2, 21); t1.position.set(82.6, 0, -2.5); warungZone.add(t1);
  const t2 = leafyTree(5.8, 25); t2.position.set(97.8, 0, -1.8); warungZone.add(t2);
  const mtn = mountain(240, 30, '#3e5e52'); mtn.position.set(88, 0, -108); warungZone.add(mtn);
  const sd = sunDisc(4); sd.position.set(104, 11.5, -102); warungZone.add(sd);
  const fogW = fogBank('#f4d9b8', 8, 18, 2.6, 0.26, 17); fogW.position.set(90, 1.1, -3); warungZone.add(fogW);
  streetLamp(85.6, 3.5, 1, warungZone); streetLamp(94.6, 2.5, -1, warungZone);
  puddle(88.4, 7.6, 1.25, 0.65, warungZone); puddle(92.0, 8.4, 1.45, 0.7, warungZone);
  // tumpukan karung beras di samping warung (alas menempel tanah / karung bawah)
  const stack = [[85.9, 0.75, -0.6, 0.12], [87.15, 0.75, -0.75, -0.08], [86.5, 2.22, -0.68, 0.3]];
  for (const [x, y, z, ry] of stack) {
    const s = makeSack(); s.position.set(x, y, z); s.rotation.y = ry; warungZone.add(s);
  }
}

// ================= ZONA DAPUR / RUANG KERING (x=-90) =================
const kitchen = new THREE.Group(); scene.add(kitchen);
{
  const floor = box(16, 0.1, 12, mat('#9a7a56'), -90, -0.05, 0, kitchen);
  floor.receiveShadow = true;
  box(16, 8.5, 0.3, mat('#e8d8b8'), -90, 4.25, -4.2, kitchen);          // dinding belakang
  box(0.3, 8.5, 12, mat('#dcc8a4'), -97.8, 4.25, 0, kitchen);           // dinding kiri
  box(16, 0.25, 12, mat('#8a6a44'), -90, 8.4, 0, kitchen);              // plafon
  // jendela hangat di dinding belakang
  box(2.2, 2.6, 0.12, mat('#5d4a36'), -86.6, 4.9, -4.0, kitchen);
  const winGlow = box(1.9, 2.3, 0.06, new THREE.MeshBasicMaterial({ color: '#ffd9a0' }),
                      -86.6, 4.9, -3.96, kitchen);
  winGlow.castShadow = false;
  box(0.09, 2.3, 0.08, mat('#5d4a36'), -86.6, 4.9, -3.92, kitchen);
  box(1.9, 0.09, 0.08, mat('#5d4a36'), -86.6, 4.9, -3.92, kitchen);
  // kompor + panci + nyala api lembut (kabut oranye, bukan titik)
  const stove = new THREE.Group(); stove.position.set(-92.35, 0, -2.4); kitchen.add(stove);
  box(1.9, 1.5, 1.5, mat('#37474f'), 0, 0.75, 0, stove);
  box(2.05, 0.14, 1.65, mat('#263238'), 0, 1.57, 0, stove);
  cyl(0.42, 0.42, 0.1, mat('#191919'), -0.45, 1.69, 0, stove, 16);
  cyl(0.34, 0.34, 0.1, mat('#191919'), 0.48, 1.69, 0.1, stove, 16);
  cyl(0.52, 0.46, 0.62, mat('#78909c'), -0.45, 2.05, 0, stove, 18);     // panci di atas tungku
  cyl(0.55, 0.55, 0.09, mat('#546e7a'), -0.45, 2.4, 0, stove, 18);
  const flame = fogPuff('#ff8f2b', 1.15, 0.85, 0.75); flame.position.set(-0.45, 1.78, 0.42); stove.add(flame); ANIM_FLAME.push(flame);
  const flame2 = fogPuff('#ffd21f', 0.7, 0.55, 0.8); flame2.position.set(-0.45, 1.74, 0.5); stove.add(flame2); ANIM_FLAME.push(flame2);
  const steam = fogPuff('#ffffff', 1.0, 1.5, 0.32); steam.position.set(-0.45, 3.15, 0); stove.add(steam); ANIM_FLAME.push(steam);
  const stoveLight = new THREE.PointLight(0xff9a3c, 20, 13, 2);
  stoveLight.position.set(-92.35, 2.2, -1.2); kitchen.add(stoveLight);
  // rak kayu ruang kering + toples
  const rack = new THREE.Group(); rack.position.set(-85.9, 0, -3.4); kitchen.add(rack);
  for (const [lx, lz] of [[-1.15, -0.4], [1.15, -0.4], [-1.15, 0.4], [1.15, 0.4]])
    box(0.14, 3.4, 0.14, mat('#6e4525'), lx, 1.7, lz, rack);
  for (const y of [0.55, 1.75, 2.95]) box(2.6, 0.13, 1.0, mat('#8a5a33'), 0, y, 0, rack);
  const jarCols = ['#e8d9a8', '#c98a4b', '#d9e2c9'];
  jarCols.forEach((col, i) => {
    cyl(0.26, 0.28, 0.66, mat(col), -0.8 + i * 0.8, 3.35, 0, rack, 12);
    cyl(0.28, 0.28, 0.1, mat('#b23c1e'), -0.8 + i * 0.8, 3.73, 0, rack, 12);
  });
  const rackSack = makeSack(); rackSack.position.set(1.95, 0.75, 0.25); rackSack.rotation.y = -0.1;
  rack.add(rackSack); // karung lain berdiri di lantai di samping rak, alas menempel lantai
  for (const [x, y, z, ry] of [[-95.6, 0.75, -3.1, 0.2], [-94.35, 0.75, -3.25, -0.1], [-94.95, 2.22, -3.18, 0.35]]) {
    const ks = makeSack(); ks.position.set(x, y, z); ks.rotation.y = ry; kitchen.add(ks);
  }
  // lampu gantung hangat
  cyl(0.03, 0.03, 1.4, mat('#333'), -90, 7.6, -0.6, kitchen, 6);
  sph(0.24, new THREE.MeshBasicMaterial({ color: '#ffe9a8' }), -90, 6.8, -0.6, kitchen, 14).castShadow = false;
  const lampGlow = fogPuff('#ffb45e', 3.6, 3.6, 0.42); lampGlow.position.set(-90, 6.8, -0.6); kitchen.add(lampGlow);
  const lampLight = new THREE.PointLight(0xffc37a, 30, 18, 2);
  lampLight.position.set(-90, 6.4, 0.4); kitchen.add(lampLight);
}

// ================= ZONA CUTAWAY BUTIR BERAS (x=180) =================
const cutaway = new THREE.Group(); scene.add(cutaway);
const cutParts = { arrowsIn: new THREE.Group(), arrowsOut: new THREE.Group(),
                   dropsOut: new THREE.Group(), innerWater: null, grains: new THREE.Group() };
{
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(30, 34), mat('#17303e'));
  bg.position.set(180, 7, -7); bg.receiveShadow = true; cutaway.add(bg);
  const floorC = box(30, 0.1, 16, mat('#1d3d4c'), 180, -0.05, 0, cutaway);
  floorC.receiveShadow = true;
  const grainMat = mat('#f7ead0'), grainMat2 = mat('#efe0bc');
  const grain = (x, y, z, s, rz, m) => {
    const gr = sph(1, m, x, y, z, cutParts.grains, 20);
    gr.scale.set(0.52 * s, 1.45 * s, 0.52 * s); gr.rotation.z = rz;
    const lineM = box(0.05 * s, 2.2 * s, 0.05, mat('#d8c49a'), x, y, z + 0.5 * s, cutParts.grains);
    lineM.rotation.z = rz; lineM.castShadow = false;
    return gr;
  };
  grain(180, 3.6, 0, 1.35, 0.1, grainMat);            // butir utama
  grain(177.6, 3.1, -0.8, 0.95, -0.35, grainMat2);
  grain(182.5, 3.2, -0.8, 0.95, 0.42, grainMat2);
  grain(178.4, 6.3, -1.4, 0.8, 0.5, grainMat2);
  grain(181.9, 6.5, -1.4, 0.8, -0.5, grainMat2);
  // air di dalam butir utama (terlihat di adegan 15)
  const inner = sph(1, new THREE.MeshBasicMaterial({ color: '#4db2e8', transparent: true, opacity: 0.85 }),
                    180, 3.45, 0.62, cutaway, 20);
  inner.scale.set(0.42, 1.25, 0.18); inner.rotation.z = 0.1; inner.castShadow = false;
  cutParts.innerWater = inner;
  // uap air lembut mengelilingi butir
  const vapor = fogBank('#bfe0f2', 12, 9.5, 6, 0.46, 23); vapor.position.set(180, 4.2, 0.8); cutaway.add(vapor);
  const dropMat = new THREE.MeshBasicMaterial({ color: '#7cc7ee', transparent: true, opacity: 0.9 });
  const arrow = (x, y, rz, parent) => {
    const a = new THREE.Group(); a.position.set(x, y, 0.9); a.rotation.z = rz;
    cyl(0.12, 0.12, 1.15, mat('#ffd21f'), 0, 0, 0, a, 8);
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.37, 0.72, 12), mat('#ffd21f'));
    head.position.y = 0.9; head.castShadow = true; a.add(head);
    parent.add(a); return a;
  };
  // panah masuk (adegan 14): dari luar menuju butir
  arrow(177.2, 5.6, -2.25, cutParts.arrowsIn); arrow(182.8, 5.6, 2.25, cutParts.arrowsIn);
  arrow(176.9, 2.4, -1.15, cutParts.arrowsIn); arrow(183.1, 2.4, 1.15, cutParts.arrowsIn);
  for (const [x, y] of [[177.8, 6.6], [182.3, 6.7], [176.6, 4.3], [183.4, 4.2], [180, 7.6]])
    sph(0.25, dropMat, x, y, 0.9, cutParts.arrowsIn, 12).castShadow = false;
  // panah keluar + tetes menjauh (adegan 15)
  arrow(177.6, 5.9, 0.8, cutParts.arrowsOut); arrow(182.4, 5.9, -0.8, cutParts.arrowsOut);
  arrow(177.3, 2.2, 1.9, cutParts.arrowsOut); arrow(182.7, 2.2, -1.9, cutParts.arrowsOut);
  for (const [x, y] of [[176.4, 7.2], [183.6, 7.1], [175.9, 3.4], [184.1, 3.3], [180, 8.3]])
    sph(0.25, dropMat, x, y, 0.9, cutParts.dropsOut, 12).castShadow = false;
  cutaway.add(cutParts.grains, cutParts.arrowsIn, cutParts.arrowsOut, cutParts.dropsOut);
  const cl = new THREE.PointLight(0xffe2b8, 42, 30, 1.6);
  cl.position.set(180, 6, 9); cutaway.add(cl);
}

// ================= KARAKTER + PROPERTI DINAMIS =================
const GALIH = { shirt: '#ffffff', stripes: false, pants: '#1d2a52', headband: true };
const HENDRA = { shirt: '#f2c21b', stripes: false, pants: '#3a3a44' };
const SARI = { shirt: '#e76f51', pants: '#6a3a5a', hijab: '#f2c21b', apron: '#2a7d8f' };
const galih = makeChar(3.95); scene.add(galih); scene.add(galih.userData.shadow);
const hendra = makeChar(3.85); scene.add(hendra); scene.add(hendra.userData.shadow);
const sari = makeChar(3.8); scene.add(sari); scene.add(sari.userData.shadow);
const scaleProp = makeScale(); scene.add(scaleProp);
const sackProp = makeSack(); scene.add(sackProp);
const weightProp = makeWeight(); scene.add(weightProp);

// pose memegang karung dua tangan di depan badan (tangan di sisi karung)
const HOLD = { armL: [-82, 100], armR: [82, 100], elbowL: -52, elbowR: 52, lean: 0.05, bob: 14 };

const blinkAt = (t, seed) => ((t * 30 + seed * 29) % (83 + seed * 17)) < 3 ? 1 : 0;
function place(mesh, base, spec, tAct, seed = 1, dyn = null) {
  mesh.visible = !!spec; mesh.userData.shadow.visible = !!spec;
  if (!spec) return;
  placeOnGround(mesh, mesh.userData.shadow, spec.p[0], spec.p[1], 0, mesh.userData.h, 0);
  mesh.userData.shadow.scale.multiplyScalar(0.78);
  mesh.userData.set({ ...base, blink: blinkAt(tAct, seed), t: tAct,
                      ...charAction(spec.pose, tAct, spec.opts || {}),
                      ...(spec.extra || {}), ...(dyn || {}) });
  mesh.userData.faceCam();
}

// ================= CAPTION RAKSASA =================
function bigText(lines, y, size, lineGap = 1.02) {
  og.save(); og.textAlign = 'center'; og.textBaseline = 'middle'; og.lineJoin = 'round';
  lines.forEach((ln, i) => {
    let fs = size;
    og.font = `900 ${fs}px Arial, sans-serif`;
    while (og.measureText(ln.text).width > W - 90 && fs > 50) {
      fs -= 6; og.font = `900 ${fs}px Arial, sans-serif`;
    }
    const yy = y + i * size * lineGap;
    og.strokeStyle = 'rgba(18,22,30,.94)'; og.lineWidth = fs * 0.19;
    og.strokeText(ln.text, W / 2, yy);
    og.fillStyle = ln.color || '#fff6dc'; og.fillText(ln.text, W / 2, yy);
  });
  og.restore();
}
function shadeBottom(h = 560, a = 0.42) {
  const gr = og.createLinearGradient(0, H - h, 0, H);
  gr.addColorStop(0, 'rgba(10,14,22,0)'); gr.addColorStop(1, `rgba(10,14,22,${a})`);
  og.fillStyle = gr; og.fillRect(0, H - h, W, h);
}

// ================= 18 ADEGAN (storyboard.md) =================
// scale: [x,z,value,label] | sack: [x,yPusat,z,rotY] | weight: [x,yAlas,z]
const CAP = (a, b) => [{ text: a }, { text: b, color: '#ffd21f' }];
const SHOTS = [
  { name: '01-menimbang-malam', zone: 'warung', mode: 'night',
    cam: [90, 4.7, 16.2], look: [90, 2.7, 0],
    galih: { p: [87.6, 3.75], pose: 'point', opts: { dir: 1, expr: 'smile' } },
    sari: { p: [92.55, 2.1], pose: 'idle', opts: { expr: 'smile' } },
    scale: [90, 2.9, 10, '10 KG'], sack: [90.38, 1.39, 2.9, 0],
    caption: CAP('SAYA TIMBANG', 'SENDIRI') },
  { name: '02-hendra-datang', zone: 'warung', mode: 'day',
    cam: [90, 4.7, 16.2], look: [90, 2.7, 0],
    hendra: { p: [90, 2.6], pose: 'idle', opts: { expr: 'angry' }, extra: HOLD },
    sari: { p: [92.55, 2.1], pose: 'idle', opts: { expr: 'panic' } },
    galih: { p: [87.55, 2.2], pose: 'confused' },
    sack: [90, 1.16, 3.25, 0],
    caption: CAP('KURANG', 'DUA ONS') },
  { name: '03-sari-membela', zone: 'warung', mode: 'day',
    cam: [91.7, 3.15, 11.0], look: [91.9, 2.95, 2.1],
    sari: { p: [92.55, 2.1], pose: 'talk', opts: { expr: 'sad' } },
    caption: CAP('SAYA TIDAK', 'MENGURANGI') },
  { name: '04-galih-bingung', zone: 'warung', mode: 'day',
    cam: [88.3, 3.2, 11.0], look: [88.1, 3.0, 2.2],
    galih: { p: [87.55, 2.2], pose: 'confused' },
    caption: CAP('ANGKA TIDAK', 'BOHONG') },
  { name: '05-anak-timbangan', zone: 'warung', mode: 'night',
    cam: [90, 4.4, 15.2], look: [90, 2.5, 0.5],
    galih: { p: [92.35, 3.1], pose: 'idle', opts: { expr: 'smile' },
             extra: { armL: [-176, 62], elbowL: -18, armR: [62, 120], elbowR: 18, lean: -0.09, bob: 20 } },
    sari: { p: [87.7, 2.1], pose: 'idle', opts: { expr: 'smile' } },
    scale: [90, 2.9, 10, '10 KG'], weight: [90.95, 0.64, 3.4],
    caption: CAP('ANAK TIMBANGAN', 'STANDAR') },
  { name: '06-jarum-pas', zone: 'warung', mode: 'night',
    cam: [90.05, 3.1, 11.4], look: [90.0, 2.3, 2.9],
    galih: { p: [88.55, 3.6], pose: 'point', opts: { dir: 1, expr: 'confused' } },
    scale: [90, 2.9, 10, '10 KG'], weight: [90.95, 0.64, 3.4],
    caption: CAP('TIMBANGANNYA', 'SEHAT') },
  { name: '07-dapur-hendra', zone: 'kitchen', mode: 'night',
    cam: [-90.3, 4.6, 13.4], look: [-90.3, 2.9, -1],
    hendra: { p: [-89.55, 0.7], pose: 'idle', opts: { expr: 'smile' },
              extra: { armL: [-152, -6], elbowL: -8, armR: [62, 124], elbowR: 16, lean: -0.05 } },
    galih: { p: [-87.95, 0.9], pose: 'idle', opts: { expr: 'smile' } },
    sack: [-91.15, 0.75, -0.15, 0.15],
    caption: CAP('DISIMPAN', 'DI DAPUR') },
  { name: '08-karung-baru', zone: 'warung', mode: 'night',
    cam: [88.6, 4.7, 16.2], look: [88.6, 2.7, 0],
    galih: { p: [88.1, 2.4], pose: 'idle', opts: { expr: 'smile' }, extra: HOLD },
    sari: { p: [90.9, 2.1], pose: 'point', opts: { dir: -1, expr: 'smile' } },
    sack: [88.1, 1.16, 3.05, 0],
    caption: CAP('KARUNG', 'BARU') },
  { name: '09-hujan-berhenti', zone: 'alley', mode: 'dusk',
    cam: [0, 5.9, 27], look: [0, 5.2, -14],
    galih: { p: [-1.35, 9.5], pose: 'idle', opts: { expr: 'smile' } },
    sari: { p: [0.15, 9.8], pose: 'idle', opts: { expr: 'smile' } },
    hendra: { p: [1.6, 9.5], pose: 'idle', opts: { expr: 'smile' } },
    caption: CAP('UDARA MASIH', 'BASAH') },
  { name: '10-sepuluh-dua-ons', zone: 'warung', mode: 'night',
    cam: [90, 4.7, 16.6], look: [90, 2.7, 0],
    galih: { p: [87.6, 3.85], pose: 'point', opts: { dir: 1, expr: 'panic' } },
    hendra: { p: [92.7, 2.2], pose: 'idle', opts: { expr: 'panic' } },
    sari: { p: [91.05, -0.7], pose: 'idle', opts: { expr: 'panic' } },
    scale: [90, 3.1, 10.2, '10 KG 2 ONS'], sack: [90.38, 1.39, 3.1, 0],
    caption: CAP('SEPULUH KILO', 'DUA ONS') },
  { name: '11-simpan-kering', zone: 'kitchen', mode: 'night',
    cam: [-88.9, 4.3, 11.4], look: [-88.9, 2.5, -1],
    galih: { p: [-88.3, 0.6], pose: 'idle', opts: { expr: 'smile' }, extra: HOLD },
    sack: [-88.3, 1.16, 1.25, 0],
    caption: CAP('DISIMPAN', 'SEMALAM') },
  { name: '12-pagi-timbang-lagi', zone: 'warung', mode: 'dawn',
    cam: [90, 4.7, 16.6], look: [90, 2.7, 0],
    galih: { p: [87.6, 3.85], pose: 'point', opts: { dir: 1, expr: 'smile' } },
    hendra: { p: [92.7, 2.2], pose: 'idle', opts: { expr: 'smile' } },
    sari: { p: [91.05, -0.7], pose: 'idle', opts: { expr: 'smile' } },
    scale: [90, 3.1, 10, '10 KG'], sack: [90.38, 1.39, 3.1, 0],
    caption: CAP('PAGINYA', 'DITIMBANG LAGI') },
  { name: '13-dua-ons-hilang', zone: 'warung', mode: 'dawn',
    cam: [90.05, 3.1, 11.4], look: [90.0, 2.3, 3.1],
    galih: { p: [88.55, 3.7], pose: 'point', opts: { dir: 1, expr: 'panic' } },
    scale: [90, 3.1, 10, '10 KG'], sack: [90.38, 1.39, 3.1, 0],
    caption: CAP('DUA ONS', 'HILANG') },
  { name: '14-menyerap-uap', zone: 'cutaway', mode: 'night', cut: 'in',
    cam: [180, 4.6, 12.6], look: [180, 4.2, 0],
    caption: CAP('MENYERAP', 'UAP AIR') },
  { name: '15-air-pergi', zone: 'cutaway', mode: 'night', cut: 'out',
    cam: [180, 4.6, 12.6], look: [180, 4.2, 0],
    caption: CAP('BUKAN BERASNYA', 'AIRNYA PERGI') },
  { name: '16-hendra-minta-maaf', zone: 'warung', mode: 'dawn',
    cam: [90, 4.7, 16.2], look: [90, 2.7, 0],
    hendra: { p: [89.2, 2.5], pose: 'idle', opts: { expr: 'sad' },
              extra: { ...HOLD, headTilt: 0.14, headDY: 26 } },
    sari: { p: [92.1, 2.1], pose: 'idle', opts: { expr: 'smile' } },
    galih: { p: [87.45, 2.2], pose: 'idle', opts: { expr: 'smile' } },
    sack: [89.2, 1.16, 3.15, 0],
    caption: CAP('YANG KURANG', 'SAYA') },
  { name: '17-timbang-ulang', zone: 'warung', mode: 'dawn',
    cam: [90, 4.7, 16.6], look: [90, 2.7, 0],
    sari: { p: [87.65, 3.85], pose: 'point', opts: { dir: 1, expr: 'happy' } },
    hendra: { p: [92.7, 2.2], pose: 'idle', opts: { expr: 'happy' } },
    galih: { p: [91.05, -0.7], pose: 'idle', opts: { expr: 'happy' } },
    scale: [90, 3.1, 10, '10 KG'], sack: [90.38, 1.39, 3.1, 0],
    caption: CAP('SEPULUH KILO', 'PAS') },
  { name: '18-loop-bertanya', zone: 'warung', mode: 'dawn',
    cam: [90, 5.4, 19.5], look: [90, 3.3, -2],
    galih: { p: [88.2, 3.4], pose: 'wave', opts: { dir: 1, expr: 'happy' } },
    sari: { p: [92.3, 2.6], pose: 'wave', opts: { dir: -1, expr: 'happy' } },
    scale: [90.4, 3.6, 10, '10 KG'], sack: [90.78, 1.39, 3.6, 0],
    caption: CAP('BERASMU DISIMPAN', 'DI MANA?') },
];

const MODES = {
  night: { top: '#16283f', mid: '#33506e', hor: '#c97e4a', fog: '#5a6a80',
           hemi: 0.52, sunI: 0.55, sun: '#9db8e8' },
  dawn:  { top: '#2e4a72', mid: '#7d94b4', hor: '#ffb056', fog: '#eec39a',
           hemi: 0.8, sunI: 2.0, sun: '#ffb056' },
  day:   { top: '#2f7fc9', mid: '#79b8e4', hor: '#e6f3f8', fog: '#cfe0ea',
           hemi: 1.0, sunI: 2.3, sun: '#fff2d8' },
  dusk:  { top: '#33455e', mid: '#6d8296', hor: '#e8a56a', fog: '#a8b4ba',
           hemi: 0.66, sunI: 0.95, sun: '#ffc490' },
};
function applyMode(mode) {
  const m = MODES[mode] || MODES.dawn;
  sky.userData.u.top.value.set(m.top);
  sky.userData.u.mid.value.set(m.mid);
  sky.userData.u.hor.value.set(m.hor);
  scene.fog.color.set(m.fog);
  hemi.intensity = m.hemi; sun.intensity = m.sunI; sun.color.set(m.sun);
  const el = mode === 'day' ? 0.95 : 0.3;
  const dir = new THREE.Vector3(Math.cos(el) * Math.sin(-0.72), Math.sin(el),
                                Math.cos(el) * Math.cos(-0.72) * 0.55).normalize();
  sun.position.copy(dir).multiplyScalar(90).add(camera.position.clone().setY(0));
  sun.target.position.copy(camera.position).setY(2).add(new THREE.Vector3(0, 0, -16));
}

// Timing adegan dari jeda kalimat VO sebenarnya (timing.py, vo.wav 89,23 dtk).
// t0 = awal kalimat pertama adegan - 0,15 dtk lead. Adegan 18 ditahan ~1 dtk
// setelah VO selesai (loop, tanpa kartu TAMAT). Total 90,23 dtk = 2707 frame.
const TIMES = [0, 6.96, 13.15, 16.76, 20.14, 27.31, 30.51, 37.06, 39.86, 43.02,
               46.81, 49.41, 56.67, 59.87, 66.87, 70.42, 79.73, 87.29];
const TOTAL_SECONDS = 90.23;
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };

window.renderFrame = (f) => {
  const t = f / FPS;
  let idx = SHOTS.length - 1;
  for (let i = 0; i < SHOTS.length; i++)
    if (t >= TIMES[i] && (i === SHOTS.length - 1 || t < TIMES[i + 1])) { idx = i; break; }
  const shot = SHOTS[idx];
  const lt = t - TIMES[idx];                       // detik lokal adegan
  const dur = (idx < SHOTS.length - 1 ? TIMES[idx + 1] : TOTAL_SECONDS) - TIMES[idx];
  const k = clamp01(lt / dur);
  og.clearRect(0, 0, W, H);
  alley.visible = shot.zone === 'alley';
  warungZone.visible = shot.zone === 'warung';
  kitchen.visible = shot.zone === 'kitchen';
  cutaway.visible = shot.zone === 'cutaway';
  // kamera: push-in pelan + sway halus, tidak pernah diam membeku
  const push = 1 - 0.045 * ease(k);
  camera.position.set(
    shot.look[0] + (shot.cam[0] - shot.look[0]) * push + Math.sin(t * 0.45) * 0.06,
    shot.look[1] + (shot.cam[1] - shot.look[1]) * push + Math.sin(t * 0.6 + 1) * 0.04,
    shot.look[2] + (shot.cam[2] - shot.look[2]) * push);
  camera.lookAt(...shot.look);
  applyMode(shot.mode);
  for (const fg of ANIM_FOG) if (!fg.x0) fg.x0 = fg.g.position.x;
  for (const fg of ANIM_FOG) fg.g.position.x = fg.x0 + Math.sin(t * 0.16 + fg.ph) * 0.55;
  ANIM_FLAME.forEach((fl, i) => {
    const s = 1 + Math.sin(t * (7 + i * 2.3) + i * 2) * 0.13;
    fl.scale.x = fl.scale.y * 1.25 * s;
  });
  // --- aksi khusus per adegan (sinkron narasi) ---
  const spec = JSON.parse(JSON.stringify(
    { galih: shot.galih, hendra: shot.hendra, sari: shot.sari }));
  const dyn = { galih: null, hendra: null, sari: null };
  let sackDy = 0, sackDx = 0;
  const holdBob = Math.sin(lt * 2.6) * 9;          // karung dipegang: badan+karung ikut
  if (idx === 1 && lt < 2.3) {                     // Pak Hendra datang mengangkat karung
    const wk = ease(lt / 2.3);
    spec.hendra.p[0] = lerp(94.6, 90, wk);
    spec.hendra.pose = 'walk'; spec.hendra.extra = null;
    spec.hendra.opts = { dir: -1, expr: 'angry' };
    sackDx = spec.hendra.p[0] - 90; sackDy = Math.abs(Math.sin(lt * 9.7)) * 0.09;
  } else if ([1, 7, 10, 15].includes(idx)) {       // memegang karung dua tangan
    const who = idx === 1 || idx === 15 ? 'hendra' : 'galih';
    dyn[who] = { bob: 14 + holdBob, lean: 0.05 + Math.sin(lt * 2.6) * 0.012 };
    sackDy = -holdBob * 0.0045;
    if (idx === 7) sackDy += ease(lt / 1.1) * 0.16 - 0.16;   // mengangkat karung baru
    if (idx === 10) sackDy += (1 - ease(lt / 1.6)) * 0.3;    // menyimpan: menurunkan
  }
  if (idx === 15) {                                // menunduk minta maaf (kal. 23-24)
    const bow = ease((lt - 3.1) / 0.9);
    dyn.hendra = { ...(dyn.hendra || {}), headDY: 26 + bow * 30,
                   headTilt: 0.14 + bow * 0.1, bob: 14 + holdBob + bow * 16 };
  }
  if (idx === 4) {                                 // menaruh anak timbangan (kal. 8)
    const drop = ease((lt - 3.35) / 0.85);
    dyn.galih = { armL: [-176 + drop * 26, 62 - drop * 30], elbowL: -18 - drop * 14,
                  lean: -0.09 - Math.sin(drop * Math.PI) * 0.05, bob: 20 + drop * 10 };
  }
  place(galih, GALIH, spec.galih, lt, 1, dyn.galih);
  place(hendra, HENDRA, spec.hendra, lt + 0.4, 3, dyn.hendra);
  place(sari, SARI, spec.sari, lt + 0.2, 5, dyn.sari);
  if (shot.scale) {
    scaleProp.visible = true;
    scaleProp.position.set(shot.scale[0], 0, shot.scale[1]);
    // jarum berayun lalu berhenti tepat di angka bukti
    const settle = Math.sin(lt * 7.5) * Math.exp(-lt * 1.5) * 0.22;
    const settle2 = idx === 11 ? Math.sin(Math.max(0, lt - 5.2) * 7.5) *
                    Math.exp(-Math.max(0, lt - 5.2) * 1.6) * 0.18 : 0;
    scaleProp.userData.set(shot.scale[2] + settle + settle2, shot.scale[3]);
  } else scaleProp.visible = false;
  if (shot.sack) {
    sackProp.visible = true;
    sackProp.position.set(shot.sack[0] + sackDx, shot.sack[1] + sackDy, shot.sack[2]);
    sackProp.rotation.y = shot.sack[3] || 0;
    sackProp.rotation.z = Math.sin(lt * 2.6) * ([1, 7, 10, 15].includes(idx) ? 0.02 : 0.004);
  } else sackProp.visible = false;
  if (shot.weight) {
    weightProp.visible = true;
    let wy = shot.weight[1];
    if (idx === 4) wy += (1 - ease((lt - 3.35) / 0.85)) * 1.05;  // diturunkan ke platform
    weightProp.position.set(shot.weight[0], wy, shot.weight[2]);
  } else weightProp.visible = false;
  // cutaway: panah/tetes bergerak masuk atau keluar, air menyusut
  cutParts.arrowsIn.visible = shot.cut === 'in';
  cutParts.arrowsOut.visible = shot.cut === 'out';
  cutParts.dropsOut.visible = shot.cut === 'out';
  cutParts.innerWater.visible = shot.cut === 'out';
  if (shot.cut === 'in') {
    const p = 0.82 + Math.sin(lt * 3.1) * 0.13;
    cutParts.arrowsIn.scale.setScalar(p);
    cutParts.arrowsIn.position.set(180 * (1 - p), 4.2 * (1 - p), 0);
  }
  if (shot.cut === 'out') {
    const p = 1.06 + Math.sin(lt * 3.1) * 0.1;
    cutParts.arrowsOut.scale.setScalar(p);
    cutParts.arrowsOut.position.set(180 * (1 - p), 4.2 * (1 - p), 0);
    cutParts.dropsOut.position.y = Math.sin(lt * 2.2) * 0.22;
    const shrink = 1 - ease(lt / dur) * 0.55;
    cutParts.innerWater.scale.set(0.42 * shrink, 1.25 * shrink, 0.18);
  }
  sky.position.copy(camera.position);
  renderer.render(scene, camera);
  og.drawImage(glCanvas, 0, 0);
  shadeBottom(600, 0.44);
  const pop = 0.86 + 0.14 * ease(lt / 0.28);       // caption muncul dengan pop halus
  bigText(shot.caption, 1655 + (1 - pop) * 60, 142 * pop);
  return true;
};
window.TOTAL = Math.round(TOTAL_SECONDS * FPS);
window.ready = true;
