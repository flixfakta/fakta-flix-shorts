import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import { SHOTS, TOTAL, shotAt, camAt, dofAt, LIGHTS, lightFor, actorsAt, worldAt, fxAt } from './story.js';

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

// ---------- Gang Kenanga: pos ronda, warung Bu Siti, gudang, kamar Bagas ----------
// Sumbu sama: gang sepanjang z, kamera di z+ melihat ke -z. DECK = 0.
M.bamboo = toon({ color: '#e0c080' });
M.bambooDark = toon({ color: '#8a6a3a' });
M.shedWood = texM(P.planks(31), 1, 2);
M.bucketRed = toon({ color: '#b8322f' });
M.bucketBlue = toon({ color: '#3f6fb8' });
M.bucketMetal = toon({ color: '#8a8a8a' });
M.blanket = toon({ color: '#3f7f6f' });
M.pillow = toon({ color: '#f0ead8' });

// --- Pos ronda (pusat cerita): tiang, atap, bangku, balok gantung, jam dinding ---
const post = new THREE.Group(); post.position.set(0, 0, -4.5); world.add(post);
add(tbox(2.6, 0.12, 2.2, 2), M.oldWood, 0, 0.06, 0, post, { cast: false }); // lantai papan
for (const [x, z] of [[-1.15, 0.9], [1.15, 0.9], [-1.15, -0.9], [1.15, -0.9]])
  add(tbox(0.14, 2.6, 0.14, 1), M.beamDark, x, 1.3, z, post);
add(tbox(2.6, 1.0, 0.14, 2), M.oldWood, 0, 0.5, -0.95, post); // dinding belakang rendah
add(tbox(3.0, 0.12, 2.6, 1), M.roof, 0, 2.72, 0, post); // atap
add(tbox(2.5, 0.1, 0.1, 1), M.beamDark, 0, 2.1, 0.92, post); // balok gantung depan
add(tbox(1.8, 0.1, 0.5, 1), M.wood, 0, 0.45, -0.6, post); // bangku
for (const x of [-0.8, 0.8]) add(tbox(0.1, 0.45, 0.4, 1), M.beamDark, x, 0.22, -0.6, post);

// Kentongan bambu: tabung horizontal + cincin + celah + tali. Posisi diatur worldState.
// Tergantung di balok depan (0, 1.6, -3.58): balok di y=2.1, tali 0.34, badan r=0.17.
const kentongan = new THREE.Group(); world.add(kentongan);
{
  const body = add(new THREE.CylinderGeometry(0.17, 0.17, 0.75, 14), M.bamboo, 0, 0, 0, kentongan);
  body.rotation.z = Math.PI / 2;
  for (const x of [-0.28, 0.28]) { const r = add(new THREE.TorusGeometry(0.175, 0.022, 8, 18), M.bambooDark, x, 0, 0, kentongan); r.rotation.y = Math.PI / 2; }
  add(box(0.42, 0.03, 0.06), M.bambooDark, 0, 0.17, 0, kentongan, { cast: false }); // celah bunyi
  for (const x of [-0.22, 0.22]) add(new THREE.CylinderGeometry(0.015, 0.015, 0.34, 5), M.bambooDark, x, 0.33, 0, kentongan, { cast: false });
}
// Pemukul kayu (di tangan saat menabuh; posisi diatur worldState).
const beater = new THREE.Group(); world.add(beater);
{
  const stick = add(new THREE.CylinderGeometry(0.028, 0.028, 0.5, 8), M.wood, 0, 0, 0, beater);
  stick.rotation.z = 0.5;
  add(new THREE.SphereGeometry(0.06, 10, 8), M.bambooDark, 0.13, 0.24, 0, beater);
}
// Lampu gantung hangat di dalam pos ronda (menerangi kentongan & Mbah di malam hari).
const postLamp = new THREE.Group(); postLamp.position.set(0, 2.35, -4.5); world.add(postLamp);
add(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffe9a8', fog: false }), 0, 0, 0, postLamp, { cast: false });
const postGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.45), new THREE.MeshBasicMaterial({ color: '#ffdf9a', transparent: true, opacity: 0.10, depthWrite: false, fog: false }));
postGlow.position.set(0, 2.35, -4.5); postGlow.userData.ndSkip = true; scene.add(postGlow);
// Jam dinding pos ronda: menunjukkan pukul 2 (jarum pendek ke angka 2, panjang ke 12).
const wallClock = new THREE.Group(); wallClock.position.set(-1.15, 2.0, -3.52); world.add(wallClock);
{
  const face = add(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 24), toon({ color: '#f5f0e0' }), 0, 0, 0, wallClock);
  face.rotation.x = Math.PI / 2;
  add(new THREE.TorusGeometry(0.22, 0.025, 8, 24), M.poleDark, 0, 0, 0.03, wallClock);
  const hour = add(box(0.03, 0.13, 0.02), M.poleDark, 0.045, 0.045, 0.04, wallClock, { cast: false });
  hour.rotation.z = -Math.PI / 3; // ke angka 2
  add(box(0.025, 0.17, 0.02), M.poleDark, 0, 0.085, 0.04, wallClock, { cast: false }); // menit ke 12
  add(new THREE.SphereGeometry(0.025, 8, 6), M.poleDark, 0, 0, 0.045, wallClock, { cast: false });
}

// --- Warung Bu Siti: kios kecil di sisi kiri gang, menghadap jalan ---
const warung = new THREE.Group(); warung.position.set(-3.4, 0, -8.2); world.add(warung);
add(tbox(3.2, 2.6, 2.4, 2), M.warmYellow, 0, 1.3, 0, warung);
const wr = add(new THREE.ConeGeometry(1.9, 1.0, 4), M.roof, 0, 3.1, 0, warung); wr.rotation.y = Math.PI / 4;
add(tbox(2.6, 0.1, 1.0, 1), M.roof, 0, 2.45, 1.3, warung); // awning depan
add(tbox(2.2, 0.9, 0.6, 1), M.wood, 0, 0.45, 1.35, warung); // meja etalase
add(box(1.6, 0.5, 0.08), M.warmBlue, 0, 2.2, 1.23, warung, { cast: false }); // papan nama (polos, tanpa teks)
for (const [x, c] of [[-0.8, '#b8322f'], [-0.3, '#3f7f4a'], [0.2, '#d9a441'], [0.7, '#4f7fb8']])
  add(box(0.34, 0.28, 0.3), toon({ color: c }), x, 1.05, 1.35, warung, { cast: false }); // barang dagangan
// Kabel dari tiang ke atap warung.
{
  const a = new THREE.Vector3(-2.3, 4.4, -9), b = new THREE.Vector3(-3.4, 3.2, -8.2);
  const d = new THREE.Vector3().subVectors(b, a), len = d.length();
  const w = add(new THREE.CylinderGeometry(0.02, 0.02, len, 5), M.poleDark, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, world, { cast: false });
  w.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
}
// Cahaya api di atap warung (nyala saat kebakaran, diatur worldState).
const fireGlow = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 2.0), new THREE.MeshBasicMaterial({ color: '#ff8a2a', transparent: true, opacity: 0.30, depthWrite: false, fog: false }));
fireGlow.position.set(-3.4, 2.4, -6.8); fireGlow.userData.ndSkip = true; scene.add(fireGlow);
const fireCore = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.2), new THREE.MeshBasicMaterial({ color: '#ffd23a', transparent: true, opacity: 0.5, depthWrite: false, fog: false }));
fireCore.position.set(-3.4, 2.0, -6.5); fireCore.userData.ndSkip = true; scene.add(fireCore);

// --- Gudang belakang rumah Bagas: kayu, pintu sedikit terbuka ---
const shed = new THREE.Group(); shed.position.set(3.1, 0, -6.8); world.add(shed);
add(tbox(2.0, 2.2, 1.8, 2), M.shedWood, 0, 1.1, 0, shed);
const sr = add(new THREE.ConeGeometry(1.9, 1.0, 4), M.roof, 0, 2.7, 0, shed); sr.rotation.y = Math.PI / 4;
const shedDoor = add(box(0.8, 1.7, 0.08), M.door, -0.3, 0.85, 0.93, shed, { cast: false });
shedDoor.rotation.y = 0.35; // sedikit terbuka

// --- Kamar Bagas (S4): interior gelap, kasur, jendela bulan ---
const bedroom = new THREE.Group(); world.add(bedroom);
add(tbox(0.2, 2.9, 4.6, 2), M.plaster2, -8.5, 1.45, -7, bedroom); // dinding belakang
add(tbox(3.4, 0.12, 4.6, 2), M.oldWood, -6.8, 0.06, -7, bedroom, { cast: false }); // lantai kayu
add(tbox(3.4, 2.9, 0.2, 2), M.plaster, -6.8, 1.45, -9.25, bedroom); // dinding samping
add(tbox(3.4, 2.9, 0.2, 2), M.plaster, -6.8, 1.45, -4.75, bedroom); // dinding samping
add(tbox(1.1, 0.35, 2.0, 1), M.wood, -7.9, 0.18, -7.8, bedroom); // kasur
add(tbox(0.9, 0.14, 0.6, 1), M.pillow, -7.9, 0.42, -8.5, bedroom, { cast: false }); // bantal
add(tbox(1.0, 0.1, 1.2, 1), M.blanket, -7.9, 0.4, -7.4, bedroom, { cast: false }); // selimut
const moonWin = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.7), new THREE.MeshBasicMaterial({ color: '#7a9ac8', fog: false }));
moonWin.position.set(-8.38, 1.8, -6.2); moonWin.rotation.y = Math.PI / 2; moonWin.userData.ndSkip = true; bedroom.add(moonWin);
add(box(0.66, 0.06, 0.06), M.beamDark, -8.36, 1.8, -6.2, bedroom, { cast: false }); // bingkai jendela horizontal
add(box(0.06, 0.76, 0.06), M.beamDark, -8.36, 1.8, -6.2, bedroom, { cast: false }); // bingkai jendela vertikal
add(box(0.5, 0.5, 0.4), M.wood, -8.1, 0.25, -5.6, bedroom); // meja kecil

// --- Pagar rendah untuk adegan mengintip (S7) ---
const peekFence = new THREE.Group(); peekFence.position.set(1.1, 0, -2.9); world.add(peekFence);
for (let x = -0.8; x <= 0.8; x += 0.8) add(tbox(0.1, 1.1, 0.12, 1), M.beam, x, 0.55, 0, peekFence);
for (const y of [0.4, 0.9]) add(tbox(1.8, 0.09, 0.08, 1), M.beam, 0, y, 0, peekFence);

// --- Keranjang pasar Mbah (S7 pergi, S13 pulang) ---
const basket = new THREE.Group(); world.add(basket);
add(new THREE.CylinderGeometry(0.26, 0.2, 0.3, 12), toon({ color: '#a8763e' }), 0, 0.15, 0, basket);
{ const h = add(new THREE.TorusGeometry(0.24, 0.03, 6, 16, Math.PI), M.poleDark, 0, 0.3, 0, basket, { cast: false }); }

// --- Ember warga (S17) ---
const buckets = new THREE.Group(); world.add(buckets);
for (const [x, z, m] of [[-2.8, -6.0, M.bucketRed], [-2.4, -6.4, M.bucketMetal], [-3.2, -5.8, M.bucketBlue]])
  add(new THREE.CylinderGeometry(0.16, 0.13, 0.26, 12), m, x, 0.13, z, buckets);

// --- Jendela menyala satu per satu (S16) ---
const litWindows = new THREE.Group(); world.add(litWindows);
for (const [x, y, z] of [[-5.5, 1.8, -16.15], [-1.2, 1.9, -18.05], [3.4, 1.7, -16.65], [7.5, 1.8, -19.05]]) {
  const w = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.72), new THREE.MeshBasicMaterial({ color: '#ffe9a8', fog: false }));
  w.position.set(x, y, z); w.userData.ndSkip = true; litWindows.add(w);
}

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
  const isNight = S.light === 'malam' || S.light === 'malamApi';
  postLamp.visible = postGlow.visible = isNight;
  if (isNight) postGlow.quaternion.copy(camera.quaternion);
  const id = shotAt(f).id;
  const n = parseInt(id.slice(1), 10);
  wallClock.visible = !['s7', 's8', 's19'].includes(id); // jam statis 02:00, salah untuk sore/fajar
  // Kentongan: tergantung di pos ronda (S1-S7, S11, S16-S19), dibawa Bagas (S8),
  // diserahkan (S15); tersembunyi di gudang saat S9, S10, S12, S13, S14.
  const hang = !['s8', 's9', 's10', 's15'].includes(id); // tergantung kecuali dibawa/disembunyikan
  kentongan.visible = hang || id === 's8' || id === 's15';
  if (hang) { kentongan.position.set(0, 1.6, -3.58); kentongan.rotation.z = S.kentonganShake || 0; }
  if (id === 's8') kentongan.position.set(2.2, 1.05, -5.6);
  if (id === 's15') kentongan.position.set(0.05, 0.85, -3.55);
  // Pemukul: di tangan saat menabuh (S1, S11, S16, S18, S19) dan close-up tangan (S14).
  beater.visible = ['s1', 's11', 's14', 's16', 's18', 's19'].includes(id);
  if (id === 's14') beater.position.set(1.05, 1.05, -3.55);
  else if (id === 's18' || id === 's19') beater.position.set(1.2, 1.2, -3.7);
  else if (beater.visible) beater.position.set(0.18, 1.55, -3.7);
  beater.rotation.z = id === 's14' ? 0.9 : 0.5;
  // Set per shot.
  bedroom.visible = id === 's4';
  peekFence.visible = id === 's7';
  buckets.visible = id === 's17';
  litWindows.visible = id === 's16';
  fireGlow.visible = fireCore.visible = ['s9', 's11', 's13'].includes(id);
  // Keranjang pasar: S7 Mbah berjalan pergi, S13 Mbah pulang.
  basket.visible = id === 's7' || id === 's13';
  if (id === 's7') { const u = Math.min(1, Math.max(0, (f - 810) / 134)); basket.position.set(1.05, 0.75, -3.0 - u * 3.4); }
  if (id === 's13') basket.position.set(1.35, 0.75, -3.4);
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
