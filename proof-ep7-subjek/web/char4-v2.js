// char4.js — gaya karakter V3 (kepala ±42%, kulit cokelat hangat, mata besar
// ber-highlight, pipi merona, garis tebal, shading lembut, blink/gaze).
// Diperluas untuk tes warga kampung: 12 tokoh ansambel + warga pendukung
// sesuai denah Desa Kemang. Ruang desain 600x1000, sepatu y≈970.
const INK = '#14110d';
const OUT = 24;

// Kanvas karakter dengan padding aman: ruang desain tokoh tetap 600x1000
// (cx=300, sepatu y~970), tetapi gambar digeser ke dalam kanvas
// 1000x1240 agar sanggul/caping/tangan terentang/prop terluar tidak
// pernah menyentuh tepi dan terpotong saat animasi. Pemakai WAJIB membuat
// kanvas CHAR4_CANVAS.width x height dan mengompensasi ukuran kartu:
// plane lebar = h * width/designHeight, tinggi = h * height/designHeight,
// geometry digeser y sebesar h*((height/2 - padBottom)/designHeight)
// agar garis tanah desain (y=1000) tetap di origin mesh (placeChar
// menaruh origin 0.03h di bawah tanah, sepatu y~970 menapak) dan
// skala tokoh sama. Rumus lama h*(0.5-padBottom/designHeight) salah:
// menggeser kartu turun 0.15h, kaki tenggelam/hilang di bawah tanah.
export const CHAR4_CANVAS = {
  designWidth: 600, designHeight: 1000,
  padLeft: 200, padRight: 200, padTop: 160, padBottom: 80,
  width: 1000, height: 1240,
};
const line = (g, pts, w, col = INK) => {
  g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
};
const ell = (g, x, y, rx, ry, fill, ow = 0) => {
  g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (ow) { g.strokeStyle = INK; g.lineWidth = ow; g.stroke(); }
};
const rrect = (g, x, y, w, h, r, fill, ow = 0) => {
  g.beginPath(); g.roundRect(x, y, w, h, r);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (ow) { g.strokeStyle = INK; g.lineWidth = ow; g.lineJoin = 'round'; g.stroke(); }
};

function face4(g, expr, cx, cy, o = {}) {
  const ex = 78 * (1 - Math.abs(o.turn || 0) * 0.30), ey = cy - 4;
  const gx = Math.max(-1, Math.min(1, (o.gazeX ?? (o.headDX || 0) / 34))) * 24;
  const gy = Math.max(-1, Math.min(1, o.gazeY || 0)) * 11;
  const blink = Math.max(0, Math.min(1, o.blink || 0));
  const dot = (x) => {
    if (blink > 0.55) {
      g.beginPath(); g.arc(x, ey - 8, 27, Math.PI * 0.14, Math.PI * 0.86);
      g.strokeStyle = INK; g.lineWidth = 13; g.lineCap = 'round'; g.stroke();
      return;
    }
    const open = 1 - blink * 0.72;
    ell(g, x + gx, ey + gy, 27, Math.max(9, 38 * open), '#241a12', 6);
    if (blink < 0.35) {
      ell(g, x + gx - 9, ey + gy - 14 * open, 7, 7, '#ffffff');
      ell(g, x + gx + 10, ey + gy + 15 * open, 4, 4, 'rgba(255,255,255,.85)');
    }
  };
  const brow = (x, a, dy = 0) =>
    line(g, [[x - 38, ey - 64 + dy + a * 20], [x + 38, ey - 64 + dy - a * 20]], 16);
  const my = cy + 88;
  const mouthArc = (r, flip = 1, dy = 0) => {
    g.beginPath();
    if (flip > 0) g.arc(cx, my - r * 0.55 + dy, r, 0.18 * Math.PI, 0.82 * Math.PI);
    else g.arc(cx, my + r * 0.75 + dy, r, 1.18 * Math.PI, 1.82 * Math.PI);
    g.strokeStyle = INK; g.lineWidth = 13; g.lineCap = 'round'; g.stroke();
  };
  // Air mata 'sad' halus (revisi prioritas 17 Des): garis tipis-pendek +
  // tetesan kecil transparan, bukan ikon dua garis besar. o.tear 0..1
  // mengendalikan ukuran/opacity (0 = tanpa air mata, 1 = paling jelas,
  // tetap lebih kecil dari versi lama); default 0.45.
  const tears = () => {
    const tear = Math.max(0, Math.min(1, o.tear ?? 0.22));
    const s = 0.35 + 0.65 * tear;            // skala ukuran
    const alpha = (0.35 + 0.5 * tear).toFixed(2);
    for (const sx of [-1, 1]) {
      if (tear > 0) {
        const y0 = ey + 36, y1 = ey + 36 + 30 * s;
        line(g, [[cx + sx * ex + gx * 0.5, y0], [cx + sx * (ex + 4 * s), y1]],
             4.5 * s, `rgba(74,168,221,${alpha})`);
        ell(g, cx + sx * (ex + 5 * s), y1 + 8 * s, 5.5 * s, 8 * s,
            `rgba(121,196,236,${alpha})`);
      }
      dot(cx + sx * ex);
    }
  };
  switch (expr) {
    case 'smile':
      dot(cx - ex); dot(cx + ex); brow(cx - ex, 0.25, -7); brow(cx + ex, -0.25, -7);
      break;
    case 'happy':
      for (const sx of [-1, 1]) {
        g.beginPath(); g.arc(cx + sx * ex, ey + 13, 28, Math.PI * 1.12, Math.PI * 1.88);
        g.strokeStyle = INK; g.lineWidth = 15; g.lineCap = 'round'; g.stroke();
      }
      brow(cx - ex, 0.3, -10); brow(cx + ex, -0.3, -10);
      break;
    case 'sad':
      tears(); brow(cx - ex, 1, 5); brow(cx + ex, -1, 5); break;
    case 'worried':
      dot(cx - ex); dot(cx + ex); brow(cx - ex, 0.95); brow(cx + ex, -0.95);
      break;
    case 'surprised':
      dot(cx - ex); dot(cx + ex); brow(cx - ex, 0.35, -22); brow(cx + ex, -0.35, -22);
      break;
    case 'annoyed':
      line(g, [[cx - ex - 25, ey - 5], [cx - ex + 25, ey - 5]], 13);
      line(g, [[cx + ex - 25, ey - 5], [cx + ex + 25, ey - 5]], 13);
      ell(g, cx - ex + gx, ey + 17 + gy, 17, 22 * (1 - blink * 0.6), '#241a12');
      ell(g, cx + ex + gx, ey + 17 + gy, 17, 22 * (1 - blink * 0.6), '#241a12');
      brow(cx - ex, -1.1, 10); brow(cx + ex, 1.1, 10); break;
    case 'laugh':
      for (const sx of [-1, 1]) {
        g.beginPath(); g.arc(cx + sx * ex, ey + 16, 30, Math.PI * 1.1, Math.PI * 1.9);
        g.strokeStyle = INK; g.lineWidth = 15; g.lineCap = 'round'; g.stroke();
      }
      brow(cx - ex, 0.35, -12); brow(cx + ex, -0.35, -12);
      break;
    default:
      dot(cx - ex); dot(cx + ex); brow(cx - ex, 0.15); brow(cx + ex, -0.15);
  }
  // Mulut: bila o.mouth diberikan (0..1), mulut dikendalikan lip-sync dialog
  // saja — 0 = tertutup rapat (narasi / tokoh lain bicara), >0 membuka oval
  // mengikuti vokal o.mouthShape ('a' lebar-terbuka, 'o'/'u' bulat kecil,
  // 'i'/'e' lebar pipih). Tanpa o.mouth, mulut ekspresi lama (still/proof).
  const mdy = o.mouthDy || 0;
  if (o.mouth !== undefined && o.mouth !== null) {
    const open = Math.max(0, Math.min(1, o.mouth));
    if (open < 0.14) { // tertutup: garis/arc kecil sesuai ekspresi
      if (expr === 'smile' || expr === 'happy' || expr === 'laugh') mouthArc(30, 1, mdy);
      else if (expr === 'sad' || expr === 'annoyed') mouthArc(26, -1, 6 + mdy);
      else line(g, [[cx - 24, my + 4 + mdy], [cx + 24, my + 4 + mdy]], 12);
    } else {
      const shape = o.mouthShape || 'a';
      const rx = shape === 'o' ? 20 : shape === 'u' ? 18 : shape === 'i' ? 37 : shape === 'e' ? 33 : 30;
      const ry = (shape === 'i' || shape === 'e' ? 6 + open * 12 : 8 + open * 25);
      ell(g, cx, my + 8 + mdy, rx, ry, '#7a1f1f', 9);
      if (open > 0.55 && shape !== 'i' && shape !== 'e')
        ell(g, cx, my + 8 + mdy + ry * 0.45, rx * 0.55, ry * 0.34, '#e26a6a');
    }
  } else if (expr === 'smile') mouthArc(34);
  else if (expr === 'happy') { ell(g, cx, my + 5, 25, 18, '#7a1f1f', 9); ell(g, cx, my + 14, 14, 7, '#e26a6a'); }
  else if (expr === 'sad') mouthArc(29, -1, 7);
  else if (expr === 'worried') line(g, [[cx - 25, my + 8], [cx + 25, my + 8]], 12);
  else if (expr === 'surprised') ell(g, cx, my + 8, 18, 24, '#7a1f1f', 9);
  else if (expr === 'annoyed') mouthArc(27, -1, 5);
  else if (expr === 'laugh') {
    ell(g, cx, my + 10, 36, 26, '#7a1f1f', 9);
    ell(g, cx, my + 24, 20, 10, '#e26a6a');
    rrect(g, cx - 30, my - 12, 60, 16, 6, '#ffffff');
  } else line(g, [[cx - 24, my], [cx + 24, my]], 12);
  ell(g, cx - 128, cy + 64, 30, 17, 'rgba(232,110,95,.55)');
  ell(g, cx + 128, cy + 64, 30, 17, 'rgba(232,110,95,.55)');
}

const OUTFITS = {
  galih:  { shirt: '#ffffff', pants: '#1d2a52', skin: '#c98a5e', hair: '#1d2a30' },
  sari:   { shirt: '#e76f51', pants: '#6a3a5a', apron: '#2a7d8f', hijab: '#f2c21b', skin: '#c98a5e' },
  hendra: { shirt: '#f2c21b', pants: '#3a3a44', skin: '#bd7f52', hair: '#1d2a30', moustache: '#2c2620' },
  darma:  { shirt: '#2e7d6b', pants: '#5a4632', skin: '#a96f42', hair: '#241d18', band: '#7a4a2a', beard: '#4a3a2c' },
  lastri: { shirt: '#7b3f8c', pants: '#4a2c5a', skin: '#d9a878', hair: '#b8b4ac', skirt: '#5a3468', sanggul: true },
  wiryo:  { shirt: '#f4ecd8', pants: '#3f6b4f', skin: '#c08254', peci: '#ffffff', sarung: '#3f6b4f', beard: '#cfc9bd' },
  tini:   { shirt: '#5b8fd6', pants: '#2c3e63', skin: '#d69e6e', hair: '#241a14', cepol: true },
  dedi:   { shirt: '#37474f', pants: '#33506e', skin: '#b57a4c', hair: '#1c1712', capBack: '#c63a2e' },
  rani:   { shirt: '#3f6fb5', pants: '#26262e', skin: '#e0aa76', hair: '#201612', longHair: true },
  karto:  { shirt: '#8a6a42', pants: '#4f4234', skin: '#a96f42', caping: '#d9b96a', rolled: true },
  painem: { shirt: '#8c3a4a', pants: '#5a2c38', hijab: '#8a5a3b', skin: '#c98a5e' },
  dimas:  { shirt: '#d63a2e', pants: '#2e5aa8', skin: '#cd8f5c', hair: '#1c1410', child: true, shorts: true },
  murid1: { shirt: '#f6f2e8', pants: '#c62828', skin: '#cd8f5c', hair: '#1c1410', child: true, shorts: true, tie: true, straps: '#2e5aa8' },
  sastro: { shirt: '#dfe8e4', pants: '#33504a', skin: '#b9c4c2', peci: '#eef2f0', sarung: '#33504a', beard: '#e8ecea' },
  sastroMuda: { shirt: '#f0d9ae', pants: '#5a4632', skin: '#c98a5e', hair: '#1c1410', sarung: '#7a4a2a', moustache: '#2c2620' },
  murid2: { shirt: '#f6f2e8', pants: '#c62828', skirt: '#c62828', plainSkirt: true, skin: '#d69e6e', hair: '#241a14', child: true, longHair: true, tie: true, straps: '#7a3b8c' },
};

export function drawChar4(g, o = {}) {
  g.save();
  g.translate(CHAR4_CANVAS.padLeft, CHAR4_CANVAS.padTop);
  const who = o.who || 'galih';
  const cx = 300;
  // Pose duduk (o.pose='sit'): badan turun 110 satuan desain, lutut
  // menekuk terbuka, telapak tetap menapak garis tanah — duduk di bangku
  // 0,42 m tanpa kaki menembus dudukan/lantai. Desain v3 tidak berubah.
  // o.sitK 0..1 = transisi duduk<->berdiri kontinu (bangun dari bangku);
  // sitK>=1 identik pose duduk lama, sitK<=0 tanpa walk identik berdiri lama.
  const sitK = o.sitK !== undefined ? Math.max(0, Math.min(1.35, o.sitK))
    : (o.pose === 'sit' ? 1 : 0);
  const sit = sitK >= 1;
  // Langkah kaki berartikulasi (perbaikan bos, episode 2): o.walk =
  // {phase 0..1 satu siklus 2 langkah, amp 0..1, lateral -1..1 komponen
  // gerak menyamping di layar}. Paha+betis IK dua tulang, telapak menapak
  // rata selama stance (dy=0 persis, tidak melayang), terangkat + lutut
  // menekuk selama swing, pitch telapak heel-strike -> rata -> toe-off.
  const walk = (o.walk && o.walk.amp > 0.01 && sitK < 1) ? o.walk : null;
  const bob = (o.bob || 0) + sitK * 110;
  const outfit = OUTFITS[who];
  const SKIN = outfit.skin;
  const child = !!outfit.child;

  const spread = o.legSpread ?? (child ? 58 : 70);
  // Kurva satu kaki dalam siklus: stance 62% telapak menapak (dy=0) bergerak
  // mundur relatif badan dengan kecepatan nyaris konstan (anti-meluncur),
  // swing 38% telapak maju terangkat sin + lutut menekuk. p=0 heel-strike.
  const gaitFoot = (p) => {
    p = ((p % 1) + 1) % 1;
    if (p < 0.62) {
      const u = p / 0.62;
      return { dx: 1 - 2 * u, lift: 0, pitch: u < 0.18 ? -0.38 * (1 - u / 0.18)
        : u > 0.8 ? 0.42 * ((u - 0.8) / 0.2) : 0, knee: 0.12 + 0.2 * Math.sin(Math.PI * u) };
    }
    const u = (p - 0.62) / 0.38;
    return { dx: -1 + 2 * (u * u * (3 - 2 * u)), lift: Math.sin(Math.PI * u),
      pitch: 0.42 - 0.8 * u, knee: Math.sin(Math.PI * Math.min(1, u * 1.15)) };
  };
  const leg = (side, v) => {
    const hipX = cx + side * 58, hipY = 742 + bob;
    if (walk || (sitK > 0 && sitK < 1)) {
      // --- kaki berartikulasi: IK dua tulang paha/betis + telapak pitch ---
      const amp = walk ? Math.min(1, walk.amp) : 0;
      const lat = walk ? Math.max(-1, Math.min(1, walk.lateral || 0)) : 0;
      const gf = gaitFoot((walk ? walk.phase : 0) + (side > 0 ? 0.5 : 0));
      // target telapak berdiri/jalan: ayunan menyamping diskala lateral
      // (jalan ke arah kamera = kaki terutama terangkat/menekuk, bukan
      // melangkah menyamping); kaki sedikit merapat saat swing.
      const strideU = (child ? 40 : 52) * amp;
      let fx = cx + side * spread + lat * strideU * gf.dx
        - side * 10 * amp * gf.lift;
      let fy = 962 - (child ? 34 : 46) * amp * gf.lift;
      let pitch = gf.pitch * amp * (0.35 + 0.65 * Math.abs(lat));
      // lutut: pole keluar-bawah; tekukan swing mendorong lutut keluar+naik
      let poleX = side * (0.5 + 0.5 * amp * gf.knee);
      let poleY = 0.5 - 0.55 * amp * gf.knee;
      if (sitK > 0) { // campur ke pose duduk (bangun/duduk transisi)
        const sfx = cx + side * 94, sfy = 962;
        fx = fx + (sfx - fx) * sitK; fy = fy + (sfy - fy) * sitK;
        pitch *= (1 - sitK);
        poleX = poleX + (side * 1.6 - poleX) * sitK;
        poleY = poleY + (-0.15 - poleY) * sitK;
      }
      const ankleX = fx, ankleY = fy - 16;
      const L1 = 116, L2 = 116;
      let dx = ankleX - hipX, dy = ankleY - hipY;
      let d = Math.hypot(dx, dy);
      const maxD = (L1 + L2) * 0.995;
      if (d > maxD) { dx *= maxD / d; dy *= maxD / d; d = maxD; }
      const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d);
      // offset lutut dibatasi (squash kartun): IK mentah membuat lutut
      // mengangkang seperti jongkok di kartu frontal; stance nyaris lurus,
      // swing menekuk terbaca tanpa frog-leg.
      const hCap = 13 + 36 * amp * gf.knee + 46 * sitK;
      const h = Math.min(Math.sqrt(Math.max(0, L1 * L1 - a * a)), hCap);
      const ux = dx / d, uy = dy / d;
      let px = -uy, py = ux; // tegak lurus arah hip->ankle
      if (px * poleX + py * poleY < 0) { px = -px; py = -py; }
      const kx = hipX + ux * a + px * h, ky = hipY + uy * a + py * h;
      const thighCol = outfit.skirt || outfit.sarung || outfit.pants;
      const shinCol = (outfit.shorts || outfit.rolled) ? SKIN : thighCol;
      // kaki jauh (swing/ belakang) sedikit lebih gelap: kedalaman langkah
      const far = gf.lift > 0.02 || gf.dx < -0.2;
      g.save();
      if (far && amp > 0) g.globalAlpha = 0.88;
      line(g, [[hipX, hipY], [kx, ky]], 80, INK);
      line(g, [[hipX, hipY], [kx, ky]], 56, thighCol);
      if (outfit.shorts) { // celana pendek hanya di paha atas
        const mx = hipX + (kx - hipX) * 0.45, my = hipY + (ky - hipY) * 0.45;
        line(g, [[hipX, hipY], [mx, my]], 84, INK);
        line(g, [[hipX, hipY], [mx, my]], 60, outfit.pants);
        line(g, [[mx, my], [kx, ky]], 58, INK);
        line(g, [[mx, my], [kx, ky]], 40, SKIN);
      }
      line(g, [[kx, ky], [ankleX, ankleY]], 58, INK);
      line(g, [[kx, ky], [ankleX, ankleY]], 40, shinCol);
      // telapak/sepatu berputar pitch di sekitar ankle: heel-strike ujung
      // naik, stance rata menapak, toe-off tumit naik. Ujung sepatu ke
      // arah gerak menyamping (atau keluar bila jalan ke kamera).
      const toeDir = Math.abs(lat) > 0.25 ? Math.sign(lat) : side;
      g.save();
      g.translate(ankleX, ankleY + 4); g.rotate(pitch * toeDir);
      ell(g, toeDir * 16, 12, 44, 18, outfit.sarung ? '#5a3a24' : '#26221e', 9);
      line(g, [[-toeDir * 26, 24], [toeDir * 52, 24]], 9, 'rgba(255,255,255,.28)');
      g.restore();
      g.restore();
      return { x: fx, y: fy + 8 };
    }
    const fx = cx + side * (sit ? 94 : spread) + (v ? v[0] : 0);
    const fy = Math.min(966, 962 + (v ? v[1] : 0));
    if (sit) {
      // paha miring ke lutut terbuka, betis tegak ke telapak menapak
      const kx = cx + side * 104, ky = 848 + (child ? -14 : 0);
      const thighCol = outfit.skirt || outfit.sarung || outfit.pants;
      line(g, [[hipX, hipY], [kx, ky]], 80, INK);
      line(g, [[hipX, hipY], [kx, ky]], 56, thighCol);
      const shinCol = (outfit.shorts || outfit.rolled) ? SKIN : thighCol;
      line(g, [[kx, ky], [fx, fy - 18]], 58, INK);
      line(g, [[kx, ky], [fx, fy - 18]], 40, shinCol);
    } else if (outfit.shorts) {
      line(g, [[hipX, hipY], [cx + side * 62, 838 + bob]], 84, INK);
      line(g, [[hipX, hipY], [cx + side * 62, 838 + bob]], 60, outfit.pants);
      line(g, [[cx + side * 62, 830 + bob], [fx, fy - 18]], 56, INK);
      line(g, [[cx + side * 62, 830 + bob], [fx, fy - 18]], 38, SKIN);
      if (side > 0) ell(g, cx + 64, 862 + bob, 20, 14, '#e8d9b0', 6);
    } else if (outfit.rolled) {
      line(g, [[hipX, hipY], [cx + side * 64, 852 + bob]], 80, INK);
      line(g, [[hipX, hipY], [cx + side * 64, 852 + bob]], 56, outfit.pants);
      line(g, [[cx + side * 64, 846 + bob], [fx, fy - 18]], 58, INK);
      line(g, [[cx + side * 64, 846 + bob], [fx, fy - 18]], 40, SKIN);
    } else {
      line(g, [[hipX, hipY], [fx, fy - 18]], 78, INK);
      line(g, [[hipX, hipY], [fx, fy - 18]], 54, outfit.pants);
    }
    ell(g, fx + side * 13, fy, 43, 19, outfit.sarung ? '#5a3a24' : '#26221e', 9);
    return { x: fx, y: fy + 8 };
  };
  const footL = leg(-1, o.stepL), footR = leg(1, o.stepR);

  const lean = o.lean || 0;
  const hipY = 720 + bob;
  g.save();
  g.translate(cx, hipY); g.rotate(lean); g.translate(-cx, -hipY);

  g.fillStyle = SKIN;
  g.beginPath(); g.roundRect(cx - 42, 408 + bob, 84, 72, 24); g.fill();
  g.strokeStyle = INK; g.lineWidth = 14; g.stroke();

  const bodyTop = (child ? 486 : 452) + bob, bodyBot = 778 + bob;
  const BH = child ? 118 : 132;
  const bodyPath = () => {
    g.beginPath();
    g.moveTo(cx - BH, bodyTop);
    g.lineTo(cx + BH, bodyTop);
    g.quadraticCurveTo(cx + BH + 26, bodyTop + 150, cx + BH + 22, bodyBot - 42);
    g.quadraticCurveTo(cx + BH + 20, bodyBot, cx + 104, bodyBot);
    g.lineTo(cx - 104, bodyBot);
    g.quadraticCurveTo(cx - BH - 20, bodyBot, cx - BH - 22, bodyBot - 42);
    g.quadraticCurveTo(cx - BH - 26, bodyTop + 150, cx - BH, bodyTop);
    g.closePath();
  };
  bodyPath(); g.fillStyle = outfit.shirt; g.fill();
  g.save(); bodyPath(); g.clip();
  if (outfit.apron) {
    g.fillStyle = outfit.apron;
    g.beginPath();
    g.moveTo(cx - 82, 522 + bob); g.lineTo(cx + 82, 522 + bob);
    g.lineTo(cx + 112, 772 + bob); g.lineTo(cx - 112, 772 + bob);
    g.closePath(); g.fill();
    g.strokeStyle = INK; g.lineWidth = 9; g.stroke();
    g.strokeRect(cx - 56, 650 + bob, 112, 62);
  }
  if (who === 'rani') {
    g.fillStyle = '#f6f2e8';
    g.beginPath();
    g.moveTo(cx - 52, bodyTop); g.lineTo(cx + 52, bodyTop);
    g.lineTo(cx + 66, bodyBot); g.lineTo(cx - 66, bodyBot);
    g.closePath(); g.fill();
    line(g, [[cx - 52, bodyTop + 6], [cx - 66, bodyBot - 6]], 10, 'rgba(0,0,0,.35)');
    line(g, [[cx + 52, bodyTop + 6], [cx + 66, bodyBot - 6]], 10, 'rgba(0,0,0,.35)');
  }
  if (who === 'dedi') {
    g.fillStyle = '#e8762a'; g.fillRect(cx - BH - 30, 560 + bob, (BH + 30) * 2, 34);
    ell(g, cx - 70, 660 + bob, 26, 18, 'rgba(20,18,16,.55)');
    ell(g, cx + 84, 700 + bob, 18, 13, 'rgba(20,18,16,.5)');
  }
  if (who === 'lastri') {
    g.fillStyle = '#5a2c68';
    g.beginPath();
    g.moveTo(cx - 58, bodyTop); g.lineTo(cx + 58, bodyTop); g.lineTo(cx, 590 + bob);
    g.closePath(); g.fill();
    ell(g, cx, 606 + bob, 17, 17, '#e8c84a', 7);
  }
  if (who === 'wiryo' || who === 'sastro' || who === 'sastroMuda') {
    line(g, [[cx, 492 + bob], [cx, 700 + bob]], 8, 'rgba(0,0,0,.3)');
    for (let i = 0; i < 3; i++) ell(g, cx, 536 + i * 56 + bob, 10, 10, '#8a7a5a');
  }
  g.restore();
  bodyPath(); g.strokeStyle = INK; g.lineWidth = OUT; g.lineJoin = 'round'; g.stroke();
  g.save(); bodyPath(); g.clip();
  g.fillStyle = 'rgba(120,70,30,.16)';
  g.beginPath(); g.ellipse(cx + 168, 625 + bob, 76, 205, 0.12, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(255,255,255,.20)';
  g.beginPath(); g.ellipse(cx - 128, 560 + bob, 44, 160, 0.1, 0, Math.PI * 2); g.fill();
  g.restore();
  line(g, [[cx - 94, 545 + bob], [cx - 106, 730 + bob]], 9, 'rgba(0,0,0,.28)');
  line(g, [[cx + 94, 545 + bob], [cx + 106, 730 + bob]], 9, 'rgba(0,0,0,.28)');
  if (who === 'galih') {
    line(g, [[cx, 492 + bob], [cx, 764 + bob]], 9, 'rgba(0,0,0,.4)');
    for (let i = 0; i < 4; i++) {
      ell(g, cx + 28, 540 + i * 58 + bob, 15, 15, INK);
      ell(g, cx + 23, 535 + i * 58 + bob, 4, 4, '#ffffff');
    }
  }
  if (outfit.tie) { // dasi merah seragam SD
    g.fillStyle = '#c62828';
    g.beginPath();
    g.moveTo(cx - 17, 492 + bob); g.lineTo(cx + 17, 492 + bob);
    g.lineTo(cx + 24, 618 + bob); g.lineTo(cx, 652 + bob); g.lineTo(cx - 24, 618 + bob);
    g.closePath(); g.fill();
    g.strokeStyle = INK; g.lineWidth = 8; g.lineJoin = 'round'; g.stroke();
    ell(g, cx, 490 + bob, 19, 15, '#a51f1f', 7);
  }
  if (outfit.straps) { // tali tas ransel di bahu
    for (const sx of [-1, 1]) {
      g.fillStyle = outfit.straps;
      g.beginPath();
      g.moveTo(cx + sx * 62, bodyTop + 4); g.lineTo(cx + sx * 98, bodyTop + 4);
      g.lineTo(cx + sx * 104, bodyBot - 30); g.lineTo(cx + sx * 68, bodyBot - 30);
      g.closePath(); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 7; g.stroke();
    }
  }
  if (outfit.skirt || outfit.sarung) {
    const col = outfit.skirt || outfit.sarung;
    // kelim rok/sarung bergoyang mengikuti langkah (kaki tetap terlihat
    // melangkah di bawah kelim); tanpa walk bentuk lama persis.
    const hemSway = walk ? Math.sin(walk.phase * Math.PI * 2) * 13 * walk.amp : 0;
    const skirtPath = () => {
      g.beginPath();
      g.moveTo(cx - 128, 716 + bob); g.lineTo(cx + 128, 716 + bob);
      g.lineTo(cx + 142 + hemSway, 918 + bob); g.lineTo(cx - 142 + hemSway, 918 + bob);
      g.closePath();
    };
    skirtPath(); g.fillStyle = col; g.fill();
    g.save(); skirtPath(); g.clip();
    if (outfit.sarung) {
      g.strokeStyle = 'rgba(240,230,200,.55)'; g.lineWidth = 10;
      for (let x = cx - 140; x <= cx + 140; x += 56) { g.beginPath(); g.moveTo(x, 710 + bob); g.lineTo(x, 924 + bob); g.stroke(); }
      for (let y = 748 + bob; y <= 918 + bob; y += 56) { g.beginPath(); g.moveTo(cx - 145, y); g.lineTo(cx + 145, y); g.stroke(); }
    } else if (!outfit.plainSkirt) {
      for (let i = 0; i < 14; i++) {
        const x = cx - 110 + (i % 5) * 55, y = 760 + bob + Math.floor(i / 5) * 58;
        ell(g, x, y, 13, 9, 'rgba(232,200,120,.5)');
      }
    }
    g.fillStyle = 'rgba(90,50,20,.18)';
    g.beginPath(); g.ellipse(cx + 140, 820 + bob, 55, 120, 0.1, 0, Math.PI * 2); g.fill();
    g.restore();
    skirtPath(); g.strokeStyle = INK; g.lineWidth = 18; g.lineJoin = 'round'; g.stroke();
  }

  const shY = (child ? 532 : 505) + bob;
  const hand = (side, v, elbow) => {
    const sx = cx + side * (BH + 8), sy = shY;
    const hx = sx + (v ? v[0] : side * 42), hy = sy + (v ? v[1] : 205);
    const mx = (sx + hx) / 2, my = (sy + hy) / 2;
    const dx = hx - sx, dy = hy - sy, len = Math.hypot(dx, dy) || 1;
    const ex = mx + (-dy / len) * (elbow || 0), ey = my + (dx / len) * (elbow || 0);
    line(g, [[sx, sy], [ex, ey], [hx, hy]], 60, INK);
    line(g, [[sx, sy], [ex, ey], [hx, hy]], 40, outfit.shirt);
    ell(g, hx, hy, 28, 28, SKIN, 10);
    return { x: hx, y: hy };
  };
  // Ayunan lengan lawan fase kaki (tangan kiri maju saat kaki kanan maju),
  // halus; tokoh berprop tangan (tongkat/buku/ponsel/cangkul/dll) ayunan
  // diperkecil supaya prop tidak meluncur. Arm eksplisit pemanggil menang.
  const armSwing = (side) => {
    if (!walk) return null;
    const propHands = ['lastri', 'tini', 'rani', 'karto', 'painem', 'dimas', 'darma'];
    const k = (propHands.includes(who) ? 0.3 : 1) * walk.amp;
    const ph = walk.phase + (side > 0 ? 0 : 0.5); // lengan vs kaki se sisi berlawanan
    const gf = gaitFoot(ph);
    const lat = Math.max(-1, Math.min(1, walk.lateral || 0));
    return [side * 42 + lat * 34 * k * gf.dx - side * 6 * k * gf.lift,
      205 - 16 * k * gf.lift];
  };
  const hL = hand(-1, o.armL || armSwing(-1), o.elbowL ?? -18);
  const hR = hand(1, o.armR || armSwing(1), o.elbowR ?? 18);
  // Prop di tangan (audit 16 Des): digambar menempel tangan agar tidak
  // pernah melayang sendiri seperti pulpen/baterai/kapur versi lama.
  const holdProp = (h, kind) => {
    if (!kind) return;
    g.save(); g.translate(h.x, h.y);
    if (kind === 'pen') {
      g.rotate(-0.62);
      rrect(g, -13, -118, 26, 132, 10, '#f2c21b', 8);
      g.beginPath(); g.moveTo(-13, 14); g.lineTo(0, 48); g.lineTo(13, 14); g.closePath();
      g.fillStyle = '#e8d9b0'; g.fill(); g.strokeStyle = INK; g.lineWidth = 7; g.stroke();
      ell(g, 0, 44, 5, 8, INK);
      rrect(g, -13, -118, 26, 24, 8, '#c63a2e', 7);
    } else if (kind === 'chalk') {
      g.rotate(-0.78);
      rrect(g, -19, -118, 38, 152, 15, '#ffffff', 9);
      ell(g, 0, 36, 18, 10, '#e8e2d4', 7);
    } else if (kind === 'battery') {
      g.rotate(-0.5);
      rrect(g, -30, -86, 60, 132, 14, '#2b2f36', 10);
      rrect(g, -30, -34, 60, 48, 6, '#f2c21b', 7);
      rrect(g, -13, -104, 26, 20, 5, '#c9cdd2', 7);
      g.fillStyle = INK; g.font = '900 34px Arial'; g.textAlign = 'center';
      g.fillText('+', 0, -48);
    } else if (kind === 'teapot') {
      // teko besar miring menuang: gagang di tangan, corot turun ke kanan
      g.save(); g.rotate(0.38);
      ell(g, 88, 15, 135, 100, '#5f7d94', 15);
      ell(g, 88, -78, 48, 27, '#47617a', 10);
      ell(g, 88, -102, 17, 14, '#2c2118', 7);
      line(g, [[190, -28], [288, -90]], 46, INK);
      line(g, [[190, -28], [288, -90]], 30, '#5f7d94');
      g.beginPath(); g.arc(-42, 2, 58, Math.PI * 0.48, Math.PI * 1.56);
      g.strokeStyle = INK; g.lineWidth = 26; g.lineCap = 'round'; g.stroke();
      g.restore();
    } else if (kind === 'glass') {
      g.beginPath();
      g.moveTo(-34, -52); g.lineTo(34, -52); g.lineTo(27, 42); g.lineTo(-27, 42); g.closePath();
      g.fillStyle = 'rgba(217,138,58,.92)'; g.fill();
      g.strokeStyle = INK; g.lineWidth = 9; g.lineJoin = 'round'; g.stroke();
      ell(g, 0, -50, 34, 9, '#f0b45e', 7);
    } else if (kind === 'tasbih') {
      // untaian manik melingkungi tangan kartu sendiri: tangan di titik
      // atas lingkaran, manik berputar (o.propPhase) lalu berhenti.
      const ph = o.propPhase || 0;
      for (let i = 0; i < 18; i++) {
        const a = ph + i / 18 * Math.PI * 2;
        const bx = Math.cos(a) * 66, by = 86 + Math.sin(a) * 96;
        ell(g, bx, by, 21, 21, '#6a3a1e', 7);
        ell(g, bx - 6, by - 7, 6, 6, 'rgba(255,220,180,.75)');
      }
      line(g, [[0, 182], [0, 226]], 9, '#6a3a1e');
      ell(g, 0, 240, 13, 20, '#8a5a2e', 7);
    } else if (kind === 'pemukul') {
      // gagang pemukul kentongan digenggam tangan kartu, knob di atas.
      g.rotate(o.propTilt ?? 0.42);
      line(g, [[0, 26], [0, -228]], 40, INK);
      line(g, [[0, 26], [0, -228]], 25, '#c9a86a');
      ell(g, 0, -248, 34, 40, '#a37f52', 10);
      ell(g, -10, -262, 10, 13, 'rgba(255,235,200,.6)');
    } else if (kind === 'buku') {
      g.rotate(-0.07);
      rrect(g, -74, -104, 148, 208, 14, '#7a2e2e', 11);
      rrect(g, -58, -88, 122, 176, 8, '#f2ead8');
      for (let i = 0; i < 5; i++)
        line(g, [[-42, -52 + i * 34], [48, -52 + i * 34]], 7, 'rgba(60,50,40,.45)');
    } else if (kind === 'gelas') {
      g.rotate(o.propTilt || 0);
      g.beginPath();
      g.moveTo(-42, -64); g.lineTo(42, -64); g.lineTo(33, 52); g.lineTo(-33, 52);
      g.closePath();
      g.fillStyle = '#f2ead8'; g.fill();
      g.strokeStyle = INK; g.lineWidth = 10; g.lineJoin = 'round'; g.stroke();
      ell(g, 0, -62, 42, 11, '#8a4a1e', 7);
    } else if (kind === 'ember') {
      // ember tergantung dari tangan kiri, gagang melengkung ke tangan,
      // badan ember bergeser ke tengah badan (dipeluk).
      line(g, [[0, 0], [84, -34]], 13, '#37474f');
      line(g, [[148, -34], [84, -34]], 13, '#37474f');
      g.beginPath();
      g.moveTo(20, -34); g.lineTo(148, -34); g.lineTo(130, 118); g.lineTo(38, 118);
      g.closePath();
      g.fillStyle = '#3f8fb5'; g.fill();
      g.strokeStyle = INK; g.lineWidth = 12; g.lineJoin = 'round'; g.stroke();
      ell(g, 84, -34, 64, 15, '#3a6a8a', 8);
    }
    g.restore();
    ell(g, h.x, h.y, 27, 27, SKIN, 10); // jari/tangan di atas gagang prop
  };
  holdProp(hL, o.holdL); holdProp(hR, o.holdR);

  // prop khas menyatu dengan tangan/pinggang
  if (who === 'lastri') {
    line(g, [[hR.x, hR.y - 6], [hR.x + 34, 958]], 17, '#6e4525');
    line(g, [[hR.x, hR.y - 6], [hR.x + 34, 958]], 8, '#9a6a3a');
    g.beginPath(); g.arc(hR.x - 4, hR.y - 22, 24, Math.PI * 0.9, Math.PI * 2.05);
    g.strokeStyle = '#6e4525'; g.lineWidth = 15; g.lineCap = 'round'; g.stroke();
    ell(g, hR.x, hR.y, 27, 27, SKIN, 10);
    line(g, [[hL.x, hL.y], [hL.x - 26, hL.y + 58]], 9, '#8a6a3a');
    line(g, [[hL.x, hL.y], [hL.x + 30, hL.y + 58]], 9, '#8a6a3a');
    g.beginPath();
    g.moveTo(hL.x - 58, hL.y + 56); g.lineTo(hL.x + 62, hL.y + 56);
    g.lineTo(hL.x + 48, hL.y + 168); g.lineTo(hL.x - 44, hL.y + 168);
    g.closePath(); g.fillStyle = '#c9a45c'; g.fill();
    g.strokeStyle = INK; g.lineWidth = 11; g.lineJoin = 'round'; g.stroke();
    g.strokeStyle = 'rgba(110,75,35,.6)'; g.lineWidth = 6;
    for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(hL.x - 56 + i * 4, hL.y + 56 + i * 28); g.lineTo(hL.x + 60 - i * 4, hL.y + 56 + i * 28); g.stroke(); }
    ell(g, hL.x, hL.y, 27, 27, SKIN, 10);
  }
  if (who === 'wiryo') {
    const kx = cx + 118, ky = 724 + bob;
    g.beginPath(); g.arc(kx, ky, 21, 0, Math.PI * 2);
    g.strokeStyle = '#8a8f96'; g.lineWidth = 9; g.stroke();
    for (const [dx, len] of [[-12, 52], [4, 66], [18, 44]]) {
      line(g, [[kx + dx, ky + 16], [kx + dx, ky + 16 + len]], 10, '#c8ccd2');
      line(g, [[kx + dx, ky + 16 + len - 14], [kx + dx + 15, ky + 16 + len - 14]], 9, '#c8ccd2');
    }
  }
  if (who === 'tini') {
    line(g, [[cx + 96, 478 + bob], [cx - 138, 700 + bob]], 17, '#a85a3a');
    rrect(g, cx - 208, 688 + bob, 128, 118, 16, '#e8dcc0', 11);
    line(g, [[cx - 208, 730 + bob], [cx - 80, 730 + bob]], 8, 'rgba(0,0,0,.3)');
    g.save(); g.translate(hL.x - 6, hL.y + 18); g.rotate(-0.16);
    rrect(g, -52, -66, 104, 132, 10, '#2e6b8a', 11);
    rrect(g, -52, -66, 104, 34, 10, '#f2c21b');
    g.restore();
    ell(g, hL.x, hL.y, 27, 27, SKIN, 10);
  }
  if (who === 'rani') {
    g.save(); g.translate(hR.x + 8, hR.y - 26); g.rotate(0.14);
    rrect(g, -27, -52, 54, 104, 12, '#1c1e26', 9);
    rrect(g, -19, -42, 38, 78, 7, '#9fd4e8');
    g.restore();
    ell(g, hR.x, hR.y, 27, 27, SKIN, 10);
  }
  if (who === 'karto') {
    line(g, [[cx + 168, 918], [cx + 96, 428 + bob]], 20, '#7a5230');
    line(g, [[cx + 168, 918], [cx + 96, 428 + bob]], 10, '#a87a4a');
    g.beginPath();
    g.moveTo(cx + 96, 428 + bob); g.lineTo(cx + 196, 398 + bob);
    g.lineTo(cx + 206, 462 + bob); g.lineTo(cx + 110, 486 + bob);
    g.closePath(); g.fillStyle = '#6b7078'; g.fill();
    g.strokeStyle = INK; g.lineWidth = 11; g.lineJoin = 'round'; g.stroke();
    ell(g, hR.x, hR.y, 27, 27, SKIN, 10);
  }
  if (who === 'painem' && o.holdL !== 'ember') {
    g.save(); g.translate(hL.x + 4, hL.y + 30); g.rotate(0.1);
    rrect(g, -62, -44, 124, 92, 20, '#f6f2e8', 11);
    line(g, [[-62, -12], [62, -12]], 8, 'rgba(0,0,0,.25)');
    line(g, [[-62, 18], [62, 18]], 8, 'rgba(0,0,0,.25)');
    ell(g, 34, -26, 12, 9, '#c9a8d8');
    g.restore();
    ell(g, hL.x, hL.y, 27, 27, SKIN, 10);
  }
  if (who === 'dimas' && !o.noProp) {
    const kx = hR.x + 66, ky = hR.y - 150;
    line(g, [[hR.x, hR.y], [kx, ky + 30]], 5, 'rgba(30,30,40,.75)');
    g.beginPath();
    g.moveTo(kx, ky - 88); g.lineTo(kx + 62, ky); g.lineTo(kx, ky + 96); g.lineTo(kx - 62, ky);
    g.closePath(); g.fillStyle = '#f2c21b'; g.fill();
    g.strokeStyle = INK; g.lineWidth = 10; g.lineJoin = 'round'; g.stroke();
    line(g, [[kx, ky - 88], [kx, ky + 96]], 7, '#c63a2e');
    line(g, [[kx - 62, ky], [kx + 62, ky]], 7, '#c63a2e');
    line(g, [[kx, ky + 96], [kx - 16, ky + 150], [kx + 10, ky + 196]], 6, 'rgba(30,30,40,.7)');
    ell(g, hR.x, hR.y, 26, 26, SKIN, 10);
  }
  if (who === 'darma') {
    line(g, [[hL.x, hL.y], [hL.x - 40, hL.y + 52]], 8, '#6b7078');
    line(g, [[hL.x, hL.y], [hL.x + 44, hL.y + 52]], 8, '#6b7078');
    g.beginPath();
    g.moveTo(hL.x - 58, hL.y + 50); g.lineTo(hL.x + 62, hL.y + 50);
    g.lineTo(hL.x + 48, hL.y + 152); g.lineTo(hL.x - 44, hL.y + 152);
    g.closePath(); g.fillStyle = '#3a7ca8'; g.fill();
    g.strokeStyle = INK; g.lineWidth = 11; g.lineJoin = 'round'; g.stroke();
    ell(g, hL.x + 2, hL.y + 52, 58, 13, '#d9b96a', 7);
    ell(g, hL.x, hL.y, 27, 27, SKIN, 10);
  }

  const headCy = (child ? 262 : 238) + bob;
  const HEAD_RX = child ? 232 : 215, HEAD_RY = child ? 212 : 195;
  const headPath = (rx = HEAD_RX, ry = HEAD_RY, cy = headCy) => {
    g.beginPath(); g.roundRect(cx - rx, cy - ry, rx * 2, ry * 2, Math.min(rx, ry) * 0.72);
  };
  const turn = Math.max(-1, Math.min(1, o.turn || 0));
  g.save();
  g.translate(cx, headCy + 150); g.rotate(o.headTilt || 0); g.translate(-cx, -(headCy + 150));
  if (turn) { // hadap 3/4 ke lawan bicara/benda, bukan selalu frontal kamera
    g.translate(cx + turn * 30, headCy);
    g.scale(1 - Math.abs(turn) * 0.10, 1);
    g.translate(-cx, -headCy);
  }

  if (outfit.longHair) {
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(cx + s * (HEAD_RX + 6), headCy - 60);
      g.quadraticCurveTo(cx + s * (HEAD_RX + 34), headCy + 190, cx + s * 168, headCy + 300);
      g.lineTo(cx + s * 96, headCy + 300);
      g.quadraticCurveTo(cx + s * 150, headCy + 120, cx + s * 150, headCy - 40);
      g.closePath(); g.fillStyle = outfit.hair; g.fill();
      g.strokeStyle = INK; g.lineWidth = 16; g.lineJoin = 'round'; g.stroke();
    }
  }

  if (outfit.hijab) {
    g.beginPath();
    g.ellipse(cx, headCy + 4, HEAD_RX + 16, HEAD_RY + 20, 0, Math.PI * 0.9, Math.PI * 2.1);
    g.quadraticCurveTo(cx + 205, headCy + 260, cx + 122, headCy + 282);
    g.quadraticCurveTo(cx, headCy + 218, cx - 122, headCy + 282);
    g.quadraticCurveTo(cx - 205, headCy + 260, cx - HEAD_RX - 16, headCy + 4);
    g.closePath();
    g.fillStyle = outfit.hijab; g.fill();
    g.strokeStyle = INK; g.lineWidth = OUT; g.lineJoin = 'round'; g.stroke();
    headPath(164, 168, headCy + 24); g.fillStyle = SKIN; g.fill();
    g.strokeStyle = INK; g.lineWidth = 16; g.stroke();
    g.save(); headPath(164, 168, headCy + 24); g.clip();
    g.fillStyle = 'rgba(120,70,30,.18)';
    g.beginPath(); g.ellipse(cx + 158, headCy + 48, 60, 178, 0.1, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,235,200,.20)';
    g.beginPath(); g.ellipse(cx - 122, headCy - 48, 48, 130, 0.15, 0, Math.PI * 2); g.fill();
    g.restore();
    face4(g, o.expr || 'smile', cx + turn * 40, headCy + 42, { ...o, mouthDy: outfit.moustache ? 16 : 0 });
  } else {
    headPath(); g.fillStyle = SKIN; g.fill();
    g.strokeStyle = INK; g.lineWidth = OUT; g.stroke();
    g.save(); headPath(); g.clip();
    g.fillStyle = 'rgba(120,70,30,.18)';
    g.beginPath(); g.ellipse(cx + 208, headCy + 30, 74, 205, 0.08, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,235,200,.18)';
    g.beginPath(); g.ellipse(cx - 158, headCy - 30, 56, 160, 0.12, 0, Math.PI * 2); g.fill();
    g.restore();

    g.save(); headPath(); g.clip();
    if (!outfit.peci && !outfit.caping) {
      g.beginPath();
      g.ellipse(cx, headCy - 88, HEAD_RX + 8, 126, 0, Math.PI, Math.PI * 2);
      g.quadraticCurveTo(cx + 122, headCy - 122, cx + 40, headCy - 104);
      g.quadraticCurveTo(cx - 66, headCy - 134, cx - HEAD_RX - 8, headCy - 88);
      g.closePath(); g.fillStyle = outfit.hair; g.fill();
      g.beginPath(); g.ellipse(cx - 90, headCy - 150, 104, 27, -0.18, 0, Math.PI * 2);
      g.fillStyle = 'rgba(140,190,205,.35)'; g.fill();
      if (child) {
        g.beginPath();
        g.moveTo(cx - 30, headCy - 196);
        g.quadraticCurveTo(cx + 6, headCy - 262, cx + 52, headCy - 214);
        g.quadraticCurveTo(cx + 16, headCy - 196, cx - 30, headCy - 196);
        g.closePath(); g.fillStyle = outfit.hair; g.fill();
      }
    }
    g.restore();
    headPath(); g.strokeStyle = INK; g.lineWidth = OUT; g.stroke();

    if (outfit.sanggul) {
      ell(g, cx, headCy - HEAD_RY - 26, 74, 58, outfit.hair, 16);
      g.beginPath(); g.arc(cx, headCy - HEAD_RY - 26, 44, Math.PI * 0.15, Math.PI * 0.85);
      g.strokeStyle = 'rgba(90,88,82,.7)'; g.lineWidth = 9; g.stroke();
      ell(g, cx + 52, headCy - HEAD_RY - 52, 13, 13, '#e8c84a', 6);
    }
    if (outfit.cepol) {
      ell(g, cx, headCy - HEAD_RY - 18, 62, 50, outfit.hair, 16);
      ell(g, cx - 24, headCy - HEAD_RY - 38, 20, 11, 'rgba(140,190,205,.4)');
    }
    if (outfit.peci) {
      g.beginPath();
      g.moveTo(cx - 168, headCy - 96);
      g.quadraticCurveTo(cx - 172, headCy - 208, cx - 96, headCy - 222);
      g.lineTo(cx + 96, headCy - 222);
      g.quadraticCurveTo(cx + 172, headCy - 208, cx + 168, headCy - 96);
      g.closePath(); g.fillStyle = outfit.peci; g.fill();
      g.strokeStyle = INK; g.lineWidth = 18; g.lineJoin = 'round'; g.stroke();
      line(g, [[cx - 168, headCy - 118], [cx + 168, headCy - 118]], 8, 'rgba(0,0,0,.18)');
    }
    if (outfit.caping) {
      g.beginPath();
      g.moveTo(cx - 268, headCy - 78);
      g.quadraticCurveTo(cx, headCy - 300, cx + 268, headCy - 78);
      g.quadraticCurveTo(cx, headCy - 26, cx - 268, headCy - 78);
      g.closePath(); g.fillStyle = outfit.caping; g.fill();
      g.strokeStyle = INK; g.lineWidth = 17; g.lineJoin = 'round'; g.stroke();
      g.strokeStyle = 'rgba(140,105,45,.65)'; g.lineWidth = 7;
      for (const r of [0.42, 0.68]) {
        g.beginPath();
        g.moveTo(cx - 268 * r - 30, headCy - 78 - 44 * (1 - r));
        g.quadraticCurveTo(cx, headCy - 78 - 150 * (1 - r) - 60, cx + 268 * r + 30, headCy - 78 - 44 * (1 - r));
        g.stroke();
      }
      ell(g, cx, headCy - 196, 30, 17, '#b8934a', 8);
    }
    if (outfit.capBack) {
      g.beginPath();
      g.ellipse(cx, headCy - 118, 178, 104, 0, Math.PI, Math.PI * 2);
      g.closePath(); g.fillStyle = outfit.capBack; g.fill();
      g.strokeStyle = INK; g.lineWidth = 17; g.lineJoin = 'round'; g.stroke();
      g.beginPath();
      g.moveTo(cx - 168, headCy - 128);
      g.quadraticCurveTo(cx - 292, headCy - 104, cx - 300, headCy - 72);
      g.quadraticCurveTo(cx - 220, headCy - 84, cx - 160, headCy - 92);
      g.closePath(); g.fillStyle = '#a82e24'; g.fill(); g.stroke();
      ell(g, cx, headCy - 222, 20, 13, '#a82e24', 7);
      line(g, [[cx - 178, headCy - 118], [cx + 178, headCy - 118]], 13, INK);
    }
    if (outfit.band) {
      g.save(); headPath(); g.clip();
      g.beginPath(); g.roundRect(cx - HEAD_RX - 10, headCy - 128, (HEAD_RX + 10) * 2, 56, 18);
      g.fillStyle = outfit.band; g.fill(); g.strokeStyle = INK; g.lineWidth = 12; g.stroke();
      g.restore();
      ell(g, cx + HEAD_RX - 6, headCy - 100, 24, 20, outfit.band, 9);
    }
    if (who === 'galih') {
      g.save(); headPath(); g.clip();
      g.beginPath(); g.roundRect(cx - HEAD_RX - 10, headCy - 116, (HEAD_RX + 10) * 2, 68, 20);
      g.fillStyle = '#ffffff'; g.fill(); g.strokeStyle = INK; g.lineWidth = 13; g.stroke();
      g.restore();
      ell(g, cx, headCy - 82, 56, 36, '#ffffff', 12);
      g.beginPath();
      g.moveTo(cx, headCy - 105); g.lineTo(cx + 23, headCy - 60); g.lineTo(cx - 23, headCy - 60);
      g.closePath(); g.fillStyle = INK; g.fill();
    }
    if (outfit.moustache) {
      g.beginPath();
      g.moveTo(cx - 54, headCy + 122);
      g.quadraticCurveTo(cx, headCy + 104, cx + 54, headCy + 122);
      g.quadraticCurveTo(cx, headCy + 140, cx - 54, headCy + 122);
      g.closePath(); g.fillStyle = outfit.moustache; g.fill();
    }
    if (outfit.beard) {
      g.beginPath();
      g.moveTo(cx - 62, headCy + 138);
      g.quadraticCurveTo(cx, headCy + 208, cx + 62, headCy + 138);
      g.quadraticCurveTo(cx, headCy + 168, cx - 62, headCy + 138);
      g.closePath(); g.fillStyle = outfit.beard; g.fill();
    }
    face4(g, o.expr || 'smile', cx + turn * 40, headCy + 44, { ...o, mouthDy: outfit.moustache ? 22 : 0 });
    if (who === 'lastri') {
      line(g, [[cx - 118, headCy + 96], [cx - 92, headCy + 122]], 8, 'rgba(120,70,40,.55)');
      line(g, [[cx + 118, headCy + 96], [cx + 92, headCy + 122]], 8, 'rgba(120,70,40,.55)');
    }
    if (who === 'dedi') ell(g, cx + 118, headCy + 92, 17, 11, 'rgba(20,18,16,.5)');
  }
  g.restore();
  g.restore();
  g.restore();
  return { handL: hL, handR: hR, footL, footR };
}
