// EPISODE 5 Desa Kemang 'Pulang Lewat Jembatan' — STILLS gerbang bos.
// Satu suara narasi. Cerita berpindah lokasi wajar, lingkungan
// Lorong Sebelas, kamera terkunci, kata penting dianimasikan.
// Salinan proyek episode4-sebelas-langkah (set/kit resmi ep4 persis,
// proyek asli tidak diubah). Satu adegan dialog Galih-Bu Painem gang
// barat, kal 6-12 (t asli 21,35-42,87 dtk -> proof 0-22,00 dtk,
// 660 frame @30fps). Teknik Lorong Sebelas yang diterapkan di kit kita:
// kamera TERKUNCI (tokoh bergerak di dalam frame), potong per FRASA,
// tiap kata penting dianimasikan tepat saat diucapkan, subtitle kalimat
// utuh 2 baris + kata aktif highlight kuning membesar, keheningan
// ditahan sebelum dialog, dissolve dip halus antar potongan frasa.
// Atribusi Roamwright (MIT): Enes TAYLAN.
import * as THREE from 'three';
import { drawChar4, CHAR4_CANVAS } from './char4.js';
import { drawGalihBack } from './backview.js';
import { buildWarung } from './warung.js';
import { buildPosRonda } from './pos-ronda.js';
import { buildMusala } from './musala.js';
import { buildJembatan, deckYAt } from './jembatan.js';
import { buildRumahWarga, buildPagarWarga } from './rumah-warga.js';
import { brickTexture, pavingTexture } from './textures.js';
import { yardTexture } from './textures.js';


const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(1080, 1920, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a1620);
scene.fog = new THREE.FogExp2(0x0d1c26, 0.014);
const camera = new THREE.PerspectiveCamera(42, 1080 / 1920, 0.1, 240);
scene.add(camera);
const mat = (c, r = 0.95) => new THREE.MeshStandardMaterial({ color: c, roughness: r });

// langit malam teal gelap + bulan kecil (tanpa partikel titik)
const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color(0x06121e) }, hor: { value: new THREE.Color(0x16303c) } },
  vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `varying vec3 vP; uniform vec3 top; uniform vec3 hor;
    void main(){ float k = smoothstep(-0.05, 0.55, normalize(vP).y);
      gl_FragColor = vec4(mix(hor, top, k), 1.0); }` });
scene.add(new THREE.Mesh(new THREE.SphereGeometry(160, 24, 16), skyMat));
const moon = new THREE.Mesh(new THREE.CircleGeometry(2.6, 32),
  new THREE.MeshBasicMaterial({ color: 0xe8e4d2, fog: false, toneMapped: false }));
moon.position.set(-70, 42, -60); moon.lookAt(0, 2, 0); scene.add(moon);
const moonGlow = new THREE.Mesh(new THREE.CircleGeometry(5.2, 32),
  new THREE.MeshBasicMaterial({ color: 0x9fb6c4, transparent: true, opacity: 0.13, fog: false, toneMapped: false }));
moonGlow.position.copy(moon.position); moonGlow.lookAt(0, 2, 0); scene.add(moonGlow);

const hemi = new THREE.HemisphereLight(0x5e7d94, 0x1c1a16, 0.42); scene.add(hemi);
const sun = new THREE.DirectionalLight(0x8fb4cc, 0.5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -24; sun.shadow.camera.right = 24;
sun.shadow.camera.top = 24; sun.shadow.camera.bottom = -24;
sun.shadow.camera.far = 110; sun.shadow.bias = -0.0006;
scene.add(sun, sun.target);

// tanah dasar luas (di bawah set gang resmi)
{
  const tex = yardTexture(31); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(10, 10);
  const g = new THREE.Mesh(new THREE.PlaneGeometry(180, 180),
    new THREE.MeshStandardMaterial({ map: tex, color: 0x44504a, roughness: 0.98 }));
  g.rotation.x = -Math.PI / 2; g.position.set(-20, -0.03, 0); g.receiveShadow = true; scene.add(g);
}

// ===== SET RESMI v5, lingkungan Lorong Sebelas di semua lokasi =====
// Denah tidak berubah: warung timur z=-1,5, jalan N-S x=0, pos ronda
// x=3,88 z=18,5 mulut gang timur, musala x=16,2 z=18,5, jembatan
// dek x=27,6..38,4 sumbu z=13,3, rumah Pak Karto barat z=10,5.
// Permukaan/cahaya mengikuti referensi: bata bertekstur, jendela
// berjeruji menyala, paving basah berkilau + pool cahaya, teal malam.
const warung = buildWarung(true); scene.add(warung.group);
const pos = buildPosRonda(true); scene.add(pos.group);
const musala = buildMusala(true); scene.add(musala.group);
const jembatan = buildJembatan(true); scene.add(jembatan.group);
// rumah warga resmi pengisi jalan (denah asli) + rumah Pak Karto barat
const rumahSpecs = [
  { x: 7.6, z: 6.5, rot: -Math.PI / 2, wall: 0xdfe6da, roof: 0x8a4430, i: 2 },
  { x: 7.6, z: 14.5, rot: -Math.PI / 2, wall: 0xe9d8e8, roof: 0x6e4a3a, i: 3 },
  { x: -7.6, z: 2.5, rot: Math.PI / 2, wall: 0xf2e4bc, roof: 0x9c4a32, i: 5 },
  { x: -7.6, z: 10.5, rot: Math.PI / 2, wall: 0xe6dcc8, roof: 0x7a4a34, i: 6 }, // rumah Pak Karto
  { x: -7.6, z: 18.5, rot: Math.PI / 2, wall: 0xdce4d2, roof: 0x6e4a3a, i: 8 },
  { x: 7.6, z: -9.5, rot: -Math.PI / 2, wall: 0xf0e2c4, roof: 0x9c4a32, i: 0 }, // rumah Galih
];
for (const s of rumahSpecs) scene.add(buildRumahWarga(s));
scene.add(buildPagarWarga(3.4, -14, 24, [-9.5, -1.5, 6.5, 14.5, { z: 18.5, hw: 2.35 }]));
scene.add(buildPagarWarga(-3.4, -14, 24, [-5.5, 2.5, 10.5, 18.5]));

// paving basah berkilau: jalan utama, gang timur ke musala/jembatan,
// halaman warung/pos/musala/rumah Karto
function paving(w, d, x, z, rx = 8, rz = 8) {
  const tex = pavingTexture(137).clone();
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(rx, rz); tex.needsUpdate = true;
  const bump = pavingTexture(137).userData.bump.clone();
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping; bump.repeat.set(rx, rz); bump.needsUpdate = true;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d),
    new THREE.MeshStandardMaterial({ map: tex, bumpMap: bump, bumpScale: 0.35,
      color: 0x8d99a2, roughness: 0.32, metalness: 0.08 }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, 0.02, z); m.receiveShadow = true;
  scene.add(m); return m;
}
paving(4.6, 46, 0, 4, 3, 30);            // jalan utama N-S
paving(24, 3.4, 15.5, 15.2, 16, 2.4);    // gang timur pos->musala
paving(6, 3.2, 24.5, 13.3, 4, 2.2);      // koridor ke jembatan
paving(3.4, 7.5, 3.6, -1.5, 2.4, 5);     // depan warung
paving(4.5, 6, -4.6, 10.5, 3, 4);        // halaman rumah Karto

// dinding bata bawah + jendela berjeruji menyala pada rumah jalan
function brickSkirt(x, z, len, ry) {
  const tex = brickTexture(131).clone();
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(len / 1.6, 0.8); tex.needsUpdate = true;
  const m = new THREE.Mesh(new THREE.BoxGeometry(len, 1.05, 0.1),
    new THREE.MeshStandardMaterial({ map: tex, bumpMap: brickTexture(131).userData.bump,
      bumpScale: 0.5, color: 0xb98a72, roughness: 0.9 }));
  m.position.set(x, 0.52, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true;
  scene.add(m);
}
brickSkirt(5.02, 6.5, 6.2, Math.PI / 2); brickSkirt(5.02, 14.5, 6.2, Math.PI / 2);
brickSkirt(-5.02, 2.5, 6.2, Math.PI / 2); brickSkirt(-5.02, 10.5, 6.2, Math.PI / 2);
brickSkirt(-5.02, 18.5, 6.2, Math.PI / 2);
function barredWindow(x, y, z, ry, lit = true) {
  const g = new THREE.Group();
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.15),
    new THREE.MeshBasicMaterial({ color: lit ? 0xffc478 : 0x14202c, fog: false, toneMapped: false }));
  g.add(glow);
  const barMat = new THREE.MeshStandardMaterial({ color: 0x2c2620, roughness: 0.6, metalness: 0.4 });
  for (let i = -1; i <= 1; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.15, 0.045), barMat);
    b.position.set(i * 0.28, 0, 0.03); g.add(b);
  }
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.08, 0.06), barMat);
  frame.position.y = 0.6; g.add(frame);
  const frame2 = frame.clone(); frame2.position.y = -0.6; g.add(frame2);
  g.position.set(x, y, z); g.rotation.y = ry; scene.add(g); return g;
}
barredWindow(4.98, 1.75, 5.0, -Math.PI / 2, true);
barredWindow(4.98, 1.75, 16.0, -Math.PI / 2, false);
barredWindow(-4.98, 1.75, 1.0, Math.PI / 2, true);
barredWindow(-4.98, 1.75, 9.0, Math.PI / 2, true);   // rumah Karto menyala
barredWindow(-4.98, 1.75, 12.0, Math.PI / 2, true);
barredWindow(-4.98, 1.75, 17.0, Math.PI / 2, false);

// pool cahaya + streak pantulan di paving basah tiap lokasi
{
  const poolC = document.createElement('canvas'); poolC.width = poolC.height = 128;
  const pg = poolC.getContext('2d');
  const grad = pg.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,196,120,1)');
  grad.addColorStop(0.35, 'rgba(255,170,92,0.42)');
  grad.addColorStop(1, 'rgba(255,160,80,0)');
  pg.fillStyle = grad; pg.fillRect(0, 0, 128, 128);
  const poolTex2 = new THREE.CanvasTexture(poolC);
  const pools = [
    [3.2, -1.5, 2.8, 0.30], [1.8, 18.5, 2.9, 0.30], [0.5, 8, 2.6, 0.22],
    [10, 15.2, 2.6, 0.24], [16, 14.6, 2.9, 0.30], [24.5, 13.3, 2.5, 0.24],
    [-4.2, 10.5, 2.7, 0.30], [0.5, 2.5, 2.4, 0.18],
  ];
  for (const [x, z, r, o] of pools) {
    const pool = new THREE.Mesh(new THREE.CircleGeometry(r, 28),
      new THREE.MeshBasicMaterial({ map: poolTex2, transparent: true, opacity: o,
        blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    pool.rotation.x = -Math.PI / 2; pool.position.set(x, 0.045, z);
    pool.renderOrder = 3; scene.add(pool);
  }
}
// lampu jalan praktis di titik perjalanan
function streetLamp(x, z) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 3.1, 8), mat(0x3a3f42, 0.6));
  pole.position.y = 1.55; pole.castShadow = true; g.add(pole);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xffd9a0, fog: false, toneMapped: false }));
  bulb.position.y = 3.15; g.add(bulb);
  const light = new THREE.PointLight(0xffb45e, 14, 11, 1.8);
  light.position.y = 3.1; g.add(light);
  g.position.set(x, 0, z); scene.add(g);
}
streetLamp(2.6, -1.5); streetLamp(2.6, 18.5); streetLamp(-2.6, 8);
streetLamp(10, 13.8); streetLamp(16, 13.8); streetLamp(-3.2, 10.5);

// prop: senter Pak Wiryo (kerucut cahaya), sandal sebelah, nampan teh
const senter = new THREE.Group(); scene.add(senter);
{
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.22, 10),
    new THREE.MeshStandardMaterial({ color: 0x8a2f28, roughness: 0.45, metalness: 0.4 }));
  body.rotation.z = Math.PI / 2; senter.add(body);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.52, 2.7, 20, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffe2ae, transparent: true, opacity: 0.09,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  cone.rotation.z = Math.PI / 2; cone.position.x = 1.45; senter.add(cone);
  const spot = new THREE.SpotLight(0xffd9a0, 60, 14, 0.42, 0.55, 1.4);
  spot.position.set(0, 0, 0); spot.target.position.set(6, -1.2, 0);
  senter.add(spot, spot.target);
}
const sandal = new THREE.Group(); scene.add(sandal);
{
  const sole = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.3), mat(0x2e6b8a, 0.8));
  sole.position.y = 0.02; sandal.add(sole);
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 6, 12, Math.PI), mat(0x2e6b8a, 0.8));
  strap.position.set(0, 0.03, 0.04); sandal.add(strap);
}
const nampan = new THREE.Group(); scene.add(nampan);
{
  const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.025, 18),
    new THREE.MeshStandardMaterial({ color: 0x9aa4a8, roughness: 0.4, metalness: 0.6 }));
  nampan.add(tray);
  for (const dx of [-0.1, 0.1]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.09, 12), mat(0xf2ead8, 0.5));
    cup.position.set(dx, 0.06, 0); nampan.add(cup);
    const tea = new THREE.Mesh(new THREE.CircleGeometry(0.04, 12), mat(0x8a4a1e, 0.3));
    tea.rotation.x = -Math.PI / 2; tea.position.set(dx, 0.105, 0); nampan.add(tea);
  }
}

// prop episode 7: buku utang, gelas teh, ember, tasbih, pemukul
function boxProp(w,h,d,c){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c,0.8));m.castShadow=true;return m;}
const buku=new THREE.Group(); scene.add(buku);
{ const b=boxProp(0.3,0.42,0.06,0x7a2e2e); buku.add(b);
  const pg=boxProp(0.26,0.38,0.065,0xf2ead8); pg.position.x=0.012; buku.add(pg); }
const gelas=new THREE.Group(); scene.add(gelas);
{ const cup=new THREE.Mesh(new THREE.CylinderGeometry(0.055,0.042,0.11,12),mat(0xf2ead8,0.5)); gelas.add(cup);
  const tea=new THREE.Mesh(new THREE.CircleGeometry(0.05,12),mat(0x8a4a1e,0.3));
  tea.rotation.x=-Math.PI/2; tea.position.y=0.052; gelas.add(tea);
  const spill=new THREE.Mesh(new THREE.CircleGeometry(0.09,12),
    new THREE.MeshBasicMaterial({color:0x8a4a1e,transparent:true,opacity:0.55,depthWrite:false}));
  spill.rotation.x=-Math.PI/2; spill.position.set(0.16,-0.55,0.05); gelas.add(spill); }
const ember=new THREE.Group(); scene.add(ember);
{ const b=new THREE.Mesh(new THREE.CylinderGeometry(0.19,0.15,0.34,14),mat(0x2e6b8a,0.7)); ember.add(b);
  const w=new THREE.Mesh(new THREE.CircleGeometry(0.17,14),mat(0x3a6a8a,0.25));
  w.rotation.x=-Math.PI/2; w.position.y=0.16; ember.add(w); }
const tasbih=new THREE.Group(); scene.add(tasbih);
{ for(let i=0;i<16;i++){const a=i/16*Math.PI*2;
    const bead=new THREE.Mesh(new THREE.SphereGeometry(0.028,8,8),mat(0x6a3a1e,0.5));
    bead.position.set(Math.cos(a)*0.13,Math.sin(a)*0.17,0); tasbih.add(bead);} }
const pemukul=new THREE.Group(); scene.add(pemukul);
{ const st=new THREE.Mesh(new THREE.CylinderGeometry(0.022,0.03,0.42,10),mat(0xc9a86a,0.8));
  st.rotation.z=0.5; pemukul.add(st); }
const senterMati=new THREE.Group(); scene.add(senterMati);
{ const b=new THREE.Mesh(new THREE.CylinderGeometry(0.04,0.05,0.24,10),mat(0x37474f,0.5));
  b.rotation.z=Math.PI/2; senterMati.add(b); }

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
    elbowL: o.elbowL, elbowR: o.elbowR, tear: o.tear,
    mouth: o.mouthOpen !== undefined ? o.mouthOpen : null, mouthShape: o.mouthShape || 'a', noProp: o.noProp });
    if (o.tearFall > 0) { // tetes air mata JATUH dari mata kanan (adaptasi: kata "berkaca-kaca")
      const k = Math.min(1, o.tearFall);
      const ex = 200 + 300 + 78, ey = 160 + 238 + 42 + 40 + k * k * 150;
      g.strokeStyle = `rgba(121,196,236,${0.85 * (1 - k * 0.4)})`; g.lineWidth = 9; g.lineCap = 'round';
      g.beginPath(); g.moveTo(ex, ey - 46); g.lineTo(ex + 3, ey - 8); g.stroke();
      g.fillStyle = 'rgba(150,215,245,0.95)';
      g.beginPath(); g.ellipse(ex + 4, ey + 8, 11, 17, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.9)';
      g.beginPath(); g.ellipse(ex, ey + 2, 3.5, 6, 0, 0, Math.PI * 2); g.fill();
    }
    if (o.tear > 0 && o.expr === 'smile') { // tersenyum sambil menangis
      g.strokeStyle = 'rgba(121,196,236,0.9)'; g.lineWidth = 11; g.lineCap = 'round';
      for (const sx of [-1, 1]) {
        const ex = 200 + 300 + sx * 78, ey = 160 + 238 + 42 + 34;
        g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex + sx * 6, ey + 52); g.stroke();
        g.fillStyle = 'rgba(121,196,236,0.95)';
        g.beginPath(); g.ellipse(ex + sx * 7, ey + 66, 9, 14, 0, 0, Math.PI * 2); g.fill();
      }
    }
  return c;
}
function makeChar(who, h) {
  const tex = new THREE.CanvasTexture(charCanvas({ who }));
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(
    h * CHAR4_CANVAS.width / CHAR4_CANVAS.designHeight,
    h * CHAR4_CANVAS.height / CHAR4_CANVAS.designHeight),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.45,
      color: 0xe8d8c8, depthWrite: true, fog: false, toneMapped: false, side: THREE.DoubleSide }));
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
    new THREE.MeshBasicMaterial({ map: poolTex, color: 0x03070c, transparent: true,
      opacity: 0.55, depthWrite: false, fog: false }));
  soft.rotation.x = -Math.PI / 2; soft.position.y = 0.018; soft.renderOrder = 2;
  grp.add(soft); scene.add(grp); return grp;
}
// daun foreground blur di tepi frame (kedalaman)
const fgLeaf = (() => {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920;
  const g = c.getContext('2d');
  let seed = 777; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const cluster = (cx, cy, spread, n, baseA) => {
    for (let i = 0; i < n; i++) {
      const x = cx + (rnd() - 0.5) * spread, y = cy + (rnd() - 0.5) * spread * 1.4;
      const a = baseA + (rnd() - 0.5) * 1.2, l = 90 + rnd() * 150, w = 26 + rnd() * 34;
      g.save(); g.translate(x, y); g.rotate(a);
      g.fillStyle = `rgba(${10 + rnd() * 14},${26 + rnd() * 22},${20 + rnd() * 14},${0.8 + rnd() * 0.2})`;
      g.beginPath(); g.ellipse(l / 2, 0, l / 2, w / 2, 0, 0, Math.PI * 2); g.fill(); g.restore();
    }
  };
  cluster(-110, 30, 260, 20, 0.7); cluster(1190, 120, 240, 14, 2.5);
  cluster(-140, 1840, 300, 16, -0.5); cluster(1210, 1900, 280, 12, 3.6);
  const blurred = document.createElement('canvas');
  blurred.width = 1080; blurred.height = 1920;
  const bg = blurred.getContext('2d');
  bg.filter = 'blur(18px)'; bg.drawImage(c, 0, 0); bg.filter = 'none';
  const tex = new THREE.CanvasTexture(blurred); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.51, 0.905),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.8,
      depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
  m.position.set(0, 0, -1.16); m.renderOrder = 40; camera.add(m); return m;
})();

// subtitle kalimat utuh 2 baris seimbang
const subCanvas = document.createElement('canvas');
subCanvas.width = 1080; subCanvas.height = 1920;
const subTex = new THREE.CanvasTexture(subCanvas); subTex.colorSpace = THREE.SRGBColorSpace;
const subPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.51, 0.905),
  new THREE.MeshBasicMaterial({ map: subTex, transparent: true, depthTest: false,
    depthWrite: false, fog: false, toneMapped: false }));
subPlane.position.set(0, 0, -1.18); subPlane.renderOrder = 50; camera.add(subPlane);
// Subtitle kalimat utuh 2 baris (aturan bos) + kata penting AKTIF
// di-highlight kuning dan sedikit membesar tepat saat diucapkan
// (adaptasi Lorong Sebelas, tanpa caption 1-3 kata raksasa).
function drawSubtitle(lines, activeWord = null) {
  const g = subCanvas.getContext('2d');
  g.clearRect(0, 0, 1080, 1920);
  if (!lines.length) { subTex.needsUpdate = true; return; }
  let fs = 46; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  const setFont = (scale = 1) => { g.font = `600 ${Math.round(fs * scale)}px system-ui, sans-serif`; };
  setFont();
  while (fs > 30 && Math.max(...lines.map(l => g.measureText(l).width)) > 860) { fs -= 2; setFont(); }
  const norm = w => w.toLowerCase().replace(/[^a-z-]/g, '');
  const y0 = 1920 - 168 - (lines.length - 1) * 58;
  lines.forEach((ln, i) => {
    const tokens = ln.split(' ');
    setFont();
    const widths = tokens.map(tk => g.measureText(tk).width);
    const spaceW = fs * 0.62; // measureText(' ') = 0 di font ini
    const total = widths.reduce((a, b) => a + b, 0) + spaceW * (tokens.length - 1);
    const y = y0 + i * 58;
    g.fillStyle = 'rgba(8,12,16,0.72)';
    g.beginPath(); g.roundRect(540 - total / 2 - 30, y - 47, total + 60, 64, 15); g.fill();
    let x = 540 - total / 2;
    tokens.forEach((tk, j) => {
      const active = activeWord && norm(tk) === activeWord;
      if (active) {
        setFont(1.10); g.fillStyle = '#ffd94e';
        const w2 = g.measureText(tk).width;
        g.fillText(tk, x - (w2 - widths[j]) / 2, y + 2);
        setFont();
      } else {
        g.fillStyle = '#fff6e6'; g.fillText(tk, x, y);
      }
      x += widths[j] + spaceW;
    });
  });
  subTex.needsUpdate = true;
}

// grade filmic: bloom + ACES + split-tone teal malam + vignette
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
    uExposure: { value: 0.98 }, uWarm: { value: 0 } },
  fragmentShader: `varying vec2 vUv;
    uniform sampler2D tScene; uniform sampler2D tBloom;
    uniform float uExposure; uniform float uWarm;
    vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
    void main(){
      vec3 c = texture2D(tScene, vUv).rgb;
      c += texture2D(tBloom, vUv).rgb * 0.34;
      c = aces(c * uExposure); c = pow(c, vec3(0.4545));
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(c, c * c * (3.0 - 2.0 * c), 0.18);
      // bayangan teal gelap konsisten; kenangan digeser hangat
      c += mix(vec3(-0.004, 0.010, 0.030), vec3(0.030, 0.012, -0.012), uWarm) * pow(1.0 - l, 2.0);
      c *= mix(vec3(1.0), vec3(1.05, 0.99, 0.93), smoothstep(0.45, 0.95, l));
      float d = distance(vUv, vec2(0.5, 0.46));
      c *= 1.0 - 0.44 * smoothstep(0.40, 0.95, d);
      gl_FragColor = vec4(c, 1.0); }` });
const pass = (m, target) => { quad.material = m; renderer.setRenderTarget(target);
  renderer.render(quadScene, quadCam); };
function gradePass() {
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
  pass(compMat, null);
}

// preset: malam teal konsisten; kenangan lebih hangat (flashback)
const PRESETS = {
  malam: { bg: 0x0a1620, fog: 0x0d1c26, fogD: 0.014, top: 0x06121e, hor: 0x16303c,
    hemi: 0.42, sun: 0.5, expo: 0.98, warm: 0, tint: 0xe8d8c8 },
  kenangan: { bg: 0x1c1a24, fog: 0x2a2430, fogD: 0.011, top: 0x141428, hor: 0x4a3644,
    hemi: 0.55, sun: 0.62, expo: 1.0, warm: 1, tint: 0xf2ddc4 },
};
function applyPreset(name) {
  const p = PRESETS[name];
  scene.background.set(p.bg); scene.fog.color.set(p.fog); scene.fog.density = p.fogD;
  skyMat.uniforms.top.value.set(p.top); skyMat.uniforms.hor.value.set(p.hor);
  hemi.intensity = p.hemi; sun.intensity = p.sun;
  compMat.uniforms.uExposure.value = p.expo;
  compMat.uniforms.uWarm.value = p.warm;
  [galih, sari, hendra, wiryo, dimas, tini, dedi, painem, darma, karto, lastri, rani].forEach(ch => ch.userData.card.material.color.set(p.tint));
}

const galih = makeChar('galih', 1.75);
const sari = makeChar('sari', 1.62);
const hendra = makeChar('hendra', 1.72);
const wiryo = makeChar('wiryo', 1.66);
const dimas = makeChar('dimas', 1.18);
const tini = makeChar('tini', 1.6);
const dedi = makeChar('dedi', 1.72);
const painem = makeChar('painem', 1.58);
const darma = makeChar('darma', 1.7);
const karto = makeChar('karto', 1.7);
const lastri = makeChar('lastri', 1.6);
const rani = makeChar('rani', 1.66);


// storyboard 23 shot episode 7 Kentongan Tiga Belas Kali.
// Semua 12 warga muncul; 3 kebiasaan ditonjolkan: Galih menghitung
// (mundur saat takut), Dimas meniru kentongan, tasbih Wiryo berhenti.
// Kentongan resmi pos ronda di (2.7,1.76,16.35), pivot ayun pos.
// Dimas TIDAK terlihat sebelum kal 16. Kamera terkunci per shot.
const KENT = [2.7, 1.76, 16.35];
const crowd = (expr='worried') => ({
  galih:{pos:[0.7,0,14.7],pose:{expr,gazeX:0.7,armR:[120,60],elbowR:40}},
  dedi:{pos:[-0.8,0,15.6],pose:{expr,gazeX:0.7}},
  rani:{pos:[1.6,0,15.9],pose:{expr,gazeX:0.45}},
  sari:{pos:[-0.4,0,17.0],pose:{expr,gazeX:0.65}},
  darma:{pos:[1.3,0,17.6],pose:{expr,gazeX:0.55}},
  hendra:{pos:[-0.9,0,18.4],pose:{expr,gazeX:0.65}},
  painem:{pos:[0.9,0,19.2],pose:{expr,gazeX:0.55}},
  lastri:{pos:[-0.6,0,19.9],pose:{expr,gazeX:0.6}},
  tini:{pos:[1.5,0,20.6],pose:{expr,gazeX:0.45}},
  karto:{pos:[0.1,0,21.3],pose:{expr,gazeX:0.55}},
});
// KONTINUITAS KEHADIRAN (bos 21 Des): warga yang sudah tiba di depan
// pos TIDAK hilang di shot berikutnya. Posisi kerumunan tetap (crowd),
// pendatang baru tampil di foreground, yang lama tetap di latar,
// bertambah terus: Galih -> +Sari -> +Hendra -> +Dedi -> +Painem+Tini
// -> +Darma+Karto -> +Rani+Lastri (10) -> +Wiryo (11) -> +Dimas (12).
const SPOTS = { ...crowd(),
  wiryo:{pos:[0.35,0,18.15],pose:{expr:'worried',gazeX:0.4}},
  dimas:{pos:[2.3,0,14.9],pose:{expr:'worried',gazeX:0.3,tear:0.4}} };
const arrived = (names, expr='worried', overrides={}) => {
  const o = {};
  for (const nm of names) o[nm] = { pos: SPOTS[nm].pos,
    pose: { ...SPOTS[nm].pose, expr } };
  return { ...o, ...overrides };
};
const SHOTS = [
 { n:1, kal:'1', lokasi:'Pos ronda', kata:'tiga', swing:0.42,
   isi:'HOOK frame pertama: kentongan berayun BESAR close-up, wajah Galih takut satu frame, pos kosong, sudah bergerak.',
   sub:['Kentongan ini dipukul tiga belas kali,','padahal pos ronda kosong.'],
   cam:[-0.15,2.05,12.15], look:[2.45,1.62,16.3],
   chars:{ galih:{pos:[1.05,0,14.55],pose:{expr:'surprised',gazeX:0.8,gazeY:-0.1,tear:0.3,headTilt:0.12,armR:[110,80],elbowR:60}} } },
 { n:2, kal:'2', lokasi:'Rumah Galih', kata:'sebelas', swing:0.3,
   isi:'Galih keluar rumahnya jam sebelas malam, menoleh ke arah pos ronda jauh.',
   sub:['Pukulan pertama terdengar jam sebelas malam,','dari rumahku yang menghadap pos.'],
   cam:[-2.0,2.3,-13.2], look:[3.2,1.25,-8.6],
   chars:{ galih:{pos:[2.5,0,-8.8],pose:{expr:'worried',gazeX:-0.7,turn:-0.3,walk:{phase:0.3,amp:0.5}}} } },
 { n:3, kal:'3', lokasi:'Jalan depan pos', kata:'menghitungnya', swing:0.34,
   isi:'CLOSE-UP Galih menghitung dengan jari sambil menahan napas, kentongan berayun di belakang.',
   sub:['Aku menghitungnya sambil menahan napas,','satu, dua, tiga.'],
   cam:[-0.5,1.95,13.6], look:[1.5,1.55,15.6],
   chars:{ galih:{pos:[1.5,0,15.6],pose:{expr:'worried',gazeX:0.55,gazeY:0.35,armR:[95,105],elbowR:95,armL:[95,105],elbowL:95,headTilt:0.1}} } },
 { n:4, kal:'4', lokasi:'Jalan depan pos', kata:'mundur', swing:0.4,
   isi:'Galih mundur selangkah, menghitung mundur karena takut, kentongan tetap berayun sendiri.',
   sub:['Di pukulan ketujuh, aku mulai','menghitung mundur karena takut.'],
   cam:[-1.4,2.2,12.8], look:[1.9,1.35,16.1],
   chars:{ galih:{pos:[1.2,0,15.2],pose:{expr:'surprised',gazeX:0.75,tear:0.4,armR:[100,95],elbowR:90,walk:{phase:0.6,amp:0.4}}} } },
 { n:5, kal:'5', lokasi:'Warung Bu Sari', kata:'warung', swing:0,
   isi:'Bu Sari keluar warung membawa buku utang, Galih menoleh padanya.',
   sub:['Bu Sari keluar dari warung sambil','membawa buku utangnya.'],
   cam:[-1.6,2.2,-6.8], look:[4.6,1.2,-1.2],
   chars:{ sari:{pos:[3.0,0,-2.7],pose:{expr:'worried',gazeX:-0.6,armR:[90,100],elbowR:85,armL:[90,100],elbowL:85,walk:{phase:0.3,amp:0.6}}},
           galih:{pos:[0.5,0,-4.4],pose:{expr:'worried',gazeX:0.65,turn:0.3}} },
   show:{buku:[3.0,1.02,-2.45]} },
 { n:6, kal:'6', lokasi:'Depan pos', kata:'teh', swing:0.25,
   isi:'Pak Hendra tiba membawa gelas teh tumpah-tumpah. Galih dan Bu Sari yang sudah tiba tetap di latar depan pos.',
   sub:['Pak Hendra datang membawa teh,','tumpah sedikit tiap langkah.'],
   cam:[-4.4,3.3,10.6], look:[1.2,1.2,18.0],
   chars:arrived(['galih','sari'],'worried',{
     galih:{pos:[1.15,0,16.0],pose:{expr:'worried',gazeX:0.7,armR:[120,60],elbowR:40}},
     hendra:{pos:[-0.85,0,15.4],pose:{expr:'worried',gazeX:0.55,armR:[88,102],elbowR:80,walk:{phase:0.45,amp:0.7},bob:0.03}}}),
   show:{gelas:[-0.48,1.12,15.15], buku:[-0.78,0.85,16.8]} },
 { n:7, kal:'7', lokasi:'Depan pos', kata:'rantai', swing:0.3,
   isi:'Mas Dedi tiba, bilang bunyi rantai kendor lalu diam. Galih, Sari, Hendra tetap di latar.',
   sub:['Mas Dedi bilang itu bunyi rantai kendor,','lalu diam sendiri.'],
   cam:[-4.4,3.3,10.6], look:[1.2,1.2,18.0],
   chars:arrived(['galih','sari','hendra'],'worried',{
     galih:{pos:[1.15,0,16.0],pose:{expr:'worried',gazeX:0.7,armR:[120,60],elbowR:40}},
     dedi:{pos:[-0.85,0,15.4],pose:{expr:'worried',gazeX:0.65,armR:[140,40],elbowR:30,armL:[140,40],elbowL:30,headTilt:-0.1}}}),
   show:{buku:[-0.78,0.85,16.8], gelas:[-0.5,1.12,18.15]} },
 { n:8, kal:'8', lokasi:'Depan pos', kata:'embernya', swing:0.28,
   isi:'Bu Painem memeluk ember dan Bu Tini tiba. Galih, Sari, Hendra, Dedi tetap di latar.',
   sub:['Bu Painem memeluk embernya, Bu Tini','merapikan kerudungnya berkali-kali.'],
   cam:[-4.4,3.3,10.6], look:[1.2,1.2,18.0],
   chars:arrived(['galih','sari','hendra','dedi'],'worried',{
     galih:{pos:[1.15,0,16.0],pose:{expr:'worried',gazeX:0.7,armR:[120,60],elbowR:40}},
     dedi:{pos:[-1.55,0,17.3],pose:{expr:'worried',gazeX:0.7}},
     painem:{pos:[-0.85,0,15.4],pose:{expr:'worried',gazeX:0.5,armR:[92,108],elbowR:88,armL:[92,108],elbowL:88}},
     tini:{pos:[0.35,0,16.2],pose:{expr:'worried',gazeX:0.4,armR:[60,120],elbowR:110,headTilt:0.12}}}),
   show:{ember:[-0.85,0.95,15.05], buku:[-0.78,0.85,16.8], gelas:[-0.5,1.12,18.15]} },
 { n:9, kal:'9', lokasi:'Depan pos dari gang timur', kata:'sungai', swing:0.28,
   isi:'Pak Darma dan Pak Karto tiba dari arah sungai, senter Karto mati. Enam warga yang sudah tiba tetap di latar.',
   sub:['Pak Darma dan Pak Karto datang dari','arah sungai, senternya mati.'],
   cam:[-4.4,3.3,10.6], look:[1.2,1.2,18.0],
   chars:arrived(['galih','sari','hendra','dedi','painem','tini'],'worried',{
     galih:{pos:[1.15,0,16.0],pose:{expr:'worried',gazeX:0.7,armR:[120,60],elbowR:40}},
     dedi:{pos:[-1.55,0,17.3],pose:{expr:'worried',gazeX:0.7}},
     darma:{pos:[-0.85,0,15.4],pose:{expr:'worried',gazeX:0.5,walk:{phase:0.35,amp:0.65}}},
     karto:{pos:[0.35,0,16.2],pose:{expr:'worried',gazeX:0.45,gazeY:0.4,armR:[95,85],elbowR:60,walk:{phase:0.6,amp:0.65}}}}),
   show:{senterMati:[-0.02,1.05,15.95], ember:[0.9,0.95,18.85], buku:[-0.78,0.85,16.8], gelas:[-0.5,1.12,18.15]} },
 { n:10, kal:'10', lokasi:'Depan pos', kata:'berayun', swing:0.45,
   isi:'Sepuluh warga berdiri setengah lingkaran depan pos, kentongan berayun sendiri di depan mereka. Wiryo dan Dimas belum muncul.',
   sub:['Kami semua berdiri di depan pos, dan','kentongannya berayun sendiri.'],
   cam:[-4.4,3.3,10.6], look:[1.2,1.2,18.0],
   chars:crowd(),
   show:{buku:[-0.78,0.85,16.8], gelas:[-0.5,1.12,18.15], ember:[0.9,0.95,18.85], senterMati:[-0.3,1.05,21.05]} },
 { n:11, kal:'11', lokasi:'Pos ronda', kata:'tok', swing:0.5,
   isi:'INSERT kentongan close-up berayun, tidak ada tangan, tidak ada tali ditarik. Wajah Galih tepi frame.',
   sub:['Tidak ada tangan, tidak ada tali yang','ditarik, hanya bunyi tok, tok, tok.'],
   cam:[1.15,1.9,14.35], look:[2.7,1.72,16.35],
   chars:{ galih:{pos:[1.7,0,15.5],pose:{expr:'surprised',gazeX:0.8,tear:0.35}} } },
 { n:12, kal:'12', lokasi:'Depan pos', kata:'tasbihnya', swing:0.3,
   isi:'Pak Wiryo datang paling akhir, tasbihnya berhenti berputar. Sepuluh warga yang sudah tiba tetap di latar (11 orang).',
   sub:['Pak Wiryo datang paling akhir,','tasbihnya berhenti berputar.'],
   cam:[-4.4,3.3,10.6], look:[1.2,1.2,18.0],
   chars:arrived(['galih','dedi','rani','sari','darma','hendra','painem','lastri','tini','karto'],'worried',{
     dedi:{pos:[-1.55,0,17.3],pose:{expr:'worried',gazeX:0.7}},
     galih:{pos:[1.15,0,16.0],pose:{expr:'worried',gazeX:0.5,armR:[120,60],elbowR:40}},
     wiryo:{pos:[-0.85,0,15.4],pose:{expr:'worried',gazeX:-0.5,gazeY:0.3,armR:[92,100],elbowR:82,walk:{phase:0.25,amp:0.5}}}}),
   show:{tasbih:[-1.22,1.05,15.15], buku:[-0.78,0.85,16.8], gelas:[-0.5,1.12,18.15], ember:[0.9,0.95,18.85]} },
 { n:13, kal:'13', lokasi:'Depan pos', kata:'tasbih', swing:0.22,
   isi:'Semua warga menatap tasbih Pak Wiryo di tengah, bukan kentongannya.',
   sub:['Semua orang menatap tasbih itu,','bukan kentongannya.'],
   cam:[-4.4,3.3,10.6], look:[1.2,1.2,18.0],
   chars:{ ...crowd(), wiryo:{pos:[0.35,0,18.15],pose:{expr:'worried',gazeX:-0.3,gazeY:0.35,armR:[92,100],elbowR:82}} },
   show:{tasbih:[-0.05,1.05,17.9]} },
 { n:14, kal:'14', lokasi:'Depan pos', kata:'jatuh', swing:0.05,
   isi:'Pukulan ketiga belas berhenti, tasbih Pak Wiryo jatuh di paving, semua membeku.',
   sub:['Pukulan ketiga belas berhenti tepat saat','tasbih Pak Wiryo jatuh.'],
   cam:[-2.2,2.4,13.4], look:[1.7,1.1,17.4],
   chars:{ ...crowd('surprised'), wiryo:{pos:[0.35,0,18.15],pose:{expr:'surprised',gazeX:-0.3,gazeY:0.6,armR:[110,60],elbowR:40}} },
   show:{tasbih:[-0.05,0.22,17.65]} },
 { n:15, kal:'15', lokasi:'Depan pos', kata:'tawa', swing:0,
   isi:'Sebelas warga menoleh ke belakang pos mendengar suara kecil menahan tawa. Dimas belum terlihat.',
   sub:['Lalu dari belakang pos terdengar','suara kecil menahan tawa.'],
   cam:[-4.4,3.3,10.6], look:[1.2,1.2,18.0],
   chars:arrived(['galih','dedi','rani','sari','darma','hendra','painem','lastri','tini','karto','wiryo'],'surprised'),
   show:{tasbih:[-0.05,1.05,17.9], buku:[-0.78,0.85,16.8], gelas:[-0.5,1.12,18.15], ember:[0.9,0.95,18.85]} },
 { n:16, kal:'16', lokasi:'Depan pos', kata:'Dimas', swing:0,
   isi:'Dimas keluar dari belakang pos memegang pemukul, wajah pucat. Sebelas warga tetap di latar (12 orang).',
   sub:['Dimas keluar sambil memegang pemukul','kentongan, wajahnya pucat.'],
   cam:[-4.4,3.3,10.6], look:[1.2,1.2,18.0],
   chars:arrived(['galih','dedi','rani','sari','darma','hendra','painem','lastri','tini','karto','wiryo'],'surprised',{
     dedi:{pos:[-1.55,0,17.3],pose:{expr:'surprised',gazeX:0.7}},
     galih:{pos:[1.15,0,16.0],pose:{expr:'surprised',gazeX:0.5,armR:[120,60],elbowR:40}},
     dimas:{pos:[-0.85,0,15.4],pose:{expr:'worried',tear:0.4,gazeX:-0.65,armR:[95,85],elbowR:65,walk:{phase:0.3,amp:0.45}}}}),
   show:{pemukul:[-1.22,0.95,15.15], tasbih:[-0.05,1.05,17.9]} },
 { n:17, kal:'17', lokasi:'Depan pos', kata:'meniru', swing:0,
   isi:'Dimas meniru suara kentongan dengan mulutnya, sebelas warga lain tetap menatapnya dari latar.',
   sub:['Ia bilang ia berlatih meniru suara','kentongan buat lomba di sekolah.'],
   cam:[-4.4,3.3,10.6], look:[1.2,1.2,18.0],
   chars:arrived(['galih','dedi','rani','sari','darma','hendra','painem','lastri','tini','karto','wiryo'],'worried',{
     dedi:{pos:[-1.55,0,17.3],pose:{expr:'worried',gazeX:0.7}},
     galih:{pos:[1.15,0,16.0],pose:{expr:'worried',gazeX:0.5,armR:[120,60],elbowR:40}},
     dimas:{pos:[-0.85,0,15.4],pose:{expr:'worried',gazeX:-0.6,mouthOpen:0.55,mouthShape:'a',armR:[95,85],elbowR:65}}}),
   show:{pemukul:[-1.22,0.95,15.15], tasbih:[-0.05,1.05,17.9]} },
 { n:18, kal:'18', lokasi:'Depan pos', kata:'tiga', swing:0.12,
   isi:'Dimas bersumpah baru memukul tiga kali, Galih menghitung lagi. Semua 12 warga tetap hadir.',
   sub:['Tapi ia bersumpah baru memukul tiga kali,','sisanya bukan dia.'],
   cam:[-4.4,3.3,10.6], look:[1.2,1.2,18.0],
   chars:arrived(['dedi','rani','sari','darma','hendra','painem','lastri','tini','karto','wiryo'],'surprised',{
     dedi:{pos:[-1.55,0,17.3],pose:{expr:'surprised',gazeX:0.7}},
     dimas:{pos:[-0.85,0,15.4],pose:{expr:'sad',tear:0.6,gazeX:-0.6,armR:[70,130],elbowR:100}},
     galih:{pos:[0.45,0,16.3],pose:{expr:'surprised',gazeX:0.7,armR:[95,105],elbowR:95,headTilt:0.1}}}),
   show:{pemukul:[-1.22,0.95,15.15], tasbih:[-0.05,1.05,17.9]} },
 { n:19, kal:'19', lokasi:'Depan pos', kata:'berayun', swing:0.18,
   isi:'Semua menatap kentongan lagi, ia berayun satu kali pelan sendiri.',
   sub:['Kami menatap kentongan itu lagi, dan ia','berayun satu kali pelan.'],
   cam:[-4.4,3.3,10.6], look:[1.2,1.2,18.0],
   chars:{ ...crowd('surprised'),
     wiryo:{pos:[0.35,0,18.15],pose:{expr:'worried',gazeX:0.4}},
     dimas:{pos:[2.3,0,14.9],pose:{expr:'surprised',gazeX:0.3,tear:0.4}} } },
 { n:20, kal:'20-21', lokasi:'Depan pos', kata:'tersenyum', swing:0.08,
   isi:'Pak Wiryo memungut tasbihnya dan tersenyum, semua 12 warga tetap hadir dan mulai lega.',
   sub:['Pak Wiryo memungut tasbihnya, lalu','tersenyum pertama kali malam itu.'],
   cam:[-4.4,3.3,10.6], look:[1.2,1.2,18.0],
   chars:arrived(['galih','dedi','rani','sari','darma','hendra','painem','lastri','tini','karto'],'smile',{
     dedi:{pos:[-1.55,0,17.3],pose:{expr:'smile',gazeX:0.7}},
     galih:{pos:[1.15,0,16.0],pose:{expr:'smile',gazeX:0.5,armR:[120,60],elbowR:40}},
     wiryo:{pos:[-0.85,0,15.4],pose:{expr:'smile',gazeX:-0.45,armR:[92,100],elbowR:82,headTilt:-0.06}},
     dimas:{pos:[0.45,0,16.3],pose:{expr:'sad',tear:0.35,gazeX:-0.55}}}),
   show:{tasbih:[-1.22,1.05,15.15], buku:[-0.78,0.85,16.8], gelas:[-0.5,1.12,18.15], ember:[0.9,0.95,18.85]} },
 { n:21, kal:'22', lokasi:'Depan pos', kata:'menunggu', swing:0.05,
   isi:'Semua warga hangat di depan pos, jendela rumah menyala, bukan tanda bahaya tapi tanda ada yang menunggu.',
   sub:['Bukan tanda bahaya, tapi tanda ada','yang menunggu di rumah.'],
   cam:[-4.4,3.3,10.6], look:[1.2,1.2,18.0],
   chars:{ ...crowd('smile'),
     wiryo:{pos:[0.35,0,18.15],pose:{expr:'smile',gazeX:-0.3}},
     dimas:{pos:[2.3,0,14.9],pose:{expr:'smile',gazeX:-0.2}} } },
 { n:22, kal:'23', lokasi:'Jalan pulang', kata:'bersama', swing:0,
   isi:'Semua warga pulang bersama menyusuri jalan, tidak ada yang berjalan sendiri.',
   sub:['Malam itu kami pulang bersama, tidak','ada yang berjalan sendiri.'],
   cam:[-2.6,2.7,3.2], look:[1.2,1.2,9.5],
   chars:{
     galih:{pos:[0.6,0,9.8],pose:{expr:'smile',gazeX:-0.5,turn:-0.25,walk:{phase:0.3,amp:0.7}}},
     wiryo:{pos:[1.5,0,10.6],pose:{expr:'smile',gazeX:-0.45,walk:{phase:0.55,amp:0.6}}},
     dimas:{pos:[0.1,0,11.2],pose:{expr:'smile',gazeX:-0.4,walk:{phase:0.7,amp:0.8}}},
     sari:{pos:[-0.7,0,10.4],pose:{expr:'smile',gazeX:-0.35,walk:{phase:0.2,amp:0.65}}},
     hendra:{pos:[1.9,0,11.9],pose:{expr:'smile',gazeX:-0.4,walk:{phase:0.45,amp:0.65}}},
     dedi:{pos:[-1.1,0,12.0],pose:{expr:'smile',gazeX:-0.3,walk:{phase:0.6,amp:0.7}}},
     painem:{pos:[0.8,0,12.7],pose:{expr:'smile',gazeX:-0.4,walk:{phase:0.35,amp:0.6}}},
     tini:{pos:[2.1,0,13.2],pose:{expr:'smile',gazeX:-0.35,walk:{phase:0.5,amp:0.65}}},
     darma:{pos:[-0.9,0,13.6],pose:{expr:'smile',gazeX:-0.3,walk:{phase:0.25,amp:0.65}}},
     karto:{pos:[1.2,0,14.2],pose:{expr:'smile',gazeX:-0.35,walk:{phase:0.65,amp:0.65}}},
     lastri:{pos:[-1.3,0,14.8],pose:{expr:'smile',gazeX:-0.25,walk:{phase:0.4,amp:0.6}}},
     rani:{pos:[2.3,0,14.9],pose:{expr:'smile',gazeX:-0.3,walk:{phase:0.3,amp:0.7}}},
   } },
 { n:23, kal:'24-25', lokasi:'Rumah Galih', kata:'pulang', swing:0.06,
   isi:'Galih sampai pintu rumahnya menghitung langkah berhenti di tiga belas, tersenyum. Penutup hangat.',
   sub:['Sejak malam itu, kalau kentongan berbunyi,','kami tidak takut lagi, kami pulang.'],
   cam:[-1.4,2.15,-13.4], look:[3.0,1.3,-8.9],
   chars:{ galih:{pos:[2.7,0,-9.0],pose:{expr:'smile',gazeX:-0.55,armR:[95,105],elbowR:95,headTilt:-0.06}} } },
];

const CHARS = { galih, sari, hendra, wiryo, dimas, tini, dedi, painem, darma, karto, lastri, rani };
const PROPS = { buku, gelas, ember, tasbih, pemukul, senterMati };
function applyShot(shot) {
  applyPreset('malam');
  camera.position.set(...shot.cam);
  camera.lookAt(...shot.look);
  sun.position.set(shot.look[0] - 18, 26, shot.look[2] - 10);
  sun.target.position.set(shot.look[0], 0, shot.look[2]);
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
  senter.visible = false; sandal.visible = false; nampan.visible = false;
  for (const [name, pr] of Object.entries(PROPS)) {
    pr.visible = !!shot.show?.[name];
    if (shot.show?.[name]) { pr.position.set(...shot.show[name]); pr.scale.setScalar(name==='tasbih'?1.7:1); }
  }
  if (pos.kentonganPivot) pos.kentonganPivot.rotation.z = shot.swing || 0;
  drawSubtitle(shot.sub.filter(Boolean), shot.kata);
  jembatan.update(1.3);
  gradePass();
}
window.SHOTS = SHOTS.map(s => ({ n: s.n, kal: s.kal, lokasi: s.lokasi, kata: s.kata, isi: s.isi, sub: s.sub,
  warga: Object.keys(s.chars) }));
window.renderShot = n => {
  const t0 = performance.now();
  applyShot(SHOTS[n - 1]);
  return { ms: performance.now() - t0, shot: n };
};
applyShot(SHOTS[0]);
window.ready = true;

// ---- PROOF SATU ADEGAN ep7 kal 10-14 (kentongan + tasbih Wiryo) ----
// VO bos segmen VO 41,10-64,70 dtk (output-seek, transkrip terverifikasi
// faster-whisper = kal10-14 persis). Proof t = t VO - 41,10, durasi
// 23,6 dtk, 708 frame @30fps. Timing kata forced-alignment faster-whisper
// small + koreksi onset energi (whisper bias awal di kal10-11).
// Kamera TERKUNCI per sub-shot, warga KUMULATIF tidak hilang:
// A kal10 = 10 warga, B kal11 insert kentongan (Galih tepi frame),
// C kal12-14 = 10 + Wiryo (11) kontinu tanpa potong, tasbih jatuh.
// Wiryo tetap di posisi tiba foreground (tidak teleport ke tengah
// seperti still 13) supaya tasbih terbaca; kamera kerumunan digeser
// sedikit dari still supaya kentongan berayun terlihat.
const SUBS7 = {
  10:['Kami semua berdiri di depan pos, dan','kentongannya berayun sendiri.'],
  11:['Tidak ada tangan, tidak ada tali yang','ditarik, hanya bunyi tok, tok, tok.'],
  12:['Pak Wiryo datang paling akhir,','tasbihnya berhenti berputar.'],
  13:['Semua orang menatap tasbih itu,','bukan kentongannya.'],
  14:['Pukulan ketiga belas berhenti tepat saat','tasbih Pak Wiryo jatuh.']};
const KAL_T7 = [[0.32,4.02,10],[4.88,11.38,11],[12.28,15.40,12],
  [16.18,18.86,13],[19.72,22.80,14]];
const WORDS7 = [
  [0.32,0.72,'kami'],[0.72,0.98,'semua'],[0.98,1.38,'berdiri'],
  [1.38,1.52,'di'],[1.52,1.78,'depan'],[1.78,2.02,'pos'],
  [2.46,2.80,'dan'],[2.80,3.30,'kentongannya'],[3.30,3.74,'berayun'],
  [3.74,4.02,'sendiri'],
  [4.88,5.28,'tidak'],[5.28,5.44,'ada'],[5.44,5.86,'tangan'],
  [6.28,6.46,'tidak'],[6.46,6.70,'ada'],[6.70,7.00,'tali'],
  [7.00,7.08,'yang'],[7.08,7.54,'ditarik'],[8.06,8.36,'hanya'],
  [8.36,8.68,'bunyi'],[9.12,9.32,'tok'],[10.03,10.30,'tok'],
  [10.98,11.38,'tok'],
  [12.28,12.48,'pak'],[12.48,12.76,'wiryo'],[12.76,13.04,'datang'],
  [13.04,13.22,'paling'],[13.22,13.50,'akhir'],[14.12,14.58,'tasbihnya'],
  [14.58,14.90,'berhenti'],[14.90,15.40,'berputar'],
  [16.18,16.44,'semua'],[16.44,16.62,'orang'],[16.62,17.02,'menatap'],
  [17.02,17.32,'tasbih'],[17.32,17.54,'itu'],[17.98,18.26,'bukan'],
  [18.26,18.86,'kentongannya'],
  [19.72,20.06,'pukulan'],[20.06,20.32,'ketiga'],[20.32,20.58,'belas'],
  [20.58,21.10,'berhenti'],[21.10,21.50,'tepat'],[21.50,21.64,'saat'],
  [21.64,22.02,'tasbih'],[22.02,22.20,'pak'],[22.20,22.42,'wiryo'],
  [22.42,22.80,'jatuh']];
window.TOTAL_FRAMES = 708; // 23,6 dtk @30fps
const smoother7 = x => { x = Math.min(1, Math.max(0, x)); return x*x*x*(x*(x*6-15)+10); };
const seg7 = (t, a, b) => smoother7((t - a) / (b - a));
const lerp7 = (a, b, k) => a + (b - a) * k;
for (const ch of Object.values(CHARS)) {
  const orig = ch.userData.setPose; let lastKey = '';
  ch.userData.setPose = o => {
    const key = JSON.stringify(o, (k, v) => typeof v === 'number' ? Math.round(v*20)/20 : v);
    if (key !== lastKey) { lastKey = key; orig(o); }
  };
}
const CROWD10 = ['galih','dedi','rani','sari','darma','hendra','painem','lastri','tini','karto'];
const CAM_CROWD = { cam:[-3.6,3.0,11.2], look:[1.3,1.25,17.6] };
const CAM_INSERT = { cam:[1.0,1.95,14.1], look:[2.7,1.7,16.35] };
const CUTS7 = [4.88, 12.28];
let lastSubKey7 = '';
function swingAmp(t) {
  if (t < 3.30) return 0.05;                                  // hampir diam
  if (t < 4.88) return lerp7(0.05, 0.40, seg7(t, 3.30, 3.95)); // "berayun"
  if (t < 12.28) return 0.45;                                 // insert tok
  if (t < 20.06) return lerp7(0.34, 0.17, seg7(t, 12.28, 19.72));
  if (t < 22.42) return lerp7(0.17, 0.40, seg7(t, 20.06, 20.58)); // pukulan 13
  return 0.40 * Math.exp(-(t - 22.42) * 2.6) + 0.012;         // berhenti saat jatuh
}
window.renderFrame = frame => {
  const t0 = performance.now();
  const t = Math.min(frame / 30, 23.59);
  const si = t < 4.88 ? 0 : (t < 12.28 ? 1 : 2);
  const shot = si === 1 ? CAM_INSERT : CAM_CROWD;
  applyPreset('malam');
  // push-in sangat pelan saat menatap tasbih -> jatuh (kamera tetap terkunci arah)
  const push = si === 2 ? 0.055 * seg7(t, 16.62, 22.42) : 0;
  camera.position.set(
    lerp7(shot.cam[0], shot.look[0], push), lerp7(shot.cam[1], shot.look[1], push),
    lerp7(shot.cam[2], shot.look[2], push));
  camera.lookAt(...shot.look);
  sun.position.set(shot.look[0] - 18, 26, shot.look[2] - 10);
  sun.target.position.set(shot.look[0], 0, shot.look[2]);
  for (const ch of Object.values(CHARS)) ch.visible = false;
  senter.visible = false; sandal.visible = false; nampan.visible = false;
  for (const pr of Object.values(PROPS)) pr.visible = false;
  // kentongan berayun: fase selaras tok (tok di perlintasan nol, arah berbalik)
  if (pos.kentonganPivot)
    pos.kentonganPivot.rotation.z = swingAmp(t) * Math.sin(2 * Math.PI * (t - 9.12) / 1.86);
  const blinkOf = (i) => ((t + i * 0.77) % 3.9) < 0.13 ? 1 : 0;
  const faceCam = ch => { ch.userData.card.rotation.y = Math.atan2(
    camera.position.x - ch.position.x, camera.position.z - ch.position.z); };
  const surprise = seg7(t, 20.06, 20.35);       // "ketiga belas"
  const stare = seg7(t, 16.62, 17.05);          // "menatap" -> semua ke tasbih
  if (si === 1) {
    // INSERT: kentongan besar berayun, TIDAK ada tangan/tali ditarik,
    // pemukul tergantung diam, Galih tepi frame menatap kentongan.
    galih.visible = true;
    galih.position.set(1.28, 0, 15.15);
    const tokKick = Math.max(seg7(t,9.12,9.3)*(1-seg7(t,9.5,10.0)),
      seg7(t,10.03,10.2)*(1-seg7(t,10.4,10.9)), seg7(t,10.98,11.15));
    galih.userData.setPose({ expr: tokKick > 0.4 ? 'surprised' : 'worried',
      gazeX: 0.8, gazeY: -0.05, blink: blinkOf(0), tear: 0.3 + 0.2 * tokKick,
      headTilt: 0.10 + 0.05 * tokKick });
    faceCam(galih);
  } else {
    // kerumunan kumulatif: 10 warga (A) / 10 + Wiryo (C), tidak ada yang hilang
    CROWD10.forEach((nm, i) => {
      const ch = CHARS[nm], spot = SPOTS[nm];
      ch.visible = true;
      // shot 12 still: Dedi/Galih geser supaya Wiryo foreground tidak menumpuk
      if (si === 2 && nm === 'dedi') ch.position.set(-1.55, 0, 17.3);
      else if (si === 2 && nm === 'galih') ch.position.set(1.15, 0, 16.0);
      else ch.position.set(...spot.pos);
      const base = { ...spot.pose };
      const gazeKent = base.gazeX ?? 0.55;
      const expr = surprise > 0.5 ? 'surprised'
        : (nm === 'galih' && t >= 3.30 && t < 4.88 ? 'surprised' : 'worried');
      ch.userData.setPose({ ...base, expr, blink: blinkOf(i),
        gazeX: lerp7(gazeKent, -0.55, stare),
        gazeY: lerp7(0, 0.38, stare) + 0.25 * seg7(t, 22.42, 22.8),
        headTilt: (base.headTilt || 0) + lerp7(0, -0.09, stare),
        bob: 0.012 * Math.sin(t * 1.7 + i * 1.3) * (1 - surprise) });
      faceCam(ch);
    });
    // prop pemilik ikut kumulatif
    buku.visible = true; buku.position.set(-0.78, 0.85, 16.8);
    gelas.visible = true; gelas.position.set(-0.5, 1.12, 18.15);
    ember.visible = true; ember.position.set(0.9, 0.95, 18.85);
    senterMati.visible = true; senterMati.position.set(-0.3, 1.05, 21.05);
    if (si === 2) {
      // Pak Wiryo datang paling akhir (masuk saat namanya disebut),
      // tasbih berputar lalu BERHENTI tepat kata "berhenti" 14,58,
      // JATUH tepat kata "jatuh" 22,42.
      const kin = seg7(t, 12.28, 13.55);
      const wx = lerp7(-2.35, -0.85, kin), wz = lerp7(17.6, 15.4, kin);
      wiryo.visible = true;
      wiryo.position.set(wx, Math.abs(Math.sin(kin * 9)) * 0.03 * (1 - kin), wz);
      const stopK = seg7(t, 14.58, 14.75);
      wiryo.userData.setPose({ expr: surprise > 0.5 ? 'surprised' : 'worried',
        gazeX: lerp7(-0.35, -0.45, stopK), gazeY: lerp7(0.05, 0.45, stopK)
          + 0.3 * seg7(t, 22.42, 22.8),
        blink: blinkOf(5), headTilt: 0.08 * stopK,
        armR: [92, 100 - 45 * seg7(t, 22.42, 22.75)], elbowR: 82 - 40 * seg7(t, 22.42, 22.75),
        walk: kin < 1 ? { phase: kin * 4.2, amp: 0.55 * (1 - kin) } : null });
      faceCam(wiryo);
      tasbih.visible = true; tasbih.scale.setScalar(1.35);
      const spinAngle = t < 14.58 ? t * 2.4 : 14.58 * 2.4; // berhenti berputar
      const fall = seg7(t, 22.42, 22.80);
      const bounce = fall >= 1 ? 0.045 * Math.exp(-(t - 22.80) * 7)
        * Math.abs(Math.sin((t - 22.80) * 16)) : 0;
      tasbih.position.set(
        wx - 0.58 - 0.22 * fall,
        lerp7(0.98 + 0.03 * Math.sin(t * 4.8) * (1 - stopK), 0.17, fall * fall) + bounce,
        wz - 0.30 - 0.45 * fall);
      tasbih.rotation.set(1.25 * fall, 0.3 * fall, spinAngle * (1 - fall));
    }
  }
  const kalEntry = KAL_T7.find(([a, b]) => t >= a - 0.55 && t < b + 0.55);
  const active = WORDS7.find(([a, b]) => t >= a && t < b);
  const subKey = `${kalEntry ? kalEntry[2] : 0}|${active ? active[2] + active[0] : ''}`;
  if (subKey !== lastSubKey7) {
    lastSubKey7 = subKey;
    drawSubtitle(kalEntry ? SUBS7[kalEntry[2]] : [], active ? active[2] : null);
  }
  let dip = 0;
  for (const ct of CUTS7) dip = Math.max(dip, 1 - Math.abs(t - ct) / 0.13);
  if (dip > 0) compMat.uniforms.uExposure.value *= (1 - 0.38 * Math.max(0, dip));
  jembatan.update(t * 0.7);
  gradePass();
  return { ms: performance.now() - t0, t, shot: si + 1,
    warga: si === 0 ? 10 : (si === 1 ? 1 : 11) };
};
