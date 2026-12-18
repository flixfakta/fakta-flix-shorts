// FONDASI ANIMASI BARU Desa Kemang — proof satu adegan dialog.
// Rig karakter parametrik 2D: wajah/tangan/badan berubah KONTINU
// (interpolasi smootherstep antar keyframe pose), bukan ganti ekspresi loncat.
// Latar dilukis bertekstur: bata, plester, paving berkilau, lampu praktis,
// bayangan panjang, kedalaman depan-tengah-belakang.
// Prinsip bos: TIAP KATA PENTING DIANIMASIKAN tepat saat kata diucapkan
// (daftar kata->aksi di README.md). Deterministik per nomor frame.
const cv = document.getElementById('c'), g = cv.getContext('2d');
const W = 1080, H = 1920, FPS = 30, DUR = 19.5;
window.TOTAL_FRAMES = Math.round(DUR * FPS);
const INK = '#17120d';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ss = t => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
// track keyframe [[waktu,nilai],...] interpolasi halus
function tr(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const [t0, v0] = keys[i - 1], [t1, v1] = keys[i];
      return lerp(v0, v1, ss((t - t0) / Math.max(1e-6, t1 - t0)));
    }
  }
  return keys[keys.length - 1][1];
}
const pulse = (t, t0, t1) => ss((t - t0) / 0.25) * (1 - ss((t - t1) / 0.35));
const blink = (t, seed) => { const p = (t + seed) % 3.7; return p < 0.16 ? Math.sin(p / 0.16 * Math.PI) : 0; };
const rnd = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
function rr(x, y, w, h, r, fill, ow = 0) {
  g.beginPath(); g.roundRect(x, y, w, h, r);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (ow) { g.strokeStyle = INK; g.lineWidth = ow; g.lineJoin = 'round'; g.stroke(); }
}
function ell(x, y, rx, ry, fill, ow = 0) {
  g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (ow) { g.strokeStyle = INK; g.lineWidth = ow; g.stroke(); }
}
function line(pts, w, col = INK) {
  g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
}
function poly(pts, fill) {
  g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
  g.closePath(); g.fillStyle = fill; g.fill();
}

// ---------- LATAR HIDUP: gang barat malam ----------
function brickWall(pts, base, dark) {
  g.save(); poly(pts, base); g.clip();
  const [x0, y0] = [Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1]))];
  const [x1, y1] = [Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))];
  for (let row = 0, y = y0; y < y1; row++, y += 34) {
    for (let x = x0 - 60 + (row % 2) * 45; x < x1; x += 92) {
      const v = rnd(row * 37 + x);
      g.fillStyle = `rgba(${120 + v * 70 | 0},${52 + v * 26 | 0},${34 + v * 18 | 0},0.55)`;
      g.fillRect(x + 3, y + 3, 86, 28);
    }
  }
  g.strokeStyle = dark; g.lineWidth = 3;
  for (let y = y0; y < y1; y += 34) { g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); }
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  gr.addColorStop(0, 'rgba(255,170,80,0.20)'); gr.addColorStop(1, 'rgba(6,12,28,0.55)');
  g.fillStyle = gr; g.fillRect(x0, y0, x1 - x0, y1 - y0);
  g.restore();
}
function background(t, cam) {
  // langit malam
  let gr = g.createLinearGradient(0, 0, 0, 900);
  gr.addColorStop(0, '#0a1428'); gr.addColorStop(0.6, '#16283f'); gr.addColorStop(1, '#2b3d52');
  g.fillStyle = gr; g.fillRect(-200, -200, W + 400, 1150);
  for (let i = 0; i < 90; i++) {
    const x = rnd(i) * W, y = rnd(i + 99) * 620;
    g.fillStyle = `rgba(255,255,240,${0.25 + 0.55 * rnd(i + 7) * (0.7 + 0.3 * Math.sin(t * 2 + i))})`;
    g.fillRect(x, y, 3, 3);
  }
  ell(905, 150, 46, 46, '#f4ecd2'); ell(882, 138, 40, 40, 'rgba(10,20,40,0.85)');
  // atap jauh berlapis
  poly([[-50, 700], [180, 560], [420, 700]], '#1c2a3a');
  poly([[330, 720], [560, 590], [790, 720]], '#16222f');
  poly([[680, 710], [900, 575], [1130, 710]], '#1c2a3a');
  // tanah / paving perspektif
  gr = g.createLinearGradient(0, 760, 0, H);
  gr.addColorStop(0, '#33404f'); gr.addColorStop(0.45, '#4a4238'); gr.addColorStop(1, '#5d4c39');
  poly([[-200, H + 100], [430, 760], [700, 760], [1280, H + 100]], gr);
  // baris paving makin rapat ke horizon + kilau lampu
  for (let i = 0; i < 15; i++) {
    const p = i / 15, y = 780 + Math.pow(p, 1.7) * 1120;
    const lx = lerp(430, -160, Math.pow(p, 1.7)), rx = lerp(700, 1240, Math.pow(p, 1.7));
    g.strokeStyle = 'rgba(12,14,18,0.55)'; g.lineWidth = 2 + p * 5;
    g.beginPath(); g.moveTo(lx, y); g.lineTo(rx, y); g.stroke();
    for (let j = 0; j < 9; j++) {
      const q = (j + (i % 2) * 0.5) / 9, x = lerp(lx, rx, q);
      g.beginPath(); g.moveTo(x, y); g.lineTo(lerp(lx, rx, q) + (q - 0.5) * 130 * p, y + 40 + p * 90); g.stroke();
      if (rnd(i * 31 + j) > 0.55) { // kilau basah kena lampu
        g.fillStyle = `rgba(255,196,110,${0.05 + 0.10 * p})`;
        g.fillRect(x + 6, y + 5, 60 * p + 12, 7 + p * 12);
      }
    }
  }
  // dinding bata kiri + jendela berjeruji menyala
  brickWall([[-60, 430], [438, 688], [438, 1190], [-60, 1560]], '#6e3a2c', 'rgba(40,18,12,0.6)');
  poly([[-60, 430], [438, 688], [470, 650], [-20, 380]], '#3a2a24'); // genteng
  g.save(); g.transform(1, 0.16, 0, 1, 0, -18);
  rr(70, 700, 185, 250, 8, '#ffd98a', 10);
  g.fillStyle = 'rgba(255,240,190,0.85)'; g.fillRect(82, 712, 161, 226);
  for (let i = 0; i < 5; i++) line([[105 + i * 34, 706], [105 + i * 34, 944]], 9, '#2c2118');
  line([[74, 824], [252, 824]], 9, '#2c2118'); g.restore();
  // rumah plester kanan + pintu Bu Painem
  poly([[1140, 500], [700, 700], [700, 1170], [1140, 1440]], '#7d6a52');
  g.save(); poly([[1140, 500], [700, 700], [700, 1170], [1140, 1440]], '#7d6a52'); g.clip();
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(${60 + rnd(i) * 60 | 0},${48 + rnd(i + 3) * 44 | 0},30,0.16)`;
    g.fillRect(700 + rnd(i + 11) * 440, 500 + rnd(i + 23) * 940, 26, 10);
  }
  gr = g.createLinearGradient(700, 500, 1140, 1440);
  gr.addColorStop(0, 'rgba(255,180,90,0.16)'); gr.addColorStop(1, 'rgba(8,14,30,0.5)');
  g.fillStyle = gr; g.fillRect(700, 480, 460, 990); g.restore();
  poly([[1140, 500], [700, 700], [668, 656], [1100, 448]], '#42312a');
  // pintu Painem (menyala saat kata "menunggu")
  const doorGlow = pulse(t, 10.7, 13.2);
  g.save(); g.transform(1, -0.10, 0, 1, 0, 86);
  rr(838, 800, 178, 400, 10, doorGlow > 0.03 ? '#8a5a30' : '#5d4030', 11);
  for (let i = 0; i < 4; i++) line([[874 + i * 40, 812], [874 + i * 40, 1188]], 5, 'rgba(30,18,10,0.7)');
  ell(982, 1010, 13, 13, '#d9b45c', 5);
  if (doorGlow > 0.03) {
    g.fillStyle = `rgba(255,205,110,${0.55 * doorGlow})`;
    g.fillRect(838, 800, 10, 400); g.fillRect(838, 800, 178, 9);
  }
  g.restore();
  // sumur tua tengah-belakang
  const wx = 565, wy = 1065;
  ell(wx, wy + 118, 150, 34, 'rgba(0,0,0,0.45)');
  for (let r2 = 0; r2 < 4; r2++) {
    const y = wy + r2 * 30;
    rr(wx - 128 + r2 * 4, y, 256 - r2 * 8, 34, 14, ['#6b6259', '#5d554d', '#524a43', '#463f39'][r2], 5);
    for (let i = 0; i < 5; i++) line([[wx - 86 + i * 44 + (r2 % 2) * 20, y + 3], [wx - 86 + i * 44 + (r2 % 2) * 20, y + 31]], 4, 'rgba(20,16,12,0.6)');
  }
  ell(wx, wy + 4, 128, 30, '#3d3833', 6); ell(wx, wy + 2, 104, 22, '#0d1c26');
  g.fillStyle = 'rgba(170,220,255,0.35)'; g.beginPath(); g.ellipse(wx - 26, wy, 42, 7, -0.15, 0, 7); g.fill();
  line([[wx - 118, wy], [wx - 118, wy - 205]], 17, '#4a3626');
  line([[wx + 118, wy], [wx + 118, wy - 205]], 17, '#4a3626');
  line([[wx - 118, wy - 192], [wx + 118, wy - 192]], 13, '#5d4630');
  poly([[wx - 165, wy - 196], [wx, wy - 282], [wx + 165, wy - 196], [wx + 132, wy - 178], [wx, wy - 248], [wx - 132, wy - 178]], '#37424e');
  line([[wx, wy - 192], [wx, wy - 96]], 5, '#c9b18a');
  rr(wx - 30, wy - 96, 60, 48, 8, '#6e4f30', 6); // ember
  // tiang lampu + pool cahaya
  line([[196, 1330], [196, 560]], 15, '#232a33');
  g.beginPath(); g.arc(268, 560, 74, Math.PI, Math.PI * 1.62); g.strokeStyle = '#232a33'; g.lineWidth = 13; g.stroke();
  const flick = 0.92 + 0.08 * Math.sin(t * 23) * Math.sin(t * 7.3);
  let lg = g.createRadialGradient(330, 545, 8, 330, 545, 430);
  lg.addColorStop(0, `rgba(255,226,160,${0.85 * flick})`); lg.addColorStop(0.25, `rgba(255,190,100,${0.32 * flick})`);
  lg.addColorStop(1, 'rgba(255,180,90,0)');
  g.fillStyle = lg; g.fillRect(-120, 90, 900, 920);
  poly([[292,532],[368,532],[348,500],[312,500]],'#2c333d'); ell(330, 540, 30, 17, '#fff3cf');
  lg = g.createRadialGradient(360, 1450, 40, 360, 1450, 620);
  lg.addColorStop(0, `rgba(255,196,110,${0.30 * flick})`); lg.addColorStop(1, 'rgba(255,180,90,0)');
  g.fillStyle = lg; g.fillRect(-260, 830, 1240, 1240);
  // tanaman pot + daun foreground blur
  for (const [px, py, s] of [[96, 1420, 1], [985, 1360, 0.85]]) {
    poly([[px - 52 * s, py], [px + 52 * s, py], [px + 38 * s, py + 92 * s], [px - 38 * s, py + 92 * s]], '#7a4630');
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI / 2 + (i - 4) * 0.34 + Math.sin(t * 1.4 + i) * 0.03;
      line([[px, py], [px + Math.cos(a) * 130 * s, py + Math.sin(a) * 150 * s]], 13 * s, i % 2 ? '#2e5d3a' : '#3c7349');
    }
  }
}

// jejak kaki basah sebelas — muncul satu-satu saat kata dihitung/sebelas
function footprints(t) {
  const start = 0.7, glow = pulse(t, 2.1, 3.6) + pulse(t, 12.9, 15.2);
  for (let i = 0; i < 11; i++) {
    const a = ss((t - start - i * 0.13) / 0.3);
    if (a <= 0) continue;
    const p = i / 10, x = lerp(545, 880, p) + (i % 2 ? 30 : -30) * (0.4 + p);
    const y = lerp(1245, 1635, Math.pow(p, 1.3)), s = 0.7 + p * 1.25;
    g.save(); g.translate(x, y); g.rotate(0.35 + (i % 2 ? 0.14 : -0.14)); g.scale(s, s * 0.62);
    g.fillStyle = `rgba(150,205,240,${a * (0.20 + 0.30 * Math.min(1, glow))})`;
    g.beginPath(); g.ellipse(0, 0, 17, 34, 0, 0, 7); g.fill();
    for (let toe = 0; toe < 4; toe++) { g.beginPath(); g.ellipse(-13 + toe * 9, -40 - (toe === 1 ? 4 : 0), 5.5, 7.5, 0, 0, 7); g.fill(); }
    g.fillStyle = `rgba(255,240,200,${a * 0.35})`;
    g.beginPath(); g.ellipse(-5, -8, 6, 20, 0.2, 0, 7); g.fill();
    g.restore();
  }
}

// ---------- RIG KARAKTER HIDUP ----------
function arm(sx, sy, ang, bend, len, sleeve, skin, point) {
  const ex = sx + Math.sin(ang) * len * 0.52, ey = sy + Math.cos(ang) * len * 0.52;
  const a2 = ang + bend;
  const hx = ex + Math.sin(a2) * len * 0.48, hy = ey + Math.cos(a2) * len * 0.48;
  line([[sx, sy], [ex, ey]], len * 0.20, sleeve);
  line([[ex, ey], [hx, hy]], len * 0.15, skin);
  ell(hx, hy, len * 0.105, len * 0.115, skin, 6);
  if (point > 0.05) { // jari menunjuk memanjang saat kata penting
    const fx = hx + Math.sin(a2) * len * 0.30 * point, fy = hy + Math.cos(a2) * len * 0.30 * point;
    line([[hx, hy], [fx, fy]], len * 0.075, skin);
  }
  return [hx, hy];
}
function character(o) {
  const { x, y, h, flip = 1, skin, shirt, pants, kind } = o;
  const u = h / 100; // unit
  const breath = Math.sin(o.t * 1.9 + o.seed) * 0.9 * u;
  const bob = o.walk ? Math.abs(Math.sin(o.walkPhase)) * 2.2 * u : breath * 0.4;
  // bayangan panjang menjauhi lampu (kiri-atas)
  g.save(); g.translate(x, y); g.transform(1, 0, -0.55, 0.24, 0, 0);
  ell(26 * u, 0, 30 * u, 30 * u, 'rgba(5,8,16,0.42)'); g.restore();
  ell(x, y + 4, 30 * u, 8 * u, 'rgba(0,0,0,0.5)');
  const hipY = y - 38 * u - bob, shY = y - 66 * u - bob + breath * 0.3;
  // kaki dua segmen, menapak bergantian (tidak meluncur: fase dari langkah)
  for (const s of [-1, 1]) {
    const ph = o.walkPhase + (s > 0 ? 0 : Math.PI);
    const lift = o.walk ? Math.max(0, Math.sin(ph)) * 7 * u : 0;
    const fx = x + s * 11 * u + (o.walk ? Math.cos(ph) * 13 * u * flip : s * 2 * u);
    const fy = y - lift;
    const kx = (x + s * 10 * u + fx) / 2 + 4 * u * flip, ky = (hipY + fy) / 2;
    line([[x + s * 10 * u, hipY], [kx, ky]], 13.5 * u, pants);
    line([[kx, ky], [fx, fy - 3 * u]], 11 * u, pants);
    ell(fx + 5 * u * flip, fy - 2.5 * u, 11 * u, 5 * u, '#2b2119', 4);
  }
  // badan
  const lean = (o.lean || 0) * u;
  rr(x - 24 * u + lean * 0.4, shY - 4 * u, 48 * u, 34 * u, 13 * u, shirt, 7);
  if (kind === 'galih') for (let i = 0; i < 3; i++) ell(x + lean * 0.4, shY + (6 + i * 9) * u, 2.6 * u, 2.6 * u, '#241c14');
  if (kind === 'painem') { // selendang / kancing kebaya
    line([[x - 20 * u, shY + 2 * u], [x + 18 * u, shY + 26 * u]], 7 * u, '#8a4a5a');
    for (let i = 0; i < 3; i++) ell(x + 2 * u, shY + (8 + i * 8) * u, 2.2 * u, 2.2 * u, '#e8c87a');
  }
  // lengan belakang dulu
  arm(x - 22 * u * flip + lean * 0.4, shY + 4 * u, o.armB, o.bendB, 34 * u, shirt, skin, 0);
  // kepala: miring/mengangguk kontinu
  const hx = x + lean + (o.headDX || 0) * u, hy = shY - 27 * u + (o.nod || 0) * u;
  g.save(); g.translate(hx, hy); g.rotate((o.tilt || 0) + (o.shake || 0));
  ell(-26 * u, 2 * u, 7 * u, 9 * u, skin, 5); ell(26 * u, 2 * u, 7 * u, 9 * u, skin, 5);
  rr(-27 * u, -27 * u, 54 * u, 56 * u, 19 * u, skin, 7.5);
  // shading hangat sisi lampu
  g.save(); g.beginPath(); g.roundRect(-27 * u, -27 * u, 54 * u, 56 * u, 19 * u); g.clip();
  const hg = g.createLinearGradient(-27 * u, 0, 27 * u, 0);
  hg.addColorStop(0, 'rgba(255,190,110,0.34)'); hg.addColorStop(0.55, 'rgba(255,190,110,0)');
  hg.addColorStop(1, 'rgba(20,30,60,0.28)');
  g.fillStyle = hg; g.fillRect(-27 * u, -27 * u, 54 * u, 56 * u); g.restore();
  if (kind === 'galih') {
    // rambut hitam + headband putih oval & segitiga (identitas resmi)
    g.beginPath(); g.arc(0, -13 * u, 27.5 * u, Math.PI * 1.02, Math.PI * 1.98);
    g.lineTo(27 * u, -16 * u); g.lineTo(-27 * u, -16 * u); g.closePath();
    g.fillStyle = '#191410'; g.fill(); g.strokeStyle = INK; g.lineWidth = 6; g.stroke();
    rr(-28 * u, -21 * u, 56 * u, 11 * u, 5 * u, '#f6f1e4', 6);
    ell(0, -15.5 * u, 9 * u, 4.6 * u, '#ffffff', 4);
    poly([[-3.4 * u, -13.4 * u], [3.4 * u, -13.4 * u], [0, -18.4 * u]], '#3a3a3a');
  } else {
    // sanggul abu + rambut belah tengah
    ell(0, -31 * u, 13 * u, 11 * u, '#8d8578', 6);
    g.beginPath(); g.arc(0, -12 * u, 27.5 * u, Math.PI * 1.03, Math.PI * 1.97);
    g.lineTo(26 * u, -17 * u); g.quadraticCurveTo(0, -26 * u, -26 * u, -17 * u); g.closePath();
    g.fillStyle = '#6f675c'; g.fill(); g.strokeStyle = INK; g.lineWidth = 6; g.stroke();
    line([[0, -27 * u], [0, -19 * u]], 4, '#4c463e');
  }
  // wajah parametrik: alis, mata, lirikan, mulut — semua kontinu
  const gx = (o.gazeX || 0) * 4.5 * u, gy = (o.gazeY || 0) * 2.6 * u;
  for (const s of [-1, 1]) {
    const ex = s * 12.5 * u, ey = -1 * u;
    const open = Math.max(0.06, (o.eyeOpen ?? 1) * (1 - o.blink * 0.94));
    ell(ex + gx * 0.4, ey, 6.4 * u, 7.6 * u * open + 0.8 * u, '#ffffff', 4.5);
    if (open > 0.18) {
      ell(ex + gx, ey + gy, 3.6 * u, 4.6 * u * open, '#241812');
      ell(ex + gx - 1.3 * u, ey + gy - 1.8 * u, 1.25 * u, 1.25 * u, '#fff');
    } else line([[ex - 5.5 * u, ey + 1 * u], [ex + 5.5 * u, ey + 1 * u]], 4.5, INK);
    // alis: sudut & tinggi dari emosi
    const ba = (o.brow || 0) * 0.55 * s, by = ey - 11.5 * u - (o.browUp || 0) * 3 * u;
    line([[ex - 7.5 * u, by + ba * 2.7 * u], [ex + 7.5 * u, by - ba * 2.7 * u]], 5.2 * u, kind === 'painem' ? '#5c554b' : INK);
    ell(s * 19 * u, 11 * u, 6 * u, 3.6 * u, `rgba(232,130,110,${0.30 + 0.25 * (o.blush || 0)})`);
  }
  if (kind === 'painem') { // keriput halus
    line([[-16 * u, 15 * u], [-9 * u, 18 * u]], 2.6, 'rgba(90,60,40,0.55)');
    line([[16 * u, 15 * u], [9 * u, 18 * u]], 2.6, 'rgba(90,60,40,0.55)');
  }
  line([[1.5 * u, 4 * u], [-1 * u, 10 * u]], 3.6, 'rgba(90,55,35,0.8)'); // hidung
  // mulut: buka (dialog) + senyum/sedih kontinu
  const mo = clamp(o.mouthOpen || 0), sm = o.smile || 0;
  if (mo > 0.08) {
    ell(0, 17.5 * u, (4.6 + Math.abs(sm) * 2) * u, (1.6 + mo * 5.2) * u, '#6e3327', 4);
    ell(0, 19.6 * u, 3 * u, 1.7 * u * mo + 0.4, '#c96a5e');
  } else {
    g.beginPath();
    g.moveTo(-8 * u, 16.5 * u);
    g.quadraticCurveTo(0, (16.5 + sm * 9) * u, 8 * u, 16.5 * u);
    g.strokeStyle = INK; g.lineWidth = 4.6; g.lineCap = 'round'; g.stroke();
  }
  // air mata: genang -> jatuh (kata "menangis"/"selamat")
  if (o.tear > 0.02) {
    for (const s of [-1, 1]) {
      g.fillStyle = `rgba(150,210,250,${0.75 * o.tear})`;
      g.beginPath(); g.ellipse(s * 12.5 * u + gx * 0.4, 6.5 * u, 5.6 * u, 2.2 * u, 0, 0, 7); g.fill();
    }
    if (o.tearFall > 0) {
      const fy = lerp(8, 30, o.tearFall) * u;
      ell(-12.5 * u, fy, 2.6 * u, 4.2 * u, `rgba(160,218,255,${0.95 - o.tearFall * 0.5})`);
    }
  }
  g.restore();
  // lengan depan (menunjuk/menggenggam)
  arm(x + 22 * u * flip + lean * 0.4, shY + 4 * u, o.armF, o.bendF, 34 * u, shirt, skin, o.point || 0);
}

// ---------- POSE per kata penting ----------
// Dialog 19,5 dtk. Kata penting -> aksi tepat saat kata diucapkan.
function poseGalih(t) {
  const talk = pulse(t, 0.1, 3.1) + pulse(t, 6.9, 8.9) + pulse(t, 16.9, 18.6);
  return {
    t, seed: 0.4, kind: 'galih', skin: '#c98a5a', shirt: '#f2ead8', pants: '#2c3a5e',
    blink: blink(t, 0.3),
    brow: tr(t, [[0, 0.2], [0.7, 0.85], [3.2, 0.5], [6.9, 0.75], [9.2, 0.45], [13, 0.7], [16.8, 0.25], [19.5, 0.1]]),
    browUp: tr(t, [[0, 0], [2.2, 1], [3.4, 0.2], [7.8, 0.8], [9.4, 0]]),
    eyeOpen: tr(t, [[0, 1], [2.2, 1.15], [3.4, 0.95], [16.8, 0.9], [18.8, 0.82]]),
    gazeX: tr(t, [[0, 0.7], [0.7, 0.2], [2.2, 0.55], [3.6, 0.85], [6.9, 0.8], [7.8, -0.9], [9.0, 0.85], [12.8, 0.8], [16.9, 0.35], [18.6, 0.8]]),
    gazeY: tr(t, [[0, 0.5], [0.7, 0.9], [3.4, 0], [7.8, -0.3], [9.4, 0.2]]),
    mouthOpen: talk > 0.05 ? (0.35 + 0.55 * Math.abs(Math.sin(t * 11))) * Math.min(1, talk) : 0,
    smile: tr(t, [[0, -0.25], [3.4, -0.1], [9.2, -0.3], [15.6, 0.35], [18.8, 0.55]]),
    tilt: tr(t, [[0, 0.05], [0.7, 0.14], [3.4, 0.02], [6.9, -0.08], [9.2, 0.10], [16.9, 0.16], [18.8, 0.08]]),
    nod: pulse(t, 17.6, 18.4) * 2.2,
    lean: tr(t, [[0, 1.5], [0.7, 3.2], [3.4, 0.5], [7.8, -1.5], [9.4, 1]]),
    armF: tr(t, [[0, 0.35], [0.7, 0.95], [2.2, 1.25], [3.4, 0.3], [6.9, 0.5], [7.8, 1.95], [9.0, 0.35], [16.9, 0.55], [18.8, 0.3]]),
    bendF: tr(t, [[0, -0.25], [0.7, -0.9], [2.2, -0.35], [3.4, -0.2], [7.8, -0.12], [9.0, -0.25]]),
    point: pulse(t, 0.65, 3.0) + pulse(t, 7.75, 8.9),
    armB: tr(t, [[0, -0.3], [2.2, -0.75], [3.4, -0.28], [16.9, -0.5]]),
    bendB: -0.35, walk: 0, walkPhase: 0, tear: pulse(t, 16.6, 19.5) * 0.55, tearFall: 0, blush: 0.3,
  };
}
function posePainem(t) {
  const talk = pulse(t, 3.5, 6.6) + pulse(t, 9.3, 12.6) + pulse(t, 12.9, 16.5);
  const walkT = clamp((t - 14.55) / 1.5); // kata "pulang": berbalik melangkah
  return {
    t, seed: 2.1, kind: 'painem', skin: '#d29a68', shirt: '#7a4a63', pants: '#4a3a52',
    blink: blink(t, 1.7),
    brow: tr(t, [[0, 0.45], [3.5, 0.9], [6.8, 0.55], [9.3, 0.85], [12.8, 0.7], [15.6, 0.25], [19.5, 0.15]]),
    browUp: tr(t, [[3.5, 0.4], [6.8, 0], [15.6, 0.5]]),
    eyeOpen: tr(t, [[0, 0.92], [9.3, 0.85], [12.8, 0.8], [15.6, 0.95], [18.8, 0.88]]),
    gazeX: tr(t, [[0, -0.8], [3.5, -0.85], [6.8, -0.4], [9.3, 0.75], [10.8, 0.9], [12.8, -0.55], [14.6, 0.6], [16.8, -0.8], [19.5, -0.7]]),
    gazeY: tr(t, [[0, 0.3], [3.5, 0], [9.3, -0.2], [12.8, 0.55], [15.6, 0.1]]),
    mouthOpen: talk > 0.05 ? (0.30 + 0.5 * Math.abs(Math.sin(t * 10 + 1))) * Math.min(1, talk) : 0,
    smile: tr(t, [[0, -0.35], [6.8, -0.25], [12.8, -0.45], [15.6, 0.75], [19.5, 0.8]]),
    tilt: tr(t, [[0, -0.06], [3.5, -0.13], [6.8, -0.04], [9.3, 0.09], [12.8, -0.10], [15.6, 0.07]]),
    shake: pulse(t, 5.15, 6.3) * Math.sin(t * 13) * 0.045, // "keras-keras": geleng
    nod: pulse(t, 11.7, 12.5) * 2,
    lean: tr(t, [[0, -1], [3.5, -2.6], [6.8, -0.5], [14.6, 2.2], [16.6, 0.5]]),
    // "dihitung": jari ke bibir; "pintu": menunjuk pintu; "pulang": lengan ayun jalan
    armF: tr(t, [[0, -0.35], [3.5, -0.5], [4.2, -0.55], [6.4, -0.4], [9.3, -0.5], [11.8, 1.75], [12.8, -0.45], [14.6, 0.55], [16.6, -0.3]]),
    bendF: tr(t, [[0, -0.3], [4.2, -0.35], [6.4, -0.3], [11.8, -0.1], [12.8, -0.35]]),
    point: pulse(t, 11.75, 12.7),
    armB: tr(t, [[0, 0.3], [3.5, 0.5], [4.2, 2.5], [6.4, 0.35], [9.3, 0.55], [14.6, -0.55], [16.6, 0.3]]),
    bendB: tr(t, [[0, -0.4], [4.2, -1.15], [6.4, -0.4], [19.5, -0.4]]),
    walk: (t > 14.55 && t < 16.1) ? 1 : 0,
    walkPhase: walkT * Math.PI * 4,
    walkDX: ss(walkT) * 95,
    tear: tr(t, [[0, 0], [9.3, 0.35], [12.8, 0.75], [15.6, 1], [19.5, 0.8]]),
    tearFall: clamp((t - 15.65) / 0.9), blush: 0.55,
  };
}

// subtitle frasa + kata aktif menyala (kata penting lebih besar)
const LINES = [
  { who: 'Galih', t0: 0.1, t1: 3.2, words: [['Bu,', 0.1], ['langkahnya', 0.65, 1], ['berhenti', 1.45], ['di', 1.95], ['sebelas.', 2.2, 1]] },
  { who: 'Bu Painem', t0: 3.5, t1: 6.7, words: [['Jangan', 3.5], ['dihitung', 4.2, 1], ['keras-keras,', 5.2, 1], ['Kang.', 6.1]] },
  { who: 'Galih', t0: 6.9, t1: 9.0, words: [['Itu', 6.9], ['dari', 7.3], ['sumur,', 7.8, 1], ['ya,', 8.35], ['Bu?', 8.65]] },
  { who: 'Bu Painem', t0: 9.3, t1: 12.7, words: [['Dulu', 9.3], ['Ibu', 9.85, 1], ['menunggu', 10.75, 1], ['di', 11.45], ['pintu', 11.8, 1], ['itu.', 12.3]] },
  { who: 'Bu Painem', t0: 12.9, t1: 16.6, words: [['Kalau', 12.9], ['sebelas,', 13.45, 1], ['saya', 14.15], ['pulang', 14.6, 1], ['selamat.', 15.6, 1]] },
  { who: 'Galih', t0: 16.9, t1: 18.8, words: [['Iya,', 16.9], ['Bu...', 17.4], ['saya', 17.95], ['dengar.', 18.3, 1]] },
];
function subtitle(t) {
  const L = LINES.find(l => t >= l.t0 && t <= l.t1 + 0.35);
  if (!L) return;
  const a = ss((t - L.t0) / 0.18) * (1 - ss((t - L.t1 - 0.1) / 0.25));
  g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '700 34px system-ui, sans-serif'; g.fillStyle = 'rgba(255,214,150,0.95)';
  g.fillText(L.who, W / 2, 1652);
  // ukur lebar frasa, kata aktif kuning & membesar
  const sizes = L.words.map(([w, wt, key]) => {
    const act = t >= wt && t < wt + 0.55;
    return { w, key, act, fs: key && act ? 56 : 45 };
  });
  let total = 0;
  for (const s of sizes) { g.font = `800 ${s.fs}px system-ui, sans-serif`; s.wd = g.measureText(s.w).width + 18; total += s.wd; }
  let x = W / 2 - total / 2;
  for (const s of sizes) {
    g.font = `800 ${s.fs}px system-ui, sans-serif`;
    g.lineWidth = 10; g.strokeStyle = 'rgba(8,8,14,0.88)'; g.lineJoin = 'round';
    const cx = x + s.wd / 2;
    g.strokeText(s.w, cx, 1728);
    g.fillStyle = s.act ? '#ffd84d' : '#ffffff';
    g.fillText(s.w, cx, 1728);
    x += s.wd;
  }
  g.restore();
}

function renderFrame(f) {
  const t = f / FPS, t0 = performance.now();
  // kamera: push pelan, pan ke sumur saat kata "sumur", close-up dialog
  const camS = tr(t, [[0, 0.99], [3.4, 1.03], [6.8, 1.09], [9.2, 1.04], [12.8, 1.10], [16.6, 1.03], [19.5, 1.07]]);
  const camX = tr(t, [[0, 0], [6.9, -26], [7.8, 62], [9.2, -18], [12.8, -34], [16.9, 0]]);
  const camY = tr(t, [[0, 0], [6.8, 46], [12.8, 70], [19.5, 40]]);
  const driftX = Math.sin(t * 0.55) * 7, driftY = Math.cos(t * 0.42) * 5;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#0a1428'; g.fillRect(0, 0, W, H);
  g.translate(W / 2 + camX + driftX, H / 2 + camY + driftY);
  g.scale(camS, camS); g.translate(-W / 2, -H / 2);
  background(t);
  footprints(t);
  const pp = posePainem(t);
  character({ ...poseGalih(t), x: 300, y: 1608, h: 596, flip: 1 });
  character({ ...pp, x: 782 + (pp.walkDX || 0), y: 1592, h: 556, flip: -1 });
  // daun foreground gelap tepi frame (kedalaman)
  g.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < 7; i++) {
    const sway = Math.sin(t * 1.2 + i * 1.7) * 9;
    ell(-38 + sway, 240 + i * 235, 88, 128, 'rgba(10,26,22,0.55)');
    ell(W + 42 - sway, 150 + i * 255, 92, 132, 'rgba(10,26,22,0.5)');
  }
  // grading + vignette + grain ber-seed frame
  const vg = g.createRadialGradient(W / 2, H * 0.46, 420, W / 2, H * 0.5, 1180);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(4,8,20,0.52)');
  g.fillStyle = vg; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(30,60,90,0.10)'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(255,255,255,${rnd(f * 613 + i) * 0.05})`;
    g.fillRect(rnd(f * 389 + i + 5) * W, rnd(f * 271 + i + 9) * H, 2, 2);
  }
  subtitle(t);
  return { ms: performance.now() - t0, t, shot: 1 };
}
window.renderFrame = renderFrame;
renderFrame(0);
window.ready = true;
