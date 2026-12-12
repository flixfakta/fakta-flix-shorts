// Biopori Kang Galih — storytelling edukasi gaya referensi v2.
// Naskah + VO dari bos (65,82 dtk); storyboard mengikuti naskah persis.
// Semua animasi fungsi frame (deterministik, aman render shard).
import * as THREE from './lib/three.module.js';
import { drawRefChar, cornerLabel, endCard, makePhrases, karaokeTimed, signCanvas } from './refstyle.js';
import { house, palm, leafyTree, banana, bush, mountain, cloudGroup, birds,
         groundSet, dirtRoad, fence, clothesline, powerPole, wire, warung,
         bucket, particles, rainAt, skyAt, makeSky, concreteBlock, mat,
         concreteTex } from './village.js';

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
scene.fog = new THREE.Fog('#d8ecf4', 85, 380);
const camera = new THREE.PerspectiveCamera(46, W / H, 0.1, 1200);
const sky = makeSky(); scene.add(sky);
const hemi = new THREE.HemisphereLight('#eaf6ff', '#7d9b5a', 1.12); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff3d6', 2.9);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, far: 200 });
sun.shadow.bias = -0.0006;
scene.add(sun); scene.add(sun.target);
const fill = new THREE.DirectionalLight('#ffe8c8', 0.5); fill.position.set(6, 10, 40); scene.add(fill);

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => { t = clamp01(t); return t * t * (3 - 2 * t); };
const blink = (f, seed = 1) => ((f + seed * 29) % (83 + seed * 17)) < 3 ? 1 : 0;
let seedN = 7; const rnd = () => { seedN = (seedN * 16807) % 2147483647; return seedN / 2147483647; };

function makeChar(h = 3.8) {
  const c = document.createElement('canvas'); c.width = 600; c.height = 1000;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(h * 0.6, h),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.03, side: THREE.DoubleSide }));
  mesh.geometry.translate(0, h / 2, 0);
  mesh.castShadow = true;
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

// ================= DUNIA DESA =================
const world = new THREE.Group(); scene.add(world);
const clouds = [], animated = [];
{
  world.add(groundSet());
  const road = dirtRoad(150, 5.6); road.position.set(0, 0.015, 14.2); world.add(road);
  const mtn = mountain(230, 38); mtn.position.set(-6, 0, -105); world.add(mtn);
  // latar desa padat
  const bg = [
    [-24, -40, 0.2, 1.1, 11], [-10, -44, -0.08, 1.18, 12], [5, -42, 0.12, 1.12, 13],
    [20, -38, -0.22, 1.05, 14], [-20, -27, 0.28, 1.02, 21], [19, -26, -0.3, 0.98, 24],
    [-28, -15, 0.66, 1.0, 31], [28, -14, -0.64, 1.0, 32], [0, -30, 0.02, 1.05, 25],
  ];
  for (const [x, z, r, s, sd] of bg) {
    const hse = house({ seed: sd, toren: sd % 3 === 0, antenna: sd % 4 === 1 });
    hse.position.set(x, 0, z); hse.rotation.y = r; hse.scale.setScalar(s); world.add(hse);
  }
  const wr = warung(); wr.position.set(17.5, 0, -7.5); wr.rotation.y = -0.55; world.add(wr);
  for (const [x, z, h, sd] of [[-13, -22, 7.5, 41], [12, -23, 8, 42], [-24, -21, 7, 43], [25, -20, 7.6, 44], [0, -24, 7.2, 45]]) {
    const t = leafyTree(h, sd); t.position.set(x, 0, z); world.add(t);
  }
  for (const [x, z, h, lean, sd] of [[-15, -17, 9.5, 0.15, 51], [15.5, -18, 10.5, -0.17, 52], [24, -8, 8.5, 0.2, 53], [-25, -9, 9, -0.14, 54]]) {
    const p = palm(h, lean, sd); p.position.set(x, 0, z); world.add(p);
  }
  for (const [x, z, sd] of [[-21, -11, 61], [22.5, -11.5, 62]]) {
    const b = banana(4.6, sd); b.position.set(x, 0, z); world.add(b);
  }
  const pole1 = powerPole(9.2); pole1.position.set(16.5, 0, 7.5); world.add(pole1);
  const pole2 = powerPole(9.2); pole2.position.set(-16.5, 0, 8.5); world.add(pole2);
  world.add(wire(new THREE.Vector3(-16.5, 8.7, 8.5), new THREE.Vector3(16.5, 8.7, 7.5), 1.15));
  world.add(wire(new THREE.Vector3(-16.5, 7.9, 8.5), new THREE.Vector3(16.5, 7.9, 7.5), 1.35));
  const jemur = clothesline(7.5); jemur.position.set(-13.5, 0, 2.5); jemur.rotation.y = 0.5; world.add(jemur);
  animated.push((f) => jemur.userData.update(f));
  for (const [x, y, z, s, sd] of [[-44, 39, -108, 2.3, 91], [8, 44, -122, 2.8, 92], [50, 37, -100, 2.0, 93], [-14, 34, -88, 1.6, 94]]) {
    const c = cloudGroup(s, sd); c.position.set(x, y, z); world.add(c);
    clouds.push({ c, x, sp: 0.14 + sd % 5 * 0.035 });
  }
  const flock = birds(8, 96); flock.position.set(-10, 23, -52); world.add(flock);
  animated.push((f) => flock.userData.update(f));
}

// Dua rumah utama: Kang Galih kiri, Pak Hendra kanan
const rumahGalih = house({ seed: 101, wall: '#f8ead0', roof: '#d8542a', toren: true });
rumahGalih.position.set(-7.6, 0, -4.5); rumahGalih.scale.setScalar(1.12); world.add(rumahGalih);
const rumahHendra = house({ seed: 202, wall: '#f3dfae', roof: '#c94a24', antenna: true });
rumahHendra.position.set(7.6, 0, -4.5); rumahHendra.scale.setScalar(1.12); world.add(rumahHendra);

// Halaman beton Pak Hendra (mulus mengkilap)
const concTex = concreteTex();
const yardHendra = box(13.4, 0.34, 10.6, new THREE.MeshPhongMaterial({
  map: concTex, shininess: 90, specular: '#cfd8dc' }), 7.6, 0.17, 3.6, world);
box(13.7, 0.2, 10.9, mat('#a89a80'), 7.6, 0.05, 3.6, world);
// garis nat beton
for (let i = 0; i < 4; i++) box(0.07, 0.36, 10.6, mat('#9aa0a2'), 2.6 + i * 3.35, 0.18, 3.6, world);
for (let i = 0; i < 3; i++) box(13.4, 0.36, 0.07, mat('#9aa0a2'), 7.6, 0.18, 0.4 + i * 3.3, world);
// tumpukan karung semen + ember di sudut halaman Hendra
for (const [x, y, z, r] of [[13.2, 0.55, 0.2, 0.2], [13.3, 1.05, 0.25, -0.15], [12.3, 0.55, 0.5, 0.5]]) {
  const s = box(1.5, 0.5, 0.95, mat('#cfc4a8'), x, y, z, world); s.rotation.y = r;
}
const bk1 = bucket('#37474f', 0.46, 0.68); bk1.position.set(12.6, 0.34, 6.8); world.add(bk1);

// Halaman tanah Kang Galih (rumput + petak tanah + biopori)
const yardGalih = box(13.4, 0.22, 10.6, mat('#69a84c'), -7.6, 0.11, 3.6, world);
box(11.6, 0.26, 8.6, mat('#7a5a38'), -7.6, 0.13, 3.9, world); // petak tanah
function bioporiPipe(x, z, withLeaves = true) {
  // Lubang biopori RATA tanah (permukaan petak tanah y=0.26): TIDAK ADA
  // badan/bibir pipa putih di atas tanah sama sekali — pipa hanya ada di
  // cutaway bawah tanah. Yang terlihat: cincin tanah gelap, lubang gelap
  // rata tanah, dan daun sedikit menyembul di mulut lubang.
  const g = new THREE.Group(); g.position.set(x, 0.26, z);
  const soilRing = new THREE.Mesh(new THREE.CircleGeometry(0.56, 20), mat('#5d4226'));
  soilRing.rotation.x = -Math.PI / 2; soilRing.position.y = 0.006;
  soilRing.receiveShadow = true; g.add(soilRing);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.36, 20), mat('#241708'));
  hole.rotation.x = -Math.PI / 2; hole.position.y = 0.012; g.add(hole);
  if (withLeaves) for (let i = 0; i < 7; i++) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6),
      mat(['#c98a2d', '#e0a83c', '#8a9a3c', '#b57724'][i % 4]));
    leaf.scale.y = 0.35;
    leaf.position.set((rnd() - 0.5) * 0.4, 0.02 + rnd() * 0.03, (rnd() - 0.5) * 0.4);
    leaf.castShadow = true; g.add(leaf);
  }
  world.add(g); return g;
}
const pipePos = [[-11.5, 1.2], [-8.6, 0.6], [-5.6, 1.4], [-11.8, 4.6], [-8.8, 5.4], [-5.4, 4.8], [-10.2, 7.6], [-6.8, 7.9]];
for (const [x, z] of pipePos) bioporiPipe(x, z);
// lubang baru dibor: cincin tanah galian tipis rata tanah + lubang gelap
const digRing = new THREE.Mesh(new THREE.CircleGeometry(0.58, 18), mat('#5d4226'));
digRing.rotation.x = -Math.PI / 2; digRing.position.set(-4.2, 0.266, 6.6);
digRing.receiveShadow = true; world.add(digRing);
const holeNew = new THREE.Mesh(new THREE.CircleGeometry(0.34, 18), mat('#241708'));
holeNew.rotation.x = -Math.PI / 2; holeNew.position.set(-4.2, 0.272, 6.6); world.add(holeNew);
// tumpukan daun kering + tanaman halaman Galih
for (const [x, z, s] of [[-12.6, 7.8, 1.15], [-3.4, 2.2, 0.85], [-12.9, 3.1, 0.7]]) {
  const pile = new THREE.Mesh(new THREE.ConeGeometry(1.05 * s, 0.85 * s, 12), mat('#c98a2d'));
  pile.position.set(x, 0.26 + 0.4 * s, z); pile.castShadow = pile.receiveShadow = true; world.add(pile);
  const pile2 = new THREE.Mesh(new THREE.ConeGeometry(0.7 * s, 0.6 * s, 10), mat('#e0a83c'));
  pile2.position.set(x + 0.5 * s, 0.26 + 0.28 * s, z + 0.3); pile2.castShadow = true; world.add(pile2);
}
for (const [x, z, r, sd] of [[-13.4, 0.2, 0.85, 81], [-14.6, 8.8, 0.8, 82], [13.8, 8.8, 0.8, 83], [-13.6, 9.2, 1.0, 84]]) {
  const b = bush(r, sd); b.position.set(x, r * 0.55, z); world.add(b);
}
const treeG = leafyTree(6.8, 47); treeG.position.set(-14.2, 0, -1.5); world.add(treeG);
const treeH = leafyTree(6.2, 48); treeH.position.set(14.6, 0, -2); world.add(treeH);
const fenceG = fence(13, 71); fenceG.position.set(-7.6, 0, 9.4); world.add(fenceG);
const signBiopori = sign(['BIOPORI', 'lubang resapan daun'], 3.4, 1.15, { bg: '#1e5c2e' });
signBiopori.position.set(-12.7, 1.55, 8.6); signBiopori.rotation.y = 0.3; signBiopori.scale.setScalar(0.82); world.add(signBiopori);

// Banjir coklat halaman Hendra (muncul adegan pagi)
const flood = new THREE.Group(); world.add(flood);
const floodWater = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.3, 10.4),
  new THREE.MeshPhongMaterial({ color: '#96682f', transparent: true, opacity: 0.93,
    shininess: 170, specular: '#ffe0b2' }));
floodWater.position.set(7.6, 0.5, 3.6); floodWater.receiveShadow = true; flood.add(floodWater);
const floodRipples = [];
for (let i = 0; i < 7; i++) {
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 0.95, 36),
    new THREE.MeshBasicMaterial({ color: '#f7e3c2', transparent: true, opacity: 0.55, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(3 + rnd() * 9.5, 0.67, 0.2 + rnd() * 7.5);
  flood.add(ring); floodRipples.push({ ring, ph: rnd() });
}
flood.visible = false;

// Hujan malam
const rain = particles(2600, { color: '#cfe8ff', size: 0.18, opacity: 0.9 }); world.add(rain);
rain.visible = false;
const rain2 = particles(1500, { color: '#e8f4ff', size: 0.27, opacity: 0.65 }); world.add(rain2);
rain2.visible = false;

// ================= CUTAWAY BAWAH TANAH (zona x=90) =================
const cut = new THREE.Group(); cut.position.set(90, 0, 0); scene.add(cut);
const worms = [], poreDrops = [];
{
  // blok tanah berlapis (muka canvas: lapisan + pori + akar)
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024;
  const g = c.getContext('2d');
  const layers = [['#6d4c2a', 0, 210], ['#7d5a33', 210, 430], ['#8a653c', 430, 660], ['#75522f', 660, 1024]];
  for (const [col, y0, y1] of layers) { g.fillStyle = col; g.fillRect(0, y0, 1024, y1 - y0); }
  let rs = 99; const rr2 = () => { rs = (rs * 16807) % 2147483647; return rs / 2147483647; };
  for (let i = 0; i < 2600; i++) { // kerikil/bintik tanah
    g.fillStyle = `rgba(${40 + rr2() * 90 | 0},${28 + rr2() * 60 | 0},18,${0.25 + rr2() * 0.4})`;
    g.beginPath(); g.arc(rr2() * 1024, rr2() * 1024, 2 + rr2() * 7, 0, 7); g.fill();
  }
  // pori-pori kecil (titik terang) menyebar dari pipa
  for (let i = 0; i < 700; i++) {
    const a = rr2() * Math.PI * 2, d = 60 + Math.pow(rr2(), 0.6) * 430;
    const x = 512 + Math.cos(a) * d, y = 120 + Math.abs(Math.sin(a)) * d * 1.5 + rr2() * 120;
    if (y > 1000) continue;
    g.fillStyle = `rgba(255,226,170,${0.35 + rr2() * 0.5})`;
    g.beginPath(); g.arc(x, y, 2.5 + rr2() * 4.5, 0, 7); g.fill();
  }
  // liang cacing melengkung
  g.strokeStyle = 'rgba(46,30,16,.85)'; g.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    let x = 512 + (rr2() - 0.5) * 200, y = 90 + rr2() * 160;
    g.lineWidth = 9 + rr2() * 7; g.beginPath(); g.moveTo(x, y);
    for (let s = 0; s < 5; s++) { x += (rr2() - 0.5) * 260; y += 90 + rr2() * 130; g.lineTo(x, y); }
    g.stroke();
  }
  const soilTex = new THREE.CanvasTexture(c); soilTex.colorSpace = THREE.SRGBColorSpace;
  const soil = new THREE.Mesh(new THREE.BoxGeometry(13, 11.5, 2.2),
    [mat('#5d4226'), mat('#5d4226'), mat('#69a84c'), mat('#4a341e'),
     new THREE.MeshLambertMaterial({ map: soilTex }), mat('#5d4226')]);
  soil.position.set(0, 3.4, 0); soil.receiveShadow = true; cut.add(soil);
  // permukaan: rumput + hujan kecil di atas
  box(13.4, 0.35, 3.4, mat('#69a84c'), 0, 9.32, 0, cut);
  for (const [x, sd] of [[-5.2, 91], [5.4, 92], [-3.4, 93]]) {
    const b = bush(0.75, sd); b.position.set(x, 9.75, 0.4); cut.add(b);
  }
  // pipa biopori vertikal tembus tanah, isi daun — mulut rata permukaan
  // rumput (atas rumput y=9.495), tidak menonjol ke atas
  cyl(0.85, 0.85, 8.6, mat('#f4f6f7'), 0, 5.19, 1.35, cut, 24); // atas pipa y=9.49, rata rumput
  for (let i = 0; i < 16; i++) { // daun di dalam pipa (tampak muka)
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 6),
      mat(['#c98a2d', '#e0a83c', '#8a9a3c', '#b57724'][i % 4]));
    leaf.scale.set(1, 0.55, 0.5);
    leaf.position.set((rnd() - 0.5) * 0.9, 9.3 - i * 0.42, 2.05);
    cut.add(leaf);
  }
  // lubang pori di dinding pipa
  for (let i = 0; i < 14; i++) {
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.11, 10), mat('#37474f'));
    dot.position.set((i % 2 ? 0.55 : -0.55), 8.6 - i * 0.5, 2.18); cut.add(dot);
  }
  // cacing tanah (segmen torus) bergerak pelan
  for (let i = 0; i < 6; i++) {
    const worm = new THREE.Group();
    for (let s = 0; s < 6; s++) {
      const seg = new THREE.Mesh(new THREE.SphereGeometry(0.21 - s * 0.012, 10, 8),
        mat(s % 2 ? '#c97b6a' : '#d98d78'));
      seg.position.x = s * 0.3; seg.scale.y = 0.85; worm.add(seg);
    }
    worm.position.set(-4.5 + rnd() * 9, 1.2 + rnd() * 6.4, 1.45);
    worm.rotation.z = (rnd() - 0.5) * 1.1;
    cut.add(worm); worms.push({ worm, x: worm.position.x, y: worm.position.y, ph: rnd() * 9 });
  }
  // mikroba: bola kecil berwarna + antena
  for (let i = 0; i < 9; i++) {
    const mic = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10),
      mat(['#7ed491', '#ffd166', '#8ecae6', '#f4a6c0'][i % 4]));
    mic.add(body);
    for (let a = 0; a < 6; a++) {
      const ang = a / 6 * Math.PI * 2;
      const spike = cyl(0.03, 0.03, 0.34, mat('#ffffff'),
        Math.cos(ang) * 0.36, Math.sin(ang) * 0.36, 0, mic, 5);
      spike.rotation.z = ang - Math.PI / 2;
    }
    mic.position.set(-5 + rnd() * 10, 0.8 + rnd() * 7.6, 1.5);
    cut.add(mic); worms.push({ worm: mic, x: mic.position.x, y: mic.position.y, ph: rnd() * 9, micro: true });
  }
  // penggaris kedalaman 1 METER
  const ruler = sign(['1 METER', 'dalamnya'], 2.5, 1.0, { bg: '#8a5a12' });
  ruler.position.set(4.35, 6.4, 1.6); cut.add(ruler);
  box(0.09, 8.4, 0.09, mat('#ffd21f'), 3.55, 5.3, 1.6, cut);
  for (let i = 0; i < 5; i++) box(0.55, 0.08, 0.08, mat('#ffd21f'), 3.55, 1.3 + i * 2.0, 1.6, cut);
}
const cutRain = particles(900, { color: '#cfe8ff', size: 0.14, opacity: 0.8 }); cut.add(cutRain);
const cutDrops = particles(1100, { color: '#7cc7ff', size: 0.17, opacity: 0.95 }); cut.add(cutDrops);

// ================= PERBANDINGAN BETON vs BIOPORI (zona x=180) =================
const cmp = new THREE.Group(); cmp.position.set(180, 0, 0); cmp.scale.setScalar(0.8); scene.add(cmp);
{
  box(17, 0.3, 9, mat('#8a9a6a'), 0, -0.15, 0, cmp);
  // kiri: blok tanah tertutup beton + air menggenang
  const soilL = box(6.4, 4.6, 3.2, mat('#7d5a33'), -4.1, 2.3, 0, cmp);
  const blk = concreteBlock({}); blk.scale.set(1.85, 0.75, 1.25); blk.position.set(-4.1, 4.6, 0); cmp.add(blk);
  const pool = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.34, 3.1),
    new THREE.MeshPhongMaterial({ color: '#8a6238', transparent: true, opacity: 0.9,
      shininess: 170, specular: '#ffe0b2' }));
  pool.position.set(-4.1, 6.15, 0); cmp.add(pool);
  const signBeton = sign(['BETON', 'air menggenang'], 3.6, 1.2, { bg: '#8a2a1a' });
  signBeton.position.set(-4.1, 8.15, 0.6); cmp.add(signBeton);
  // kanan: blok tanah + pipa biopori, air meresap
  box(6.4, 4.6, 3.2, mat('#7d5a33'), 4.1, 2.3, 0, cmp);
  box(6.4, 0.4, 3.2, mat('#69a84c'), 4.1, 4.8, 0, cmp);
  // mulut pipa rata permukaan rumput blok (atas rumput y=5.0)
  cyl(0.62, 0.62, 4.4, mat('#f4f6f7'), 4.1, 2.78, 1.15, cmp, 20);
  for (let i = 0; i < 8; i++) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6),
      mat(['#c98a2d', '#e0a83c', '#8a9a3c'][i % 3]));
    leaf.scale.set(1, 0.55, 0.5); leaf.position.set(4.1 + (rnd() - 0.5) * 0.6, 4.82 - i * 0.4, 1.7);
    cmp.add(leaf);
  }
  const signBio = sign(['BIOPORI', 'air meresap'], 3.6, 1.2, { bg: '#1e5c2e' });
  signBio.position.set(4.1, 8.15, 0.6); cmp.add(signBio);
  for (const [x, sd] of [[-8.6, 95], [8.6, 96]]) {
    const b = bush(0.9, sd); b.position.set(x, 0.5, 1.2); cmp.add(b);
  }
}
const cmpRain = particles(1300, { color: '#cfe8ff', size: 0.14, opacity: 0.8 }); cmp.add(cmpRain);
const cmpDrops = particles(500, { color: '#7cc7ff', size: 0.17, opacity: 0.95 }); cmp.add(cmpDrops);

// ================= KARAKTER =================
const GALIH = { shirt: '#ffffff', stripes: false, pants: '#1d2a52', headband: true };
const HENDRA = { shirt: '#f2c21b', pants: '#3a3a44' };
const galih = makeChar(3.95); world.add(galih);
const hendra = makeChar(3.9); world.add(hendra);
const warga = [
  { mesh: makeChar(3.7), base: { shirt: '#2a9d8f', pants: '#264653' } },
  { mesh: makeChar(3.65), base: { shirt: '#e76f51', pants: '#5a3a2a' } },
  { mesh: makeChar(3.75), base: { shirt: '#7b6fd0', pants: '#2a2a4a' } },
];
for (const w of warga) world.add(w.mesh);

// pose pembantu (opts drawRefChar)
const P = {
  drill: (f) => ({ armR: [86, 96 + Math.sin(f / 30 * 9) * 14], armL: [-30, 108 + Math.sin(f / 30 * 9) * 14],
                   prop: 'drill', legSpread: 62, bob: Math.abs(Math.sin(f / 30 * 9)) * 10 }),
  laugh: (f) => ({ expr: 'happy', armR: [128, -30], armL: [-104, 60], legSpread: 58,
                   bob: Math.abs(Math.sin(f / 30 * 7)) * 16 }),
  proud: () => ({ expr: 'smug', armR: [138, -64], armL: [-138, -64], legSpread: 66 }),
  point: () => ({ expr: 'smile', armR: [142, -6], armL: [-62, 126], legSpread: 52 }),
  santai: () => ({ expr: 'smile', armR: [66, 118], armL: [-66, 118], legSpread: 50 }),
  ask: () => ({ expr: 'confused', symbol: '?!', armR: [96, 30], armL: [-96, 30], legSpread: 52 }),
  panic: () => ({ expr: 'panic', symbol: 'shock', armR: [130, -120], armL: [-130, -120], legSpread: 64 }),
  peer: () => ({ expr: 'confused', symbol: '?!', armR: [70, 150], armL: [-70, 150], legSpread: 76, bob: 66 }),
  carryDrill: () => ({ expr: 'smile', armR: [86, 96], armL: [-62, 126], prop: 'drill', legSpread: 54 }),
  leaves: () => ({ expr: 'smile', armR: [80, 84], armL: [-62, 126], prop: 'leaves', legSpread: 52 }),
  wave: (f) => ({ expr: 'happy', armR: [128, -118 + Math.sin(f / 30 * 8) * 22], armL: [-80, 90], legSpread: 56 }),
};

// ================= ADEGAN (mengikuti naskah + timing VO) =================
// zone: 'desa' | 'cut' | 'cmp'. sky 0=siang..1=malam.
const SHOTS = [
  { t0: 0, t1: 5.8, zone: 'desa', sky: [0.04, 0.1],
    label: { text: 'Gang Melati', sub: 'pagi hari', icon: 'pin' },
    cam: [[-1.5, 3.95, 15.8], [-1.7, 3.85, 14.8]], look: [[-1.7, 2.4, 5], [-1.8, 2.4, 5]],
    galih: { p: [-3.15, 6.2], pose: 'drill', expr: 'smile' },
    hendra: { p: [-0.15, 5.9], y: 0.34, pose: 'laugh' },
    warga: [] },
  { t0: 5.8, t1: 9.9, zone: 'desa', sky: [0.08, 0.14],
    label: { text: 'Halaman Pak Hendra', sub: 'baru dicor', icon: 'sun' },
    cam: [[10.2, 4.2, 14.2], [9.4, 4.0, 13.2]], look: [[7.4, 2.6, 3.6], [7.4, 2.6, 3.6]],
    galih: { p: [-6.2, 5.2], pose: 'drill', expr: 'smile' },
    hendra: { p: [7.6, 4.6], y: 0.34, pose: 'proud' },
    warga: [{ p: [3.2, 8.8], pose: 'santai' }, { p: [11.8, 8.4], pose: 'santai' }] },
  { t0: 9.9, t1: 14.1, zone: 'desa', sky: [0.14, 0.2],
    label: { text: 'Dicor semen tebal', sub: 'mulus tanpa celah', icon: 'sun' },
    cam: [[7.2, 7.8, 17.2], [5.6, 7.0, 16.2]], look: [[6.4, 1.6, 3], [5.6, 1.6, 3]],
    galih: { p: [-6.2, 5.2], pose: 'leaves' },
    hendra: { p: [8.6, 5.4], y: 0.34, pose: 'point' },
    warga: [{ p: [4.4, 8.4], pose: 'santai' }] },
  { t0: 14.1, t1: 19.1, zone: 'desa', sky: [0.2, 0.3],
    label: { text: 'Halaman Kang Galih', sub: 'dibor + diisi daun', icon: 'pin' },
    cam: [[-8.4, 4.3, 14.4], [-7.6, 4.1, 13.4]], look: [[-6.4, 2.4, 4.6], [-6.2, 2.4, 4.6]],
    galih: { p: [-5.1, 6.2], pose: 'drill', expr: 'smile' },
    hendra: { p: [4.2, 6.4], y: 0.34, pose: 'ask' },
    warga: [{ p: [-10.6, 8.2], pose: 'santai' }] },
  { t0: 19.1, t1: 22.2, zone: 'desa', sky: [0.3, 0.42],
    label: { text: 'Ditanya warga', sub: 'Kang Galih santai', icon: 'clock' },
    cam: [[-4.6, 4.0, 13.8], [-4.9, 3.9, 13.0]], look: [[-5.6, 2.5, 5.4], [-5.6, 2.5, 5.4]],
    galih: { p: [-6.6, 5.6], pose: 'santai' },
    hendra: null,
    warga: [{ p: [-4.15, 6.9], pose: 'ask' }, { p: [-8.9, 7.6], pose: 'ask' }] },
  { t0: 22.2, t1: 23.9, zone: 'desa', sky: [0.42, 0.62],
    label: { text: 'Tunggu hujan deras', sub: 'kata Kang Galih', icon: 'clock' },
    cam: [[-5.4, 4.1, 12.6], [-5.7, 4.0, 11.6]], look: [[-6.4, 2.7, 5.2], [-6.4, 2.7, 5.2]],
    galih: { p: [-6.6, 5.6], pose: 'point' },
    hendra: { p: [-2.6, 6.6], pose: 'ask' },
    warga: [] },
  { t0: 23.9, t1: 26.6, zone: 'desa', sky: [0.92, 1], rain: true,
    label: { text: 'Malamnya', sub: 'hujan deras tanpa henti', icon: 'moon' },
    cam: [[0, 6.8, 21.5], [0, 6.4, 20.4]], look: [[0, 3.2, -1], [0, 3.2, -1]],
    galih: null, hendra: null, warga: [] },
  { t0: 26.6, t1: 28.9, zone: 'desa', sky: [0.34, 0.3], flood: true,
    label: { text: 'Paginya', sub: 'warga kaget bukan main', icon: 'sun' },
    cam: [[4.4, 4.7, 15.8], [4.8, 4.55, 14.9]], look: [[5.0, 2.3, 4], [5.1, 2.3, 4]],
    galih: null,
    hendra: { p: [6.0, 5.4], y: 0.34, pose: 'panic' },
    warga: [{ p: [2.6, 8.8], pose: 'panic' }, { p: [8.4, 9.0], pose: 'panic' }] },
  { t0: 28.9, t1: 32.3, zone: 'desa', sky: [0.3, 0.26], flood: true,
    label: { text: 'Halaman beton', sub: 'banjir coklat meluber', icon: 'pin' },
    cam: [[9.6, 4.9, 15.2], [8.9, 4.6, 14.0]], look: [[7.6, 2.2, 3.4], [7.6, 2.2, 3.4]],
    galih: null,
    hendra: { p: [7.8, 5.4], y: 0.34, pose: 'panic' },
    warga: [{ p: [3.4, 9.6], pose: 'ask' }, { p: [12.4, 9.2], pose: 'panic' }] },
  { t0: 32.3, t1: 36.6, zone: 'desa', sky: [0.26, 0.22], flood: true,
    label: { text: 'Halaman Kang Galih', sub: 'kering bersih!', icon: 'sun' },
    cam: [[-7.0, 4.7, 15.4], [-6.6, 4.5, 14.4]], look: [[-6.8, 2.3, 4.2], [-6.6, 2.3, 4.2]],
    galih: { p: [-6.4, 5.8], pose: 'santai' },
    hendra: { p: [5.2, 6.2], y: 0.34, pose: 'ask' },
    warga: [{ p: [-10.4, 8.4], pose: 'ask' }, { p: [-2.8, 8.8], pose: 'panic' }] },
  { t0: 36.6, t1: 39.2, zone: 'desa', sky: [0.22, 0.2], flood: true,
    label: { text: 'Pak Hendra bingung', sub: 'mengintip lubang pipa', icon: 'pin' },
    cam: [[-6.1, 3.75, 13.0], [-6.35, 3.65, 12.3]], look: [[-6.7, 1.85, 5.6], [-6.8, 1.85, 5.6]],
    galih: { p: [-4.7, 6.6], pose: 'santai' },
    hendra: { p: [-7.55, 6.5], pose: 'peer' },
    warga: [] },
  { t0: 39.2, t1: 42.1, zone: 'desa', sky: [0.2, 0.18],
    label: { text: 'Lubang resapan', sub: 'BIOPORI', icon: 'pin' },
    cam: [[-5.9, 4.0, 14.0], [-6.1, 3.9, 13.2]], look: [[-6.2, 2.2, 6], [-6.2, 2.2, 6]],
    galih: { p: [-4.5, 6.4], pose: 'point' },
    hendra: { p: [-7.45, 6.7], pose: 'ask' },
    warga: [] },
  { t0: 42.1, t1: 47.3, zone: 'cut', sky: [0.16, 0.14],
    label: { text: 'Di dalam tanah', sub: 'cacing + mikroba bekerja', icon: 'pin' },
    cam: [[90, 5.4, 23.5], [90, 5.2, 22.2]], look: [[90, 4.6, 0], [90, 4.6, 0]],
    galih: null, hendra: null, warga: [] },
  { t0: 47.3, t1: 50.7, zone: 'cut', sky: [0.5, 0.62], cutRain: true,
    label: { text: 'Saat hujan turun', sub: 'air tersedot meresap', icon: 'clock' },
    cam: [[90, 6.0, 22.8], [90, 5.7, 21.6]], look: [[90, 4.8, 0], [90, 4.8, 0]],
    galih: null, hendra: null, warga: [] },
  { t0: 50.7, t1: 55.2, zone: 'cmp', sky: [0.55, 0.66], cmpRain: true,
    label: { text: 'Beton vs Biopori', sub: 'pori tanah tertutup', icon: 'pin' },
    cam: [[180, 5.0, 21.5], [180, 4.85, 20.6]], look: [[180, 3.25, 0], [180, 3.25, 0]],
    galih: null, hendra: null, warga: [] },
  { t0: 55.2, t1: 58.7, zone: 'desa', sky: [0.68, 0.76],
    label: { text: 'Sorenya', sub: 'Pak Hendra datang lagi', icon: 'clock' },
    cam: [[-3.7, 4.25, 14.8], [-4.1, 4.15, 14.0]], look: [[-4.3, 2.45, 5.4], [-4.5, 2.45, 5.4]],
    galih: { p: [-6.15, 5.7], pose: 'santai' },
    hendra: { p: [0.6, 8.8], p2: [-2.7, 7.1], pose: 'carryDrill', bobWalk: true },
    warga: [] },
  { t0: 58.7, t1: 60.9, zone: 'desa', sky: [0.76, 0.8],
    label: { text: 'Ajarin dong, Kang', sub: 'bikin lubang daunnya', icon: 'clock' },
    cam: [[-4.9, 4.05, 14.2], [-5.05, 3.95, 13.5]], look: [[-5.2, 2.35, 5.4], [-5.2, 2.35, 5.4]],
    galih: { p: [-6.7, 5.6], pose: 'santai' },
    hendra: { p: [-3.6, 6.4], pose: 'carryDrill', expr: 'happy' },
    warga: [] },
  { t0: 60.9, t1: 66.4, zone: 'desa', sky: [0.8, 0.88],
    label: { text: 'Siap!', sub: 'daunnya jangan dibakar ya', icon: 'sun' },
    cam: [[-5.0, 4.2, 14.6], [-5.2, 4.1, 13.8]], look: [[-5.2, 2.4, 5.4], [-5.2, 2.4, 5.4]],
    galih: { p: [-6.7, 5.6], pose: 'wave' },
    hendra: { p: [-3.5, 6.4], pose: 'laugh' },
    warga: [{ p: [-9.7, 8.0], pose: 'santai' }] },
];
const END_CARD = { mode: 'tamat', seconds: 2.5,
  char: { ...GALIH, expr: 'happy', armR: [128, -118], armL: [-96, 96], legSpread: 56 } };

let WORDS = [], PHRASES = [], VO_END = 66.4;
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
  const az = -0.72;
  const dir = new THREE.Vector3(Math.cos(el) * Math.sin(az), Math.sin(el),
                                Math.cos(el) * Math.cos(az) * 0.55).normalize();
  sun.position.copy(dir).multiplyScalar(85).add(camera.position.clone().setY(0));
  sun.target.position.copy(camera.position).setY(2).add(new THREE.Vector3(0, 0, -14));
  fill.intensity = lerp(0.5, 0.16, t);
  renderer.toneMappingExposure = lerp(1.14, 0.96, clamp01((t - 0.35) / 0.55));
}

function placeChar(mesh, base, spec, f, k, seed) {
  mesh.visible = !!spec;
  if (!spec) return;
  const x = spec.p2 ? lerp(spec.p[0], spec.p2[0], k) : spec.p[0];
  const z = spec.p2 ? lerp(spec.p[1], spec.p2[1], k) : spec.p[1];
  const walkBob = spec.bobWalk ? Math.abs(Math.sin(f / 30 * 8)) * 0.14 : 0;
  mesh.position.set(x, (spec.y || 0.26) + walkBob, z);
  const poseFn = P[spec.pose] || P.santai;
  const opts = { ...base, blink: blink(f, seed), t: f / FPS, ...poseFn(f) };
  if (spec.expr) opts.expr = spec.expr;
  if (spec.symbol) opts.symbol = spec.symbol;
  if (spec.prop) opts.prop = spec.prop;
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
  flood.visible = !!shot.flood;
  if (shot.flood) for (const { ring, ph } of floodRipples) {
    const s = 0.5 + ((t * 0.55 + ph) % 1) * 1.7;
    ring.scale.set(s, s, 1);
    ring.material.opacity = 0.55 * (1 - ((t * 0.55 + ph) % 1));
  }
  rain.visible = rain2.visible = !!shot.rain;
  if (shot.rain) {
    rain.userData.update(rainAt(f, { w: 40, h: 17, d: 26, y0: 0 }));
    rain2.userData.update(rainAt(f + 11, { w: 34, h: 15, d: 22, y0: 0 }));
    rain.position.z = rain2.position.z = 2;
  }
  if (shot.zone === 'cut') {
    for (const w of worms) {
      w.worm.position.x = w.x + Math.sin(t * 0.9 + w.ph) * 0.35;
      w.worm.position.y = w.y + Math.cos(t * 1.15 + w.ph) * 0.22;
      if (w.micro) w.worm.rotation.z = Math.sin(t * 2 + w.ph) * 0.4;
    }
    cutRain.visible = !!shot.cutRain;
    if (shot.cutRain) cutRain.userData.update(rainAt(f, { w: 14, h: 6, d: 5, y0: 9.5 }));
    cutDrops.userData.update((i, r0, r1, r2) => {
      const speed = shot.cutRain ? 0.5 : 0.16;
      const tt = (t * speed * (0.7 + r2 * 0.6) + r0 * 9) % 1;
      const spread = tt * 5.2;
      return [(r1 - 0.5) * 2 * spread * (0.35 + r2), 9.3 - tt * 8.6, 1.9 + r2 * 0.35];
    });
  }
  if (shot.zone === 'cmp') {
    cmpRain.userData.update(rainAt(f, { w: 16, h: 7, d: 6, y0: 6.2 }));
    cmpDrops.userData.update((i, r0, r1, r2) => {
      const tt = (t * 0.45 * (0.7 + r2 * 0.6) + r0 * 9) % 1;
      return [4.1 + (r1 - 0.5) * (0.6 + tt * 4.6), 4.9 - tt * 4.2, 1.85 + r2 * 0.3];
    });
  }
  placeChar(galih, GALIH, shot.galih, f, k, 1);
  placeChar(hendra, HENDRA, shot.hendra, f, k, 3);
  warga.forEach((w, i) => placeChar(w.mesh, w.base, (shot.warga || [])[i], f, k, 5 + i * 2));
  sky.position.copy(camera.position);
  renderer.render(scene, camera);
  og.drawImage(glCanvas, 0, 0);
  if (shot.label) cornerLabel(og, W, H, { ...shot.label, progress: (t - shot.t0) * FPS / 12 });
  karaokeTimed(og, W, H, WORDS, t, PHRASES);
  return true;
};

loadWords().then(() => { window.ready = true; });
