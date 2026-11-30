import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import { SHOTS, TOTAL, shotAt, camAt, dofAt, LIGHTS, lightFor, actorsAt, worldAt, fxAt } from './story.js';
import { GLTFLoader } from './lib/GLTFLoader.js';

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
const DECK = 6, HALF = 26, BW = 2.3; // deck top height, half length, half width
const world = new THREE.Group(); scene.add(world);
// river
const waterU = { t: { value: 0 }, deep: { value: new THREE.Color('#2f6f8f') }, shal: { value: new THREE.Color('#5fa8bf') }, glint: { value: new THREE.Color('#e9f6ff') } };
const waterMat = new THREE.ShaderMaterial({
  uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...waterU }, fog: true,
  vertexShader: `#include <fog_pars_vertex>
    varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vec4 mvPosition = viewMatrix*w; gl_Position = projectionMatrix*mvPosition;
    #include <fog_vertex>
    }`,
  fragmentShader: `#include <fog_pars_fragment>
    uniform float t; uniform vec3 deep, shal, glint; varying vec3 vW;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
    float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
    void main(){ vec2 p = vW.xz*vec2(.35,.12) + vec2(0., -t*.25);
      float n = noise(p) * .6 + noise(p*2.3 + 7.) * .4; float edge = smoothstep(10., 17., abs(vW.x));
      vec3 c = mix(deep, shal, .35 + .4*n + .4*edge);
      float streak = smoothstep(.72, .78, noise(vW.xz*vec2(.8,.09) + vec2(0., -t*.6))) * (1.-edge*.5);
      c = mix(c, glint, streak*.75);
      gl_FragColor = vec4(c,1.);
      #include <fog_fragment>
    }`,
});
const water = new THREE.Mesh(new THREE.PlaneGeometry(60, 2300), waterMat); water.rotation.x = -Math.PI / 2; water.position.y = 0;
water.userData.nd = waterNd; water.receiveShadow = false; scene.add(water);
// banks: flat top at DECK, slope to the water
const bankGeo = (s) => { // s=-1 near (x<0), +1 far
  const shape = new THREE.Shape(); shape.moveTo(14.5 * s, -1.2); shape.lineTo(20.5 * s, DECK - 0.02); shape.lineTo(1150 * s, DECK - 0.02); shape.lineTo(1150 * s, -1.2);
  const g = new THREE.ExtrudeGeometry(shape, { depth: 2300, bevelEnabled: false }); g.translate(0, 0, -1150); return g;
};
const bankMat = M.grass.clone(); bankMat.map = M.grass.map.clone(); bankMat.map.repeat.set(0.25, 0.25); bankMat.map.needsUpdate = true;
for (const s of [-1, 1]) add(bankGeo(s), [M.dirt, bankMat], 0, 0, 0, world, { cast: false });
// path from the gate to the village (near bank)
const road = add(new THREE.PlaneGeometry(40, 4.2), M.dirt, -46, DECK + 0.01, 0, world, { cast: false }); road.rotation.x = -Math.PI / 2;
const road2 = add(new THREE.PlaneGeometry(40, 4.2), M.dirt, 46, DECK + 0.01, 0, world, { cast: false }); road2.rotation.x = -Math.PI / 2;
// stone abutments
for (const s of [-1, 1]) add(tbox(7, DECK + 1.5, 6.4, 2.4), M.stone, s * 21.2, (DECK - 1.5) / 2 - 0.25, 0, world);
// deck
const deck = add(tbox(HALF * 2 - 2, 0.28, BW * 2, 1), M.plank, 0, DECK - 0.14, 0, world);
{ const uv = deck.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), uv.getY(i)); }
M.plank.map.rotation = Math.PI / 2;
// stringers and cap beams
for (const z of [-1.6, 0, 1.6]) add(tbox(HALF * 2 - 4, 0.45, 0.35, 2), M.beam, 0, DECK - 0.5, z, world);
const PILES_X = [-12, -6, 0, 6, 12], piles = [];
for (const x of PILES_X) {
  add(tbox(0.5, 0.45, BW * 2 + 0.6, 2), M.beam, x, DECK - 0.95, 0, world);
  for (const z of [-1.8, 0, 1.8]) {
    const g = new THREE.CylinderGeometry(0.3, 0.34, DECK + 1.2, 12, 1); const pm = add(g, z === 0 ? M.rotB : M.rot, x, (DECK - 1.2) / 2 - 0.6, z, world);
    piles.push(pm);
  }
  // X braces across the bent
  for (const s of [-1, 1]) { const b = add(tbox(0.18, 6.0, 0.22, 2), M.beamDark, x + 0.32, 2.8, 0, world); b.rotation.x = s * Math.atan2(3.6, 5.6); }
}
// longitudinal diagonal braces between bents (one breaks in shot 8)
const braces = [];
for (let i = 0; i < PILES_X.length - 1; i++) for (const z of [-1.8, 1.8]) {
  const x0 = PILES_X[i], x1 = PILES_X[i + 1], L = Math.hypot(6, 3.4);
  const b = add(tbox(L, 0.22, 0.18, 2), M.beamDark, (x0 + x1) / 2, 3.2, z + Math.sign(z) * 0.36, world); b.rotation.z = (i % 2 ? 1 : -1) * Math.atan2(3.4, 6);
  braces.push(b);
}
// bracket fungus + hanging moss on piles (3D, inked)
const fung = toon({ color: '#e9dcb8' }), mossM = toon({ color: '#557a2e' });
{ const r = P.rng(31); for (const pm of piles) for (let k = 0; k < 4; k++) {
  const y = 1 + r() * 3.5, a = r() * 6.28, f = add(new THREE.SphereGeometry(0.22 + r() * 0.12, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), fung, pm.position.x + Math.cos(a) * 0.3, y, pm.position.z + Math.sin(a) * 0.3, world);
  f.scale.set(1, 0.35, 1); f.rotation.y = a;
  if (k < 2) { const mo = add(new THREE.ConeGeometry(0.12, 0.6 + r() * 0.5, 5), mossM, pm.position.x + Math.cos(a + 2) * 0.32, DECK - 1.4 - r() * 0.4, pm.position.z + Math.sin(a + 2) * 0.32, world); mo.rotation.x = Math.PI; }
} }
// railings
for (let x = -HALF + 2; x <= HALF - 2; x += 2.5) for (const z of [-BW + 0.12, BW - 0.12]) add(tbox(0.16, 1.15, 0.16, 1), M.beam, x, DECK + 0.57, z, world);
for (const z of [-BW + 0.12, BW - 0.12]) { add(tbox(HALF * 2 - 4, 0.16, 0.2, 2), M.beam, 0, DECK + 1.12, z, world); add(tbox(HALF * 2 - 4, 0.1, 0.12, 2), M.beam, 0, DECK + 0.6, z, world); }
// gate at the near end (x=-20.2)
const gate = new THREE.Group(); world.add(gate);
const gateStone = [];
for (const z of [-2.95, 2.95]) { gateStone.push(add(tbox(1.1, 5.2, 1.1, 1.6), M.stone, -20.2, DECK + 2.6, z, gate)); gateStone.push(add(tbox(1.4, 0.4, 1.4, 1.6), M.stone, -20.2, DECK + 5.3, z, gate)); }
gateStone.push(add(tbox(1.2, 0.9, 7.2, 1.6), M.stone, -20.2, DECK + 5.9, 0, gate));
const eagle = add(new THREE.ConeGeometry(0.35, 0.9, 4), M.bronze, -20.2, DECK + 6.8, 0, gate);
// banner pole + banner
const bannerG = new THREE.Group(); bannerG.position.set(-22.6, DECK, -3.3); world.add(bannerG);
add(new THREE.CylinderGeometry(0.07, 0.07, 6.2, 8), M.wood, 0, 3.1, 0, bannerG);
add(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 8), M.wood, 0, 5.9, 0, bannerG).rotation.x = Math.PI / 2;
const bannerCloth = add(new THREE.PlaneGeometry(1.4, 2.8, 8, 8), M.banner, 0.06, 4.4, 0, bannerG); bannerCloth.rotation.y = Math.PI / 2;
bannerCloth.userData.cloth = bannerCloth.geometry.attributes.position.array.slice();
// guard hut next to the gate
const hut = new THREE.Group(); hut.position.set(-25.5, DECK, -6.2); world.add(hut);
add(tbox(4, 3.2, 3.4, 2), M.stone, 0, 1.6, 0, hut);
const hr = add(new THREE.ConeGeometry(3.2, 1.6, 4), M.roof, 0, 4.0, 0, hut); hr.rotation.y = Math.PI / 4; hr.scale.set(1, 1, 0.85);
add(box(1, 1.9, 0.1), M.door, 0.6, 0.95, 1.72, hut);
// temple on the far hill
const TEMPLE = new THREE.Vector3(62, 0, -16);
const hill = add(new THREE.SphereGeometry(30, 32, 16), M.hill, TEMPLE.x + 4, -10, TEMPLE.z - 4, world, { cast: false }); hill.scale.set(1, 0.85, 0.8);
const temple = new THREE.Group(); temple.position.set(TEMPLE.x, 15.2, TEMPLE.z); temple.rotation.y = rx(-80); world.add(temple);
add(tbox(14, 1.6, 22, 2), M.marbleTop, 0, 0.8, 0, temple);
for (let i = 0; i < 4; i++) add(tbox(14 - i * 0.0, 0.3, 1.4, 2), M.marbleTop, 0, 0.15 + i * 0.3, 11.3 + i * -0.0 + 0.7 - i * 0.35, temple);
const cella = add(tbox(9, 7, 13, 2), M.plaster, 0, 5.1, -3.5, temple);
const columns = [];
const colGeo = new THREE.CylinderGeometry(0.55, 0.62, 7, 14); colGeo.translate(0, 3.5, 0);
const colPos = [];
for (let i = 0; i < 6; i++) colPos.push([-5.6 + i * 2.24, 9.5]);
for (let i = 0; i < 5; i++) { colPos.push([-5.6, 7 - i * 3.6]); colPos.push([5.6, 7 - i * 3.6]); }
for (const [x, z] of colPos) { const c = add(colGeo, M.marble, x, 1.6, z, temple); c.userData.base = c.position.clone(); columns.push(c); }
const entab = add(tbox(13, 1.1, 21, 2), M.marbleTop, 0, 9.15, -0.5, temple);
const pedShape = new THREE.Shape(); pedShape.moveTo(-6.8, 0); pedShape.lineTo(6.8, 0); pedShape.lineTo(0, 2.6); pedShape.closePath();
const roofG = new THREE.Group(); roofG.position.set(0, 9.7, -0.5); temple.add(roofG);
const ped = add(new THREE.ExtrudeGeometry(pedShape, { depth: 21.6, bevelEnabled: false }), M.marbleTop, 0, 0, -10.8, roofG);
for (const s of [-1, 1]) { const rf = add(tbox(7.4, 0.35, 22.2, 2), M.roof, s * 3.35, 1.3, 0, roofG); rf.rotation.z = -s * Math.atan2(2.6, 6.8); }
entab.userData.base = entab.position.clone(); roofG.userData.base = roofG.position.clone();
// village houses (near bank) + a few far ones
const houses = [];
const house = (x, z, w, d, h, rot, mat = M.plaster) => {
  const g = new THREE.Group(); g.position.set(x, DECK, z); g.rotation.y = rot; world.add(g);
  add(tbox(w, h, d, 2), mat, 0, h / 2, 0, g);
  const rf = add(new THREE.ConeGeometry(Math.hypot(w, d) / 2 + 0.5, 1.8, 4), M.roof, 0, h + 0.9, 0, g); rf.rotation.y = Math.PI / 4; rf.scale.set(w / Math.hypot(w, d) * 1.414, 1, d / Math.hypot(w, d) * 1.414);
  add(box(0.9, 1.8, 0.1), M.door, 0, 0.9, d / 2 + 0.03, g, { cast: false });
  for (const s of [-1, 1]) add(box(0.6, 0.7, 0.1), M.window, s * w * 0.3, h * 0.62, d / 2 + 0.03, g, { cast: false });
  houses.push(g); return g;
};
const rh = P.rng(12);
[[-34, -12], [-41, 9], [-48, -14], [-56, 6], [-63, -20], [-70, 0], [-52, 24], [-75, 18]].forEach(([x, z], i) =>
  house(x, z, 4 + rh() * 3, 4 + rh() * 2.5, 3.2 + rh() * 2.4, rh() * 0.6 - 0.3 + (z > 0 ? Math.PI : 0), i % 2 ? M.plaster : M.plaster2));
[[34, 14], [42, 24], [36, -30], [48, 32], [30, 30]].forEach(([x, z], i) => house(x, z, 4 + rh() * 3, 4 + rh() * 2, 3 + rh() * 2, rh() * 3, i % 2 ? M.plaster2 : M.plaster));
// trees
const cypress = (x, z, h = 7, y = DECK) => { const g = new THREE.Group(); g.position.set(x, y, z); world.add(g); add(new THREE.CylinderGeometry(0.15, 0.2, 1, 6), M.trunk, 0, 0.5, 0, g); const c = add(new THREE.SphereGeometry(1, 10, 10), M.cypress, 0, 0.9 + h / 2, 0, g); c.scale.set(0.95, h / 2, 0.95); return g; };
const pine = (x, z, h = 6, y = DECK) => { const g = new THREE.Group(); g.position.set(x, y, z); world.add(g); const t = add(new THREE.CylinderGeometry(0.2, 0.3, h, 6), M.trunk, 0, h / 2, 0, g); t.rotation.z = 0.08; const c = add(new THREE.SphereGeometry(1, 12, 8), M.pine, 0.3, h + 0.3, 0, g); c.scale.set(3.2, 1.1, 3.2); return g; };
const rt = P.rng(44);
for (let i = 0; i < 34; i++) { const x = -(24 + rt() * 70), z = (rt() - 0.5) * 120; if (Math.abs(z) < 5 && x > -60) continue; (i % 3 ? cypress : pine)(x, z, 5 + rt() * 4); }
for (let i = 0; i < 30; i++) { const x = 24 + rt() * 70, z = (rt() - 0.5) * 140; if (Math.abs(z) < 5 && x < 60) continue; if (Math.hypot(x - TEMPLE.x, z - TEMPLE.z) < 22) continue; (i % 3 ? cypress : pine)(x, z, 5 + rt() * 4); }
for (let i = 0; i < 8; i++) { const a = rt() * 6.28; cypress(TEMPLE.x + Math.cos(a) * 16, TEMPLE.z + Math.sin(a) * 14, 6 + rt() * 3, 13); }
for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; if (s < 0) { rt(); rt(); rt(); continue; } add(new THREE.SphereGeometry(0.9 + rt() * 0.8, 10, 8), M.bush, s * (21.5 + rt() * 12), DECK + 0.3, (rt() - 0.5) * 60, world).scale.y = 0.7; }
// rolling hills + mountains (far)
for (let i = 0; i < 16; i++) { const a = rt() * Math.PI * 2, d = 160 + rt() * 160; const h = add(new THREE.SphereGeometry(40 + rt() * 40, 20, 10), i % 2 ? M.hill : M.hillFar, Math.cos(a) * d, -12, Math.sin(a) * d, world, { cast: false }); h.scale.y = 0.5 + rt() * 0.3; }
for (let i = 0; i < 14; i++) { const a = rt() * Math.PI * 2, d = 520 + rt() * 200, hh = 120 + rt() * 120, r_ = 110 + rt() * 70; const g = new THREE.Group(); g.position.set(Math.cos(a) * d, -5, Math.sin(a) * d); world.add(g); add(new THREE.ConeGeometry(r_, hh, 7), M.mount, 0, hh / 2, 0, g, { cast: false }); add(new THREE.ConeGeometry(r_ * 0.3, hh * 0.3, 7), M.snow, 0, hh * 0.86, 0, g, { cast: false }); }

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

// ---------- new sets for "Pesan dari Nomorku Sendiri" ----------
// Staged on the open banks, clear of the bridge deck, houses and road.
// All floors sit on DECK=6 (top y=6.0, same as the hero's feet).
// (a) Bedroom at night, hero (-40, 16), camera south looking north.
// (b) Morning street corner, hero (-70, -18), motorbike prop to his left.
// (c) Office lift interior, hero (52, 18), doors behind him, open front.
// The vertical frame is narrow (±~1.1 m at the hero, fov 40, d ~5 m), so
// every set keeps its readable props within ~1.5 m of the hero's x.
const setM = {
  wallBed: toon({ color: '#8d86b8' }), wallBed2: toon({ color: '#7a73a4' }),
  floorWood: M.plank, bedFrame: toon({ color: '#5a3a24' }), mattress: toon({ color: '#e8e2d2' }),
  blanket: toon({ color: '#a83232' }), pillow: toon({ color: '#f2ede0' }),
  tableWood: toon({ color: '#6a4a2e' }), phoneBody: toon({ color: '#1c1f26' }),
  asphalt: toon({ color: '#5f636b' }), curb: toon({ color: '#9a9a92' }),
  houseWall: texM(P.plaster(31, 42), 1, 1), houseWall2: texM(P.plaster(32, 200), 1, 1),
  bikeRed: toon({ color: '#c23b2e' }), bikeDark: toon({ color: '#1c1c1c' }), bikeChrome: toon({ color: '#c8ccd2' }),
  liftWall: toon({ color: '#9aa3ad' }), liftDoor: toon({ color: '#6f7a85' }), liftDoor2: toon({ color: '#7d8894' }),
  liftFloor: toon({ color: '#7d838c' }), rail: toon({ color: '#c8ccd2' }),
};
const glowMat = (c) => new THREE.MeshBasicMaterial({ color: c });
const phoneGlowMat = glowMat('#a8d8ff'), lampGlowMat = glowMat('#ffe9b8'),
  moonMat = glowMat('#f4f1de'), starMat = glowMat('#ffffff'),
  winNightMat = glowMat('#0e1a3a'), indicatorMat = glowMat('#ffb347');

// (a) Bedroom — floor 6 x 5 centred (-40, 16); back wall z=13.5, side walls
// x=-43 / -37; bed against the west wall, bedside table + glowing phone
// to the hero's left (camera right); window with night sky on the back wall.
const bedroom = new THREE.Group(); scene.add(bedroom);
add(tbox(6, 0.2, 5, 2), setM.floorWood, -40, 5.9, 16, bedroom);
add(tbox(6, 3.6, 0.25, 2), setM.wallBed, -40, 7.8, 13.5, bedroom);
add(tbox(0.25, 3.6, 5, 2), setM.wallBed2, -43, 7.8, 16, bedroom);
add(tbox(0.25, 3.6, 5, 2), setM.wallBed2, -37, 7.8, 16, bedroom);
// window: dark night-sky plane on the back wall + moon + stars
const win = add(new THREE.PlaneGeometry(1.8, 1.4), winNightMat, -39.3, 7.7, 13.64, bedroom, { cast: false });
win.userData.ndSkip = true;
const moon = add(new THREE.CircleGeometry(0.16, 20), moonMat, -38.9, 8.0, 13.66, bedroom, { cast: false });
moon.userData.ndSkip = true;
for (const [sx, sy] of [[-39.9, 8.1], [-39.6, 7.4], [-38.7, 7.35], [-39.2, 8.25]]) {
  const st = add(new THREE.CircleGeometry(0.03, 8), starMat, sx, sy, 13.66, bedroom, { cast: false });
  st.userData.ndSkip = true;
}
add(tbox(2.0, 0.12, 0.12, 1), setM.bedFrame, -39.3, 8.45, 13.64, bedroom); // window sill top
add(tbox(2.0, 0.12, 0.12, 1), setM.bedFrame, -39.3, 6.95, 13.64, bedroom); // sill bottom
// bed: frame + mattress + blanket + pillow, head at the back wall
add(tbox(1.6, 0.45, 3.0, 2), setM.bedFrame, -42.2, 6.22, 15.0, bedroom);
add(tbox(1.5, 0.25, 2.9, 2), setM.mattress, -42.2, 6.55, 15.0, bedroom);
add(tbox(1.5, 0.12, 1.7, 2), setM.blanket, -42.2, 6.72, 15.6, bedroom);
add(tbox(1.3, 0.18, 0.6, 2), setM.pillow, -42.2, 6.72, 13.9, bedroom);
// bedside table + phone with a glowing screen. Table sits 1.2 m to the
// hero's left (camera right) so the S10/S13 close-ups can include it.
add(tbox(0.7, 0.7, 0.5, 1), setM.tableWood, -38.8, 6.35, 14.3, bedroom);
const phone = add(box(0.32, 0.05, 0.55), setM.phoneBody, -38.8, 6.75, 14.3, bedroom);
phone.rotation.y = 0.3;
const phoneGlow = add(new THREE.PlaneGeometry(0.26, 0.48), phoneGlowMat, -38.8, 6.78, 14.3, bedroom, { cast: false });
phoneGlow.rotation.x = -Math.PI / 2; phoneGlow.rotation.z = 0.3; phoneGlow.userData.ndSkip = true;
// rug in front of the bed (reads as floor colour at night)
add(tbox(2.2, 0.04, 1.4, 1), setM.blanket, -40.6, 6.02, 17.6, bedroom, { cast: false });

// (b) Street corner — asphalt slab, curb, a house wall behind the hero,
// and a simple motorbike prop (two torus wheels + body) to his left.
const street = new THREE.Group(); scene.add(street);
add(tbox(9, 0.2, 7, 2), setM.asphalt, -70, 5.9, -18, street);
add(tbox(9, 0.25, 0.4, 1), setM.curb, -70, 6.12, -14.7, street);
add(tbox(8, 3.4, 0.3, 2), setM.houseWall, -70, 7.7, -21.2, street);
add(tbox(1.2, 1.1, 0.1, 1), setM.houseWall2, -71.6, 7.6, -21.05, street, { cast: false }); // shuttered window
add(tbox(1.2, 1.1, 0.1, 1), setM.houseWall2, -68.4, 7.6, -21.05, street, { cast: false });
const bike = new THREE.Group(); bike.position.set(-69.2, 6, -18.4); bike.scale.setScalar(0.85); street.add(bike);
for (const wx of [-0.75, 0.75]) {
  const wheel = add(new THREE.TorusGeometry(0.35, 0.09, 10, 20), setM.bikeDark, wx, 0.35, 0, bike);
  wheel.rotation.y = 0; // torus lies in XY: side profile faces the camera (+z)
  add(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 8), setM.bikeChrome, wx, 0.35, 0, bike).rotation.x = Math.PI / 2;
}
add(tbox(1.5, 0.18, 0.3, 1), setM.bikeRed, 0, 0.62, 0, bike); // body
add(tbox(0.7, 0.1, 0.28, 1), setM.bikeDark, -0.35, 0.78, 0, bike); // seat
add(tbox(0.5, 0.28, 0.3, 1), setM.bikeRed, 0.55, 0.72, 0, bike); // front fairing
{ const bar = add(new THREE.CylinderGeometry(0.04, 0.04, 0.7, 8), setM.bikeChrome, 0.62, 0.95, 0, bike); bar.rotation.z = Math.PI / 2; }
{ const fork = add(new THREE.CylinderGeometry(0.04, 0.04, 0.75, 8), setM.bikeChrome, 0.72, 0.62, 0, bike); fork.rotation.z = 0.5; }

// (c) Lift interior — floor, back wall with two sliding doors + floor
// indicator, side walls, ceiling with a warm lamp panel. Front is open
// (the camera looks in from z=-14.2).
const lift = new THREE.Group(); scene.add(lift);
add(tbox(5, 0.2, 4, 2), setM.liftFloor, 30, 5.9, -18, lift);
add(tbox(5, 3.5, 0.25, 2), setM.liftWall, 30, 7.75, -20, lift);
add(tbox(0.25, 3.5, 4, 2), setM.liftWall, 27.5, 7.75, -18, lift);
add(tbox(0.25, 3.5, 4, 2), setM.liftWall, 32.5, 7.75, -18, lift);
add(tbox(5, 0.25, 4, 2), setM.liftWall, 30, 9.6, -18, lift); // ceiling
add(tbox(1.1, 2.6, 0.12, 1), setM.liftDoor, 29.45, 7.3, -19.86, lift);
add(tbox(1.1, 2.6, 0.12, 1), setM.liftDoor2, 30.55, 7.3, -19.86, lift);
add(tbox(0.06, 2.6, 0.04, 1), setM.phoneBody, 30, 7.3, -19.78, lift, { cast: false }); // centre seam
for (const hx of [29.8, 30.2]) add(tbox(0.22, 0.06, 0.06, 1), setM.rail, hx, 7.3, -19.76, lift, { cast: false }); // handles
// Round-1 fix: the indicator box (0.7 m) read as a giant black TV with an
// orange sun. Shrunk to 0.4 m with a small lamp.
add(tbox(0.4, 0.22, 0.1, 1), setM.phoneBody, 30, 8.85, -19.84, lift, { cast: false }); // indicator box
const ind = add(new THREE.CircleGeometry(0.05, 16), indicatorMat, 30, 8.85, -19.78, lift, { cast: false });
ind.userData.ndSkip = true;
const lamp = add(new THREE.PlaneGeometry(1.6, 0.8), lampGlowMat, 30, 9.46, -18, lift, { cast: false });
lamp.rotation.x = Math.PI / 2; lamp.userData.ndSkip = true;
{ const rail = add(new THREE.CylinderGeometry(0.05, 0.05, 3.6, 8), setM.rail, 32.3, 7.4, -18, lift); rail.rotation.x = Math.PI / 2; }
// Round-2 fix: the temple hill's surface (y~7.3) cut through the lift at
// (44,-18). Shift the whole lift group to (52,18): +22 x, +36 z.
lift.position.set(22, 0, 36);

// ---------- 3D hero: Blender-modelled Dimas (dimas.glb) ----------
// Modelled in Blender (model_dimas.py): smooth low-poly character, curved
// hairline, 19-bone armature, exported as glTF. Faces +z. Posed by
// worldState() from S.hero3d. On load, materials are swapped to the kit's
// toon materials so the hero matches the world; the normal/depth pass uses
// a skinning-aware ND material (ndMatSkinned) so ink + DOF see the posed
// hero instead of its bind pose. window.ready is set only after the GLB
// loads (render.mjs waits for it).
const heroRoot = new THREE.Group(); heroRoot.rotation.order = 'YXZ';
scene.add(heroRoot); heroRoot.visible = false;
const heroBones = {};   // bone name -> Bone
const heroFace = {};    // part name -> SkinnedMesh (Brow.L/R, Mouth, Pupil.L/R, EyeWhite.L/R)
const heroBase = {};    // part name -> { pos, rot } at load (expression deltas are relative)
let heroLoaded = false;
// Phone prop, parented to the LEFT hand bone once the GLB loads, so it
// follows the arm, the breathing and the tremble. Screen is a glowing
// plane (ndSkip, like the table phone). Visible only when the shot says
// the hero holds it (poseHeroGLB toggles it per frame).
const phoneHand = new THREE.Group(); phoneHand.visible = false;

const ndMatSkinned = new THREE.ShaderMaterial({
  vertexShader: `
    #include <common>
    #include <skinning_pars_vertex>
    varying vec3 vN; varying float vD;
    void main() {
      #include <beginnormal_vertex>
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <defaultnormal_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      vec4 mvPosition = modelViewMatrix * vec4( transformed, 1.0 );
      vD = -mvPosition.z;
      gl_Position = projectionMatrix * mvPosition;
      vN = normalize( transformedNormal );
    }`,
  fragmentShader: `
    varying vec3 vN; varying float vD;
    void main() {
      vec3 n = normalize( vN );
      if ( ! gl_FrontFacing ) n = - n;
      gl_FragColor = vec4( n * .5 + .5, vD );
    }`,
  // NOTE: no `skinning: true` here — ShaderMaterial has no such property;
  // three.js enables USE_SKINNING from object.isSkinnedMesh instead.
  side: THREE.DoubleSide,
});

const heroFaceNames = new Set(['BrowL', 'BrowR', 'MouthSmile', 'MouthFrown', 'MouthNeutral', 'MouthOpen', 'PupilL', 'PupilR', 'EyeWhiteL', 'EyeWhiteR']);
const toonMatFor = (col) => {
  const m = toon({ color: '#' + col.getHexString() });
  m.skinning = true;
  m.side = THREE.DoubleSide;
  return m;
};

new GLTFLoader().load('./dimas.glb', (g) => {
  const root = g.scene;
  root.traverse((o) => {
    const key = o.name.replace(/\./g, ''); // glTF export strips '.' from names
    if (o.isBone) {
      heroBones[key] = o;
      o.userData.restQ = o.quaternion.clone();
    }
    if (o.isMesh || o.isSkinnedMesh) {
      const src = o.material;
      const col = src && src.color ? src.color : new THREE.Color('#ffffff');
      o.material = toonMatFor(col);
      o.castShadow = true;
      o.receiveShadow = true;
      if (heroFaceNames.has(key)) {
        heroFace[key] = o;
        heroBase[key] = { pos: o.position.clone(), rot: o.rotation.clone() };
      }
      // All hero parts are skinned meshes whose geometry is baked in world
      // coords with the node at the model origin, so three.js computes their
      // bounding spheres from the bind pose and then moves the sphere by the
      // node scale/rotation. A scaled/rotated face part (grin 1.7x, frown
      // rotZ PI) puts its bounding-sphere centre outside the frustum and the
      // whole mesh gets frustum-culled even though the shader draws it on the
      // face. The hero is one character, always near the camera: never cull it.
      o.frustumCulled = false;
    }
  });
  heroRoot.add(root);
  // Attach the phone prop to the left hand bone (HandL). The hand bone
  // points down the arm (local +Y = along the limb), so the phone hangs
  // just below the wrist, long axis along the palm; the screen faces
  // local +Z (tuned by stills — see phoneHand.rotation below).
  {
    const body = new THREE.Mesh(box(0.085, 0.165, 0.014), toon({ color: '#1c1f26' }));
    body.castShadow = true;
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.152), phoneGlowMat);
    scr.position.z = 0.008; scr.userData.ndSkip = true;
    phoneHand.add(body, scr);
    // Centre 2.5 cm past the wrist along the bone (toward the fingers):
    // the fist sits at the phone's lower third and the screen clears it.
    // (At -0.075 the phone sat 14 cm BEHIND the fist from the camera's
    // side and the hand sphere hid all but a sliver of screen.)
    phoneHand.position.set(0, 0.025, 0.015);
    // rotation.x ≈ -120°: the phone's long axis points up-back toward
    // the face (top leaning to him, like reading) and the glowing
    // screen faces up-forward, so the camera sees it. (A phone held
    // vertical with the screen square to the face shows the camera only
    // its dark back — the tilt is what makes the screen readable.)
    phoneHand.rotation.set(-2.1, 0, 0);
    if (heroBones['HandL']) heroBones['HandL'].add(phoneHand);
  }
  heroLoaded = true;
  window.__heroBones = heroBones; // debug hook: inspect bone rest orientations
  window.__heroRoot = heroRoot;
  window.ready = true;
}, undefined, (e) => { window.err = 'GLB load failed: ' + (e && e.message ? e.message : e); });

// Pose a bone relative to its rest orientation: restQ * local-rotation.
// (Setting bone.rotation.x directly would destroy the rest orientation,
// which for downward bones is a ~180 deg turn.)
const _eq = new THREE.Quaternion();
const setBoneRot = (bone, x, y, z) => {
  if (!bone) return;
  _eq.setFromEuler(new THREE.Euler(x, y, z, 'XYZ'));
  bone.quaternion.copy(bone.userData.restQ).multiply(_eq);
};

const FACE3D = {
  // mouth: which baked mouth mesh to show (node scale/rotation do NOT change
  // a skinned mesh's rendered shape here, so expressions switch meshes);
  // mouthOpen: 1 shows the open oval instead of any arc (shock).
  neutral: { eye: 1, browY: 0, browRot: 0.12, mouth: 'MouthNeutral', mouthOpen: 0 },
  grin: { eye: 0.75, browY: 0.005, browRot: 0.05, mouth: 'MouthSmile', mouthOpen: 0 },
  shock: { eye: 1.35, browY: 0.045, browRot: 0.02, mouth: null, mouthOpen: 1 },
  nervous: { eye: 1.05, browY: 0.015, browRot: 0.38, mouth: 'MouthNeutral', mouthOpen: 0 },
  worried: { eye: 1.0, browY: 0.02, browRot: 0.30, mouth: 'MouthFrown', mouthOpen: 0 },
};
const poseHeroGLB = (H3, f) => {
  heroRoot.visible = !!H3 && heroLoaded; if (!H3 || !heroLoaded) return;
  if (phoneHand) phoneHand.visible = !!H3.phone;
  const walking = !!H3.walking, ph = H3.walk || 0;
  // --- idle life (EVERY shot): breathing, sway, irregular blinks ---
  // Breath: 4 s cycle. The chest bone scales (feet stay planted — the
  // root never bobs, so he does not float), the spine leans with it and
  // the head drifts slowly. All pure functions of f (deterministic).
  const b = Math.sin(f * Math.PI * 2 / 120);
  const B = heroBones;
  if (B['Chest']) B['Chest'].scale.set(1 + 0.03 * b, 1 + 0.008 * b, 1 + 0.02 * b);
  if (B['Spine']) setBoneRot(B['Spine'], 0.012 * b, 0, 0);
  // weight shift: lateral sway + side roll toward the stance leg,
  // and a slight forward lean into the step (local frame via YXZ order)
  const sway = walking ? 0.03 * Math.sin(ph) : 0;
  heroRoot.position.set(H3.x, DECK + (walking ? Math.abs(Math.cos(ph)) * 0.04 : 0), H3.z + sway);
  heroRoot.rotation.y = H3.yaw || 0;
  heroRoot.rotation.x = (H3.lean || 0) + (walking ? 0.05 + 0.015 * Math.sin(ph) : 0.008 * b + (H3.laugh ? 0.012 * Math.sin(f * 0.35) : 0));
  heroRoot.rotation.z = walking ? 0.03 * Math.sin(ph) : 0.01 * Math.sin(f * 0.05);
  // legs: thigh swings, knee bends while the leg swings forward (shin trails),
  // ankle keeps the foot near-flat to the ground
  for (const [leg, phase] of [[['ThighL', 'ShinL', 'FootL'], ph], [['ThighR', 'ShinR', 'FootR'], ph + Math.PI]]) {
    const thigh = walking ? 0.5 * Math.sin(phase) : 0;
    const kneeBend = walking ? 0.85 * Math.max(0, Math.sin(phase)) : 0;
    setBoneRot(B[leg[0]], thigh, 0, 0);
    setBoneRot(B[leg[1]], -kneeBend, 0, 0);
    setBoneRot(B[leg[2]], walking ? -(thigh - kneeBend) * 0.75 + 0.25 * Math.sin(phase - 0.8) : 0, 0, 0);
  }
  // arms: opposite swing to the same-side leg; elbow stays slightly bent.
  // Idle micro-sway so the arms never hang dead still.
  for (const [arm, phase] of [[['UpperArmL', 'ForearmL'], ph], [['UpperArmR', 'ForearmR'], ph + Math.PI]]) {
    setBoneRot(B[arm[0]], walking ? -0.35 * Math.sin(phase) : 0.02 * Math.sin(f * 0.11 + (arm[0] === 'UpperArmL' ? 0 : 2)), 0, 0);
    setBoneRot(B[arm[1]], walking ? 0.30 + 0.12 * Math.max(0, Math.sin(phase)) : 0.15, 0, 0);
  }
  if (H3.wave) { // LEFT arm raised high, wiggling; right arm hangs.
    // Round 1 used the right arm with -2.35, but the Blender rig's local Z
    // is flipped vs v3: the right arm crossed the body and folded into a V
    // behind the head. The left arm is the near arm at this shot's yaw, so
    // -2.35 raises it up-and-out on the near side, clearly visible.
    setBoneRot(B['UpperArmL'], Math.sin(f * 0.45) * 0.25, 0, -2.35);
    setBoneRot(B['ForearmL'], -0.35, 0, 0);
  }
  // --- phone in the LEFT hand (screen-right side, where the bedside
  // table is): upper arm forward and slightly out, forearm bent up so
  // the hand sits in front of the chest, hand tilted so the glowing
  // screen faces up toward the face/camera. phoneLow (0..1) lowers the
  // hold (realisation / determination beats). Tremble shakes the hand
  // and the head at ~4.5 Hz when the shot asks for it.
  const trem = H3.tremble || 0, tremWave = trem * Math.sin(f * 0.85);
  if (H3.phone) {
    const low = H3.phoneLow || 0;
    setBoneRot(B['UpperArmL'], -0.5 + 0.3 * low + 0.02 * Math.sin(f * 0.11), 0, -0.35);
    setBoneRot(B['ForearmL'], -1.7 + 0.55 * low + 0.05 * Math.sin(f * 0.09) + tremWave, 0, 0);
    setBoneRot(B['HandL'], 0.35, 0, 0);
  }
  // head: pitch + = down toward the phone, yaw + = toward the phone.
  // Independent yaw (turns without the body) + slow sway + tremble;
  // laugh adds a faster shake. (The old shock -0.10 tilt is gone — S11
  // drives the pitch through H3.headPitch so the snap-up is visible.)
  const expr = H3.expr || 'neutral';
  const headPitch = (H3.headPitch || 0) + 0.02 * Math.sin(f * 0.07 + 1) + tremWave;
  let headYaw = (H3.headYaw || 0) + 0.05 * Math.sin(f * 0.045) + trem * 0.5 * Math.sin(f * 0.85 + 2);
  if (H3.laugh) headYaw += 0.12 * Math.sin(f * 0.35);
  setBoneRot(B['Head'], headPitch, headYaw, 0);
  // face: blink (irregular ~2.8 s / ~4.2 s cycles, 3 frames each) +
  // per-expression eyes/brows/mouth
  const F = FACE3D[expr] || FACE3D.neutral;
  const blink = (((f + 13) % 83) < 3 || ((f + 47) % 127) < 3) ? 0.15 : 1;
  for (const s of ['L', 'R']) {
    const eye = heroFace['EyeWhite' + s], pup = heroFace['Pupil' + s];
    if (eye) eye.scale.set(F.eye, blink * F.eye, 1);
    if (pup) pup.scale.set(F.eye, blink * F.eye, 1);
    const brow = heroFace['Brow' + s], base = heroBase['Brow' + s];
    if (brow && base) {
      brow.position.y = base.pos.y + F.browY;
      brow.rotation.z = base.rot.z + (s === 'L' ? F.browRot : -F.browRot);
    }
  }
  // mouth: show exactly one baked mouth mesh for the expression (shock shows
  // the open oval instead). Visibility, not scale: node scale/rotation do not
  // change a skinned mesh's rendered shape here, and scaling the arc to 0 to
  // hide it is what the old code did for shock.
  const mouthName = F.mouthOpen ? 'MouthOpen' : F.mouth;
  for (const key of ['MouthSmile', 'MouthFrown', 'MouthNeutral', 'MouthOpen']) {
    const m = heroFace[key];
    if (m) m.visible = (key === mouthName);
  }
};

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
  waterU.deep.value.set(L.waterDeep); waterU.shal.value.set(L.waterShal); waterU.glint.value.set(L.glint);
}
function placeSun(L, focus) {
  // sun direction from azimuth/elevation in world space
  const az = rx(L.az), el = rx(L.el); tmpV.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  skyU.sunDir.value.copy(tmpV);
  sun.position.copy(focus).addScaledVector(tmpV, 80); sun.target.position.copy(focus);
  const ext = L.shadowExt || 30, sc = sun.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 200; sc.updateProjectionMatrix();
}

function worldState(S, f) {
  // temple collapse
  const k = S.collapse; // 0..1+
  columns.forEach((c, i) => {
    const ord = (i * 7) % columns.length, t = Math.min(1, Math.max(0, (k * 1.6 - ord / columns.length * 0.6)));
    const e = t * t; c.rotation.set(0, 0, 0); c.position.copy(c.userData.base);
    if (t > 0) { const dir = (i % 3) - 1 || 1; c.rotation.z = dir * e * 1.45; c.rotation.x = ((i % 2) * 2 - 1) * e * 0.35; c.position.y -= e * 0.4; }
  });
  const kr = Math.min(1, Math.max(0, k * 1.4 - 0.15)), er = kr * kr;
  entab.position.copy(entab.userData.base); entab.position.y -= er * 7.6; entab.rotation.set(er * 0.1, 0, er * 0.22);
  roofG.position.copy(roofG.userData.base); roofG.position.y -= er * 8.2; roofG.rotation.set(-er * 0.12, 0, -er * 0.38);
  cella.scale.y = 1 - er * 0.45; cella.position.y = 5.1 - er * 1.6;
  // banner: waves, falls in the collapse, gone later
  bannerG.visible = S.banner !== 'gone';
  bannerG.rotation.x = S.banner === 'fall' ? -Math.min(1.45, Math.pow(Math.max(0, S.bannerFall), 2) * 1.45) : 0;
  const pa = bannerCloth.geometry.attributes.position, base = bannerCloth.userData.cloth;
  for (let i = 0; i < pa.count; i++) { const x = base[i * 3], y = base[i * 3 + 1]; const amp = (1.4 - (y + 1.4)) * 0; pa.setZ(i, Math.sin(f * 0.18 + x * 3.2 + y * 1.3) * 0.08 * (x + 0.7)); }
  pa.needsUpdate = true;
  // age: moss / ivy on the gate and the hut
  for (const m of gateStone) m.material = S.old ? M.stoneMoss : M.stone;
  eagle.visible = !S.old;
  // broken brace in shot 8
  const br = braces[2]; br.userData.p0 = br.userData.p0 || br.position.clone(); br.userData.r0 = br.userData.r0 ?? br.rotation.z;
  br.position.copy(br.userData.p0); br.rotation.set(0, 0, br.userData.r0);
  if (S.braceFall > 0) { const t = S.braceFall; br.position.y -= 0.5 * 9.8 * t * t * 0.55; br.position.x += t * 0.6; br.rotation.z = br.userData.r0 + t * 1.3; br.rotation.x = t * 0.5; br.visible = br.position.y > -0.4; }
  else br.visible = true;
  waterU.t.value = f / 30;
  // Motion fix: the hero holds his phone in the bedroom shots now, so
  // the spare phone on the bedside table is hidden — two glowing phones
  // in one shot would read as a continuity error. (The table stays.)
  phone.visible = false; phoneGlow.visible = false;
  poseHeroGLB(S.hero3d, f);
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
      o.material = o.isSkinnedMesh ? ndMatSkinned : (o.userData.nd || ndMat);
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
// window.ready is set by the GLB load callback above (or window.err on failure).
