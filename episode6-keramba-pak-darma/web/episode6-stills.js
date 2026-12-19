// Episode 6 Keramba Pak Darma — still Stage A saja (belum animasi penuh).
// Set resmi v5, senja. Ikan berbentuk badan+ekor terbaca, bukan partikel.
import * as THREE from 'three';

export function createEpisode6Stills(refs) {
  const { galih, darma, karto, camera, scene, lamps, updateMoths,
    jembatan, keramba, sawah } = refs;

  // 27 ikan: badan lonjong + ekor segitiga + mata, di permukaan petak
  // terdekat dek. Lingkaran rapat, semua kepala menghadap barat laut
  // (arah saung), satu ikan terkecil terpisah untuk ending.
  const fishGroup = new THREE.Group(); scene.add(fishGroup);
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xd8e4e8, roughness: 0.35, metalness: 0.25 });
  const backMat = new THREE.MeshStandardMaterial({ color: 0x3d6b7a, roughness: 0.45, metalness: 0.15 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xe8a34e, roughness: 0.6, side: THREE.DoubleSide });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x101418 });
  const fishes = [];
  for (let i = 0; i < 27; i++) {
    const f = new THREE.Group();
    const s = i === 26 ? 0.62 : 0.9 + (i % 5) * 0.07;
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), bodyMat);
    body.scale.set(1.9, 0.55, 0.72); f.add(body);
    const back = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 8), backMat);
    back.scale.set(1.75, 0.4, 0.6); back.position.y = 0.045; f.add(back);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.24, 4), tailMat);
    tail.rotation.z = Math.PI / 2; tail.scale.z = 0.25; tail.position.x = -0.38; f.add(tail);
    for (const dz of [-0.085, 0.085]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat);
      eye.position.set(0.2, 0.045, dz); f.add(eye);
    }
    f.scale.setScalar(s); fishGroup.add(f); fishes.push(f);
  }
  // Riak lingkaran lembut (cincin pipih, bukan partikel titik)
  const rings = [];
  for (const r of [1.15, 1.55, 1.95]) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.035, r, 64),
      new THREE.MeshBasicMaterial({ color: 0xf6e3c8, transparent: true,
        opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.09;
    fishGroup.add(ring); rings.push(ring);
  }
  function layoutFish(cx, cz, mode) {
    fishGroup.position.set(cx, 0, cz);
    fishes.forEach((f, i) => {
      if (mode === 'akhir' && i === 26) {
        f.position.set(-1.7, 0.1, 0.9); f.rotation.y = Math.PI * 0.78; return;
      }
      const ring = i < 9 ? 0.72 : i < 19 ? 1.18 : 1.62;
      const idx = i < 9 ? i : i < 19 ? i - 9 : i - 19;
      const cnt = i < 9 ? 9 : i < 19 ? 10 : 8;
      const a = (idx / cnt) * Math.PI * 2 + ring;
      const spread = mode === 'makan' ? 1.45 : 1;
      f.position.set(Math.cos(a) * ring * spread, 0.1, Math.sin(a) * ring * 0.82 * spread);
      // Semua kepala menghadap barat laut; saat makan arah acak berebut.
      f.rotation.y = mode === 'makan' ? a + 1.2 : Math.PI * 0.78;
    });
    rings.forEach(r => { r.visible = mode !== 'makan'; });
  }

  // Ember pakan + segenggam pakan + lonceng saung
  const bucket = new THREE.Group(); scene.add(bucket);
  const bucketBody = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.16, 0.34, 16),
    new THREE.MeshStandardMaterial({ color: 0x8c3a2e, roughness: 0.6 }));
  bucketBody.position.y = 0.17; bucket.add(bucketBody);
  const feedTop = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.05, 16),
    new THREE.MeshStandardMaterial({ color: 0x9a7a4a, roughness: 1 }));
  feedTop.position.y = 0.35; bucket.add(feedTop);
  const bell = new THREE.Group(); scene.add(bell);
  const bellBody = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.3, 16),
    new THREE.MeshStandardMaterial({ color: 0xc9a24e, roughness: 0.35, metalness: 0.7 }));
  bell.add(bellBody);
  const bellRope = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.55, 6),
    new THREE.MeshStandardMaterial({ color: 0x6a4a2c, roughness: 1 }));
  bellRope.position.y = 0.42; bell.add(bellRope);
  bell.position.set(49.7, 2.35, 22.7);

  // Subtitle hook seimbang maks 2 baris (pola episode 2 yang diperbaiki)
  const subCanvas = document.createElement('canvas');
  subCanvas.width = 1080; subCanvas.height = 1920;
  const subTex = new THREE.CanvasTexture(subCanvas);
  subTex.colorSpace = THREE.SRGBColorSpace;
  scene.add(camera);
  const subPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.51, 0.905),
    new THREE.MeshBasicMaterial({ map: subTex, transparent: true,
      depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
  subPlane.position.set(0, 0, -1.18); subPlane.renderOrder = 50;
  camera.add(subPlane);
  function drawSubtitle(text) {
    const g = subCanvas.getContext('2d');
    g.clearRect(0, 0, 1080, 1920);
    if (text) {
      const words = text.split(' '); let best = null;
      for (let i = 1; i < words.length; i++) {
        const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
        const score = Math.max(a.length, b.length);
        if (!best || score < best.score) best = { score, lines: [a, b] };
      }
      const lines = best.lines;
      let fs = 46; g.textAlign = 'center';
      const setFont = () => { g.font = `600 ${fs}px system-ui, sans-serif`; };
      setFont();
      while (fs > 28 && Math.max(...lines.map(l => g.measureText(l).width)) > 920) { fs -= 2; setFont(); }
      const y0 = 1920 - 150 - 58;
      lines.forEach((ln, i) => {
        const w = g.measureText(ln).width;
        g.fillStyle = 'rgba(8,10,16,0.55)';
        g.beginPath(); g.roundRect(540 - w / 2 - 22, y0 + i * 58 - 46, w + 44, 62, 14); g.fill();
        g.fillStyle = '#fff8ec'; g.fillText(ln, 540, y0 + i * 58);
      });
    }
    subTex.needsUpdate = true;
  }

  const billboard = ch => {
    ch.userData.card.rotation.y = Math.atan2(
      camera.position.x - ch.position.x, camera.position.z - ch.position.z);
  };
  const place = (ch, x, y, z, pose) => {
    ch.visible = true; ch.position.set(x, y, z);
    ch.userData.card.scale.set(1, 1, 1); ch.userData.setPose(pose); billboard(ch);
  };
  const HOLD = { armL: [38, 30], elbowL: -20, armR: [-38, 30], elbowR: 20 };

  const SCENES = {
    // HOOK: ikan foreground besar, Pak Darma wajah utuh menahan napas
    hook: () => {
      camera.position.set(63.2, 4.6, -21.5); camera.lookAt(56.8, 0.7, -13.8);
      layoutFish(58.2, -14.8, 'berhenti');
      place(darma, 53.6, 0.55, -13.7, { expr: 'worried', gazeX: 0.4, gazeY: 0.35, ...HOLD });
      bucket.position.set(53.6, 0.95, -13.15); bucket.visible = true;
      drawSubtitle('Dua puluh tujuh ikan di keramba ini selalu berhenti menghadap arah yang sama, tepat jam lima sore.');
    },
    jembatan: () => {
      camera.position.set(25.5, 3.6, 3.5); camera.lookAt(33.5, 1.2, 13.2);
      layoutFish(58.2, -14.8, 'berhenti'); fishGroup.visible = false;
      place(galih, 31.5, 1.05, 13.1, { expr: 'smile', gazeX: 0.3, ...HOLD });
      bucket.position.set(31.5, 1.55, 12.6); bucket.visible = true;
      drawSubtitle(null);
    },
    hitung: () => {
      camera.position.set(43.8, 3.4, -20.5); camera.lookAt(52.2, 1.1, -12.0);
      layoutFish(58.2, -14.8, 'berhenti');
      place(darma, 51.6, 0.55, -13.2, { expr: 'worried', gazeX: 0.65, gazeY: 0.3,
        armR: [-72, 48], elbowR: 12 });
      place(galih, 50.1, 0.55, -11.0, { expr: 'surprised', gazeX: 0.6, gazeY: 0.3 });
      bucket.position.set(51.0, 0.55, -13.7); bucket.visible = true;
      drawSubtitle(null);
    },
    berhenti: () => {
      camera.position.set(63.8, 6.2, -21.0); camera.lookAt(57.2, 0.2, -14.2);
      layoutFish(58.2, -14.8, 'berhenti');
      place(darma, 52.8, 0.55, -13.4, { expr: 'worried', gazeX: 0.5, gazeY: 0.4, ...HOLD });
      bucket.position.set(52.8, 0.95, -12.85); bucket.visible = true;
      drawSubtitle(null);
    },
    uji: () => {
      camera.position.set(63.2, 4.6, -21.5); camera.lookAt(56.8, 0.7, -13.8);
      layoutFish(58.2, -14.8, 'berhenti');
      place(galih, 52.9, 0.55, -10.4, { expr: 'surprised', gazeX: 0.55, gazeY: 0.35,
        armR: [-95, 20], elbowR: 8 });
      place(darma, 51.4, 0.55, -13.6, { expr: 'sad', gazeX: 0.4, gazeY: 0.4, ...HOLD });
      bucket.position.set(51.4, 0.95, -13.05); bucket.visible = true;
      drawSubtitle(null);
    },
    saung: () => {
      camera.position.set(45.8, 3.1, 15.2); camera.lookAt(51.6, 1.6, 24.6);
      fishGroup.visible = false;
      place(karto, 49.6, 0.75, 23.4, { expr: 'worried', gazeX: -0.4, gazeY: 0.1 });
      place(darma, 51.3, 0.75, 24.1, { expr: 'sad', gazeX: -0.3, gazeY: 0.35 });
      place(galih, 52.9, 0.75, 23.2, { expr: 'worried', gazeX: -0.5, gazeY: 0.2 });
      bucket.visible = false;
      drawSubtitle(null);
    },
    lonceng: () => {
      camera.position.set(45.8, 3.1, 15.2); camera.lookAt(51.0, 1.6, 24.4);
      fishGroup.visible = false;
      place(darma, 49.9, 0.75, 23.3, { expr: 'sad', gazeX: -0.35, gazeY: 0.1,
        armR: [-88, 34], elbowR: 10 });
      place(galih, 51.8, 0.75, 24.2, { expr: 'worried', gazeX: -0.45, gazeY: 0.15 });
      bucket.position.set(50.7, 0.75, 22.6); bucket.visible = true;
      drawSubtitle(null);
    },
    akhir: () => {
      camera.position.set(63.2, 4.6, -21.5); camera.lookAt(56.8, 0.7, -13.8);
      layoutFish(58.2, -14.8, 'akhir');
      place(darma, 53.6, 0.55, -13.7, { expr: 'smile', gazeX: 0.45, gazeY: 0.4, ...HOLD });
      place(galih, 52.1, 0.55, -10.8, { expr: 'smile', gazeX: 0.5, gazeY: 0.4 });
      bucket.position.set(53.6, 0.95, -13.15); bucket.visible = true;
      drawSubtitle('Menurut kamu, ikan terkecil itu menunggu loncengnya, atau menunggu orangnya?');
    },
  };

  function apply(sceneName, frame = 45) {
    const t = frame / 30;
    lamps.forEach((l, i) => { l.light.intensity = l.base * (1 + 0.04 * Math.sin(t * 2.1 + i)); });
    updateMoths(t);
    if (jembatan) jembatan.update(t);
    if (keramba) keramba.update(t);
    if (sawah) sawah.update(t);
    for (const ch of [galih, darma, karto]) ch.visible = false;
    fishGroup.visible = true; bucket.visible = true;
    (SCENES[sceneName] || SCENES.hook)();
    return { scene: sceneName, fish: fishes.length };
  }
  return { apply };
}
