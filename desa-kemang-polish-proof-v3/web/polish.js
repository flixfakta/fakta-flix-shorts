// polish.js — pengarahan proof polesan Desa Kemang V3 (18 Des 2026,
// bos: yang paling kurang dibanding Lorong Sebelas adalah KAMERA DAN
// GERAKANNYA). Adegan sama dengan v2 (kentongan pos ronda senja, bukan
// warung) supaya bisa dibandingkan langsung, tapi grammar geraknya
// dibangun ulang mengikuti bedah mereka: kamera diam/lambat bernafas,
// tokoh yang bergerak, potongan menjawab arah pandang, insert bukti,
// reaksi ditahan. 17,2 detik, 30 fps, 516 frame, hanya 4 shot.
//
// Yang diperbaiki dari v2 (sumber rasa robotiknya):
// - Kamera tracking v2 terkunci persis ke posisi tokoh (eye = w - offset)
//   -> v3 kamera mengikuti dengan LAG (sampel posisi 0,45 dtk lalu) +
//   handheld mikro halus (drift napas, bukan goyang) + roll sangat kecil.
// - Semua gerak kamera easing smootherstep / profil kecepatan lonceng,
//   tidak linear, tidak berhenti mendadak; push-in kentongan terus
//   mendekat pelan selama tok (turunan tidak pernah nol di tengah).
// - Tokoh: profil kecepatan nyata (ramp naik, jalan, deselerasi panjang
//   sesudah tok pertama = antisipasi berhenti), fase langkah dari jarak,
//   ayunan lengan berlawanan + secondary motion (ekor headband tertinggal
//   fase langkah, kelim kemeja, napas idle, kedip).
// - Warga latar: fase langkah dari jarak tempuh mereka sendiri (v2 fase
//   dari waktu sementara posisi easing -> kaki meluncur).
// - Subtitle fade masuk/keluar, tidak pop.
//
// Peta shot (potongan pada beat bunyi/reaksi):
//   S1 0,0-6,2   wide dari belakang-kiri, kamera dolly lag-follow sangat
//                pelan; pagar barat lewat foreground (parallax), Galih
//                jalan menjauh, tok 5,0 + 5,65 membuatnya melambat.
//   S2 6,2-10,8  potong pada tok ketiga ke over-shoulder sungguhan;
//                langkah terakhir, berhenti, menoleh ragu, lengan naik,
//                lalu HOLD bernafas; tok 8,9, tok 10,75 memicu potong.
//   S3 10,8-14,4 insert kentongan: push-in sangat pelan terus mendekat
//                selama tok 11,6/12,45/13,35, ayunan meluruh, hold.
//   S4 14,4-17,2 reaksi 3/4 ditahan; tok terakhir 15,6 kaget pelan,
//                tahan cemas tanpa subtitle sampai akhir (loop).
import * as THREE from 'three';
import { gaitFromDist, turnSteps } from './walk.js';

export const POLISH_FRAMES = 516;
const FPS = 30;
export const TOK_TIMES = [5.0, 5.65, 6.2, 8.9, 10.75, 11.6, 12.45, 13.35, 15.6];

const clamp01 = v => Math.max(0, Math.min(1, v));
const lerp = (a, b, k) => a + (b - a) * k;
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
// smootherstep: turunan nol di kedua ujung — masuk/keluar gerak lembut.
const ss = u => { u = clamp01(u); return u * u * u * (u * (u * 6 - 15) + 10); };
const ssDeriv = u => { u = clamp01(u); return 30 * u * u * (u - 1) * (u - 1); };
// Profil gerak kamera berkelanjutan: pelan di ujung, tidak pernah nol
// di tengah (push-in yang terus mendekat, bukan zoom lalu diam).
const camGlide = u => { u = clamp01(u); return u - Math.sin(u * Math.PI * 2) / (Math.PI * 2) * 0.55; };
function blinkAt(t, ph) { const l = (t + ph) % 3.9; return l < 0.17 ? Math.sin(Math.PI * l / 0.17) : 0; }
// Napas: siklus ~3,6 dtk, tidak simetris persis (tarik lebih cepat).
const breathAt = t => Math.sin(t * Math.PI * 2 / 3.6 + 0.4 * Math.sin(t * 0.31));

// Ayun kentongan: impuls pendulum per tok, meluruh antar tok.
function kentonganSwing(t) {
  let rz = 0.010 * Math.sin(t * 0.85), rx = 0.007 * Math.sin(t * 0.66 + 1.2), tap = 0;
  for (const tt of TOK_TIMES) {
    const dt = t - tt;
    if (dt < 0 || dt > 2.8) continue;
    const env = Math.exp(-1.05 * dt);
    rz += 0.165 * env * Math.sin(Math.PI * 2 * 0.82 * dt);
    rx += 0.095 * env * Math.sin(Math.PI * 2 * 0.82 * dt + 0.9);
    tap += Math.exp(-20 * dt);
  }
  return { rz, rx, tap: Math.min(1, tap) };
}

// ---- profil jalan Galih: kecepatan nyata, diintegralkan deterministik ----
// Jalan santai, tok pertama (5,0) -> deselerasi panjang 2,7 dtk sampai
// berhenti (antisipasi: langkah mengecil, bukan rem mendadak).
const PATH = [[0.62, 7.6], [0.78, 10.4], [0.85, 13.55]];
const PATH_LEN = Math.hypot(PATH[1][0] - PATH[0][0], PATH[1][1] - PATH[0][1])
  + Math.hypot(PATH[2][0] - PATH[1][0], PATH[2][1] - PATH[1][1]);
const speedShape = t => ss((t - 0.25) / 1.15)              // ramp berangkat
  * (1 - ss((t - 5.0) / 2.7))                              // melambat sesudah tok
  * (1 + 0.025 * Math.sin(t * 1.7));                        // variasi manusiawi kecil
const DIST_TABLE = (() => {
  const dt = 1 / 480, table = [0];
  let acc = 0;
  for (let t = dt; t <= 18; t += dt) { acc += speedShape(t - dt / 2) * dt; table.push(acc); }
  const scale = PATH_LEN / acc;
  return { dt, table, scale };
})();
function galihAt(t) {
  const idx = Math.max(0, Math.min(DIST_TABLE.table.length - 1,
    Math.round(t / DIST_TABLE.dt)));
  const dist = DIST_TABLE.table[idx] * DIST_TABLE.scale;
  const speed = speedShape(t) * DIST_TABLE.scale;
  let x = PATH[2][0], z = PATH[2][1], remain = dist;
  for (let i = 0; i < 2; i++) {
    const [ax, az] = PATH[i], [bx, bz] = PATH[i + 1];
    const segLen = Math.hypot(bx - ax, bz - az);
    if (remain <= segLen) {
      const k = segLen ? remain / segLen : 0;
      x = lerp(ax, bx, k); z = lerp(az, bz, k); break;
    }
    remain -= segLen;
  }
  const gait = gaitFromDist(dist, speed, 0.12, 0.66);
  return { x, z, dist, speed, ...gait, moving: speed > 0.03 };
}

export function createPolish(refs) {
  const { galih, camera, scene, lamps, trees, posRonda, fogBanks,
    clothes, fgLeaf, sari, hendra, dimas, broom, bag } = refs;
  let striker = null;
  posRonda.kentonganPivot.traverse(o => { if (o.name === 'pemukul-kentongan') striker = o; });
  const STOP = { x: 0.85, z: 13.55 };
  const KENT = [2.70, 1.70, 16.35];

  // ---- subtitle kalimat utuh 2 baris, fade halus ----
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
  function drawSubtitle(alpha) {
    const a = Math.round(clamp01(alpha) * 20) / 20;
    subPlane.visible = a > 0.01;
    const key = 'a' + a;
    if (key === subKey) return; subKey = key;
    const g = subCanvas.getContext('2d');
    g.clearRect(0, 0, 1080, 1920);
    if (a > 0.01) {
      g.globalAlpha = a;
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
      g.globalAlpha = 1;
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
    const gust = 0.72 + 0.38 * Math.sin(t * 0.23 + 1.1) + 0.16 * Math.sin(t * 0.71);

    // ---------- ambient senja: semua ber-easing, ada hembusan ----------
    lamps.forEach((l, i) => {
      l.light.intensity = l.base * (1 + 0.028 * Math.sin(t * 1.9 + i * 1.7)
        + 0.012 * Math.sin(t * 4.7 + i * 3.1));
    });
    trees.forEach((tr, i) => {
      tr.rotation.z = gust * (0.006 + (i % 4) * 0.0018) * Math.sin(t * 0.52 + i * 1.93);
      tr.rotation.x = gust * 0.0035 * Math.sin(t * 0.41 + i * 2.71);
    });
    fogBanks.forEach((b, i) => {
      b.position.x = b.userData.x0 + 0.9 * Math.sin(t * 0.085 + i * 2.2);
      // fog hanya latar utara: fade-out di shot reaksi (kamera menghadap
      // selatan) supaya sprite besar tidak menyusup depan tokoh.
      b.material.opacity = b.userData.o0 * (1 + 0.14 * Math.sin(t * 0.10 + i * 1.4))
        * (1 - ss((t - 14.4) / 0.8));
    });
    clothes.forEach((c, i) => {
      c.rotation.x = gust * (0.11 * Math.sin(t * 0.88 + i * 1.3)
        + 0.045 * Math.sin(t * 1.63 + i));
      c.rotation.z = gust * 0.03 * Math.sin(t * 0.61 + i * 2.0);
    });
    const sw = kentonganSwing(t);
    posRonda.kentonganPivot.rotation.z = sw.rz;
    posRonda.kentonganPivot.rotation.x = sw.rx;
    if (striker) striker.rotation.z = 0.12 - 0.55 * sw.tap;

    // ---------- Galih: jalan -> dengar -> melambat -> berhenti ----------
    const w = galihAt(t);
    const heard = ss((t - 5.0) / 1.0);
    const glance = 0.22 * ss((t - 5.15) / 0.9);
    const turned = ss((t - 6.95) / 1.75);
    const headTurn = lerp(0.06, 0.88, Math.min(1, glance + turned));
    const stoppedK = ss((t - 7.3) / 0.9);
    const breath = breathAt(t) * stoppedK;
    const ts = turnSteps(t, 6.95, 8.35);
    const walkPose = w.walk || (ts.amp > 0.02
      ? { phase: ts.phase, amp: ts.amp, lateral: 0.35 } : null);
    galih.position.set(w.x, 0, w.z);
    const card = galih.userData.card;
    card.rotation.z = w.roll + ts.roll + 0.03 * turned
      + 0.004 * breathAt(t + 0.5) * stoppedK;
    card.rotation.x = w.moving ? -0.028 * Math.min(1, w.speed) : -0.01 * turned;
    card.scale.set(1, 1, 1);

    const armK = ss((t - 7.25) / 1.55);
    const armRaise = Math.min(1.04, armK + 0.07 * Math.sin(Math.PI * armK) * armK)
      * (t < 14.4 ? 1 : 0.6);
    const startle = t >= 15.6 ? Math.exp(-3.2 * (t - 15.6))
      * Math.sin(Math.PI * Math.min(1, (t - 15.6) / 0.55)) : 0;
    const shoulder = Math.min(1, 0.22 * heard + 0.42 * turned
      + 0.05 * breath + 0.55 * startle);
    const bandSway = (w.walk ? Math.sin(w.phase * Math.PI * 2 - 0.95) * 0.11 * w.amp : 0)
      + gust * 0.035 * Math.sin(t * 0.9 + 0.7) + 0.05 * turned;
    const hemSway = (w.walk ? Math.sin(w.phase * Math.PI * 2 + 0.6) * 9 * w.amp : 0)
      + gust * 2.2 * Math.sin(t * 1.05);
    const idleBob = -3.2 * (0.5 + 0.5 * breathAt(t)) * stoppedK;
    if (t < 14.4) {
      galih.userData.setPose({ view: 'back', walk: walkPose,
        bob: w.bobUnits - ts.bob * 571 + idleBob,
        armRaise, shoulder, headTurn, headTilt: 0.05 * turned + 0.012 * breath,
        bandSway, hemSway, breath, lean: 0.018 * turned - 0.02 * heard * (1 - stoppedK) });
    } else {
      const faceK = ss((t - 15.6) / 0.22) * (1 - ss((t - 16.15) / 0.5));
      galih.userData.setPose({
        expr: faceK > 0.45 ? 'surprised' : 'worried',
        blink: blinkAt(t, 0.7), gazeX: 0.95, gazeY: -0.28 + 0.03 * breath,
        turn: 0.8, headTilt: 0.055 + 0.02 * faceK + 0.01 * breath,
        walk: null, bob: idleBob - startle * 13,
        armR: [86 + 6 * breath, 116 - startle * 24], elbowR: 62 });
    }
    const dLamp = Math.hypot(w.x - 2.95, w.z - 13.0);
    if (galih.userData.rim) galih.userData.rim.material.opacity =
      Math.max(0.10, Math.min(0.26, 0.36 - dLamp * 0.035)) * (0.85 + 0.15 * heard);
    if (galih.userData.longShadow) {
      galih.userData.longShadow.rotation.y = Math.atan2(w.x - 2.95, w.z - 13.0);
    }
    if (galih.userData.pool) galih.userData.pool.material.opacity =
      0.12 + 0.1 * Math.max(0, 1 - dLamp / 7);

    // ---- warga latar: fase langkah dari JARAK, berhenti ber-easing ----
    const sweepPh = 2.0 * t + 0.3 * Math.sin(t * 0.45);
    const sweep = Math.sin(sweepPh) * (0.85 + 0.15 * Math.sin(t * 0.3));
    sari.position.set(-4.65, 0, 22.3);
    sari.userData.card.rotation.z = sweep * 0.05;
    sari.userData.setPose({ expr: 'smile', blink: blinkAt(t, 1.9),
      gazeX: 0.3 * sweep, gazeY: 0.55, turn: 0.25,
      armL: [58 + sweep * 28, 168], armR: [86 + sweep * 36, 132],
      elbowL: 26, elbowR: 34, bob: Math.abs(Math.cos(sweepPh)) * 4.5 });
    broom.position.set(-4.38 + sweep * 0.21, 1.02, 21.98);
    broom.rotation.z = 0.5 + sweep * 0.23; broom.rotation.x = -0.18;

    const hU = clamp01(t / 7.4), hDist = 2.9 * ss(hU);
    const hz = 23.8 - hDist;
    const hSpeed = 2.9 * ssDeriv(hU) / 7.4;
    const hAmp = clamp01(hSpeed / 0.85);
    const hTurn = ss((t - 7.0) / 1.4);
    hendra.position.set(1.3, 0, hz);
    hendra.userData.setPose({
      expr: t < 5.65 ? 'smile' : 'worried', blink: blinkAt(t, 2.6),
      gazeX: lerp(-0.1, 0.8, hTurn), gazeY: 0.1, turn: lerp(-0.1, 0.55, hTurn),
      walk: hAmp > 0.02 ? { phase: hDist / (2 * 0.68), amp: hAmp, lateral: 0.25 } : null,
      bob: -11 * hAmp * Math.abs(Math.sin(Math.PI * hDist / 0.68))
        - 2.6 * (0.5 + 0.5 * breathAt(t + 1.3)) * ss((t - 7.4) / 1),
      armR: [52, 196], elbowR: 10 });
    bag.position.set(1.77, 0.78 + 0.035 * hAmp * Math.abs(Math.sin(Math.PI * hDist / 0.68)),
      hz + 0.12);
    bag.rotation.z = 0.09 * hAmp * Math.sin(Math.PI * 2 * hDist / (2 * 0.68) - 0.8) + 0.02;

    const dU = clamp01(t / 7.0), dDist = 3.7 * ss(dU);
    const dz2 = 27.5 - dDist;
    const dSpeed = 3.7 * ssDeriv(dU) / 7.0;
    const dAmp = clamp01(dSpeed / 1.15);
    const dTurn = ss((t - 6.6) / 1.3);
    dimas.position.set(2.4, 0, dz2);
    dimas.userData.setPose({
      expr: t < 6.2 ? 'happy' : 'worried', blink: blinkAt(t, 0.3),
      gazeX: lerp(0.2, -0.85, dTurn), gazeY: 0, turn: lerp(0.15, -0.6, dTurn),
      walk: dAmp > 0.02 ? { phase: dDist / (2 * 0.52), amp: dAmp, lateral: 0.5 } : null,
      bob: -16 * dAmp * Math.abs(Math.sin(Math.PI * dDist / 0.52))
        - 2.2 * (0.5 + 0.5 * breathAt(t + 2.1)) * ss((t - 7.0) / 1) });

    drawSubtitle(ss((t - 1.1) / 0.55) * (1 - ss((t - 5.55) / 0.6)));

    // ---------- kamera: 4 shot, lambat bernafas, handheld mikro ----------
    let eye, tgt, cardOff, fgOp, hh;
    if (t < 6.2) {
      const lag = galihAt(Math.max(0, t - 0.45));
      const k = ss(t / 6.2);
      eye = [lerp(-3.02, -2.52, k), lerp(2.52, 2.3, k), lag.z - 6.35];
      tgt = [lerp(w.x, 1.7, 0.38), 1.38, w.z + 3.1];
      cardOff = 0; fgOp = lerp(0.44, 0.3, k); hh = 1;
    } else if (t < 10.8) {
      const k = camGlide((t - 6.2) / 4.6);
      eye = lerp3([-1.38, 1.88, 9.8], [-1.06, 1.79, 10.78], k);
      tgt = lerp3([1.5, 1.62, 15.3], KENT, ss((t - 6.2) / 4.6));
      cardOff = 0; fgOp = 0.2; hh = 0.8;
    } else if (t < 14.4) {
      const k = camGlide((t - 10.8) / 3.6);
      eye = lerp3([1.02, 1.90, 13.95], [1.62, 1.83, 14.88], k); // mulai sesudah Galih: kepalanya tidak menyusup frame
      tgt = [KENT[0], KENT[1] + 0.02 * Math.sin(t * 0.5), KENT[2]];
      cardOff = 0; fgOp = 0.1; hh = 0.55;
    } else {
      const k = ss((t - 14.4) / 2.8);
      eye = lerp3([4.95, 1.92, 15.15], [4.7, 1.85, 14.7], k); // selatan cap gerbang + jendela tidak sejajar kepala
      tgt = [STOP.x + 0.05, 1.34, STOP.z];
      cardOff = 0.55; fgOp = 0.16; hh = 0.7;
    }
    eye = [eye[0] + hh * (0.016 * Math.sin(t * 0.91) + 0.009 * Math.sin(t * 2.27 + 1.7)),
           eye[1] + hh * (0.012 * Math.sin(t * 1.13 + 0.6) + 0.007 * Math.sin(t * 2.71 + 2.9)),
           eye[2] + hh * 0.013 * Math.sin(t * 0.77 + 2.1)];
    tgt = [tgt[0] + hh * 0.010 * Math.sin(t * 0.83 + 0.4),
           tgt[1] + hh * 0.008 * Math.sin(t * 1.07 + 1.9), tgt[2]];
    camera.position.set(...eye);
    camera.lookAt(...tgt);
    camera.rotation.z += hh * 0.0016 * Math.sin(t * 0.67 + 1.2);
    billboard(galih, cardOff);
    billboard(sari, 0.3); billboard(hendra, -0.15); billboard(dimas, 0.2);

    if (fgLeaf) {
      fgLeaf.material.opacity = fgOp;
      fgLeaf.position.x = 0.010 * Math.sin(t * 0.55) * gust;
      fgLeaf.position.y = 0.006 * Math.sin(t * 0.79 + 1.1) * gust;
    }
    return { t, galih: [w.x, w.z], swing: sw.rz, speed: w.speed };
  }
  return { apply };
}
