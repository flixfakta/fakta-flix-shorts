// Proof langkah kaki Desa Kemang (fondasi v5) — perbaikan bos untuk
// episode 2: kaki berartikulasi paha/betis/telapak (char4 o.walk),
// fase dari jarak tempuh (walk.js), lengan lawan fase, bob internal
// (kaki stance tetap menapak), start/stop meluruh, berputar langkah
// kecil, duduk->berdiri kontinu (sitK). Pengarahan tetap gaya Lorong
// Sebelas: kamera lambat, beat ditahan, ambient hidup.
// 14 detik, 420 frame, 1080x1920, 30 fps, senyap tanpa VO/subtitle.
import { createPathWalker, turnSteps, standUp } from './walk.js';

export const LEGPROOF_FRAMES = 420;
const FPS = 30;
const clamp01 = v => Math.max(0, Math.min(1, v));
const smooth = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
const lerp = (a, b, k) => a + (b - a) * k;
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const camEase = u => u - Math.sin(u * Math.PI * 2) / (Math.PI * 2) * 0.22;
function blinkAt(t, phase) {
  const local = (t + phase) % 3.7;
  return local < 0.16 ? Math.sin(Math.PI * local / 0.16) : 0;
}

export function createLegProof(refs) {
  const { galih, hendra, sari, camera, scene, lamps, doorPivot, trees,
    warung, fogBanks, updateMoths } = refs;
  for (const ch of [galih, hendra, sari])
    ch.userData.card.children.forEach(r => { r.material.opacity = 0.02; });

  // S1: Galih dari utara ke selatan (mendekati kamera, diagonal halus),
  // Hendra berlawanan arah di lajur barat — berpapasan tanpa bersentuhan.
  const galihWalk = createPathWalker(
    [[0.95, 4.6], [0.55, 0.6], [0.75, -2.6]], { t0: 0.4, t1: 4.6 });
  const hendraWalk = createPathWalker(
    [[-0.95, -4.8], [-0.8, -0.8], [-1.05, 2.4]], { t0: 0.4, t1: 4.6 });
  // S2: Bu Sari dari teras keluar gerbang warung ke tepi jalan.
  const sariWalk = createPathWalker(
    [[4.45, -0.35], [4.0, -0.95], [3.35, -1.2], [2.35, -1.55], [1.75, -1.85]],
    { t0: 5.5, t1: 9.0, stride: 0.62 });
  // S3: Hendra bangun dari dingklik dekat gerbang lalu jalan menyusuri teras.
  const hendraWalk2 = createPathWalker(
    [[3.45, 0.9], [3.85, -0.3]], { t0: 11.2, t1: 13.2, stride: 0.66 });

  const billboard = (ch, offset = 0) => {
    ch.userData.card.rotation.y =
      Math.atan2(camera.position.x - ch.position.x,
        camera.position.z - ch.position.z) + offset;
  };
  const idle = (ch, t, phase, amp = 1) => {
    const card = ch.userData.card;
    card.rotation.z = 0.008 * amp * Math.sin(t * 0.9 + phase);
    card.rotation.x = 0;
    card.scale.set(1 - 0.003 * Math.sin(t * 1.45 + phase),
      1 + 0.005 * Math.sin(t * 1.45 + phase), 1);
  };
  // terapkan hasil walker: posisi + pose kaki/lengan/bob + condong jalan
  const applyWalk = (ch, s, groundY, face) => {
    ch.position.set(s.x, groundY, s.z);
    const card = ch.userData.card;
    card.rotation.z = s.roll;
    card.rotation.x = s.moving ? -0.028 : 0;
    card.scale.set(1, 1, 1);
    ch.userData.setPose({ ...face, walk: s.walk, bob: s.bobUnits });
  };
  let right = [1, 0];

  function apply(frame) {
    const t = frame / FPS;
    // ambient hidup halus (sama keluarga proof pengarahan)
    lamps.forEach((l, i) => {
      l.light.intensity = l.base * (1 + 0.045 * Math.sin(t * 2.1 + i * 1.7)
        + 0.02 * Math.sin(t * 5.3 + i * 3.1));
    });
    doorPivot.rotation.y = 0.07 + 0.025 * Math.sin(t * 0.7);
    trees.forEach((tr, i) => {
      tr.rotation.z = (0.005 + (i % 4) * 0.0016) * Math.sin(t * 0.55 + i * 1.93);
      tr.rotation.x = 0.003 * Math.sin(t * 0.42 + i * 2.71);
    });
    warung.gantung.children.forEach((o, i) => {
      if (o.name.startsWith('sachet')) o.rotation.x = 0.035 * Math.sin(t * 1.25 + i * 0.8);
    });
    if (scene.fog) scene.fog.density = 0.019 * (1 + 0.09 * Math.sin(t * 0.16));
    fogBanks.forEach((b, i) => {
      b.position.x = b.userData.x0 + 0.7 * Math.sin(t * 0.11 + i * 2.2);
      b.material.opacity = b.userData.o0 * (1 + 0.16 * Math.sin(t * 0.13 + i * 1.4));
    });
    updateMoths(t);

    // kamera dulu (lateral langkah butuh kanan layar)
    let eye, tgt;
    galih.visible = frame < 285; sari.visible = frame < 285;
    if (frame < 150) {          // S1 0-5 dtk berpapasan di jalan
      const k = camEase(clamp01(t / 5));
      eye = lerp3([-1.7, 1.85, -9.4], [-1.45, 1.8, -8.8], k);
      tgt = lerp3([0.25, 1.35, 0.2], [0.3, 1.3, -0.8], k);
    } else if (frame < 285) {   // S2 5-9,5 dtk Bu Sari keluar gerbang, papan utuh
      const k = camEase(clamp01((t - 5) / 4.5));
      eye = lerp3([-3.1, 2.4, -12.2], [-2.8, 2.32, -11.4], k);
      tgt = lerp3([3.3, 1.6, -1.5], [3.25, 1.55, -1.55], k);
    } else {                    // S3 9,5-14 dtk Hendra bangun dari bangku + jalan
      const k = camEase(clamp01((t - 9.5) / 4.5));
      eye = lerp3([-3.1, 2.3, -11.6], [-2.95, 2.22, -11.0], k);
      tgt = lerp3([3.2, 1.45, -0.9], [3.15, 1.43, -0.95], k);
    }
    camera.position.set(...eye);
    camera.lookAt(...tgt);
    const fx = tgt[0] - eye[0], fz = tgt[2] - eye[2];
    const fl = Math.hypot(fx, fz) || 1;
    right = [-fz / fl, fx / fl]; // kanan layar = fwd x up di bidang tanah

    galih.visible = frame < 285; sari.visible = frame < 285;
    if (frame < 150) {
      const gs = galihWalk.at(t, right);
      applyWalk(galih, gs, 0,
        { expr: 'smile', gazeX: -0.3, gazeY: 0.05, turn: -0.2, blink: blinkAt(t, 0.7) });
      billboard(galih, gs.moving ? 0.10 : 0);
      const hs = hendraWalk.at(t, right);
      if (t < 4.6) {
        applyWalk(hendra, hs, 0,
          { expr: 'smile', gazeX: 0.35, gazeY: 0.05, turn: 0.2, blink: blinkAt(t, 2.1) });
        billboard(hendra, hs.moving ? -0.10 : 0);
      } else { // berhenti lalu berputar menoleh Galih: langkah kecil di tempat
        const ts = turnSteps(t, 4.6, 5.0, hs.phase);
        hendra.position.set(hs.x, 0, hs.z);
        hendra.userData.card.rotation.z = ts.roll;
        hendra.userData.setPose({ expr: 'smile', gazeX: 0.5, gazeY: 0,
          turn: 0.35, blink: blinkAt(t, 2.1),
          walk: { phase: ts.phase, amp: ts.amp, lateral: 0.3 },
          bob: -ts.bob * 571 });
        billboard(hendra, -0.25 * smooth((t - 4.6) / 0.4));
      }
      sari.position.set(5.05, 0.19, -1.32);
      sari.userData.setPose({ expr: 'smile', gazeX: -0.4, gazeY: 0.3,
        turn: -0.25, blink: blinkAt(t, 1.3) });
      idle(sari, t, 2.3, 0.8); billboard(sari, -0.15);
    } else if (frame < 285) {
      const ss = sariWalk.at(t, right);
      const groundY = 0.14 * smooth((ss.x - 3.25) / 0.4); // turun undakan gerbang
      applyWalk(sari, ss, groundY,
        { expr: 'smile', gazeX: -0.35, gazeY: 0.05, turn: -0.2, blink: blinkAt(t, 1.3) });
      billboard(sari, ss.moving ? 0.12 : 0.05);
      galih.position.set(0.55, 0, -3.1);
      galih.userData.setPose({ expr: 'smile', gazeX: 0.7, gazeY: -0.05,
        turn: 0.45, blink: blinkAt(t, 0.7) });
      idle(galih, t, 0.4); billboard(galih, 0.15);
      hendra.position.set(-1.05, 0, 2.4);
      hendra.userData.setPose({ expr: 'smile', gazeX: 0.4, gazeY: 0,
        turn: 0.3, blink: blinkAt(t, 2.1) });
      idle(hendra, t, 1.1, 0.8); billboard(hendra, -0.2);
    } else {
      // Hendra duduk bangku -> bangun -> jalan teras -> berhenti menoleh
      const up = standUp(t, 10.0, 11.1, 1.25);
      if (t < 11.2) {
        hendra.position.set(3.45, 0.14, 0.9);
        hendra.userData.card.rotation.z = 0;
        hendra.userData.card.rotation.x = 0;
        hendra.userData.card.scale.set(1, 1, 1);
        hendra.userData.setPose({ expr: t < 10 ? 'smile' : 'surprised',
          gazeX: -0.45, gazeY: t < 10 ? 0.25 : -0.05, turn: -0.3,
          blink: blinkAt(t, 2.1), sitK: up.sitK, lean: -up.lean });
      } else {
        const hs = hendraWalk2.at(t, right);
        applyWalk(hendra, hs, 0.14,
          { expr: 'smile', gazeX: -0.4, gazeY: 0.05, turn: -0.25, blink: blinkAt(t, 2.1) });
      }
      billboard(hendra, -0.1);
      galih.visible = false; galih.position.set(-1.7, 0, -6.4);
      galih.userData.setPose({ expr: 'smile', gazeX: 0.65, gazeY: -0.1,
        turn: 0.42, blink: blinkAt(t, 0.7) });
      idle(galih, t, 0.4); billboard(galih, 0.12);
      sari.position.set(0.9, 0, -4.8);
      sari.userData.setPose({ expr: 'smile', gazeX: 0.45, gazeY: 0,
        turn: 0.3, blink: blinkAt(t, 1.3) });
      idle(sari, t, 2.3, 0.8); billboard(sari, 0.05);
    }
  }
  return { apply };
}
