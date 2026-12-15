// Proof pengarahan 20 detik — pembuka "Buku Utang Bu Sari".
// Aturan bedah shot-per-shot Lorong Sebelas: benda dulu, wide kosong,
// tokoh masuk dari kedalaman, insert bukti cepat, close-up reaksi ditahan,
// two-shot master, frame loop diam. Kamera diam kecuali push-in sangat
// lambat pada insert buku (shot 2) dan close-up pengakuan (shot 5).
// Semua animasi fungsi murni nomor frame (seek-idempotent).
import * as THREE from './lib/three.module.js';
import { drawChar4 } from './char4.js'; // gaya karakter v3 disetujui bos
import { house, warung, leafyTree, fence, mountain, cloudGroup,
         groundSet, dirtRoad, makeSky, mat, contactShadow, sunDisc,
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
renderer.toneMappingExposure = 1.02;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#8ea3c0', 20, 150); // rumah/gunung jauh kehilangan kontras
const camera = new THREE.PerspectiveCamera(46, W / H, 0.1, 900);
const sky = makeSky(); scene.add(sky);
// subuh lebih dalam: biru gelap di atas, oranye sempit di horizon
sky.userData.u.top.value.set('#1c3054');
sky.userData.u.mid.value.set('#57749c');
sky.userData.u.hor.value.set('#e88a4a');
// ambient langit subuh dingin, sengaja rendah: sisi tanpa lampu harus gelap
const hemi = new THREE.HemisphereLight('#6d87b0', '#33291f', 0.62); scene.add(hemi);
// directional = cahaya langit subuh dingin dari belakang-kiri, pembawa bayangan
const sun = new THREE.DirectionalLight('#9db8dc', 1.1);
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 4, far: 120 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4;
sun.position.set(-26, 30, -18); scene.add(sun); scene.add(sun.target);
sun.target.position.set(1, 0, -3);
// lampu praktis hangat: warung (di atas etalase) + lampu jalan terlihat.
// Posisi warung (2.6,0,-8.2) skala 1.5, lampu gantung lokal (0,2.68,2.0).
function practicalLight(x, y, z, intensity, dist) {
  const p = new THREE.PointLight('#ffb45e', intensity, dist, 1.9);
  p.position.set(x, y, z); scene.add(p); return p;
}
practicalLight(2.6, 4.0, -5.1, 42, 20);   // lampu gantung warung -> etalase, meja, tokoh

// overlay grading pra-render: vignette + split-tone biru subuh/kuning lampu
const GRADE = (() => {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const gt = g.createLinearGradient(0, 0, 0, H);
  gt.addColorStop(0, 'rgba(38,64,116,0.30)');
  gt.addColorStop(0.38, 'rgba(38,64,116,0)');
  gt.addColorStop(0.62, 'rgba(255,150,70,0.07)');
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
  const c = document.createElement('canvas'); c.width = 480; c.height = 800;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(h * 0.6, h),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.45,
      depthWrite: true, fog: false, toneMapped: false, side: THREE.DoubleSide }));
  mesh.renderOrder = 4; // badan opak menulis depth: kabut di belakang tidak menembus
  mesh.geometry.translate(0, h / 2, 0); mesh.castShadow = true;
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
  let key = '';
  mesh.userData.set = (opts) => {
    const k = JSON.stringify(opts, (n, v) => typeof v === 'number' ? Math.round(v * 20) / 20 : v);
    if (k === key) return; key = k;
    const g = c.getContext('2d'); g.setTransform(0.8, 0, 0, 0.8, 0, 0); g.clearRect(0, 0, 600, 1000);
    drawChar4(g, opts);
    // integrasi cahaya: sisi lampu hangat, sisi lawan biru subuh (source-atop:
    // hanya menimpa piksel tokoh, badan tetap 100% opak, tidak tembus)
    const ls = opts.lightSide ?? 1, lw = opts.lightWarm ?? 0.5;
    if (lw > 0) {
      g.save(); g.globalCompositeOperation = 'source-atop';
      const gr = g.createLinearGradient(ls > 0 ? 600 : 0, 0, ls > 0 ? 60 : 540, 0);
      gr.addColorStop(0, `rgba(255,166,77,${0.30 * lw})`);
      gr.addColorStop(0.45, 'rgba(255,166,77,0)');
      gr.addColorStop(0.72, 'rgba(64,88,138,0)');
      gr.addColorStop(1, `rgba(64,88,138,${0.34 * lw})`);
      g.fillStyle = gr; g.fillRect(0, 0, 600, 1000);
      // redupkan bagian bawah badan ke tanah subuh
      const gv = g.createLinearGradient(0, 620, 0, 1000);
      gv.addColorStop(0, 'rgba(38,48,78,0)'); gv.addColorStop(1, `rgba(38,48,78,${0.20 * lw})`);
      g.fillStyle = gv; g.fillRect(0, 620, 600, 380);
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

// ================= SET: GANG + WARUNG BU SARI (satu lokasi tetap) =================
{
  scene.add(groundSet());
  const road = dirtRoad(90, 5.0);
  road.rotation.z = Math.PI / 2; road.position.set(-1.2, 0.05, -14); scene.add(road);
  const yard = new THREE.Mesh(new THREE.BoxGeometry(30, 0.08, 26), mat('#55663e'));
  yard.position.set(3.5, -0.02, -3); yard.receiveShadow = true; scene.add(yard);
  const mtn = mountain(260, 32, '#3e5e52'); mtn.position.set(-4, 0, -112); scene.add(mtn);
  const sd = sunDisc(4); sd.position.set(14, 10.5, -104); scene.add(sd);
  for (const [x, y, z, s, seed] of [[-30, 32, -100, 1.4, 4], [28, 38, -110, 1.7, 9]]) {
    const cl = cloudGroup(s, seed); cl.position.set(x, y, z); scene.add(cl);
  }
  // Skala arsitektur (revisi bos: tokoh tidak boleh sebesar warung):
  // warung x1.5 -> dinding 4.8, atap 5.55, papan tengah 6.93;
  // rumah x1.3 -> pintu 2.8. Tokoh 2.65-2.75, di bawah pintu & atap.
  const wr = warung(['WARUNG BU SARI', 'BERAS • KOPI • GORENGAN']);
  wr.scale.setScalar(1.5);
  wr.position.set(2.6, 0, -8.2); scene.add(wr);
  // papan nama tidak berteriak: redupkan hijau mint-nya agar kalah dari lampu
  wr.traverse((o) => {
    if (o.isMesh && o.material && o.material.map && o.geometry.type === 'PlaneGeometry') {
      o.material.color.set('#7e9687'); o.scale.x = 0.7; // papan utuh di frame wide ketat
    }
    if (o.isMesh && o.geometry.type === 'BoxGeometry' && o.geometry.parameters.width > 8)
      o.scale.x = 0.72; // alas papan mengikuti lebar papan
  });
  const houses = [
    [-9.2, 8.5, Math.PI / 2, '#f6e3bc', '#d8542a', 3], // foreground kiri keluar jalur jalan Galih
    [-9.8, -5.5, Math.PI / 2, '#e2ecd8', '#9a4a34', 11], // semak rumah tidak menutup gang x=-3.6
    [-8.0, -14.5, Math.PI / 2, '#f2d8b8', '#b23c1e', 19],
    [10.6, -11.5, -0.3, '#f2d8b8', '#b23c1e', 43],
    [-8.2, -23.5, Math.PI / 2, '#efe0c0', '#a84a2e', 27],
  ];
  for (const [x, z, ry, wall, roof, seed] of houses) {
    const h = house({ wall, roof, seed, porch: seed % 2 === 1, antenna: seed % 3 === 0 });
    h.scale.setScalar(1.3);
    h.position.set(x * 1.12, 0, z); h.rotation.y = ry; scene.add(h);
  }
  for (const [x, z, h, seed] of [[-14.5, -6.0, 5.9, 5], // jauh di kiri: kanopi tidak menutup jalur jalan Galih x=-2.6 [8.9, -3.2, 6.1, 25],
                                 [-6.1, -19, 5.7, 13], [9.4, 2.5, 5.6, 17]]) {
    const t = leafyTree(h, seed); t.position.set(x, 0, z); scene.add(t);
  }
  for (const [x, z, len, seed] of [[-4.6, -8.5, 8, 4], [-4.6, -17, 8, 12]]) {
    const f = fence(len, seed); f.position.set(x, 0, z); f.rotation.y = Math.PI / 2; scene.add(f);
  }
  streetLamp(-3.4, 5.5, 1); streetLamp(6.9, 1.5, -1); streetLamp(-3.4, -11, 1, false);
  // kabut berlapis biru subuh, latar saja (di belakang tokoh z=-3.55)
  fogBank('#a9bcd6', 5, 16, 2.6, 0.20, 3, 0, 1.1, -4.9);  // di depan etalase, belakang tokoh
  fogBank('#b7c7de', 6, 22, 3.6, 0.30, 7, -1, 1.6, -16); // gang jauh
  fogBank('#c3d2e6', 5, 30, 5.0, 0.34, 17, 0, 2.4, -30);  // lapisan gunung/rumah jauh
  fogBank('#e8c9a0', 4, 12, 2.0, 0.13, 23, 2.6, 1.4, -6.4); // halo hangat tipis di sekitar lampu warung
}

// ================= MEJA + BUKU UTANG (benda bukti) =================
const TABLE = { x: 0.9, z: -2.6, topY: 0.66 }; // topY = pinggul tokoh v3
{
  const g = new THREE.Group(); g.position.set(TABLE.x, 0, TABLE.z); scene.add(g);
  box(2.0, 0.1, 1.05, mat('#8a5a33'), 0, TABLE.topY - 0.05, 0, g);
  for (const [lx, lz] of [[-0.88, -0.42], [0.88, -0.42], [-0.88, 0.42], [0.88, 0.42]])
    box(0.14, TABLE.topY - 0.12, 0.14, mat('#6e4525'), lx, (TABLE.topY - 0.12) / 2, lz, g);
}
function pageTexture(rows, highlightRow = -1) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 680;
  const g = c.getContext('2d');
  g.fillStyle = '#fdf6df'; g.fillRect(0, 0, 512, 680);
  g.strokeStyle = 'rgba(90,130,180,.45)'; g.lineWidth = 2;
  for (let y = 96; y < 660; y += 56) { g.beginPath(); g.moveTo(28, y); g.lineTo(484, y); g.stroke(); }
  g.strokeStyle = 'rgba(200,80,80,.5)';
  g.beginPath(); g.moveTo(64, 20); g.lineTo(64, 660); g.stroke();
  g.textBaseline = 'middle';
  rows.forEach(([name, amt, crossed], i) => {
    const y = 68 + i * 56;
    const hi = i === highlightRow;
    g.fillStyle = hi ? '#1d2a52' : '#33404f';
    g.font = `${hi ? 'italic 700' : '600'} 34px "Comic Sans MS", cursive`;
    g.fillText(name, 82, y);
    g.textAlign = 'right'; g.fillText(amt, 468, y); g.textAlign = 'left';
    if (crossed) {
      g.strokeStyle = '#c62828'; g.lineWidth = hi ? 7 : 5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(74, y + 4);
      g.quadraticCurveTo(270, y - 8, 476, y - 2); g.stroke();
      if (hi) {
        g.save(); g.translate(352, y + 66); g.rotate(-0.16);
        g.strokeStyle = '#c62828'; g.lineWidth = 5;
        g.strokeRect(-92, -30, 184, 60);
        g.fillStyle = '#c62828'; g.font = '900 42px Arial'; g.textAlign = 'center';
        g.fillText('LUNAS', 0, 2); g.restore(); g.textAlign = 'left';
      }
    }
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}
const pageL = pageTexture([
  ['Bu Tini', '25rb', true], ['Pak Rudi', '40rb', false], ['Mbak Ani', '15rb', true],
  ['Pak Slamet', '60rb', false], ['Bu Wati', '30rb', true], ['Mas Dedi', '20rb', false],
  ['Bu Lastri', '35rb', false], ['Pak Joyo', '50rb', true],
]);
const pageR = pageTexture([
  ['Bu Ratna', '45rb', false], ['Pak Bambang', '70rb', true], ['Mbak Sinta', '25rb', false],
  ['Pak Darma', '80rb', true], ['Bu Yuni', '30rb', false], ['Mas Fajar', '55rb', false],
  ['Bu Painem', '20rb', false],
], 3);
function makeBook() {
  const g = new THREE.Group();
  const cover = mat('#7a2e2e');
  box(2.06, 0.07, 1.42, cover, 0, 0.035, 0, g);                    // sampul, alas y=0
  const pageGeo = new THREE.PlaneGeometry(0.96, 1.32);
  const mkPage = (tex, side) => {
    const p = new THREE.Mesh(pageGeo, new THREE.MeshLambertMaterial({ map: tex }));
    p.receiveShadow = true;
    p.rotation.x = -Math.PI / 2; // teks terbaca dari kamera depan
    p.position.set(side * 0.49, 0.085, 0);
    p.rotation.y = 0; g.add(p); return p;
  };
  // halaman sedikit terangkat di tengah (lipatan buku terbuka)
  const pl = mkPage(pageL, -1); pl.rotation.x = -Math.PI / 2 + 0.06;
  const pr = mkPage(pageR, 1); pr.rotation.x = -Math.PI / 2 - 0.06;
  box(0.05, 0.1, 1.36, mat('#e8dcc0'), 0, 0.07, 0, g);            // punggung tengah
  return g; // origin = alas sampul
}
const book = makeBook(); scene.add(book);
const BOOK_ON_TABLE = { x: TABLE.x + 0.05, y: TABLE.topY, z: TABLE.z + 0.05, ry: -0.14 };
const pencil = new THREE.Group();
{
  const body = cyl(0.035, 0.035, 0.78, mat('#f2c21b'), 0, 0, 0, pencil, 8);
  body.rotation.z = Math.PI / 2;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.14, 8), mat('#e8dcc0'));
  tip.rotation.z = -Math.PI / 2; tip.position.x = 0.46; tip.castShadow = true; pencil.add(tip);
  pencil.scale.setScalar(0.7);
  pencil.position.set(TABLE.x + 0.1, TABLE.topY + 0.03, TABLE.z + 0.42);
  pencil.rotation.y = 0.5; scene.add(pencil);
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
const blinkAt = (t, seed) => ((t * 30 + seed * 29) % (83 + seed * 17)) < 3 ? 1 : 0;
function place(mesh, base, spec, tAct, seed = 1) {
  mesh.visible = !!spec; mesh.userData.shadow.visible = !!spec;
  if (!spec) return;
  placeOnGround(mesh, mesh.userData.shadow, spec.p[0], spec.p[1], 0, mesh.userData.h, 0);
  mesh.userData.shadow.scale.multiplyScalar(0.92);
  mesh.userData.shadow.material.opacity = 0.42;
  mesh.material.color.set(spec.tint || '#f2e3cd'); // tokoh ikut redup subuh, bukan putih mentah
  mesh.userData.set({ ...base, blink: blinkAt(tAct, seed), t: tAct,
                      ...pose4(spec.pose, tAct, spec.opts || {}),
                      ...(spec.extra || {}) });
  mesh.userData.faceCam();
}

// ================= SUBTITLE KALIMAT LENGKAP (ukuran sedang) =================
// Bos: caption 1-3 kata tanpa VO terasa tidak lengkap/aneh, tapi subtitle
// jangan kegedean menutupi layar. Maks 2 baris di area bawah, putih garis
// tepi, kata kunci kuning, tidak menutupi tokoh/buku.
function subtitle(segments) {
  const SIZE = 56, LH = 70, MAXW = W - 150;
  og.save(); og.textAlign = 'left'; og.textBaseline = 'middle'; og.lineJoin = 'round';
  og.font = `700 ${SIZE}px Arial, sans-serif`;
  // pecah jadi kata berwarna lalu bungkus maks 2 baris
  const words = [];
  for (const [text, color] of segments)
    for (const w of text.split(' ')) if (w) words.push({ w, color: color || '#ffffff' });
  const lines = [[]]; let lw = 0;
  for (const wd of words) {
    const ww = og.measureText(wd.w + ' ').width;
    if (lw + ww > MAXW && lines.length < 2) { lines.push([]); lw = 0; }
    lines[lines.length - 1].push(wd); lw += ww;
  }
  const widths = lines.map((ln) => ln.reduce((a, wd) => a + og.measureText(wd.w + ' ').width, 0)
                                   - og.measureText(' ').width);
  const blockH = lines.length * LH, yBottom = H - 105;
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

// ================= 7 SHOT (20 detik, durasi tidak seragam) =================
// Komposisi diketatkan (prioritas 1 bedah kualitas): kamera lebih dekat dan
// rendah, tanah kosong dipotong, close-up benar-benar wajah/bahu.
const WIDE = { cam: [0.2, 2.8, 17.5], look: [1.0, 2.75, -5] };
const SHOTS = [
  { t0: 0, t1: 3, name: 'wide-kosong', ...WIDE,
    sub: [['Jumat pagi,', '#ffd21f'], ['warung Bu Sari baru buka.']] },
  { t0: 3, t1: 5, name: 'insert-buku', push: 0.10,
    cam: [TABLE.x + 0.05, 1.7, TABLE.z + 2.85], look: [BOOK_ON_TABLE.x, TABLE.topY + 0.28, BOOK_ON_TABLE.z],
    sub: [['Di meja ada'], ['buku utang.', '#ffd21f']] },
  { t0: 5, t1: 8, name: 'masuk-dari-kedalaman', ...WIDE,
    sub: [['Saya datang seperti biasa.']] },
  { t0: 8, t1: 10, name: 'insert-bukti',
    cam: [BOOK_ON_TABLE.x + 0.4, 1.45, BOOK_ON_TABLE.z + 1.85],
    look: [BOOK_ON_TABLE.x + 0.35, TABLE.topY + 0.2, BOOK_ON_TABLE.z],
    sub: [['Satu nama sudah tercoret'], ['lunas.', '#ffd21f']] },
  { t0: 10, t1: 14, name: 'closeup-reaksi', push: 0.09,
    cam: [1.95, 2.12, -0.3], look: [1.95, 1.94, -3.55], // wajah/bahu mengisi frame
    sub: [['\u201cBukan tulisan saya,\u201d', '#ffd21f'], ['kata Bu Sari.']] },
  { t0: 14, t1: 17, name: 'two-shot-master', cam: [0.9, 2.4, 3.2], look: [0.9, 1.5, -3.2],
    sub: [['Siapa yang menulisnya?']] },
  { t0: 17, t1: 20, name: 'frame-loop', ...WIDE,
    sub: [['Jumat pagi berikutnya,', '#ffd21f'], ['saya menunggu lagi.']] },
];

window.renderFrame = (f) => {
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

  for (const fg of FOG_BANKS) fg.g.position.x = fg.x + Math.sin(t * 0.16 + fg.ph) * 0.55;

  // buku: di meja, kecuali shot loop dipegang Bu Sari di pintu warung
  let galihSpec = null, sariSpec = null;
  if (idx === 6) {
    book.position.set(3.25, 0.92, -1.83);
    book.scale.setScalar(0.5);
    book.rotation.set(1.05, 0.08, 0);   // tegak di depan dada, halaman menghadap kamera
    pencil.visible = false;
  } else {
    book.position.set(BOOK_ON_TABLE.x, BOOK_ON_TABLE.y, BOOK_ON_TABLE.z);
    book.scale.setScalar(0.62);
    book.rotation.set(0, BOOK_ON_TABLE.ry, 0);
    pencil.visible = idx !== 3;
  }

  if (idx === 2) {
    // Kang Galih berjalan dari ujung gang mendekati warung, lalu menoleh ke buku
    // Jalur L di gang kiri warung (tepi kiri warung x=-3.1): lurus x=-3.6
    // dari kedalaman sampai z=-2.1 di depan bangku, lalu belok ke meja.
    // Jalur lama x=-2.6 berada di belakang etalase warung.
    const d = ease(clamp01(lt / 2.45)) * 12.61;
    const x = d < 9.9 ? -3.35 : -3.35 + (d - 9.9) * (2.4 / 2.71);
    const z = d < 9.9 ? -12.0 + d : -2.1 + (d - 9.9) * (0.55 / 2.71);
    const walking = lt < 2.45;
    const turn = ease((lt - 2.45) / 0.45);
    galihSpec = { p: [x, z], pose: walking ? 'walk' : 'idle',
      opts: { dir: 1, expr: walking ? 'smile' : 'confused' },
      extra: walking ? { lightSide: 1, lightWarm: 0.55 } : { lightSide: 1, lightWarm: 0.7, headDX: turn * 34, headTilt: turn * 0.1, lean: turn * 0.05,
                              armR: [42 + turn * 92, 205 - turn * 138], elbowR: 18 - turn * 10 } };
  } else if (idx === 4) {
    // close-up Bu Sari ditahan: diam, napas + blink halus, mata berkaca (sad)
    sariSpec = { p: [1.95, -3.55], pose: 'idle', opts: { expr: 'sad' }, // sisi jauh meja
      extra: { lightSide: 1, lightWarm: 1.0, headTilt: 0.05 + Math.sin(lt * 0.7) * 0.012 } };
  } else if (idx === 5) {
    // two-shot master: Bu Sari menyentuh halaman, Kang Galih menoleh buku -> Bu Sari
    const touch = ease((lt - 0.5) / 1.0);
    const gaze = ease((lt - 1.5) / 0.7);
    // keduanya di sisi jauh meja: meja mengoklusi kaki, tangan mencapai halaman
    galihSpec = { p: [0.05, -3.55], pose: 'idle', opts: { expr: 'confused' },
      extra: { lightSide: 1, lightWarm: 0.85, headDX: 30 - gaze * 8, headTilt: 0.1 - gaze * 0.04, lean: 0.05,
               armR: [144, 193], elbowR: 12 } };
    sariSpec = { p: [1.78, -3.55], pose: 'idle', opts: { expr: 'sad' },
      extra: { lightSide: 1, lightWarm: 0.95, headTilt: -0.06,
               armL: [-42 - touch * 75, 205 - touch * 12], elbowL: -18 - touch * 8,
               lean: -touch * 0.045 } };
  } else if (idx === 6) {
    // Bu Sari kecil di pintu warung memegang buku, diam
    sariSpec = { p: [3.25, -2.2], pose: 'idle', opts: { expr: 'sad' },
      extra: { lightSide: -1, lightWarm: 0.7, armL: [-45, 82], elbowL: -42, armR: [45, 82], elbowR: 42 } };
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
window.TOTAL = 600;
window.ready = true;
