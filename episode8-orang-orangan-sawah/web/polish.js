// POLISH SET 3D seluruh kampung Desa Kemang (still proof).
// Prinsip sama dengan proof pos ronda: cahaya malam teal + lampu hangat
// lembut, saturasi material diturunkan, bayangan lembut, kabut berlapis
// (bidang lembut, BUKAN partikel titik), paving basah berkilau, properti
// kampung hidup di samping bangunan. Semua prop menapak tanah/meja,
// tidak ada yang melayang. Denah tidak berubah.
import * as THREE from 'three';
import { pavingTexture, brickTexture } from './textures.js';

export function applyPolish({ scene, worldGroup, lamps, renderer, waktu = 'malam' }) {
  const DAY = waktu === 'pagi' || waktu === 'sore';
  const P = waktu === 'pagi'
    ? { lamp: 0.5, sat: 0.90, li: 1.03, ground: 0x6b8f62, big: 0x75966a, rim: 0xbfe0ff, rimI: 0.35,
        hemiSky: 0xd6ecff, hemiGnd: 0x8a7a5e, hemiI: 0.25, pool: 0.04, fogMul: 0.35,
        fogCol: '235,242,238', pave: 0xffffff, paveRough: 0.9, leaf: 0x3f6b3a, leaf2: 0x4d7d42,
        hill: 0x7f9c74, hillEm: 0x1c2416 }
    : waktu === 'sore'
    ? { lamp: 0.7, sat: 0.96, li: 1.0, ground: 0x5d7a52, big: 0x68855c, rim: 0xffc98a, rimI: 0.5,
        hemiSky: 0xffe0b8, hemiGnd: 0x6a563e, hemiI: 0.2, pool: 0.12, fogMul: 0.55,
        fogCol: '245,214,178', pave: 0xf6dcb4, paveRough: 0.88, leaf: 0x385f36, leaf2: 0x456f3c,
        hill: 0x5f7042, hillEm: 0x2e2110 }
    : { lamp: 0.45, sat: 0.62, li: 0.94, ground: 0x2c4038, big: 0x55705f, rim: 0x7fd8e0, rimI: 0.85,
        hemiSky: 0x7fc4cc, hemiGnd: 0x10201e, hemiI: 0.4, pool: 0.26, fogMul: 1,
        fogCol: '150,190,200', pave: 0x8d99a2, paveRough: 0.3, leaf: 0x2e4c34, leaf2: 0x3a5c3c,
        hill: 0x24384c, hillEm: 0x000000 };
  const mat = (c, r = 0.9) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  const wood = mat(0x6e4f33), woodD = mat(0x4c3722), bamboo = mat(0x9a8a5c, 0.85);
  const leaf = mat(P.leaf, 0.95), leaf2 = mat(P.leaf2, 0.95);

  // ---- cahaya & material: oranye membara -> malam teal aksen hangat ----
  const seen = new Set();
  scene.traverse(o => {
    if (o.isPointLight) { o.intensity *= P.lamp; o.color.set(0xffc27d); }
    if (o.isDirectionalLight && o.castShadow) {
      o.shadow.mapSize.set(2048, 2048); o.shadow.radius = 6;
    }
    if (o.isMesh && o.material && o.material.isMeshStandardMaterial && !seen.has(o.material)) {
      seen.add(o.material);
      const m = o.material;
      m.roughness = Math.min(1, (m.roughness ?? 0.95) * 0.92);
      if (m.color) {
        const hsl = {}; m.color.getHSL(hsl);
        m.color.setHSL(hsl.h, Math.max(0, hsl.s * P.sat), Math.min(1, hsl.l * P.li));
      }
      if (m.emissiveIntensity > 1.2) m.emissiveIntensity *= 0.35; // bohlam tidak jadi bola cahaya
      else if (m.emissiveIntensity > 0.5) m.emissiveIntensity *= 0.65;
      if (m.map) m.map.anisotropy = 8;
      // bidang tanah luas set: gelapkan supaya tidak hijau terang di wide
      if (o.geometry && o.geometry.type === 'PlaneGeometry' &&
          o.geometry.parameters && o.geometry.parameters.width >= 80)
        m.color.set(P.big);
    }
  });
  // Bukit jauh penutup horizon (sawah/keramba): warna aslinya biru gelap
  // malam, di pagi/sore terbaca pita biru mencolok di bawah pepohonan.
  // Ganti sadar-waktu: pagi hijau lembut, sore hijau keemasan berkabut
  // hangat menyatu langit, malam tetap biru gelap.
  scene.traverse(o => {
    if (o.name === 'bukit-jauh' && o.material && o.material.color) {
      o.material = o.material.clone();
      o.material.color.set(P.hill);
      if (o.material.emissive) o.material.emissive.set(P.hillEm);
      o.material.roughness = 1;
    }
  });
  // base lampu diskala juga: renderStill menulis ulang intensity dari base
  for (const l of lamps) { l.base *= P.lamp; l.light.intensity = l.base; }
  const rim = new THREE.DirectionalLight(P.rim, P.rimI);
  rim.position.set(-30, 22, -26); scene.add(rim);
  const hemi = new THREE.HemisphereLight(P.hemiSky, P.hemiGnd, P.hemiI); scene.add(hemi);
  if (renderer) { renderer.shadowMap.type = THREE.PCFSoftShadowMap; }

  // ---- helper prop (semua menapak tanah y=0 kecuali disebut) ----
  const G = new THREE.Group(); G.name = 'polish-kampung'; worldGroup.add(G);
  const bx = (w, h, d, c, x, y, z, ry = 0, parent = G) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof c === 'number' ? mat(c) : c);
    m.position.set(x, y, z); m.rotation.y = ry;
    m.castShadow = m.receiveShadow = true; parent.add(m); return m;
  };
  const tube = (a, b, r, c, parent = G) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const d = B.clone().sub(A), len = d.length();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 7),
      typeof c === 'number' ? mat(c, 0.8) : c);
    m.position.copy(A).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    m.castShadow = true; parent.add(m); return m;
  };
  function bench(x, z, ry = 0) {
    const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = ry; G.add(b);
    for (let i = 0; i < 3; i++) bx(1.5, 0.05, 0.13, wood, 0, 0.46, -0.16 + i * 0.16, 0, b);
    for (let i = 0; i < 2; i++) bx(1.5, 0.11, 0.04, wood, 0, 0.72 + i * 0.2, 0.24, 0, b);
    for (const sx of [-0.65, 0.65]) {
      bx(0.07, 0.46, 0.42, woodD, sx, 0.23, 0, 0, b);
      bx(0.07, 0.55, 0.05, woodD, sx, 0.72, 0.24, 0, b);
    }
  }
  function pots(list) {
    list.forEach(([x, z], i) => {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.3, 10), mat(0x8a5a40));
      pot.position.set(x, 0.15, z); pot.castShadow = true; G.add(pot);
      const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 1), i % 2 ? leaf : leaf2);
      s.position.set(x, 0.52, z); s.scale.y = 0.82; s.castShadow = true; G.add(s);
    });
  }
  function shrubs(list) {
    list.forEach(([x, z, r], i) => {
      const s = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), i % 2 ? leaf2 : leaf);
      s.position.set(x, r * 0.72, z); s.scale.y = 0.78; s.castShadow = true; G.add(s);
    });
  }
  function jemuran(x, z, ry = 0) {
    const j = new THREE.Group(); j.position.set(x, 0, z); j.rotation.y = ry; G.add(j);
    tube([-1.8, 0, 0], [-1.8, 2.05, 0], 0.035, woodD, j);
    tube([1.8, 0, 0], [1.8, 2.05, 0], 0.035, woodD, j);
    tube([-1.8, 2.0, 0], [1.8, 2.0, 0], 0.008, 0x222222, j);
    [0x7a8a96, 0xa89880, 0x6e7f74, 0x96786a, 0x8090a4].forEach((c, i) => {
      const cl = bx(0.46, 0.58, 0.02, c, -1.35 + i * 0.68, 1.7, 0, 0, j);
      cl.rotation.z = i % 2 ? 0.05 : -0.04;
    });
  }
  function bicycle(x, z, ry = 0) {
    const bike = new THREE.Group(); bike.position.set(x, 0, z);
    bike.rotation.y = ry; bike.rotation.z = 0.1; G.add(bike);
    const tyre = mat(0x1c1e20, 0.7), frameM = mat(0x5e7a72, 0.5);
    for (const wx of [-0.42, 0.42]) {
      const w = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.022, 8, 24), tyre);
      w.position.set(wx, 0.3, 0); w.castShadow = true; bike.add(w);
    }
    tube([-0.42, 0.3, 0], [0, 0.62, 0], 0.02, frameM, bike);
    tube([0, 0.62, 0], [0.42, 0.3, 0], 0.02, frameM, bike);
    tube([-0.42, 0.3, 0], [-0.05, 0.34, 0], 0.02, frameM, bike);
    tube([-0.05, 0.34, 0], [0.38, 0.66, 0], 0.02, frameM, bike);
    tube([0.38, 0.66, 0], [0.42, 0.3, 0], 0.018, frameM, bike);
    tube([0.34, 0.72, -0.2], [0.34, 0.72, 0.2], 0.016, tyre, bike);
    bx(0.24, 0.05, 0.12, 0x3a2c20, -0.08, 0.68, 0, 0, bike);
  }
  function cart(x, z, ry = 0) {
    const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; G.add(c);
    const tyre = mat(0x1c1e20, 0.7);
    bx(1.5, 0.62, 0.85, 0x7a5c3a, 0, 0.78, 0, 0, c);
    bx(1.56, 0.06, 0.92, woodD, 0, 1.12, 0, 0, c);
    for (const px of [-0.68, 0.68]) for (const pz of [-0.36, 0.36])
      tube([px, 1.1, pz], [px, 1.95, pz], 0.025, woodD, c);
    const canopy = bx(1.7, 0.05, 1.05, 0x8a6a4a, 0, 2.0, 0, 0, c); canopy.rotation.z = 0.06;
    for (const wx of [-0.5, 0.5]) {
      const w = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.03, 8, 20), tyre);
      w.position.set(wx, 0.27, 0.46); w.castShadow = true; c.add(w);
    }
    tube([-0.75, 0.75, 0.25], [-1.35, 0.45, 0.25], 0.025, woodD, c);
    tube([-0.75, 0.75, -0.25], [-1.35, 0.45, -0.25], 0.025, woodD, c);
    bx(0.5, 0.3, 0.5, 0xa88a5e, -0.3, 1.32, 0, 0.2, c);
    bx(0.42, 0.24, 0.42, 0x8a9a8a, 0.32, 1.29, 0.05, -0.15, c);
  }
  function crates(x, z, ry = 0) {
    bx(0.55, 0.4, 0.55, 0xa88a5e, x, 0.2, z, ry);
    bx(0.48, 0.36, 0.48, 0x8a9a8a, x + 0.06, 0.58, z - 0.04, ry + 0.25);
    bx(0.5, 0.38, 0.5, 0x96786a, x + 0.62, 0.19, z + 0.18, ry - 0.2);
  }
  function barrels(x, z) {
    [[0, 0], [0.55, 0.22], [0.24, -0.48]].forEach(([dx, dz], i) => {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.78, 12),
        mat([0x4a6a72, 0x7a5c3a, 0x5e6e5a][i], 0.7));
      b.position.set(x + dx, 0.39, z + dz); b.castShadow = true; G.add(b);
    });
  }
  function bambooFence(x0, z0, x1, z1) {
    const n = Math.max(6, Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.32));
    for (let i = 0; i <= n; i++) {
      const t = i / n, h = 1.02 + ((i * 37) % 5) * 0.045;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, h, 6), bamboo);
      p.position.set(x0 + (x1 - x0) * t, h / 2, z0 + (z1 - z0) * t);
      p.castShadow = true; G.add(p);
    }
    tube([x0, 0.82, z0], [x1, 0.82, z1], 0.022, woodD);
    tube([x0, 0.38, z0], [x1, 0.38, z1], 0.022, woodD);
  }
  function brickSkirt(x, z, len, ry) {
    const tex = brickTexture(131).clone();
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(len / 1.6, 0.8); tex.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.BoxGeometry(len, 1.05, 0.1),
      new THREE.MeshStandardMaterial({ map: tex, bumpMap: brickTexture(131).userData.bump,
        bumpScale: 0.5, color: 0xb98a72, roughness: 0.9 }));
    m.position.set(x, 0.52, z); m.rotation.y = ry;
    m.castShadow = m.receiveShadow = true; G.add(m);
  }

  {
    const gnd = new THREE.Mesh(new THREE.PlaneGeometry(420, 420),
      new THREE.MeshStandardMaterial({ color: P.ground, roughness: 1 }));
    gnd.rotation.x = -Math.PI / 2; gnd.position.set(4, -0.05, 0);
    gnd.receiveShadow = true; G.add(gnd);
  }
  // ---- dressing per lokasi (samping bangunan, tidak menutupi subjek) ----
  // warung Bu Sari + rumah Galih/Hendra
  bench(3.95, -4.6, Math.PI / 2); pots([[4.15, -3.6], [4.15, 0.9], [4.3, -6.4]]);
  crates(4.35, 2.1, 0.3); bicycle(4.55, -12.6, 0.4);
  jemuran(5.6, -13.4, 0.25); pots([[4.3, -11.2], [4.3, -7.9]]);
  bench(-4.45, -8.9, -Math.PI / 2); pots([[-4.3, -7.6], [-4.3, -3.4]]);
  bicycle(-4.7, -2.5, -0.35); jemuran(-5.7, 0.4, -0.2);
  brickSkirt(5.02, 6.5, 6.2, Math.PI / 2); brickSkirt(-5.02, 2.5, 6.2, Math.PI / 2);
  brickSkirt(-5.02, 10.5, 6.2, Math.PI / 2); brickSkirt(5.02, 14.5, 6.2, Math.PI / 2);
  // pos ronda (isi sisi seperti proof polish 2)
  bench(1.85, 20.55, -0.55); bicycle(4.75, 21.35, -0.5); cart(6.1, 22.3, -0.62);
  bambooFence(-3.2, 22.6, 6.4, 25.2); jemuran(-0.6, 24.75, 0.27);
  pots([[-0.4, 20.7], [0.55, 20.95], [3.35, 20.75], [4.6, 21.6], [-1.7, 21.8]]);
  shrubs([[-2.9, 21.9, 0.55], [5.9, 24.0, 0.7], [-4.2, 23.6, 0.65], [2.2, 23.9, 0.5]]);
  // musala
  bench(10.6, 14.3, 0.15); pots([[10.9, 15.3], [10.9, 21.8], [12.2, 22.6]]);
  shrubs([[9.8, 22.9, 0.6], [20.5, 14.2, 0.7], [20.8, 22.8, 0.62]]);
  bicycle(10.4, 21.2, 0.9); bambooFence(9.2, 23.4, 19.5, 23.4);
  // jembatan/sungai: kedua landing
  bench(23.6, 10.2, 0.5); pots([[24.3, 16.4], [23.4, 16.9]]);
  shrubs([[22.8, 9.4, 0.6], [40.8, 16.8, 0.7], [41.4, 9.8, 0.62]]);
  crates(40.2, 16.2, -0.3); bambooFence(21.5, 17.6, 26.5, 17.6);
  // gang barat + sumur tua
  bench(-21.2, 2.6, -0.4); pots([[-21.8, -4.6], [-23.2, 3.4], [-19.6, 3.1]]);
  jemuran(-19.8, -5.2, 0.15); shrubs([[-27.8, 2.8, 0.65], [-27.6, -5.6, 0.6], [-18.6, 4.6, 0.55]]);
  bicycle(-20.6, 1.4, 1.2); bambooFence(-17.5, 4.9, -26.5, 4.9);
  // bengkel Mas Dedi
  crates(-2.2, -25.6, 0.2); barrels(-3.6, -25.9); bicycle(1.9, -24.9, 0.7);
  pots([[2.6, -20.2], [-8.9, -18.4]]); shrubs([[-9.4, -25.4, 0.62], [3.1, -26.2, 0.55]]);
  // ban bekas bertumpuk di apron bengkel
  [[-1.2, -25.9, 0.16], [-1.2, -25.9, 0.47], [-0.45, -26.15, 0.16]].forEach(([x, z, y]) => {
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.13, 9, 20), mat(0x1c1e20, 0.75));
    t.rotation.x = Math.PI / 2; t.position.set(x, y, z); t.castShadow = true; G.add(t);
  });
  // sekolah
  bench(-15.2, -26.9, 0.1); pots([[-14.4, -28.2], [-24.6, -28.4], [-24.9, -26.6]]);
  shrubs([[-13.6, -25.8, 0.6], [-25.6, -30.5, 0.7], [-13.9, -34.8, 0.62]]);
  bicycle(-14.8, -30.6, 1.35); bambooFence(-13.2, -25.4, -25.8, -25.4);
  // sawah/saung
  bench(46.8, 20.4, 0.6); pots([[47.6, 21.6], [56.4, 21.8]]);
  crates(56.8, 23.4, 0.4); shrubs([[45.9, 27.8, 0.66], [57.6, 28.2, 0.7]]);
  bambooFence(45.5, 29.6, 57.5, 29.6);
  // keramba
  bench(43.8, -16.4, -0.5); crates(44.6, -8.6, 0.35); barrels(43.4, -7.4);
  pots([[42.8, -14.8], [45.2, -18.9]]); shrubs([[41.9, -19.6, 0.62], [42.2, -5.9, 0.58]]);
  // kebun/makam
  bench(-30.8, 10.6, -0.7); pots([[-31.6, 4.2], [-30.4, 3.4]]);
  shrubs([[-29.8, 12.4, 0.66], [-44.5, 2.8, 0.75], [-44.8, 13.8, 0.7]]);
  bambooFence(-29.6, 13.2, -35.5, 13.2);


  // ---- detail hidup per lokasi (permintaan bos: kampung diperkaya) ----
  // Semua prop bertumpu tanah/dek/meja/rak/gantungan yang terlihat.
  // Penempatan di sisi frame mengikuti kamera medium tiap lokasi,
  // bukan di jalur tokoh dan tidak menutupi subjek utama.
  const cyl = (rt, rb, h, c, x, y, z, seg = 14, parent = G) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg),
      typeof c === 'number' ? mat(c, 0.78) : c);
    m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
    parent.add(m); return m;
  };
  const ball = (r, c, x, y, z, sx = 1, sy = 1, sz = 1, parent = G) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 13),
      typeof c === 'number' ? mat(c, 0.9) : c);
    m.position.set(x, y, z); m.scale.set(sx, sy, sz);
    m.castShadow = m.receiveShadow = true; parent.add(m); return m;
  };
  const signBoard = (lines, bg, fg, w, h, x, y, z, ry, accent = '#f2c14e') => {
    const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w);
    const g = c.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = accent; g.lineWidth = 10; g.strokeRect(12, 12, c.width - 24, c.height - 24);
    g.textAlign = 'center'; g.fillStyle = fg;
    lines.forEach((ln, i) => {
      let fs = i ? 44 : 58;
      g.font = `bold ${fs}px sans-serif`;
      while (g.measureText(ln).width > c.width - 56 && fs > 20) {
        fs -= 2; g.font = `bold ${fs}px sans-serif`;
      }
      g.fillText(ln, c.width / 2, c.height * (i + 1) / (lines.length + 0.55));
    });
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const board = new THREE.Group(); board.position.set(x, y, z); board.rotation.y = ry; G.add(board);
    bx(w + 0.08, h + 0.08, 0.055, woodD, 0, 0, -0.035, 0, board);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.86 }));
    face.position.z = 0.012; face.castShadow = true; board.add(face);
    return board;
  };
  const sandals = (x, y, z, ry = 0, c = 0x31556e) => {
    const s = new THREE.Group(); s.position.set(x, y, z); s.rotation.y = ry; G.add(s);
    for (const dx of [-0.09, 0.09]) {
      bx(0.11, 0.025, 0.29, c, dx, 0.013, 0, dx * 0.35, s);
      tube([dx - 0.045, 0.035, 0.07], [dx, 0.075, -0.015], 0.011, 0xe8ddc8, s);
      tube([dx + 0.045, 0.035, 0.07], [dx, 0.075, -0.015], 0.011, 0xe8ddc8, s);
    }
  };
  const broom = (x, z, ry = 0, baseY = 0) => {
    const b = new THREE.Group(); b.position.set(x, baseY, z); b.rotation.y = ry; G.add(b);
    tube([0, 0.08, 0], [0.24, 1.28, 0], 0.021, 0x9a7448, b);
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.42, 12), mat(0xc4a15e, 0.98));
    head.position.set(-0.035, 0.2, 0); head.rotation.z = -0.18; head.scale.z = 0.48;
    head.castShadow = true; b.add(head);
    cyl(0.055, 0.065, 0.09, 0x7a4a30, 0.025, 0.42, 0, 10, b);
  };
  const bucket = (x, y, z, c = 0x31556e, r = 0.19, h = 0.32) => {
    cyl(r, r * 0.78, h, c, x, y + h / 2, z, 16);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.018, 7, 22), mat(c, 0.65));
    rim.rotation.x = Math.PI / 2; rim.position.set(x, y + h, z); rim.castShadow = true; G.add(rim);
    tube([x - r, y + h - 0.02, z], [x, y + h + r * 0.72, z], 0.012, 0x555c60);
    tube([x, y + h + r * 0.72, z], [x + r, y + h - 0.02, z], 0.012, 0x555c60);
  };

  // Warung: krat botol, galon, spanduk, kursi plastik, kucing tidur.
  {
    const krat = new THREE.Group(); krat.position.set(2.55, 0, -5.68); krat.rotation.y = -0.12; G.add(krat);
    bx(0.58, 0.34, 0.42, 0x245f8f, 0, 0.17, 0, 0, krat);
    bx(0.62, 0.05, 0.46, 0x174a72, 0, 0.355, 0, 0, krat);
    for (let i = 0; i < 6; i++) {
      const bx0 = -0.18 + (i % 3) * 0.18, bz0 = i < 3 ? -0.1 : 0.1;
      cyl(0.045, 0.052, 0.27, i % 2 ? 0x6b3b22 : 0x315c46, bx0, 0.48, bz0, 10, krat);
      cyl(0.018, 0.032, 0.09, 0xd8c9a8, bx0, 0.655, bz0, 8, krat);
    }
    // galon di paving, leher dan tutupnya jelas
    cyl(0.17, 0.19, 0.46, 0x6fb7d8, 3.18, 0.23, -5.28, 18);
    cyl(0.075, 0.14, 0.13, 0x8fc9e4, 3.18, 0.525, -5.28, 16);
    cyl(0.055, 0.055, 0.07, 0x245f8f, 3.18, 0.62, -5.28, 12);
    // spanduk kain di pagar, dua tiang menapak paving
    tube([3.36, 0, -0.15], [3.36, 1.62, -0.15], 0.028, woodD);
    tube([3.36, 0, 1.85], [3.36, 1.62, 1.85], 0.028, woodD);
    signBoard(['KOPI & GORENGAN', 'BUKA PAGI - MALAM'], '#f4e3ba', '#6b341f',
      2.0, 0.62, 3.34, 1.22, 0.85, -Math.PI / 2, '#b5532e');
    const plasticChair = (x, z, ry, c) => {
      const ch = new THREE.Group(); ch.position.set(x, 0, z); ch.rotation.y = ry; G.add(ch);
      bx(0.46, 0.05, 0.44, c, 0, 0.45, 0, 0, ch);
      const back = bx(0.46, 0.52, 0.045, c, 0, 0.76, 0.22, 0, ch); back.rotation.x = -0.1;
      for (const dx of [-0.18, 0.18]) for (const dz of [-0.17, 0.17])
        tube([dx, 0, dz], [dx * 0.88, 0.45, dz * 0.88], 0.022, c, ch);
    };
    plasticChair(3.05, -4.05, -1.35, 0x2e7d6b);
    plasticChair(3.72, -4.72, -1.85, 0xc65a35);
    cyl(0.3, 0.3, 0.045, 0xe8ddc8, 3.38, 0.52, -4.38, 20); // meja plastik kecil
    tube([3.38, 0, -4.38], [3.38, 0.5, -4.38], 0.035, 0x8a6a4a);
    cyl(0.11, 0.16, 0.04, 0x6e5133, 3.38, 0.02, -4.38, 14);
    cyl(0.045, 0.035, 0.09, 0xf2ead8, 3.28, 0.59, -4.46, 12); // cangkir di meja
    // kucing tidur melingkar di paving teduh, ekor menempel badan
    const cat = new THREE.Group(); cat.position.set(2.12, 0, -6.32); cat.rotation.y = 0.55; G.add(cat);
    ball(0.24, 0xb57945, 0, 0.105, 0, 1.18, 0.48, 0.9, cat);
    ball(0.145, 0xc48a52, 0.2, 0.12, 0.08, 1, 0.78, 0.9, cat);
    for (const dx of [0.13, 0.27]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.1, 4), mat(0xa96f3e));
      ear.position.set(dx, 0.245, 0.08); ear.rotation.y = Math.PI / 4; ear.castShadow = true; cat.add(ear);
    }
    const tail = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.032, 8, 22, Math.PI * 1.25), mat(0x9a6538));
    tail.rotation.x = Math.PI / 2; tail.rotation.z = 0.5; tail.position.set(-0.03, 0.045, 0.02);
    tail.castShadow = true; cat.add(tail);
    bx(0.11, 0.012, 0.018, 0x4a2e1e, 0.315, 0.135, 0.145, 0.3, cat); // mata terpejam
  }

  // Rumah Galih/Hendra: jemuran tambahan terbaca, pot, sepeda lama,
  // sapu bersandar pagar dan sandal di depan teras.
  jemuran(3.82, -12.75, Math.PI / 2);
  pots([[4.05, -6.15], [4.05, -12.95], [5.0, -13.15]]);
  sandals(3.82, 0.025, -9.72, -Math.PI / 2, 0x31556e);
  broom(3.66, -11.05, 0.2);
  jemuran(-5.25, -8.65, -0.08);
  pots([[-4.05, -8.15], [-4.05, -2.15], [-5.05, -1.45]]);
  sandals(-3.82, 0.025, -7.35, Math.PI / 2, 0x7a4a30);
  broom(-3.58, -4.25, -0.2);

  // Pos ronda: papan jadwal berdiri, catur + termos di meja kecil,
  // sandal cadangan di pelat beton.
  tube([2.42, 0, 15.02], [2.42, 1.18, 15.02], 0.03, woodD);
  tube([2.42, 0, 16.08], [2.42, 1.18, 16.08], 0.03, woodD);
  signBoard(['JADWAL RONDA', 'SENIN - MINGGU'], '#24483a', '#ffffff',
    0.92, 0.58, 2.4, 0.98, 15.55, -Math.PI / 2, '#f2c14e');
  {
    const table = new THREE.Group(); table.position.set(1.28, 0, 15.72); table.rotation.y = -0.18; G.add(table);
    bx(0.72, 0.055, 0.58, wood, 0, 0.5, 0, 0, table);
    for (const dx of [-0.3, 0.3]) for (const dz of [-0.22, 0.22])
      bx(0.055, 0.5, 0.055, woodD, dx, 0.25, dz, 0, table);
    for (let ix = 0; ix < 4; ix++) for (let iz = 0; iz < 4; iz++)
      bx(0.085, 0.018, 0.085, (ix + iz) % 2 ? 0x5e3b22 : 0xe8d4ae,
        -0.22 + ix * 0.09, 0.54, -0.14 + iz * 0.09, 0, table);
    for (let i = 0; i < 6; i++)
      cyl(0.026, 0.033, 0.075, i % 2 ? 0x2c2118 : 0xf0dfba,
        -0.22 + (i % 4) * 0.09, 0.585, i < 4 ? -0.14 : 0.13, 10, table);
    cyl(0.075, 0.085, 0.31, 0xb84335, 0.25, 0.685, 0.13, 16, table); // termos
    cyl(0.055, 0.065, 0.07, 0xf0dfba, 0.25, 0.875, 0.13, 14, table);
    cyl(0.04, 0.032, 0.075, 0xf2ead8, 0.24, 0.565, -0.16, 12, table);
  }
  sandals(2.72, 0.095, 16.48, -Math.PI / 2, 0x31556e);

  // Musala: rak sandal berisi pasangan sandal + bedug kecil berstandar.
  {
    const rack = new THREE.Group(); rack.position.set(10.85, 0.07, 17.32); rack.rotation.y = Math.PI / 2; G.add(rack);
    for (const dx of [-0.52, 0.52]) bx(0.06, 0.78, 0.38, woodD, dx, 0.39, 0, 0, rack);
    for (const y of [0.14, 0.46, 0.78]) bx(1.12, 0.045, 0.4, wood, 0, y, 0, 0, rack);
    const cols = [0x31556e, 0x7a4a30, 0x3f6b4a, 0x8a3b35, 0x44546e, 0x6e5a35];
    cols.forEach((c, i) => {
      const y = i < 3 ? 0.165 : 0.485, x = -0.34 + (i % 3) * 0.34;
      for (const dz of [-0.085, 0.085]) {
        bx(0.27, 0.025, 0.1, c, x, y + 0.013, dz, 0, rack);
        tube([x + 0.07, y + 0.035, dz - 0.04], [x + 0.015, y + 0.075, dz], 0.01, 0xe8ddc8, rack);
        tube([x + 0.07, y + 0.035, dz + 0.04], [x + 0.015, y + 0.075, dz], 0.01, 0xe8ddc8, rack);
      }
    });
    const bedug = new THREE.Group(); bedug.position.set(10.85, 0.07, 19.68); bedug.rotation.y = 0.12; G.add(bedug);
    for (const dx of [-0.42, 0.42]) {
      tube([dx, 0, -0.3], [dx, 0.58, 0], 0.04, woodD, bedug);
      tube([dx, 0, 0.3], [dx, 0.58, 0], 0.04, woodD, bedug);
    }
    tube([-0.48, 0.18, 0], [0.48, 0.18, 0], 0.032, woodD, bedug);
    const drum = cyl(0.34, 0.34, 0.92, 0x7a4a2c, 0, 0.72, 0, 20, bedug);
    drum.rotation.z = Math.PI / 2;
    for (const dx of [-0.47, 0.47]) {
      const skin = cyl(0.325, 0.325, 0.035, 0xe4cf9f, dx, 0.72, 0, 20, bedug);
      skin.rotation.z = Math.PI / 2;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.025, 8, 24), mat(0x4c3722));
      ring.rotation.y = Math.PI / 2; ring.position.set(dx, 0.72, 0); ring.castShadow = true; bedug.add(ring);
    }
    tube([-0.18, 0.98, 0.28], [0.22, 0.82, 0.43], 0.02, 0x9a7448, bedug); // pemukul di badan bedug
    ball(0.055, 0xe4cf9f, 0.24, 0.81, 0.44, 1, 1, 1, bedug);
  }

  // Jembatan: pagar bambu landing timur, perahu kecil tertambat,
  // keranjang ikan + ember di plateau barat.
  bambooFence(39.1, 10.15, 43.6, 10.15);
  bambooFence(39.1, 16.55, 43.6, 16.55);
  {
    const boat = new THREE.Group(); boat.position.set(33.85, 0.045, 11.55); boat.rotation.y = -0.08; G.add(boat);
    const hull = bx(0.82, 0.34, 3.15, 0x6e4a2e, 0, 0.18, 0, 0, boat);
    hull.scale.x = 1;
    const bow = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.85, 4), mat(0x7a5332));
    bow.rotation.x = Math.PI / 2; bow.rotation.y = Math.PI / 4;
    bow.position.set(0, 0.2, 1.92); bow.scale.y = 0.48; bow.castShadow = true; boat.add(bow);
    bx(0.68, 0.06, 2.85, 0x3f2d1e, 0, 0.37, 0, 0, boat);
    for (const z of [-0.85, 0, 0.85]) bx(0.7, 0.055, 0.24, wood, 0, 0.43, z, 0, boat);
    tube([0.18, 0.3, -0.85], [0.3, 0.22, 0.75], 0.025, 0x9a7448, boat); // dayung menyentuh air
    bx(0.2, 0.035, 0.42, 0x9a7448, 0.76, 0.055, -1.82, 0.35, boat);
    tube([0, 0.42, 2.15], [1.45, 0.48, 3.25], 0.014, 0xd8c9a8, boat); // tali tambat ke tebing
  }
  tube([29.75, 0.42, 12.55], [29.75, 1.05, 12.55], 0.045, woodD); // tiang tambat di plateau
  bucket(26.15, 0.42, 11.15, 0x31556e, 0.18, 0.3);
  cyl(0.3, 0.22, 0.34, 0xa88a5e, 26.75, 0.59, 15.65, 14); // keranjang ikan

  // Gang/sumur: timba cadangan, gayung, kendi dan tali melingkar di plaza.
  bucket(-23.82, 0.04, -2.72, 0x31556e, 0.2, 0.34);
  cyl(0.11, 0.085, 0.13, 0xc65a35, -23.38, 0.105, -2.35, 14); // gayung di plaza
  tube([-23.44, 0.13, -2.41], [-23.64, 0.2, -2.61], 0.014, 0x8a4a30);
  ball(0.27, 0x9a5a38, -27.15, 0.25, -3.15, 1, 0.92, 1); // kendi tanah
  cyl(0.11, 0.16, 0.18, 0x8a4f30, -27.15, 0.54, -3.15, 14);
  for (let i = 0; i < 3; i++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.24 - i * 0.035, 0.025, 8, 24), mat(0xb59a72));
    coil.rotation.x = Math.PI / 2; coil.position.set(-23.95, 0.065 + i * 0.045, 0.15);
    coil.castShadow = true; G.add(coil);
  }
  sandals(-24.2, 0.045, 0.72, 0.25, 0x3f6b4a);

  // Bengkel: ban sandar, botol oli dalam krat, kotak perkakas terbuka,
  // kunci pas di meja rendah dan selang melingkar di apron.
  {
    const tyre = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.14, 10, 24), mat(0x1c1e20, 0.75));
    tyre.position.set(-2.05, 0.43, -18.12); tyre.rotation.y = 0.55; tyre.rotation.x = 0.08;
    tyre.castShadow = true; G.add(tyre);
    const oilCrate = new THREE.Group(); oilCrate.position.set(-3.25, 0.12, -20.72); oilCrate.rotation.y = 0.18; G.add(oilCrate);
    bx(0.66, 0.3, 0.46, 0x31556e, 0, 0.15, 0, 0, oilCrate);
    [0x245f8f, 0xb84335, 0xe0a52e, 0x3f6b4a].forEach((c, i) => {
      const x = -0.22 + (i % 2) * 0.44, z = i < 2 ? -0.11 : 0.11;
      cyl(0.075, 0.085, 0.3, c, x, 0.43, z, 12, oilCrate);
      cyl(0.035, 0.05, 0.08, 0xf0dfba, x, 0.62, z, 10, oilCrate);
    });
    const benchTools = new THREE.Group(); benchTools.position.set(-3.72, 0.12, -19.42); benchTools.rotation.y = 0.08; G.add(benchTools);
    bx(1.05, 0.07, 0.48, wood, 0, 0.48, 0, 0, benchTools);
    for (const dx of [-0.44, 0.44]) for (const dz of [-0.17, 0.17])
      bx(0.06, 0.48, 0.06, woodD, dx, 0.24, dz, 0, benchTools);
    bx(0.52, 0.24, 0.3, 0xb84335, -0.18, 0.64, 0, 0, benchTools); // kotak perkakas
    const lid = bx(0.52, 0.045, 0.3, 0x93352b, -0.18, 0.82, -0.2, 0, benchTools); lid.rotation.x = -0.72;
    tube([0.18, 0.545, -0.1], [0.48, 0.545, 0.08], 0.022, 0x9aa2a8, benchTools); // kunci pas
    const jaw = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.018, 7, 16, Math.PI * 1.45), mat(0x9aa2a8, 0.45));
    jaw.rotation.x = Math.PI / 2; jaw.position.set(0.5, 0.55, 0.09); jaw.castShadow = true; benchTools.add(jaw);
    tube([0.2, 0.55, 0.14], [0.43, 0.55, -0.08], 0.016, 0x555c60, benchTools); // obeng
    cyl(0.035, 0.04, 0.13, 0xe0a52e, 0.16, 0.56, 0.16, 10, benchTools).rotation.z = Math.PI / 2;
    for (let i = 0; i < 3; i++) {
      const hose = new THREE.Mesh(new THREE.TorusGeometry(0.34 - i * 0.045, 0.028, 8, 26), mat(0x24333a, 0.72));
      hose.rotation.x = Math.PI / 2; hose.position.set(-1.72, 0.16 + i * 0.052, -21.32);
      hose.castShadow = true; G.add(hose);
    }
  }

  // Sekolah: tiang bendera, bangku halaman, papan pengumuman,
  // tas dan bola di tepi serambi.
  {
    tube([-14.82, 0.03, -30.85], [-14.82, 5.15, -30.85], 0.035, 0xd8dde0);
    cyl(0.32, 0.42, 0.24, 0xb8ab90, -14.82, 0.15, -30.85, 16);
    ball(0.07, 0xf2c14e, -14.82, 5.22, -30.85);
    const flag = new THREE.Group(); flag.position.set(-14.82, 4.78, -30.85); flag.rotation.y = -0.32; G.add(flag);
    bx(0.92, 0.3, 0.018, 0xc63b32, 0.48, 0.16, 0, 0, flag);
    bx(0.92, 0.3, 0.018, 0xf6f1e4, 0.48, -0.15, 0, 0, flag);
    bench(-18.25, -28.35, 0.35); bench(-23.15, -27.25, -0.08);
    tube([-16.36, 0.03, -28.12], [-16.36, 1.28, -28.12], 0.032, woodD);
    tube([-15.44, 0.03, -28.12], [-15.44, 1.28, -28.12], 0.032, woodD);
    signBoard(['PENGUMUMAN', 'JAGA KEBERSIHAN'], '#f4e3ba', '#24483a',
      0.92, 0.6, -15.9, 1.08, -28.1, 0.18, '#3f7d5a');
    bx(0.34, 0.46, 0.18, 0x315f8f, -16.92, 0.27, -28.92, 0.25); // tas sekolah
    bx(0.28, 0.2, 0.05, 0xe0a52e, -16.92, 0.34, -28.8, 0.25);
    ball(0.19, 0xe8e2d2, -18.02, 0.22, -27.42);
    const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.018, 7, 24), mat(0x31556e));
    stripe.position.set(-18.02, 0.22, -27.42); stripe.rotation.y = 0.5; stripe.castShadow = true; G.add(stripe);
  }

  // Sawah: orang-orangan, gubuk kecil, burung bertengger, bakul dan cangkul.
  {
    const scare = new THREE.Group(); scare.position.set(49.65, 0.12, 23.85); scare.rotation.y = -0.25; scare.scale.setScalar(0.82); G.add(scare);
    tube([0, 0, 0], [0, 1.85, 0], 0.04, woodD, scare);
    tube([-0.72, 1.38, 0], [0.72, 1.48, 0], 0.032, woodD, scare);
    bx(0.58, 0.78, 0.2, 0x7a8a96, 0, 1.08, 0, 0, scare); // baju
    bx(0.2, 0.62, 0.16, 0x5e6e7a, -0.14, 0.45, 0, 0.06, scare);
    bx(0.2, 0.62, 0.16, 0x5e6e7a, 0.15, 0.45, 0, -0.05, scare);
    ball(0.23, 0xd8bd8a, 0, 1.72, 0, 1, 1.05, 0.92, scare);
    cyl(0.42, 0.46, 0.055, 0xc4a15e, 0, 1.92, 0, 18, scare); // caping
    const hatTop = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.24, 18), mat(0xb58f4e, 0.95));
    hatTop.position.set(0, 2.05, 0); hatTop.castShadow = true; scare.add(hatTop);
    for (const dx of [-0.72, 0.72]) ball(0.11, 0xd8bd8a, dx, dx < 0 ? 1.38 : 1.48, 0, 1, 1.35, 1, scare);
    const bird = (parent, x, y, z, ry, c = 0x44546e) => {
      const b = new THREE.Group(); b.position.set(x, y, z); b.rotation.y = ry; parent.add(b);
      ball(0.11, c, 0, 0.1, 0, 1.25, 0.82, 0.78, b);
      ball(0.075, c, 0.13, 0.17, 0, 1, 1, 0.9, b);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.11, 8), mat(0xe0a52e));
      beak.rotation.z = -Math.PI / 2; beak.position.set(0.24, 0.17, 0); beak.castShadow = true; b.add(beak);
      bx(0.2, 0.025, 0.08, c, -0.17, 0.12, 0, 0, b).rotation.z = 0.28;
      tube([-0.03, 0, -0.035], [-0.03, 0.055, -0.035], 0.008, 0x6e5133, b);
      tube([0.045, 0, 0.035], [0.045, 0.055, 0.035], 0.008, 0x6e5133, b);
    };
    bird(scare, 0.55, 1.5, 0.03, -0.5);
    bird(scare, -0.28, 2.13, 0.08, 0.7, 0x6e5638);
    const hut = new THREE.Group(); hut.position.set(54.55, 0.12, 25.65); hut.rotation.y = -0.28; G.add(hut);
    for (const dx of [-0.72, 0.72]) for (const dz of [-0.55, 0.55])
      tube([dx, 0, dz], [dx, 1.05, dz], 0.045, woodD, hut);
    bx(1.72, 0.09, 1.38, wood, 0, 1.08, 0, 0, hut);
    bx(1.62, 0.72, 0.07, 0x9a7a50, 0, 1.48, 0.62, 0, hut);
    bx(0.07, 0.72, 1.24, 0x8a6a44, -0.8, 1.48, 0, 0, hut);
    const roofL = bx(1.05, 0.07, 1.65, 0xb58f4e, -0.48, 2.08, 0, 0, hut); roofL.rotation.z = 0.42;
    const roofR = bx(1.05, 0.07, 1.65, 0xa9854a, 0.48, 2.08, 0, 0, hut); roofR.rotation.z = -0.42;
    bird(hut, 0.18, 2.34, -0.28, -0.8, 0x7a4a35);
    cyl(0.32, 0.23, 0.38, 0xa88a5e, 50.72, 0.31, 20.42, 14); // bakul di pematang
    tube([53.72, 0.78, 23.28], [54.02, 1.62, 23.55], 0.025, 0x9a7448); // cangkul bersandar
    bx(0.34, 0.05, 0.18, 0x555c60, 53.66, 0.8, 23.22, 0.65);
  }

  // Keramba: jaring tersampir di pagar dek, ember pakan + gayung,
  // keranjang ikan dan gulungan tali di dek.
  {
    const net = new THREE.Group(); net.position.set(54.35, 0.55, -12.55); net.rotation.y = 0.55; G.add(net);
    tube([-0.85, 0, 0], [-0.85, 1.05, 0], 0.032, woodD, net);
    tube([0.85, 0, 0], [0.85, 1.05, 0], 0.032, woodD, net);
    tube([-0.9, 1.02, 0], [0.9, 1.02, 0], 0.026, bamboo, net);
    const netMat = new THREE.MeshBasicMaterial({ color: 0xd8e4da, transparent: true,
      opacity: 0.34, side: THREE.DoubleSide, depthWrite: false });
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 0.86, 12, 7), netMat);
    const pos = cloth.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      pos.setZ(i, Math.sin((x + 0.8) * 5.2) * 0.035 + (0.43 - y) * 0.05);
    }
    cloth.geometry.computeVertexNormals();
    cloth.position.set(0, 0.56, 0.035); cloth.castShadow = true; net.add(cloth);
    for (let i = 0; i <= 8; i++)
      tube([-0.8 + i * 0.2, 0.16, 0.075], [-0.8 + i * 0.2, 0.98, 0.045], 0.006, 0xe8f0e8, net);
    for (let i = 0; i <= 4; i++)
      tube([-0.8, 0.18 + i * 0.2, 0.07], [0.8, 0.18 + i * 0.2, 0.07], 0.006, 0xe8f0e8, net);
    for (let i = 0; i < 5; i++) ball(0.045, 0xe0a52e, -0.72 + i * 0.36, 1.0, 0.06, 1, 1, 1, net);
    bucket(53.55, 0.55, -13.55, 0xc65a35, 0.21, 0.36);
    cyl(0.17, 0.17, 0.035, 0xd8bd8a, 53.55, 0.55 + 0.35, -13.55, 16); // pakan permukaan
    cyl(0.09, 0.07, 0.11, 0x31556e, 53.95, 0.55 + 0.055, -13.3, 12);
    cyl(0.34, 0.25, 0.36, 0xa88a5e, 48.85, 0.55 + 0.18, -12.35, 14);
    for (let i = 0; i < 3; i++) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.25 - i * 0.04, 0.026, 8, 24), mat(0xb59a72));
      coil.rotation.x = Math.PI / 2;
      coil.position.set(48.55, 0.55 + 0.03 + i * 0.048, -14.35);
      coil.castShadow = true; G.add(coil);
    }
  }

  // Kebun/makam: petak bunga rapi, nisan tambahan berjajar, lentera
  // dan bangku kecil; semuanya di tanah, jalur gerbang tetap bersih.
  {
    const flowerBed = (x, z, w, d, ry = 0) => {
      const bed = new THREE.Group(); bed.position.set(x, 0, z); bed.rotation.y = ry; G.add(bed);
      bx(w, 0.14, d, 0x5e4630, 0, 0.07, 0, 0, bed);
      bx(w + 0.1, 0.09, 0.09, 0xb8ab90, 0, 0.045, -d / 2, 0, bed);
      bx(w + 0.1, 0.09, 0.09, 0xb8ab90, 0, 0.045, d / 2, 0, bed);
      const cols = [0xe8e2d2, 0xe0a52e, 0xc65a7a, 0x9a6bc0];
      for (let i = 0; i < 18; i++) {
        const fx = -w / 2 + 0.18 + (i % 6) * (w - 0.36) / 5;
        const fz = -d / 2 + 0.16 + Math.floor(i / 6) * (d - 0.32) / 2;
        tube([fx, 0.13, fz], [fx, 0.34, fz], 0.011, 0x3f6b3a, bed);
        ball(0.055, cols[i % 4], fx, 0.38, fz, 1, 0.72, 1, bed);
        ball(0.075, i % 2 ? leaf : leaf2, fx + 0.05, 0.2, fz + 0.03, 1, 0.55, 1, bed);
      }
    };
    flowerBed(-26.85, 4.55, 2.15, 0.72, 0.04);
    flowerBed(-26.85, 8.45, 2.15, 0.72, -0.04);
    flowerBed(-36.7, 3.55, 2.5, 0.8, 0.02);
    flowerBed(-36.7, 9.55, 2.5, 0.8, -0.02);
    const grave = (x, z, ry = 0) => {
      const gr = new THREE.Group(); gr.position.set(x, 0, z); gr.rotation.y = ry; G.add(gr);
      bx(0.72, 0.16, 1.75, 0x6e7a68, 0, 0.08, 0, 0, gr);
      bx(0.58, 0.08, 1.55, 0x7d8a72, 0, 0.19, 0, 0, gr);
      bx(0.42, 0.72, 0.09, 0xd8d2c2, 0, 0.55, -0.72, 0, gr);
      const top = cyl(0.21, 0.21, 0.09, 0xd8d2c2, 0, 0.91, -0.72, 18, gr);
      top.rotation.x = Math.PI / 2;
      bx(0.3, 0.045, 0.025, 0x8a8272, 0, 0.68, -0.775, 0, gr);
      bx(0.22, 0.04, 0.025, 0x8a8272, 0, 0.53, -0.775, 0, gr);
      for (let i = 0; i < 5; i++)
        ball(0.045, [0xe8e2d2, 0xe0a52e, 0xc65a7a][i % 3],
          -0.2 + i * 0.1, 0.28, -0.35 + (i % 2) * 0.22, 1, 0.7, 1, gr);
    };
    grave(-32.15, 3.72, 0.03); grave(-33.35, 3.85, -0.02); grave(-34.55, 3.98, 0.02);
    grave(-32.15, 9.38, -0.02); grave(-33.35, 9.25, 0.03); grave(-34.55, 9.12, -0.03);
    bench(-32.55, 10.15, -0.35);
    cyl(0.13, 0.16, 0.34, 0x3a3f46, -32.95, 0.17, 3.55, 10); // lentera tanah
    ball(0.075, 0xffd9a0, -32.95, 0.2, 3.55);
  }

  // Pengisi wide: petak kebun, jalur tanah dan rumpun pohon/semak di
  // bidang kosong barat-selatan, tanpa mengubah denah bangunan.
  {
    const plot = (x, z, w, d, c, ry = 0) => {
      const p = bx(w, 0.045, d, c, x, 0.025, z, ry); p.castShadow = false;
      for (let rI = -2; rI <= 2; rI++) {
        const furrow = bx(w - 0.7, 0.035, 0.34, 0x5d6f4c, x, 0.055, z + rI * d / 5.4, ry);
        furrow.castShadow = false;
      }
      const n = Math.max(3, Math.round(w / 1.15));
      for (let i = 0; i < n; i++)
        shrubs([[x - w / 2 + 0.7 + i * (w - 1.4) / Math.max(1, n - 1),
          z + ((i % 2) ? d * 0.22 : -d * 0.22), 0.46]]);
    };
    plot(-17.5, -17.5, 13, 7, 0x576b49, 0.03);
    plot(-18.5, -7.5, 11, 6, 0x576b49, -0.02);
    plot(17.5, -20.5, 12, 8, 0x576b49, 0.02);
    plot(18.5, 29.5, 13, 6.5, 0x576b49, -0.03);
    plot(-16.5, 24.5, 12, 7, 0x576b49, 0.02)
    plot(-17.5, 8.5, 12, 7, 0x576b49, -0.02);
    plot(17.5, 2.5, 11, 7, 0x576b49, 0.02);;
    shrubs([[-24, -22, 0.9], [-11, -25, 0.8], [13, -29, 0.9], [24, -15, 0.85],
      [-25, 17, 0.9], [-10, 31, 0.85], [12, 35, 0.95], [25, 27, 0.85]]);
    bambooFence(-24.5, -13.8, -10.5, -13.8);
    bambooFence(11.5, -25.8, 23.5, -25.8);
    bambooFence(-22.5, 20.8, -10.5, 20.8);
  }

  // ---- paving: malam basah berkilau; pagi/sore conblock terang hangat ----
  // Tekstur pavingTexture bawaan memang versi basah gelap kebiruan buat
  // malam; di pagi hari itu terbaca abu gelap tidak cocok langit. Siang
  // pakai tekstur conblock kering terang sendiri.
  function pavingDayTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 1024;
    const g = c.getContext('2d');
    let s = 137;
    const r = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    g.fillStyle = '#a08a6c'; g.fillRect(0, 0, 1024, 1024); // nat pasir
    const bw = 256, bh = 128;
    const bases = ['#d8c3a4', '#cdb294', '#e0cbae', '#c6ab88', '#d2ba9c', '#cbb59a'];
    for (let row = 0; row * bh < 1024 + bh; row++) {
      const off = (row % 2) * bw / 2;
      for (let col = -1; col * bw < 1024 + bw; col++) {
        const x = col * bw + off, y = row * bh;
        g.fillStyle = bases[Math.floor(r() * bases.length)];
        g.fillRect(x + 5, y + 5, bw - 10, bh - 10);
        // gradasi kering lembut: atas menangkap matahari, bawah sedikit teduh
        const grad = g.createLinearGradient(x, y, x + bw * 0.4, y + bh);
        grad.addColorStop(0, 'rgba(255,244,220,0.22)');
        grad.addColorStop(0.5, 'rgba(255,244,220,0)');
        grad.addColorStop(1, 'rgba(120,92,60,0.16)');
        g.fillStyle = grad; g.fillRect(x + 5, y + 5, bw - 10, bh - 10);
        g.fillStyle = 'rgba(255,248,230,0.5)'; g.fillRect(x + 5, y + 5, bw - 10, 4);
        g.fillStyle = 'rgba(110,86,58,0.4)'; g.fillRect(x + 5, y + bh - 9, bw - 10, 4);
        for (let i = 0; i < 170; i++) { // agregat batu terang/gelap
          g.fillStyle = `rgba(${['240,228,205', '150,128,98', '205,182,150', '125,105,80'][Math.floor(r() * 4)]},${0.18 + r() * 0.3})`;
          g.fillRect(x + 9 + r() * (bw - 18), y + 9 + r() * (bh - 18), 2 + r() * 4, 1.6 + r() * 3);
        }
        if (r() < 0.25) { // lumut tipis di nat, tidak gelap basah
          g.fillStyle = `rgba(110,140,84,${0.10 + r() * 0.12})`;
          g.beginPath(); g.ellipse(x + r() * bw, y + bh - 6, 24 + r() * 44, 5 + r() * 6, 0, 0, 7); g.fill();
        }
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }
  const dayTex = DAY ? pavingDayTexture() : null;
  function paving(w, d, x, z, rx, rz, ry = 0) {
    const tex = (DAY ? dayTex : pavingTexture(137)).clone();
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(rx, rz); tex.needsUpdate = true;
    const bump = pavingTexture(137).userData.bump.clone();
    bump.wrapS = bump.wrapT = THREE.RepeatWrapping; bump.repeat.set(rx, rz); bump.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d),
      new THREE.MeshStandardMaterial({ map: tex, bumpMap: bump, bumpScale: DAY ? 0.18 : 0.35,
        color: P.pave, roughness: P.paveRough, metalness: DAY ? 0 : 0.08,
        transparent: !DAY, opacity: DAY ? 1 : 0.92 }));
    m.rotation.x = -Math.PI / 2; m.rotation.z = ry;
    m.position.set(x, 0.02, z); m.receiveShadow = true; G.add(m);
  }
  paving(4.6, 62, 0, -2, 3, 40);                 // jalan utama N-S
  paving(24, 3.4, 15.5, 15.2, 16, 2.4);          // gang timur pos->musala
  paving(9, 3.2, 24.5, 13.3, 6, 2.2);            // koridor jembatan barat
  paving(26, 3.2, -13.5, -1.5, 17, 2.2);         // gang barat ke sumur
  paving(20, 3.2, -9.5, -29.8, 13, 2.2, 0.32);   // gang selatan ke sekolah
  paving(3.4, 7.5, 3.6, -1.5, 2.4, 5);           // depan warung
  paving(7, 5, 1.8, 18.5, 5, 3.4);               // depan pos ronda

  // ---- pool cahaya hangat di paving tiap lokasi ----
  {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(64, 64, 2, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,196,120,1)');
    grad.addColorStop(0.35, 'rgba(255,170,92,0.42)');
    grad.addColorStop(1, 'rgba(255,160,80,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
    const poolTex = new THREE.CanvasTexture(c);
    const pools = [
      [3.2, -1.5, 2.8], [1.8, 18.5, 2.9], [0.5, 8, 2.6], [10, 15.2, 2.6],
      [16, 14.6, 2.9], [24.5, 13.3, 2.5], [-4.2, 10.5, 2.7], [0.5, 2.5, 2.4],
      [-22, -1.5, 2.8], [-2.5, -21.8, 3.0], [-18, -29.5, 2.8], [50, 23.5, 2.8],
      [47, -12.5, 2.8], [-34, 6.5, 2.7], [4.2, -9.5, 2.5], [-4.2, -5.5, 2.5],
    ];
    for (const [x, z, r] of pools) {
      const pool = new THREE.Mesh(new THREE.CircleGeometry(r, 28),
        new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, opacity: P.pool,
          blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      pool.rotation.x = -Math.PI / 2; pool.position.set(x, 0.045, z);
      pool.renderOrder = 3; G.add(pool);
    }
  }

  // ---- kabut berlapis di belakang tiap lokasi (bidang lembut) ----
  function fogPlane(w, h, x, y, z, ry, op) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64;
    const g = c.getContext('2d');
    g.save(); g.translate(128, 32); g.scale(1, 0.25);
    const gr = g.createRadialGradient(0, 0, 4, 0, 0, 128);
    gr.addColorStop(0, `rgba(${P.fogCol},0.55)`);
    gr.addColorStop(1, `rgba(${P.fogCol},0)`);
    g.fillStyle = gr; g.fillRect(-128, -128, 256, 256); g.restore();
    const tex = new THREE.CanvasTexture(c);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: op,
        depthWrite: false, fog: false, side: THREE.DoubleSide }));
    m.material.opacity = op * P.fogMul;
    m.position.set(x, y, z); m.rotation.y = ry; m.renderOrder = 6; m.name = 'kabut-polish'; G.add(m);
  }
  fogPlane(30, 5, 0, 1.4, 33, 0, 0.13);          // ujung jalan utara
  fogPlane(22, 4, 2, 1.1, 27.5, -0.4, 0.09);     // belakang pos
  fogPlane(20, 4.5, 26, 1.3, 18.5, -Math.PI / 2, 0.10); // timur musala
  fogPlane(26, 5, 33, 1.2, 4.5, 0.5, 0.11);      // selatan sungai
  fogPlane(20, 4.5, -31, 1.3, -1.5, Math.PI / 2, 0.10); // barat sumur
  fogPlane(24, 5, 0, 1.4, -34, 0, 0.12);         // ujung jalan selatan/bengkel
  fogPlane(22, 4.5, -27, 1.3, -33, 0.7, 0.10);   // belakang sekolah
  fogPlane(30, 5.5, 54, 1.4, 33, 0.3, 0.12);     // utara sawah
  fogPlane(30, 5.5, 56, 1.2, -24, -0.3, 0.12);   // danau keramba
  fogPlane(24, 5, -46, 1.4, 8, Math.PI / 2, 0.12); // barat pemakaman
  fogPlane(18, 3.6, 12, 1.0, -14, -0.6, 0.07);   // timur warung/rumah Galih
  return G;
}
