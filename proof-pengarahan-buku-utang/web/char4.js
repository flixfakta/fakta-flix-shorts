// char4.js — gaya karakter V3: bahasa gambar v2 dipertahankan, proporsi
// diseimbangkan. Kepala 390px dari tinggi tokoh ±930px (±42%), badan
// terbaca jelas, lengan lebih panjang, kaki pendek terlihat dengan celana
// dan sepatu. Ruang desain 600x1000, sepatu menapak di y≈970.
const INK = '#14110d';
const SKIN = '#c98a5e';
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

function face4(g, expr, cx, cy, o = {}) {
  const ex = 78, ey = cy - 4;
  // arah pandang: headDX dari main (positif = melirik ke kanan tokoh/frame),
  // gazeY positif = melihat ke bawah (ke buku). Blink 0..1 dari main.
  const gx = Math.max(-1, Math.min(1, (o.gazeX ?? (o.headDX || 0) / 34))) * 15;
  const gy = Math.max(-1, Math.min(1, o.gazeY || 0)) * 11;
  const blink = Math.max(0, Math.min(1, o.blink || 0));
  const dot = (x) => {
    if (blink > 0.55) { // kelopak tertutup: garis lengkung, bukan mata hilang
      g.beginPath(); g.arc(x, ey - 8, 27, Math.PI * 0.14, Math.PI * 0.86);
      g.strokeStyle = INK; g.lineWidth = 13; g.lineCap = 'round'; g.stroke();
      return;
    }
    const open = 1 - blink * 0.72;
    ell(g, x + gx, ey + gy, 27, Math.max(9, 38 * open), '#241a12');
    if (blink < 0.35) {
      ell(g, x + gx - 9, ey + gy - 14 * open, 9, 9, '#ffffff');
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
  const tears = () => {
    for (const sx of [-1, 1]) {
      line(g, [[cx + sx * ex + gx * 0.5, ey + 30], [cx + sx * (ex + 6), ey + 96]], 11, '#4aa8dd');
      ell(g, cx + sx * (ex + 8), ey + 114, 13, 18, '#79c4ec', 5);
      dot(cx + sx * ex);
    }
  };
  switch (expr) {
    case 'smile':
      dot(cx - ex); dot(cx + ex); brow(cx - ex, 0.25, -7); brow(cx + ex, -0.25, -7);
      mouthArc(34); break;
    case 'happy':
      for (const sx of [-1, 1]) {
        g.beginPath(); g.arc(cx + sx * ex, ey + 13, 28, Math.PI * 1.12, Math.PI * 1.88);
        g.strokeStyle = INK; g.lineWidth = 15; g.lineCap = 'round'; g.stroke();
      }
      brow(cx - ex, 0.3, -10); brow(cx + ex, -0.3, -10);
      ell(g, cx, my + 5, 25, 18, '#7a1f1f', 9); ell(g, cx, my + 14, 14, 7, '#e26a6a'); break;
    case 'sad':
      tears(); brow(cx - ex, 1, 5); brow(cx + ex, -1, 5); mouthArc(29, -1, 7); break;
    case 'worried':
      dot(cx - ex); dot(cx + ex); brow(cx - ex, 0.95); brow(cx + ex, -0.95);
      line(g, [[cx - 25, my + 8], [cx + 25, my + 8]], 12); break;
    case 'surprised':
      dot(cx - ex); dot(cx + ex); brow(cx - ex, 0.35, -22); brow(cx + ex, -0.35, -22);
      ell(g, cx, my + 8, 18, 24, '#7a1f1f', 9); break;
    case 'annoyed':
      line(g, [[cx - ex - 25, ey - 5], [cx - ex + 25, ey - 5]], 13);
      line(g, [[cx + ex - 25, ey - 5], [cx + ex + 25, ey - 5]], 13);
      ell(g, cx - ex + gx, ey + 17 + gy, 17, 22 * (1 - blink * 0.6), '#241a12'); ell(g, cx + ex + gx, ey + 17 + gy, 17, 22 * (1 - blink * 0.6), '#241a12');
      brow(cx - ex, -1.1, 10); brow(cx + ex, 1.1, 10); mouthArc(27, -1, 5); break;
    default:
      dot(cx - ex); dot(cx + ex); brow(cx - ex, 0.15); brow(cx + ex, -0.15);
      line(g, [[cx - 24, my], [cx + 24, my]], 12);
  }
  ell(g, cx - 128, cy + 64, 30, 17, 'rgba(232,110,95,.55)');
  ell(g, cx + 128, cy + 64, 30, 17, 'rgba(232,110,95,.55)');
}

export function drawChar4(g, o = {}) {
  g.save();
  g.translate(CHAR4_CANVAS.padLeft, CHAR4_CANVAS.padTop);
  const who = o.who || 'galih';
  const cx = 300, bob = o.bob || 0;
  const outfit = {
    galih:  { shirt: '#ffffff', pants: '#1d2a52' },
    sari:   { shirt: '#e76f51', pants: '#6a3a5a', apron: '#2a7d8f', hijab: '#f2c21b' },
    hendra: { shirt: '#f2c21b', pants: '#3a3a44' },
  }[who];

  // Kaki pendek yang terlihat: celana dari pinggul ke sepatu.
  const spread = o.legSpread ?? 70;
  const leg = (side, v) => {
    const fx = cx + side * spread + (v ? v[0] : 0);
    const fy = Math.min(966, 962 + (v ? v[1] : 0));
    const hipX = cx + side * 58, hipY = 742 + bob;
    line(g, [[hipX, hipY], [fx, fy - 18]], 78, INK);
    line(g, [[hipX, hipY], [fx, fy - 18]], 54, outfit.pants);
    ell(g, fx + side * 13, fy, 43, 19, '#26221e', 9);
    return { x: fx, y: fy + 8 };
  };
  const footL = leg(-1, o.stepL), footR = leg(1, o.stepR);

  const lean = o.lean || 0;
  const hipY = 720 + bob;
  g.save();
  g.translate(cx, hipY); g.rotate(lean); g.translate(-cx, -hipY);

  // Leher sangat pendek.
  g.fillStyle = SKIN;
  g.beginPath(); g.roundRect(cx - 42, 408 + bob, 84, 72, 24); g.fill();
  g.strokeStyle = INK; g.lineWidth = 14; g.stroke();

  // Badan lebih tinggi dan terbaca: bahu 452, ujung kemeja/celemek ±778.
  const bodyTop = 452 + bob, bodyBot = 778 + bob;
  const bodyPath = () => {
    g.beginPath();
    g.moveTo(cx - 132, bodyTop);
    g.lineTo(cx + 132, bodyTop);
    g.quadraticCurveTo(cx + 158, bodyTop + 150, cx + 154, bodyBot - 42);
    g.quadraticCurveTo(cx + 152, bodyBot, cx + 104, bodyBot);
    g.lineTo(cx - 104, bodyBot);
    g.quadraticCurveTo(cx - 152, bodyBot, cx - 154, bodyBot - 42);
    g.quadraticCurveTo(cx - 158, bodyTop + 150, cx - 132, bodyTop);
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

  // Lengan lebih panjang dari v2; default tangan jatuh di sisi pinggul.
  const shY = 505 + bob;
  const hand = (side, v, elbow) => {
    const sx = cx + side * 140, sy = shY;
    const hx = sx + (v ? v[0] : side * 42), hy = sy + (v ? v[1] : 205);
    const mx = (sx + hx) / 2, my = (sy + hy) / 2;
    const dx = hx - sx, dy = hy - sy, len = Math.hypot(dx, dy) || 1;
    const ex = mx + (-dy / len) * (elbow || 0), ey = my + (dx / len) * (elbow || 0);
    line(g, [[sx, sy], [ex, ey], [hx, hy]], 60, INK);
    line(g, [[sx, sy], [ex, ey], [hx, hy]], 40, outfit.shirt);
    ell(g, hx, hy, 28, 28, SKIN, 10); // tangan bulat kecil khas v3 di ujung lengan
    return { x: hx, y: hy };
  };
  const hL = hand(-1, o.armL, o.elbowL ?? -18);
  const hR = hand(1, o.armR, o.elbowR ?? 18);

  // Kepala membulat-kotak: 430x390, ±42% tinggi tokoh.
  const headCy = 238 + bob, HEAD_RX = 215, HEAD_RY = 195;
  const headPath = (rx = HEAD_RX, ry = HEAD_RY, cy = headCy) => {
    g.beginPath(); g.roundRect(cx - rx, cy - ry, rx * 2, ry * 2, Math.min(rx, ry) * 0.72);
  };
  g.save();
  g.translate(cx, headCy + 150); g.rotate(o.headTilt || 0); g.translate(-cx, -(headCy + 150));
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
    face4(g, o.expr || 'smile', cx, headCy + 42, o);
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
    g.beginPath();
    g.ellipse(cx, headCy - 88, HEAD_RX + 8, 126, 0, Math.PI, Math.PI * 2);
    g.quadraticCurveTo(cx + 122, headCy - 122, cx + 40, headCy - 104);
    g.quadraticCurveTo(cx - 66, headCy - 134, cx - HEAD_RX - 8, headCy - 88);
    g.closePath(); g.fillStyle = '#1d2a30'; g.fill();
    g.beginPath(); g.ellipse(cx - 90, headCy - 150, 104, 27, -0.18, 0, Math.PI * 2);
    g.fillStyle = 'rgba(140,190,205,.35)'; g.fill();
    g.restore();
    headPath(); g.strokeStyle = INK; g.lineWidth = OUT; g.stroke();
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
    if (who === 'hendra') {
      g.beginPath();
      g.moveTo(cx - 54, headCy + 122);
      g.quadraticCurveTo(cx, headCy + 104, cx + 54, headCy + 122);
      g.quadraticCurveTo(cx, headCy + 140, cx - 54, headCy + 122);
      g.closePath(); g.fillStyle = '#2c2620'; g.fill();
    }
    face4(g, o.expr || 'smile', cx, headCy + 44, o);
  }
  g.restore();
  g.restore();
  g.restore();
  return { handL: hL, handR: hR, footL, footR };
}
