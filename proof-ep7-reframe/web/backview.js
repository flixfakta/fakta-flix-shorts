// backview.js — Kang Galih tampak belakang / 3/4 belakang (proof v2, gerak dihaluskan v3).
// Ruang desain sama dengan char4 (600x1000, cx=300, sepatu y~970) dan
// padding kanvas sama, supaya kartu bisa bertukar tekstur depan<->belakang
// tanpa lompat skala. Identitas tetap terbaca dari belakang: rambut hitam,
// headband putih melingkari kepala + simpul & ekor ikat di belakang,
// kemeja putih lengan panjang (punggung polos, tanpa kancing), celana
// biru tua. Akting tubuh: bahu naik (o.shoulder), lengan kanan ragu
// terangkat mengepal (o.armRaise), kepala menoleh (o.headTurn: geser +
// pipi/telinga sisi kentongan terlihat, bukan wajah frontal).
import { CHAR4_CANVAS } from './char4.js';

const INK = '#14110d';
const SKIN = '#c98a5e', HAIR = '#1d2a30', SHIRT = '#ffffff', PANTS = '#1d2a52';
const line = (g, pts, w, col = INK) => {
  g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
};
const ell = (g, x, y, rx, ry, fill, ow = 0) => {
  g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (ow) { g.strokeStyle = INK; g.lineWidth = ow; g.stroke(); }
};
const lerp = (a, b, k) => a + (b - a) * k;

export function drawGalihBack(g, o = {}) {
  g.save();
  g.translate(CHAR4_CANVAS.padLeft, CHAR4_CANVAS.padTop);
  const cx = 300, bob = o.bob || 0;
  const walk = (o.walk && o.walk.amp > 0.01) ? o.walk : null;
  const shoulder = Math.max(0, Math.min(1, o.shoulder || 0));
  const armRaise = Math.max(0, Math.min(1, o.armRaise || 0));
  const headTurn = Math.max(-1, Math.min(1, o.headTurn || 0));
  const breath = Math.max(-1, Math.min(1, o.breath || 0)); // napas idle
  const hemSway = o.hemSway || 0; // kelim kemeja secondary motion

  // ---- kaki dari belakang: celana biru tua, tumit sepatu, gait ----
  const gait = (side) => {
    if (!walk) return { dx: 0, lift: 0 };
    const p = (((walk.phase + (side > 0 ? 0.5 : 0)) % 1) + 1) % 1;
    const lift = p < 0.62 ? 0 : Math.sin(Math.PI * (p - 0.62) / 0.38);
    const dx = Math.sin(p * Math.PI * 2) * 14 * walk.amp;
    return { dx, lift: lift * 46 * walk.amp };
  };
  for (const side of [-1, 1]) {
    const gf = gait(side);
    const hipX = cx + side * 58, hipY = 742 + bob;
    const fx = cx + side * 70 + gf.dx, fy = 952 - gf.lift;
    const kx = (hipX + fx) / 2 + side * 6, ky = (hipY + fy) / 2 - gf.lift * 0.35;
    line(g, [[hipX, hipY], [kx, ky], [fx, fy - 14]], 82, INK);
    line(g, [[hipX, hipY], [kx, ky], [fx, fy - 14]], 56, PANTS);
    // lipatan celana belakang + tumit sepatu gelap
    line(g, [[hipX + side * 10, hipY + 60], [fx + side * 8, fy - 70]], 7, 'rgba(255,255,255,.14)');
    ell(g, fx, fy, 44, 20, '#26221e', 9);
    ell(g, fx, fy - 12, 40, 13, '#3a342c');
  }

  // ---- badan: punggung kemeja putih ----
  const hipY = 720 + bob;
  g.save();
  g.translate(cx, hipY); g.rotate(o.lean || 0); g.translate(-cx, -hipY);
  // leher belakang
  g.fillStyle = SKIN;
  g.beginPath(); g.roundRect(cx - 40, 400 + bob, 80, 76, 22); g.fill();
  g.strokeStyle = INK; g.lineWidth = 13; g.stroke();
  ell(g, cx, 452 + bob, 40, 16, 'rgba(120,70,30,.35)');

  const bodyTop = 452 + bob - shoulder * 16 - breath * 5, bodyBot = 778 + bob, BH = 132;
  const bodyPath = () => {
    g.beginPath();
    g.moveTo(cx - BH, bodyTop + shoulder * 10);
    g.quadraticCurveTo(cx, bodyTop - 26 - shoulder * 22, cx + BH, bodyTop + shoulder * 10);
    g.quadraticCurveTo(cx + BH + 26, bodyTop + 150, cx + BH + 22 + hemSway, bodyBot - 42);
    g.quadraticCurveTo(cx + BH + 20 + hemSway, bodyBot, cx + 104 + hemSway, bodyBot);
    g.lineTo(cx - 104 + hemSway, bodyBot);
    g.quadraticCurveTo(cx - BH - 20 + hemSway, bodyBot, cx - BH - 22 + hemSway, bodyBot - 42);
    g.quadraticCurveTo(cx - BH - 26, bodyTop + 150, cx - BH, bodyTop + shoulder * 10);
    g.closePath();
  };
  bodyPath(); g.fillStyle = SHIRT; g.fill();
  g.save(); bodyPath(); g.clip();
  // shading senja: sisi kanan (arah lampu pos) hangat, kiri sejuk
  g.fillStyle = 'rgba(255,166,88,.30)';
  g.beginPath(); g.ellipse(cx + 172, 610 + bob, 72, 215, 0.10, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(70,90,140,.20)';
  g.beginPath(); g.ellipse(cx - 168, 625 + bob, 66, 205, -0.10, 0, Math.PI * 2); g.fill();
  // kerutan punggung mengikuti bahu naik
  g.strokeStyle = 'rgba(0,0,0,.16)'; g.lineWidth = 8; g.lineCap = 'round';
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(cx + s * 30, 560 + bob - shoulder * 14);
    g.quadraticCurveTo(cx + s * 92, 610 + bob, cx + s * 104, 700 + bob);
    g.stroke();
  }
  g.restore();
  bodyPath(); g.strokeStyle = INK; g.lineWidth = 24; g.lineJoin = 'round'; g.stroke();
  // jahitan yoke + garis tengah punggung (tanpa kancing: ini belakang)
  g.beginPath();
  g.moveTo(cx - 118, 548 + bob - shoulder * 12);
  g.quadraticCurveTo(cx, 582 + bob - shoulder * 18, cx + 118, 548 + bob - shoulder * 12);
  g.strokeStyle = 'rgba(0,0,0,.30)'; g.lineWidth = 9; g.stroke();
  line(g, [[cx, 566 + bob - shoulder * 16], [cx, 758 + bob]], 8, 'rgba(0,0,0,.22)');
  // kerah belakang
  g.beginPath();
  g.moveTo(cx - 58, bodyTop + 6);
  g.quadraticCurveTo(cx, bodyTop + 44, cx + 58, bodyTop + 6);
  g.quadraticCurveTo(cx, bodyTop + 22, cx - 58, bodyTop + 6);
  g.closePath(); g.fillStyle = '#e9e2d4'; g.fill();
  g.strokeStyle = INK; g.lineWidth = 10; g.stroke();

  // ---- lengan: ayun jalan / ragu terangkat mengepal ----
  const shY = 505 + bob - shoulder * 26 - breath * 6;
  const arm = (side, hx, hy, ex, ey, fist) => {
    const sx = cx + side * (BH + 4), sy = shY + shoulder * 6;
    line(g, [[sx, sy], [ex, ey], [hx, hy]], 62, INK);
    line(g, [[sx, sy], [ex, ey], [hx, hy]], 42, SHIRT);
    // manset + shading hangat sisi lampu
    line(g, [[lerp(ex, hx, 0.72), lerp(ey, hy, 0.72)], [hx, hy]], 44, 'rgba(255,166,88,.28)');
    if (fist) {
      ell(g, hx, hy, 30, 27, SKIN, 11);
      line(g, [[hx - 16, hy - 8], [hx + 14, hy - 12]], 7, 'rgba(90,50,20,.55)');
      line(g, [[hx - 14, hy + 4], [hx + 16, hy]], 7, 'rgba(90,50,20,.55)');
    } else ell(g, hx, hy, 28, 28, SKIN, 10);
  };
  // ayunan lengan berlawanan kaki se-sisi, dengan angkat + siku mengikuti
  // (secondary: tangan tertinggal sedikit dari bahu).
  const swPh = walk ? walk.phase * Math.PI * 2 : 0;
  const swingL = walk ? Math.sin(swPh) * 40 * walk.amp : 0;
  const liftL = walk ? Math.max(0, Math.sin(swPh - 0.5)) * 20 * walk.amp : 0;
  const swingR = walk ? Math.sin(swPh + Math.PI) * 40 * walk.amp : 0;
  const liftR = walk ? Math.max(0, Math.sin(swPh + Math.PI - 0.5)) * 20 * walk.amp : 0;
  arm(-1, cx - BH - 46 + swingL, shY + 208 - liftL,
    cx - BH - 34 + swingL * 0.55, shY + 104 - liftL * 0.4, false);
  // lengan kanan: ayun jalan -> terangkat ragu, siku menekuk, kepal
  const rHx = lerp(cx + BH + 46 + swingR, cx + BH + 88, armRaise);
  const rHy = lerp(shY + 208 - liftR, shY + 96, armRaise);
  const rEx = lerp(cx + BH + 34 + swingR * 0.55, cx + BH + 96, armRaise);
  const rEy = lerp(shY + 104 - liftR * 0.4, shY + 168, armRaise);
  arm(1, rHx, rHy, rEx, rEy, armRaise > 0.35);

  // ---- kepala belakang: rambut + headband melingkar + simpul ----
  const headCy = 238 + bob - shoulder * 8;
  const hx = cx + headTurn * 34;
  g.save();
  g.translate(hx, headCy + 150); g.rotate((o.headTilt || 0) + headTurn * 0.05);
  g.translate(-hx, -(headCy + 150));
  const RX = 215, RY = 195;
  const headPath = () => {
    g.beginPath();
    g.moveTo(hx - RX + 115, headCy - RY);
    g.lineTo(hx + RX - 115, headCy - RY);
    g.quadraticCurveTo(hx + RX, headCy - RY, hx + RX, headCy - RY + 115);
    g.lineTo(hx + RX, headCy + RY - 95);
    g.quadraticCurveTo(hx + RX, headCy + RY, hx + RX - 95, headCy + RY);
    g.lineTo(hx - RX + 95, headCy + RY);
    g.quadraticCurveTo(hx - RX, headCy + RY, hx - RX, headCy + RY - 95);
    g.lineTo(hx - RX, headCy - RY + 115);
    g.quadraticCurveTo(hx - RX, headCy - RY, hx - RX + 115, headCy - RY);
    g.closePath();
  };
  // telinga (sisi menoleh lebih terlihat + pipi sliver 3/4)
  ell(g, hx - RX - 4, headCy + 42, 26, 36, SKIN, 11);
  ell(g, hx + RX + 4 + Math.abs(headTurn) * 10, headCy + 42, 26 + Math.abs(headTurn) * 8, 38, SKIN, 11);
  if (Math.abs(headTurn) > 0.25) {
    const s = Math.sign(headTurn);
    ell(g, hx + s * (RX - 6), headCy + 78, 30, 74, SKIN);
    ell(g, hx + s * (RX - 2), headCy + 108, 20, 13, 'rgba(232,110,95,.55)');
  }
  headPath(); g.fillStyle = HAIR; g.fill();
  g.save(); headPath(); g.clip();
  // tekstur rambut belakang: lengkung halus + highlight senja kanan
  g.strokeStyle = 'rgba(150,200,215,.34)'; g.lineWidth = 10; g.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    g.arc(hx, headCy - 30 + i * 8, 150 - i * 26, Math.PI * 1.12, Math.PI * 1.88);
    g.stroke();
  }
  g.fillStyle = 'rgba(255,166,88,.26)';
  g.beginPath(); g.ellipse(hx + 196, headCy - 10, 58, 180, 0.08, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(70,90,140,.22)';
  g.beginPath(); g.ellipse(hx - 198, headCy + 20, 52, 170, -0.08, 0, Math.PI * 2); g.fill();
  // garis rambut bawah di tengkuk
  g.beginPath();
  g.moveTo(hx - RX, headCy + RY - 58);
  g.quadraticCurveTo(hx, headCy + RY - 6, hx + RX, headCy + RY - 58);
  g.lineTo(hx + RX, headCy + RY + 4); g.lineTo(hx - RX, headCy + RY + 4);
  g.closePath(); g.fillStyle = SKIN; g.fill();
  g.restore();
  headPath(); g.strokeStyle = INK; g.lineWidth = 24; g.lineJoin = 'round'; g.stroke();
  // headband putih melingkari (band belakang, tanpa oval/triangle depan)
  g.save(); headPath(); g.clip();
  g.beginPath(); g.roundRect(hx - RX - 12, headCy - 118, (RX + 12) * 2, 70, 20);
  g.fillStyle = '#ffffff'; g.fill();
  g.strokeStyle = INK; g.lineWidth = 13; g.stroke();
  g.fillStyle = 'rgba(255,166,88,.30)';
  g.fillRect(hx + 96, headCy - 118, RX, 70);
  g.fillStyle = 'rgba(70,90,140,.18)';
  g.fillRect(hx - RX - 12, headCy - 118, 92, 70);
  g.restore();
  // simpul + ekor ikat headband di belakang, bergoyang halus
  const sway = (o.bandSway || 0);
  const knotX = hx + 62 + headTurn * 18, knotY = headCy - 82;
  for (const [dx, len, ang, lagK] of [[-16, 152, -0.26, 1.0], [20, 126, 0.34, 0.72]]) {
    g.save(); g.translate(knotX, knotY); g.rotate(ang + sway * lagK);
    g.beginPath();
    g.moveTo(-24, 0); g.lineTo(24, 0); g.lineTo(16, len); g.lineTo(0, len - 26);
    g.lineTo(-16, len); g.closePath();
    g.fillStyle = '#ffffff'; g.fill();
    g.strokeStyle = INK; g.lineWidth = 10; g.lineJoin = 'round'; g.stroke();
    g.fillStyle = 'rgba(255,166,88,.25)'; g.fillRect(2, 4, 13, len - 24);
    g.restore();
  }
  ell(g, knotX, knotY, 36, 27, '#ffffff', 11);
  g.restore(); // kepala
  g.restore(); // badan lean
  g.restore();
}
