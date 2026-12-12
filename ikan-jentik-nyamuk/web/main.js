// Ikan Kecil Lawan Nyamuk — storytelling edukasi gaya referensi v2.
// Naskah + VO dari bos (87,59 dtk). Kamera lebih jauh dari biopori,
// angle bervariasi (wide, top-down bak, low angle, over-shoulder,
// cutaway bawah air, perbandingan). Semua animasi fungsi frame.
import * as THREE from './lib/three.module.js';
import { drawRefChar, charAction, fishArc, cornerLabel, endCard, makePhrases, karaokeTimed, signCanvas } from './refstyle.js';
import { house, palm, leafyTree, banana, bush, mountain, cloudGroup, birds,
         groundSet, dirtRoad, fence, clothesline, powerPole, wire, warung,
         bucket, particles, skyAt, makeSky, mat, contactShadow, placeChar as placeOnGround, avoidObstacles } from './village.js';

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
const hemi = new THREE.HemisphereLight('#eaf6ff', '#7d9b5a', 1.12); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff3d6', 2.9);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, far: 220 });
sun.shadow.bias = -0.0006; scene.add(sun); scene.add(sun.target);
const fill = new THREE.DirectionalLight('#ffe8c8', 0.5); fill.position.set(6, 10, 40); scene.add(fill);

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => { t = clamp01(t); return t * t * (3 - 2 * t); };
const blink = (f, seed = 1) => ((f + seed * 29) % (83 + seed * 17)) < 3 ? 1 : 0;
let seedN = 11; const rnd = () => { seedN = (seedN * 16807) % 2147483647; return seedN / 2147483647; };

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

// ---------- makhluk kecil: ikan, jentik, nyamuk ----------
function makeFish(color, s = 1) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 10), mat(color));
  body.scale.set(1.7, 0.85, 0.5); body.castShadow = true; g.add(body);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.55, 4), mat(color));
  tail.scale.z = 0.18; tail.rotation.z = Math.PI / 2; tail.position.x = -0.72; g.add(tail);
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.4, 4), mat(color));
  fin.scale.z = 0.15; fin.position.set(-0.05, 0.32, 0); g.add(fin);
  for (const dz of [0.14, -0.14]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), mat('#161616'));
    eye.position.set(0.38, 0.08, dz); g.add(eye);
  }
  g.scale.setScalar(s); g.userData.tail = tail;
  return g;
}
function makeLarva(s = 1) {
  const g = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const seg = new THREE.Mesh(new THREE.SphereGeometry(0.055 - i * 0.006, 8, 6),
      mat(i % 2 ? '#7a6a52' : '#8d7c60'));
    seg.position.set(i * 0.085, -i * 0.055, 0); g.add(seg);
  }
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), mat('#5a4a36'));
  head.position.set(-0.08, 0.03, 0); g.add(head);
  g.scale.setScalar(s); return g;
}
function makeMosquito(s = 1) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), mat('#3a3a3a'));
  body.scale.set(1.9, 0.8, 0.8); g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), mat('#222'));
  head.position.x = 0.2; g.add(head);
  const wings = [];
  for (const dz of [0.16, -0.16]) {
    const w = new THREE.Mesh(new THREE.CircleGeometry(0.2, 10),
      new THREE.MeshBasicMaterial({ color: '#e8f4ff', transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
    w.scale.set(1.6, 0.55, 1); w.position.set(-0.02, 0.12, dz);
    w.rotation.x = dz > 0 ? -0.7 : 0.7; g.add(w); wings.push(w);
  }
  for (let i = 0; i < 3; i++) for (const dz of [0.09, -0.09]) {
    const leg = cyl(0.012, 0.012, 0.34, mat('#222'), -0.08 + i * 0.1, -0.16, dz, g, 4);
    leg.rotation.x = dz > 0 ? 0.6 : -0.6;
  }
  g.scale.setScalar(s); g.userData.wings = wings; return g;
}
const swimmers = [], wigglers = [], flyers = [];
function addFish(parent, color, cx, cy, cz, r, speed, ph, s = 1) {
  const f = makeFish(color, s); parent.add(f);
  swimmers.push({ f, cx, cy, cz, r, speed, ph });
  return f;
}
function addLarvae(parent, n, cx, cy, cz, w, d, s = 1) {
  for (let i = 0; i < n; i++) {
    const l = makeLarva(s); l.position.set(cx + (rnd() - 0.5) * w, cy, cz + (rnd() - 0.5) * d);
    l.rotation.y = rnd() * 6.28; parent.add(l);
    wigglers.push({ l, y: cy, ph: rnd() * 9 });
  }
}
function addMosquitoes(parent, n, cx, cy, cz, r, s = 1) {
  for (let i = 0; i < n; i++) {
    const m = makeMosquito(s); parent.add(m);
    flyers.push({ m, cx, cy, cz, r: r * (0.6 + rnd() * 0.7), sp: 1.4 + rnd() * 1.6, ph: rnd() * 9 });
  }
}
function animateCritters(t) {
  for (const s of swimmers) {
    const a = t * s.speed + s.ph;
    s.f.position.set(s.cx + Math.cos(a) * s.r, s.cy + Math.sin(t * 1.7 + s.ph) * 0.07,
                     s.cz + Math.sin(a) * s.r * 0.62);
    s.f.rotation.y = -a - (s.speed > 0 ? 0 : Math.PI);
    s.f.userData.tail.rotation.y = Math.sin(t * 11 + s.ph) * 0.55;
  }
  for (const w of wigglers) {
    w.l.position.y = w.y + Math.sin(t * 3.2 + w.ph) * 0.035;
    w.l.rotation.z = Math.sin(t * 5.1 + w.ph) * 0.38;
  }
  for (const fl of flyers) {
    const a = t * fl.sp + fl.ph;
    fl.m.position.set(fl.cx + Math.cos(a) * fl.r,
                      fl.cy + Math.sin(t * 2.6 + fl.ph * 2) * 0.42,
                      fl.cz + Math.sin(a * 1.3) * fl.r * 0.7);
    fl.m.rotation.y = -a;
    const flap = Math.sin(t * 55 + fl.ph) * 0.75;
    fl.m.userData.wings[0].rotation.x = -0.7 - flap;
    fl.m.userData.wings[1].rotation.x = 0.7 + flap;
  }
}

// ================= DUNIA DESA =================
const world = new THREE.Group(); scene.add(world);
const clouds = [], animated = [];
{
  world.add(groundSet());
  const road = dirtRoad(160, 5.6); road.position.set(0, 0.015, 15.4); world.add(road);
  const mtn = mountain(240, 40); mtn.position.set(-6, 0, -110); world.add(mtn);
  const bg = [[-25, -42, 0.2, 1.1, 11], [-10, -46, -0.08, 1.18, 12], [5, -44, 0.12, 1.12, 13],
    [21, -40, -0.22, 1.05, 14], [-21, -28, 0.28, 1.02, 21], [20, -27, -0.3, 0.98, 24],
    [-29, -15, 0.66, 1.0, 31], [29, -14, -0.64, 1.0, 32], [0, -32, 0.02, 1.05, 25]];
  for (const [x, z, r, s, sd] of bg) {
    const hse = house({ seed: sd, toren: sd % 3 === 0, antenna: sd % 4 === 1 });
    hse.position.set(x, 0, z); hse.rotation.y = r; hse.scale.setScalar(s); world.add(hse);
  }
  const wr = warung(); wr.position.set(18.5, 0, -8); wr.rotation.y = -0.55; world.add(wr);
  for (const [x, z, h, sd] of [[-14, -23, 7.5, 41], [13, -24, 8, 42], [-25, -22, 7, 43], [26, -21, 7.6, 44], [0, -25, 7.2, 45]]) {
    const t = leafyTree(h, sd); t.position.set(x, 0, z); world.add(t);
  }
  for (const [x, z, h, lean, sd] of [[-16, -18, 9.5, 0.15, 51], [16.5, -19, 10.5, -0.17, 52], [25, -9, 8.5, 0.2, 53], [-26, -10, 9, -0.14, 54]]) {
    const p = palm(h, lean, sd); p.position.set(x, 0, z); world.add(p);
  }
  for (const [x, z, sd] of [[-22, -12, 61], [23.5, -12.5, 62]]) {
    const b = banana(4.6, sd); b.position.set(x, 0, z); world.add(b);
  }
  const pole1 = powerPole(9.2); pole1.position.set(17.5, 0, 8); world.add(pole1);
  const pole2 = powerPole(9.2); pole2.position.set(-17.5, 0, 9); world.add(pole2);
  world.add(wire(new THREE.Vector3(-17.5, 8.7, 9), new THREE.Vector3(17.5, 8.7, 8), 1.15));
  world.add(wire(new THREE.Vector3(-17.5, 7.9, 9), new THREE.Vector3(17.5, 7.9, 8), 1.35));
  const jemur = clothesline(7.5); jemur.position.set(-14.5, 0, 3); jemur.rotation.y = 0.5; world.add(jemur);
  animated.push((f) => jemur.userData.update(f));
  for (const [x, y, z, s, sd] of [[-46, 40, -112, 2.3, 91], [8, 45, -126, 2.8, 92], [52, 38, -104, 2.0, 93], [-14, 35, -92, 1.6, 94]]) {
    const c = cloudGroup(s, sd); c.position.set(x, y, z); world.add(c);
    clouds.push({ c, x, sp: 0.14 + sd % 5 * 0.035 });
  }
  const flock = birds(8, 96); flock.position.set(-10, 24, -55); world.add(flock);
  animated.push((f) => flock.userData.update(f));
}
const rumahGalih = house({ seed: 101, wall: '#f8ead0', roof: '#d8542a', toren: true });
rumahGalih.position.set(-8.2, 0, -5); rumahGalih.scale.setScalar(1.12); world.add(rumahGalih);
// Rumah Pak Hendra dibedakan jelas (permintaan bos): dinding biru muda,
// atap coklat tua — vs rumah Kang Galih krem + genteng oranye-merah.
const rumahHendra = house({ seed: 202, wall: '#9fc6e8', roof: '#4e423c', antenna: true });
rumahHendra.position.set(8.2, 0, -5); rumahHendra.scale.setScalar(1.12); world.add(rumahHendra);

// halaman rumput dua rumah
box(14.6, 0.22, 11.4, mat('#69a84c'), -8.2, 0.11, 3.8, world);
box(14.6, 0.22, 11.4, mat('#74b054'), 8.2, 0.11, 3.8, world);
for (const [x, z, r, sd] of [[-14.6, 0.2, 0.85, 81], [-15.4, 9.4, 0.8, 82], [15.2, 9.4, 0.8, 83], [-14.8, 9.8, 1.0, 84], [14.8, 0.4, 0.9, 85]]) {
  const b = bush(r, sd); b.position.set(x, r * 0.55, z); world.add(b);
}
const treeG = leafyTree(6.8, 47); treeG.position.set(-15.2, 0, -1.5); world.add(treeG);
const treeH = leafyTree(6.2, 48); treeH.position.set(15.6, 0, -2); world.add(treeH);
const fenceG = fence(14, 71); fenceG.position.set(-8.2, 0, 10.1); world.add(fenceG);
const fenceH = fence(14, 72); fenceH.position.set(8.2, 0, 10.1); world.add(fenceH);
// pagar Pak Hendra dicat putih-biru (pagar Kang Galih tetap kayu coklat)
fenceH.traverse((o) => {
  if (!o.isMesh || !o.material || !o.material.color) return;
  const c = o.material.color.getHex();
  if (c === 0x8a6a44) o.material = mat('#f2f5f7');
  else if (c === 0xa07a4e) o.material = mat('#b9d2e4');
});
// ciri khas halaman Pak Hendra: jemuran, deretan pot bunga, jalan batu,
// plang kecil — biar langsung ketahuan ini rumah siapa.
const jemurH = clothesline(6); jemurH.position.set(13.9, 0, 1.2); jemurH.rotation.y = -0.45; world.add(jemurH);
animated.push((f) => jemurH.userData.update(f));
for (let i = 0; i < 5; i++) {
  const px = 4.4 + i * 1.9;
  cyl(0.34, 0.25, 0.55, mat(['#c0392b', '#2471a3', '#b7950b', '#7d3c98', '#148f77'][i]), px, 0.5, 0.7, world, 10);
  const pb = bush(0.45, 301 + i * 7); pb.position.set(px, 0.85, 0.7); world.add(pb);
}
for (let i = 0; i < 7; i++)
  box(1.15, 0.09, 0.95, mat('#cfd6da'), 6.35 + (i % 2 ? 0.28 : -0.28), 0.27, 1.3 + i * 1.35, world);
const signHendra = sign(['RUMAH', 'PAK HENDRA'], 2.7, 0.95, { bg: '#24507e' });
signHendra.position.set(12.9, 1.35, 9.55); signHendra.rotation.y = -0.18; signHendra.scale.setScalar(0.8); world.add(signHendra);

// bak air Kang Galih (besar, terbuka) + kolam ikan
function bakAir(x, z, w = 4.6, d = 3.2, h = 1.5, wallCol = '#8d9aa5') {
  const g = new THREE.Group(); g.position.set(x, 0.22, z);
  box(w, h, 0.28, mat(wallCol), 0, h / 2, -d / 2, g);
  box(w, h, 0.28, mat(wallCol), 0, h / 2, d / 2, g);
  box(0.28, h, d, mat(wallCol), -w / 2, h / 2, 0, g);
  box(0.28, h, d, mat(wallCol), w / 2, h / 2, 0, g);
  box(w + 0.34, 0.16, 0.42, mat('#6e7d88'), 0, h + 0.04, -d / 2, g);
  box(w + 0.34, 0.16, 0.42, mat('#6e7d88'), 0, h + 0.04, d / 2, g);
  box(0.42, 0.16, d + 0.34, mat('#6e7d88'), -w / 2, h + 0.04, 0, g);
  box(0.42, 0.16, d + 0.34, mat('#6e7d88'), w / 2, h + 0.04, 0, g);
  const water = new THREE.Mesh(new THREE.BoxGeometry(w - 0.3, 0.1, d - 0.3),
    new THREE.MeshPhongMaterial({ color: '#3fa7d6', transparent: true, opacity: 0.88,
      shininess: 190, specular: '#eaf7ff' }));
  water.position.y = h - 0.12; water.receiveShadow = true; g.add(water);
  world.add(g);
  return { g, waterY: 0.22 + h - 0.07, x, z };
}
const bakGalih = bakAir(-8.6, 5.6, 5.2, 3.6, 1.6);
const bakHendra = bakAir(11.6, 6.4, 3.6, 2.8, 1.45, '#9a8d7a');
// kolam ikan Kang Galih (lingkaran batu + air)
{
  const pond = new THREE.Group(); pond.position.set(-3.4, 0.22, 7.6); world.add(pond);
  cyl(2.5, 2.7, 0.85, mat('#8a7a63'), 0, 0.42, 0, pond, 22);
  const pw = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.25, 0.1, 22),
    new THREE.MeshPhongMaterial({ color: '#35a0c8', transparent: true, opacity: 0.9,
      shininess: 190, specular: '#eaf7ff' }));
  pw.position.y = 0.82; pond.add(pw);
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2;
    const stone = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), mat('#9a8d7a'));
    stone.scale.y = 0.62; stone.position.set(Math.cos(a) * 2.55, 0.85, Math.sin(a) * 2.55);
    stone.castShadow = true; pond.add(stone);
  }
  for (const [x, z] of [[-1.2, 0.6], [0.9, -0.8], [0.2, 1.3]]) {
    const lily = cyl(0.42, 0.42, 0.05, mat('#3e9e4f'), x, 0.9, z, pond, 14);
    lily.castShadow = false;
  }
  const flower = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), mat('#f28bb4'));
  flower.position.set(-1.2, 1.02, 0.6); pond.add(flower);
}
const signIkan = sign(['IKAN JENTIK', 'guppy + cupang'], 3.6, 1.2, { bg: '#14506e' });
signIkan.position.set(-13.2, 1.6, 9.2); signIkan.rotation.y = 0.32; signIkan.scale.setScalar(0.85); world.add(signIkan);
// ember + gayung dekat bak
const bk = bucket('#2a9d8f', 0.5, 0.72); bk.position.set(-5.2, 0.22, 3.4); world.add(bk);
const bk2 = bucket('#e76f51', 0.46, 0.66); bk2.position.set(6.2, 0.22, 8.6); world.add(bk2);

// ikan di bak + kolam Kang Galih; jentik di bak Pak Hendra
addFish(world, '#ff8f2b', bakGalih.x, bakGalih.waterY - 0.05, bakGalih.z, 1.5, 0.55, 0, 0.95);
addFish(world, '#3a7bd5', bakGalih.x, bakGalih.waterY - 0.08, bakGalih.z, 1.15, -0.7, 2.4, 0.85);
addFish(world, '#e83e6b', bakGalih.x, bakGalih.waterY - 0.04, bakGalih.z, 1.75, 0.42, 4.2, 0.8);
addFish(world, '#ffd166', -3.4, 0.92, 7.6, 1.25, 0.6, 1.1, 0.9);
addFish(world, '#7ed491', -3.4, 0.88, 7.6, 0.85, -0.8, 3.3, 0.75);
addLarvae(world, 10, bakGalih.x, bakGalih.waterY + 0.02, bakGalih.z, 4.2, 2.7, 1.15);
addLarvae(world, 22, bakHendra.x, bakHendra.waterY + 0.02, bakHendra.z, 2.9, 2.1, 1.15);
// nyamuk: kelompok Hendra (muncul adegan sore) — dikendalikan per adegan
const mozHendraStart = flyers.length;
addMosquitoes(world, 14, 8.2, 3.1, 6.4, 2.6, 1.25);
const mozHendra = flyers.slice(mozHendraStart);

// kabut semprot insektisida
const sprayMist = particles(900, { color: '#f2f7e8', size: 0.15, opacity: 0.45 }); world.add(sprayMist);
sprayMist.visible = false;

// ================= CUTAWAY BAWAH AIR (zona x=90) =================
const cut = new THREE.Group(); cut.position.set(90, 0, 0); scene.add(cut);
box(30, 0.3, 16, mat('#69a84c'), 0, -0.32, 2, cut);
{
  // bak cross-section: dinding + air biru transparan muka
  box(13.4, 0.5, 3.2, mat('#6e7d88'), 0, 0.25, 0, cut);
  box(0.6, 8.6, 3.2, mat('#8d9aa5'), -6.4, 4.55, 0, cut);
  box(0.6, 8.6, 3.2, mat('#8d9aa5'), 6.4, 4.55, 0, cut);
  box(13.4, 0.45, 3.5, mat('#6e7d88'), 0, 8.95, 0, cut);
  const waterBody = new THREE.Mesh(new THREE.BoxGeometry(12.2, 7.9, 2.6),
    new THREE.MeshPhongMaterial({ color: '#1f7fb8', transparent: true, opacity: 0.62,
      shininess: 160, specular: '#eaf7ff', depthWrite: false }));
  waterBody.position.set(0, 4.45, 0); cut.add(waterBody);
  const surf = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.14, 2.7),
    new THREE.MeshPhongMaterial({ color: '#9fd9f2', transparent: true, opacity: 0.85, shininess: 200 }));
  surf.position.set(0, 8.42, 0); cut.add(surf);
  // tanaman air + batu dasar
  for (const x of [-5.2, -3.6, 4.4, 5.6]) {
    for (let i = 0; i < 4; i++) {
      const blade = box(0.16, 2.6 + (i % 3) * 0.7, 0.06, mat(i % 2 ? '#2e8b4f' : '#3e9e4f'),
        x + (i - 1.5) * 0.24, 1.8, 0.6, cut);
      blade.rotation.z = (i - 1.5) * 0.13; blade.castShadow = false;
    }
  }
  for (let i = 0; i < 10; i++) {
    const stone = new THREE.Mesh(new THREE.SphereGeometry(0.34 + rnd() * 0.3, 8, 6), mat('#8a7a63'));
    stone.scale.y = 0.6; stone.position.set(-5.6 + rnd() * 11.2, 0.62, 0.4 + rnd() * 0.8);
    cut.add(stone);
  }
  const signGuppy = sign(['GUPPY'], 2.7, 0.95, { bg: '#14506e' });
  signGuppy.position.set(-3.9, 10.15, 0.8); cut.add(signGuppy);
  const signCupang = sign(['CUPANG'], 2.7, 0.95, { bg: '#7a1e4a' });
  signCupang.position.set(3.9, 10.15, 0.8); cut.add(signCupang);
}
addFish(cut, '#ff8f2b', -2.6, 5.6, 1.0, 2.2, 0.5, 0, 2.5);
addFish(cut, '#e83e6b', 2.8, 4.2, 1.0, 2.0, -0.62, 2.8, 2.3);
addFish(cut, '#3a7bd5', 0.2, 6.7, 0.9, 3.4, 0.38, 5.1, 1.9);
addLarvae(cut, 26, 0, 8.34, 1.0, 11, 1.4, 2.1);
// gelembung naik
const bubbles = particles(260, { color: '#eaf7ff', size: 0.13, opacity: 0.75 }); cut.add(bubbles);

// ================= PERBANDINGAN SEMPROTAN vs IKAN (zona x=180) =================
const cmp = new THREE.Group(); cmp.position.set(180, 0, 0); cmp.scale.setScalar(0.82); scene.add(cmp);
function cmpBak(x, wallCol) {
  box(6.6, 0.45, 3.4, mat('#6e7d88'), x, 0.22, 0, cmp);
  box(0.5, 4.8, 3.4, mat(wallCol), x - 3.05, 2.6, 0, cmp);
  box(0.5, 4.8, 3.4, mat(wallCol), x + 3.05, 2.6, 0, cmp);
  const wb = new THREE.Mesh(new THREE.BoxGeometry(5.6, 4.1, 2.7),
    new THREE.MeshPhongMaterial({ color: '#2e8fc4', transparent: true, opacity: 0.5,
      shininess: 160, depthWrite: false }));
  wb.position.set(x, 2.5, 0); cmp.add(wb);
  const sf = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.13, 2.8),
    new THREE.MeshPhongMaterial({ color: '#9fd9f2', transparent: true, opacity: 0.85, shininess: 200 }));
  sf.position.set(x, 4.6, 0); cmp.add(sf);
}
{
  box(17.5, 0.3, 9.5, mat('#8a9a6a'), 0, -0.15, 0, cmp);
  cmpBak(-4.4, '#9a8d7a'); cmpBak(4.4, '#8d9aa5');
  const s1 = sign(['SEMPROTAN', 'jentik tetap hidup'], 4.0, 1.3, { bg: '#8a2a1a' });
  s1.position.set(-4.0, 7.6, 0.7); s1.scale.setScalar(0.88); cmp.add(s1);
  const s2 = sign(['IKAN JENTIK', 'jentik habis dimakan'], 4.0, 1.3, { bg: '#14506e' });
  s2.position.set(4.0, 7.6, 0.7); s2.scale.setScalar(0.88); cmp.add(s2);
  for (const [x, sd] of [[-9.2, 95], [9.2, 96]]) {
    const b = bush(0.95, sd); b.position.set(x, 0.55, 1.4); cmp.add(b);
  }
}
addLarvae(cmp, 20, -4.4, 4.52, 0.9, 4.8, 1.6, 1.9);
addMosquitoes(cmp, 10, -4.4, 6.1, 0.8, 2.1, 1.7);
addFish(cmp, '#ff8f2b', 4.4, 3.3, 0.9, 1.5, 0.55, 0.6, 1.9);
addFish(cmp, '#e83e6b', 4.4, 2.2, 0.9, 1.2, -0.7, 3.4, 1.7);
addLarvae(cmp, 5, 4.4, 4.52, 0.9, 4.4, 1.5, 1.9);

// ================= KARAKTER =================
const GALIH = { shirt: '#ffffff', stripes: false, pants: '#1d2a52', headband: true };
const HENDRA = { shirt: '#f2c21b', pants: '#3a3a44' };
const galih = makeChar(3.95); world.add(galih); world.add(galih.userData.shadow);
const hendra = makeChar(3.9); world.add(hendra); world.add(hendra.userData.shadow);
const warga = [
  { mesh: makeChar(3.7), base: { shirt: '#2a9d8f', pants: '#264653' } },
  { mesh: makeChar(3.65), base: { shirt: '#e76f51', pants: '#5a3a2a' } },
  { mesh: makeChar(3.75), base: { shirt: '#7b6fd0', pants: '#2a2a4a' } },
];
for (const w of warga) { world.add(w.mesh); world.add(w.mesh.userData.shadow); }
// ATURAN AKSI-NARASI (prinsip bos): setiap kalimat narasi yang mengandung
// aksi karakter wajib divisualkan karakter melakukan aksi itu tepat saat
// kalimatnya diucapkan, sinkron timing VO. Pemetaan pose lama -> action kit:
const ACTION = {
  laugh: (t) => charAction('laugh', t),
  spray: (t) => charAction('spray', t, { dir: 1, expr: 'happy' }), // tertawa sambil menyemprot
  sprayUp: (t) => ({ ...charAction('shout', t, { dir: 1 }), prop: 'spray' }),
  release: (t, spec) => charAction('scatterFish', t, { dir: spec.dir ?? 1 }), // menebar/memasukkan ikan
  santai: (t) => charAction('idle', t, { expr: 'smile' }),
  talk: (t) => charAction('talk', t),
  ask: (t) => charAction('confused', t),
  point: (t) => charAction('point', t, { dir: -1 }),
  scratch: (t) => charAction('scratch', t),
  peer: (t) => charAction('peek', t, { dir: -1 }),
  carryJar: (t) => ({ ...charAction('walk', t, { dir: -1 }), prop: 'jar' }), // datang membawa toples
  plead: (t) => charAction('holdJar', t, { expr: 'sad' }),
  giveFish: (t) => charAction('scatterFish', t, { dir: 1 }), // memasukkan dua ikan ke toples
  holdJarFish: (t) => charAction('holdJar', t, { expr: 'happy', jarFish: true }),
  wave: (t) => charAction('laugh', t),
};
// rintangan anti-tembus: bak, kolam, rumah (kaki menapak, badan tidak menembus)
const OBSTACLES = [
  { minX: -11.2, maxX: -6.0, minZ: 3.8, maxZ: 7.4 },   // bak Kang Galih
  { minX: 9.8, maxX: 13.4, minZ: 5.0, maxZ: 7.8 },     // bak Pak Hendra
  { x: -3.4, z: 7.6, r: 2.35 },                        // kolam ikan
  { minX: -13.4, maxX: -3.0, minZ: -9.6, maxZ: -1.6 }, // rumah Kang Galih
  { minX: 3.0, maxX: 13.4, minZ: -9.6, maxZ: -1.6 },   // rumah Pak Hendra
];
// ikan meluncur saat ditebar (adegan 1 & 4) dan dimasukkan ke toples (adegan 19)
const flyFish = [];
{
  const cols = ['#ff8f2b', '#3a7bd5', '#e83e6b', '#ffd166', '#2a9d8f'];
  for (let i = 0; i < 10; i++) {
    const f = makeFish(cols[i % 5], 0.8); f.visible = false; world.add(f);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.27, 24),
      new THREE.MeshBasicMaterial({ color: '#eaf9ff', transparent: true, opacity: 0, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.renderOrder = 3; world.add(ring);
    flyFish.push({ f, ring });
  }
}
const SCATTER = [
  { t0: 0.5, every: 0.72, n: 8, from: [-5.35, 2.75, 9.3], to: [-3.4, 1.08, 7.6], spread: 1.1 },
  { t0: 18.1, every: 0.66, n: 8, from: [-5.85, 2.75, 9.6], to: [-8.6, 1.82, 5.6], spread: 1.5 },
  { t0: 78.6, every: 1.15, n: 2, from: [-7.25, 2.7, 8.45], to: [-4.2, 2.35, 9.2], spread: 0.12 },
];
function updateFlyFish(t) {
  flyFish.forEach((fi, i) => {
    let shown = false;
    for (const seg of SCATTER) {
      if (i >= seg.n) continue;
      const launch = seg.t0 + i * seg.every;
      const lt = (t - launch) / 0.55;
      if (lt < 0 || lt > 2.2) continue;
      const to = [seg.to[0] + ((i * 37) % 10 - 5) / 10 * seg.spread, seg.to[1],
                  seg.to[2] + ((i * 53) % 10 - 5) / 14 * seg.spread];
      shown = true; fi.f.visible = true;
      if (lt < 1) {
        const a = fishArc(lt, seg.from, to, 1.0);
        fi.f.position.set(...a.pos);
        fi.f.rotation.set(0, -0.4, Math.max(-0.9, Math.min(0.9, a.angle * 0.5)));
        fi.ring.material.opacity = 0;
      } else {
        const st = (lt - 1) * 0.55;
        fi.f.position.set(to[0] + Math.sin(st * 2 + i) * 0.3, to[1] - 0.03, to[2] + Math.cos(st * 1.7 + i) * 0.2);
        fi.f.rotation.set(0, Math.cos(st * 2 + i), Math.sin(st * 7 + i) * 0.12);
        const rp = clamp01(st / 0.75);
        fi.ring.position.set(to[0], to[1] + 0.05, to[2]);
        const rs = 0.5 + rp * 2.6; fi.ring.scale.set(rs, rs, 1);
        fi.ring.material.opacity = 0.8 * (1 - rp);
      }
      break;
    }
    if (!shown) { fi.f.visible = false; fi.ring.material.opacity = 0; }
  });
}

// ================= ADEGAN =================
// Kamera LEBIH JAUH dari biopori (jarak 17-27), angle bervariasi.
const SHOTS = [
  { t0: 0, t1: 6.8, zone: 'desa', sky: [0.05, 0.1], angle: 'wide dua halaman',
    label: { text: 'Gang Melati', sub: 'pagi hari', icon: 'pin' },
    cam: [[-1.4, 6.6, 26.5], [-1.7, 6.3, 24.8]], look: [[-2.3, 2.7, 5.0], [-2.4, 2.7, 5.0]],
    galih: { p: [-6.3, 9.6], pose: 'release' },
    hendra: { p: [0.1, 8.8], pose: 'laugh' }, warga: [] },
  { t0: 6.8, t1: 12.7, zone: 'desa', sky: [0.1, 0.16], spray: true, angle: 'wide halaman Hendra',
    label: { text: 'Halaman Pak Hendra', sub: 'disemprot insektisida', icon: 'sun' },
    cam: [[13.8, 6.8, 23.5], [12.9, 6.4, 21.8]], look: [[8.0, 2.6, 4.2], [7.9, 2.6, 4.2]],
    galih: null, hendra: { p: [7.4, 6.2], pose: 'spray' },
    warga: [{ p: [12.8, 10.6], pose: 'ask' }] },
  { t0: 12.7, t1: 17.6, zone: 'desa', sky: [0.16, 0.22], spray: true, angle: 'low angle',
    label: { text: 'Basmi pakai semprotan!', sub: 'bukan pakai ikan', icon: 'sun' },
    cam: [[3.2, 2.1, 21.5], [3.9, 2.4, 20.2]], look: [[7.6, 3.6, 5], [7.6, 3.6, 5]],
    galih: { p: [-6.1, 7.9], pose: 'santai' },
    hendra: { p: [7.6, 6.4], pose: 'sprayUp' }, warga: [] },
  { t0: 17.6, t1: 23.7, zone: 'desa', sky: [0.22, 0.3], angle: 'top-down bak + kolam',
    label: { text: 'Halaman Kang Galih', sub: 'ikan masuk bak + kolam', icon: 'pin' },
    cam: [[-6.4, 12.5, 19.5], [-6.1, 11.6, 18.4]], look: [[-6.2, 0.8, 6.2], [-6.1, 0.8, 6.2]],
    galih: { p: [-4.9, 9.9], pose: 'release', dir: -1 },
    hendra: { p: [6.4, 7.6], pose: 'ask' }, warga: [] },
  { t0: 23.7, t1: 27.2, zone: 'desa', sky: [0.3, 0.4], angle: 'medium-wide warga',
    label: { text: 'Ditanya warga', sub: 'Kang Galih santai', icon: 'clock' },
    cam: [[-7.8, 5.9, 22.8], [-7.5, 5.7, 21.6]], look: [[-6.4, 2.5, 5.8], [-6.4, 2.5, 5.8]],
    galih: { p: [-8.8, 8.3], pose: 'santai' }, hendra: null,
    warga: [{ p: [-4.6, 9.6], pose: 'ask' }, { p: [-11.8, 10.2], pose: 'ask' }] },
  { t0: 27.2, t1: 30.9, zone: 'desa', sky: [0.4, 0.55], angle: 'over-shoulder Hendra',
    label: { text: 'Tunggu seminggu, Pak', sub: 'kata Kang Galih', icon: 'clock' },
    cam: [[2.8, 5.6, 20.5], [2.2, 5.4, 19.4]], look: [[-5.4, 2.6, 6.2], [-5.6, 2.6, 6.2]],
    galih: { p: [-7.2, 8.0], pose: 'point' },
    hendra: { p: [0.6, 10.8], pose: 'ask' }, warga: [] },
  { t0: 30.9, t1: 34.2, zone: 'desa', sky: [0.62, 0.72], moz: true, angle: 'wide sore dua rumah',
    label: { text: 'Seminggu berlalu', sub: 'nyamuk tetap datang', icon: 'clock' },
    cam: [[10.5, 7.8, 25.5], [9.8, 7.5, 24.4]], look: [[7.2, 3.1, 4.8], [7.1, 3.1, 4.8]],
    galih: null,
    hendra: { p: [7.4, 8.6], pose: 'scratch' }, warga: [] },
  { t0: 34.2, t1: 37.8, zone: 'desa', sky: [0.72, 0.8], moz: true, angle: 'medium jauh Hendra',
    label: { text: 'Bentol-bentol', sub: 'tidur tidak nyenyak', icon: 'moon' },
    cam: [[12.6, 5.8, 22.5], [12.0, 5.6, 21.2]], look: [[8.2, 2.7, 5.4], [8.2, 2.7, 5.4]],
    galih: null, hendra: { p: [8.0, 6.6], pose: 'scratch' }, warga: [] },
  { t0: 37.8, t1: 41.9, zone: 'desa', sky: [0.78, 0.84], angle: 'wide pan halaman Galih',
    label: { text: 'Rumah Kang Galih', sub: 'tidak ada nyamuk!', icon: 'sun' },
    cam: [[-12.5, 6.8, 24.0], [-9.0, 6.5, 23.2]], look: [[-5.4, 2.6, 5.4], [-4.9, 2.6, 5.4]],
    galih: { p: [-7.6, 8.4], pose: 'santai' },
    hendra: { p: [1.8, 8.6], pose: 'ask' },
    warga: [{ p: [-11.6, 10.4], pose: 'ask' }] },
  { t0: 41.9, t1: 46.0, zone: 'desa', sky: [0.3, 0.26], angle: 'over-shoulder intip bak',
    label: { text: 'Pak Hendra mengintip', sub: 'kaget bukan main', icon: 'pin' },
    cam: [[-3.2, 7.6, 17.8], [-3.8, 7.1, 16.6]], look: [[-7.6, 1.4, 5.9], [-7.8, 1.4, 5.9]],
    galih: { p: [-11.9, 8.6], pose: 'santai' },
    hendra: { p: [-5.2, 9.2], pose: 'peer' }, warga: [] },
  { t0: 46.0, t1: 50.1, zone: 'desa', sky: [0.24, 0.2], angle: 'top-down permukaan bak',
    label: { text: 'Berburu jentik!', sub: 'ikan kecil bekerja', icon: 'pin' },
    cam: [[-8.6, 10.8, 12.6], [-8.6, 10.0, 11.9]], look: [[-8.6, 1.5, 5.6], [-8.6, 1.5, 5.6]],
    galih: null, hendra: null, warga: [] },
  { t0: 50.1, t1: 54.1, zone: 'cut', sky: [0.18, 0.16], angle: 'cutaway bawah air',
    label: { text: 'Pemakan jentik alami', sub: 'guppy + cupang', icon: 'pin' },
    cam: [[90, 5.4, 22.0], [90, 5.2, 20.8]], look: [[90, 4.5, 0], [90, 4.5, 0]],
    galih: null, hendra: null, warga: [] },
  { t0: 54.1, t1: 57.8, zone: 'cut', sky: [0.16, 0.15], angle: 'cutaway geser',
    label: { text: 'Puluhan jentik sehari', sub: 'satu ikan kecil saja', icon: 'clock' },
    cam: [[86.5, 6.0, 21.6], [89.5, 5.7, 20.6]], look: [[89, 4.7, 0], [90.2, 4.7, 0]],
    galih: null, hendra: null, warga: [] },
  { t0: 57.8, t1: 61.9, zone: 'cut', sky: [0.15, 0.14], angle: 'cutaway permukaan',
    label: { text: 'Tidak sempat jadi nyamuk', sub: 'jentik habis dimakan', icon: 'pin' },
    cam: [[90, 8.4, 21.4], [90, 8.0, 20.4]], look: [[90, 5.4, 0], [90, 5.4, 0]],
    galih: null, hendra: null, warga: [] },
  { t0: 61.9, t1: 65.6, zone: 'desa', sky: [0.55, 0.64], spray: true, moz: true, angle: 'wide semprot lagi',
    label: { text: 'Semprotan', sub: 'hanya nyamuk terbang', icon: 'sun' },
    cam: [[14.6, 7.4, 24.8], [13.8, 7.0, 23.4]], look: [[8.4, 2.8, 4.6], [8.3, 2.8, 4.6]],
    galih: null, hendra: { p: [7.6, 6.8], pose: 'spray' }, warga: [] },
  { t0: 65.6, t1: 70.1, zone: 'cmp', sky: [0.42, 0.5], angle: 'perbandingan dua bak',
    label: { text: 'Besoknya', sub: 'nyamuk baru lagi', icon: 'clock' },
    cam: [[180, 5.3, 21.8], [180, 5.1, 20.8]], look: [[180, 3.7, 0], [180, 3.7, 0]],
    galih: null, hendra: null, warga: [] },
  { t0: 70.1, t1: 74.4, zone: 'desa', sky: [0.7, 0.78], angle: 'wide sore jalan',
    label: { text: 'Sorenya', sub: 'bawa toples kosong', icon: 'clock' },
    cam: [[-1.5, 7.2, 26.5], [-2.0, 6.9, 25.2]], look: [[-2.2, 2.7, 5.2], [-2.6, 2.7, 5.2]],
    galih: { p: [-8.2, 8.4], pose: 'santai' },
    hendra: { p: [3.4, 10.8], p2: [-4.2, 9.4], pose: 'carryJar', bobWalk: true }, warga: [] },
  { t0: 74.4, t1: 78.0, zone: 'desa', sky: [0.78, 0.82], angle: 'medium jauh dua tokoh',
    label: { text: 'Minta ikannya dong', sub: 'buat bak air saya', icon: 'clock' },
    cam: [[-5.8, 6.0, 23.5], [-6.1, 5.8, 22.4]], look: [[-6.2, 2.6, 6.0], [-6.2, 2.6, 6.0]],
    galih: { p: [-8.4, 8.3], pose: 'santai' },
    hendra: { p: [-4.0, 9.2], pose: 'plead' }, warga: [] },
  { t0: 78.0, t1: 82.5, zone: 'desa', sky: [0.82, 0.86], angle: 'high angle toples',
    label: { text: 'Dua ikan masuk toples', sub: 'Kang Galih tertawa', icon: 'sun' },
    cam: [[-6.2, 10.5, 20.5], [-6.2, 9.8, 19.6]], look: [[-6.3, 1.9, 7.2], [-6.3, 1.9, 7.2]],
    galih: { p: [-8.2, 8.6], pose: 'giveFish' },
    hendra: { p: [-4.2, 9.2], pose: 'holdJarFish' }, warga: [] },
  { t0: 82.5, t1: 88.2, zone: 'desa', sky: [0.86, 0.92], angle: 'wide sore penutup',
    label: { text: 'Siap, Pak!', sub: 'jangan disemprot lagi ya', icon: 'sun' },
    cam: [[-4.6, 7.6, 26.8], [-4.9, 7.3, 25.6]], look: [[-5.2, 2.7, 5.6], [-5.3, 2.7, 5.6]],
    galih: { p: [-8.3, 8.4], pose: 'wave' },
    hendra: { p: [-3.9, 9.0], pose: 'holdJarFish' },
    warga: [{ p: [-11.8, 10.6], pose: 'santai' }] },
];
const END_CARD = { mode: 'tamat', seconds: 2.5,
  char: { ...GALIH, expr: 'happy', armR: [128, -118], armL: [-96, 96], legSpread: 56 } };

let WORDS = [], PHRASES = [], VO_END = 88.0;
async function loadWords() {
  for (const url of ['words.json', 'words.example.json']) {
    try { const r = await fetch(url); if (r.ok) { WORDS = await r.json(); break; } } catch {}
  }
  PHRASES = makePhrases(WORDS);
  if (WORDS.length) VO_END = Math.max(...WORDS.map((w) => w.e)) + 0.4;
  window.TOTAL = Math.ceil((VO_END + END_CARD.seconds) * FPS);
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
  let x = spec.p2 ? lerp(spec.p[0], spec.p2[0], k) : spec.p[0];
  let z = spec.p2 ? lerp(spec.p[1], spec.p2[1], k) : spec.p[1];
  [x, z] = avoidObstacles(x, z, OBSTACLES, 0.5);
  if (spec.p2) z = Math.min(z, 9.85); // jalan lewat celah pagar, tidak menembus pagar
  const tAct = f / FPS - (shot ? shot.t0 : 0);
  const bobY = spec.bobWalk ? Math.abs(Math.sin(tAct * 1.55 * Math.PI * 2)) * 0.05 : 0;
  placeOnGround(mesh, mesh.userData.shadow, x, z, spec.y ?? 0.22, mesh.userData.h, bobY);
  const opts = { ...base, blink: blink(f, seed), t: f / FPS,
                 ...(ACTION[spec.pose] || ACTION.santai)(tAct, spec) };
  if (spec.expr) opts.expr = spec.expr;
  mesh.userData.set(opts);
  mesh.userData.faceCam();
}
window.renderFrame = (f) => {
  const t = f / FPS;
  og.clearRect(0, 0, W, H);
  if (t >= VO_END) {
    endCard(og, W, H, { ...END_CARD, progress: (t - VO_END) * FPS / 24 });
    return true;
  }
  const shot = SHOTS.find((s) => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
  const k = ease((t - shot.t0) / Math.max(0.01, shot.t1 - shot.t0));
  world.visible = shot.zone === 'desa';
  cut.visible = shot.zone === 'cut';
  cmp.visible = shot.zone === 'cmp';
  for (const a of animated) a(f);
  for (const cl of clouds) cl.c.position.x = cl.x + ((t * cl.sp) % 26);
  camera.position.set(...shot.cam[0].map((v, i) => lerp(v, shot.cam[1][i], k)));
  camera.lookAt(...shot.look[0].map((v, i) => lerp(v, shot.look[1][i], k)));
  applySky(lerp(shot.sky[0], shot.sky[1], k));
  animateCritters(t);
  for (const fl of mozHendra) fl.m.visible = !!shot.moz;
  sprayMist.visible = !!shot.spray;
  if (shot.spray && hendra.visible !== false) {
    const hp = hendra.position;
    sprayMist.userData.update((i, r0, r1, r2) => {
      const tt = (t * 0.85 + r0) % 1;
      const dirx = Math.sin(t * 3.4) * 0.85;
      return [hp.x + 0.8 + dirx * tt * 4.6 + (r1 - 0.5) * tt * 3.4,
              hp.y + 3.15 - tt * 1.7 + (r2 - 0.5) * tt * 2.2,
              hp.z + 0.5 + tt * 2.4 + (r1 - 0.5) * tt * 2.6];
    });
  }
  if (shot.zone === 'cut') bubbles.userData.update((i, r0, r1, r2) => {
    const tt = (t * 0.16 * (0.7 + r2 * 0.7) + r0 * 7) % 1;
    return [(r1 - 0.5) * 11, 0.8 + tt * 7.4, 0.9 + r2 * 0.9];
  });
  placeChar(galih, GALIH, shot.galih, f, k, 1, shot);
  placeChar(hendra, HENDRA, shot.hendra, f, k, 3, shot);
  warga.forEach((w, i) => placeChar(w.mesh, w.base, (shot.warga || [])[i], f, k, 5 + i * 2, shot));
  updateFlyFish(t);
  sky.position.copy(camera.position);
  renderer.render(scene, camera);
  og.drawImage(glCanvas, 0, 0);
  if (shot.label) cornerLabel(og, W, H, { ...shot.label, progress: (t - shot.t0) * FPS / 12 });
  karaokeTimed(og, W, H, WORDS, t, PHRASES);
  return true;
};
loadWords().then(() => { window.ready = true; });
