import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import { SHOTS, TOTAL, shotAt, camAt, dofAt, LIGHTS, lightFor, actorsAt, worldAt, fxAt } from './story.js';
import { createRain } from './rain.js'; // Rain v2 — adaptasi procedural-weather (MIT)

const W = 1080, H = 1920;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.08, 1500);
const rx = (a) => a * Math.PI / 180;

// ---------- materials ----------
const grad = (() => { const d = new Uint8Array([90, 90, 90, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (opts) => new THREE.MeshToonMaterial({ gradientMap: grad, ...opts });
const texM = (c, rx_ = 1, ry_ = 1, color = '#ffffff') => toon({ map: P.tex(c, rx_, ry_), color });
const M = {
  plank: texM(P.planks(1), 1, 6), beam: texM(P.beam(2), 1, 2), beamDark: texM(P.beam(3, [28, 36, 30]), 1, 2),
  rot: texM(P.rotten(4), 1, 1), rotB: texM(P.rotten(14), 1, 1),
  stone: texM(P.stone(4), 1, 1), stoneMoss: texM(P.mossy(P.stone(4), 5, 1.2), 1, 1),
  grass: texM(P.grass(6), 40, 40), dirt: texM(P.dirt(7), 6, 30), plaster: texM(P.plaster(8), 1, 1), plaster2: texM(P.plaster(18, 28), 1, 1),
  roof: texM(P.roof(9), 2, 2), marble: texM(P.marble(10), 1, 1), marbleTop: toon({ color: '#ece2cf' }),
  trunk: toon({ color: '#6a4a32' }), cypress: toon({ color: '#3f6b36' }), pine: toon({ color: '#5c8a3c' }), bush: toon({ color: '#6c9a42' }),
  hill: toon({ color: '#7aa64c' }), hillFar: toon({ color: '#86ad60' }), mount: toon({ color: '#8fa7b8' }), snow: toon({ color: '#f4f6fa' }),
  iron: toon({ color: '#5c5a57' }), bronze: toon({ color: '#b08a4a' }), wood: toon({ color: '#7a5434' }), door: toon({ color: '#5a3a24' }),
  window: toon({ color: '#2b2430' }), red: toon({ color: '#b8282b' }),
};
M.banner = new THREE.MeshToonMaterial({ gradientMap: grad, map: P.tex(P.banner()), alphaTest: 0.5, side: THREE.DoubleSide });
// helmet
const helmetIn = P.tex(P.helmetInside()); helmetIn.wrapS = helmetIn.wrapT = THREE.ClampToEdgeWrapping;
M.helmIn = new THREE.MeshToonMaterial({ gradientMap: grad, map: helmetIn, side: THREE.BackSide });
M.helmOut = toon({ color: '#8f8a7e' });

// ---------- ink / normal-depth contract ----------
const NOINK = 'noink'; // userData flag: never outlined (cards, fx, water handled specially)
const ndMat = new THREE.ShaderMaterial({
  vertexShader: `varying vec3 vN; varying float vD; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `varying vec3 vN; varying float vD; void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*.5+.5, vD); }`,
  side: THREE.DoubleSide,
});
const cardNd = (map) => new THREE.ShaderMaterial({
  uniforms: { map: { value: map } },
  vertexShader: `varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vD; void main(){ if(texture2D(map,vUv).a<.5) discard; gl_FragColor=vec4(0.,0.,0.,vD); }`,
  side: THREE.DoubleSide,
});
const waterNd = new THREE.ShaderMaterial({
  vertexShader: `varying float vD; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `varying float vD; void main(){ gl_FragColor=vec4(.5,1.,.5,vD); }`,
});

// ---------- helpers ----------
const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene, opts = {}) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = opts.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
};
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const uvScale = (geo, su, sv) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return geo; };
/** box with world-scaled UVs per face (texel density 1 tile per `t` metres) */
const tbox = (w, h, d, t = 2) => {
  const g = box(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / t, uv.getY(i) * dims[f][1] / t); }
  return g;
};

// ---------- sky ----------
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, sunSize: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 top, hor, sunDir, sunCol; uniform float sunSize; varying vec3 vP;
    void main(){ float h = clamp(vP.y,0.,1.); vec3 c = mix(hor, top, pow(h, .55)); if(vP.y<0.) c = hor;
      float s = dot(normalize(vP), normalize(sunDir)); c += sunCol * (smoothstep(1.-sunSize, 1.-sunSize*.6, s) + .35*pow(max(s,0.), 24.)*step(.001,sunSize));
      gl_FragColor = vec4(c,1.); }`,
}));
sky.userData.sky = true; scene.add(sky);

// ---------- lights ----------
const hemi = new THREE.HemisphereLight('#ffffff', '#ffffff', 1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffffff', 2); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2;
scene.add(sun); scene.add(sun.target);
scene.fog = new THREE.Fog('#ffffff', 40, 600);
const rainSys = createRain(scene); // Rain v2 — hujan 3D + cipratan + petir S14

// ---------- world ----------
// Gang kampung Indonesia saat senja — semua dari primitives + tekstur lukisan (paint.js).
// Sumbu: gang berjalan sepanjang z (kamera di z+ melihat ke -z). DECK = 0 (tanah).
const DECK = 0;
const world = new THREE.Group(); scene.add(world);

// --- material hangat tambahan (storybook) ---
M.warmPink = texM(P.warmPlaster(21, 350), 1, 1);
M.warmMint = texM(P.warmPlaster(22, 150), 1, 1);
M.warmYellow = texM(P.warmPlaster(23, 45), 1, 1);
M.warmBlue = texM(P.warmPlaster(24, 205), 1, 1);
M.warmPeach = texM(P.warmPlaster(25, 25), 1, 1);
M.fence = texM(P.fenceWood(26), 2, 1); M.fence.side = THREE.DoubleSide;
M.oldWood = texM(P.planks(31), 1, 2);
M.leaf = toon({ color: '#5a9a48' });
M.leafDark = toon({ color: '#47823a' });
M.lampGlow = toon({ color: '#ffe9a8' });
M.poleDark = toon({ color: '#3a3230' });
M.pot = toon({ color: '#a85a3a' });

// tanah rumput + jalan tanah gang
const ground = add(new THREE.PlaneGeometry(400, 400), M.grass, 0, -0.02, -40, world, { cast: false }); ground.rotation.x = -Math.PI / 2;
const road = add(new THREE.PlaneGeometry(5.6, 80), M.dirt, 0, 0.02, -14, world, { cast: false }); road.rotation.x = -Math.PI / 2;

// rumah gang: dinding pastel hangat, atap genteng, pintu + jendela
const gangHouse = (x, z, w, d, h, mat, rotY = 0) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; world.add(g);
  add(tbox(w, h, d, 2), mat, 0, h / 2, 0, g);
  const rf = add(new THREE.ConeGeometry(Math.hypot(w, d) / 2 + 0.4, 1.6, 4), M.roof, 0, h + 0.8, 0, g); rf.rotation.y = Math.PI / 4;
  rf.scale.set(w / Math.hypot(w, d) * 1.414, 1, d / Math.hypot(w, d) * 1.414);
  add(box(0.9, 1.7, 0.1), M.door, 0, 0.85, d / 2 + 0.03, g, { cast: false });
  for (const s of [-1, 1]) add(box(0.6, 0.7, 0.1), M.window, s * w * 0.3, h * 0.6, d / 2 + 0.03, g, { cast: false });
  return g;
};
// deretan rumah warna-warni di ujung gang (menghadap kamera)
gangHouse(-5.5, -18, 4.2, 3.6, 3.0, M.warmPink);
gangHouse(-1.2, -20, 4.6, 3.8, 3.4, M.warmMint);
gangHouse(3.4, -18.5, 4.0, 3.6, 2.9, M.warmYellow);
gangHouse(7.5, -21, 4.4, 3.8, 3.2, M.warmBlue);
gangHouse(-8.0, -21, 4.0, 3.6, 3.0, M.warmPeach);
// rumah samping yang atapnya mengintip dari balik pagar
gangHouse(-5.4, -12, 4.5, 4, 3.2, M.warmBlue, Math.PI / 2);
gangHouse(5.4, -12, 4.5, 4, 3.0, M.warmPeach, -Math.PI / 2);

// rumah kosong tua (kayu lapuk, jendela gelap) di kanan, dekat lampu
const emptyHouse = new THREE.Group(); emptyHouse.position.set(5.5, 0, -9.0); emptyHouse.rotation.y = -Math.PI / 2; world.add(emptyHouse);
add(tbox(3.4, 2.8, 3.0, 2), M.oldWood, 0, 1.4, 0, emptyHouse);
const ehr = add(new THREE.ConeGeometry(2.9, 1.5, 4), M.roof, 0, 3.55, 0, emptyHouse); ehr.rotation.y = Math.PI / 4;
add(box(0.85, 1.7, 0.1), M.door, -0.6, 0.85, 1.53, emptyHouse, { cast: false });
for (const s of [-1, 1]) add(box(0.6, 0.7, 0.1), M.window, s * 1.0, 1.8, 1.53, emptyHouse, { cast: false });

// pagar kayu di kiri-kanan gang
const fenceRun = (x) => {
  const g = new THREE.Group(); world.add(g);
  for (let z = -12; z <= 3; z += 1.5) add(tbox(0.1, 1.05, 0.12, 1), M.beam, x, 0.52, z, g);
  for (const y of [0.35, 0.85]) add(tbox(0.06, 0.1, 15.2, 1), M.beam, x, y, -4.5, g);
};
fenceRun(-2.4); // pagar kanan dihapus: sisi selokan harus terbuka agar tumpukan ban terlihat

// lampu gang yang menyala sendiri
const lamp = new THREE.Group(); lamp.position.set(-1.8, 0, -5.5); world.add(lamp);
add(new THREE.CylinderGeometry(0.06, 0.09, 2.7, 8), M.poleDark, 0, 1.35, 0, lamp);
add(tbox(0.5, 0.07, 0.07, 1), M.poleDark, -0.22, 2.68, 0, lamp);
const lampHead = add(new THREE.ConeGeometry(0.22, 0.28, 6), M.poleDark, -0.45, 2.62, 0, lamp);
const lampBulb = add(new THREE.SphereGeometry(0.15, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffe9a8', fog: false }), -0.45, 2.5, 0, lamp); lampBulb.castShadow = false; lampBulb.userData.ndSkip = true;
const glowTex = P.tex(P.radial('255,220,130', 0.85));
const lampGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, fog: false }));
lampGlow.position.set(-2.25, 2.55, -5.5); lampGlow.userData.ndSkip = true; scene.add(lampGlow);

// pohon pisang di kiri depan
const banana = new THREE.Group(); banana.position.set(-3.2, 0, -8.5); world.add(banana);
add(new THREE.CylinderGeometry(0.09, 0.13, 2.4, 8), M.trunk, 0, 1.2, 0, banana);
for (let i = 0; i < 6; i++) {
  const a = i / 6 * Math.PI * 2;
  const leaf = add(new THREE.SphereGeometry(0.9, 10, 6), i % 2 ? M.leaf : M.leafDark, Math.cos(a) * 0.7, 2.5, Math.sin(a) * 0.7, banana);
  leaf.scale.set(1.25, 0.12, 0.5); leaf.rotation.y = -a; leaf.rotation.z = 0.35;
}

// tiang listrik + kabel
const wire = (a, b) => {
  const d = new THREE.Vector3().subVectors(b, a), len = d.length();
  const m = add(new THREE.CylinderGeometry(0.02, 0.02, len, 5), M.poleDark, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, world, { cast: false });
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
};
const pole = (x, z) => { add(new THREE.CylinderGeometry(0.08, 0.11, 4.6, 8), M.poleDark, x, 2.3, z, world); add(tbox(1.1, 0.08, 0.08, 1), M.poleDark, x, 4.4, z, world); };
pole(-2.3, -9); pole(2.3, -9); pole(-2.3, 1.0); pole(2.3, 1.0);
wire(new THREE.Vector3(-2.3, 4.4, -9), new THREE.Vector3(2.3, 4.4, -9));
wire(new THREE.Vector3(-2.3, 4.4, 1.0), new THREE.Vector3(2.3, 4.4, 1.0));
wire(new THREE.Vector3(-2.3, 4.4, -9), new THREE.Vector3(-2.3, 4.4, 1.0));
wire(new THREE.Vector3(2.3, 4.4, -9), new THREE.Vector3(2.3, 4.4, 1.0));

// pot tanaman di tepi jalan
const pot = (x, z) => { add(new THREE.CylinderGeometry(0.22, 0.16, 0.35, 10), M.pot, x, 0.18, z, world); const b = add(new THREE.SphereGeometry(0.3, 10, 8), M.bush, x, 0.5, z, world); b.scale.y = 0.8; };
pot(-2.1, -1.5); pot(2.1, -7.5); pot(-2.1, -8.5);

// bukit jauh di ujung senja
for (const [x, z, r] of [[-40, -70, 34], [20, -85, 42], [60, -60, 30]]) { const h = add(new THREE.SphereGeometry(r, 20, 12), M.hillFar, x, -6, z, world, { cast: false }); h.scale.y = 0.45; }

// clouds: painted billboards far away (no fog, no ink)
const clouds = [];
{ const r = P.rng(90);
  for (let i = 0; i < 14; i++) {
    const c = document.createElement('canvas'); c.width = 600; c.height = 400; const pen = new T.Pen(c.getContext('2d')); pen.ol = 0;
    pen.g.translate(300, 200); pen.g.scale(1.4, 1.2); pen.g.translate(-300, -200); T.fxCloud(pen, i + 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.667), new THREE.MeshBasicMaterial({ map: P.tex(c), color: '#ffd9b8', transparent: true, fog: false, depthWrite: false }));
    const a = r() * Math.PI * 2, d = 650 + r() * 250; m.position.set(Math.cos(a) * d, 120 + r() * 160, Math.sin(a) * d); m.scale.setScalar(160 + r() * 140);
    m.userData.ndSkip = true; m.renderOrder = -1; scene.add(m); clouds.push(m);
  } }

// ---------- Gang Melati: selokan, ban, rumah Pakde, truk, banjir ----------
// Selokan di sisi timur jalan (x=+2.3), memanjang sepanjang z.
M.tire = toon({ color: '#1c1c1e' });
M.tireRed = toon({ color: '#b8282b' });
M.ditchWater = toon({ color: '#4a5a48' });
M.mud = toon({ color: '#7a5c38' });
M.floodWater = toon({ color: '#7a9ab0' });
M.truckGreen = toon({ color: '#3f7a4a' });
M.truckBed = toon({ color: '#5a6a72' });
const ditch = add(tbox(0.9, 0.25, 18, 1), M.ditchWater, 2.6, 0.02, -4, world, { cast: false });
const ditchEdge = add(tbox(0.25, 0.3, 18, 1), M.stone, 2.05, 0.06, -4, world, { cast: false });

// Tumpukan ban: torus hitam bertumpuk 3, 1 ban merah di tengah tumpukan tengah.
const tireStacks = [];
const makeTireStack = (x, z, redMiddle) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); world.add(g);
  for (let i = 0; i < 3; i++) {
    const t = add(new THREE.TorusGeometry(0.32, 0.13, 10, 20), (redMiddle && i === 1) ? M.tireRed : M.tire, 0, 0.14 + i * 0.27, 0, g);
    t.rotation.x = Math.PI / 2;
  }
  tireStacks.push(g); return g;
};
makeTireStack(2.6, -3.2, false);
makeTireStack(2.6, -4.4, true);
makeTireStack(2.6, -5.6, false);

// Rumah Pakde: dinding depan di z=-9.25 (menghadap kamera), atap, pintu, jendela.
const pakdeHouse = new THREE.Group(); pakdeHouse.position.set(-0.75, 0, -11); world.add(pakdeHouse);
add(tbox(4.5, 3.2, 3.5, 2), M.warmPeach, 0, 1.6, 0, pakdeHouse);
const phr = add(new THREE.ConeGeometry(3.6, 1.6, 4), M.roof, 0, 4.0, 0, pakdeHouse); phr.rotation.y = Math.PI / 4;
add(box(0.9, 1.7, 0.1), M.door, 0.9, 0.85, 1.78, pakdeHouse, { cast: false });
for (const s of [-1, 1]) add(box(0.6, 0.7, 0.1), M.window, s * 1.4, 1.9, 1.78, pakdeHouse, { cast: false });
// Foto lama banjir di dinding depan rumah Pakde (tekstur kanvas digambar kode).
const floodPhoto = (() => {
  const c = document.createElement('canvas'); c.width = 300; c.height = 220; const g = c.getContext('2d');
  g.fillStyle = '#e8d9b0'; g.fillRect(0, 0, 300, 220); // kertas foto lama
  g.fillStyle = '#8fb8d8'; g.fillRect(16, 16, 268, 110); // langit
  g.fillStyle = '#c98a4a'; g.fillRect(16, 96, 268, 30); // rumah terendam
  g.fillStyle = '#7a4a2a'; g.fillRect(40, 70, 60, 56); g.fillRect(180, 78, 70, 48);
  g.fillStyle = '#5a3a24'; g.beginPath(); g.moveTo(30, 70); g.lineTo(70, 40); g.lineTo(110, 70); g.fill();
  g.beginPath(); g.moveTo(170, 78); g.lineTo(215, 48); g.lineTo(260, 78); g.fill();
  g.fillStyle = '#4a7a9a'; g.fillRect(16, 126, 268, 78); // air banjir
  g.fillStyle = '#6a9ab8'; for (let i = 0; i < 5; i++) g.fillRect(24 + i * 52, 140 + (i % 2) * 14, 44, 5);
  // warga mengangkat barang di tengah banjir (3 orang, kotak di atas kepala / di tangan)
  for (const [x, col] of [[44, '#b8322f'], [128, '#3f7fc4'], [212, '#d9a441']]) {
    g.fillStyle = col; g.fillRect(x, 138, 20, 34); // badan terendam setinggi lutut
    g.fillStyle = '#f5c9a0'; g.beginPath(); g.arc(x + 10, 130, 9, 0, Math.PI * 2); g.fill(); // kepala
    g.fillStyle = '#4a2f6b'; g.fillRect(x - 4, 112, 28, 14); // kotak UNGU di atas kepala (dulu #7a4a2a, sama warna rumah jadi tak terbaca)
  }
  return P.tex(c);
})();
const photoFrame = new THREE.Group(); photoFrame.position.set(-1.5, 1.7, -9.2); world.add(photoFrame);
add(box(0.95, 0.75, 0.06), toon({ color: '#5a3a24' }), 0, 0, 0, photoFrame, { cast: false });
const photoFace = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.62), new THREE.MeshBasicMaterial({ map: floodPhoto }));
photoFace.position.set(0, 0, 0.04); photoFace.userData.ndSkip = true; photoFrame.add(photoFace);

// Truk sampah sederhana (hanya tampil di S13).
const truck = new THREE.Group(); truck.position.set(-0.3, 0, -5.8); truck.scale.setScalar(0.85); world.add(truck);
add(tbox(1.9, 1.1, 2.6, 1), M.truckBed, 0, 1.15, -0.9, truck);
add(tbox(1.8, 1.3, 1.4, 1), M.truckGreen, 0, 0.85, 1.0, truck);
add(box(1.6, 0.6, 0.1), M.window, 0, 1.1, 1.73, truck, { cast: false });
for (const [x, z] of [[-0.85, 1.1], [0.85, 1.1], [-0.85, -1.4], [0.85, -1.4]]) {
  const w = add(new THREE.CylinderGeometry(0.34, 0.34, 0.2, 14), M.tire, x, 0.34, z, truck);
  w.rotation.z = Math.PI / 2;
}
const truckTires = new THREE.Group(); truckTires.position.set(0, 0, 0); truck.add(truckTires);
for (let i = 0; i < 2; i++) {
  const t = add(new THREE.TorusGeometry(0.32, 0.13, 10, 20), M.tire, -0.4 + i * 0.8, 1.85, -0.9, truckTires);
  t.rotation.x = Math.PI / 2;
}

// Air keruh meluap + gundukan tanah longsor (hanya tampil di S15/S17).
const flood = new THREE.Group(); world.add(flood);
const floodPlane = add(new THREE.PlaneGeometry(6.5, 9), M.floodWater, 0.3, 0.22, -3.5, flood, { cast: false });
floodPlane.rotation.x = -Math.PI / 2;
const landslide = new THREE.Group(); landslide.position.set(2.6, 0, -4.6); world.add(landslide);
const mound = add(new THREE.ConeGeometry(1.1, 0.7, 8), M.mud, 0, 0.3, 0, landslide);
mound.scale.set(1.4, 1, 1); mound.rotation.z = 0.35;
const leanPost = add(tbox(0.1, 1.05, 0.12, 1), M.beam, 0.3, 0.5, 0.4, landslide);
leanPost.rotation.z = 0.5;

// ---------- V3 sets & props ----------
// Sepeda tua bersandar di belakang tumpukan ban (S3/S4).
const bike = new THREE.Group(); bike.position.set(3.1, 0, -5.0); bike.rotation.y = 1.2; bike.rotation.z = 0.1; world.add(bike); // roda menghadap kamera (dulu edge-on, tak terbaca)
for (const z of [-0.55, 0.55]) {
  const w = add(new THREE.TorusGeometry(0.34, 0.045, 8, 20), M.tire, 0, 0.34, z, bike);
  w.rotation.y = Math.PI / 2;
}
{ const frame = (a, b) => { const d = new THREE.Vector3().subVectors(b, a), len = d.length();
    const m = add(new THREE.CylinderGeometry(0.03, 0.03, len, 6), M.poleDark, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, bike, { cast: false });
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  frame(V(0, 0.34, -0.55), V(0, 0.75, 0.05)); frame(V(0, 0.34, 0.55), V(0, 0.75, 0.05));
  frame(V(0, 0.75, 0.05), V(0, 0.72, -0.42)); frame(V(0, 0.72, -0.42), V(0, 0.34, -0.55));
  frame(V(0, 0.75, 0.05), V(0, 0.95, 0.55)); // stang ke roda depan
  add(tbox(0.5, 0.05, 0.08, 1), M.poleDark, 0, 0.97, 0.55, bike, { cast: false }); // stang
  add(tbox(0.28, 0.06, 0.18, 1), M.door, 0, 0.78, -0.42, bike, { cast: false }); // sadel
}

// Interior rumah Pakde (S10/S11): ruangan terbuka menghadap gang (sisi +x terbuka),
// dinding belakang di x=-8.5, lantai kayu, tikar, meja kecil, lampu gantung, foto di dinding.
const interior = new THREE.Group(); world.add(interior);
add(tbox(0.2, 2.9, 4.6, 2), M.plaster2, -8.5, 1.45, -7, interior); // dinding belakang
add(tbox(3.4, 0.12, 4.6, 2), M.oldWood, -6.8, 0.06, -7, interior, { cast: false }); // lantai kayu
add(tbox(3.4, 2.9, 0.2, 2), M.plaster, -6.8, 1.45, -9.25, interior); // dinding samping
add(tbox(3.4, 2.9, 0.2, 2), M.plaster, -6.8, 1.45, -4.75, interior); // dinding samping
add(tbox(1.4, 0.04, 2.0, 1), M.red, -7.0, 0.14, -7, interior, { cast: false }); // tikar merah
add(tbox(0.9, 0.55, 0.6, 1), M.wood, -7.6, 0.4, -8.3, interior); // meja kecil
add(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 6), M.poleDark, -7.6, 2.45, -8.3, interior, { cast: false }); // gantungan lampu (di sudut, jangan menutupi foto)
add(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffe9a8', fog: false }), -7.6, 2.0, -8.3, interior, { cast: false });
const interiorPhoto = new THREE.Group(); interiorPhoto.position.set(-8.36, 1.85, -7); interiorPhoto.rotation.y = Math.PI / 2; interior.add(interiorPhoto);
add(box(1.15, 0.9, 0.06), toon({ color: '#5a3a24' }), 0, 0, 0, interiorPhoto, { cast: false });
const interiorPhotoFace = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.76), new THREE.MeshBasicMaterial({ map: floodPhoto }));
interiorPhotoFace.position.set(0, 0, 0.04); interiorPhotoFace.userData.ndSkip = true; interiorPhoto.add(interiorPhotoFace);

// Beranda rumah Andi (S8): di depan rumah kayu tua, lantai papan, atap, tiang, kursi, pot.
const porch = new THREE.Group(); porch.position.set(3.4, 0, -9.4); world.add(porch);
add(tbox(2.4, 0.18, 1.9, 2), M.oldWood, 0, 0.09, 0, porch, { cast: false }); // lantai beranda
add(tbox(2.6, 0.12, 2.1, 1), M.roof, 0, 2.7, 0, porch); // atap beranda
for (const x of [-1.1, 1.1]) add(tbox(0.12, 2.6, 0.12, 1), M.beam, x, 1.35, 0.85, porch);
add(tbox(0.7, 0.5, 0.6, 1), M.wood, -0.7, 0.45, -0.5, porch); // kursi kayu
add(new THREE.CylinderGeometry(0.22, 0.16, 0.35, 10), M.pot, 0.9, 0.36, -0.5, porch);
add(new THREE.SphereGeometry(0.3, 10, 8), M.bush, 0.9, 0.68, -0.5, porch).scale.y = 0.8;

// Pintu rumah Andi (S16): dinding + pintu yang ditahan Andi, air di depan pintu.
const doorSet = new THREE.Group(); doorSet.position.set(0, 0, -3.9); world.add(doorSet);
add(tbox(3.2, 2.9, 0.25, 2), M.warmMint, 0, 1.45, 0, doorSet);
add(box(0.95, 1.95, 0.1), M.door, 0.35, 0.98, 0.16, doorSet, { cast: false });
add(box(0.5, 0.6, 0.08), M.window, -0.9, 1.8, 0.16, doorSet, { cast: false });

// Pagar rendah untuk adegan mengintip (S12): Andi di baliknya.
const peekFence = new THREE.Group(); peekFence.position.set(1.1, 0, -2.9); world.add(peekFence);
for (let x = -0.8; x <= 0.8; x += 0.8) add(tbox(0.1, 1.1, 0.12, 1), M.beam, x, 0.55, 0, peekFence);
for (const y of [0.4, 0.9]) add(tbox(1.8, 0.09, 0.08, 1), M.beam, 0, y, 0, peekFence);

// Keranjang pasar Pakde (S12/S17): anyaman, dibawa di tangan.
const basket = new THREE.Group(); world.add(basket);
add(new THREE.CylinderGeometry(0.26, 0.2, 0.3, 12), toon({ color: '#a8763e' }), 0, 0.15, 0, basket);
{ const h = add(new THREE.TorusGeometry(0.24, 0.03, 6, 16, Math.PI), M.poleDark, 0, 0.3, 0, basket, { cast: false }); }

// Ban yang sedang diangkat (S1/S18): torus, ketinggiannya digerakkan worldState.
const liftTire = new THREE.Group(); world.add(liftTire);
{ const t = add(new THREE.TorusGeometry(0.32, 0.13, 10, 20), M.tire, 0, 0, 0, liftTire); t.rotation.x = Math.PI / 2; }

// Pagar miring karena longsor (S15-S17).
const tiltFence = new THREE.Group(); tiltFence.position.set(1.5, 0, -4.0); tiltFence.rotation.z = 0.42; world.add(tiltFence);
for (let x = -0.7; x <= 0.7; x += 0.7) add(tbox(0.1, 1.05, 0.12, 1), M.beam, x, 0.52, 0, tiltFence);
for (const y of [0.35, 0.85]) add(tbox(1.6, 0.09, 0.08, 1), M.beam, 0, y, 0, tiltFence);

// Tanah basah (S9/S14-S17): bidang gelap di atas jalan.
const wetPlane = add(new THREE.PlaneGeometry(5.6, 30), toon({ color: '#4a4038' }), 0, 0.045, -8, world, { cast: false });
wetPlane.rotation.x = -Math.PI / 2;
// Aliran air di selokan (S9): bidang terang yang bergeser mengikuti frame.
const flowPlane = add(new THREE.PlaneGeometry(0.7, 6), toon({ color: '#8fb8c8' }), 2.6, 0.09, -4, world, { cast: false });
flowPlane.rotation.x = -Math.PI / 2;

// ---------- helmet prop (3D) ----------
const helmet = new THREE.Group(); scene.add(helmet); helmet.visible = false;
{
  const inGeo = new THREE.SphereGeometry(0.98, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2);
  const uv = inGeo.attributes.uv, pos = inGeo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 - pos.getX(i) / 2.1, 0.5 - pos.getZ(i) / 2.1);
  add(inGeo, M.helmIn, 0, 0, 0, helmet);
  add(new THREE.SphereGeometry(1.0, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), M.helmOut, 0, 0, 0, helmet);
  const band = add(new THREE.TorusGeometry(1.0, 0.07, 8, 48), toon({ color: '#a88a4a' }), 0, 0.02, 0, helmet); band.rotation.x = Math.PI / 2;
  const crest = add(new THREE.CylinderGeometry(1.3, 1.3, 0.22, 32, 1, false, 0, Math.PI), toon({ color: '#8d4b3f' }), 0, 0.95, 0, helmet);
  crest.rotation.z = Math.PI / 2; crest.rotation.y = Math.PI / 2; crest.scale.set(1, 1, 0.6);
}

// ---------- cards ----------
const CW = 1200, CH = 2000, CM = 2.25; // canvas px, card height in metres (design 600x1000 -> 2.25 m)
const cardGeo = new THREE.PlaneGeometry(CM * 0.6, CM); cardGeo.translate(0, CM / 2 - CM * 0.025, 0);
const blobTex = P.tex(P.radial('20,14,30', 0.6));
class Card {
  constructor(scale = 1) {
    [this.c, this.g] = (() => { const c = document.createElement('canvas'); c.width = CW; c.height = CH; return [c, c.getContext('2d')]; })();
    this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 4;
    this.mat = new THREE.MeshBasicMaterial({ map: this.t, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, fog: true });
    this.mesh = new THREE.Mesh(cardGeo, this.mat); this.mesh.userData.nd = cardNd(this.t); this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.t, alphaTest: 0.5 });
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, fog: true }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.userData.ndSkip = true; this.blob.renderOrder = 1;
    scene.add(this.mesh); scene.add(this.blob); this.key = ''; this.mesh.visible = this.blob.visible = false;
  }
  draw(key, fn) {
    if (key === this.key) return; this.key = key;
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CW, CH); g.setTransform(CW / 600, 0, 0, CH / 1000, 0, 0);
    const p = new T.Pen(g); fn(p); this.t.needsUpdate = true;
  }
}
const cards = []; const getCard = (i) => cards[i] || (cards[i] = new Card());

// ---------- render targets & post ----------
const rtColor = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
const rtNd = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const rtInk = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsGeo = new THREE.PlaneGeometry(2, 2);
const fs = (mat) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(fsGeo, mat)); return s; };
const inkU = { col: { value: rtColor.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, px: { value: 1.6 }, fogCol: { value: new THREE.Color() },
  sat: { value: 1.08 }, lift: { value: new THREE.Color(0, 0, 0) }, gain: { value: new THREE.Color(1, 1, 1) }, vig: { value: 0.22 }, flash: { value: 0 } };
const inkScene = fs(new THREE.ShaderMaterial({ uniforms: inkU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D col, nd; uniform vec2 res; uniform float px, sat, vig, flash; uniform vec3 fogCol, lift, gain; varying vec2 vUv;
  float edgeAt(vec2 uv, float r){
    vec4 c = texture2D(nd, uv); if (dot(c.rgb,c.rgb) < .01) return 0.; float d = c.a; vec3 n = c.rgb*2.-1.;
    float e = 0.; float rr = r * clamp(7./d, .62, 1.25);
    for (int i=0;i<16;i++){ float a = float(i)*.785398 + (i>7 ? .39 : 0.); float k = i>7 ? .5 : 1.;
      vec2 o = vec2(cos(a), sin(a))*rr*k/res; vec4 s = texture2D(nd, uv+o);
      float ds = s.a; bool card = dot(s.rgb,s.rgb) < .01;
      if (card && ds > 0.) continue;            // character cards: never outlined by the world ink
      if (card) ds = 1e4;                        // sky
      vec3 ns = s.rgb*2.-1.;
      e = max(e, smoothstep(.006, .02, (ds - d)/d));                           // depth jump, near side only
      if (!card && abs(ds-d)/d < .06) e = max(e, smoothstep(.88, .72, dot(n, ns)) * .9); // crease
    }
    return e * (1. - smoothstep(140., 520., d)*.8);
  }
  void main(){
    vec3 c = texture2D(col, vUv).rgb;
    float e = edgeAt(vUv, px);
    c = mix(c, vec3(.012,.01,.014), e);
    if (flash < -0.5) c = vec3(e);
    float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat);
    c = c*gain + lift;
    vec2 q = vUv-.5; c *= 1. - vig*dot(q*vec2(1.,.75), q*vec2(1.,.75))*2.2;
    c = mix(c, vec3(1.), flash);
    gl_FragColor = vec4(c,1.); }` }));
const dofU = { src: { value: rtInk.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, focus: { value: 5 }, cinf: { value: 0 }, near: { value: 1 } };
const dofScene = fs(new THREE.ShaderMaterial({ uniforms: dofU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D src, nd; uniform vec2 res; uniform float focus, cinf, near; varying vec2 vUv;
  float coc(vec2 uv){ float d = texture2D(nd, uv).a; if (d <= 0.) d = 2000.; float k = 1. - focus/d; return k > 0. ? cinf*k : min(-k*cinf*near, cinf*1.4); }
  void main(){
    float c0 = coc(vUv);
    if (cinf < .5 || c0 < .6) { gl_FragColor = linearToOutputTexel(vec4(texture2D(src, vUv).rgb, 1.)); return; }
    vec3 acc = vec3(0.); float wsum = 0.;
    for (int i=0;i<48;i++){ float fi = float(i); float r = sqrt((fi+.5)/48.); float a = fi*2.39996;
      vec2 o = vec2(cos(a), sin(a))*r*c0/res; float cs = coc(vUv+o);
      float w = smoothstep(r*c0-1.5, r*c0+.5, cs + .5);
      acc += texture2D(src, vUv+o).rgb*w; wsum += w; }
    gl_FragColor = linearToOutputTexel(vec4(acc/max(wsum,1e-3), 1.)); }` }));
// final copy with sRGB handled by the renderer output (we render to screen with linear->sRGB in the shader chunk)
dofScene.children[0].material.toneMapped = false;

// ---------- per-frame state ----------
const tmpV = new THREE.Vector3();
function applyLight(L, f) {
  hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemi;
  sun.color.set(L.sun); sun.intensity = L.sunI;
  scene.fog.color.set(L.fog); scene.fog.near = L.fogNear; scene.fog.far = L.fogFar;
  skyU.top.value.set(L.skyTop); skyU.hor.value.set(L.skyHor); skyU.sunCol.value.set(L.sunDisc || '#000'); skyU.sunSize.value = L.sunSize || 0;
  inkU.sat.value = L.sat; inkU.gain.value.set(L.gain || '#ffffff'); inkU.lift.value.set(L.lift || '#000000');
}
function placeSun(L, focus) {
  // sun direction from azimuth/elevation in world space
  const az = rx(L.az), el = rx(L.el); tmpV.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  skyU.sunDir.value.copy(tmpV);
  sun.position.copy(focus).addScaledVector(tmpV, 80); sun.target.position.copy(focus);
  const ext = L.shadowExt || 30, sc = sun.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 200; sc.updateProjectionMatrix();
}

function worldState(S, f) {
  // lampu gang berdenyut lembut + glow selalu menghadap kamera
  lampGlow.scale.setScalar(1 + 0.06 * Math.sin(f * 0.09));
  lampGlow.quaternion.copy(camera.quaternion);
  // toggle per shot (video penuh, 19 shot): ban ada s1-s12 + s18-s19 (disusun kembali),
  // hilang s13-s17 (dibuang truk, selokan kosong, banjir). Truk hanya s13.
  // Banjir s15-s16, longsor s15-s17.
  const id = shotAt(f).id;
  const n = parseInt(id.slice(1), 10);
  const tiresOn = n <= 12 || n >= 18;
  for (const g of tireStacks) g.visible = tiresOn;
  truck.visible = id === 's13';
  flood.visible = id === 's15' || id === 's16';
  landslide.visible = id === 's15' || id === 's16' || id === 's17';
  // V3 sets & props (toggles per shot, mengikuti storyboard)
  bike.visible = id === 's3' || id === 's4';
  interior.visible = id === 's10' || id === 's11';
  porch.visible = id === 's8';
  doorSet.visible = id === 's16';
  peekFence.visible = id === 's12';
  tiltFence.visible = id === 's15' || id === 's16' || id === 's17';
  wetPlane.visible = id === 's9' || (n >= 14 && n <= 17);
  flowPlane.visible = id === 's9';
  if (flowPlane.visible) flowPlane.position.z = -4 + 0.6 * Math.sin(f * 0.05);
  // Keranjang pasar: di tangan Pakde (S12 berjalan pergi, S17 pulang).
  basket.visible = id === 's12' || id === 's17';
  if (id === 's12') { const u = Math.min(1, Math.max(0, (f - 1434) / 142)); basket.position.set(0.55 + u * 0.1, 0.75, -3.0 - u * 3.4); }
  if (id === 's17') basket.position.set(1.35, 0.75, -3.4);
  // Ban yang diangkat: S1 Pakde membungkuk lalu mengangkat, S18 Andi menyusun kembali.
  liftTire.visible = id === 's1' || id === 's18';
  if (id === 's1') { const u = Math.min(1, Math.max(0, f / 121)); liftTire.position.set(1.3, 0.15 + 0.55 * (u * u * (3 - 2 * u)), -3.0); }
  if (id === 's18') { const u = Math.min(1, Math.max(0, (f - 2208) / 139)); const v = Math.min(1, Math.max(0, (u - 0.55) / 0.45)); liftTire.position.set(1.6, 0.15 + 0.55 * (v * v * (3 - 2 * v)), -3.6); }
}

function drawActors(list, cam) {
  cards.forEach((c) => { c.mesh.visible = c.blob.visible = false; });
  list.forEach((a, i) => {
    const c = getCard(i);
    c.draw(a.key, a.draw);
    c.mesh.visible = true; c.mesh.position.set(a.x, a.y, a.z);
    const s = a.s || 1; c.mesh.scale.set(s * (a.flip ? -1 : 1), s, s);
    c.mesh.rotation.set(0, Math.atan2(cam.position.x - a.x, cam.position.z - a.z) + (a.yaw || 0), a.roll || 0);
    c.mat.color.set(a.tint || '#ffffff'); c.mat.opacity = a.alpha ?? 1;
    c.mesh.castShadow = a.shadow !== false;
    c.mesh.renderOrder = a.order || 2;
    if (a.blob !== false && a.y < DECK + 0.5) { c.blob.visible = true; c.blob.position.set(a.x, (a.ground ?? DECK) + 0.02, a.z); c.blob.scale.set(0.95 * s, 0.6 * s, 1); }
  });
}

const helmetState = (h) => {
  helmet.visible = !!h; if (!h) return;
  helmet.position.set(h.x, h.y, h.z); helmet.rotation.set(h.rx || 0, h.ry || 0, h.rz || 0); helmet.scale.setScalar(h.s || 0.17);
};

const swapForNd = (on) => {
  scene.traverse((o) => {
    if (!o.isMesh) return;
    if (on) {
      o.userData.mat0 = o.material;
      if (o.userData.ndSkip) { o.userData.vis0 = o.visible; o.visible = false; return; }
      if (o === sky || o.userData.sky) { o.userData.vis0 = o.visible; o.visible = false; return; }
      o.material = o.userData.nd || ndMat;
    } else {
      o.material = o.userData.mat0; if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; }
    }
  });
};

window.renderFrame = (f) => {
  const S = shotAt(f), L = lightFor(S, f), C = camAt(f);
  applyLight(L, f);
  camera.position.set(...C.pos); camera.up.set(0, 1, 0); camera.lookAt(...C.look); camera.rotateZ(rx(C.roll || 0));
  camera.fov = C.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const W_ = worldAt(f); worldState(W_, f);
  placeSun(L, new THREE.Vector3(...(C.shadowAt || C.look)));
  drawActors([...actorsAt(f, T), ...fxAt(f, T)], camera);
  rainSys.update(f, camera, S.id, C.look); // Rain v2 (procedural-weather): pure function of f
  helmetState(W_.helmet);
  sky.position.copy(camera.position);
  for (const c of clouds) c.quaternion.copy(camera.quaternion);
  // pass A: colour
  renderer.setRenderTarget(rtColor); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  // pass B: normal + depth
  const fog = scene.fog; scene.fog = null; const sm = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false; renderer.shadowMap.autoUpdate = false;
  swapForNd(true); renderer.setRenderTarget(rtNd); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); swapForNd(false);
  scene.fog = fog; renderer.shadowMap.enabled = sm; renderer.shadowMap.autoUpdate = true;
  if (window.DEBUG_ND) { const dm = new THREE.MeshBasicMaterial({ map: rtNd.texture }); const ds = fs(dm); renderer.setRenderTarget(null); renderer.render(ds, fsCam); return true; }
  // ink + grade
  const D = dofAt(f);
  inkU.px.value = 2.5; inkU.flash.value = window.DEBUG_E ? -1 : (C.flash || 0); inkU.vig.value = L.vig ?? 0.22;
  renderer.setRenderTarget(rtInk); renderer.render(inkScene, fsCam);
  // lens
  dofU.focus.value = D.focus; dofU.cinf.value = D.cinf; dofU.near.value = D.near ?? 1;
  renderer.setRenderTarget(null); renderer.render(dofScene, fsCam);
  return true;
};
window.TOTAL = TOTAL;
window.ready = true;
