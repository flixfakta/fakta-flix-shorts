// Episode 2 "Foto di Dinding Warung" — animasi penuh 15 shot.
// Semua gerak fungsi nomor frame + timing DATA (episode2-timing.js):
// konform VO asli = ganti s/e timing, bukan rebuild. Waktu hari per
// shot dimuat render script (?sore/?senja/?malam/?pagi kilas).
import * as THREE from 'three';
import { createEpisode2 } from './episode2-foto.js';
import { createPathWalker, sitDown } from './walk.js';
import { EP2_TIMING, EP2_FRAMES } from './episode2-timing.js';

export { EP2_FRAMES };
const FPS = 30;
const clamp01 = v => Math.max(0, Math.min(1, v));
const smooth = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
const lerp = (a, b, k) => a + (b - a) * k;
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const camEase = u => u - Math.sin(u * Math.PI * 2) / (Math.PI * 2) * 0.22;
const S = EP2_TIMING.sentences;
const SHOTS = EP2_TIMING.shots;
function blinkAt(t, ph) { const l = (t + ph) % 3.7; return l < 0.16 ? Math.sin(Math.PI * l / 0.16) : 0; }
// Lip-sync dialog saja: bukaan + bentuk vokal deterministik dari teks
// kalimat aktif. Narasi: mouth tidak diberikan (mulut ekspresi tertutup
// untuk expr non-senyum; pemanggil memakai expr serius saat narasi).
function lip(sent, t) {
  if (!sent || !/^(Galih|Bu Sari|Pak Hendra)$/.test(sent.speaker)) return {};
  const local = t - sent.s;
  const vowels = (sent.text.match(/[aiueo]/gi) || ['a']).map(c => c.toLowerCase());
  const idx = Math.floor(local * 7) % vowels.length;
  const open = 0.18 + 0.72 * Math.abs(Math.sin(local * 10.5 + idx));
  return { mouth: open, mouthShape: vowels[idx] };
}

export function createEpisode2Anim(refs) {
  const { galih, hendra, sari, helper, child, darma, lastri, camera, scene,
    lamps, doorPivot, trees, warung, fogBanks, updateMoths } = refs;
  const base = createEpisode2({ galih, hendra, sari, camera, scene, lamps });
  const photo = base.photo;
  for (const ch of [galih, hendra, sari, helper, child, darma, lastri])
    ch.userData.card.children.forEach(r => { r.material.opacity = 0.02; });
  // Siluet penolong: kartu ditint gelap kebiruan, wajah tak terbaca.
  helper.userData.card.material.color.set(0x2c3444);
  child.userData.card.material.color.set(0x3a4256);
  child.userData.card.scale.setScalar(0.62);

  const wood = new THREE.MeshStandardMaterial({ color: 0x6a4a2c, roughness: 0.9 });
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x453019, roughness: 0.92 });
  const box = (parent, w, h, d, mat, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
    parent.add(m); return m;
  };
  // Bangku teras + kursi kosong + gelas kopi + sendok (prop episode)
  const bench = new THREE.Group(); bench.position.set(2.95, 0.02, -2.65); scene.add(bench);
  box(bench, 0.42, 0.05, 1.9, wood, 0, 0.35, 0);
  for (const dz of [-0.8, 0.8]) box(bench, 0.36, 0.35, 0.07, darkWood, 0, 0.17, dz);
  const chair = new THREE.Group(); scene.add(chair);
  box(chair, 0.46, 0.04, 0.44, wood, 0, 0.45, 0);
  box(chair, 0.46, 0.5, 0.04, wood, 0, 0.72, -0.2);
  for (const dx of [-0.19, 0.19]) for (const dz of [-0.18, 0.18])
    box(chair, 0.045, 0.45, 0.045, darkWood, dx, 0.22, dz);
  const cupMat = new THREE.MeshStandardMaterial({ color: 0xe8e0cc, roughness: 0.4 });
  const coffeeMat = new THREE.MeshStandardMaterial({ color: 0x2c1a0e, roughness: 0.25 });
  const makeCup = () => {
    const g = new THREE.Group();
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.09, 14), cupMat);
    cup.position.y = 0.045; g.add(cup);
    const top = new THREE.Mesh(new THREE.CircleGeometry(0.04, 14), coffeeMat);
    top.rotation.x = -Math.PI / 2; top.position.y = 0.091; g.add(top);
    scene.add(g); return g;
  };
  const cupHendra = makeCup(), cupGalih = makeCup(), cupSari = makeCup();
  const spoon = new THREE.Group(); scene.add(spoon);
  const spoonHandle = box(spoon, 0.012, 0.16, 0.012,
    new THREE.MeshStandardMaterial({ color: 0xb8bcc2, metalness: 0.7, roughness: 0.35 }), 0, 0.08, 0);
  spoonHandle.rotation.z = 0.35;
  // Air banjir kilas 1998 + ranting hanyut (bukan partikel titik)
  const flood = new THREE.Mesh(new THREE.PlaneGeometry(15, 11),
    new THREE.MeshStandardMaterial({ color: 0x4a3826, roughness: 0.18,
      metalness: 0.05, transparent: true, opacity: 0.78 }));
  flood.rotation.x = -Math.PI / 2; flood.position.set(0.5, 0.3, -3.5);
  flood.visible = false; scene.add(flood);
  const branches = [];
  for (let i = 0; i < 5; i++) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 1.1 + i * 0.22, 6), darkWood);
    b.rotation.z = Math.PI / 2; b.rotation.y = i * 0.9;
    b.visible = false; scene.add(b); branches.push(b);
  }
  // Subtitle kalimat utuh maks 2 baris: bidang tekstur menempel kamera.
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
  function drawSubtitle(sent) {
    const key = sent ? sent.n + sent.text : '';
    if (key === subKey) return; subKey = key;
    const g = subCanvas.getContext('2d');
    g.clearRect(0, 0, 1080, 1920);
    if (sent) {
      const words = sent.text.split(' '); let lines = [sent.text];
      if (sent.text.length > 30 && words.length > 1) {
        // Dua baris seimbang: pilih titik potong yang meminimalkan baris terpanjang,
        // supaya kalimat hook panjang tidak menumpuk di baris kedua sampai menyentuh tepi.
        let best = null;
        for (let i = 1; i < words.length; i++) {
          const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
          const score = Math.max(a.length, b.length);
          if (!best || score < best.score) best = { score, lines: [a, b] };
        }
        lines = best.lines;
      }
      let fs = 46;
      g.textAlign = 'center';
      const setFont = () => { g.font = `600 ${fs}px system-ui, sans-serif`; };
      setFont();
      while (fs > 28 && Math.max(...lines.map(l => g.measureText(l).width)) > 920) { fs -= 2; setFont(); }
      const y0 = 1920 - 150 - (lines.length - 1) * 58;
      lines.forEach((ln, i) => {
        const w = g.measureText(ln).width;
        g.fillStyle = 'rgba(8,10,16,0.55)';
        g.beginPath(); g.roundRect(540 - w / 2 - 22, y0 + i * 58 - 46, w + 44, 62, 14); g.fill();
        g.fillStyle = '#fff8ec';
        g.fillText(ln, 540, y0 + i * 58);
      });
    }
    subTex.needsUpdate = true;
  }

  const billboard = (ch, off = 0) => {
    ch.userData.card.rotation.y = Math.atan2(
      camera.position.x - ch.position.x, camera.position.z - ch.position.z) + off;
  };
  const idle = (ch, t, ph, amp = 1) => {
    const c = ch.userData.card;
    c.rotation.z = 0.008 * amp * Math.sin(t * 0.9 + ph); c.rotation.x = 0;
    if (ch !== child) c.scale.set(1 - 0.003 * Math.sin(t * 1.45 + ph),
      1 + 0.005 * Math.sin(t * 1.45 + ph), 1);
  };
  const place = (ch, x, y, z, pose, off = 0, t = 0, ph = 0) => {
    ch.visible = true; ch.position.set(x, y, z);
    if (ch !== child) ch.userData.card.scale.set(1, 1, 1);
    ch.userData.setPose(pose); idle(ch, t, ph); billboard(ch, off);
  };
  const holdPhoto = (ch, lift = 0, flip = 0) => {
    const dx = camera.position.x - ch.position.x, dz = camera.position.z - ch.position.z;
    const l = Math.hypot(dx, dz) || 1;
    photo.visible = true;
    photo.position.set(ch.position.x + dx / l * 0.34, 0.9 + lift,
      ch.position.z + dz / l * 0.34);
    photo.rotation.set(-0.05, Math.atan2(dx, dz) + flip * Math.PI, 0.015 * (1 - flip));
  };
  const HOLD_ARMS = { armL: [72, 62], elbowL: -28, armR: [-72, 62], elbowR: 28 };

  // Walker per shot (waktu absolut dari timing; konform VO menggesernya)
  const shotT = n => [SHOTS[n - 1].s, SHOTS[n - 1].e];
  const hendraIn = createPathWalker([[0.9, 4.8], [1.7, 1.2], [2.75, -0.35]],
    { t0: shotT(6)[0] - 1.2, t1: shotT(6)[0] + 2.6, stride: 0.7 });
  const hendraOut = createPathWalker([[2.75, -0.35], [1.6, 1.6], [0.8, 5.2]],
    { t0: S[16].s - 0.4, t1: shotT(6)[1] + 0.6, stride: 0.74 });
  const galihHome = createPathWalker([[1.6, -3.4], [1.15, -6.2], [1.35, -8.6]],
    { t0: shotT(7)[0] + 0.3, t1: shotT(7)[1] - 2.2, stride: 0.72 });
  const hendraNight = createPathWalker([[0.8, 3.8], [2.0, 0.4], [3.55, -1.55]],
    { t0: shotT(9)[0] - 0.8, t1: S[24].e + 0.8, stride: 0.66 });
  const helperWalk = createPathWalker([[-0.6, 5.6], [0.7, 1.4], [2.5, -1.5], [3.7, -2.3]],
    { t0: S[28].s - 1.0, t1: S[28].e + 1.6, stride: 0.68 });

  function apply(frame) {
    const t = frame / FPS;
    // ambient hidup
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
    if (scene.fog) scene.fog.density *= 1; // densitas dasar per ?waktu
    fogBanks.forEach((b, i) => {
      b.position.x = b.userData.x0 + 0.7 * Math.sin(t * 0.11 + i * 2.2);
      b.material.opacity = b.userData.o0 * (1 + 0.16 * Math.sin(t * 0.13 + i * 1.4));
    });
    updateMoths(t);

    const sent = S.find(s => t >= s.s && t <= s.e + 0.15) ||
      [...S].reverse().find(s => t > s.e) || S[0];
    const shot = SHOTS.find(s => t < s.e + 0.35) || SHOTS[14];
    const [s0, s1] = [shot.s, shot.e];
    const u = clamp01((t - s0) / Math.max(0.01, s1 - s0));
    const cu = camEase(u);
    drawSubtitle(t >= sent.s && t <= sent.e + 0.15 ? sent : null);
    const lipFor = who => (sent.speaker === who ? lip(sent, t) : {});
    const blink = ph => blinkAt(t, ph);

    // reset visibilitas
    for (const ch of [galih, hendra, sari, helper, child, darma, lastri]) ch.visible = false;
    photo.visible = true; flood.visible = false;
    branches.forEach(b => { b.visible = false; });
    bench.visible = chair.visible = true;
    chair.position.set(3.75, 0.14, -4.15); chair.rotation.y = -0.5;
    cupHendra.visible = cupGalih.visible = cupSari.visible = spoon.visible = false;
    let eye, tgt;
    const cam = (e0, e1, t0, t1) => { eye = lerp3(e0, e1, cu); tgt = lerp3(t0, t1, cu); };
    const sariTerrace = (expr, gazeX = -0.5) => place(sari, 4.0, 0.14, 1.15,
      { expr, gazeX, gazeY: 0.15, turn: -0.3, blink: blink(1.3), ...lipFor('Bu Sari') }, -0.1, t, 2.3);
    const galihHold = (expr, gazeX = 0.3, gazeY = 0.25) => {
      place(galih, 2.25, 0, -3.0, { expr, gazeX, gazeY, turn: 0.18,
        blink: blink(0.7), ...HOLD_ARMS, ...lipFor('Galih') }, 0.05, t, 0.4);
    };

    switch (shot.shot) {
      case 1: // insert foto hook, push ke wajah belakang
        cam([5.35, 1.95, -2.45], [5.75, 1.9, -3.15], [6.55, 1.8, -4.7], [6.72, 1.86, -4.78]);
        camera.position.set(...eye); camera.lookAt(...tgt);
        photo.position.set(6.6, 1.82, -4.72); photo.rotation.set(0, 0, 0.015);
        bench.visible = chair.visible = false;
        break;
      case 2: // Galih bertanya, sendok Bu Sari berhenti
        cam([-2.7, 2.25, -10.6], [-2.45, 2.18, -9.9], [3.6, 1.35, -2.1], [3.55, 1.32, -2.05]);
        camera.position.set(...eye); camera.lookAt(...tgt);
        galihHold(sent.n === 3 ? 'worried' : 'surprised', 0.65, 0.1); holdPhoto(galih);
        sariTerrace('smile');
        cupSari.visible = spoon.visible = true;
        cupSari.position.set(4.45, 1.1, 1.15);
        spoon.position.set(4.45, 1.16, 1.15);
        spoon.rotation.y = t < S[3].s ? t * 6 : S[3].s * 6; // berhenti berdenting
        break;
      case 3: // penghindaran Bu Sari wajah utuh di teras
        cam([-2.45, 2.18, -9.9], [-2.1, 2.1, -9.2], [3.55, 1.32, -2.05], [3.7, 1.3, -1.9]);
        camera.position.set(...eye); camera.lookAt(...tgt);
        galihHold('worried', 0.6, 0.05); holdPhoto(galih);
        sariTerrace(sent.n === 7 ? 'worried' : 'smile');
        cupSari.visible = true; cupSari.position.set(4.45, 1.1, 1.15);
        break;
      case 4: { // turunkan + balik foto, insert tanggal
        const flip = smooth((t - S[8].s) / Math.max(0.01, S[8].e - S[8].s));
        cam([-2.1, 2.1, -9.2], [0.7, 1.95, -7.6], [3.2, 1.25, -2.6], [2.5, 1.2, -3.1]);
        camera.position.set(...eye); camera.lookAt(...tgt);
        galihHold('surprised', 0.15, 0.45); holdPhoto(galih, 0.12, flip);
        sariTerrace('worried');
        break;
      }
      case 5: // kursi kosong insert lalu pertanyaan
        cam([0.7, 1.95, -7.6], [1.15, 1.8, -6.7], [2.5, 1.15, -3.1], [2.45, 1.05, -3.15]);
        camera.position.set(...eye); camera.lookAt(...tgt);
        galihHold(sent.n === 13 ? 'worried' : 'surprised', 0.55, 0.3); holdPhoto(galih, 0.05);
        sariTerrace('worried');
        break;
      case 6: { // Hendra masuk, larangan, pergi cepat; kopi tak disentuh
        cam([-2.9, 2.3, -11.2], [-2.6, 2.22, -10.4], [3.4, 1.35, -1.9], [3.35, 1.32, -1.85]);
        camera.position.set(...eye); camera.lookAt(...tgt);
        const right = [0.85, -0.5];
        galihHold('worried', -0.55, 0.05); holdPhoto(galih);
        sariTerrace('worried');
        cupHendra.visible = true; cupHendra.position.set(3.85, 0.52, -0.15);
        const leaving = t >= S[16].s - 0.4;
        const hs = (leaving ? hendraOut : hendraIn).at(t, right);
        hendra.visible = true; hendra.position.set(hs.x, hs.x > 3.3 ? 0.14 : 0, hs.z);
        hendra.userData.card.rotation.z = hs.roll;
        hendra.userData.setPose({ expr: sent.n === 16 ? 'annoyed' : 'sad',
          gazeX: 0.55, gazeY: 0.2, turn: 0.35, blink: blink(2.1),
          walk: hs.walk, bob: hs.bobUnits, ...lipFor('Pak Hendra') });
        billboard(hendra, leaving ? -0.3 : 0.15);
        break;
      }
      case 7: { // Galih jalan pulang, berhenti di rumah kosong
        const gs = galihHome.at(t, [0.9, -0.35]);
        cam([-1.2, 1.95, -10.4], [-0.9, 1.9, -13.6], [1.8, 1.25, -3.4], [2.4, 1.3, -8.4]);
        camera.position.set(...eye); camera.lookAt(...tgt);
        galih.visible = true; galih.position.set(gs.x, 0, gs.z);
        galih.userData.card.rotation.z = gs.roll;
        galih.userData.setPose({ expr: 'worried', gazeX: 0.6, gazeY: 0.1,
          turn: 0.4, blink: blink(0.7), walk: gs.walk, bob: gs.bobUnits });
        billboard(galih, 0.12);
        photo.visible = false; bench.visible = chair.visible = false;
        break;
      }
      case 8: // dialog senja teras, lampu menyala
        cam([-2.45, 2.18, -9.9], [-2.15, 2.12, -9.3], [3.55, 1.32, -2.05], [3.65, 1.3, -1.95]);
        camera.position.set(...eye); camera.lookAt(...tgt);
        galihHold('worried', 0.65, 0.05); holdPhoto(galih);
        sariTerrace(sent.n === 24 ? 'sad' : 'worried', sent.n === 24 ? -0.85 : -0.5);
        break;
      case 9: { // malam Hendra datang dua kopi, duduk samping Galih
        cam([-1.6, 2.75, -10.2], [-1.3, 2.65, -9.5], [3.7, 1.15, -2.5], [3.75, 1.12, -2.55]);
        camera.position.set(...eye); camera.lookAt(...tgt);
        const sit = sitDown(t, S[25].s, S[25].e, 1.25);
        place(galih, 2.95, 0.02, -3.25, { expr: 'worried', gazeX: -0.4, gazeY: 0.2,
          turn: -0.3, blink: blink(0.7), sitK: 1.25, ...HOLD_ARMS }, -0.05, t, 0.4);
        holdPhoto(galih, -0.28);
        const hs = hendraNight.at(t, [0.85, -0.5]);
        hendra.visible = true;
        if (t < S[25].s) {
          hendra.position.set(hs.x, hs.x > 3.3 ? 0.14 : 0, hs.z);
          hendra.userData.card.rotation.z = hs.roll;
          hendra.userData.setPose({ expr: 'sad', gazeX: 0.4, gazeY: 0.1, turn: 0.3,
            blink: blink(2.1), walk: hs.walk, bob: hs.bobUnits,
            armL: [55, 70], elbowL: -45, armR: [-55, 70], elbowR: 45 });
          cupHendra.visible = cupGalih.visible = true;
          cupHendra.position.set(hs.x - 0.22, 0.92, hs.z + 0.18);
          cupGalih.position.set(hs.x + 0.24, 0.92, hs.z + 0.18);
        } else {
          place(hendra, 2.95, 0.02, -2.05, { expr: 'sad', gazeX: 0.45, gazeY: 0.25,
            turn: 0.3, blink: blink(2.1), sitK: sit.sitK, lean: -sit.lean }, 0.08, t, 1.1);
          cupHendra.visible = cupGalih.visible = true;
          cupHendra.position.set(2.7, 0.4, -1.55);
          cupGalih.position.set(2.7, 0.4, -3.75);
        }
        billboard(hendra, 0.05);
        sariTerrace('smile');
        break;
      }
      case 10: // kilas banjir jalan/teras tergenang
        cam([-2.6, 2.9, -11.2], [-2.35, 2.8, -10.5], [3.4, 1.05, -2.0], [3.45, 1.02, -2.1]);
        camera.position.set(...eye); camera.lookAt(...tgt);
        flood.visible = true; photo.visible = false;
        branches.forEach((b, i) => {
          b.visible = true;
          b.position.set(-1.5 + i * 0.9, 0.34, 3.5 - ((t * 0.55 + i * 1.7) % 9));
        });
        place(hendra, 2.55, 0.3, -1.1, { expr: 'sad', gazeX: -0.55, gazeY: -0.05,
          turn: -0.35, blink: blink(2.1), armL: [85, 45], elbowL: -40,
          armR: [-85, 45], elbowR: 40, ...lipFor('Pak Hendra') }, 0.1, t, 1.1);
        place(sari, 4.35, 0.38, -0.85, { expr: 'worried', gazeX: -0.55, gazeY: 0.1,
          turn: -0.3, blink: blink(1.3) }, -0.1, t, 2.3);
        break;
      case 11: { // penolong menggendong anak; reaksi Galih; menjaga warga
        flood.visible = true;
        if (sent.n === 30) { // masa kini reaksi Galih
          flood.visible = false;
          cam([-1.2, 2.6, -9.4], [-1.05, 2.52, -8.9], [3.7, 1.15, -2.7], [3.75, 1.12, -2.75]);
          camera.position.set(...eye); camera.lookAt(...tgt);
          place(galih, 2.95, 0.02, -3.25, { expr: 'surprised', gazeX: -0.5, gazeY: 0.15,
            turn: -0.35, blink: blink(0.7), sitK: 1.25, ...HOLD_ARMS, ...lipFor('Galih') }, -0.05, t, 0.4);
          holdPhoto(galih, -0.28);
          place(hendra, 2.95, 0.02, -2.05, { expr: 'sad', gazeX: 0.4, gazeY: 0.1,
            turn: 0.3, blink: blink(2.1), sitK: 1.25 }, 0.08, t, 1.1);
        } else if (sent.n === 31) { // kilas menjaga warga di warung
          cam([-2.5, 2.85, -11.0], [-2.25, 2.75, -10.4], [3.7, 1.05, -2.6], [3.7, 1.02, -2.65]);
          camera.position.set(...eye); camera.lookAt(...tgt);
          photo.visible = false;
          place(helper, 3.55, 0.3, -3.3, { expr: 'smile', gazeX: -0.4, gazeY: 0,
            turn: -0.3, blink: blink(0.2), armL: [60, 55], elbowL: -35,
            armR: [-60, 55], elbowR: 35 }, 0.05, t, 0.9);
          place(hendra, 3.0, 0.3, -2.0, { expr: 'sad', gazeX: 0.5, gazeY: 0.1,
            turn: 0.35, blink: blink(2.1), ...lipFor('Pak Hendra') }, 0.1, t, 1.1);
          place(sari, 4.35, 0.38, -0.85, { expr: 'worried', gazeX: -0.5, gazeY: 0.1,
            turn: -0.3, blink: blink(1.3) }, -0.1, t, 2.3);
          place(darma, 4.2, 0.3, -4.15, { expr: 'worried', gazeX: -0.4, gazeY: 0,
            turn: -0.25, blink: blink(1.8) }, -0.05, t, 1.6);
          place(lastri, 3.35, 0.3, -4.5, { expr: 'sad', gazeX: -0.3, gazeY: 0,
            turn: -0.2, blink: blink(2.6) }, 0, t, 2.0);
        } else { // penolong berjalan di air menggendong anak
          cam([-2.7, 2.85, -11.2], [-2.4, 2.75, -10.5], [2.9, 1.05, -0.9], [3.3, 1.02, -1.9]);
          camera.position.set(...eye); camera.lookAt(...tgt);
          photo.visible = false;
          branches.forEach((b, i) => {
            b.visible = true;
            b.position.set(-1.2 + i * 0.9, 0.34, 3.0 - ((t * 0.55 + i * 1.7) % 9));
          });
          const hs = helperWalk.at(t, [0.85, -0.5]);
          helper.visible = true;
          helper.position.set(hs.x, 0.3, hs.z);
          helper.userData.card.rotation.z = hs.roll;
          helper.userData.setPose({ expr: 'smile', gazeX: 0.3, gazeY: 0.05, turn: 0.25,
            blink: blink(0.2), walk: hs.walk, bob: hs.bobUnits,
            armL: [95, 78], elbowL: -55, armR: [-95, 78], elbowR: 55 });
          billboard(helper, 0.08);
          child.visible = true;
          child.position.set(hs.x + 0.08, 0.72, hs.z + 0.16);
          child.userData.setPose({ expr: 'worried', gazeX: 0.2, gazeY: 0.2,
            turn: 0.15, blink: blink(0.9), sitK: 1.1 });
          billboard(child, 0.05);
          place(hendra, 3.0, 0.3, -2.25, { expr: 'sad', gazeX: -0.55, gazeY: 0,
            turn: -0.35, blink: blink(2.1), ...lipFor('Pak Hendra') }, 0.1, t, 1.1);
          place(sari, 4.35, 0.38, -0.85, { expr: 'worried', gazeX: -0.55, gazeY: 0.1,
            turn: -0.3, blink: blink(1.3) }, -0.1, t, 2.3);
        }
        break;
      }
      case 12: // kilas pagi susunan foto hidup, kursi kosong, penolong belakang
        cam([-2.4, 2.5, -11.4], [-2.2, 2.42, -10.9], [3.1, 1.1, -3.0], [3.1, 1.08, -3.05]);
        camera.position.set(...eye); camera.lookAt(...tgt);
        photo.visible = false;
        chair.position.set(2.7, 0.02, -2.65); chair.rotation.y = -Math.PI / 2;
        place(sari, 2.7, 0.02, -1.15, { expr: 'smile', gazeX: -0.35, gazeY: 0.1,
          turn: -0.25, blink: blink(1.3), sitK: 1.15 }, -0.08, t, 2.3);
        place(hendra, 3.15, 0.02, -3.95, { expr: 'smile', gazeX: -0.3, gazeY: 0.05,
          turn: -0.2, blink: blink(2.1), ...lipFor('Pak Hendra') }, 0, t, 1.1);
        place(darma, 3.15, 0.02, -4.85, { expr: 'smile', gazeX: -0.3, gazeY: 0.05,
          turn: -0.2, blink: blink(1.8) }, 0, t, 1.6);
        place(lastri, 3.15, 0.02, -3.05, { expr: 'smile', gazeX: -0.3, gazeY: 0.05,
          turn: -0.2, blink: blink(2.6) }, 0, t, 2.0);
        place(helper, 3.75, 0.02, -4.45, { expr: 'smile', gazeX: -0.25, gazeY: 0.05,
          turn: -0.15, blink: blink(0.2) }, 0.05, t, 0.9);
        break;
      case 13: // pengakuan Hendra push wajah, jeda
        cam([-1.3, 2.65, -9.6], [-0.9, 2.55, -8.8], [3.75, 1.15, -2.55], [3.85, 1.12, -2.45]);
        camera.position.set(...eye); camera.lookAt(...tgt);
        place(hendra, 2.95, 0.02, -2.05, { expr: 'sad', gazeX: 0.35, gazeY: 0.3,
          turn: 0.25, blink: blink(2.1), sitK: 1.25, headTilt: 0.12,
          ...lipFor('Pak Hendra') }, 0.05, t, 1.1);
        place(galih, 2.95, 0.02, -3.25, { expr: 'worried', gazeX: -0.5, gazeY: 0.2,
          turn: -0.35, blink: blink(0.7), sitK: 1.25, ...HOLD_ARMS }, -0.05, t, 0.4);
        holdPhoto(galih, -0.3);
        cupHendra.visible = true; cupHendra.position.set(2.7, 0.4, -1.55);
        break;
      case 14: { // gantung foto kembali lebih lurus, kursi foreground
        cam([-1.9, 2.6, -10.6], [-1.5, 2.5, -9.9], [4.1, 1.3, -3.4], [4.6, 1.4, -4.1]);
        camera.position.set(...eye); camera.lookAt(...tgt);
        const k = smooth((t - S[36].s) / Math.max(0.01, S[36].e - S[36].s));
        place(galih, lerp(3.6, 5.55, k), 0.14, lerp(-3.4, -4.35, k),
          { expr: 'smile', gazeX: 0.3, gazeY: 0.45, turn: 0.2, blink: blink(0.7),
            armL: [125, 40], elbowL: -20, armR: [-125, 40], elbowR: 20 }, 0.05, t, 0.4);
        photo.position.set(lerp(3.35, 6.6, k), lerp(1.15, 1.82, k), lerp(-3.65, -4.72, k));
        photo.rotation.set(0, 0, lerp(0.05, 0, k));
        chair.position.set(3.55, 0.14, -1.7); chair.rotation.y = -0.9;
        place(hendra, 2.95, 0.02, -2.05, { expr: 'smile', gazeX: 0.5, gazeY: 0.25,
          turn: 0.35, blink: blink(2.1), sitK: 1.25 }, 0.08, t, 1.1);
        break;
      }
      default: // 15 ending loop: insert wajah + Galih menatap kamera
        cam([5.35, 1.92, -2.9], [5.7, 1.9, -3.45], [6.58, 1.81, -4.71], [6.62, 1.82, -4.74]);
        camera.position.set(...eye); camera.lookAt(...tgt);
        photo.position.set(6.6, 1.82, -4.72); photo.rotation.set(0, 0, 0);
        place(galih, 5.05, 0.14, -4.05, { expr: 'smile', gazeX: -0.2, gazeY: 0.3,
          turn: -0.15, blink: blink(0.7), ...lipFor('Galih') }, 0.02, t, 0.4);
        bench.visible = false;
        break;
    }
    return { shot: shot.shot, sentence: sent.n };
  }
  return { apply };
}
