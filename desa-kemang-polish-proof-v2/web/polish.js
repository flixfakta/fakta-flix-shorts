// polish.js — pengarahan proof polesan Desa Kemang V2 (18 Des 2026,
// bos: "Masih kurang bro, poles lagi"). Satu adegan 14 detik, 30 fps,
// 420 frame, deterministik per nomor frame. Blocking dibalik dari v1:
// kamera mengikuti Galih DARI BELAKANG berjalan ke utara menuju pos
// ronda, kentongan berbunyi sendiri, ia berhenti, bahu naik, lengan
// ragu terangkat mengepal, over-shoulder sungguhan (punggung+bahu
// foreground), push-in kentongan, reaksi wajah 3/4. Warga latar hidup:
// Bu Sari menyapu teras, Pak Hendra pulang bawa belanjaan, Dimas lari
// kecil. Tanpa dialog, mulut tidak di-lip-sync.
//
// Peta shot (kamera hidup, tokoh tidak selalu tengah):
//   S1 0,0-3,0  establishing dari belakang-kiri: Galih kecil kanan
//               berjalan menjauh, pos ronda + warga + gunung berlapis.
//   S2 3,0-6,6  tracking belakang-samping mengikuti Galih, pagar/pot
//               lewat foreground, tok pertama 5,4 dtk melambatkannya.
//   S3 6,6-9,6  over-shoulder sungguhan: punggung+bahu Galih besar di
//               kiri foreground, kentongan terbaca di kanan.
//   S4 9,6-12,1 push-in ke kentongan berayun + pemukul mengetuk sendiri.
//   S5 12,1-14  reaksi 3/4 dari sisi kentongan, tok terakhir: bahu
//               naik kaget, mata membesar, tahan cemas.
import * as THREE from 'three';
import { createPathWalker, turnSteps } from './walk.js';

export const POLISH_FRAMES = 420;
const FPS = 30;
// Tok kentongan (detik) — sinkron dengan audio di render.mjs.
export const TOK_TIMES = [5.4, 6.05, 6.7, 8.6, 9.3, 10.4, 11.1, 12.8];

const clamp01 = v => Math.max(0, Math.min(1, v));
const smooth = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
const lerp = (a, b, k) => a + (b - a) * k;
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const camEase = u => { u = clamp01(u); return u - Math.sin(u * Math.PI * 2) / (Math.PI * 2) * 0.22; };
function blinkAt(t, ph) { const l = (t + ph) % 3.7; return l < 0.16 ? Math.sin(Math.PI * l / 0.16) : 0; }

// Ayun kentongan: jumlah impuls pendulum dari tiap tok. Sebelum tok
// pertama nyaris diam (angin senja sangat halus), sesudahnya ayunan
// jelas terbaca dan meluruh antar tok — berayun sendiri, bukan digoyang
// konstan.
function kentonganSwing(t) {
  let rz = 0.012 * Math.sin(t * 0.9), rx = 0.008 * Math.sin(t * 0.7 + 1.2), tap = 0;
  for (const tt of TOK_TIMES) {
    const dt = t - tt;
    if (dt < 0 || dt > 2.6) continue;
    const env = Math.exp(-1.15 * dt);
    rz += 0.17 * env * Math.sin(Math.PI * 2 * 0.85 * dt);
    rx += 0.10 * env * Math.sin(Math.PI * 2 * 0.85 * dt + 0.9);
    tap += Math.exp(-22 * dt); // hentakan pemukul tepat di tok
  }
  return { rz, rx, tap: Math.min(1, tap) };
}

export function createPolish(refs) {
  const { galih, camera, scene, lamps, trees, posRonda, fogBanks,
    clothes, fgLeaf, sari, hendra, dimas, broom, bag } = refs;

  // Striker (pemukul) di dalam pivot kentongan: ikut mengetuk sendiri.
  let striker = null;
  posRonda.kentonganPivot.traverse(o => { if (o.name === 'pemukul-kentongan') striker = o; });

  // Galih berjalan ke utara (menjauhi kamera) menyusuri jalan x~0,8
  // menuju pos ronda, berhenti di z 13,6 selatan kentongan (z 16,35)
  // sesudah tok ketiga. Tidak pernah menyeberangi pagar (x 3,4).
  const walker = createPathWalker(
    [[0.65, 7.4], [0.8, 10.6], [0.85, 13.6]], { t0: 0.2, t1: 7.1, stride: 0.72 });
  const STOP = { x: 0.85, z: 13.6 };
  const KENT = [2.70, 1.70, 16.35]; // badan kentongan di dunia

  // ---- subtitle satu kalimat utuh, maks 2 baris seimbang ----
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
  let subKey = '';
  function drawSubtitle(show) {
    subPlane.visible = show;
    const key = show ? 'on' : 'off';
    if (key === subKey) return; subKey = key;
    const g = subCanvas.getContext('2d');
    g.clearRect(0, 0, 1080, 1920);
    if (show) {
      const lines = ['Sore itu, kentongan pos ronda', 'berbunyi sendiri...'];
      let fs = 46;
      g.textAlign = 'center';
      const setFont = () => { g.font = `600 ${fs}px system-ui, sans-serif`; };
      setFont();
      while (fs > 30 && Math.max(...lines.map(l => g.measureText(l).width)) > 880) { fs -= 2; setFont(); }
      const y0 = 1920 - 168 - 58;
      lines.forEach((ln, i) => {
        const w = g.measureText(ln).width;
        g.fillStyle = 'rgba(10,10,18,0.52)';
        g.beginPath(); g.roundRect(540 - w / 2 - 24, y0 + i * 58 - 47, w + 48, 64, 15); g.fill();
        g.fillStyle = '#fff6e6';
        g.fillText(ln, 540, y0 + i * 58);
      });
    }
    subTex.needsUpdate = true;
  }

  const billboard = (ch, off = 0) => {
    ch.userData.card.rotation.y = Math.atan2(
      camera.position.x - ch.position.x,
      camera.position.z - ch.position.z) + off;
  };

  function apply(frame) {
    const t = frame / FPS;

    // ---------- ambient senja hidup, halus ----------
    lamps.forEach((l, i) => {
      l.light.intensity = l.base * (1 + 0.04 * Math.sin(t * 2.0 + i * 1.7)
        + 0.018 * Math.sin(t * 5.1 + i * 3.1));
    });
    trees.forEach((tr, i) => {
      tr.rotation.z = (0.005 + (i % 4) * 0.0016) * Math.sin(t * 0.55 + i * 1.93);
      tr.rotation.x = 0.003 * Math.sin(t * 0.42 + i * 2.71);
    });
    fogBanks.forEach((b, i) => {
      b.position.x = b.userData.x0 + 0.8 * Math.sin(t * 0.10 + i * 2.2);
      b.material.opacity = b.userData.o0 * (1 + 0.15 * Math.sin(t * 0.12 + i * 1.4));
    });
    clothes.forEach((c, i) => { // jemuran tertiup angin senja pelan
      c.rotation.x = 0.10 * Math.sin(t * 0.9 + i * 1.3) + 0.05 * Math.sin(t * 1.7 + i);
    });
    const sw = kentonganSwing(t);
    posRonda.kentonganPivot.rotation.z = sw.rz;
    posRonda.kentonganPivot.rotation.x = sw.rx;
    if (striker) striker.rotation.z = 0.12 - 0.55 * sw.tap;

    // ---------- Galih: jalan, dengar, berhenti, menoleh ----------
    // cameraRight dihitung dari shot aktif di bawah; gait lateral kecil
    // saja karena arah jalan kebanyakan menyusuri sumbu kamera.
    const w = walker.at(t, [1, 0]);
    const heard = smooth((t - 5.4) / 0.9);       // tok pertama -> sadar
    const turned = smooth((t - 6.9) / 1.1);      // badan/kepala menoleh
    galih.position.set(w.x, 0, w.z);
    const card = galih.userData.card;
    // langkah kecil berputar di tempat saat menoleh (kaki tidak meluncur)
    const ts = turnSteps(t, 6.9, 8.0);
    const walkPose = w.walk || (ts.amp > 0.02
      ? { phase: ts.phase, amp: ts.amp, lateral: 0.4 } : null);
    card.rotation.z = w.roll + ts.roll + 0.035 * turned; // miring ragu
    card.rotation.x = w.moving ? -0.03 : -0.012 * turned;
    card.scale.set(1, 1, 1);

    // Akting tubuh dari belakang: dengar tok -> bahu naik sedikit,
    // lengan kanan ragu terangkat mengepal, kepala menoleh ke kentongan.
    const armRaise = smooth((t - 6.7) / 1.3) * (t < 12.1 ? 1 : 0.55);
    const startle = t >= 12.8 && t < 13.3 ? Math.sin(Math.PI * (t - 12.8) / 0.5) : 0;
    const shoulder = 0.25 * heard + 0.45 * turned + 0.5 * startle;
    if (t < 12.1) {
      galih.userData.setPose({ view: 'back', walk: walkPose,
        bob: w.bobUnits - ts.bob * 571, armRaise, shoulder: Math.min(1, shoulder),
        headTurn: lerp(0.08, 0.85, turned), headTilt: 0.05 * turned,
        bandPhase: t / 2.6, lean: 0.02 * turned });
    } else {
      // reaksi 3/4: wajah menoleh ke kentongan, bukan frontal kamera
      const face = t < 12.8
        ? { expr: 'worried', gazeX: 0.95, gazeY: -0.28, turn: 0.8, headTilt: 0.06 }
        : t < 13.35
          ? { expr: 'surprised', gazeX: 1, gazeY: -0.32, turn: 0.85, headTilt: 0.075 }
          : { expr: 'worried', gazeX: 1, gazeY: -0.3, turn: 0.8, headTilt: 0.06 };
      galih.userData.setPose({ ...face, blink: blinkAt(t, 0.7),
        walk: null, bob: -startle * 14 - ts.bob * 571,
        armR: [86, 118 - startle * 26], elbowR: 62 });
    }
    // cahaya praktis menyentuh tokoh: rim hangat menguat dekat lampu
    // jalan/pos; bayangan panjang menjauhi lampu jalan (2,95, 13,0).
    const dLamp = Math.hypot(w.x - 2.95, w.z - 13.0);
    if (galih.userData.rim) galih.userData.rim.material.opacity =
      Math.max(0.12, Math.min(0.34, 0.44 - dLamp * 0.04)) * (0.85 + 0.15 * heard);
    if (galih.userData.longShadow) {
      const dx = w.x - 2.95, dz = w.z - 13.0;
      galih.userData.longShadow.rotation.y = Math.atan2(dx, dz);
    }
    if (galih.userData.pool) galih.userData.pool.material.opacity =
      0.12 + 0.1 * Math.max(0, 1 - dLamp / 7);

    // ---- warga latar hidup, tanpa dialog ----
    // Bu Sari menyapu teras rumah barat seberang pos: badan bergoyang,
    // sapu menyapu tanah mengikuti tangan.
    const sweep = Math.sin(t * 2.1);
    sari.position.set(-4.65, 0, 22.3);
    sari.userData.card.rotation.z = sweep * 0.055;
    sari.userData.setPose({ expr: 'smile', blink: blinkAt(t, 1.9),
      gazeX: 0.3 * sweep, gazeY: 0.55, turn: 0.25,
      armL: [58 + sweep * 30, 168], armR: [86 + sweep * 38, 132],
      elbowL: 26, elbowR: 34, bob: Math.abs(Math.cos(t * 2.1)) * 5 });
    broom.position.set(-4.38 + sweep * 0.22, 1.02, 21.98);
    broom.rotation.z = 0.5 + sweep * 0.24; broom.rotation.x = -0.18;
    // Pak Hendra pulang dari utara bawa belanjaan, jalan pelan di
    // sisi barat jalan, berhenti jauh saat tok berbunyi, menoleh.
    const hz = t < 6.6 ? lerp(24.8, 20.9, smooth(t / 6.6)) : 20.9;
    const hWalk = t < 6.6 ? { phase: t * 0.62, amp: 0.8, lateral: 0.25 } : null;
    hendra.position.set(-1.25, 0, hz);
    hendra.userData.setPose({ expr: t < 6.6 ? 'smile' : 'worried',
      blink: blinkAt(t, 2.6), gazeX: t < 6.6 ? -0.1 : 0.8, gazeY: 0.1,
      turn: t < 6.6 ? -0.1 : 0.55, walk: hWalk,
      bob: hWalk ? Math.abs(Math.sin(t * 0.62 * Math.PI * 2)) * -7 : 0,
      armR: [52, 196], elbowR: 10 });
    bag.position.set(-0.78, 0.78 + (hWalk ? Math.abs(Math.sin(t * 3.9)) * 0.03 : 0), hz + 0.12);
    bag.rotation.z = hWalk ? Math.sin(t * 3.9) * 0.08 : 0.02;
    // Dimas lari kecil di halaman timur, melambat menoleh ke pos.
    const dz2 = t < 7 ? lerp(25.5, 21.8, smooth(t / 7)) : 21.8;
    const dWalk = t < 7 ? { phase: t * 1.25, amp: 1, lateral: 0.5 } : null;
    dimas.position.set(1.85, 0, dz2);
    dimas.userData.setPose({ expr: t < 7 ? 'happy' : 'worried',
      blink: blinkAt(t, 0.3), gazeX: t < 7 ? 0.2 : -0.85, gazeY: 0,
      turn: t < 7 ? 0.15 : -0.6, walk: dWalk,
      bob: dWalk ? Math.abs(Math.sin(t * 1.25 * Math.PI * 2)) * -12 : 0 });

    drawSubtitle(t >= 1.0 && t <= 6.4);

    // ---------- kamera per shot ----------
    let eye, tgt, cardOff, fgOp;
    if (t < 3.0) {           // S1 establishing dari belakang-kiri
      const k = camEase(t / 3.0);
      eye = lerp3([-2.7, 2.55, -1.6], [-2.25, 2.38, 1.9], k);
      tgt = lerp3([0.85, 1.5, 14.5], [1.15, 1.45, 15.5], k);
      cardOff = 0; fgOp = 0.5;
    } else if (t < 6.6) {    // S2 tracking belakang-samping
      eye = [w.x - 3.55, 1.98, w.z - 4.7];
      tgt = [w.x + 1.15, 1.22, w.z + 2.4];
      cardOff = 0; fgOp = 0.34;
    } else if (t < 9.6) {    // S3 over-shoulder sungguhan
      const k = camEase((t - 6.6) / 3.0);
      eye = lerp3([-1.25, 1.84, 10.0], [-1.0, 1.75, 10.85], k);
      tgt = lerp3([2.2, 1.66, 16.4], KENT, k);
      cardOff = 0; fgOp = 0.2;
    } else if (t < 12.1) {   // S4 push-in ke kentongan (bukti)
      const k = camEase((t - 9.6) / 2.5);
      eye = lerp3([0.45, 1.88, 12.7], [1.45, 1.8, 14.65], k);
      tgt = KENT;
      cardOff = 0; fgOp = 0.13;
    } else {                 // S5 reaksi 3/4 dari sisi kentongan
      const k = camEase((t - 12.1) / 1.9);
      eye = lerp3([4.45, 1.92, 16.1], [4.15, 1.84, 15.5], k);
      tgt = [STOP.x + 0.05, 1.22, STOP.z];
      cardOff = 0.55; fgOp = 0.18;
    }
    camera.position.set(...eye);
    camera.lookAt(...tgt);
    billboard(galih, cardOff);
    billboard(sari, 0.3); billboard(hendra, -0.15); billboard(dimas, 0.2);

    // Daun foreground menempel kamera: opasitas per shot + goyang sangat
    // halus berlawanan arah gerak (parallax lapisan depan).
    if (fgLeaf) {
      fgLeaf.material.opacity = fgOp;
      fgLeaf.position.x = 0.006 * Math.sin(t * 0.6);
      fgLeaf.position.y = 0.004 * Math.sin(t * 0.83 + 1.1);
    }
    return { t, galih: [w.x, w.z], swing: sw.rz };
  }
  return { apply };
}
