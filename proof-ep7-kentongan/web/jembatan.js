// Jembatan kecil + sungai Desa Kemang (tahap 3 set v5, 17 Des 2026,
// still saja). Denah terkunci: sungai utara-selatan di timur kampung,
// jembatan kayu menyeberang ke timur dari gang pos ronda/musala; seberang
// sungai sawah timur laut + keramba tenggara (tahap berikutnya, di sini
// hanya landing + jalan setapak seberang disiapkan). Scene: sumbu gang
// z 13,3 menerus timur dari koridor musala (berakhir x 25,3), dek
// x 27,6..38,4, air x 29,8..36,2. Aturan bos: proporsional skala manusia
// (tokoh 1,75 m; pegangan 1,0 m di atas dek, lampu 2,7 m) + kapasitas
// seluruh 12 tokoh berdiri di dek (bukti still jembatan-capacity) +
// nol tembus. Air mengalir, kabut, lampu, papan: semua fungsi nomor
// frame deterministik (update(t) dari main.js), tanpa partikel titik.
import * as THREE from 'three';
import { plankTexture, bambooTexture, concreteTexture, roadTexture,
  yardTexture, signTexture } from './textures.js';
import { broadleafTree, shrub, farTree, hangingVine } from './vegetation.js';

const plankTex = plankTexture('#8a6844', '#6e5133', 7);
const plankTex2 = plankTexture('#7d5c3a', '#5f452a', 19);
const bambooTex = bambooTexture(47);
const concreteTex = concreteTexture(41);
const grassTex = yardTexture(31).clone();
grassTex.wrapS = grassTex.wrapT = THREE.RepeatWrapping;
grassTex.repeat.set(2, 34); grassTex.needsUpdate = true;
const slopeTex = yardTexture(31).clone();
slopeTex.wrapS = slopeTex.wrapT = THREE.RepeatWrapping;
slopeTex.repeat.set(1, 34); slopeTex.needsUpdate = true;
const bumped = (tex, extra = {}) => new THREE.MeshStandardMaterial({
  map: tex, bumpMap: tex.userData.bump, bumpScale: 0.55, roughness: 0.93, ...extra });
const M = {
  plank: bumped(plankTex, { color: 0xa68d6c }),
  plank2: bumped(plankTex2, { color: 0x937c5e }),
  wood: new THREE.MeshStandardMaterial({ color: 0x7a5a38, roughness: 0.9 }),
  woodDark: new THREE.MeshStandardMaterial({ color: 0x4e3822, roughness: 0.92 }),
  bamboo: bumped(bambooTex, { color: 0xd8c49a, bumpScale: 0.35 }),
  bambooDark: bumped(bambooTex, { color: 0xb39a6e, bumpScale: 0.35 }),
  stone: bumped(concreteTex, { color: 0x8f887a, bumpScale: 0.7, roughness: 0.97 }),
  stoneDark: bumped(concreteTex, { color: 0x6e6a5e, bumpScale: 0.7, roughness: 0.97 }),
  dirt: new THREE.MeshStandardMaterial({ map: roadTexture(23), roughness: 0.98 }),
  grass: new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.98 }),
  mud: new THREE.MeshStandardMaterial({ color: 0x4a3b28, roughness: 0.98 }),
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

// Geometri jembatan: dek sedikit melengkung (arc), ujung y 0,86,
// tengah y 1,14; lebar dek 2,65 m, pegangan 1,0 m di atas dek.
const DECK = { x0: 27.6, x1: 38.4, z: 13.3, w: 2.65 };
export function deckYAt(x) {
  const c = (DECK.x0 + DECK.x1) / 2, half = (DECK.x1 - DECK.x0) / 2;
  const u = Math.max(-1, Math.min(1, (x - c) / half));
  return 0.86 + 0.28 * (1 - u * u);
}
const deckSlope = x => Math.atan((deckYAt(x + 0.2) - deckYAt(x - 0.2)) / 0.4);

export function buildJembatan(night) {
  const g = new THREE.Group(); g.name = 'jembatan-sungai';
  const sungai = new THREE.Group(); sungai.name = 'sungai';
  const tebing = new THREE.Group(); tebing.name = 'tebing-sungai';
  const struktur = new THREE.Group(); struktur.name = 'jembatan-struktur';
  const dek = new THREE.Group(); dek.name = 'jembatan-dek';
  const pegangan = new THREE.Group(); pegangan.name = 'jembatan-pegangan';
  const prop = new THREE.Group(); prop.name = 'jembatan-prop';
  g.add(sungai, tebing, struktur, dek, pegangan, prop);
  const R = rng(20261217);

  // ---- sungai: air mengalir ke selatan, shader deterministik ----
  // Riak + garis arus bergerak fungsi uTime (nomor frame/30), pantulan
  // lampu hangat di kedua ujung + streak bulan pucat, busa lembut di
  // tepi dan kaki tiang (bentuk lunak, bukan partikel titik).
  const waterMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uNight: { value: night ? 1 : 0 } },
    vertexShader: `
      uniform float uTime; varying vec3 vW;
      void main(){
        vec3 p = position;
        vec4 w = modelMatrix * vec4(p, 1.0);
        w.y += sin(w.z * 1.7 - uTime * 2.1 + sin(w.x * 2.3) * 1.4) * 0.012
             + sin(w.x * 3.1 + w.z * 0.9 - uTime * 1.4) * 0.008;
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `
      uniform float uTime; uniform float uNight; varying vec3 vW;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
                   mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      void main(){
        float flow = vW.z + uTime * 0.85; // arus ke selatan (-z)
        float n1 = noise(vec2(vW.x * 2.6, flow * 1.15));
        float n2 = noise(vec2(vW.x * 6.5 + 7.0, flow * 2.6));
        float ripple = smoothstep(0.62, 0.92, n1 * 0.65 + n2 * 0.45);
        vec3 deep = mix(vec3(0.10, 0.20, 0.22), vec3(0.006, 0.022, 0.042), uNight);
        vec3 shallow = mix(vec3(0.22, 0.36, 0.34), vec3(0.012, 0.034, 0.052), uNight);
        vec3 col = mix(deep, shallow, n1 * 0.7 + ripple * 0.35);
        // garis arus memanjang searah aliran
        float lane = noise(vec2(vW.x * 9.0, flow * 0.55));
        col += vec3(0.012, 0.020, 0.026) * smoothstep(0.76, 0.98, lane) * (0.35 + 0.65 * uNight);
        // streak bulan pucat di tengah sungai
        float moon = exp(-pow((vW.x - 34.1) / 0.55, 2.0)) *
          (0.45 + 0.55 * noise(vec2(vW.x * 14.0, flow * 3.2)));
        col += vec3(0.45, 0.55, 0.72) * moon * (0.02 + 0.07 * uNight);
        // pantulan lampu ujung jembatan: streak hangat memanjang ke selatan
        for (int i = 0; i < 2; i++) {
          float lx = i == 0 ? 29.9 : 36.1;
          float streak = exp(-pow((vW.x - lx) / 0.34, 2.0)) *
            smoothstep(16.5, 13.4, vW.z) * smoothstep(2.0, 9.0, vW.z) *
            (0.4 + 0.6 * noise(vec2(vW.x * 16.0 + float(i) * 9.0, flow * 3.6)));
          col += vec3(1.0, 0.55, 0.22) * streak * (0.02 + 0.20 * uNight);
        }
        // busa lembut di tepi air + kaki tiang penyangga
        float edge = smoothstep(0.34, 0.04, min(vW.x - 29.8, 36.2 - vW.x));
        float foamN = noise(vec2(vW.x * 7.0, flow * 2.2));
        float foam = edge * smoothstep(0.45, 0.85, foamN);
        float posts[4]; posts[0] = 30.2; posts[1] = 32.2; posts[2] = 34.2; posts[3] = 36.0;
        for (int i = 0; i < 4; i++) {
          for (int j = 0; j < 2; j++) {
            float pz = j == 0 ? 12.22 : 14.38;
            float d = length(vec2(vW.x - posts[i], (vW.z - pz) * 0.72));
            foam += smoothstep(0.62, 0.16, d) * smoothstep(0.35, 0.8, foamN) * 0.9;
          }
        }
        col = mix(col, vec3(0.07, 0.11, 0.14), clamp(foam, 0.0, 1.0) * (0.10 + 0.18 * uNight));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const waterGeo = new THREE.PlaneGeometry(6.4, 78, 20, 110);
  waterGeo.rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.set(33.0, 0.02, 10); water.name = 'air-sungai';
  water.receiveShadow = true; sungai.add(water);
  // dasar sungai gelap di bawah air (tepi tidak tembus ke halaman)
  const bed = box(sungai, 7.6, 0.06, 78, M.mud, 33.0, -0.05, 10);
  bed.castShadow = false;

  // ---- tebing: plateau tanah/rumput + lereng ke air, dua sisi ----
  // Plateau barat x 25,0..29,2 dan timur x 36,8..45,0 (atas y 0,42),
  // lereng rumput/lumpur turun ke air y 0,02. Koridor gang z 13,3 bersih.
  for (const [cx, w] of [[27.1, 4.2], [40.9, 8.2]]) {
    const top = box(tebing, w, 0.46, 78,
      [M.dirt, M.dirt, M.grass, M.dirt, M.dirt, M.dirt], cx, 0.19, 10);
    top.castShadow = false;
  }
  for (const s of [-1, 1]) { // lereng: bidang miring dari plateau ke air
    const slope = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 78, 1, 24),
      new THREE.MeshStandardMaterial({ map: slopeTex, color: 0x9a8a70, roughness: 0.98 }));
    slope.rotation.x = -Math.PI / 2; slope.rotation.z = s * 0.30;
    slope.position.set(s < 0 ? 29.55 : 36.45, 0.22, 10);
    slope.receiveShadow = true; tebing.add(slope);
    const mud = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 78),
      M.mud);
    mud.rotation.x = -Math.PI / 2; mud.rotation.z = s * 0.18;
    mud.position.set(s < 0 ? 29.95 : 36.05, 0.07, 10);
    mud.receiveShadow = true; tebing.add(mud);
  }
  // batu besar tepi sungai + batu sebar (denah: batu besar di tepi)
  const rockGeo = new THREE.DodecahedronGeometry(0.32, 0);
  const rocks = new THREE.InstancedMesh(rockGeo, M.stoneDark, 90);
  const dummy = new THREE.Object3D(); let ri = 0;
  const bigRocks = [[29.7, 9.6, 1.5], [36.4, 16.9, 1.7], [29.8, 17.8, 1.15], [36.3, 10.2, 1.25]];
  for (const [x, z, s] of bigRocks) {
    dummy.position.set(x, 0.10 * s, z);
    dummy.rotation.set(R() * 3, R() * 3, R() * 3);
    dummy.scale.set(s, s * 0.62, s * 0.9); dummy.updateMatrix();
    rocks.setMatrixAt(ri++, dummy.matrix);
  }
  while (ri < 90) {
    const west = R() < 0.5;
    const x = west ? 29.35 + R() * 0.75 : 35.9 + R() * 0.75;
    const z = -16 + R() * 54;
    if (Math.abs(z - DECK.z) < 1.9) continue; // koridor jembatan bersih
    const s = 0.35 + R() * 0.85;
    dummy.position.set(x, 0.05 + R() * 0.16, z);
    dummy.rotation.set(R() * 3, R() * 3, R() * 3);
    dummy.scale.set(s, s * 0.58, s); dummy.updateMatrix();
    rocks.setMatrixAt(ri++, dummy.matrix);
  }
  rocks.castShadow = rocks.receiveShadow = true; rocks.name = 'batu-sungai';
  tebing.add(rocks);
  // ilalang/reeds di tepi air: batang tipis + kepala cokelat, instanced
  const reedCount = 240;
  const reedGeo = new THREE.CylinderGeometry(0.008, 0.016, 1, 5);
  reedGeo.translate(0, 0.5, 0);
  const reeds = new THREE.InstancedMesh(reedGeo,
    new THREE.MeshStandardMaterial({ color: 0x5d7342, roughness: 0.95,
      emissive: 0x1c2a12, emissiveIntensity: 0.35 }), reedCount);
  const heads = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 7),
    mat(0x6e4a2a, 0.95), reedCount);
  let rdi = 0;
  while (rdi < reedCount) {
    const west = R() < 0.5;
    const x = west ? 29.75 + R() * 0.5 : 35.75 + R() * 0.5;
    const z = -15 + R() * 52;
    if (Math.abs(z - DECK.z) < 2.0) continue;
    const h = 0.85 + R() * 0.75, lean = (R() - 0.5) * 0.16;
    dummy.position.set(x, 0.0, z); dummy.rotation.set(lean, R() * 3, lean * 0.7);
    dummy.scale.set(1, h, 1); dummy.updateMatrix();
    reeds.setMatrixAt(rdi, dummy.matrix);
    dummy.position.y = h - 0.05; dummy.scale.set(1, 1, 1); dummy.updateMatrix();
    heads.setMatrixAt(rdi, dummy.matrix);
    rdi++;
  }
  reeds.name = 'ilalang'; heads.name = 'kepala-ilalang';
  tebing.add(reeds, heads);
  // rumpun bambu tepi sungai (denah) + semak tebing, luar koridor
  for (const [x, z, n] of [[28.6, 19.6, 9], [37.6, 7.4, 8], [28.1, 3.2, 7]]) {
    for (let i = 0; i < n; i++) {
      const bx = x + (R() - 0.5) * 0.9, bz = z + (R() - 0.5) * 0.9;
      const h = 3.4 + R() * 1.8;
      tube(tebing, [bx, 0.4, bz], [bx + (R() - 0.5) * 0.7, 0.4 + h, bz + (R() - 0.5) * 0.7],
        0.035, M.bambooDark);
    }
    const sh = shrub(300 + x, 1.15); sh.position.set(x, 0.4, z); tebing.add(sh);
  }

  // ---- jalan setapak: gang musala -> dek -> landing seberang ----
  // Ramp barat naik dari gang (y 0,04) ke plateau (0,44) lalu ke dek (0,86).
  const rampW = box(struktur, 2.6, 0.09, 2.3, M.dirt, 25.9, 0.24, DECK.z, 0, 0.155);
  rampW.castShadow = false;
  box(struktur, 1.9, 0.08, 2.3, M.dirt, 26.9, 0.45, DECK.z).castShadow = false;
  const rampDeckW = box(struktur, 1.35, 0.08, 2.45, M.plank2, 27.35, 0.66, DECK.z, 0, 0.30);
  rampDeckW.castShadow = false;
  const rampDeckE = box(struktur, 1.35, 0.08, 2.45, M.plank2, 38.65, 0.66, DECK.z, 0, -0.30);
  rampDeckE.castShadow = false;
  // landing seberang: pelat tanah lebar + setapak menerus timur (sawah/
  // keramba tahap berikut; di sini berhenti di fog + pohon jauh)
  box(struktur, 3.4, 0.08, 3.6, M.dirt, 40.4, 0.45, DECK.z).castShadow = false;
  box(struktur, 5.6, 0.07, 2.0, M.dirt, 44.6, 0.44, DECK.z).castShadow = false;
  for (let i = 0; i < 5; i++) // batu setapak di landing
    box(struktur, 0.62, 0.05, 0.5, M.stone, 39.6 + i * 0.95, 0.50, DECK.z + (i % 2 ? 0.22 : -0.22))
      .castShadow = false;
  // pagar bambu pendek pengarah di landing + gerbang terbuka (jalur lewat)
  for (const gz of [DECK.z - 1.85, DECK.z + 1.85]) {
    for (let i = 0; i < 4; i++)
      cyl(struktur, 0.035, 0.04, 0.92, M.bamboo, 39.3 + i * 0.85, 0.88, gz, 7);
    tube(struktur, [39.3, 1.22, gz], [41.85, 1.22, gz], 0.03, M.bamboo);
    tube(struktur, [39.3, 0.82, gz], [41.85, 0.82, gz], 0.03, M.bamboo);
  }

  // ---- abutment batu/concrete dua ujung + sayap penahan ----
  for (const s of [-1, 1]) {
    const ax = s < 0 ? 27.45 : 38.55;
    box(struktur, 0.85, 0.95, 3.1, M.stone, ax, 0.42, DECK.z);
    box(struktur, 1.05, 0.22, 3.35, M.stoneDark, ax, 0.94, DECK.z);
    for (const wz of [DECK.z - 1.75, DECK.z + 1.75])
      box(struktur, 1.5, 0.62, 0.42, M.stone, ax + s * 0.35, 0.34, wz, s * 0.35);
  }

  // ---- dek papan: papan melintang bercelah, serat + variasi ----
  for (let x = DECK.x0 + 0.17; x < DECK.x1; x += 0.34) {
    const p = box(dek, 0.29, 0.07, DECK.w, R() < 0.5 ? M.plank : M.plank2,
      x, deckYAt(x) - 0.035, DECK.z + (R() - 0.5) * 0.012, 0, deckSlope(x));
    p.castShadow = true;
  }
  // balok memanjang bawah dek + balok melintang
  for (const bz of [DECK.z - 1.08, DECK.z + 1.08]) {
    for (let x = DECK.x0 + 0.55; x < DECK.x1; x += 1.08)
      box(dek, 1.12, 0.16, 0.14, M.woodDark, x, deckYAt(x) - 0.15, bz, 0, deckSlope(x));
  }
  for (let x = DECK.x0 + 0.6; x < DECK.x1; x += 1.35)
    box(dek, 0.13, 0.13, DECK.w - 0.1, M.wood, x, deckYAt(x) - 0.14, DECK.z, 0, deckSlope(x));
  // tiang penyangga ke air + sokongan diagonal + ikatan tali
  for (const px of [30.2, 32.2, 34.2, 36.0]) {
    for (const pz of [DECK.z - 1.08, DECK.z + 1.08]) {
      cyl(struktur, 0.07, 0.09, deckYAt(px) + 0.25, M.woodDark,
        px, (deckYAt(px) - 0.25) / 2, pz, 10);
      const wrap = cyl(struktur, 0.095, 0.095, 0.12, M.rope, px, deckYAt(px) - 0.34, pz, 10);
      wrap.castShadow = false;
    }
    tube(struktur, [px - 0.16, 0.10, DECK.z - 1.08], [px + 0.34, deckYAt(px) - 0.22, DECK.z - 1.08], 0.04, M.wood);
    tube(struktur, [px + 0.16, 0.10, DECK.z + 1.08], [px - 0.34, deckYAt(px) - 0.22, DECK.z + 1.08], 0.04, M.wood);
    tube(struktur, [px, 0.30, DECK.z - 1.08], [px, 0.30, DECK.z + 1.08], 0.04, M.wood);
  }

  // ---- pegangan bambu dua sisi: tiang + rel atas/tengah ikut arc ----
  const railZ = [DECK.z - 1.22, DECK.z + 1.22];
  for (const rz of railZ) {
    const tops = [], mids = [];
    for (let x = DECK.x0 + 0.12; x <= DECK.x1 - 0.05; x += 1.35) {
      const y = deckYAt(x);
      cyl(pegangan, 0.042, 0.05, 1.04, M.bambooDark, x, y + 0.5, rz, 8);
      cyl(pegangan, 0.058, 0.058, 0.07, M.rope, x, y + 0.97, rz, 8).castShadow = false;
      tops.push([x, y + 1.0, rz]); mids.push([x, y + 0.55, rz]);
    }
    for (let i = 0; i < tops.length - 1; i++) {
      tube(pegangan, tops[i], tops[i + 1], 0.045, M.bamboo);
      tube(pegangan, mids[i], mids[i + 1], 0.032, M.bamboo);
    }
    // tiang ujung lebih kokoh + bola tutup kayu
    for (const ex of [DECK.x0 + 0.12, DECK.x1 - 0.12]) {
      cyl(pegangan, 0.07, 0.085, 1.12, M.wood, ex, deckYAt(ex) + 0.54, rz, 10);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 9), M.woodDark);
      cap.position.set(ex, deckYAt(ex) + 1.13, rz); cap.castShadow = true; pegangan.add(cap);
    }
  }

  // ---- papan nama ujung barat (sisi selatan, luar koridor) ----
  const signGrp = new THREE.Group(); signGrp.name = 'papan-jembatan';
  signGrp.position.set(26.55, 0.44, DECK.z - 1.95); signGrp.rotation.y = -2.25; // muka papan ke barat daya (arah datang gang)
  prop.add(signGrp);
  for (const sx of [-0.72, 0.72]) cyl(signGrp, 0.04, 0.05, 1.85, M.woodDark, sx, 0.92, 0, 8);
  const signTex = signTexture('JEMBATAN', 'DESA KEMANG', '#2e6b46', '#ffffff');
  const sign = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.46, 0.06),
    [M.woodDark, M.woodDark, M.woodDark, M.woodDark,
     new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.85,
       emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: night ? 0.32 : 0 }),
     M.woodDark]);
  sign.position.y = 1.58; sign.castShadow = true; signGrp.add(sign);
  box(signGrp, 1.92, 0.07, 0.16, M.woodDark, 0, 1.86, 0); // atap papan kecil

  // ---- lampu praktis hangat dua ujung (barat-selatan, timur-utara) ----
  const lamps = [];
  function bridgeLamp(x, z, armDir, name, base) {
    const grp = new THREE.Group(); grp.name = name; grp.position.set(x, 0.42, z);
    cyl(grp, 0.045, 0.06, 2.72, M.woodDark, 0, 1.36, 0, 9);
    tube(grp, [0, 2.62, 0], [armDir * 0.62, 2.78, 0], 0.032, M.woodDark);
    tube(grp, [0, 2.18, 0], [armDir * 0.5, 2.7, 0], 0.024, M.woodDark);
    const lampGrp = new THREE.Group(); lampGrp.name = name + '-gantung';
    lampGrp.position.set(armDir * 0.62, 2.78, 0); grp.add(lampGrp);
    tube(lampGrp, [0, 0, 0], [0, -0.2, 0], 0.011, mat(0x2a2a2e, 0.7));
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.16, 16, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x2e4a3a, roughness: 0.55, side: THREE.DoubleSide }));
    shade.position.y = -0.24; shade.castShadow = true; lampGrp.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xffe2b0, emissive: 0xffb45e,
        emissiveIntensity: night ? 4.2 : 2.6 }));
    bulb.position.y = -0.33; lampGrp.add(bulb);
    const light = new THREE.PointLight(0xffb45e, night ? base : base * 0.7, 11, 1.85);
    light.position.y = -0.38; lampGrp.add(light);
    prop.add(grp);
    // g di posisi bohlam dunia untuk halo/ngengat main.js (grup asal 0,0,0)
    const anchor = new THREE.Group(); anchor.name = 'lampu-jembatan-anchor';
    anchor.position.set(x + armDir * 0.62, 0.42 + 2.78 - 0.33, z);
    prop.add(anchor);
    lamps.push({ g: anchor, light, bulb, base: night ? base : base * 0.7, swing: lampGrp });
    return grp;
  }
  bridgeLamp(27.15, DECK.z - 1.72, 1, 'lampu-jembatan-barat', 5.6);
  bridgeLamp(38.85, DECK.z + 1.72, -1, 'lampu-jembatan-timur', 5.0);

  // ---- prop mancing tebing barat selatan (spot sendiri, luar jalur) ----
  const fish = new THREE.Group(); fish.name = 'spot-mancing';
  fish.position.set(28.55, 0.42, 16.15); // tebing barat utara, bukan foreground kamera selatan prop.add(fish);
  cyl(fish, 0.17, 0.14, 0.34, mat(0x3a6ea8, 0.6), 0, 0.17, 0, 14); // ember
  cyl(fish, 0.155, 0.155, 0.03, mat(0x22344a, 0.35), 0, 0.33, 0, 14); // air ember
  tube(fish, [-0.17, 0.34, 0], [0, 0.52, 0], 0.012, M.metal);
  tube(fish, [0.17, 0.34, 0], [0, 0.52, 0], 0.012, M.metal);
  box(fish, 0.42, 0.2, 0.26, mat(0x8a4a30, 0.8), 0.48, 0.1, 0.18, 0.4); // kotak alat
  box(fish, 0.44, 0.05, 0.28, M.woodDark, 0.48, 0.22, 0.18, 0.4);
  // sandaran joran + joran miring ke air + senar tipis
  tube(fish, [0.75, 0, -0.25], [0.95, 0.62, -0.25], 0.026, M.wood);
  tube(fish, [1.12, 0, -0.25], [0.95, 0.62, -0.25], 0.026, M.wood);
  tube(fish, [0.35, 0.06, -0.25], [2.15, 1.02, -0.25], 0.014, M.woodDark);
  tube(fish, [2.15, 1.02, -0.25], [2.3, 0.02, -0.25], 0.004, mat(0xd8e2ea, 0.5));
  const bobber = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), mat(0xc94a3a, 0.5));
  bobber.position.set(2.3, 0.03, -0.25); fish.add(bobber);
  // jaring serok bersandar batu
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.022, 8, 24), M.bambooDark);
  hoop.position.set(-0.55, 0.42, 0.35); hoop.rotation.set(0.5, 0.4, 0.2);
  hoop.castShadow = true; fish.add(hoop);
  const net = new THREE.Mesh(new THREE.CircleGeometry(0.29, 20),
    new THREE.MeshStandardMaterial({ color: 0xb9c8dc, transparent: true, opacity: 0.28,
      side: THREE.DoubleSide, roughness: 0.9, depthWrite: false }));
  net.position.copy(hoop.position); net.rotation.copy(hoop.rotation); fish.add(net);
  tube(fish, [-0.55, 0.18, 0.35], [-0.95, 0.02, 0.55], 0.02, M.bambooDark);
  box(fish, 0.85, 0.09, 0.32, M.plank2, -0.15, 0.2, -0.62, 0.15); // bangku duduk mancing
  box(fish, 0.1, 0.18, 0.28, M.woodDark, -0.45, 0.09, -0.62);
  box(fish, 0.1, 0.18, 0.28, M.woodDark, 0.15, 0.09, -0.62);

  // ---- pohon menaungi + pohon jauh seberang (kabut di belakang) ----
  const shadeTree = broadleafTree(149, 6.3);
  shadeTree.position.set(27.55, 0.4, 19.6); shadeTree.scale.setScalar(0.8);
  shadeTree.name = 'pohon-jembatan'; tebing.add(shadeTree);
  const eastTree = broadleafTree(157, 6.0);
  eastTree.position.set(38.9, 0.4, 18.8); eastTree.scale.setScalar(0.8);
  tebing.add(eastTree);
  for (const [x, z, s] of [[27.5, 8.8, 0.85], [37.7, 17.6, 1.1], [41.8, 10.6, 1.2],
      [42.4, 16.4, 1.05], [28.0, 21.5, 1.15]])
    { const sh = shrub(400 + x * 3, s); sh.position.set(x, 0.42, z); tebing.add(sh); }
  for (let i = 0; i < 7; i++) { // garis pohon jauh seberang sungai
    const t = farTree(1200 + i * 17, 6.2 + R() * 1.8);
    t.position.set(70.5 + R() * 3.0, 0.3, 2 + i * 4.6 + R() * 1.6); // digeser tahap 7: sawah menempati timur
    t.rotation.y = R() * Math.PI * 2; tebing.add(t);
  }
  const vine = hangingVine(73, 1.25);
  vine.position.set(27.15, 3.05, DECK.z - 1.72); prop.add(vine);

  // ---- bank kabut di atas air (di belakang tokoh dari kamera selatan) ----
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
  for (const [x, y, z, sx, sy, o] of [[33, 1.5, 21.5, 11, 3.4, 0.13],
      [32.6, 1.9, 27, 14, 4.4, 0.16], [33.4, 1.3, 17.8, 8.5, 2.6, 0.09],
      [40.5, 2.0, 13.3, 9, 4.2, 0.10]]) {
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: fogTex,
      color: 0x7e97bd, transparent: true, opacity: night ? o : o * 0.6,
      depthWrite: false, fog: false }));
    spr.position.set(x, y, z); spr.scale.set(sx, sy, 1);
    spr.userData = { x0: x, z0: z, o0: spr.material.opacity };
    sungai.add(spr); fogBanks.push(spr);
  }

  // Semua gerak fungsi nomor frame (t = frame/30): air, kabut drift
  // pelan ke selatan, lampu gantung + papan berayun mikro, pohon napas.
  function update(t) {
    waterMat.uniforms.uTime.value = t;
    fogBanks.forEach((spr, i) => {
      spr.position.x = spr.userData.x0 + Math.sin(t * 0.11 + i * 1.7) * 0.55;
      spr.position.z = spr.userData.z0 - (t * 0.14 + i * 1.3) % 2.2;
      spr.material.opacity = spr.userData.o0 * (0.85 + 0.15 * Math.sin(t * 0.23 + i * 2.1));
    });
    lamps.forEach((l, i) => {
      l.swing.rotation.x = 0.028 * Math.sin(t * 1.25 + i * 2.2);
      l.swing.rotation.z = 0.02 * Math.sin(t * 1.05 + i * 1.4);
    });
    signGrp.rotation.z = 0.006 * Math.sin(t * 0.9);
    shadeTree.rotation.z = 0.008 * Math.sin(t * 0.7);
    eastTree.rotation.z = 0.008 * Math.sin(t * 0.7 + 1.3);
    reeds.rotation.z = 0.004 * Math.sin(t * 1.1);
    heads.rotation.z = reeds.rotation.z;
  }
  update(0);
  return { group: g, lamps, update, deckYAt };
}
