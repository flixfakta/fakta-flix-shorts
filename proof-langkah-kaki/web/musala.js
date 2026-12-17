// Musala Desa Kemang (tahap 2 set v5, 17 Des 2026, still saja).
// Denah terkunci: timur laut pos ronda, di gang jembatan sebelum sungai,
// menghadap barat ke gang; kubah kecil hijau, toa di tiang, tempat wudu
// keran berjejer, sandal berjejer di teras, rumah Pak Wiryo di samping
// (utara). Scene: pusat grup x 16,2 z 18,5 segaris gang jembatan; gang di
// selatan halaman, koridornya bersih menerus ke timur (jembatan tahap 3).
// Aturan bos: proporsional skala manusia (tokoh 1,75 m; pintu 2,15 m,
// jendela lengkung sill 0,75 m, dinding 3,15 m) + kapasitas seluruh
// 12 tokoh di serambi/aula (bukti still musala-capacity) + nol tembus.
// Aula 5,6 (x) x 6,4 m (z) + serambi 2,2 x 6,4 m, lantai y 0,18.
// Subgrup terpisah struktur/atap/kubah/papan/toa/wudu/prop/rumah-wiryo;
// pintu + toa + lampu bergerak fungsi nomor frame (di main.js).
import * as THREE from 'three';
import { plasterTexture, tileTexture, concreteTexture, plankTexture,
  bambooTexture, signTexture, clockTexture } from './textures.js';
import { pottedPlant, shrub, hangingVine } from './vegetation.js';

const plasterTex = plasterTexture(43);
const tileTex = tileTexture(11);
const concreteTex = concreteTexture(41);
const plankTex = plankTexture('#8a6844', '#6e5133', 7);
const bambooTex = bambooTexture(47);
const bumped = (tex, extra = {}) => new THREE.MeshStandardMaterial({
  map: tex, bumpMap: tex.userData.bump, bumpScale: 0.55, roughness: 0.93, ...extra });
const roofTex = tileTex.clone(); roofTex.repeat.set(3.2, 2.2); roofTex.needsUpdate = true;
const M = {
  wall: new THREE.MeshStandardMaterial({ color: 0xd7e4d2, roughness: 0.94, side: THREE.DoubleSide }),
  wallIn: new THREE.MeshStandardMaterial({ color: 0xeee3c6, roughness: 0.94, side: THREE.DoubleSide }),
  green: new THREE.MeshStandardMaterial({ color: 0x2e6b46, roughness: 0.8 }),
  greenDark: new THREE.MeshStandardMaterial({ color: 0x1f4d33, roughness: 0.82 }),
  dome: new THREE.MeshStandardMaterial({ color: 0x2f7d52, roughness: 0.42,
    metalness: 0.25, emissive: 0x0d2e1c, emissiveIntensity: 0.5 }),
  tile: new THREE.MeshStandardMaterial({ map: roofTex, bumpMap: tileTex.userData.bump,
    bumpScale: 1.0, roughness: 0.94, side: THREE.DoubleSide }),
  concrete: bumped(concreteTex, { color: 0x9a9280, bumpScale: 0.45, roughness: 0.96 }),
  tileFloor: bumped(concreteTex, { color: 0xb9c4b2, bumpScale: 0.35, roughness: 0.7 }),
  plank: bumped(plankTex, { color: 0xe2d2b2 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x7a5a38, roughness: 0.9 }),
  woodDark: new THREE.MeshStandardMaterial({ color: 0x4e3822, roughness: 0.92 }),
  bamboo: bumped(bambooTex, { color: 0xd8c49a, bumpScale: 0.35 }),
  metal: new THREE.MeshStandardMaterial({ color: 0xa8b0b4, roughness: 0.4, metalness: 0.6 }),
  gold: new THREE.MeshStandardMaterial({ color: 0xd8a83a, roughness: 0.35, metalness: 0.65,
    emissive: 0x6a4a08, emissiveIntensity: 0.45 }),
  glassWarm: new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffb45e,
    emissiveIntensity: 0.75, roughness: 0.3, transparent: true, opacity: 0.22,
    depthWrite: false }),
};
const matCache = new Map();
function mat(c, r = 0.9) {
  const k = c + '/' + r;
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r }));
  return matCache.get(k);
}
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
// Atap limas persegi terpancung (frustum) bertekstur genteng.
function frustumRoof(parent, hx0, hz0, y0, hx1, hz1, y1, material) {
  const b = [[-hx0, y0, -hz0], [hx0, y0, -hz0], [hx0, y0, hz0], [-hx0, y0, hz0]];
  const t = [[-hx1, y1, -hz1], [hx1, y1, -hz1], [hx1, y1, hz1], [-hx1, y1, hz1]];
  const pos = [], uv = [], idx = [];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, base = pos.length / 3;
    pos.push(...b[i], ...b[j], ...t[j], ...t[i]);
    uv.push(0, 0, 3, 0, 3, 1.4, 0, 1.4);
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const base = pos.length / 3; // tutup atas
  pos.push(...t[0], ...t[1], ...t[2], ...t[3]); uv.push(0, 0, 2, 0, 2, 2, 0, 2);
  idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, material);
  m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
// Dinding berlubang lengkung: shape (sumbu mendatar, y) diekstrusi 0,15 m.
function archedWall(width, height, holes, material) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0); shape.lineTo(width / 2, 0);
  shape.lineTo(width / 2, height); shape.lineTo(-width / 2, height); shape.closePath();
  for (const [cx, w, sill, top] of holes) {
    const p = new THREE.Path(), r = w / 2;
    p.moveTo(cx - r, sill); p.lineTo(cx - r, top);
    p.absarc(cx, top, r, Math.PI, 0, true);
    p.lineTo(cx + r, sill); p.closePath();
    shape.holes.push(p);
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.15, bevelEnabled: false,
    curveSegments: 20 });
  const m = new THREE.Mesh(geo, material);
  m.castShadow = m.receiveShadow = true; return m;
}
function archTrim(parent, r, x, y, z, ry) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.045, 8, 28, Math.PI), M.green);
  m.position.set(x, y, z); m.rotation.y = ry;
  m.castShadow = true; parent.add(m); return m;
}
// Jadwal salat: papan hijau, teks besar terbaca di close-up.
function prayerScheduleTexture(night) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 640;
  const g = c.getContext('2d');
  g.fillStyle = '#1f4d33'; g.fillRect(0, 0, 512, 640);
  let s = 9182; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 220; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '220,235,210'},${0.03 + r() * 0.07})`;
    g.fillRect(r() * 512, r() * 640, 3 + r() * 22, 2);
  }
  g.strokeStyle = 'rgba(255,240,200,0.92)'; g.lineWidth = 6; g.strokeRect(16, 16, 480, 608);
  g.textAlign = 'center'; g.fillStyle = '#ffe9a8';
  g.font = 'bold 56px sans-serif'; g.fillText('JADWAL SALAT', 256, 84);
  g.fillStyle = 'rgba(255,240,200,0.75)'; g.fillRect(48, 108, 416, 4);
  const rows = [['Subuh', '04.30'], ['Dzuhur', '11.45'], ['Asar', '15.05'],
    ['Magrib', '17.55'], ['Isya', '19.05']];
  rows.forEach(([name, time], i) => {
    const y = 188 + i * 92;
    g.font = 'bold 50px sans-serif'; g.textAlign = 'left'; g.fillStyle = '#ffffff';
    g.fillText(name, 56, y);
    g.textAlign = 'right'; g.fillStyle = '#ffe9a8'; g.fillText(time, 456, y);
    if (i < 4) { g.fillStyle = 'rgba(255,240,200,0.32)'; g.fillRect(48, y + 26, 416, 3); }
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8; return t;
}
// Sajadah/karpet saf: pola garis + lengkung mihrab kecil berulang.
function prayerMatTexture(base, accent) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 384;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 256, 384);
  g.strokeStyle = accent; g.lineWidth = 8; g.strokeRect(14, 14, 228, 356);
  g.lineWidth = 3; g.strokeRect(34, 34, 188, 316);
  g.beginPath(); // lengkung arah kiblat
  g.moveTo(58, 330); g.lineTo(58, 150); g.arc(128, 150, 70, Math.PI, 0);
  g.lineTo(198, 330); g.stroke();
  g.fillStyle = accent;
  g.beginPath(); g.arc(128, 118, 17, 0, 7); g.fill();
  let s = 555; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(0,0,0,${r() * 0.13})`;
    g.fillRect(r() * 256, r() * 384, 2.4, 1.6);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8; return t;
}

export function buildMusala(night) {
  const g = new THREE.Group(); g.name = 'musala';
  g.position.set(16.2, 0, 18.5); // segaris gang jembatan, menghadap barat ke gang
  const struktur = new THREE.Group(); struktur.name = 'musala-struktur';
  const atap = new THREE.Group(); atap.name = 'musala-atap';
  const papan = new THREE.Group(); papan.name = 'musala-papan';
  const prop = new THREE.Group(); prop.name = 'musala-prop';
  g.add(struktur, atap, papan, prop);
  const FLOOR = 0.18;

  // ---- gang jembatan menerus ke timur di selatan halaman (koridor bersih) ----
  // gang utama dari pos ronda berakhir di gerbang barat musala; koridor
  // ke jembatan membelok selatan mengelilingi halaman lalu menerus timur
  const alleyMat = mat(0x8a7454, 0.97);
  for (const [w, d, x, z] of [[7.6, 1.8, -7.5, 0], [1.8, 5.4, -5.0, -2.6],
      [14.2, 1.8, 2.0, -5.2]]) {
    const seg = box(struktur, w, 0.04, d, alleyMat, x, 0.021, z);
    seg.castShadow = false;
  }
  // halaman: pelat tanah/paving di sekeliling musala
  box(struktur, 10.6, 0.07, 8.6, M.concrete, 0, 0.035, 0.2);

  // ---- pagar halaman bambu + gerbang selatan (jalur lewat gerbang) ----
  const fenceSeg = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(len / 0.85));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      box(struktur, 0.08, 0.95, 0.08, M.bamboo, x0 + (x1 - x0) * t, 0.475, z0 + (z1 - z0) * t);
    }
    for (const y of [0.34, 0.78])
      tube(struktur, [x0, y, z0], [x1, y, z1], 0.032, M.bamboo);
  };
  fenceSeg(-4.9, -3.9, -4.75, -3.9);            // sudut barat daya (pendek)
  fenceSeg(-3.65, -3.9, 4.9, -3.9);             // selatan, celah gerbang x -4,75..-3,65
  fenceSeg(-4.9, -3.9, -4.9, -1.3);            // barat selatan gerbang utama
  fenceSeg(-4.9, 1.3, -4.9, 4.3);              // barat utara gerbang utama
  for (const gz of [-1.3, 1.3]) {             // tiang gerbang utama barat
    box(struktur, 0.14, 1.35, 0.14, M.greenDark, -4.9, 0.675, gz);
    const cap = cyl(struktur, 0.02, 0.14, 0.15, M.green, -4.9, 1.42, gz, 4);
    cap.rotation.y = Math.PI / 4;
  }
  const mainGate = new THREE.Group(); mainGate.name = 'gerbang-utama-musala';
  mainGate.position.set(-4.9, 0, 1.3); mainGate.rotation.y = 2.88; // rata pagar utara, tidak menutup jalur // terbuka ke halaman
  struktur.add(mainGate);
  for (let i = 0; i < 9; i++)
    box(mainGate, 0.06, 0.98, 0.06, M.bamboo, 0, 0.5, -0.14 - i * 0.28);
  tube(mainGate, [0, 0.82, -2.45], [0, 0.82, -0.05], 0.03, M.bamboo);
  tube(mainGate, [0, 0.32, -2.45], [0, 0.32, -0.05], 0.03, M.bamboo);
  fenceSeg(-4.9, 4.3, 4.9, 4.3);                // utara (ke rumah Wiryo)
  fenceSeg(4.9, -3.9, 4.9, 4.3);                // timur
  for (const gx of [-4.75, -3.65]) {            // tiang gerbang + tutup
    box(struktur, 0.14, 1.25, 0.14, M.greenDark, gx, 0.625, -3.9);
    const cap = cyl(struktur, 0.02, 0.13, 0.14, M.green, gx, 1.32, -3.9, 4);
    cap.rotation.y = Math.PI / 4;
  }
  const gateLeaf = new THREE.Group(); gateLeaf.name = 'gerbang-musala';
  gateLeaf.position.set(-3.65, 0, -3.9); gateLeaf.rotation.y = -0.85; // terbuka ke dalam
  struktur.add(gateLeaf);
  for (let i = 0; i < 5; i++)
    box(gateLeaf, 0.06, 0.92, 0.06, M.bamboo, -0.12 - i * 0.24, 0.48, 0);
  tube(gateLeaf, [-1.05, 0.78, 0], [-0.05, 0.78, 0], 0.03, M.bamboo);
  tube(gateLeaf, [-1.05, 0.3, 0], [-0.05, 0.3, 0], 0.03, M.bamboo);
  // batu setapak: gang -> gerbang -> sepanjang barat -> tangga serambi
  for (let i = 0; i < 6; i++)
    box(struktur, 0.62, 0.05, 0.5, mat(0xb0a28a, 0.95), -4.2, 0.055, -3.55 + i * 0.72);
  box(struktur, 0.62, 0.05, 0.5, mat(0xb0a28a, 0.95), -4.2, 0.055, 0.85);

  // ---- lantai serambi + aula (satu level y 0,18, tangga barat) ----
  box(struktur, 2.2, FLOOR, 6.4, M.tileFloor, -2.8, FLOOR / 2, 0);       // serambi
  box(struktur, 5.6, FLOOR, 6.4, M.tileFloor, 1.1, FLOOR / 2, 0);        // aula
  box(struktur, 7.9, 0.09, 6.55, M.green, 0, 0.045, 0);                  // lis lantai
  box(struktur, 0.34, 0.09, 1.7, M.concrete, -4.08, 0.045, 0);           // anak tangga
  box(struktur, 0.3, 0.09, 1.7, M.concrete, -3.92, 0.115, 0);

  // ---- dinding aula: depan berlubang lengkung lebar (interior terbaca) ----
  // Pintu tengah 1,8 m (daun 2,15 m + lengkung), dua bukaan jendela besar
  // 1,4 m sill 0,75 — ensemble di dalam terbaca dari serambi/jalan gang.
  const front = archedWall(6.4, 3.15,
    [[0, 1.8, 0, 2.15], [-2.05, 1.4, 0.75, 2.15], [2.05, 1.4, 0.75, 2.15]], M.wall);
  front.rotation.y = Math.PI / 2; front.position.set(-1.78, FLOOR, 0);
  front.name = 'dinding-depan-musala'; struktur.add(front);
  archTrim(struktur, 0.95, -1.86, FLOOR + 2.15, 0, Math.PI / 2);
  archTrim(struktur, 0.75, -1.86, FLOOR + 2.15, -2.05, Math.PI / 2);
  archTrim(struktur, 0.75, -1.86, FLOOR + 2.15, 2.05, Math.PI / 2);
  // kusen + ambang jendela depan, kaca hangat separuh bawah (bukaan atas terbuka)
  for (const cz of [-2.05, 2.05]) {
    box(struktur, 0.1, 0.07, 1.52, M.green, -1.8, FLOOR + 0.73, cz);
    const glass = box(struktur, 0.04, 1.34, 1.34, M.glassWarm, -1.72, FLOOR + 1.44, cz);
    glass.castShadow = false;
    box(struktur, 0.06, 1.4, 0.06, M.greenDark, -1.8, FLOOR + 1.44, cz);
    box(struktur, 0.06, 0.06, 1.4, M.greenDark, -1.8, FLOOR + 1.44, cz);
  }
  // daun pintu ganda berengsel, terbuka ke serambi (grup animasi)
  const doorPivots = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.name = 'pintu-musala-' + (side < 0 ? 'selatan' : 'utara');
    pivot.position.set(-1.8, FLOOR, side * 0.9);
    const leaf = box(pivot, 0.06, 2.15, 0.88, M.greenDark, 0, 1.075, -side * 0.44);
    leaf.name = 'daun-pintu';
    box(pivot, 0.075, 0.8, 0.62, M.green, 0, 1.62, -side * 0.44);   // panel atas
    box(pivot, 0.075, 0.7, 0.62, M.green, 0, 0.55, -side * 0.44);   // panel bawah
    cyl(pivot, 0.03, 0.03, 0.05, M.gold, -0.07, 1.05, -side * 0.78, 10)
      .rotation.z = Math.PI / 2;                                     // gagang
    pivot.rotation.y = side * 2.82; // terbuka lebar menempel dinding serambi
    struktur.add(pivot); doorPivots.push(pivot);
  }
  // dinding samping utara/selatan dengan jendela lengkung menyala
  for (const side of [-1, 1]) {
    const wall = archedWall(5.6, 3.15,
      [[-1.5, 1.1, 0.85, 2.05], [1.3, 1.1, 0.85, 2.05]], M.wall);
    wall.position.set(1.1, FLOOR, side * 3.2 - 0.075);
    wall.name = 'dinding-' + (side < 0 ? 'selatan' : 'utara');
    struktur.add(wall);
    for (const cx of [-0.4, 2.4]) {
      const glass = box(struktur, 1.04, 1.72, 0.04, M.glassWarm, cx, FLOOR + 1.72, side * 3.2);
      glass.castShadow = false;
      box(struktur, 0.06, 1.78, 0.07, M.greenDark, cx, FLOOR + 1.72, side * 3.26);
      archTrim(struktur, 0.6, cx, FLOOR + 2.05, side * 3.3, 0);
    }
    box(struktur, 5.65, 0.5, 0.08, M.green, 1.1, FLOOR + 0.25, side * 3.24); // skirting hijau
  }
  // dinding belakang (timur) + mihrab + mimbar
  box(struktur, 0.15, 3.15, 6.4, M.wall, 3.9, FLOOR + 1.575, 0);
  box(struktur, 0.08, 0.5, 6.4, M.green, 3.8, FLOOR + 0.25, 0);
  box(struktur, 0.07, 2.5, 1.5, M.greenDark, 3.8, FLOOR + 1.25, 0);      // panel mihrab
  archTrim(struktur, 0.78, 3.74, FLOOR + 2.05, 0, Math.PI / 2);
  box(struktur, 0.07, 1.9, 0.12, M.gold, 3.74, FLOOR + 1.1, -0.78);
  box(struktur, 0.07, 1.9, 0.12, M.gold, 3.74, FLOOR + 1.1, 0.78);
  for (let i = 0; i < 3; i++) // mimbar bertangga di utara mihrab
    box(struktur, 0.85 - i * 0.22, 0.24 + i * 0.24, 0.8, M.wood,
      3.35 + i * 0.11, FLOOR + 0.12 + i * 0.12, 1.55);
  box(struktur, 0.5, 0.85, 0.8, M.woodDark, 3.55, FLOOR + 1.05, 1.55);
  // jam dinding di atas mihrab
  const clockTex = clockTexture();
  const clock = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.05, 24),
    [M.woodDark, new THREE.MeshStandardMaterial({ map: clockTex, roughness: 0.7,
      emissive: 0xffffff, emissiveMap: clockTex, emissiveIntensity: night ? 0.32 : 0 }),
     M.woodDark]);
  clock.rotation.z = Math.PI / 2; clock.position.set(3.76, FLOOR + 2.72, 0);
  clock.name = 'jam-musala'; papan.add(clock);
  // lis hijau keliling atas dinding + sudut
  box(struktur, 0.1, 0.22, 6.5, M.green, -1.8, FLOOR + 3.02, 0);
  box(struktur, 5.7, 0.22, 0.1, M.green, 1.1, FLOOR + 3.02, -3.24);
  box(struktur, 5.7, 0.22, 0.1, M.green, 1.1, FLOOR + 3.02, 3.24);

  // ---- sajadah saf di aula (3 baris) + karpet serambi ----
  const matTexA = prayerMatTexture('#7a2e35', '#e8c98a');
  const matTexB = prayerMatTexture('#24584a', '#e8c98a');
  const matA = new THREE.MeshStandardMaterial({ map: matTexA, roughness: 0.96 });
  const matB = new THREE.MeshStandardMaterial({ map: matTexB, roughness: 0.96 });
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 5; i++) {
      const m = box(prop, 1.15, 0.025, 0.72, (row + i) % 2 ? matA : matB,
        0.1 + row * 1.45, FLOOR + 0.013, -2.2 + i * 1.1);
      m.castShadow = false;
    }
  const serambiCarpet = box(prop, 1.9, 0.025, 5.6, matB, -2.8, FLOOR + 0.013, 0);
  serambiCarpet.castShadow = false;
  // rak kitab + dudukan baca di sudut aula selatan
  box(prop, 0.32, 1.05, 1.1, M.woodDark, 3.45, FLOOR + 0.525, -2.55);
  for (let i = 0; i < 8; i++)
    box(prop, 0.2, 0.3, 0.07, mat([0x7a2e35, 0x24584a, 0x2e4a7a, 0x8a6a2a][i % 4], 0.85),
      3.42, FLOOR + 0.78, -2.95 + i * 0.115);

  // ---- serambi: tiang + balok + atap miring genteng + papan nama ----
  for (const cz of [-3.0, -1.55, 1.55, 3.0]) {
    box(struktur, 0.15, 2.62, 0.15, M.greenDark, -3.72, FLOOR + 1.31, cz);
    box(struktur, 0.24, 0.3, 0.24, M.concrete, -3.72, FLOOR + 0.15, cz);
    tube(struktur, [-3.72, FLOOR + 2.2, cz], [-3.35, FLOOR + 2.58, cz], 0.03, M.woodDark);
  }
  box(struktur, 0.14, 0.16, 6.5, M.woodDark, -3.72, FLOOR + 2.66, 0); // balok depan
  const serambiRoof = box(atap, 2.75, 0.06, 7.0, M.tile, -2.85, FLOOR + 2.98, 0,
    0, Math.atan2(0.42, 2.5));
  box(atap, 2.6, 0.04, 6.7, M.wallIn, -2.85, FLOOR + 2.9, 0, 0, Math.atan2(0.42, 2.5)); // plafon serambi
  box(atap, 5.7, 0.05, 6.5, M.wallIn, 1.1, FLOOR + 3.16, 0); // plafon aula
  serambiRoof.name = 'atap-serambi';
  box(atap, 0.06, 0.2, 7.0, M.greenDark, -4.18, FLOOR + 2.74, 0);     // lisplang
  for (let z = -3.3; z <= 3.31; z += 0.55) // kasau ekor
    box(atap, 0.6, 0.05, 0.06, M.woodDark, -3.95, FLOOR + 2.8, z, 0, Math.atan2(0.42, 2.5));
  const signTex = signTexture('MUSALA DESA KEMANG', 'TEMPAT IBADAH WARGA', '#1f4d33', '#ffffff');
  const sign = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.6, 2.95),
    [M.woodDark, new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.85,
      emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: night ? 0.34 : 0 }),
     M.woodDark, M.woodDark, M.woodDark, M.woodDark]);
  sign.position.set(-4.24, FLOOR + 3.02, 0); sign.castShadow = true;
  sign.name = 'papan-musala'; papan.add(sign);
  // jadwal salat di dinding depan serambi sisi selatan
  const schedTex = prayerScheduleTexture(night);
  const sched = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.95, 0.76),
    [M.woodDark, new THREE.MeshStandardMaterial({ map: schedTex, roughness: 0.85,
      emissive: 0xffffff, emissiveMap: schedTex, emissiveIntensity: night ? 0.36 : 0 }),
     M.woodDark, M.woodDark, M.woodDark, M.woodDark]);
  sched.position.set(-3.86, FLOOR + 1.5, -2.92); sched.castShadow = true;
  sched.name = 'jadwal-salat'; papan.add(sched);
  box(papan, 0.04, 1.03, 0.84, M.woodDark, -3.82, FLOOR + 1.5, -2.92);
  // pengumuman kecil sisi utara
  const notice = box(papan, 0.04, 0.5, 0.38, mat(0xf0e6ce, 0.9), -1.92, FLOOR + 1.6, 2.05);
  notice.name = 'pengumuman-musala';

  // ---- atap aula bertingkat + kubah hijau kecil + bulan sabit ----
  frustumRoof(atap, 3.35, 3.75, FLOOR + 3.18, 2.15, 2.55, FLOOR + 4.05, M.tile)
    .position.x = 1.1;
  box(atap, 4.45, 0.14, 5.25, M.greenDark, 1.1, FLOOR + 4.1, 0);       // lis tingkat
  frustumRoof(atap, 2.05, 2.45, FLOOR + 4.16, 1.05, 1.35, FLOOR + 4.85, M.tile)
    .position.x = 1.1;
  const drum = cyl(atap, 1.02, 1.08, 0.42, M.wall, 1.1, FLOOR + 5.05, 0, 8);
  drum.name = 'drum-kubah';
  for (let i = 0; i < 8; i++) { // jendela kecil drum menyala
    const a = i / 8 * Math.PI * 2 + Math.PI / 8;
    const win = box(atap, 0.22, 0.26, 0.05, M.glassWarm,
      1.1 + Math.cos(a) * 1.03, FLOOR + 5.05, Math.sin(a) * 1.03, -a + Math.PI / 2);
    win.castShadow = false;
  }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.08, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2),
    M.dome);
  dome.scale.y = 1.18; dome.position.set(1.1, FLOOR + 5.26, 0);
  dome.castShadow = true; dome.name = 'kubah-musala'; atap.add(dome);
  const finial = new THREE.Group(); finial.name = 'bulan-sabit';
  finial.position.set(1.1, FLOOR + 6.34, 0); atap.add(finial);
  cyl(finial, 0.022, 0.022, 0.42, M.gold, 0, 0.12, 0, 8);
  const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.036, 8, 28, Math.PI * 1.45), M.gold);
  crescent.position.y = 0.48; crescent.rotation.z = Math.PI * 0.78;
  crescent.castShadow = true; finial.add(crescent);
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.07), M.gold);
  star.position.set(0.1, 0.56, 0); finial.add(star);

  // ---- toa di tiang sudut barat daya halaman (grup animasi) ----
  const toa = new THREE.Group(); toa.name = 'toa-musala';
  toa.position.set(-4.45, 0, -3.35); g.add(toa);
  cyl(toa, 0.05, 0.065, 5.3, M.metal, 0, 2.65, 0, 10);
  cyl(toa, 0.22, 0.28, 0.35, M.concrete, 0, 0.175, 0, 12);
  tube(toa, [0, 4.55, 0], [-0.55, 5.05, 0], 0.025, M.metal); // sokongan
  for (const [ry, dy] of [[0.5, 5.18], [-0.55, 4.82]]) {     // dua corong
    const horn = new THREE.Group(); horn.position.set(0, dy, 0); horn.rotation.y = ry;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.62, 20, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xd8dde0, roughness: 0.5,
        metalness: 0.35, side: THREE.DoubleSide }));
    cone.rotation.z = Math.PI / 2; cone.position.x = -0.42; cone.castShadow = true;
    const throat = cyl(horn, 0.07, 0.09, 0.3, M.metal, -0.02, 0, 0, 10);
    throat.rotation.z = Math.PI / 2;
    horn.add(cone); toa.add(horn);
  }
  tube(toa, [0.06, 4.7, 0.05], [0.06, 0.5, 0.05], 0.012, mat(0x222226, 0.8)); // kabel

  // ---- tempat wudu sisi selatan: keran berjejer + bak + gayung + bangku ----
  const wudu = new THREE.Group(); wudu.name = 'tempat-wudu'; g.add(wudu);
  box(wudu, 3.4, 0.1, 1.15, M.concrete, 0.6, 0.05, -3.95);            // pelat basah
  box(wudu, 3.2, 0.42, 0.5, M.tileFloor, 0.6, 0.31, -3.62);           // bak memanjang
  const water = box(wudu, 3.0, 0.03, 0.34,
    new THREE.MeshStandardMaterial({ color: 0x2c4a5e, roughness: 0.15,
      emissive: 0x1c3448, emissiveIntensity: 0.7 }), 0.6, 0.5, -3.62);
  water.castShadow = false;
  tube(wudu, [-0.85, 1.02, -3.38], [2.05, 1.02, -3.38], 0.028, M.metal); // pipa utama
  for (let i = 0; i < 4; i++) {
    const x = -0.55 + i * 0.78;
    tube(wudu, [x, 1.02, -3.38], [x, 1.02, -3.58], 0.02, M.metal);
    tube(wudu, [x, 1.02, -3.58], [x, 0.86, -3.58], 0.018, M.metal);     // keran turun
    cyl(wudu, 0.045, 0.045, 0.035, mat(0xc94a3a, 0.6), x, 1.08, -3.5, 10); // pegangan
    box(wudu, 0.42, 0.3, 0.34, M.concrete, x, 0.15, -4.18);             // bangku wudu
  }
  const gayung = cyl(wudu, 0.085, 0.07, 0.11, mat(0x3a7ac9, 0.6), 1.85, 0.58, -3.62, 12);
  gayung.name = 'gayung';
  tube(wudu, [1.85, 0.62, -3.62], [2.08, 0.66, -3.62], 0.014, mat(0x3a7ac9, 0.6));
  box(wudu, 3.3, 0.05, 0.16, mat(0x4a5a52, 0.6), 0.6, 0.025, -4.52);    // saluran air

  // ---- rak sandal serambi selatan + sandal berjejer di tangga ----
  const rack = new THREE.Group(); rack.name = 'rak-sandal';
  rack.position.set(-3.55, FLOOR, -2.62); prop.add(rack);
  for (const dy of [0.12, 0.42]) box(rack, 0.34, 0.04, 1.15, M.wood, 0, dy, 0);
  for (const dz of [-0.52, 0.52]) box(rack, 0.3, 0.62, 0.05, M.woodDark, 0, 0.31, dz);
  const sandalCols = [0x2e4a6a, 0x6a3a2e, 0x2e6b46, 0x8a4a6a, 0x37474f, 0xa0522d];
  const sandalPair = (parent, x, y, z, col, ry = 0) => {
    for (const dz of [-0.075, 0.075]) {
      const sole = cyl(parent, 0.055, 0.055, 0.022, mat(col, 0.85),
        x + Math.sin(ry) * dz, y, z + Math.cos(ry) * dz, 12);
      sole.scale.set(1.9, 1, 0.85); sole.rotation.y = ry;
      box(parent, 0.1, 0.018, 0.035, mat(col, 0.85),
        x + Math.sin(ry) * dz - Math.cos(ry) * 0.03, y + 0.026,
        z + Math.cos(ry) * dz + Math.sin(ry) * 0.03, ry);
    }
  };
  for (let i = 0; i < 3; i++) {
    sandalPair(rack, 0, 0.155, -0.36 + i * 0.36, sandalCols[i]);
    sandalPair(rack, 0, 0.455, -0.36 + i * 0.36, sandalCols[i + 3]);
  }
  for (let i = 0; i < 4; i++) // sandal jamaah berjejer rapi di samping tangga
    sandalPair(prop, -4.25, 0.1, -1.35 + i * 0.42, sandalCols[(i + 2) % 6], 0.06 * (i - 1.5));

  // ---- lampu praktis: serambi hangat + aula hangat-putih (tidak oranye monoton) ----
  const lamps = [];
  const makeLamp = (x, y, z, name, color, base) => {
    const lampGrp = new THREE.Group(); lampGrp.name = name;
    lampGrp.position.set(x, y, z); g.add(lampGrp);
    tube(lampGrp, [0, 0.34, 0], [0, 0.08, 0], 0.011, mat(0x2a2a2e, 0.7));
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.17, 18, 1, true), M.greenDark);
    shade.position.y = 0.02; shade.castShadow = true; lampGrp.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xffe8c0, emissive: color,
        emissiveIntensity: night ? 4.0 : 2.4 }));
    bulb.position.y = -0.07; lampGrp.add(bulb);
    const light = new THREE.PointLight(color, night ? base : base * 0.7, 13, 1.85);
    light.position.y = -0.12; lampGrp.add(light);
    lamps.push({ g: lampGrp, light, bulb, base: night ? base : base * 0.7 });
  };
  makeLamp(-2.85, FLOOR + 2.62, -1.9, 'lampu-serambi-selatan', 0xffb45e, 5.5);
  makeLamp(-2.85, FLOOR + 2.62, 1.9, 'lampu-serambi-utara', 0xffb45e, 5.5);
  makeLamp(1.1, FLOOR + 2.85, 0, 'lampu-aula', 0xffd9a8, 7);
  makeLamp(0.6, 1.9, -4.15, 'lampu-wudu', 0xffc98a, 4);

  // ---- tanaman halaman ----
  for (const [dx, dz, seed] of [[-4.35, 3.6, 401], [-4.35, -1.9, 407], [4.35, -3.3, 409]]) {
    cyl(prop, 0.19, 0.14, 0.34, mat(0xa0522d, 0.9), dx, 0.17, dz, 12);
    const plant = pottedPlant(seed, 1.2); plant.position.set(dx, 0.32, dz); prop.add(plant);
  }
  const bushN = shrub(419, 1.25); bushN.position.set(4.3, 0, 3.5); prop.add(bushN);
  const bushS = shrub(421, 1.1); bushS.position.set(-4.4, 0, 1.9); prop.add(bushS);
  const vine = hangingVine(431, 1.2); vine.position.set(-3.8, FLOOR + 2.7, 3.12); prop.add(vine);

  // ---- rumah Pak Wiryo di samping utara: sederhana, proporsional ----
  const wiryo = new THREE.Group(); wiryo.name = 'rumah-pak-wiryo';
  wiryo.position.set(0.9, 0, 6.9); g.add(wiryo); // dunia x 17,1 z 25,4, samping utara
  box(wiryo, 5.4, 0.07, 5.2, M.concrete, 0, 0.035, 0);                 // pelat halaman
  box(wiryo, 4.4, 2.85, 4.6, bumped(plasterTex, { color: 0xe6dcc2 }), 0.3, 1.425, 0);
  box(wiryo, 4.45, 0.42, 4.65, M.green, 0.3, 0.21, 0);                 // skirting
  // atap pelana genteng bubungan utara-selatan, overhang
  const slope = Math.atan2(1.25, 2.55);
  box(wiryo, Math.hypot(2.55, 1.25) + 0.1, 0.06, 5.25, M.tile, -1.02, 3.45, 0, 0, slope);
  box(wiryo, Math.hypot(2.55, 1.25) + 0.1, 0.06, 5.25, M.tile, 1.62, 3.45, 0, 0, -slope);
  box(wiryo, 0.16, 0.09, 5.3, mat(0x8a4430, 0.94), 0.3, 4.12, 0);
  for (const dz of [-2.32, 2.32]) {
    const shape = new THREE.Shape();
    shape.moveTo(-2.2, 0); shape.lineTo(2.2, 0); shape.lineTo(0, 1.22); shape.closePath();
    const tri = new THREE.Mesh(new THREE.ExtrudeGeometry(shape,
      { depth: 0.06, bevelEnabled: false }), M.wall);
    tri.position.set(0.3, 2.85, dz - 0.03);
    tri.castShadow = tri.receiveShadow = true; wiryo.add(tri);
  }
  // teras barat + tiang + bangku + pintu 2,1 m + jendela menyala
  box(wiryo, 1.5, 0.16, 4.6, M.tileFloor, -2.55, 0.08, 0);
  for (const dz of [-2.05, 2.05]) box(wiryo, 0.12, 2.35, 0.12, M.woodDark, -3.15, 1.33, dz);
  const porchRoof = box(wiryo, 1.85, 0.05, 4.95, M.tile, -2.62, 2.62, 0, 0, Math.atan2(0.34, 1.7));
  porchRoof.name = 'atap-teras-wiryo';
  box(wiryo, 0.07, 2.1, 0.95, M.greenDark, -1.93, 1.21, -0.9);         // pintu
  box(wiryo, 0.08, 0.75, 0.68, M.green, -1.94, 1.68, -0.9);
  cyl(wiryo, 0.03, 0.03, 0.05, M.gold, -2.0, 1.16, -0.55, 10).rotation.z = Math.PI / 2;
  const winW = box(wiryo, 0.05, 1.2, 0.95, M.glassWarm, -1.93, 1.62, 1.15);
  winW.castShadow = false;
  box(wiryo, 0.07, 1.28, 0.07, M.woodDark, -1.95, 1.62, 1.15);
  box(wiryo, 0.07, 0.07, 1.03, M.woodDark, -1.95, 1.62, 1.15);
  box(wiryo, 0.42, 0.06, 1.7, M.plank, -2.75, 0.58, 1.15);             // bangku teras
  for (const dz of [0.5, 1.8]) box(wiryo, 0.36, 0.42, 0.07, M.woodDark, -2.75, 0.34, dz);
  sandalPair(wiryo, -2.35, 0.185, -0.35, 0x2e4a6a);
  // jemuran samping + pot + kunci/sapu
  tube(wiryo, [-3.2, 1.55, -2.45], [-3.2, 1.55, -1.2], 0.014, mat(0xd8d2c4, 0.8));
  for (let i = 0; i < 3; i++)
    box(wiryo, 0.03, 0.72, 0.34, mat([0x7a9ac9, 0xe8e2d2, 0x3f6b4f][i], 0.95),
      -3.2, 1.17, -2.28 + i * 0.44);
  cyl(wiryo, 0.17, 0.13, 0.3, mat(0xa0522d, 0.9), -3.25, 0.15, 2.35, 12);
  const wp = pottedPlant(439, 1.1); wp.position.set(-3.25, 0.28, 2.35); wiryo.add(wp);
  const wlamp = new THREE.Group(); wlamp.name = 'lampu-rumah-wiryo';
  wlamp.position.set(-3.35, 2.32, -0.9); wiryo.add(wlamp);
  const wbulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xffe2b0, emissive: 0xffb45e,
      emissiveIntensity: night ? 3.8 : 2.4 }));
  wlamp.add(wbulb);
  const wlight = new THREE.PointLight(0xffb45e, night ? 8 : 6, 10, 1.85);
  wlamp.add(wlight);
  lamps.push({ g: wlamp, light: wlight, bulb: wbulb, base: night ? 8 : 6 });

  return { group: g, lamps, doorPivots, toa };
}
