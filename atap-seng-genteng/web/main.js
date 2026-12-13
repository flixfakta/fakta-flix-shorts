// Atap Seng vs Genteng Tanah — storytelling edukasi gaya referensi.
// Naskah 17 kalimat + VO bos (64,53 dtk). Tanpa kartu TAMAT (aturan bos
// 2026-12-13): berakhir di lelucon kandang ayam ditahan ~3,5 dtk, total 68 dtk.
// Aset utama Sculta 0.4.6 (assets-src/*.sculta): seng bergelombang, genteng
// tanah, termometer panas/adem, tangga, palu, kandang ayam atap seng.
// Checklist Pak Slamet: hook paradoks detik pertama, push-in emosi, pull-back
// tenang, pertanyaan jembatan "Kok bisa?!", satu mekanisme dua visual
// (cutaway atap + termometer 38 vs 33), penutup ditahan. Aksi-narasi wajib.
import * as THREE from './lib/three.module.js';
import { drawRefChar, charAction, cornerLabel, makePhrases, karaokeTimed, signCanvas } from './refstyle.js';
import { GLTFLoader } from './lib/GLTFLoader.js';
import { house, palm, leafyTree, banana, bush, mountain, cloudGroup, birds,
         groundSet, dirtRoad, fence, clothesline, powerPole, wire, warung,
         bucket, particles, skyAt, makeSky, mat, contactShadow, sunDisc, leakRoom,
         steamAt, placeChar as placeOnGround, avoidObstacles } from './village.js';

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

// ---------- aset Sculta ----------
const SCULTA_SLOTS = [];
function scultaSlot(file, x, y, z, parent, sx = 1, sy = 1, sz = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.set(sx, sy, sz);
  parent.add(g); SCULTA_SLOTS.push({ file, g }); return g;
}
async function loadSculta() {
  const loader = new GLTFLoader(); const cache = {};
  for (const slot of SCULTA_SLOTS) {
    if (!cache[slot.file]) cache[slot.file] = await loader.loadAsync('assets/' + slot.file);
    const obj = cache[slot.file].scene.clone(true);
    obj.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true; o.receiveShadow = true;
      // tint per-slot (mis. panel atap diredam agar menyatu cahaya adegan);
      // material di-clone agar slot lain dari GLB yang sama tidak ikut berubah
      if (slot.g.userData.tint && o.material && o.material.color) {
        o.material = o.material.clone();
        o.material.color.multiply(new THREE.Color(slot.g.userData.tint));
      }
    });
    slot.g.add(obj);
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
// Rumah Kang Galih: krem + genteng tanah oranye. Rumah Pak Hendra: biru muda
// + atap SENG abu mengkilap. Atap perisai bawaan house() TIDAK dipakai
// (bareRoof): panel Sculta dipasang sebagai atap pelana UTUH — lereng depan
// dan belakang bertemu di bubungan, segitiga dinding (gable) menutup sisi,
// lisplang + papan tepi (barge) menutup semua tepi panel, jadi atap menyatu
// dengan badan rumah, bukan panel persegi yang ditempel di lereng perisai.
// Geometri rumah skala 1,12 di z=-5: dinding x ±3,58, z -7,91..-2,09,
// puncak dinding y=4,26. Bubungan y=6,98, tepi bawah atap (eaves) y=4,34 di
// z=-1,45 (depan) dan z=-8,55 (belakang): overhang ~0,64 dari dinding.
function gableRoof(cx, file, wallColor, ridgeColor, fasciaColor, tint) {
  const ridgeY = 6.98, eaveY = 4.34, run = 3.55, cz = -5;
  const ang = Math.atan2(ridgeY - eaveY, run);
  const slope = Math.hypot(ridgeY - eaveY, run) + 0.18; // sedikit masuk bubungan/eaves
  const sx = 8.15 / 6, sz = slope / 4.6;                // panel GLB 6 x 4,6
  const cy = (ridgeY + eaveY) / 2;
  const front = scultaSlot(file, cx, cy, cz + run / 2, world, sx, 1, sz);
  front.rotation.x = ang; front.userData.tint = tint;
  const back = scultaSlot(file, cx, cy, cz - run / 2, world, sx, 1, sz);
  back.rotation.x = -ang; back.userData.tint = tint;
  // segitiga dinding samping (gable) warna dinding, menutup celah bawah atap
  const tri = new THREE.Shape();
  tri.moveTo(-2.95, 4.2); tri.lineTo(2.95, 4.2); tri.lineTo(0, ridgeY - 0.04); tri.closePath();
  const triGeo = new THREE.ShapeGeometry(tri);
  for (const s of [-1, 1]) {
    const gable = new THREE.Mesh(triGeo,
      new THREE.MeshLambertMaterial({ color: wallColor, side: THREE.DoubleSide }));
    gable.rotation.y = Math.PI / 2;
    gable.position.set(cx + s * 3.54, 0, cz);
    gable.castShadow = gable.receiveShadow = true; world.add(gable);
    // ventilasi bundar di gable
    const vent = cyl(0.3, 0.3, 0.1, mat('#fdf6e3'), cx + s * 3.58, 5.55, cz, world, 18);
    vent.rotation.z = Math.PI / 2;
    const ventIn = cyl(0.2, 0.2, 0.12, mat('#6b5636'), cx + s * 3.58, 5.55, cz, world, 18);
    ventIn.rotation.z = Math.PI / 2;
    // papan tepi miring (barge) mengikuti lereng, menutup tepi samping panel
    for (const f of [1, -1]) {
      const barge = box(0.15, 0.26, slope, mat(fasciaColor),
        cx + s * 4.08, cy - 0.05, cz + f * run / 2, world);
      barge.rotation.x = f * ang;
    }
  }
  // bubungan: silinder memanjang menutup pertemuan dua lereng
  const ridge = cyl(0.18, 0.18, 8.35, mat(ridgeColor), cx, ridgeY + 0.03, cz, world, 14);
  ridge.rotation.z = Math.PI / 2;
  // lisplang tepi bawah atap depan & belakang, menutup tepi panel di atas dinding
  box(8.25, 0.26, 0.15, mat(fasciaColor), cx, eaveY - 0.04, cz + run + 0.02, world);
  box(8.25, 0.26, 0.15, mat(fasciaColor), cx, eaveY - 0.04, cz - run - 0.02, world);
  return { front, back };
}
const rumahGalih = house({ seed: 101, wall: '#f8ead0', roof: '#d8542a', bareRoof: true });
rumahGalih.position.set(-8.2, 0, -5); rumahGalih.scale.setScalar(1.12); world.add(rumahGalih);
const rumahHendra = house({ seed: 202, wall: '#9fc6e8', roof: '#aebbc2', antenna: true, bareRoof: true });
rumahHendra.position.set(8.2, 0, -5); rumahHendra.scale.setScalar(1.12); world.add(rumahHendra);
gableRoof(-8.2, 'genteng-tanah.glb', '#f8ead0', '#a83c1a', '#fdf6e3', '#f2e2d8');
gableRoof(8.2, 'seng-bergelombang.glb', '#9fc6e8', '#7e8f99', '#eef3f6', '#b9c9d4');
// kilau matahari di seng (sprite kecil berkedip halus, deterministik)
const glint = sunDisc(1.6); glint.position.set(10.2, 5.95, -3.4); world.add(glint);
// matahari besar untuk adegan terik
const bigSun = sunDisc(9); bigSun.position.set(14, 26, -70); world.add(bigSun);

box(14.6, 0.22, 11.4, mat('#69a84c'), -8.2, 0.11, 3.8, world);
box(14.6, 0.22, 11.4, mat('#74b054'), 8.2, 0.11, 3.8, world);
for (const [x, z, r, sd] of [[-14.6, 0.2, 0.85, 81], [-15.4, 9.4, 0.8, 82], [15.2, 9.4, 0.8, 83], [-14.8, 9.8, 1.0, 84], [14.8, 0.4, 0.9, 85]]) {
  const b = bush(r, sd); b.position.set(x, r * 0.55, z); world.add(b);
}
const treeG = leafyTree(6.8, 47); treeG.position.set(-15.2, 0, -1.5); world.add(treeG);
const treeH = leafyTree(6.2, 48); treeH.position.set(15.6, 0, -2); world.add(treeH);
const fenceG = fence(14, 71); fenceG.position.set(-8.2, 0, 10.1); world.add(fenceG);
const fenceH = fence(14, 72); fenceH.position.set(8.2, 0, 10.1); world.add(fenceH);
fenceH.traverse((o) => {
  if (!o.isMesh || !o.material || !o.material.color) return;
  const c = o.material.color.getHex();
  if (c === 0x8a6a44) o.material = mat('#f2f5f7');
  else if (c === 0xa07a4e) o.material = mat('#b9d2e4');
});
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
const signGalih = sign(['RUMAH', 'KANG GALIH'], 2.7, 0.95, { bg: '#7a3a14' });
signGalih.position.set(-12.9, 1.35, 9.55); signGalih.rotation.y = 0.18; signGalih.scale.setScalar(0.8); world.add(signGalih);
// tumpukan lembaran seng sisa di halaman Hendra + tumpukan genteng di Galih
const sengStack = scultaSlot('seng-bergelombang.glb', 12.4, 0.42, 7.4, world, 0.62, 0.62, 0.62);
sengStack.rotation.set(0.12, 0.35, 0);
const gentengStack = scultaSlot('genteng-tanah.glb', -12.7, 0.5, 6.6, world, 0.55, 0.55, 0.55);
gentengStack.rotation.set(-0.25, -0.3, 0);
// tangga + palu Sculta: posisi diatur per adegan di renderFrame
const tangga = scultaSlot('tangga.glb', 5.6, 0.22, 0.6, world);
const palu = scultaSlot('palu.glb', 6.4, 0.22, 2.2, world, 0.9, 0.9, 0.9);
// kandang ayam atap seng: muncul penutup
const kandang = scultaSlot('kandang-ayam.glb', 3.3, 0.22, 8.4, world, 1.18, 1.18, 1.18);
kandang.rotation.y = 0.55; kandang.visible = false;
// uap panas di atas atap seng (adegan terik)
const heatSteam = particles(420, { color: '#fff1d6', size: 0.16, opacity: 0.5 }); world.add(heatSteam);
heatSteam.visible = false;

// ================= INTERIOR PANAS (x=90) vs ADEM (x=180) =================
function interior(ox, hot) {
  const g = new THREE.Group(); g.position.set(ox, 0, 0); scene.add(g);
  const room = leakRoom(13, 7.2, 10.5); g.add(room);
  if (room.userData.splashes) for (const s of room.userData.splashes) s.visible = false;
  // termometer Sculta di dinding belakang
  const th = scultaSlot(hot ? 'termometer-panas.glb' : 'termometer-adem.glb',
    3.35, 1.5, -4.95, g, 1.05, 1.05, 1.05); th.rotation.y = Math.PI;
  const sg = sign(hot ? ['38°C', 'panas seperti oven'] : ['33°C', 'adem tanpa kipas'],
    3.4, 1.15, { bg: hot ? '#8a2a1a' : '#14506e' });
  sg.position.set(-3.1, 5.6, -4.6); g.add(sg);
  if (hot) {
    const glow = new THREE.PointLight('#ff7a33', 90, 40, 1.5);
    glow.position.set(0, 5.6, 1.5); g.add(glow);
    const steam = particles(380, { color: '#ffd9b0', size: 0.15, opacity: 0.55 }); g.add(steam);
    g.userData.steam = steam;
  } else {
    const breeze = particles(240, { color: '#cfeeff', size: 0.12, opacity: 0.6 }); g.add(breeze);
    g.userData.breeze = breeze;
  }
  return g;
}
const roomHot = interior(90, true);
const roomCool = interior(180, false);

// ================= CUTAWAY ATAP (x=270): seng vs genteng+celah udara =================
const cut = new THREE.Group(); cut.position.set(270, 0, 0); scene.add(cut);
const heatArrows = { zinc: [], clay: [] };
function heatArrow(color) {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.15, 10), m);
  shaft.position.y = 0.85; g.add(shaft);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.72, 12), m);
  head.rotation.x = Math.PI; head.position.y = 0.05; g.add(head);
  return g;
}
{
  box(26, 0.3, 14, mat('#8a9a6a'), 0, -0.15, 1, cut);
  // dua ruang potongan: dinding + plafon di bawah panel atap miring
  for (const [cx, file, label, bg] of [
    [-5.2, 'seng-bergelombang.glb', ['ATAP SENG', 'panas tembus cepat'], '#5a6a72'],
    [5.2, 'genteng-tanah.glb', ['GENTENG TANAH', 'panas tertahan'], '#8a3a14']]) {
    box(8.6, 4.6, 0.35, mat('#e8dcc2'), cx, 2.3, -2.6, cut);          // dinding belakang
    box(0.35, 4.6, 5.4, mat('#dccdb0'), cx - 4.3, 2.3, 0, cut);
    box(0.35, 4.6, 5.4, mat('#dccdb0'), cx + 4.3, 2.3, 0, cut);
    box(8.6, 0.3, 5.6, mat('#f3ead6'), cx, 4.62, 0, cut);             // plafon
    const panel = scultaSlot(file, cx, 6.35, -0.1, cut, 1.28, 1.1, 1.12);
    panel.rotation.x = 0.62;
    const sg = sign(label, 4.6, 1.4, { bg }); sg.position.set(cx, 10.3, 0.6); cut.add(sg);
  }
  // celah udara di bawah genteng: lapisan biru transparan berlabel
  const gap = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.85, 4.6),
    new THREE.MeshPhongMaterial({ color: '#7fd4f2', transparent: true, opacity: 0.42,
      shininess: 160, depthWrite: false }));
  gap.position.set(5.2, 5.25, 0); gap.rotation.x = -0.1; cut.add(gap);
  const gapSign = sign(['CELAH UDARA'], 3.2, 0.85, { bg: '#14506e' });
  gapSign.position.set(5.2, 3.1, 3.1); gapSign.scale.setScalar(0.85); cut.add(gapSign);
  // panah panas matahari dari atas
  for (let i = 0; i < 5; i++) {
    const a = heatArrow('#ff5a26'); a.position.set(-8.4 + i * 1.6, 9, 0.4); cut.add(a);
    heatArrows.zinc.push({ a, x: -8.4 + i * 1.6, ph: i * 0.19 });
    const b = heatArrow('#ff8a3c'); b.position.set(2.0 + i * 1.6, 9, 0.4); cut.add(b);
    heatArrows.clay.push({ a: b, x: 2.0 + i * 1.6, ph: i * 0.19 });
  }
  const sunC = sunDisc(5.5); sunC.position.set(0, 15.5, -26); cut.add(sunC);
}

// ================= TERMOMETER BESAR (x=360) =================
const termo = new THREE.Group(); termo.position.set(360, 0, 0); scene.add(termo);
{
  box(24, 0.3, 13, mat('#8a9a6a'), 0, -0.15, 1, termo);
  const tHot = scultaSlot('termometer-panas.glb', -4.6, 0.4, 0, termo, 1.7, 1.7, 1.7); tHot.rotation.y = Math.PI;
  const tCool = scultaSlot('termometer-adem.glb', 4.6, 0.4, 0, termo, 1.7, 1.7, 1.7); tCool.rotation.y = Math.PI;
  const s1 = sign(['RUMAH SENG', '38°C'], 4.4, 1.45, { bg: '#8a2a1a' });
  s1.position.set(-4.6, 9.6, 0.5); termo.add(s1);
  const s2 = sign(['RUMAH GENTENG', '33°C'], 4.4, 1.45, { bg: '#14506e' });
  s2.position.set(4.6, 9.6, 0.5); termo.add(s2);
  const s3 = sign(['SELISIH 5°C!'], 4.6, 1.15, { bg: '#7a3a14' });
  s3.position.set(0, 12.3, 0.5); termo.add(s3);
  const sunT = sunDisc(6); sunT.position.set(0, 16, -28); termo.add(sunT);
  for (const [x, sd] of [[-9.5, 95], [9.5, 96], [0, 97]]) {
    const b = bush(1.0, sd); b.position.set(x, 0.6, 2.6); termo.add(b);
  }
}

// ================= KARAKTER =================
const GALIH = { shirt: '#ffffff', stripes: false, pants: '#1d2a52', headband: true };
const HENDRA = { shirt: '#f2c21b', pants: '#3a3a44' };
const galih = makeChar(3.95); scene.add(galih); scene.add(galih.userData.shadow);
const hendra = makeChar(3.9); scene.add(hendra); scene.add(hendra.userData.shadow);
const warga = [
  { mesh: makeChar(3.7), base: { shirt: '#2a9d8f', pants: '#264653' } },
  { mesh: makeChar(3.65), base: { shirt: '#e76f51', pants: '#5a3a2a' } },
  { mesh: makeChar(3.75), base: { shirt: '#7b6fd0', pants: '#2a2a4a' } },
];
for (const w of warga) { scene.add(w.mesh); scene.add(w.mesh.userData.shadow); }
// AKSI-NARASI: tiap aksi di kalimat divisualkan sinkron timing VO.
const osc = (t, f, ph = 0) => Math.sin((t * f + ph) * Math.PI * 2);
const ACTION = {
  laugh: (t) => charAction('laugh', t),
  ask: (t) => charAction('confused', t),
  santai: (t) => charAction('idle', t, { expr: 'smile' }),
  talk: (t) => charAction('talk', t),
  point: (t, spec) => charAction('point', t, { dir: spec.dir ?? 1 }),
  pointRoof: (t, spec) => ({ ...charAction('wave', t, { dir: spec.dir ?? 1 }), expr: 'happy' }),
  shout: (t, spec) => charAction('shout', t, { dir: spec.dir ?? 1 }),
  hammer: (t) => { // memalu seng di tangga: lengan kanan naik-turun cepat
    const sw = osc(t, 1.9);
    return { ...charAction('talk', t, { expr: 'happy' }), lean: 0.1 + sw * 0.03,
      armR: [128 + sw * 46, -96 + sw * 62], elbowR: 26 + sw * 20,
      armL: [-70, 60], elbowL: -40, headTilt: 0.08, bob: 10 + Math.abs(sw) * 12 };
  },
  fan: (t) => { // kepanasan: kipas-kipas tangan ke muka + keringat
    const sw = osc(t, 3.6), sw2 = osc(t, 3.6, 0.5);
    return { ...charAction('idle', t, { expr: 'panic' }), symbol: 'sweat',
      lean: osc(t, 0.8) * 0.05, bob: 14 + Math.abs(sw) * 10,
      armR: [86 + sw * 30, -58 + sw2 * 34], elbowR: 58,
      armL: [-86 - sw2 * 30, -58 + sw * 34], elbowL: -58, headTilt: osc(t, 1.8) * 0.07 };
  },
  peer: (t, spec) => charAction('peek', t, { dir: spec.dir ?? -1 }),
  walk: (t, spec) => charAction('walk', t, { dir: spec.dir ?? -1 }),
  carry: (t, spec) => ({ ...charAction('walk', t, { dir: spec.dir ?? -1 }),
    armR: [96, -30], elbowR: 34 }), // tangan kanan memegang palu/tangga
  plead: (t) => charAction('holdJar', t, { expr: 'sad', prop: null }),
  wave: (t) => charAction('laugh', t),
};
const OBSTACLES = [
  { minX: -13.4, maxX: -3.0, minZ: -9.6, maxZ: -1.6 },
  { minX: 3.0, maxX: 13.4, minZ: -9.6, maxZ: -1.6 },
];

// ================= ADEGAN (timing kalimat VO) =================
const SHOTS = [
  { t0: 0, t1: 5.29, zone: 'desa', sky: [0.06, 0.1], angle: 'wide dua atap push-in paradoks',
    label: { text: 'Gang Melati', sub: 'atap baru Pak Hendra', icon: 'pin' },
    cam: [[0, 9.2, 40], [0.8, 8.0, 34.5]], look: [[0.2, 4.0, 0], [0.8, 4.1, 0]],
    galih: { p: [-4.6, 8.6], pose: 'ask' },
    hendra: { p: [5.4, 7.6], pose: 'pointRoof', dir: 1 }, warga: [] },
  { t0: 5.29, t1: 8.58, zone: 'desa', sky: [0.1, 0.14], angle: 'medium jauh Hendra memalu di tangga',
    label: { text: 'Atap seng baru', sub: 'mengkilap kena matahari', icon: 'sun' },
    cam: [[13.6, 7.6, 23.5], [12.4, 7.0, 20.5]], look: [[7.8, 4.2, 0.6], [7.8, 4.3, 0.6]],
    galih: null,
    hendra: { p: [5.6, 1.55], y: 2.35, pose: 'hammer' }, warga: [] },
  { t0: 8.58, t1: 13.04, zone: 'desa', sky: [0.14, 0.18], angle: 'low angle Hendra bangga',
    label: { text: 'Murah, ringan!', sub: 'tidak akan bocor', icon: 'sun' },
    cam: [[1.8, 2.2, 23.5], [3.6, 3.0, 19.5]], look: [[7.4, 4.0, 2], [7.4, 4.1, 2]],
    galih: { p: [-5.8, 8.2], pose: 'santai' },
    hendra: { p: [6.2, 6.8], pose: 'shout', dir: 1 }, warga: [] },
  { t0: 13.04, t1: 17.03, zone: 'desa', sky: [0.18, 0.22], angle: 'wide halaman Galih genteng tua',
    label: { text: 'Halaman Kang Galih', sub: 'genteng tanah liat tua', icon: 'pin' },
    cam: [[-13.8, 7.4, 24.5], [-12.6, 7.0, 22.5]], look: [[-7.8, 3.6, 0.6], [-7.8, 3.7, 0.6]],
    galih: { p: [-6.8, 7.4], pose: 'pointRoof', dir: -1 },
    hendra: { p: [3.4, 8.8], pose: 'ask' },
    warga: [{ p: [-11.4, 9.8], pose: 'ask' }] },
  { t0: 17.03, t1: 20.34, zone: 'desa', sky: [0.22, 0.3], angle: 'medium-wide warga pull-back',
    label: { text: 'Ditanya warga', sub: 'Kang Galih santai', icon: 'clock' },
    cam: [[-7.4, 5.8, 21.5], [-7.8, 6.3, 24.5]], look: [[-6.6, 2.6, 5.6], [-6.6, 2.6, 5.6]],
    galih: { p: [-8.6, 8.2], pose: 'santai' }, hendra: null,
    warga: [{ p: [-4.8, 9.6], pose: 'ask' }, { p: [-11.8, 10.2], pose: 'ask' }] },
  { t0: 20.34, t1: 22.83, zone: 'desa', sky: [0.3, 0.42], angle: 'over-shoulder jembatan',
    label: { text: 'Tunggu musim kemarau, Pak', sub: 'kata Kang Galih', icon: 'clock' },
    cam: [[2.6, 5.6, 20.5], [2.0, 5.4, 19.2]], look: [[-5.2, 2.7, 6.0], [-5.4, 2.7, 6.0]],
    galih: { p: [-7.0, 8.0], pose: 'point', dir: 1 },
    hendra: { p: [0.8, 10.8], pose: 'ask' }, warga: [] },
  { t0: 22.83, t1: 26.69, zone: 'desa', sky: [0.1, 0.06], heat: true, angle: 'wide matahari terik dua atap',
    label: { text: 'Seminggu kemudian', sub: 'matahari terik sejak pagi', icon: 'sun' },
    cam: [[0, 11.0, 41], [0.6, 9.8, 36]], look: [[0.2, 4.4, -1], [0.6, 4.5, -1]],
    galih: { p: [-5.4, 8.4], pose: 'santai' },
    hendra: { p: [5.6, 8.2], pose: 'fan' }, warga: [] },
  { t0: 26.69, t1: 30.61, zone: 'hot', sky: [0.12, 0.12], angle: 'interior oven push-in',
    label: { text: 'Rumah Pak Hendra', sub: 'panas seperti oven', icon: 'sun' },
    cam: [[90, 5.2, 17.5], [90.6, 4.8, 14.8]], look: [[90, 3.0, -1], [90.2, 3.0, -1]],
    galih: null,
    hendra: { p: [88.6, 1.2], y: 0, pose: 'fan' }, warga: [] },
  { t0: 30.61, t1: 34.49, zone: 'cool', sky: [0.12, 0.14], angle: 'interior adem pull-back',
    label: { text: 'Rumah Kang Galih', sub: 'adem tanpa kipas angin', icon: 'pin' },
    cam: [[180, 5.0, 15.5], [179.4, 5.4, 18.0]], look: [[180, 3.0, -1], [180, 3.0, -1]],
    galih: { p: [178.8, 1.0], y: 0, pose: 'talk' }, hendra: null, warga: [] },
  { t0: 34.49, t1: 38.05, zone: 'desa', sky: [0.16, 0.14], angle: 'over-shoulder mengintip jendela push-in',
    label: { text: 'Kok bisa?!', sub: 'Pak Hendra mengintip', icon: 'pin' },
    cam: [[-1.6, 6.4, 20.5], [-3.4, 5.6, 16.2]], look: [[-7.2, 2.8, 2.2], [-7.4, 2.8, 2.2]],
    galih: { p: [-10.6, 6.4], pose: 'santai' },
    hendra: { p: [-4.4, 7.8], pose: 'peer', dir: -1 }, warga: [] },
  { t0: 38.05, t1: 41.60, zone: 'cut', sky: [0.1, 0.09], angle: 'cutaway genteng',
    label: { text: 'Genteng tanah', sub: 'lambat menghantar panas', icon: 'pin' },
    cam: [[275.2, 6.4, 22.5], [275.2, 6.1, 20.5]], look: [[275.2, 5.2, 0], [275.2, 5.2, 0]],
    galih: null, hendra: null, warga: [] },
  { t0: 41.60, t1: 46.09, zone: 'cut', sky: [0.09, 0.08], angle: 'cutaway seng panah cepat',
    label: { text: 'Atap seng logam', sub: 'panas tembus sangat cepat', icon: 'sun' },
    cam: [[264.8, 6.4, 22.5], [264.8, 6.1, 20.5]], look: [[264.8, 5.2, 0], [264.8, 5.2, 0]],
    galih: null, hendra: null, warga: [] },
  { t0: 46.09, t1: 51.23, zone: 'cut', sky: [0.08, 0.1], angle: 'cutaway genteng + celah udara',
    label: { text: 'Celah udara', sub: 'ikut menghalangi panas', icon: 'pin' },
    cam: [[273.4, 5.6, 21.5], [275.6, 5.9, 19.8]], look: [[275.2, 5.0, 0], [275.2, 5.1, 0]],
    galih: null, hendra: null, warga: [] },
  { t0: 51.23, t1: 54.75, zone: 'termo', sky: [0.1, 0.12], angle: 'termometer 38 vs 33',
    label: { text: 'Selisih lima derajat', sub: 'di dalam rumah', icon: 'sun' },
    cam: [[360, 7.0, 31.5], [360, 6.7, 29.0]], look: [[360, 5.6, 0], [360, 5.6, 0]],
    galih: { p: [366.0, 3.2], y: 0, pose: 'point', dir: -1 },
    hendra: { p: [354.0, 3.2], y: 0, pose: 'fan' }, warga: [] },
  { t0: 54.75, t1: 57.87, zone: 'desa', sky: [0.62, 0.7], angle: 'wide sore Hendra datang bawa tangga',
    label: { text: 'Sorenya', sub: 'bawa tangga dan palu', icon: 'clock' },
    cam: [[0.2, 7.2, 26.5], [-0.4, 6.9, 25.0]], look: [[-0.6, 2.7, 5.4], [-1.0, 2.7, 5.4]],
    galih: { p: [-8.0, 8.4], pose: 'santai' },
    hendra: { p: [4.6, 10.6], p2: [-0.6, 9.6], pose: 'carry', dir: -1, bobWalk: true }, warga: [] },
  { t0: 57.87, t1: 60.63, zone: 'desa', sky: [0.7, 0.76], angle: 'medium jauh minta diajari pull-back',
    label: { text: 'Ajari saya pasang genteng', sub: 'kata Pak Hendra', icon: 'clock' },
    cam: [[-3.4, 6.0, 24.5], [-3.6, 6.4, 27.0]], look: [[-3.6, 2.6, 6.4], [-3.7, 2.6, 6.4]],
    galih: { p: [-6.6, 8.6], pose: 'santai' },
    hendra: { p: [-0.4, 9.4], pose: 'plead' }, warga: [] },
  { t0: 60.63, t1: 68.0, zone: 'desa', sky: [0.74, 0.82], angle: 'wide sore penutup kandang ayam ditahan',
    label: { text: 'Siap, Pak!', sub: 'sengnya buat atap kandang ayam', icon: 'sun' },
    cam: [[0.2, 7.0, 28.5], [0.0, 7.9, 34.0]], look: [[-0.2, 2.7, 6.2], [-0.3, 2.8, 6.0]],
    galih: { p: [-4.1, 9.0], pose: 'wave' },
    hendra: { p: [-0.7, 9.2], pose: 'laugh' }, warga: [] },
];
// TANPA KARTU TAMAT: total 68,0 dtk = VO 64,53 + tahan penutup ~3,5 dtk.
const TOTAL_SECONDS = 68.0;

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
  let x = spec.p2 ? lerp(spec.p[0], spec.p2[0], k) : spec.p[0];
  let z = spec.p2 ? lerp(spec.p[1], spec.p2[1], k) : spec.p[1];
  if (shot.zone === 'desa' && spec.y === undefined) [x, z] = avoidObstacles(x, z, OBSTACLES, 0.5);
  if (spec.p2) z = Math.min(z, 9.85);
  const tAct = f / FPS - shot.t0;
  const bobY = spec.bobWalk ? Math.abs(Math.sin(tAct * 1.55 * Math.PI * 2)) * 0.05 : 0;
  placeOnGround(mesh, mesh.userData.shadow, x, z, spec.y ?? 0.22, mesh.userData.h, bobY);
  if ((spec.y ?? 0) > 0.5) mesh.userData.shadow.visible = false; // di tangga
  const opts = { ...base, blink: blink(f, seed), t: f / FPS,
                 ...(ACTION[spec.pose] || ACTION.santai)(tAct, spec) };
  if (spec.expr) opts.expr = spec.expr;
  mesh.userData.set(opts);
  mesh.userData.faceCam();
}
// tangga + palu mengikuti narasi: memalu (adegan 2), dibawa (15), bersandar (16-17)
function updateProps(t, k, shot) {
  if (t < 13.04) { // bersandar di rumah Hendra; Hendra memalu di atasnya adegan 2
    tangga.position.set(5.6, 0.22, 0.9); tangga.rotation.set(-0.32, 0.12, 0); tangga.scale.setScalar(1);
  } else if (t >= 54.75 && t < 57.87) { // dibawa berjalan miring di bahu
    const hx = lerp(4.6, -0.6, ease((t - 54.75) / 3.12));
    tangga.position.set(hx + 0.9, 1.5, 10.3); tangga.rotation.set(0, 0.2, 1.25); tangga.scale.setScalar(0.82);
  } else if (t >= 57.87) { // bersandar dekat Galih
    tangga.position.set(-4.3, 0.22, 7.6); tangga.rotation.set(-0.3, -0.15, 0); tangga.scale.setScalar(1);
  } else { tangga.position.set(5.6, 0.22, 0.9); tangga.rotation.set(-0.32, 0.12, 0); }
  if (t >= 5.29 && t < 8.58) { // palu di tangan Hendra, berayun memalu
    const sw = Math.sin((t - 5.29) * 1.9 * Math.PI * 2);
    palu.position.set(6.55, 5.1 + sw * 0.35, 1.9);
    palu.rotation.set(0, 0, -0.7 + sw * 0.55);
  } else if (t >= 54.75 && t < 57.87) {
    const hx = lerp(4.6, -0.6, ease((t - 54.75) / 3.12));
    palu.position.set(hx - 0.75, 2.5, 10.2); palu.rotation.set(0, 0, 0.5);
  } else if (t >= 57.87) {
    palu.position.set(-2.9, 0.22, 8.9); palu.rotation.set(1.35, 0, 0.4);
  } else {
    palu.position.set(6.4, 0.22, 2.4); palu.rotation.set(1.35, 0, 0.3);
  }
  kandang.visible = t >= 60.63;
  if (kandang.visible) kandang.rotation.y = 0.55 + Math.sin(t * 2.2) * 0.008; // ayam bergerak halus
}
window.renderFrame = (f) => {
  const t = f / FPS;
  og.clearRect(0, 0, W, H);
  const shot = SHOTS.find((s) => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
  const k = ease((t - shot.t0) / Math.max(0.01, shot.t1 - shot.t0));
  world.visible = shot.zone === 'desa';
  roomHot.visible = shot.zone === 'hot';
  roomCool.visible = shot.zone === 'cool';
  cut.visible = shot.zone === 'cut';
  termo.visible = shot.zone === 'termo';
  for (const a of animated) a(f);
  for (const cl of clouds) cl.c.position.x = cl.x + ((t * cl.sp) % 26);
  camera.position.set(...shot.cam[0].map((v, i) => lerp(v, shot.cam[1][i], k)));
  camera.lookAt(...shot.look[0].map((v, i) => lerp(v, shot.look[1][i], k)));
  applySky(lerp(shot.sky[0], shot.sky[1], k));
  // kilau seng + matahari terik + uap panas
  glint.material.opacity = 0.55 + Math.sin(t * 5.2) * 0.3;
  bigSun.material.opacity = shot.heat ? 1 : 0.75;
  heatSteam.visible = !!shot.heat;
  if (shot.heat) heatSteam.userData.update(steamAt(f, 8.2, 7.4, -2.6, 6.5));
  if (shot.zone === 'hot' && roomHot.userData.steam)
    roomHot.userData.steam.userData.update(steamAt(f, 0, 4.6, 0.5, 7));
  if (shot.zone === 'cool' && roomCool.userData.breeze)
    roomCool.userData.breeze.userData.update((i, r0, r1, r2) => {
      const tt = (t * 0.22 + r0) % 1;
      return [-5.5 + tt * 11, 2.2 + r1 * 3.4 + Math.sin(tt * 9 + r2 * 6) * 0.3, 0.5 + (r2 - 0.5) * 3];
    });
  // panah panas cutaway: seng tembus cepat ke plafon; genteng melambat & memudar di celah udara
  if (shot.zone === 'cut') {
    for (const { a, x, ph } of heatArrows.zinc) {
      const cyc = (t * 0.85 + ph) % 1;
      a.position.set(x, lerp(10.6, 4.9, cyc), 0.4);
      a.scale.setScalar(0.9 + cyc * 0.35);
      a.visible = true;
    }
    for (const { a, x, ph } of heatArrows.clay) {
      const cyc = (t * 0.34 + ph) % 1;
      const y = cyc < 0.62 ? lerp(10.6, 7.3, cyc / 0.62) : lerp(7.3, 6.15, (cyc - 0.62) / 0.38);
      a.position.set(x, y, 0.4);
      const s = cyc < 0.62 ? 0.9 : lerp(0.9, 0.35, (cyc - 0.62) / 0.38);
      a.scale.setScalar(s);
      a.visible = cyc < 0.97;
    }
  }
  placeChar(galih, GALIH, shot.galih, f, k, 1, shot);
  placeChar(hendra, HENDRA, shot.hendra, f, k, 3, shot);
  warga.forEach((w, i) => placeChar(w.mesh, w.base, (shot.warga || [])[i], f, k, 5 + i * 2, shot));
  updateProps(t, k, shot);
  sky.position.copy(camera.position);
  renderer.render(scene, camera);
  og.drawImage(glCanvas, 0, 0);
  if (shot.label) cornerLabel(og, W, H, { ...shot.label, progress: (t - shot.t0) * FPS / 12 });
  karaokeTimed(og, W, H, WORDS, t, PHRASES);
  return true;
};
Promise.all([loadWords(), loadSculta()]).then(() => { window.ready = true; })
  .catch((e) => { window.err = String(e); console.log('ERR load', e); });
