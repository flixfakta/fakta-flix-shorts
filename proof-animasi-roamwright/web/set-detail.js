// Detail set Desa Kemang v2 di atas kit Roamwright: tanah bertekstur,
// selokan + batu tepi, genangan pantulan lampu, dandanan rumah (teras,
// bangku, pot, jemuran, jalan batu gerbang), vegetasi berlapis (pisang,
// pepaya, rumput), dan penutup ujung jalan utara (pos ronda + gapura
// DESA KEMANG + pohon melengkung) supaya horizon tidak terbuka kosong.
import * as THREE from 'three';
import { signTexture, posterTexture, tileTexture, bananaLeafTexture,
  papayaLeafTexture, barkTexture } from './textures.js';
import { shrub, farTree, hangingVine } from './vegetation.js';

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const R = rng(2903);
const pick = a => a[Math.floor(R() * a.length)];
const matCache = new Map();
function mat(c, r = 0.92) {
  const k = c + '/' + r;
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r }));
  return matCache.get(k);
}
function box(parent, w, h, d, material, x, y, z, ry = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z); m.rotation.y = ry;
  m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
function cyl(parent, r0, r1, h, material, x, y, z, seg = 12) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), material);
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}

const woodDark = mat(0x543d24), wood = mat(0x7a5a38), woodLight = mat(0xa37f52);
const leafMats = [0x42582f, 0x4f6a3a, 0x5f7a44, 0x3a4f2c].map(c => mat(c, 0.9));

let clusterSeed = 500;
function leafCluster(parent, x, y, z, s = 1, n = 8) {
  const g = shrub(clusterSeed += 17, s);
  g.position.set(x, Math.max(0, y - 0.42 * s), z);
  parent.add(g); return g;
}
const bananaLeafTex = bananaLeafTexture(103);
const bananaMats = [0xffffff, 0xdce8c8, 0xbdd2a4].map(c =>
  new THREE.MeshStandardMaterial({ map: bananaLeafTex, color: c, roughness: 0.92,
    side: THREE.DoubleSide, alphaTest: 0.42 }));
const bananaDeadMat = new THREE.MeshStandardMaterial({ map: bananaLeafTex, color: 0xb08c4e,
  roughness: 0.97, side: THREE.DoubleSide, alphaTest: 0.42 });
function banana(parent, x, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.name = 'pisang'; parent.add(g);
  for (let t = 0; t < 3; t++) {
    const ox = (R() - 0.5) * 0.55, oz = (R() - 0.5) * 0.55, h = (2.1 + R() * 0.8) * s;
    const trunk = cyl(g, 0.075 * s, 0.125 * s, h, mat(0x5d6e42, 0.95), ox, h / 2, oz, 9);
    trunk.rotation.z = (R() - 0.5) * 0.14;
    // pelepah daun pisang tua melilit batang
    for (let i = 0; i < 3; i++)
      cyl(g, 0.09 * s, 0.105 * s, 0.3 * s, mat(pick([0x6e7f4c, 0x55663c]), 0.95),
        ox, h * (0.3 + i * 0.24), oz, 9);
    const nLeaf = 8;
    for (let i = 0; i < nLeaf; i++) {
      const len = (1.75 + R() * 0.5) * s;
      const geo = new THREE.PlaneGeometry(0.66 * s, len, 1, 8);
      geo.translate(0, len / 2, 0);
      const pos = geo.attributes.position;
      for (let v = 0; v < pos.count; v++) {
        const tt = pos.getY(v) / len;
        pos.setZ(v, -tt * tt * 0.85 * s + Math.abs(pos.getX(v)) * -0.35); // droop + lipatan V
      }
      geo.computeVertexNormals();
      const holder = new THREE.Group();
      holder.position.set(ox, h, oz); holder.rotation.order = 'YXZ';
      holder.rotation.y = (i / nLeaf) * Math.PI * 2 + R() * 0.6;
      holder.rotation.x = 0.5 + (i % 3) * 0.26 + R() * 0.2;
      const leaf = new THREE.Mesh(geo, pick(bananaMats));
      leaf.rotation.z = (R() - 0.5) * 0.3; // puntiran bilah
      leaf.castShadow = true; holder.add(leaf); g.add(holder);
    }
    // daun kering menggantung + tandan pisang muda
    const dead = new THREE.Mesh(new THREE.PlaneGeometry(0.5 * s, 1.3 * s, 1, 6), bananaDeadMat);
    dead.geometry.translate(0, -0.65 * s, 0);
    dead.position.set(ox + 0.16 * s, h - 0.1 * s, oz);
    dead.rotation.set(0.24, R() * 3, 0.18); dead.castShadow = true; g.add(dead);
    if (t === 0) for (let i = 0; i < 9; i++) {
      const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.028 * s, 0.11 * s, 3, 7),
        mat(0x9ab84e, 0.8));
      const a = R() * Math.PI * 2;
      b.position.set(ox + Math.cos(a) * 0.09 * s, h - 0.34 * s - (i % 3) * 0.09 * s,
        oz + Math.sin(a) * 0.09 * s);
      b.rotation.set(Math.sin(a) * 0.6, 0, Math.cos(a) * 0.6);
      b.castShadow = true; g.add(b);
    }
  }
  return g;
}
const papayaLeafTex = papayaLeafTexture(107);
const papayaMats = [0xffffff, 0xd8e6c2].map(c =>
  new THREE.MeshStandardMaterial({ map: papayaLeafTex, color: c, roughness: 0.92,
    side: THREE.DoubleSide, alphaTest: 0.42 }));
function papaya(parent, x, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.name = 'pepaya'; parent.add(g);
  const h = 2.9 * s;
  const bark = barkTexture(97);
  const trunk = cyl(g, 0.055 * s, 0.09 * s, h,
    new THREE.MeshStandardMaterial({ map: bark, color: 0xcbb894, roughness: 0.95 }), 0, h / 2, 0, 9);
  trunk.rotation.z = (R() - 0.5) * 0.05;
  for (let layer = 0; layer < 2; layer++) {
    const n = layer === 0 ? 9 : 7, yBase = h + (layer === 0 ? 0.05 : 0.34) * s;
    for (let i = 0; i < n; i++) {
      const size = (layer === 0 ? 1.05 : 0.8) * s;
      const geo = new THREE.PlaneGeometry(size, size, 1, 4);
      geo.translate(0, size * 0.42, 0);
      const pos = geo.attributes.position;
      for (let v = 0; v < pos.count; v++) {
        const tt = Math.max(0, pos.getY(v)) / size;
        pos.setZ(v, -tt * tt * 0.3 * s);
      }
      geo.computeVertexNormals();
      const holder = new THREE.Group();
      holder.position.set(0, yBase, 0); holder.rotation.order = 'YXZ';
      holder.rotation.y = (i / n) * Math.PI * 2 + layer * 0.4 + R() * 0.3;
      holder.rotation.x = (layer === 0 ? 0.95 : 0.55) + R() * 0.25;
      const leaf = new THREE.Mesh(geo, pick(papayaMats));
      leaf.castShadow = true; holder.add(leaf); g.add(holder);
    }
  }
  for (let i = 0; i < 6; i++) {
    const a = R() * Math.PI * 2;
    const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.075 * s, 9, 8),
      mat(pick([0x7a9a3a, 0xc9853a]), 0.8));
    fruit.position.set(Math.cos(a) * 0.13 * s, h - 0.28 - R() * 0.3, Math.sin(a) * 0.13 * s);
    fruit.scale.y = 1.45; fruit.castShadow = true; g.add(fruit);
  }
  return g;
}

export function buildSetDetail(night) {
  const g = new THREE.Group(); g.name = 'detail-desa';
  const lamps = [];

  // Tekstur bantu V5: radial lembut (pool cahaya/sheen) + gradien bayangan
  // vertikal (bayangan bawah kanopi teras, kotoran pangkal dinding).
  const radialTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.45, 'rgba(255,255,255,0.4)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();
  const shadowGradTex = (() => { // gelap di atas, memudar ke bawah
    const c = document.createElement('canvas'); c.width = 16; c.height = 128;
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, 'rgba(8,10,16,0.92)');
    grad.addColorStop(1, 'rgba(8,10,16,0)');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, 16, 128);
    return new THREE.CanvasTexture(c);
  })();
  const grimeGradTex = (() => { // gelap di bawah (pangkal dinding), memudar ke atas
    const c = document.createElement('canvas'); c.width = 16; c.height = 128;
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, 'rgba(10,9,7,0)');
    grad.addColorStop(1, 'rgba(10,9,7,0.95)');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, 16, 128);
    return new THREE.CanvasTexture(c);
  })();
  function facadeShade(grp, side, zc, wdt, hgt, y, opacity, grime = false) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(wdt, hgt),
      new THREE.MeshBasicMaterial({ map: grime ? grimeGradTex : shadowGradTex,
        transparent: true, opacity, depthWrite: false }));
    m.position.set(side * 5.0 - side * 0.035, y, zc);
    m.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    m.renderOrder = 1; grp.add(m); return m;
  }

  // ---- selokan tepi jalan + batu edging + batu sebar ----
  for (const sx of [-2.98, 2.98]) {
    const ditch = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 64),
      mat(0x3d3423, 0.98));
    ditch.rotation.x = -Math.PI / 2; ditch.position.set(sx, 0.006, 4);
    ditch.receiveShadow = true; g.add(ditch);
    const water = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 64),
      new THREE.MeshStandardMaterial({ color: 0x1e2c42, roughness: 0.55, metalness: 0.05 }));
    water.rotation.x = -Math.PI / 2; water.position.set(sx, 0.012, 4); g.add(water);
  }
  const stoneGeo = new THREE.DodecahedronGeometry(0.09, 0);
  const stones = new THREE.InstancedMesh(stoneGeo, mat(0x8a8074, 0.95), 260);
  const dummy = new THREE.Object3D(); let si = 0;
  for (let z = -16; z < 30 && si < 240; z += 0.55) {
    for (const sx of [-2.72, 2.72]) {
      if (R() < 0.22) continue;
      dummy.position.set(sx + (R() - 0.5) * 0.1, 0.035, z + (R() - 0.5) * 0.3);
      dummy.rotation.set(R() * 3, R() * 3, R() * 3);
      const s = 0.6 + R() * 0.9; dummy.scale.set(s, s * 0.55, s);
      dummy.updateMatrix(); stones.setMatrixAt(si++, dummy.matrix);
    }
  }
  while (si < 260) { // batu sebar di halaman
    dummy.position.set((R() < 0.5 ? -1 : 1) * (3.6 + R() * 1.2), 0.03, -14 + R() * 42);
    dummy.rotation.set(R() * 3, R() * 3, R() * 3);
    const s = 0.4 + R() * 0.7; dummy.scale.set(s, s * 0.5, s);
    dummy.updateMatrix(); stones.setMatrixAt(si++, dummy.matrix);
  }
  stones.castShadow = stones.receiveShadow = true; stones.name = 'batu-tepi'; g.add(stones);

  // ---- genangan air + coretan pantulan lampu ----
  const streakTex = (() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 256;
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, 'rgba(255,190,110,0.85)'); grad.addColorStop(1, 'rgba(255,190,110,0)');
    ctx.fillStyle = grad;
    for (let i = 0; i < 26; i++) {
      const y = R() * 256, wdt = 8 + R() * 34;
      ctx.globalAlpha = 0.25 + R() * 0.6;
      ctx.fillRect(32 - wdt / 2 + (R() - 0.5) * 14, y, wdt, 2.5 + R() * 4);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const glowTex = (() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.save(); ctx.translate(32, 150); ctx.scale(0.22, 1); ctx.translate(-32, -150);
    const grad = ctx.createRadialGradient(32, 185, 4, 32, 150, 145);
    grad.addColorStop(0, 'rgba(255,196,120,0.95)');
    grad.addColorStop(0.4, 'rgba(255,170,90,0.38)');
    grad.addColorStop(1, 'rgba(255,160,80,0)');
    ctx.fillStyle = grad; ctx.fillRect(-120, 0, 304, 256); ctx.restore();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  function blobShape(seed, points = 14) {
    const br = rng(seed); const shape = new THREE.Shape();
    for (let i = 0; i <= points; i++) {
      const a = (i / points) * Math.PI * 2;
      const rr = 0.72 + br() * 0.42 + Math.sin(a * 3 + seed) * 0.1;
      const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
      if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
    }
    return new THREE.ShapeGeometry(shape, 4);
  }
  function puddle(x, z, rx, rz, streak = 0) {
    // tepi basah gelap lebih besar di bawah, air tak beraturan di atasnya
    const rim = new THREE.Mesh(blobShape(100 + x * 10 + z),
      new THREE.MeshBasicMaterial({ color: 0x2e2418, transparent: true, opacity: 0.55, depthWrite: false }));
    rim.rotation.x = -Math.PI / 2; rim.position.set(x, 0.011, z);
    rim.scale.set(rx * 1.22, rz * 1.18, 1); g.add(rim);
    const p = new THREE.Mesh(blobShape(200 + x * 10 + z),
      new THREE.MeshBasicMaterial({ color: 0x22344a, transparent: true, opacity: 0.94 }));
    p.rotation.x = -Math.PI / 2; p.position.set(x, 0.015, z); p.scale.set(rx, rz, 1);
    p.receiveShadow = true; p.name = 'genangan'; g.add(p);
    if (streak > 0) {
      // pantulan lampu: elips glow memanjang ke arah kamera + garis riak
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.58, streak),
        new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0.27,
          blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      glow.rotation.x = -Math.PI / 2;
      glow.position.set(x, 0.02, z - streak * 0.32); g.add(glow);
      const s = new THREE.Mesh(new THREE.PlaneGeometry(0.44, streak * 0.9),
        new THREE.MeshBasicMaterial({ map: streakTex, transparent: true, opacity: 0.34,
          blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      s.rotation.x = -Math.PI / 2;
      s.position.set(x, 0.022, z - streak * 0.3); g.add(s);
    }
  }
  puddle(1.7, -8.6, 0.72, 1.15, 2.8);   // foreground wide, pantulan lampu warung
  puddle(-1.25, 3.8, 0.62, 0.95, 2.2);
  puddle(0.7, 12.5, 0.8, 1.2, 2.6);
  puddle(-0.7, -11.6, 0.65, 1.0, 0);

  // ---- dandanan rumah: teras kecil, bangku, pot, jalan batu, jemuran ----
  const eastZ = [-9.5, 6.5, 14.5, 22.5], westZ = [-13.5, -5.5, 2.5, 10.5, 18.5];
  function dressHouse(side, zc) { // side +1 timur (fasad x=5), -1 barat (fasad x=-5)
    const fx = side * 5.0, dir = -side; // arah ke jalan
    const grp = new THREE.Group(); grp.name = 'dandan-rumah'; g.add(grp);
    // atap teras kecil miring di atas pintu (emissive tipis: kanopi tetangga
    // tidak jatuh hitam, kena tumpahan lampu teras)
    const awnTex = tileTexture(11).clone();
    awnTex.repeat.set(2, 1.2); awnTex.needsUpdate = true;
    const awn = box(grp, 1.15, 0.06, 2.5, new THREE.MeshStandardMaterial({
      map: awnTex, roughness: 0.92,
      emissive: 0x9a6a44, emissiveMap: awnTex, emissiveIntensity: night ? 0.04 : 0 }),
      fx + dir * 0.52, 2.52, zc);
    awn.rotation.z = side * 0.32;
    if (night) { // kedalaman teras: bayangan bawah kanopi + kotoran pangkal
      facadeShade(grp, side, zc, 2.7, 1.15, 1.98, 0.42);
      facadeShade(grp, side, zc, 6.3, 0.85, 0.42, 0.3, true);
    }
    for (const dz of [-1.12, 1.12])
      box(grp, 0.08, 2.32, 0.08, woodDark, fx + dir * 1.02, 1.16, zc + dz);
    box(grp, 1.1, 0.1, 2.6, mat(0x9b9182, 0.96), fx + dir * 0.52, 0.05, zc); // pelat teras
    // bangku + pot di teras
    box(grp, 0.34, 0.06, 1.25, wood, fx + dir * 0.62, 0.44, zc + 0.95);
    for (const dz of [0.45, 1.45]) box(grp, 0.3, 0.42, 0.07, woodDark, fx + dir * 0.62, 0.21, zc + dz);
    for (const dz of [-1.35, 1.5]) {
      cyl(grp, 0.13, 0.1, 0.22, mat(0xa0522d, 0.9), fx + dir * 0.85, 0.11, zc + dz, 11);
      leafCluster(grp, fx + dir * 0.85, 0.42, zc + dz, 0.62, 6);
    }
    // jalan batu gerbang -> teras
    for (let i = 0; i < 3; i++)
      box(grp, 0.52, 0.035, 0.62, mat(0xb0a28a, 0.95), side * (3.72 + i * 0.42), 0.018, zc + (R() - 0.5) * 0.08);
    // jemuran di belakang rumah
    const bx = side * 9.6;
    for (const dz of [-1.5, 1.5]) cyl(grp, 0.035, 0.045, 1.85, woodDark, bx, 0.92, zc + dz, 8);
    const line = cyl(grp, 0.008, 0.008, 3.0, mat(0xd8d2c4, 0.7), bx, 1.78, zc, 6);
    line.rotation.x = Math.PI / 2;
    const clothCols = [0xc9d4e2, 0xe2c9c9, 0xf2e4bc, 0xa8bfa5, 0xd8cfc0];
    for (let i = 0; i < 4; i++) {
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.68 + R() * 0.3, 4, 4),
        new THREE.MeshStandardMaterial({ color: pick(clothCols), roughness: 0.95, side: THREE.DoubleSide }));
      const pos = cloth.geometry.attributes.position;
      for (let v = 0; v < pos.count; v++) pos.setZ(v, Math.sin(pos.getX(v) * 9) * 0.035);
      cloth.geometry.computeVertexNormals();
      cloth.position.set(bx, 1.42, zc - 1.15 + i * 0.72);
      cloth.rotation.y = Math.PI / 2; cloth.castShadow = true; grp.add(cloth);
    }
    // tumpukan kayu bakar / kendi di sisi teras
    if (R() < 0.75) {
      for (let i = 0; i < 7; i++) {
        const ly = 0.09 + Math.floor(i / 3) * 0.11, lz = zc - 1.72 + (i % 3) * 0.13;
        const log = cyl(grp, 0.055, 0.055, 0.72, mat(pick([0x7a5a38, 0x8a6844, 0x6e5133]), 0.95),
          fx + dir * 0.45, ly, lz, 8);
        log.rotation.z = Math.PI / 2;
        // ujung potongan kayu terang menghadap jalan + cincin tahun samar
        const cap = new THREE.Mesh(new THREE.CircleGeometry(0.05, 10),
          mat(pick([0xc8a878, 0xbfa070, 0xd4b888]), 0.92));
        cap.position.set(fx + dir * 0.82, ly, lz);
        cap.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
        grp.add(cap);
      }
    } else {
      const jarBig = cyl(grp, 0.24, 0.3, 0.62, mat(0x8a5a3a, 0.9), fx + dir * 0.5, 0.31, zc - 1.7, 13);
      cyl(grp, 0.17, 0.2, 0.07, wood, fx + dir * 0.5, 0.66, zc - 1.7, 13);
    }
  }
  eastZ.forEach(z => dressHouse(1, z));
  westZ.forEach(z => dressHouse(-1, z));

  if (night) {
    // Pool cahaya jendela tumpah ke tepi jalan di depan rumah menyala;
    // rumah timur z=6,5 biru TV (selaras kaca TV di main.js).
    const spill = (side, zc, color, opacity) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 2.0),
        new THREE.MeshBasicMaterial({ map: radialTex, color, transparent: true,
          opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      m.rotation.x = -Math.PI / 2;
      m.position.set(side * 1.95, 0.018, zc); m.renderOrder = 1; g.add(m);
    };
    spill(1, -9.5, 0xffa050, 0.1); spill(-1, -5.5, 0xffa050, 0.1);
    spill(1, 6.5, 0x6f9fd8, 0.13); spill(-1, 2.5, 0xffa050, 0.08);
    spill(1, 14.5, 0xffa050, 0.07); spill(-1, 10.5, 0xffa050, 0.07);
    // Sheen lembap jalan: bercak basah gelap + kilap biru samar tak beraturan
    const damp = (x, z, w, d, color, opacity, add) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d),
        new THREE.MeshBasicMaterial({ map: radialTex, color, transparent: true,
          opacity, depthWrite: false, fog: false,
          blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }));
      m.rotation.x = -Math.PI / 2; m.rotation.z = R() * 0.7 - 0.35;
      m.position.set(x, 0.013, z); m.renderOrder = 1; g.add(m);
    };
    damp(-0.6, -6.4, 3.4, 5.2, 0x140f0a, 0.2, false);
    damp(0.8, 1.8, 3.0, 4.6, 0x140f0a, 0.17, false);
    damp(-0.4, 8.6, 3.6, 5.4, 0x140f0a, 0.19, false);
    damp(0.5, -3.4, 2.6, 4.2, 0x4a6488, 0.07, true);
    damp(-0.7, 5.4, 2.8, 4.4, 0x4a6488, 0.06, true);
    damp(0.3, 15.5, 3.0, 4.8, 0x4a6488, 0.055, true);
  }

  // Sepeda ontel bersandar pagar halaman barat (siluet lived-in di wide):
  // dua roda torus + jari-jari silang, rangka pipa, sadel, stang, keranjang.
  {
    const bike = new THREE.Group(); bike.name = 'sepeda';
    bike.position.set(-3.78, 0, -3.3); bike.rotation.y = 0.06;
    bike.rotation.z = 0.1; // bersandar ke pagar
    const frameMat = mat(0x3a6a5e, 0.55), darkMat = mat(0x26282e, 0.8);
    const wheel = z => {
      const w = new THREE.Group(); w.position.set(0, 0.35, z);
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.026, 8, 28), darkMat);
      tire.rotation.y = Math.PI / 2; tire.castShadow = true; w.add(tire);
      for (let i = 0; i < 3; i++) {
        const sp = cyl(w, 0.006, 0.006, 0.66, mat(0x9aa0a4, 0.5), 0, 0, 0, 5);
        sp.rotation.x = i * Math.PI / 3;
      }
      bike.add(w); return w;
    };
    wheel(-0.52); wheel(0.52);
    const tube = (a, b) => {
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
      const dir = B.clone().sub(A), len = dir.length();
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, len, 7), frameMat);
      m.position.copy(A).addScaledVector(dir, 0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      m.castShadow = true; bike.add(m);
    };
    tube([0, 0.35, -0.52], [0, 0.86, -0.3]);   // seat stay
    tube([0, 0.86, -0.3], [0, 0.34, 0.02]);    // seat tube
    tube([0, 0.34, 0.02], [0, 0.35, -0.52]);   // chain stay
    tube([0, 0.86, -0.3], [0, 0.92, 0.38]);    // top tube
    tube([0, 0.34, 0.02], [0, 0.92, 0.38]);    // down tube
    tube([0, 0.92, 0.38], [0, 0.35, 0.52]);    // fork
    box(bike, 0.09, 0.05, 0.27, mat(0x5a3a22, 0.85), 0, 0.9, -0.32); // sadel kulit
    const bar = cyl(bike, 0.016, 0.016, 0.46, mat(0x9aa0a4, 0.45), 0, 1.0, 0.4, 7);
    bar.rotation.z = Math.PI / 2;
    box(bike, 0.34, 0.26, 0.3, mat(0x8a6a42, 0.95), 0, 0.78, 0.58);  // keranjang anyaman
    box(bike, 0.3, 0.03, 0.34, darkMat, 0, 0.72, -0.55);             // boncengan
    g.add(bike);
  }

  // Jemuran halaman samping rumah Hendra (barat): siluet kain melawan
  // dinding menyala, terbaca di wide. Bukan di koridor jalan.
  {
    const line = new THREE.Group(); line.name = 'jemuran-halaman';
    for (const z of [-7.1, -4.7]) cyl(line, 0.03, 0.04, 1.8, woodDark, -4.35, 0.9, z, 8);
    const rope = cyl(line, 0.007, 0.007, 2.4, mat(0xd8d2c4, 0.7), -4.35, 1.74, -5.9, 6);
    rope.rotation.x = Math.PI / 2;
    const cols = [0xb9c8dc, 0xe4dcc8, 0xc4a4a4];
    cols.forEach((col, i) => {
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.78 - i * 0.1, 4, 4),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.96, side: THREE.DoubleSide,
          emissive: 0x232830, emissiveIntensity: 0.5 }));
      const pos = cloth.geometry.attributes.position;
      for (let v = 0; v < pos.count; v++)
        pos.setZ(v, Math.sin(pos.getX(v) * 8 + i) * 0.04 - Math.abs(pos.getX(v)) * 0.05);
      cloth.geometry.computeVertexNormals();
      cloth.position.set(-4.35, 1.34, -6.65 + i * 0.78);
      cloth.rotation.y = Math.PI / 2; cloth.castShadow = true; line.add(cloth);
    });
    g.add(line);
  }

  // ---- vegetasi berlapis ----
  banana(g, 4.35, -7.1, 1.0);          // dekat warung selatan, tajuk di tepi jalan
  banana(g, -4.5, 6.8, 0.92);
  banana(g, 4.6, 18.6, 1.05);
  banana(g, -4.7, -10.8, 0.88);
  papaya(g, -4.25, -1.8, 1.0);
  papaya(g, 4.4, 10.9, 0.94);
  papaya(g, -4.4, 14.2, 1.02);
  for (const [x, z, s] of [[3.85, -11.6, 1.15], [-3.85, -7.9, 1.0], [3.85, 4.4, 1.05],
      [-3.85, 12.4, 1.1], [3.85, 20.4, 1.0], [-3.9, 21.8, 1.12], [3.8, -13.8, 0.95]])
    leafCluster(g, x, 0.42, z, s, 10);
  // rumpun rumput instanced di tepi pagar/jalan/halaman
  const tuftGeo = (() => {
    const p1 = new THREE.PlaneGeometry(0.34, 0.3); p1.translate(0, 0.15, 0);
    const p2 = p1.clone(); p2.rotateY(Math.PI / 2);
    const merged = mergePlanes(p1, p2); return merged;
  })();
  const tuftMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.97,
    emissive: 0x24351a, emissiveIntensity: 0.22,
    side: THREE.DoubleSide, alphaTest: 0.35, map: grassBladeTexture() });
  const tufts = new THREE.InstancedMesh(tuftGeo, tuftMat, 300);
  for (let i = 0; i < 300; i++) {
    const side = R() < 0.5 ? -1 : 1;
    const x = side * (2.85 + R() * 1.5), z = -16 + R() * 47;
    dummy.position.set(x, 0, z);
    dummy.rotation.set(0, R() * Math.PI, 0);
    const s = 0.5 + R() * 0.75; dummy.scale.set(s, s * (0.7 + R() * 0.65), s);
    dummy.updateMatrix(); tufts.setMatrixAt(i, dummy.matrix);
    tufts.setColorAt(i, new THREE.Color(pick(
      [0x5d7342, 0x6e8552, 0x4a6034, 0x7d9258, 0x8a9a5e, 0x3f5630])));
  }
  tufts.name = 'rumpun-rumput'; g.add(tufts);

  // ---- penutup ujung jalan utara: pos ronda + gapura + pohon melengkung ----
  const pos = new THREE.Group(); pos.name = 'pos-ronda'; pos.position.set(-4.75, 0, 23.6); pos.rotation.y = Math.PI; g.add(pos);
  for (const [dx, dz] of [[-0.85, -0.85], [0.85, -0.85], [-0.85, 0.85], [0.85, 0.85]])
    box(pos, 0.11, 1.0, 0.11, woodDark, dx, 0.5, dz);
  box(pos, 2.15, 0.1, 2.15, wood, 0, 1.02, 0);                    // lantai panggung
  for (const [dx, dz] of [[-0.92, -0.92], [0.92, -0.92], [-0.92, 0.92], [0.92, 0.92]])
    box(pos, 0.1, 1.55, 0.1, woodDark, dx, 1.85, dz);
  box(pos, 2.0, 0.55, 0.06, wood, 0, 1.35, 0.95);                 // sandaran belakang
  box(pos, 0.06, 0.55, 1.9, wood, 0.95, 1.35, 0);
  box(pos, 1.8, 0.07, 0.42, woodLight, 0.1, 1.28, 0.55);          // bangku dalam
  const posRoof = new THREE.Mesh(new THREE.ConeGeometry(1.95, 0.95, 4),
    mat(0x7c4230, 0.94));
  posRoof.position.y = 3.12; posRoof.rotation.y = Math.PI / 4;
  posRoof.castShadow = posRoof.receiveShadow = true; pos.add(posRoof);
  box(pos, 2.35, 0.07, 2.35, woodDark, 0, 2.66, 0);               // lisplang pos
  const kentongan = cyl(pos, 0.085, 0.105, 0.72, mat(0x9a744c, 0.9), -0.92, 2.05, -0.55, 12);
  box(pos, 0.03, 0.4, 0.035, mat(0x3a2a18, 0.95), -1.0, 2.05, -0.55); // celah kentongan
  const posSignTex = signTexture('POS RONDA', null, '#4a3a26', '#ffe9a8');
  const posSign = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 1.35),
    [woodDark, new THREE.MeshStandardMaterial({ map: posSignTex, roughness: 0.85,
      emissive: 0xffffff, emissiveMap: posSignTex, emissiveIntensity: night ? 0.3 : 0 }),
     woodDark, woodDark, woodDark, woodDark]);
  posSign.position.set(-1.02, 2.42, 0); pos.add(posSign);
  const posLamp = hangLamp(g, -3.95, 2.5, 23.6, night ? 13 : 9, 10, night);
  lamps.push(posLamp);

  // gapura desa di z=30,5 — penutup horizon, papan nama desa
  const gapura = new THREE.Group(); gapura.name = 'gapura'; gapura.position.z = 27.8; g.add(gapura);
  for (const sx of [-3.15, 3.15]) {
    box(gapura, 0.42, 4.7, 0.42, mat(0xe4d8c2, 0.92), sx, 2.35, 0);
    box(gapura, 0.58, 0.32, 0.58, mat(0x8a4a30, 0.92), sx, 4.82, 0);
    box(gapura, 0.56, 0.5, 0.56, mat(0xcbb894, 0.92), sx, 0.25, 0);
  }
  box(gapura, 7.1, 0.34, 0.5, mat(0xe4d8c2, 0.92), 0, 4.62, 0);      // balok atas
  box(gapura, 7.3, 0.14, 0.66, mat(0x8a4a30, 0.92), 0, 4.86, 0);     // atap balok
  const gapSignTex = signTexture('DESA KEMANG', 'SELAMAT DATANG', '#2e6b46', '#ffffff');
  const gapSign = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.78, 0.08),
    [woodDark, woodDark, woodDark, woodDark,
     new THREE.MeshStandardMaterial({ map: gapSignTex, roughness: 0.85,
       emissive: 0xffffff, emissiveMap: gapSignTex, emissiveIntensity: night ? 0.3 : 0 }),
     woodDark]);
  gapSign.position.set(0.55, 4.62, -0.3); gapSign.rotation.y = Math.PI; // hadap selatan (kamera)
  gapura.add(gapSign);
  for (const sx of [-3.15, 3.15]) leafCluster(gapura, sx * 1.18, 0.5, 0.3, 1.25, 10);

  // garis pohon jauh berlapis di belakang gapura: baris depan + baris
  // belakang lebih tinggi/gelap, siluet tidak rata kena fog
  let farSeed = 900;
  for (let x = -15; x <= 15; x += 2.6) {
    const t = farTree(farSeed += 13, 5.6 + R() * 1.8);
    t.position.set(x + (R() - 0.5) * 1.2, 0, 34.5 + R() * 2.5);
    t.rotation.y = R() * Math.PI * 2; g.add(t);
  }
  for (let x = -16; x <= 16; x += 3.4) {
    const t = farTree(farSeed += 29, 7.4 + R() * 2.2);
    t.position.set(x + (R() - 0.5) * 1.6, 0, 39 + R() * 3);
    t.rotation.y = R() * Math.PI * 2; g.add(t);
  }
  for (let x = -12; x <= 12; x += 2.3) { // understory: jalan hilang ke vegetasi+fog
    const b = shrub(farSeed += 7, 1.7 + R() * 0.9);
    b.position.set(x + (R() - 0.5) * 1.1, 0, 32.6 + R() * 2.2);
    b.rotation.y = R() * Math.PI * 2; g.add(b);
  }
  // rambatan di pilar gapura (sisi luar, tidak menutupi papan nama)
  for (const sx of [-3.42, 3.42]) {
    const vine = hangingVine(sx < 0 ? 61 : 67, 1.7);
    vine.position.set(sx, 4.55, 27.55); g.add(vine);
  }

  return { group: g, lamps };
}

function mergePlanes(a, b) {
  const pa = a.attributes.position, pb = b.attributes.position;
  const na = a.attributes.normal, nb = b.attributes.normal;
  const ua = a.attributes.uv, ub = b.attributes.uv;
  const pos = [], nor = [], uv = [], idx = [];
  for (const [p, n, u, off] of [[pa, na, ua, 0], [pb, nb, ub, pa.count]]) {
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nor.push(n.getX(i), n.getY(i), n.getZ(i)); uv.push(u.getX(i), u.getY(i)); }
    const index = (off === 0 ? a : b).index;
    for (let i = 0; i < index.count; i++) idx.push(index.getX(i) + off);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  return geo;
}
function grassBladeTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const ctx = c.getContext('2d'); const r = rng(97);
  ctx.clearRect(0, 0, 128, 128);
  for (let i = 0; i < 46; i++) {
    const x = 8 + r() * 112, hgt = 46 + r() * 74, lean = (r() - 0.5) * 30;
    ctx.strokeStyle = ['#5d7342', '#6e8552', '#4f6638', '#7d9258'][i % 4];
    ctx.lineWidth = 2.6 + r() * 2.2; ctx.beginPath();
    ctx.moveTo(x, 128); ctx.quadraticCurveTo(x + lean * 0.3, 128 - hgt * 0.6, x + lean, 128 - hgt);
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function hangLamp(parent, x, y, z, intensity, dist, night) {
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.name = 'lampu-pos';
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.16, 16, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x2e4a3a, roughness: 0.55, side: THREE.DoubleSide }));
  shade.position.y = 0.05; shade.castShadow = true; grp.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xffe2b0, emissive: 0xffb45e,
      emissiveIntensity: night ? 4.2 : 2.6 }));
  bulb.position.y = -0.04; grp.add(bulb);
  const light = new THREE.PointLight(0xffb45e, intensity, dist, 1.9);
  light.position.y = -0.08; grp.add(light);
  parent.add(grp);
  return { g: grp, light, bulb, base: intensity };
}
