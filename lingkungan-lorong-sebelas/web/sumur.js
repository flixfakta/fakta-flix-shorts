// Gang barat + sumur tua Desa Kemang (tahap 4 set v5, 17 Des 2026,
// still saja). Denah terkunci: sumur tua di ujung gang barat, sudut
// paling sunyi kampung; bibir batu berlumut, kerekan kayu + tali +
// ember seng, pohon besar menaungi, pagar bambu sebagian roboh, tanah
// becek. Rumah Bu Painem di gang barat dekat sumur = penanda gang;
// dua rumah warga tanpa nama di sisi selatan gang (biru muda atap abu
// dekat sumur, krem atap cokelat lebih ke timur); kebun/pemakaman
// barat laut di belakang sumur (tahap berikutnya, di sini hanya
// setapak menerus + celah pagar disiapkan). Scene: sumbu gang z -1,5
// (seberang warung), mulut gang di antara rumah barat terkunci
// (celah 1,6 m, gang menyempit sesuai denah) lalu melebar 3,4 m ke
// barat; plaza sumur x -29,5..-22,5, pusat sumur (-25,8, -1,5).
// Aturan bos: proporsional skala manusia (tokoh 1,75 m; bibir sumur
// 0,9 m, pintu 2,1 m) + kapasitas 12 tokoh di plaza sumur (bukti
// still sumur-capacity) + nol tembus. Ember/tali, lampu, pohon,
// kabut: fungsi nomor frame deterministik (update(t) dari main.js).
import * as THREE from 'three';
import { plankTexture, bambooTexture, concreteTexture, roadTexture,
  yardTexture, plasterTexture, tileTexture, signTexture, curtainTexture,
  brickTexture, pavingTexture }
  from './textures.js';
import { broadleafTree, shrub, farTree, hangingVine, pottedPlant }
  from './vegetation.js';

const plankTex = plankTexture('#8a6844', '#6e5133', 7);
const plankTex2 = plankTexture('#7d5c3a', '#5f452a', 19);
const bambooTex = bambooTexture(47);
const concreteTex = concreteTexture(41);
const plasterTex = plasterTexture(43);
const tileTex = tileTexture(11);
const roofTex = tileTex.clone(); roofTex.repeat.set(3.0, 2.0); roofTex.needsUpdate = true;
const dirtTex = roadTexture(23).clone();
dirtTex.wrapS = dirtTex.wrapT = THREE.RepeatWrapping;
dirtTex.repeat.set(7, 1.2); dirtTex.needsUpdate = true;
const plazaTex = yardTexture(31).clone();
plazaTex.wrapS = plazaTex.wrapT = THREE.RepeatWrapping;
plazaTex.repeat.set(2.4, 2.4); plazaTex.needsUpdate = true;
// Adaptasi lingkungan Lorong Sebelas: bata merah + paving basah.
const brickTex = brickTexture(131).clone();
brickTex.wrapS = brickTex.wrapT = THREE.RepeatWrapping;
brickTex.repeat.set(2.2, 1.15); brickTex.needsUpdate = true;
const brickBump = brickTexture(131).userData.bump.clone();
brickBump.wrapS = brickBump.wrapT = THREE.RepeatWrapping;
brickBump.repeat.set(2.2, 1.15); brickBump.needsUpdate = true;
const pavingTex = pavingTexture(137).clone();
pavingTex.wrapS = pavingTex.wrapT = THREE.RepeatWrapping;
pavingTex.repeat.set(14, 2.2); pavingTex.needsUpdate = true;
const pavingBump = pavingTexture(137).userData.bump.clone();
pavingBump.wrapS = pavingBump.wrapT = THREE.RepeatWrapping;
pavingBump.repeat.set(14, 2.2); pavingBump.needsUpdate = true;
const pavingPlazaTex = pavingTexture(137).clone();
pavingPlazaTex.wrapS = pavingPlazaTex.wrapT = THREE.RepeatWrapping;
pavingPlazaTex.repeat.set(4.6, 4.8); pavingPlazaTex.needsUpdate = true;
const pavingPlazaBump = pavingTexture(137).userData.bump.clone();
pavingPlazaBump.wrapS = pavingPlazaBump.wrapT = THREE.RepeatWrapping;
pavingPlazaBump.repeat.set(4.6, 4.8); pavingPlazaBump.needsUpdate = true;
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
  moss: bumped(concreteTex, { color: 0x6d7a52, bumpScale: 0.8, roughness: 0.98 }),
  dirt: new THREE.MeshStandardMaterial({ map: pavingTex, bumpMap: pavingBump, bumpScale: 0.35, color: 0x77868c, roughness: 0.38, metalness: 0.12 }),
  plaza: new THREE.MeshStandardMaterial({ map: pavingPlazaTex, bumpMap: pavingPlazaBump, bumpScale: 0.35, color: 0x74848a, roughness: 0.4, metalness: 0.12 }),
  wet: new THREE.MeshStandardMaterial({ color: 0x39444a, roughness: 0.22, metalness: 0.15 }),
  tile: new THREE.MeshStandardMaterial({ map: roofTex, bumpMap: tileTex.userData.bump,
    bumpScale: 1.0, roughness: 0.94, side: THREE.DoubleSide }),
  metal: new THREE.MeshStandardMaterial({ color: 0xa8b0b4, roughness: 0.4, metalness: 0.6 }),
  zinc: new THREE.MeshStandardMaterial({ color: 0x9aa4a8, roughness: 0.45, metalness: 0.55,
    side: THREE.DoubleSide }),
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

export const WELL = { x: -25.8, z: -1.5 };

export function buildSumur(night) {
  const g = new THREE.Group(); g.name = 'gang-barat-sumur';
  const gang = new THREE.Group(); gang.name = 'gang-barat';
  const sumur = new THREE.Group(); sumur.name = 'sumur-tua';
  const rumah = new THREE.Group(); rumah.name = 'rumah-gang-barat';
  const prop = new THREE.Group(); prop.name = 'sumur-prop';
  g.add(gang, sumur, rumah, prop);
  const R = rng(20261218);
  const lamps = [];

  // ---- gang barat: tanah becek, mulut sempit lalu melebar ----
  // Jalur tanah dari jalan utama (x -2,2) ke plaza (x -23,5), lebar
  // visual 3,4 m; di antara rumah barat terkunci koridor bersih 1,6 m
  // (z -2,3..-0,7), di barat x -10,2 koridor bersih 3,4 m
  // (z -3,2..0,2) diapit pagar bambu + gerbang rumah gang.
  const path = box(gang, 21.6, 0.05, 3.4, M.dirt, -12.9, 0.012, -1.5);
  path.castShadow = false;
  // slab batu menyeberangi selokan tepi jalan di mulut gang
  box(gang, 1.0, 0.07, 2.0, M.stone, -2.98, 0.035, -1.5).castShadow = false;
  // batu setapak di tengah gang (jejak kaki ke sumur)
  // (batu setapak lama dihapus: jalan sekarang paving basah menerus)
  // edging batu tepi gang (luar koridor, putus di gerbang)
  const edgeGeo = new THREE.DodecahedronGeometry(0.09, 0);
  const edges = new THREE.InstancedMesh(edgeGeo, mat(0x8a8074, 0.95), 150);
  const dummy = new THREE.Object3D(); let ei = 0;
  for (let x = -22.8; x < -3.6 && ei < 148; x += 0.62) {
    for (const z of [-3.32, 0.32]) {
      if (x > -10.6) continue; // mulut gang: dinding rumah jadi tepi
      if (Math.abs(x + 20.6) < 1.0 || Math.abs(x + 19.6) < 1.0 ||
          Math.abs(x + 13.6) < 1.0) continue; // gerbang bersih
      dummy.position.set(x + (R() - 0.5) * 0.14, 0.035, z + (R() - 0.5) * 0.1);
      dummy.rotation.set(R() * 3, R() * 3, R() * 3);
      const s = 0.6 + R() * 0.9; dummy.scale.set(s, s * 0.55, s);
      dummy.updateMatrix(); edges.setMatrixAt(ei++, dummy.matrix);
    }
  }
  edges.count = ei; edges.castShadow = edges.receiveShadow = true;
  edges.name = 'batu-tepi-gang'; gang.add(edges);

  // pagar bambu sejajar gang + gerbang (tiang + rel, putus di gerbang)
  function alleyFence(z, x0, x1, gates) {
    const f = new THREE.Group(); f.name = 'pagar-gang'; gang.add(f);
    const inGate = x => gates.some(gt => Math.abs(x - gt) < 0.95);
    for (let x = x0; x <= x1; x += 0.85) {
      if (inGate(x)) continue;
      const p = box(f, 0.09, 0.95, 0.09, M.bamboo, x, 0.475, z);
      p.rotation.z = (R() - 0.5) * 0.03;
    }
    const cuts = [x0, ...gates.flatMap(gt => [gt - 0.95, gt + 0.95]), x1];
    for (const y of [0.35, 0.8])
      for (let i = 0; i < cuts.length; i += 2) {
        const a = cuts[i], b = cuts[i + 1];
        if (b - a < 0.2) continue;
        box(f, b - a, 0.09, 0.05, M.bamboo, (a + b) / 2, y, z);
      }
    for (const gt of gates) for (const dx of [-1.0, 1.0]) {
      box(f, 0.13, 1.18, 0.13, M.woodDark, gt + dx, 0.59, z);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.12, 4), mat(0x8a4a30));
      cap.position.set(gt + dx, 1.24, z); cap.rotation.y = Math.PI / 4; f.add(cap);
    }
    return f;
  }
  alleyFence(0.2, -23.2, -10.6, [-20.6]);          // utara: gerbang Bu Painem
  alleyFence(-3.2, -22.8, -10.6, [-19.6, -13.6]);  // selatan: dua rumah warga

  // ---- plaza sumur: apron tanah basah + setapak ke barat laut ----
  const plaza = box(gang, 7.4, 0.05, 7.6, M.plaza, -26.0, 0.014, -1.5);
  plaza.castShadow = false;
  const apron = cyl(gang, 1.85, 1.95, 0.07, M.wet, WELL.x, 0.035, WELL.z, 28);
  apron.castShadow = false;
  // genangan di apron timur sumur + streak pantulan lampu sumur
  const pud = new THREE.Mesh(new THREE.CircleGeometry(0.62, 22),
    new THREE.MeshBasicMaterial({ color: 0x1a2a3e, transparent: true, opacity: 0.94 }));
  pud.rotation.x = -Math.PI / 2; pud.position.set(-23.9, 0.055, -2.6);
  pud.scale.set(1.25, 0.8, 1); pud.receiveShadow = true; gang.add(pud);
  const streak = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 1.1),
    new THREE.MeshBasicMaterial({ color: 0xffb45e, transparent: true, opacity: 0.10,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  streak.rotation.x = -Math.PI / 2; streak.rotation.z = 0.5;
  streak.position.set(-24.15, 0.062, -2.45); gang.add(streak);
  // setapak menerus ke barat laut (kebun/pemakaman tahap berikut)
  const nwPath = box(gang, 6.4, 0.045, 1.7, M.dirt, -31.2, 0.012, 2.6, -0.62);
  nwPath.castShadow = false;
  // pagar bambu sebagian roboh di tepi barat plaza (denah), celah di
  // setapak barat laut tetap bersih
  for (let i = 0; i < 9; i++) {
    const z = -4.9 + i * 0.85;
    if (z > 0.6) continue; // celah setapak
    const fallen = i === 3 || i === 6;
    const p = box(gang, 0.09, 0.95, 0.09, M.bambooDark, -29.6, fallen ? 0.3 : 0.475, z);
    if (fallen) p.rotation.x = 0.85 + R() * 0.3;
    else p.rotation.x = (R() - 0.5) * 0.06;
  }
  tube(gang, [-29.6, 0.8, -4.9], [-29.6, 0.55, -2.2], 0.03, M.bambooDark);
  tube(gang, [-29.6, 0.38, -4.9], [-29.6, 0.3, -2.2], 0.03, M.bambooDark);

  // ---- sumur tua: bibir batu berlumut 0,9 m, diameter luar 1,9 m ----
  const wellGrp = new THREE.Group(); wellGrp.name = 'bibir-sumur';
  wellGrp.position.set(WELL.x, 0, WELL.z); sumur.add(wellGrp);
  // balok batu keliling 3 lapis, selang-seling, sebagian berlumut
  for (let course = 0; course < 3; course++) {
    const n = 14, y = 0.16 + course * 0.27;
    for (let i = 0; i < n; i++) {
      const a = (i + course * 0.5) / n * Math.PI * 2;
      const r = 0.83;
      const b = box(wellGrp, 0.42, 0.26, 0.26,
        R() < 0.42 ? M.moss : (R() < 0.5 ? M.stone : M.stoneDark),
        Math.cos(a) * r, y, Math.sin(a) * r, -a + Math.PI / 2);
      b.rotation.z = (R() - 0.5) * 0.02;
    }
  }
  // ring penutup bibir: segmen batu datar di y 0,9
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2;
    box(wellGrp, 0.5, 0.09, 0.34, R() < 0.35 ? M.moss : M.stone,
      Math.cos(a) * 0.82, 0.885, Math.sin(a) * 0.82, -a + Math.PI / 2);
  }
  // dinding dalam gelap turun ke air + kilau air jauh di dasar
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.66, 2.3, 24, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x2c2c26, roughness: 0.98,
      side: THREE.BackSide }));
  inner.position.y = -0.28; wellGrp.add(inner);
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x16283c, roughness: 0.18,
    metalness: 0.25, emissive: 0x2a4a6e, emissiveIntensity: night ? 0.5 : 0.15 });
  const water = new THREE.Mesh(new THREE.CircleGeometry(0.66, 24), waterMat);
  water.rotation.x = -Math.PI / 2; water.position.y = -1.38; wellGrp.add(water);
  const glint = new THREE.Mesh(new THREE.CircleGeometry(0.2, 18),
    new THREE.MeshBasicMaterial({ color: 0x9fc0e0, transparent: true, opacity: 0.35,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  glint.rotation.x = -Math.PI / 2; glint.position.set(0.14, -1.36, -0.1);
  wellGrp.add(glint);

  // rangka kayu: dua tiang + atap kecil genteng + kerekan
  const frame = new THREE.Group(); frame.name = 'rangka-kerekan';
  frame.position.set(WELL.x, 0, WELL.z); sumur.add(frame);
  for (const pz of [-0.98, 0.98]) {
    box(frame, 0.14, 2.62, 0.14, M.woodDark, 0, 1.31, pz);
    box(frame, 0.34, 0.16, 0.34, M.stoneDark, 0, 0.08, pz); // umpak batu
    tube(frame, [0, 1.7, pz], [0.62, 2.42, pz], 0.04, M.wood);   // sokongan
    tube(frame, [0, 1.7, pz], [-0.62, 2.42, pz], 0.04, M.wood);
  }
  box(frame, 0.12, 0.12, 2.3, M.woodDark, 0, 2.56, 0); // balok bubungan
  for (const s of [-1, 1]) { // bidang atap genteng, eave y 2,42
    const roof = box(frame, 1.62, 0.06, 2.6, M.tile, s * 0.72, 2.72, 0, 0, -s * 0.42);
    roof.castShadow = true;
    box(frame, 0.06, 0.16, 2.6, M.woodDark, s * 1.42, 2.42, 0); // lisplang
  }
  // kerekan: drum kayu sumbu z di y 1,98 + lilitan tali + engkol selatan
  const drum = new THREE.Group(); drum.name = 'kerekan';
  drum.position.set(0, 1.98, 0); frame.add(drum);
  const drumMesh = cyl(drum, 0.105, 0.105, 1.55, M.woodDark, 0, 0, 0, 14);
  drumMesh.rotation.x = Math.PI / 2;
  for (const fz of [-0.68, 0.68]) {
    const flange = cyl(drum, 0.19, 0.19, 0.05, M.woodDark, 0, 0, fz, 16);
    flange.rotation.x = Math.PI / 2;
  }
  for (let i = 0; i < 5; i++) {
    const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.02, 7, 20), M.rope);
    wrap.position.z = -0.09 + i * 0.045; wrap.castShadow = true; drum.add(wrap);
  }
  tube(frame, [0, 1.98, 0.98], [0, 1.98, 1.22], 0.035, M.woodDark); // as engkol
  tube(frame, [0, 1.98, 1.22], [0.34, 1.98, 1.22], 0.03, M.woodDark);
  tube(frame, [0.34, 1.98, 1.22], [0.34, 1.98, 1.46], 0.032, M.wood); // pegangan engkol
  // tali + ember seng tergantung di atas mulut sumur (pivot ayun di drum)
  const bucketPivot = new THREE.Group(); bucketPivot.name = 'ember-gantung';
  bucketPivot.position.set(0, 1.98, 0); frame.add(bucketPivot);
  tube(bucketPivot, [0, 0, 0], [0, -0.62, 0], 0.016, M.rope);
  const bucket = new THREE.Group(); bucket.position.y = -0.62; bucketPivot.add(bucket);
  tube(bucket, [-0.2, 0, 0], [0, 0.24, 0], 0.012, M.metal); // gagang ember
  tube(bucket, [0.2, 0, 0], [0, 0.24, 0], 0.012, M.metal);
  const pail = cyl(bucket, 0.21, 0.155, 0.34, M.zinc, 0, -0.17, 0, 18);
  pail.material = M.zinc;
  const pailWater = cyl(bucket, 0.185, 0.185, 0.025,
    new THREE.MeshStandardMaterial({ color: 0x22344a, roughness: 0.25 }),
    0, -0.05, 0, 18);
  pailWater.castShadow = false;
  const pailRim = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.016, 7, 22), M.metal);
  pailRim.rotation.x = Math.PI / 2; pailRim.position.y = 0.0; bucket.add(pailRim);

  // papan nama kecil di plaza timur (arah datang gang)
  const signGrp = new THREE.Group(); signGrp.name = 'papan-sumur';
  signGrp.position.set(-22.75, 0, -4.35); signGrp.rotation.y = 2.35;
  prop.add(signGrp);
  for (const sx of [-0.55, 0.55]) cyl(signGrp, 0.04, 0.05, 1.7, M.woodDark, sx, 0.85, 0, 8);
  const signTex = signTexture('SUMUR TUA', 'DESA KEMANG', '#2e6b46', '#ffffff');
  const sign = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.4, 0.06),
    [M.woodDark, M.woodDark, M.woodDark, M.woodDark,
     new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.85,
       emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: night ? 0.32 : 0 }),
     M.woodDark]);
  sign.position.y = 1.42; sign.castShadow = true; signGrp.add(sign);
  box(signGrp, 1.58, 0.06, 0.15, M.woodDark, 0, 1.66, 0);

  // ---- lampu praktis hangat: gantung di rangka sumur + tiang gang ----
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
    const light = new THREE.PointLight(0xffb45e, night ? base : base * 0.7, 14, 1.7);
    light.position.y = -0.38; grp.add(light);
    const anchor = new THREE.Group(); anchor.name = 'lampu-sumur-anchor';
    anchor.position.set(x, y - 0.33, z);
    if (parent !== g) { // anchor harus di koordinat dunia untuk halo main.js
      anchor.position.add(parent.position);
    }
    g.add(anchor);
    lamps.push({ g: anchor, light, bulb, base: night ? base : base * 0.7, swing: grp });
    return grp;
  }
  // lampu sumur: lengan dari tiang selatan rangka, bohlam di timur bibir
  tube(frame, [0, 2.3, -0.98], [0.85, 2.42, -0.98], 0.03, M.woodDark);
  hangLamp(frame, 0.85, 2.42, -0.98, 'lampu-sumur', 7.0);
  // lampu tiang gang tengah (utara koridor, luar jalur)
  const pole = new THREE.Group(); pole.name = 'tiang-lampu-gang';
  pole.position.set(-14.8, 0, 0.48); gang.add(pole);
  cyl(pole, 0.045, 0.06, 2.72, M.woodDark, 0, 1.36, 0, 9);
  tube(pole, [0, 2.62, 0], [0, 2.78, -0.62], 0.032, M.woodDark);
  hangLamp(pole, 0, 2.78, -0.62, 'lampu-gang', 6.2);

  // ---- rumah gang barat: proporsional, teras, jendela menyala ----
  function alleyHouse(cx, cz, face, w, d, wallColor, roofColor, opts = {}) {
    // face: +1 fasad menghadap selatan (+z), -1 menghadap utara (-z)
    const h = new THREE.Group(); h.name = opts.name || 'rumah-gang';
    h.position.set(cx, 0, cz); rumah.add(h);
    const wallMat = bumped(plasterTex, { color: wallColor, bumpScale: 0.45 });
    const brickMat = new THREE.MeshStandardMaterial({ map: brickTex,
      bumpMap: brickBump, bumpScale: 0.8, color: opts.brickTint || 0xd8b49c,
      roughness: 0.92 });
    box(h, w, 0.22, d, M.stoneDark, 0, 0.11, 0);              // plinth
    // dinding bawah bata merah bertekstur (1,35 m) + atas plester,
    // mengikuti rumah lorong referensi; denah/ukuran tidak berubah.
    box(h, w, 1.35, d, brickMat, 0, 0.22 + 0.675, 0);
    box(h, w, 1.55, d, wallMat, 0, 0.22 + 1.35 + 0.775, 0);
    box(h, w + 0.06, 0.09, d + 0.06, M.woodDark, 0, 1.60, 0); // lis pemisah bata/plester
    const fz = face * (d / 2);
    // atap pelana bubungan sumbu x, eave y 3,12, bubungan 4,35
    const roofMat = new THREE.MeshStandardMaterial({ map: roofTex,
      bumpMap: tileTex.userData.bump, bumpScale: 1.0, color: roofColor,
      roughness: 0.94, side: THREE.DoubleSide });
    for (const s of [-1, 1]) {
      const slab = box(h, w + 0.7, 0.07, d / 2 + 0.85, roofMat,
        0, 3.72, s * (d / 4 + 0.18), 0, 0, s * 0.46);
      slab.castShadow = true;
    }
    box(h, w + 0.75, 0.09, 0.24, M.woodDark, 0, 4.32, 0);    // bubungan
    for (const s of [-1, 1]) { // gable segitiga ujung
      const shape = new THREE.Shape();
      shape.moveTo(-d / 2, 0); shape.lineTo(d / 2, 0); shape.lineTo(0, 1.2);
      shape.closePath();
      const gab = new THREE.Mesh(new THREE.ExtrudeGeometry(shape,
        { depth: 0.12, bevelEnabled: false }), wallMat);
      gab.rotation.y = Math.PI / 2;
      gab.position.set(s * (w / 2 - 0.06), 3.12, 0);
      gab.castShadow = gab.receiveShadow = true; h.add(gab);
    }
    // pintu 0,95 x 2,1 + kusen + anak tangga
    const doorX = opts.doorX ?? -w / 4;
    box(h, 1.09, 2.24, 0.1, M.woodDark, doorX, 1.34, fz + face * 0.03);
    box(h, 0.95, 2.1, 0.07, bumped(plankTex2, { color: 0x9a7a52 }),
      doorX, 1.27, fz + face * 0.07);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), M.metal);
    knob.position.set(doorX + 0.34, 1.25, fz + face * 0.13); h.add(knob);
    box(h, 1.2, 0.14, 0.5, M.stone, doorX, 0.07, fz + face * 0.32);
    // jendela 0,9 x 1,2 sill 0,85: satu menyala hangat bergorden, satu redup
    const curtain = curtainTexture();
    const winXs = [w / 4, -w / 2 + 0.95].filter(wx => Math.abs(wx - doorX) >= 1.2);
    const litX = winXs.length ? winXs.reduce((a, b) => Math.abs(b - doorX) > Math.abs(a - doorX) ? b : a) : null;
    for (const wx of winXs) { const lit = wx === litX;
      box(h, 1.02, 1.32, 0.09, M.woodDark, wx, 1.68, fz + face * 0.03);
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.2),
        lit ? new THREE.MeshStandardMaterial({ map: curtain, roughness: 0.4,
            emissive: 0xffb45e, emissiveMap: curtain,
            emissiveIntensity: night ? 1.25 : 0.25 })
          : new THREE.MeshStandardMaterial({ color: 0x1c2a3e, roughness: 0.3,
              emissive: 0x35507a, emissiveIntensity: night ? 0.22 : 0.05 }));
      glass.position.set(wx, 1.68, fz + face * 0.085);
      if (face < 0) glass.rotation.y = Math.PI;
      h.add(glass);
      // jeruji besi jendela (detail referensi): 5 batang vertikal + 2 horizontal
      for (let b = -2; b <= 2; b++)
        box(h, 0.035, 1.2, 0.035, mat(0x23282c, 0.55), wx + b * 0.19, 1.68, fz + face * 0.11);
      for (const by of [1.38, 1.98])
        box(h, 0.9, 0.035, 0.035, mat(0x23282c, 0.55), wx, by, fz + face * 0.11);
    }
    // teras: lantai + dua tiang + kanopi miring + bangku + pot
    const tz = fz + face * 0.65;
    box(h, w * 0.72, 0.14, 1.3, M.stone, 0, 0.07, tz).castShadow = false;
    for (const px of [-w * 0.33, w * 0.33])
      box(h, 0.11, 2.35, 0.11, M.woodDark, px, 1.3, fz + face * 1.15);
    box(h, w * 0.78, 0.06, 1.55, roofMat, 0, 2.62, fz + face * 0.7, 0, 0, face * 0.24);
    box(h, 1.5, 0.08, 0.36, M.plank, w * 0.22, 0.48, fz + face * 0.45);
    box(h, 0.09, 0.42, 0.32, M.woodDark, w * 0.22 - 0.62, 0.25, fz + face * 0.45);
    box(h, 0.09, 0.42, 0.32, M.woodDark, w * 0.22 + 0.62, 0.25, fz + face * 0.45);
    for (const px of [-w * 0.3, w * 0.34]) {
      const pot = pottedPlant(500 + cx * 7 + px * 13, 0.95);
      pot.position.set(px, 0.12, fz + face * 1.0); h.add(pot);
    }
    return h;
  }
  // Bu Painem: utara gang dekat sumur, fasad selatan ke gang/plaza
  const painem = alleyHouse(-20.6, 3.9, -1, 6.0, 4.6, 0xe8dcc0, 0xc08a68,
    { name: 'rumah-bu-painem', doorX: 1.4, brickTint: 0xbb9278 });
  // rumah warga selatan dekat sumur: biru muda atap abu (denah)
  alleyHouse(-19.6, -7.0, 1, 5.6, 4.6, 0xc4d2dc, 0xa88a72,
    { name: 'rumah-gang-biru', doorX: -1.3, brickTint: 0xa98a76 });
  // rumah warga selatan lebih timur: krem atap cokelat (denah)
  alleyHouse(-13.6, -7.0, 1, 5.6, 4.6, 0xeadfc6, 0xb57f5e,
    { name: 'rumah-gang-krem', doorX: 1.3, brickTint: 0xb28c74 });
  // lampu teras Bu Painem (penanda gang dari kejauhan)
  tube(painem, [1.4, 2.5, -2.3], [1.4, 2.62, -3.0], 0.028, M.woodDark);
  hangLamp(painem, 1.4, 2.62, -3.0, 'lampu-painem', 6.0);
  // jemuran halaman Bu Painem + kayu bakar rumah biru (prop halaman sendiri)
  tube(prop, [-24.15, 1.55, 2.3], [-24.15, 1.55, 4.6], 0.012, M.rope);
  for (let i = 0; i < 4; i++)
    box(prop, 0.03, 0.68, 0.52, mat([0x7a5a8a, 0xb8c4cc, 0x9c5a4a, 0x5a7a6e][i], 0.95),
      -24.15, 1.18, 2.62 + i * 0.58, (R() - 0.5) * 0.08);
  for (let i = 0; i < 8; i++)
    cyl(prop, 0.055, 0.055, 0.72, i % 2 ? M.wood : M.woodDark,
      -17.3 + (i % 4) * 0.13, 0.07 + Math.floor(i / 4) * 0.12, -4.15, 8)
      .rotation.x = Math.PI / 2;

  // ---- prop plaza: gentong, ember kedua, gayung, bangku, sapu ----
  const gentong = cyl(prop, 0.3, 0.24, 0.62, mat(0x8a5a3c, 0.85), -27.9, 0.31, -3.9, 16);
  cyl(prop, 0.24, 0.24, 0.05, mat(0x6e452c, 0.85), -27.9, 0.64, -3.9, 16);
  cyl(prop, 0.19, 0.14, 0.32, M.zinc, -24.15, 0.16, -0.15, 16); // ember di apron
  tube(prop, [-24.34, 0.32, -0.15], [-24.15, 0.5, -0.15], 0.011, M.metal);
  tube(prop, [-23.96, 0.32, -0.15], [-24.15, 0.5, -0.15], 0.011, M.metal);
  // gayung di atas bibir sumur timur (menapak ring penutup y 0,93)
  const gayung = new THREE.Group(); gayung.position.set(WELL.x + 0.58, 0.93, WELL.z - 0.58);
  gayung.rotation.y = 0.7; prop.add(gayung);
  cyl(gayung, 0.09, 0.07, 0.11, mat(0x3a6ea8, 0.6), 0, 0.055, 0, 14);
  tube(gayung, [0.08, 0.09, 0], [0.34, 0.16, 0], 0.016, mat(0x3a6ea8, 0.6));
  // bangku plaza timur menghadap sumur + sapu lidi bersandar tiang
  box(prop, 0.38, 0.08, 1.7, M.plank, -28.55, 0.46, -3.3);
  box(prop, 0.34, 0.42, 0.09, M.woodDark, -28.55, 0.21, -3.95);
  box(prop, 0.34, 0.42, 0.09, M.woodDark, -28.55, 0.21, -2.65);
  tube(prop, [-24.95, 0.02, 0.95], [-25.1, 1.25, 1.05], 0.02, M.bambooDark);
  const broomHead = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 10),
    mat(0xb39a5e, 0.98));
  broomHead.position.set(-24.93, 0.2, 0.97); broomHead.rotation.z = 0.14;
  broomHead.castShadow = true; prop.add(broomHead);

  // ---- vegetasi: pohon besar menaungi sumur + semak + rumput tepi ----
  const shadeTree = broadleafTree(167, 6.6);
  shadeTree.position.set(-27.7, -0.05, 0.9); shadeTree.scale.setScalar(1.02);
  shadeTree.name = 'pohon-sumur'; gang.add(shadeTree);
  const vine = hangingVine(79, 1.3);
  vine.position.set(WELL.x - 1.35, 2.55, WELL.z + 1.15); sumur.add(vine);
  for (const [x, z, s] of [[-28.9, -4.4, 1.1], [-23.0, 1.5, 0.95], [-16.9, 0.85, 0.9],
      [-10.9, -3.85, 0.9], [-22.9, -4.5, 1.0], [-27.2, -4.7, 0.9]])
    { const sh = shrub(600 + x * 3, s); sh.position.set(x, 0, z); gang.add(sh); }
  // rumpun pisang sudut halaman Painem + pohon jauh barat/barat laut
  for (let i = 0; i < 7; i++) {
    const bx = -24.3 + (R() - 0.5) * 0.9, bz = 1.15 + (R() - 0.5) * 0.7;
    tube(gang, [bx, 0, bz], [bx + (R() - 0.5) * 0.8, 2.6 + R() * 1.1, bz + (R() - 0.5) * 0.8],
      0.045, mat(0x5d7342, 0.95));
  }
  // pohon jauh barat digeser ke x -47 (tahap 9): garis latar di belakang
  // kebun/pemakaman, tidak berdiri di atas makam/pendopo.
  for (let i = 0; i < 8; i++) {
    const t = farTree(1400 + i * 19, 6.0 + R() * 2.0);
    const a = -0.5 + i * 0.32;
    t.position.set(-47 - R() * 3.5, 0, -1.5 + Math.sin(a) * 13 + (R() - 0.5) * 2);
    t.rotation.y = R() * Math.PI * 2; gang.add(t);
  }
  // rumput tuft instanced tepi gang/plaza (luar koridor + plaza tengah)
  const tuftGeo = new THREE.ConeGeometry(0.065, 0.2, 6); tuftGeo.translate(0, 0.1, 0);
  const tufts = new THREE.InstancedMesh(tuftGeo,
    new THREE.MeshStandardMaterial({ color: 0x4a6038, roughness: 0.97,
      emissive: 0x16220e, emissiveIntensity: 0.35 }), 220);
  let ti = 0;
  while (ti < 220) {
    const along = R();
    let x, z;
    if (along < 0.62) { x = -23 + R() * 19.5; z = R() < 0.5 ? -3.55 - R() * 0.7 : 0.55 + R() * 0.7; }
    else { x = -29.6 + R() * 7.2; z = -5.4 + R() * 7.8;
      if (Math.hypot(x - WELL.x, z - WELL.z) < 2.6) continue; }
    if (x > -10.6 && Math.abs(z + 1.5) < 1.6) continue;
    dummy.position.set(x, 0.01, z); dummy.rotation.set((R() - 0.5) * 0.25, R() * 3, (R() - 0.5) * 0.25);
    const s = 0.7 + R() * 1.1; dummy.scale.set(s, s * (0.8 + R() * 0.7), s);
    dummy.updateMatrix(); tufts.setMatrixAt(ti++, dummy.matrix);
  }
  tufts.name = 'rumput-gang'; gang.add(tufts);

  // ---- bank kabut barat (di belakang tokoh dari kamera timur) ----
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
  for (const [x, y, z, sx, sy, o] of [[-30.5, 1.7, -1.5, 10, 3.6, 0.12],
      [-33, 2.2, 2.5, 13, 4.6, 0.15], [-29.8, 1.4, -4.6, 8, 2.8, 0.09]]) {
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: fogTex,
      color: 0x7e97bd, transparent: true, opacity: night ? o : o * 0.6,
      depthWrite: false, fog: false }));
    spr.position.set(x, y, z); spr.scale.set(sx, sy, 1);
    spr.userData = { x0: x, z0: z, o0: spr.material.opacity };
    gang.add(spr); fogBanks.push(spr);
  }

  // Semua gerak fungsi nomor frame: ember berayun halus di tali,
  // lampu gantung berayun mikro, pohon napas, kabut drift, kilau air.
  function update(t) {
    bucketPivot.rotation.x = 0.035 * Math.sin(t * 1.15);
    bucketPivot.rotation.z = 0.05 * Math.sin(t * 0.92 + 0.7);
    drum.rotation.z = 0.02 * Math.sin(t * 0.92 + 0.7);
    lamps.forEach((l, i) => {
      l.swing.rotation.x = 0.028 * Math.sin(t * 1.25 + i * 2.2);
      l.swing.rotation.z = 0.02 * Math.sin(t * 1.05 + i * 1.4);
    });
    shadeTree.rotation.z = 0.008 * Math.sin(t * 0.7 + 0.5);
    glint.material.opacity = 0.26 + 0.14 * (0.5 + 0.5 * Math.sin(t * 1.7));
    fogBanks.forEach((spr, i) => {
      spr.position.x = spr.userData.x0 + Math.sin(t * 0.11 + i * 1.7) * 0.55;
      spr.position.z = spr.userData.z0 + Math.sin(t * 0.09 + i * 2.3) * 0.4;
      spr.material.opacity = spr.userData.o0 * (0.85 + 0.15 * Math.sin(t * 0.23 + i * 2.1));
    });
  }
  update(0);
  return { group: g, lamps, update };
}
