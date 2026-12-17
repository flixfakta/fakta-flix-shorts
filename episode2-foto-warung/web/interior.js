// Interior rumah Galih + Hendra (tahap 10 set v5, 17 Des 2026, still
// saja). Denah terkunci: rumah Galih sisi timur jalan selatan warung
// (pusat 7,6 / -9,5, fasad barat x 5,0), rumah Hendra seberang jalan
// sisi barat (pusat -7,6 / -5,5, fasad timur x -5,0). Interior dibangun
// DI DALAM footprint kit yang sudah ada (6,4 x 5,2 m, dinding 2,9 m):
// fasad, setback, dan koridor jalan tidak berubah sama sekali. Sisi
// fasad dibuat cutaway (segmen dinding + jendela di tepi, tengah
// terbuka + balok header) supaya kamera panggung bisa melihat ruang;
// eksterior kit + dressing teras rumah itu disembunyikan HANYA di view
// interior (main.js), view lain tidak berubah.
//
// Koordinat lokal per rumah: x = kedalaman dari fasad (0 fasad, 5,2
// dinding belakang), z = lebar fasad (-3,2..3,2), lantai y 0,12,
// plafon balok y ~3,0 (tanpa slab, cutaway). Ruang tamu x 0..3,55
// (6,1 x 3,55 m), partisi x 3,55 dengan pintu kamar 2,1 m + bukaan
// dapur; strip belakang dapur/kamar sebagai petunjuk kedalaman.
// Aturan bos: proporsional (pintu 2,1 m, plafon 2,9 m di atas lantai,
// furnitur skala manusia vs tokoh 1,75 m) + ruang tamu tiap rumah
// muat 12 tokoh (bukti still galih/hendra-capacity) + nol tembus.
// Grup terpisah struktur/furnitur/prop/lampu; kipas, pendulum jam,
// gorden, lampu: fungsi nomor frame deterministik.
import * as THREE from 'three';
import { plankTexture, plasterTexture, concreteTexture, curtainTexture,
  clockTexture } from './textures.js';

const FLOOR = 0.12, W = 6.4, D = 5.2, PART = 3.55, WALLH = 2.9;
export const INTERIOR = {
  galih: { x: 5.02, z: -9.5, floorY: FLOOR },
  hendra: { x: -5.02, z: -5.5, floorY: FLOOR },
};

const plasterTex = plasterTexture(43);
const plankTex = plankTexture('#8a6844', '#6e5133', 7);
const concreteTex = concreteTexture(41);
const bumped = (tex, extra = {}) => new THREE.MeshStandardMaterial({
  map: tex, bumpMap: tex.userData.bump, bumpScale: 0.4, roughness: 0.94, ...extra });
const M = {
  plank: bumped(plankTex, { color: 0xb59a76 }),
  plankDark: bumped(plankTex, { color: 0x7d6448 }),
  tileFloor: bumped(concreteTex, { color: 0xcabfa4, roughness: 0.88 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x7a5a38, roughness: 0.9 }),
  woodDark: new THREE.MeshStandardMaterial({ color: 0x4e3822, roughness: 0.92 }),
  metal: new THREE.MeshStandardMaterial({ color: 0xa8b0b4, roughness: 0.4, metalness: 0.6 }),
  black: new THREE.MeshStandardMaterial({ color: 0x2c2620, roughness: 0.85 }),
  paper: new THREE.MeshStandardMaterial({ color: 0xf2ead8, roughness: 0.95 }),
};
const matCache = new Map();
function mat(c, r = 0.92) {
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
function sphere(parent, r, material, x, y, z, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 11), material);
  m.position.set(x, y, z); m.scale.set(sx, sy, sz);
  m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}
const lit = tex => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9,
  emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.34 });

// Foto berbingkai: siluet kelompok orisinal (slot foto grup cerita nanti).
function photoTex(seed, sepia) {
  return canvasTex(256, 192, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, sepia ? '#c9b18a' : '#9fc0d8');
    grad.addColorStop(1, sepia ? '#8a6f4a' : '#5d7a5e');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    g.fillStyle = sepia ? 'rgba(90,64,36,0.55)' : 'rgba(46,74,52,0.6)';
    g.fillRect(0, h * 0.68, w, h * 0.32); // tanah
    let s = seed; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    const cols = sepia ? ['#6e5133', '#7d5a3a', '#5d4630', '#8a6a44']
      : ['#c9553e', '#2e6b8a', '#e8e2d2', '#3f7a4a', '#d8a03a'];
    for (let i = 0; i < 5; i++) { // lima siluet berdiri
      const x = 34 + i * 47 + rnd() * 8, yb = h * 0.86, hh = 74 + rnd() * 16;
      g.fillStyle = cols[i % cols.length];
      g.beginPath(); g.arc(x, yb - hh, 13, 0, 7); g.fill(); // kepala
      g.fillRect(x - 13, yb - hh + 12, 26, hh - 12);        // badan
    }
    g.fillStyle = 'rgba(255,248,230,0.16)'; g.fillRect(0, 0, w, 26);
  });
}
function calendarTex() {
  return canvasTex(220, 300, (g, w, h) => {
    g.fillStyle = '#f4ecd8'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#a83226'; g.fillRect(0, 0, w, 66);
    g.fillStyle = '#ffffff'; g.textAlign = 'center';
    g.font = 'bold 34px sans-serif'; g.fillText('2026', w / 2, 44);
    g.fillStyle = '#3a2e20'; g.font = 'bold 27px sans-serif';
    g.fillText('DESEMBER', w / 2, 102);
    g.font = '17px sans-serif';
    let d = 1;
    for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) {
      if (d > 31) break;
      g.fillStyle = c === 0 ? '#a83226' : '#4a3c2a';
      g.fillText(String(d++), 22 + c * 29, 140 + r * 31);
    }
    g.strokeStyle = '#a83226'; g.lineWidth = 3;
    g.beginPath(); g.arc(22 + 3 * 29, 140 + 2 * 31 - 6, 14, 0, 7); g.stroke(); // 17 dilingkari
  });
}
function notebookTex() {
  return canvasTex(220, 160, (g, w, h) => {
    g.fillStyle = '#f6efdc'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(90,110,150,0.5)'; g.lineWidth = 2;
    for (let y = 34; y < h - 10; y += 22) { g.beginPath(); g.moveTo(14, y); g.lineTo(w - 12, y); g.stroke(); }
    g.strokeStyle = 'rgba(190,90,80,0.65)';
    g.beginPath(); g.moveTo(30, 8); g.lineTo(30, h - 8); g.stroke();
    g.fillStyle = '#33415e'; g.textAlign = 'left'; g.font = 'bold 25px sans-serif';
    g.fillText('21.17', 42, 52);
    g.font = '19px sans-serif';
    g.fillText('radio menyala', 42, 82);
    g.fillText('tujuh malam', 42, 106);
    g.strokeStyle = '#33415e'; g.lineWidth = 3;
    g.beginPath(); g.arc(176, 44, 17, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(176, 44); g.lineTo(176, 32);
    g.moveTo(176, 44); g.lineTo(186, 50); g.stroke();
  });
}
function rugTex(base, band) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    g.strokeStyle = band; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28);
    g.lineWidth = 4; g.strokeRect(38, 38, w - 76, h - 76);
    g.fillStyle = band;
    for (let y = 64; y < h - 40; y += 42) for (let x = 64; x < w - 40; x += 42) {
      g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillRect(-9, -9, 18, 18); g.restore();
    }
  });
}
function radioDialTex() {
  return canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#e8d9ae'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#5d4630'; g.textAlign = 'center';
    g.font = 'bold 21px sans-serif'; g.fillText('FM  MHz', w / 2, 30);
    for (let i = 0; i <= 10; i++) {
      const x = 22 + i * 21;
      g.fillRect(x, 48, 3, i % 5 === 0 ? 26 : 15);
      if (i % 2 === 0) { g.font = 'bold 17px sans-serif'; g.fillText(String(88 + i * 2), x + 2, 98); }
    }
    g.fillStyle = '#a83226'; g.fillRect(150, 42, 4, 48); // jarum penala
  });
}

export function buildInterior(kind, night) {
  const galih = kind === 'galih';
  const g = new THREE.Group(); g.name = 'interior-' + kind;
  const struktur = new THREE.Group(); struktur.name = kind + '-struktur';
  const furnitur = new THREE.Group(); furnitur.name = kind + '-furnitur';
  const prop = new THREE.Group(); prop.name = kind + '-prop';
  const lampu = new THREE.Group(); lampu.name = kind + '-lampu';
  g.add(struktur, furnitur, prop, lampu);
  const anim = { fans: [], pendulums: [], curtains: [], lights: [], dialMats: [] };

  const wallMat = bumped(plasterTex, { color: galih ? 0xd9dcc6 : 0xbcccd4 });
  const wallLow = bumped(plasterTex, { color: galih ? 0x7d9a86 : 0x6e8296 });
  const floorMat = galih ? M.tileFloor : M.plank;

  // ---- lantai + karpet ----
  const floor = box(struktur, D, FLOOR, W, floorMat, D / 2, FLOOR / 2, 0);
  floor.castShadow = false;
  const rug = box(struktur, 2.5, 0.025, 3.6,
    new THREE.MeshStandardMaterial({ map: rugTex(galih ? '#7a4a3a' : '#6e3436',
      galih ? '#d8b878' : '#c9a86a'), roughness: 0.98 }),
    1.78, FLOOR + 0.013, 0);
  rug.castShadow = false;

  // ---- dinding samping + belakang + partisi ----
  for (const s of [-1, 1]) {
    box(struktur, D, WALLH, 0.12, wallMat, D / 2, FLOOR + WALLH / 2, s * (W / 2 - 0.06));
    box(struktur, D, 0.85, 0.05, wallLow, D / 2, FLOOR + 0.425, s * (W / 2 - 0.145));
    box(struktur, D, 0.09, 0.07, M.woodDark, D / 2, FLOOR + 0.045, s * (W / 2 - 0.15));
  }
  box(struktur, 0.12, WALLH, W, wallMat, D - 0.06, FLOOR + WALLH / 2, 0);
  // partisi x=PART: pintu kamar z -2,2 (0,9 x 2,1), bukaan dapur z 1,9
  const partSeg = (z0, z1, y0 = FLOOR, y1 = FLOOR + WALLH) =>
    box(struktur, 0.12, y1 - y0, z1 - z0, wallMat, PART, (y0 + y1) / 2, (z0 + z1) / 2);
  partSeg(-3.2, -2.65); partSeg(-1.75, 1.15); partSeg(2.65, 3.2);
  partSeg(-2.65, -1.75, FLOOR + 2.1);          // lintel pintu kamar
  partSeg(1.15, 2.65, FLOOR + 2.25);           // lintel bukaan dapur
  box(struktur, 0.05, 0.85, 2.9, wallLow, PART - 0.085, FLOOR + 0.425, -0.3);
  // kusen pintu kamar + daun pintu terbuka miring ke kamar
  for (const z of [-2.65, -1.75]) box(struktur, 0.16, 2.1, 0.09, M.woodDark, PART, FLOOR + 1.05, z);
  box(struktur, 0.16, 0.09, 0.99, M.woodDark, PART, FLOOR + 2.14, -2.2);
  const doorPivot = new THREE.Group();
  doorPivot.position.set(PART, FLOOR, -2.62); struktur.add(doorPivot);
  const leaf = box(doorPivot, 0.05, 2.04, 0.84, M.plankDark, 0, 1.02, 0.42);
  box(doorPivot, 0.03, 0.7, 0.6, M.wood, -0.04, 1.45, 0.42);
  box(doorPivot, 0.03, 0.7, 0.6, M.wood, -0.04, 0.55, 0.42);
  sphere(doorPivot, 0.035, M.metal, -0.06, 1.02, 0.76);
  doorPivot.rotation.y = -0.18; // terbuka sedikit ke ruang tamu

  // ---- dinding fasad cutaway: segmen tepi berjendela + balok header ----
  for (const s of [-1, 1]) {
    const zc = s * 2.78; // segmen z 2,36..3,2
    box(struktur, 0.12, 0.85, 0.84, wallMat, 0.06, FLOOR + 0.425, zc);
    box(struktur, 0.12, 0.55, 0.84, wallMat, 0.06, FLOOR + WALLH - 0.275, zc);
    for (const dz of [-0.36, 0.36])
      box(struktur, 0.12, 1.5, 0.12, wallMat, 0.06, FLOOR + 1.6, zc + dz);
    // kusen + kaca bulan biru + gorden bergoyang (pivot atas)
    box(struktur, 0.07, 1.56, 0.66, M.woodDark, 0.06, FLOOR + 1.6, zc);
    const glass = box(struktur, 0.03, 1.42, 0.54,
      new THREE.MeshStandardMaterial({ color: 0x8fb4dd, roughness: 0.3,
        emissive: 0x4a6f9e, emissiveIntensity: night ? 0.85 : 0.3 }),
      0.05, FLOOR + 1.6, zc);
    glass.castShadow = false;
    box(struktur, 0.05, 1.42, 0.05, M.woodDark, 0.1, FLOOR + 1.6, zc);
    box(struktur, 0.05, 0.05, 0.54, M.woodDark, 0.1, FLOOR + 1.6, zc);
    const curtPivot = new THREE.Group();
    curtPivot.position.set(0.16, FLOOR + 2.32, zc); struktur.add(curtPivot);
    const curt = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 1.5),
      new THREE.MeshStandardMaterial({ map: curtainTexture(), roughness: 0.95,
        side: THREE.DoubleSide, emissive: 0xffb45e,
        emissiveMap: curtainTexture(), emissiveIntensity: night ? 0.32 : 0.1 }));
    curt.geometry.translate(0, -0.75, 0);
    curt.rotation.y = Math.PI / 2; curt.castShadow = true;
    curtPivot.add(curt); anim.curtains.push(curtPivot);
    tube(struktur, [0.16, FLOOR + 2.36, zc - 0.42], [0.16, FLOOR + 2.36, zc + 0.42], 0.016, M.metal);
  }
  box(struktur, 0.16, 0.18, W, M.woodDark, 0.08, FLOOR + WALLH - 0.09, 0); // header cutaway
  for (const x of [0.9, 2.1, PART, 4.5]) // balok plafon (tanpa slab)
    box(struktur, 0.13, 0.15, W - 0.2, M.woodDark, x, FLOOR + WALLH + 0.02, 0);

  // ---- lampu gantung ruang tamu + dapur + cahaya bulan jendela ----
  function hangLamp(x, z, y, intensity, color = 0xffb45e) {
    const grp = new THREE.Group(); grp.position.set(x, y, z); lampu.add(grp);
    tube(grp, [0, 0.55, 0], [0, 0.1, 0], 0.012, M.black);
    const shade = cyl(grp, 0.07, 0.2, 0.17, mat(galih ? 0x3f6b5a : 0x7a4a3a, 0.7), 0, 0.04, 0, 16);
    shade.material.side = THREE.DoubleSide;
    const bulb = sphere(grp, 0.055, new THREE.MeshStandardMaterial({ color: 0xffd9a0,
      emissive: 0xffb45e, emissiveIntensity: night ? 3.2 : 1.6 }), 0, -0.05, 0);
    bulb.castShadow = false;
    const light = new THREE.PointLight(color, night ? intensity : intensity * 0.5, 9, 1.8);
    light.position.y = -0.12; grp.add(light);
    anim.lights.push({ light, base: light.intensity, phase: x * 2.1 + z });
    return grp;
  }
  hangLamp(1.8, galih ? -0.4 : 0.25, FLOOR + 2.42, 6.4);
  hangLamp(4.45, 1.9, FLOOR + 2.3, 3.2);
  const moon = new THREE.PointLight(0x7e9fd0, night ? 2.6 : 0.8, 7, 1.8);
  moon.position.set(0.35, FLOOR + 1.9, 2.6); lampu.add(moon);

  // ---- furnitur bersama: sofa/bangku, meja rendah, kipas, jam, foto ----
  function sofa(zc, fabric, cushion) {
    const s = new THREE.Group(); s.position.set(3.02, FLOOR, zc); furnitur.add(s);
    box(s, 0.78, 0.34, 2.2, mat(fabric, 0.97), 0, 0.27, 0);            // dudukan
    box(s, 0.2, 0.78, 2.2, mat(fabric, 0.97), 0.32, 0.62, 0);          // sandaran
    for (const dz of [-1.02, 1.02]) box(s, 0.78, 0.3, 0.18, mat(fabric, 0.97), 0, 0.58, dz);
    for (const dz of [-0.52, 0.52]) {
      box(s, 0.62, 0.13, 0.92, mat(cushion, 0.98), -0.04, 0.5, dz);
      const back = box(s, 0.13, 0.52, 0.88, mat(cushion, 0.98), 0.2, 0.76, dz);
      back.rotation.z = -0.13;
    }
    for (const [dx, dz] of [[-0.3, -0.95], [-0.3, 0.95], [0.3, -0.95], [0.3, 0.95]])
      box(s, 0.07, 0.12, 0.07, M.woodDark, dx, 0.06, dz);
    return s;
  }
  function lowTable(x, z) {
    const t = new THREE.Group(); t.position.set(x, FLOOR, z); furnitur.add(t);
    box(t, 0.62, 0.05, 1.25, M.plank, 0, 0.42, 0);
    for (const [dx, dz] of [[-0.24, -0.52], [-0.24, 0.52], [0.24, -0.52], [0.24, 0.52]])
      box(t, 0.06, 0.42, 0.06, M.woodDark, dx, 0.21, dz);
    box(t, 0.5, 0.04, 1.05, M.plankDark, 0, 0.12, 0);
    return t;
  }
  function standingFan(x, z) {
    const f = new THREE.Group(); f.position.set(x, FLOOR, z); furnitur.add(f);
    cyl(f, 0.19, 0.22, 0.05, M.black, 0, 0.025, 0, 16);
    cyl(f, 0.028, 0.028, 1.05, M.metal, 0, 0.57, 0, 10);
    const head = new THREE.Group(); head.position.set(0, 1.28, 0);
    head.rotation.y = -Math.PI / 2 + 0.35; f.add(head); // menghadap ruang
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.016, 8, 28), M.metal);
    ring.castShadow = true; head.add(ring);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2;
      tube(head, [0, 0, 0.01], [Math.cos(a) * 0.27, Math.sin(a) * 0.27, 0.01], 0.006, M.metal);
    }
    const blades = new THREE.Group(); head.add(blades);
    for (let i = 0; i < 3; i++) {
      const b = box(blades, 0.2, 0.11, 0.012, mat(0xb8c4c8, 0.6), 0.13, 0, -0.015);
      const holder = new THREE.Group(); holder.rotation.z = i / 3 * Math.PI * 2;
      blades.remove(b); holder.add(b); blades.add(holder);
      b.rotation.y = 0.5;
    }
    sphere(head, 0.055, M.black, 0, 0, 0.03);
    cyl(head, 0.07, 0.085, 0.16, M.black, 0, 0, -0.11, 12).rotation.x = Math.PI / 2;
    anim.fans.push(blades);
    return f;
  }
  function wallClock(z, y) {
    const c = new THREE.Group(); c.position.set(PART - 0.09, y, z); prop.add(c);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.27, 28),
      lit(clockTexture()));
    face.rotation.y = -Math.PI / 2; c.add(face);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.028, 8, 28), M.woodDark);
    rim.rotation.y = Math.PI / 2; rim.castShadow = true; c.add(rim);
    box(c, 0.07, 0.42, 0.2, M.woodDark, 0.02, -0.42, 0); // kotak pendulum
    const pivot = new THREE.Group(); pivot.position.set(-0.03, -0.24, 0); c.add(pivot);
    tube(pivot, [0, 0, 0], [0, -0.3, 0], 0.008, M.metal);
    cyl(pivot, 0.045, 0.045, 0.02, mat(0xc9a227, 0.45), 0, -0.33, 0, 14)
      .rotation.z = Math.PI / 2;
    anim.pendulums.push(pivot);
    return c;
  }
  function framedPhoto(x, y, z, w, h, tex, ry = -Math.PI / 2) {
    const f = new THREE.Group(); f.position.set(x, y, z); f.rotation.y = ry; prop.add(f);
    box(f, w + 0.07, h + 0.07, 0.035, M.woodDark, 0, 0, 0);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lit(tex));
    p.position.z = 0.021; f.add(p);
    return f;
  }
  function plantPot(x, z, s = 1) {
    const p = new THREE.Group(); p.position.set(x, FLOOR, z); prop.add(p);
    cyl(p, 0.14 * s, 0.11 * s, 0.24 * s, mat(0xa0522d, 0.92), 0, 0.12 * s, 0, 12);
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * Math.PI * 2;
      tube(p, [0, 0.22 * s, 0],
        [Math.cos(a) * 0.2 * s, (0.55 + (i % 3) * 0.09) * s, Math.sin(a) * 0.2 * s],
        0.016 * s, mat(0x4a6e3a, 0.95));
      sphere(p, 0.09 * s, mat(i % 2 ? 0x5d7f42 : 0x4a6e3a, 0.96),
        Math.cos(a) * 0.21 * s, (0.58 + (i % 3) * 0.09) * s, Math.sin(a) * 0.21 * s,
        1, 0.72, 1);
    }
    return p;
  }
  function radio(x, y, z, big) {
    const r = new THREE.Group(); r.position.set(x, y, z); prop.add(r);
    const bw = big ? 0.52 : 0.4, bh = big ? 0.3 : 0.23, bd = big ? 0.2 : 0.16;
    box(r, bd, bh, bw, mat(big ? 0x6e4a2e : 0x3a3f46, 0.82), 0, bh / 2, 0);
    box(r, 0.02, bh * 0.82, bw * 0.94, mat(big ? 0x8a6844 : 0x565e66, 0.8), -bd / 2 - 0.005, bh / 2, 0);
    const dialMat = lit(radioDialTex());
    const dial = new THREE.Mesh(new THREE.PlaneGeometry(bw * 0.52, bh * 0.42), dialMat);
    dial.rotation.y = -Math.PI / 2;
    dial.position.set(-bd / 2 - 0.017, bh * 0.68, -bw * 0.18); r.add(dial);
    anim.dialMats.push(dialMat);
    for (let i = 0; i < 5; i++) // kisi speaker
      box(r, 0.012, bh * 0.62, 0.018, M.black, -bd / 2 - 0.016, bh * 0.48, bw * 0.16 + i * 0.045);
    for (const dz of [-bw * 0.32, -bw * 0.05]) {
      const knob = cyl(r, 0.032, 0.032, 0.03, mat(0xd8c49a, 0.7), -bd / 2 - 0.02, bh * 0.24, dz, 12);
      knob.rotation.z = Math.PI / 2;
    }
    tube(r, [0.05, bh, bw * 0.36], [-0.42, bh + 0.78, bw * 0.72], 0.007, M.metal); // antena
    sphere(r, 0.014, M.metal, -0.42, bh + 0.78, bw * 0.72);
    return r;
  }
  function sideTable(x, z, h = 0.58) {
    const t = new THREE.Group(); t.position.set(x, FLOOR, z); furnitur.add(t);
    box(t, 0.46, 0.045, 0.66, M.plank, 0, h, 0);
    for (const [dx, dz] of [[-0.17, -0.26], [-0.17, 0.26], [0.17, -0.26], [0.17, 0.26]])
      box(t, 0.05, h, 0.05, M.woodDark, dx, h / 2, dz);
    box(t, 0.38, 0.04, 0.54, M.plankDark, 0, 0.14, 0);
    return t;
  }
  function mug(x, y, z, col) {
    cyl(prop, 0.042, 0.037, 0.09, mat(col, 0.7), x, y + 0.045, z, 12);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.008, 6, 14, Math.PI),
      mat(col, 0.7));
    handle.position.set(x, y + 0.045, z + 0.045); handle.rotation.z = -Math.PI / 2;
    prop.add(handle);
  }

  // ---- dapur + kamar di strip belakang (petunjuk kedalaman) ----
  {
    box(furnitur, 0.62, 0.86, 1.7, M.plankDark, 4.72, FLOOR + 0.43, 1.95); // counter dapur
    box(furnitur, 0.68, 0.05, 1.78, M.tileFloor, 4.72, FLOOR + 0.89, 1.95);
    box(furnitur, 0.5, 0.06, 0.56, M.black, 4.72, FLOOR + 0.95, 1.55);    // kompor
    cyl(furnitur, 0.11, 0.13, 0.17, M.metal, 4.72, FLOOR + 1.06, 1.55, 14); // ketel
    tube(furnitur, [4.62, FLOOR + 1.12, 1.55], [4.48, FLOOR + 1.2, 1.55], 0.018, M.metal);
    for (let i = 0; i < 4; i++) // toples rak dapur
      cyl(prop, 0.055, 0.055, 0.15, mat([0xc9553e, 0xe8dcc4, 0x7a9a5a, 0xd8a03a][i], 0.75),
        4.95, FLOOR + 1.55, 1.45 + i * 0.24, 11);
    box(furnitur, 0.3, 0.04, 1.15, M.plank, 4.95, FLOOR + 1.46, 1.8);
    // tempat tidur kamar
    box(furnitur, 1.35, 0.3, 1.0, M.plankDark, 4.35, FLOOR + 0.2, -2.35);
    box(furnitur, 1.28, 0.16, 0.94, mat(galih ? 0x5d7a8a : 0x8a5a4a, 0.98), 4.35, FLOOR + 0.43, -2.35);
    box(furnitur, 0.34, 0.11, 0.6, M.paper, 4.82, FLOOR + 0.55, -2.35);
    box(furnitur, 0.08, 0.85, 1.0, M.plankDark, 5.02, FLOOR + 0.55, -2.35);
  }

  if (galih) {
    sofa(-0.85, 0x3f6b5a, 0x5d8a72);
    const table = lowTable(1.78, -0.1);
    // buku catatan terbuka + pena + gelas di meja (benda bukti Galih)
    const nb = box(prop, 0.3, 0.018, 0.42, lit(notebookTex()), 1.74, FLOOR + 0.455, -0.18);
    nb.rotation.y = 0.22;
    tube(prop, [1.62, FLOOR + 0.475, 0.06], [1.8, FLOOR + 0.475, 0.16], 0.008, mat(0x2e4a7a, 0.6));
    mug(1.92, FLOOR + 0.445, 0.24, 0xc9553e);
    box(prop, 0.2, 0.035, 0.28, mat(0x2e6b8a, 0.85), 1.86, FLOOR + 0.462, -0.48); // buku tertutup
    wallClock(0.95, FLOOR + 2.04);
    framedPhoto(PART - 0.1, FLOOR + 1.86, -0.85, 0.86, 0.62, photoTex(777, false)); // foto grup
    framedPhoto(PART - 0.1, FLOOR + 1.98, 0.05, 0.4, 0.5, photoTex(31, false));
    // rak buku dinding selatan
    const shelf = new THREE.Group(); shelf.position.set(1.7, FLOOR, -2.88); furnitur.add(shelf);
    for (const dx of [-0.55, 0.55]) box(shelf, 0.05, 1.7, 0.3, M.plankDark, dx, 0.85, 0);
    const bookCols = [0xc9553e, 0x2e6b8a, 0xe8dcc4, 0x3f7a4a, 0xd8a03a, 0x7a4a8a, 0x8a5a3a];
    for (let lvl = 0; lvl < 4; lvl++) {
      box(shelf, 1.15, 0.04, 0.3, M.plank, 0, 0.14 + lvl * 0.42, 0);
      let bx = -0.48;
      for (let i = 0; i < 9 && bx < 0.42; i++) {
        const bw = 0.045 + ((i * 37 + lvl * 13) % 4) * 0.012;
        const bh = 0.26 + ((i * 23 + lvl * 7) % 4) * 0.025;
        box(shelf, bw, bh, 0.2, mat(bookCols[(i + lvl * 3) % bookCols.length], 0.9),
          bx + bw / 2, 0.16 + lvl * 0.42 + bh / 2, 0.01);
        bx += bw + 0.012;
      }
    }
    sideTable(3.05, 2.62);
    radio(3.05, FLOOR + 0.605, 2.62, false);
    standingFan(0.62, 2.62);
    plantPot(0.45, -2.72, 1.1); plantPot(3.15, -2.78, 0.9);
    // papan catatan kecil dinding utara
    framedPhoto(1.15, FLOOR + 1.85, 3.06, 0.62, 0.46, notebookTex(), Math.PI);
  } else {
    sofa(-0.7, 0x7a4a3a, 0x9a6a52);
    const table = lowTable(1.78, -0.05);
    // termos + dua gelas di meja (kebiasaan Pak Hendra)
    cyl(prop, 0.075, 0.085, 0.3, mat(0x3f7a4a, 0.65), 1.7, FLOOR + 0.595, -0.3, 14);
    cyl(prop, 0.06, 0.06, 0.07, mat(0xd8c49a, 0.7), 1.7, FLOOR + 0.78, -0.3, 12);
    mug(1.9, FLOOR + 0.445, 0.12, 0xe8dcc4);
    mug(1.66, FLOOR + 0.445, 0.28, 0x2e6b8a);
    // radio tua benda bukti episode 1 + jam di atasnya
    sideTable(3.02, 1.62, 0.62);
    radio(3.02, FLOOR + 0.645, 1.62, true);
    wallClock(1.62, FLOOR + 2.06);
    framedPhoto(PART - 0.1, FLOOR + 1.86, -0.7, 0.8, 0.58, photoTex(4242, true)); // foto lama
    framedPhoto(PART - 0.1, FLOOR + 1.92, 0.12, 0.38, 0.48, photoTex(99, true));
    // lemari dinding selatan
    const cup = new THREE.Group(); cup.position.set(1.55, FLOOR, -2.82); furnitur.add(cup);
    box(cup, 1.25, 1.95, 0.42, M.plankDark, 0, 0.98, 0);
    for (const dx of [-0.31, 0.31]) {
      box(cup, 0.54, 1.72, 0.03, M.plank, dx, 0.98, 0.22);
      sphere(cup, 0.028, M.metal, dx + (dx < 0 ? 0.2 : -0.2), 0.98, 0.25);
    }
    box(cup, 1.33, 0.07, 0.48, M.woodDark, 0, 1.99, 0);
    // sajadah tergulung bersandar sudut + kalender dinding utara
    const matRoll = cyl(prop, 0.075, 0.075, 1.25, mat(0x2e6b46, 0.96), 3.28, FLOOR + 0.6, -2.72, 13);
    matRoll.rotation.z = 0.22;
    cyl(prop, 0.082, 0.082, 0.09, mat(0xd8a03a, 0.9), 3.15, FLOOR + 0.95, -2.72, 13)
      .rotation.z = 0.22;
    framedPhoto(1.3, FLOOR + 1.92, 3.06, 0.5, 0.68, calendarTex(), Math.PI);
    standingFan(0.62, -2.62);
    plantPot(0.45, 2.72, 1.1); plantPot(3.18, 2.8, 0.9);
  }

  const origin = INTERIOR[kind];
  g.position.set(origin.x, 0, origin.z);
  if (!galih) g.rotation.y = Math.PI; // fasad timur: lokal x masuk ke barat
  g.visible = false;

  function update(t) {
    anim.fans.forEach((f, i) => { f.rotation.z = t * 14 + i * 2.1; });
    anim.pendulums.forEach((p, i) => { p.rotation.z = 0.32 * Math.sin(t * 2.4 + i); });
    anim.curtains.forEach((c, i) => { c.rotation.z = 0.045 * Math.sin(t * 1.15 + i * 1.7); });
    anim.lights.forEach(l => {
      l.light.intensity = l.base + 0.55 * Math.sin(t * 7 + l.phase);
    });
    anim.dialMats.forEach(m => {
      m.emissiveIntensity = 0.34 + 0.1 * (0.5 + 0.5 * Math.sin(t * 2.2));
    });
  }
  return { group: g, update };
}
