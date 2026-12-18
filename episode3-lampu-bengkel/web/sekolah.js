// Sekolah dasar SDN DESA KEMANG + rumah Bu Tini (tahap 6 set v5,
// 17 Des 2026, still saja). Denah terkunci: SD di ujung gang selatan
// sisi barat, halaman luas berpagar, rumah Bu Tini sisi selatan gang
// samping sekolah. Ciri denah: gedung panjang dinding kuning pucat
// atap genteng, tiang bendera, papan nama sekolah, ring basket/ayunan,
// pohon besar di halaman. Papan berbunyi SDN DESA KEMANG (Galih hanya
// nama karakter, bukan nama desa).
// Scene: gang selatan sumbu z -29,5 dari jalan utama ke barat; halaman
// x -26,2..-12,5 z -30,6..-24,6; gedung x -26..-13 (13,0 m) dinding
// utara z -32,2 selatan z -38,2 (6,0 m), serambi utara; ruang kelas
// tengah x -22..-17 (5,0 m) interior terlihat; rumah Bu Tini pusat
// (-8,5, -34,6) menghadap utara ke gang.
// Aturan bos: proporsional (tokoh 1,75 m; pintu kelas 2,1 m, dinding
// 3,1 m, meja murid 0,62 m, ring basket 3,05 m, tiang bendera 6,8 m)
// + kapasitas halaman 12 tokoh berdiri DAN ruang kelas tengah 12 tokoh
// duduk di 6 meja ganda (bukti still sekolah-capacity + sekolah-kelas)
// + nol tembus. Bendera berkibar, ayunan, bel, lampu: fungsi frame.
import * as THREE from 'three';
import { plankTexture, bambooTexture, concreteTexture, plasterTexture,
  tileTexture, signTexture, curtainTexture, clockTexture, roadTexture,
  yardTexture } from './textures.js';
import { broadleafTree, acaciaTree, shrub, pottedPlant, farTree } from './vegetation.js';

const plankTex = plankTexture('#8a6844', '#6e5133', 7);
const bambooTex = bambooTexture(47);
const concreteTex = concreteTexture(41);
const plasterTex = plasterTexture(43);
const tileTex = tileTexture(11);
const roofTex = tileTex.clone(); roofTex.repeat.set(5, 2); roofTex.needsUpdate = true;
const alleyTex = roadTexture(23).clone();
alleyTex.wrapS = alleyTex.wrapT = THREE.RepeatWrapping;
alleyTex.repeat.set(3, 1); alleyTex.needsUpdate = true;
const yardTex = yardTexture(31).clone();
yardTex.wrapS = yardTex.wrapT = THREE.RepeatWrapping;
yardTex.repeat.set(3, 1.6); yardTex.needsUpdate = true;
const bumped = (tex, extra = {}) => new THREE.MeshStandardMaterial({
  map: tex, bumpMap: tex.userData.bump, bumpScale: 0.5, roughness: 0.93, ...extra });
const M = {
  plank: bumped(plankTex, { color: 0xa68d6c }),
  wood: new THREE.MeshStandardMaterial({ color: 0x7a5a38, roughness: 0.9 }),
  woodDark: new THREE.MeshStandardMaterial({ color: 0x4e3822, roughness: 0.92 }),
  bamboo: bumped(bambooTex, { color: 0xd8c49a, bumpScale: 0.35 }),
  concrete: bumped(concreteTex, { color: 0x9a9284, bumpScale: 0.6, roughness: 0.97 }),
  stone: bumped(concreteTex, { color: 0x8f887a, bumpScale: 0.7, roughness: 0.97 }),
  wallYellow: bumped(plasterTex, { color: 0xdcc98e, bumpScale: 0.45 }),
  wallCream: bumped(plasterTex, { color: 0xe2d4ae, bumpScale: 0.45 }),
  wallInner: bumped(plasterTex, { color: 0xcfc4a8, bumpScale: 0.35 }),
  greenBand: new THREE.MeshStandardMaterial({ color: 0x3f6b4a, roughness: 0.92 }),
  tile: new THREE.MeshStandardMaterial({ map: roofTex, bumpMap: tileTex.userData.bump,
    bumpScale: 1.0, color: 0xa87a5c, roughness: 0.94, side: THREE.DoubleSide }),
  metal: new THREE.MeshStandardMaterial({ color: 0xa8b0b4, roughness: 0.38, metalness: 0.65 }),
  steelDark: new THREE.MeshStandardMaterial({ color: 0x3c4148, roughness: 0.5, metalness: 0.6 }),
  rubber: new THREE.MeshStandardMaterial({ color: 0x1e2022, roughness: 0.96 }),
  board: new THREE.MeshStandardMaterial({ color: 0x274435, roughness: 0.9 }),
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
// Tekstur kanvas kecil khusus sekolah: papan tulis, poster abjad, jadwal.
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4; return t;
}
const boardTex = canvasTex(640, 256, (g, w, h) => {
  g.fillStyle = '#274435'; g.fillRect(0, 0, w, h);
  const r = rng(71);
  for (let i = 0; i < 90; i++) { // bekas hapusan kapur
    g.fillStyle = `rgba(240,244,238,${0.02 + r() * 0.05})`;
    g.fillRect(r() * w, r() * h, 30 + r() * 90, 3 + r() * 7);
  }
  g.fillStyle = 'rgba(246,248,242,0.94)'; g.textAlign = 'center';
  g.font = 'bold 44px sans-serif'; g.fillText('SELAMAT PAGI', w / 2, 62);
  g.font = '40px sans-serif';
  g.fillText('2 + 3 = 5', w / 2 - 150, 138);
  g.fillText('7 - 4 = 3', w / 2 + 150, 138);
  g.font = 'bold 42px sans-serif';
  g.fillText('a  b  c  d  e', w / 2, 212);
});
const alphabetTex = canvasTex(256, 340, (g, w, h) => {
  g.fillStyle = '#f2ead2'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#2e6b46'; g.fillRect(0, 0, w, 56);
  g.fillStyle = '#ffffff'; g.textAlign = 'center';
  g.font = 'bold 30px sans-serif'; g.fillText('ABJAD', w / 2, 39);
  const cols = ['#b83a2a', '#2a5a9c', '#2e6b46', '#d88a1e', '#7a3b8c', '#1e7a8c'];
  g.font = 'bold 52px sans-serif';
  'ABCDEFGHIJKL'.split('').forEach((ch, i) => {
    g.fillStyle = cols[i % cols.length];
    g.fillText(ch, 44 + (i % 3) * 84, 128 + Math.floor(i / 3) * 62);
  });
});
const piketTex = canvasTex(256, 340, (g, w, h) => {
  g.fillStyle = '#f6f0dc'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#1f4a6e'; g.fillRect(0, 0, w, 56);
  g.fillStyle = '#ffffff'; g.textAlign = 'center';
  g.font = 'bold 28px sans-serif'; g.fillText('JADWAL PIKET', w / 2, 38);
  g.fillStyle = '#33302a'; g.font = '24px sans-serif'; g.textAlign = 'left';
  ['Senin   Dimas', 'Selasa  Rani', 'Rabu    Bima', 'Kamis   Sinta',
   'Jumat   Dimas'].forEach((ln, i) => g.fillText(ln, 26, 104 + i * 46));
});
const noticeTex = canvasTex(256, 320, (g, w, h) => {
  g.fillStyle = '#efe6cc'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#8e3226'; g.fillRect(0, 0, w, 54);
  g.fillStyle = '#ffffff'; g.textAlign = 'center';
  g.font = 'bold 27px sans-serif'; g.fillText('PENGUMUMAN', w / 2, 37);
  g.fillStyle = '#3a362e'; g.font = '23px sans-serif';
  ['Besok upacara', 'jam 07.00 pagi.', '', 'Bawa buku', 'gambar ya!']
    .forEach((ln, i) => g.fillText(ln, w / 2, 102 + i * 40));
});

export const SEKOLAH = { x: -19.5, z: -35.2, yardY: 0.03, classY: 0.24,
  deskCols: [-20.85, -18.15], deskRows: [-36.15, -34.85, -33.55] };

// Sepeda ontel proporsional: roda r 0,34, sadel 0,92, stang 1,02.
function bicycle(parent, x, y, z, ry, paint) {
  const b = new THREE.Group(); b.position.set(x, y, z); b.rotation.y = ry;
  parent.add(b);
  const wheel = wz => {
    const w = new THREE.Group(); w.position.set(0, 0.34, wz); b.add(w);
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.032, 9, 26), M.rubber);
    tire.rotation.y = Math.PI / 2; tire.castShadow = true; w.add(tire);
    const hub = cyl(w, 0.035, 0.035, 0.07, M.metal, 0, 0, 0, 10);
    hub.rotation.z = Math.PI / 2;
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI;
      tube(w, [0, Math.sin(a) * 0.27, Math.cos(a) * 0.27],
        [0, -Math.sin(a) * 0.27, -Math.cos(a) * 0.27], 0.007, M.metal);
    }
  };
  wheel(0.52); wheel(-0.52);
  tube(b, [0, 0.34, 0.52], [0, 0.95, 0.38], 0.02, paint);   // garpu
  tube(b, [0, 0.92, 0.36], [0, 0.55, -0.02], 0.024, paint); // palang atas
  tube(b, [0, 0.55, -0.02], [0, 0.34, -0.52], 0.02, paint);
  tube(b, [0, 0.88, -0.3], [0, 0.34, -0.52], 0.018, paint);
  tube(b, [0, 0.88, -0.3], [0, 0.55, -0.02], 0.022, paint);
  tube(b, [-0.26, 1.02, 0.34], [0.26, 1.02, 0.34], 0.016, M.metal); // stang
  tube(b, [0, 0.92, 0.36], [0, 1.02, 0.34], 0.02, M.metal);
  box(b, 0.2, 0.05, 0.26, mat(0x4a3423, 0.85), 0, 0.94, -0.32);      // sadel
  box(b, 0.3, 0.03, 0.34, M.steelDark, 0, 0.72, -0.55);              // boncengan
  cyl(b, 0.09, 0.09, 0.04, M.steelDark, 0.05, 0.55, -0.02, 14).rotation.z = Math.PI / 2;
  tube(b, [0.05, 0.55, -0.02], [0.14, 0.38, 0.08], 0.014, M.metal);  // pedal
  tube(b, [-0.05, 0.55, -0.02], [-0.14, 0.72, -0.12], 0.014, M.metal);
  tube(b, [-0.04, 0.4, -0.2], [-0.22, 0.0, -0.3], 0.014, M.steelDark); // standar
  b.rotation.z = 0.045;
  return b;
}

export function buildSekolah(night) {
  const g = new THREE.Group(); g.name = 'sekolah-sdn-desa-kemang';
  const gang = new THREE.Group(); gang.name = 'gang-selatan';
  const gedung = new THREE.Group(); gedung.name = 'gedung-sekolah';
  const halaman = new THREE.Group(); halaman.name = 'halaman-sekolah';
  const kelas = new THREE.Group(); kelas.name = 'ruang-kelas-tengah';
  const rumah = new THREE.Group(); rumah.name = 'rumah-bu-tini';
  const prop = new THREE.Group(); prop.name = 'sekolah-prop';
  g.add(gang, gedung, halaman, kelas, rumah, prop);
  const R = rng(20261220);
  const lamps = [];
  const FY = SEKOLAH.classY;

  function lampAnchor(name, x, y, z, light, bulb, base) {
    const a = new THREE.Group(); a.name = name; a.position.set(x, y, z); g.add(a);
    lamps.push({ g: a, light, bulb, base });
    return a;
  }
  function hangingLamp(parent, name, x, y, z, base, real = true) {
    const lg = new THREE.Group(); lg.name = name; lg.position.set(x, y, z);
    parent.add(lg);
    tube(lg, [0, 0.34, 0], [0, 0.02, 0], 0.011, mat(0x2a2a2e, 0.7));
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.17, 16, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x2e4a3a, roughness: 0.55,
        side: THREE.DoubleSide }));
    shade.position.y = -0.03; shade.castShadow = true; lg.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xffe2b0, emissive: 0xffb45e,
        emissiveIntensity: night ? 4.0 : 2.4 }));
    bulb.position.y = -0.12; lg.add(bulb);
    let light = { intensity: base };
    if (real) {
      light = new THREE.PointLight(0xffb45e, base, 11, 1.85);
      light.position.y = -0.17; lg.add(light);
    }
    lampAnchor('lampu-sekolah-anchor', x, y - 0.12, z, light, bulb, base);
    return lg;
  }
  // Pagar bambu garis lurus dengan celah gerbang (rentang t 0..1).
  function fenceLine(parent, ax, az, bx, bz, gaps = []) {
    const len = Math.hypot(bx - ax, bz - az);
    const ux = (bx - ax) / len, uz = (bz - az) / len;
    const inGap = t => gaps.some(([a, b]) => t > a && t < b);
    for (let d = 0; d <= len; d += 0.9) {
      if (inGap(d / len)) continue;
      box(parent, 0.09, 0.95, 0.09, M.bamboo, ax + ux * d, 0.475, az + uz * d);
    }
    const cuts = [0, ...gaps.flat(), 1].sort((a, b) => a - b);
    for (const y of [0.35, 0.8]) {
      for (let i = 0; i < cuts.length; i += 2) {
        const a = cuts[i] * len, b = cuts[i + 1] * len;
        if (b - a < 0.2) continue;
        tube(parent, [ax + ux * a, y, az + uz * a], [ax + ux * b, y, az + uz * b],
          0.032, M.bamboo);
      }
    }
    for (const [a, b] of gaps) for (const t of [a, b]) {
      const px = ax + ux * t * len, pz = az + uz * t * len;
      box(parent, 0.13, 1.18, 0.13, M.woodDark, px, 0.59, pz);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.12, 4), mat(0x8a4a30));
      cap.position.set(px, 1.24, pz); cap.rotation.y = Math.PI / 4; parent.add(cap);
    }
  }

  // ---- gang selatan: jalan tanah + pagar dua sisi koridor bersih ----
  const alley = new THREE.Mesh(new THREE.PlaneGeometry(10.6, 3.4),
    new THREE.MeshStandardMaterial({ map: alleyTex, bumpMap: roadTexture(23).userData.bump,
      bumpScale: 0.4, roughness: 0.97 }));
  alley.rotation.x = -Math.PI / 2; alley.position.set(-7.6, 0.012, -29.5);
  alley.receiveShadow = true; gang.add(alley);
  fenceLine(gang, -12.5, -27.8, -3.4, -27.8);
  fenceLine(gang, -12.5, -31.2, -3.4, -31.2, [[0.352, 0.527]]); // gerbang Bu Tini
  // lampu gang tengah (palsu, hemat PointLight) + tiang
  cyl(gang, 0.045, 0.055, 2.7, M.woodDark, -11.6, 1.35, -28.15, 10);
  hangingLamp(gang, 'lampu-gang-sekolah', -11.6, 2.78, -28.45, 3.2, false);
  for (const [x, z, s] of [[-5.2, -27.35, 0.9], [-10.8, -27.3, 1.0],
      [-4.3, -31.65, 0.85], [-11.9, -31.7, 0.95]]) {
    const sh = shrub(1200 + x * 7 + z, s); sh.position.set(x, 0, z); gang.add(sh);
  }

  // ---- halaman sekolah: tanah padat, pagar, gerbang timur ----
  const yard = new THREE.Mesh(new THREE.PlaneGeometry(13.7, 6.0),
    new THREE.MeshStandardMaterial({ map: yardTex, roughness: 0.98,
      color: 0xbfae92 }));
  yard.rotation.x = -Math.PI / 2; yard.position.set(-19.35, SEKOLAH.yardY, -27.6);
  yard.receiveShadow = true; halaman.add(yard);
  fenceLine(halaman, -26.2, -24.6, -12.5, -24.6);
  fenceLine(halaman, -26.2, -30.6, -26.2, -24.6);
  fenceLine(halaman, -12.5, -30.6, -12.5, -24.6, [[0, 0.467]]); // gerbang dari gang
  // papan pengumuman dekat gerbang
  const notice = new THREE.Group(); notice.name = 'papan-pengumuman';
  notice.position.set(-13.05, 0, -27.15); notice.rotation.y = 0.5; halaman.add(notice);
  for (const px of [-0.42, 0.42]) box(notice, 0.08, 1.55, 0.08, M.woodDark, px, 0.78, 0);
  box(notice, 1.15, 0.95, 0.06, M.plank, 0, 1.42, 0);
  box(notice, 1.3, 0.06, 0.3, M.tile, 0, 1.96, 0.04, 0, 0, 0.18);
  const noticePlane = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.78),
    new THREE.MeshStandardMaterial({ map: noticeTex, roughness: 0.9,
      emissive: 0xffffff, emissiveMap: noticeTex, emissiveIntensity: night ? 0.15 : 0 }));
  noticePlane.position.set(0, 1.42, 0.04); notice.add(noticePlane);
  // lampu halaman dekat gerbang (palsu)
  cyl(halaman, 0.045, 0.055, 2.9, M.woodDark, -13.1, 1.45, -26.3, 10);
  hangingLamp(halaman, 'lampu-halaman-sekolah', -13.1, 2.98, -26.3, 3.4, false);

  // ---- tiang bendera + bendera merah putih berkibar (fungsi frame) ----
  const flagGrp = new THREE.Group(); flagGrp.name = 'tiang-bendera';
  flagGrp.position.set(-19.5, 0, -27.9); halaman.add(flagGrp);
  box(flagGrp, 0.85, 0.32, 0.85, M.concrete, 0, 0.16, 0);
  box(flagGrp, 0.6, 0.3, 0.6, M.stone, 0, 0.45, 0);
  cyl(flagGrp, 0.035, 0.05, 6.8, M.metal, 0, 3.4 + 0.55, 0, 12);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10),
    mat(0xc8a038, 0.4)); finial.position.y = 7.42; flagGrp.add(finial);
  tube(flagGrp, [0.07, 7.25, 0], [0.07, 1.15, 0], 0.008, mat(0xd8d2c2, 0.9)); // tali
  const flagGeo = new THREE.PlaneGeometry(1.5, 1.0, 24, 10);
  flagGeo.translate(0.75, 0, 0); // tepi kiri di tiang
  const flagBase = flagGeo.attributes.position.array.slice();
  const flagMat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide,
    roughness: 0.9, vertexColors: true });
  { // merah atas, putih bawah per vertex
    const pos = flagGeo.attributes.position, cols = [];
    const red = new THREE.Color(0xc02828), white = new THREE.Color(0xf4f0e6);
    for (let i = 0; i < pos.count; i++) {
      const c = pos.getY(i) > 0 ? red : white;
      cols.push(c.r, c.g, c.b);
    }
    flagGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  }
  const flag = new THREE.Mesh(flagGeo, flagMat);
  flag.position.set(0.05, 6.72, 0); flag.castShadow = true; flagGrp.add(flag);

  // ---- ring basket timur + ayunan barat + engklek + bangku ----
  const hoop = new THREE.Group(); hoop.name = 'ring-basket';
  hoop.position.set(-25.75, 0, -28.6); hoop.rotation.y = Math.PI; halaman.add(hoop);
  cyl(hoop, 0.05, 0.06, 3.5, M.steelDark, 0, 1.75, 0, 12);
  tube(hoop, [0, 3.42, 0], [-0.55, 3.42, 0], 0.035, M.steelDark);
  box(hoop, 0.05, 0.75, 1.05, mat(0xe8e2d2, 0.85), -0.58, 3.28, 0);
  box(hoop, 0.02, 0.42, 0.56, mat(0xb83a2a, 0.85), -0.615, 3.18, 0);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.018, 8, 22),
    mat(0xc8541e, 0.5));
  rim.rotation.x = Math.PI / 2; rim.position.set(-0.86, 3.05, 0);
  rim.castShadow = true; hoop.add(rim);
  for (let i = 0; i < 8; i++) { // jaring sederhana
    const a = i / 8 * Math.PI * 2;
    tube(hoop, [-0.86 + Math.cos(a) * 0.21, 3.04, Math.sin(a) * 0.21],
      [-0.86 + Math.cos(a + 0.5) * 0.13, 2.68, Math.sin(a + 0.5) * 0.13],
      0.007, mat(0xe8e2d2, 0.95));
  }
  const swing = new THREE.Group(); swing.name = 'ayunan';
  swing.position.set(-24.9, 0, -26.9); halaman.add(swing);
  for (const sx of [-1.35, 1.35]) {
    tube(swing, [sx, 0, -0.55], [sx, 2.25, 0], 0.04, M.steelDark);
    tube(swing, [sx, 0, 0.55], [sx, 2.25, 0], 0.04, M.steelDark);
  }
  tube(swing, [-1.45, 2.28, 0], [1.45, 2.28, 0], 0.04, M.steelDark);
  const swingSeats = [];
  for (const sx of [-0.68, 0.68]) {
    const seat = new THREE.Group(); seat.position.set(sx, 2.28, 0); swing.add(seat);
    tube(seat, [-0.24, 0, 0], [-0.24, -1.62, 0], 0.011, M.metal);
    tube(seat, [0.24, 0, 0], [0.24, -1.62, 0], 0.011, M.metal);
    box(seat, 0.58, 0.05, 0.3, M.plank, 0, -1.66, 0);
    swingSeats.push(seat);
  }
  // engklek kapur di tanah halaman
  const hop = new THREE.Group(); hop.name = 'engklek';
  hop.position.set(-16.3, SEKOLAH.yardY + 0.008, -27.2); hop.rotation.y = 0.35;
  halaman.add(hop);
  const chalk = mat(0xe9e4d4, 0.98);
  const cell = (cx, cz, w = 0.52, d = 0.52) => {
    box(hop, w, 0.012, 0.045, chalk, cx, 0, cz - d / 2).castShadow = false;
    box(hop, w, 0.012, 0.045, chalk, cx, 0, cz + d / 2).castShadow = false;
    box(hop, 0.045, 0.012, d, chalk, cx - w / 2, 0, cz).castShadow = false;
    box(hop, 0.045, 0.012, d, chalk, cx + w / 2, 0, cz).castShadow = false;
  };
  cell(0, 0.85); cell(0, 0.3); cell(-0.28, -0.25); cell(0.28, -0.25);
  cell(0, -0.8); cell(0, -1.35, 0.8, 0.5);
  // bangku halaman + rak sepeda dekat gerbang
  for (const [bx, bz, ry] of [[-14.6, -25.35, 0], [-24.2, -25.35, 0]]) {
    const bench = new THREE.Group(); bench.position.set(bx, 0, bz);
    bench.rotation.y = ry; halaman.add(bench);
    box(bench, 1.7, 0.07, 0.42, M.plank, 0, 0.45, 0);
    box(bench, 1.7, 0.3, 0.06, M.plank, 0, 0.78, -0.2, 0, 0, -0.12);
    for (const lx of [-0.72, 0.72]) box(bench, 0.09, 0.45, 0.38, M.woodDark, lx, 0.22, 0);
  }
  const rack = new THREE.Group(); rack.name = 'rak-sepeda';
  rack.position.set(-13.35, SEKOLAH.yardY, -29.9); halaman.add(rack);
  tube(rack, [0, 0.55, -1.5], [0, 0.55, 1.5], 0.03, M.steelDark);
  for (const rz of [-1.5, 0, 1.5]) tube(rack, [0, 0, rz], [0, 0.55, rz], 0.03, M.steelDark);
  bicycle(rack, -0.42, 0, -0.95, Math.PI / 2, mat(0x2a5a9c, 0.5));
  bicycle(rack, -0.42, 0, 0.05, Math.PI / 2, mat(0xb83a2a, 0.5));
  bicycle(rack, -0.42, 0, 1.05, Math.PI / 2, mat(0x2e6b46, 0.5));

  // ---- gedung: platform, dinding, serambi, atap genteng ----
  box(gedung, 13.4, 0.24, 6.4, M.concrete, -19.5, 0.12, -35.2).castShadow = false;
  box(gedung, 13.4, 0.18, 1.75, M.concrete, -19.5, 0.09, -31.35).castShadow = false;
  for (let i = 0; i < 3; i++) // tangga serambi tengah
    box(gedung, 2.4, 0.08, 0.34, M.stone, -19.5, 0.04 + i * 0.07, -30.32 + i * 0.3);
  box(gedung, 13.0, 3.1, 0.18, M.wallYellow, -19.5, FY + 1.55, -38.11); // selatan
  box(gedung, 0.18, 3.1, 6.0, M.wallYellow, -25.91, FY + 1.55, -35.2); // barat
  box(gedung, 0.18, 3.1, 6.0, M.wallYellow, -13.09, FY + 1.55, -35.2); // timur
  box(gedung, 0.14, 3.1, 5.7, M.wallInner, -22.0, FY + 1.55, -35.2);   // sekat
  box(gedung, 0.14, 3.1, 5.7, M.wallInner, -17.0, FY + 1.55, -35.2);
  // pita hijau bawah dinding luar (ciri sekolah dasar)
  box(gedung, 13.02, 0.85, 0.05, M.greenBand, -19.5, FY + 0.425, -38.0);
  // dinding utara bersegmen: bukaan pintu/jendela per kelas
  const openings = [ // [x0, x1, jenis]
    [-25.55, -24.45, 'winW'], [-24.4, -23.3, 'winW'], [-23.1, -22.2, 'doorW'],
    [-21.65, -20.35, 'winM'], [-20.45, -18.55, 'doorM'], [-18.65, -17.35, 'winM'],
    [-16.8, -15.9, 'doorE'], [-15.7, -14.6, 'winE'], [-14.55, -13.45, 'winE'],
  ];
  const NZ = -32.2;
  box(gedung, 13.0, 0.92, 0.18, M.wallYellow, -19.5, FY + 2.64, NZ); // band atas
  { // band bawah (di bawah jendela), terputus di pintu
    const cuts = [-26, ...openings.filter(o => o[2].startsWith('door'))
      .flatMap(o => [o[0], o[1]]), -13].sort((a, b) => a - b);
    for (let i = 0; i < cuts.length; i += 2) {
      const a = cuts[i], b = cuts[i + 1];
      if (b - a < 0.05) continue;
      box(gedung, b - a, 0.78, 0.18, M.wallYellow, (a + b) / 2, FY + 0.39, NZ);
      box(gedung, b - a, 0.78, 0.05, M.greenBand, (a + b) / 2, FY + 0.39, NZ + 0.1);
    }
    // segmen tengah antar bukaan (y 1,02..2,42)
    const mid = [-26, ...openings.flatMap(o => [o[0], o[1]]), -13]
      .sort((a, b) => a - b);
    for (let i = 0; i < mid.length; i += 2) {
      const a = mid[i], b = mid[i + 1];
      if (b - a < 0.04) continue;
      box(gedung, b - a, 1.4, 0.18, M.wallYellow, (a + b) / 2, FY + 1.48, NZ);
    }
    // ambang atas pintu (2,34..2,42 tipis tertutup band atas mulai 2,42)
    for (const [a, b, kind] of openings) if (kind.startsWith('door'))
      box(gedung, b - a, 0.1, 0.18, M.wallYellow, (a + b) / 2, FY + 2.13, NZ);
  }
  const curtain = curtainTexture();
  const doorPivots = [];
  for (const [a, b, kind] of openings) {
    const cx = (a + b) / 2, w = b - a;
    if (kind.startsWith('win')) {
      const mid = kind === 'winM';
      box(gedung, w + 0.1, 0.09, 0.24, M.woodDark, cx, FY + 2.2, NZ);
      box(gedung, w + 0.14, 0.07, 0.3, M.woodDark, cx, FY + 0.76, NZ);
      for (const s of [-1, 1])
        box(gedung, 0.09, 1.42, 0.22, M.woodDark, cx + s * (w / 2 + 0.02), FY + 1.48, NZ);
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.06, 1.32),
        mid ? new THREE.MeshStandardMaterial({ color: 0xffd9a0, transparent: true,
            opacity: 0.16, roughness: 0.15, emissive: 0xffb45e,
            emissiveIntensity: night ? 0.12 : 0.05, side: THREE.DoubleSide,
            depthWrite: false })
          : new THREE.MeshStandardMaterial({ map: curtain, roughness: 0.4,
              emissive: 0xffb45e, emissiveMap: curtain,
              emissiveIntensity: night ? (kind === 'winW' ? 0.55 : 0.3) : 0.15 }));
      glass.position.set(cx, FY + 1.48, NZ); gedung.add(glass);
      box(gedung, 0.05, 1.32, 0.05, M.woodDark, cx, FY + 1.48, NZ + 0.02);
      box(gedung, w - 0.06, 0.05, 0.05, M.woodDark, cx, FY + 1.48, NZ + 0.02);
      if (mid) for (const s of [-1, 1]) { // daun jendela terbuka ke serambi
        const sh = box(gedung, w / 2 - 0.04, 1.3, 0.04, M.plank,
          cx + s * (w / 2 + 0.3), FY + 1.48, NZ + 0.22, s * 1.28);
        sh.castShadow = true;
      }
    } else if (kind === 'doorM') {
      for (const s of [-1, 1]) { // pintu ganda terbuka ke dalam kelas
        const pivot = new THREE.Group();
        pivot.position.set(cx + s * w / 2, FY, NZ); gedung.add(pivot);
        const leaf = box(pivot, w / 2 - 0.03, 2.08, 0.055,
          bumped(plankTex, { color: 0x8a6a48 }), -s * (w / 4), 1.04, 0);
        box(pivot, w / 2 - 0.2, 0.5, 0.03, M.woodDark, -s * (w / 4), 1.62, 0.04);
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), M.metal);
        knob.position.set(-s * (w / 2 - 0.14), 1.02, 0.07); pivot.add(knob);
        pivot.rotation.y = -s * 2.35; // terbuka lebar ke dalam, menempel dinding dalam
        pivot.userData.side = s;
        doorPivots.push(pivot);
        leaf.castShadow = true;
      }
      box(gedung, w + 0.12, 0.1, 0.26, M.woodDark, cx, FY + 2.13, NZ);
    } else { // pintu kelas samping tertutup
      box(gedung, w, 2.1, 0.07, bumped(plankTex, { color: 0x8a6a48 }),
        cx, FY + 1.05, NZ);
      box(gedung, w + 0.12, 0.1, 0.26, M.woodDark, cx, FY + 2.13, NZ);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), M.metal);
      knob.position.set(cx + w / 2 - 0.14, FY + 1.02, NZ + 0.08); gedung.add(knob);
    }
  }
  // serambi: tiang + balok + papan nama SDN DESA KEMANG di fascia
  for (const px of [-25.7, -23.1, -20.5, -17.9, -15.3, -13.2])
    box(gedung, 0.14, 3.05, 0.14, M.woodDark, px, FY + 1.52, -30.75);
  box(gedung, 13.2, 0.16, 0.14, M.woodDark, -19.5, FY + 3.02, -30.75);
  const signTex = signTexture('SDN DESA KEMANG', 'SEKOLAH DASAR NEGERI',
    '#1f5a3a', '#ffffff');
  const sign = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.88, 0.07),
    [M.woodDark, M.woodDark, M.woodDark, M.woodDark,
     new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.8,
       emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: night ? 0.36 : 0 }),
     M.woodDark]);
  sign.position.set(-19.5, FY + 2.62, -30.6); sign.castShadow = true;
  sign.name = 'papan-sdn-desa-kemang'; gedung.add(sign);
  // bel sekolah tergantung di tiang serambi timur
  const bellPivot = new THREE.Group(); bellPivot.name = 'bel-sekolah';
  bellPivot.position.set(-13.2, FY + 2.72, -30.55); gedung.add(bellPivot);
  tube(bellPivot, [0, 0.3, 0], [0, 0, 0], 0.012, mat(0x8a6a3a, 0.9));
  const bell = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.2, 16, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xc8a038, roughness: 0.35,
      metalness: 0.7, side: THREE.DoubleSide }));
  bell.position.y = -0.12; bell.castShadow = true; bellPivot.add(bell);
  const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), M.steelDark);
  clapper.position.y = -0.24; bellPivot.add(clapper);
  // lampu serambi dua titik hangat
  hangingLamp(gedung, 'lampu-serambi-barat', -23.4, FY + 2.82, -31.15, night ? 5.4 : 3.6);
  hangingLamp(gedung, 'lampu-serambi-timur', -15.6, FY + 2.82, -31.15, night ? 5.4 : 3.6);
  // atap genteng pelana bubungan sumbu x + gable ujung + lisplang
  const roofN = box(gedung, 14.4, 0.07, 5.4, M.tile, -19.5, 4.26, -32.68, 0, 0, 0.248);
  const roofS = box(gedung, 14.4, 0.07, 5.4, M.tile, -19.5, 4.26, -37.72, 0, 0, -0.248);
  roofN.castShadow = roofS.castShadow = true;
  box(gedung, 14.5, 0.1, 0.26, M.woodDark, -19.5, 4.94, -35.2);
  box(gedung, 14.4, 0.22, 0.07, M.woodDark, -19.5, 3.58, -30.12);
  box(gedung, 14.4, 0.22, 0.07, M.woodDark, -19.5, 3.58, -40.28);
  for (const gx of [-26.0, -13.0]) {
    const shape = new THREE.Shape();
    shape.moveTo(-3.0, 0); shape.lineTo(3.0, 0); shape.lineTo(0, 1.56);
    shape.closePath();
    const gab = new THREE.Mesh(new THREE.ExtrudeGeometry(shape,
      { depth: 0.14, bevelEnabled: false }), M.wallYellow);
    gab.rotation.y = Math.PI / 2;
    gab.position.set(gx + (gx < -19 ? 0.07 : -0.07), FY + 3.1, -35.2);
    gab.castShadow = gab.receiveShadow = true; gedung.add(gab);
  }
  for (let i = 0; i < 9; i++) // kasau bawah eave utara
    box(gedung, 0.09, 0.09, 1.7, M.wood, -25.6 + i * 1.53, 3.72, -30.85, 0, 0, 0.248);

  // ---- interior ruang kelas tengah ----
  const floorK = box(kelas, 4.9, 0.05, 5.7, M.plank, -19.5, FY + 0.025, -35.2);
  floorK.castShadow = false;
  box(kelas, 4.9, 0.06, 5.7, M.wallInner, -19.5, FY + 3.06, -35.2).castShadow = false;
  for (let i = 0; i < 4; i++)
    box(kelas, 4.9, 0.12, 0.12, M.woodDark, -19.5, FY + 2.98, -37.6 + i * 1.6);
  // dinding dalam: krem + pita hijau bawah (selatan + sekat)
  const innerWall = (w, x, z, ry) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, 3.1), M.wallInner);
    p.position.set(x, FY + 1.55, z); p.rotation.y = ry; p.receiveShadow = true;
    kelas.add(p);
    const band = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.95), M.greenBand);
    band.position.set(x, FY + 0.475, z); band.rotation.y = ry;
    band.translateZ(0.012); kelas.add(band);
  };
  innerWall(4.9, -19.5, -38.0, 0);
  innerWall(5.7, -21.91, -35.2, Math.PI / 2);
  innerWall(5.7, -17.09, -35.2, -Math.PI / 2);
  // papan tulis hijau + tulisan kapur + bingkai + penghapus/kapur
  box(kelas, 3.55, 1.42, 0.07, M.woodDark, -19.5, FY + 1.9, -37.96);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(3.35, 1.24),
    new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.92,
      emissive: 0xffffff, emissiveMap: boardTex, emissiveIntensity: night ? 0.22 : 0 }));
  board.position.set(-19.5, FY + 1.9, -37.92); kelas.add(board);
  box(kelas, 3.4, 0.05, 0.12, M.wood, -19.5, FY + 1.18, -37.9);
  box(kelas, 0.16, 0.045, 0.06, mat(0x8a4a3a, 0.9), -20.9, FY + 1.23, -37.9);
  box(kelas, 0.09, 0.025, 0.025, mat(0xf4f0e6, 0.95), -18.2, FY + 1.22, -37.9);
  // jam dinding di atas papan + poster abjad timur + jadwal piket barat
  const clockTex = clockTexture();
  const clock = new THREE.Mesh(new THREE.CircleGeometry(0.21, 28),
    new THREE.MeshStandardMaterial({ map: clockTex, roughness: 0.7,
      emissive: 0xffffff, emissiveMap: clockTex, emissiveIntensity: night ? 0.25 : 0 }));
  clock.position.set(-19.5, FY + 2.68, -37.97); kelas.add(clock);
  const poster = (tex, x, z, ry) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.82),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9,
        emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: night ? 0.18 : 0 }));
    p.position.set(x, FY + 1.85, z); p.rotation.y = ry; kelas.add(p);
  };
  poster(alphabetTex, -17.16, -36.3, -Math.PI / 2);
  poster(piketTex, -21.84, -36.3, Math.PI / 2);
  // meja guru + kursi + buku + bel meja + globe
  const tDesk = new THREE.Group(); tDesk.name = 'meja-guru';
  tDesk.position.set(-19.5, FY, -37.15); kelas.add(tDesk);
  box(tDesk, 1.45, 0.07, 0.62, M.plank, 0, 0.74, 0);
  box(tDesk, 1.35, 0.62, 0.52, M.wood, 0, 0.38, 0);
  for (const dx of [-0.34, 0.34]) box(tDesk, 0.56, 0.16, 0.03, M.woodDark, dx, 0.52, 0.275);
  box(tDesk, 0.34, 0.05, 0.26, mat(0xb83a2a, 0.85), -0.42, 0.8, 0.05, 0.15);
  box(tDesk, 0.3, 0.045, 0.24, mat(0x2a5a9c, 0.85), -0.4, 0.85, 0.04, -0.1);
  box(tDesk, 0.4, 0.02, 0.3, mat(0xf2ead8, 0.95), 0.12, 0.79, 0.08, 0.06);
  const tBell = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    mat(0xc8a038, 0.35));
  tBell.position.set(0.52, 0.78, -0.12); kelas.add(tBell);
  tBell.position.add(tDesk.position);
  box(kelas, 0.46, 0.05, 0.44, M.plank, -19.5, FY + 0.46, -37.72);
  box(kelas, 0.46, 0.5, 0.05, M.plank, -19.5, FY + 0.78, -37.93);
  for (const [lx, lz] of [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]])
    box(kelas, 0.06, 0.46, 0.06, M.woodDark, -19.5 + lx, FY + 0.23, -37.72 + lz);
  const globe = new THREE.Group(); globe.position.set(-21.35, FY, -37.3); kelas.add(globe);
  cyl(globe, 0.16, 0.2, 0.05, M.woodDark, 0, 0.72, 0, 14);
  cyl(globe, 0.025, 0.025, 0.72, M.woodDark, 0, 0.36, 0, 8);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.21, 20, 14),
    mat(0x3a6ea8, 0.6));
  ball.position.y = 0.98; ball.rotation.z = 0.41; ball.castShadow = true; globe.add(ball);
  for (const [gx, gy, gz, s] of [[0.1, 1.06, 0.16, 0.09], [-0.13, 0.9, 0.14, 0.07],
      [0.02, 0.84, -0.18, 0.08]]) {
    const land = new THREE.Mesh(new THREE.SphereGeometry(s, 10, 8), mat(0x4a8a4e, 0.8));
    land.position.set(gx, gy, gz); land.scale.set(1, 0.55, 1); globe.add(land);
  }
  // lemari buku sudut tenggara kelas
  const cabinet = new THREE.Group(); cabinet.position.set(-17.55, FY, -37.55);
  kelas.add(cabinet);
  box(cabinet, 0.75, 1.7, 0.42, M.wood, 0, 0.85, 0);
  for (let lvl = 0; lvl < 3; lvl++) {
    box(cabinet, 0.68, 0.04, 0.36, M.plank, 0, 0.42 + lvl * 0.48, 0.04);
    for (let i = 0; i < 6; i++)
      box(cabinet, 0.07, 0.3, 0.24,
        mat([0xb83a2a, 0x2a5a9c, 0x2e6b46, 0xd88a1e, 0x7a3b8c][(lvl + i) % 5], 0.85),
        -0.26 + i * 0.105, 0.6 + lvl * 0.48, 0.05, (R() - 0.5) * 0.05);
  }
  // 6 meja ganda murid + 12 kursi (kapasitas duduk 12) + buku di meja
  const bookCols = [0xb83a2a, 0x2a5a9c, 0x2e6b46, 0xd88a1e, 0x7a3b8c, 0x1e7a8c];
  SEKOLAH.deskCols.forEach((dx, ci) => {
    SEKOLAH.deskRows.forEach((dz, ri) => {
      const desk = new THREE.Group(); desk.name = 'meja-murid';
      desk.position.set(dx, FY, dz); kelas.add(desk);
      box(desk, 1.5, 0.06, 0.48, M.plank, 0, 0.62, 0);
      box(desk, 1.38, 0.16, 0.4, M.wood, 0, 0.5, 0);
      for (const [lx, lz] of [[-0.68, -0.18], [0.68, -0.18], [-0.68, 0.18], [0.68, 0.18]])
        box(desk, 0.07, 0.6, 0.07, M.woodDark, lx, 0.3, lz);
      for (const s of [-1, 1]) { // buku + pensil tiap tempat duduk
        box(desk, 0.3, 0.035, 0.22, mat(bookCols[(ci * 3 + ri + (s > 0 ? 2 : 0)) % 6], 0.85),
          s * 0.38, 0.67, 0.02, (R() - 0.5) * 0.3);
        tube(desk, [s * 0.38 - 0.1, 0.665, 0.17], [s * 0.38 + 0.1, 0.665, 0.15],
          0.008, mat(0xd8a02a, 0.8));
        // kursi di sisi utara meja, menghadap papan (selatan)
        const chair = new THREE.Group();
        chair.position.set(dx + s * 0.38, FY, dz + 0.52); kelas.add(chair);
        box(chair, 0.42, 0.05, 0.4, M.plank, 0, 0.38, 0);
        box(chair, 0.42, 0.42, 0.045, M.plank, 0, 0.66, 0.2);
        for (const [lx, lz] of [[-0.18, -0.16], [0.18, -0.16], [-0.18, 0.16], [0.18, 0.16]])
          box(chair, 0.055, 0.38, 0.055, M.woodDark, lx, 0.19, lz);
      }
    });
  });
  hangingLamp(kelas, 'lampu-kelas', -19.5, FY + 2.86, -35.2, night ? 4.6 : 3.6);
  // pot tanaman serambi + sapu + ember sudut
  for (const px of [-25.2, -13.8]) {
    const pot = pottedPlant(1500 + px * 3, 1.0);
    pot.position.set(px, FY, -31.0); gedung.add(pot);
  }
  tube(prop, [-13.45, FY + 0.02, -31.6], [-13.6, FY + 1.3, -31.72], 0.02, M.bamboo);
  const broomHead = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 10),
    mat(0xb39a5e, 0.98));
  broomHead.position.set(-13.43, FY + 0.2, -31.58); broomHead.rotation.z = 0.1;
  broomHead.castShadow = true; prop.add(broomHead);
  cyl(prop, 0.19, 0.145, 0.32, M.metal, -25.55, FY + 0.16, -31.55, 16);

  // ---- rumah Bu Tini sisi selatan gang, menghadap utara ----
  const TX = -8.5, TZ = -34.6;
  box(rumah, 5.9, 0.22, 4.9, M.stone, TX, 0.11, TZ);
  box(rumah, 5.6, 2.9, 4.6, bumped(plasterTex, { color: 0xe4d6b8, bumpScale: 0.45 }),
    TX, 1.67, TZ);
  for (const s of [-1, 1]) { // atap pelana bubungan sumbu x
    const slab = box(rumah, 6.5, 0.07, 3.15, M.tile, TX, 3.72, TZ + s * 1.28,
      0, 0, s * 0.44);
    slab.castShadow = true;
    const shape = new THREE.Shape();
    shape.moveTo(-2.3, 0); shape.lineTo(2.3, 0); shape.lineTo(0, 1.18);
    shape.closePath();
    const gab = new THREE.Mesh(new THREE.ExtrudeGeometry(shape,
      { depth: 0.12, bevelEnabled: false }), M.wallCream);
    gab.rotation.y = Math.PI / 2;
    gab.position.set(TX + s * 2.74, 3.12, TZ);
    gab.castShadow = gab.receiveShadow = true; rumah.add(gab);
  }
  box(rumah, 6.55, 0.09, 0.24, M.woodDark, TX, 4.32, TZ);
  // pintu utara 0,95 x 2,1 + jendela menyala bergorden + jendela redup
  box(rumah, 1.09, 2.24, 0.1, M.woodDark, TX - 1.1, 1.34, TZ + 2.31);
  box(rumah, 0.95, 2.1, 0.07, bumped(plankTex, { color: 0x9a7a52 }),
    TX - 1.1, 1.27, TZ + 2.34);
  const tKnob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), M.metal);
  tKnob.position.set(TX - 0.76, 1.25, TZ + 2.4); rumah.add(tKnob);
  for (const [wx, lit] of [[TX + 0.9, true], [TX + 2.05, false]]) {
    box(rumah, 1.02, 1.32, 0.09, M.woodDark, wx, 1.68, TZ + 2.31);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.2),
      lit ? new THREE.MeshStandardMaterial({ map: curtain, roughness: 0.4,
          emissive: 0xffb45e, emissiveMap: curtain, emissiveIntensity: night ? 0.85 : 0.25 })
        : new THREE.MeshStandardMaterial({ color: 0x1c2a3e, roughness: 0.3,
            emissive: 0x35507a, emissiveIntensity: night ? 0.22 : 0.05 }));
    glass.position.set(wx, 1.68, TZ + 2.37); rumah.add(glass);
    box(rumah, 0.05, 1.2, 0.04, M.woodDark, wx, 1.68, TZ + 2.39);
    box(rumah, 0.9, 0.05, 0.04, M.woodDark, wx, 1.68, TZ + 2.39);
  }
  // teras utara + tiang + kanopi + bangku + pot + lampu + sepeda ontel
  box(rumah, 4.8, 0.14, 1.3, M.stone, TX, 0.07, TZ + 2.95).castShadow = false;
  for (const px of [TX - 2.2, TX + 2.2])
    box(rumah, 0.11, 2.35, 0.11, M.woodDark, px, 1.3, TZ + 3.5);
  box(rumah, 5.1, 0.06, 1.6, M.tile, TX, 2.62, TZ + 3.05, 0, 0, 0.24);
  box(rumah, 1.5, 0.08, 0.36, M.plank, TX + 1.15, 0.48, TZ + 2.75);
  box(rumah, 0.09, 0.42, 0.32, M.woodDark, TX + 0.55, 0.25, TZ + 2.75);
  box(rumah, 0.09, 0.42, 0.32, M.woodDark, TX + 1.75, 0.25, TZ + 2.75);
  for (const px of [TX - 2.5, TX + 2.55]) {
    const pot = pottedPlant(1700 + px * 9, 0.95);
    pot.position.set(px, 0.12, TZ + 3.35); rumah.add(pot);
  }
  hangingLamp(rumah, 'lampu-tini', TX - 1.1, 2.5, TZ + 3.3, night ? 4.6 : 3.2);
  bicycle(rumah, TX + 2.35, 0.14, TZ + 3.15, 0.35, mat(0x2a3a4a, 0.5));
  // jemuran sisi timur + setapak batu gerbang gang -> teras
  tube(rumah, [TX + 3.1, 1.55, TZ - 1.4], [TX + 3.1, 1.55, TZ + 1.4], 0.012,
    mat(0xc9b489, 0.95));
  for (let i = 0; i < 4; i++)
    box(rumah, 0.03, 0.68, 0.52, mat([0x8a4a6e, 0xb8c4cc, 0x3a5a7a, 0xd8c8a8][i], 0.95),
      TX + 3.1, 1.18, TZ - 1.05 + i * 0.62, (R() - 0.5) * 0.08);
  box(prop, 0.62, 0.05, 0.5, M.stone, TX, 0.025, -31.12);

  // ---- vegetasi halaman + penutup horizon selatan/barat ----
  const shadeNW = broadleafTree(313, 6.0);
  shadeNW.position.set(-25.3, 0, -25.5); shadeNW.scale.setScalar(0.9); prop.add(shadeNW);
  const shadeNE = shrub(317, 1.15); // semak sudut timur laut (akasia menutup kamera)
  shadeNE.position.set(-12.9, 0, -25.0); prop.add(shadeNE);
  for (const [x, z, s] of [[-26.0, -29.8, 1.0], [-12.85, -24.95, 0.9],
      [-20.5, -24.95, 0.85], [-11.6, -32.6, 0.95], [-5.3, -32.7, 0.9]]) {
    const sh = shrub(1900 + x * 5 + z, s); sh.position.set(x, 0, z); prop.add(sh);
  }
  for (let i = 0; i < 8; i++) {
    const t = farTree(3100 + i * 29, 6.4 + R() * 2.0);
    t.position.set(-34 + i * 5.4 + (R() - 0.5) * 2, 0, -49 - R() * 4);
    t.scale.setScalar(0.7); t.rotation.y = R() * Math.PI * 2; prop.add(t);
  }
  for (let i = 0; i < 4; i++) {
    const t = farTree(3400 + i * 31, 6.2 + R() * 1.8);
    t.position.set(-33 - R() * 3, 0, -38 + i * 5.2);
    t.scale.setScalar(0.85); t.rotation.y = R() * Math.PI * 2; prop.add(t);
  }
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
  for (const [x, y, z, sx, sy, o] of [[-19.5, 2.2, -43, 20, 5, 0.15],
      [-31, 2.0, -33, 14, 4.4, 0.13], [-6, 1.8, -40, 13, 3.8, 0.11]]) {
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: fogTex,
      color: 0x7e97bd, transparent: true, opacity: night ? o : o * 0.6,
      depthWrite: false, fog: false }));
    spr.position.set(x, y, z); spr.scale.set(sx, sy, 1);
    spr.userData = { x0: x, o0: spr.material.opacity };
    prop.add(spr); fogBanks.push(spr);
  }

  // Semua gerak fungsi nomor frame: bendera berkibar (gelombang
  // deterministik, amplitudo membesar ke ujung bebas), ayunan berayun
  // berlawanan fase, bel berayun mikro, pintu kelas berayun mikro dari
  // posisi terbuka, kabut drift.
  function update(t) {
    const pos = flagGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = flagBase[i * 3], y = flagBase[i * 3 + 1];
      const k = x / 1.5;
      pos.setZ(i, Math.sin(x * 4.2 - t * 5.2 + y * 1.4) * 0.11 * k
        + Math.sin(x * 7.5 - t * 8.0) * 0.035 * k);
      pos.setY(i, y + Math.sin(x * 3.1 - t * 5.2) * 0.03 * k);
    }
    pos.needsUpdate = true;
    flagGeo.computeVertexNormals();
    swingSeats.forEach((seat, i) => {
      seat.rotation.x = 0.16 * Math.sin(t * 1.55 + i * Math.PI);
    });
    bellPivot.rotation.x = 0.05 * Math.sin(t * 1.9);
    bellPivot.rotation.z = 0.035 * Math.sin(t * 1.6 + 0.7);
    doorPivots.forEach((p, i) => {
      p.rotation.y = -p.userData.side * (2.35 + 0.03 * Math.sin(t * 0.8 + i * 1.3));
    });
    fogBanks.forEach((spr, i) => {
      spr.position.x = spr.userData.x0 + Math.sin(t * 0.1 + i * 1.9) * 0.6;
      spr.material.opacity = spr.userData.o0 * (0.85 + 0.15 * Math.sin(t * 0.21 + i * 2.2));
    });
  }
  update(0);
  return { group: g, lamps, update };
}
