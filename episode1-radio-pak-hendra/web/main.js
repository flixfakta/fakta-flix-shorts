// Proof pengarahan 20 detik — pembuka "Buku Utang Bu Sari".
// Aturan bedah shot-per-shot Lorong Sebelas: benda dulu, wide kosong,
// tokoh masuk dari kedalaman, insert bukti cepat, close-up reaksi ditahan,
// two-shot master, frame loop diam. Kamera diam kecuali push-in sangat
// lambat pada insert buku (shot 2) dan close-up pengakuan (shot 5).
// Semua animasi fungsi murni nomor frame (seek-idempotent).
import * as THREE from './lib/three.module.js';
import { drawChar4, CHAR4_CANVAS } from './char4.js';
import { EP_TIMING } from './ep-timing.js'; // gaya karakter v3 disetujui bos
import { house, warung, leafyTree, fence, mountain, cloudGroup,
         groundSet, dirtRoad, makeSky, mat, contactShadow, sunDisc,
         banana, palm, bush, clothesline, powerPole, wire, bucket,
         wallTex, roofTex,
         placeChar as placeOnGround } from './village.js';

const W = 1080, H = 1920, FPS = 30;
const out = document.getElementById('c'), og = out.getContext('2d');
const GL_SCALE = 0.8; // render GL 864x1536, upscale ke 1080x1920 (swiftshader sanggup)
const glCanvas = document.createElement('canvas'); glCanvas.width = W * GL_SCALE; glCanvas.height = H * GL_SCALE;
const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W * GL_SCALE, H * GL_SCALE, false);
// Upgrade cahaya (bedah kualitas 16 Des): shadow map NYALA, lampu praktis
// benar-benar menerangi, subuh biru vs lampu kuning sebagai hierarki.
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.94;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#2c3e5c', 18, 175); // rumah/gunung jauh kehilangan kontras
const camera = new THREE.PerspectiveCamera(46, W / H, 0.1, 900);
const sky = makeSky(); scene.add(sky);
// subuh lebih dalam: biru gelap di atas, oranye sempit di horizon
sky.userData.u.top.value.set('#0a1730');
sky.userData.u.mid.value.set('#243d63');
sky.userData.u.hor.value.set('#5c4038');
// ambient langit subuh dingin, sengaja rendah: sisi tanpa lampu harus gelap
const hemi = new THREE.HemisphereLight('#4a628c', '#241c14', 0.42); scene.add(hemi);
// directional = cahaya langit subuh dingin dari belakang-kiri, pembawa bayangan
const sun = new THREE.DirectionalLight('#8fb0d8', 0.5); // cahaya bulan malam
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 4, far: 120 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4;
sun.position.set(-26, 30, -18); scene.add(sun); scene.add(sun.target);
sun.target.position.set(2, 0, -5);
// lampu praktis hangat: warung sisi timur menghadap barat seperti rumah
// timur (pusat 6.55,0,-8.8, ry=-PI/2, skala 1.5); lampu luar lokal
// (0,2.74,2.35) -> dunia (3.03,4.11,-8.8), lampu dalam -> (7.6,4.02,-7.9).
function practicalLight(x, y, z, intensity, dist) {
  const p = new THREE.PointLight('#ffb45e', intensity, dist, 1.9);
  p.position.set(x, y, z); scene.add(p); return p;
}
practicalLight(3.03, 4.11, -8.8, 30, 20); // lampu gantung warung -> etalase, teras, tokoh
practicalLight(7.6, 4.02, -7.9, 30, 13);  // lampu dalam -> rak interior terlihat hidup

// overlay grading pra-render: vignette + split-tone biru subuh/kuning lampu
const GRADE = (() => {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const gt = g.createLinearGradient(0, 0, 0, H);
  gt.addColorStop(0, 'rgba(38,64,116,0.30)');
  gt.addColorStop(0.38, 'rgba(38,64,116,0)');
  gt.addColorStop(0.62, 'rgba(255,150,70,0.03)');
  gt.addColorStop(1, 'rgba(24,38,72,0.26)');
  g.fillStyle = gt; g.fillRect(0, 0, W, H);
  const vg = g.createRadialGradient(W / 2, H * 0.46, H * 0.30, W / 2, H * 0.52, H * 0.78);
  vg.addColorStop(0, 'rgba(6,10,20,0)');
  vg.addColorStop(0.75, 'rgba(6,10,20,0.16)');
  vg.addColorStop(1, 'rgba(6,10,20,0.44)');
  g.fillStyle = vg; g.fillRect(0, 0, W, H);
  return c;
})();

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };

// ---------- karakter kartu ----------
function makeChar(h = 3.8) {
  const c = document.createElement('canvas');
  c.width = CHAR4_CANVAS.width * 0.8; c.height = CHAR4_CANVAS.height * 0.8;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(
      h * CHAR4_CANVAS.width / CHAR4_CANVAS.designHeight,
      h * CHAR4_CANVAS.height / CHAR4_CANVAS.designHeight),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.45,
      depthWrite: true, fog: false, toneMapped: false, side: THREE.DoubleSide }));
  mesh.renderOrder = 4; // badan opak menulis depth: kabut di belakang tidak menembus
  mesh.geometry.translate(0, h * ((CHAR4_CANVAS.height / 2 - CHAR4_CANVAS.padBottom) / CHAR4_CANVAS.designHeight), 0);
  mesh.castShadow = true;
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
  let key = '';
  mesh.userData.set = (opts) => {
    const k = JSON.stringify(opts, (n, v) => typeof v === 'number' ? Math.round(v * 20) / 20 : v);
    if (k === key) return; key = k;
    const g = c.getContext('2d'); g.setTransform(0.8, 0, 0, 0.8, 0, 0); g.clearRect(0, 0, CHAR4_CANVAS.width, CHAR4_CANVAS.height);
    drawChar4(g, opts);
    // integrasi cahaya: sisi lampu hangat, sisi lawan biru subuh (source-atop:
    // hanya menimpa piksel tokoh, badan tetap 100% opak, tidak tembus)
    const ls = opts.lightSide ?? 1, lw = opts.lightWarm ?? 0.5;
    if (lw > 0) {
      g.save(); g.globalCompositeOperation = 'source-atop';
      const gr = g.createLinearGradient(ls > 0 ? CHAR4_CANVAS.width : 0, 0, ls > 0 ? CHAR4_CANVAS.padLeft + 60 : CHAR4_CANVAS.width - CHAR4_CANVAS.padRight - 60, 0);
      gr.addColorStop(0, `rgba(255,166,77,${0.30 * lw})`);
      gr.addColorStop(0.45, 'rgba(255,166,77,0)');
      gr.addColorStop(0.72, 'rgba(64,88,138,0)');
      gr.addColorStop(1, `rgba(64,88,138,${0.34 * lw})`);
      g.fillStyle = gr; g.fillRect(0, 0, CHAR4_CANVAS.width, CHAR4_CANVAS.height);
      // redupkan bagian bawah badan ke tanah subuh
      const gv = g.createLinearGradient(0, CHAR4_CANVAS.padTop + 620, 0, CHAR4_CANVAS.padTop + 1000);
      gv.addColorStop(0, 'rgba(38,48,78,0)'); gv.addColorStop(1, `rgba(38,48,78,${0.20 * lw})`);
      g.fillStyle = gv; g.fillRect(0, CHAR4_CANVAS.padTop + 620, CHAR4_CANVAS.width, 380);
      g.restore();
    }
    tex.needsUpdate = true;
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

// ---------- kabut lembut (sprite gradien, bukan titik partikel) ----------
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
const FOG_BANKS = [];
function fogPuff(color, sx, sy, opacity) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({
    map: FOG_TEX, color, transparent: true, opacity, depthWrite: false }));
  s.renderOrder = 2;
  s.scale.set(sx, sy, 1); return s;
}
function fogBank(color, n, w, h, opacity, seed, x, y, z) {
  const g = new THREE.Group(); let s = seed * 7919;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < n; i++) {
    const p = fogPuff(color, w * (0.45 + rnd() * 0.5), h * (0.7 + rnd() * 0.7),
                      opacity * (0.6 + rnd() * 0.6));
    p.position.set((rnd() - 0.5) * w, (rnd() - 0.5) * h, (rnd() - 0.5) * 1.6);
    g.add(p);
  }
  g.position.set(x, y, z); scene.add(g);
  FOG_BANKS.push({ g, x, ph: seed * 1.7 });
  return g;
}
function streetLamp(x, z, dir = 1, lit = true) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  cyl(0.07, 0.1, 4.6, mat('#2e3a42'), 0, 2.3, 0, g, 8);
  const arm = cyl(0.045, 0.045, 1.15, mat('#2e3a42'), dir * 0.52, 4.6, 0, g, 6);
  arm.rotation.z = dir * 1.02;
  sph(0.21, new THREE.MeshBasicMaterial({ color: '#ffe2a0' }), dir * 1.02, 4.42, 0, g, 14).castShadow = false;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.34, 12), mat('#22303a'));
  cap.position.set(dir * 1.02, 4.72, 0); cap.castShadow = true; g.add(cap);
  const glow = fogPuff('#ffb45e', 3.4, 3.4, 0.5); glow.position.set(dir * 1.02, 4.42, 0); g.add(glow);
  // lampu jalan benar-benar menerangi tanah/dinding sekitarnya
  if (lit) { const pl = new THREE.PointLight('#ffb45e', 26, 15, 1.9);
    pl.position.set(dir * 1.02, 4.35, 0); g.add(pl); }
  scene.add(g);
  return g;
}


// ---------- set dressing warung/gang (prioritas 4) ----------
const CLOTHESLINES = [];
function localTex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const seeded = (seed0) => { let s = seed0 >>> 0; return () =>
  (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; };
// halaman/teras: tanah padat + rumput liar + batu, bukan bidang olive rata
const yardTex = localTex(512, 512, (g) => {
  const rnd = seeded(4711);
  g.fillStyle = '#5c5a3c'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) {
    const x = rnd() * 512, y = rnd() * 512, r = 24 + rnd() * 95;
    const gr = g.createRadialGradient(x, y, 2, x, y, r);
    gr.addColorStop(0, rnd() < .5 ? 'rgba(74,92,52,.55)' : 'rgba(122,102,66,.5)');
    gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  for (let i = 0; i < 4200; i++) {
    g.fillStyle = `rgba(${70 + rnd() * 90 | 0},${78 + rnd() * 70 | 0},44,${.25 + rnd() * .4})`;
    g.fillRect(rnd() * 512, rnd() * 512, 2 + rnd() * 5, 2 + rnd() * 4);
  }
  for (let i = 0; i < 260; i++) { // batu kecil
    g.fillStyle = `rgba(${130 + rnd() * 60 | 0},${124 + rnd() * 50 | 0},108,.8)`;
    g.beginPath(); g.ellipse(rnd() * 512, rnd() * 512, 2 + rnd() * 5, 1.5 + rnd() * 3, rnd() * 3, 0, 7); g.fill();
  }
  for (let i = 0; i < 700; i++) { // rumput liar
    g.strokeStyle = `rgba(${52 + rnd() * 40 | 0},${104 + rnd() * 50 | 0},48,.75)`;
    g.lineWidth = 2; const x = rnd() * 512, y = rnd() * 512;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd() * 5 - 2.5, y - 6 - rnd() * 8); g.stroke();
  }
}, 5, 4);
// papan meja/teras: serat kayu + goresan + ring gelas
const tableTex = localTex(512, 256, (g) => {
  const rnd = seeded(913);
  g.fillStyle = '#8a5a33'; g.fillRect(0, 0, 512, 256);
  for (let p = 0; p < 3; p++) {
    const y = p * 86, l = 0.88 + rnd() * 0.24;
    g.fillStyle = `rgb(${146 * l | 0},${96 * l | 0},${54 * l | 0})`; g.fillRect(0, y, 512, 86);
    g.strokeStyle = 'rgba(84,50,22,.55)'; g.lineWidth = 2;
    for (let i = 0; i < 11; i++) { g.beginPath(); const yy = y + 8 + rnd() * 70;
      g.moveTo(0, yy); g.bezierCurveTo(150, yy + rnd() * 7 - 3.5, 340, yy + rnd() * 7 - 3.5, 512, yy); g.stroke(); }
    g.fillStyle = 'rgba(56,34,14,.9)'; g.fillRect(0, y + 83, 512, 3);
  }
  g.strokeStyle = 'rgba(52,32,14,.5)'; g.lineWidth = 5;
  g.beginPath(); g.arc(408, 62, 30, 0, 7); g.stroke();       // ring gelas kopi
  g.beginPath(); g.arc(96, 196, 24, 0, 7); g.stroke();
  for (let i = 0; i < 14; i++) { g.strokeStyle = 'rgba(230,205,170,.28)'; g.lineWidth = 1.6;
    const x = rnd() * 512, y = rnd() * 256;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 14 + rnd() * 42, y + rnd() * 6 - 3); g.stroke(); }
});
function signBoard(lines, w, h, bg = '#f4ead2', fg = '#3a2c1c') {
  const c = document.createElement('canvas'); c.width = 384; c.height = Math.round(384 * h / w);
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(12, 12, c.width - 24, c.height - 24);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((ln, i) => {
    let fs = i === 0 ? 54 : 44;
    g.font = `${i === 0 ? 900 : 700} ${fs}px Arial`;
    const tw = g.measureText(ln).width;
    if (tw > c.width - 44) { fs = Math.floor(fs * (c.width - 44) / tw); g.font = `${i === 0 ? 900 : 700} ${fs}px Arial`; }
    g.fillText(ln, c.width / 2, c.height * (i + 0.62) / (lines.length + 0.25));
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
    new THREE.MeshLambertMaterial({ map: (() => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })() }));
  m.castShadow = false; return m;
}
function riceSack(x, z, ry, label = 'BERAS') {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
  // badan karung: profil lathe gemuk melorot, alas rata menempel tanah,
  // bahu menyempit ke mulut terikat (bukan vas/silinder)
  const burlap = localTex(256, 256, (gg) => {
    gg.fillStyle = '#d8c9a3'; gg.fillRect(0, 0, 256, 256);
    const rnd = seeded(77);
    for (let i = 0; i < 256; i += 4) { // anyaman karung goni/plastik
      gg.strokeStyle = `rgba(150,128,84,${0.16 + rnd() * 0.2})`; gg.lineWidth = 2;
      gg.beginPath(); gg.moveTo(i, 0); gg.lineTo(i + rnd() * 4 - 2, 256); gg.stroke();
      gg.beginPath(); gg.moveTo(0, i); gg.lineTo(256, i + rnd() * 4 - 2); gg.stroke();
    }
    for (let i = 0; i < 26; i++) { // noda tanah bawah karung
      gg.fillStyle = `rgba(110,88,52,${0.12 + rnd() * 0.2})`;
      gg.beginPath(); gg.ellipse(rnd() * 256, 205 + rnd() * 51, 14 + rnd() * 30, 8 + rnd() * 14, 0, 0, 7); gg.fill();
    }
  }, 2, 1);
  const pts = [[0.02, 0], [0.4, 0], [0.54, 0.1], [0.59, 0.3], [0.57, 0.52],
               [0.48, 0.72], [0.34, 0.87], [0.21, 0.95], [0.2, 1.02]]
    .map(([a, b]) => new THREE.Vector2(a, b));
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 18),
    new THREE.MeshLambertMaterial({ map: burlap }));
  body.scale.set(1.06, 1, 0.8); body.castShadow = body.receiveShadow = true; g.add(body);
  // mulut karung terikat: lipatan kain di atas ikatan + tali + simpul
  const flop = sph(0.21, mat('#cbb98f'), 0.05, 1.1, 0, g, 12);
  flop.scale.set(1.15, 0.62, 0.85); flop.rotation.z = -0.5;
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 8, 18), mat('#8a6a3b'));
  tie.position.y = 0.99; tie.rotation.x = Math.PI / 2; tie.scale.set(1.06, 0.8, 1);
  tie.castShadow = true; g.add(tie);
  const knot = sph(0.07, mat('#8a6a3b'), 0.22, 0.97, 0.08, g, 9); knot.scale.set(1.3, 0.8, 0.8);
  // jahitan samping + label menempel mengikuti lengkung badan
  const seam = box(0.035, 0.72, 0.035, mat('#a98f5f'), 0.58, 0.42, 0.1, g); seam.rotation.z = 0.16;
  const lab = signBoard([label, '25 kg'], 0.6, 0.42, '#2e6da4', '#f8f2df');
  lab.position.set(0, 0.45, 0.47); lab.rotation.x = -0.14; g.add(lab);
  return g;
}
function bottleCrate(x, z, ry) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
  box(0.95, 0.34, 0.68, mat('#2e6da4'), 0, 0.17, 0, g);
  box(1.0, 0.09, 0.73, mat('#274a6b'), 0, 0.37, 0, g);
  const cols = ['#7a4a1e', '#3f6d45', '#8a3324', '#5d3a6b'];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
    const bx = -0.33 + i * 0.22, bz = -0.2 + j * 0.2;
    cyl(0.07, 0.078, 0.42, mat(cols[(i + j) % 4]), bx, 0.58, bz, g, 9);
    cyl(0.038, 0.038, 0.07, mat('#f2c21b'), bx, 0.82, bz, g, 8);
  }
  return g;
}
function scaleProp(x, z, ry) { // timbangan warung di meja kecil
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
  box(0.85, 0.08, 0.7, new THREE.MeshLambertMaterial({ map: tableTex }), 0, 0.72, 0, g);
  for (const [lx, lz] of [[-0.36, -0.28], [0.36, -0.28], [-0.36, 0.28], [0.36, 0.28]])
    box(0.09, 0.72, 0.09, mat('#6e4525'), lx, 0.36, lz, g);
  box(0.52, 0.14, 0.44, mat('#37474f'), 0, 0.83, 0, g);
  cyl(0.045, 0.045, 0.62, mat('#8b9299'), 0, 1.2, -0.08, g, 8);
  const dialTex = localTex(256, 256, (gg) => {
    gg.fillStyle = '#f8f2df'; gg.beginPath(); gg.arc(128, 128, 122, 0, 7); gg.fill();
    gg.strokeStyle = '#37474f'; gg.lineWidth = 8; gg.stroke();
    for (let i = 0; i <= 10; i++) { const a = Math.PI * 0.75 + i * Math.PI * 1.5 / 10;
      gg.strokeStyle = '#37474f'; gg.lineWidth = i % 5 ? 4 : 8;
      gg.beginPath(); gg.moveTo(128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92);
      gg.lineTo(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112); gg.stroke(); }
    gg.strokeStyle = '#c62828'; gg.lineWidth = 9; gg.lineCap = 'round';
    gg.beginPath(); gg.moveTo(128, 128); gg.lineTo(128 + Math.cos(-0.7) * 92, 128 + Math.sin(-0.7) * 92); gg.stroke();
  });
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24),
    new THREE.MeshLambertMaterial({ map: dialTex }));
  dial.position.set(0, 1.52, 0.02); g.add(dial);
  cyl(0.34, 0.26, 0.09, mat('#9aa1a8'), 0, 1.92, -0.08, g, 16); // piring timbangan
  return g;
}
function plantPot(x, z, s = 1, seed = 5) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g);
  cyl(0.3, 0.21, 0.46, mat('#a8542f'), 0, 0.23, 0, g, 12);
  cyl(0.33, 0.33, 0.09, mat('#8a4226'), 0, 0.48, 0, g, 12);
  const b = bush(0.33, seed); b.position.y = 0.64; g.add(b);
  return g;
}
function bicycle(x, z, ry) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
  const tire = mat('#26303a'), frame = mat('#2e6da4');
  for (const wx of [-0.72, 0.72]) {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.045, 8, 24), tire);
    wheel.position.set(wx, 0.55, 0); wheel.castShadow = true; g.add(wheel);
    for (let i = 0; i < 4; i++) {
      const spoke = cyl(0.014, 0.014, 1.0, mat('#b9c2ca'), wx, 0.55, 0, g, 5);
      spoke.rotation.z = i * Math.PI / 4; spoke.castShadow = false;
    }
  }
  const tube = (x1, y1, x2, y2) => {
    const len = Math.hypot(x2 - x1, y2 - y1);
    const t = cyl(0.04, 0.04, len, frame, (x1 + x2) / 2, (y1 + y2) / 2, 0, g, 7);
    t.rotation.z = Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2; return t;
  };
  tube(-0.72, 0.55, -0.12, 1.12); tube(-0.12, 1.12, 0.52, 1.08);
  tube(0.52, 1.08, 0.72, 0.55); tube(0.52, 1.08, -0.05, 0.5);
  tube(-0.05, 0.5, -0.72, 0.55); tube(-0.12, 1.12, -0.05, 0.5);
  box(0.42, 0.09, 0.3, mat('#4a3220'), -0.18, 1.2, 0, g);              // sadel
  const bar = cyl(0.035, 0.035, 0.62, mat('#8b9299'), 0.58, 1.24, 0, g, 7);
  bar.rotation.x = Math.PI / 2;
  box(0.55, 0.4, 0.45, mat('#a98a5f'), 0.95, 0.92, 0, g);              // keranjang depan
  const lean = cyl(0.03, 0.03, 0.75, mat('#5d4a36'), -0.05, 0.3, 0.28, g, 6);
  lean.rotation.x = 0.6;
  return g;
}
function puddle(x, z, rx, rz) {
  const g = new THREE.Group(); g.position.set(x, 0.045, z); scene.add(g);
  const water = new THREE.Mesh(new THREE.CircleGeometry(1, 26),
    new THREE.MeshPhongMaterial({ color: '#24344e', shininess: 90, specular: '#ffd9a0',
      transparent: true, opacity: 0.92 }));
  water.rotation.x = -Math.PI / 2; water.scale.set(rx, rz, 1); water.receiveShadow = true; g.add(water);
  const streak = new THREE.Mesh(new THREE.PlaneGeometry(rx * 0.34, rz * 1.5),
    new THREE.MeshBasicMaterial({ color: '#ffb45e', transparent: true, opacity: 0.4,
      blending: THREE.AdditiveBlending, depthWrite: false }));
  streak.rotation.x = -Math.PI / 2; streak.rotation.z = 0.35; streak.position.y = 0.012; g.add(streak);
  return g;
}
function litWindow(x, y, z, ry, w = 0.95, h = 1.15) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g);
  box(w + 0.16, h + 0.16, 0.08, mat('#6e4a2a'), 0, 0, 0, g);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ color: '#ffca7a' }));
  glow.position.z = 0.055; g.add(glow);
  box(0.07, h, 0.03, mat('#6e4a2a'), 0, 0, 0.07, g).castShadow = false;
  box(w, 0.07, 0.03, mat('#6e4a2a'), 0, 0, 0.07, g).castShadow = false;
  return g;
}


// ================= RUMAH KAMPUNG TAHAP 1 (denah disetujui bos) =================
// Rumah bernama sesuai denah + generik pengisi kedua sisi jalan dekat warung.
// Lokal rumah: muka +z, pintu x=-1.66, teras z 2.6..4.3, halaman z 4.3..6.4,
// pagar depan z=6.35 dengan celah gerbang di jalur pintu. Skala 1.38-1.45
// -> pintu 2.97-3.12, jelas lebih tinggi dari tokoh v3 (2.52-2.82).
const sengTex = localTex(256, 256, (g) => {
  g.fillStyle = '#8d979e'; g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) {
    const gr = g.createLinearGradient(x, 0, x + 32, 0);
    gr.addColorStop(0, '#6f7a81'); gr.addColorStop(0.45, '#aeb8bd');
    gr.addColorStop(0.75, '#7e8a91'); gr.addColorStop(1, '#5f6a71');
    g.fillStyle = gr; g.fillRect(x, 0, 32, 256);
  }
  const rnd = seeded(606);
  for (let i = 0; i < 260; i++) { // karat/noda seng tua
    g.fillStyle = `rgba(140,84,48,${0.08 + rnd() * 0.22})`;
    g.beginPath(); g.ellipse(rnd() * 256, rnd() * 256, 3 + rnd() * 14, 2 + rnd() * 7, 0, 0, 7); g.fill();
  }
  g.fillStyle = 'rgba(52,60,66,.55)'; g.fillRect(0, 126, 256, 4);
}, 4, 2);
function sengRoof(g, w, d, h, wall) {
  // atap pelana seng Pak Hendra: dua panel miring bertemu bubungan tertutup,
  // eaves menaungi dinding depan/belakang, segitiga gable menutup sisi.
  const seng = new THREE.MeshLambertMaterial({ map: sengTex });
  for (const s of [-1, 1]) {
    const panel = box(w + 1.5, 0.13, 3.85, seng, 0, h + 1.22, s * 1.52, g);
    panel.rotation.x = s * 0.60;
    box(w + 1.5, 0.16, 0.14, mat('#5f6a71'), 0, h + 0.34, s * (d / 2 + 0.78), g); // lisplang eaves
  }
  const ridge = cyl(0.13, 0.13, w + 1.5, mat('#6f7a81'), 0, h + 2.18, 0, g, 9);
  ridge.rotation.z = Math.PI / 2;
  for (const sx of [-1, 1]) {
    const shape = new THREE.Shape();
    shape.moveTo(-d / 2, 0); shape.lineTo(d / 2, 0); shape.lineTo(0, 1.92); shape.closePath();
    const gable = new THREE.Mesh(new THREE.ShapeGeometry(shape),
      new THREE.MeshLambertMaterial({ color: wall, side: THREE.DoubleSide }));
    gable.rotation.y = Math.PI / 2;
    gable.position.set(sx * (w / 2 - 0.02), h + 0.3, 0);
    gable.castShadow = gable.receiveShadow = true; g.add(gable);
  }
}
function localPot(g, x, z, s = 1, seed = 5) {
  cyl(0.24 * s, 0.17 * s, 0.4 * s, mat('#b85c38'), x, 0.2 * s, z, g, 10);
  const b = bush(0.30 * s, seed); b.position.set(x, 0.42 * s, z); g.add(b);
}
function benchProp(g, x, z, ry = 0, col = '#7c5a38') {
  const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = ry; g.add(b);
  box(1.7, 0.11, 0.46, mat(col), 0, 0.48, 0, b);
  box(1.7, 0.42, 0.09, mat(col), 0, 0.82, -0.24, b).rotation.x = -0.12;
  for (const lx of [-0.72, 0.72]) box(0.11, 0.48, 0.4, mat('#5d4326'), lx, 0.24, 0, b);
  return b;
}
function porchLampProp(g, x, y, z) {
  cyl(0.025, 0.025, 0.34, mat('#2e3a42'), x, y + 0.2, z, g, 6);
  sph(0.13, new THREE.MeshBasicMaterial({ color: '#ffe2a0' }), x, y, z, g, 12).castShadow = false;
  const glow = fogPuff('#ffb45e', 1.7, 1.7, 0.42); glow.position.set(x, y, z + 0.1); g.add(glow);
}
function kampungHouse(cfg) {
  const { x, z, ry, wall, roof, seed, scale = 1.4, kind = 'generic', lit = false } = cfg;
  const g = new THREE.Group();
  const base = house({ wall, roof, seed, porch: true, antenna: seed % 3 === 0,
                       bareRoof: kind === 'hendra' });
  g.add(base);
  if (kind === 'hendra') sengRoof(g, 6.4, 5.2, 3.5, wall);
  // halaman depan bertekstur + jalur batu dari gerbang ke pintu
  // Halaman depan kecil dan rapi: lebar persis plot rumah (tidak melebar ke
  // plot tetangga), pagar rendah di garis yang sama untuk semua rumah.
  const yardM = new THREE.Mesh(new THREE.BoxGeometry(6.7, 0.07, 1.25),
    new THREE.MeshLambertMaterial({ map: yardTex }));
  yardM.position.set(0, 0.015, 4.62); yardM.receiveShadow = true; g.add(yardM);
  for (let i = 0; i < 4; i++) { // jalur batu lurus gerbang -> teras/pintu
    const st = cyl(0.32, 0.38, 0.07, mat(i % 2 ? '#8d8574' : '#7d7462'),
      -1.66, 0.06, 4.38 + i * 0.21, g, 9);
    st.scale.z = 0.72;
  }
  // pagar rendah dua segmen sejajar garis jalan, celah gerbang di jalur pintu
  for (const [fx, len] of [[-2.83, 0.94], [1.17, 4.26]]) {
    const f = fence(len, seed + fx * 10);
    f.position.set(fx, 0, 5.15); f.scale.set(1, 0.68, 1); g.add(f);
  }
  for (const gx of [-2.36, -0.96]) // tiang gerbang
    box(0.14, 1.12, 0.14, mat('#6e4f30'), gx, 0.56, 5.15, g);
  // jemuran di belakang rumah, tidak di halaman depan / tepi jalan
  const cl = clothesline(3.4);
  cl.position.set(2.15, 0, -3.55); cl.scale.setScalar(0.68);
  g.add(cl); CLOTHESLINES.push(cl);
  localPot(g, -2.95, 4.5, 0.9, seed + 2); localPot(g, 2.85, 4.45, 1.0, seed + 6);
  porchLampProp(g, -0.55, 2.62, 4.05);
  if (lit) { // jendela muka menyala sebagian, tidak seragam
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.02),
      new THREE.MeshBasicMaterial({ color: '#ffca7a' }));
    glow.position.set(1.73, 2.33, 2.72); g.add(glow);
    box(0.06, 1.02, 0.03, mat('#6e4a2a'), 1.73, 2.33, 2.75, g).castShadow = false;
    box(0.92, 0.06, 0.03, mat('#6e4a2a'), 1.73, 2.33, 2.75, g).castShadow = false;
  }
  // ---- prop khas penghuni (ciri pembeda terbaca di HP) ----
  if (kind === 'galih') {
    benchProp(g, 1.35, 3.75, 0);                                  // bangku teras
    box(0.95, 0.08, 0.62, mat('#6e4525'), 0.15, 0.62, 3.8, g);    // meja catatan
    for (const [lx, lz] of [[-0.38, -0.22], [0.38, -0.22], [-0.38, 0.22], [0.38, 0.22]])
      box(0.08, 0.62, 0.08, mat('#5d4326'), 0.15 + lx, 0.31, 3.8 + lz, g);
    const nb = box(0.52, 0.05, 0.38, mat('#f4ead2'), 0.1, 0.69, 3.78, g); // buku hitungan
    nb.rotation.y = 0.25;
    box(0.54, 0.02, 0.4, mat('#2e5aa8'), 0.1, 0.665, 3.78, g).rotation.y = 0.25;
    const mango = leafyTree(4.3, 31); mango.position.set(-2.75, 0, -3.7); g.add(mango); // sudut belakang, tidak menutupi jalan/papan
  } else if (kind === 'hendra') {
    benchProp(g, 1.5, 3.8, 0, '#6e5636');
    // radio tua di meja kecil teras: badan kayu, speaker, dial, antena miring
    box(0.62, 0.06, 0.44, mat('#5d4326'), 0.35, 0.58, 3.85, g);
    for (const lx of [-0.24, 0.24]) box(0.07, 0.58, 0.36, mat('#4c3822'), 0.35 + lx, 0.29, 3.85, g);
    box(0.78, 0.5, 0.34, mat('#8a5a33'), 0.35, 0.87, 3.85, g);
    cyl(0.17, 0.17, 0.04, mat('#3a2c1c'), 0.16, 0.87, 4.04, g, 16).rotation.x = Math.PI / 2;
    box(0.3, 0.16, 0.03, mat('#f4ead2'), 0.56, 0.98, 4.04, g).castShadow = false;
    for (const kx of [0.48, 0.64]) cyl(0.045, 0.045, 0.05, mat('#d9a441'), kx, 0.74, 4.05, g, 10).rotation.x = Math.PI / 2;
    const ant = cyl(0.016, 0.016, 1.25, mat('#c9cdd2'), 0.78, 1.55, 3.8, g, 6);
    ant.rotation.z = -0.55;
    for (let i = 0; i < 4; i++) localPot(g, -2.4 + i * 0.6, 4.78, 0.58, 80 + i * 3); // pot berjejer rapi di dalam pagar
  } else if (kind === 'lastri') {
    benchProp(g, 1.3, 3.8, 0, '#7a4a5e');
    const basket = cyl(0.34, 0.26, 0.42, mat('#b98d4f'), -0.5, 0.21, 4.15, g, 12); // tas belanja anyaman
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.03, 7, 18, Math.PI), mat('#8a6a3b'));
    handle.position.set(-0.5, 0.44, 4.15); handle.castShadow = true; g.add(handle);
    for (let i = 0; i < 5; i++) localPot(g, 2.15 + (i % 3) * 0.55, 4.5 + Math.floor(i / 3) * 0.42, 0.8, 91 + i * 4);
  } else if (kind === 'rani') {
    // koper besar perantau masih di teras + kardus
    const suit = box(0.72, 1.0, 0.3, mat('#7a3b4f'), 0.55, 0.52, 3.95, g);
    suit.rotation.z = 0.06;
    box(0.74, 0.1, 0.32, mat('#5e2c3c'), 0.55, 0.52, 3.95, g).rotation.z = 0.06;
    box(0.34, 0.07, 0.07, mat('#3a2c1c'), 0.55, 1.08, 3.95, g);
    box(0.62, 0.52, 0.52, mat('#b98d5f'), 1.45, 0.27, 4.0, g).rotation.y = 0.2;
    benchProp(g, -2.6, 3.85, 0.15);
  } else if (kind === 'dimas') {
    // layangan kuning tersandar pagar + gelasan, bola di halaman
    const kite = new THREE.Group(); kite.position.set(2.35, 0.8, 4.92); kite.rotation.set(-0.28, 0.3, 0.5); g.add(kite);
    const diamond = new THREE.Mesh(new THREE.CircleGeometry(0.52, 4),
      new THREE.MeshLambertMaterial({ color: '#f2c21b', side: THREE.DoubleSide }));
    diamond.scale.y = 1.35; diamond.castShadow = true; kite.add(diamond);
    box(0.045, 1.32, 0.03, mat('#8a6a3b'), 0, 0, 0.02, kite);
    box(0.96, 0.045, 0.03, mat('#8a6a3b'), 0, 0.08, 0.02, kite);
    cyl(0.16, 0.16, 0.24, mat('#b98d4f'), 1.75, 0.13, 4.78, g, 12).rotation.z = Math.PI / 2;
    sph(0.3, mat('#e8e2d4'), -2.7, 0.3, 4.68, g, 14);
    sph(0.3, mat('#2e2a26'), -2.62, 0.42, 4.82, g, 8).scale.set(0.55, 0.55, 0.55);
  } else if (kind === 'painem') {
    benchProp(g, 1.35, 3.8, 0, '#7a3a4a');
    box(0.72, 0.09, 0.52, mat('#ffffff'), 1.15, 0.58, 3.78, g);   // mukena putih terlipat di bangku
    box(0.72, 0.3, 0.07, mat('#f2ece0'), 1.15, 0.42, 4.02, g);
    const sajadah = cyl(0.11, 0.11, 0.78, mat('#2e7a52'), 1.85, 0.62, 3.8, g, 10); // sajadah tergulung
    sajadah.rotation.z = Math.PI / 2;
    box(0.5, 0.07, 0.36, mat('#8a5a3b'), 0.15, 0.66, 3.82, g);    // buku pengajian di meja kecil
    box(0.7, 0.06, 0.48, mat('#6e4525'), 0.15, 0.6, 3.82, g);
    for (const lx of [-0.28, 0.28]) box(0.07, 0.6, 0.4, mat('#5d4326'), 0.15 + lx, 0.3, 3.82, g);
    const bkP = bucket('#2e7ab8', 0.3, 0.46); bkP.position.set(-0.65, 0, 4.35); g.add(bkP); // ember sumur di teras
    const namaP = signBoard(['BU PAINEM'], 1.25, 0.42, '#8a5a3b', '#fff6dc');
    namaP.position.set(1.7, 1.12, 5.24);
    namaP.material = new THREE.MeshBasicMaterial({ map: namaP.material.map }); g.add(namaP);
    for (let i = 0; i < 3; i++) localPot(g, 2.3 + i * 0.55, 4.72, 0.75, 121 + i * 4);
  } else if (kind === 'dedi') {
    benchProp(g, 1.35, 3.8, 0, '#4a5a63');
    // helm montir di bangku + kotak perkakas + ban cadangan tersandar teras
    const helm = sph(0.3, mat('#c63a2e'), 0.95, 0.66, 3.8, g, 14); helm.scale.y = 0.78;
    box(0.62, 0.1, 0.44, mat('#26303a'), 0.95, 0.56, 3.8, g);
    box(0.78, 0.36, 0.42, mat('#37474f'), 1.95, 0.2, 4.15, g);   // toolbox di teras
    box(0.5, 0.07, 0.09, mat('#e8762a'), 1.95, 0.43, 4.15, g);
    const spare = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.15, 10, 22), mat('#22262a'));
    spare.position.set(-2.55, 0.46, 4.35); spare.rotation.set(0.12, 0.35, 0);
    spare.castShadow = spare.receiveShadow = true; g.add(spare);
    cyl(0.09, 0.11, 0.42, mat('#5f7d94'), -0.55, 0.21, 4.3, g, 10); // jeriken oli kecil
    const namaD = signBoard(['MAS DEDI'], 1.25, 0.42, '#37474f', '#ffd9a0');
    namaD.position.set(1.7, 1.12, 5.24);
    namaD.material = new THREE.MeshBasicMaterial({ map: namaD.material.map }); g.add(namaD);
    for (let i = 0; i < 3; i++) localPot(g, 2.35 + i * 0.5, 4.72, 0.72, 301 + i * 4);
  } else if (kind === 'tini') {
    benchProp(g, 1.35, 3.8, 0, '#3f6b8a');
    // tumpukan buku + tas kain guru di bangku teras, kotak kacamata di meja
    box(0.52, 0.09, 0.38, mat('#2e6b8a'), 1.05, 0.6, 3.78, g).rotation.y = 0.12;
    box(0.48, 0.08, 0.35, mat('#c62828'), 1.07, 0.69, 3.79, g).rotation.y = -0.08;
    box(0.44, 0.07, 0.32, mat('#f2c21b'), 1.05, 0.77, 3.78, g).rotation.y = 0.2;
    box(0.56, 0.62, 0.3, mat('#e8dcc0'), 1.85, 0.62, 3.82, g);   // tas kain berisi buku
    box(0.58, 0.1, 0.32, mat('#a85a3a'), 1.85, 0.95, 3.82, g);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 7, 16, Math.PI), mat('#a85a3a'));
    strap.position.set(1.85, 0.98, 3.82); strap.castShadow = true; g.add(strap);
    box(0.62, 0.06, 0.46, mat('#6e4525'), 0.1, 0.6, 3.82, g);    // meja kecil teras
    for (const lx of [-0.24, 0.24]) box(0.07, 0.6, 0.38, mat('#5d4326'), 0.1 + lx, 0.3, 3.82, g);
    box(0.4, 0.07, 0.16, mat('#37474f'), 0.02, 0.67, 3.8, g).rotation.y = 0.3; // kotak kacamata
    box(0.46, 0.06, 0.34, mat('#f4ead2'), 0.28, 0.66, 3.86, g).rotation.y = -0.15; // buku absen
    const namaT = signBoard(['BU TINI'], 1.25, 0.42, '#2e5a3c', '#fff6dc');
    namaT.position.set(1.7, 1.12, 5.24);
    namaT.material = new THREE.MeshBasicMaterial({ map: namaT.material.map }); g.add(namaT);
    for (let i = 0; i < 4; i++) localPot(g, 2.2 + i * 0.52, 4.72, 0.7, 401 + i * 4);
  } else {
    benchProp(g, 1.35, 3.8, (seed % 5 - 2) * 0.06);
    if (seed % 2) { const bk3 = bucket('#37474f', 0.3, 0.46); bk3.position.set(-0.6, 0, 4.3); g.add(bk3); }
  }
  g.scale.setScalar(scale);
  g.position.set(x, 0, z); g.rotation.y = ry;
  scene.add(g);
  return g;
}


// ================= POS RONDA + KENTONGAN (denah: mulut gang jembatan) =================
// Pos di sudut timur-laut mulut gang: timur jalan utama, utara gang
// jembatan, utara warung. Gang timur bersih z -18,1..-15,5 menuju
// jembatan/sungai; jalan utama koridor bersih tidak disentuh.
// Lokal pos: x timur, z selatan; muka terbuka barat (jalan) + selatan (gang).
function posRonda() {
  const g = new THREE.Group(); g.position.set(2.9, 0, -19.9); scene.add(g);
  const wood = mat('#7c5a38'), woodDark = mat('#5d4326'), woodLight = mat('#9a7448');
  const plankTex = localTex(256, 256, (gg) => {
    gg.fillStyle = '#8a653f'; gg.fillRect(0, 0, 256, 256);
    const rnd = seeded(314);
    for (let i = 0; i < 6; i++) {
      gg.fillStyle = `rgba(${110 + rnd() * 40 | 0},${76 + rnd() * 26 | 0},42,.55)`;
      gg.fillRect(0, i * 43, 256, 41);
      gg.fillStyle = 'rgba(56,38,20,.9)'; gg.fillRect(0, i * 43 + 41, 256, 2);
      for (let j = 0; j < 7; j++) {
        gg.strokeStyle = `rgba(84,56,30,${0.25 + rnd() * 0.3})`; gg.lineWidth = 1.6;
        const y = i * 43 + 6 + rnd() * 32;
        gg.beginPath(); gg.moveTo(0, y); gg.bezierCurveTo(80, y + rnd() * 5 - 2, 170, y + rnd() * 5 - 2, 256, y); gg.stroke();
      }
    }
  }, 2, 2);
  const plank = new THREE.MeshLambertMaterial({ map: plankTex });
  // panggung kayu rendah + anak tangga barat dan selatan (dari gang)
  box(4.1, 0.28, 3.9, plank, 0, 0.14, 0, g);
  box(4.3, 0.1, 4.1, woodDark, 0, 0.03, 0, g);
  box(0.62, 0.14, 1.3, plank, -2.32, 0.07, 0.95, g);          // tangga barat
  box(1.3, 0.14, 0.62, plank, -1.15, 0.07, 2.22, g);          // tangga selatan dari gang
  // tiang kayu 6: sudut + tengah muka barat/selatan
  for (const [px, pz] of [[-1.85, -1.7], [1.85, -1.7], [-1.85, 1.7], [1.85, 1.7], [-1.85, 0], [0, 1.7]])
    cyl(0.11, 0.13, 3.15, woodDark, px, 0.28 + 1.57, pz, g, 9);
  // balok keliling di kepala tiang
  box(0.16, 0.2, 3.7, wood, -1.85, 3.42, 0, g);
  box(0.16, 0.2, 3.7, wood, 1.85, 3.42, 0, g);
  box(3.9, 0.2, 0.16, wood, 0, 3.42, -1.7, g);
  box(3.9, 0.2, 0.16, wood, 0, 3.42, 1.7, g);
  // atap pelana seng: bubungan utara-selatan, panel bertemu tertutup,
  // eaves menaungi semua sisi, gable papan di utara/selatan
  const seng = new THREE.MeshLambertMaterial({ map: sengTex });
  for (const sd of [-1, 1]) {
    const panel = box(2.85, 0.12, 4.9, seng, sd * 1.12, 4.18, 0, g);
    panel.rotation.z = -sd * 0.55;
    box(0.14, 0.18, 4.9, mat('#5f6a71'), sd * 2.42, 3.48, 0, g); // lisplang eaves
  }
  const ridge = cyl(0.13, 0.13, 4.95, mat('#6f7a81'), 0, 4.9, 0, g, 9);
  ridge.rotation.x = Math.PI / 2;
  for (const gz of [-1.72, 1.72]) {
    const shape = new THREE.Shape();
    shape.moveTo(-1.95, 0); shape.lineTo(1.95, 0); shape.lineTo(0, 1.32); shape.closePath();
    const gable = new THREE.Mesh(new THREE.ShapeGeometry(shape),
      new THREE.MeshLambertMaterial({ map: plankTex, side: THREE.DoubleSide }));
    gable.position.set(0, 3.52, gz); gable.castShadow = gable.receiveShadow = true; g.add(gable);
  }
  // dinding belakang timur (papan) setengah atas terbuka; sisi utara separuh
  box(0.12, 2.2, 3.55, plank, 1.88, 1.38, 0, g);
  box(3.7, 1.15, 0.12, plank, 0, 0.86, -1.78, g);
  // pagar sandaran rendah barat (celah tangga) + selatan (celah tangga gang)
  for (const [rx, rz, len, ry] of [[-1.92, -0.95, 1.6, Math.PI / 2], [0.95, 1.82, 1.9, 0]]) {
    const rail = new THREE.Group(); rail.position.set(rx, 0, rz); rail.rotation.y = ry; g.add(rail);
    box(len, 0.09, 0.09, woodLight, 0, 1.12, 0, rail);
    box(len, 0.07, 0.07, wood, 0, 0.72, 0, rail);
    for (let i = 0; i <= 4; i++) box(0.08, 0.86, 0.08, woodDark, -len / 2 + i * len / 4, 0.7, 0, rail);
  }
  // bale/bangku panjang L: sepanjang dinding timur + utara
  box(0.85, 0.14, 3.3, plank, 1.32, 0.72, 0, g);
  box(2.6, 0.14, 0.8, plank, -0.25, 0.72, -1.32, g);
  for (const [lx, lz] of [[1.32, -1.45], [1.32, 1.45], [-1.35, -1.32], [0.75, -1.32]])
    box(0.72, 0.46, 0.72, woodDark, lx, 0.5, lz, g);
  // sarung kotak tersampir di bale timur
  const sarungTex = localTex(256, 256, (gg) => {
    gg.fillStyle = '#3f6d45'; gg.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 256; i += 32) {
      gg.fillStyle = 'rgba(244,234,210,.75)'; gg.fillRect(i, 0, 5, 256); gg.fillRect(0, i, 256, 5);
      gg.fillStyle = 'rgba(30,52,34,.8)'; gg.fillRect(i + 14, 0, 9, 256); gg.fillRect(0, i + 14, 256, 9);
    }
  }, 1, 1);
  const sarung = box(0.92, 0.1, 1.25, new THREE.MeshLambertMaterial({ map: sarungTex }), 1.3, 0.84, 0.95, g);
  sarung.rotation.y = 0.08;
  box(0.92, 0.55, 0.08, new THREE.MeshLambertMaterial({ map: sarungTex }), 1.3, 0.56, 1.56, g);
  // meja kecil tengah-utara: catur + dua gelas kopi + teko
  box(1.25, 0.09, 0.95, new THREE.MeshLambertMaterial({ map: tableTex }), -0.15, 0.98, -0.55, g);
  for (const [lx, lz] of [[-0.52, -0.36], [0.52, -0.36], [-0.52, 0.36], [0.52, 0.36]])
    box(0.09, 0.7, 0.09, woodDark, -0.15 + lx, 0.63, -0.55 + lz, g);
  const chessTex = localTex(256, 256, (gg) => {
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      gg.fillStyle = (i + j) % 2 ? '#5d4326' : '#e8dcc0'; gg.fillRect(i * 32, j * 32, 32, 32);
    }
  });
  box(0.72, 0.05, 0.72, new THREE.MeshLambertMaterial({ map: chessTex }), -0.28, 1.05, -0.55, g);
  for (let i = 0; i < 8; i++) { // bidak catur sederhana dua kubu
    cyl(0.035, 0.05, 0.13, mat(i < 4 ? '#f2ead8' : '#2c2620'),
      -0.55 + (i % 4) * 0.18, 1.14, -0.78 + Math.floor(i / 4) * 0.42, g, 8);
  }
  for (const [gx, gz] of [[0.32, -0.82], [0.38, -0.28]]) { // gelas kopi di meja
    cyl(0.11, 0.09, 0.03, mat('#e8e2d4'), gx, 1.04, gz, g, 12);
    cyl(0.085, 0.07, 0.16, mat('#4a2c17'), gx, 1.13, gz, g, 12);
  }
  const teko = sph(0.19, mat('#8b9299'), 0.42, 1.16, -0.55, g, 12); teko.scale.y = 0.85;
  cyl(0.035, 0.05, 0.22, mat('#8b9299'), 0.6, 1.22, -0.55, g, 7).rotation.z = -0.8;
  // papan jadwal ronda di dinding belakang, terbaca dari jalan
  const jadwal = signBoard(['JADWAL RONDA', 'SENIN HENDRA', 'RABU GALIH', 'JUMAT DEDI'],
    1.65, 1.25, '#f4ead2', '#3a2c1c');
  jadwal.position.set(1.8, 2.35, -0.55); jadwal.rotation.y = -Math.PI / 2;
  jadwal.material = new THREE.MeshBasicMaterial({ map: jadwal.material.map }); g.add(jadwal);
  box(0.07, 1.4, 1.8, woodDark, 1.86, 2.35, -0.55, g);
  // papan pengumuman di dinding utara
  const umum = signBoard(['PENGUMUMAN', 'KERJA BAKTI', 'MINGGU PAGI'], 1.35, 1.0, '#eef3e4', '#2e4a2e');
  umum.position.set(-0.7, 2.3, -1.7);
  umum.material = new THREE.MeshBasicMaterial({ map: umum.material.map }); g.add(umum);
  box(1.5, 1.15, 0.07, woodDark, -0.7, 2.3, -1.76, g);
  // jam dinding di dinding belakang selatan jadwal
  const clockTex = localTex(256, 256, (gg) => {
    gg.fillStyle = '#f8f2df'; gg.beginPath(); gg.arc(128, 128, 120, 0, 7); gg.fill();
    gg.strokeStyle = '#3a2c1c'; gg.lineWidth = 10; gg.stroke();
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      gg.lineWidth = i % 3 ? 5 : 10; gg.beginPath();
      gg.moveTo(128 + Math.cos(a) * 94, 128 + Math.sin(a) * 94);
      gg.lineTo(128 + Math.cos(a) * 110, 128 + Math.sin(a) * 110); gg.stroke();
    }
    gg.lineCap = 'round'; gg.lineWidth = 13; gg.beginPath();
    gg.moveTo(128, 128); gg.lineTo(128 + Math.cos(-2.2) * 62, 128 + Math.sin(-2.2) * 62); gg.stroke();
    gg.lineWidth = 9; gg.beginPath();
    gg.moveTo(128, 128); gg.lineTo(128 + Math.cos(0.5) * 88, 128 + Math.sin(0.5) * 88); gg.stroke();
  });
  const clock = new THREE.Mesh(new THREE.CircleGeometry(0.34, 24),
    new THREE.MeshLambertMaterial({ map: clockTex }));
  clock.position.set(1.8, 2.55, 1.05); clock.rotation.y = -Math.PI / 2; g.add(clock);
  cyl(0.37, 0.37, 0.06, woodDark, 1.84, 2.55, 1.05, g, 20).rotation.z = Math.PI / 2;
  // papan nama POS RONDA di balok muka barat, menghadap jalan
  const nama = signBoard(['POS RONDA'], 1.9, 0.52, '#2e5a3a', '#fff6dc');
  nama.position.set(-2.02, 3.08, -1.05); nama.rotation.y = -Math.PI / 2;
  nama.material = new THREE.MeshBasicMaterial({ map: nama.material.map }); g.add(nama);
  box(0.08, 0.64, 2.05, woodDark, -1.95, 3.08, -1.05, g);
  // lampu gantung hangat tengah pos + cahaya praktisnya
  cyl(0.025, 0.025, 0.55, mat('#2e3a42'), -0.2, 3.25, -0.2, g, 6);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.34, 14), mat('#2e5a3a'));
  shade.position.set(-0.2, 2.98, -0.2); shade.castShadow = true; g.add(shade);
  sph(0.16, new THREE.MeshBasicMaterial({ color: '#ffe2a0' }), -0.2, 2.84, -0.2, g, 12).castShadow = false;
  const glow = fogPuff('#ffb45e', 3.6, 3.6, 0.5); glow.position.set(-0.2, 2.84, -0.2); g.add(glow);
  const pl = new THREE.PointLight('#ffb45e', 34, 17, 1.9);
  pl.position.set(-0.2, 2.8, -0.2); g.add(pl);
  // ---- KENTONGAN bambu tergantung di sudut barat-selatan (mulut gang):
  // terbaca dari jalan, gang, dan wide; pemukul tergantung di sampingnya ----
  const ken = new THREE.Group(); ken.position.set(-1.5, 0, 2.05); g.add(ken);
  const bracket = cyl(0.05, 0.05, 0.85, woodDark, -1.68, 3.48, 1.88, g, 7);
  bracket.rotation.set(0.9, 0, 0.55); // lengan gantung dari tiang sudut
  const bambooTex = localTex(256, 256, (gg) => {
    const gr = gg.createLinearGradient(0, 0, 256, 0);
    gr.addColorStop(0, '#a98a4f'); gr.addColorStop(0.35, '#d9bc7a');
    gr.addColorStop(0.62, '#c4a55e'); gr.addColorStop(1, '#8a6f3e');
    gg.fillStyle = gr; gg.fillRect(0, 0, 256, 256);
    const rnd = seeded(88);
    for (let i = 0; i < 90; i++) {
      gg.strokeStyle = `rgba(122,94,46,${0.18 + rnd() * 0.25})`; gg.lineWidth = 2;
      const x = rnd() * 256; gg.beginPath(); gg.moveTo(x, 0); gg.lineTo(x + rnd() * 6 - 3, 256); gg.stroke();
    }
    for (const y of [42, 128, 214]) { // ruas bambu
      gg.fillStyle = 'rgba(96,72,36,.85)'; gg.fillRect(0, y, 256, 9);
      gg.fillStyle = 'rgba(240,220,170,.7)'; gg.fillRect(0, y + 9, 256, 4);
    }
  }, 1, 1);
  const bamboo = new THREE.MeshLambertMaterial({ map: bambooTex, emissive: '#33240e' });
  const pts = [[0.02, 0], [0.16, 0.02], [0.21, 0.18], [0.23, 0.55], [0.21, 0.92],
               [0.17, 1.1], [0.1, 1.18], [0.02, 1.2]].map(([a, b]) => new THREE.Vector2(a, b));
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), bamboo);
  body.position.y = 1.92; body.castShadow = body.receiveShadow = true; ken.add(body);
  // celah bunyi kentongan menghadap barat-selatan (jalan + gang)
  const slit = box(0.045, 0.72, 0.1, mat('#2c1f12'), -0.14, 2.5, 0.14, ken);
  slit.rotation.y = Math.PI / 4;
  for (const ry of [2.06, 2.98]) { // ikatan rotan atas/bawah
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.032, 8, 20), mat('#6e4f30'));
    band.position.y = ry; band.rotation.x = Math.PI / 2; band.castShadow = true; ken.add(band);
  }
  // tali gantung dari balok sudut ke leher kentongan
  const rope = cyl(0.028, 0.028, 0.42, mat('#8a6a3b'), 0, 3.3, 0, ken, 7);
  rope.rotation.z = 0.1;
  const knot = sph(0.07, mat('#6e4f30'), 0, 3.12, 0, ken, 9);
  // pemukul kayu tergantung tali di samping kentongan
  const striker = new THREE.Group(); striker.position.set(0.42, 0, 0.3); ken.add(striker);
  cyl(0.02, 0.02, 0.5, mat('#8a6a3b'), 0, 3.18, 0, striker, 6);
  const stick = cyl(0.045, 0.055, 0.72, mat('#a98a5f'), 0.03, 2.58, 0, striker, 9);
  stick.rotation.z = 0.12;
  sph(0.085, mat('#8a6a3b'), 0.075, 2.24, 0, striker, 10);
  // pot aksen kecil di sudut halaman pos, tidak di gang/jalan
  localPot(g, -2.35, -1.85, 0.9, 131); localPot(g, 2.3, 2.15, 0.8, 137);
  return g;
}
function gangJembatan() {
  // gang tanah timur dari mulut pos menuju jembatan/sungai: bersih,
  // tepi lurus, tidak menutupi jalan utama (mulai di bahu timur jalan)
  const gang = dirtRoad(23.5, 2.6);
  gang.position.set(10.75, 0.055, -16.8); scene.add(gang);
  for (const ez of [-18.12, -15.48])
    box(22.2, 0.035, 0.1, mat('#cbb590'), 10.4, 0.07, ez, scene).castShadow = false;
  for (let i = 0; i < 13; i++) // batu pijakan tepi gang, rapi dua sisi
    for (const ez of [-18.35, -15.25]) {
      const st = cyl(0.26, 0.32, 0.07, mat(i % 2 ? '#8d8574' : '#7d7462'),
        1.2 + i * 1.75, 0.05, ez, scene, 9);
      st.scale.z = 0.75;
    }
  // pagar garis timur di depan pos (celah gerbang), gang tetap terbuka
  const f = fence(2.5, 141); f.position.set(0.15, 0, -20.55);
  f.rotation.y = Math.PI / 2; f.scale.set(1, 0.68, 1); scene.add(f);
  for (const gz of [-19.3, -18.15]) box(0.15, 1.15, 0.15, mat('#6e4f30'), 0.15, 0.57, gz, scene);
  // papan penunjuk gang di sudut selatan mulut gang, menghadap jalan
  const post = cyl(0.06, 0.08, 2.5, mat('#6e4f30'), 0.55, 1.25, -15.15, scene, 8);
  const sign = signBoard(['KE JEMBATAN'], 1.55, 0.44, '#6e4a2a', '#fff6dc');
  sign.position.set(0.55, 2.25, -15.15); sign.rotation.y = -Math.PI / 2; scene.add(sign);
  box(0.07, 0.56, 1.68, mat('#5d4326'), 0.62, 2.25, -15.15, scene);
  // rumpun bambu jauh di ujung gang (arah sungai), latar saja
  for (let i = 0; i < 7; i++) {
    const bx = 21.6 + (i % 3) * 0.55, bz = -20.4 + Math.floor(i / 3) * 0.8;
    const stalk = cyl(0.06, 0.09, 5.2 + (i % 3), mat('#5d8a4a'), bx, 2.6, bz, scene, 7);
    stalk.rotation.z = (i % 3 - 1) * 0.06;
    const tuft = bush(0.85, 150 + i * 3); tuft.position.set(bx, 4.6 + (i % 3) * 0.5, bz); scene.add(tuft);
  }
  fogBank('#b7c7de', 4, 9, 2.4, 0.26, 29, 20.5, 1.3, -16.8); // kabut ujung gang arah sungai
}


// ================= MUSALA + RUMAH PAK WIRYO (gang jembatan) =================
// Musala sisi utara gang, timur pos ronda, sebelum sungai; serambi
// menghadap selatan ke gang, pagar rendah sejajar gang (garis z=-18,55),
// gang tetap koridor bersih. Lokal musala: muka +z (selatan).
function archPanel(w, h, material) {
  const sh = new THREE.Shape(), r = w / 2;
  sh.moveTo(-r, 0); sh.lineTo(-r, h - r);
  sh.absarc(0, h - r, r, Math.PI, 0, true);
  sh.lineTo(r, 0); sh.closePath();
  const m = new THREE.Mesh(new THREE.ShapeGeometry(sh, 20), material);
  m.castShadow = false; m.receiveShadow = true; return m;
}
function musala() {
  // tanah halaman sisi utara gang di bawah musala + rumah Wiryo
  const strip = new THREE.Mesh(new THREE.BoxGeometry(25, 0.05, 9.4),
    new THREE.MeshLambertMaterial({ map: yardTex }));
  strip.position.set(11.5, -0.02, -22.9); strip.receiveShadow = true; scene.add(strip);
  const g = new THREE.Group(); g.position.set(10.6, 0, -23.6); scene.add(g);
  const green = mat('#2e7a4a'), greenDark = mat('#1f5a36'), cream = mat('#eef3e4');
  box(7.7, 0.35, 5.5, mat('#b9a888'), 0, 0.17, 0, g);                 // fondasi
  box(7.2, 3.3, 5.0, cream, 0, 2.0, 0, g);                            // ruang utama putih-hijau muda
  box(7.28, 1.05, 5.08, green, 0, 0.87, 0, g);                        // lis bawah hijau
  box(7.28, 0.22, 5.08, green, 0, 3.52, 0, g);                        // lis atas hijau
  for (const px of [-3.55, 3.55]) for (const pz of [-2.45, 2.45])
    box(0.3, 3.3, 0.3, greenDark, px, 2.0, pz, g);                    // pilaster sudut
  // serambi terbuka: platform ubin, tiang, atap miring menaungi
  box(7.2, 0.22, 1.75, mat('#7d9b8e'), 0, 0.11, 3.35, g);
  box(1.9, 0.12, 0.5, mat('#6b8a7d'), 0, 0.06, 4.42, g);              // anak tangga serambi
  for (const px of [-3.3, -1.1, 1.1, 3.3]) {
    cyl(0.11, 0.13, 2.85, greenDark, px, 1.64, 4.02, g, 10);
    box(0.34, 0.16, 0.34, green, px, 3.12, 4.02, g);
    box(0.34, 0.2, 0.34, green, px, 0.3, 4.02, g);
  }
  const porchRoof = box(8.0, 0.14, 2.45, greenDark, 0, 3.38, 3.3, g);
  porchRoof.rotation.x = 0.17;
  box(8.0, 0.2, 0.1, green, 0, 3.16, 4.48, g);                        // lisplang serambi
  // atap bertingkat kecil + kubah hijau + bulan sabit emas
  box(8.35, 0.18, 6.15, greenDark, 0, 3.72, 0, g);                    // eaves tingkat bawah
  const roof1 = new THREE.Mesh(new THREE.ConeGeometry(1, 1.55, 4, 1),
    mat('#2e7a4a', { flatShading: true }));
  roof1.rotation.y = Math.PI / 4; roof1.scale.set(6.2, 1, 4.65);
  roof1.position.y = 4.58; roof1.castShadow = roof1.receiveShadow = true; g.add(roof1);
  box(3.5, 0.6, 2.7, cream, 0, 5.28, 0, g);                           // drum tingkat atas
  box(3.7, 0.16, 2.9, green, 0, 5.62, 0, g);
  const roof2 = new THREE.Mesh(new THREE.ConeGeometry(1, 1.05, 4, 1),
    mat('#35915a', { flatShading: true }));
  roof2.rotation.y = Math.PI / 4; roof2.scale.set(3.25, 1, 2.6);
  roof2.position.y = 6.2; roof2.castShadow = true; g.add(roof2);
  const dome = sph(0.82, mat('#1f8a5a', { flatShading: true }), 0, 6.78, 0, g, 18);
  dome.scale.y = 1.18;
  cyl(0.05, 0.07, 0.55, mat('#d9a441'), 0, 7.85, 0, g, 8);
  const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.05, 8, 22, 4.1),
    new THREE.MeshBasicMaterial({ color: '#ffd94d' }));
  crescent.position.set(0, 8.28, 0); crescent.rotation.z = 2.25; g.add(crescent);
  // toa kecil di tiang sudut depan atap, corong menghadap gang (selatan)
  cyl(0.045, 0.045, 1.7, mat('#37474f'), -3.05, 4.55, 2.25, g, 7);
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.9, 18, 1, true),
    new THREE.MeshLambertMaterial({ color: '#cfd6da', side: THREE.DoubleSide }));
  horn.position.set(-3.05, 5.42, 2.62); horn.rotation.x = -1.32;
  horn.castShadow = true; g.add(horn);
  const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.4, 18), mat('#26303a'));
  mouth.position.set(-3.05, 5.32, 3.03); mouth.rotation.x = -0.25; g.add(mouth);
  box(0.3, 0.34, 0.42, mat('#8b9299'), -3.05, 5.5, 2.08, g);          // driver toa
  // pintu lengkung tengah + jendela lengkung menyala hangat
  const doorFrame = archPanel(1.78, 2.78, cream); doorFrame.position.set(0, 0.22, 2.52); g.add(doorFrame);
  const door = archPanel(1.52, 2.56, mat('#0e4238')); door.position.set(0, 0.22, 2.55); g.add(door);
  box(0.05, 2.2, 0.03, mat('#0d3a34'), 0, 1.32, 2.58, g).castShadow = false;
  for (const kx of [-0.16, 0.16]) sph(0.06, mat('#d9a441'), kx, 1.35, 2.6, g, 9);
  for (const wx of [-2.4, 2.4]) {
    const wf = archPanel(1.3, 1.95, green); wf.position.set(wx, 1.05, 2.52); g.add(wf);
    const wg = archPanel(1.08, 1.76, new THREE.MeshBasicMaterial({ color: '#ffd9a0' }));
    wg.position.set(wx, 1.12, 2.55); g.add(wg);
    box(0.06, 1.6, 0.03, greenDark, wx, 1.85, 2.58, g).castShadow = false;
    box(1.0, 0.06, 0.03, greenDark, wx, 1.95, 2.58, g).castShadow = false;
  }
  // papan nama MUSALA di lisplang serambi + jadwal salat di dinding
  const nama = signBoard(['MUSALA'], 2.3, 0.58, '#1f5a36', '#fff6dc');
  nama.position.set(0, 3.18, 4.56);
  nama.material = new THREE.MeshBasicMaterial({ map: nama.material.map }); g.add(nama);
  const jadwal = signBoard(['JADWAL SALAT', 'SUBUH 04.30'], 1.25, 0.85, '#eef3e4', '#1f5a36');
  jadwal.position.set(-3.05, 1.95, 2.56);
  jadwal.material = new THREE.MeshBasicMaterial({ map: jadwal.material.map }); g.add(jadwal);
  // lampu gantung serambi hangat + cahaya praktis
  cyl(0.025, 0.025, 0.4, mat('#2e3a42'), 0, 3.05, 3.55, g, 6);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.32, 14), greenDark);
  shade.position.set(0, 2.82, 3.55); shade.castShadow = true; g.add(shade);
  sph(0.15, new THREE.MeshBasicMaterial({ color: '#ffe2a0' }), 0, 2.68, 3.55, g, 12).castShadow = false;
  const glow = fogPuff('#ffb45e', 3.4, 3.4, 0.5); glow.position.set(0, 2.68, 3.65); g.add(glow);
  const pl = new THREE.PointLight('#ffb45e', 32, 17, 1.9);
  pl.position.set(0, 2.65, 3.7); g.add(pl);
  // rak sandal dua tingkat di ujung barat serambi + sandal warga berjejer
  const rack = new THREE.Group(); rack.position.set(-2.6, 0.22, 3.8); g.add(rack);
  for (const [lx, lz] of [[-0.85, -0.2], [0.85, -0.2], [-0.85, 0.2], [0.85, 0.2]])
    box(0.08, 0.95, 0.08, mat('#5d4326'), lx, 0.47, lz, rack);
  for (const sy of [0.18, 0.62]) box(1.85, 0.07, 0.52, mat('#7c5a38'), 0, sy, 0, rack);
  const sandalCols = ['#2e5aa8', '#c62828', '#3f6d45', '#8a5a33', '#5d3a6b', '#37474f'];
  for (let i = 0; i < 6; i++) {
    const sx = -0.72 + (i % 3) * 0.62, sy = i < 3 ? 0.25 : 0.69;
    for (const off of [-0.11, 0.11]) {
      const sd = box(0.17, 0.05, 0.44, mat(sandalCols[i]), sx + off, sy, 0.02, rack);
      sd.rotation.y = (i % 2 ? 0.08 : -0.06);
      box(0.05, 0.07, 0.2, mat(sandalCols[i]), sx + off, sy + 0.05, -0.05, rack);
    }
  }
  for (let i = 0; i < 3; i++) // sandal di lantai serambi dekat tangga
    for (const off of [-0.11, 0.11])
      box(0.17, 0.05, 0.44, mat(sandalCols[i + 2]), -1.35 + i * 0.55 + off, 0.25, 4.05, g);
  // bedug di ujung timur serambi: badan kayu, kulit krem, dudukan
  const bedug = new THREE.Group(); bedug.position.set(2.65, 0.22, 3.55); g.add(bedug);
  for (const lx of [-0.45, 0.45]) box(0.12, 0.62, 0.7, mat('#5d4326'), lx, 0.31, 0, bedug);
  const drum = cyl(0.44, 0.44, 1.15, mat('#8a5a33'), 0, 0.95, 0, bedug, 18);
  drum.rotation.z = Math.PI / 2;
  for (const ex of [-0.59, 0.59]) {
    const skin = cyl(0.4, 0.4, 0.05, mat('#e8dcc0'), ex, 0.95, 0, bedug, 18);
    skin.rotation.z = Math.PI / 2;
  }
  const stick = cyl(0.035, 0.045, 0.62, mat('#a98a5f'), 0.75, 0.75, 0.32, bedug, 8);
  stick.rotation.z = 0.7;
  // tempat wudu sisi timur: bangku ubin, bak, tiga kran, bangku kecil
  const wudu = new THREE.Group(); wudu.position.set(4.05, 0, 0.7); g.add(wudu);
  box(0.75, 0.55, 3.3, mat('#5d8a9b'), 0, 0.28, 0, wudu);
  box(0.85, 0.1, 3.4, mat('#7db3c4'), 0, 0.6, 0, wudu);
  box(0.55, 0.28, 3.0, mat('#3d6b7d'), 0, 0.72, 0, wudu);             // bak air
  for (const tz of [-1.05, 0, 1.05]) {
    cyl(0.04, 0.04, 0.75, mat('#8b9299'), -0.42, 0.95, tz, wudu, 8);  // pipa naik dari dinding
    const spout = cyl(0.035, 0.035, 0.42, mat('#aab3ba'), -0.22, 1.3, tz, wudu, 8);
    spout.rotation.z = Math.PI / 2;
    cyl(0.03, 0.03, 0.16, mat('#aab3ba'), -0.02, 1.22, tz, wudu, 8);  // mulut kran
    sph(0.07, mat('#c62828'), -0.42, 1.38, tz, wudu, 9);              // keran putar
    box(0.42, 0.3, 0.42, mat('#7c5a38'), 0.72, 0.15, tz, wudu);      // bangku wudu
  }
  puddle(15.35, -21.6, 0.55, 1.15);                                   // genangan bawah kran
  // halaman kecil + pagar rendah sejajar gang, gerbang + jalur batu lurus
  const yardM = new THREE.Mesh(new THREE.BoxGeometry(7.9, 0.06, 1.2),
    new THREE.MeshLambertMaterial({ map: yardTex }));
  yardM.position.set(0, 0.02, 4.72); yardM.receiveShadow = true; g.add(yardM);
  for (const [fx, len] of [[-2.35, 3.0], [2.35, 3.0]]) {
    const f = fence(len, 161 + fx * 10);
    f.position.set(fx, 0, 5.05); f.scale.set(1, 0.6, 1); g.add(f);
  }
  for (const gx of [-0.88, 0.88]) box(0.15, 1.1, 0.15, greenDark, gx, 0.55, 5.05, g);
  for (let i = 0; i < 3; i++) {
    const st = cyl(0.34, 0.4, 0.07, mat(i % 2 ? '#8d8574' : '#7d7462'), 0, 0.06, 4.62 + i * 0.24, g, 9);
    st.scale.z = 0.72;
  }
  localPot(g, -3.55, 4.65, 0.9, 171); localPot(g, 3.55, 4.65, 0.9, 177);
  // kamboja kecil sudut barat halaman, aksen saja tidak menutupi fasad
  const kam = new THREE.Group(); kam.position.set(-3.45, 0, 4.35); g.add(kam);
  cyl(0.09, 0.14, 1.15, mat('#8a7a68'), 0, 0.57, 0, kam, 8);
  for (let i = 0; i < 4; i++) {
    const br = cyl(0.04, 0.06, 0.75, mat('#8a7a68'), Math.cos(i * 1.7) * 0.28, 1.35, Math.sin(i * 1.7) * 0.28, kam, 7);
    br.rotation.set(Math.sin(i * 1.7) * 0.65, 0, Math.cos(i * 1.7) * 0.65);
    sph(0.17, mat('#4a7a3a', { flatShading: true }), Math.cos(i * 1.7) * 0.52, 1.68, Math.sin(i * 1.7) * 0.52, kam, 8);
    sph(0.07, mat('#fff2f6'), Math.cos(i * 1.7) * 0.6, 1.8, Math.sin(i * 1.7) * 0.6, kam, 7).castShadow = false;
  }
  return g;
}
function rumahWiryo() {
  // rumah kecil marbot di samping timur musala, muka selatan ke gang,
  // pagar sejajar garis musala z=-18,55, gang tetap bersih.
  const g = new THREE.Group(); g.position.set(17.6, 0, -23.0); scene.add(g);
  box(4.55, 0.32, 3.95, mat('#b9a888'), 0, 0.16, 0, g);
  box(4.2, 2.6, 3.6, mat('#e6ecd8'), 0, 1.62, 0, g);
  box(4.26, 0.7, 3.66, mat('#3f7a52'), 0, 0.67, 0, g);
  box(4.95, 0.15, 4.35, mat('#5d4326'), 0, 2.98, 0, g);              // eaves
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1, 1.45, 4, 1),
    mat('#8a5a34', { flatShading: true }));
  roof.rotation.y = Math.PI / 4; roof.scale.set(4.05, 1, 3.6);
  roof.position.y = 3.78; roof.castShadow = roof.receiveShadow = true; g.add(roof);
  // teras kecil: platform, tiang, atap miring, bangku + peci + sarung
  box(4.2, 0.18, 1.15, mat('#9a8a72'), 0, 0.09, 2.35, g);
  for (const px of [-1.95, 1.95]) cyl(0.09, 0.11, 2.35, mat('#5d4326'), px, 1.35, 2.82, g, 9);
  const porchRoof = box(4.7, 0.12, 1.65, mat('#6e4a2a'), 0, 2.62, 2.35, g);
  porchRoof.rotation.x = 0.16;
  benchProp(g, 1.05, 2.45, 0, '#6e5636');
  const peci = sph(0.21, mat('#ffffff'), 0.72, 0.62, 2.45, g, 12);    // peci putih di bangku
  peci.scale.set(1, 0.62, 1);
  cyl(0.215, 0.215, 0.09, mat('#e8e2d4'), 0.72, 0.56, 2.45, g, 14);
  box(0.85, 0.07, 0.5, mat('#3f6b4f'), 1.45, 0.58, 2.45, g);         // sarung kotak terlipat
  box(0.85, 0.34, 0.06, mat('#33573f'), 1.45, 0.38, 2.68, g);
  // pintu + jendela menyala + kunci musala tergantung di samping pintu
  box(0.98, 2.14, 0.1, mat('#5d4326'), -0.95, 1.32, 1.82, g);
  box(0.84, 2.0, 0.08, mat('#14524a'), -0.95, 1.3, 1.86, g);
  sph(0.055, mat('#d9a441'), -0.62, 1.3, 1.93, g, 9);
  box(1.06, 1.16, 0.09, mat('#5d4326'), 1.05, 1.85, 1.82, g);
  const wg = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.02),
    new THREE.MeshBasicMaterial({ color: '#ffca7a' }));
  wg.position.set(1.05, 1.85, 1.88); g.add(wg);
  box(0.06, 1.02, 0.03, mat('#5d4326'), 1.05, 1.85, 1.9, g).castShadow = false;
  box(0.92, 0.06, 0.03, mat('#5d4326'), 1.05, 1.85, 1.9, g).castShadow = false;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 7, 18), mat('#c9cdd2'));
  ring.position.set(-0.22, 1.78, 1.9); ring.castShadow = true; g.add(ring);
  for (const [kx, kl] of [[-0.3, 0.3], [-0.16, 0.24]]) {
    box(0.07, kl, 0.03, mat('#d9a441'), kx, 1.52, 1.9, g);
    box(0.1, 0.07, 0.03, mat('#d9a441'), kx + 0.05, 1.42, 1.9, g);
  }
  porchLampProp(g, -0.1, 2.35, 2.95);
  const pl = new THREE.PointLight('#ffb45e', 16, 12, 1.9);
  pl.position.set(0, 2.3, 3.1); g.add(pl);
  // jemuran samping timur: koko + sarung marbot
  const cl = clothesline(2.7);
  cl.position.set(3.15, 0, 0.4); cl.rotation.y = Math.PI / 2; cl.scale.setScalar(0.6);
  g.add(cl); CLOTHESLINES.push(cl);
  const bk = bucket('#37474f', 0.3, 0.46); bk.position.set(-1.85, 0, 3.15); g.add(bk);
  localPot(g, 1.95, 3.35, 0.85, 181); localPot(g, -2.25, 3.5, 0.75, 187);
  // halaman + pagar sejajar gang + gerbang + jalur batu ke teras
  const yardM = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.06, 1.7),
    new THREE.MeshLambertMaterial({ map: yardTex }));
  yardM.position.set(0, 0.02, 3.72); yardM.receiveShadow = true; g.add(yardM);
  for (const [fx, len] of [[-1.72, 2.35], [1.72, 2.35]]) {
    const f = fence(len, 191 + fx * 10);
    f.position.set(fx, 0, 4.45); f.scale.set(1, 0.6, 1); g.add(f);
  }
  for (const gx of [-0.58, 0.58]) box(0.14, 1.05, 0.14, mat('#5d4326'), gx, 0.52, 4.45, g);
  for (let i = 0; i < 4; i++) {
    const st = cyl(0.32, 0.38, 0.07, mat(i % 2 ? '#8d8574' : '#7d7462'), 0, 0.06, 3.15 + i * 0.42, g, 9);
    st.scale.z = 0.72;
  }
  const nama = signBoard(['PAK WIRYO'], 1.2, 0.4, '#3f6b4f', '#fff6dc');
  nama.position.set(0.95, 1.28, 4.52);
  nama.material = new THREE.MeshBasicMaterial({ map: nama.material.map }); g.add(nama);
  return g;
}


// ================= JEMBATAN + SUNGAI + RUMAH PAK KARTO + SAWAH AWAL =================
// Ujung timur gang jembatan: sungai utara-selatan (pusat x=27,5), jembatan
// papan melengkung ringan menyeberangi gang (z=-16,8) ke timur; seberang
// sungai rumah Pak Karto menghadap selatan ke jalan setapak, pagar sejajar
// jalan, petak sawah awal di timur laut/tenggara. Gang, musala, pos ronda,
// warung, dan jalan utama tidak disentuh.
function bambooCluster(x, z, n, seed) {
  const rnd = seeded(seed);
  for (let i = 0; i < n; i++) {
    const bx = x + (rnd() - 0.5) * 1.5, bz = z + (rnd() - 0.5) * 1.5;
    const h = 4.6 + rnd() * 2.2;
    const stalk = cyl(0.055, 0.09, h, mat(i % 2 ? '#5d8a4a' : '#4a7a3e'), bx, h / 2, bz, scene, 7);
    stalk.rotation.z = (rnd() - 0.5) * 0.14; stalk.rotation.x = (rnd() - 0.5) * 0.1;
    for (const ry of [0.32, 0.55, 0.78]) // ruas bambu
      cyl(0.085, 0.085, 0.07, mat('#3d6634'), bx, h * ry, bz, scene, 7).castShadow = false;
    const tuft = bush(0.42 + rnd() * 0.2, seed + i * 3);
    tuft.position.set(bx, h - 0.35, bz); scene.add(tuft);
  }
}
function sungaiJembatan() {
  const RIVER_X = 27.5, GANG_Z = -16.8;
  // ---- sungai: air cokelat-kehijauan bertekstur arus + kilau subuh ----
  const waterTex = localTex(256, 512, (g) => {
    const gr = g.createLinearGradient(0, 0, 256, 0);
    gr.addColorStop(0, '#3d5a4a'); gr.addColorStop(0.4, '#4f7263');
    gr.addColorStop(0.72, '#6b8a72'); gr.addColorStop(1, '#425e4e');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 512);
    const rnd = seeded(2027);
    for (let i = 0; i < 130; i++) { // garis arus memanjang utara-selatan
      const x = rnd() * 256, y = rnd() * 512, len = 26 + rnd() * 90;
      g.strokeStyle = rnd() < 0.3 ? `rgba(255,214,160,${0.16 + rnd() * 0.3})`
                                  : `rgba(190,220,205,${0.10 + rnd() * 0.22})`;
      g.lineWidth = 1.5 + rnd() * 3; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x, y);
      g.quadraticCurveTo(x + (rnd() - 0.5) * 14, y + len / 2, x + (rnd() - 0.5) * 8, y + len);
      g.stroke();
    }
    for (let i = 0; i < 60; i++) { // kilau subuh di permukaan
      g.fillStyle = `rgba(255,232,190,${0.12 + rnd() * 0.35})`;
      g.beginPath(); g.ellipse(rnd() * 256, rnd() * 512, 3 + rnd() * 12, 1.2 + rnd() * 2.4, 0, 0, 7); g.fill();
    }
  }, 1, 16);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(6.7, 115),
    new THREE.MeshPhongMaterial({ map: waterTex, shininess: 160, specular: '#ffe2b0' }));
  water.rotation.x = -Math.PI / 2; water.position.set(RIVER_X, 0.02, -12);
  water.receiveShadow = true; scene.add(water);
  // pantulan lampu jembatan + jalur cahaya subuh di air
  for (const [rx, rw, op] of [[25.7, 0.42, 0.17], [29.3, 0.42, 0.15], [28.55, 1.0, 0.07]]) {
    const refl = new THREE.Mesh(new THREE.PlaneGeometry(rw, 4.6),
      new THREE.MeshBasicMaterial({ color: '#ffb45e', transparent: true, opacity: op, depthWrite: false }));
    refl.rotation.x = -Math.PI / 2; refl.position.set(rx, 0.045, GANG_Z); refl.renderOrder = 1;
    scene.add(refl);
  }
  // ---- tepian sungai: lereng tanah/rumput turun ke air + batu-batu ----
  const bankTex = localTex(256, 256, (g) => {
    g.fillStyle = '#5c5a3c'; g.fillRect(0, 0, 256, 256);
    const rnd = seeded(731);
    for (let i = 0; i < 2400; i++) {
      g.fillStyle = `rgba(${66 + rnd() * 80 | 0},${76 + rnd() * 66 | 0},42,${0.25 + rnd() * 0.4})`;
      g.fillRect(rnd() * 256, rnd() * 256, 2 + rnd() * 5, 2 + rnd() * 4);
    }
    for (let i = 0; i < 200; i++) {
      g.fillStyle = `rgba(${120 + rnd() * 60 | 0},${112 + rnd() * 48 | 0},96,.85)`;
      g.beginPath(); g.ellipse(rnd() * 256, rnd() * 256, 2 + rnd() * 6, 1.5 + rnd() * 3.5, rnd() * 3, 0, 7); g.fill();
    }
  }, 1, 22);
  for (const sd of [-1, 1]) {
    const bank = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.16, 115),
      new THREE.MeshLambertMaterial({ map: bankTex }));
    bank.position.set(RIVER_X + sd * 4.15, 0.2, -12);
    bank.rotation.z = sd * 0.34; // lereng turun menuju air
    bank.receiveShadow = bank.castShadow = true; scene.add(bank);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.34, 115),
      new THREE.MeshLambertMaterial({ map: yardTex }));
    lip.position.set(RIVER_X + sd * 5.55, 0.02, -12); lip.receiveShadow = true; scene.add(lip);
  }
  const rndRock = seeded(977);
  for (let i = 0; i < 46; i++) {
    const sd = i % 2 ? 1 : -1;
    const rz = -44 + rndRock() * 58;
    if (rz > -19.6 && rz < -14) continue; // jangan menutup mulut jembatan
    const r = 0.22 + rndRock() * 0.42;
    const rock = sph(r, mat(['#8d8574', '#7d7462', '#998f7a'][i % 3], { flatShading: true }),
      RIVER_X + sd * (3.35 + rndRock() * 0.8), 0.1 + rndRock() * 0.14, rz, scene, 9);
    rock.scale.set(1.25, 0.62, 1); rock.rotation.y = rndRock() * 3;
  }
  // rumpun bambu di tepian, tidak menutupi gang/jalan setapak/jembatan
  bambooCluster(22.6, -9.6, 7, 211);
  bambooCluster(22.3, -21.6, 6, 223);
  bambooCluster(32.9, -21.8, 7, 227);
  bambooCluster(32.7, -7.4, 6, 229);
  fogBank('#c3d2e6', 5, 11, 2.3, 0.3, 41, RIVER_X, 1.15, -28);  // kabut di atas sungai utara
  fogBank('#c3d2e6', 5, 11, 2.3, 0.27, 43, RIVER_X, 1.1, -5.5); // kabut di atas sungai selatan

  // ---- jembatan papan melengkung ringan, dek sejajar gang ----
  const deckY = (x) => { const t = (x - RIVER_X) / 4.9; return 0.84 - 0.36 * t * t; };
  const wood = mat('#7c5a38'), woodDark = mat('#5d4326'), bambooM = mat('#a98a4f');
  const beamBetween = (a, b, r, m) => {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), m);
    c.position.copy(a).addScaledVector(dir, 0.5);
    c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    c.castShadow = c.receiveShadow = true; scene.add(c); return c;
  };
  // papan dek melintang mengikuti lengkung
  const plankCols = ['#8a653f', '#7c5a38', '#96714a', '#84603a'];
  for (let i = 0; i <= 25; i++) {
    const x = 22.72 + i * 0.382;
    const p = box(0.335, 0.12, 2.42, mat(plankCols[i % 4]), x, deckY(x) - 0.06, GANG_Z, scene);
    p.rotation.z = Math.atan(-0.36 * 2 * ((x - RIVER_X) / 4.9) / 4.9);
  }
  // balok memanjang bawah dek dua sisi
  for (const bz of [GANG_Z - 0.98, GANG_Z + 0.98])
    for (let i = 0; i < 8; i++) {
      const x0 = 22.7 + i * 1.2, x1 = x0 + 1.2;
      beamBetween(new THREE.Vector3(x0, deckY(x0) - 0.24, bz),
                  new THREE.Vector3(x1, deckY(x1) - 0.24, bz), 0.11, woodDark);
    }
  // tiang penyangga masuk air + penguat silang
  for (const px of [24.5, RIVER_X, 30.5]) {
    for (const pz of [GANG_Z - 0.95, GANG_Z + 0.95])
      cyl(0.13, 0.16, deckY(px) + 0.35, woodDark, px, (deckY(px) - 0.35) / 2, pz, scene, 9);
    beamBetween(new THREE.Vector3(px, 0.02, GANG_Z - 0.95),
                new THREE.Vector3(px, deckY(px) - 0.22, GANG_Z + 0.95), 0.06, wood);
    beamBetween(new THREE.Vector3(px, 0.02, GANG_Z + 0.95),
                new THREE.Vector3(px, deckY(px) - 0.22, GANG_Z - 0.95), 0.06, wood);
    box(0.3, 0.16, 2.3, woodDark, px, deckY(px) - 0.3, GANG_Z, scene);
  }
  // pangkal batu kedua ujung + tanjakan papan dari gang/jalan setapak
  for (const sd of [-1, 1]) {
    box(1.1, 0.62, 2.9, mat('#8d8574'), RIVER_X + sd * 5.05, 0.24, GANG_Z, scene);
    const ramp = box(2.3, 0.12, 2.42, mat('#84603a'), RIVER_X + sd * 6.15, 0.26, GANG_Z, scene);
    ramp.rotation.z = -sd * 0.2;
    for (const rz of [GANG_Z - 1.05, GANG_Z + 1.05])
      box(0.5, 0.34, 0.5, mat('#7d7462'), RIVER_X + sd * 5.45, 0.14, rz, scene);
  }
  // pegangan bambu dua sisi: tiang + dua rel mengikuti lengkung dek
  for (const rz of [GANG_Z - 1.14, GANG_Z + 1.14]) {
    const tops = [], mids = [];
    for (let i = 0; i <= 8; i++) {
      const x = 22.85 + i * 1.16;
      cyl(0.055, 0.07, 1.02, bambooM, x, deckY(x) + 0.5, rz, scene, 8);
      tops.push(new THREE.Vector3(x, deckY(x) + 1.02, rz));
      mids.push(new THREE.Vector3(x, deckY(x) + 0.56, rz));
    }
    for (let i = 0; i < 8; i++) {
      beamBetween(tops[i], tops[i + 1], 0.055, bambooM);
      beamBetween(mids[i], mids[i + 1], 0.04, bambooM);
    }
  }
  // lampu hangat di kedua ujung jembatan + cahaya praktis
  for (const [lx, lz, dir] of [[22.55, GANG_Z + 1.55, 1], [32.45, GANG_Z - 1.55, -1]]) {
    cyl(0.06, 0.085, 3.0, mat('#2e3a42'), lx, 1.5, lz, scene, 8);
    const arm = cyl(0.04, 0.04, 0.95, mat('#2e3a42'), lx + dir * 0.4, 2.98, lz, scene, 6);
    arm.rotation.z = dir * 1.05;
    sph(0.17, new THREE.MeshBasicMaterial({ color: '#ffe2a0' }), lx + dir * 0.82, 2.82, lz, scene, 12).castShadow = false;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.3, 12), mat('#22303a'));
    cap.position.set(lx + dir * 0.82, 3.06, lz); cap.castShadow = true; scene.add(cap);
    const glow = fogPuff('#ffb45e', 3.0, 3.0, 0.5);
    glow.position.set(lx + dir * 0.82, 2.82, lz); scene.add(glow);
    const pl = new THREE.PointLight('#ffb45e', 20, 13, 1.9);
    pl.position.set(lx + dir * 0.82, 2.78, lz); scene.add(pl);
  }
  // papan nama jembatan di mulut barat, menghadap gang
  cyl(0.06, 0.08, 2.3, woodDark, 21.9, 1.15, GANG_Z + 2.0, scene, 8);
  const jsign = signBoard(['JEMBATAN'], 1.5, 0.44, '#6e4a2a', '#fff6dc');
  jsign.position.set(21.9, 2.05, GANG_Z + 2.0); jsign.rotation.y = -Math.PI / 2 + 0.25;
  jsign.material = new THREE.MeshBasicMaterial({ map: jsign.material.map }); scene.add(jsign);
  box(0.07, 0.56, 1.62, woodDark, 21.97, 2.05, GANG_Z + 2.0, scene).rotation.y = 0.25;

  // ---- jalan setapak seberang: bersih dari jembatan ke rumah Pak Karto ----
  const path = dirtRoad(18, 2.4);
  path.position.set(41.2, 0.055, GANG_Z); scene.add(path);
  for (const ez of [GANG_Z - 1.32, GANG_Z + 1.32])
    box(17.4, 0.035, 0.1, mat('#cbb590'), 41.2, 0.07, ez, scene).castShadow = false;
  for (let i = 0; i < 10; i++)
    for (const ez of [GANG_Z - 1.55, GANG_Z + 1.55]) {
      const st = cyl(0.24, 0.3, 0.07, mat(i % 2 ? '#8d8574' : '#7d7462'),
        33.6 + i * 1.72, 0.05, ez, scene, 9);
      st.scale.z = 0.75;
    }
  // saluran irigasi kecil sejajar jalan setapak sisi selatan
  const canal = new THREE.Mesh(new THREE.PlaneGeometry(17, 0.55),
    new THREE.MeshPhongMaterial({ color: '#5d8474', shininess: 140, specular: '#ffe2b0' }));
  canal.rotation.x = -Math.PI / 2; canal.position.set(41.5, 0.045, GANG_Z + 2.15);
  canal.receiveShadow = true; scene.add(canal);
  for (const cz of [GANG_Z + 1.82, GANG_Z + 2.48])
    box(17, 0.14, 0.16, mat('#6b7a44'), 41.5, 0.07, cz, scene);
}
function rumahKartoSawah() {
  // tanah seberang sungai di bawah rumah + sawah
  const strip = new THREE.Mesh(new THREE.BoxGeometry(34, 0.05, 52),
    new THREE.MeshLambertMaterial({ map: yardTex }));
  strip.position.set(48, -0.02, -17); strip.receiveShadow = true; scene.add(strip);

  // ---- rumah Pak Karto: utara jalan setapak, muka selatan ke jalan,
  // pagar sejajar jalan, gerbang + jalur batu ke teras ----
  const g = new THREE.Group(); g.position.set(38.6, 0, -23.6); scene.add(g);
  box(5.3, 0.34, 4.5, mat('#b9a888'), 0, 0.17, 0, g);
  box(4.9, 2.85, 4.1, mat('#e8d9b8'), 0, 1.76, 0, g);              // dinding krem-cokelat
  box(4.96, 0.78, 4.16, mat('#8a6a42'), 0, 0.72, 0, g);            // lis bawah tanah
  box(5.7, 0.16, 4.9, mat('#5d4326'), 0, 3.26, 0, g);              // eaves
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1, 1.7, 4, 1),
    mat('#9a4a2c', { flatShading: true }));
  roof.rotation.y = Math.PI / 4; roof.scale.set(4.55, 1, 3.95);
  roof.position.y = 4.18; roof.castShadow = roof.receiveShadow = true; g.add(roof);
  box(0.42, 0.2, 0.42, mat('#7a3a22'), 0, 5.08, 0, g);             // bubungan
  // teras selatan: platform, tiang, atap miring, bangku
  box(4.9, 0.2, 1.35, mat('#9a8a72'), 0, 0.1, 2.7, g);
  for (const px of [-2.25, 2.25]) cyl(0.09, 0.11, 2.5, mat('#5d4326'), px, 1.45, 3.25, g, 9);
  const porchRoof = box(5.4, 0.12, 1.85, mat('#7a4a2c'), 0, 2.82, 2.7, g);
  porchRoof.rotation.x = 0.16;
  benchProp(g, 1.35, 2.8, 0, '#6e5636');
  // pintu + jendela menyala
  box(1.05, 2.25, 0.1, mat('#5d4326'), -1.25, 1.42, 2.07, g);
  box(0.9, 2.1, 0.08, mat('#6e4a2a'), -1.25, 1.4, 2.11, g);
  sph(0.055, mat('#d9a441'), -0.92, 1.4, 2.18, g, 9);
  box(1.15, 1.25, 0.09, mat('#5d4326'), 1.15, 1.95, 2.07, g);
  const wg = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.1),
    new THREE.MeshBasicMaterial({ color: '#ffca7a' }));
  wg.position.set(1.15, 1.95, 2.13); g.add(wg);
  box(0.06, 1.1, 0.03, mat('#5d4326'), 1.15, 1.95, 2.15, g).castShadow = false;
  box(1.0, 0.06, 0.03, mat('#5d4326'), 1.15, 1.95, 2.15, g).castShadow = false;
  // caping cadangan tergantung di dinding teras + cangkul bersandar tiang
  const caping = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.3, 18, 1, true),
    new THREE.MeshLambertMaterial({ color: '#d9b96a', side: THREE.DoubleSide }));
  caping.position.set(-2.05, 2.05, 2.14); caping.rotation.x = 1.25; caping.castShadow = true; g.add(caping);
  const hoe = new THREE.Group(); hoe.position.set(2.28, 0, 3.05); hoe.rotation.z = -0.22; g.add(hoe);
  cyl(0.04, 0.045, 1.85, mat('#a87a4a'), 0, 0.92, 0, hoe, 8);
  const blade = box(0.62, 0.3, 0.05, mat('#6b7078'), 0.24, 1.82, 0, hoe);
  blade.rotation.z = -0.35;
  // karung bibit + bakul anyaman + ember di teras
  for (const [sx, sz, sc] of [[-2.0, 2.85, 1], [-1.45, 3.0, 0.82]]) {
    const sack = cyl(0.34 * sc, 0.42 * sc, 0.78 * sc, mat('#b98d5f'), sx, 0.39 * sc + 0.2, sz, g, 12);
    sack.scale.z = 0.82;
    cyl(0.2 * sc, 0.28 * sc, 0.18 * sc, mat('#a87a4a'), sx, 0.86 * sc + 0.2, sz, g, 10);
  }
  cyl(0.4, 0.3, 0.42, mat('#b98d4f'), 0.35, 0.41, 3.05, g, 12);    // bakul
  const bk = bucket('#3f6d45', 0.3, 0.46); bk.position.set(2.0, 0.2, 2.55); g.add(bk);
  porchLampProp(g, -0.15, 2.5, 3.3);
  const pl = new THREE.PointLight('#ffb45e', 18, 13, 1.9);
  pl.position.set(0, 2.45, 3.45); g.add(pl);
  // jemuran samping timur rumah
  const cl = clothesline(2.9);
  cl.position.set(3.55, 0, 0.5); cl.rotation.y = Math.PI / 2; cl.scale.setScalar(0.62);
  g.add(cl); CLOTHESLINES.push(cl);
  localPot(g, 2.35, 3.75, 0.9, 241); localPot(g, -2.5, 3.8, 0.8, 247);
  // halaman + pagar sejajar jalan setapak + gerbang + jalur batu
  const yardM = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.06, 1.5),
    new THREE.MeshLambertMaterial({ map: yardTex }));
  yardM.position.set(0, 0.02, 4.0); yardM.receiveShadow = true; g.add(yardM);
  for (const [fx, len] of [[-2.0, 2.7], [2.0, 2.7]]) {
    const f = fence(len, 251 + fx * 10);
    f.position.set(fx, 0, 4.7); f.scale.set(1, 0.62, 1); g.add(f);
  }
  for (const gx of [-0.68, 0.68]) box(0.15, 1.12, 0.15, mat('#5d4326'), gx, 0.56, 4.7, g);
  for (let i = 0; i < 6; i++) { // jalur batu gerbang -> teras dan ke jalan setapak
    const st = cyl(0.32, 0.38, 0.07, mat(i % 2 ? '#8d8574' : '#7d7462'),
      0, 0.06, 3.55 + i * 0.44, g, 9);
    st.scale.z = 0.72;
  }
  const nama = signBoard(['PAK KARTO'], 1.3, 0.42, '#6e4a2a', '#fff6dc');
  nama.position.set(2.35, 1.3, 4.78);
  nama.material = new THREE.MeshBasicMaterial({ map: nama.material.map }); g.add(nama);

  // ---- petak sawah awal: pematang, air memantulkan subuh, padi bertahap ----
  const riceSpots = [];
  const plot = (cx, cz, w, d, stage) => {
    const waterCols = ['#7d9b8e', '#6b8a72', '#5d8474'];
    const pw = new THREE.Mesh(new THREE.PlaneGeometry(w, d),
      new THREE.MeshPhongMaterial({ color: waterCols[stage], shininess: 150, specular: '#ffe2b0' }));
    pw.rotation.x = -Math.PI / 2; pw.position.set(cx, 0.055, cz);
    pw.receiveShadow = true; scene.add(pw);
    const bund = mat(stage === 2 ? '#5d7a3e' : '#6b7a44');
    box(w + 0.5, 0.2, 0.42, bund, cx, 0.1, cz - d / 2 - 0.1, scene);
    box(w + 0.5, 0.2, 0.42, bund, cx, 0.1, cz + d / 2 + 0.1, scene);
    box(0.42, 0.2, d + 0.5, bund, cx - w / 2 - 0.1, 0.1, cz, scene);
    box(0.42, 0.2, d + 0.5, bund, cx + w / 2 + 0.1, 0.1, cz, scene);
    const rnd = seeded(cx * 10 + cz);
    for (let x = cx - w / 2 + 0.7; x < cx + w / 2 - 0.4; x += 1.05)
      for (let z = cz - d / 2 + 0.7; z < cz + d / 2 - 0.4; z += 1.05)
        riceSpots.push({ x: x + (rnd() - 0.5) * 0.3, z: z + (rnd() - 0.5) * 0.3,
                         s: 0.5 + stage * 0.26 + rnd() * 0.18, stage });
  };
  plot(50.5, -28.5, 15, 14, 2);   // timur laut: padi lebih tinggi
  plot(39.5, -35.5, 15, 7.5, 1);  // utara rumah Pak Karto
  plot(44.5, -8.2, 20, 11, 0);    // tenggara jalan: bibit muda di air
  plot(56.5, -18.5, 9, 12, 1);    // ujung timur jalan setapak
  const rice = new THREE.InstancedMesh(new THREE.ConeGeometry(0.23, 0.44, 6),
    new THREE.MeshLambertMaterial({ flatShading: true, emissive: '#22401e' }), riceSpots.length);
  const dummy = new THREE.Object3D(), col = new THREE.Color();
  const riceCols = ['#9ede6e', '#6fbc57', '#4c9a48'];
  riceSpots.forEach((r, i) => {
    dummy.position.set(r.x, 0.055 + 0.18 * r.s, r.z);
    dummy.scale.set(r.s * 1.3, r.s * 0.82, r.s * 1.3);
    dummy.rotation.y = i * 1.7;
    dummy.updateMatrix();
    rice.setMatrixAt(i, dummy.matrix);
    rice.setColorAt(i, col.set(riceCols[r.stage]));
  });
  rice.castShadow = true; rice.receiveShadow = true; scene.add(rice);
  // gubuk sawah kecil di pematang timur laut
  const hut = new THREE.Group(); hut.position.set(46.2, 0, -20.6); hut.rotation.y = -0.35; scene.add(hut);
  for (const [lx, lz] of [[-0.95, -0.8], [0.95, -0.8], [-0.95, 0.8], [0.95, 0.8]])
    cyl(0.07, 0.09, 2.1, mat('#6e4f30'), lx, 1.05, lz, hut, 8);
  box(2.5, 0.14, 2.1, mat('#8a653f'), 0, 1.05, 0, hut);           // panggung
  box(2.5, 0.75, 0.1, mat('#a98a5f'), 0, 1.5, -0.95, hut);        // dinding belakang anyaman
  const hutRoof = new THREE.Mesh(new THREE.ConeGeometry(1, 1.0, 4, 1),
    mat('#b98d4f', { flatShading: true }));
  hutRoof.rotation.y = Math.PI / 4; hutRoof.scale.set(2.6, 1, 2.3);
  hutRoof.position.y = 2.85; hutRoof.castShadow = true; hut.add(hutRoof);
  benchProp(hut, 0, 0.45, 0, '#7c5a38').position.y = 1.12;
  // orang-orangan sawah di petak bibit tenggara
  const scare = new THREE.Group(); scare.position.set(40.5, 0, -9.5); scare.rotation.y = 0.4; scene.add(scare);
  cyl(0.05, 0.07, 2.5, mat('#6e4f30'), 0, 1.25, 0, scare, 8);
  const arms = cyl(0.04, 0.04, 1.9, mat('#6e4f30'), 0, 1.95, 0, scare, 7);
  arms.rotation.z = Math.PI / 2 - 0.12;
  box(0.78, 0.95, 0.3, mat('#3a7bd5'), 0, 1.62, 0, scare);         // baju
  sph(0.3, mat('#d9b96a'), 0, 2.42, 0, scare, 12);                 // kepala jerami
  const sCap = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.3, 16),
    mat('#d9b96a', { flatShading: true }));
  sCap.position.y = 2.68; sCap.castShadow = true; scare.add(sCap);
  for (const sx of [-0.95, 0.95]) {
    const straw = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.55, 8), mat('#d9b96a'));
    straw.position.set(sx, 1.78, 0); straw.rotation.x = Math.PI; scare.add(straw);
  }
  fogBank('#d8e2ee', 4, 16, 2.6, 0.22, 47, 48, 1.3, -31); // kabut tipis di atas sawah jauh
}

// ================= SAWAH DESA KEMANG (timur laut seberang sungai) =================
// Perluasan petak awal tahap jembatan: grid petak bertahap (bibit di air,
// hijau tumbuh, tinggi, menguning) ke utara dan timur sampai garis pohon
// kaki bukit, saluran irigasi + pintu air bambu, saung utama di pematang
// utara petak timur laut, orang-orangan kedua di petak menguning, bebek
// di petak bibit tenggara. Petak lama, rumah Pak Karto, gubuk kecil,
// jalan setapak, kanal selatan tidak disentuh. Tenggara (danau keramba
// Pak Darma) dibiarkan kosong untuk tahap berikutnya.
function sawah() {
  const base = new THREE.Mesh(new THREE.BoxGeometry(54, 0.05, 53),
    new THREE.MeshLambertMaterial({ map: yardTex }));
  base.position.set(57, -0.045, -38.5); base.receiveShadow = true; scene.add(base);

  // ---- petak baru: air memantulkan fajar, pematang, padi bertahap ----
  const riceSpots = [];
  const petak = (cx, cz, w, d, stage) => {
    const waterCols = ['#8fb4a8', '#6b8a72', '#5d8474', '#7d9b7a'];
    const pw = new THREE.Mesh(new THREE.PlaneGeometry(w, d),
      new THREE.MeshPhongMaterial({ color: waterCols[stage],
        shininess: stage === 0 ? 210 : 150, specular: '#ffd9a0' }));
    pw.rotation.x = -Math.PI / 2; pw.position.set(cx, 0.055, cz);
    pw.receiveShadow = true; scene.add(pw);
    if (stage === 0) { // jalur pantulan fajar di air petak bibit
      const rndS = seeded(cx * 7 + cz * 3);
      for (let i = 0; i < 7; i++) {
        const st = new THREE.Mesh(new THREE.PlaneGeometry(1.6 + rndS() * 3.2, 0.34 + rndS() * 0.4),
          new THREE.MeshBasicMaterial({ color: '#ffcf96', transparent: true,
            opacity: 0.10 + rndS() * 0.13, depthWrite: false }));
        st.rotation.x = -Math.PI / 2; st.rotation.z = (rndS() - 0.5) * 0.35;
        st.position.set(cx + (rndS() - 0.5) * (w - 3), 0.07, cz + (rndS() - 0.5) * (d - 2));
        st.renderOrder = 1; scene.add(st);
      }
    }
    const bund = mat(stage >= 2 ? '#5d7a3e' : '#6b7a44');
    box(w + 0.5, 0.2, 0.42, bund, cx, 0.1, cz - d / 2 - 0.1, scene);
    box(w + 0.5, 0.2, 0.42, bund, cx, 0.1, cz + d / 2 + 0.1, scene);
    box(0.42, 0.2, d + 0.5, bund, cx - w / 2 - 0.1, 0.1, cz, scene);
    box(0.42, 0.2, d + 0.5, bund, cx + w / 2 + 0.1, 0.1, cz, scene);
    const rnd = seeded(cx * 10 + cz);
    const gap = stage === 0 ? 1.25 : 0.95;
    for (let x = cx - w / 2 + 0.7; x < cx + w / 2 - 0.4; x += gap)
      for (let z = cz - d / 2 + 0.7; z < cz + d / 2 - 0.4; z += gap)
        riceSpots.push({ x: x + (rnd() - 0.5) * 0.3, z: z + (rnd() - 0.5) * 0.3,
                         s: (0.42 + stage * 0.3) * (0.85 + rnd() * 0.35), stage });
  };
  petak(39.5, -43.5, 15, 7, 2);   // utara petak belakang rumah: tinggi
  petak(53, -43.5, 12, 7, 1);     // hijau tumbuh
  petak(65.5, -43.5, 13, 7, 0);   // bibit di air memantul fajar
  petak(39.5, -51.6, 15, 7, 0);   // bibit barat laut
  petak(53, -51.6, 12, 7, 2);     // tinggi tengah
  petak(65.5, -51.6, 13, 7, 1);   // hijau timur
  petak(46, -59.7, 26, 7, 1);     // baris jauh kaki bukit
  petak(65.5, -59.7, 13, 7, 0);   // bibit jauh timur
  petak(65.5, -28.5, 13, 14, 3);  // timur petak lama: menguning siap panen
  petak(66.5, -18.5, 11, 12, 2);  // ujung timur jalan setapak: tinggi
  const rice = new THREE.InstancedMesh(new THREE.ConeGeometry(0.21, 0.54, 7),
    new THREE.MeshLambertMaterial({ flatShading: true, emissive: '#1e381a' }), riceSpots.length);
  const dummy = new THREE.Object3D(), col = new THREE.Color();
  const riceCols = ['#a8e878', '#6fbc57', '#4c9a48', '#d9b84a'];
  const rndCol = seeded(4242);
  riceSpots.forEach((r, i) => {
    dummy.position.set(r.x, 0.055 + 0.19 * r.s, r.z);
    dummy.scale.set(r.s * 1.3, r.s * 0.85, r.s * 1.3);
    dummy.rotation.y = i * 1.7;
    dummy.updateMatrix();
    rice.setMatrixAt(i, dummy.matrix);
    rice.setColorAt(i, col.set(riceCols[r.stage]).multiplyScalar(0.88 + rndCol() * 0.24));
  });
  rice.castShadow = true; rice.receiveShadow = true; scene.add(rice);

  // ---- jalur pematang: jalan setapak -> spur utara -> pematang selatan,
  // timur, utara petak lama -> tangga saung. Koridor bersih, batu pijakan.
  const pathMat = mat('#8a7350');
  box(1.15, 0.06, 5.0, pathMat, 50.6, 0.06, -19.0, scene);      // spur dari jalan setapak
  box(29.5, 0.07, 0.95, pathMat, 57.6, 0.235, -21.45, scene);   // pematang selatan
  box(0.95, 0.07, 14.5, pathMat, 58.15, 0.235, -28.6, scene);   // pematang timur
  box(16, 0.07, 0.95, pathMat, 50.6, 0.235, -35.65, scene);     // pematang utara
  for (let i = 0; i < 6; i++) {
    const st = cyl(0.3, 0.36, 0.07, mat(i % 2 ? '#8d8574' : '#7d7462'),
      50.6 + (i % 2 ? 0.18 : -0.18), 0.1, -20.9 + i * 0.82, scene, 9);
    st.scale.z = 0.72;
  }
  // rumpun rumput kecil di tepi pematang (aksen, tidak menutup jalur)
  const tuftSpots = [];
  const rndT = seeded(8181);
  for (let i = 0; i < 90; i++) {
    const seg = i % 3;
    if (seg === 0) tuftSpots.push([43.5 + rndT() * 28, -21.45 + (rndT() < 0.5 ? -0.62 : 0.62)]);
    else if (seg === 1) tuftSpots.push([58.15 + (rndT() < 0.5 ? -0.62 : 0.62), -35 + rndT() * 13]);
    else tuftSpots.push([43.5 + rndT() * 14.5, -35.65 + (rndT() < 0.5 ? -0.62 : 0.62)]);
  }
  const tufts = new THREE.InstancedMesh(new THREE.ConeGeometry(0.16, 0.34, 6),
    new THREE.MeshLambertMaterial({ flatShading: true, emissive: '#1e381a' }), tuftSpots.length);
  tuftSpots.forEach(([x, z], i) => {
    dummy.position.set(x, 0.32, z);
    const s = 0.8 + rndT() * 0.7;
    dummy.scale.set(s, s, s); dummy.rotation.y = i * 2.3; dummy.updateMatrix();
    tufts.setMatrixAt(i, dummy.matrix);
    tufts.setColorAt(i, col.set(i % 2 ? '#5da24e' : '#4c8a42'));
  });
  tufts.castShadow = true; scene.add(tufts);

  // ---- saluran irigasi utara + talang bambu dari sungai ----
  const saluran = (x0, x1, z) => {
    const w = x1 - x0;
    const wat = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.72),
      new THREE.MeshPhongMaterial({ color: '#6b9684', shininess: 180, specular: '#ffd9a0' }));
    wat.rotation.x = -Math.PI / 2; wat.position.set((x0 + x1) / 2, 0.05, z);
    wat.receiveShadow = true; scene.add(wat);
    box(w, 0.16, 0.18, mat('#6b7a44'), (x0 + x1) / 2, 0.08, z - 0.46, scene);
    box(w, 0.16, 0.18, mat('#6b7a44'), (x0 + x1) / 2, 0.08, z + 0.46, scene);
  };
  saluran(32.6, 72.5, -47.55);
  saluran(34, 72.5, -55.65);
  const talang = cyl(0.11, 0.11, 2.6, mat('#a98a4f'), 32.4, 0.42, -47.55, scene, 9);
  talang.rotation.z = Math.PI / 2 - 0.12;
  for (const px of [31.6, 33.2]) cyl(0.05, 0.07, 0.55, mat('#6e4f30'), px, 0.27, -47.55, scene, 7);
  const trickle = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 1.1),
    new THREE.MeshBasicMaterial({ color: '#cfe8dc', transparent: true, opacity: 0.4, depthWrite: false }));
  trickle.rotation.x = -Math.PI / 2; trickle.position.set(33.7, 0.075, -47.55);
  trickle.renderOrder = 1; scene.add(trickle);

  // ---- pintu air bambu: tiang, bilah melintang, gagang angkat ----
  const pintuAir = (x, z, s = 1) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g);
    for (const px of [-0.55, 0.55]) cyl(0.07, 0.09, 1.25, mat('#6e4f30'), px, 0.62, 0, g, 8);
    for (let i = 0; i < 4; i++) {
      const slat = cyl(0.055, 0.055, 1.25, mat(i % 2 ? '#a98a4f' : '#bfa05e'), 0, 0.22 + i * 0.17, 0, g, 8);
      slat.rotation.z = Math.PI / 2;
    }
    box(1.3, 0.09, 0.12, mat('#5d4326'), 0, 1.02, 0, g);
    const handle = cyl(0.04, 0.045, 0.95, mat('#8a653f'), 0.18, 1.12, 0, g, 8);
    handle.rotation.z = -0.5;
    return g;
  };
  pintuAir(47, -14.2);            // utama: kanal selatan -> petak bibit tenggara
  pintuAir(42, -47.35, 0.75);
  pintuAir(53, -47.35, 0.75);
  pintuAir(60, -55.45, 0.75);
  // air mengalir masuk petak bibit + riak di mulut pintu
  const inflow = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 1.6),
    new THREE.MeshBasicMaterial({ color: '#d8efe2', transparent: true, opacity: 0.26, depthWrite: false }));
  inflow.rotation.x = -Math.PI / 2; inflow.position.set(47, 0.075, -13.35);
  inflow.renderOrder = 1; scene.add(inflow);
  for (const [rx, rz, rr] of [[47, -12.7, 0.55], [47.3, -12.2, 0.85]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.035, 6, 28),
      new THREE.MeshBasicMaterial({ color: '#e8f4ec', transparent: true, opacity: 0.35, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(rx, 0.08, rz);
    ring.scale.z = 0.6; ring.renderOrder = 1; scene.add(ring);
  }
  // ikat bibit + bakul anyaman di pematang dekat pintu air
  const ikatBibit = (x, z, y = 0.14) => {
    const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
    for (let i = 0; i < 5; i++) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.62, 6),
        mat(i % 2 ? '#7ed957' : '#5cb85c', { flatShading: true }));
      c.position.set((i % 3 - 1) * 0.13, 0.31, (Math.floor(i / 3) - 0.5) * 0.16);
      c.rotation.z = (i % 3 - 1) * 0.16; c.castShadow = true; g.add(c);
    }
    cyl(0.17, 0.19, 0.12, mat('#8a653f'), 0, 0.14, 0, g, 10);
    return g;
  };
  ikatBibit(45.7, -13.75); ikatBibit(45.25, -14.05); ikatBibit(48.35, -13.8);
  const bakul = new THREE.Group(); bakul.position.set(48.9, 0.14, -14.35); scene.add(bakul);
  cyl(0.44, 0.32, 0.46, mat('#b98d4f'), 0, 0.23, 0, bakul, 12);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.045, 7, 20), mat('#8a653f'));
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.46; rim.castShadow = true; bakul.add(rim);
  for (let i = 0; i < 4; i++) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.6, 6),
      mat('#6fbc57', { flatShading: true }));
    c.position.set((i % 2 - 0.5) * 0.3, 0.68, (Math.floor(i / 2) - 0.5) * 0.3);
    c.castShadow = true; bakul.add(c);
  }

  // ---- saung utama di pematang utara petak lama, menghadap selatan ----
  const saung = new THREE.Group(); saung.position.set(56, 0, -37.8); saung.rotation.y = 0.1; scene.add(saung);
  for (const [lx, lz] of [[-1.55, -1.2], [1.55, -1.2], [-1.55, 1.2], [1.55, 1.2], [0, -1.2], [0, 1.2]])
    cyl(0.08, 0.1, 1.1, mat('#6e4f30'), lx, 0.55, lz, saung, 8);
  box(3.6, 0.14, 2.9, mat('#8a653f'), 0, 1.08, 0, saung);            // panggung
  box(3.6, 1.2, 0.1, mat('#a98a5f'), 0, 1.75, -1.38, saung);         // dinding belakang anyaman
  box(0.1, 0.85, 2.9, mat('#a98a5f'), -1.75, 1.58, 0, saung);        // dinding samping separuh
  box(0.1, 0.85, 2.9, mat('#a98a5f'), 1.75, 1.58, 0, saung);
  for (const [lx, lz] of [[-1.6, 1.3], [1.6, 1.3], [-1.6, -1.3], [1.6, -1.3]])
    cyl(0.07, 0.09, 1.85, mat('#6e4f30'), lx, 2.0, lz, saung, 8);    // tiang atap
  const saungRoof = new THREE.Mesh(new THREE.ConeGeometry(1, 1.15, 4, 1),
    mat('#b98d4f', { flatShading: true }));
  saungRoof.rotation.y = Math.PI / 4; saungRoof.scale.set(3.15, 1, 2.7);
  saungRoof.position.y = 3.45; saungRoof.castShadow = saungRoof.receiveShadow = true; saung.add(saungRoof);
  box(0.5, 0.16, 0.5, mat('#8a653f'), 0, 4.06, 0, saung);            // bubungan
  benchProp(saung, -0.85, 0.8, 0, '#7c5a38').position.y = 1.15;
  box(1.7, 0.045, 1.15, mat('#c9a45c'), 0.8, 1.17, 0.55, saung);     // tikar anyaman
  const kendi = new THREE.Group(); kendi.position.set(1.35, 1.15, 1.05); saung.add(kendi);
  sph(0.3, mat('#9a5a38'), 0, 0.26, 0, kendi, 14).scale.y = 0.88;
  cyl(0.1, 0.15, 0.3, mat('#8a4e30'), 0, 0.58, 0, kendi, 10);
  const capingSaung = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.3, 18, 1, true),
    new THREE.MeshLambertMaterial({ color: '#d9b96a', side: THREE.DoubleSide }));
  capingSaung.position.set(-1.62, 2.35, 1.34); capingSaung.rotation.x = 1.2;
  capingSaung.castShadow = true; saung.add(capingSaung);
  const hoeSaung = new THREE.Group(); hoeSaung.position.set(1.78, 0, 1.5); hoeSaung.rotation.z = 0.2; saung.add(hoeSaung);
  cyl(0.04, 0.045, 1.9, mat('#a87a4a'), 0, 0.95, 0, hoeSaung, 8);
  const hoeBlade = box(0.62, 0.3, 0.05, mat('#6b7078'), -0.24, 1.86, 0, hoeSaung);
  hoeBlade.rotation.z = 0.35;
  const tray = box(1.15, 0.09, 0.8, mat('#6e5636'), 0.85, 1.2, -0.75, saung); // nampan bibit
  for (let i = 0; i < 6; i++) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 6),
      mat('#7ed957', { flatShading: true }));
    c.position.set(0.85 + (i % 3 - 1) * 0.32, 1.45, -0.75 + (Math.floor(i / 3) - 0.5) * 0.34);
    c.castShadow = true; saung.add(c);
  }
  const rantang = new THREE.Group(); rantang.position.set(-0.15, 1.15, 0.95); saung.add(rantang);
  for (let i = 0; i < 3; i++) cyl(0.3, 0.3, 0.17, mat(i % 2 ? '#c8ccd2' : '#a8adb5'), 0, 0.09 + i * 0.18, 0, rantang, 14);
  const rantangHandle = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.03, 6, 18, Math.PI), mat('#6b7078'));
  rantangHandle.position.y = 0.55; rantang.add(rantangHandle);
  porchLampProp(saung, 0, 2.5, 1.32);
  const saungLight = new THREE.PointLight('#ffb45e', 11, 10, 1.9);
  saungLight.position.set(0, 2.45, 1.45); saung.add(saungLight);
  for (let i = 0; i < 3; i++) // tangga batu turun ke pematang utara
    box(1.15, 0.16, 0.52, mat(i % 2 ? '#8d8574' : '#7d7462'), 0, 0.82 - i * 0.3, 1.72 + i * 0.42, saung);
  const saungSign = signBoard(['SAUNG PAK KARTO'], 1.9, 0.46, '#6e4a2a', '#fff6dc');
  saungSign.position.set(1.1, 0.78, 1.5);
  saungSign.material = new THREE.MeshBasicMaterial({ map: saungSign.material.map }); saung.add(saungSign);

  // ---- orang-orangan kedua di petak menguning (baju merah) ----
  const scare2 = new THREE.Group(); scare2.position.set(66.5, 0, -29.5); scare2.rotation.y = -0.3; scene.add(scare2);
  cyl(0.05, 0.07, 2.6, mat('#6e4f30'), 0, 1.3, 0, scare2, 8);
  const arms2 = cyl(0.04, 0.04, 2.0, mat('#6e4f30'), 0, 2.05, 0, scare2, 7);
  arms2.rotation.z = Math.PI / 2 + 0.1;
  box(0.82, 1.0, 0.32, mat('#c63a2e'), 0, 1.7, 0, scare2);
  sph(0.31, mat('#d9b96a'), 0, 2.52, 0, scare2, 12);
  const sCap2 = new THREE.Mesh(new THREE.ConeGeometry(0.54, 0.32, 16),
    mat('#d9b96a', { flatShading: true }));
  sCap2.position.y = 2.78; sCap2.castShadow = true; scare2.add(sCap2);
  for (const sx of [-1.0, 1.0]) {
    const straw = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.58, 8), mat('#d9b96a'));
    straw.position.set(sx, 1.86, 0); straw.rotation.x = Math.PI; scare2.add(straw);
  }

  // ---- bebek di petak bibit tenggara + riak air ----
  const duck = (x, z, ry, colBody = '#f2ead8') => {
    const g = new THREE.Group(); g.position.set(x, 0.06, z); g.rotation.y = ry; scene.add(g);
    const duckMat = mat(colBody, { emissive: '#6b5f45', emissiveIntensity: 0.6 });
    sph(0.34, duckMat, 0, 0.2, 0, g, 14).scale.set(1.25, 0.78, 0.92);
    sph(0.17, duckMat, 0.42, 0.48, 0, g, 12);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.26, 8), mat('#e8862a'));
    beak.position.set(0.62, 0.45, 0); beak.rotation.z = -Math.PI / 2; beak.castShadow = true; g.add(beak);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.4, 8), duckMat);
    tail.position.set(-0.45, 0.36, 0); tail.rotation.z = 1.1; tail.castShadow = true; g.add(tail);
    for (const ez of [-0.11, 0.11]) sph(0.035, mat('#241a12'), 0.52, 0.54, ez, g, 8).castShadow = false;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.03, 6, 26),
      new THREE.MeshBasicMaterial({ color: '#e8f4ec', transparent: true, opacity: 0.3, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; ring.scale.z = 0.65;
    ring.renderOrder = 1; g.add(ring);
    return g;
  };
  duck(46.8, -10.2, 0.7, '#fff6e0'); duck(48.6, -9.4, -0.5, '#f7ecd2');
  duck(50.2, -11.0, 2.4, '#fff6e0'); duck(49.2, -12.0, 1.6, '#efe0bc');

  // ---- garis pohon kaki bukit + aksen timur + kabut latar ----
  for (const [tx, th, seed] of [[36, 8.2, 401], [43, 9.2, 407], [50, 8.6, 409],
                                 [57, 9.4, 419], [64, 8.8, 421], [71, 9.2, 431], [77, 8.4, 433]]) {
    const t = leafyTree(th, seed); t.position.set(tx, 0, -66.5); scene.add(t);
  }
  for (const [tx, tz, th, seed] of [[80, -24, 8.6, 439], [81, -36, 9.4, 449], [80, -48, 8.8, 457], [79, -59, 9.2, 461]]) {
    const t = leafyTree(th, seed); t.position.set(tx, 0, tz); scene.add(t);
  }
  const bananaE = banana(4.9, 443); bananaE.position.set(73.9, 0, -24.5); scene.add(bananaE);
  bambooCluster(34.6, -44, 6, 311);
  bambooCluster(73.2, -52, 7, 313);
  fogBank('#d8e2ee', 5, 22, 2.9, 0.2, 61, 56, 1.5, -54);
  fogBank('#d8e2ee', 4, 16, 2.6, 0.16, 67, 70, 1.3, -34);
  const dawnGlow = fogPuff('#ffb45e', 30, 10, 0.16);
  dawnGlow.position.set(88, 6, -42); scene.add(dawnGlow);
}


// ================= KERAMBA PAK DARMA (danau tenggara seberang sungai) =================
// Gang jembatan membelok selatan di celah pematang timur sawah menuju
// danau kecil tenggara: dermaga kayu, grid keramba bambu berjaring,
// gubuk jaga apung, perahu tertambat. Sawah, sungai, jembatan, dan
// semua lokasi lama tidak disentuh.
function keramba() {
  const wood = mat('#7c5a38'), woodDark = mat('#5d4326'), bambooM = mat('#a98a4f');

  // ---- jalan tanah: ujung jalan setapak timur -> belok selatan -> dermaga ----
  const ext = dirtRoad(7.2, 2.4); ext.position.set(53.5, 0.055, -16.8); scene.add(ext);
  const southPath = dirtRoad(21.5, 1.75);
  southPath.rotation.z = Math.PI / 2;
  southPath.position.set(56, 0.055, -6.1); scene.add(southPath);
  for (let i = 0; i < 12; i++) {
    for (const ex of [54.95, 57.05]) {
      const st = cyl(0.22, 0.28, 0.07, mat(i % 2 ? '#8d8574' : '#7d7462'),
        ex, 0.05, -15.6 + i * 1.72, scene, 9);
      st.scale.z = 0.75;
    }
  }
  cyl(0.06, 0.08, 2.25, woodDark, 54.55, 1.12, -15.15, scene, 8);
  const turnSign = signBoard(['KE KERAMBA'], 1.7, 0.46, '#6e4a2a', '#fff6dc');
  turnSign.position.set(54.55, 2.0, -15.15); turnSign.rotation.y = -0.5;
  turnSign.material = new THREE.MeshBasicMaterial({ map: turnSign.material.map }); scene.add(turnSign);
  box(1.82, 0.58, 0.07, woodDark, 54.62, 2.0, -15.2, scene).rotation.y = -0.5;

  // ---- danau: tepian lumpur, air subuh beriak, jalur pantulan fajar ----
  const shore = new THREE.Mesh(new THREE.CircleGeometry(1, 56),
    new THREE.MeshLambertMaterial({ map: yardTex }));
  shore.rotation.x = -Math.PI / 2; shore.scale.set(24.2, 18.7, 1);
  shore.position.set(60, 0.018, 20); shore.receiveShadow = true; scene.add(shore);
  const lakeTex = localTex(512, 512, (g) => {
    const gr = g.createLinearGradient(0, 0, 512, 512);
    gr.addColorStop(0, '#496f74'); gr.addColorStop(0.42, '#5d8a84');
    gr.addColorStop(0.72, '#7ba08d'); gr.addColorStop(1, '#42666e');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
    const rnd = seeded(6027);
    for (let i = 0; i < 210; i++) {
      const x = rnd() * 512, y = rnd() * 512, len = 18 + rnd() * 58;
      g.strokeStyle = rnd() < 0.32 ? `rgba(255,214,160,${0.14 + rnd() * 0.3})`
                                   : `rgba(205,232,222,${0.10 + rnd() * 0.22})`;
      g.lineWidth = 1.4 + rnd() * 2.6; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x, y);
      g.quadraticCurveTo(x + len / 2, y + (rnd() - 0.5) * 7, x + len, y + (rnd() - 0.5) * 5);
      g.stroke();
    }
    for (let i = 0; i < 90; i++) {
      g.fillStyle = `rgba(255,232,190,${0.10 + rnd() * 0.32})`;
      g.beginPath(); g.ellipse(rnd() * 512, rnd() * 512, 3 + rnd() * 13, 1.1 + rnd() * 2.2, 0, 0, 7); g.fill();
    }
  }, 3, 3);
  const lake = new THREE.Mesh(new THREE.CircleGeometry(1, 64),
    new THREE.MeshPhongMaterial({ map: lakeTex, shininess: 190, specular: '#ffe2b0' }));
  lake.rotation.x = -Math.PI / 2; lake.scale.set(23, 17.5, 1);
  lake.position.set(60, 0.04, 20); lake.receiveShadow = true; scene.add(lake);
  const deep = new THREE.Mesh(new THREE.CircleGeometry(1, 48),
    new THREE.MeshBasicMaterial({ color: '#2e4e58', transparent: true, opacity: 0.28, depthWrite: false }));
  deep.rotation.x = -Math.PI / 2; deep.scale.set(17, 12.5, 1);
  deep.position.set(62, 0.052, 21); deep.renderOrder = 1; scene.add(deep);
  const rndStreak = seeded(7311);
  for (let i = 0; i < 16; i++) {
    const st = new THREE.Mesh(new THREE.PlaneGeometry(2.4 + rndStreak() * 5.5, 0.32 + rndStreak() * 0.42),
      new THREE.MeshBasicMaterial({ color: '#ffcf96', transparent: true,
        opacity: 0.08 + rndStreak() * 0.13, depthWrite: false }));
    st.rotation.x = -Math.PI / 2; st.rotation.z = (rndStreak() - 0.5) * 0.22;
    st.position.set(48 + rndStreak() * 30, 0.062, 7 + rndStreak() * 27);
    st.renderOrder = 1; scene.add(st);
  }
  const rndShore = seeded(8841);
  for (let i = 0; i < 64; i++) {
    const a = i / 64 * Math.PI * 2 + rndShore() * 0.05;
    const x = 60 + Math.cos(a) * 23.25, z = 20 + Math.sin(a) * 17.75;
    if (x > 53.8 && x < 58.2 && z < 6.5) continue;
    if (i % 3 === 0) {
      const r = 0.24 + rndShore() * 0.4;
      const rock = sph(r, mat(['#8d8574', '#7d7462', '#998f7a'][i % 3], { flatShading: true }),
        x, 0.08 + rndShore() * 0.12, z, scene, 9);
      rock.scale.set(1.25, 0.58, 1); rock.rotation.y = rndShore() * 3;
    }
  }
  const reedSpots = [];
  for (let i = 0; i < 150; i++) {
    const a = rndShore() * Math.PI * 2;
    const rr = 0.965 + rndShore() * 0.055;
    const x = 60 + Math.cos(a) * 23 * rr, z = 20 + Math.sin(a) * 17.5 * rr;
    if (x > 53.6 && x < 58.4 && z < 7) continue;
    reedSpots.push([x, z]);
  }
  const reeds = new THREE.InstancedMesh(new THREE.ConeGeometry(0.09, 1.15, 6),
    new THREE.MeshLambertMaterial({ flatShading: true, emissive: '#1e381a' }), reedSpots.length);
  const dummy = new THREE.Object3D(), col = new THREE.Color();
  reedSpots.forEach(([x, z], i) => {
    const s = 0.75 + rndShore() * 0.85;
    dummy.position.set(x, 0.42 * s, z);
    dummy.scale.set(s, s, s); dummy.rotation.set((rndShore() - 0.5) * 0.16, i * 1.9, (rndShore() - 0.5) * 0.16);
    dummy.updateMatrix(); reeds.setMatrixAt(i, dummy.matrix);
    reeds.setColorAt(i, col.set(i % 3 ? '#5da24e' : '#7a9a4a'));
  });
  reeds.castShadow = true; scene.add(reeds);
  for (let i = 0; i < 22; i++) {
    const [x, z] = reedSpots[(i * 6 + 3) % reedSpots.length];
    cyl(0.025, 0.035, 1.25, mat('#6b7a44'), x, 0.62, z, scene, 6).castShadow = false;
    cyl(0.07, 0.07, 0.34, mat('#7a4a2a'), x, 1.32, z, scene, 8).castShadow = false;
  }

  // ---- papan jalan kayu: dermaga + jalan antar keramba ----
  const plankCols = ['#8a653f', '#7c5a38', '#96714a', '#84603a'];
  const walkway = (cx, cz, len, alongZ) => {
    const n = Math.max(3, Math.round(len / 0.46));
    for (let i = 0; i < n; i++) {
      const t = -len / 2 + (i + 0.5) * len / n;
      const p = alongZ
        ? box(1.7, 0.12, len / n - 0.035, mat(plankCols[i % 4]), cx, 0.48, cz + t, scene)
        : box(len / n - 0.035, 0.12, 1.55, mat(plankCols[i % 4]), cx + t, 0.48, cz, scene);
      p.rotation.y = (i % 3 - 1) * 0.008;
    }
    for (const sd of [-1, 1]) {
      if (alongZ) box(0.14, 0.18, len, woodDark, cx + sd * 0.82, 0.39, cz, scene);
      else box(len, 0.18, 0.14, woodDark, cx, 0.39, cz + sd * 0.75, scene);
      const posts = Math.max(2, Math.round(len / 3.2));
      for (let i = 0; i <= posts; i++) {
        const t = -len / 2 + i * len / posts;
        if (alongZ) cyl(0.09, 0.12, 0.95, woodDark, cx + sd * 0.78, 0.02, cz + t, scene, 8);
        else cyl(0.09, 0.12, 0.95, woodDark, cx + t, 0.02, cz + sd * 0.71, scene, 8);
      }
    }
  };
  walkway(56, 7.35, 7.3, true);
  walkway(61, 11.05, 23, false);
  walkway(56.25, 19.3, 16.5, true);
  walkway(62.75, 19.3, 16.5, true);
  walkway(61, 27.55, 23, false);
  for (let i = 0; i < 3; i++)
    box(1.9, 0.15, 0.55, mat(i % 2 ? '#8d8574' : '#7d7462'), 56, 0.34 - i * 0.14, 3.45 - i * 0.42, scene);
  cyl(0.07, 0.09, 2.65, woodDark, 54.65, 1.32, 4.35, scene, 8);
  cyl(0.07, 0.09, 2.65, woodDark, 57.35, 1.32, 4.35, scene, 8);
  const dockSign = signBoard(['KERAMBA', 'PAK DARMA'], 2.5, 1.05, '#2e6b5e', '#fff6dc');
  dockSign.position.set(56, 2.35, 4.35); dockSign.rotation.y = Math.PI;
  dockSign.material = new THREE.MeshBasicMaterial({ map: dockSign.material.map }); scene.add(dockSign);
  box(2.62, 1.17, 0.08, woodDark, 56, 2.35, 4.42, scene);

  // ---- petak keramba: rangka bambu/kayu, jaring, pelampung drum ----
  const netTex = localTex(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(38,58,54,.88)'; g.lineWidth = 3;
    for (let i = -256; i < 512; i += 28) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 256, 256); g.stroke();
      g.beginPath(); g.moveTo(i + 256, 0); g.lineTo(i, 256); g.stroke();
    }
    g.strokeStyle = 'rgba(220,232,220,.35)'; g.lineWidth = 1;
    for (let i = -256; i < 512; i += 28) {
      g.beginPath(); g.moveTo(i + 2, 0); g.lineTo(i + 258, 256); g.stroke();
    }
  }, 5, 1);
  const netMat = new THREE.MeshBasicMaterial({ map: netTex, transparent: true,
    side: THREE.DoubleSide, depthWrite: false });
  const cage = (cx, cz, active = false) => {
    const g = new THREE.Group(); g.position.set(cx, 0, cz); scene.add(g);
    const inner = new THREE.Mesh(new THREE.PlaneGeometry(4.75, 5.25),
      new THREE.MeshPhongMaterial({ color: active ? '#527f78' : '#466f6e',
        shininess: 175, specular: '#ffe2b0' }));
    inner.rotation.x = -Math.PI / 2; inner.position.y = 0.085;
    inner.receiveShadow = true; g.add(inner);
    for (const sd of [-1, 1]) {
      box(5.25, 0.17, 0.22, bambooM, 0, 0.5, sd * 2.72, g);
      box(0.22, 0.17, 5.65, bambooM, sd * 2.52, 0.5, 0, g);
      box(5.05, 0.11, 0.15, wood, 0, 0.3, sd * 2.58, g);
      box(0.15, 0.11, 5.3, wood, sd * 2.4, 0.3, 0, g);
    }
    for (const px of [-2.52, 0, 2.52]) for (const pz of [-2.72, 2.72])
      cyl(0.075, 0.095, 1.05, woodDark, px, 0.42, pz, g, 8);
    for (const pz of [-1.35, 0, 1.35]) for (const px of [-2.52, 2.52])
      cyl(0.065, 0.085, 0.95, woodDark, px, 0.38, pz, g, 8);
    for (const sd of [-1, 1]) {
      const n1 = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 0.82), netMat);
      n1.position.set(0, 0.34, sd * 2.6); n1.renderOrder = 2; g.add(n1);
      const n2 = new THREE.Mesh(new THREE.PlaneGeometry(5.35, 0.82), netMat);
      n2.rotation.y = Math.PI / 2; n2.position.set(sd * 2.42, 0.34, 0);
      n2.renderOrder = 2; g.add(n2);
    }
    for (const [px, pz] of [[-2.25, -2.45], [2.25, -2.45], [-2.25, 2.45], [2.25, 2.45]]) {
      const drum = cyl(0.34, 0.34, 1.05, mat((px + pz) > 0 ? '#2e6da4' : '#7d8a91'),
        px, 0.16, pz, g, 14);
      drum.rotation.z = Math.PI / 2;
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.025, 6, 18), mat('#37474f'));
      band.position.set(px, 0.16, pz); band.rotation.y = Math.PI / 2; g.add(band);
    }
    for (const bx of [-1.65, 0, 1.65]) {
      const pole = cyl(0.045, 0.045, 5.35, bambooM, bx, 0.62, 0, g, 7);
      pole.rotation.x = Math.PI / 2;
    }
    return g;
  };
  cage(53, 15.35); cage(59.5, 15.35, true); cage(66, 15.35);
  cage(53, 23.6); cage(59.5, 23.6); cage(66, 23.6);
  const fishAt = (x, z, ry, s = 1) => {
    const g = new THREE.Group(); g.position.set(x, 0.1, z); g.rotation.y = ry; g.scale.setScalar(s); scene.add(g);
    sph(0.34, mat('#8fa8a4', { flatShading: true }), 0, 0, 0, g, 12).scale.set(1.55, 0.34, 0.62);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 4), mat('#6f8f8c', { flatShading: true }));
    tail.position.set(-0.58, 0.02, 0); tail.rotation.z = Math.PI / 2; tail.scale.z = 0.35; g.add(tail);
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.3, 4), mat('#5d7f7c', { flatShading: true }));
    fin.position.set(0.02, 0.16, 0); fin.scale.z = 0.3; g.add(fin);
    for (const rr of [0.55, 0.9]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.028, 6, 30),
        new THREE.MeshBasicMaterial({ color: '#eef7ee', transparent: true, opacity: 0.42, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.025; ring.scale.z = 0.62;
      ring.renderOrder = 2; g.add(ring);
    }
  };
  fishAt(58.5, 13.6, 0.5, 1.05); fishAt(60.3, 14.2, -0.7, 0.9);
  fishAt(59.4, 15.0, 2.4, 0.8); fishAt(61.0, 13.2, 1.5, 0.72);
  const rndFeed = seeded(9917);
  for (let i = 0; i < 26; i++) {
    const t = i / 25;
    const fx = 60.15 + (rndFeed() - 0.5) * (0.35 + t * 1.7);
    const fz = 12.15 + t * 1.65 + (rndFeed() - 0.5) * 0.5;
    const fy = 1.72 + Math.sin(t * Math.PI) * 0.42 - t * 1.45;
    sph(0.032 + rndFeed() * 0.02, mat('#d9a441'), fx, fy, fz, scene, 7).castShadow = false;
  }

  // ---- gubuk jaga apung di rakit barat + isi kerja ----
  const hut = new THREE.Group(); hut.position.set(47.4, 0, 15.35); hut.rotation.y = 0.08; scene.add(hut);
  for (let i = 0; i < 9; i++)
    box(0.52, 0.13, 6.1, mat(plankCols[i % 4]), -2.1 + i * 0.525, 0.48, 0, hut);
  for (const [px, pz] of [[-2.25, -2.75], [2.25, -2.75], [-2.25, 2.75], [2.25, 2.75]]) {
    const drum = cyl(0.36, 0.36, 1.15, mat('#2e6da4'), px, 0.15, pz, hut, 14);
    drum.rotation.x = Math.PI / 2;
  }
  for (const [lx, lz] of [[-1.65, -1.55], [1.65, -1.55], [-1.65, 1.55], [1.65, 1.55]])
    cyl(0.08, 0.1, 2.45, woodDark, lx, 1.76, lz, hut, 8);
  box(3.55, 1.35, 0.1, mat('#a98a5f'), 0, 1.62, -1.58, hut);
  box(0.1, 1.05, 3.25, mat('#a98a5f'), -1.72, 1.47, 0, hut);
  box(0.1, 1.05, 3.25, mat('#a98a5f'), 1.72, 1.47, 0, hut);
  const hutRoof = new THREE.Mesh(new THREE.ConeGeometry(1, 1.25, 4, 1),
    mat('#b98d4f', { flatShading: true }));
  hutRoof.rotation.y = Math.PI / 4; hutRoof.scale.set(3.25, 1, 2.85);
  hutRoof.position.y = 3.55; hutRoof.castShadow = hutRoof.receiveShadow = true; hut.add(hutRoof);
  box(0.52, 0.16, 0.52, mat('#8a653f'), 0, 4.2, 0, hut);
  benchProp(hut, -0.75, 0.95, 0, '#7c5a38').position.y = 0.55;
  box(1.55, 0.045, 1.05, mat('#c9a45c'), 0.85, 0.58, 0.65, hut);
  const feedSack = riceSack(0, 0, 0.2, 'PAKAN');
  feedSack.position.set(-1.35, 0.55, -0.75); feedSack.scale.setScalar(0.82); hut.add(feedSack);
  const feedSack2 = riceSack(0, 0, -0.25, 'PAKAN');
  feedSack2.position.set(-0.55, 0.55, -1.0); feedSack2.scale.setScalar(0.68); hut.add(feedSack2);
  const hutBucket = bucket('#3a7ca8', 0.34, 0.52); hutBucket.position.set(1.35, 0.55, -0.65); hut.add(hutBucket);
  const fishBasket = new THREE.Group(); fishBasket.position.set(1.45, 0.55, 1.65); hut.add(fishBasket);
  cyl(0.5, 0.37, 0.48, mat('#b98d4f'), 0, 0.24, 0, fishBasket, 14);
  const basketRim = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.045, 7, 22), mat('#8a653f'));
  basketRim.rotation.x = Math.PI / 2; basketRim.position.y = 0.48; fishBasket.add(basketRim);
  for (const [fx, fz, ry] of [[-0.16, 0.05, 0.5], [0.18, -0.08, -0.7], [0.02, 0.2, 1.8]]) {
    const f = sph(0.28, mat('#9db8b2', { flatShading: true }), fx, 0.52, fz, fishBasket, 10);
    f.scale.set(1.45, 0.32, 0.58); f.rotation.y = ry;
  }
  const net = new THREE.Group(); net.position.set(1.78, 0.55, 1.45); net.rotation.z = -0.34; hut.add(net);
  cyl(0.035, 0.04, 2.25, mat('#a87a4a'), 0, 1.12, 0, net, 8);
  const netRing = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.035, 7, 24), mat('#6b7078'));
  netRing.position.y = 2.42; netRing.castShadow = true; net.add(netRing);
  const netCone = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.72, 18, 3, true),
    new THREE.MeshBasicMaterial({ map: netTex, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  netCone.position.y = 2.05; netCone.rotation.x = Math.PI; netCone.renderOrder = 2; net.add(netCone);
  for (let i = 0; i < 3; i++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.34 - i * 0.045, 0.045, 7, 22), mat('#a98a5f'));
    coil.rotation.x = Math.PI / 2; coil.position.set(-1.55, 0.6 + i * 0.09, 1.75);
    coil.castShadow = true; hut.add(coil);
  }
  box(0.52, 0.72, 0.34, mat('#3f6d45'), 0.55, 0.91, -1.15, hut);
  const capingHut = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.3, 18, 1, true),
    new THREE.MeshLambertMaterial({ color: '#d9b96a', side: THREE.DoubleSide }));
  capingHut.position.set(-1.68, 2.25, 1.58); capingHut.rotation.x = 1.2;
  capingHut.castShadow = true; hut.add(capingHut);
  porchLampProp(hut, 0, 2.62, 1.58);
  const hutLight = new THREE.PointLight('#ffb45e', 13, 11, 1.9);
  hutLight.position.set(0, 2.55, 1.75); hut.add(hutLight);
  const hutSign = signBoard(['GUBUK JAGA'], 1.75, 0.44, '#6e4a2a', '#fff6dc');
  hutSign.position.set(0, 0.95, 3.08);
  hutSign.material = new THREE.MeshBasicMaterial({ map: hutSign.material.map }); hut.add(hutSign);

  // ---- perahu kayu tertambat di barat dermaga + dayung + tali ----
  const boat = new THREE.Group(); boat.position.set(50.6, 0.02, 8.3); boat.rotation.y = 0.95; boat.scale.setScalar(0.88); scene.add(boat);
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-2.55, 0); hullShape.quadraticCurveTo(-1.6, 0.56, 0.4, 0.6);
  hullShape.quadraticCurveTo(2.0, 0.54, 2.75, 0); hullShape.quadraticCurveTo(2.0, -0.54, 0.4, -0.6);
  hullShape.quadraticCurveTo(-1.6, -0.56, -2.55, 0);
  const hull = new THREE.Mesh(new THREE.ExtrudeGeometry(hullShape,
    { depth: 0.46, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.08, bevelSegments: 2 }),
    mat('#7a5230'));
  hull.rotation.x = Math.PI / 2; hull.position.y = 0.72;
  hull.castShadow = hull.receiveShadow = true; boat.add(hull);
  const deckShape = new THREE.Shape();
  deckShape.moveTo(-2.25, 0); deckShape.quadraticCurveTo(-1.4, 0.4, 0.4, 0.43);
  deckShape.quadraticCurveTo(1.8, 0.38, 2.45, 0); deckShape.quadraticCurveTo(1.8, -0.38, 0.4, -0.43);
  deckShape.quadraticCurveTo(-1.4, -0.4, -2.25, 0);
  const boatDeck = new THREE.Mesh(new THREE.ShapeGeometry(deckShape), mat('#4a3420'));
  boatDeck.rotation.x = -Math.PI / 2; boatDeck.position.y = 0.755;
  boatDeck.receiveShadow = true; boat.add(boatDeck);
  for (const bx of [-1.25, 0.05, 1.25]) box(0.34, 0.1, 0.92, mat('#c9a45c'), bx, 0.83, 0, boat);
  for (const sd of [-1, 1]) { // lis tepi perahu mengikuti lengkung lambung
    const pts = [[-2.45, 0.08], [-1.5, 0.52], [0.4, 0.58], [1.95, 0.5], [2.65, 0.06]];
    for (let i = 0; i < pts.length - 1; i++)
      beamLocal(boat, new THREE.Vector3(pts[i][0], 0.8, sd * pts[i][1]),
                new THREE.Vector3(pts[i + 1][0], 0.8, sd * pts[i + 1][1]), 0.055, mat('#c9a45c'));
  }
  const oar = new THREE.Group(); oar.position.set(0.25, 0.9, 0.42); oar.rotation.set(0, -0.35, 1.25); boat.add(oar);
  cyl(0.035, 0.04, 2.5, mat('#a87a4a'), 0, 0, 0, oar, 8);
  box(0.2, 0.72, 0.045, mat('#8a653f'), 0, -1.48, 0, oar);
  const boatBucket = bucket('#8a3324', 0.28, 0.44); boatBucket.position.set(-1.55, 0.76, 0.1); boat.add(boatBucket);
  const boatCoil = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.045, 7, 20), mat('#a98a5f'));
  boatCoil.rotation.x = Math.PI / 2; boatCoil.position.set(1.75, 0.82, -0.15); boat.add(boatCoil);
  beamLocal(scene, new THREE.Vector3(53.9, 0.72, 6.15), new THREE.Vector3(55.25, 0.62, 5.35), 0.028, mat('#a98a5f'));
  cyl(0.09, 0.12, 1.25, woodDark, 55.25, 0.42, 5.35, scene, 8);

  // ---- latar: garis pohon, bambu tepi, kabut danau ----
  for (const [tx, tz, th, seed] of [[42, 31, 7.8, 601], [50, 36.5, 8.8, 607], [60, 38.5, 9.2, 613],
                                     [70, 37, 8.6, 617], [79, 31, 8.2, 619], [83, 20, 8.8, 631],
                                     [82, 8, 8.0, 637], [35, 23, 7.4, 641], [33.5, 15, 7.0, 643]]) {
    const t = leafyTree(th, seed); t.position.set(tx, 0, tz); scene.add(t);
  }
  bambooCluster(43.5, 27.5, 7, 701);
  bambooCluster(76.5, 30.5, 7, 709);
  bambooCluster(80.5, 13.5, 6, 719);
  const bananaLake = banana(4.7, 727); bananaLake.position.set(45.5, 0, 33.5); scene.add(bananaLake);
  const palmLake = leafyTree(8.4, 733); palmLake.position.set(74.5, 0, 35.5); scene.add(palmLake);
  const lakeMountain = mountain(130, 21, '#2c4453');
  lakeMountain.rotation.y = Math.PI; lakeMountain.position.set(68, 0, 62); scene.add(lakeMountain);
  fogBank('#d8e2ee', 6, 26, 3.1, 0.2, 71, 66, 1.55, 30);
  fogBank('#d8e2ee', 4, 18, 2.6, 0.15, 73, 76, 1.3, 15);
  const lakeGlow = fogPuff('#ffb45e', 30, 10, 0.15);
  lakeGlow.position.set(90, 6, 18); scene.add(lakeGlow);
}


// ================= KEBUN + PEMAKAMAN DESA KEMANG (barat laut) =================
// Denah terkunci: kebun + pemakaman kecil di barat laut, di belakang sumur
// tua, tanah sedikit meninggi, sudut paling tua kampung; senja tenggelam ke
// arah sini. Setapak tanah meneruskan plaza sumur ke barat: kebun di sisi
// selatan setapak (pisang, singkong, cabai), pemakaman di sisi utara
// (kamboja, nisan sederhana, pagar bambu). Nada hangat dan hormat: makam
// dirawat warga ziarah Jumat, bukan properti horor. Jalur batu di antara
// baris makam, tidak pernah di atas makam.
function kebunPemakaman() {
  const rnd = seeded(2026);
  // tanah halaman kebun/pemakaman menyambung strip gang barat (x -40,5..)
  const ground = new THREE.Mesh(new THREE.BoxGeometry(19, 0.06, 27),
    new THREE.MeshLambertMaterial({ map: yardTex }));
  ground.position.set(-47.5, -0.045, -1.5); ground.receiveShadow = true; scene.add(ground);
  // setapak tanah dari plaza sumur ke barat, koridor bersih
  const path = dirtRoad(15.5, 2.2);
  path.position.set(-47.6, 0.055, -0.6); scene.add(path);
  for (const ez of [-1.78, 0.58])
    box(15, 0.035, 0.1, mat('#cbb590'), -47.6, 0.07, ez, scene).castShadow = false;
  for (let i = 0; i < 7; i++)
    for (const ez of [-1.9, 0.7]) {
      const st = cyl(0.22, 0.28, 0.07, mat(i % 2 ? '#8d8574' : '#7d7462'),
        -41.6 - i * 2.1, 0.05, ez, scene, 9);
      st.scale.z = 0.75;
    }
  // papan penunjuk di tepi plaza sumur, menghadap gang (timur)
  cyl(0.06, 0.08, 2.5, mat('#6e4f30'), -40.7, 1.25, -2.75, scene, 8);
  const psign = signBoard(['KE PEMAKAMAN'], 1.9, 0.46, '#6e4a2a', '#fff6dc');
  psign.position.set(-40.7, 2.28, -2.75); psign.rotation.y = Math.PI / 2;
  psign.material = new THREE.MeshBasicMaterial({ map: psign.material.map }); scene.add(psign);
  box(0.07, 0.58, 2.02, mat('#5d4326'), -40.78, 2.28, -2.75, scene);
  const ksign = signBoard(['KE KEBUN'], 1.5, 0.42, '#4a6b35', '#fff6dc');
  ksign.position.set(-40.7, 1.68, -2.75); ksign.rotation.y = Math.PI / 2;
  ksign.material = new THREE.MeshBasicMaterial({ map: ksign.material.map }); scene.add(ksign);
  box(0.07, 0.52, 1.62, mat('#5d4326'), -40.78, 1.68, -2.75, scene);

  // ---------- KEBUN (selatan setapak) ----------
  // pagar bambu sejajar setapak, celah gerbang kebun di x -45,4..-43,8
  for (const [flen, fx] of [[4.6, -41.9], [8.6, -49.9]]) {
    const f = fence(flen, 301 + fx);
    f.position.set(fx, 0, 0.85); f.scale.set(1, 0.72, 1); scene.add(f);
  }
  for (const gx of [-45.4, -43.8]) box(0.14, 1.05, 0.14, mat('#6e4f30'), gx, 0.52, 0.85, scene);
  // jalur tanah masuk kebun dari gerbang ke selatan
  const kpath = dirtRoad(1.5, 8.5); kpath.position.set(-44.6, 0.05, 5.2); scene.add(kpath);
  // bedengan tanah gelap berbaris: cabai (semak + buah merah), singkong
  const bed = (x, z, len) => {
    const b = box(1.15, 0.3, len, mat('#4a3826'), x, 0.15, z, scene);
    b.castShadow = false; return b;
  };
  for (const bx of [-42.6, -46.6, -48.6]) bed(bx, 5.4, 7.6);
  for (let i = 0; i < 26; i++) { // semak cabai + titik buah merah/kuning
    const bx = [-42.6, -46.6, -48.6][i % 3], bz = 2.2 + (i / 26) * 6.6 + rnd() * 0.4;
    const b = bush(0.34 + rnd() * 0.12, 310 + i);
    b.position.set(bx + (rnd() - 0.5) * 0.5, 0.52, bz); scene.add(b);
    for (let j = 0; j < 4; j++)
      sph(0.045, mat(j % 3 ? '#d63a2e' : '#f2c21b'),
        bx + (rnd() - 0.5) * 0.62, 0.45 + rnd() * 0.35, bz + (rnd() - 0.5) * 0.5, scene, 7).castShadow = false;
  }
  for (let i = 0; i < 10; i++) { // singkong: batang kurus + tajuk daun menjari
    const x = -50.8 + (i % 5) * 0.85, z = 3.4 + Math.floor(i / 5) * 3.4;
    cyl(0.035, 0.05, 1.5, mat('#7a6a4a'), x, 0.95, z, scene, 7);
    for (let j = 0; j < 5; j++) {
      const lf = sph(0.3, mat(j % 2 ? '#3f7a3a' : '#4c8a42', { flatShading: true }),
        x + Math.cos(j * 1.26) * 0.3, 1.78 + (j % 2) * 0.14, z + Math.sin(j * 1.26) * 0.3, scene, 8);
      lf.scale.y = 0.45;
    }
  }
  bed(-49.2, 5.2, 7.2);
  // rumpun pisang + pepaya + mangga kebun
  for (const [x, z, h, seed] of [[-52.6, 3.2, 4.6, 331], [-51.4, 8.6, 4.2, 337], [-40.9, 11.4, 4.4, 347]]) {
    const bn = banana(h, seed); bn.position.set(x, 0, z); scene.add(bn);
  }
  for (const [x, z] of [[-43.4, 8.8], [-47.6, 10.2]]) { // pepaya: batang lurus, daun di puncak, buah oranye
    cyl(0.09, 0.13, 3.4, mat('#8a9a6a'), x, 1.7, z, scene, 9);
    for (let j = 0; j < 6; j++) {
      const lf = sph(0.52, mat('#3f7a3a', { flatShading: true }),
        x + Math.cos(j * 1.05) * 0.55, 3.62 + (j % 2) * 0.16, z + Math.sin(j * 1.05) * 0.55, scene, 8);
      lf.scale.y = 0.4;
    }
    for (let j = 0; j < 5; j++)
      sph(0.13, mat(j % 2 ? '#e8871e' : '#7ab648'),
        x + Math.cos(j * 1.7) * 0.24, 2.9 + (j % 3) * 0.22, z + Math.sin(j * 1.7) * 0.24, scene, 9);
  }
  const mango = leafyTree(6.2, 353); mango.position.set(-53.4, 0, 9.8); scene.add(mango);
  // tumpukan kompos daun + gembor + bakul panen di dekat gerbang kebun
  const compost = new THREE.Mesh(new THREE.ConeGeometry(0.85, 0.8, 12), mat('#4c3a26', { flatShading: true }));
  compost.position.set(-42.2, 0.4, 2.6); compost.castShadow = compost.receiveShadow = true; scene.add(compost);
  for (let i = 0; i < 8; i++)
    sph(0.14, mat(i % 2 ? '#6b7a35' : '#8a6a3b', { flatShading: true }),
      -42.2 + (rnd() - 0.5) * 1.1, 0.55 + rnd() * 0.3, 2.6 + (rnd() - 0.5) * 1.1, scene, 7).scale.y = 0.5;
  const gembor = new THREE.Group(); gembor.position.set(-43.9, 0, 2.2); gembor.rotation.y = 0.7; scene.add(gembor);
  cyl(0.3, 0.34, 0.55, mat('#37a24a'), 0, 0.28, 0, gembor, 14);
  beamLocal(gembor, new THREE.Vector3(0.24, 0.2, 0), new THREE.Vector3(0.85, 0.52, 0), 0.045, mat('#2e8a3e'));
  const rose = cyl(0.13, 0.07, 0.14, mat('#2e8a3e'), 0.92, 0.56, 0, gembor, 10); rose.rotation.z = -0.9;
  const gHandle = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.035, 8, 16, Math.PI), mat('#2e8a3e'));
  gHandle.position.set(-0.05, 0.56, 0); gHandle.castShadow = true; gembor.add(gHandle);
  const bakul = (x, z) => {
    const bk = cyl(0.42, 0.3, 0.42, mat('#b08a4f'), x, 0.21, z, scene, 14);
    cyl(0.44, 0.44, 0.07, mat('#8a6a3b'), x, 0.44, z, scene, 14);
    for (let i = 0; i < 7; i++)
      sph(0.11, mat(['#d63a2e', '#7ab648', '#e8871e'][i % 3]),
        x + (rnd() - 0.5) * 0.5, 0.5 + rnd() * 0.12, z + (rnd() - 0.5) * 0.5, scene, 9);
    return bk;
  };
  bakul(-44.0, 3.4); bakul(-45.3, 2.5);
  // bangku kecil + caping tergantung di tiang kebun
  benchProp(scene, -41.8, 6.8, Math.PI / 2, '#6e5636');
  cyl(0.05, 0.07, 1.9, mat('#6e4f30'), -41.8, 0.95, 5.9, scene, 8);
  const caping = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.24, 14), mat('#d9b96a', { flatShading: true }));
  caping.position.set(-41.62, 1.78, 5.9); caping.rotation.z = 0.5; caping.castShadow = true; scene.add(caping);
  // layangan Dimas di langit tepi kebun + benang turun ke arah tangannya
  const kite = new THREE.Group(); kite.position.set(-49.5, 9.6, 10.5); kite.rotation.set(0.25, 0.5, 0.35); scene.add(kite);
  const kiteShape = new THREE.Shape();
  kiteShape.moveTo(0, 0.85); kiteShape.lineTo(0.62, 0); kiteShape.lineTo(0, -1.0); kiteShape.lineTo(-0.62, 0); kiteShape.closePath();
  const kiteMesh = new THREE.Mesh(new THREE.ShapeGeometry(kiteShape),
    new THREE.MeshLambertMaterial({ color: '#d63a2e', side: THREE.DoubleSide }));
  kite.add(kiteMesh);
  box(0.05, 1.8, 0.03, mat('#8a6a3b'), 0, -0.05, 0.02, kite).castShadow = false;
  box(1.2, 0.05, 0.03, mat('#8a6a3b'), 0, 0, 0.02, kite).castShadow = false;
  for (let i = 0; i < 5; i++)
    box(0.16, 0.1, 0.02, mat(i % 2 ? '#f2c21b' : '#2e7ab8'),
      Math.sin(i * 1.4) * 0.14, -1.15 - i * 0.34, 0, kite).castShadow = false;
  beamLocal(scene, new THREE.Vector3(-44.45, 2.0, 7.85),
    new THREE.Vector3(-49.5, 9.3, 10.5), 0.012, mat('#e8e2d4')).castShadow = false;

  // ---------- PEMAKAMAN (utara setapak) ----------
  // pagar bambu + semak pagar mengelilingi, gerbang selatan di x=-47
  const fenceRun = (len, x, z, ry) => {
    const f = fence(len, 401 + x * 3 + z);
    f.position.set(x, 0, z); f.rotation.y = ry; f.scale.set(1, 0.8, 1); scene.add(f);
  };
  fenceRun(6.4, -51.2, -2.2, 0); fenceRun(6.4, -42.8, -2.2, 0);       // selatan, celah gerbang
  fenceRun(11.4, -54.4, -7.9, Math.PI / 2); fenceRun(11.4, -39.6, -7.9, Math.PI / 2); // barat/timur
  fenceRun(14.8, -47, -13.6, 0);                                       // utara
  for (let i = 0; i < 16; i++) { // semak pagar aksen di dalam pagar selatan/utara
    const x = -53.6 + i * 0.88; if (Math.abs(x + 47) < 1.3) continue;
    const b = bush(0.3 + rnd() * 0.14, 410 + i);
    b.position.set(x, 0.3, i % 2 ? -2.75 : -13.05); scene.add(b);
  }
  // gerbang: dua tiang + palang + papan nama menghadap setapak (selatan)
  for (const gx of [-48.05, -45.95]) cyl(0.09, 0.12, 3.3, mat('#5d4326'), gx, 1.65, -2.2, scene, 9);
  box(2.7, 0.16, 0.16, mat('#6e4f30'), -47, 3.22, -2.2, scene);
  const gsign = signBoard(['PEMAKAMAN', 'DESA KEMANG'], 2.5, 0.95, '#f4ead2', '#3a2c1c');
  gsign.position.set(-47, 2.62, -2.12);
  gsign.material = new THREE.MeshBasicMaterial({ map: gsign.material.map }); scene.add(gsign);
  box(2.62, 1.07, 0.07, mat('#6e4a2a'), -47, 2.62, -2.2, scene);
  // daun gerbang bambu terbuka ke dalam
  for (const sd of [-1, 1]) {
    const leaf = fence(1.0, 430 + sd);
    leaf.position.set(-47 + sd * 1.02, 0, -2.2); leaf.rotation.y = sd * 1.15;
    leaf.scale.set(1, 0.78, 1); scene.add(leaf);
  }
  // jalur batu tengah utara-selatan di antara baris makam (tidak di atas makam)
  for (let i = 0; i < 9; i++) {
    const st = cyl(0.52, 0.6, 0.09, mat(i % 2 ? '#9a8f7a' : '#8d8271'),
      -47 + (i % 2 ? 0.14 : -0.14), 0.045, -2.9 - i * 1.22, scene, 10);
    st.scale.z = 0.8; st.castShadow = false;
  }
  // makam: gundukan tanah + nisan kepala (utara) + nisan kaki kecil,
  // sebagian berlumut tua, sebagian baru; tabur bunga di beberapa makam
  const grave = (x, z, old, flowers) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    const mound = sph(1, mat(old ? '#5c5a3c' : '#6b5136', { flatShading: true }), 0, 0.02, 0, g, 14);
    mound.scale.set(0.46, 0.3, 1.02);
    for (let i = 0; i < 7; i++) { // batu tepi makam
      const a = (i / 7) * Math.PI * 2;
      sph(0.09 + rnd() * 0.05, mat('#8d8574'), Math.cos(a) * 0.52, 0.06, Math.sin(a) * 1.08, g, 7).scale.y = 0.6;
    }
    const nisanMat = mat(old ? '#6e6a5e' : '#b3aa98');
    box(0.36, 0.66, 0.1, nisanMat, 0, 0.42, -0.98, g);
    const cap = sph(0.18, nisanMat, 0, 0.75, -0.98, g, 12); cap.scale.set(1, 0.75, 0.32);
    box(0.3, 0.42, 0.09, nisanMat, 0, 0.3, 0.98, g);
    if (old) for (let i = 0; i < 4; i++)
      sph(0.07, mat('#3f7a3a', { flatShading: true }),
        (rnd() - 0.5) * 0.3, 0.3 + rnd() * 0.45, -0.92, g, 7).scale.z = 0.4;
    if (flowers) for (let i = 0; i < 14; i++) // tabur bunga: kelopak di gundukan
      sph(0.05, mat(['#f6e3ee', '#f2c21b', '#e88bb0', '#ffffff'][i % 4]),
        (rnd() - 0.5) * 0.55, 0.3 + rnd() * 0.08, (rnd() - 0.5) * 1.5, g, 7).scale.y = 0.35;
    return g;
  };
  const colsW = [-53.1, -51.2, -49.3], colsE = [-44.7, -42.8, -40.9];
  const rows = [-4.6, -7.1, -9.6, -12.1];
  rows.forEach((rz, ri) => {
    colsW.forEach((cx, ci) => grave(cx, rz, ri >= 2 || ci === 0, (ri + ci) % 3 === 0));
    colsE.forEach((cx, ci) => grave(cx, rz, ri === 3, (ri * 2 + ci) % 4 === 1));
  });
  // sudut tertua barat laut di bawah beringin besar: makam paling tua berlumut
  grave(-52.6, -12.6, true, true); grave(-50.7, -12.7, true, false);
  // kendi air kecil di samping makam yang diziarahi + bakul bunga di jalur
  const kendi = bucket('#a85f3a', 0.2, 0.34); kendi.position.set(-45.55, 0, -5.9); scene.add(kendi);
  const kendi2 = bucket('#8a6a4a', 0.18, 0.3); kendi2.position.set(-48.45, 0, -8.4); scene.add(kendi2);
  bakul(-46.2, -6.3);
  // kamboja: batang bercabang, tajuk jarang, bunga putih-merah muda, kelopak jatuh
  const kamboja = (x, z, s, seed) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g);
    const r2 = seeded(seed);
    cyl(0.14, 0.22, 1.7, mat('#8a7a66'), 0, 0.85, 0, g, 9);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26 + r2() * 0.5;
      beamLocal(g, new THREE.Vector3(0, 1.55, 0),
        new THREE.Vector3(Math.cos(a) * 1.15, 2.5 + r2() * 0.4, Math.sin(a) * 1.15), 0.07, mat('#8a7a66'));
      const crown = sph(0.72, mat('#3c6b3a', { flatShading: true }),
        Math.cos(a) * 1.3, 2.75 + r2() * 0.35, Math.sin(a) * 1.3, g, 10);
      crown.scale.y = 0.62;
      for (let j = 0; j < 6; j++)
        sph(0.07, mat(j % 2 ? '#ffffff' : '#f2b8cc'),
          Math.cos(a) * 1.3 + (r2() - 0.5) * 1.1, 2.85 + r2() * 0.4,
          Math.sin(a) * 1.3 + (r2() - 0.5) * 1.1, g, 7).castShadow = false;
    }
    for (let i = 0; i < 12; i++) // bunga kamboja jatuh di tanah
      sph(0.06, mat(i % 2 ? '#ffffff' : '#f2b8cc'),
        (r2() - 0.5) * 3.2, 0.05, (r2() - 0.5) * 3.2, g, 7).scale.y = 0.35;
    return g;
  };
  kamboja(-49.9, -3.5, 1.0, 501); kamboja(-48.6, -10.9, 1.15, 503);
  kamboja(-41.8, -8.6, 0.95, 507); kamboja(-52.9, -5.2, 1.05, 509);
  // beringin tua sudut barat laut: batang besar berakar gantung, tajuk lebar
  const banyan = new THREE.Group(); banyan.position.set(-52.4, 0, -14.6); scene.add(banyan);
  cyl(0.55, 0.85, 4.6, mat('#5d4a36'), 0, 2.3, 0, banyan, 12);
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9;
    beamLocal(banyan, new THREE.Vector3(Math.cos(a) * 0.5, 1.6, Math.sin(a) * 0.5),
      new THREE.Vector3(Math.cos(a) * 1.5, 0, Math.sin(a) * 1.5), 0.09, mat('#5d4a36'));
    beamLocal(banyan, new THREE.Vector3(0, 4.2, 0),
      new THREE.Vector3(Math.cos(a) * 2.6, 5.6 + (i % 3) * 0.4, Math.sin(a) * 2.6), 0.13, mat('#5d4a36'));
    const crown = sph(1.9, mat(i % 2 ? '#2f5c33' : '#38663a', { flatShading: true }),
      Math.cos(a) * 2.9, 6.1 + (i % 3) * 0.45, Math.sin(a) * 2.9, banyan, 12);
    crown.scale.y = 0.66;
    cyl(0.025, 0.025, 2.6, mat('#6b563e'), Math.cos(a) * 2.4, 3.6, Math.sin(a) * 2.4, banyan, 6)
      .castShadow = false; // akar gantung
  }
  const bTop = sph(2.4, mat('#2f5c33', { flatShading: true }), 0, 7.0, 0, banyan, 14);
  bTop.scale.y = 0.62;
  // bangku di jalur tengah + lampu taman hangat dekat gerbang
  benchProp(scene, -45.7, -3.3, -Math.PI / 2, '#6e5636');
  const lamp = streetLamp(-48.7, -2.9, 1);
  lamp.rotation.y = Math.PI / 2; // lengan mengarah ke jalur makam (utara)
  practicalLight(-48.7, 3.4, -3.9, 12, 11);
  // pohon latar barat/utara + rumpun bambu penutup horizon, kabut di belakang
  for (const [x, z, h, seed] of [[-56.5, -6, 7.5, 521], [-55.5, 3, 6.8, 523],
                                 [-49, -16.5, 7.2, 527], [-42, -16, 6.6, 529], [-56, 10.5, 7.0, 531]]) {
    const t = leafyTree(h, seed); t.position.set(x, 0, z); scene.add(t);
  }
  bambooCluster(-55.8, -11.5, 7, 541); bambooCluster(-55.2, 7.5, 6, 543);
  const westMountain = mountain(150, 24, '#33475c');
  westMountain.rotation.y = Math.PI / 2; westMountain.position.set(-98, 0, -4); scene.add(westMountain);
  for (let i = 0; i < 7; i++) { // garis pohon jauh barat menutup horizon datar
    const dt = leafyTree(7.5 + (i % 3), 551 + i * 7);
    dt.position.set(-63 - (i % 2) * 4, 0, -20 + i * 6); scene.add(dt);
  }
  fogBank('#c3d2e4', 6, 20, 3.4, 0.3, 83, -57, 1.6, -7);
  fogBank('#b7c7de', 5, 18, 3.0, 0.24, 89, -50, 1.5, -17.5);
  fogBank('#c3d2e4', 4, 14, 2.6, 0.18, 97, -56.5, 1.4, 5);
  // sapu lidi bersandar di bangku (dipakai Pak Wiryo di still medium)
  const sapu = new THREE.Group(); sapu.position.set(-47.15, 0, -7.3); sapu.rotation.z = 0.62; scene.add(sapu);
  cyl(0.032, 0.032, 1.85, mat('#a98a5f'), 0, 0.95, 0, sapu, 7);
  const sapuHead = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.7, 10), mat('#c9a84c', { flatShading: true }));
  sapuHead.position.y = 0.3; sapuHead.rotation.x = Math.PI; sapuHead.scale.z = 0.45;
  sapuHead.castShadow = true; sapu.add(sapuHead);
  return sapu;
}


// ================= GANG BARAT + RUMAH BU PAINEM + SUMUR TUA =================
// Gang barat dari jalan utama (mulut di celah rumah Pak Hendra-Dimas,
// pusat z=-0,6) membujur barat bersih ke sumur tua di ujung gang.
// Rumah warga segaris kedua sisi gang: pagar sejajar gang di garis
// z=-2,15 (utara) dan z=0,95 (selatan), gerbang + jalur batu kampungHouse.
// Bu Painem sisi utara dekat sumur; generik selatan dekat sumur biru/abu
// dan krem/cokelat lebih ke timur sesuai denah. Jalan utama, warung,
// pos ronda, musala, jembatan tidak disentuh.
function gangBarat() {
  // tanah halaman di bawah gang + rumah gang
  const strip = new THREE.Mesh(new THREE.BoxGeometry(36, 0.06, 28),
    new THREE.MeshLambertMaterial({ map: yardTex }));
  strip.position.set(-22.5, -0.045, -0.6); strip.receiveShadow = true; scene.add(strip);
  // gang tanah bersih, tepi lurus, dari bahu barat jalan utama ke plaza sumur
  const gang = dirtRoad(30, 2.6);
  gang.position.set(-20.6, 0.055, -0.6); scene.add(gang);
  for (const ez of [-1.92, 0.72])
    box(29.4, 0.035, 0.1, mat('#cbb590'), -20.8, 0.07, ez, scene).castShadow = false;
  for (let i = 0; i < 13; i++) // batu pijakan bahu gang, rapi dua sisi
    for (const ez of [-2.02, 0.82]) {
      const st = cyl(0.24, 0.3, 0.07, mat(i % 2 ? '#8d8574' : '#7d7462'),
        -7.6 - i * 2.25, 0.05, ez, scene, 9);
      st.scale.z = 0.75;
    }
  // pagar sisi gang di ruas timur (halaman samping Hendra/Dimas),
  // sejajar garis pagar rumah gang; gang tetap terbuka bersih
  for (const fz of [-2.15, 0.95]) {
    const f = fence(10.2, 211 + fz * 10);
    f.position.set(-11.7, 0, fz); f.scale.set(1, 0.68, 1); scene.add(f);
  }
  // papan penunjuk di sudut utara mulut gang, menghadap jalan utama
  cyl(0.06, 0.08, 2.5, mat('#6e4f30'), -6.6, 1.25, -2.3, scene, 8);
  const sign = signBoard(['KE SUMUR TUA'], 1.7, 0.46, '#6e4a2a', '#fff6dc');
  sign.position.set(-6.6, 2.28, -2.3); sign.rotation.y = Math.PI / 2;
  sign.material = new THREE.MeshBasicMaterial({ map: sign.material.map }); scene.add(sign);
  box(0.07, 0.58, 1.82, mat('#5d4326'), -6.68, 2.28, -2.3, scene);
  // rumah gang: utara menghadap selatan (ry=0), selatan menghadap utara
  // (ry=PI); pusat z dihitung dari garis pagar gang, skala seragam 1,36
  kampungHouse({ kind: 'generic', x: -21.5, z: -9.15, ry: 0, wall: '#dfe8d2', roof: '#4a7a52', seed: 59, scale: 1.36, lit: true });
  kampungHouse({ kind: 'painem',  x: -30.3, z: -9.15, ry: 0, wall: '#f2e0cc', roof: '#8a4a3a', seed: 61, scale: 1.36, lit: true });
  kampungHouse({ kind: 'generic', x: -21.5, z: 7.95, ry: Math.PI, wall: '#f6e3bc', roof: '#8a5a34', seed: 67, scale: 1.36, lit: false });
  kampungHouse({ kind: 'generic', x: -30.3, z: 7.95, ry: Math.PI, wall: '#d7e5f0', roof: '#7d8a94', seed: 71, scale: 1.36, lit: true });
  practicalLight(-31.05, 3.56, -3.64, 14, 12); // lampu teras Bu Painem
  // lampu gang hangat di bahu selatan, lengan mengarah ke gang (utara)
  for (const lx of [-23.5, -34.0]) {
    const lamp = streetLamp(lx, 1.05, 1);
    lamp.rotation.y = Math.PI / 2;
  }
  // pohon belakang rumah gang + aksen kecil, tidak menutupi gang/rumah
  const t1 = leafyTree(5.4, 73); t1.position.set(-25.8, 0, -14.6); scene.add(t1);
  const t2 = leafyTree(5.0, 79); t2.position.set(-17.8, 0, 13.2); scene.add(t2);
  for (const [x, z, r, seed] of [[-18.6, -2.7, 0.3, 83], [-26.2, 1.55, 0.28, 89], [-33.4, -2.7, 0.3, 97]]) {
    const b = bush(r, seed); b.position.set(x, r * 0.55, z); scene.add(b);
  }

  // ---- SUMUR TUA di ujung gang barat, tepi kebun ----
  const g = new THREE.Group(); g.position.set(-36.8, 0, -0.6); scene.add(g);
  // plaza semen basah berkilau + genangan pantulan lampu gang
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(3.5, 30),
    new THREE.MeshPhongMaterial({ color: '#5d6066', shininess: 85, specular: '#ffd9a0' }));
  plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.06; plaza.receiveShadow = true; g.add(plaza);
  const plazaRim = new THREE.Mesh(new THREE.TorusGeometry(3.5, 0.09, 8, 36), mat('#7d7462'));
  plazaRim.rotation.x = Math.PI / 2; plazaRim.position.y = 0.06;
  plazaRim.castShadow = plazaRim.receiveShadow = true; g.add(plazaRim);
  puddle(-35.2, 0.9, 1.15, 0.55);
  puddle(-38.3, -2.3, 0.85, 0.45);
  // bibir sumur batu bata melingkar berlumut
  const brickTex = localTex(512, 256, (gg) => {
    gg.fillStyle = '#8a7a66'; gg.fillRect(0, 0, 512, 256);
    const rnd = seeded(401);
    for (let row = 0; row < 6; row++) {
      const y = row * 43, off = row % 2 ? 64 : 0;
      for (let i = -1; i < 5; i++) {
        const l = 0.82 + rnd() * 0.36;
        gg.fillStyle = `rgb(${148 * l | 0},${92 * l | 0},${66 * l | 0})`;
        gg.fillRect(i * 128 + off + 4, y + 4, 120, 35);
        gg.fillStyle = 'rgba(70,52,38,.35)';
        gg.fillRect(i * 128 + off + 4, y + 32, 120, 7);
      }
    }
    for (let i = 0; i < 130; i++) { // lumut + noda basah
      gg.fillStyle = `rgba(${52 + rnd() * 40 | 0},${96 + rnd() * 44 | 0},52,${0.25 + rnd() * 0.45})`;
      gg.beginPath(); gg.ellipse(rnd() * 512, 120 + rnd() * 136, 6 + rnd() * 26, 4 + rnd() * 12, rnd() * 3, 0, 7); gg.fill();
    }
    for (let i = 0; i < 60; i++) {
      gg.fillStyle = `rgba(44,40,34,${0.15 + rnd() * 0.3})`;
      gg.beginPath(); gg.ellipse(rnd() * 512, rnd() * 256, 4 + rnd() * 18, 3 + rnd() * 9, rnd() * 3, 0, 7); gg.fill();
    }
  }, 3, 1);
  const bibir = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.2, 0.88, 26, 1, true),
    new THREE.MeshLambertMaterial({ map: brickTex, side: THREE.DoubleSide }));
  bibir.position.y = 0.44; bibir.castShadow = bibir.receiveShadow = true; g.add(bibir);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.04, 0.09, 10, 28), mat('#9a8a72'));
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.9;
  rim.castShadow = rim.receiveShadow = true; g.add(rim);
  // dinding dalam gelap + air jauh di bawah berkilau
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.88, 26, 1, true),
    new THREE.MeshLambertMaterial({ color: '#3a342c', side: THREE.BackSide }));
  inner.position.y = 0.46; g.add(inner);
  const water = new THREE.Mesh(new THREE.CircleGeometry(0.88, 26),
    new THREE.MeshPhongMaterial({ color: '#16283e', shininess: 160, specular: '#ffe2a0' }));
  water.rotation.x = -Math.PI / 2; water.position.y = 0.34; g.add(water);
  for (let i = 0; i < 9; i++) { // lumut di bibir luar
    const a = i * 0.72 + 0.3;
    const moss = sph(0.13 + (i % 3) * 0.04, mat('#3f7a3a', { flatShading: true }),
      Math.cos(a) * 1.14, 0.28 + (i % 4) * 0.16, Math.sin(a) * 1.14, g, 8);
    moss.scale.y = 0.55;
  }
  // tiang utara/selatan + atap kecil pelana genteng, bubungan utara-selatan
  for (const pz of [-1.32, 1.32]) cyl(0.1, 0.13, 3.15, mat('#5d4326'), 0, 1.57, pz, g, 9);
  box(0.14, 0.18, 3.0, mat('#6e4f30'), 0, 3.12, 0, g); // balok kepala tiang
  for (const sd of [-1, 1]) {
    const panel = box(2.35, 0.11, 3.55, mat('#6e3a2c'), sd * 0.92, 3.78, 0, g);
    panel.rotation.z = -sd * 0.52;
    box(0.13, 0.17, 3.55, mat('#7a3a26'), sd * 1.92, 3.22, 0, g); // lisplang eaves
  }
  const ridge = cyl(0.12, 0.12, 3.6, mat('#8a3c28'), 0, 4.32, 0, g, 9);
  ridge.rotation.x = Math.PI / 2;
  for (const gz of [-1.36, 1.36]) {
    const shape = new THREE.Shape();
    shape.moveTo(-1.55, 0); shape.lineTo(1.55, 0); shape.lineTo(0, 1.05); shape.closePath();
    const gable = new THREE.Mesh(new THREE.ShapeGeometry(shape),
      new THREE.MeshLambertMaterial({ color: '#8a6a4a', side: THREE.DoubleSide }));
    gable.position.set(0, 3.2, gz); gable.castShadow = gable.receiveShadow = true; g.add(gable);
  }
  // katrol + as + tali + timba seng tergantung di atas mulut sumur
  const axle = cyl(0.07, 0.07, 2.95, mat('#6e4f30'), 0, 2.92, 0, g, 9);
  axle.rotation.x = Math.PI / 2;
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.075, 10, 26), mat('#7c5a38'));
  wheel.position.set(0, 2.92, 0); wheel.castShadow = true; g.add(wheel);
  for (let i = 0; i < 4; i++) { // jari-jari katrol
    const spoke = box(0.07, 0.82, 0.07, mat('#6e4f30'), 0, 2.92, 0, g);
    spoke.rotation.z = i * Math.PI / 4;
  }
  cyl(0.13, 0.13, 0.34, mat('#5d4326'), 0, 2.92, 0, g, 12).rotation.x = Math.PI / 2; // hub + lilitan tali
  cyl(0.026, 0.026, 1.06, mat('#8a6a3b'), 0, 2.32, 0, g, 7);      // tali ke timba
  const timba = bucket('#9aa2a8', 0.36, 0.52); timba.position.set(0, 1.28, 0); g.add(timba);
  // engkol katrol di tiang selatan
  const crankArm = box(0.07, 0.62, 0.07, mat('#5d4326'), 0.3, 2.72, 1.48, g);
  crankArm.rotation.z = 0.5;
  const crankGrip = cyl(0.045, 0.045, 0.34, mat('#a98a5f'), 0.45, 2.48, 1.58, g, 8);
  crankGrip.rotation.x = Math.PI / 2;
  // ember + jeriken warga menunggu di plaza
  const jeriken = (x, z, col, ry) => {
    const j = new THREE.Group(); j.position.set(x, 0, z); j.rotation.y = ry; g.add(j);
    box(0.52, 0.72, 0.34, mat(col), 0, 0.42, 0, j);
    box(0.4, 0.1, 0.12, mat(col), 0, 0.84, 0, j);                 // pegangan atas
    cyl(0.09, 0.09, 0.14, mat('#f4ead2'), 0.17, 0.82, 0.1, j, 10); // tutup
    box(0.54, 0.08, 0.36, mat('#3a3a3a'), 0, 0.08, 0, j).castShadow = false;
    return j;
  };
  const e1 = bucket('#2e7ab8', 0.34, 0.5); e1.position.set(2.05, 0.06, 1.35); g.add(e1);
  const e2 = bucket('#c0392b', 0.3, 0.45); e2.position.set(2.55, 0.06, 0.55); g.add(e2);
  jeriken(1.85, -1.65, '#2e6db8', 0.3);
  jeriken(-1.95, 1.75, '#e8b81e', -0.4);
  jeriken(2.7, -0.85, '#e8e2d4', 0.9);
  // bangku kecil + gayung di tepi plaza selatan
  benchProp(g, 0.4, 2.75, 0.15, '#6e5636');
  const gayung = bucket('#37a24a', 0.2, 0.26); gayung.position.set(1.25, 0.06, 2.6); g.add(gayung);
  // pohon besar menaungi dari barat laut, tajuk tidak menutupi gang/tokoh;
  // pisang + semak aksen di tepi kebun, pagar bambu sebagian roboh (denah)
  const bigTree = leafyTree(7.6, 101); bigTree.position.set(-39.4, 0, -5.4); scene.add(bigTree);
  const bananaW = banana(4.4, 103); bananaW.position.set(-39.0, 0, 3.9); scene.add(bananaW);
  const roboh = fence(3.4, 107);
  roboh.position.set(-39.2, 0.12, -3.1); roboh.rotation.set(0.1, 0.5, 0.16); scene.add(roboh);
  for (const [x, z, r, seed] of [[-38.9, 1.9, 0.42, 109], [-34.6, -3.0, 0.34, 113]]) {
    const b = bush(r, seed); b.position.set(x, r * 0.55, z); scene.add(b);
  }
  // kabut tipis di belakang sumur (barat) + belakang rumah Painem: latar saja
  fogBank('#b7c7de', 5, 12, 3.0, 0.3, 31, -41.5, 1.4, -0.6);
  fogBank('#a9bcd6', 4, 14, 2.6, 0.2, 37, -29, 1.5, -15.5);
  return g;
}

// ================= BENGKEL + RUMAH MAS DEDI (ujung selatan kampung) =================
// Denah terkunci: bengkel sisi BARAT jalan ujung selatan (plot barat
// berikutnya setelah rumah generik merah muda z=16,5 -> pusat z=26,5),
// rumah Mas Dedi sisi TIMUR seberang jalan (plot timur berikutnya setelah
// rumah generik ungu z=24,8 -> pusat z=34,8). Bengkel muka terbuka
// menghadap timur ke jalan, fasad sejajar garis pagar barat x=-6,15,
// gerbang lebar di pagar untuk motor masuk; koridor jalan tetap bersih.
// Ciri denah: atap seng lebar miring, ban bekas bertumpuk, motor dibongkar,
// kompresor, papan "BENGKEL — TAMBAL BAN", lampu neon putih dingin
// satu-satunya di kampung (+ lampu gantung hangat di dalam).
function beamLocal(parent, a, b, r, m) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), m);
  c.position.copy(a).addScaledVector(dir, 0.5);
  c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  c.castShadow = c.receiveShadow = true; parent.add(c); return c;
}
function motorcycle() {
  // motor bebek dibongkar di stand tengah: sumbu memanjang z (depan utara),
  // profil samping terbaca dari jalan (timur). Origin di tanah tengah motor.
  const g = new THREE.Group();
  const tire = mat('#22262a'), chrome = mat('#aab3ba'), darkMetal = mat('#37474f');
  const bodyRed = mat('#b83a2e'), seatM = mat('#2c2620');
  const wheel = (z, r) => {
    const w = new THREE.Group(); w.position.set(0, r, z); g.add(w);
    const t = new THREE.Mesh(new THREE.TorusGeometry(r - 0.09, 0.095, 10, 28), tire);
    t.rotation.y = Math.PI / 2; t.castShadow = t.receiveShadow = true; w.add(t);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r - 0.2, 0.035, 8, 24), chrome);
    rim.rotation.y = Math.PI / 2; rim.castShadow = true; w.add(rim);
    for (let i = 0; i < 6; i++) {
      const sp = cyl(0.016, 0.016, (r - 0.2) * 2, chrome, 0, 0, 0, w, 5);
      sp.rotation.x = i * Math.PI / 6; sp.castShadow = false;
    }
    cyl(0.09, 0.09, 0.16, darkMetal, 0, 0, 0, w, 10).rotation.z = Math.PI / 2; // hub
    return w;
  };
  wheel(-0.82, 0.54);                       // roda depan menapak
  const rear = wheel(0.84, 0.54); rear.position.y = 0.62; // roda belakang terangkat stand
  // rangka + bodi bebek: dek kaki, tameng depan, jok panjang, tangki
  beamLocal(g, new THREE.Vector3(0, 0.52, -0.72), new THREE.Vector3(0, 1.06, -0.52), 0.055, darkMetal); // fork
  beamLocal(g, new THREE.Vector3(0.09, 0.54, -0.82), new THREE.Vector3(0.09, 1.04, -0.55), 0.04, chrome);
  beamLocal(g, new THREE.Vector3(-0.09, 0.54, -0.82), new THREE.Vector3(-0.09, 1.04, -0.55), 0.04, chrome);
  const shield = box(0.42, 0.78, 0.16, bodyRed, 0, 0.86, -0.56, g); shield.rotation.x = 0.32; // tameng kaki
  box(0.46, 0.1, 0.62, darkMetal, 0, 0.42, -0.12, g);              // dek kaki
  const tank = sph(0.3, bodyRed, 0, 0.92, 0.08, g, 14); tank.scale.set(0.72, 0.62, 1.5);
  const seat = box(0.44, 0.16, 1.05, seatM, 0, 1.04, 0.52, g); seat.rotation.x = -0.05;
  box(0.4, 0.34, 0.72, bodyRed, 0, 0.78, 0.62, g);                 // bodi belakang
  const fenderF = box(0.3, 0.07, 0.72, bodyRed, 0, 1.1, -0.82, g); fenderF.rotation.x = 0.18;
  const fenderR = box(0.32, 0.07, 0.66, bodyRed, 0, 1.22, 0.86, g); fenderR.rotation.x = -0.28;
  // mesin terbuka sisi timur: blok, sirip, bak kopling bundar + baut
  box(0.52, 0.52, 0.66, mat('#6b7078'), 0, 0.52, 0.18, g);
  for (let i = 0; i < 4; i++) box(0.56, 0.045, 0.6, mat('#4c5258'), 0, 0.36 + i * 0.12, 0.18, g).castShadow = false;
  cyl(0.21, 0.21, 0.1, mat('#8b9299'), 0.29, 0.52, 0.2, g, 18).rotation.z = Math.PI / 2; // bak kopling
  cyl(0.07, 0.07, 0.13, mat('#d9a441'), 0.32, 0.52, 0.2, g, 10).rotation.z = Math.PI / 2; // baut tengah
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    cyl(0.028, 0.028, 0.12, darkMetal, 0.32, 0.52 + Math.sin(a) * 0.155, 0.2 + Math.cos(a) * 0.155, g, 7)
      .rotation.z = Math.PI / 2;
  }
  // knalpot chrome sisi timur + leher pipa dari mesin
  beamLocal(g, new THREE.Vector3(0.2, 0.42, -0.05), new THREE.Vector3(0.3, 0.34, 0.42), 0.055, chrome);
  const muff = cyl(0.11, 0.13, 0.78, chrome, 0.31, 0.42, 0.78, g, 14); muff.rotation.x = Math.PI / 2 - 0.1;
  cyl(0.07, 0.07, 0.06, mat('#22262a'), 0.31, 0.46, 1.18, g, 12).rotation.x = Math.PI / 2;
  // rantai + lengan ayun ke roda belakang terangkat
  beamLocal(g, new THREE.Vector3(0.16, 0.5, 0.3), new THREE.Vector3(0.16, 0.62, 0.84), 0.045, darkMetal);
  beamLocal(g, new THREE.Vector3(-0.16, 0.5, 0.3), new THREE.Vector3(-0.16, 0.62, 0.84), 0.045, darkMetal);
  const chain = box(0.05, 0.07, 0.62, mat('#2c2620'), 0.2, 0.58, 0.56, g); chain.rotation.x = 0.1;
  // setang + spion + lampu depan
  beamLocal(g, new THREE.Vector3(0, 1.06, -0.52), new THREE.Vector3(0, 1.28, -0.44), 0.045, darkMetal);
  const bar = cyl(0.035, 0.035, 0.78, chrome, 0, 1.3, -0.43, g, 8); bar.rotation.z = Math.PI / 2;
  for (const sx of [-0.36, 0.36]) {
    cyl(0.045, 0.045, 0.2, seatM, sx, 1.3, -0.43, g, 8).rotation.z = Math.PI / 2; // grip
    beamLocal(g, new THREE.Vector3(sx * 0.8, 1.32, -0.43), new THREE.Vector3(sx, 1.52, -0.47), 0.02, chrome);
    const mir = sph(0.1, chrome, sx, 1.56, -0.47, g, 12); mir.scale.set(1.25, 0.85, 0.35);
  }
  cyl(0.14, 0.16, 0.18, darkMetal, 0, 1.14, -0.6, g, 14).rotation.x = Math.PI / 2;
  const lampGlass = new THREE.Mesh(new THREE.CircleGeometry(0.125, 18),
    new THREE.MeshBasicMaterial({ color: '#ffe9b8' }));
  lampGlass.position.set(0, 1.14, -0.7); lampGlass.rotation.y = Math.PI; g.add(lampGlass);
  // rak belakang + plat nomor
  box(0.44, 0.05, 0.4, darkMetal, 0, 1.16, 1.08, g);
  const plate = signBoard(['B 4217 KD'], 0.46, 0.2, '#1c1e26', '#ffffff');
  plate.position.set(0, 0.94, 1.24); plate.rotation.x = 0.2; g.add(plate);
  // stand tengah turun: dua kaki + palang, roda belakang terangkat jelas
  for (const sx of [-0.2, 0.2]) {
    beamLocal(g, new THREE.Vector3(sx, 0.42, 0.34), new THREE.Vector3(sx, 0.02, 0.58), 0.04, darkMetal);
    box(0.16, 0.05, 0.3, darkMetal, sx, 0.025, 0.62, g);
  }
  beamLocal(g, new THREE.Vector3(-0.2, 0.16, 0.5), new THREE.Vector3(0.2, 0.16, 0.5), 0.035, darkMetal);
  return g;
}
function wrenchProp(scale = 1) {
  const g = new THREE.Group();
  const steel = mat('#c9cdd2');
  const handle = box(0.09, 0.62, 0.045, steel, 0, 0, 0, g);
  const head = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.045, 8, 18, 4.4), steel);
  head.position.y = 0.38; head.rotation.z = 2.2; head.castShadow = true; g.add(head);
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.04, 8, 18), steel);
  tail.position.y = -0.36; tail.castShadow = true; g.add(tail);
  g.scale.setScalar(scale);
  return g;
}
function bengkel() {
  // tanah halaman selatan kedua sisi jalan (lanjutan strip kampung)
  for (const [cx, w] of [[-11.4, 10.5], [6.1, 11.9]]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, 22),
      new THREE.MeshLambertMaterial({ map: yardTex }));
    strip.position.set(cx, -0.015, 39.5); strip.receiveShadow = true; scene.add(strip);
  }
  for (const sx of [-5.82, -0.18]) { // bahu jalan lanjutan selatan, koridor tetap bersih
    const sh = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.07, 14),
      new THREE.MeshLambertMaterial({ map: yardTex }));
    sh.position.set(sx, 0.0, 44); sh.receiveShadow = true; scene.add(sh);
  }
  for (const ex of [-5.6, -0.4])
    box(0.1, 0.035, 14, mat('#cbb590'), ex, 0.065, 44, scene).castShadow = false;
  const g = new THREE.Group(); g.position.set(-11.9, 0, 26.5); scene.add(g);
  const wallM = mat('#99876c'), trimM = mat('#37474f'), woodDark = mat('#5d4326');
  // lantai semen bengkel + pelataran sampai pagar, noda oli
  const floorTex = localTex(512, 512, (gg) => {
    gg.fillStyle = '#7a7d80'; gg.fillRect(0, 0, 512, 512);
    const rnd = seeded(7331);
    for (let i = 0; i < 3600; i++) {
      gg.fillStyle = `rgba(${86 + rnd() * 60 | 0},${88 + rnd() * 56 | 0},${84 + rnd() * 48 | 0},${0.25 + rnd() * 0.4})`;
      gg.fillRect(rnd() * 512, rnd() * 512, 2 + rnd() * 6, 2 + rnd() * 5);
    }
    gg.strokeStyle = 'rgba(52,54,56,.8)'; gg.lineWidth = 5;
    gg.beginPath(); gg.moveTo(256, 0); gg.lineTo(256, 512); gg.stroke();
    gg.beginPath(); gg.moveTo(0, 256); gg.lineTo(512, 256); gg.stroke();
    for (let i = 0; i < 26; i++) { // noda oli
      gg.fillStyle = `rgba(24,22,20,${0.2 + rnd() * 0.4})`;
      gg.beginPath(); gg.ellipse(rnd() * 512, rnd() * 512, 12 + rnd() * 52, 7 + rnd() * 26, rnd() * 3, 0, 7); gg.fill();
    }
    for (let i = 0; i < 40; i++) { // bekas ban
      gg.strokeStyle = `rgba(34,34,36,${0.14 + rnd() * 0.2})`; gg.lineWidth = 7 + rnd() * 7;
      const x = rnd() * 512, y = rnd() * 512;
      gg.beginPath(); gg.moveTo(x, y); gg.quadraticCurveTo(x + 60 - rnd() * 120, y + 40, x + 30 - rnd() * 60, y + 110); gg.stroke();
    }
  }, 2, 2);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(9.3, 0.12, 9.4),
    new THREE.MeshLambertMaterial({ map: floorTex }));
  floor.position.set(1.05, 0.03, 0); floor.receiveShadow = true; g.add(floor);
  // dinding belakang (barat) + dinding samping utara/selatan, muka timur terbuka
  box(0.28, 4.5, 8.7, wallM, -3.35, 2.25, 0, g);
  box(0.34, 0.9, 8.76, trimM, -3.35, 0.45, 0, g);                    // lis bawah gelap
  for (const sz of [-4.28, 4.28]) {
    box(6.7, 4.35, 0.26, wallM, -0.05, 2.17, sz, g);
    box(6.76, 0.9, 0.32, trimM, -0.05, 0.45, sz, g);
  }
  // jendela kecil dinding utara menyala neon dari dalam
  const winGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.95),
    new THREE.MeshBasicMaterial({ color: '#dff2ff' }));
  winGlow.position.set(-0.6, 2.9, -4.43); winGlow.rotation.y = Math.PI; g.add(winGlow);
  box(1.66, 1.11, 0.08, trimM, -0.6, 2.9, -4.4, g);
  // tiang muka + balok melintang + rangka atap seng miring satu arah
  for (const pz of [-4.05, 4.05]) {
    box(0.3, 4.15, 0.3, trimM, 3.15, 2.07, pz, g);
    box(0.44, 0.3, 0.44, mat('#6b7078'), 3.15, 0.15, pz, g);
  }
  box(0.3, 0.34, 8.7, trimM, 3.15, 4.22, 0, g);                      // balok muka
  for (const rz of [-3.2, -1.6, 0, 1.6, 3.2]) {                     // kasau terlihat dari bawah
    const rafter = box(7.7, 0.14, 0.16, woodDark, -0.1, 4.78, rz, g);
    rafter.rotation.z = -0.155;
  }
  const seng = new THREE.MeshLambertMaterial({ map: sengTex });
  const roof = box(8.1, 0.13, 9.7, seng, -0.15, 4.95, 0, g);
  roof.rotation.z = -0.155;                                          // eaves timur rendah menaungi muka
  box(0.16, 0.24, 9.7, mat('#5f6a71'), 3.82, 4.32, 0, g);            // lisplang eaves timur
  box(0.16, 0.24, 9.7, mat('#5f6a71'), -4.1, 5.56, 0, g);            // lisplang barat tinggi
  for (const sz of [-4.82, 4.82]) {                                  // lisplang samping mengikuti miring
    const side = box(8.1, 0.2, 0.14, mat('#5f6a71'), -0.15, 4.88, sz, g);
    side.rotation.z = -0.155;
  }
  // papan nama besar di fasad, menghadap jalan (timur), terbaca dari HP
  const signTex = localTex(1024, 256, (gg) => {
    gg.fillStyle = '#1f3a4a'; gg.fillRect(0, 0, 1024, 256);
    gg.strokeStyle = '#e8762a'; gg.lineWidth = 14; gg.strokeRect(16, 16, 992, 224);
    gg.fillStyle = '#fff6dc'; gg.textAlign = 'center'; gg.textBaseline = 'middle';
    gg.font = '900 104px Arial'; gg.fillText('BENGKEL DEDI', 512, 92);
    gg.fillStyle = '#ffd9a0'; gg.font = '800 58px Arial';
    gg.fillText('TAMBAL BAN • SERVIS MOTOR', 512, 196);
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 1.65),
    new THREE.MeshBasicMaterial({ map: signTex }));
  sign.position.set(3.42, 5.05, 0); sign.rotation.y = Math.PI / 2; g.add(sign);
  box(0.1, 1.8, 6.8, trimM, 3.34, 5.05, 0, g);
  for (const pz of [-2.6, 2.6]) cyl(0.05, 0.05, 0.85, trimM, 3.3, 4.42, pz, g, 7); // penyangga papan
  // lampu neon putih dingin di bawah balok muka (satu-satunya cahaya dingin)
  const neon = cyl(0.045, 0.045, 6.2, new THREE.MeshBasicMaterial({ color: '#eaf6ff' }), 3.3, 3.98, 0, g, 10);
  neon.rotation.x = Math.PI / 2; neon.castShadow = false;
  box(0.16, 0.09, 6.4, mat('#cfd6da'), 3.3, 4.08, 0, g);
  const neonGlow = fogPuff('#cfe8ff', 7.5, 2.6, 0.34);
  neonGlow.position.set(3.7, 3.9, 0); g.add(neonGlow);
  const neonLight = new THREE.PointLight('#dff2ff', 34, 19, 1.9);
  neonLight.position.set(3.9, 3.7, 0); g.add(neonLight);
  // lampu gantung hangat di dalam bengkel
  cyl(0.025, 0.025, 0.9, mat('#2e3a42'), -1.3, 4.35, -1.9, g, 6);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.36, 14), mat('#37474f'));
  shade.position.set(-1.3, 3.88, -1.9); shade.castShadow = true; g.add(shade);
  sph(0.16, new THREE.MeshBasicMaterial({ color: '#ffe2a0' }), -1.3, 3.72, -1.9, g, 12).castShadow = false;
  const warmGlow = fogPuff('#ffb45e', 3.6, 3.6, 0.42);
  warmGlow.position.set(-1.3, 3.72, -1.8); g.add(warmGlow);
  const warmLight = new THREE.PointLight('#ffb45e', 20, 14, 1.9);
  warmLight.position.set(-1.3, 3.6, -1.8); g.add(warmLight);

  // ---- motor dibongkar di stand, dekat muka terbuka ----
  const moto = motorcycle(); moto.position.set(1.95, 0.09, -1.15); moto.rotation.y = 0.55; g.add(moto);
  puddle(-9.35, 26.15, 0.85, 0.6);                                   // genangan oli/bensin di bawah mesin
  // kunci pas menempel baut bak kopling (tangan Mas Dedi menyusul di still)
  const wrench = wrenchProp(0.72);
  wrench.position.set(2.58, 0.62, -1.02); wrench.rotation.set(0.2, Math.PI / 2, 0.85); g.add(wrench);
  // bak oli bekas + lap + toolbox terbuka di lantai dekat motor
  cyl(0.34, 0.26, 0.2, mat('#2c2620'), 2.75, 0.19, 0.15, g, 14);
  cyl(0.3, 0.3, 0.04, mat('#17140f'), 2.75, 0.3, 0.15, g, 14).castShadow = false;
  const rag = box(0.62, 0.07, 0.46, mat('#7d8a94'), 2.5, 0.13, -2.35, g); rag.rotation.y = 0.4;
  box(0.85, 0.34, 0.46, mat('#c0392b'), 1.15, 0.26, 0.85, g);        // toolbox merah
  box(0.85, 0.08, 0.46, mat('#96281b'), 1.15, 0.47, 0.62, g).rotation.x = -0.7; // tutup terbuka
  box(0.45, 0.07, 0.08, mat('#26303a'), 1.15, 0.5, 0.85, g);
  const w2 = wrenchProp(0.8); w2.position.set(0.85, 0.55, 0.85); w2.rotation.set(Math.PI / 2, 0, 0.5); g.add(w2);
  const w3 = wrenchProp(0.65); w3.position.set(1.45, 0.55, 0.8); w3.rotation.set(Math.PI / 2, 0, -0.7); g.add(w3);

  // ---- papan alat di dinding belakang: kunci pas/obeng tergantung rapi ----
  const boardTex = localTex(512, 384, (gg) => {
    gg.fillStyle = '#4a3a28'; gg.fillRect(0, 0, 512, 384);
    const rnd = seeded(551);
    for (let x = 24; x < 512; x += 48) for (let y = 24; y < 384; y += 48) {
      gg.fillStyle = 'rgba(20,14,8,.85)'; gg.beginPath(); gg.arc(x, y, 5, 0, 7); gg.fill();
    }
    gg.fillStyle = '#ffd9a0'; gg.font = '900 40px Arial'; gg.textAlign = 'center';
    gg.fillText('PERALATAN', 256, 52);
    for (let i = 0; i < 8; i++) { // siluet kunci pas dua baris
      const x = 64 + (i % 4) * 128, y = i < 4 ? 150 : 285;
      gg.strokeStyle = '#d7dde2'; gg.lineWidth = 17; gg.lineCap = 'round';
      gg.beginPath(); gg.moveTo(x, y - 52); gg.lineTo(x, y + 52); gg.stroke();
      gg.lineWidth = 13; gg.beginPath(); gg.arc(x, y - 66, 24, 0.6, 5.2); gg.stroke();
      gg.beginPath(); gg.arc(x, y + 66, 18, 0, 7); gg.stroke();
    }
    for (let i = 0; i < 3; i++) { // obeng gagang warna
      const x = 128 + i * 128;
      gg.strokeStyle = ['#e8762a', '#3a7bd5', '#c62828'][i]; gg.lineWidth = 24;
      gg.beginPath(); gg.moveTo(x, 205); gg.lineTo(x, 248); gg.stroke();
    }
  });
  const board = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 2.32),
    new THREE.MeshLambertMaterial({ map: boardTex }));
  board.position.set(-3.16, 2.45, -1.7); board.rotation.y = Math.PI / 2; g.add(board);
  box(0.09, 2.48, 3.26, woodDark, -3.22, 2.45, -1.7, g);
  // kalender + poster oli di dinding belakang selatan papan alat
  const cal = signBoard(['2026', 'DESEMBER'], 0.85, 1.1, '#f4ead2', '#8a3324');
  cal.position.set(-3.16, 2.6, 1.15); cal.rotation.y = Math.PI / 2;
  cal.material = new THREE.MeshBasicMaterial({ map: cal.material.map }); g.add(cal);
  const poster = signBoard(['OLI MESIN', 'GANTI TIAP', '2000 KM'], 1.15, 1.45, '#e8762a', '#1f3a4a');
  poster.position.set(-3.16, 2.45, 2.75); poster.rotation.y = Math.PI / 2;
  poster.material = new THREE.MeshBasicMaterial({ map: poster.material.map }); g.add(poster);
  // rak suku cadang dinding utara: botol oli, ban dalam, kotak busi
  const shelf = new THREE.Group(); shelf.position.set(-0.7, 0, -3.95); g.add(shelf);
  for (const lx of [-1.7, 1.7]) box(0.12, 2.5, 0.55, trimM, lx, 1.25, 0, shelf);
  for (const sy of [0.45, 1.3, 2.15]) box(3.6, 0.09, 0.6, woodDark, 0, sy, 0, shelf);
  const oilCols = ['#e8762a', '#2e6db8', '#c62828', '#3f6d45', '#f2c21b', '#37474f'];
  for (let i = 0; i < 6; i++) { // botol oli baris atas
    const bx = -1.45 + i * 0.58;
    box(0.34, 0.62, 0.3, mat(oilCols[i]), bx, 2.51, 0, shelf);
    cyl(0.07, 0.07, 0.16, mat('#26303a'), bx + 0.08, 2.9, 0, shelf, 8);
    box(0.3, 0.3, 0.03, mat('#f4ead2'), bx, 2.48, 0.17, shelf).castShadow = false;
  }
  for (let i = 0; i < 4; i++) { // kotak suku cadang baris tengah
    box(0.62, 0.52, 0.44, mat(['#b98d5f', '#8a6a42', '#a98a5f', '#7d7462'][i]),
      -1.3 + i * 0.88, 1.61, 0, shelf).rotation.y = (i % 2 ? 0.08 : -0.06);
  }
  for (let i = 0; i < 3; i++) { // ban dalam terlipat + jeriken baris bawah
    const tube = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.11, 9, 20), mat('#2c2f33'));
    tube.position.set(-1.25 + i * 0.85, 0.82, 0.05); tube.rotation.x = 0.25;
    tube.castShadow = true; shelf.add(tube);
  }
  box(0.52, 0.72, 0.36, mat('#2e6db8'), 1.45, 0.86, 0, shelf);
  box(0.4, 0.1, 0.12, mat('#2e6db8'), 1.45, 1.28, 0, shelf);
  // meja kerja dinding selatan: ragum, lampu meja, suku cadang, lap
  const bench = new THREE.Group(); bench.position.set(-0.9, 0, 3.85); g.add(bench);
  box(3.6, 0.14, 0.85, new THREE.MeshLambertMaterial({ map: tableTex }), 0, 1.02, 0, bench);
  for (const [lx, lz] of [[-1.65, -0.32], [1.65, -0.32], [-1.65, 0.32], [1.65, 0.32]])
    box(0.13, 0.96, 0.13, trimM, lx, 0.48, lz, bench);
  box(3.3, 0.09, 0.7, woodDark, 0, 0.32, 0, bench);
  box(0.5, 0.42, 0.4, mat('#2e5aa8'), -1.35, 1.3, -0.1, bench);      // ragum
  box(0.56, 0.16, 0.16, mat('#6b7078'), -1.35, 1.58, -0.1, bench);
  const viseBar = cyl(0.03, 0.03, 0.72, mat('#c9cdd2'), -1.35, 1.42, 0.18, bench, 7);
  viseBar.rotation.x = Math.PI / 2;
  const gear = cyl(0.3, 0.3, 0.12, mat('#8b9299'), -0.35, 1.15, 0.05, bench, 12); // gir di meja
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    box(0.13, 0.12, 0.13, mat('#6b7078'), -0.35 + Math.cos(a) * 0.33, 1.15, 0.05 + Math.sin(a) * 0.33, bench);
  }
  cyl(0.16, 0.19, 0.5, mat('#37474f'), 0.55, 1.34, -0.15, bench, 12); // aki motor
  box(0.34, 0.1, 0.4, mat('#c62828'), 0.55, 1.64, -0.15, bench);
  const benchRag = box(0.66, 0.07, 0.48, mat('#5d7a94'), 1.35, 1.12, 0.08, bench); benchRag.rotation.y = -0.3;
  const wBench = wrenchProp(0.9); wBench.position.set(0.05, 1.16, 0.22);
  wBench.rotation.set(Math.PI / 2, 0, 0.9); bench.add(wBench);
  for (const [bx, bc] of [[-1.2, '#e8762a'], [-0.4, '#2e6db8'], [0.5, '#c62828']]) // oli di kolong meja
    box(0.4, 0.62, 0.34, mat(bc), bx, 0.68, 0, bench);
  // kompresor sudut selatan dalam: tangki horizontal, motor, selang ke motor
  const comp = new THREE.Group(); comp.position.set(2.35, 0, 3.45); comp.rotation.y = 0.25; g.add(comp);
  const tankC = cyl(0.42, 0.42, 1.5, mat('#2e6db8'), 0, 0.55, 0, comp, 18); tankC.rotation.z = Math.PI / 2;
  for (const lx of [-0.55, 0.55]) box(0.14, 0.34, 0.6, trimM, lx, 0.17, 0, comp);
  box(0.62, 0.5, 0.52, mat('#37474f'), -0.25, 1.2, 0, comp);         // motor kompresor
  cyl(0.2, 0.2, 0.34, mat('#6b7078'), 0.42, 1.22, 0, comp, 14).rotation.z = Math.PI / 2;
  cyl(0.09, 0.09, 0.05, mat('#f4ead2'), 0.78, 0.95, 0.3, comp, 12).rotation.x = Math.PI / 2; // meteran
  const hose = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.045, 8, 26), mat('#c62828'));
  hose.position.set(1.55, 0.14, 2.2); hose.rotation.x = Math.PI / 2; hose.castShadow = true; g.add(hose);
  beamLocal(g, new THREE.Vector3(2.2, 0.75, 3.2), new THREE.Vector3(1.7, 0.16, 2.45), 0.04, mat('#c62828'));
  // tumpukan ban bekas sudut utara pelataran + ban tersandar dinding
  const tireStack = (x, z, n, r = 0.52) => {
    for (let i = 0; i < n; i++) {
      const t = new THREE.Mesh(new THREE.TorusGeometry(r - 0.14, 0.15, 10, 24), mat('#22262a'));
      t.position.set(x + (i % 2 ? 0.05 : -0.04), 0.24 + i * 0.29, z + (i % 3 - 1) * 0.04);
      t.rotation.x = Math.PI / 2; t.castShadow = t.receiveShadow = true; g.add(t);
    }
  };
  tireStack(4.35, -3.55, 4); tireStack(4.5, -2.35, 3, 0.46);
  const leanTire = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.15, 10, 24), mat('#2c2f33'));
  leanTire.position.set(3.55, 0.55, 3.95); leanTire.rotation.set(0.18, 0.5, 0);
  leanTire.castShadow = true; g.add(leanTire);
  // drum oli sudut selatan pelataran + ember + jeriken
  const drum = cyl(0.42, 0.42, 1.15, mat('#2e5a7a'), 4.55, 0.66, 3.55, g, 18);
  for (const dy of [0.32, 0.68, 1.04]) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.03, 8, 22), mat('#244a66'));
    rib.position.set(4.55, dy, 3.55); rib.rotation.x = Math.PI / 2; rib.castShadow = true; g.add(rib);
  }
  cyl(0.1, 0.1, 0.09, mat('#c9cdd2'), 4.4, 1.28, 3.42, g, 10);
  const bkD = bucket('#37474f', 0.32, 0.48); bkD.position.set(4.95, 0.09, 2.35); g.add(bkD);
  box(0.46, 0.62, 0.32, mat('#e8b81e'), 4.95, 0.4, 2.55, g).rotation.y = 0.3; // jeriken bensin
  // pagar garis barat x=-6,15 (lokal 5,75) dua segmen + gerbang lebar motor
  for (const [fz, len] of [[-3.55, 2.3], [3.55, 2.3]]) {
    const f = fence(len, 311 + fz * 10);
    f.position.set(5.75, 0, fz); f.rotation.y = Math.PI / 2; f.scale.set(1, 0.68, 1); g.add(f);
  }
  for (const gz of [-2.35, 2.35]) box(0.17, 1.25, 0.17, trimM, 5.75, 0.62, gz, g);
  const gateSign = signBoard(['BUKA'], 0.72, 0.36, '#2e7a4a', '#fff6dc');
  gateSign.position.set(5.82, 1.32, -2.35); gateSign.rotation.y = Math.PI / 2;
  gateSign.material = new THREE.MeshBasicMaterial({ map: gateSign.material.map }); g.add(gateSign);
  for (let i = 0; i < 4; i++) { // jalur batu gerbang -> muka bengkel
    const st = cyl(0.36, 0.42, 0.07, mat(i % 2 ? '#8d8574' : '#7d7462'),
      5.15 - i * 0.62, 0.13, 1.55, g, 9);
    st.scale.z = 0.75;
  }
  localPot(g, 5.25, -4.35, 0.9, 317); localPot(g, 5.25, 4.4, 0.85, 331);
  bicycle(-7.45, 30.55, 0.5); // sepeda pelanggan di pelataran selatan, di dalam pagar
  // pohon belakang bengkel + kabut latar selatan jalan
  const bt = leafyTree(5.6, 337); bt.position.set(-17.8, 0, 21.5); scene.add(bt);
  fogBank('#b7c7de', 5, 15, 3.0, 0.28, 53, -3.0, 1.5, 46);   // ujung selatan jalan berkabut
  fogBank('#a9bcd6', 4, 13, 2.8, 0.22, 59, -19.5, 1.6, 28);  // belakang bengkel

  // ---- rumah Mas Dedi seberang jalan (timur), pagar sejajar garis timur ----
  kampungHouse({ kind: 'dedi', x: 7.15, z: 34.8, ry: -Math.PI / 2,
                 wall: '#cfe0e2', roof: '#b85c38', seed: 83, scale: 1.36, lit: true });
  practicalLight(1.7, 3.6, 33.9, 13, 11); // lampu teras rumah Mas Dedi
  const dt = leafyTree(5.3, 347); dt.position.set(11.6, 0, 39.6); scene.add(dt); // belakang rumah
  streetLamp(0.35, 30.5, -1);            // lampu jalan bahu timur dekat bengkel
  streetLamp(-6.35, 34.5, 1, false);     // lampu jalan bahu barat selatan
  const poleS = powerPole(8.6); poleS.position.set(-6.45, 0, 37.5); scene.add(poleS);
  scene.add(wire(new THREE.Vector3(-6.45, 8.15, 1.5), new THREE.Vector3(-6.45, 8.15, 37.5), 1.6));
  return g;
}

// ================= SEKOLAH DASAR + RUMAH BU TINI (gang selatan) =================
// Denah terkunci: SD di ujung gang selatan sisi barat (±180 m dari warung,
// lokasi terjauh di dalam kampung), halaman luas berpagar, gedung panjang
// dinding kuning pucat atap genteng, tiang bendera, papan nama, ring
// basket/ayunan, pohon besar di halaman. Rumah Bu Tini di gang selatan
// samping sekolah (sisi selatan gang, menghadap utara ke gang). Gang
// selatan membujur barat dari jalan utama di selatan bengkel (pusat z=40,5,
// bersih lebar 2,6); tiang listrik bengkel di mulut gang utara tidak
// digeser. Lokal sekolah: x timur (gerbang/gang), z selatan; gedung di
// barat halaman menghadap timur.
function sekolah() {
  // tanah dasar gang selatan + sekolah + rumah Bu Tini
  const strip = new THREE.Mesh(new THREE.BoxGeometry(34.6, 0.06, 26),
    new THREE.MeshLambertMaterial({ map: yardTex }));
  strip.position.set(-23.3, -0.04, 43); strip.receiveShadow = true; scene.add(strip);
  // gang tanah bersih, tepi lurus, dari bahu barat jalan utama ke gerbang SD
  const gang = dirtRoad(20.6, 2.6);
  gang.position.set(-15.7, 0.055, 40.5); scene.add(gang);
  for (const ez of [39.18, 41.82])
    box(20, 0.035, 0.1, mat('#cbb590'), -15.8, 0.07, ez, scene).castShadow = false;
  for (let i = 0; i < 9; i++) // batu pijakan bahu gang, rapi dua sisi
    for (const ez of [39.02, 41.98]) {
      const st = cyl(0.24, 0.3, 0.07, mat(i % 2 ? '#8d8574' : '#7d7462'),
        -7.4 - i * 2.2, 0.05, ez, scene, 9);
      st.scale.z = 0.75;
    }
  // pagar sisi gang ruas timur sejajar garis pagar rumah gang
  for (const fz of [39.05, 41.95]) {
    const f = fence(10.2, 421 + fz * 10);
    f.position.set(-11.5, 0, fz); f.scale.set(1, 0.68, 1); scene.add(f);
  }
  // papan penunjuk di sudut utara mulut gang, menghadap jalan utama
  cyl(0.06, 0.08, 2.5, mat('#6e4f30'), -6.6, 1.25, 38.3, scene, 8);
  const gsign = signBoard(['KE SEKOLAH'], 1.7, 0.46, '#2e5a3c', '#fff6dc');
  gsign.position.set(-6.6, 2.28, 38.3); gsign.rotation.y = Math.PI / 2;
  gsign.material = new THREE.MeshBasicMaterial({ map: gsign.material.map }); scene.add(gsign);
  box(0.07, 0.58, 1.82, mat('#5d4326'), -6.68, 2.28, 38.3, scene);
  // lampu gang hangat di bahu selatan, lengan mengarah ke gang (utara)
  for (const lx of [-14.5, -24.2]) {
    const lamp = streetLamp(lx, 42.15, 1);
    lamp.rotation.y = Math.PI / 2;
  }

  const g = new THREE.Group(); g.position.set(-32, 0, 40.5); scene.add(g);
  const trimG = mat('#3f7a52'), woodDark = mat('#5d4326');
  // halaman semen/paving luas + garis upacara putih + jalur gerbang-teras
  const yardSlabTex = localTex(512, 512, (gg) => {
    gg.fillStyle = '#8b8d84'; gg.fillRect(0, 0, 512, 512);
    const rnd = seeded(9021);
    for (let i = 0; i < 3200; i++) {
      gg.fillStyle = `rgba(${104 + rnd() * 52 | 0},${106 + rnd() * 48 | 0},${92 + rnd() * 40 | 0},${0.25 + rnd() * 0.4})`;
      gg.fillRect(rnd() * 512, rnd() * 512, 2 + rnd() * 6, 2 + rnd() * 5);
    }
    gg.strokeStyle = 'rgba(70,72,64,.75)'; gg.lineWidth = 4;
    for (let i = 0; i <= 4; i++) {
      gg.beginPath(); gg.moveTo(i * 128, 0); gg.lineTo(i * 128, 512); gg.stroke();
      gg.beginPath(); gg.moveTo(0, i * 128); gg.lineTo(512, i * 128); gg.stroke();
    }
    for (let i = 0; i < 26; i++) { // noda tanah/daun
      gg.fillStyle = `rgba(${86 + rnd() * 40 | 0},${78 + rnd() * 34 | 0},52,${0.14 + rnd() * 0.25})`;
      gg.beginPath(); gg.ellipse(rnd() * 512, rnd() * 512, 14 + rnd() * 46, 8 + rnd() * 24, rnd() * 3, 0, 7); gg.fill();
    }
  }, 3, 3);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(12.9, 0.07, 15.4),
    new THREE.MeshLambertMaterial({ map: yardSlabTex }));
  slab.position.set(0.05, 0.015, 0); slab.receiveShadow = true; g.add(slab);
  for (const lz of [-2.4, 0, 2.4]) // garis baris upacara menghadap tiang bendera
    box(5.6, 0.03, 0.14, mat('#e8e2d4'), 2.9, 0.065, lz, g).castShadow = false;
  for (let i = 0; i < 6; i++) { // jalur batu gerbang -> teras kelas tengah
    const st = cyl(0.38, 0.44, 0.07, mat(i % 2 ? '#8d8574' : '#7d7462'),
      5.9 - i * 1.05, 0.08, 0, g, 9);
    st.scale.z = 0.75;
  }
  puddle(-27.8, 43.9, 0.95, 0.55); // genangan halaman memantulkan lampu gerbang

  // ---- gedung kelas panjang: dinding kuning pucat, lis hijau, genteng ----
  box(5.0, 0.42, 13.4, mat('#b9a888'), -3.8, 0.21, 0, g);              // fondasi
  box(4.6, 3.6, 13, new THREE.MeshLambertMaterial({ map: wallTex('#f2e3ac') }), -3.8, 2.1, 0, g);
  box(4.66, 0.36, 13.06, trimG, -3.8, 0.56, 0, g);                     // lis bawah hijau SD
  box(4.66, 0.22, 13.06, mat('#fdf6e3'), -3.8, 3.98, 0, g);            // lisplang dinding
  for (const pz of [-6.5, -2.17, 2.17, 6.5])                            // pilaster antar kelas
    box(0.2, 3.6, 0.36, mat('#e8cf9f'), -1.44, 2.1, pz, g);
  // atap genteng pelana bubungan utara-selatan, panel bertemu tertutup
  const genteng = new THREE.MeshLambertMaterial({ map: roofTex('#b84a2e') });
  for (const sd of [-1, 1]) {
    const panel = box(3.35, 0.12, 14.2, genteng, -3.8 + sd * 1.375, 4.77, 0, g);
    panel.rotation.z = -sd * 0.519;
    box(0.15, 0.2, 14.2, mat('#7a3a26'), -3.8 + sd * 2.75, 3.98, 0, g); // lisplang eaves
  }
  const ridge = cyl(0.13, 0.13, 14.3, mat('#8a3c28'), -3.8, 5.58, 0, g, 9);
  ridge.rotation.x = Math.PI / 2;
  for (const gz of [-6.52, 6.52]) { // gable kuning di ujung utara/selatan
    const shape = new THREE.Shape();
    shape.moveTo(-2.72, 0); shape.lineTo(2.72, 0); shape.lineTo(0, 1.52); shape.closePath();
    const gable = new THREE.Mesh(new THREE.ShapeGeometry(shape),
      new THREE.MeshLambertMaterial({ color: '#f2e3ac', side: THREE.DoubleSide }));
    gable.position.set(-3.8, 4.06, gz); gable.castShadow = gable.receiveShadow = true; g.add(gable);
    cyl(0.3, 0.3, 0.1, trimG, -3.8, 4.62, gz + (gz > 0 ? 0.06 : -0.06), g, 16)
      .rotation.x = Math.PI / 2; // ventilasi bundar hijau di gable
  }
  // teras kelas: lantai, tiang krem, atap teras genteng miring, balok muka
  box(1.5, 0.24, 13.2, mat('#a8a294'), -0.9, 0.12, 0, g);
  for (const pz of [-6.2, -3.1, 0, 3.1, 6.2])
    cyl(0.09, 0.11, 3.1, mat('#fdf6e3'), -0.35, 1.79, pz, g, 9);
  box(0.16, 0.22, 13.2, trimG, -0.35, 3.38, 0, g);
  const porchRoof = box(1.95, 0.1, 13.6, genteng, -0.95, 3.66, 0, g);
  porchRoof.rotation.z = -0.18;
  box(0.13, 0.17, 13.6, mat('#7a3a26'), -0.02, 3.5, 0, g);
  // papan nama sekolah di atas teras, menghadap halaman/gang, terbaca HP
  const signTex = localTex(1024, 224, (gg) => {
    gg.fillStyle = '#2e5a3c'; gg.fillRect(0, 0, 1024, 224);
    gg.strokeStyle = '#f2e3ac'; gg.lineWidth = 12; gg.strokeRect(14, 14, 996, 196);
    gg.fillStyle = '#fff6dc'; gg.textAlign = 'center'; gg.textBaseline = 'middle';
    gg.font = '900 92px Arial'; gg.fillText('SDN DESA KEMANG', 512, 84);
    gg.fillStyle = '#ffd9a0'; gg.font = '800 50px Arial';
    gg.fillText('SEKOLAH DASAR NEGERI', 512, 174);
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.58),
    new THREE.MeshBasicMaterial({ map: signTex }));
  sign.position.set(-0.16, 4.42, 0); sign.rotation.y = Math.PI / 2; g.add(sign);
  box(0.1, 1.72, 7.4, trimG, -0.27, 4.42, 0, g);
  for (const pz of [-2.8, 2.8]) cyl(0.05, 0.05, 1.15, trimG, -0.3, 3.95, pz, g, 7);
  // pintu kelas x3 (tengah terbuka: papan tulis + cahaya hangat terlihat)
  const boardTex = localTex(512, 300, (gg) => {
    gg.fillStyle = '#22483a'; gg.fillRect(0, 0, 512, 300);
    gg.strokeStyle = 'rgba(240,240,225,.85)'; gg.lineWidth = 5; gg.strokeRect(14, 14, 484, 272);
    gg.fillStyle = '#f4f2e4'; gg.textAlign = 'center';
    gg.font = '700 52px Arial'; gg.fillText('SELAMAT PAGI', 256, 82);
    gg.font = '700 46px Arial'; gg.fillText('2 + 3 = 5', 150, 168);
    gg.fillText('4 + 4 = 8', 362, 168);
    gg.strokeStyle = 'rgba(240,240,225,.55)'; gg.lineWidth = 4;
    for (const y of [216, 252]) { gg.beginPath(); gg.moveTo(60, y); gg.lineTo(452, y); gg.stroke(); }
  });
  for (const dz of [-4.33, 0, 4.33]) {
    box(0.1, 2.56, 1.3, woodDark, -1.47, 1.52, dz, g);                 // kusen pintu
    if (dz === 0) {
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 2.34),
        new THREE.MeshBasicMaterial({ color: '#ffca7a' }));
      glow.position.set(-1.56, 1.5, dz); glow.rotation.y = Math.PI / 2; g.add(glow);
      const bb = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.62),
        new THREE.MeshBasicMaterial({ map: boardTex }));
      bb.position.set(-1.54, 1.95, dz); bb.rotation.y = Math.PI / 2; g.add(bb);
      const leaf = box(0.06, 2.34, 1.04, mat('#7a4a26'), -1.18, 1.5, dz - 0.78, g);
      leaf.rotation.y = 0.85;                                          // daun pintu terbuka
    } else {
      box(0.07, 2.34, 1.08, mat('#7a4a26'), -1.43, 1.5, dz, g);
      box(0.05, 0.9, 0.8, mat('#8a5a33'), -1.4, 1.95, dz, g).castShadow = false;
      sph(0.06, mat('#c9a227'), -1.36, 1.45, dz + 0.38, g, 9);
    }
    const label = signBoard([dz < 0 ? 'KELAS 1' : dz === 0 ? 'KELAS 2' : 'KELAS 3'],
      0.86, 0.34, '#2e5a3c', '#fff6dc');
    label.position.set(-1.42, 3.02, dz); label.rotation.y = Math.PI / 2;
    label.material = new THREE.MeshBasicMaterial({ map: label.material.map }); g.add(label);
  }
  // jendela kelas berpasangan; dua ruang menyala hangat, satu gelap
  for (const [wz, lit] of [[-5.7, 1], [-2.95, 1], [-1.35, 1], [1.35, 1], [2.95, 0], [5.7, 0]]) {
    box(0.09, 1.42, 1.2, woodDark, -1.46, 2.25, wz, g);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 1.24),
      new THREE.MeshBasicMaterial({ color: lit ? '#ffca7a' : '#2c3e50' }));
    glass.position.set(-1.42, 2.25, wz); glass.rotation.y = Math.PI / 2; g.add(glass);
    box(0.05, 1.24, 0.06, woodDark, -1.4, 2.25, wz, g).castShadow = false;
    box(0.05, 0.06, 1.02, woodDark, -1.4, 2.25, wz, g).castShadow = false;
  }
  // papan tulis portabel di teras + meja guru + buku absen + kapur
  const easel = new THREE.Group(); easel.position.set(-0.72, 0.24, 1.95); easel.rotation.y = Math.PI / 2 - 0.22; g.add(easel);
  const eboard = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 1.28),
    new THREE.MeshBasicMaterial({ map: boardTex }));
  eboard.position.y = 1.62; easel.add(eboard);
  box(2.09, 1.42, 0.07, woodDark, 0, 1.62, -0.05, easel);
  box(2.09, 0.09, 0.16, woodDark, 0, 0.94, 0.04, easel);              // tatakan kapur
  box(0.3, 0.05, 0.06, mat('#ffffff'), -0.6, 1.01, 0.06, easel).castShadow = false;
  box(0.16, 0.06, 0.09, mat('#8a5a33'), 0.55, 1.01, 0.06, easel);      // penghapus
  for (const lx of [-0.85, 0.85]) {
    const leg = box(0.09, 1.15, 0.09, woodDark, lx, 0.55, 0, easel);
    leg.rotation.x = 0.16;
    const legB = box(0.09, 1.15, 0.09, woodDark, lx, 0.55, -0.34, easel);
    legB.rotation.x = -0.3;
  }
  const desk = new THREE.Group(); desk.position.set(-0.85, 0.24, -1.95); g.add(desk);
  box(0.78, 0.09, 1.55, new THREE.MeshLambertMaterial({ map: tableTex }), 0, 0.95, 0, desk);
  for (const [lx, lz] of [[-0.3, -0.66], [0.3, -0.66], [-0.3, 0.66], [0.3, 0.66]])
    box(0.1, 0.9, 0.1, woodDark, lx, 0.45, lz, desk);
  box(0.62, 0.34, 1.3, mat('#7a5230'), 0, 0.68, 0, desk);              // laci meja guru
  sph(0.05, mat('#c9a227'), 0.34, 0.68, 0, desk, 9);
  const regL = box(0.52, 0.03, 0.4, mat('#f6f2e4'), 0.02, 1.03, -0.22, desk); // buku absen terbuka
  regL.rotation.z = 0.1;
  const regR = box(0.52, 0.03, 0.4, mat('#f6f2e4'), 0.02, 1.03, 0.2, desk);
  regR.rotation.z = -0.1;
  box(0.56, 0.025, 0.86, mat('#c62828'), 0.02, 1.0, 0, desk);
  const pencilS = cyl(0.025, 0.025, 0.42, mat('#f2c21b'), 0.18, 1.05, 0.52, desk, 7);
  pencilS.rotation.x = Math.PI / 2; pencilS.rotation.z = 0.4;
  box(0.4, 0.1, 0.3, mat('#2e6b8a'), -0.05, 1.05, -0.58, desk).rotation.y = 0.2; // buku paket
  // bel sekolah kuningan tergantung di balok teras + tali sampai tangan guru
  const bellG = new THREE.Group(); bellG.position.set(-0.1, 3.32, 2.95); g.add(bellG);
  box(0.34, 0.12, 0.12, woodDark, 0, 0, 0, bellG);
  const bellPts = [];
  for (const [r, y] of [[0.05, 0], [0.16, -0.1], [0.2, -0.28], [0.3, -0.48], [0.38, -0.58], [0.4, -0.64]])
    bellPts.push(new THREE.Vector2(r, y));
  const bell = new THREE.Mesh(new THREE.LatheGeometry(bellPts, 18),
    new THREE.MeshPhongMaterial({ color: '#d9b23a', emissive: '#5a430a', shininess: 90, specular: '#ffe9a8' }));
  bell.position.y = -0.06; bell.castShadow = true; bellG.add(bell);
  sph(0.09, mat('#6e4f30'), 0, -0.72, 0, bellG, 10);                   // bandul bel
  cyl(0.024, 0.024, 1.28, mat('#a98a5f'), 0.3, -1.32, 0, bellG, 7);    // tali bel
  const grip = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.03, 8, 16), mat('#7a5230'));
  grip.position.set(0.3, -1.98, 0); grip.castShadow = true; bellG.add(grip);
  // lampu gantung teras hangat + cahaya praktis
  cyl(0.025, 0.025, 0.55, mat('#2e3a42'), -0.85, 3.3, -3.2, g, 6);
  const shadeS = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.34, 14), trimG);
  shadeS.position.set(-0.85, 2.98, -3.2); shadeS.castShadow = true; g.add(shadeS);
  sph(0.15, new THREE.MeshBasicMaterial({ color: '#ffe2a0' }), -0.85, 2.84, -3.2, g, 12).castShadow = false;
  const glowS = fogPuff('#ffb45e', 3.4, 3.4, 0.4); glowS.position.set(-0.85, 2.84, -3.1); g.add(glowS);
  practicalLight(-32.85, 2.8, 37.3, 20, 14);
  practicalLight(-25.7, 3.1, 40.5, 12, 10); // lampu gerbang sekolah
  // rak sepatu murid di teras dekat pintu selatan
  const rack = new THREE.Group(); rack.position.set(-1.05, 0.24, 5.65); g.add(rack);
  for (const sy of [0.18, 0.55]) box(0.42, 0.06, 1.5, woodDark, 0, sy, 0, rack);
  for (const lz of [-0.7, 0.7]) box(0.42, 0.72, 0.07, woodDark, 0, 0.36, lz, rack);
  const shoeCols = ['#26303a', '#c62828', '#2e5aa8', '#f6f2e8', '#37474f', '#7a3b8c'];
  for (let i = 0; i < 6; i++)
    box(0.3, 0.13, 0.17, mat(shoeCols[i]), 0, i < 3 ? 0.28 : 0.65, -0.48 + (i % 3) * 0.48, rack);
  // pot bunga sepanjang tepi teras
  for (const pz of [-5.6, -3.4, 6.05]) {
    const p = plantPot(0, 0, 0.85, 430 + pz * 7);
    p.position.set(-32.1, 0.24, 40.5 + pz);
  }

  // ---- tiang bendera + bendera merah putih di tengah halaman ----
  const flagG = new THREE.Group(); flagG.position.set(2.5, 0, 0); g.add(flagG);
  box(1.15, 0.34, 1.15, mat('#a8a294'), 0, 0.17, 0, flagG);
  cyl(0.5, 0.62, 0.4, mat('#b9b2a0'), 0, 0.52, 0, flagG, 14);
  cyl(0.055, 0.075, 7.4, mat('#d8dde2'), 0, 4.35, 0, flagG, 10);
  sph(0.13, mat('#c9a227'), 0, 8.12, 0, flagG, 12);
  cyl(0.018, 0.018, 6.6, mat('#e8e2d4'), 0.14, 4.6, 0, flagG, 6).castShadow = false; // tali bendera
  const flagTex = localTex(256, 154, (gg) => {
    gg.fillStyle = '#d32f2f'; gg.fillRect(0, 0, 256, 77);
    gg.fillStyle = '#f6f2e8'; gg.fillRect(0, 77, 256, 77);
  });
  const flagGeo = new THREE.PlaneGeometry(1.95, 1.17, 14, 6);
  flagGeo.translate(0.975, 0, 0);
  const fpos = flagGeo.attributes.position;
  for (let i = 0; i < fpos.count; i++) {
    const fx = fpos.getX(i);
    fpos.setZ(i, Math.sin(fx * 3.1) * 0.1 * (fx / 1.95));
    fpos.setY(i, fpos.getY(i) - fx * fx * 0.045);
  }
  flagGeo.computeVertexNormals();
  const flag = new THREE.Mesh(flagGeo,
    new THREE.MeshLambertMaterial({ map: flagTex, side: THREE.DoubleSide }));
  flag.position.set(0.06, 7.42, 0); flag.castShadow = true; flagG.add(flag);

  // ---- ayunan halaman selatan + ring basket halaman utara (denah) ----
  const swing = new THREE.Group(); swing.position.set(2.0, 0, 5.95); g.add(swing);
  for (const sz of [-1.35, 1.35]) for (const sx of [-0.62, 0.62]) {
    const leg = cyl(0.06, 0.07, 2.85, mat('#3f7a52'), sx * 0.72, 1.32, sz, swing, 8);
    leg.rotation.z = sx * 0.42;
  }
  const topBar = cyl(0.06, 0.06, 3.1, mat('#2e5a3c'), 0, 2.62, 0, swing, 9);
  topBar.rotation.x = Math.PI / 2;
  for (const [sz, tilt] of [[-0.68, 0.1], [0.68, -0.16]]) {
    const seat = new THREE.Group(); seat.position.set(0, 2.62, sz); seat.rotation.z = tilt; swing.add(seat);
    for (const cz of [-0.26, 0.26]) cyl(0.02, 0.02, 1.78, mat('#8b9299'), 0, -0.89, cz, seat, 6);
    box(0.34, 0.07, 0.66, woodDark, 0, -1.8, 0, seat);
  }
  const hoop = new THREE.Group(); hoop.position.set(2.9, 0, -4.9); g.add(hoop);
  cyl(0.09, 0.12, 3.5, mat('#37474f'), 0, 1.75, 0, hoop, 10);
  box(0.7, 0.12, 0.12, mat('#37474f'), 0.32, 3.42, 0, hoop);
  box(0.08, 1.1, 1.55, mat('#f6f2e8'), 0.68, 3.15, 0, hoop);
  box(0.05, 0.62, 0.82, mat('#d32f2f'), 0.73, 2.98, 0, hoop).castShadow = false;
  box(0.05, 0.46, 0.66, mat('#f6f2e8'), 0.74, 2.98, 0, hoop).castShadow = false;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.035, 9, 22), mat('#e8762a'));
  ring.position.set(1.02, 2.78, 0); ring.rotation.x = Math.PI / 2; ring.castShadow = true; hoop.add(ring);
  const net = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.18, 0.42, 10, 3, true),
    new THREE.MeshBasicMaterial({ color: '#e8e2d4', transparent: true, opacity: 0.4, wireframe: true }));
  net.position.set(1.02, 2.55, 0); hoop.add(net);
  sph(0.3, mat('#e8762a'), 1.7, 0.3, 0.9, hoop, 14);                   // bola basket di tanah
  // papan pengumuman dekat gerbang + sepeda murid di pagar selatan
  for (const pz of [-3.25, -1.95]) cyl(0.06, 0.08, 2.1, woodDark, 5.65, 1.05, pz, g, 8);
  const notice = signBoard(['PENGUMUMAN', 'UPACARA SENIN', 'JAM 07.00'], 1.55, 1.1, '#f4ead2', '#2e5a3c');
  notice.position.set(5.65, 1.72, -2.6); notice.rotation.y = Math.PI / 2;
  notice.material = new THREE.MeshBasicMaterial({ map: notice.material.map }); g.add(notice);
  box(0.07, 1.24, 1.69, woodDark, 5.58, 1.72, -2.6, g);
  const noticeRoof = box(0.55, 0.08, 1.85, genteng, 5.65, 2.42, -2.6, g);
  noticeRoof.rotation.z = -0.22;
  bicycle(-28.7, 47.1, 0.1); bicycle(-27.15, 47.2, -0.07);            // sepeda murid parkir rapi
  // pagar halaman keliling sejajar garis; gerbang timur di sumbu gang
  for (const [fz, len] of [[-4.3, 6.4], [4.3, 6.4]]) {
    const f = fence(len, 449 + fz * 10);
    f.position.set(6.4, 0, fz); f.rotation.y = Math.PI / 2; f.scale.set(1, 0.68, 1); g.add(f);
  }
  for (const gz of [-1.18, 1.18]) box(0.18, 1.3, 0.18, trimG, 6.4, 0.65, gz, g);
  const gateLeaf = fence(2.15, 461);
  gateLeaf.position.set(5.55, 0, -1.62); gateLeaf.rotation.y = 0.85; gateLeaf.scale.set(1, 0.68, 1); g.add(gateLeaf);
  const gateLamp = sph(0.17, new THREE.MeshBasicMaterial({ color: '#ffe2a0' }), 6.4, 1.52, 1.18, g, 12);
  gateLamp.castShadow = false;
  const gateGlow = fogPuff('#ffb45e', 2.6, 2.6, 0.45); gateGlow.position.set(6.5, 1.52, 1.18); g.add(gateGlow);
  for (const fz of [-7.5, 7.5]) {
    const f = fence(12.9, 463 + fz * 10);
    f.position.set(0.05, 0, fz); f.scale.set(1, 0.68, 1); g.add(f);
  }
  const backFence = fence(15, 479);
  backFence.position.set(-6.5, 0, 0); backFence.rotation.y = Math.PI / 2;
  backFence.scale.set(1, 0.68, 1); g.add(backFence);
  // pohon besar sudut timur laut halaman (denah), tajuk tidak menutupi papan
  const bigTree = leafyTree(5.8, 401); bigTree.position.set(-25.9, 0, 33.4); scene.add(bigTree);
  for (const [x, z, r, seed] of [[-26.3, 44.6, 0.34, 487], [-37.6, 46.9, 0.38, 491], [-26.4, 36.2, 0.3, 499]]) {
    const b = bush(r, seed); b.position.set(x, r * 0.55, z); scene.add(b);
  }
  plantPot(-26.15, 38.6, 0.9, 503); plantPot(-26.15, 42.4, 0.9, 509); // pot di gerbang

  // ---- rumah Bu Tini sisi selatan gang, samping sekolah (denah) ----
  kampungHouse({ kind: 'tini', x: -20.6, z: 49.05, ry: Math.PI,
                 wall: '#e3ecf4', roof: '#7a4a3a', seed: 97, scale: 1.36, lit: true });
  practicalLight(-19.85, 3.56, 43.2, 13, 11); // lampu teras rumah Bu Tini
  bicycle(-22.95, 43.75, 0.35);               // sepeda ontel Bu Tini di teras
  for (let i = 0; i < 2; i++) {               // batu pijakan gang -> gerbang Bu Tini
    const st = cyl(0.34, 0.4, 0.07, mat(i ? '#8d8574' : '#7d7462'), -18.35, 0.06, 41.98 + i * 0.02, scene, 9);
    st.scale.z = 0.72;
  }
  // pohon latar barat/selatan sekolah + kabut latar (di belakang tokoh)
  const t1 = leafyTree(6.3, 521); t1.position.set(-41.6, 0, 33.5); scene.add(t1);
  const t2 = leafyTree(5.9, 523); t2.position.set(-40.8, 0, 48.5); scene.add(t2);
  const bn = banana(4.5, 527); bn.position.set(-38.2, 0, 53.8); scene.add(bn);
  const t3 = leafyTree(5.5, 529); t3.position.set(-27.5, 0, 55.2); scene.add(t3);
  const t4 = leafyTree(5.1, 531); t4.position.set(-15.5, 0, 55.0); scene.add(t4);
  fogBank('#b7c7de', 5, 14, 3.2, 0.3, 67, -43.5, 1.6, 40.5);  // belakang sekolah
  fogBank('#a9bcd6', 5, 16, 3.0, 0.26, 71, -24, 1.5, 57);     // ujung selatan kampung
  return g;
}

// ================= SET: GANG + WARUNG BU SARI (satu lokasi tetap) =================
// Kampung rapi (koreksi bos: jalan jangan ketutup pagar):
// JALAN adalah koridor bersih lebar 5,2 (x -5,6..-0,4, pusat -3,0) dari
// ujung ke ujung — tidak ada pagar/pot/jemuran/pohon/prop di dalamnya.
// Bahu jalan sempit lurus di kedua tepi, lalu garis pagar sejajar:
// timur x=0,15, barat x=-6,15. Semua rumah setback seragam dari garis itu,
// halaman kecil di dalam pagar, prop di teras/halaman masing-masing.
// Warung tetap sisi timur tengah kampung, halamannya tidak memakan jalan.
{
  scene.add(groundSet());
  const road = dirtRoad(110, 5.2);
  road.rotation.z = Math.PI / 2; road.position.set(-3.0, 0.05, -8); scene.add(road);
  // bahu jalan + garis tepi lurus terbaca sepanjang koridor
  for (const sx of [-5.82, -0.18]) {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.07, 95),
      new THREE.MeshLambertMaterial({ map: yardTex }));
    sh.position.set(sx, 0.0, -8); sh.receiveShadow = true; scene.add(sh);
  }
  for (const ex of [-5.6, -0.4])
    box(0.1, 0.035, 95, mat('#cbb590'), ex, 0.065, -8, scene).castShadow = false;
  // halaman timur (warung + rumah timur): mulai di garis pagar x=0,15
  const yard = new THREE.Mesh(new THREE.BoxGeometry(11.9, 0.09, 62),
    new THREE.MeshLambertMaterial({ map: yardTex }));
  yard.position.set(6.1, -0.01, -2); yard.receiveShadow = true; scene.add(yard);
  // halaman barat (rumah seberang): berakhir di garis pagar x=-6,15
  const westYard = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.08, 62),
    new THREE.MeshLambertMaterial({ map: yardTex }));
  westYard.position.set(-11.4, -0.015, -2); westYard.receiveShadow = true; scene.add(westYard);
  const mtn = mountain(260, 30, '#2c4453'); mtn.position.set(-6, 0, -98); scene.add(mtn);
  const sd = sunDisc(4); sd.position.set(16, 10.5, -104); scene.add(sd);
  for (const [x, y, z, s, seed] of [[-30, 32, -100, 1.4, 4], [28, 38, -110, 1.7, 9]]) {
    const cl = cloudGroup(s, seed); cl.position.set(x, y, z); scene.add(cl);
  }
  // Skala arsitektur: warung x1.5 -> dinding 4.8, atap 5.55, papan 6.93;
  // rumah x1.3 -> pintu 2.8. Tokoh 2.65-2.75, di bawah pintu & atap.
  const wr = warung(['WARUNG BU SARI', 'BERAS • KOPI • GORENGAN']);
  wr.scale.setScalar(1.5);
  // Arah hadap mengikuti rumah sisi timur: fasad/etalase/papan sejajar
  // garis jalan, menghadap barat ke jalan (ry=-PI/2, sama rumah timur).
  // Lokal +z (muka warung) -> dunia -x; lebar warung membujur utara-selatan
  // z -15,25..-2,35, etalase x=3,63, bangku teras x=2,13, pagar x=0,15.
  wr.rotation.y = -Math.PI / 2;
  wr.position.set(6.55, 0, -8.8); scene.add(wr);
  wr.traverse((o) => {
    if (o.isMesh && o.material && o.material.map && o.geometry.type === 'PlaneGeometry'
        && o.geometry.parameters.width > 7) {
      o.material.color.set('#7e9687'); o.scale.x = 0.52; o.position.x = -0.75; // papan utuh di frame wide ketat
    }
    if (o.isMesh && o.geometry.type === 'BoxGeometry' && o.geometry.parameters.width > 8
        && o.geometry.parameters.height > 1.5) { // alas papan saja, bukan atap
      o.scale.x = 0.54; o.position.x = -0.75;
    }
  });
  // ---- RUMAH KAMPUNG TAHAP 1 sesuai denah (posisi dikunci) ----
  // Barat jalan (menghadap timur, ry=+PI/2): Lastri utara, Hendra seberang
  // warung agak selatan, Dimas selatan Hendra, generik pengisi utara/selatan.
  // Timur jalan (menghadap barat, ry=-PI/2): generik utara, Galih selatan
  // warung sisi sama, Rani selatan Galih, generik ujung selatan.
  // Semua rumah skala seragam 1,36; pusat dihitung dari garis pagar:
  // timur x = 0,15 + 5,15*1,36 = 7,15; barat x = -6,15 - 5,15*1,36 = -13,15.
  const KAMPUNG = [
    { kind: 'lastri',  x: -13.15, z: -16.5, ry:  Math.PI / 2, wall: '#e9d8e8', roof: '#7a4a3a', seed: 19, scale: 1.36, lit: true },
    { kind: 'hendra',  x: -13.15, z: -7.0,  ry:  Math.PI / 2, wall: '#bcd6e8', roof: '#8d979e', seed: 11, scale: 1.36, lit: true },
    { kind: 'dimas',   x: -13.15, z: 5.8,   ry:  Math.PI / 2, wall: '#f6e3a1', roof: '#d8542a', seed: 3,  scale: 1.36, lit: false },
    { kind: 'generic', x: -13.15, z: -26.0, ry:  Math.PI / 2, wall: '#f6e3bc', roof: '#8a5a34', seed: 31, scale: 1.36, lit: false },
    { kind: 'generic', x: -13.15, z: 16.5,  ry:  Math.PI / 2, wall: '#f2cfd4', roof: '#b23c1e', seed: 37, scale: 1.36, lit: true },
    { kind: 'generic', x: 7.15,  z: -34.6, ry: -Math.PI / 2, wall: '#dfe8d2', roof: '#4a7a52', seed: 27, scale: 1.36, lit: true },
    { kind: 'galih',   x: 7.15,  z: 4.8,   ry: -Math.PI / 2, wall: '#f6e3bc', roof: '#c4502e', seed: 43, scale: 1.36, lit: true },
    { kind: 'rani',    x: 7.15,  z: 14.8,  ry: -Math.PI / 2, wall: '#dfe9f2', roof: '#5d7a94', seed: 47, scale: 1.36, lit: false },
    { kind: 'generic', x: 7.15,  z: 24.8,  ry: -Math.PI / 2, wall: '#e4d8f2', roof: '#5e4a8a', seed: 53, scale: 1.36, lit: false },
  ];
  for (const cfg of KAMPUNG) kampungHouse(cfg);
  posRonda(); gangJembatan(); musala(); rumahWiryo(); sungaiJembatan(); rumahKartoSawah(); gangBarat(); bengkel(); sekolah(); sawah(); keramba(); kebunPemakaman(); // pos -> musala -> jembatan -> gang barat -> bengkel -> sekolah -> sawah -> keramba -> kebun/pemakaman barat laut
  practicalLight(1.7, 3.6, 4.0, 13, 11);   // lampu teras rumah Kang Galih
  practicalLight(-7.6, 3.6, -6.2, 9, 11); // lampu teras rumah Pak Hendra
  // Pohon di belakang rumah / sudut halaman saja: tajuk tidak menjorok
  // menutupi koridor jalan, papan warung, atau muka rumah.
  for (const [x, z, h, seed] of [[-16.5, -12.0, 5.4, 5], [20.9, -27.6, 5.6, 25],
                                 [-16.5, -21.5, 5.2, 13], [11.0, 9.8, 5.2, 17]]) {
    const t = leafyTree(h, seed); t.position.set(x, 0, z); scene.add(t);
  }
  for (let i = 0; i < 9; i++) { // garis pohon jauh menutup pita horizon pucat
    const dt = leafyTree(7.5 + (i % 3), 90 + i * 7);
    dt.position.set(-24 + i * 4.6, 0, -36 - (i % 2) * 5); scene.add(dt);
  }
  const bananaTree = banana(4.6, 8); bananaTree.position.set(11.2, 0, -3.4); scene.add(bananaTree);
  const palmTree = palm(8.2, 0.14, 6); palmTree.position.set(-16.2, 0, -22); scene.add(palmTree);
  // semak aksen kecil di dalam halaman, jauh dari garis pagar/jalan
  for (const [x, z, r, seed] of [[-6.7, -12.0, 0.3, 43], [11.0, -5.6, 0.36, 47], [0.65, -14.6, 0.28, 53]]) {
    const b = bush(r, seed); b.position.set(x, r * 0.55, z); scene.add(b);
  }
  // Pagar halaman warung sejajar garis timur x=0,15, celah gerbang lebar
  // di z -9,5..-6,5 sejajar fasad; jalur batu lurus barat-timur z=-6,7
  // dari jalan lewat gerbang ke teras/meja. Koridor jalan tetap bersih.
  for (const [flen, fz] of [[6, -12.5], [8, -2.5]]) {
    const f = fence(flen, 8 + fz); f.position.set(0.15, 0, fz);
    f.rotation.y = Math.PI / 2; f.scale.set(1, 0.68, 1); scene.add(f);
  }
  for (const gz of [-9.5, -6.5]) box(0.15, 1.15, 0.15, mat('#6e4f30'), 0.15, 0.57, gz, scene);
  // lampu jalan di bahu jalan, lengan mengarah ke koridor
  streetLamp(-6.35, 4.5, 1); streetLamp(0.35, -0.5, -1); streetLamp(-6.35, -12.5, 1, false);
  // tiang listrik di bahu barat, kabel sejajar jalan (tidak melintang rendah)
  const poleA = powerPole(8.6); poleA.position.set(-6.45, 0, 1.5); scene.add(poleA);
  const poleB = powerPole(8.6); poleB.position.set(-6.45, 0, -15); scene.add(poleB);
  scene.add(wire(new THREE.Vector3(-6.45, 8.15, 1.5), new THREE.Vector3(-6.45, 8.15, -15), 1.1));
  scene.add(wire(new THREE.Vector3(-6.45, 7.35, 1.5), new THREE.Vector3(-6.45, 7.35, -15), 1.3));
  // ---- set dressing teras warung: semua di teras/halaman depan fasad
  // barat (x 0,4..3,4), di ujung utara/selatan agar jalur gerbang bersih ----
  riceSack(2.45, -13.7, -0.25); riceSack(3.05, -12.95, 0.3, 'GULA');
  const sackTop = riceSack(2.72, -13.35, 0.1); sackTop.position.y = 0.84; sackTop.scale.setScalar(0.88);
  bottleCrate(0.95, -3.55, 0.18); bottleCrate(1.02, -3.5, -0.12).position.y = 0.86;
  scaleProp(2.75, -5.15, -0.22);                       // timbangan di meja kecil teras selatan
  const priceBack = box(1.15, 1.42, 0.07, mat('#6e4a2a'), 0.68, 0.72, -10.15, scene);
  priceBack.rotation.set(-0.16, -Math.PI / 2 + 0.25, 0);
  const price = signBoard(['KOPI 5rb', 'TEH 4rb', 'GORENGAN 2rb'], 1.05, 1.3);
  price.position.set(0.62, 0.78, -10.15); price.rotation.set(-0.16, -Math.PI / 2 + 0.25, 0); scene.add(price);
  // sapu bersandar di tiang fasad utara + ember, di dalam teras
  const broom = new THREE.Group(); broom.position.set(3.25, 0, -12.85); broom.rotation.z = 0.34; scene.add(broom);
  cyl(0.035, 0.035, 1.7, mat('#a98a5f'), 0, 0.95, 0, broom, 7);
  const brush = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.55, 10), mat('#c9a84c'));
  brush.position.y = 0.24; brush.rotation.x = Math.PI; brush.castShadow = true; broom.add(brush);
  const bk = bucket('#37474f', 0.34, 0.52); bk.position.set(3.05, 0, -4.15); scene.add(bk);
  const bk2 = bucket('#8a3324', 0.27, 0.42); bk2.position.set(0.65, 0, -5.75); scene.add(bk2);
  plantPot(0.65, -11.15, 0.9, 61); plantPot(3.05, -11.6, 1.25, 67); plantPot(3.1, -4.85, 0.85, 71);
  bicycle(2.55, -3.05, -0.35); // sepeda di ujung selatan teras, bukan di jalan
  // jalur batu lurus dari gerbang (x=0,15) ke meja teras, sejajar fasad
  for (let i = 0; i < 4; i++) {
    const stone = cyl(0.4 - i * 0.03, 0.46 - i * 0.03, 0.09, mat('#8d8574'),
      0.55 + i * 0.55, 0.05, -6.7, scene, 9);
    stone.scale.z = 0.78;
  }
  puddle(1.0, -10.9, 0.9, 0.5); // genangan hanya di halaman warung, koridor jalan bersih
  // rumput tepi pagar saja, baris rapi di dalam halaman timur/barat;
  // koridor jalan dan bahu jalan bersih total.
  const rndTuft = seeded(2026);
  for (let i = 0; i < 26; i++) {
    const east = i % 2 === 0;
    const x = east ? 0.5 + rndTuft() * 0.35 : -6.85 + rndTuft() * 0.35;
    const z = -15 + rndTuft() * 27;
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.16 + rndTuft() * 0.1, 0.15 + rndTuft() * 0.1, 7),
      mat(['#3d6b34', '#4a7a3a', '#35602e'][i % 3], { flatShading: true }));
    tuft.position.set(x, 0.07, z); tuft.scale.z = 0.65; tuft.castShadow = true; scene.add(tuft);
  }
  // kabut berlapis biru subuh, latar saja (di belakang tokoh)
  fogBank('#a9bcd6', 5, 15, 2.6, 0.18, 3, 2.7, 1.1, -8.8);   // depan etalase, belakang tokoh
  fogBank('#b7c7de', 6, 20, 3.6, 0.3, 7, -3.0, 1.6, -21);    // ujung jalan jauh
  fogBank('#c3d2e6', 5, 34, 5.0, 0.34, 17, 0, 2.4, -36);     // lapisan gunung/rumah jauh
  fogBank('#e8c9a0', 4, 11, 2.0, 0.13, 23, 3.0, 1.5, -8.8);  // halo hangat lampu warung
}

// ================= MEJA + BUKU UTANG (benda bukti) =================
const TABLE = { x: 1.25, z: -8.0, topY: 0.66 }; // meja teras depan fasad barat; sumbu panjang sejajar fasad (utara-selatan)
{
  const g = new THREE.Group(); g.position.set(TABLE.x, 0, TABLE.z); g.rotation.y = Math.PI / 2; scene.add(g);
  box(2.0, 0.1, 1.05, new THREE.MeshLambertMaterial({ map: tableTex }), 0, TABLE.topY - 0.05, 0, g);
  for (const [lx, lz] of [[-0.88, -0.42], [0.88, -0.42], [-0.88, 0.42], [0.88, 0.42]])
    box(0.14, TABLE.topY - 0.12, 0.14, mat('#6e4525'), lx, (TABLE.topY - 0.12) / 2, lz, g);
}
function pageTexture(rows, highlightRow = -1, seed0 = 5) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 680;
  const g = c.getContext('2d'); const rnd = seeded(seed0 * 131 + 7);
  // kertas buku warung: krem tidak rata, serat + noda kopi + tepi menguning
  g.fillStyle = '#f7ecd2'; g.fillRect(0, 0, 512, 680);
  for (let i = 0; i < 46; i++) {
    const x = rnd() * 512, y = rnd() * 680, r = 22 + rnd() * 90;
    const gr = g.createRadialGradient(x, y, 2, x, y, r);
    gr.addColorStop(0, rnd() < .6 ? 'rgba(214,188,138,.30)' : 'rgba(255,252,240,.4)');
    gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  for (let i = 0; i < 1500; i++) { // serat kertas
    g.strokeStyle = `rgba(168,144,102,${0.08 + rnd() * 0.14})`; g.lineWidth = 1;
    const x = rnd() * 512, y = rnd() * 680;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd() * 9 - 4.5, y + rnd() * 3 - 1.5); g.stroke();
  }
  g.strokeStyle = 'rgba(120,72,28,.4)'; g.lineWidth = 4; // ring kopi di sudut
  g.beginPath(); g.arc(452, 606, 42, 0, 7); g.stroke();
  g.strokeStyle = 'rgba(90,130,180,.4)'; g.lineWidth = 2;
  for (let y = 96; y < 660; y += 56) { g.beginPath(); g.moveTo(28, y); g.lineTo(484, y); g.stroke(); }
  g.strokeStyle = 'rgba(200,80,80,.45)';
  g.beginPath(); g.moveTo(64, 20); g.lineTo(64, 660); g.stroke();
  // bayangan lipatan dekat punggung buku (sisi kiri halaman kanan / kanan halaman kiri)
  const fold = g.createLinearGradient(seed0 % 2 ? 512 : 0, 0, seed0 % 2 ? 392 : 120, 0);
  fold.addColorStop(0, 'rgba(96,72,40,.34)'); fold.addColorStop(1, 'rgba(96,72,40,0)');
  g.fillStyle = fold; g.fillRect(0, 0, 512, 680);
  g.textBaseline = 'middle';
  rows.forEach(([name, amt, crossed], i) => {
    const y = 68 + i * 56 + (rnd() * 4 - 2);
    const hi = i === highlightRow;
    g.save(); g.translate(82, y); g.rotate((rnd() - .5) * 0.022); // tulisan tangan tidak lurus mesin
    g.fillStyle = hi ? '#1d2a52' : `rgba(46,58,74,${0.82 + rnd() * 0.18})`;
    g.font = `${hi ? 'italic 700' : 'italic 600'} ${hi ? 36 : 33}px "Segoe Print", "Comic Sans MS", cursive`;
    g.fillText(name, 0, 0); g.restore();
    g.save(); g.translate(468, y); g.rotate((rnd() - .5) * 0.02);
    g.fillStyle = hi ? '#1d2a52' : 'rgba(46,58,74,.9)';
    g.font = `${hi ? 'italic 700' : 'italic 600'} ${hi ? 36 : 33}px "Segoe Print", "Comic Sans MS", cursive`;
    g.textAlign = 'right'; g.fillText(amt, 0, 0); g.restore(); g.textAlign = 'left';
    if (crossed) {
      g.strokeStyle = 'rgba(198,40,40,.92)'; g.lineWidth = hi ? 7 : 5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(74, y + 5);
      g.quadraticCurveTo(270, y - 9, 476, y - 3); g.stroke();
    }
  });
  if (highlightRow >= 0) {
    // stempel LUNAS di ruang kosong bawah daftar: tidak menabrak nama/nominal
    g.save(); g.translate(318, 548); g.rotate(-0.13);
    g.strokeStyle = 'rgba(198,40,40,.88)'; g.lineWidth = 6;
    g.strokeRect(-108, -36, 216, 72);
    g.strokeStyle = 'rgba(198,40,40,.5)'; g.lineWidth = 2;
    g.strokeRect(-98, -27, 196, 54);
    g.fillStyle = 'rgba(198,40,40,.9)'; g.font = '900 48px Arial'; g.textAlign = 'center';
    g.fillText('LUNAS', 0, 3);
    // tinta stempel tidak rata
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 60; i++) { g.beginPath();
      g.arc((rnd() - .5) * 210, (rnd() - .5) * 66, rnd() * 3.2, 0, 7); g.fill(); }
    g.restore(); g.textAlign = 'left';
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}
const pageL = pageTexture([
  ['Bu Tini', '25rb', true], ['Pak Rudi', '40rb', false], ['Mbak Ani', '15rb', true],
  ['Pak Slamet', '60rb', false], ['Bu Wati', '30rb', true], ['Mas Dedi', '20rb', false],
  ['Bu Lastri', '35rb', false], ['Pak Joyo', '50rb', true],
], -1, 5);
const pageR = pageTexture([
  ['Bu Ratna', '45rb', false], ['Pak Bambang', '70rb', true], ['Mbak Sinta', '25rb', false],
  ['Pak Darma', '80rb', true], ['Bu Yuni', '30rb', false], ['Mas Fajar', '55rb', false],
  ['Bu Painem', '20rb', false],
], 3, 6);
function makeBook() {
  const g = new THREE.Group();
  // sampul bertekstur kulit/kain tua + label judul di tepi sampul
  const coverTex = localTex(512, 360, (gg) => {
    gg.fillStyle = '#6e2a28'; gg.fillRect(0, 0, 512, 360);
    const rnd = seeded(4242);
    for (let i = 0; i < 2600; i++) {
      gg.fillStyle = `rgba(${40 + rnd() * 70 | 0},${16 + rnd() * 34 | 0},${14 + rnd() * 26 | 0},${0.16 + rnd() * 0.3})`;
      gg.fillRect(rnd() * 512, rnd() * 360, 2 + rnd() * 5, 1 + rnd() * 3);
    }
    gg.strokeStyle = 'rgba(232,204,150,.55)'; gg.lineWidth = 5;
    gg.strokeRect(22, 22, 468, 316);
    gg.fillStyle = 'rgba(244,226,188,.92)'; gg.textAlign = 'center';
    gg.font = '900 54px Georgia, serif'; gg.fillText('BUKU UTANG', 256, 66);
    gg.font = 'italic 600 30px Georgia, serif'; gg.fillText('Warung Bu Sari', 256, 112);
  });
  const coverMat = new THREE.MeshLambertMaterial({ map: coverTex });
  box(2.06, 0.07, 1.42, coverMat, 0, 0.035, 0, g);                 // sampul, alas y=0
  // tumpukan tepi halaman di bawah halaman terbuka
  for (let i = 0; i < 3; i++)
    box(1.94 - i * 0.03, 0.022, 1.32 - i * 0.02, mat(i % 2 ? '#e9dcbc' : '#f2e7c9'),
        (i - 1) * 0.012, 0.078 + i * 0.02, 0, g).castShadow = false;
  const mkPage = (tex, side) => {
    // halaman melengkung: terangkat di punggung, melorot ke tepi luar
    const geo = new THREE.PlaneGeometry(0.96, 1.32, 14, 1);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i); // -0.48..0.48, sisi punggung = -side*0.48
      const k = (side > 0 ? (0.48 - lx) : (lx + 0.48)) / 0.96; // 1 di punggung
      pos.setZ(i, Math.pow(k, 2.2) * 0.075 + Math.sin(k * Math.PI) * 0.018);
    }
    geo.computeVertexNormals();
    const p = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide }));
    p.receiveShadow = true; p.castShadow = false;
    p.rotation.x = -Math.PI / 2; // teks terbaca dari kamera depan
    p.position.set(side * 0.49, 0.125, 0);
    g.add(p); return p;
  };
  mkPage(pageL, -1); mkPage(pageR, 1);
  box(0.05, 0.1, 1.36, mat('#d9c9a2'), 0, 0.09, 0, g);            // punggung tengah
  return g; // origin = alas sampul
}
const book = makeBook(); scene.add(book);
const BOOK_ON_TABLE = { x: TABLE.x, y: TABLE.topY, z: TABLE.z, ry: -Math.PI / 2 - 0.1 }; // teks terbaca dari kamera barat/jalan
{
  const cal = signBoard(['JUMAT', '16 DES'], 0.62, 0.78, '#f4ead2', '#8a3324');
  cal.position.set(3.48, 1.52, -10.85); cal.rotation.y = -Math.PI / 2; scene.add(cal);
  for (let r = 0; r < 4; r++) for (let ci = 0; ci < 2; ci++) {
    const sach = box(0.24, 0.17, 0.04, mat(['#d8542a', '#f2c21b', '#3a7bd5', '#7ac74f'][(r + ci) % 4]),
        3.48, 1.42 + r * 0.19, -11.65 + ci * 0.27, scene);
    sach.rotation.y = Math.PI / 2; sach.castShadow = false;
  }
}
// benda kecil di meja buku: gelas kopi + kaleng, konteks insert
cyl(0.09, 0.07, 0.2, mat('#3a2a1c'), TABLE.x - 0.3, TABLE.topY + 0.1, TABLE.z + 0.82, scene, 10);
cyl(0.11, 0.11, 0.26, mat('#c62828'), TABLE.x - 0.28, TABLE.topY + 0.13, TABLE.z - 0.84, scene, 11);
cyl(0.112, 0.112, 0.1, mat('#f4ead2'), TABLE.x - 0.28, TABLE.topY + 0.13, TABLE.z - 0.84, scene, 11).castShadow = false;
const pencil = new THREE.Group();
{
  const body = cyl(0.035, 0.035, 0.78, mat('#f2c21b'), 0, 0, 0, pencil, 8);
  body.rotation.z = Math.PI / 2;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.14, 8), mat('#e8dcc0'));
  tip.rotation.z = -Math.PI / 2; tip.position.x = 0.46; tip.castShadow = true; pencil.add(tip);
  const lead = new THREE.Mesh(new THREE.ConeGeometry(0.013, 0.06, 8), mat('#2c2620'));
  lead.rotation.z = -Math.PI / 2; lead.position.x = 0.545; pencil.add(lead);
  const ferrule = cyl(0.037, 0.037, 0.07, mat('#c9cdd2'), -0.42, 0, 0, pencil, 10);
  ferrule.rotation.z = Math.PI / 2;
  const eraser = cyl(0.034, 0.034, 0.07, mat('#e8a0b4'), -0.485, 0, 0, pencil, 10);
  eraser.rotation.z = Math.PI / 2;
  pencil.scale.setScalar(0.7);
  pencil.position.set(TABLE.x - 0.38, TABLE.topY + 0.03, TABLE.z + 0.1);
  pencil.rotation.y = 1.15; scene.add(pencil);
}

// ================= KARAKTER =================
const GALIH = { who: 'galih' };
const SARI = { who: 'sari' };
const galih = makeChar(2.75); scene.add(galih); scene.add(galih.userData.shadow);
const sari = makeChar(2.65); scene.add(sari); scene.add(sari.userData.shadow);
// pose proporsi v3: lengan panjang (tangan jatuh dy~205), kaki pendek,
// langkah kecil-sedang. Fungsi murni t.
function pose4(action, t, o = {}) {
  const dir = o.dir ?? 1;
  const breath = { bob: Math.sin(t * 2.0) * 4 + 4, headTilt: Math.sin(t * 1.3) * 0.015,
                   legSpread: 70 };
  const exprMap = { confused: 'worried', panic: 'surprised' };
  const expr = exprMap[o.expr] || o.expr || 'smile';
  if (action === 'walk') {
    const s1 = Math.sin(t * 9.2), c1 = Math.cos(t * 9.2);
    return { ...breath, expr, lean: dir * 0.05,
      stepL: [s1 * 40, -Math.max(0, c1) * 36], stepR: [-s1 * 40, -Math.max(0, -c1) * 36],
      armL: [-42 + s1 * 46, 196 - Math.abs(s1) * 14], armR: [42 - s1 * 46, 196 - Math.abs(s1) * 14],
      elbowL: -20, elbowR: 20, bob: Math.abs(Math.cos(t * 9.2)) * -10 + 6, legSpread: 62 };
  }
  return { ...breath, expr,
    armL: [-42 + Math.sin(t * 2.0) * 6, 205 + Math.sin(t * 2.0 + 1) * 7], elbowL: -18,
    armR: [42 - Math.sin(t * 2.0) * 6, 205 + Math.cos(t * 2.0) * 7], elbowR: 18 };
}
const blinkAt = (t, seed) => {
  const ph = (t * 30 + seed * 29) % (83 + seed * 17);
  return ph < 7 ? Math.sin(ph / 7 * Math.PI) : 0; // kedip alami ~0,23 dtk
};
function place(mesh, base, spec, tAct, seed = 1) {
  mesh.visible = !!spec; mesh.userData.shadow.visible = !!spec;
  if (!spec) return;
  mesh.rotation.x = 0; mesh.rotation.z = 0;
  placeOnGround(mesh, mesh.userData.shadow, spec.p[0], spec.p[1], spec.y || 0, mesh.userData.h, 0);
  mesh.userData.shadow.scale.multiplyScalar(0.92);
  mesh.userData.shadow.material.opacity = 0.42;
  mesh.material.color.set(spec.tint || '#f2e3cd'); // tokoh ikut redup subuh, bukan putih mentah
  mesh.userData.set({ ...base, blink: blinkAt(tAct, seed), t: tAct,
                      ...pose4(spec.pose, tAct, spec.opts || {}),
                      ...(spec.extra || {}) });
  mesh.userData.faceCam();
}

// ================= STILL RUMAH KAMPUNG TAHAP 1 (#still, bukan shot proof) =================
const EXTRA = {};
for (const [who, h] of [['hendra', 2.8], ['lastri', 2.52], ['rani', 2.7], ['dimas', 1.86], ['wiryo', 2.62], ['painem', 2.6], ['karto', 2.72], ['dedi', 2.72], ['tini', 2.64], ['murid1', 1.8], ['murid2', 1.74], ['darma', 2.74]]) {
  EXTRA[who] = makeChar(h); scene.add(EXTRA[who]); scene.add(EXTRA[who].userData.shadow);
}

// ---- LIP-SYNC DIALOG SAJA (koreksi bos 16 Des malam) ----
// Mulut hanya bergerak saat tokoh itu mengucapkan dialognya sendiri.
// Saat narasi Kang Galih (voice-over), SEMUA mulut diam tertutup,
// termasuk Kang Galih; tokoh lain yang tidak bicara juga tertutup.
// Bukaan mulut mengikuti envelope amplitudo VO asli per frame (menutup
// di jeda antar kata), bentuk mengikuti vokal suku kata dialog.
// Rentang = segmen bicara asli di VO (bukan rentang subtitle kalimat):
// "kata Pak Hendra" sesudah kutipan adalah narasi, mulut Hendra diam.
const LIP_ENVELOPE = "00000000000112665999532986469899988753223554432211000023786579974899779999767766665668864699898786654211000000000000122599999539632996334499776558979999999899999999535544433432212221100000000000000000888765499759899898999559897499974215653211000000000000001421235545443332222322110000000000001467439759757742975436789999999532110000000000000019999998998799998753699864211004969959967999799999976974766979963399863215755642110000000000000000345466589987798645335988744544327953397543211000000000000000000099745978877778976533344554321100000000368967999879998899999632110000000000000000277587899531100000000002875599746669987999974321000000000000014447426777654421100000000000000000028639869953599777775864213564432110000000000000001445655456677999887669999999642136433432986542221100000000000000000039999999974242149999974211000000013567789999989999744598998598766554565321100000000000000001243269865434999877696569876542110000000000004874399989953299876768999997665695388897754643324354465311000000000000000035985379975974599844399755457763211000000000001999988995399999999959999999997755422111003211000000000000000000021997644667987699999999999999999853697459769999754543211000000000025599668998864989878777766775443210000000000000000001369999999997669999649953599854795311000000000000005569998999769997545542321100000000000000000026767766569999998853210000000005686669899556553297479864245443211000000000000000000133999998765543210000000014999547999999999974899998868999878756953397499979987435986443345632137421100000000000000286632797779864798999889799997469866423221100000000000000000004537768999863999646886664655433211000000000000000003699987763299999997421100001259977999999766425432211000000000000000000176799987999999999998665554321100000000000000199897599868776542366542110000000000000000000798656999998642110000000000000043898866544755898999988999998436434433666799767876431100000000005875397765489999998789953299998977428997633998777532110000000000000000059974887532999864359989979986665654233432110000000000000000078854577986533863269998659863323763342233232211100000000000000000007999997999589999769979989887998756643566553212110000000000000000000245676665953342168998775311000000004999999999979984799997899874387557653331100000000000000786653998758445787766676421100000000000003253699986546953995464463337532222110000000000000000004799997954977699998654321100000000000000165998898776666553117975456687655445321100000000000000000004449987599877649979999877999999743974765998754565321000000000000046646865367764243332211211000000000000000000296479899997997654219999975321002796599998998999778775424532123110000000000000000001531997532199998559999987569977532445544343445546446421100000000000000000128887587656888776421100000236976449863299985477643444432266644321000000000000000000000000000000000000000000000";
const DIALOG_SEGMENTS = [
  // [tokoh, mulai, selesai, vokal per suku kata]
  ['sari',   16.79, 17.70, 'uuaaa'],       // "Tujuh malam, Kang."
  ['sari',   18.00, 18.75, 'auaaa'],       // "Lagu yang sama."
  ['hendra', 19.42, 19.85, 'eo'],          // "Besok"
  ['hendra', 20.25, 21.00, 'aioiuaaua'],   // "radio itu saya buang"
  ['hendra', 60.07, 60.55, 'uu'],          // "Dulu,"
  ['hendra', 61.05, 62.80, 'aeiaeauuea'],  // "jam sembilan lewat tujuh belas,"
  ['hendra', 63.15, 64.90, 'iiaaeeeoaieaaa'], // "istri saya menelepon dari perantauan."
  ['hendra', 65.59, 66.95, 'auiuaeauiaaia'],  // "Lagu itu yang selalu dia nyanyikan."
];
let EP_LIP_T = null; // hanya terisi saat render frame episode
function lipMouth(who, t) {
  const seg = DIALOG_SEGMENTS.find((d) => d[0] === who && t >= d[1] && t < d[2]);
  if (!seg) return { mouth: 0 };
  const env = (+LIP_ENVELOPE[Math.min(LIP_ENVELOPE.length - 1, Math.floor(t * FPS))] || 0) / 9;
  const open = env < 0.14 ? 0 : 0.42 + 0.58 * env;
  const vowels = seg[3];
  const vi = Math.min(vowels.length - 1, Math.floor((t - seg[1]) / (seg[2] - seg[1]) * vowels.length));
  return { mouth: open, mouthShape: vowels[vi] };
}
function placeStill(mesh, who, x, z, extra = {}, tAct = (window.__epT ?? 1.2)) {
  if (EP_LIP_T !== null && extra.mouth === undefined) extra = { ...extra, ...lipMouth(who, EP_LIP_T) };
  place(mesh, { who }, { p: [x, z], y: extra.y || 0, pose: extra.pose || 'idle',
    opts: { expr: extra.expr || 'smile', dir: extra.dir || 1 }, extra }, tAct, who.length);
}
function stillTitle(text) {
  og.save(); og.textAlign = 'center'; og.textBaseline = 'middle'; og.lineJoin = 'round';
  og.font = '900 54px Arial, sans-serif';
  og.strokeStyle = 'rgba(15,18,26,.95)'; og.lineWidth = 13;
  og.strokeText(text, W / 2, 92);
  og.fillStyle = '#fff6dc'; og.fillText(text, W / 2, 92);
  og.restore();
}
const STILLS = [
  { // 0 wide jalan kampung: warung + Galih + Hendra seberang + warga
    cam: [-7.2, 7.0, 34], look: [0.2, 2.0, -7], fov: 52, title: 'DESA KEMANG',
    draw() {
      placeStill(galih, 'galih', -3.0, 4.6, { expr: 'happy', pose: 'walk', gazeX: 0.5, lightWarm: 0.6 });
      placeStill(sari, 'sari', 2.35, -7.1, { expr: 'happy', lightWarm: 0.9 });
      placeStill(EXTRA.hendra, 'hendra', -7.55, -4.75, { expr: 'annoyed', armL: [-58, 150], elbowL: -62, armR: [58, 150], elbowR: 62, lightWarm: 0.7 });
      placeStill(EXTRA.lastri, 'lastri', -3.1, -10.5, { expr: 'smile', pose: 'walk', lean: 0.06, lightWarm: 0.6 });
      placeStill(EXTRA.rani, 'rani', 1.6, 12.5, { expr: 'surprised', gazeX: -0.5, lightWarm: 0.6 });
      placeStill(EXTRA.dimas, 'dimas', -3.2, 10.8, { expr: 'laugh', pose: 'walk', lightWarm: 0.6 });
    },
  },
  { // 1 medium rumah Kang Galih: keluar pintu teras, buku catatan di meja
    cam: [-4.8, 3.9, 12.0], look: [3.6, 2.2, 3.4], fov: 50, title: 'RUMAH KANG GALIH',
    draw() {
      // pintu lokal x=-1.66 -> dunia z=4.8-1.66*1.36=2.54, teras x~1,3, pagar x=0,15
      placeStill(galih, 'galih', 1.75, 2.55, { expr: 'happy', pose: 'walk', gazeX: -0.4, lightWarm: 0.85,
        armR: [86, -90], elbowR: 30 });
    },
  },
  { // 2 medium rumah Pak Hendra: teras radio, atap seng
    cam: [-2.6, 3.6, 1.5], look: [-8.0, 2.3, -6.0], fov: 50, title: 'RUMAH PAK HENDRA',
    draw() {
      // pintu lokal x=-1.66 -> dunia z=-7+1.66*1.36=-4,74, teras x~-7,3, pagar x=-6,15
      placeStill(EXTRA.hendra, 'hendra', -7.55, -4.75, { expr: 'annoyed',
        armL: [-58, 150], elbowL: -62, armR: [58, 150], elbowR: 62, gazeX: 0.6, lightWarm: 0.85 });
    },
  },
  { // 3 keramaian jalan depan warung: warga di depan rumah masing-masing
    cam: [-7.0, 5.8, 26], look: [0.4, 2.0, -5.5], fov: 53, title: 'PAGI DI KAMPUNG',
    draw() {
      placeStill(sari, 'sari', 2.35, -7.1, { expr: 'happy', armR: [96, 60], elbowR: 30, lightWarm: 0.95 });
      placeStill(EXTRA.lastri, 'lastri', -3.1, -6.4, { expr: 'smile', pose: 'walk', lean: 0.06, gazeX: 0.6, lightWarm: 0.65 });
      placeStill(galih, 'galih', 1.2, 1.8, { expr: 'happy', armR: [86, -118], elbowR: 26, gazeX: -0.5, lightWarm: 0.7 });
      placeStill(EXTRA.hendra, 'hendra', -7.55, -4.75, { expr: 'neutral', gazeX: 0.7, lightWarm: 0.7 });
      placeStill(EXTRA.rani, 'rani', 1.6, 12.5, { expr: 'surprised', gazeX: -0.6, lightWarm: 0.65 });
      placeStill(EXTRA.dimas, 'dimas', -3.2, 8.7, { expr: 'laugh', pose: 'walk', lightWarm: 0.65 });
    },
  },
  { // 4 medium warung sejajar rumah: fasad/etalase/papan menghadap barat
    cam: [-5.4, 4.3, 3.2], look: [2.6, 2.0, -8.8], fov: 52, title: 'WARUNG BU SARI',
    draw() {
      placeStill(sari, 'sari', 2.5, -10.45, { expr: 'happy', armR: [96, 60], elbowR: 30, lightWarm: 0.95 });
      placeStill(galih, 'galih', 0.95, -5.35, { expr: 'happy', pose: 'walk', gazeX: 0.6, lightWarm: 0.75 });
      placeStill(EXTRA.lastri, 'lastri', -3.1, -10.6, { expr: 'smile', pose: 'walk', lean: 0.06, gazeX: 0.6, lightWarm: 0.65 });
    },
  },

  { // 5 wide jalan kampung: pos ronda di mulut gang jembatan utara warung
    cam: [-7.8, 6.8, 16], look: [0.3, 2.2, -13], fov: 55, title: 'POS RONDA',
    draw() {
      placeStill(galih, 'galih', -3.0, -2.5, { expr: 'happy', pose: 'walk', gazeX: 0.5, lightWarm: 0.65 });
      placeStill(sari, 'sari', 2.35, -7.1, { expr: 'happy', lightWarm: 0.9 });
      placeStill(EXTRA.lastri, 'lastri', -5.1, -5.8, { expr: 'smile', pose: 'walk', lean: 0.06, lightWarm: 0.6 });
      placeStill(EXTRA.hendra, 'hendra', 1.55, -19.15, { y: 0.28, expr: 'neutral', gazeX: -0.6, lightWarm: 0.95 });
    },
  },
  { // 6 medium pos ronda subuh: Kang Galih + Pak Hendra ronda, lampu hangat
    cam: [-7.4, 3.7, -17.6], look: [2.8, 1.95, -19.9], fov: 52, title: 'RONDA MALAM',
    draw() {
      placeStill(galih, 'galih', 2.35, -20.75, { y: 0.28, expr: 'smile', gazeX: 0.55, gazeY: 0.25,
        armR: [88, 118], elbowR: 24, lightWarm: 1.0 });
      placeStill(EXTRA.hendra, 'hendra', 3.55, -19.05, { y: 0.28, expr: 'annoyed',
        armL: [-58, 150], elbowL: -62, armR: [58, 150], elbowR: 62, gazeX: -0.6, lightWarm: 1.0 });
    },
  },
  { // 7 close-up kentongan tergantung di sudut pos, pemukul di sampingnya
    cam: [-1.15, 2.6, -15.2], look: [1.45, 2.5, -17.9], fov: 42, title: 'KENTONGAN',
    draw() {},
  },
  { // 8 keramaian pagi depan warung, pos ronda terlihat di latar utara
    cam: [-7.2, 6.2, 24], look: [0.4, 2.1, -9], fov: 54, title: 'PAGI DI KAMPUNG',
    draw() {
      placeStill(sari, 'sari', 2.35, -7.1, { expr: 'happy', armR: [96, 60], elbowR: 30, lightWarm: 0.95 });
      placeStill(EXTRA.lastri, 'lastri', -3.1, -6.4, { expr: 'smile', pose: 'walk', lean: 0.06, gazeX: 0.6, lightWarm: 0.65 });
      placeStill(galih, 'galih', 1.2, 1.8, { expr: 'happy', armR: [86, -118], elbowR: 26, gazeX: -0.5, lightWarm: 0.7 });
      placeStill(EXTRA.hendra, 'hendra', -7.55, -4.75, { expr: 'neutral', gazeX: 0.7, lightWarm: 0.7 });
      placeStill(EXTRA.rani, 'rani', 1.6, 12.5, { expr: 'surprised', gazeX: -0.6, lightWarm: 0.65 });
      placeStill(EXTRA.dimas, 'dimas', -3.2, 8.7, { expr: 'laugh', pose: 'walk', lightWarm: 0.65 });
    },
  },

  { // 9 wide gang jembatan: pos ronda foreground, musala + rumah Wiryo di gang
    cam: [-6.8, 6.2, -9.5], look: [7.0, 2.0, -20.5], fov: 56, title: 'GANG JEMBATAN',
    draw() {
      placeStill(EXTRA.hendra, 'hendra', 1.55, -19.15, { y: 0.28, expr: 'neutral', gazeX: 0.6, lightWarm: 0.95 });
      placeStill(galih, 'galih', 3.7, -16.8, { expr: 'happy', pose: 'walk', gazeX: 0.6, lightWarm: 0.65 });
      placeStill(EXTRA.painem, 'painem', 7.5, -16.6, { expr: 'smile', pose: 'walk', gazeX: 0.5, lightWarm: 0.7 });
      placeStill(EXTRA.wiryo, 'wiryo', 9.9, -18.95, { expr: 'smile', armR: [88, -70], elbowR: 30, lightWarm: 0.95 });
    },
  },
  { // 10 medium musala subuh: Pak Wiryo membuka musala, warga datang di gang
    cam: [18.6, 4.8, -9.8], look: [10.0, 2.8, -22.8], fov: 54, title: 'MUSALA SUBUH',
    draw() {
      placeStill(EXTRA.wiryo, 'wiryo', 10.6, -19.8, { y: 0.22, expr: 'smile', gazeY: 0.3,
        armR: [92, -96], elbowR: 24, lightWarm: 1.0 });
      placeStill(galih, 'galih', 8.8, -16.9, { expr: 'smile', pose: 'walk', gazeX: 0.6, lightWarm: 0.7 });
      placeStill(EXTRA.painem, 'painem', 15.3, -16.8, { expr: 'smile', pose: 'walk', gazeX: -0.5, lightWarm: 0.7 });
    },
  },
  { // 11 close-up serambi: rak sandal, bedug, papan MUSALA, toa di atap
    cam: [15.4, 2.5, -14.4], look: [9.7, 2.7, -20.8], fov: 48, title: 'SERAMBI MUSALA',
    draw() {
      placeStill(EXTRA.wiryo, 'wiryo', 10.55, -19.85, { y: 0.22, expr: 'happy', gazeX: -0.4, lightWarm: 1.0 });
    },
  },
  { // 12 warga berangkat subuh menyusuri gang menuju musala
    cam: [22.6, 5.6, -10.2], look: [8.0, 1.6, -19.2], fov: 55, title: 'BERANGKAT SUBUH',
    draw() {
      placeStill(EXTRA.wiryo, 'wiryo', 10.6, -18.85, { expr: 'happy', armR: [96, 40], elbowR: 30, lightWarm: 0.95 });
      placeStill(galih, 'galih', 8.0, -16.7, { expr: 'happy', pose: 'walk', gazeX: 0.6, lightWarm: 0.7 });
      placeStill(EXTRA.hendra, 'hendra', 6.1, -17.4, { expr: 'neutral', pose: 'walk', lightWarm: 0.7 });
      placeStill(EXTRA.painem, 'painem', 12.7, -16.6, { expr: 'smile', pose: 'walk', gazeX: -0.5, lightWarm: 0.75 });
      placeStill(EXTRA.lastri, 'lastri', 15.9, -16.85, { expr: 'smile', pose: 'walk', lean: 0.06, gazeX: -0.6, lightWarm: 0.7 });
    },
  },

  { // 13 medium rumah Pak Wiryo di samping timur musala (cek set)
    cam: [11.6, 4.0, -11.6], look: [17.6, 1.8, -22.8], fov: 52, title: 'RUMAH PAK WIRYO',
    draw() {
      placeStill(EXTRA.wiryo, 'wiryo', 17.6, -18.75, { expr: 'happy', armR: [96, 40], elbowR: 30, lightWarm: 0.95 });
      placeStill(EXTRA.painem, 'painem', 14.0, -16.8, { expr: 'smile', pose: 'walk', gazeX: 0.6, lightWarm: 0.75 });
    },
  },

  { // 14 wide gang: musala kiri, gang menuju jembatan + sungai berkabut
    cam: [-2.0, 6.5, -16.8], look: [24.0, 1.0, -18.0], fov: 58, title: 'JEMBATAN KAMPUNG',
    draw() {
      placeStill(EXTRA.wiryo, 'wiryo', 8.5, -16.8, { expr: 'happy', pose: 'walk', armR: [96, 40], elbowR: 30, lightWarm: 0.95 });
      placeStill(galih, 'galih', 16.5, -16.8, { expr: 'happy', pose: 'walk', gazeX: 0.6, lightWarm: 0.7 });
      placeStill(EXTRA.karto, 'karto', 27.5, -16.8, { y: 0.84, expr: 'smile', pose: 'walk', lightWarm: 0.8 });
    },
  },
  { // 15 medium Kang Galih menyeberang jembatan subuh, Pak Karto menunggu ujung timur
    cam: [16.6, 3.9, -6.6], look: [28.6, 1.8, -17.0], fov: 52, title: 'MENYEBERANG SUBUH',
    draw() {
      placeStill(galih, 'galih', 26.2, -16.8, { y: 0.8, expr: 'smile', pose: 'walk', gazeX: 0.6, gazeY: 0.3, lightWarm: 0.85 });
      placeStill(EXTRA.karto, 'karto', 32.9, -16.8, { expr: 'happy', armR: [96, 40], elbowR: 30, lightWarm: 0.85 });
    },
  },
  { // 16 close-up dek, pegangan bambu, lampu ujung, sungai di bawah
    cam: [21.8, 2.3, -11.6], look: [27.4, 0.8, -17.1], fov: 48, title: 'DEK JEMBATAN',
    draw() {},
  },
  { // 17 rumah Pak Karto + sawah pagi: Pak Karto berangkat, Kang Galih datang
    cam: [34.2, 5.2, -6.8], look: [40.0, 2.0, -21.5], fov: 54, title: 'RUMAH PAK KARTO',
    draw() {
      placeStill(EXTRA.karto, 'karto', 38.6, -17.55, { expr: 'happy', pose: 'walk', gazeX: -0.5, lightWarm: 0.9 });
      placeStill(galih, 'galih', 36.3, -16.8, { expr: 'happy', pose: 'walk', gazeX: 0.6, lightWarm: 0.8 });
    },
  },

  { // 18 wide jalan utama ke mulut gang barat (celah Hendra-Dimas)
    cam: [4.8, 7.6, 7.5], look: [-17.0, 1.4, -1.2], fov: 55, title: 'GANG BARAT',
    draw() {
      placeStill(galih, 'galih', -4.2, 2.6, { expr: 'happy', pose: 'walk', gazeX: -0.6, lightWarm: 0.65 });
      placeStill(EXTRA.painem, 'painem', -8.6, -0.6, { expr: 'happy', pose: 'walk', armR: [96, 40], elbowR: 30, lightWarm: 0.8 });
      placeStill(EXTRA.hendra, 'hendra', -7.55, -4.75, { expr: 'neutral', gazeX: -0.6, lightWarm: 0.7 });
      placeStill(EXTRA.dimas, 'dimas', -3.9, 5.1, { expr: 'laugh', pose: 'walk', lightWarm: 0.6 });
    },
  },
  { // 19 medium gang: rumah Bu Painem, warga lalu lalang di gang bersih
    cam: [-14.5, 4.6, 0.6], look: [-30.0, 1.9, -3.6], fov: 54, title: 'RUMAH BU PAINEM',
    draw() {
      placeStill(EXTRA.painem, 'painem', -28.6, -1.4, { expr: 'happy', armR: [96, 40], elbowR: 30, gazeX: -0.5, lightWarm: 0.95 });
      placeStill(galih, 'galih', -25.8, 0.2, { expr: 'happy', pose: 'walk', gazeX: -0.6, lightWarm: 0.75 });
      placeStill(EXTRA.lastri, 'lastri', -22.4, -0.95, { expr: 'smile', pose: 'walk', lean: 0.06, gazeX: -0.6, lightWarm: 0.7 });
    },
  },
  { // 20 close-up sumur tua: bibir bata, katrol, timba, jeriken, plaza basah
    cam: [-29.6, 3.1, 0.6], look: [-36.8, 1.8, -0.7], fov: 48, title: 'SUMUR TUA',
    draw() {},
  },
  { // 21 Bu Painem + Bu Sari ngobrol di sumur pagi, ember di antara mereka
    cam: [-25.6, 4.3, 1.5], look: [-35.6, 1.6, -1.1], fov: 52, title: 'NGOBROL DI SUMUR',
    draw() {
      placeStill(EXTRA.painem, 'painem', -34.9, -2.15, { expr: 'happy', armR: [96, 30], elbowR: 34, gazeX: 0.6, lightWarm: 0.95 });
      placeStill(sari, 'sari', -33.7, 1.0, { expr: 'laugh', armL: [-96, 30], elbowL: -34, gazeX: -0.6, lightWarm: 0.9 });
          },
  },

  { // 22 wide pendekatan selatan: bengkel barat, rumah Mas Dedi timur, jalan bersih
    cam: [7.0, 9.5, 53.0], look: [-7.2, 1.4, 24.0], fov: 58, title: 'BENGKEL MAS DEDI',
    draw() {
      placeStill(galih, 'galih', -3.0, 33.5, { expr: 'happy', pose: 'walk', gazeX: -0.6, lightWarm: 0.65 });
      placeStill(EXTRA.dedi, 'dedi', -8.7, 26.6, { expr: 'happy', lean: -0.07, gazeX: -0.55, gazeY: 0.55,
        armL: [-52, 190], elbowL: -22, armR: [122, 150], elbowR: 22, lightWarm: 0.95 });
      placeStill(EXTRA.dimas, 'dimas', -2.1, 36.2, { expr: 'laugh', pose: 'walk', lightWarm: 0.6 });
    },
  },
  { // 23 medium: Mas Dedi membongkar motor, Kang Galih masuk lewat gerbang
    cam: [0.8, 4.4, 17.6], look: [-9.2, 1.85, 27.6], fov: 52, title: 'SERVIS MOTOR',
    draw() {
      placeStill(EXTRA.dedi, 'dedi', -8.7, 26.6, { expr: 'happy', lean: -0.07, gazeX: -0.55, gazeY: 0.55,
        armL: [-52, 190], elbowL: -22, armR: [122, 150], elbowR: 22, lightWarm: 0.95 });
      placeStill(galih, 'galih', -6.55, 28.15, { expr: 'happy', pose: 'walk', gazeX: -0.65, gazeY: 0.3,
        armR: [88, -70], elbowR: 28, lightWarm: 0.8 });
    },
  },
  { // 24 close-up: tangan + kunci pas di baut bak kopling, motor di stand
    cam: [-1.6, 2.55, 18.0], look: [-9.7, 0.95, 26.1], fov: 44, title: 'KUNCI PAS',
    draw() {
      placeStill(EXTRA.dedi, 'dedi', -8.7, 26.6, { expr: 'smile', lean: -0.07, gazeX: -0.55, gazeY: 0.6,
        armL: [-52, 190], elbowL: -22, armR: [122, 150], elbowR: 22, lightWarm: 1.0 });
    },
  },
  { // 25 warga di bengkel: Pak Hendra langganan tambal ban, Dimas menonton
    cam: [3.0, 5.9, 40.5], look: [-8.6, 1.6, 26.8], fov: 54, title: 'TAMBAL BAN',
    draw() {
      placeStill(EXTRA.dedi, 'dedi', -8.7, 26.6, { expr: 'laugh', lean: -0.07, gazeX: 0.45, gazeY: 0.25,
        armL: [-52, 190], elbowL: -22, armR: [122, 150], elbowR: 22, lightWarm: 0.95 });
      placeStill(EXTRA.hendra, 'hendra', -6.85, 30.35, { expr: 'annoyed', gazeX: -0.6,
        armL: [-58, 150], elbowL: -62, armR: [58, 150], elbowR: 62, lightWarm: 0.85 });
      placeStill(galih, 'galih', -6.65, 27.15, { expr: 'happy', gazeX: -0.5, gazeY: 0.3,
        armR: [86, -60], elbowR: 28, lightWarm: 0.8 });
      placeStill(EXTRA.dimas, 'dimas', -5.55, 29.9, { expr: 'laugh', pose: 'walk', lightWarm: 0.65 });
    },
  },

  { // 26 wide gang selatan: anak sekolah + Kang Galih menuju gerbang SD, Bu Tini menyambut
    cam: [-4.5, 6.4, 31.5], look: [-25.5, 1.8, 41.8], fov: 56, title: 'SEKOLAH DASAR',
    draw() {
      placeStill(EXTRA.tini, 'tini', -24.7, 40.5, { expr: 'happy', gazeX: 0.6,
        armR: [96, -118], elbowR: 26, lightWarm: 0.9 });
      placeStill(EXTRA.murid1, 'murid1', -19.5, 40.0, { expr: 'happy', pose: 'walk', gazeX: -0.6, lightWarm: 0.65 });
      placeStill(EXTRA.murid2, 'murid2', -17.8, 41.1, { expr: 'laugh', pose: 'walk', gazeX: -0.5, lightWarm: 0.65 });
      placeStill(galih, 'galih', -16.2, 40.9, { expr: 'happy', pose: 'walk', gazeX: -0.6, lightWarm: 0.65 });
      placeStill(EXTRA.dimas, 'dimas', -14.4, 39.95, { expr: 'laugh', pose: 'walk', lightWarm: 0.6 });
    },
  },
  { // 27 medium teras kelas: Bu Tini membunyikan bel, murid berbaris, Kang Galih menyapa
    cam: [-21.8, 4.6, 38.6], look: [-31.9, 2.0, 44.6], fov: 52, title: 'BEL MASUK',
    draw() {
      placeStill(EXTRA.tini, 'tini', -31.45, 43.95, { y: 0.24, expr: 'happy', gazeX: 0.55, gazeY: 0.35,
        armR: [70, -100], elbowR: 16, lightWarm: 1.0 });
      placeStill(EXTRA.murid1, 'murid1', -29.9, 42.2, { expr: 'happy', gazeX: -0.6, gazeY: 0.3, lightWarm: 0.85 });
      placeStill(EXTRA.murid2, 'murid2', -28.7, 40.6, { expr: 'smile', gazeX: -0.6, gazeY: 0.3, lightWarm: 0.85 });
      placeStill(galih, 'galih', -26.4, 42.8, { expr: 'happy', pose: 'walk', gazeX: -0.65, gazeY: 0.3,
        armR: [88, -70], elbowR: 28, lightWarm: 0.8 });
    },
  },
  { // 28 close-up bel kuningan + tali di tangan Bu Tini, papan tulis di belakang
    cam: [-25.6, 2.9, 40.2], look: [-32, 2.3, 43.8], fov: 44, title: 'BEL SEKOLAH',
    draw() {
      placeStill(EXTRA.tini, 'tini', -31.45, 43.95, { y: 0.24, expr: 'smile', gazeX: 0.5, gazeY: 0.55,
        armR: [70, -100], elbowR: 16, lightWarm: 1.0 });
    },
  },
  { // 29 upacara pagi: barisan murid menghadap tiang bendera, Bu Tini memimpin
    cam: [-17.2, 7.2, 36.8], look: [-30.8, 2.5, 41.8], fov: 56, title: 'UPACARA PAGI',
    draw() {
      placeStill(EXTRA.tini, 'tini', -30.6, 39.8, { expr: 'happy', gazeX: -0.4, gazeY: 0.65,
        armR: [96, -60], elbowR: 30, lightWarm: 0.95 });
      placeStill(EXTRA.murid1, 'murid1', -28.8, 39.6, { expr: 'smile', gazeX: -0.55, gazeY: 0.7, lightWarm: 0.8 });
      placeStill(EXTRA.murid2, 'murid2', -28.2, 41.3, { expr: 'smile', gazeX: -0.55, gazeY: 0.7, lightWarm: 0.8 });
      placeStill(EXTRA.dimas, 'dimas', -28.6, 44.8, { expr: 'happy', gazeX: -0.55, gazeY: 0.7, lightWarm: 0.8 });
      placeStill(galih, 'galih', -26.2, 41.6, { expr: 'happy', gazeX: -0.6, gazeY: 0.6, lightWarm: 0.75 });
    },
  },

  { // 30 wide sawah: jalan setapak + kanal foreground, hamparan petak + saung + garis pohon
    cam: [23.5, 11.5, -1.5], look: [55, 0.5, -35], fov: 58, title: 'SAWAH DESA KEMANG',
    draw() {
      placeStill(galih, 'galih', 37.5, -16.8, { expr: 'happy', pose: 'walk', gazeX: 0.6, lightWarm: 0.8 });
      placeStill(EXTRA.karto, 'karto', 54, -21.45, { y: 0.26, expr: 'happy', gazeX: -0.5, gazeY: 0.3,
        armR: [-13, 135], elbowR: 12, armL: [-70, 150], elbowL: -30, lightWarm: 0.9 });
      placeStill(EXTRA.dimas, 'dimas', 50.6, -18.8, { y: 0.1, expr: 'laugh', pose: 'walk', gazeX: 0.4, gazeY: 0.3, lightWarm: 0.8 });
    },
  },
  { // 31 medium pematang: Pak Karto pegang cangkul menjelaskan, Kang Galih mendengarkan
    cam: [45.2, 4.6, -13.6], look: [54.5, 1.3, -24.5], fov: 52, title: 'PAK KARTO DI PEMATANG',
    draw() {
      placeStill(EXTRA.karto, 'karto', 54, -21.45, { y: 0.26, expr: 'happy', lean: 0.05,
        gazeX: -0.55, gazeY: 0.3, armR: [-13, 135], elbowR: 12,
        armL: [-88, 96], elbowL: -26, lightWarm: 0.95 });
      placeStill(galih, 'galih', 52.3, -21.45, { y: 0.26, expr: 'happy', gazeX: 0.6, gazeY: 0.3,
        armR: [86, -60], elbowR: 28, lightWarm: 0.85 });
    },
  },
  { // 32 close-up pintu air bambu: tangan Pak Karto di gagang, air masuk petak bibit
    cam: [53.4, 3.7, -7.8], look: [46.8, 0.95, -14.3], fov: 46, title: 'PINTU AIR',
    draw() {
      placeStill(EXTRA.karto, 'karto', 46.35, -13.95, { y: 0.14, expr: 'smile', lean: 0.06,
        gazeX: 0.45, gazeY: 0.55, armR: [128, 78], elbowR: 8,
        armL: [-42, 205], elbowL: -18, lightWarm: 1.0 });
      placeStill(galih, 'galih', 48.7, -13.7, { y: 0.1, expr: 'surprised', gazeX: -0.6, gazeY: 0.5,
        lightWarm: 0.85 });
    },
  },
  { // 33 istirahat di saung: Bu Painem antar rantang, Pak Karto + Kang Galih di pematang
    cam: [47.6, 5.4, -27.6], look: [55.6, 1.8, -37.4], fov: 54, title: 'ISTIRAHAT DI SAUNG',
    draw() {
      placeStill(EXTRA.karto, 'karto', 54.6, -35.65, { y: 0.26, expr: 'happy', gazeX: -0.55, gazeY: 0.25,
        armR: [-13, 135], elbowR: 12, armL: [-70, 150], elbowL: -30, lightWarm: 0.95 });
      placeStill(EXTRA.painem, 'painem', 53.1, -35.65, { y: 0.26, expr: 'happy', gazeX: 0.6, gazeY: 0.25,
        armR: [96, 30], elbowR: 34, lightWarm: 0.95 });
      placeStill(galih, 'galih', 51.7, -35.65, { y: 0.26, expr: 'laugh', gazeX: 0.6, gazeY: 0.3,
        armR: [86, -60], elbowR: 28, lightWarm: 0.85 });
    },
  },

  { // 34 wide dermaga: jalan belok selatan, papan nama, danau + grid keramba + gubuk
    cam: [35.5, 13.5, -8.5], look: [58, 0.4, 17.5], fov: 58, title: 'KERAMBA PAK DARMA',
    draw() {
      placeStill(galih, 'galih', 56, 6.6, { y: 0.54, expr: 'happy', pose: 'walk', gazeX: 0.55, gazeY: 0.3, lightWarm: 0.8 });
      placeStill(EXTRA.darma, 'darma', 59.5, 11.05, { y: 0.54, expr: 'smile', lean: 0.05,
        gazeX: 0.45, gazeY: 0.55, armL: [-72, 150], elbowL: -24,
        armR: [128, 92], elbowR: 10, lightWarm: 0.95 });
      placeStill(EXTRA.dimas, 'dimas', 56, 5.1, { y: 0.54, expr: 'laugh', pose: 'walk', gazeX: 0.45, gazeY: 0.3, lightWarm: 0.7 });
    },
  },
  { // 35 medium jalan keramba: Pak Darma menabur pakan, Kang Galih menonton dari papan jalan
    cam: [50.5, 4.7, 4.8], look: [59.3, 1.25, 12.4], fov: 52, title: 'MEMBERI PAKAN',
    draw() {
      placeStill(EXTRA.darma, 'darma', 59.5, 11.05, { y: 0.54, expr: 'happy', lean: 0.06,
        gazeX: 0.5, gazeY: 0.6, armL: [-72, 150], elbowL: -24,
        armR: [138, 82], elbowR: 8, lightWarm: 1.0 });
      placeStill(galih, 'galih', 57.15, 11.05, { y: 0.54, expr: 'surprised', gazeX: 0.65, gazeY: 0.55,
        armR: [88, 40], elbowR: 30, lightWarm: 0.85 });
    },
  },
  { // 36 close-up ember pakan di tangan Pak Darma, ikan naik + riak di petak aktif
    cam: [53.2, 3.9, 5.0], look: [59.4, 1.05, 12.4], fov: 46, title: 'IKAN NAIK',
    draw() {
      placeStill(EXTRA.darma, 'darma', 59.5, 11.05, { y: 0.54, expr: 'smile', lean: 0.07,
        gazeX: 0.5, gazeY: 0.65, armL: [-72, 150], elbowL: -24,
        armR: [142, 76], elbowR: 6, lightWarm: 1.0 });
      placeStill(galih, 'galih', 56.75, 11.05, { y: 0.54, expr: 'surprised', gazeX: 0.65, gazeY: 0.6,
        lightWarm: 0.85 });
    },
  },
  { // 37 warga di dermaga: Bu Sari membeli ikan, Pak Darma menyambut, Kang Galih membantu
    cam: [44.5, 6.2, 1.5], look: [55.5, 1.1, 12.5], fov: 54, title: 'BELI IKAN SEGAR',
    draw() {
      placeStill(sari, 'sari', 52.6, 11.05, { y: 0.54, expr: 'happy', gazeX: 0.6, gazeY: 0.25,
        armR: [96, 45], elbowR: 32, lightWarm: 0.95 });
      placeStill(EXTRA.darma, 'darma', 55.1, 11.05, { y: 0.54, expr: 'happy', gazeX: -0.55, gazeY: 0.25,
        armL: [-72, 150], elbowL: -24, armR: [96, 35], elbowR: 30, lightWarm: 1.0 });
      placeStill(galih, 'galih', 57.6, 11.05, { y: 0.54, expr: 'laugh', gazeX: 0.55, gazeY: 0.35,
        armR: [88, 55], elbowR: 28, lightWarm: 0.85 });
      placeStill(EXTRA.dimas, 'dimas', 51.1, 11.05, { y: 0.54, expr: 'laugh', pose: 'walk', gazeX: 0.45, gazeY: 0.3, lightWarm: 0.75 });
    },
  },

  { // 38 wide setapak barat: kebun kiri, gerbang pemakaman + beringin, Galih datang dari sumur
    cam: [-38.5, 9, 6.5], look: [-50, 0.5, -5], fov: 58, title: 'KEBUN DAN PEMAKAMAN',
    draw() {
      placeStill(galih, 'galih', -43.2, -0.6, { expr: 'smile', pose: 'walk', gazeX: 0.55, gazeY: 0.3, lightWarm: 0.75 });
      placeStill(EXTRA.dimas, 'dimas', -44.6, 3.2, { expr: 'laugh', pose: 'walk', gazeX: 0.45, gazeY: 0.35, lightWarm: 0.8 });
      placeStill(EXTRA.wiryo, 'wiryo', -47.0, -4.3, { expr: 'smile', gazeX: 0.4, gazeY: 0.55,
        armR: [95, 118], elbowR: 14, armL: [-68, 138], elbowL: -22, lightWarm: 0.85 });
    },
  },
  { // 39 medium jalur makam: Pak Wiryo menyapu, Bu Painem tabur bunga, Galih tiba di jalur batu
    cam: [-39.8, 4.6, 1.8], look: [-47, 1.1, -6.8], fov: 52, title: 'ZIARAH JUMAT',
    draw() {
      placeStill(EXTRA.wiryo, 'wiryo', -47.6, -7.6, { expr: 'smile', lean: 0.07, gazeX: 0.5, gazeY: 0.65,
        armR: [98, 122], elbowR: 12, armL: [-66, 142], elbowL: -20, lightWarm: 0.9 });
      placeStill(EXTRA.painem, 'painem', -45.2, -5.6, { expr: 'smile', lean: 0.06, gazeX: 0.45, gazeY: 0.7,
        armL: [-72, 128], elbowL: -30, armR: [126, 88], elbowR: 10, lightWarm: 0.9 });
      placeStill(galih, 'galih', -46.8, -4.0, { expr: 'smile', pose: 'walk', gazeX: 0.4, gazeY: 0.4, lightWarm: 0.8 });
    },
  },
  { // 40 close-up tabur bunga: tangan Bu Painem di atas gundukan, nisan + kelopak foreground
    cam: [-41.9, 3.1, -1.4], look: [-46.2, 0.9, -5.4], fov: 46, title: 'TABUR BUNGA',
    draw() {
      placeStill(EXTRA.painem, 'painem', -45.35, -5.15, { expr: 'smile', lean: 0.08, gazeX: 0.5, gazeY: 0.75,
        armL: [-72, 128], elbowL: -30, armR: [132, 80], elbowR: 8, lightWarm: 0.95 });
      placeStill(galih, 'galih', -46.6, -3.3, { expr: 'smile', gazeX: 0.55, gazeY: 0.65, lightWarm: 0.85 });
    },
  },
  { // 41 kebun pagi: Bu Sari petik cabai, Dimas main layangan di tepi kebun, Galih bawa bakul
    cam: [-36.8, 6.8, 12.5], look: [-47, 1.4, 5.2], fov: 54, title: 'PANEN DI KEBUN',
    draw() {
      placeStill(sari, 'sari', -44.9, 5.6, { expr: 'happy', lean: 0.07, gazeX: 0.55, gazeY: 0.6,
        armR: [112, 105], elbowR: 18, armL: [-64, 132], elbowL: -34, lightWarm: 0.95 });
      placeStill(galih, 'galih', -45.2, 3.4, { expr: 'happy', gazeX: -0.5, gazeY: 0.3,
        armL: [-72, 128], elbowL: -30, armR: [86, -60], elbowR: 28, lightWarm: 0.85 });
      placeStill(EXTRA.dimas, 'dimas', -44.6, 7.9, { expr: 'laugh', gazeX: 0.3, gazeY: -0.55,
        armR: [72, -105], elbowR: 14, lightWarm: 0.85 });
    },
  },
];
function renderStill(i) {
  const shot = STILLS[Math.min(i, STILLS.length - 1)];
  og.clearRect(0, 0, W, H);
  camera.position.set(...shot.cam);
  camera.lookAt(...shot.look);
  if (camera.fov !== shot.fov) { camera.fov = shot.fov; camera.updateProjectionMatrix(); }
  for (const cl of CLOTHESLINES) cl.userData.update(45);
  book.position.set(BOOK_ON_TABLE.x, BOOK_ON_TABLE.y, BOOK_ON_TABLE.z);
  book.scale.setScalar(0.62); book.rotation.set(0, BOOK_ON_TABLE.ry, 0); pencil.visible = true;
  for (const m of [galih, sari, ...Object.values(EXTRA)]) {
    m.visible = false; m.userData.shadow.visible = false;
  }
  shot.draw();
  sky.position.copy(camera.position);
  renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, camera);
  og.imageSmoothingEnabled = true; og.imageSmoothingQuality = 'high';
  og.drawImage(glCanvas, 0, 0, W, H);
  og.drawImage(GRADE, 0, 0);
  stillTitle(shot.title);
  return true;
}

// ================= SUBTITLE KALIMAT LENGKAP (ukuran sedang) =================
// Bos: caption 1-3 kata tanpa VO terasa tidak lengkap/aneh, tapi subtitle
// jangan kegedean menutupi layar. Maks 2 baris di area bawah, putih garis
// tepi, kata kunci kuning, tidak menutupi tokoh/buku.
function subtitle(segments) {
  let SIZE = 52; const MAXW = W - 150;
  const totalW = segments.reduce((a,[t])=>a+t.length,0);
  if (totalW > 44) SIZE = Math.max(40, Math.floor(52*44/totalW));
  const LH = SIZE + 14;
  og.save(); og.textAlign = 'left'; og.textBaseline = 'middle'; og.lineJoin = 'round';
  og.font = `700 ${SIZE}px Arial, sans-serif`;
  // pecah jadi kata berwarna lalu bungkus maks 2 baris
  const words = [];
  for (const [text, color] of segments)
    for (const w of text.split(' ')) { if (!w) continue;
      if (/^[.,!?\"]+$/.test(w) && words.length) words[words.length - 1].w += w;
      else words.push({ w, color: color || '#ffffff' }); }
  const lines = [[]]; let lw = 0;
  for (const wd of words) {
    const ww = og.measureText(wd.w + ' ').width;
    if (lw + ww > MAXW && lines.length < 2) { lines.push([]); lw = 0; }
    lines[lines.length - 1].push(wd); lw += ww;
  }
  const widths = lines.map((ln) => ln.reduce((a, wd) => a + og.measureText(wd.w + ' ').width, 0)
                                   - og.measureText(' ').width);
  const blockH = lines.length * LH, yBottom = H - 88;
  // alas gelap lembut di belakang teks saja
  const bw = Math.max(...widths) + 56;
  og.fillStyle = 'rgba(10,14,22,.38)';
  og.beginPath(); og.roundRect((W - bw) / 2, yBottom - blockH - 14, bw, blockH + 28, 26); og.fill();
  lines.forEach((ln, i) => {
    let x = (W - widths[i]) / 2;
    const y = yBottom - blockH + LH / 2 + i * LH;
    for (const wd of ln) {
      og.strokeStyle = 'rgba(15,18,26,.95)'; og.lineWidth = 9;
      og.strokeText(wd.w, x, y);
      og.fillStyle = wd.color; og.fillText(wd.w, x, y);
      x += og.measureText(wd.w + ' ').width;
    }
  });
  og.restore();
}

// ================= EPISODE 1: RADIO PAK HENDRA (stills persetujuan) =================
// Rumah Pak Hendra pusat (-13.15,-7) ry=+PI/2 skala 1.36: radio dunia
// (-7.91,1.18,-7.48), bangku teras (-7.98,0,-9.04), pintu z=-4.74,
// pagar x=-6.15, gerbang z~-4.74. Warung timur jalan, meja (1.25,-8).
const EP = {};
{ // jam dinding teras menunjuk 21.17 + dial radio menyala + baterai + kapur
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#f4ead2'; g.beginPath(); g.arc(128, 128, 118, 0, 7); g.fill();
  g.lineWidth = 14; g.strokeStyle = '#5d4326'; g.stroke();
  g.fillStyle = '#3a2c1c'; g.font = '900 44px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('12', 128, 42); g.fillText('6', 128, 216); g.fillText('3', 216, 128); g.fillText('9', 42, 128);
  const hand = (ang, len, w) => { g.beginPath(); g.moveTo(128, 128);
    g.lineTo(128 + Math.sin(ang) * len, 128 - Math.cos(ang) * len);
    g.lineWidth = w; g.strokeStyle = '#2c2118'; g.lineCap = 'round'; g.stroke(); };
  hand((9.28 / 12) * Math.PI * 2, 62, 15);   // jarum jam lewat 9
  hand((17 / 60) * Math.PI * 2, 92, 10);     // jarum menit 17
  g.fillStyle = '#b23c1e'; g.beginPath(); g.arc(128, 128, 11, 0, 7); g.fill();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const clock = new THREE.Mesh(new THREE.CircleGeometry(0.5, 28),
    new THREE.MeshBasicMaterial({ map: tex }));
  clock.position.set(-9.42, 2.72, -6.55); clock.rotation.y = Math.PI / 2; scene.add(clock);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 8, 28), mat('#5d4326'));
  rim.position.copy(clock.position); rim.rotation.y = Math.PI / 2; scene.add(rim);
  EP.clock = clock; EP.clockRim = rim; EP.clockBase = clock.position.clone();
  // dial radio menyala hangat di muka timur radio
  const dc = document.createElement('canvas'); dc.width = 512; dc.height = 256;
  const dg = dc.getContext('2d');
  dg.fillStyle = '#f7e3b0'; dg.fillRect(0, 0, 512, 256);
  dg.strokeStyle = '#7a4a1e'; dg.lineWidth = 10; dg.strokeRect(8, 8, 496, 240);
  dg.fillStyle = '#5d3a16'; dg.font = '900 44px Arial'; dg.textAlign = 'center';
  dg.fillText('SW      MW', 256, 58);
  for (let i = 0; i <= 20; i++) {
    const x = 36 + i * 22, tall = i % 5 === 0;
    dg.fillRect(x, tall ? 92 : 112, tall ? 7 : 4, tall ? 62 : 42);
  }
  dg.font = '700 40px Arial';
  dg.fillText('88    96    104   108', 256, 208);
  dg.strokeStyle = '#c63a2e'; dg.lineWidth = 11; dg.lineCap = 'round';
  dg.beginPath(); dg.moveTo(330, 78); dg.lineTo(330, 168); dg.stroke();
  const dtex = new THREE.CanvasTexture(dc); dtex.colorSpace = THREE.SRGBColorSpace;
  const dial = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.2),
    new THREE.MeshBasicMaterial({ map: dtex, color: '#ffcf8a' }));
  dial.position.set(-7.66, 1.32, -7.62); dial.rotation.y = Math.PI / 2; scene.add(dial);
  const glow = fogPuff('#ffb45e', 1.5, 1.5, 0.5); glow.position.set(-7.45, 1.3, -7.55); scene.add(glow);
  practicalLight(-7.15, 1.55, -7.55, 7, 6); // cahaya dial radio
  EP.dial = dial; EP.dialGlow = glow;
  // baterai tercabut tergeletak di meja radio + tanda kapur di tombol
  const bat = cyl(0.075, 0.075, 0.34, mat('#2b2f36'), -7.72, 0.89, -7.05, scene, 10);
  bat.rotation.z = Math.PI / 2; bat.rotation.y = 0.4;
  EP.chalkMark = box(0.035, 0.07, 0.2, mat('#ffffff'), -7.64, 1.02, -7.28, scene);
  EP.chalkMark.castShadow = false;
  EP.battery = bat;
  // dua gelas teh di bangku teras + teko
  EP.glasses = [];
  const makeTeaGlass = (x, y, z) => {
    const grp = new THREE.Group(); grp.position.set(x, y, z); scene.add(grp);
    const wall = cyl(0.105, 0.085, 0.26, new THREE.MeshLambertMaterial({
      color: '#d7e8ec', transparent: true, opacity: 0.34, depthWrite: false }), 0, 0.13, 0, grp, 18);
    wall.castShadow = false;
    cyl(0.092, 0.078, 0.19, new THREE.MeshLambertMaterial({
      color: '#b45f16', transparent: true, opacity: 0.92 }), 0, 0.105, 0, grp, 16); // isi teh amber
    const surf = cyl(0.093, 0.093, 0.012, mat('#e09a3e'), 0, 0.202, 0, grp, 16);
    surf.castShadow = false; // permukaan teh
    const rimG = new THREE.Mesh(new THREE.TorusGeometry(0.104, 0.004, 8, 24),
      new THREE.MeshBasicMaterial({ color: '#9fb6ba' }));
    rimG.position.y = 0.262; rimG.rotation.x = Math.PI / 2; grp.add(rimG);
    cyl(0.14, 0.11, 0.025, mat('#f4ead2'), 0, 0.012, 0, grp, 16); // tatakan
    return grp;
  };
  EP.makeTeaGlass = makeTeaGlass;
  for (const gz of [-8.85, -9.35]) EP.glasses.push(makeTeaGlass(-7.68, 0.82, gz));
  const teapot = new THREE.Group(); teapot.position.set(-7.85, 0.66, -8.35); scene.add(teapot);
  sph(0.17, mat('#7e97a6'), 0, 0.15, 0, teapot, 14).scale.y = 0.82;
  cyl(0.05, 0.07, 0.1, mat('#6e8898'), 0, 0.3, 0, teapot, 10);
  sph(0.045, mat('#3a2c1c'), 0, 0.37, 0, teapot, 8);
  const spout = cyl(0.028, 0.055, 0.3, mat('#7e97a6'), 0.22, 0.2, 0, teapot, 8);
  spout.rotation.z = -0.95;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.028, 8, 20, Math.PI), mat('#3a2c1c'));
  handle.position.set(-0.17, 0.17, 0); handle.rotation.z = Math.PI / 2; teapot.add(handle);
  EP.teapot = teapot;
  // buku catatan Kang Galih di meja warung: coretan tujuh malam + 21.17
  const nc = document.createElement('canvas'); nc.width = 384; nc.height = 512;
  const ng = nc.getContext('2d');
  ng.fillStyle = '#f7efdb'; ng.fillRect(0, 0, 384, 512);
  ng.strokeStyle = 'rgba(90,120,180,.45)'; ng.lineWidth = 2;
  for (let y = 70; y < 512; y += 46) { ng.beginPath(); ng.moveTo(24, y); ng.lineTo(360, y); ng.stroke(); }
  ng.strokeStyle = 'rgba(200,80,80,.6)'; ng.beginPath(); ng.moveTo(56, 0); ng.lineTo(56, 512); ng.stroke();
  ng.fillStyle = '#2c3a5e'; ng.font = '700 27px Arial'; ng.textAlign = 'left';
  ng.fillText('RADIO PAK HENDRA', 64, 52);
  ng.font = '700 40px Arial';
  ['malam 1 21.17', 'malam 2 21.17', 'malam 3 lagu', 'malam 4 21.17',
   'malam 5 lagu', 'malam 6 21.17', 'malam 7 lagu']
    .forEach((ln, i) => ng.fillText(ln, 72, 118 + i * 46));
  ng.strokeStyle = '#b23c1e'; ng.lineWidth = 6;
  ng.beginPath(); ng.ellipse(192, 400, 150, 52, -0.04, 0, 7); ng.stroke();
  const ntex = new THREE.CanvasTexture(nc); ntex.colorSpace = THREE.SRGBColorSpace;
  const notebook = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.035, 0.84),
    [mat('#2e5aa8'), mat('#2e5aa8'), new THREE.MeshBasicMaterial({ map: ntex }),
     mat('#2e5aa8'), mat('#2e5aa8'), mat('#2e5aa8')]);
  notebook.position.set(TABLE.x, TABLE.topY + 0.03, TABLE.z);
  notebook.rotation.y = -Math.PI / 2 + 0.18; notebook.castShadow = true; scene.add(notebook);
  EP.notebook = notebook;
  // ---- prop aksi besar (revisi koreksi bos: aksi harus terbaca) ----
  // aliran teh + uap untuk shot menyeduh
  const stream = cyl(0.03, 0.04, 0.5, new THREE.MeshBasicMaterial({ color: '#f0b45e', transparent: true, opacity: 0.95 }), -7.68, 1.05, -8.85, scene, 8);
  stream.castShadow = false; stream.visible = false; EP.teaStream = stream;
  EP.steam = [];
  for (let i = 0; i < 3; i++) {
    const st = fogPuff('#ffffff', 0.34, 0.5, 0.0); st.position.set(-7.8, 1.05, -8.8); scene.add(st); EP.steam.push(st);
  }
  // cincin bunyi radio menyala
  EP.rings = [];
  for (let i = 0; i < 2; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.02, 8, 32),
      new THREE.MeshBasicMaterial({ color: '#ffcf8a', transparent: true, opacity: 0 }));
    ring.position.set(-7.42, 1.34, -7.72); ring.rotation.y = Math.PI / 2; scene.add(ring); EP.rings.push(ring);
  }
  // pensil di tangan Kang Galih saat mencatat (bergerak di atas buku)
  const pen = cyl(0.028, 0.028, 0.42, mat('#f2c21b'), TABLE.x, TABLE.topY + 0.22, TABLE.z, scene, 8);
  pen.rotation.z = 0.7; pen.visible = false; EP.pencilEp = pen;
  // dua gelas mime di meja warung (Bu Sari menirukan meletakkan)
  EP.warungGlasses = [];
  for (const gz of [-8.35, -7.75]) {
    const wg = makeTeaGlass(TABLE.x + 0.15, TABLE.topY + 0.02, gz);
    wg.scale.setScalar(1.05); wg.visible = false; EP.warungGlasses.push(wg);
  }
  // Zzz tidur pos ronda
  const zc = document.createElement('canvas'); zc.width = zc.height = 256;
  const zg = zc.getContext('2d'); zg.font = '900 150px Arial'; zg.textAlign = 'center'; zg.textBaseline = 'middle';
  zg.lineWidth = 18; zg.strokeStyle = 'rgba(15,18,26,.9)'; zg.strokeText('Z', 128, 128);
  zg.fillStyle = '#cfe4ff'; zg.fillText('Z', 128, 128);
  const ztex = new THREE.CanvasTexture(zc); ztex.colorSpace = THREE.SRGBColorSpace;
  EP.zzz = new THREE.Sprite(new THREE.SpriteMaterial({ map: ztex, transparent: true, opacity: 0.95, depthWrite: false }));
  EP.zzz.scale.set(0.55, 0.55, 1); EP.zzz.visible = false; scene.add(EP.zzz);
  // bagian radio asli di teras Hendra (untuk diangkat/diletakkan kembali):
  // kumpulkan mesh rumah yang pusat dunianya dekat radio, simpan posisi lokal awal
  scene.updateMatrixWorld(true);
  EP.radioParts = [];
  const radioC = new THREE.Vector3(-7.91, 1.18, -7.48);
  scene.traverse((m) => {
    if (!m.isMesh || m === EP.dial || m === EP.battery || m === EP.chalkMark) return;
    if (EP.glasses.includes(m) || EP.warungGlasses.includes(m) || EP.rings.includes(m)) return;
    const c = new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3());
    if (c.distanceTo(radioC) < 0.9 && c.y > 0.85 && c.y < 1.75 && c.z > -8.1) EP.radioParts.push({ m, p0: m.position.clone() });
  });
    EP.dialBase = EP.dial.position.clone(); EP.glowBase = EP.dialGlow.position.clone();
  EP.glassBase = EP.glasses.map((g) => g.position.clone());
  // ---- AUDIT 16 DES: radio bukti dibuat ulang besar/detail ----
  // Radio set lama terlalu kecil, dial kosong, antena menembus kepala,
  // dan saat diangkat dial terpisah dari badan. Sembunyikan bagian lama,
  // pakai satu grup radio utuh yang bergerak sebagai satu benda.
  for (const part of EP.radioParts) part.m.visible = false;
  const radioBig = new THREE.Group();
  radioBig.position.set(-7.82, 0.82, -7.48); scene.add(radioBig);
  box(0.46, 0.74, 1.22, mat('#8a5a33'), 0, 0.37, 0, radioBig);
  box(0.05, 0.62, 1.08, mat('#a06a3a'), 0.24, 0.37, 0, radioBig);
  const spk = cyl(0.24, 0.24, 0.06, mat('#3a2c1c'), 0.28, 0.38, -0.33, radioBig, 22);
  spk.rotation.z = Math.PI / 2;
  const spkRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.028, 8, 28), mat('#d9a441'));
  spkRing.position.set(0.32, 0.38, -0.33); spkRing.rotation.y = Math.PI / 2; radioBig.add(spkRing);
  box(0.04, 0.2, 0.52, mat('#5a4632'), 0.27, 0.56, 0.3, radioBig); // jendela dial
  EP.dial.scale.set(1.35, 1.15, 1);
  EP.dial.position.set(-7.47, 1.38, -7.18);
  EP.dialBase.copy(EP.dial.position);
  EP.dialGlow.scale.set(0.85, 0.85, 1);
  EP.dialGlow.position.set(-7.4, 1.36, -7.2);
  EP.glowBase.copy(EP.dialGlow.position);
  for (const kz of [0.14, 0.44]) {
    const knob = cyl(0.085, 0.085, 0.09, mat('#d9a441'), 0.3, 0.18, kz, radioBig, 16);
    knob.rotation.z = Math.PI / 2;
    box(0.03, 0.1, 0.025, mat('#3a2c1c'), 0.36, 0.22, kz, radioBig);
  }
  box(0.05, 0.3, 0.34, mat('#241a12'), 0.26, 0.2, -0.34, radioBig); // slot baterai terbuka
  const ant2 = cyl(0.018, 0.018, 1.35, mat('#c9cdd2'), -0.08, 1.28, -0.52, radioBig, 6);
  ant2.rotation.x = 0.62; ant2.rotation.z = 0.18; // antena condong utara, menjauhi kepala tokoh
  sph(0.045, mat('#c9cdd2'), -0.2, 1.82, -0.9, radioBig, 8);
  box(0.3, 0.07, 0.8, mat('#5d4326'), 0, 0.79, 0, radioBig); // pegangan atas
  EP.radioBig = radioBig; EP.radioBigBase = radioBig.position.clone();
  // baterai besar berlabel, terbaca di insert; tanda kapur = silang putih di tombol
  EP.battery.scale.set(1.18, 1.12, 1.18);
  const batBand = cyl(0.098, 0.098, 0.15, mat('#f2c21b'), 0, 0, 0, scene, 12);
  batBand.visible = false; EP.batBand = batBand;
  const chalkStick = cyl(0.035, 0.04, 0.34, mat('#ffffff'), -7.4, 1.1, -7.04, scene, 10);
  chalkStick.rotation.z = 1.15; chalkStick.visible = false; EP.chalkStick = chalkStick;
  // gumpalan hijau tak dikenal di koridor jalan/bahu dibuang (audit)
  scene.updateMatrixWorld(true);
  scene.traverse((m) => {
    if (!m.isMesh) return;
    const bb = new THREE.Box3().setFromObject(m);
    const c = bb.getCenter(new THREE.Vector3()), sz = bb.getSize(new THREE.Vector3());
    if (c.x > -6.1 && c.x < -0.1 && c.y < 0.75 && c.z > -16 && c.z < 4 && sz.x < 1.3 && sz.z < 1.3
        && m.material && m.material.color && m.material.color.g > m.material.color.r + 0.08) m.visible = false;
  });
  const chalkX = new THREE.Group(); chalkX.position.set(-7.5, 1.0, -7.04); scene.add(chalkX);
  for (const rz of [0.7, -0.7]) {
    const bar = box(0.03, 0.16, 0.04, mat('#ffffff'), 0, 0, 0, chalkX);
    bar.rotation.x = rz; bar.castShadow = false;
  }
  EP.chalkMark.visible = false; EP.chalkX = chalkX;
  // gelas/teko/buku diperbesar agar aksi terbaca di HP
  EP.glasses.forEach((g) => { g.scale.setScalar(0.95); });
  EP.glassBase = EP.glasses.map((g) => g.position.clone());
  EP.teapot.scale.setScalar(1.12);
  EP.notebook.scale.setScalar(1.28);
  // semak pot teras Hendra yang menutupi tokoh (audit shot 14-18) disingkirkan
  scene.updateMatrixWorld(true);
  scene.traverse((m) => {
    if (!m.isMesh) return;
    const c = new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3());
    if (c.x > -8.2 && c.x < -6.2 && c.z < -9.7 && c.y < 1.5) m.visible = false;
    if (c.x > -7.0 && c.x < -6.2 && c.z > -6.4 && c.z < -3.4 && c.y < 1.1) m.visible = false;
    // antena/bagian radio lama yang lolos koleksi radioParts
    if (c.x > -8.6 && c.x < -7.2 && c.z > -8.3 && c.z < -6.6 && c.y > 1.55 && c.y < 2.6) m.visible = false;
  });
}
// koleksi reframing 17 Des: segmen pagar depan teras, penghalang pos ronda, gumpalan warna jalan
const RF_FENCE = [], RF_POS = [], RF_CLUMP = [];
scene.updateMatrixWorld(true);
scene.traverse((m) => {
  if (!m.isMesh) return;
  const bb = new THREE.Box3().setFromObject(m);
  const c = bb.getCenter(new THREE.Vector3()), sz = bb.getSize(new THREE.Vector3());
  if (c.x > -6.45 && c.x < -5.85 && c.y < 1.45 && c.z > -13.5 && c.z < -2.5) RF_FENCE.push(m);
  if (c.x > 0.5 && c.x < 2.3 && c.y > 0.42 && c.z > -22.2 && c.z < -16.8) RF_POS.push(m);
  if (c.x > -7.0 && c.x < 1.0 && c.y < 0.42 && c.z > -15 && c.z < 2 && sz.x < 0.55 && sz.y < 0.5 && sz.z < 0.55) RF_CLUMP.push(m);
});
const sitPose = { bob: 165, legSpread: 88, armL: [-34, 148], elbowL: -24, armR: [34, 148], elbowR: 24 };
const EP_STILLS = [
  { // 1 wide kosong teras radio dari jalan
    cam: [-4.9, 2.0, -5.0], look: [-7.9, 1.3, -7.6], fov: 46,
    sub: [['Sudah tujuh malam,'], ['radio Pak Hendra', '#ffd21f'], ['menyala sendiri.']],
    draw() {},
  },
  { // 2 insert radio + jam 21.17
    cam: [-4.4, 2.55, -3.2], look: [-8.55, 1.95, -7.0], fov: 52,
    sub: [['Selalu tepat jam'], ['21.17.', '#ffd21f']],
    draw() {},
  },
  { // 3 close-up Pak Hendra pura-pura berani
    cam: [-2.6, 3.1, -7.3], look: [-7.7, 1.45, -7.3], fov: 50,
    sub: [['Pak Hendra bilang'], ['dia tidak takut.']],
    draw() { placeStill(EXTRA.hendra, 'hendra', -7.55, -7.05, { expr: 'annoyed', turn: -0.5, gazeX: -0.6, gazeY: 0.3,
      armL: [-58, 150], elbowL: -62, armR: [58, 150], elbowR: 62, lightWarm: 0.9 }); },
  },
  { // 4 wide pos ronda: Pak Hendra tidur di bale
    cam: [-1.35, 2.12, -19.6], look: [4.1, 1.48, -20.18], fov: 56,
    sub: [['Tapi semalam, dia tidur'], ['di pos ronda.', '#ffd21f']],
    draw() { placeStill(EXTRA.hendra, 'hendra', 2.95, -20.35, { y: 0.28, expr: 'worried', blink: 0.95,
      headTilt: 0.42, lean: 0.1, ...sitPose, armL: [-70, 110], elbowL: -48, armR: [70, 110], elbowR: 48, lightWarm: 0.95 }); },
  },
  { // 5 three-shot master meja warung
    cam: [-7.0, 3.3, -8.7], look: [1.1, 1.45, -8.7], fov: 56,
    sub: [['"Tujuh malam, Kang.'], ['Lagu yang sama."', '#ffd21f']],
    draw() {
      placeStill(sari, 'sari', 1.15, -8.85, { expr: 'worried', turn: 0.7, gazeX: 0.7, gazeY: 0.2, lightWarm: 0.95,
        armR: [92, 96], elbowR: 26 });
      placeStill(galih, 'galih', 2.05, -7.0, { expr: 'worried', gazeX: 0.7, gazeY: 0.5, headTilt: 0.08,
        armR: [104, 140], elbowR: 12, lightWarm: 0.85 });
      placeStill(EXTRA.hendra, 'hendra', 0.55, -9.65, { expr: 'annoyed', gazeX: 0.7,
        armL: [-58, 150], elbowL: -62, armR: [58, 150], elbowR: 62, lightWarm: 0.8 });
    },
  },
  { // 6 Pak Hendra menyeberang pulang
    cam: [-7.0, 3.3, -8.7], look: [1.1, 1.45, -8.7], fov: 56,
    sub: [['"Besok radio itu'], ['saya buang,"', '#ffd21f'], ['kata Pak Hendra.']],
    draw() {
      placeStill(EXTRA.hendra, 'hendra', -3.4, -6.9, { expr: 'annoyed', pose: 'walk', gazeX: -0.5, lightWarm: 0.75 });
      placeStill(sari, 'sari', 2.2, -8.95, { expr: 'worried', gazeX: -0.7, lightWarm: 0.9 });
      placeStill(galih, 'galih', 1.5, -6.9, { expr: 'surprised', gazeX: -0.7, lightWarm: 0.8 });
    },
  },
  { // 7 insert buku catatan 21.17
    cam: [-2.05, 2.65, -6.3], look: [1.25, 1.12, -8.3], fov: 50,
    sub: [['Saya catat jamnya'], ['di buku saya:'], ['21.17.', '#ffd21f']],
    draw() { placeStill(galih, 'galih', 0.85, -7.35, { expr: 'worried', turn: -0.7, gazeX: -0.8, gazeY: 0.9, headTilt: 0.12,
      armR: [108, 148], elbowR: 10, lightWarm: 0.85 }); },
  },
  { // 8 Kang Galih menyeberang ke rumah Pak Hendra
    cam: [0.75, 1.85, -2.1], look: [-5.7, 1.35, -6.95], fov: 56,
    sub: [['Malam berikutnya, saya'], ['menyeberang', '#ffd21f'], ['ke rumah Pak Hendra.']],
    draw() {
      placeStill(galih, 'galih', -3.3, -5.3, { expr: 'worried', pose: 'walk', gazeX: -0.6, lightWarm: 0.7 });
      placeStill(EXTRA.hendra, 'hendra', -7.7, -6.35, { expr: 'annoyed', gazeX: 0.7, lightWarm: 0.85,
        armL: [-58, 150], elbowL: -62, armR: [58, 150], elbowR: 62 });
    },
  },
  { // 9 two-shot teras: cabut baterai, tandai kapur
    cam: [-0.95, 2.05, -7.7], look: [-7.8, 1.55, -7.5], fov: 58,
    sub: [['Saya cabut baterainya,'], ['lalu saya tandai tombolnya'], ['dengan kapur.', '#ffd21f']],
    draw() {
      placeStill(galih, 'galih', -7.3, -6.7, { expr: 'worried', gazeX: 0.8, gazeY: 0.8, headTilt: 0.1, lean: 0.06,
        armL: [-96, 132], elbowL: -16, armR: [96, 132], elbowR: 16, lightWarm: 0.9 });
      placeStill(EXTRA.hendra, 'hendra', -7.75, -8.6, { expr: 'annoyed', gazeX: 0.6, gazeY: 0.6, lightWarm: 0.9,
        armL: [-58, 150], elbowL: -62, armR: [58, 150], elbowR: 62 });
    },
  },
  { // 10 insert radio menyala lagi tanpa baterai
    cam: [-4.0, 2.45, -6.8], look: [-7.82, 1.6, -7.5], fov: 46,
    sub: [['Jam'], ['21.17,', '#ffd21f'], ['radio itu menyala lagi.']],
    draw() {},
  },
  { // 11 reaksi: Kang Galih melompat, Pak Hendra diam
    cam: [-0.95, 2.05, -7.7], look: [-7.8, 1.55, -7.5], fov: 58,
    sub: [['Saya yang melompat kaget,'], ['Pak Hendra diam saja.']],
    draw() {
      placeStill(galih, 'galih', -7.05, -6.85, { y: 0.38, expr: 'surprised', gazeX: 0.7, gazeY: 0.5,
        armL: [-120, -70], elbowL: -20, armR: [120, -70], elbowR: 20,
        stepL: [-46, -60], stepR: [46, -30], lightWarm: 0.9 });
      placeStill(EXTRA.hendra, 'hendra', -7.75, -8.85, { expr: 'worried', turn: -0.65, gazeX: -0.65, gazeY: 0.55,
        headTilt: -0.05, lightWarm: 0.9 });
    },
  },
  { // 12 two-shot warung: Bu Sari cerita dua gelas teh
    cam: [-3.05, 2.3, -8.2], look: [1.6, 1.42, -8.3], fov: 50,
    sub: [['Di depannya selalu ada'], ['dua gelas teh.', '#ffd21f']],
    draw() {
      placeStill(sari, 'sari', 1.78, -8.92, { expr: 'worried', gazeX: -0.5, gazeY: 0.45, headTilt: -0.06,
        armL: [-92, 120], elbowL: -22, lightWarm: 0.95 });
      placeStill(galih, 'galih', 1.42, -7.68, { expr: 'worried', gazeX: 0.75, gazeY: 0.3, headTilt: 0.1,
        armR: [104, 140], elbowR: 12, lightWarm: 0.85 });
    },
  },
  { // 13 insert dua gelas teh
    cam: [-5.65, 1.8, -8.7], look: [-7.68, 0.95, -9.1], fov: 42,
    sub: [['Satu gelas'], ['tidak pernah diminum.', '#ffd21f']],
    draw() {},
  },
  { // 14 wide teras: Kang Galih datang, Pak Hendra duduk sendiri
    cam: [-2.05, 2.05, -8.9], look: [-7.7, 1.5, -8.95], fov: 56,
    sub: [['Malam itu, saya'], ['berani bertanya.', '#ffd21f']],
    draw() {
      placeStill(EXTRA.hendra, 'hendra', -7.72, -9.7, { expr: 'worried', gazeX: 0.5, gazeY: 0.6,
        headTilt: -0.06, ...sitPose, lightWarm: 0.9 });
      placeStill(galih, 'galih', -6.0, -6.15, { expr: 'worried', pose: 'walk', gazeX: -0.6, lightWarm: 0.75 });
    },
  },
  { // 15 close-up pengakuan Pak Hendra (push-in di video)
    cam: [-3.0, 2.95, -9.55], look: [-7.75, 1.5, -9.7], fov: 46,
    sub: [['"Dulu, jam'], ['21.17,', '#ffd21f'], ['istri saya menelepon dari perantauan."']],
    draw() { placeStill(EXTRA.hendra, 'hendra', -7.72, -9.7, { expr: 'worried', gazeX: 0.65, gazeY: 0.45,
      headTilt: -0.08, ...sitPose, lightWarm: 1.0 }); },
  },
  { // 16 two-shot diam berdua menatap radio
    cam: [-1.22, 2.0, -8.52], look: [-7.7, 1.62, -8.52], fov: 56,
    sub: [['"Lagu itu yang selalu'], ['dia nyanyikan."', '#ffd21f']],
    draw() {
      placeStill(EXTRA.hendra, 'hendra', -7.72, -9.7, { expr: 'worried', gazeX: 0.6, gazeY: 0.5,
        headTilt: -0.06, ...sitPose, lightWarm: 0.95 });
      placeStill(galih, 'galih', -7.68, -8.55, { expr: 'worried', gazeX: 0.6, gazeY: 0.5,
        headTilt: 0.06, ...sitPose, lightWarm: 0.9 });
    },
  },
  { // 17 Pak Hendra menuang dua gelas teh, Kang Galih duduk
    cam: [-1.45, 2.05, -9.0], look: [-7.6, 1.52, -9.05], fov: 60,
    sub: [['Malam berikutnya, dia'], ['menyeduh dua gelas teh', '#ffd21f'], ['lagi.']],
    draw() {
      placeStill(EXTRA.hendra, 'hendra', -7.9, -8.5, { expr: 'worried', gazeX: 0.6, gazeY: 0.75, lean: 0.07,
        armL: [-88, 128], elbowL: -18, armR: [88, 128], elbowR: 18, lightWarm: 0.95 });
      placeStill(galih, 'galih', -7.68, -9.9, { expr: 'smile', gazeX: 0.55, gazeY: 0.55,
        headTilt: 0.05, ...sitPose, lightWarm: 0.9 });
    },
  },
  { // 18 wide loop = komposisi shot 1, dua orang duduk mendengarkan
    cam: [-1.22, 2.0, -8.52], look: [-7.7, 1.62, -8.52], fov: 56,
    sub: [['Itu jam Pak Hendra'], ['ditunggu seseorang.', '#ffd21f']],
    draw() {
      placeStill(EXTRA.hendra, 'hendra', -7.72, -10.35, { expr: 'smile', gazeX: 0.55, gazeY: 0.5,
        headTilt: -0.04, ...sitPose, lightWarm: 0.95 });
      placeStill(galih, 'galih', -7.68, -8.15, { expr: 'smile', gazeX: 0.55, gazeY: 0.5,
        headTilt: 0.04, ...sitPose, lightWarm: 0.9 });
    },
  },
];
function renderEpStill(i) {
  const shot = EP_STILLS[Math.min(i, EP_STILLS.length - 1)];
  og.clearRect(0, 0, W, H);
  camera.position.set(...shot.cam);
  camera.lookAt(...shot.look);
  if (camera.fov !== shot.fov) { camera.fov = shot.fov; camera.updateProjectionMatrix(); }
  for (const cl of CLOTHESLINES) cl.userData.update(45);
  book.visible = false; pencil.visible = false;
  EP.notebook.visible = (i === 4 || i === 6);
  EP.battery.visible = (i >= 8);
  for (const m of [galih, sari, ...Object.values(EXTRA)]) {
    m.visible = false; m.userData.shadow.visible = false;
  }
  shot.draw();
  sky.position.copy(camera.position);
  renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, camera);
  og.imageSmoothingEnabled = true; og.imageSmoothingQuality = 'high';
  og.drawImage(glCanvas, 0, 0, W, H);
  og.drawImage(GRADE, 0, 0);
  subtitle(shot.sub);
  return true;
}


// ================= EPISODE 1 ANIMASI PENUH (sinkron VO) =================
// EP_TIMING.sentences: [{s,e,shot,sub}] waktu detik di video final
// (VO mulai di EP_TIMING.voStart). Shot mengikuti EP_STILLS yang disetujui,
// ditambah gerakan aksi narasi per shot. Fungsi murni nomor frame.
function moveChar(mesh, dx, dz, dy = 0) {
  mesh.position.x += dx; mesh.position.z += dz; mesh.position.y += dy;
  mesh.userData.shadow.position.x += dx; mesh.userData.shadow.position.z += dz;
}
function renderEpFrame(f) {
  const t = f / FPS;
  const S = EP_TIMING.sentences;
  let si = S.findIndex((x) => t >= x.s && t < x.e);
  if (si < 0) si = t < S[0].s ? 0 : S.length - 1;
  const sent = S[si];
  const idx = sent.shot;
  const shotSents = S.filter((x) => x.shot === idx);
  const shotStart = shotSents[0].s, shotEnd = shotSents[shotSents.length - 1].e;
  const lt = t - shotStart, dur = Math.max(0.1, shotEnd - shotStart), k = clamp01(lt / dur);
  const sentK = clamp01((t - sent.s) / Math.max(0.1, sent.e - sent.s));
  window.__epT = t;
  EP_LIP_T = t;
  const shot = EP_STILLS[idx];
  og.clearRect(0, 0, W, H);
  // reframing 17 Des (disetujui bos): jam di atas radio + pagar teras keluar
  // frame untuk shot teras sesudah hook; hook idx 0-2 tidak diubah sama sekali.
  for (const m of [galih, sari, ...Object.values(EXTRA)]) m.scale.setScalar(1);
  if (idx >= 8) { EP.clock.position.set(-9.42, 2.72, -7.3); } else { EP.clock.position.copy(EP.clockBase); }
  EP.clockRim.position.copy(EP.clock.position);
  for (const m of RF_FENCE) m.visible = idx < 8;
  for (const m of RF_POS) m.visible = idx !== 3;
  if (idx >= 3) for (const m of RF_CLUMP) m.visible = false;
  // kamera diam; push-in sangat lambat hanya shot 15 (idx 14) pengakuan
  const push = idx === 14 ? 1 - 0.13 * ease(k) : 1;
  camera.position.set(
    shot.look[0] + (shot.cam[0] - shot.look[0]) * push,
    shot.look[1] + (shot.cam[1] - shot.look[1]) * push,
    shot.look[2] + (shot.cam[2] - shot.look[2]) * push);
  camera.lookAt(...shot.look);
  if (camera.fov !== shot.fov) { camera.fov = shot.fov; camera.updateProjectionMatrix(); }
  for (const cl of CLOTHESLINES) cl.userData.update(f);
  book.visible = false; pencil.visible = false;
  EP.notebook.visible = (idx === 4 || idx === 6);
  // baterai: belum tercabut sebelum shot 9; muncul saat dicabut; sesudahnya di meja
  // baterai 3D arang+kuning hanya di insert shot 10-11; di tangan Galih digambar (holdL)
  EP.battery.visible = idx === 9 || idx === 10;
  EP.batBand.visible = EP.battery.visible;
  EP.chalkStick.visible = false; // kapur digambar di tangan (holdR)
  EP.chalkX.visible = idx > 8; EP.chalkX.scale.setScalar(1.45);
  EP.chalkX.position.set(-7.44, 1.0, -7.34);
  EP.battery.scale.set(0.82, 0.8, 0.82); EP.batBand.scale.set(0.8, 0.8, 0.8);
  EP.battery.position.set(-7.7, 1.02, -8.25); EP.battery.rotation.set(0, 0, 0);
  EP.batBand.position.copy(EP.battery.position); EP.batBand.rotation.set(0, 0, 0);
  // dial radio: menyala, mati sesudah baterai dicabut (shot 9 kalimat 2 -> shot 10 awal), menyala lagi
  let dialOn = 1;
  if (idx === 8 && si === 11 && sentK > 0.3) dialOn = 0;
  if (idx === 9 && sentK < 0.45) dialOn = 0;
  if ((idx === 0 && t < 0.35) || (idx === 9 && sentK >= 0.45 && sentK < 0.6) || (idx === 17 && si === 27 && sentK < 0.3))
    dialOn = (Math.sin(t * 47) > -0.2) ? 1 : 0.15; // flicker menyala
  const pulse = 0.9 + Math.sin(t * 2.4) * 0.1;
  EP.dial.material.color.set(dialOn > 0.5 ? '#ffd9a0' : '#6a563e');
  EP.dialGlow.material.opacity = 0.5 * dialOn * pulse;
  EP.teapot.rotation.z = 0; EP.teapot.visible = !(idx === 8 || idx === 15 || idx === 17); EP.teapot.position.set(-7.88, 0.82, -8.3); EP.teapot.scale.setScalar(1.12);
  for (const m of [galih, sari, ...Object.values(EXTRA)]) {
    m.visible = false; m.userData.shadow.visible = false;
  }
  shot.draw();
  // ---- AKSI BESAR per kalimat (revisi koreksi bos 16 Des malam) ----
  // Aturan: tiap verba narasi diperankan gerakan besar terbaca di HP tepat
  // saat katanya diucapkan: start -> peak -> settle. Bukan geser kecil.
  const br = Math.sin(t * 2.0) * 5;                    // napas
  const nod = Math.sin(t * 3.4) * 0.09;                // angguk
  const shake = Math.sin(t * 7.5) * 0.13;              // geleng
  const seg = (a, b) => ease(clamp01((sentK - a) / (b - a)));   // fase dalam kalimat
  const pulseSeg = (a, b) => Math.sin(seg(a, b) * Math.PI);
  const bigWalk = (mesh, who, x, z, extra = {}) => {
    const ph = t * 10.5, s1 = Math.sin(ph), c1 = Math.cos(ph);
    placeStill(mesh, who, x, z, { pose: 'idle', bob: Math.abs(c1) * -16 + 8,
      stepL: [s1 * 86, -Math.max(0, c1) * 62], stepR: [-s1 * 86, -Math.max(0, -c1) * 62],
      armL: [-52 + s1 * 88, 188 - Math.abs(s1) * 30], elbowL: -26,
      armR: [52 - s1 * 88, 188 - Math.abs(s1) * 30], elbowR: 26,
      lean: 0.07, legSpread: 60, ...extra });
  };
  const akimbo = { armL: [-96, 128], elbowL: -88, armR: [96, 128], elbowR: 88 };
  // reset prop aksi tiap frame
  EP.teaStream.visible = false; EP.pencilEp.visible = false; EP.zzz.visible = false;
  for (const wg of EP.warungGlasses) wg.visible = false;
  for (const st of EP.steam) st.material.opacity = 0;
  EP.glasses.forEach((g, i) => { g.visible = idx !== 8; g.position.copy(EP.glassBase[i]); g.scale.setScalar(0.95); });
  if (idx === 15 || idx === 17) { EP.glasses[0].position.set(-7.42, 0.82, -8.35); EP.glasses[1].position.set(-7.5, 0.82, -9.3); }
  if (idx === 16) { EP.glasses[0].position.set(-7.08, 0.82, -9.66); EP.glasses[0].scale.setScalar(1.35);
    EP.glasses[1].position.set(-7.15, 0.82, -10.68); EP.glasses[1].scale.setScalar(1.15); }
  if (idx === 6) { EP.notebook.position.set(1.38, TABLE.topY + 0.04, -8.15); EP.notebook.scale.setScalar(1.38); }
  else { EP.notebook.position.set(TABLE.x, TABLE.topY + 0.03, TABLE.z); EP.notebook.scale.setScalar(1.28); }
  const setRadioLift = (dx, dy) => { // radio utuh satu grup, dial/kapur ikut
    EP.radioBig.position.set(EP.radioBigBase.x + dx, EP.radioBigBase.y + dy, EP.radioBigBase.z);
    EP.dial.position.set(EP.dialBase.x + dx, EP.dialBase.y + dy, EP.dialBase.z);
    EP.dialGlow.position.set(EP.glowBase.x + dx, EP.glowBase.y + dy, EP.glowBase.z);
    EP.chalkX.position.set(-7.44 + dx, 1.0 + dy, -7.34);
  };
  setRadioLift(0, 0);
  // cincin bunyi + getar radio saat menyala sendiri
  const ringOn = dialOn > 0.5 && (idx === 0 || idx === 1 || idx === 9 || idx === 17);
  EP.rings.forEach((ring, i) => {
    const rp = ((t * 0.9 + i * 0.5) % 1);
    ring.visible = ringOn;
    ring.scale.setScalar(0.55 + rp * 1.25);
    ring.material.opacity = ringOn ? 0.34 * (1 - rp) : 0;
  });
  if (idx === 0 && t > 0.35) setRadioLift(Math.sin(t * 40) * 0.012, Math.abs(Math.sin(t * 40)) * 0.012);

  if (idx === 2) { // "bilang dia tidak takut": dada dibusungkan, geleng, berkacak, hentak kaki
    const puff = pulseSeg(0.05, 0.75);
    placeStill(EXTRA.hendra, 'hendra', -7.55, -7.05, { expr: 'annoyed', turn: -0.5, gazeX: -0.6, gazeY: 0.2,
      bob: br - puff * 10, lean: -0.06 - puff * 0.05, headTilt: shake,
      stepR: [26, -Math.abs(Math.sin(t * 6)) * 34], legSpread: 84,
      armL: [-118, 118], elbowL: -96, armR: [118, 118], elbowR: 96, lightWarm: 0.9 });
  } else if (idx === 3) { // tidur DUDUK bersandar di pos ronda (still disetujui), Zzz naik, napas dalam
    placeStill(EXTRA.hendra, 'hendra', 3.62, -20.05, { y: 0.34, expr: 'worried', blink: 1,
      bob: 132 + Math.sin(t * 1.6) * 5, headTilt: 0.3, lean: 0.13, legSpread: 82,
      stepL: [-46, 4], stepR: [46, 4],
      armL: [-52, 168], elbowL: -30, armR: [52, 168], elbowR: 30, lightWarm: 0.95 });
    const zp = (t * 0.45) % 1;
    EP.zzz.visible = true;
    EP.zzz.position.set(3.1 + zp * 0.25, 2.62 + zp * 0.55, -19.5);
    EP.zzz.scale.setScalar(0.62 + zp * 0.3);
    EP.zzz.material.opacity = 0.95 * (1 - zp * 0.6);
  } else if (idx === 4) { // three-shot warung: larangan disentuh / Bu Sari cerita / tujuh malam
    if (si === 4) { // Hendra: telapak "STOP, jangan sentuh" + geleng keras
      placeStill(EXTRA.hendra, 'hendra', 0.35, -10.2, { expr: 'annoyed', turn: 0.7, gazeX: 0.8, bob: br,
        headTilt: shake, lean: 0.08, armL: [-150, 6], elbowL: -14, armR: [96, 128], elbowR: 88, lightWarm: 0.8 });
      placeStill(galih, 'galih', 0.55, -7.15, { expr: 'surprised', turn: -0.7, gazeX: -0.7, gazeY: 0.4, bob: br,
        lean: -0.07, armL: [-96, -30], elbowL: -30, armR: [96, -30], elbowR: 30, lightWarm: 0.85 });
    } else if (si === 5) { // Bu Sari menunjuk ke barat (rumah Hendra) + condong berbisik; Galih pasang telinga
      const pt = pulseSeg(0.1, 0.9);
      placeStill(sari, 'sari', 1.15, -8.85, { expr: 'worried', turn: 0.85, gazeX: 0.85, gazeY: 0.15, bob: br,
        lean: 0.05 + pt * 0.03, headTilt: 0.07,
        armL: [-168, -6 - pt * 26], elbowL: -6, armR: [70, 150], elbowR: 40, lightWarm: 0.95 });
      placeStill(galih, 'galih', 0.85, -7.35, { expr: 'worried', turn: -0.85, gazeX: -0.85, gazeY: 0.3, bob: br,
        lean: -0.07, headTilt: -0.09, armR: [128, -64], elbowR: 66, armL: [-52, 190], elbowL: -20, lightWarm: 0.85 });
    } else { // "Tujuh malam, Kang. Lagu yang sama": Bu Sari menghitung jari, Galih mengangguk mencatat di kepala
      const cnt = Math.sin(t * 5.2);
      placeStill(sari, 'sari', 1.15, -8.85, { expr: 'worried', turn: 0.7, gazeX: 0.7, gazeY: 0.25, bob: br,
        lean: 0.08, headTilt: nod, armL: [-132, 44 + cnt * 30], elbowL: -34,
        armR: [132, 44 - cnt * 30], elbowR: 34, lightWarm: 0.95 });
      placeStill(galih, 'galih', 0.85, -7.35, { expr: 'worried', turn: -0.7, gazeX: -0.8, gazeY: 0.45, bob: br,
        headTilt: 0.1 + nod * 1.4, armR: [108, 128 + cnt * 16], elbowR: 16, lightWarm: 0.85 });
      placeStill(EXTRA.hendra, 'hendra', 0.35, -10.2, { expr: 'annoyed', turn: 0.7, gazeX: 0.7, bob: br,
        headTilt: shake * 0.6, stepR: [22, -Math.abs(Math.sin(t * 5)) * 26], ...akimbo, lightWarm: 0.8 });
    }
  } else if (idx === 5) { // "Besok radio itu saya buang": angkat-seolah + ayun buang, urung, lalu jalan pulang menghentak
    if (sentK < 0.42) { // menunjuk ke barat ke arah radionya, bukan mime angkat benda kosong
      const pt = pulseSeg(0.02, 0.42);
      placeStill(EXTRA.hendra, 'hendra', 0.35, -10.2, { expr: 'annoyed', turn: -0.75, gazeX: -0.8, bob: br,
        lean: -0.08, headTilt: shake,
        armL: [-150 - pt * 24, -18], elbowL: -8, armR: [96, 128], elbowR: 88, lightWarm: 0.8 });
    } else { // pulang: seberang jalan -> gerbang rumahnya -> halaman
      const wk = ease(clamp01((sentK - 0.42) / 0.55));
      const hp = [[0.35, -10.2], [-3.0, -9.2], [-5.9, -4.74], [-7.3, -5.5]];
      const hf = wk * 3, hi = Math.min(2, Math.floor(hf)), hk = hf - hi;
      bigWalk(EXTRA.hendra, 'hendra', lerp(hp[hi][0], hp[hi + 1][0], hk), lerp(hp[hi][1], hp[hi + 1][1], hk),
        { expr: 'annoyed', turn: -0.5, gazeX: -0.6, lightWarm: 0.75 });
    }
    placeStill(sari, 'sari', 1.15, -8.85, { expr: 'surprised', turn: -0.7, gazeX: -0.8, bob: br,
      armL: [-110, 30], elbowL: -40, armR: [110, 30], elbowR: 40, lightWarm: 0.9 });
    placeStill(galih, 'galih', 0.85, -7.35, { expr: 'surprised', turn: -0.8, gazeX: -0.8, bob: br,
      lean: -0.06, armL: [-100, -16], elbowL: -26, armR: [100, -16], elbowR: 26, lightWarm: 0.8 });
  } else if (idx === 6) { // mencatat: tangan menulis BESAR di buku, kepala tunduk-dongak, pensil bergerak
    const wr = Math.sin(t * 8.5), look = pulseSeg(0.62, 0.98);
    placeStill(galih, 'galih', 1.45, -8.55, { expr: 'worried', turn: 0.55, gazeX: 0.75, gazeY: 0.92 - look * 0.65,
      bob: br, lean: 0.15 - look * 0.08, headTilt: 0.16 - look * 0.2 + wr * 0.015,
      armL: [-58, 198], elbowL: -20,
      armR: [20 + wr * 9, 170 + Math.cos(t * 8.5) * 7], elbowR: 14, holdR: 'pen', lightWarm: 0.9 });
    EP.pencilEp.visible = false; // pulpen menempel tangan (char4 holdR), tidak melayang
  } else if (idx === 7) { // menyeberang jalan: langkah BESAR bergantian, lengan berayun, sampai gerbang
    const wk = ease(clamp01(lt / (dur * 0.96)));
    // jalur: jalan -> gerbang z=-4,74 -> dalam halaman -> teras (tidak tembus pagar)
    const path = [[0.9, -4.2], [-3.0, -4.55], [-5.9, -4.74], [-7.25, -5.45], [-7.15, -6.85]];
    const segF = wk * (path.length - 1), segI = Math.min(path.length - 2, Math.floor(segF)), segK = segF - segI;
    const px = lerp(path[segI][0], path[segI + 1][0], segK), pz = lerp(path[segI][1], path[segI + 1][1], segK);
    if (wk < 0.99) bigWalk(galih, 'galih', px, pz, { expr: 'worried', turn: -0.45, gazeX: -0.65, lightWarm: 0.72 });
    else placeStill(galih, 'galih', -7.15, -6.85, { expr: 'worried', turn: 0.55, gazeX: 0.65, bob: br,
      armR: [138, -30], elbowR: 20, armL: [-52, 195], elbowL: -18, lightWarm: 0.75 });
    placeStill(EXTRA.hendra, 'hendra', -5.9, -9.55, { expr: 'annoyed', turn: 0.55, gazeX: 0.7, gazeY: 0.3, bob: br,
      headTilt: shake * 0.5, stepR: [24, -Math.abs(Math.sin(t * 5.5)) * 30], ...akimbo, lightWarm: 0.9 });
  } else if (idx === 8) {
    if (si === 10) { // dugaan timer: Galih menunjuk radio, mengangkat bahu dua tangan; Hendra menjaga
      const shrug = pulseSeg(0.15, 0.85);
      placeStill(galih, 'galih', -6.85, -6.58, { expr: 'worried', turn: 0.62, gazeX: 0.82, gazeY: 0.7, bob: br - shrug * 8,
        lean: 0.08, headTilt: 0.1 + nod,
        armL: [-120 - shrug * 30, 40 - shrug * 60], elbowL: -30,
        armR: [150, -20 - shrug * 40], elbowR: 10, lightWarm: 0.92 });
      placeStill(EXTRA.hendra, 'hendra', -6.75, -8.72, { expr: 'annoyed', turn: -0.6, gazeX: -0.7, gazeY: 0.55, bob: br,
        headTilt: shake * 0.7, ...akimbo, lightWarm: 0.9 });
    } else { // cabut baterai TERANGKAT di tangan kiri -> dial mati; kapur di tangan kanan menandai X
      const pull = seg(0.08, 0.42), chalkPh = seg(0.52, 0.95);
      const scrub = chalkPh > 0 && chalkPh < 1 ? Math.sin(t * 11) : 0;
      placeStill(galih, 'galih', -6.85, -6.58, { expr: 'worried', turn: 0.62, gazeX: 0.82, gazeY: 0.85, bob: br,
        lean: 0.08 + pull * 0.04, headTilt: 0.1,
        armL: [lerp(-96, -78, pull), lerp(120, -138, pull)], elbowL: -24,
        holdL: pull > 0.25 ? 'battery' : undefined,
        armR: [lerp(96, 138, chalkPh) + scrub * 16, lerp(120, 62, chalkPh) + Math.cos(t * 11) * 8 * (chalkPh > 0 ? 1 : 0)],
        elbowR: 12, holdR: chalkPh > 0.05 ? 'chalk' : undefined, lightWarm: 0.92 });
      placeStill(EXTRA.hendra, 'hendra', -6.75, -8.72, { expr: 'annoyed', turn: -0.6, gazeX: -0.7, gazeY: 0.65, bob: br,
        lean: 0.08, headTilt: shake * 0.4, armL: [-80, 136], elbowL: -64, armR: [80, 136], elbowR: 64, lightWarm: 0.9 });
      EP.chalkX.scale.setScalar(Math.max(0.01, chalkPh * 1.45));
      EP.chalkX.visible = chalkPh > 0.03;
    }
  } else if (idx === 10) { // melompat mundur kaget BESAR; Hendra membeku kontras
    const jk = clamp01(lt / 0.95), jump = Math.sin(jk * Math.PI);
    if (jk < 1) {
      placeStill(galih, 'galih', -6.85 + jump * 0.2, -6.88, { y: jump * 0.72, expr: 'surprised',
        gazeX: 0.7, gazeY: 0.5, bob: 0, lean: -0.16,
        armL: [-158, -128], elbowL: -24, armR: [158, -128], elbowR: 24,
        stepL: [-78, -96], stepR: [78, -52], legSpread: 66, lightWarm: 0.9 });
    } else { // mendarat jongkok, tangan di dada, napas cepat
      const crouch = Math.exp(-(lt - 0.95) * 2.2);
      placeStill(galih, 'galih', -6.7, -6.88, { expr: 'surprised', gazeX: 0.7, gazeY: 0.55,
        bob: 34 * crouch + Math.sin(t * 9) * 4, lean: 0.12,
        armL: [-58, 92], elbowL: -64, armR: [58, 92], elbowR: 64,
        stepL: [-40, 0], stepR: [40, 0], legSpread: 92, lightWarm: 0.9 });
    }
    placeStill(EXTRA.hendra, 'hendra', -6.75, -8.72, { expr: 'worried', turn: -0.6, gazeX: -0.7, gazeY: 0.55,
      bob: 0, blink: 0, headTilt: -0.05, armL: [-44, 208], elbowL: -10, armR: [44, 208], elbowR: 10, lightWarm: 0.9 });
  } else if (idx === 11) { // Bu Sari cerita pelan: berbisik, menunjuk teras, menirukan meletakkan dua gelas
    if (si === 14) {
      placeStill(sari, 'sari', 1.78, -8.92, { expr: 'worried', turn: 0.9, gazeX: 0.9, gazeY: 0.25, bob: br,
        lean: 0.1, headTilt: 0.1, armL: [-56, 196], elbowL: -20, armR: [72, -98], elbowR: 104, lightWarm: 0.97 });
      placeStill(galih, 'galih', 1.42, -7.68, { expr: 'worried', turn: -0.9, gazeX: -0.9, gazeY: 0.25, bob: br,
        lean: -0.09, headTilt: -0.1, armR: [56, 196], elbowR: 20, armL: [-98, -88], elbowL: -86, lightWarm: 0.88 });
    } else if (si === 15) { // menunjuk ke barat lalu menirukan duduk di teras
      const sit = pulseSeg(0.35, 0.95);
      placeStill(sari, 'sari', 1.78, -8.92, { expr: 'worried', gazeX: -0.85, gazeY: 0.3, bob: br + sit * 46,
        lean: -0.08, headTilt: nod, armL: [-168, -10], elbowL: -6,
        armR: [86, 140], elbowR: 30, legSpread: 88, lightWarm: 0.95 });
      placeStill(galih, 'galih', 1.42, -7.68, { expr: 'worried', gazeX: -0.7, gazeY: 0.35, bob: br,
        headTilt: 0.08 + nod, armR: [104, 140], elbowR: 14, lightWarm: 0.85 });
    } else { // dua gelas teh: tangan meletakkan satu-satu, gelas muncul di meja
      const p1 = seg(0.1, 0.45), p2 = seg(0.55, 0.9);
      placeStill(sari, 'sari', 1.78, -8.92, { expr: 'worried', gazeX: -0.4, gazeY: 0.7, bob: br,
        lean: -0.1, headTilt: -0.06 + nod * 0.6,
        armL: [-118, 60 + Math.sin(p1 * Math.PI) * 74], elbowL: -26,
        armR: [118, 60 + Math.sin(p2 * Math.PI) * 74], elbowR: 26, lightWarm: 0.95 });
      EP.warungGlasses[0].visible = p1 > 0.55;
      EP.warungGlasses[1].visible = p2 > 0.55;
      if (EP.warungGlasses[0].visible) EP.warungGlasses[0].position.y = TABLE.topY + 0.02 + Math.abs(Math.sin(p1 * Math.PI)) * 0.12;
      if (EP.warungGlasses[1].visible) EP.warungGlasses[1].position.y = TABLE.topY + 0.02 + Math.abs(Math.sin(p2 * Math.PI)) * 0.12;
      placeStill(galih, 'galih', 1.42, -7.68, { expr: 'worried', gazeX: 0.6, gazeY: 0.8, bob: br,
        lean: 0.1, headTilt: 0.12 + nod, armL: [-84, 110], elbowL: -34, armR: [84, 110], elbowR: 34, lightWarm: 0.85 });
    }
  } else if (idx === 12) { // insert dua gelas: satu beruap, satu dingin tak disentuh
    const drop = Math.abs(Math.sin(clamp01(lt / 0.7) * Math.PI)) * 0.1;
    EP.glasses[0].position.y += drop;
    EP.steam.forEach((st, i) => {
      const sp = ((t * 0.5 + i / 3) % 1);
      st.position.set(-7.68 + Math.sin(t * 2 + i * 2.1) * 0.05, 1.18 + sp * 0.55, -8.85);
      st.material.opacity = 0.34 * (1 - sp);
      st.scale.set(0.3 + sp * 0.4, 0.45 + sp * 0.6, 1);
    });
  } else if (idx === 13) { // berani bertanya: Galih jalan masuk lalu condong bertanya; Hendra duduk menunduk
    const wk = ease(clamp01(lt / (dur * 0.62)));
    const ap = [[-3.4, -4.45], [-5.9, -4.74], [-7.2, -6.4], [-6.88, -8.32]];
    const af = wk * 3, ai = Math.min(2, Math.floor(af)), ak = af - ai;
    if (wk < 0.99) bigWalk(galih, 'galih', lerp(ap[ai][0], ap[ai + 1][0], ak), lerp(ap[ai][1], ap[ai + 1][1], ak),
      { expr: 'worried', turn: 0.5, gazeX: 0.6, lightWarm: 0.75 });
    else {
      const ask = pulseSeg(0.55, 1);
      placeStill(galih, 'galih', -6.88, -8.32, { expr: 'worried', turn: 0.62, gazeX: 0.75, gazeY: 0.4, bob: br,
        lean: 0.15, headTilt: 0.13, armR: [140, -36 - ask * 26], elbowR: 22,
        armL: [-60, 188], elbowL: -22, lightWarm: 0.85 });
    }
    placeStill(EXTRA.hendra, 'hendra', -6.85, -9.62, { y: 0.16, expr: 'worried', turn: -0.5, gazeX: -0.6, gazeY: 0.62,
      bob: 124 + br, headTilt: -0.14, lean: 0.08, legSpread: 88, stepL: [-48, 4], stepR: [48, 4],
      armL: [-40, 150], elbowL: -26, armR: [40, 150], elbowR: 26, lightWarm: 0.93 });
  } else if (idx === 14) { // pengakuan: lama diam menunduk -> dongak, tangan ke dada, menoleh kursi kosong
    if (si === 19) {
      const bow = seg(0.05, 0.7);
      placeStill(EXTRA.hendra, 'hendra', -6.85, -9.62, { y: 0.16, expr: 'worried', gazeX: 0.3, gazeY: 0.95,
        bob: 124 + bow * 30 + br * 0.5, headTilt: -0.05 - bow * 0.24, lean: 0.06 + bow * 0.14, legSpread: 88,
        armL: [-38, 152], elbowL: -24, armR: [38, 152], elbowR: 24, lightWarm: 1.0 });
    } else {
      const lift = seg(0.08, 0.5), turn = seg(0.55, 0.95);
      placeStill(EXTRA.hendra, 'hendra', -6.85, -9.62, { y: 0.16, expr: 'sad',
        turn: lerp(0.15, 0.5, turn), gazeX: lerp(0.2, 0.55, turn), gazeY: lerp(0.7, 0.35, lift),
        bob: 154 - lift * 30 + br * 0.6, headTilt: lerp(-0.28, 0.16, turn), lean: lerp(0.18, 0.04, lift),
        legSpread: 88, armL: [-52, 96], elbowL: -58,                       // tangan kiri di dada
        armR: [60 + turn * 74, 150 - turn * 66], elbowR: 30, lightWarm: 1.0 }); // tangan kanan ke kursi kosong
    }
  } else if (idx === 15) { // lagu dia nyanyikan / istri tiada: Hendra pegang dada menoleh kosong; Galih tepuk bahu
    const pat = Math.sin(t * 2.2) * 12;
    placeStill(EXTRA.hendra, 'hendra', -6.88, -9.55, { y: 0.16, expr: 'sad', turn: -0.72, gazeX: -0.8, gazeY: 0.48,
      bob: 124 + br * 0.7, headTilt: 0.12 + nod * 0.5, lean: 0.05, legSpread: 88, stepL: [-48, 4], stepR: [48, 4],
      armL: [-52, 98], elbowL: -58, armR: [46, 152], elbowR: 26, lightWarm: 0.95 });
    placeStill(galih, 'galih', -6.85, -8.48, { y: 0.16, expr: 'worried', turn: -0.72, gazeX: -0.8, gazeY: 0.5,
      bob: 124 + br * 0.7, headTilt: 0.08, lean: 0.1, legSpread: 88, stepL: [-48, 4], stepR: [48, 4],
      armL: [-132, 84 + pat], elbowL: -20, armR: [40, 150], elbowR: 24, lightWarm: 0.9 }); // tangan ke arah bahu Hendra
  } else if (idx === 16) {
    if (si === 23) { // tidak jadi membuang: radio DIANGKAT, geleng, diletakkan kembali pelan, diusap
      const lift = pulseSeg(0.05, 0.8), stroke = seg(0.78, 1);
      setRadioLift(lift * 0.45, lift * 0.52);
      placeStill(EXTRA.hendra, 'hendra', -7.0, -8.35, { expr: 'worried', gazeX: 0.7, gazeY: 0.55,
        bob: br - lift * 8, lean: 0.1, headTilt: shake * lift,
        armL: [-96 - lift * 30, 96 - lift * 118 + Math.sin(t * 6) * 20 * stroke], elbowL: -30,
        armR: [96 + lift * 30, 96 - lift * 118 + Math.cos(t * 6) * 20 * stroke], elbowR: 30, lightWarm: 0.95 });
      placeStill(galih, 'galih', -6.85, -10.18, { y: 0.16, expr: 'worried', gazeX: 0.6, gazeY: 0.45,
        bob: 124 + br * 0.7, headTilt: 0.06 + nod * 0.6, legSpread: 88, stepL: [-48, 4], stepR: [48, 4],
        armL: [-40, 150], elbowL: -24, armR: [40, 150], elbowR: 24, lightWarm: 0.9 });
    } else if (si === 24 || si === 25) { // menyeduh: teko BESAR digambar di tangan Hendra (holdR), aliran teh + uap
      const gz = -9.66;
      const pk = Math.sin(clamp01(sentK * 1.15) * Math.PI);
      EP.teapot.visible = false;
      EP.teaStream.visible = pk > 0.35;
      EP.teaStream.material.opacity = pk; EP.teaStream.material.color.set('#d9822b');
      EP.teaStream.position.set(-7.02, 1.16, gz);
      EP.teaStream.scale.set(1.25, 0.55 * pk, 1.25);
      EP.steam.forEach((st, i) => {
        const sp = ((t * 0.7 + i / 3) % 1);
        st.position.set(-7.08 + Math.sin(t * 2.4 + i * 2.1) * 0.06, 1.18 + sp * 0.6, gz);
        st.material.opacity = 0.4 * pk * (1 - sp);
        st.scale.set(0.3 + sp * 0.45, 0.45 + sp * 0.65, 1);
      });
      placeStill(EXTRA.hendra, 'hendra', -7.0, -8.35, { expr: 'worried', turn: 0.45, gazeX: 0.55, gazeY: 0.82,
        bob: br, lean: 0.14, headTilt: 0.1,
        armL: [-72, 168], elbowL: -26,
        armR: [lerp(70, 120, pk), lerp(150, -45, pk)], elbowR: 18, holdR: 'teapot', lightWarm: 0.95 });
      placeStill(galih, 'galih', -6.85, -10.18, { y: 0.16, expr: si === 25 ? 'smile' : 'worried', turn: -0.55, gazeX: -0.62, gazeY: 0.6,
        bob: 124 + br * 0.7, headTilt: 0.05 + nod * 0.8, legSpread: 88, stepL: [-48, 4], stepR: [48, 4],
        armL: si === 25 ? [-128, 96] : [-40, 150], elbowL: -24, armR: [40, 150], elbowR: 24, lightWarm: 0.9 });
    } else { // duduk di sebelahnya: Hendra ikut duduk, keduanya menoleh ke radio
      const sitK = seg(0.05, 0.5), turn = seg(0.5, 0.9);
      EP.teapot.visible = true; // teko kembali di bangku sesudah menuang
      placeStill(EXTRA.hendra, 'hendra', lerp(-7.0, -6.88, sitK), lerp(-8.35, -9.55, sitK),
        { y: 0.16 * sitK, expr: 'smile', turn: lerp(0.3, -0.78, turn), gazeX: lerp(0.3, -0.85, turn), gazeY: 0.5,
          bob: br + sitK * 124, headTilt: -0.03 + nod * 0.4, legSpread: 88, stepL: [-48, 4], stepR: [48, 4],
          armL: [-40, 150], elbowL: -24, armR: [40, 150], elbowR: 24, lightWarm: 0.95 });
      placeStill(galih, 'galih', lerp(-6.85, -6.85, sitK), lerp(-10.18, -8.48, sitK),
        { y: 0.16, expr: 'smile', turn: lerp(0.3, -0.78, turn), gazeX: lerp(0.3, -0.85, turn), gazeY: 0.5,
          bob: 124 + br * 0.7, headTilt: 0.04 + nod * 0.4, legSpread: 88, stepL: [-48, 4], stepR: [48, 4],
          armL: [-40, 150], elbowL: -24, armR: [40, 150], elbowR: 24, lightWarm: 0.9 });
    }
  } else if (idx === 17) { // loop: duduk berdampingan, kepala menoleh radio saat lagu datang, sapa penonton di akhir
    const turn = si === 27 ? seg(0.25, 0.8) : 1;
    const sway = Math.sin(t * 1.7) * 0.035;
    placeStill(EXTRA.hendra, 'hendra', -6.88, -9.55, { y: 0.16, expr: 'smile',
      turn: lerp(0, -0.78, turn), gazeX: lerp(0, -0.85, turn), gazeY: 0.5, bob: 124 + br * 0.7, headTilt: -0.03 + sway, lean: sway,
      legSpread: 88, stepL: [-48, 4], stepR: [48, 4], armL: [-40, 150], elbowL: -24, armR: [40, 150], elbowR: 24, lightWarm: 0.95 });
    if (si === 30) { // pertanyaan ke penonton: Galih menunjuk kamera, Hendra mengangguk
      const pt = pulseSeg(0.1, 0.85);
      placeStill(galih, 'galih', -6.85, -8.48, { y: 0.16, expr: 'smile', gazeX: 0, gazeY: 0.1,
        bob: 124 + br * 0.7, headTilt: 0.06 + nod, legSpread: 88,
        armR: [128, 30 - pt * 40], elbowR: 14, armL: [-40, 150], elbowL: -24, lightWarm: 0.9 });
    } else {
      placeStill(galih, 'galih', -6.85, -8.48, { y: 0.16, expr: 'smile',
        turn: lerp(0, -0.78, turn), gazeX: lerp(0, -0.85, turn), gazeY: 0.5, bob: 124 + br * 0.7, headTilt: 0.04 - sway, lean: -sway,
        legSpread: 88, stepL: [-48, 4], stepR: [48, 4], armL: [-40, 150], elbowL: -24, armR: [40, 150], elbowR: 24, lightWarm: 0.9 });
    }
  }
  // skala tokoh reframing (still disetujui): diterapkan sesudah pose, kaki tetap di titik tanah
  const EP_SCALE = { 3: [[EXTRA.hendra, 0.84]], 6: [[galih, 0.88]], 7: [[galih, 0.85], [EXTRA.hendra, 0.9]],
    8: [[galih, 0.86], [EXTRA.hendra, 0.88]], 10: [[galih, 0.86], [EXTRA.hendra, 0.88]],
    11: [[sari, 0.86], [galih, 0.86]], 13: [[galih, 0.9], [EXTRA.hendra, 0.9]], 14: [[EXTRA.hendra, 0.9]],
    15: [[galih, 0.94], [EXTRA.hendra, 0.94]], 16: [[EXTRA.hendra, 0.9], [galih, 0.9]],
    17: [[galih, 0.94], [EXTRA.hendra, 0.94]] };
  for (const [m, sc] of EP_SCALE[idx] || []) { m.scale.setScalar(sc); m.userData.shadow.scale.multiplyScalar(sc); }
  sky.position.copy(camera.position);
  renderer.shadowMap.needsUpdate = (f % 15 === 0);
  renderer.render(scene, camera);
  og.imageSmoothingEnabled = true; og.imageSmoothingQuality = 'high';
  og.drawImage(glCanvas, 0, 0, W, H);
  og.drawImage(GRADE, 0, 0);
  // subtitle kalimat lengkap; detik terakhir loop tanpa subtitle
  if (t < EP_TIMING.duration - 1.0) subtitle(sent.sub);
  return true;
}

// ================= 7 SHOT (20 detik, durasi tidak seragam) =================
// Komposisi diketatkan (prioritas 1 bedah kualitas): kamera lebih dekat dan
// rendah, tanah kosong dipotong, close-up benar-benar wajah/bahu.
const WIDE = { cam: [-6.8, 5.8, 17.5], look: [0.7, 2.35, -7], fov: 55 }; // koridor jalan bersih tengah-kiri memanjang, warung kanan, rumah segaris kedua sisi
const SHOTS = [
  { t0: 0, t1: 3, name: 'wide-kosong', ...WIDE,
    sub: [['Jumat pagi,', '#ffd21f'], ['warung Bu Sari baru buka.']] },
  { t0: 3, t1: 5, name: 'insert-buku', push: 0.10,
    cam: [TABLE.x - 2.55, 1.88, TABLE.z + 0.35], look: [BOOK_ON_TABLE.x + 0.3, TABLE.topY + 0.34, BOOK_ON_TABLE.z],
    sub: [['Di meja ada'], ['buku utang.', '#ffd21f']] },
  { t0: 5, t1: 8, name: 'masuk-dari-kedalaman', ...WIDE,
    sub: [['Saya datang seperti biasa.']] },
  { t0: 8, t1: 10, name: 'insert-bukti',
    cam: [BOOK_ON_TABLE.x - 2.7, 1.86, BOOK_ON_TABLE.z + 0.2],
    look: [BOOK_ON_TABLE.x + 0.15, TABLE.topY + 0.2, BOOK_ON_TABLE.z + 0.15],
    sub: [['Satu nama sudah tercoret'], ['lunas.', '#ffd21f']] },
  { t0: 10, t1: 14, name: 'closeup-reaksi', push: 0.09,
    cam: [-0.75, 2.12, -8.85], look: [2.15, 1.94, -8.85], // wajah/bahu mengisi frame, fasad warung di belakang
    sub: [['\u201cBukan tulisan saya,\u201d', '#ffd21f'], ['kata Bu Sari.']] },
  { t0: 14, t1: 17, name: 'two-shot-master', cam: [-4.65, 1.82, -8.0], look: [2.05, 1.42, -8.0],
    sub: [['Siapa yang menulisnya?']] },
  { t0: 17, t1: 20, name: 'frame-loop', ...WIDE,
    sub: [['Jumat pagi berikutnya,', '#ffd21f'], ['saya menunggu lagi.']] },
];

window.renderFrame = (f) => {
  EP_LIP_T = null;
  if (window.location.hash === '#ep') return renderEpStill(f);
  if (window.location.hash !== '#proof' && window.location.hash !== '#still') return renderEpFrame(f);
  if (window.location.hash === '#still') return renderStill(f);
  for (const m of Object.values(EXTRA)) { m.visible = false; m.userData.shadow.visible = false; }
  const t = f / FPS;
  const shot = SHOTS.find((s) => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
  const idx = SHOTS.indexOf(shot);
  const lt = t - shot.t0, dur = shot.t1 - shot.t0, k = clamp01(lt / dur);
  og.clearRect(0, 0, W, H);

  // kamera diam; push-in sangat lambat hanya shot 2 dan 5
  const push = shot.push ? 1 - shot.push * ease(k) : 1;
  camera.position.set(
    shot.look[0] + (shot.cam[0] - shot.look[0]) * push,
    shot.look[1] + (shot.cam[1] - shot.look[1]) * push,
    shot.look[2] + (shot.cam[2] - shot.look[2]) * push);
  camera.lookAt(...shot.look);
  const fov = shot.fov || 46;
  if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }

  for (const fg of FOG_BANKS) fg.g.position.x = fg.x + Math.sin(t * 0.16 + fg.ph) * 0.55;
  for (const cl of CLOTHESLINES) cl.userData.update(f);

  // buku: di meja, kecuali shot loop dipegang Bu Sari di pintu warung
  let galihSpec = null, sariSpec = null;
  if (idx === 6) {
    book.position.set(1.22, 0.92, -8.8);
    book.scale.setScalar(0.5);
    book.rotation.set(1.05, -0.35, 0);  // tegak di depan dada, halaman menghadap jalan/kamera
    pencil.visible = false;
  } else {
    book.position.set(BOOK_ON_TABLE.x, BOOK_ON_TABLE.y, BOOK_ON_TABLE.z);
    book.scale.setScalar(0.62);
    book.rotation.set(0, BOOK_ON_TABLE.ry, 0);
    pencil.visible = idx !== 3;
  }

  if (idx === 2) {
    // Kang Galih menyusuri tengah jalan bersih (x=-3,0) dari kedalaman,
    // lalu belok kanan lewat gerbang warung (x=0,15, z=-6,7) menyusuri
    // jalur batu lurus ke teras, berhenti di sisi selatan meja buku.
    const d = ease(clamp01(lt / 2.45)) * 13.4;
    const x = d < 7.8 ? -3.0 : -3.0 + Math.min(5.15, d - 7.8);
    const z = d < 7.8 ? -14.5 + d : -6.7 - Math.max(0, d - 12.95);
    const walking = lt < 2.45;
    const turn = ease((lt - 2.45) / 0.45);
    galihSpec = { p: [x, z], pose: walking ? 'walk' : 'idle',
      opts: { dir: 1, expr: walking ? 'smile' : 'confused' },
      extra: walking ? { lightSide: 1, lightWarm: 0.55, gazeX: 0.25, gazeY: 0.25 } : { lightSide: 1, lightWarm: 0.7, headDX: turn * 34, gazeX: turn * 0.85, gazeY: turn * 0.85, headTilt: turn * 0.1, lean: turn * 0.05,
                              armR: [42 + turn * 92, 205 - turn * 138], elbowR: 18 - turn * 10 } };
  } else if (idx === 4) {
    // close-up Bu Sari ditahan: diam, napas + blink halus, mata berkaca (sad)
    sariSpec = { p: [2.15, -8.85], pose: 'idle', opts: { expr: 'sad' }, // sisi jauh meja, fasad warung di belakang
      extra: { lightSide: 1, lightWarm: 1.0, gazeX: -0.2, gazeY: 0.6, headTilt: 0.05 + Math.sin(lt * 0.7) * 0.012 } };
  } else if (idx === 5) {
    // two-shot master: Bu Sari menyentuh halaman, Kang Galih menoleh buku -> Bu Sari
    const touch = ease((lt - 0.5) / 1.0);
    const gaze = ease((lt - 1.5) / 0.7);
    // keduanya di sisi jauh meja: meja mengoklusi kaki, tangan mencapai halaman
    galihSpec = { p: [2.15, -7.15], pose: 'idle', opts: { expr: 'confused' },
      extra: { lightSide: 1, lightWarm: 0.85, headDX: 30 - gaze * 8,
               gazeX: 0.85 - gaze * 0.3, gazeY: 0.85 - gaze * 0.75, // buku -> Bu Sari
               headTilt: 0.1 - gaze * 0.04, lean: 0.05,
               armR: [108, 148], elbowR: 10 } }; // tangan bulat utuh di atas tepi meja/halaman kiri, tidak terpotong meja
    sariSpec = { p: [2.15, -8.85], pose: 'idle', opts: { expr: 'sad' },
      extra: { lightSide: 1, lightWarm: 0.95, headTilt: -0.06,
               gazeX: -0.7, gazeY: 0.85, // mata ke halaman yang disentuh
               armL: [-42 - touch * 66, 205 - touch * 57], elbowL: -18 - touch * 8,
               lean: -touch * 0.045 } }; // tangan bulat utuh di atas tepi meja/halaman kanan, tidak terpotong meja
  } else if (idx === 6) {
    // Bu Sari kecil di pintu warung memegang buku, diam
    sariSpec = { p: [1.65, -8.8], pose: 'idle', opts: { expr: 'sad' },
      extra: { lightSide: -1, lightWarm: 0.7, gazeX: -0.3, gazeY: 0.35, armL: [-45, 82], elbowL: -42, armR: [45, 82], elbowR: 42 } };
  }
  place(galih, GALIH, galihSpec, lt, 1);
  place(sari, SARI, sariSpec, lt + 0.2, 5);

  sky.position.copy(camera.position);
  renderer.shadowMap.needsUpdate = (idx === 2 || idx === 5 || idx === 6 || f % 30 === 0);
  renderer.render(scene, camera);
  // ---- grading akhir (prioritas 3): satu suasana subuh biru vs lampu kuning.
  // Overlay pra-render sekali (vignette + split-tone) agar render lokal sanggup.
  og.imageSmoothingEnabled = true; og.imageSmoothingQuality = 'high';
  og.drawImage(glCanvas, 0, 0, W, H);
  og.save();
  og.drawImage(GRADE, 0, 0);
  og.restore();

  // subtitle kalimat lengkap; shot loop tanpa subtitle 1 detik terakhir
  if (!(idx === 6 && lt >= 2)) subtitle(shot.sub);
  return true;
};
window.TOTAL = EP_TIMING.totalFrames;
window.ready = true;
