// Episode 2 Desa Kemang — "Foto di Dinding Warung" (Stage A stills).
// Prop foto lama berbingkai + pengarahan still kunci di fondasi v5.
// Dibangun malas hanya saat view ep2-* diminta supaya still/hash view
// lain tidak berubah. Semua pose fungsi nomor frame (deterministik).
import * as THREE from 'three';

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// ---- tekstur foto grup lama (sepia, prosedural canvas) ----
// Baris belakang 6 berdiri (paling kanan = wajah asing samar, pakaian
// beda zaman: topi pet + syal), baris depan 5 duduk + 1 kursi kosong
// di tengah. Wajah warga dikenal: hijab kuning Bu Sari, janggut Pak
// Darma, peci Pak Wiryo, sanggul Bu Lastri, Hendra muda rambut hitam.
function photoFrontTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 680;
  const g = c.getContext('2d'); const R = rng(1998);
  const grad = g.createLinearGradient(0, 0, 0, 680);
  grad.addColorStop(0, '#c8a878'); grad.addColorStop(0.55, '#b08d5a');
  grad.addColorStop(1, '#8a6a42');
  g.fillStyle = grad; g.fillRect(0, 0, 1024, 680);
  // latar warung: papan vertikal + atap + papan nama samar
  g.fillStyle = 'rgba(90,64,36,.55)';
  for (let x = 0; x < 1024; x += 64) g.fillRect(x, 120, 30, 560);
  g.fillStyle = 'rgba(70,48,28,.8)';
  g.beginPath(); g.moveTo(0, 150); g.lineTo(512, 40); g.lineTo(1024, 150);
  g.lineTo(1024, 205); g.lineTo(0, 205); g.closePath(); g.fill();
  g.fillStyle = 'rgba(46,74,52,.85)'; g.fillRect(312, 118, 400, 62);
  g.fillStyle = 'rgba(240,230,205,.9)';
  g.font = 'bold 40px Georgia, serif'; g.textAlign = 'center';
  g.fillText('WARUNG BU SARI', 512, 162);
  const head = (x, y, r, skin, hair, style) => {
    g.fillStyle = skin; g.strokeStyle = 'rgba(58,38,20,.9)'; g.lineWidth = 5;
    g.beginPath(); g.ellipse(x, y, r * 0.92, r, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    if (style === 'hijab') {
      g.strokeStyle = hair; g.lineWidth = r * 0.42;
      g.beginPath(); g.ellipse(x, y - r * 0.08, r * 1.02, r * 1.1, 0, Math.PI * 0.95, Math.PI * 2.05); g.stroke();
    } else if (style === 'bun') {
      g.fillStyle = hair;
      g.beginPath(); g.ellipse(x, y - r * 0.95, r * 0.42, r * 0.34, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(x, y - r * 0.55, r * 0.95, r * 0.55, 0, Math.PI, Math.PI * 2); g.fill();
    } else if (style === 'peci') {
      g.fillStyle = hair; g.fillRect(x - r * 0.8, y - r * 1.25, r * 1.6, r * 0.62);
    } else if (style === 'pet') { // topi pet wajah asing
      g.fillStyle = hair;
      g.beginPath(); g.ellipse(x, y - r * 0.72, r * 1.05, r * 0.5, 0, Math.PI, Math.PI * 2); g.fill();
      g.fillRect(x - r * 1.25, y - r * 0.78, r * 2.5, r * 0.18);
    } else {
      g.fillStyle = hair;
      g.beginPath(); g.ellipse(x, y - r * 0.5, r * 0.96, r * 0.62, 0, Math.PI, Math.PI * 2); g.fill();
    }
    g.fillStyle = 'rgba(40,26,14,.95)';
    for (const s of [-1, 1]) {
      g.beginPath(); g.ellipse(x + s * r * 0.34, y + r * 0.05, r * 0.09, r * 0.13, 0, 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = 'rgba(90,50,28,.9)'; g.lineWidth = 4;
    g.beginPath(); g.arc(x, y + r * 0.34, r * 0.3, Math.PI * 0.15, Math.PI * 0.85); g.stroke();
  };
  const body = (x, y, w, h, col) => {
    g.fillStyle = col; g.strokeStyle = 'rgba(58,38,20,.85)'; g.lineWidth = 5;
    g.beginPath();
    g.moveTo(x - w / 2, y + h); g.lineTo(x - w / 2, y + h * 0.25);
    g.quadraticCurveTo(x, y - h * 0.12, x + w / 2, y + h * 0.25);
    g.lineTo(x + w / 2, y + h); g.closePath(); g.fill(); g.stroke();
  };
  // baris belakang berdiri
  const back = [
    ['#b57e52', '#241d18', 'hair', '#7a5a3a'],   // Hendra muda
    ['#a96f42', '#4a3a2c', 'beard', '#2e7d6b'],  // Darma
    ['#c08a5e', '#1c1c22', 'peci', '#e8e0cc'],   // Wiryo
    ['#b57e52', '#3a2a1c', 'bun', '#8a4a5a'],    // Lastri
    ['#c08a5e', '#241d18', 'hair', '#4a6a8a'],   // warga
  ];
  back.forEach(([skin, hair, style, shirt], i) => {
    const x = 150 + i * 145;
    body(x, 330, 118, 190, shirt);
    head(x, 285, 56, skin, hair, style === 'beard' ? 'hair' : style);
    if (style === 'beard') {
      g.fillStyle = 'rgba(74,58,44,.9)';
      g.beginPath(); g.ellipse(x, 322, 34, 26, 0, 0, Math.PI); g.fill();
    }
  });
  // wajah asing: paling belakang kanan, lebih tinggi, samar/pudar
  g.save(); g.globalAlpha = 0.82;
  body(905, 300, 124, 220, '#5a5148');
  g.fillStyle = '#8a7a5e'; g.fillRect(862, 322, 86, 26); // syal
  head(905, 248, 58, '#d8bfa4', '#4c4438', 'pet');
  g.restore();
  // baris depan duduk + kursi kosong tengah
  const front = [
    ['#c08a5e', '#e8c832', 'hijab', '#c9a227'],  // Bu Sari
    ['#b57e52', '#241d18', 'hair', '#6a8a4a'],
    null,                                          // kursi kosong
    ['#a96f42', '#241d18', 'hair', '#8a5a3a'],
    ['#c08a5e', '#3a2a1c', 'bun', '#5a7a8a'],
    ['#b57e52', '#241d18', 'hair', '#7a4a6a'],
  ];
  front.forEach((p, i) => {
    const x = 128 + i * 154;
    // kursi kayu
    g.strokeStyle = 'rgba(70,48,26,.95)'; g.lineWidth = 9;
    g.strokeRect(x - 52, 470, 104, 130);
    g.beginPath(); g.moveTo(x - 52, 520); g.lineTo(x + 52, 520); g.stroke();
    if (!p) return; // kursi kosong tetap kosong
    body(x, 492, 112, 130, p[3]);
    head(x, 452, 52, p[0], p[1], p[2]);
  });
  // penuaan: vignette + bintik + goresan halus (grain foto, bukan partikel)
  const vg = g.createRadialGradient(512, 340, 240, 512, 340, 720);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(46,30,14,.5)');
  g.fillStyle = vg; g.fillRect(0, 0, 1024, 680);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(${R() > 0.5 ? '255,240,210' : '60,40,20'},${0.05 + R() * 0.1})`;
    g.fillRect(R() * 1024, R() * 680, 2, 2);
  }
  g.strokeStyle = 'rgba(255,246,224,.16)'; g.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const x = R() * 1024; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 30 - R() * 60, 680); g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

function photoBackTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 680;
  const g = c.getContext('2d'); const R = rng(812);
  g.fillStyle = '#d9c9a4'; g.fillRect(0, 0, 1024, 680);
  for (let i = 0; i < 1400; i++) {
    g.fillStyle = `rgba(120,90,50,${0.04 + R() * 0.09})`;
    g.fillRect(R() * 1024, R() * 680, 3, 3);
  }
  g.strokeStyle = 'rgba(110,82,46,.5)'; g.lineWidth = 6;
  g.strokeRect(26, 26, 972, 628);
  g.fillStyle = 'rgba(62,44,26,.92)'; g.textAlign = 'center';
  g.font = 'italic 64px Georgia, serif';
  g.fillText('12 Agustus 1998', 512, 250);
  g.font = 'italic 44px Georgia, serif';
  g.fillText('warung baru buka', 512, 340);
  g.fillStyle = 'rgba(62,44,26,.4)';
  g.font = 'italic 40px Georgia, serif';
  g.fillText('terima kasih', 512, 520);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

export function createEpisode2(refs) {
  const { galih, hendra, sari, camera, scene, lamps } = refs;
  // foto berbingkai 0,92 x 0,62 m (proporsional, terbaca di insert)
  const photo = new THREE.Group(); photo.name = 'ep2-foto-lama';
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x4a3420, roughness: 0.85 });
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.62, 0.035), frameMat);
  frame.castShadow = frame.receiveShadow = true; photo.add(frame);
  const front = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.54),
    new THREE.MeshStandardMaterial({ map: photoFrontTexture(), roughness: 0.6,
      emissive: 0xffffff, emissiveMap: null, emissiveIntensity: 0 }));
  front.material.emissiveMap = front.material.map;
  front.material.emissiveIntensity = 0.22; // terbaca di senja/malam, tidak wash
  front.position.z = 0.019; photo.add(front);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.54),
    new THREE.MeshStandardMaterial({ map: photoBackTexture(), roughness: 0.9,
      emissive: 0xffffff, emissiveIntensity: 0.18 }));
  back.material.emissiveMap = back.material.map;
  back.position.z = -0.019; back.rotation.y = Math.PI; photo.add(back);
  photo.visible = false;
  scene.add(photo);
  // air banjir kilas 1998: bidang air cokelat tenang (bukan partikel)
  const flood = new THREE.Mesh(new THREE.PlaneGeometry(18, 12),
    new THREE.MeshStandardMaterial({ color: 0x4a3826, roughness: 0.22,
      metalness: 0.05, transparent: true, opacity: 0.86 }));
  flood.rotation.x = -Math.PI / 2;
  flood.position.set(0.5, 0.3, -4.5);
  flood.visible = false;
  scene.add(flood);

  const billboard = (ch, offset = 0) => {
    ch.userData.card.rotation.y =
      Math.atan2(camera.position.x - ch.position.x,
        camera.position.z - ch.position.z) + offset;
  };
  const place = (ch, x, y, z, pose, offset = 0) => {
    ch.visible = true; ch.position.set(x, y, z);
    ch.userData.card.rotation.z = 0; ch.userData.card.rotation.x = 0;
    ch.userData.card.scale.set(1, 1, 1);
    ch.userData.setPose(pose); billboard(ch, offset);
  };
  const WALL = { pos: [6.6, 1.82, -4.72], ry: 0 }; // dinding samping selatan, timur rak, bebas rentengan
  const heldBy = (x, y, z, ry, tilt = -0.06) => {
    photo.position.set(x, y, z); photo.rotation.set(tilt, ry, 0.02);
  };

  function apply(view, frame) {
    const t = frame / 30;
    lamps.forEach((l, i) => {
      l.light.intensity = l.base * (1 + 0.04 * Math.sin(t * 2.1 + i * 1.7));
    });
    photo.visible = true; flood.visible = false;
    galih.visible = hendra.visible = sari.visible = true;
    let eye, tgt;
    if (view === 'ep2-hook') {
      // Galih sudah memegang foto, menunjuk wajah asing (mid-action)
      eye = [-2.5, 2.2, -10.0]; tgt = [4.15, 1.45, -2.65];
      camera.position.set(...eye); camera.lookAt(...tgt);
      place(galih, 2.2, 0, -3.0,
        { expr: 'surprised', gazeX: -0.35, gazeY: 0.3, turn: -0.2,
          armL: [80, 20], elbowL: -35, armR: [-150, -60], elbowR: 25 }, 0.05);
      heldBy(2.04, 0.86, -3.26, Math.atan2(eye[0] - 2.04, eye[2] + 3.26));
      place(sari, 5.05, 0.19, -1.78,
        { expr: 'smile', gazeX: -0.55, gazeY: 0.25, turn: -0.3 }, -0.15);
      hendra.visible = false;
    } else if (view === 'ep2-dialog') {
      // Galih memegang foto menghadap kamera, Bu Sari di balik etalase
      eye = [-2.7, 2.25, -10.6]; tgt = [4.1, 1.45, -2.3];
      camera.position.set(...eye); camera.lookAt(...tgt);
      place(galih, 2.2, 0, -3.0,
        { expr: 'worried', gazeX: 0.55, gazeY: 0.1, turn: 0.3,
          armL: [95, 55], elbowL: -30, armR: [-95, 55], elbowR: 30 }, 0.1);
      heldBy(2.04, 0.82, -3.26, Math.atan2(eye[0] - 2.04, eye[2] + 3.26));
      place(sari, 5.05, 0.19, -1.78,
        { expr: 'smile', gazeX: -0.5, gazeY: 0.3, turn: -0.3 }, -0.15);
      hendra.visible = false;
    } else if (view === 'ep2-insert') {
      // Insert foto di dinding: wajah asing + kursi kosong terbaca
      eye = [5.1, 1.92, -2.1]; tgt = [6.6, 1.78, -4.72];
      camera.position.set(...eye); camera.lookAt(...tgt);
      photo.position.set(...WALL.pos); photo.rotation.set(0, WALL.ry, 0.015);
      galih.visible = hendra.visible = sari.visible = false;
    } else if (view === 'ep2-back') {
      // Belakang foto: tanggal 12 Agustus 1998, dipegang Galih
      eye = [1.05, 1.85, -5.6]; tgt = [2.55, 1.3, -3.35];
      camera.position.set(...eye); camera.lookAt(...tgt);
      place(galih, 2.6, 0, -3.2,
        { expr: 'surprised', gazeX: 0.2, gazeY: 0.45, turn: 0.15,
          armL: [95, 40], elbowL: -30, armR: [-95, 40], elbowR: 30 }, 0.05);
      heldBy(2.44, 0.9, -3.46,
        Math.atan2(eye[0] - 2.44, eye[2] + 3.46) + Math.PI, 0.1);
      place(sari, 5.05, 0.19, -1.78,
        { expr: 'smile', gazeX: -0.5, gazeY: 0.3, turn: -0.3 }, -0.15);
      hendra.visible = false;
    } else if (view === 'ep2-hendra') {
      // Hendra berhenti di teras, melihat foto di tangan Galih, diam lama
      eye = [-2.9, 2.3, -11.2]; tgt = [3.6, 1.4, -1.9];
      camera.position.set(...eye); camera.lookAt(...tgt);
      place(galih, 2.2, 0, -3.0,
        { expr: 'worried', gazeX: -0.6, gazeY: 0.05, turn: -0.35,
          armL: [95, 55], elbowL: -30, armR: [-95, 55], elbowR: 30 }, -0.05);
      heldBy(2.04, 0.82, -3.26, Math.atan2(eye[0] - 2.04, eye[2] + 3.26));
      place(hendra, 2.85, 0, -0.55,
        { expr: 'sad', gazeX: 0.55, gazeY: 0.3, turn: 0.35 }, 0.3);
      place(sari, 5.05, 0.19, -1.78,
        { expr: 'worried', gazeX: -0.45, gazeY: 0.25, turn: -0.25 }, -0.15);
    } else if (view === 'ep2-walk') {
      // Galih jalan pulang senja, langkah kaki terlihat (walk.js pose)
      eye = [-1.9, 1.95, -10.2]; tgt = [1.95, 1.25, -2.6];
      camera.position.set(...eye); camera.lookAt(...tgt);
      place(galih, 0.75, 0, -3.6,
        { expr: 'worried', gazeX: 0.35, gazeY: 0.15, turn: 0.2,
          walk: { phase: 0.16, amp: 1, lateral: 0.85 }, bob: -13 }, 0.12);
      place(sari, 5.05, 0.19, -1.78,
        { expr: 'smile', gazeX: -0.5, gazeY: 0.3, turn: -0.3 }, -0.15);
      hendra.visible = false; photo.visible = false;
    } else if (view === 'ep2-banjir') {
      // Kilas banjir 1998: Hendra muda + Bu Sari muda di teras tergenang
      // (Galih belum lahir — tidak tampil di kilas).
      eye = [-3.6, 2.45, -11.8]; tgt = [3.85, 1.15, -2.35];
      camera.position.set(...eye); camera.lookAt(...tgt);
      flood.visible = true; photo.visible = false; galih.visible = false;
      place(hendra, 3.0, 0.3, -2.25,
        { expr: 'sad', gazeX: -0.55, gazeY: -0.05, turn: -0.35,
          armL: [85, 45], elbowL: -40, armR: [-85, 45], elbowR: 40 }, 0.1);
      place(sari, 5.05, 0.38, -1.78,
        { expr: 'worried', gazeX: -0.55, gazeY: 0.15, turn: -0.3 }, -0.15);
    } else { // ep2-ending (malam): rima framing hook, foto di bawah lampu
      eye = [-2.5, 2.2, -10.0]; tgt = [4.15, 1.45, -2.65];
      camera.position.set(...eye); camera.lookAt(...tgt);
      place(galih, 2.2, 0, -3.55,
        { expr: 'smile', gazeX: -0.35, gazeY: 0.35, turn: -0.2,
          armL: [80, 30], elbowL: -35, armR: [-80, 30], elbowR: 35 }, 0.05);
      heldBy(2.04, 0.86, -3.81, Math.atan2(eye[0] - 2.04, eye[2] + 3.81));
      place(hendra, 2.45, 0, -2.15,
        { expr: 'smile', gazeX: 0.5, gazeY: -0.1, turn: 0.3 }, 0.2);
      place(sari, 5.05, 0.19, -1.78,
        { expr: 'smile', gazeX: -0.5, gazeY: 0.3, turn: -0.3 }, -0.15);
    }
  }
  return { apply, photo };
}
