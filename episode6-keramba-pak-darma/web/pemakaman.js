// Kebun + pemakaman kecil Desa Kemang (tahap 9 set v5, 17 Des 2026,
// still saja). Denah terkunci: barat laut di belakang sumur tua, tanah
// sedikit meninggi, senja tenggelam ke arah sini, sudut paling tua
// kampung; pohon kamboja, nisan sederhana berjejer tidak rapi, pagar
// bambu, kebun pisang/singkong di sisinya, setapak tanah dari plaza
// sumur (tahap 4 menyiapkan setapak barat laut + celah pagar roboh).
// Scene: pemakaman x -45..-34, z 4..15 (gerbang timur x -34, z 6,5
// menghadap setapak dari sumur), pendopo tenggara untuk kumpul/ziarah,
// makam di utara, kebun di selatan (z -5..3,5). Aturan bos:
// proporsional skala manusia (tokoh 1,75 m; gerbang 2,3 m, ruang
// kepala pendopo 2,1 m, nisan 0,55-0,75 m) + kapasitas 12 tokoh di
// pendopo tanpa menginjak makam (bukti still pemakaman-capacity) +
// nol tembus; jalur tidak pernah menembus makam. Nada hormat horor
// hangat, bukan gore. Lampu/lentera/pohon/kabut: fungsi frame.
import * as THREE from 'three';
import { plankTexture, bambooTexture, concreteTexture, roadTexture,
  yardTexture, tileTexture, signTexture, bananaLeafTexture,
  papayaLeafTexture, barkTexture } from './textures.js';
import { broadleafTree, shrub, farTree, hangingVine } from './vegetation.js';

const plankTex = plankTexture('#8a6844', '#6e5133', 7);
const bambooTex = bambooTexture(47);
const concreteTex = concreteTexture(41);
const tileTex = tileTexture(11);
const roofTex = tileTex.clone(); roofTex.repeat.set(3.4, 2.2); roofTex.needsUpdate = true;
const dirtTex = roadTexture(23).clone();
dirtTex.wrapS = dirtTex.wrapT = THREE.RepeatWrapping;
dirtTex.repeat.set(3, 1.1); dirtTex.needsUpdate = true;
const groundTex = yardTexture(31).clone();
groundTex.wrapS = groundTex.wrapT = THREE.RepeatWrapping;
groundTex.repeat.set(3.2, 3.6); groundTex.needsUpdate = true;
const bumped = (tex, extra = {}) => new THREE.MeshStandardMaterial({
  map: tex, bumpMap: tex.userData.bump, bumpScale: 0.55, roughness: 0.93, ...extra });
const M = {
  plank: bumped(plankTex, { color: 0xa68d6c }),
  wood: new THREE.MeshStandardMaterial({ color: 0x7a5a38, roughness: 0.9 }),
  woodDark: new THREE.MeshStandardMaterial({ color: 0x4e3822, roughness: 0.92 }),
  bamboo: bumped(bambooTex, { color: 0xd8c49a, bumpScale: 0.35 }),
  bambooDark: bumped(bambooTex, { color: 0xb39a6e, bumpScale: 0.35 }),
  stone: bumped(concreteTex, { color: 0xa8a290, bumpScale: 0.7, roughness: 0.97 }),
  stoneDark: bumped(concreteTex, { color: 0x767264, bumpScale: 0.7, roughness: 0.97 }),
  moss: bumped(concreteTex, { color: 0x6d7a52, bumpScale: 0.8, roughness: 0.98 }),
  dirt: new THREE.MeshStandardMaterial({ map: dirtTex, roughness: 0.98 }),
  ground: new THREE.MeshStandardMaterial({ map: groundTex, color: 0x8a9a72, roughness: 0.98 }),
  soil: new THREE.MeshStandardMaterial({ color: 0x4e3d2a, roughness: 0.98 }),
  mound: new THREE.MeshStandardMaterial({ color: 0x5f7050, roughness: 0.98 }),
  mound2: new THREE.MeshStandardMaterial({ color: 0x63583c, roughness: 0.98 }),
  tile: new THREE.MeshStandardMaterial({ map: roofTex, bumpMap: tileTex.userData.bump,
    bumpScale: 1.0, roughness: 0.94, side: THREE.DoubleSide }),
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
function cyl(parent, r0, r1, h, material, x, y, z, seg = 14) {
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
function sphere(parent, r, material, x, y, z, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 11), material);
  m.position.set(x, y, z); m.scale.set(sx, sy, sz);
  m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}

// Pendopo: pusat (-37,6, 6,3), lantai y 0,32; gerbang timur (-34, 6,5).
export const PEMAKAMAN = { pendopoX: -37.6, pendopoZ: 6.3, floorY: 0.32,
  gateX: -34, gateZ: 6.5 };

export function buildPemakaman(night) {
  const g = new THREE.Group(); g.name = 'kebun-pemakaman';
  const makam = new THREE.Group(); makam.name = 'pemakaman';
  const kebun = new THREE.Group(); kebun.name = 'kebun';
  const pendopo = new THREE.Group(); pendopo.name = 'pendopo-pemakaman';
  const prop = new THREE.Group(); prop.name = 'pemakaman-prop';
  g.add(makam, kebun, pendopo, prop);
  const R = rng(20261219);
  const lamps = [];
  const lanternMats = [];
  const fogTexGlow = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.45, 'rgba(255,255,255,0.4)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();
  const swayers = [];

  // ---- tanah meninggi + setapak dari plaza sumur ke gerbang ----
  const ground = box(g, 19, 0.06, 23, M.ground, -38.5, 0.0, 5);
  ground.castShadow = false; ground.position.y = -0.015;
  // setapak diagonal celah pagar sumur (-29,6, 1,3) -> gerbang (-34, 6,5)
  const pathLen = Math.hypot(4.4, 5.2);
  const path = box(g, pathLen, 0.05, 1.7, M.dirt, -31.8, 0.02, 3.9,
    Math.atan2(5.2, 4.4));
  path.castShadow = false;
  for (let i = 0; i < 7; i++) { // batu setapak sepanjang jalur
    const t = 0.08 + i * 0.14;
    box(g, 0.58, 0.05, 0.46, i % 2 ? M.stone : M.stoneDark,
      -29.6 - 4.4 * t, 0.05, 1.3 + 5.2 * t, Math.atan2(5.2, 4.4) + (R() - 0.5) * 0.15)
      .castShadow = false;
  }
  // jalur batu di dalam: gerbang -> pendopo -> clearing -> baris makam
  const innerPath = box(makam, 1.5, 0.05, 8.6, M.dirt, -34.9, 0.025, 10.4);
  innerPath.castShadow = false;
  const crossPath = box(makam, 9.6, 0.05, 1.4, M.dirt, -39.6, 0.025, 9.05);
  crossPath.castShadow = false;
  for (let i = 0; i < 9; i++)
    box(makam, 0.54, 0.05, 0.44, i % 2 ? M.stone : M.stoneDark,
      -34.9 + (i % 2 ? 0.22 : -0.22), 0.055, 7.4 + i * 0.85, (R() - 0.5) * 0.18)
      .castShadow = false;

  // ---- pagar bambu keliling pemakaman + gerbang berpapan ----
  function fenceRun(x0, z0, x1, z1, gap) { // gap: [t0,t1] fraksi bukaan
    const f = new THREE.Group(); f.name = 'pagar-pemakaman'; makam.add(f);
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.floor(len / 0.85);
    const inGap = t => gap && t > gap[0] && t < gap[1];
    for (let i = 0; i <= n; i++) {
      const t = i / n; if (inGap(t)) continue;
      const p = box(f, 0.09, 1.05, 0.09, R() < 0.3 ? M.bambooDark : M.bamboo,
        x0 + (x1 - x0) * t, 0.525, z0 + (z1 - z0) * t);
      p.rotation.z = (R() - 0.5) * 0.035; p.rotation.x = (R() - 0.5) * 0.035;
    }
    const cuts = gap ? [[0, gap[0]], [gap[1], 1]] : [[0, 1]];
    for (const y of [0.38, 0.86]) for (const [a, b] of cuts) {
      if ((b - a) * len < 0.2) continue;
      tube(f, [x0 + (x1 - x0) * a, y, z0 + (z1 - z0) * a],
        [x0 + (x1 - x0) * b, y, z0 + (z1 - z0) * b], 0.032, M.bamboo);
    }
    return f;
  }
  fenceRun(-45, 4, -34, 4);                    // selatan
  fenceRun(-45, 15, -34, 15);                  // utara
  fenceRun(-45, 4, -45, 15);                   // barat
  fenceRun(-34, 4, -34, 15, [0.123, 0.332]);    // timur, bukaan gerbang z 5,35-7,65

  // gerbang: dua tiang 2,3 m + balok + papan nama + daun pintu terbuka
  const gate = new THREE.Group(); gate.name = 'gerbang-pemakaman';
  gate.position.set(PEMAKAMAN.gateX, 0, PEMAKAMAN.gateZ); makam.add(gate);
  for (const dz of [-1.15, 1.15]) {
    box(gate, 0.16, 2.3, 0.16, M.woodDark, 0, 1.15, dz);
    box(gate, 0.4, 0.18, 0.4, M.stoneDark, 0, 0.09, dz);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.16, 4), mat(0x8a4a30));
    cap.position.set(0, 2.38, dz); cap.rotation.y = Math.PI / 4;
    cap.castShadow = true; gate.add(cap);
  }
  box(gate, 0.12, 0.14, 2.7, M.woodDark, 0, 2.24, 0); // balok atas
  const signTex = signTexture('PEMAKAMAN', 'DESA KEMANG', '#24483a', '#ffffff');
  const sign = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.58, 0.07),
    [M.woodDark, M.woodDark, M.woodDark, M.woodDark,
     new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.85,
       emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: night ? 0.34 : 0 }),
     M.woodDark]);
  sign.rotation.y = Math.PI / 2; // muka papan menghadap timur (arah datang)
  sign.position.set(0.02, 1.88, 0); sign.castShadow = true; gate.add(sign);
  box(gate, 0.2, 0.06, 2.46, M.woodDark, 0.02, 2.2, 0); // atap papan kecil
  // daun pintu bambu terbuka ke dalam (tidak menutup jalur)
  for (const s of [-1, 1]) {
    const door = new THREE.Group(); door.position.set(0, 0, s * 1.08);
    door.rotation.y = s * 1.15; gate.add(door);
    for (let i = 0; i < 5; i++)
      cyl(door, 0.028, 0.028, 1.05, M.bamboo, 0, 0.62, -s * (0.12 + i * 0.17), 7);
    tube(door, [0, 0.32, 0], [0, 0.32, -s * 0.82], 0.026, M.bambooDark);
    tube(door, [0, 0.92, 0], [0, 0.92, -s * 0.82], 0.026, M.bambooDark);
  }

  // ---- lampu praktis hangat (pola sumur.js) ----
  function hangLamp(parent, x, y, z, name, base) {
    const grp = new THREE.Group(); grp.name = name; grp.position.set(x, y, z);
    parent.add(grp);
    tube(grp, [0, 0, 0], [0, -0.2, 0], 0.011, mat(0x2a2a2e, 0.7));
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.16, 16, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x2e4a3a, roughness: 0.55,
        side: THREE.DoubleSide }));
    shade.position.y = -0.24; shade.castShadow = true; grp.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xffe2b0, emissive: 0xffb45e,
        emissiveIntensity: night ? 4.2 : 2.6 }));
    bulb.position.y = -0.33; grp.add(bulb);
    const light = new THREE.PointLight(0xffb45e, night ? base : base * 0.7, 11, 1.85);
    light.position.y = -0.38; grp.add(light);
    const anchor = new THREE.Group(); anchor.name = 'lampu-pemakaman-anchor';
    anchor.position.set(x, y - 0.33, z);
    if (parent !== g) anchor.position.add(parent.position);
    g.add(anchor);
    lamps.push({ g: anchor, light, bulb, base: night ? base : base * 0.7, swing: grp });
    return grp;
  }
  // lampu gerbang di tiang selatan, bohlam di timur jalur masuk
  tube(gate, [0, 2.05, -1.15], [0.55, 2.18, -1.15], 0.028, M.woodDark);
  hangLamp(gate, 0.55, 2.18, -1.15, 'lampu-gerbang', 4.8);

  // ---- makam: gundukan rumput + nisan bervariasi, baris utara ----
  const petalGeo = new THREE.CircleGeometry(0.034, 7);
  const petals = new THREE.InstancedMesh(petalGeo,
    new THREE.MeshStandardMaterial({ color: 0xd8cdb4, roughness: 0.95,
      side: THREE.DoubleSide, emissive: 0x35301f, emissiveIntensity: 0.25 }), 260);
  const dummy = new THREE.Object3D(); let pi = 0;
  const flowerMats = [mat(0xe8dcc0, 0.9), mat(0xd98a9a, 0.9), mat(0xe0b34e, 0.9)];
  let graveCount = 0;
  function grave(x, z, opts = {}) {
    graveCount++;
    const gr = new THREE.Group(); gr.name = 'makam';
    gr.position.set(x, 0, z); gr.rotation.y = (R() - 0.5) * 0.07; makam.add(gr);
    // gundukan 0,75 x 1,85 m, tinggi ±0,26
    sphere(gr, 0.5, R() < 0.5 ? M.mound : M.mound2, 0, -0.02, 0, 0.78, 0.55, 1.9);
    // batu tepi gundukan
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2;
      const st = sphere(gr, 0.07, R() < 0.4 ? M.moss : M.stoneDark,
        Math.sin(a) * 0.44, 0.04, Math.cos(a) * 1.0, 1, 0.6, 1);
      st.rotation.y = R() * 3;
    }
    // nisan kepala (utara) batu/kayu bervariasi + nisan kaki kecil
    const h = 0.55 + R() * 0.2, wooden = R() < 0.45;
    const headMat = wooden ? M.woodDark : (R() < 0.4 ? M.moss : M.stone);
    const head = box(gr, 0.34, h, 0.09, headMat, 0, h / 2 + 0.1, 0.88);
    head.rotation.x = (R() - 0.5) * 0.06;
    const headTop = cyl(gr, 0.17, 0.17, 0.09, headMat, 0, h + 0.1, 0.88, 14);
    headTop.rotation.x = Math.PI / 2; headTop.scale.y = 1;
    box(gr, 0.26, 0.34, 0.08, headMat, 0, 0.24, -0.9);
    if (opts.fence) { // pagar kecil keliling makam tertentu
      for (const [fx, fz] of [[-0.55, -1.1], [0.55, -1.1], [-0.55, 1.1], [0.55, 1.1]])
        box(gr, 0.06, 0.5, 0.06, M.bambooDark, fx, 0.25, fz);
      tube(gr, [-0.55, 0.44, -1.1], [0.55, 0.44, -1.1], 0.022, M.bamboo);
      tube(gr, [-0.55, 0.44, 1.1], [0.55, 0.44, 1.1], 0.022, M.bamboo);
      tube(gr, [-0.55, 0.44, -1.1], [-0.55, 0.44, 1.1], 0.022, M.bamboo);
      tube(gr, [0.55, 0.44, -1.1], [0.55, 0.44, 1.1], 0.022, M.bamboo);
    }
    if (opts.flowers) { // tabur bunga di atas gundukan
      for (let i = 0; i < 9; i++)
        sphere(gr, 0.026 + R() * 0.014, flowerMats[i % 3],
          (R() - 0.5) * 0.42, 0.21 + R() * 0.03, (R() - 0.5) * 1.15, 1, 0.55, 1);
    }
    if (opts.lantern) { // lentera kecil di sisi nisan, glow hangat
      const lg = new THREE.Group(); lg.position.set(0.42, 0, 0.72); gr.add(lg);
      box(lg, 0.2, 0.05, 0.2, M.stoneDark, 0, 0.025, 0);
      for (const [lx, lz] of [[-0.08, -0.08], [0.08, -0.08], [-0.08, 0.08], [0.08, 0.08]])
        box(lg, 0.03, 0.3, 0.03, M.woodDark, lx, 0.2, lz);
      const coreMat = new THREE.MeshStandardMaterial({ color: 0xffd9a0,
        emissive: 0xffa64e, emissiveIntensity: night ? 2.6 : 1.2 });
      lanternMats.push(coreMat);
      const core = box(lg, 0.11, 0.16, 0.11, coreMat, 0, 0.2, 0);
      core.castShadow = false;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.13, 4), M.woodDark);
      cap.position.y = 0.42; cap.rotation.y = Math.PI / 4; cap.castShadow = true;
      lg.add(cap);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: fogTexGlow,
        color: 0xffb45e, transparent: true, opacity: night ? 0.5 : 0.25,
        blending: THREE.AdditiveBlending, depthWrite: false }));
      glow.scale.setScalar(0.85); glow.position.y = 0.2; lg.add(glow);
    }
    // kelopak kamboja jatuh di sekitar makam
    for (let i = 0; i < 12 && pi < 260; i++) {
      dummy.position.set(x + (R() - 0.5) * 1.7, 0.035, z + (R() - 0.5) * 2.6);
      dummy.rotation.set(-Math.PI / 2 + (R() - 0.5) * 0.5, 0, R() * 3);
      const s = 0.7 + R() * 0.8; dummy.scale.set(s, s, s);
      dummy.updateMatrix(); petals.setMatrixAt(pi++, dummy.matrix);
    }
    return gr;
  }
  const graveCols = [-43.4, -41.5, -39.6, -37.7, -35.9];
  const graveRows = [10.6, 12.15, 13.7];
  let gi = 0;
  for (const rz of graveRows) for (const cx of graveCols) {
    gi++;
    if (gi === 7 || gi === 13) continue; // celah tidak rapi (denah)
    grave(cx + (R() - 0.5) * 0.24, rz + (R() - 0.5) * 0.2, {
      fence: gi % 5 === 2, flowers: gi % 3 !== 1,
      lantern: [3, 9, 11, 15].includes(gi) });
  }
  // dua makam tua barat dekat beringin
  grave(-43.6, 8.2, { flowers: true, lantern: true });
  grave(-41.7, 8.35, { fence: true });
  petals.count = pi; petals.name = 'kelopak-kamboja'; makam.add(petals);

  // ---- kamboja: batang bengkok + tajuk jarang + bunga putih-kuning ----
  function kamboja(x, z, s = 1) {
    const t = new THREE.Group(); t.name = 'kamboja';
    t.position.set(x, 0, z); makam.add(t);
    const bark = new THREE.MeshStandardMaterial({ map: barkTexture(97),
      color: 0xb8a888, roughness: 0.95 });
    tube(t, [0, 0, 0], [0.18 * s, 1.5 * s, 0.1 * s], 0.14 * s, bark);
    const tips = [];
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2 + R() * 0.5;
      const tip = [0.18 * s + Math.cos(a) * (0.9 + R() * 0.5) * s,
        (2.3 + R() * 0.6) * s, 0.1 * s + Math.sin(a) * (0.9 + R() * 0.5) * s];
      tube(t, [0.18 * s, 1.45 * s, 0.1 * s], tip, 0.07 * s, bark);
      tips.push(tip);
    }
    for (const tip of tips) {
      sphere(t, 0.62 * s, mat(0x44583a, 0.97), tip[0], tip[1] + 0.22 * s, tip[2],
        1.25, 0.62, 1.25);
      for (let i = 0; i < 7; i++) // bunga kamboja di ujung ranting
        sphere(t, 0.045 * s, i % 3 ? flowerMats[0] : flowerMats[2],
          tip[0] + (R() - 0.5) * 1.1 * s, tip[1] + 0.42 * s + R() * 0.18,
          tip[2] + (R() - 0.5) * 1.1 * s);
    }
    swayers.push(t);
    return t;
  }
  kamboja(-35.6, 12.4, 1.05);
  kamboja(-40.6, 14.3, 0.95);
  kamboja(-44.1, 10.9, 1.0);
  kamboja(-35.3, 13.9, 0.85); // sudut timur laut, jalur close bersih

  // ---- beringin tua sudut barat laut + akar gantung ----
  const banyan = broadleafTree(271, 8.2);
  banyan.position.set(-43.2, -0.05, 14.0); banyan.scale.setScalar(1.12);
  banyan.name = 'beringin-pemakaman'; makam.add(banyan);
  swayers.push(banyan);
  for (let i = 0; i < 7; i++) {
    const a = R() * Math.PI * 2, r = 1.1 + R() * 1.3;
    const vx = -43.2 + Math.cos(a) * r, vz = 14.0 + Math.sin(a) * r * 0.8;
    tube(makam, [vx, 3.6 + R() * 1.2, vz], [vx + (R() - 0.5) * 0.3, 0.5 + R() * 0.9, vz],
      0.022, mat(0x6e5a42, 0.97));
  }
  const vine = hangingVine(83, 1.6);
  vine.position.set(-42.1, 3.4, 13.2); makam.add(vine);

  // ---- pendopo kumpul: platform 6,4 x 4,0, atap genteng, bangku ----
  pendopo.position.set(PEMAKAMAN.pendopoX, 0, PEMAKAMAN.pendopoZ);
  box(pendopo, 6.6, 0.3, 4.2, M.stoneDark, 0, 0.15, 0);          // plinth batu
  box(pendopo, 6.4, 0.09, 4.0, M.plank, 0, 0.285, 0);            // lantai papan y 0,33
  for (let i = 0; i < 3; i++) // anak tangga timur
    box(pendopo, 0.34, 0.11, 1.5, M.stone, 3.45 + i * 0.3, 0.26 - i * 0.1, 0);
  for (const px of [-2.9, 0, 2.9]) for (const pz of [-1.7, 1.7]) {
    box(pendopo, 0.15, 2.1, 0.15, M.woodDark, px, 0.32 + 1.05, pz);
    box(pendopo, 0.36, 0.14, 0.36, M.stoneDark, px, 0.39, pz);
  }
  box(pendopo, 6.5, 0.13, 0.13, M.woodDark, 0, 2.42, -1.7);      // balok eave
  box(pendopo, 6.5, 0.13, 0.13, M.woodDark, 0, 2.42, 1.7);
  box(pendopo, 6.7, 0.1, 0.26, M.woodDark, 0, 3.42, 0);          // bubungan
  for (const s of [-1, 1]) { // atap genteng, eave y 2,42 (ruang kepala 2,1)
    const slab = box(pendopo, 7.1, 0.07, 2.75, M.tile, 0, 2.92, s * 1.18, 0, 0, s * 0.42);
    slab.castShadow = true;
    box(pendopo, 7.1, 0.17, 0.06, M.woodDark, 0, 2.4, s * 2.42); // lisplang
  }
  for (const s of [-1, 1]) { // gable ujung papan
    const shape = new THREE.Shape();
    shape.moveTo(-1.95, 0); shape.lineTo(1.95, 0); shape.lineTo(0, 0.98);
    shape.closePath();
    const gab = new THREE.Mesh(new THREE.ExtrudeGeometry(shape,
      { depth: 0.1, bevelEnabled: false }), M.plank);
    gab.rotation.y = Math.PI / 2;
    gab.position.set(s * 3.12, 2.44, 0);
    gab.castShadow = gab.receiveShadow = true; pendopo.add(gab);
  }
  // bangku keliling utara/barat (dudukan 0,42 di atas lantai)
  box(pendopo, 5.6, 0.08, 0.38, M.plank, 0, 0.74, 1.62);
  box(pendopo, 0.38, 0.08, 3.2, M.plank, -2.95, 0.74, 0);
  for (const bx of [-2.6, 0, 2.6]) box(pendopo, 0.1, 0.4, 0.34, M.woodDark, bx, 0.52, 1.62);
  for (const bz of [-1.4, 0, 1.4]) box(pendopo, 0.34, 0.4, 0.1, M.woodDark, -2.95, 0.52, bz);
  tube(pendopo, [0, 3.3, 0], [0, 2.62, 0], 0.03, M.woodDark);
  hangLamp(pendopo, 0, 2.62, 0, 'lampu-pendopo', 6.0);
  // gentong + gayung + sapu di samping pendopo (menyiram makam)
  cyl(prop, 0.32, 0.26, 0.68, mat(0x8a5a3c, 0.85), -33.9, 0.34, 4.6, 16);
  cyl(prop, 0.26, 0.26, 0.05, mat(0x6e452c, 0.85), -33.9, 0.7, 4.6, 16);
  cyl(prop, 0.09, 0.07, 0.11, mat(0x3a6ea8, 0.6), -33.9, 0.78, 4.6, 14);
  tube(prop, [-33.82, 0.84, 4.6], [-33.58, 0.92, 4.6], 0.016, mat(0x3a6ea8, 0.6));
  tube(prop, [-34.35, 0.02, 8.35], [-34.2, 1.3, 8.2], 0.02, M.bambooDark);
  const broomHead = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 10),
    mat(0xb39a5e, 0.98));
  broomHead.position.set(-34.37, 0.2, 8.37); broomHead.rotation.z = 0.12;
  broomHead.castShadow = true; prop.add(broomHead);
  cyl(prop, 0.19, 0.14, 0.32, M.metal, -34.5, 0.16, 5.1, 16); // ember seng

  // ---- kebun selatan: pisang, singkong, pepaya, cabai ----
  const bananaLeafTex = bananaLeafTexture(103);
  const bananaMats = [0xffffff, 0xdce8c8, 0xbdd2a4].map(c =>
    new THREE.MeshStandardMaterial({ map: bananaLeafTex, color: c, roughness: 0.92,
      side: THREE.DoubleSide, alphaTest: 0.42 }));
  function banana(x, z, s = 1) {
    const t = new THREE.Group(); t.name = 'pisang-kebun';
    t.position.set(x, 0, z); kebun.add(t);
    for (let k = 0; k < 3; k++) {
      const ox = (R() - 0.5) * 0.55, oz = (R() - 0.5) * 0.55, h = (2.1 + R() * 0.8) * s;
      const trunk = cyl(t, 0.075 * s, 0.125 * s, h, mat(0x5d6e42, 0.95), ox, h / 2, oz, 9);
      trunk.rotation.z = (R() - 0.5) * 0.14;
      for (let i = 0; i < 8; i++) {
        const len = (1.75 + R() * 0.5) * s;
        const geo = new THREE.PlaneGeometry(0.66 * s, len, 1, 8);
        geo.translate(0, len / 2, 0);
        const pos = geo.attributes.position;
        for (let v = 0; v < pos.count; v++) {
          const tt = pos.getY(v) / len;
          pos.setZ(v, -tt * tt * 0.85 * s - Math.abs(pos.getX(v)) * 0.35);
        }
        geo.computeVertexNormals();
        const holder = new THREE.Group();
        holder.position.set(ox, h, oz); holder.rotation.order = 'YXZ';
        holder.rotation.y = i / 8 * Math.PI * 2 + R() * 0.6;
        holder.rotation.x = 0.5 + (i % 3) * 0.26 + R() * 0.2;
        const leaf = new THREE.Mesh(geo, bananaMats[i % 3]);
        leaf.rotation.z = (R() - 0.5) * 0.3; leaf.castShadow = true;
        holder.add(leaf); t.add(holder);
      }
      if (k === 0) for (let i = 0; i < 8; i++) {
        const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.028 * s, 0.11 * s, 3, 7),
          mat(0x9ab84e, 0.8));
        const a = R() * Math.PI * 2;
        b.position.set(ox + Math.cos(a) * 0.09 * s, h - 0.34 * s - (i % 3) * 0.09 * s,
          oz + Math.sin(a) * 0.09 * s);
        b.rotation.set(Math.sin(a) * 0.6, 0, Math.cos(a) * 0.6);
        b.castShadow = true; t.add(b);
      }
    }
    swayers.push(t);
    return t;
  }
  banana(-43.6, 0.6, 1.05); banana(-40.8, -2.8, 0.95); banana(-34.8, -3.4, 1.0);
  banana(-44.2, -3.6, 0.9);
  // bedengan singkong: guludan tanah + batang + daun menjari sederhana
  for (let row = 0; row < 3; row++) {
    const rz = -0.6 - row * 1.35;
    box(kebun, 6.4, 0.22, 0.7, M.soil, -39.4, 0.11, rz).castShadow = false;
    for (let i = 0; i < 8; i++) {
      const cx = -42.2 + i * 0.8 + (R() - 0.5) * 0.15, ch = 1.15 + R() * 0.45;
      tube(kebun, [cx, 0.18, rz], [cx + (R() - 0.5) * 0.2, ch, rz + (R() - 0.5) * 0.15],
        0.024, mat(0x8a7a5a, 0.95));
      for (let j = 0; j < 5; j++) {
        const a = j / 5 * Math.PI * 2 + R();
        sphere(kebun, 0.21, mat(j % 2 ? 0x4c6638 : 0x59744a, 0.97),
          cx + Math.cos(a) * 0.2, ch + 0.08 + R() * 0.14, rz + Math.sin(a) * 0.2,
          1.2, 0.55, 1.2);
      }
    }
  }
  // pepaya + cabai + kompos + bakul panen
  const papayaLeafTex = papayaLeafTexture(107);
  function papaya(x, z, s = 1) {
    const t = new THREE.Group(); t.name = 'pepaya-kebun';
    t.position.set(x, 0, z); kebun.add(t);
    const h = 2.9 * s;
    cyl(t, 0.055 * s, 0.09 * s, h, new THREE.MeshStandardMaterial({
      map: barkTexture(97), color: 0xcbb894, roughness: 0.95 }), 0, h / 2, 0, 9);
    for (let i = 0; i < 9; i++) {
      const size = 1.0 * s;
      const geo = new THREE.PlaneGeometry(size, size, 1, 4);
      geo.translate(0, size * 0.42, 0);
      const pos = geo.attributes.position;
      for (let v = 0; v < pos.count; v++) {
        const tt = Math.max(0, pos.getY(v)) / size;
        pos.setZ(v, -tt * tt * 0.3 * s);
      }
      geo.computeVertexNormals();
      const holder = new THREE.Group();
      holder.position.set(0, h + 0.05, 0); holder.rotation.order = 'YXZ';
      holder.rotation.y = i / 9 * Math.PI * 2 + R() * 0.3;
      holder.rotation.x = 0.9 + R() * 0.25;
      const leaf = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
        map: papayaLeafTex, roughness: 0.92, side: THREE.DoubleSide, alphaTest: 0.42 }));
      leaf.castShadow = true; holder.add(leaf); t.add(holder);
    }
    for (let i = 0; i < 6; i++) {
      const a = R() * Math.PI * 2;
      const fruit = sphere(t, 0.075 * s, mat(i % 2 ? 0x7a9a3a : 0xc9853a, 0.8),
        Math.cos(a) * 0.13 * s, h - 0.3 - R() * 0.3, Math.sin(a) * 0.13 * s, 1, 1.45, 1);
      fruit.castShadow = true;
    }
    swayers.push(t);
  }
  papaya(-35.2, -1.8, 1.0); papaya(-42.6, 2.2, 0.92);
  for (let i = 0; i < 7; i++) { // semak cabai berbuah merah
    const cx = -37.4 + i * 0.72, cz = 2.45 + (R() - 0.5) * 0.3;
    sphere(kebun, 0.34, mat(0x405c34, 0.97), cx, 0.42, cz, 1.15, 0.95, 1.15);
    for (let j = 0; j < 6; j++)
      sphere(kebun, 0.028, mat(0xb83a2e, 0.7),
        cx + (R() - 0.5) * 0.55, 0.34 + R() * 0.34, cz + (R() - 0.5) * 0.55, 0.7, 1.7, 0.7);
  }
  sphere(kebun, 0.55, M.soil, -34.9, 0.05, -3.9, 1.5, 0.55, 1.2); // kompos
  cyl(kebun, 0.3, 0.22, 0.34, M.bambooDark, -35.7, 0.17, 0.4, 14); // bakul panen
  sphere(kebun, 0.2, mat(0x59744a, 0.95), -35.7, 0.38, 0.4, 1.2, 0.6, 1.2);

  // ---- semak, rumput, pohon jauh barat/barat laut (latar kabut) ----
  for (const [x, z, s] of [[-34.6, 14.4, 1.0], [-44.4, 5.2, 1.05], [-33.2, 9.6, 0.9],
      [-32.6, 0.2, 0.95], [-44.5, -1.2, 1.0], [-35.0, -4.6, 0.9]]) {
    const sh = shrub(900 + x * 3, s); sh.position.set(x, 0, z); g.add(sh);
  }
  for (let i = 0; i < 9; i++) {
    const t = farTree(1700 + i * 23, 6.2 + R() * 2.2);
    t.position.set(-47.5 - R() * 3, 0, -5 + i * 2.6 + (R() - 0.5) * 1.6);
    t.rotation.y = R() * Math.PI * 2; g.add(t);
  }
  const tuftGeo = new THREE.ConeGeometry(0.065, 0.2, 6); tuftGeo.translate(0, 0.1, 0);
  const tufts = new THREE.InstancedMesh(tuftGeo,
    new THREE.MeshStandardMaterial({ color: 0x4a6038, roughness: 0.97,
      emissive: 0x16220e, emissiveIntensity: 0.35 }), 240);
  let ti = 0;
  while (ti < 240) {
    const x = -45 + R() * 13.5, z = -5 + R() * 20.5;
    if (x > -34.6 && z > 3.6) continue;                       // jalur masuk bersih
    if (Math.abs(x - PEMAKAMAN.pendopoX) < 3.6 && Math.abs(z - PEMAKAMAN.pendopoZ) < 2.5) continue;
    if (Math.abs(z - 9.05) < 0.85 && x < -34) continue;       // jalur tengah bersih
    dummy.position.set(x, 0.02, z);
    dummy.rotation.set((R() - 0.5) * 0.25, R() * 3, (R() - 0.5) * 0.25);
    const s = 0.7 + R() * 1.1; dummy.scale.set(s, s * (0.45 + R() * 0.4), s);
    dummy.updateMatrix(); tufts.setMatrixAt(ti++, dummy.matrix);
  }
  tufts.name = 'rumput-pemakaman'; g.add(tufts);

  // ---- bank kabut barat/utara (di belakang tokoh dari kamera timur) ----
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
  for (const [x, y, z, sx, sy, o] of [[-45.5, 1.9, 10, 11, 4.2, 0.14],
      [-40, 2.3, 16.2, 15, 5, 0.15], [-44.8, 1.5, 1.5, 9, 3.4, 0.1],
      [-38, 1.3, 13.8, 10, 3, 0.08]]) {
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: fogTex,
      color: 0x7e97bd, transparent: true, opacity: night ? o : o * 0.6,
      depthWrite: false, fog: false }));
    spr.position.set(x, y, z); spr.scale.set(sx, sy, 1);
    spr.userData = { x0: x, z0: z, o0: spr.material.opacity };
    g.add(spr); fogBanks.push(spr);
  }

  // Semua gerak fungsi nomor frame: lampu berayun mikro, lentera
  // makam berkedip lembut, pohon napas, kabut drift.
  function update(t) {
    lamps.forEach((l, i) => {
      l.swing.rotation.x = 0.028 * Math.sin(t * 1.25 + i * 2.2);
      l.swing.rotation.z = 0.02 * Math.sin(t * 1.05 + i * 1.4);
    });
    lanternMats.forEach((m, i) => {
      m.emissiveIntensity = (night ? 2.6 : 1.2) *
        (0.82 + 0.18 * Math.sin(t * 5.1 + i * 2.7) * Math.sin(t * 1.3 + i));
    });
    swayers.forEach((s, i) => { s.rotation.z = 0.007 * Math.sin(t * 0.7 + i * 1.3); });
    fogBanks.forEach((spr, i) => {
      spr.position.x = spr.userData.x0 + Math.sin(t * 0.11 + i * 1.7) * 0.55;
      spr.position.z = spr.userData.z0 + Math.sin(t * 0.09 + i * 2.3) * 0.4;
      spr.material.opacity = spr.userData.o0 * (0.85 + 0.15 * Math.sin(t * 0.23 + i * 2.1));
    });
  }
  update(0);
  return { group: g, lamps, update, graveCount };
}
