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
import { drawChar4, CHAR4_CANVAS } from './char4-v2.js';
import { drawGalihBack } from './backview.js';
import { buildWarung } from './warung.js';
import { buildPosRonda } from './pos-ronda-v2.js';
import { buildMusala } from './musala.js';
import { buildJembatan, deckYAt } from './jembatan.js';
import { buildRumahWarga, buildPagarWarga } from './rumah-warga.js';
import { brickTexture, pavingTexture } from './textures.js';
import { yardTexture } from './textures.js';
import { EP7V2_TIMING } from './timing-ep7-v2.js';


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
sun.shadow.mapSize.set(1024, 1024);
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
{ const b=new THREE.Mesh(new THREE.CylinderGeometry(0.19,0.15,0.34,14),mat(0x3f8fb5,0.7)); ember.add(b);
  const w=new THREE.Mesh(new THREE.CircleGeometry(0.17,14),mat(0x3a6a8a,0.25));
  w.rotation.x=-Math.PI/2; w.position.y=0.16; ember.add(w); }
const tasbih=new THREE.Group(); scene.add(tasbih);
{ for(let i=0;i<16;i++){const a=i/16*Math.PI*2;
    const bead=new THREE.Mesh(new THREE.SphereGeometry(0.028,8,8),mat(0x6a3a1e,0.5));
    bead.position.set(Math.cos(a)*0.13,Math.sin(a)*0.17,0); tasbih.add(bead);} }
const pemukul=new THREE.Group(); scene.add(pemukul);
{ const st=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.04,0.5,10),mat(0xc9a86a,0.8));
  st.rotation.z=0.5; pemukul.add(st);
  const knob=new THREE.Mesh(new THREE.SphereGeometry(0.05,10,10),mat(0xa37f52,0.8));
  knob.position.set(0.12,0.22,0); pemukul.add(knob); }
// TIDAK ada tangan 3D terpisah (koreksi bos 21 Des 19:59): semua
// prop digambar di kartu karakter, digenggam tangan kartunya sendiri
// (holdProp di char4-v2.js), datang berbarengan dengan pemiliknya.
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
    mouth: o.mouthOpen !== undefined ? o.mouthOpen : null, mouthShape: o.mouthShape || 'a', noProp: o.noProp,
    holdL: o.holdL, holdR: o.holdR, propPhase: o.propPhase, propTilt: o.propTilt });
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
function makeChar(who, h, opts = {}) {
  const tex = new THREE.CanvasTexture(charCanvas({ who }));
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(
    h * CHAR4_CANVAS.width / CHAR4_CANVAS.designHeight,
    h * CHAR4_CANVAS.height / CHAR4_CANVAS.designHeight),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true,
      alphaTest: opts.ghost ? 0.04 : 0.45, opacity: opts.ghost ? 0.55 : 1,
      color: opts.ghost ? 0xbfe0f2 : 0xe8d8c8, depthWrite: !opts.ghost,
      fog: false, toneMapped: false, side: THREE.DoubleSide }));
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
  soft.visible = !opts.ghost; // hantu tanpa bayangan tanah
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
  senja: { bg: 0x2a1e22, fog: 0x4a3230, fogD: 0.010, top: 0x2c2438, hor: 0xb06a44,
    hemi: 0.72, sun: 0.85, expo: 1.04, warm: 1, tint: 0xf6dfba },
};
function applyPreset(name) {
  const p = PRESETS[name];
  scene.background.set(p.bg); scene.fog.color.set(p.fog); scene.fog.density = p.fogD;
  skyMat.uniforms.top.value.set(p.top); skyMat.uniforms.hor.value.set(p.hor);
  hemi.intensity = p.hemi; sun.intensity = p.sun;
  compMat.uniforms.uExposure.value = p.expo;
  compMat.uniforms.uWarm.value = p.warm;
  [galih, sari, hendra, painem, wiryo, dimas, sastroMuda].forEach(ch => ch.userData.card.material.color.set(p.tint));
}

const galih = makeChar('galih', 1.75);
const sari = makeChar('sari', 1.62);
const hendra = makeChar('hendra', 1.72);
const painem = makeChar('painem', 1.58);
const wiryo = makeChar('wiryo', 1.66);
const dimas = makeChar('dimas', 1.18);
const sastro = makeChar('sastro', 1.70, { ghost: true });
const sastroMuda = makeChar('sastroMuda', 1.72);


// storyboard 23 shot episode 7 Kentongan v2 (naskah 23 baris, VO baru).
// Cast HANYA 6: Galih, Bu Sari, Pak Hendra, Bu Painem, Pak Wiryo,
// Dimas + hantu Pak Sastro (ayah Wiryo, penjaga ronda dulu).
// Warga lain v1 (Dedi/Tini/Darma/Karto/Rani/Lastri) dihapus semua.
// Hantu TIDAK terlihat sebelum shot 17; Dimas tidak sebelum shot 14.
// Kontinuitas kumulatif: Galih -> +Sari (5) -> +Hendra (6) ->
// +Painem (7) -> +Wiryo (10) -> +Dimas (14); yang sudah tiba tetap
// ada di shot berikutnya (pengecualian: shot 2-4 Galih sendiri sebelum
// warga tiba, shot 22 Galih pulang ke rumahnya, shot 19 kilas balik).
// Kentongan resmi pos ronda di (2.7,1.76,16.35). Hantu berdiri di
// panggung pos (3.45,0.55,16.75) di belakang kentongan, tidak tembus
// tiang/dinding. Kamera terkunci per shot, subtitle kalimat utuh.
const KENT = [2.7, 1.76, 16.35];
const GHOST_POS = [3.6, 0.55, 17.15];
const SPOTS = {
  galih:{pos:[0.76,0,16.11],pose:{gazeX:0.7,armR:[120,60],elbowR:40}},
  sari:{pos:[0.45,0,17.15],pose:{gazeX:0.65}},
  hendra:{pos:[-0.52,0,17.56],pose:{gazeX:0.65}},
  painem:{pos:[0.04,0,18.14],pose:{gazeX:0.55}},
  wiryo:{pos:[-0.40,0,16.79],pose:{gazeX:0.4}},
  dimas:{pos:[0.03,0,15.91],pose:{gazeX:0.3,tear:0.4,noProp:true}},
};
const arrived = (names, expr='worried', overrides={}) => {
  const o = {};
  for (const nm of names) o[nm] = { pos: SPOTS[nm].pos,
    pose: { ...SPOTS[nm].pose, expr } };
  return { ...o, ...overrides };
};
const CAM_CROWD = [-4.55,3.35,10.2], LOOK_CROWD = [0.85,1.2,17.0];
const PROPS_CROWD = { buku:[0.13,0.85,16.95], gelas:[-0.2,1.1,17.35], ember:[0.04,0.8,17.9] };
const SHOTS = [
 { n:1, kal:'1', lokasi:'Pos ronda', kata:'tiga', swing:0.42,
   isi:'HOOK frame pertama: kentongan berayun BESAR close-up, wajah Galih takut satu frame, posnya kosong, sudah bergerak.',
   sub:['Kentongan ini dipukul tiga belas kali.','Posnya kosong.'],
   cam:[-0.15,2.05,12.15], look:[2.45,1.62,16.3],
   chars:{ galih:{pos:[1.05,0,14.55],pose:{expr:'surprised',gazeX:0.8,gazeY:-0.1,tear:0.3,headTilt:0.12,armR:[110,80],elbowR:60}} } },
 { n:2, kal:'2', lokasi:'Rumah Galih', kata:'sebelas', swing:0.3,
   isi:'Pukulan pertama jam sebelas malam, Galih keluar rumahnya yang menghadap pos, menoleh ke arah pos.',
   sub:['Pukulan pertama jam sebelas malam,','dari rumahku menghadap pos.'],
   cam:[-2.0,2.3,-13.2], look:[3.2,1.25,-8.6],
   chars:{ galih:{pos:[2.5,0,-8.8],pose:{expr:'worried',gazeX:-0.7,turn:-0.3,walk:{phase:0.3,amp:0.5}}} } },
 { n:3, kal:'3', lokasi:'Jalan depan pos', kata:'menghitung', swing:0.34,
   isi:'CLOSE-UP Galih menghitung dengan jari sambil menahan napas, kentongan berayun di belakang.',
   sub:['Aku menghitung sambil menahan napas,','satu, dua, tiga.'],
   cam:[-0.5,1.95,13.6], look:[1.5,1.55,15.6],
   chars:{ galih:{pos:[1.5,0,15.6],pose:{expr:'worried',gazeX:0.55,gazeY:0.35,armR:[95,105],elbowR:95,armL:[95,105],elbowL:95,headTilt:0.1}} } },
 { n:4, kal:'4', lokasi:'Jalan depan pos', kata:'mundur', swing:0.4,
   isi:'Di pukulan ketujuh Galih mundur selangkah, menghitung mundur karena takut.',
   sub:['Di pukulan ketujuh, aku menghitung','mundur karena takut.'],
   cam:[-1.4,2.2,12.8], look:[1.9,1.35,16.1],
   chars:{ galih:{pos:[1.2,0,15.2],pose:{expr:'surprised',gazeX:0.75,tear:0.4,armR:[100,95],elbowR:90,walk:{phase:0.6,amp:0.4}}} } },
 { n:5, kal:'5', lokasi:'Warung Bu Sari', kata:'utangnya', swing:0,
   isi:'Bu Sari keluar membawa buku utangnya, Galih menoleh padanya; kentongan memukul lagi (di luar frame, arah pos).',
   sub:['Bu Sari keluar membawa buku utangnya,','kentongan memukul lagi.'],
   cam:[-1.6,2.2,-6.8], look:[4.6,1.2,-1.2],
   chars:{ sari:{pos:[3.0,0,-2.7],pose:{expr:'worried',gazeX:-0.6,armR:[90,100],elbowR:85,armL:[90,100],elbowL:85,walk:{phase:0.3,amp:0.6}}},
           galih:{pos:[0.5,0,-4.4],pose:{expr:'worried',gazeX:0.65,turn:0.3}} },
   show:{buku:[2.3,0.95,-2.4]} },
 { n:6, kal:'6', lokasi:'Depan pos', kata:'tumpah', swing:0.25,
   isi:'Pak Hendra tiba membawa teh, tumpah tiap langkah, tok. Galih dan Bu Sari yang sudah tiba tetap di latar depan pos.',
   sub:['Pak Hendra datang membawa teh,','tumpah tiap langkah, tok.'],
   cam:CAM_CROWD, look:LOOK_CROWD,
   chars:arrived(['galih','sari'],'worried',{
     galih:{pos:[1.15,0,16.0],pose:{expr:'worried',gazeX:0.7,armR:[120,60],elbowR:40}},
     hendra:{pos:[-0.85,0,15.4],pose:{expr:'worried',gazeX:0.55,armR:[88,102],elbowR:80,walk:{phase:0.45,amp:0.7},bob:0.03}}}),
   show:{gelas:[-1.2,1.02,15.55], buku:[0.13,0.85,16.95]} },
 { n:7, kal:'7', lokasi:'Depan pos', kata:'embernya', swing:0.3,
   isi:'Bu Painem memeluk embernya, tok, semua menoleh ke pos. Galih, Sari, Hendra tetap di latar.',
   sub:['Bu Painem memeluk embernya, tok,','kami semua menoleh ke pos.'],
   cam:CAM_CROWD, look:LOOK_CROWD,
   chars:arrived(['galih','sari','hendra'],'worried',{
     galih:{pos:[1.15,0,16.0],pose:{expr:'worried',gazeX:0.7,armR:[120,60],elbowR:40}},
     painem:{pos:[-0.85,0,15.4],pose:{expr:'worried',gazeX:0.65,armR:[92,108],elbowR:88,armL:[92,108],elbowL:88}}}),
   show:{ember:[-0.85,0.78,15.1], buku:[0.13,0.85,16.95], gelas:[-0.2,1.1,17.35]} },
 { n:8, kal:'8', lokasi:'Depan pos', kata:'berayun', swing:0.45,
   isi:'Empat warga berdiri di depan pos, kentongannya berayun sendiri di depan mereka. Wiryo dan Dimas belum muncul.',
   sub:['Kami berdiri di depan pos,','kentongannya berayun sendiri.'],
   cam:CAM_CROWD, look:LOOK_CROWD,
   chars:arrived(['galih','sari','hendra','painem']),
   show:{...PROPS_CROWD} },
 { n:9, kal:'9', lokasi:'Depan pos', kata:'tok', swing:0.5,
   isi:'Kentongan berayun besar di kanan frame, tidak ada tangan, tidak ada tali; empat warga menatapnya dari kiri.',
   sub:['Tidak ada tangan, tidak ada tali,','hanya tok, tok, tok.'],
   cam:[-4.55,3.35,10.2], look:[1.05,1.3,16.7],
   chars:arrived(['galih','sari'],'surprised',{
     hendra:{pos:[-0.40,0,16.79],pose:{expr:'surprised',gazeX:0.7}},
     painem:{pos:[-0.15,0,17.45],pose:{expr:'surprised',gazeX:0.65}}}),
   show:{...PROPS_CROWD} },
 { n:10, kal:'10', lokasi:'Depan pos', kata:'tasbihnya', swing:0.3,
   isi:'Pak Wiryo datang terakhir, tasbihnya berhenti berputar. Empat warga yang sudah tiba tetap di latar (5 orang).',
   sub:['Pak Wiryo datang terakhir,','tasbihnya berhenti berputar.'],
   cam:CAM_CROWD, look:LOOK_CROWD,
   chars:arrived(['galih','sari','hendra','painem'],'worried',{
     galih:{pos:[1.15,0,16.0],pose:{expr:'worried',gazeX:0.5,armR:[120,60],elbowR:40}},
     wiryo:{pos:[-0.85,0,15.4],pose:{expr:'worried',gazeX:-0.5,gazeY:0.3,armR:[92,100],elbowR:82,walk:{phase:0.25,amp:0.5}}}}),
   show:{tasbih:[-1.25,0.95,15.15], ...PROPS_CROWD} },
 { n:11, kal:'11', lokasi:'Depan pos', kata:'tasbih', swing:0.22,
   isi:'Semua menatap tasbih Pak Wiryo di tengah, bukan kentongannya.',
   sub:['Semua menatap tasbih itu,','bukan kentongannya.'],
   cam:CAM_CROWD, look:LOOK_CROWD,
   chars:arrived(['galih','sari','hendra','painem'],'worried',{
     wiryo:{pos:[0.35,0,18.15],pose:{expr:'worried',gazeX:-0.3,gazeY:0.35,armR:[92,100],elbowR:82}}}),
   show:{tasbih:[-0.72,0.95,16.6], ...PROPS_CROWD} },
 { n:12, kal:'12', lokasi:'Depan pos', kata:'jatuh', swing:0.05,
   isi:'Pukulan ketiga belas berhenti tepat saat tasbih Pak Wiryo jatuh di paving, semua membeku.',
   sub:['Pukulan ketiga belas berhenti tepat','saat tasbihnya jatuh.'],
   cam:CAM_CROWD, look:LOOK_CROWD,
   chars:arrived(['galih','sari','hendra','painem'],'surprised',{
     wiryo:{pos:[0.35,0,18.15],pose:{expr:'surprised',gazeX:-0.3,gazeY:0.6,armR:[110,60],elbowR:40}}}),
   show:{tasbih:[-0.05,0.22,17.65], ...PROPS_CROWD} },
 { n:13, kal:'13', lokasi:'Depan pos', kata:'tawa', swing:0,
   isi:'Lima warga menoleh ke belakang pos mendengar suara kecil menahan tawa. Dimas belum terlihat.',
   sub:['Dari belakang pos terdengar','suara kecil menahan tawa.'],
   cam:CAM_CROWD, look:LOOK_CROWD,
   chars:arrived(['galih','sari','hendra','painem','wiryo'],'surprised'),
   show:{tasbih:[-0.72,0.95,16.6], ...PROPS_CROWD} },
 { n:14, kal:'14', lokasi:'Depan pos', kata:'Dimas', swing:0,
   isi:'Dimas keluar dari belakang pos memegang pemukul, wajahnya pucat. Lima warga tetap di latar (6 orang).',
   sub:['Dimas keluar memegang pemukul,','wajahnya pucat.'],
   cam:CAM_CROWD, look:LOOK_CROWD,
   chars:arrived(['galih','sari','hendra','painem','wiryo'],'surprised',{
     galih:{pos:[1.15,0,16.0],pose:{expr:'surprised',gazeX:0.5,armR:[120,60],elbowR:40}},
     dimas:{pos:[-0.85,0,15.4],pose:{expr:'worried',tear:0.4,gazeX:-0.65,noProp:true,armR:[95,85],elbowR:65,walk:{phase:0.3,amp:0.45}}}}),
   show:{pemukul:[-1.2,0.9,15.15], tasbih:[-0.72,0.95,16.6], ...PROPS_CROWD} },
 { n:15, kal:'15', lokasi:'Depan pos', kata:'meniru', swing:0,
   isi:'Dimas berlatih meniru suara kentongan buat lomba sekolah, lima warga lain tetap menatapnya dari latar.',
   sub:['Ia berlatih meniru suara kentongan','buat lomba sekolah.'],
   cam:CAM_CROWD, look:LOOK_CROWD,
   chars:arrived(['galih','sari','hendra','painem','wiryo'],'worried',{
     galih:{pos:[1.15,0,16.0],pose:{expr:'worried',gazeX:0.5,armR:[120,60],elbowR:40}},
     dimas:{pos:[-0.85,0,15.4],pose:{expr:'worried',gazeX:-0.6,noProp:true,mouthOpen:0.55,mouthShape:'a',armR:[95,85],elbowR:65}}}),
   show:{pemukul:[-1.2,0.9,15.15], tasbih:[-0.72,0.95,16.6], ...PROPS_CROWD} },
 { n:16, kal:'16', lokasi:'Depan pos', kata:'tiga', swing:0.12,
   isi:'Dimas bersumpah baru memukul tiga kali, sisanya bukan dia; Galih menghitung lagi. Semua 6 warga tetap hadir.',
   sub:['Tapi ia bersumpah baru memukul tiga kali,','sisanya bukan dia.'],
   cam:CAM_CROWD, look:LOOK_CROWD,
   chars:arrived(['sari','hendra','painem','wiryo'],'surprised',{
     dimas:{pos:[-0.85,0,15.4],pose:{expr:'sad',tear:0.6,gazeX:-0.6,noProp:true,armR:[70,130],elbowR:100}},
     galih:{pos:[0.45,0,16.3],pose:{expr:'surprised',gazeX:0.7,armR:[95,105],elbowR:95,headTilt:0.1}}}),
   show:{pemukul:[-1.2,0.9,15.15], tasbih:[-0.72,0.95,16.6], ...PROPS_CROWD} },
 { n:17, kal:'17', lokasi:'Depan pos', kata:'sosok', swing:0.18, ghost:0.55,
   isi:'Semua menatap kentongan, dan di belakangnya ada sosok Pak Sastro berdiri semi-transparan pucat kebiruan. Pertama kali hantu terlihat.',
   sub:['Kami menatap kentongan itu, dan di','belakangnya ada sosok berdiri.'],
   cam:[-4.55,3.35,10.2], look:[1.05,1.3,16.7],
   chars:{ ...arrived(['galih','sari','hendra','painem','wiryo','dimas'],'surprised'),
     sastro:{pos:GHOST_POS,pose:{expr:'smile',gazeX:-0.35,headTilt:-0.05}} },
   show:{tasbih:[-0.72,0.95,16.6], pemukul:[-0.28,0.75,15.7], ...PROPS_CROWD} },
 { n:18, kal:'18', lokasi:'Depan pos', kata:'bapakku', swing:0.08, ghost:0.55,
   isi:'Pak Wiryo berbisik mengenali sosok itu: bapaknya, penjaga ronda dulu. Hantu tetap di belakang kentongan, warga lain di latar.',
   sub:['Pak Wiryo berbisik, itu bapakku,','penjaga ronda dulu.'],
   cam:[-4.55,3.35,10.2], look:[1.05,1.3,16.7],
   chars:arrived(['galih','sari','hendra','painem','dimas'],'worried',{
     wiryo:{pos:[-0.85,0,15.4],pose:{expr:'sad',tear:0.5,gazeX:0.65,armR:[92,100],elbowR:82,headTilt:0.08}},
     sastro:{pos:GHOST_POS,pose:{expr:'smile',gazeX:-0.45,headTilt:-0.05}}}),
   show:{tasbih:[-1.25,0.95,15.15], pemukul:[-0.28,0.75,15.7], ...PROPS_CROWD} },
 { n:19, kal:'19', lokasi:'Pos ronda (kilas balik senja)', kata:'tiga', swing:0.35, preset:'senja',
   isi:'KILAS BALIK hangat sepia/senja: Pak Sastro MUDA hidup memukul kentongan tiga belas kali, warga pulang menyusuri jalan.',
   sub:['Dulu ia memukul kentongan tiga belas kali','memanggil warga pulang.'],
   cam:[-4.55,3.35,10.2], look:[1.05,1.3,16.7],
   chars:{
     sastroMuda:{pos:GHOST_POS,pose:{expr:'smile',gazeX:-0.4,armR:[150,35],elbowR:25}},
     galih:{pos:[0.76,0,16.11],pose:{expr:'smile',gazeX:-0.4,walk:{phase:0.3,amp:0.65}}},
     dimas:{pos:[0.03,0,15.91],pose:{expr:'smile',gazeX:-0.35,noProp:true,walk:{phase:0.6,amp:0.75}}},
     sari:{pos:[0.45,0,17.15],pose:{expr:'smile',gazeX:-0.35,walk:{phase:0.2,amp:0.6}}},
     wiryo:{pos:[-0.40,0,16.79],pose:{expr:'smile',gazeX:-0.4,walk:{phase:0.5,amp:0.55}}},
     hendra:{pos:[-0.52,0,17.56],pose:{expr:'smile',gazeX:-0.35,walk:{phase:0.45,amp:0.6}}},
     painem:{pos:[0.04,0,18.14],pose:{expr:'smile',gazeX:-0.4,walk:{phase:0.35,amp:0.55}}},
   },
   show:{pemukul:[3.0,1.9,16.5]} },
 { n:20, kal:'20', lokasi:'Depan pos', kata:'hilang', swing:0.3, ghost:0.26,
   isi:'Sosok Pak Sastro memukul sekali lagi lalu hilang bersama bunyinya: hantu memudar jauh lebih transparan, tangan terangkat ke kentongan.',
   sub:['Sosok itu memukul sekali lagi, lalu','hilang bersama bunyinya.'],
   cam:[-4.55,3.35,10.2], look:[1.05,1.3,16.7],
   chars:{ ...arrived(['galih','sari','hendra','painem','wiryo','dimas'],'surprised'),
     sastro:{pos:GHOST_POS,pose:{expr:'smile',gazeX:-0.4,armR:[150,35],elbowR:25}} },
   show:{tasbih:[-0.72,0.95,16.6], pemukul:[-0.28,0.75,15.7], ...PROPS_CROWD} },
 { n:21, kal:'21', lokasi:'Jalan pulang', kata:'bersama', swing:0,
   isi:'Malam itu enam warga pulang bersama menyusuri jalan, tidak ada berjalan sendiri.',
   sub:['Malam itu kami pulang bersama,','tidak ada berjalan sendiri.'],
   cam:[-2.8,2.8,3.4], look:[0.4,1.1,11.0],
   chars:{
     galih:{pos:[0.6,0,9.8],pose:{expr:'smile',gazeX:-0.5,turn:-0.25,walk:{phase:0.3,amp:0.7}}},
     wiryo:{pos:[1.4,0,12.0],pose:{expr:'smile',gazeX:-0.45,walk:{phase:0.55,amp:0.6}}},
     dimas:{pos:[-0.2,0,11.0],pose:{expr:'smile',gazeX:-0.4,noProp:true,walk:{phase:0.7,amp:0.8}}},
     sari:{pos:[-1.0,0,10.2],pose:{expr:'smile',gazeX:-0.35,walk:{phase:0.2,amp:0.65}}},
     hendra:{pos:[2.1,0,11.2],pose:{expr:'smile',gazeX:-0.4,walk:{phase:0.45,amp:0.65}}},
     painem:{pos:[0.7,0,12.6],pose:{expr:'smile',gazeX:-0.4,walk:{phase:0.35,amp:0.6}}},
   } },
 { n:22, kal:'22', lokasi:'Rumah Galih', kata:'tiga', swing:0,
   isi:'Di rumah Galih menghitung langkah sampai pintu, berhenti di tiga belas, tersenyum kecil.',
   sub:['Di rumah aku menghitung langkah sampai','pintu, berhenti di tiga belas.'],
   cam:[-1.4,2.15,-13.4], look:[3.0,1.3,-8.9],
   chars:{ galih:{pos:[2.7,0,-9.0],pose:{expr:'smile',gazeX:-0.55,armR:[95,105],elbowR:95,headTilt:-0.06}} } },
 { n:23, kal:'23', lokasi:'Pos ronda kosong', kata:'pulang', swing:0,
   isi:'Frame akhir: semua warga sudah pulang (shot 21 jalan bersama, shot 22 Galih di rumah menghitung langkah), pos ronda KOSONG, kentongan diam tegak tidak berayun, tidak ada warga/prop tertinggal.',
   sub:['Sejak itu, kalau kentongan berbunyi,','kami tidak takut, kami pulang.'],
   cam:[-4.55,3.35,10.2], look:[1.05,1.3,16.7],
   chars:{ galih:{pos:[2.7,0,-9.0],pose:{expr:'smile',gazeX:-0.55,headTilt:-0.06}} } },
];


const CHARS = { galih, sari, hendra, painem, wiryo, dimas, sastro, sastroMuda };
const PROPS = { buku, gelas, ember, tasbih, pemukul, senterMati };
function applyShot(shot) {
  applyPreset(shot.preset || 'malam');
  sastro.userData.card.material.opacity = shot.ghost ?? 0.55;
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
    if (shot.show?.[name]) { pr.position.set(...shot.show[name]); pr.scale.setScalar({tasbih:1.25,gelas:1.5,ember:1.15,pemukul:1.35,buku:1.15}[name]||1); }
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

// ===== ANIMASI PENUH ep7 v2 (renderFrame) =====
// Timing kata terukur faster-whisper (timing-ep7-v2.js), VO 107,93 dtk,
// durasi 109,6 dtk, 3288 frame @30fps. Kamera TERKUNCI per shot (pose
// still v2 yang disetujui bos), potong antar kalimat, subtitle kalimat
// utuh + highlight kata aktif, mulut tertutup saat narasi (kecuali
// Dimas meniru bunyi kal15). Warga kumulatif tidak hilang: yang sudah
// tiba bergeser ke spot latar saat pendatang baru masuk foreground.
// Hantu Pak Sastro TIDAK terlihat sebelum kata "ada/sosok" kal17
// (76,14-77,02), kilas balik muda senja kal19, memukul terakhir
// 89,42 lalu hilang 90,92-91,80. Dimas tidak sebelum kal14 (60,04).
// Frame akhir kal23 pos KOSONG, kentongan diam.
window.TOTAL_FRAMES = 3288;
const SENT = {};
for (const s of EP7V2_TIMING.sentences) {
  if (!SENT[s.n]) SENT[s.n] = { s: s.s, e: s.e, words: [] };
  SENT[s.n].e = Math.max(SENT[s.n].e, s.e);
  SENT[s.n].words.push(...s.wordTimes);
}
const CUTS = [0];
for (let n = 2; n <= 23; n++)
  CUTS[n - 1] = Math.max(SENT[n - 1].e + 0.05, Math.min(SENT[n].s - 0.05,
    (SENT[n - 1].e + SENT[n].s) / 2));
CUTS[23] = 109.6;
// Tok kentongan [detik, amplitudo ayun, gain dB di mix.py] — daftar
// yang SAMA dipakai mix.py supaya bunyi sinkron ayunan. Tok -0,30
// visual saja (frame pertama kentongan sudah berayun).
const TOKS = [
  [-0.30, 0.42, null], [0.18, 0.45, -17], [1.04, 0.40, -18],
  [1.76, 0.42, -17], [3.30, 0.30, -20], [4.30, 0.42, -17],
  [6.12, 0.38, -18], [13.32, 0.40, -17], [14.60, 0.40, -17],
  [15.86, 0.42, -16], [17.66, 0.50, -15], [23.86, 0.42, -17],
  [28.62, 0.42, -16], [31.72, 0.42, -16], [37.68, 0.48, -16],
  [38.50, 0.40, -18], [42.62, 0.50, -15], [43.72, 0.50, -15],
  [44.60, 0.50, -15], [46.20, 0.30, -21], [50.30, 0.25, -24],
  [52.22, 0.48, -15], [54.90, 0.45, -16], [71.30, 0.22, -22],
  [77.34, 0.30, -20], [84.22, 0.45, -16], [85.22, 0.45, -16],
  [86.32, 0.40, -17], [89.42, 0.55, -14], [104.44, 0.35, -19],
];
window.TOKS = TOKS;
const smoother = x => { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (x * 6 - 15) + 10); };
const seg = (t, a, b) => smoother((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;
const bump = (t, c, w) => Math.max(0, 1 - Math.abs(t - c) / w);
const lerpPos = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
// cache pose terkuantisasi: hindari redraw canvas tiap frame
for (const ch of Object.values(CHARS)) {
  const orig = ch.userData.setPose; let lastKey = '';
  ch.userData.setPose = o => {
    const key = JSON.stringify(o, (k, v) => typeof v === 'number' ? Math.round(v * 20) / 20 : v);
    if (key !== lastKey) { lastKey = key; orig(o); }
  };
}
const ENTER_OFF = { sari: [1.5, 0, 0.4], hendra: [-1.7, 0, 0.6],
  painem: [-1.7, 0, 0.6], wiryo: [-1.7, 0, 0.6], dimas: [1.0, 0, 0.65] };
const PROP_OWNER = { buku: 'sari', gelas: 'hendra', ember: 'painem' };
let lastSubKey = '';
function kentSwing(t) {
  let r = 0;
  for (const [ti, amp] of TOKS) {
    if (t < ti) continue;
    let d = Math.exp(-(t - ti) / 1.6);
    if (ti < 55.24 && t > 55.24) d *= Math.exp(-(t - 55.24) * 2.5); // berhenti saat tasbih jatuh
    if (ti === 89.42 && t > 90.92) d *= Math.exp(-(t - 90.92) * 1.6); // hilang bersama bunyinya
    if (ti === 104.44 && t > 106.2) d *= Math.exp(-(t - 106.2) * 1.8); // diam di frame akhir
    r += amp * Math.sin(2 * Math.PI * (t - ti) / 1.18) * d;
  }
  return Math.max(-0.55, Math.min(0.55, r));
}
// posisi tasbih per waktu (berputar -> berhenti 47,84 -> jatuh 55,24
// -> dipungut kal13 -> dipegang lagi), bukan lerp generik antar still
function tasbihPos(t) {
  // di tangan Pak Wiryo: shot10 wiryo [-0.85,15.4], shot11/12 [0.35,18.15]
  const held10 = [-1.18, 0.78, 15.18], held11 = [0.02, 0.78, 17.82];
  const ground = [0.02, 0.2, 17.72]; // jatuh tepat di bawah tangannya
  // Kedatangan kal10 (45,00-46,30): tasbih BERBARengan dengan Pak
  // Wiryo, di tangannya sejak ia masuk frame (koreksi bos 21 Des
  // 19:19). Wiryo berjalan dari pos+ENTER_OFF.wiryo [-2.55,16.0]
  // ke [-0.85,15.4]; tasbih mengikuti offset tangan yang sama,
  // tidak menunggu melayang di titik tujuan.
  if (t < 46.3) {
    const k = seg(t, 45.0, 46.3);
    const wp = lerpPos([-2.55, 0, 16.0], [-0.85, 0, 15.4], k);
    return [wp[0] - 0.33, 0.78, wp[2] - 0.22];
  }
  if (t < 48.7) return held10;
  if (t < 49.6) return lerpPos(held10, held11, seg(t, 48.7, 49.6));
  if (t < 55.24) return held11;
  if (t < 55.62) { const k = seg(t, 55.24, 55.62);
    const p = lerpPos(held11, ground, k); p[1] = lerp(held11[1], ground[1], k * k); return p; }
  if (t < 57.0) { const p = [...ground];
    p[1] += 0.045 * Math.exp(-(t - 55.62) * 7) * Math.abs(Math.sin((t - 55.62) * 16)); return p; }
  if (t < 58.2) return lerpPos(ground, held11, seg(t, 57.0, 58.2)); // Wiryo memungut
  if (t < 78.7) return held11;
  if (t < 79.5) return lerpPos(held11, held10, seg(t, 78.7, 79.5));
  if (t < 87.6) return held10;
  if (t < 88.4) return lerpPos(held10, held11, seg(t, 87.6, 88.4));
  return held11;
}

// ===== PROOF SUBJEK NARASI (koreksi bos 21 Des) =====
// Framing mengikuti SUBJEK yang disebut narasi, satu frasa satu
// subjek. TIDAK semua karakter kelihatan di semua frame: yang tidak
// dibicarakan disembunyikan (only[]), prop hanya milik subjeknya.
// Kamera pindah persis pada kata subjeknya (timing kata terukur).
const SUBSHOTS = [
 // ===== SELURUH EPISODE (bos 21 Des 21:49: terapkan ke seluruh kentongan) =====
 // kal1 hook: kentongan BESAR + wajah Galih satu frame (frame pertama)
 {a:0,b:2.90,only:['galih'],props:[],cam:[-0.15,2.05,12.15],look:[2.45,1.62,16.3],frasa:'Kentongan ini dipukul tiga belas kali',subjek:'kentongan besar + Galih'},
 // kal1 "Posnya kosong" -> insert pos/kentongan kosong, tanpa orang
 {a:2.90,b:4.30,only:[],props:[],cam:[1.75,2.0,14.15],look:[2.7,1.92,16.35],frasa:'Posnya kosong',subjek:'insert kentongan pos kosong'},
 // kal2 "Pukulan pertama jam sebelas malam" -> insert kentongan memukul
 {a:4.30,b:7.44,only:[],props:[],cam:[1.7,2.0,14.1],look:[2.7,1.92,16.35],frasa:'Pukulan pertama jam sebelas malam',subjek:'insert kentongan'},
 // kal2 "dari rumahku menghadap pos" -> Galih keluar rumah sendiri
 {a:7.44,b:10.20,only:['galih'],props:[],cam:[-2.0,2.3,-13.2],look:[3.2,1.25,-8.6],frasa:'dari rumahku menghadap pos',subjek:'Galih keluar rumah'},
 // kal3 "Aku menghitung sambil menahan napas" -> close Galih menghitung jari
 {a:10.20,b:13.32,only:['galih'],props:[],cam:[-0.95,2.0,13.15],look:[1.5,1.45,15.6],frasa:'Aku menghitung sambil menahan napas',subjek:'close Galih menghitung'},
 // kal3 "satu, dua, tiga" -> Galih lebih dekat, jari per angka
 {a:13.32,b:16.80,only:['galih'],props:[],cam:[-0.6,1.9,13.65],look:[1.5,1.45,15.6],frasa:'satu, dua, tiga',subjek:'Galih menghitung dekat'},
 // kal4 "Di pukulan ketujuh" -> insert kentongan pukulan ketujuh
 {a:16.80,b:18.82,only:[],props:[],cam:[1.75,2.0,14.15],look:[2.7,1.92,16.35],frasa:'Di pukulan ketujuh',subjek:'insert kentongan'},
 // kal4 "aku menghitung mundur karena takut" -> Galih mundur close
 {a:18.82,b:20.12,only:['galih'],props:[],cam:[-0.35,1.9,13.75],look:[1.35,1.45,15.45],frasa:'aku menghitung mundur karena takut',subjek:'Galih mundur'},
 // kal5 "Bu Sari keluar membawa buku utangnya" -> Bu Sari sendiri + buku di tangannya
 {a:20.12,b:23.40,only:['sari'],props:[],cam:[0.2,1.85,-6.2],look:[3.0,1.2,-2.7],frasa:'Bu Sari keluar membawa buku utangnya',subjek:'Bu Sari + buku'},
 // kal5 "kentongan memukul lagi" -> insert kentongan
 {a:23.40,b:24.46,only:[],props:[],cam:[1.75,2.0,14.15],look:[2.7,1.92,16.35],frasa:'kentongan memukul lagi',subjek:'insert kentongan'},
 // kal6 "Pak Hendra datang membawa teh" -> Hendra sendiri masuk + gelas di tangannya
 {a:24.46,b:27.12,only:['hendra'],props:[],cam:[-2.6,1.8,12.6],look:[-0.85,1.1,15.4],frasa:'Pak Hendra datang membawa teh',subjek:'Pak Hendra + teh'},
 // kal6 "tumpah tiap langkah" -> Hendra lebih dekat, teh tumpah
 {a:27.12,b:28.62,only:['hendra'],props:[],cam:[-2.2,1.65,13.4],look:[-0.85,1.05,15.4],frasa:'tumpah tiap langkah',subjek:'teh tumpah'},
 // kal6 "tok" -> insert kentongan
 {a:28.62,b:29.64,only:[],props:[],cam:[1.75,2.0,14.15],look:[2.7,1.92,16.35],frasa:'tok',subjek:'insert kentongan'},
 // kal7 "Bu Painem memeluk embernya, tok" -> Painem sendiri + ember di tangannya
 {a:29.64,b:32.62,only:['painem'],props:[],cam:[-2.6,1.75,12.6],look:[-0.85,1.05,15.4],frasa:'Bu Painem memeluk embernya, tok',subjek:'Bu Painem + ember'},
 // kal7 "kami semua menoleh ke pos" -> reaksi Galih menoleh close
 {a:32.62,b:34.20,only:['galih'],props:[],cam:[-0.55,1.75,14.35],look:[1.15,1.3,16.0],frasa:'kami semua menoleh ke pos',subjek:'reaksi Galih menoleh'},
 // kal8 "Kami berdiri di depan pos" -> Galih (pencerita) saja, pos di belakang
 {a:34.20,b:37.12,only:['galih'],props:[],cam:[-0.85,1.85,13.9],look:[0.85,1.2,16.2],frasa:'Kami berdiri di depan pos',subjek:'Galih saja'},
 // kal8 "kentongannya berayun sendiri" -> insert kentongan BESAR, tanpa orang
 {a:37.12,b:39.32,only:[],props:[],cam:[1.75,2.0,14.15],look:[2.7,1.92,16.35],frasa:'kentongannya berayun sendiri',subjek:'insert kentongan besar'},
 // kal9 "Tidak ada tangan" -> close-up kentongan lebih dekat, sisi kosong
 {a:39.32,b:40.94,only:[],props:[],cam:[1.85,1.95,14.45],look:[2.7,1.9,16.35],frasa:'Tidak ada tangan',subjek:'close-up kentongan tanpa tangan'},
 // kal9 "tidak ada tali" -> detail gantungan atas kentongan
 {a:40.94,b:42.30,only:[],props:[],cam:[1.9,2.35,14.6],look:[2.7,2.25,16.35],frasa:'tidak ada tali',subjek:'detail gantungan kentongan'},
 // kal9 "hanya tok, tok, tok" -> insert kentongan berayun tiap tok
 {a:42.30,b:45.00,only:[],props:[],cam:[1.7,2.0,14.1],look:[2.7,1.92,16.35],frasa:'hanya tok, tok, tok',subjek:'insert kentongan berayun'},
 // kal10 "Pak Wiryo datang terakhir" -> Wiryo masuk frame SENDIRI berjalan
 {a:45.00,b:47.48,only:['wiryo'],props:['tasbih'],cam:[-2.35,1.75,12.75],look:[-1.15,1.1,15.6],frasa:'Pak Wiryo datang terakhir',subjek:'Pak Wiryo sendiri masuk'},
 // kal10 "tasbihnya berhenti berputar" -> CLOSE-UP tasbih memenuhi frame
 {a:47.48,b:49.28,only:['wiryo'],props:['tasbih'],cam:[-2.25,1.35,13.15],look:[-0.95,1.05,15.25],frasa:'tasbihnya berhenti berputar',subjek:'close-up tasbih'},
 // kal11 "Semua menatap tasbih itu, bukan kentongannya" -> wajah SATU-SATU
 {a:49.28,b:49.98,only:['galih'],props:[],cam:[-0.7,1.7,14.3],look:[0.76,1.28,16.11],frasa:'Semua menatap',subjek:'wajah Galih'},
 {a:49.98,b:50.64,only:['sari'],props:[],cam:[-0.95,1.62,15.45],look:[0.45,1.18,17.15],frasa:'tasbih itu',subjek:'wajah Bu Sari'},
 {a:50.64,b:51.30,only:['hendra'],props:[],cam:[-1.95,1.7,15.85],look:[-0.52,1.25,17.56],frasa:'bukan',subjek:'wajah Pak Hendra'},
 {a:51.30,b:52.22,only:['painem'],props:[],cam:[-1.35,1.58,16.45],look:[0.04,1.15,18.14],frasa:'kentongannya',subjek:'wajah Bu Painem'},
 // kal12 "Pukulan ketiga belas berhenti tepat saat" -> kentongan berhenti
 {a:52.22,b:54.74,only:[],props:[],cam:[1.75,2.0,14.15],look:[2.7,1.92,16.35],frasa:'Pukulan ketiga belas berhenti tepat saat',subjek:'insert kentongan berhenti'},
 // kal12 "tasbihnya jatuh" -> close-up tasbih jatuh ke paving
 {a:54.74,b:56.26,only:['wiryo'],props:['tasbih'],cam:[-1.15,1.15,15.95],look:[0.12,0.72,17.85],frasa:'tasbihnya jatuh',subjek:'close-up tasbih jatuh'},
 // kal13 "Dari belakang pos terdengar" -> belakang pos gelap, Dimas BELUM terlihat
 {a:56.26,b:58.16,only:[],props:[],cam:[8.3,2.0,21.6],look:[4.0,1.2,18.6],frasa:'Dari belakang pos terdengar',subjek:'belakang pos gelap'},
 // kal13 "suara kecil menahan tawa" -> reaksi Galih menoleh close-up
 {a:58.16,b:60.14,only:['galih'],props:[],cam:[-0.7,1.7,14.3],look:[0.76,1.28,16.11],frasa:'suara kecil menahan tawa',subjek:'reaksi Galih'},
 // kal14 "Dimas keluar memegang pemukul" -> Dimas sendiri + pemukul
 {a:60.14,b:62.34,only:['dimas'],props:['pemukul'],cam:[0.05,1.5,12.85],look:[-0.45,0.9,15.45],frasa:'Dimas keluar memegang pemukul',subjek:'Dimas sendiri'},
 // kal14 "wajahnya pucat" -> close-up wajah Dimas
 {a:62.34,b:64.00,only:['dimas'],props:[],cam:[-1.68,1.28,14.12],look:[-0.85,0.98,15.4],frasa:'wajahnya pucat',subjek:'close-up wajah Dimas'},
 // kal15 "Ia berlatih meniru suara kentongan" -> Dimas meniru, pemukul di tangannya
 {a:64.00,b:67.56,only:['dimas'],props:['pemukul'],cam:[0.05,1.5,12.85],look:[-0.45,0.9,15.45],frasa:'Ia berlatih meniru suara kentongan buat lomba sekolah',subjek:'Dimas meniru'},
 // kal16 "Tapi ia bersumpah baru memukul tiga kali" -> Dimas sendiri bersumpah
 {a:67.56,b:70.84,only:['dimas'],props:['pemukul'],cam:[-0.4,1.45,13.3],look:[-0.85,0.95,15.4],frasa:'Tapi ia bersumpah baru memukul tiga kali',subjek:'Dimas bersumpah'},
 // kal16 "sisanya bukan dia" -> Dimas menggeleng close
 {a:70.84,b:72.60,only:['dimas'],props:[],cam:[-1.68,1.28,14.12],look:[-0.85,0.98,15.4],frasa:'sisanya bukan dia',subjek:'Dimas menggeleng'},
 // kal17 "Kami menatap kentongan itu" -> insert kentongan (hantu BELUM terlihat)
 {a:72.60,b:76.14,only:[],props:[],cam:[1.75,2.0,14.15],look:[2.7,1.92,16.35],frasa:'Kami menatap kentongan itu',subjek:'insert kentongan'},
 // kal17 "di belakangnya ada sosok berdiri" -> hantu pertama terlihat di belakang kentongan
 {a:76.14,b:78.74,only:['sastro'],props:[],cam:[1.15,2.05,13.6],look:[3.05,1.55,16.8],frasa:'di belakangnya ada sosok berdiri',subjek:'hantu Pak Sastro'},
 // kal18 "Pak Wiryo berbisik, itu bapakku" -> Wiryo close berbisik + tasbih di tangannya
 {a:78.74,b:80.54,only:['wiryo'],props:['tasbih'],cam:[-2.35,1.7,13.1],look:[-0.85,1.15,15.4],frasa:'Pak Wiryo berbisik, itu bapakku',subjek:'Pak Wiryo berbisik'},
 // kal18 "penjaga ronda dulu" -> hantu close
 {a:80.54,b:83.36,only:['sastro'],props:[],cam:[1.9,1.95,14.7],look:[3.6,1.45,17.15],frasa:'penjaga ronda dulu',subjek:'hantu Pak Sastro close'},
 // kal19 KILAS BALIK "Dulu ia memukul kentongan tiga belas kali" -> Sastro muda memukul, pemukul di tangannya
 {a:83.36,b:85.76,only:['sastroMuda'],props:[],cam:[1.15,2.0,13.75],look:[3.1,1.55,16.8],frasa:'Dulu ia memukul kentongan tiga belas kali',subjek:'Sastro muda memukul'},
 // kal19 "memanggil warga pulang" -> warga pulang kilas balik berjalan
 {a:85.76,b:87.60,only:['galih','sari','hendra','painem','wiryo','dimas'],props:[],cam:CAM_CROWD,look:LOOK_CROWD,frasa:'memanggil warga pulang',subjek:'warga pulang kilas balik'},
 // kal20 "Sosok itu memukul sekali lagi" -> hantu memukul, pemukul di tangannya
 {a:87.60,b:90.92,only:['sastro'],props:[],cam:[1.15,2.0,13.75],look:[3.1,1.55,16.8],frasa:'Sosok itu memukul sekali lagi',subjek:'hantu memukul terakhir'},
 // kal20 "lalu hilang bersama bunyinya" -> insert kentongan, hantu sudah hilang
 {a:90.92,b:93.24,only:[],props:[],cam:[1.75,2.0,14.15],look:[2.7,1.92,16.35],frasa:'lalu hilang bersama bunyinya',subjek:'insert kentongan kosong'},
 // kal21 "Malam itu kami pulang bersama" -> warga berjalan pulang bersama
 {a:93.24,b:96.90,only:['galih','sari','hendra','painem','wiryo','dimas'],props:[],cam:[-2.8,2.8,3.4],look:[0.4,1.1,11.0],frasa:'Malam itu kami pulang bersama, tidak ada berjalan sendiri',subjek:'warga pulang bersama'},
 // kal22 "Di rumah aku menghitung langkah sampai pintu" -> Galih di rumah menghitung langkah
 {a:96.90,b:100.36,only:['galih'],props:[],cam:[-1.4,2.15,-13.4],look:[3.0,1.3,-8.9],frasa:'Di rumah aku menghitung langkah sampai pintu',subjek:'Galih menghitung langkah'},
 // kal22 "berhenti di tiga belas" -> Galih close tersenyum
 {a:100.36,b:102.62,only:['galih'],props:[],cam:[0.6,1.9,-11.6],look:[2.7,1.35,-9.0],frasa:'berhenti di tiga belas',subjek:'Galih close'},
 // kal23 "Sejak itu, kalau kentongan berbunyi" -> insert kentongan pos kosong
 {a:102.62,b:105.58,only:[],props:[],cam:[1.75,2.0,14.15],look:[2.7,1.92,16.35],frasa:'Sejak itu, kalau kentongan berbunyi',subjek:'insert kentongan'},
 // kal23 "kami tidak takut" -> Galih tersenyum di rumah
 {a:105.58,b:107.04,only:['galih'],props:[],cam:[0.6,1.9,-11.6],look:[2.7,1.35,-9.0],frasa:'kami tidak takut',subjek:'Galih tersenyum'},
 // kal23 "kami pulang" FRAME AKHIR pos kosong kentongan diam
 {a:107.04,b:109.60,only:[],props:[],cam:CAM_CROWD,look:LOOK_CROWD,frasa:'kami pulang',subjek:'pos kosong akhir'},
];
window.SUBSHOTS = SUBSHOTS;
function proofCam(t){
  const ss = SUBSHOTS.find(x=>t>=x.a&&t<x.b) || SUBSHOTS[SUBSHOTS.length-1];
  const k = Math.min(1,Math.max(0,(t-ss.a)/(ss.b-ss.a)));
  const push = 1 - 0.05*k;
  const cam = ss.cam.map((v,i)=> ss.look[i] + (v-ss.look[i])*push);
  return {cam, look:ss.look, start:ss.a, ss};
}

window.renderFrame = frame => {
  const t0 = performance.now();
  const t = Math.min(frame / 30, 109.59);
  let n = 23;
  for (let i = 1; i <= 23; i++) if (t < CUTS[i]) { n = i; break; }
  const shot = SHOTS[n - 1], prev = n > 1 ? SHOTS[n - 2] : null;
  const cut = CUTS[n - 1];
  applyPreset(shot.preset || 'malam');
  const pc = proofCam(t);
  camera.position.set(...pc.cam);
  camera.lookAt(...pc.look);
  sun.position.set(pc.look[0] - 18, 26, pc.look[2] - 10);
  sun.target.position.set(pc.look[0], 0, pc.look[2]);
  senter.visible = false; sandal.visible = false; nampan.visible = false;
  if (pos.kentonganPivot) pos.kentonganPivot.rotation.z = kentSwing(t);
  const blinkOf = i => ((t + 0.6 + i * 0.77) % 3.9) < 0.13 ? 1 : 0; // frame 1 mata terbuka
  const faceCam = ch => { ch.userData.card.rotation.y = Math.atan2(
    camera.position.x - ch.position.x, camera.position.z - ch.position.z); };
  const visible = [];
  Object.entries(CHARS).forEach(([name, ch], idx) => {
    const spec = shot.chars[name];
    ch.visible = !!spec && pc.ss.only.includes(name);
    if (!spec) return;
    const prevSpec = prev?.chars[name];
    let p = [...spec.pos], moving = 0;
    if (!prevSpec && ENTER_OFF[name]) {
      // pendatang baru: masuk tepat saat kalimatnya mulai
      const tIn = Math.max(cut, SENT[n].s - (name === 'painem' ? 0.55 : 0.1));
      if (t < tIn) { ch.visible = false; return; }
      const k = seg(t, tIn, tIn + (name === 'painem' ? 0.95 : 1.3));
      p = lerpPos([spec.pos[0] + ENTER_OFF[name][0], spec.pos[1],
        spec.pos[2] + ENTER_OFF[name][2]], spec.pos, k);
      moving = k < 1 ? 1 : 0;
    } else if (prevSpec && prev.cam.join() === shot.cam.join()) {
      // kamera sama: bergeser ke spot latar, tidak teleport/hilang
      const k = seg(t, cut, cut + 1.3);
      p = lerpPos(prevSpec.pos, spec.pos, k);
      const dist = Math.hypot(spec.pos[0] - prevSpec.pos[0], spec.pos[2] - prevSpec.pos[2]);
      moving = (k < 1 && dist > 0.25) ? 1 : 0;
    }
    // gerak khusus per kalimat (kata penting tepat saat diucapkan)
    let walkAmp = moving ? 0.65 : 0;
    if (n === 2 && name === 'galih') { // keluar rumah
      p = lerpPos([3.3, 0, -9.4], spec.pos, seg(t, 4.30, 6.48));
      walkAmp = t < 6.48 ? 0.6 : 0;
    }
    if (n === 4 && name === 'galih') // mundur tepat kata "mundur" 18,82
      p = lerpPos([1.45, 0, 15.55], spec.pos, seg(t, 18.82, 19.36));
    if (n === 19 && name !== 'sastroMuda') { // warga pulang kilas balik
      const k = seg(t, 84.56, 86.94);
      p = [p[0] - 0.5 * k, p[1], p[2] - 0.9 * k]; walkAmp = 0.65;
    }
    if (n === 21) { // pulang bersama menyusuri jalan
      const k = seg(t, 93.92, 96.62);
      p = [p[0] - 0.4 * k, p[1], p[2] - 1.6 * k]; walkAmp = 0.7;
    }
    if (n === 22 && name === 'galih') { // menghitung langkah, berhenti 100,36
      const k = seg(t, 98.50, 100.36);
      p = [lerp(2.15, spec.pos[0], k), 0, spec.pos[2]];
      walkAmp = (t > 98.50 && t < 100.36) ? 0.55 : 0;
    }
    if (n === 17 && name !== 'sastro') p[0] -= 0.08 * bump(t, 77.02, 0.5); // recoil sosok
    const bobY = walkAmp ? Math.abs(Math.sin(t * 7 + idx)) * 0.035 : 0;
    ch.position.set(p[0], p[1] + bobY, p[2]);
    const pose = { ...(spec.pose || {}), blink: blinkOf(idx),
      bob: walkAmp ? 0 : 0.030 * Math.sin(t * 1.9 + idx * 1.3) };
    if (!walkAmp) { // idle: kepala bergoyang halus, siku bernapas, squash napas
      pose.headTilt = (pose.headTilt || 0) + 0.045 * Math.sin(t * 1.15 + idx * 2.1);
      if (pose.elbowR != null) pose.elbowR += 6 * Math.sin(t * 1.6 + idx);
      if (pose.elbowL != null) pose.elbowL += 6 * Math.cos(t * 1.6 + idx);
      const br = 1 + 0.016 * Math.sin(t * 1.9 + idx * 1.3);
      ch.userData.card.scale.set(2 - br > 0 ? 1/Math.sqrt(br) : 1, br, 1);
    }
    delete pose.mouthOpen; // mulut tertutup saat narasi
    if (walkAmp) pose.walk = { phase: t * 1.9 + idx * 0.4, amp: walkAmp };
    else if (!moving) delete pose.walk;
    // --- akting kata penting ---
    if (name === 'galih' && n === 1) {
      pose.headTilt = 0.12 + 0.08 * bump(t, 0.50, 0.4) + 0.06 * bump(t, 3.30, 0.4);
      pose.tear = 0.3 + 0.25 * bump(t, 1.76, 0.5);
    }
    if (name === 'galih' && (n === 3 || n === 16 || n === 22)) {
      const counts = n === 3 ? [13.32, 14.60, 15.86]
        : n === 16 ? [69.64] : [98.50, 99.46, 101.24];
      const c = Math.max(...counts.map(w => bump(t, w, 0.45)));
      pose.elbowR = (pose.elbowR ?? 90) - 28 * c; // jari menghitung
      pose.headTilt = (pose.headTilt || 0) + 0.07 * c;
      if (n === 3) pose.gazeY = 0.35 - 0.3 * c;
    }
    if (name === 'galih' && n === 4) {
      pose.elbowR = 90 - 28 * Math.max(bump(t, 18.46, 0.4), bump(t, 19.62, 0.4));
      pose.tear = 0.4 + 0.3 * bump(t, 19.62, 0.5); // takut
    }
    if (name === 'galih' && n === 5) // menoleh ke pos saat kentongan memukul lagi
      pose.gazeX = lerp(0.65, -0.75, seg(t, 23.40, 23.86));
    if (name === 'sari' && n === 5) pose.elbowR = 85 - 22 * bump(t, 22.40, 0.5); // buku utang diangkat
    if (name === 'hendra' && n === 6) {
      pose.headTilt = 0.1 * bump(t, 27.12, 0.45); // teh tumpah
      if (bump(t, 28.62, 0.35) > 0.5) pose.expr = 'surprised'; // tok
    }
    if (name === 'painem' && n === 7) { // memeluk ember lebih erat
      const s = seg(t, 30.38, 31.20);
      pose.elbowR = 88 - 18 * s; pose.elbowL = 88 - 18 * s;
    }
    if (n === 7 && t >= 33.14) pose.gazeX = 0.75; // semua menoleh ke pos
    if (n === 9 && Math.max(bump(t, 42.62, 0.35), bump(t, 43.72, 0.35),
        bump(t, 44.60, 0.35)) > 0.5) pose.expr = 'surprised';
    if (name === 'wiryo' && n === 10) { // tasbih berhenti: menatap tasbih
      const s = seg(t, 47.84, 48.16);
      pose.gazeY = lerp(0.3, 0.5, s); pose.headTilt = 0.1 * s;
    }
    if (n === 11) { const s = seg(t, 49.62, 50.0); // semua menatap tasbih
      pose.gazeX = lerp(pose.gazeX ?? 0.5, -0.5, s);
      pose.gazeY = lerp(pose.gazeY ?? 0, 0.42, s); }
    if (n === 12 && t >= 52.22) pose.expr = 'surprised';
    if (n === 12 && t >= 55.24) pose.gazeY = 0.55; // menatap tasbih jatuh
    if (n === 13) { const s = seg(t, 56.60, 57.20); // menoleh ke belakang pos
      pose.gazeX = lerp(pose.gazeX ?? 0.5, 0.85, s);
      if (t >= 59.02) pose.expr = 'surprised'; } // suara menahan tawa
    if (name === 'dimas' && n === 15) { // meniru bunyi kentongan
      const m = Math.max(bump(t, 65.06, 0.4), bump(t, 65.66, 0.4));
      if (m > 0.15) { pose.mouthOpen = 0.6 * m; pose.mouthShape = 'a'; }
      pose.elbowR = 65 - 30 * m; // pemukul diangkat meniru
    }
    if (name === 'dimas' && n === 16) {
      pose.headTilt = 0.12 * Math.sin((t - 71.30) * 14) * bump(t, 71.55, 0.55); // menggeleng bukan dia
      pose.tear = 0.6;
    }
    if (n === 17 && name !== 'sastro' && t >= 76.14) {
      pose.gazeX = 0.7; pose.expr = 'surprised'; }
    if (name === 'wiryo' && n === 18) { // berbisik, bapakku
      pose.tear = 0.5 + 0.3 * bump(t, 80.54, 0.6);
      pose.headTilt = 0.08 + 0.08 * seg(t, 80.54, 81.52);
    }
    if (name === 'sastroMuda' && n === 19) { // memukul kentongan
      const hit = Math.max(bump(t, 84.22, 0.35), bump(t, 85.22, 0.35), bump(t, 86.32, 0.35));
      pose.elbowR = 25 + 45 * hit; pose.armR = [150 - 35 * hit, 35 + 30 * hit];
    }
    if (name === 'sastro' && n === 20) { // memukul sekali lagi 89,42
      const raise = seg(t, 88.32, 89.20), hit = bump(t, 89.42, 0.3);
      pose.elbowR = 25 + 40 * raise - 35 * hit;
      pose.armR = [150 - 30 * raise + 25 * hit, 35 + 25 * raise - 20 * hit];
    }
    if (n === 20 && name !== 'sastro' && t >= 92.1) pose.expr = 'smile'; // lega
    // prop menempel tangan kartu pemiliknya, datang berbarengan:
    // tidak pernah tampil sebelum pemiliknya masuk frame.
    if (name === 'wiryo' && n !== 19 && t >= 45.0 && (t < 55.24 || t >= 58.2)) {
      pose.holdR = 'tasbih';
      pose.propPhase = (t < 47.84 ? (t - 45.0) * 1.9 : 2.84 * 1.9);
    }
    if (name === 'dimas' && t >= 60.14) {
      pose.holdR = 'pemukul';
      pose.propTilt = 0.42 + 0.05 * Math.sin(t * 22) * bump(t, 62.78, 0.6);
    }
    if (name === 'sari' && n !== 19) pose.holdR = 'buku';
    if (name === 'hendra' && n !== 19) pose.holdR = 'gelas';
    if (name === 'painem' && n !== 19) pose.holdL = 'ember';
    if ((name === 'sastroMuda' && n === 19) || (name === 'sastro' && n === 20)) {
      pose.holdR = 'pemukul'; pose.propTilt = 0.42;
    }
    ch.userData.setPose(pose);
    faceCam(ch);
    visible.push(name);
  });
  // hantu: muncul kal17, hilang kal20, tidak pernah sebelum itu
  if (n === 17) sastro.userData.card.material.opacity = 0.55 * seg(t, 76.14, 77.02);
  else if (n === 18) sastro.userData.card.material.opacity = 0.55;
  else if (n === 20) sastro.userData.card.material.opacity =
    0.5 * (1 - seg(t, 90.92, 91.80));
  else sastro.visible = false;
  if (sastro.visible && sastro.userData.card.material.opacity <= 0.01)
    sastro.visible = false;
  // prop
  for (const [name, pr] of Object.entries(PROPS)) {
    pr.visible = !!shot.show?.[name] && pc.ss.props.includes(name);
    // buku/gelas/ember/pemukul digambar di kartu pemiliknya, bukan 3D.
    if (name !== 'tasbih') pr.visible = false;
    // tasbih 3D hanya saat jatuh/di paving/dipungut (55,24-58,2);
    // sebelum itu di tangan kartu Pak Wiryo sejak ia datang (45,00),
    // tidak pernah muncul duluan melayang.
    if (name === 'tasbih' && !(t >= 55.24 && t < 58.2)) pr.visible = false;
    pr.rotation.set(0, 0, 0);
    if (!pr.visible) continue;
    let p = [...shot.show[name]];
    const prevP = prev?.show?.[name];
    if (prevP && prev.cam.join() === shot.cam.join()
        && !(name === 'pemukul' && (n === 19 || n === 20)))
      p = lerpPos(prevP, p, seg(t, cut, cut + 1.2));
    else if (!prevP && PROP_OWNER[name] && ENTER_OFF[PROP_OWNER[name]]
        && !prev?.chars[PROP_OWNER[name]]) {
      const tIn = Math.max(cut, SENT[n].s - 0.1);
      if (t < tIn) { pr.visible = false; continue; }
      const o = ENTER_OFF[PROP_OWNER[name]];
      p = lerpPos([p[0] + o[0], p[1], p[2] + o[2]], p, seg(t, tIn, tIn + 1.3));
    }
    if (name === 'buku' && n === 5) p[1] += 0.12 * bump(t, 22.40, 0.5);
    if (name === 'gelas' && n === 6) // teh tumpah tiap langkah
      pr.rotation.z = 0.38 * bump(t, 27.12, 0.45) + 0.28 * bump(t, 27.86, 0.4);
    if (name === 'ember' && n === 7) { const s = seg(t, 30.38, 31.20);
      p[1] += 0.08 * s; pr.scale.setScalar(1.15 - 0.07 * s); }
    if (name === 'tasbih') {
      p = tasbihPos(t);
      const spin = t < 47.84 ? (t - 45.0) * 3.0 : 2.84 * 3.0; // berhenti berputar
      const fall = seg(t, 55.24, 55.62) * (1 - seg(t, 57.0, 58.2));
      pr.rotation.set(1.25 * fall, 0.3 * fall, spin * (1 - fall));
    }
    if (name === 'pemukul') {
      if (n === 15) pr.rotation.z = -0.7 * Math.max(bump(t, 65.06, 0.4), bump(t, 65.66, 0.4));
      if (n === 14) pr.rotation.z = 0.06 * Math.sin(t * 22) * bump(t, 62.78, 0.6); // gemetar pucat
      if (n === 19) pr.rotation.z = -0.8 * Math.max(bump(t, 84.22, 0.35),
        bump(t, 85.22, 0.35), bump(t, 86.32, 0.35));
    }
    if (name === 'pemukul' && (n === 14 || n === 15))
      p = [-0.35, 0.66, 15.12]; pr.rotation.z = -0.55; // tegak di tangan kanan Dimas
    pr.position.set(...p);
    if (name !== 'ember') pr.scale.setScalar(
      { tasbih: 0.9, gelas: 1.5, pemukul: 0.95, buku: 1.15 }[name] || 1);
  }
  // subtitle kalimat utuh + kata aktif
  const active = SENT[n].words.find(w => t >= w.s && t < w.e + 0.08);
  const norm = w => w.toLowerCase().replace(/[^a-z-]/g, '');
  const subKey = `${n}|${active ? norm(active.w) + active.s : ''}`;
  if (subKey !== lastSubKey) {
    lastSubKey = subKey;
    drawSubtitle(shot.sub.filter(Boolean), active ? norm(active.w) : null);
  }
  let dip = 0;
  for (const ss of SUBSHOTS.slice(1))
    dip = Math.max(dip, 0.45 * Math.max(0, 1 - Math.abs(t - ss.a) / 0.11));
  if (dip > 0) compMat.uniforms.uExposure.value *= (1 - dip);
  jembatan.update(t * 0.7);
  gradePass();
  return { ms: performance.now() - t0, t, shot: n, warga: visible,
    ghost: sastro.visible ? +sastro.userData.card.material.opacity.toFixed(2) : 0 };
};
