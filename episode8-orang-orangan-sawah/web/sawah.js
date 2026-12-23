// Sawah + saung Pak Karto seberang sungai (tahap 7 set v5, 17 Des 2026,
// still saja). Denah terkunci: seberang jembatan sisi timur laut = tepi
// sawah (pematang lurus, gubuk sawah, orang-orangan, saluran irigasi),
// rumah Pak Karto tepi sawah; danau keramba Pak Darma tenggara (tahap 8,
// di sini hanya setapak tepi sungai ke selatan disiapkan). Scene: landing
// timur jembatan x ~40, z 13,3; rumah Karto pusat (43,2, 20,5) menghadap
// selatan; petak x 48,6..67,2, z 15,2..35 bertingkat turun ke timur;
// saung pusat (51,5, 25,0) di atas petak barat-tengah. Aturan bos:
// proporsional (tokoh 1,75 m; lantai saung y 0,75, ruang kepala 2,0 m,
// bangku 0,42 m, orang-orangan 1,9 m, pintu rumah 2,1 m) + kapasitas
// saung seluruh 12 tokoh (bukti still sawah-capacity) + nol tembus.
// Air petak/irigasi, kabut, lampu, orang-orangan, bibit: fungsi frame.
import * as THREE from 'three';
import { plankTexture, bambooTexture, plasterTexture, tileTexture,
  roadTexture, yardTexture, signTexture, curtainTexture } from './textures.js';
import { broadleafTree, palmTree, shrub, farTree, pottedPlant } from './vegetation.js';

const plankTex = plankTexture('#8a6844', '#6e5133', 7);
const bambooTex = bambooTexture(47);
const plasterTex = plasterTexture(43);
const tileTex = tileTexture(11);
const roofTex = tileTex.clone(); roofTex.repeat.set(4, 2); roofTex.needsUpdate = true;
const grassTex = yardTexture(31).clone();
grassTex.wrapS = grassTex.wrapT = THREE.RepeatWrapping;
grassTex.repeat.set(10, 10); grassTex.needsUpdate = true;
const bumped = (tex, extra = {}) => new THREE.MeshStandardMaterial({
  map: tex, bumpMap: tex.userData.bump, bumpScale: 0.5, roughness: 0.93, ...extra });
const M = {
  plank: bumped(plankTex, { color: 0xa68d6c }),
  wood: new THREE.MeshStandardMaterial({ color: 0x7a5a38, roughness: 0.9 }),
  woodDark: new THREE.MeshStandardMaterial({ color: 0x4e3822, roughness: 0.92 }),
  bamboo: bumped(bambooTex, { color: 0xd8c49a, bumpScale: 0.35 }),
  bambooDark: bumped(bambooTex, { color: 0xb39a6e, bumpScale: 0.35 }),
  wall: bumped(plasterTex, { color: 0xd9c9a4, bumpScale: 0.45 }),
  tile: new THREE.MeshStandardMaterial({ map: roofTex, bumpMap: tileTex.userData.bump,
    bumpScale: 1.0, color: 0xa87a5c, roughness: 0.94, side: THREE.DoubleSide }),
  grass: new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.98 }),
  dirt: new THREE.MeshStandardMaterial({ map: roadTexture(23), roughness: 0.98 }),
  mud: new THREE.MeshStandardMaterial({ color: 0x4a3b28, roughness: 0.98 }),
  bund: new THREE.MeshStandardMaterial({ color: 0x51603a, roughness: 0.98 }),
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
// Tekstur jerami/ijuk atap saung: garis vertikal rapat bervariasi.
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
  for (let y = 64; y < 512; y += 86) { // lapis tumpukan jerami
    g.fillStyle = 'rgba(30,22,10,0.35)'; g.fillRect(0, y, 512, 5);
    g.fillStyle = 'rgba(255,230,170,0.10)'; g.fillRect(0, y + 5, 512, 3);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 1.4); t.anisotropy = 4;
  return t;
}

export const SAWAH = { saungX: 51.5, saungZ: 25.0, floorY: 0.75 };

export function buildSawah(night) {
  const g = new THREE.Group(); g.name = 'sawah-saung';
  const petak = new THREE.Group(); petak.name = 'sawah-petak';
  const saung = new THREE.Group(); saung.name = 'saung-pak-karto';
  const rumah = new THREE.Group(); rumah.name = 'rumah-pak-karto';
  const prop = new THREE.Group(); prop.name = 'sawah-prop';
  g.add(petak, saung, rumah, prop);
  const R = rng(20261218);
  const lamps = [];

  // ---- tanah dasar timur + bukit jauh (penutup horizon) ----
  const ground = box(petak, 40, 0.1, 46, M.grass, 56, 0.35, 20);
  ground.castShadow = false;
  for (const [x, z, sx, sy] of [[78, 36, 34, 6], [58, 48, 44, 7]]) {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12),
      mat(0x273d55, 1));
    hill.name = 'bukit-jauh'; hill.scale.set(sx, sy, 12); hill.position.set(x, -2.0, z);
    petak.add(hill);
  }

  // ---- air petak: shader tenang, pantulan bulan + lampu saung ----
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
        float n = noise(vW.xz * 1.9 + vec2(uTime * 0.05, uTime * 0.11));
        float rip = smoothstep(0.66, 0.95, n);
        vec3 deep = mix(vec3(0.16,0.30,0.26), vec3(0.010,0.030,0.052), uNight);
        vec3 sky  = mix(vec3(0.45,0.62,0.70), vec3(0.045,0.085,0.145), uNight);
        vec3 col = mix(deep, sky, 0.62 + rip * 0.38);
        // streak bulan pucat memanjang utara-selatan di x ~59
        float moon = exp(-pow((vW.x - 59.0) * 0.85, 2.0)) *
          (0.35 + 0.65 * noise(vec2(vW.x * 7.0, vW.z * 2.2 - uTime * 0.35)));
        col += vec3(0.55, 0.62, 0.72) * moon * mix(0.10, 0.45, uNight);
        // pantulan lampu saung (51,5, 25) hangat menyebar
        float d = distance(vW.xz, vec2(51.5, 25.0));
        float lamp = exp(-d * 0.42) *
          (0.4 + 0.6 * noise(vec2(vW.x * 6.0, vW.z * 3.0 - uTime * 0.5)));
        col += vec3(1.0, 0.55, 0.22) * lamp * mix(0.05, 0.34, uNight);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  // saluran irigasi: air mengalir ke timur
  const ditchMat = waterMat.clone();
  ditchMat.fragmentShader = ditchMat.fragmentShader
    .replace('vec3(0.045,0.085,0.145)', 'vec3(0.020,0.042,0.075)')
    .replace(
    'float n = noise(vW.xz * 1.9 + vec2(uTime * 0.05, uTime * 0.11));',
    'float n = noise(vec2(vW.x * 1.1 - uTime * 0.9, vW.z * 4.5));');

  // ---- petak bertingkat: 3 kolom turun ke timur x 3 baris ----
  const cols = [[48.6, 54.4, 0.34], [55.0, 60.8, 0.22], [61.4, 67.2, 0.10]];
  const rows = [[15.2, 21.4], [22.0, 28.2], [28.8, 35.0]];
  const plots = [];
  for (const [x0, x1, y] of cols) for (const [z0, z1] of rows) {
    plots.push({ x0, x1, z0, z1, y });
    // lumpur dasar + air di atasnya
    box(petak, x1 - x0, 0.12, z1 - z0, M.mud, (x0 + x1) / 2, y - 0.09, (z0 + z1) / 2)
      .castShadow = false;
    const water = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 - 0.1, z1 - z0 - 0.1), waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
    water.receiveShadow = true; petak.add(water);
  }
  // pematang: strip tanah berumput keliling tiap petak, bisa dilalui
  const bund = (w, d, x, y, z) => {
    const b = box(petak, w, 0.22, d, M.bund, x, y, z); b.castShadow = false; return b;
  };
  for (const p of plots) {
    const y = p.y + 0.10;
    bund(p.x1 - p.x0 + 0.5, 0.5, (p.x0 + p.x1) / 2, y, p.z0 - 0.25);
    bund(p.x1 - p.x0 + 0.5, 0.5, (p.x0 + p.x1) / 2, y, p.z1 + 0.25);
    bund(0.5, p.z1 - p.z0, p.x0 - 0.25, y, (p.z0 + p.z1) / 2);
    bund(0.5, p.z1 - p.z0, p.x1 + 0.25, y, (p.z0 + p.z1) / 2);
  }

  // ---- bibit padi: rumpun bilah instanced, goyang fungsi frame ----
  // Geometri satu rumpun: 7 bilah segitiga meruncing menyebar.
  function clumpGeometry() {
    const pos = [], norm = [], idx = [];
    let vi = 0;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2, lean = 0.10 + (i % 3) * 0.05;
      const dx = Math.cos(a), dz = Math.sin(a), px = -dz * 0.022, pz = dx * 0.022;
      const h = 0.34 + (i % 4) * 0.045;
      pos.push(-px, 0, -pz, px, 0, pz, dx * lean, h, dz * lean);
      for (let k = 0; k < 3; k++) norm.push(dx, 0.4, dz);
      idx.push(vi, vi + 1, vi + 2); vi += 3;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
    geo.setIndex(idx);
    return geo;
  }
  const riceUniforms = { uTime: { value: 0 } };
  const riceMat = new THREE.MeshStandardMaterial({ color: 0xffffff,
    roughness: 0.95, side: THREE.DoubleSide });
  riceMat.onBeforeCompile = sh => {
    sh.uniforms.uTime = riceUniforms.uTime;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       #ifdef USE_INSTANCING
         float swayPh = instanceMatrix[3][0] * 0.7 + instanceMatrix[3][2] * 0.9;
         transformed.x += sin(uTime * 1.5 + swayPh) * 0.035 * position.y * 2.6;
         transformed.z += cos(uTime * 1.2 + swayPh) * 0.022 * position.y * 2.6;
       #endif`);
  };
  const spots = [];
  for (const p of plots) {
    for (let x = p.x0 + 0.55; x < p.x1 - 0.3; x += 0.62)
      for (let z = p.z0 + 0.55; z < p.z1 - 0.3; z += 0.62) {
        // kosongkan bawah saung + jalur orang-orangan
        if (x > 47.9 && x < 55.1 && z > 22.6 && z < 27.4) continue;
        spots.push([x + (R() - 0.5) * 0.16, p.y - 0.02, z + (R() - 0.5) * 0.16]);
      }
  }
  const rice = new THREE.InstancedMesh(clumpGeometry(), riceMat, spots.length);
  rice.name = 'bibit-padi';
  {
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(),
      e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(),
      col = new THREE.Color();
    spots.forEach(([x, y, z], i) => {
      e.set(0, R() * Math.PI * 2, 0); q.setFromEuler(e);
      const sc = 0.8 + R() * 0.55;
      m4.compose(v.set(x, y, z), q, s.set(sc, sc * (0.85 + R() * 0.5), sc));
      rice.setMatrixAt(i, m4);
      col.setHSL(0.29 + R() * 0.05, 0.52, 0.20 + R() * 0.13);
      rice.setColorAt(i, col);
    });
  }
  rice.castShadow = false; rice.receiveShadow = true;
  petak.add(rice);

  // ---- saluran irigasi selatan petak + pipa bambu masuk ----
  box(petak, 24, 0.16, 0.9, M.mud, 56, 0.30, 14.55).castShadow = false;
  const ditch = new THREE.Mesh(new THREE.PlaneGeometry(24, 0.62), ditchMat);
  ditch.rotation.x = -Math.PI / 2; ditch.position.set(56, 0.40, 14.55);
  petak.add(ditch);
  tube(petak, [44.6, 0.62, 14.55], [46.4, 0.46, 14.55], 0.09, M.bambooDark);
  for (const bx of [50, 56, 62]) // jembatan papan kecil menyeberangi saluran
    box(petak, 0.55, 0.06, 1.5, M.plank, bx, 0.46, 14.55);

  // ---- jalan setapak: landing -> rumah -> saung; selatan ke keramba ----
  const path = (w, d, x, z, y = 0.46) =>
    box(petak, w, 0.08, d, M.dirt, x, y, z).castShadow = false;
  path(2.6, 1.9, 48.3, 13.3);                    // sambung setapak landing
  path(1.5, 12.2, 47.4, 19.4);                   // utara sepanjang tepi petak
  path(2.4, 1.4, 48.2, 25.0, 0.52);              // belok timur ke tangga saung
  path(1.6, 12.5, 40.9, 6.4);                    // selatan tepi sungai (keramba tahap 8)
  for (let i = 0; i < 6; i++) // batu setapak jalur selatan
    box(petak, 0.6, 0.05, 0.48, mat(0x8f887a, 0.97), 40.9 + (i % 2 ? 0.2 : -0.2),
      0.52, 11.4 - i * 1.9).castShadow = false;
  for (let i = 0; i < 5; i++) // pagar pengarah jalur keramba sisi sungai
    cyl(petak, 0.035, 0.04, 0.9, M.bamboo, 39.95, 0.85, 11.5 - i * 2.6, 7);
  tube(petak, [39.95, 1.18, 11.5], [39.95, 1.18, 1.1], 0.028, M.bamboo);

  // ---- saung: panggung bambu di tiang, muat 12 tokoh ----
  const SX = SAWAH.saungX, SZ = SAWAH.saungZ, FY = SAWAH.floorY;
  const PW = 6.2, PD = 3.8; // platform 6,2 x 3,8 m
  for (const px of [-2.85, 0, 2.85]) for (const pz of [-1.65, 1.65])
    cyl(saung, 0.075, 0.09, FY + 0.35, M.woodDark, SX + px, (FY - 0.35) / 2 + 0.1, SZ + pz, 10);
  const floorMat = bumped(bambooTex, { color: 0x8f7350, bumpScale: 0.35 });
  const floorMat2 = bumped(bambooTex, { color: 0x7d6244, bumpScale: 0.35 });
  for (let i = 0; i < 26; i++) // lantai bilah bambu memanjang
    box(saung, PW, 0.055, 0.125, i % 2 ? floorMat : floorMat2,
      SX, FY - 0.03, SZ - PD / 2 + 0.09 + i * 0.145);
  box(saung, PW + 0.15, 0.14, 0.12, M.wood, SX, FY - 0.12, SZ - PD / 2);
  box(saung, PW + 0.15, 0.14, 0.12, M.wood, SX, FY - 0.12, SZ + PD / 2);
  // tangga barat dari setapak
  for (let i = 0; i < 3; i++)
    box(saung, 0.34, 0.06, 1.1, M.plank, SX - PW / 2 - 0.55 + i * 0.3,
      0.28 + i * 0.19, SZ);
  tube(saung, [SX - PW / 2 - 0.85, 0.35, SZ - 0.62], [SX - PW / 2 + 0.1, 1.35, SZ - 0.62], 0.035, M.bamboo);
  // tiang atap + balok: eave y 2,75 (ruang kepala 2,0 m di atas lantai)
  for (const px of [-2.85, 2.85]) for (const pz of [-1.65, 1.65])
    cyl(saung, 0.065, 0.075, 2.75 - FY, M.wood, SX + px, (2.75 + FY) / 2, SZ + pz, 10);
  box(saung, PW + 0.3, 0.11, 0.11, M.wood, SX, 2.72, SZ - 1.65);
  box(saung, PW + 0.3, 0.11, 0.11, M.wood, SX, 2.72, SZ + 1.65);
  box(saung, 0.11, 0.11, PD + 0.3, M.wood, SX - 2.85, 2.72, SZ);
  box(saung, 0.11, 0.11, PD + 0.3, M.wood, SX + 2.85, 2.72, SZ);
  // atap jerami pelana bubungan timur-barat, overhang lebar
  const thatch = new THREE.MeshStandardMaterial({ map: thatchTexture(),
    roughness: 0.98, side: THREE.DoubleSide });
  const roofLen = PW + 1.3, roofHalf = 2.55, ridgeY = 3.72, eaveY = 2.78;
  const slope = Math.atan2(ridgeY - eaveY, roofHalf);
  const slopeLen = Math.hypot(roofHalf, ridgeY - eaveY) + 0.15;
  for (const s of [-1, 1]) {
    const r = box(saung, roofLen, 0.09, slopeLen, thatch,
      SX, (ridgeY + eaveY) / 2, SZ + s * roofHalf / 2, 0, 0, s * slope);
    r.castShadow = true;
  }
  cyl(saung, 0.09, 0.09, roofLen, M.bambooDark, SX, ridgeY + 0.03, SZ, 10)
    .rotation.z = Math.PI / 2;
  // bangku bambu belakang (utara) + samping, dudukan 0,42 di atas lantai
  const bench = (w, d, x, z) => {
    box(saung, w, 0.06, d, M.bamboo, x, FY + 0.42, z);
    for (const [lx, lz] of [[-w / 2 + 0.15, -d / 2 + 0.1], [w / 2 - 0.15, -d / 2 + 0.1],
        [-w / 2 + 0.15, d / 2 - 0.1], [w / 2 - 0.15, d / 2 - 0.1]])
      cyl(saung, 0.035, 0.04, 0.42, M.bambooDark, x + lx, FY + 0.21, z + lz, 8);
  };
  bench(5.4, 0.42, SX, SZ + 1.52);
  bench(0.42, 2.4, SX + 2.72, SZ + 0.35);
  // pagar sandaran rendah sisi utara + timur
  tube(saung, [SX - 2.85, FY + 0.78, SZ + 1.72], [SX + 2.85, FY + 0.78, SZ + 1.72], 0.035, M.bamboo);
  tube(saung, [SX + 2.92, FY + 0.78, SZ - 1.65], [SX + 2.92, FY + 0.78, SZ + 1.72], 0.035, M.bamboo);
  // papan nama kecil di tiang barat daya
  const signTex = signTexture('SAUNG', 'PAK KARTO', '#6e5133', '#ffffff');
  const sign = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.36, 0.05),
    [M.woodDark, M.woodDark, M.woodDark, M.woodDark,
     new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.85 }), M.woodDark]);
  sign.position.set(SX - 3.35, 2.0, SZ - 1.1); sign.rotation.y = -0.85; sign.castShadow = true;
  saung.add(sign);
  // prop saung: caping tergantung, cangkul bersandar, keranjang, termos
  const caping = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.17, 18, 1, true),
    mat(0xc9a86a, 0.95));
  caping.position.set(SX + 2.85, 2.15, SZ - 1.72); caping.rotation.z = 0.35;
  caping.castShadow = true; saung.add(caping);
  tube(saung, [SX - 2.6, FY, SZ + 1.45], [SX - 2.85, FY + 1.25, SZ + 1.68], 0.028, M.wood);
  box(saung, 0.2, 0.26, 0.03, M.metal, SX - 2.58, FY + 0.1, SZ + 1.42, 0, 0.3);
  const basket = cyl(saung, 0.30, 0.23, 0.42, M.bambooDark, SX + 2.45, FY + 0.21, SZ - 1.35, 14);
  basket.material = M.bambooDark;
  cyl(saung, 0.085, 0.085, 0.34, mat(0x3a6b8c, 0.5), SX - 1.9, FY + 0.65, SZ + 1.52, 12);
  cyl(saung, 0.05, 0.05, 0.09, mat(0xd8d2c4, 0.6), SX - 1.62, FY + 0.53, SZ + 1.52, 10);
  // lampu gantung hangat tengah saung (PointLight asli)
  const lampGrp = new THREE.Group(); lampGrp.name = 'lampu-sawah-saung';
  lampGrp.position.set(SX, 2.62, SZ);
  tube(lampGrp, [0, 0.95, 0], [0, 0.1, 0], 0.014, M.woodDark);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffb45e,
      emissiveIntensity: night ? 3.4 : 2.4 }));
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.15, 14), mat(0x3a3f46, 0.6));
  cap.position.y = 0.13; lampGrp.add(bulb, cap);
  const light = new THREE.PointLight(0xffb45e, night ? 6.5 : 8, 11, 1.8);
  light.position.y = -0.15; lampGrp.add(light);
  saung.add(lampGrp);
  lamps.push({ g: lampGrp, light, bulb, base: night ? 6.5 : 8 });

  // ---- orang-orangan sawah 1,9 m di petak tengah-selatan ----
  const scare = new THREE.Group(); scare.name = 'orang-orangan';
  scare.position.set(57.8, 0.22, 18.3);
  cyl(scare, 0.035, 0.045, 1.9, M.woodDark, 0, 0.95, 0, 8);
  tube(scare, [-0.72, 1.48, 0], [0.72, 1.40, 0], 0.028, M.wood);
  const shirt = box(scare, 0.62, 0.78, 0.16, new THREE.MeshStandardMaterial({ color: 0x9a6248, roughness: 0.96, emissive: 0x2a1408, emissiveIntensity: 0.55 }), 0, 1.18, 0);
  shirt.rotation.z = 0.04;
  box(scare, 0.5, 0.55, 0.14, mat(0x4a5468, 0.96), 0, 0.55, 0); // celana
  for (const s of [-1, 1]) { // lengan baju + jerami keluar
    tube(scare, [s * 0.28, 1.46, 0], [s * 0.74, 1.40, 0], 0.075, mat(0x9a6248, 0.96));
    for (let i = 0; i < 5; i++)
      tube(scare, [s * 0.74, 1.40, 0],
        [s * (0.86 + R() * 0.1), 1.28 + R() * 0.22, (R() - 0.5) * 0.12], 0.012, mat(0xc9a86a, 0.98));
  }
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), mat(0xcbb894, 0.95));
  head.position.y = 1.72; head.castShadow = true; scare.add(head);
  const sCaping = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.18, 18, 1, true),
    mat(0xc9a86a, 0.95));
  sCaping.position.y = 1.90; sCaping.rotation.z = 0.10; sCaping.castShadow = true;
  scare.add(sCaping);
  for (let i = 0; i < 6; i++) // jerami di leher
    tube(scare, [0, 1.56, 0], [(R() - 0.5) * 0.4, 1.38, (R() - 0.5) * 0.25],
      0.012, mat(0xc9a86a, 0.98));
  prop.add(scare);

  // ---- rumah Pak Karto 5,6 x 4,6 m menghadap selatan ke setapak ----
  const HX = 43.2, HZ = 20.5;
  box(rumah, 6.4, 0.1, 6.2, M.grass, HX, 0.42, HZ - 0.6).castShadow = false; // halaman
  box(rumah, 5.6, 2.9, 4.6, M.wall, HX, 0.42 + 1.45, HZ);
  box(rumah, 5.7, 0.5, 4.7, mat(0x6b7a52, 0.95), HX, 0.67, HZ); // pita bawah
  // atap genteng pelana bubungan timur-barat
  const hSlope = Math.atan2(1.35, 2.9), hLen = Math.hypot(2.9, 1.35) + 0.2;
  for (const s of [-1, 1])
    box(rumah, 6.6, 0.09, hLen, M.tile, HX, 3.32 + 0.62, HZ + s * 1.45, 0, 0, s * hSlope);
  for (const s of [-1, 1]) { // gable segitiga ujung
    const shape = new THREE.Shape();
    shape.moveTo(-2.3, 0); shape.lineTo(2.3, 0); shape.lineTo(0, 1.35); shape.closePath();
    const gab = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false }), M.wall);
    gab.rotation.y = Math.PI / 2;
    gab.position.set(HX + s * 2.8 - (s > 0 ? 0.12 : 0), 3.32, HZ);
    gab.castShadow = gab.receiveShadow = true; rumah.add(gab);
  }
  // teras selatan + tiang + bangku + pot
  box(rumah, 5.6, 0.14, 1.5, M.plank, HX, 0.49, HZ - 3.0);
  for (const px of [-2.6, 2.6])
    cyl(rumah, 0.06, 0.07, 2.2, M.wood, HX + px, 1.62, HZ - 3.65, 10);
  box(rumah, 6.2, 0.07, 1.9, M.tile, HX, 2.86, HZ - 3.05, 0, 0, -0.22);
  box(rumah, 1.7, 0.07, 0.42, M.bamboo, HX - 1.7, 0.98, HZ - 3.25);
  for (const lx of [-2.35, -1.05])
    cyl(rumah, 0.04, 0.045, 0.42, M.bambooDark, HX + lx, 0.77, HZ - 3.25, 8);
  const pot = pottedPlant(611, 0.9); pot.position.set(HX + 2.35, 0.56, HZ - 3.3); rumah.add(pot);
  const pot2 = pottedPlant(617, 0.75); pot2.position.set(HX - 2.5, 0.47, HZ - 4.1); rumah.add(pot2);
  // pintu 2,1 m + jendela gorden menyala + jendela redup (fasad selatan)
  box(rumah, 1.0, 2.18, 0.1, M.woodDark, HX + 0.7, 0.42 + 1.09, HZ - 2.32);
  box(rumah, 0.88, 2.1, 0.06, M.plank, HX + 0.7, 0.42 + 1.05, HZ - 2.36);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), M.metal);
  knob.position.set(HX + 1.02, 1.45, HZ - 2.42); rumah.add(knob);
  const curtain = curtainTexture(7);
  const winLit = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.25, 0.07),
    new THREE.MeshStandardMaterial({ map: curtain, emissive: 0xffb45e,
      emissiveMap: curtain, emissiveIntensity: night ? 0.85 : 0.25, roughness: 0.9 }));
  winLit.position.set(HX - 1.55, 1.95, HZ - 2.33); rumah.add(winLit);
  box(rumah, 1.3, 0.09, 0.12, M.woodDark, HX - 1.55, 2.62, HZ - 2.33);
  box(rumah, 1.3, 0.09, 0.12, M.woodDark, HX - 1.55, 1.28, HZ - 2.33);
  const winDim = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.1, 0.07),
    new THREE.MeshStandardMaterial({ map: curtain, emissive: 0xff9a4e,
      emissiveMap: curtain, emissiveIntensity: night ? 0.22 : 0.08, roughness: 0.9 }));
  winDim.position.set(HX + 2.05, 1.95, HZ - 2.33); rumah.add(winDim);
  // cangkul + caping + keranjang panen di teras (ciri Pak Karto)
  tube(rumah, [HX + 1.75, 0.56, HZ - 3.5], [HX + 1.55, 1.85, HZ - 2.95], 0.028, M.wood);
  box(rumah, 0.22, 0.3, 0.03, M.metal, HX + 1.78, 0.68, HZ - 3.52, 0, 0.35);
  const hCaping = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.17, 18, 1, true),
    mat(0xc9a86a, 0.95));
  hCaping.position.set(HX - 0.6, 2.35, HZ - 2.48); hCaping.rotation.x = 0.5;
  hCaping.castShadow = true; rumah.add(hCaping);
  cyl(rumah, 0.34, 0.26, 0.5, M.bambooDark, HX - 2.45, 0.81, HZ - 3.15, 14);
  // jemuran samping timur + jalan batu gerbang selatan
  tube(rumah, [HX + 3.6, 1.9, HZ - 1.2], [HX + 3.6, 1.9, HZ + 1.6], 0.012, M.rope);
  for (const [dz, c] of [[-0.7, 0x8ca8c4], [0.15, 0xd8d2c4], [0.95, 0xb46a5a]])
    box(rumah, 0.04, 0.85, 0.68, mat(c, 0.96), HX + 3.6, 1.45, HZ + dz);
  for (let i = 0; i < 4; i++)
    box(rumah, 0.62, 0.05, 0.5, mat(0x8f887a, 0.97), HX + 0.7 + (i % 2 ? 0.18 : -0.18),
      0.50, HZ - 4.3 - i * 0.85).castShadow = false;
  // pagar bambu halaman + gerbang selatan (jalur lewat di x HX+0,7)
  const fenceRun = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(len / 0.85));
    for (let i = 0; i <= n; i++)
      cyl(rumah, 0.032, 0.037, 0.92, M.bamboo,
        x0 + (x1 - x0) * i / n, 0.88, z0 + (z1 - z0) * i / n, 7);
    tube(rumah, [x0, 1.2, z0], [x1, 1.2, z1], 0.026, M.bamboo);
    tube(rumah, [x0, 0.8, z0], [x1, 0.8, z1], 0.026, M.bamboo);
  };
  fenceRun(HX - 3.2, HZ - 4.6, HX - 0.1, HZ - 4.6);
  fenceRun(HX + 1.5, HZ - 4.6, HX + 3.2, HZ - 4.6);
  fenceRun(HX - 3.2, HZ - 4.6, HX - 3.2, HZ + 2.6);
  fenceRun(HX + 3.2, HZ - 4.6, HX + 3.2, HZ + 2.6);
  // lampu teras rumah (fake pool lewat antarmuka lamps main: PointLight kecil)
  const hLamp = new THREE.Group(); hLamp.name = 'lampu-sawah-rumah-karto';
  hLamp.position.set(HX + 0.7, 2.55, HZ - 3.55);
  const hBulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffb45e,
      emissiveIntensity: night ? 3.2 : 2.2 }));
  const hCap = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.14, 12), mat(0x3a3f46, 0.6));
  hCap.position.y = 0.12; hLamp.add(hBulb, hCap);
  const hLight = new THREE.PointLight(0xffb45e, night ? 6.5 : 8, 9, 1.8);
  hLight.position.y = -0.12; hLamp.add(hLight);
  rumah.add(hLamp);
  lamps.push({ g: hLamp, light: hLight, bulb: hBulb, base: night ? 6.5 : 8 });

  // ---- pohon: palem rumah, peneduh utara, garis jauh timur/utara ----
  const palm = palmTree(631, 6.2); palm.position.set(HX - 4.3, 0.4, HZ + 1.8);
  palm.scale.setScalar(0.9); prop.add(palm);
  const shade = broadleafTree(641, 6.0); shade.position.set(46.2, 0.4, 31.5);
  shade.scale.setScalar(0.95); prop.add(shade);
  for (let i = 0; i < 8; i++) {
    const t = farTree(1500 + i * 19, 6.4 + R() * 2.0);
    t.position.set(69.5 + R() * 3.5, 0.3, 6 + i * 4.6 + R() * 1.8);
    t.rotation.y = R() * Math.PI * 2; prop.add(t);
  }
  for (let i = 0; i < 5; i++) {
    const t = farTree(1700 + i * 23, 6.0 + R() * 1.8);
    t.position.set(46 + i * 5.6 + R() * 2, 0.3, 41.5 + R() * 2.5); t.scale.setScalar(0.78);
    t.rotation.y = R() * Math.PI * 2; prop.add(t);
  }
  for (const [x, z, s] of [[45.6, 15.6, 1.0], [40.2, 16.8, 0.9], [47.9, 36.2, 1.1],
      [41.8, 9.8, 1.0]])
    { const sh = shrub(700 + x * 3, s); sh.position.set(x, 0.42, z); prop.add(sh); }

  // ---- bank kabut di atas petak (utara/timur, di belakang tokoh) ----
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
  for (const [x, y, z, sx, sy, o] of [[58, 1.9, 33.5, 17, 4.6, 0.15],
      [64, 1.6, 24, 13, 3.8, 0.12], [52, 2.3, 38, 19, 5.2, 0.17],
      [41, 1.5, 3.5, 9, 3.6, 0.11]]) {
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: fogTex,
      color: 0x7e97bd, transparent: true, opacity: night ? o : o * 0.6,
      depthWrite: false, fog: false }));
    spr.position.set(x, y, z); spr.scale.set(sx, sy, 1);
    spr.userData = { x0: x, z0: z, o0: spr.material.opacity };
    petak.add(spr); fogBanks.push(spr);
  }

  // Semua gerak fungsi nomor frame: air petak/irigasi, bibit goyang,
  // kabut drift, lampu saung ayun mikro, orang-orangan goyang, palem.
  function update(t) {
    waterMat.uniforms.uTime.value = t;
    ditchMat.uniforms.uTime.value = t;
    riceUniforms.uTime.value = t;
    fogBanks.forEach((spr, i) => {
      spr.position.x = spr.userData.x0 + Math.sin(t * 0.09 + i * 1.9) * 0.7;
      spr.position.z = spr.userData.z0 + Math.cos(t * 0.07 + i * 1.4) * 0.5;
      spr.material.opacity = spr.userData.o0 * (0.85 + 0.15 * Math.sin(t * 0.21 + i * 2.3));
    });
    lampGrp.rotation.x = 0.03 * Math.sin(t * 1.2);
    lampGrp.rotation.z = 0.022 * Math.sin(t * 0.95 + 0.7);
    scare.rotation.z = 0.035 * Math.sin(t * 0.85);
    scare.rotation.x = 0.02 * Math.sin(t * 0.65 + 1.1);
    palm.rotation.z = 0.008 * Math.sin(t * 0.7 + 0.4);
    shade.rotation.z = 0.008 * Math.sin(t * 0.66);
  }
  update(0);
  return { group: g, lamps, update };
}
