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
  thatch: toon({ color: '#c9a35a' }), palmTop: toon({ color: '#4a7a34' }), volcano: toon({ color: '#6a6a72' }),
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
// Balinese village: pura temple with tiered meru roofs at the back, village
// houses, rice terraces, a cemetery and a cauldron to the east.
const DECK = 6;
const world = new THREE.Group(); scene.add(world);
const ground = add(new THREE.PlaneGeometry(520, 520), M.grass, 0, DECK, 0, world, { cast: false }); ground.rotation.x = -Math.PI / 2;
const road = add(new THREE.PlaneGeometry(70, 4.6), M.dirt, 0, DECK + 0.01, 0, world, { cast: false }); road.rotation.x = -Math.PI / 2;
const patch = add(new THREE.CircleGeometry(4.2, 24), M.dirt, 0, DECK + 0.015, 0, world, { cast: false }); patch.rotation.x = -Math.PI / 2;

// ---- pura temple (back, facing +z) ----
const banners = [];
const pura = new THREE.Group(); pura.position.set(0, DECK, -14); world.add(pura);
add(tbox(15, 1.2, 11, 2), M.stone, 0, 0.6, 0, pura);
add(tbox(5, 0.4, 1.4, 2), M.stone, 0, 0.2, 5.9, pura);
add(tbox(4, 0.4, 1.2, 2), M.stone, 0, 0.6, 5.7, pura);
for (const s of [-1, 1]) { // candi bentar split-gate pillars
  add(tbox(1.3, 4.6, 1.3, 2), M.stone, s * 2.4, 1.2 + 2.3, 5.2, pura);
  const cap = add(new THREE.ConeGeometry(1.1, 1.3, 4), M.thatch, s * 2.4, 1.2 + 4.6 + 0.65, 5.2, pura); cap.rotation.y = Math.PI / 4;
}
// meru towers: three tiered thatch roofs
const meru = (x, z, tiers) => {
  const g = new THREE.Group(); g.position.set(x, 1.2, z); pura.add(g);
  add(tbox(3.2, 1.6, 3.2, 2), M.stone, 0, 0.8, 0, g);
  for (let i = 0; i < tiers; i++) {
    const r = 2.3 - i * 0.45, y = 2.4 + i * 1.15;
    add(tbox(2 * r * 0.75, 0.3, 2 * r * 0.75, 2), M.wood, 0, y - 0.15, 0, g);
    const rf = add(new THREE.ConeGeometry(r, 0.95, 4), M.thatch, 0, y + 0.35, 0, g); rf.rotation.y = Math.PI / 4;
  }
  add(new THREE.CylinderGeometry(0.08, 0.08, 0.7, 6), M.bronze, 0, 2.4 + (tiers - 1) * 1.15 + 1.05, 0, g);
};
meru(-4.6, -2, 3); meru(0, -3, 5); meru(4.6, -2, 3);
// back shrine wall
add(tbox(13, 2.4, 0.7, 2), M.stoneMoss, 0, 1.2 + 1.2, -5.2, pura);
// penjor bamboo poles with pennants at the gate
for (const s of [-1, 1]) {
  const pole = add(new THREE.CylinderGeometry(0.07, 0.09, 7.5, 8), M.wood, s * 6.5, 1.2 + 3.75, 4.6, pura);
  pole.rotation.z = -s * 0.12;
  const fl = add(new THREE.PlaneGeometry(0.9, 2.2), s < 0 ? toon({ color: '#c0302c', side: THREE.DoubleSide }) : toon({ color: '#e8c268', side: THREE.DoubleSide }), s * 6.5, 1.2 + 5.6, 4.6, pura);
  fl.userData.sway = true; banners.push(fl);
}

// ---- village houses (thatch roofs) ----
const house = (x, z, w, d, h, rot, mat = M.plaster) => {
  const g = new THREE.Group(); g.position.set(x, DECK, z); g.rotation.y = rot; world.add(g);
  add(tbox(w, h, d, 2), mat, 0, h / 2, 0, g);
  const rf = add(new THREE.ConeGeometry(Math.hypot(w, d) / 2 + 0.5, 1.8, 4), M.thatch, 0, h + 0.9, 0, g); rf.rotation.y = Math.PI / 4; rf.scale.set(w / Math.hypot(w, d) * 1.414, 1, d / Math.hypot(w, d) * 1.414);
  add(box(0.9, 1.8, 0.1), M.door, 0, 0.9, d / 2 + 0.03, g, { cast: false });
  for (const s of [-1, 1]) add(box(0.6, 0.7, 0.1), M.window, s * w * 0.3, h * 0.62, d / 2 + 0.03, g, { cast: false });
  return g;
};
const rh = P.rng(12);
house(-12, -8, 5, 4.5, 3.4, 0.15); house(12, -8, 5, 4.5, 3.4, -0.15, M.plaster2);
house(-19, -13, 4.5, 4, 3.2, 0.4); house(19, -13, 4.5, 4, 3.2, -0.4, M.plaster2);
house(-26, 3, 4, 4, 3.0, 1.2); house(30, -12, 4, 4, 3.0, -1.2, M.plaster2);

// ---- rice terraces behind the pura ----
for (let i = 0; i < 4; i++) {
  const z = -21 - i * 3.2, y = DECK + 0.25 + i * 0.55;
  add(tbox(64, 0.55, 3.4, 2), M.grass, 0, y, z, world, { cast: false });
  const wtr = add(new THREE.PlaneGeometry(62, 2.6), toon({ color: '#7fb8a0' }), 0, y + 0.29, z, world, { cast: false }); wtr.rotation.x = -Math.PI / 2;
}

// ---- banyan tree (west) ----
const banyan = new THREE.Group(); banyan.position.set(-16, DECK, -4); world.add(banyan);
add(new THREE.CylinderGeometry(0.5, 0.7, 3.2, 10), M.trunk, 0, 1.6, 0, banyan);
for (const [x, y, z, s] of [[0, 4.6, 0, 3.2], [-2.2, 3.9, 0.8, 2.2], [2.2, 4.0, -0.6, 2.4], [0.4, 5.4, 0.5, 2.0]]) {
  const c = add(new THREE.SphereGeometry(1, 12, 8), M.cypress, x, y, z, banyan); c.scale.set(s, s * 0.62, s);
}
for (let i = 0; i < 5; i++) add(new THREE.CylinderGeometry(0.05, 0.04, 1.6, 6), M.trunk, -1.5 + i * 0.75, 2.6, 1.2, banyan);

// ---- palms ----
const palm = (x, z, h = 7) => {
  const g = new THREE.Group(); g.position.set(x, DECK, z); world.add(g);
  const t = add(new THREE.CylinderGeometry(0.18, 0.28, h, 8), M.trunk, 0, h / 2, 0, g); t.rotation.z = 0.07;
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    const fr = add(tbox(2.6, 0.08, 0.7, 1), M.palmTop, Math.cos(a) * 1.2, h + 0.3, Math.sin(a) * 1.2, g);
    fr.rotation.y = -a; fr.rotation.z = 0.35;
  }
  const c = add(new THREE.SphereGeometry(0.8, 10, 8), M.palmTop, 0.3, h + 0.4, 0, g); c.scale.set(1.4, 0.6, 1.4);
  return g;
};
palm(-8, -18, 8); palm(9, -18, 7); palm(-28, -10, 8); palm(30, -12, 7);

// ---- cemetery (east) ----
const cemetery = new THREE.Group(); cemetery.position.set(20, DECK, -2); world.add(cemetery);
add(tbox(11, 1.0, 0.5, 2), M.stoneMoss, 0, 0.5, -5.5, cemetery);
for (const s of [-1, 1]) add(tbox(0.5, 1.0, 6, 2), M.stoneMoss, s * 5.4, 0.5, -2.8, cemetery);
const graveRt = P.rng(21);
for (let i = 0; i < 6; i++) {
  const gx = -3.6 + i * 1.45 + graveRt() * 0.4, gz = -1.2 - (i % 2) * 1.6;
  const slab = add(tbox(0.9, 1.3 + graveRt() * 0.4, 0.28, 1), M.stoneMoss, gx, 0.65, gz, cemetery);
  slab.rotation.z = (graveRt() - 0.5) * 0.12; slab.rotation.x = -0.08;
  add(tbox(0.5, 0.3, 0.5, 1), M.wood, gx + 0.7, 0.15, gz + 0.9, cemetery); // offering basket
  add(new THREE.SphereGeometry(0.16, 8, 6), toon({ color: '#e87a9a' }), gx + 0.7, 0.38, gz + 0.9, cemetery);
}
// frangipani tree
const frang = new THREE.Group(); frang.position.set(24, DECK, -6); world.add(frang);
add(new THREE.CylinderGeometry(0.22, 0.3, 2.6, 8), M.trunk, 0, 1.3, 0, frang);
for (const [x, y, z, s] of [[0, 3.2, 0, 1.6], [-1.1, 2.8, 0.4, 1.1], [1.1, 2.9, -0.3, 1.2]]) {
  const c = add(new THREE.SphereGeometry(1, 10, 8), toon({ color: '#8fb86a' }), x, y, z, frang); c.scale.set(s, s * 0.6, s);
}

// ---- cauldron (east, by the cemetery) ----
const cauldron = new THREE.Group(); cauldron.position.set(16, DECK, 0.5); world.add(cauldron);
for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; const leg = add(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 6), M.iron, Math.cos(a) * 0.4, 0.45, Math.sin(a) * 0.4, cauldron); leg.rotation.z = Math.cos(a) * 0.22; leg.rotation.x = -Math.sin(a) * 0.22; }
add(new THREE.CylinderGeometry(0.72, 0.5, 0.75, 16), M.iron, 0, 1.05, 0, cauldron);
const fire = add(new THREE.CircleGeometry(0.4, 12), new THREE.MeshBasicMaterial({ color: '#ff8c2e' }), 0, 0.55, 0, cauldron, { cast: false }); fire.rotation.x = -Math.PI / 2;
const embers = add(new THREE.CircleGeometry(0.58, 16), new THREE.MeshBasicMaterial({ color: '#7dff5e' }), 0, 1.44, 0, cauldron, { cast: false }); embers.rotation.x = -Math.PI / 2;

// ---- trees (keep the stage, road, pura and cemetery clear) ----
const cypress = (x, z, h = 7, y = DECK) => { const g = new THREE.Group(); g.position.set(x, y, z); world.add(g); add(new THREE.CylinderGeometry(0.15, 0.2, 1, 6), M.trunk, 0, 0.5, 0, g); const c = add(new THREE.SphereGeometry(1, 10, 10), M.cypress, 0, 0.9 + h / 2, 0, g); c.scale.set(0.95, h / 2, 0.95); return g; };
const pine = (x, z, h = 6, y = DECK) => { const g = new THREE.Group(); g.position.set(x, y, z); world.add(g); const t = add(new THREE.CylinderGeometry(0.2, 0.3, h, 6), M.trunk, 0, h / 2, 0, g); t.rotation.z = 0.08; const c = add(new THREE.SphereGeometry(1, 12, 8), M.pine, 0.3, h + 0.3, 0, g); c.scale.set(3.2, 1.1, 3.2); return g; };
const rt = P.rng(44);
for (let i = 0; i < 44; i++) {
  const x = (rt() - 0.5) * 150, z = (rt() - 0.5) * 120;
  if (Math.abs(z) < 5.5 && Math.abs(x) < 34) continue; // keep the road clear
  if (z > 8 && Math.abs(x) < 22) continue; // keep the camera corridor clear
  if (Math.abs(x) < 14 && z < -6 && z > -20) continue; // keep the pura clear
  if (Math.hypot(x - 20, z + 2) < 10) continue; // keep the cemetery clear
  if (Math.hypot(x - 16, z - 0.5) < 5) continue; // keep the cauldron clear
  (i % 3 ? cypress : pine)(x, z, 5 + rt() * 4);
}
for (let i = 0; i < 20; i++) { const s = i % 2 ? 1 : -1; const z = (rt() < 0.5 ? -1 : 1) * (16 + rt() * 14); add(new THREE.SphereGeometry(0.9 + rt() * 0.8, 10, 8), M.bush, s * (8 + rt() * 20), DECK + 0.3, z, world).scale.y = 0.7; }
// volcano (Agung) far north + rolling hills + mountains (far)
const volc = new THREE.Group(); volc.position.set(-160, DECK - 11, -330); world.add(volc);
add(new THREE.ConeGeometry(95, 135, 9), M.volcano, 0, 67, 0, volc, { cast: false });
add(new THREE.ConeGeometry(26, 38, 9), M.snow, 0, 118, 0, volc, { cast: false });
for (let i = 0; i < 16; i++) { const a = rt() * Math.PI * 2, d = 280 + rt() * 170; const h = add(new THREE.SphereGeometry(30 + rt() * 30, 20, 10), i % 2 ? M.hill : M.hillFar, Math.cos(a) * d, DECK - 14, Math.sin(a) * d, world, { cast: false }); h.scale.y = 0.4 + rt() * 0.25; }
for (let i = 0; i < 14; i++) { const a = rt() * Math.PI * 2, d = 520 + rt() * 200, hh = 120 + rt() * 120, r_ = 110 + rt() * 70; const g = new THREE.Group(); g.position.set(Math.cos(a) * d, DECK - 11, Math.sin(a) * d); world.add(g); add(new THREE.ConeGeometry(r_, hh, 7), M.mount, 0, hh / 2, 0, g, { cast: false }); add(new THREE.ConeGeometry(r_ * 0.3, hh * 0.3, 7), M.snow, 0, hh * 0.86, 0, g, { cast: false }); }

// clouds: painted billboards far away (no fog, no ink)
const clouds = [];
{ const r = P.rng(90);
  for (let i = 0; i < 14; i++) {
    const c = document.createElement('canvas'); c.width = 600; c.height = 400; const pen = new T.Pen(c.getContext('2d')); pen.ol = 0;
    pen.g.translate(300, 200); pen.g.scale(1.4, 1.2); pen.g.translate(-300, -200); T.fxCloud(pen, i + 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.667), new THREE.MeshBasicMaterial({ map: P.tex(c), transparent: true, fog: false, depthWrite: false }));
    const a = r() * Math.PI * 2, d = 650 + r() * 250; m.position.set(Math.cos(a) * d, 120 + r() * 160, Math.sin(a) * d); m.scale.setScalar(160 + r() * 140);
    m.userData.ndSkip = true; m.renderOrder = -1; scene.add(m); clouds.push(m);
  } }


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
  // pura pennants sway; cauldron brew glows and bubbles
  for (let i = 0; i < banners.length; i++) banners[i].rotation.y = Math.sin(f * 0.12 + i * 1.7) * 0.08;
  embers.material.color.setHSL(0.33, 1, 0.5 + 0.12 * Math.sin(f * 0.5));
  const bub = 1 + 0.08 * Math.sin(f * 0.9);
  embers.scale.set(bub, bub, 1);
  fire.material.color.setHSL(0.07, 1, 0.55 + 0.08 * Math.sin(f * 0.7 + 1));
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
    if (a.blob !== false && a.y < (a.ground ?? DECK) + 0.5) { c.blob.visible = true; c.blob.position.set(a.x, (a.ground ?? DECK) + 0.02, a.z); c.blob.scale.set(0.95 * s, 0.6 * s, 1); }
  });
}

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
