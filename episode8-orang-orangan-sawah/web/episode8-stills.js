// Episode 8 Orang-orangan Sawah — still full semua shot naskah.
// Caption 2.5D ditambah di make-stills-full.py (tanpa inset bulat).
// Set kampung diperkaya sore, bukit hijau keemasan (polish.js).
import * as THREE from 'three';

export function createEpisode8Stills(refs) {
  const { galih, karto, dimas, painem, camera, scene, lamps, updateMoths,
    jembatan, sawah } = refs;
  const chars = [galih, karto, dimas, painem];
  let scare = null;
  sawah.group.traverse(o => { if (o.name === 'orang-orangan') scare = o; });
  const SCARE = { x: 57.8, y: 0.22, z: 18.3 };

  const mat = (c, r = 0.95) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  // --- jejak lumpur + lubang tiang lama ---
  const prints = new THREE.Group(); scene.add(prints);
  {
    const mud = new THREE.MeshBasicMaterial({ color: 0x2e2114, transparent: true, opacity: 0.9, depthWrite: false });
    [[56.55, 16.15, 0.5], [57.05, 16.95, 0.35], [57.5, 17.7, 0.2]].forEach(([x, z, r]) => {
      const f = new THREE.Mesh(new THREE.CircleGeometry(0.17, 18), mud);
      f.scale.set(0.62, 1.35, 1); f.rotation.x = -Math.PI / 2; f.rotation.z = r;
      f.position.set(x, 0.46, z); f.renderOrder = 2; prints.add(f);
      const heel = new THREE.Mesh(new THREE.CircleGeometry(0.1, 14), mud);
      heel.scale.set(0.8, 1, 1); heel.rotation.x = -Math.PI / 2; heel.rotation.z = r;
      heel.position.set(x - 0.06, 0.465, z - 0.3); heel.renderOrder = 2; prints.add(heel);
    });
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.17, 18),
      new THREE.MeshBasicMaterial({ color: 0x140d07, transparent: true, opacity: 0.95, depthWrite: false }));
    hole.rotation.x = -Math.PI / 2; hole.position.set(56.15, 0.455, 15.55);
    hole.renderOrder = 2; prints.add(hole);
    // gundukan lumpur segar di kaki tiang sekarang
    const mound = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10), mat(0x4a3826, 1));
    mound.scale.set(1, 0.32, 1); mound.position.set(SCARE.x, 0.42, SCARE.z);
    mound.castShadow = true; prints.add(mound);
  }
  // --- jejak kaki kecil basah saung -> setapak -> jembatan ---
  const smallPrints = new THREE.Group(); scene.add(smallPrints);
  {
    const wet = new THREE.MeshBasicMaterial({ color: 0x33261a, transparent: true, opacity: 0.85, depthWrite: false });
    const path = [];
    for (let i = 0; i < 7; i++) path.push([48.6 - i * 0.22, 0.56, 24.4 - i * 0.75]);
    for (let i = 0; i < 8; i++) path.push([47.15 + (i % 2 ? 0.16 : -0.16), 0.515, 18.6 - i * 0.72]);
    path.forEach(([x, y, z], i) => {
      const f = new THREE.Mesh(new THREE.CircleGeometry(0.105, 14), wet);
      f.scale.set(0.62, 1.3, 1); f.rotation.x = -Math.PI / 2;
      f.rotation.z = (i % 2 ? 0.14 : -0.14);
      f.position.set(x, y, z); f.renderOrder = 2; smallPrints.add(f);
    });
  }
  // --- sarang pipit di caping: ranting + anak burung + induk ---
  const nest = new THREE.Group(); scene.add(nest);
  {
    const twig = mat(0x7a5a34, 1), twig2 = mat(0x9a7a4a, 1);
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.20 - i * 0.035, 0.045, 8, 20), i % 2 ? twig2 : twig);
      ring.rotation.x = Math.PI / 2 + (i - 1) * 0.14; ring.rotation.z = i * 0.7;
      ring.scale.set(1, 1, 0.55); ring.position.y = i * 0.03; ring.castShadow = true; nest.add(ring);
    }
    const inner = new THREE.Mesh(new THREE.CircleGeometry(0.16, 16), mat(0x3a2c1c, 1));
    inner.rotation.x = -Math.PI / 2; inner.position.y = 0.09; nest.add(inner);
    // tiga anak pipit: kepala + paruh terbuka kuning
    [[-0.08, 0.03], [0.07, -0.05], [0.01, 0.1]].forEach(([x, z], i) => {
      const chick = new THREE.Group(); chick.position.set(x, 0.16, z);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), mat(0x9a8266, 0.95));
      head.castShadow = true; chick.add(head);
      for (const s of [-1, 1]) {
        const beak = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.075, 8), mat(0xf0b52e, 0.8));
        beak.rotation.x = s > 0 ? -0.5 : 0.9; beak.position.set(0, 0.045, -0.055);
        chick.add(beak);
      }
      for (const s of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0x14100c }));
        eye.position.set(s * 0.04, 0.025, -0.05); chick.add(eye);
      }
      chick.rotation.y = (i - 1) * 0.5; nest.add(chick);
    });
    // induk pipit bertengger di tepi caping
    const mother = new THREE.Group(); mother.position.set(0.20, 0.02, 0.16); mother.rotation.y = 2.5; mother.scale.setScalar(0.9);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 10), mat(0x6e5638, 0.95));
    body.scale.set(1.3, 0.85, 0.8); body.position.y = 0.09; body.castShadow = true; mother.add(body);
    const mhead = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), mat(0x7d6544, 0.95));
    mhead.position.set(0.13, 0.17, 0); mother.add(mhead);
    const mbeak = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.1, 8), mat(0xe0a52e, 0.8));
    mbeak.rotation.z = -Math.PI / 2; mbeak.position.set(0.23, 0.17, 0); mother.add(mbeak);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.025, 0.08), mat(0x5a4630, 0.95));
    tail.position.set(-0.17, 0.12, 0); tail.rotation.z = 0.3; mother.add(tail);
    nest.add(mother);
    nest.position.set(SCARE.x - 0.16, 2.16, SCARE.z + 0.14);
  }
  // --- cangkir hangat di bangku saung + uap lembut (sprite, bukan titik) ---
  const cup = new THREE.Group(); scene.add(cup);
  {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.065, 0.13, 16), mat(0xf2ead8, 0.55));
    body.castShadow = true; cup.add(body);
    const tea = new THREE.Mesh(new THREE.CircleGeometry(0.075, 16), mat(0x9a5a24, 0.35));
    tea.rotation.x = -Math.PI / 2; tea.position.y = 0.058; cup.add(tea);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.014, 8, 18), mat(0xf2ead8, 0.55));
    handle.position.set(0.1, 0, 0); cup.add(handle);
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(64, 64, 2, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,250,240,0.85)');
    grad.addColorStop(1, 'rgba(255,250,240,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
    const steam = new THREE.Sprite(new THREE.SpriteMaterial({
      map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.26, depthWrite: false }));
    steam.scale.set(0.13, 0.34, 1); steam.position.y = 0.28; cup.add(steam);
    cup.position.set(50.15, 1.27, 26.5); // duduk di bangku utara saung
  }
  // --- bayangan pohon untuk shot kilas balik ---
  const shadePatch = new THREE.Mesh(new THREE.CircleGeometry(2.3, 28),
    new THREE.MeshBasicMaterial({ color: 0x1c2a16, transparent: true, opacity: 0.34, depthWrite: false }));
  shadePatch.rotation.x = -Math.PI / 2; shadePatch.scale.set(1, 0.72, 1);
  shadePatch.position.set(SCARE.x + 0.4, 0.475, SCARE.z + 0.3); shadePatch.renderOrder = 1;
  scene.add(shadePatch);

  const billboard = ch => {
    ch.userData.card.rotation.y = Math.atan2(
      camera.position.x - ch.position.x, camera.position.z - ch.position.z);
  };
  const place = (ch, x, y, z, pose, scale = 1) => {
    ch.visible = true; ch.position.set(x, y, z); ch.scale.setScalar(scale);
    ch.userData.setPose(pose); billboard(ch);
  };
  const cam = (eye, tgt) => { camera.position.set(...eye); camera.lookAt(...tgt);
    chars.forEach(billboard); };
  const COUNT = { armR: [-58, 96], elbowR: 34, armL: [40, 60], elbowL: -24 };
  const POINT = { armR: [-96, 44], elbowR: 6 };

  const SCENES = {
    s01: () => { // hook: orang-orangan + Galih kaget
      place(galih, 54.65, 0.42, 14.45, { expr: 'surprised', gazeX: 0.7, gazeY: 0.2 }, 0.8);
      cam([52.7, 2.05, 10.4], [58.0, 1.05, 18.4]);
    },
    s02: () => { // sawah kosong: Galih menoleh, petak kosong lebar
      place(galih, 53.4, 0.46, 13.6, { expr: 'worried', gazeX: -0.6, gazeY: 0.1,
        armL: [66, 70], elbowL: -30 }, 0.92);
      cam([50.2, 2.3, 9.2], [56.5, 1.0, 17.5]);
    },
    s03: () => { // insert caping + sarang (close-up biasa, tanpa inset)
      cam([55.9, 2.5, 15.6], [57.75, 2.05, 18.35]);
    },
    s04: () => { // tidak ada angin, burung berhenti: Galih mendongak
      place(galih, 55.3, 0.44, 15.3, { expr: 'worried', gazeX: 0.55, gazeY: -0.55,
        headTilt: -0.08 }, 0.95);
      cam([52.9, 1.9, 11.6], [57.4, 1.5, 17.8]);
    },
    s05: () => { // eskalasi 1: Galih menghitung mundur (medium)
      place(galih, 54.9, 0.44, 14.9, { expr: 'worried', gazeX: 0.5, gazeY: 0.45, ...COUNT }, 0.95);
      cam([52.2, 2.0, 11.2], [56.2, 1.15, 16.8]);
    },
    s06: () => { // eskalasi 2: close-up Galih tiga dua satu
      place(galih, 54.9, 0.44, 14.9, { expr: 'surprised', gazeX: 0.45, gazeY: 0.4, ...COUNT }, 0.95);
      cam([53.35, 1.75, 12.75], [55.6, 1.25, 15.6]);
    },
    s07: () => { // eskalasi 3: ekstrem wajah + jejak berhenti di tiang
      place(galih, 55.15, 0.44, 15.15, { expr: 'surprised', gazeX: 0.7, gazeY: 0.35, ...COUNT }, 0.95);
      cam([54.15, 1.62, 13.55], [55.9, 1.2, 16.2]);
    },
    s08: () => { // Pak Karto datang dari saung, cangkul di kartunya
      place(karto, 52.6, 0.46, 20.6, { expr: 'worried', gazeX: 0.55, gazeY: 0.25,
        walk: { phase: 0.18, amp: 0.8, lateral: 0.7 } });
      place(galih, 54.9, 0.44, 15.2, { expr: 'worried', gazeX: -0.5, gazeY: 0.1 }, 0.9);
      cam([49.9, 2.2, 16.2], [52.8, 1.2, 20.4]);
    },
    s09: () => { // Karto melihat lubang lama, wajah berubah: hari ketiga
      place(karto, 54.7, 0.44, 16.9, { expr: 'surprised', gazeX: 0.5, gazeY: 0.55, ...POINT });
      cam([52.0, 1.95, 13.2], [55.8, 1.15, 17.6]);
    },
    s10: () => { // insert cangkir hangat di bangku saung
      place(galih, 52.2, 0.75, 24.3, { expr: 'worried', gazeX: -0.55, gazeY: 0.4 }, 0.9);
      cam([48.6, 1.75, 24.6], [50.15, 1.25, 26.5]);
    },
    s11: () => { // jejak kaki kecil basah menuju jembatan
      place(galih, 47.9, 0.46, 16.9, { expr: 'surprised', gazeX: 0.4, gazeY: 0.6, ...POINT }, 0.92);
      cam([50.1, 1.85, 20.9], [46.9, 0.55, 16.6]);
    },
    s12: () => { // Karto mengaku: sudah tiga hari (saung)
      place(karto, 50.2, 0.75, 24.35, { expr: 'worried', gazeX: 0.5, gazeY: 0.15,
        armR: [-70, 80], elbowR: 26 });
      place(galih, 51.9, 0.75, 23.9, { expr: 'worried', gazeX: -0.55, gazeY: 0.1 }, 0.9);
      cam([55.3, 2.25, 20.9], [50.9, 1.45, 24.5]);
    },
    s13: () => { // selalu tiga langkah menjelang sore: orang-orangan dari saung
      place(karto, 51.9, 0.75, 24.7, { expr: 'worried', gazeX: 0.75, gazeY: 0.1, ...POINT });
      cam([54.6, 2.15, 21.2], [50.2, 1.4, 24.2]);
    },
    s14: () => { // pertanyaan besar: close-up Galih
      place(galih, 51.9, 0.75, 23.9, { expr: 'surprised', gazeX: -0.45, gazeY: 0.05, ...COUNT }, 0.95);
      cam([50.35, 1.95, 21.55], [52.15, 1.55, 24.3]);
    },
    s15: () => { // jembatan: Bu Painem memarahi embernya (di kartunya)
      place(painem, 33.4, jembatan.deckYAt(33.4), 13.35, { expr: 'annoyed', gazeX: -0.5,
        gazeY: 0.5, armR: [-84, 66], elbowR: 30, noProp: false });
      place(galih, 30.7, jembatan.deckYAt(30.7), 12.9, { expr: 'worried', gazeX: 0.6, gazeY: 0.2 }, 0.9);
      cam([29.9, 2.45, 9.7], [33.1, 1.4, 13.4]);
    },
    s16: () => { // Dimas muncul dari bawah/ujung jembatan menirukan cicit
      place(dimas, 36.9, jembatan.deckYAt(36.9), 13.5, { expr: 'happy', gazeX: -0.5,
        mouth: 0.75, mouthShape: 'i', armR: [-70, 120], elbowR: 20, noProp: true }, 0.74);
      place(galih, 33.6, jembatan.deckYAt(33.6), 12.95, { expr: 'surprised', gazeX: 0.65, gazeY: 0.1 }, 0.9);
      cam([33.7, 2.35, 10.2], [36.6, 1.3, 13.5]);
    },
    s17: () => { // Dimas terdiam menunduk (close-up)
      place(dimas, 36.9, jembatan.deckYAt(36.9), 13.5, { expr: 'sad', gazeX: 0.1,
        gazeY: 0.65, headTilt: 0.14, mouth: 0, noProp: true }, 0.74);
      cam([35.0, 2.0, 12.55], [36.95, 1.3, 13.55]);
    },
    s18: () => { // kembali sawah: Dimas memegang tiang orang-orangan
      place(dimas, 56.75, 0.44, 17.35, { expr: 'worried', gazeX: 0.45, gazeY: -0.3,
        armL: [72, 128], elbowL: -14, armR: [-72, 128], elbowR: 14, noProp: true }, 0.74);
      cam([54.6, 2.0, 14.6], [57.0, 1.2, 17.8]);
    },
    s19: () => { // kilas balik: Dimas menggeser orang-orangan (miring)
      if (scare) scare.rotation.z = 0.16;
      place(dimas, 56.55, 0.44, 17.15, { expr: 'worried', gazeX: 0.5, gazeY: -0.35,
        lean: 0.1, armL: [78, 138], elbowL: -10, armR: [-78, 138], elbowR: 10,
        walk: { phase: 0.3, amp: 0.55, lateral: 0.8 }, noProp: true }, 0.74);
      cam([53.4, 2.15, 13.0], [57.4, 1.25, 18.0]);
    },
    s20: () => { // insert sarang pipit baru menetas di caping
      cam([56.15, 2.62, 15.95], [57.7, 2.12, 18.4]);
    },
    s21: () => { // dipindah ke bayangan, induk mengikuti
      shadePatch.visible = true;
      place(dimas, 56.3, 0.44, 16.7, { expr: 'smile', gazeX: 0.55, gazeY: -0.45,
        armR: [-88, 118], elbowR: 16, noProp: true }, 0.74);
      cam([53.2, 2.2, 12.6], [57.6, 1.3, 18.2]);
    },
    s22: () => { // akhir hangat: Karto tertawa, Dimas cicit dijawab, pulang maju
      place(karto, 54.9, 0.46, 17.0, { expr: 'laugh', gazeX: 0.55, gazeY: -0.3,
        armR: [-92, 132], elbowR: 18 });
      place(dimas, 55.7, 0.44, 15.7, { expr: 'happy', gazeX: 0.5, gazeY: -0.4,
        mouth: 0.7, mouthShape: 'i', noProp: true }, 0.74);
      place(galih, 53.8, 0.44, 14.4, { expr: 'smile', gazeX: 0.55, gazeY: 0.05,
        walk: { phase: 0.12, amp: 0.7, lateral: 0.75 } }, 0.92);
      cam([50.6, 2.15, 10.6], [55.2, 1.25, 16.6]);
    },
  };

  function apply(sceneName, frame = 45) {
    const t = frame / 30;
    lamps.forEach((l, i) => { l.light.intensity = l.base * (1 + 0.04 * Math.sin(t * 2.1 + i)); });
    updateMoths(t);
    if (jembatan) jembatan.update(t);
    if (sawah) sawah.update(t);
    chars.forEach(ch => { ch.visible = false; ch.scale.setScalar(1); });
    prints.visible = true; nest.visible = true;
    smallPrints.visible = ['s11', 's15', 's16'].includes(sceneName);
    cup.visible = ['s10', 's12'].includes(sceneName);
    shadePatch.visible = false;
    if (scare) scare.rotation.z = 0.035 * Math.sin(t * 0.85);
    (SCENES[sceneName] || SCENES.s01)();
    return { scene: sceneName };
  }
  return { apply, scenes: Object.keys(SCENES) };
}
