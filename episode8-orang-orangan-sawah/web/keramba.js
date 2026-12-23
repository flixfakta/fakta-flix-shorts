// Keramba Pak Darma di danau tenggara seberang sungai (tahap 8 set v5,
// 17 Des 2026, still saja). Denah terkunci: danau kecil tenggara, gang
// jembatan membelok selatan (setapak tepi sungai tahap 7) ke dermaga
// berpapan KERAMBA PAK DARMA, grid enam petak keramba bambu berjaring +
// pelampung drum + jalan papan antar petak, gubuk jaga apung di rakit
// utama, perahu tertambat, ilalang tepian, kabut danau, gunung siluet
// jauh. Scene: tepi danau barat x ~44, air y 0,06, platform utama pusat
// (50,8, -12,0), petak keramba x 56..69. Aturan bos: proporsional
// (tokoh 1,75 m; dek y 0,55, ruang kepala gubuk 2,0 m, bangku 0,42 m,
// pintu gubuk 2,0 m) + kapasitas platform utama seluruh 12 tokoh
// (bukti still keramba-capacity) + nol tembus. Air/kabut/lampu/perahu/
// jaring/cincin ikan: fungsi frame deterministik.
import * as THREE from 'three';
import { plankTexture, bambooTexture, yardTexture, roadTexture,
  signTexture } from './textures.js';
import { broadleafTree, palmTree, shrub, farTree } from './vegetation.js';

const plankTex = plankTexture('#8a6844', '#6e5133', 7);
const bambooTex = bambooTexture(47);
const grassTex = yardTexture(31).clone();
grassTex.wrapS = grassTex.wrapT = THREE.RepeatWrapping;
grassTex.repeat.set(10, 10); grassTex.needsUpdate = true;
const bumped = (tex, extra = {}) => new THREE.MeshStandardMaterial({
  map: tex, bumpMap: tex.userData.bump, bumpScale: 0.5, roughness: 0.93, ...extra });
const M = {
  plank: bumped(plankTex, { color: 0xa68d6c }),
  plankDark: bumped(plankTex, { color: 0x7d6244 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x7a5a38, roughness: 0.9 }),
  woodDark: new THREE.MeshStandardMaterial({ color: 0x4e3822, roughness: 0.92 }),
  bamboo: bumped(bambooTex, { color: 0xd8c49a, bumpScale: 0.35 }),
  bambooDark: bumped(bambooTex, { color: 0xb39a6e, bumpScale: 0.35 }),
  grass: new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.98 }),
  dirt: new THREE.MeshStandardMaterial({ map: roadTexture(23), roughness: 0.98 }),
  mud: new THREE.MeshStandardMaterial({ color: 0x40331f, roughness: 0.98 }),
  drum: new THREE.MeshStandardMaterial({ color: 0x2e5f8a, roughness: 0.55 }),
  drumRed: new THREE.MeshStandardMaterial({ color: 0x8a3a2e, roughness: 0.55 }),
  metal: new THREE.MeshStandardMaterial({ color: 0xa8b0b4, roughness: 0.4, metalness: 0.6 }),
  rope: new THREE.MeshStandardMaterial({ color: 0xc9b489, roughness: 0.95 }),
};
const matCache = new Map();
function mat(c, r = 0.92) {
  const k = c + '/' + r;
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r }));
  return matCache.get(k);
}
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function box(parent, w, h, d, material, x, y, z, ry = 0, rz = 0, rx = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
function cyl(parent, r0, r1, h, material, x, y, z, seg = 12) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), material);
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
function tube(parent, a, b, r, material) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const dir = B.clone().sub(A), len = dir.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), material);
  m.position.copy(A).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  m.castShadow = true; parent.add(m); return m;
}
// Tekstur jerami atap gubuk (sama pola saung tahap 7).
function thatchTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d'); const r = rng(97);
  g.fillStyle = '#6e5a34'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) {
    const x = r() * 512, y = r() * 512, len = 26 + r() * 60;
    g.strokeStyle = `rgba(${120 + r() * 90 | 0},${95 + r() * 65 | 0},${40 + r() * 35 | 0},${0.35 + r() * 0.5})`;
    g.lineWidth = 1 + r() * 2;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 6, y + len); g.stroke();
  }
  for (let y = 64; y < 512; y += 86) {
    g.fillStyle = 'rgba(30,22,10,0.35)'; g.fillRect(0, y, 512, 5);
    g.fillStyle = 'rgba(255,230,170,0.10)'; g.fillRect(0, y + 5, 512, 3);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 1.2); t.anisotropy = 4;
  return t;
}
// Tekstur jaring keramba: grid benang alpha, tembus ke air di dalam petak.
function netTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(190,200,180,0.85)'; g.lineWidth = 2;
  for (let i = 0; i <= 256; i += 16) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke();
    g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke();
  }
  g.strokeStyle = 'rgba(120,130,110,0.5)'; g.lineWidth = 1;
  for (let i = 8; i <= 256; i += 16) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke();
    g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 1.2); t.anisotropy = 4;
  return t;
}

export const KERAMBA = { deckX: 50.8, deckZ: -12.0, deckY: 0.55 };

export function buildKeramba(night) {
  const g = new THREE.Group(); g.name = 'keramba-pak-darma';
  const danau = new THREE.Group(); danau.name = 'keramba-danau';
  const platform = new THREE.Group(); platform.name = 'keramba-platform-gubuk';
  const petak = new THREE.Group(); petak.name = 'keramba-petak';
  const prop = new THREE.Group(); prop.name = 'keramba-prop';
  g.add(danau, platform, petak, prop);
  const R = rng(20261219);
  const lamps = [];
  const WY = 0.06; // muka air danau

  // ---- tanah tepi barat + tepi jauh selatan/timur + gunung siluet ----
  box(danau, 9.5, 0.5, 36, M.grass, 39.8, 0.17, -14).castShadow = false; // tepi barat atas y0,42
  box(danau, 44, 0.5, 7, M.grass, 58, 0.17, -33.5).castShadow = false;   // tepi selatan
  box(danau, 8, 0.5, 40, M.grass, 74, 0.17, -14).castShadow = false;     // tepi timur
  box(danau, 34, 0.08, 34, M.mud, 58, -0.10, -14).castShadow = false;    // dasar danau
  for (const [x, z, sx, sy] of [[92, -32, 40, 6], [62, -58, 52, 7.5], [96, -2, 34, 5]]) {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), mat(0x22364e, 1));
    hill.name = 'bukit-jauh'; hill.scale.set(sx, sy, 14); hill.position.set(x, -2.4, z);
    danau.add(hill);
  }
  // lereng lumpur tepi barat turun ke air
  const shoreSlope = box(danau, 1.6, 0.08, 34, M.mud, 44.9, 0.22, -14);
  shoreSlope.rotation.z = -0.24; shoreSlope.castShadow = false;

  // ---- air danau: shader riak + streak bulan + pantulan lampu gubuk ----
  const waterMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uNight: { value: night ? 1 : 0 } },
    vertexShader: `varying vec3 vW;
      void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `
      uniform float uTime; uniform float uNight; varying vec3 vW;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1,0)), f.x),
                   mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y); }
      void main(){
        float n = noise(vW.xz * 1.35 + vec2(uTime * 0.07, uTime * 0.05));
        float n2 = noise(vW.xz * 3.4 - vec2(uTime * 0.11, uTime * 0.06));
        float rip = smoothstep(0.58, 0.95, n * 0.65 + n2 * 0.45);
        vec3 deep = mix(vec3(0.13,0.28,0.30), vec3(0.008,0.026,0.048), uNight);
        vec3 sky  = mix(vec3(0.42,0.60,0.70), vec3(0.040,0.080,0.140), uNight);
        vec3 col = mix(deep, sky, 0.58 + rip * 0.42);
        // streak bulan memanjang utara-selatan di x ~63
        float moon = exp(-pow((vW.x - 63.0) * 0.55, 2.0)) *
          (0.3 + 0.7 * noise(vec2(vW.x * 6.0, vW.z * 2.0 - uTime * 0.4)));
        col += vec3(0.55, 0.62, 0.72) * moon * mix(0.10, 0.5, uNight);
        // pantulan lampu gubuk (50,8,-12) hangat menyebar
        float d = distance(vW.xz, vec2(50.8, -12.0));
        float lamp = exp(-d * 0.34) *
          (0.35 + 0.65 * noise(vec2(vW.x * 5.0, vW.z * 3.2 - uTime * 0.55)));
        col += vec3(1.0, 0.55, 0.22) * lamp * mix(0.05, 0.38, uNight);
        // busa lembut tepi barat + cincin ikan halus di tiga titik
        float foam = smoothstep(1.1, 0.15, vW.x - 45.2) *
          smoothstep(0.55, 0.9, noise(vW.xz * 4.2 + uTime * 0.15));
        col += vec3(0.35, 0.42, 0.48) * foam * mix(0.25, 0.5, uNight);
        float ring = 0.0;
        ring += exp(-pow(distance(vW.xz, vec2(55.5,-17.5)) - mod(uTime*0.35, 1.6), 2.0) * 22.0);
        ring += exp(-pow(distance(vW.xz, vec2(60.5,-7.5)) - mod(uTime*0.3+0.8, 1.8), 2.0) * 22.0);
        ring += exp(-pow(distance(vW.xz, vec2(48.0,-19.0)) - mod(uTime*0.4+1.4, 1.5), 2.0) * 22.0);
        col += vec3(0.4, 0.48, 0.55) * ring * 0.07 * uNight;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(30, 34), waterMat);
  water.rotation.x = -Math.PI / 2; water.position.set(59.5, WY, -14);
  water.receiveShadow = true; water.name = 'air-danau'; danau.add(water);

  // ---- setapak dermaga: sambung jalur selatan tahap 7 ke tepi danau ----
  const path = (w, d, x, z, y = 0.46) => box(danau, w, 0.08, d, M.dirt, x, y, z).castShadow = false;
  path(1.6, 9.5, 40.9, -4.2);            // lanjut selatan dari z 0,2
  path(4.6, 1.7, 42.9, -8.6);            // belok timur ke dermaga
  path(3.4, 2.6, 43.6, -11.2);           // pelataran dermaga tepi danau
  for (let i = 0; i < 4; i++)
    box(danau, 0.6, 0.05, 0.48, mat(0x8f887a, 0.97), 40.9 + (i % 2 ? 0.2 : -0.2),
      0.52, -1.6 - i * 1.9).castShadow = false;
  // papan dermaga KERAMBA PAK DARMA menghadap barat (arah datang)
  const signGrp = new THREE.Group(); signGrp.name = 'papan-keramba';
  signGrp.position.set(43.1, 0.42, -9.3); signGrp.rotation.y = -Math.PI / 2 + 0.28;
  for (const px of [-0.85, 0.85]) cyl(signGrp, 0.045, 0.055, 1.9, M.woodDark, px, 0.95, 0, 9);
  const signTex = signTexture('KERAMBA', 'PAK DARMA', '#5e4630', '#ffffff');
  const sign = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.52, 0.06),
    [M.woodDark, M.woodDark, M.woodDark, M.woodDark,
     new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.85 }), M.woodDark]);
  sign.position.y = 1.62; sign.castShadow = true; signGrp.add(sign);
  box(signGrp, 2.3, 0.07, 0.2, M.woodDark, 0, 1.94, 0);
  danau.add(signGrp);
  // lampu dermaga hangat (fake pool lewat antarmuka lamps: PointLight kecil)
  const dLamp = new THREE.Group(); dLamp.name = 'lampu-keramba-dermaga';
  dLamp.position.set(44.0, 2.5, -13.6);
  cyl(danau, 0.045, 0.055, 2.1, M.woodDark, 44.0, 1.45, -13.6, 9);
  const dBulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffb45e,
      emissiveIntensity: night ? 3.2 : 2.2 }));
  const dCap = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.14, 12), mat(0x3a3f46, 0.6));
  dCap.position.y = 0.12; dLamp.add(dBulb, dCap);
  const dLight = new THREE.PointLight(0xffb45e, night ? 5.5 : 7, 9, 1.8);
  dLight.position.y = -0.12; dLamp.add(dLight);
  danau.add(dLamp);
  lamps.push({ g: dLamp, light: dLight, bulb: dBulb, base: night ? 5.5 : 7 });

  // ---- jalan papan dermaga -> platform utama ----
  const DX = KERAMBA.deckX, DZ = KERAMBA.deckZ, DY = KERAMBA.deckY;
  const PW = 7.6, PD = 4.6; // dek utama 7,6 x 4,6 m
  for (let i = 0; i < 9; i++) // papan melintang dari tepi ke dek
    box(platform, 0.3, 0.06, 1.15, i % 2 ? M.plank : M.plankDark,
      44.6 + i * 0.33, 0.47 - i * 0.004, DZ - 0.4);
  for (const pz of [DZ - 0.92, DZ + 0.12])
    tube(platform, [44.4, 0.40, pz], [47.2, 0.42, pz], 0.055, M.bambooDark);
  for (const px of [45.2, 46.4]) // pelampung drum bawah jalan papan
    cyl(platform, 0.29, 0.29, 0.88, M.drum, px, 0.02, DZ - 0.4, 14).rotation.x = Math.PI / 2;

  // ---- platform utama: dek papan di rakit bambu + drum, muat 12 ----
  for (let i = 0; i < 30; i++) // dek bilah memanjang timur-barat
    box(platform, PW, 0.06, 0.135, i % 2 ? M.plank : M.plankDark,
      DX, DY - 0.03, DZ - PD / 2 + 0.1 + i * 0.152);
  box(platform, PW + 0.15, 0.15, 0.13, M.wood, DX, DY - 0.13, DZ - PD / 2);
  box(platform, PW + 0.15, 0.15, 0.13, M.wood, DX, DY - 0.13, DZ + PD / 2);
  box(platform, 0.13, 0.15, PD, M.wood, DX - PW / 2, DY - 0.13, DZ);
  box(platform, 0.13, 0.15, PD, M.wood, DX + PW / 2, DY - 0.13, DZ);
  // rakit bambu bawah dek: batang memanjang menyentuh air
  for (let i = 0; i < 11; i++)
    tube(platform, [DX - PW / 2 - 0.25, 0.16, DZ - PD / 2 + 0.25 + i * 0.42],
      [DX + PW / 2 + 0.25, 0.16, DZ - PD / 2 + 0.25 + i * 0.42], 0.085, M.bambooDark);
  for (const [px, pz, m] of [[-3.4, -2.0, M.drum], [3.4, -2.0, M.drumRed],
      [-3.4, 2.0, M.drumRed], [3.4, 2.0, M.drum], [0, -2.05, M.drum], [0, 2.05, M.drum]])
    cyl(platform, 0.29, 0.29, 0.88, m, DX + px, 0.04, DZ + pz, 14).rotation.x = Math.PI / 2;
  // pagar sandaran rendah sisi selatan + barat (tidak membelah tokoh)
  tube(platform, [DX - PW / 2 + 0.1, DY + 0.72, DZ - PD / 2 + 0.08],
    [DX + PW / 2 - 0.1, DY + 0.72, DZ - PD / 2 + 0.08], 0.035, M.bamboo);
  for (const px of [-3.6, -1.8, 0, 1.8, 3.6])
    cyl(platform, 0.032, 0.037, 0.72, M.bamboo, DX + px, DY + 0.36, DZ - PD / 2 + 0.08, 8);
  // bangku bambu sisi utara dek, dudukan 0,42
  const bench = (w, d, x, z) => {
    box(platform, w, 0.06, d, M.bamboo, x, DY + 0.42, z);
    for (const [lx, lz] of [[-w / 2 + 0.15, -d / 2 + 0.1], [w / 2 - 0.15, -d / 2 + 0.1],
        [-w / 2 + 0.15, d / 2 - 0.1], [w / 2 - 0.15, d / 2 - 0.1]])
      cyl(platform, 0.035, 0.04, 0.42, M.bambooDark, x + lx, DY + 0.21, z + lz, 8);
  };
  bench(3.6, 0.42, DX - 1.6, DZ + 1.95);
  bench(0.42, 2.2, DX - 3.45, DZ + 0.6);

  // ---- gubuk jaga apung sudut timur laut dek ----
  const HX = DX + 2.85, HZ = DZ + 1.15, HW = 1.7, HD = 2.3; // 1,7 x 2,3 m
  box(platform, HW, 2.05, 0.09, M.plankDark, HX, DY + 1.03, HZ + HD / 2);       // dinding utara
  box(platform, 0.09, 2.05, HD, M.plankDark, HX + HW / 2, DY + 1.03, HZ);       // dinding timur
  box(platform, HW, 2.05, 0.09, M.plankDark, HX, DY + 1.03, HZ - HD / 2);       // dinding selatan
  box(platform, 0.09, 2.05, 0.62, M.plankDark, HX - HW / 2, DY + 1.03, HZ + 0.84); // barat utara pintu
  box(platform, 0.09, 2.05, 0.62, M.plankDark, HX - HW / 2, DY + 1.03, HZ - 0.84); // barat selatan pintu
  box(platform, 0.09, 0.35, 1.06, M.plankDark, HX - HW / 2, DY + 1.88, HZ);     // ambang atas pintu
  // pintu papan 2,0 m terbuka miring + jendela kecil menyala selatan
  const door = box(platform, 0.05, 2.0, 0.98, M.plank, HX - HW / 2 - 0.42, DY + 1.0, HZ - 0.28, 0.9);
  door.castShadow = true;
  const winMat = new THREE.MeshStandardMaterial({ color: 0xffc98a, emissive: 0xffa050,
    emissiveIntensity: night ? 1.5 : 0.6, roughness: 0.8 });
  box(platform, 0.62, 0.72, 0.06, winMat, HX + 0.25, DY + 1.35, HZ - HD / 2 - 0.03);
  box(platform, 0.72, 0.08, 0.1, M.woodDark, HX + 0.25, DY + 1.75, HZ - HD / 2 - 0.03);
  box(platform, 0.72, 0.08, 0.1, M.woodDark, HX + 0.25, DY + 0.95, HZ - HD / 2 - 0.03);
  // atap jerami pelana gubuk, eave y DY+2,2 (ruang kepala 2,0 di ambang)
  const thatch = new THREE.MeshStandardMaterial({ map: thatchTexture(),
    roughness: 0.98, side: THREE.DoubleSide });
  const ridgeY = DY + 2.95, eaveY = DY + 2.18, roofHalf = 1.55;
  const slope = Math.atan2(ridgeY - eaveY, roofHalf);
  const slopeLen = Math.hypot(roofHalf, ridgeY - eaveY) + 0.12;
  for (const s of [-1, 1])
    box(platform, HW + 1.1, 0.09, slopeLen, thatch,
      HX, (ridgeY + eaveY) / 2, HZ + s * roofHalf / 2, 0, 0, s * slope);
  for (const sx of [-1, 1]) { // gable segitiga ujung atap gubuk
    const shape = new THREE.Shape();
    shape.moveTo(-HD / 2, 0); shape.lineTo(HD / 2, 0);
    shape.lineTo(0, ridgeY - eaveY + 0.14); shape.closePath();
    const gab = new THREE.Mesh(new THREE.ExtrudeGeometry(shape,
      { depth: 0.08, bevelEnabled: false }), M.plankDark);
    gab.rotation.y = Math.PI / 2;
    gab.position.set(HX + sx * HW / 2 - (sx > 0 ? 0.08 : 0), DY + 2.05, HZ);
    gab.castShadow = gab.receiveShadow = true; platform.add(gab);
  }
  cyl(platform, 0.08, 0.08, HW + 1.1, M.bambooDark, HX, ridgeY + 0.03, HZ, 10)
    .rotation.z = Math.PI / 2;
  // tiang + awning kecil barat gubuk tempat lampu gantung tengah dek
  for (const pz of [DZ - 1.9, DZ + 1.9])
    cyl(platform, 0.055, 0.065, 2.35, M.wood, DX - 3.55, DY + 1.17, pz, 10);
  tube(platform, [DX - 3.55, DY + 2.32, DZ - 1.9], [DX - 3.55, DY + 2.32, DZ + 1.9], 0.04, M.bamboo);
  // prop dek: ember pakan + karung, jaring serok, jaring jemur, termos
  cyl(platform, 0.26, 0.20, 0.44, mat(0x3a6b8c, 0.6), DX - 3.15, DY + 0.22, DZ - 1.55, 14);
  cyl(platform, 0.23, 0.23, 0.07, mat(0x8a6b42, 0.98), DX - 3.15, DY + 0.46, DZ - 1.55, 14); // pakan
  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), mat(0xb8a888, 0.97));
  sack.scale.set(1.05, 0.62, 0.9); sack.position.set(DX - 2.55, DY + 0.21, DZ - 1.7);
  sack.castShadow = true; platform.add(sack);
  tube(platform, [DX + 1.9, DY + 0.05, DZ + 1.95], [DX + 2.6, DY + 1.15, DZ + 2.05], 0.025, M.bamboo);
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.022, 8, 20), M.bambooDark);
  hoop.position.set(DX + 2.72, DY + 1.3, DZ + 2.06); hoop.rotation.set(0.4, 0.3, 0.2);
  hoop.castShadow = true; platform.add(hoop);
  cyl(platform, 0.085, 0.085, 0.34, mat(0x8c4a3a, 0.5), DX - 2.2, DY + 0.65, DZ + 1.95, 12);
  cyl(platform, 0.05, 0.05, 0.09, mat(0xd8d2c4, 0.6), DX - 1.92, DY + 0.53, DZ + 1.95, 10);
  // jaring jemur di pagar selatan-barat (berayun mikro)
  const netMat = new THREE.MeshStandardMaterial({ map: netTexture(), transparent: true,
    alphaTest: 0.25, side: THREE.DoubleSide, roughness: 0.95 });
  const drape = new THREE.Group(); drape.name = 'jaring-jemur';
  drape.position.set(DX - 1.6, DY + 0.86, DZ + PD / 2 - 0.08);
  const drapeMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.68, 12, 4), netMat);
  drapeMesh.position.y = -0.34; drapeMesh.castShadow = true; drape.add(drapeMesh);
  platform.add(drape);
  // lampu gantung hangat tengah dek (PointLight asli)
  const lampGrp = new THREE.Group(); lampGrp.name = 'lampu-keramba-gubuk';
  lampGrp.position.set(DX - 0.6, DY + 2.35, DZ); // tergantung balok melintang
  tube(lampGrp, [0, 0.55, 0], [0, 0.1, 0], 0.014, M.woodDark);
  tube(platform, [DX - 3.55, DY + 2.9, DZ], [HX - HW / 2, DY + 2.9, DZ], 0.035, M.bamboo);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffb45e,
      emissiveIntensity: night ? 3.4 : 2.4 }));
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.15, 14), mat(0x3a3f46, 0.6));
  cap.position.y = 0.13; lampGrp.add(bulb, cap);
  const light = new THREE.PointLight(0xffb45e, night ? 7 : 8.5, 12, 1.8);
  light.position.y = -0.15; lampGrp.add(light);
  platform.add(lampGrp);
  lamps.push({ g: lampGrp, light, bulb, base: night ? 7 : 8.5 });

  // ---- enam petak keramba bambu berjaring timur platform ----
  const cageNet = netMat.clone();
  cageNet.map = netTexture(); cageNet.map.repeat.set(7, 1.4);
  const cageCenters = [];
  for (const cx of [58.2, 62.7, 67.2]) for (const cz of [-9.3, -14.8])
    cageCenters.push([cx, cz]);
  for (const [cx, cz] of cageCenters) {
    const S = 3.7, topY = 0.52;
    // rangka bambu keliling + tiang sudut
    for (const s of [-1, 1]) {
      tube(petak, [cx - S / 2, topY, cz + s * S / 2], [cx + S / 2, topY, cz + s * S / 2], 0.055, M.bamboo);
      tube(petak, [cx + s * S / 2, topY, cz - S / 2], [cx + s * S / 2, topY, cz + S / 2], 0.055, M.bamboo);
      tube(petak, [cx - S / 2, 0.18, cz + s * S / 2], [cx + S / 2, 0.18, cz + s * S / 2], 0.07, M.bambooDark);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1])
      cyl(petak, 0.045, 0.05, 0.85, M.bamboo, cx + sx * S / 2, 0.42, cz + sz * S / 2, 9);
    // jaring empat sisi turun ke air + bibir jaring atas
    for (const s of [-1, 1]) {
      const n1 = new THREE.Mesh(new THREE.PlaneGeometry(S, 0.62), cageNet);
      n1.position.set(cx, 0.24, cz + s * S / 2); petak.add(n1);
      const n2 = new THREE.Mesh(new THREE.PlaneGeometry(S, 0.62), cageNet);
      n2.rotation.y = Math.PI / 2; n2.position.set(cx + s * S / 2, 0.24, cz); petak.add(n2);
    }
    // pelampung drum sudut menyentuh air
    for (const sx of [-1, 1])
      cyl(petak, 0.27, 0.27, 0.85, (cx + sx > 60) ? M.drum : M.drumRed,
        cx + sx * (S / 2 - 0.3), 0.02, cz - S / 2 + 0.28, 13).rotation.z = Math.PI / 2;
    // jalan papan keliling petak sisi barat + selatan
    box(petak, 0.55, 0.06, S + 0.4, M.plankDark, cx - S / 2 - 0.32, 0.50, cz);
    box(petak, S + 0.4, 0.06, 0.55, M.plankDark, cx, 0.50, cz - S / 2 - 0.32);
  }
  // jembatan papan platform -> petak barat + antar baris petak
  for (let i = 0; i < 5; i++)
    box(petak, 0.3, 0.06, 1.0, i % 2 ? M.plank : M.plankDark, 54.9 + i * 0.33, 0.50, -12.05);
  box(petak, 13.5, 0.06, 0.7, M.plankDark, 62.7, 0.50, -12.05); // jalan papan tengah antar baris
  cyl(petak, 0.04, 0.05, 1.9, M.woodDark, 56.1, 1.45, -12.05, 9);
  const cLamp = new THREE.Group(); cLamp.name = 'lampu-keramba-petak';
  cLamp.position.set(56.1, 2.48, -12.05);
  const cBulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffb45e,
      emissiveIntensity: night ? 3.2 : 2.2 }));
  const cCap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.13, 12), mat(0x3a3f46, 0.6));
  cCap.position.y = 0.11; cLamp.add(cBulb, cCap);
  const cLight = new THREE.PointLight(0xffb45e, night ? 5 : 6.5, 10, 1.8);
  cLight.position.y = -0.12; cLamp.add(cLight);
  petak.add(cLamp);
  lamps.push({ g: cLamp, light: cLight, bulb: cBulb, base: night ? 5 : 6.5 });
  // ember pakan + karung di jalan papan tengah (close detail)
  cyl(petak, 0.26, 0.20, 0.44, mat(0x8c3a2e, 0.6), 58.0, 0.75, -12.05, 14);
  cyl(petak, 0.23, 0.23, 0.07, mat(0x8a6b42, 0.98), 58.0, 0.99, -12.05, 14);
  const sack2 = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), mat(0xa89878, 0.97));
  sack2.scale.set(1.05, 0.62, 0.9); sack2.position.set(58.75, 0.74, -12.1);
  sack2.castShadow = true; petak.add(sack2);

  // ---- perahu kayu kecil tertambat selatan platform, menyentuh air ----
  const boat = new THREE.Group(); boat.name = 'perahu-keramba';
  boat.position.set(54.6, WY, -16.9); boat.rotation.y = 0.5;
  const hullMat = bumped(plankTex, { color: 0x6e7a5a });
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.30, 3.4, 10, 1),
    hullMat);
  hull.rotation.z = Math.PI / 2; hull.scale.set(1, 1, 0.62);
  hull.position.y = 0.16; hull.castShadow = true; boat.add(hull);
  box(boat, 3.1, 0.07, 0.78, M.woodDark, 0, 0.42, 0); // bibir perahu
  box(boat, 2.7, 0.05, 0.6, mat(0x2c2418, 0.98), 0, 0.40, 0); // rongga gelap
  for (const bx of [-0.9, 0.15, 1.05]) box(boat, 0.34, 0.06, 0.72, M.plank, bx, 0.44, 0);
  tube(boat, [-0.4, 0.48, 0.2], [0.9, 0.62, 0.55], 0.028, M.wood); // dayung
  box(boat, 0.42, 0.04, 0.16, M.wood, 1.12, 0.64, 0.62, 0.35);
  cyl(boat, 0.20, 0.16, 0.34, mat(0x3a6b8c, 0.6), -1.25, 0.55, 0, 12); // ember di perahu
  prop.add(boat);
  tube(prop, [53.6, 0.45, -15.9], [DX + 2.2, DY + 0.1, DZ - PD / 2], 0.018, M.rope); // tali tambat

  // ---- ilalang tepian + bambu + pohon jauh selatan/timur ----
  function reedClump() {
    const pos = [], norm = [], idx = []; let vi = 0;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2, lean = 0.08 + (i % 3) * 0.06;
      const dx = Math.cos(a), dz = Math.sin(a), px = -dz * 0.03, pz = dx * 0.03;
      const h = 0.85 + (i % 4) * 0.16;
      pos.push(-px, 0, -pz, px, 0, pz, dx * lean, h, dz * lean);
      for (let k = 0; k < 3; k++) norm.push(dx, 0.4, dz);
      idx.push(vi, vi + 1, vi + 2); vi += 3;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
    geo.setIndex(idx); return geo;
  }
  const reedUniforms = { uTime: { value: 0 } };
  const reedMat = new THREE.MeshStandardMaterial({ color: 0xffffff,
    roughness: 0.95, side: THREE.DoubleSide });
  reedMat.onBeforeCompile = sh => {
    sh.uniforms.uTime = reedUniforms.uTime;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       #ifdef USE_INSTANCING
         float swayPh = instanceMatrix[3][0] * 0.6 + instanceMatrix[3][2] * 0.8;
         transformed.x += sin(uTime * 1.3 + swayPh) * 0.05 * position.y;
         transformed.z += cos(uTime * 1.05 + swayPh) * 0.035 * position.y;
       #endif`);
  };
  const reedSpots = [];
  for (let z = -27; z < 0; z += 0.85) { // tepi barat
    if (z > -14.5 && z < -9.5) continue; // celah dermaga/platform
    reedSpots.push([45.15 + R() * 0.5, WY - 0.04, z + (R() - 0.5) * 0.4]);
  }
  for (let x = 47; x < 70; x += 0.95) // tepi selatan
    reedSpots.push([x + (R() - 0.5) * 0.4, WY - 0.04, -29.6 + R() * 0.5]);
  for (let z = -27; z < -2; z += 1.1) // tepi timur
    reedSpots.push([70.6 + R() * 0.5, WY - 0.04, z + (R() - 0.5) * 0.4]);
  const reeds = new THREE.InstancedMesh(reedClump(), reedMat, reedSpots.length);
  reeds.name = 'ilalang-danau';
  {
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(),
      e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(),
      col = new THREE.Color();
    reedSpots.forEach(([x, y, z], i) => {
      e.set(0, R() * Math.PI * 2, 0); q.setFromEuler(e);
      const sc = 0.8 + R() * 0.6;
      m4.compose(v.set(x, y, z), q, s.set(sc, sc, sc));
      reeds.setMatrixAt(i, m4);
      col.setHSL(0.26 + R() * 0.06, 0.42, 0.16 + R() * 0.11);
      reeds.setColorAt(i, col);
    });
  }
  reeds.castShadow = false; reeds.receiveShadow = true;
  danau.add(reeds);
  // rumpun bambu tepi barat selatan + pohon peneduh dermaga
  for (let i = 0; i < 9; i++)
    tube(prop, [43.4 + (R() - 0.5) * 0.9, 0.4, -19.5 + (R() - 0.5) * 0.9],
      [43.4 + (R() - 0.5) * 1.6, 3.6 + R() * 1.2, -19.5 + (R() - 0.5) * 1.6], 0.04, M.bamboo);
  const shade = broadleafTree(811, 6.0); shade.position.set(41.4, 0.42, -3.4);
  shade.scale.setScalar(0.8); prop.add(shade);
  const palm = palmTree(821, 6.4); palm.position.set(43.0, 0.42, -16.8);
  palm.scale.setScalar(0.88); prop.add(palm);
  for (let i = 0; i < 7; i++) {
    const t = farTree(1900 + i * 19, 6.2 + R() * 2.0);
    t.position.set(48 + i * 4.4 + R() * 1.6, 0.4, -31.8 + R() * 1.6);
    t.rotation.y = R() * Math.PI * 2; prop.add(t);
  }
  for (let i = 0; i < 5; i++) {
    const t = farTree(2100 + i * 23, 6.0 + R() * 1.8);
    t.position.set(72.8 + R() * 1.8, 0.4, -26 + i * 5.4 + R() * 1.6);
    t.rotation.y = R() * Math.PI * 2; prop.add(t);
  }
  for (const [x, z, s] of [[42.2, -10.6, 1.0], [41.6, -14.8, 0.9], [44.2, -4.6, 1.05]])
    { const sh = shrub(800 + x * 3, s); sh.position.set(x, 0.42, z); prop.add(sh); }

  // ---- bank kabut di atas danau (timur/selatan, di belakang tokoh) ----
  const fogTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.45, 'rgba(255,255,255,0.4)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();
  const fogBanks = [];
  for (const [x, y, z, sx, sy, o] of [[64, 2.0, -20, 19, 5.0, 0.16],
      [58, 1.7, -27, 17, 4.4, 0.14], [68, 2.4, -8, 15, 5.4, 0.15],
      [52, 1.5, -24, 12, 3.6, 0.10]]) {
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: fogTex,
      color: 0x7e97bd, transparent: true, opacity: night ? o : o * 0.6,
      depthWrite: false, fog: false }));
    spr.position.set(x, y, z); spr.scale.set(sx, sy, 1);
    spr.userData = { x0: x, z0: z, o0: spr.material.opacity };
    danau.add(spr); fogBanks.push(spr);
  }

  // Semua gerak fungsi nomor frame: air danau, ilalang goyang, kabut
  // drift, lampu gubuk ayun mikro, perahu bob mikro (dek diam: kaki
  // tokoh tetap menapak), jaring jemur berayun, palem/peneduh napas.
  function update(t) {
    waterMat.uniforms.uTime.value = t;
    reedUniforms.uTime.value = t;
    fogBanks.forEach((spr, i) => {
      spr.position.x = spr.userData.x0 + Math.sin(t * 0.08 + i * 1.9) * 0.8;
      spr.position.z = spr.userData.z0 + Math.cos(t * 0.06 + i * 1.4) * 0.5;
      spr.material.opacity = spr.userData.o0 * (0.85 + 0.15 * Math.sin(t * 0.2 + i * 2.3));
    });
    lampGrp.rotation.x = 0.03 * Math.sin(t * 1.15);
    lampGrp.rotation.z = 0.022 * Math.sin(t * 0.9 + 0.7);
    boat.position.y = WY + 0.022 * Math.sin(t * 0.9 + 0.4);
    boat.rotation.z = 0.016 * Math.sin(t * 0.75);
    boat.rotation.x = 0.012 * Math.sin(t * 0.6 + 1.0);
    drape.rotation.x = 0.06 * Math.sin(t * 1.25 + 0.5);
    palm.rotation.z = 0.008 * Math.sin(t * 0.7 + 0.4);
    shade.rotation.z = 0.008 * Math.sin(t * 0.66);
  }
  update(0);
  return { group: g, lamps, update };
}
