// refstyle.js v2 — gaya referensi "Si Tangan Kosong"-like (opt-in, tidak dipakai
// proyek lama): karakter wajah putih bulat + lengan/kaki stick + ekspresi kuat
// + properti di tangan + simbol emosi + caption karaoke kata-per-kata.
// Semua fungsi murni dari parameter (deterministik, seek per frame aman).
// Ruang desain karakter: 600x1000 (sama seperti kartu kit), kaki di y=975.

const INK = '#141414';
const line = (g, pts, w, col = INK) => {
  g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
};
const ell = (g, x, y, rx, ry, fill, ow = 0) => {
  g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (ow) { g.strokeStyle = INK; g.lineWidth = ow; g.stroke(); }
};
const rr = (g, x, y, w, h, r, fill, ow = 0) => {
  g.beginPath(); g.roundRect(x, y, w, h, r);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (ow) { g.strokeStyle = INK; g.lineWidth = ow; g.stroke(); }
};

/** Simbol emosi di sekitar kepala. kind: '?!' | 'anger' | 'sweat' | 'shock' */
export function emotionSymbol(g, kind, cx, cy, s = 1, t = 0) {
  g.save(); g.translate(cx, cy); g.scale(s, s);
  if (kind === '?!') {
    g.font = '900 92px Arial, sans-serif'; g.textAlign = 'center';
    g.lineWidth = 14; g.strokeStyle = INK; g.strokeText('?!', 0, 0);
    g.fillStyle = '#ffd21f'; g.fillText('?!', 0, 0);
  } else if (kind === 'anger') {
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (0.08 + i * 0.14), r0 = 118, r1 = 158 + (i % 2) * 16;
      line(g, [[Math.cos(a) * r0, -Math.sin(a) * r0 - 30], [Math.cos(a) * r1, -Math.sin(a) * r1 - 30]], 11);
    }
  } else if (kind === 'sweat') {
    for (const [x, y, k] of [[-150, -70, 1], [152, -95, 0.8], [128, -20, 0.6]]) {
      const yy = y + ((t * 60 + k * 40) % 46);
      g.beginPath(); g.moveTo(x, yy - 26 * k);
      g.quadraticCurveTo(x + 17 * k, yy + 8 * k, x, yy + 20 * k);
      g.quadraticCurveTo(x - 17 * k, yy + 8 * k, x, yy - 26 * k);
      g.fillStyle = '#7cc7ff'; g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.stroke();
    }
  } else if (kind === 'shock') {
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2, r0 = 132, r1 = 168;
      line(g, [[Math.cos(a) * r0, Math.sin(a) * r0 - 20], [Math.cos(a) * r1, Math.sin(a) * r1 - 20]], 9);
    }
  }
  g.restore();
}

function face(g, expr, cx, cy, blink = 0) {
  const ex = 52, ey = cy - 6;
  const eye = (x, kind) => {
    if (blink > 0.5 || kind === 'closed') line(g, [[x - 20, ey], [x + 20, ey]], 9);
    else if (kind === 'wide') { ell(g, x, ey, 21, 25, '#fff', 7); ell(g, x, ey + 3, 7, 9, INK); }
    else if (kind === 'dot') ell(g, x, ey, 8, 11, INK);
    else if (kind === 'half') { line(g, [[x - 20, ey - 8], [x + 20, ey - 8]], 9); ell(g, x, ey + 6, 7, 8, INK); }
  };
  const brow = (x, a) => line(g, [[x - 28, ey - 54 + a * 15], [x + 28, ey - 54 - a * 15]], 13);
  const my = cy + 62;
  switch (expr) {
    case 'happy': // mata ^^ + senyum kecil terbuka (close-up referensi)
      for (const sx of [-1, 1]) { g.beginPath(); g.arc(cx + sx * ex, ey + 12, 24, Math.PI * 1.12, Math.PI * 1.88);
        g.strokeStyle = INK; g.lineWidth = 12; g.lineCap = 'round'; g.stroke(); }
      ell(g, cx, my + 2, 22, 15, '#7a1f1f', 8); ell(g, cx, my + 10, 13, 7, '#e26a6a'); break;
    case 'annoyed': eye(cx - ex, 'half'); eye(cx + ex, 'half'); brow(cx - ex, -0.85); brow(cx + ex, 0.85);
      g.beginPath(); for (let i = 0; i <= 20; i++) { const x = cx - 26 + i * 2.6, y = my + 8 + Math.sin(i / 20 * Math.PI * 2.5) * 6; i ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.strokeStyle = INK; g.lineWidth = 10; g.stroke(); break;
    case 'smile': eye(cx - ex, 'dot'); eye(cx + ex, 'dot');
      g.beginPath(); g.arc(cx, my - 16, 34, 0.15 * Math.PI, 0.85 * Math.PI); g.strokeStyle = INK; g.lineWidth = 10; g.stroke(); break;
    case 'confused': eye(cx - ex, 'half'); eye(cx + ex, 'half'); brow(cx - ex, -0.6); brow(cx + ex, 0.6);
      g.beginPath(); for (let i = 0; i <= 24; i++) { const x = cx - 30 + i * 2.5, y = my + Math.sin(i / 24 * Math.PI * 3) * 7; i ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.strokeStyle = INK; g.lineWidth = 9; g.stroke(); break;
    case 'angry': case 'shout': eye(cx - ex, 'dot'); eye(cx + ex, 'dot'); brow(cx - ex, -1.4); brow(cx + ex, 1.4);
      if (expr === 'shout') { ell(g, cx, my + 8, 34, 42, '#7a1f1f', 9); ell(g, cx, my + 30, 20, 14, '#e26a6a'); }
      else line(g, [[cx - 28, my + 14], [cx + 28, my + 2]], 11); break;
    case 'panic': eye(cx - ex, 'wide'); eye(cx + ex, 'wide'); brow(cx - ex, 0.9); brow(cx + ex, -0.9);
      ell(g, cx, my + 10, 20, 24, '#7a1f1f', 8); break;
    case 'sad': eye(cx - ex, 'half'); eye(cx + ex, 'half'); brow(cx - ex, 1); brow(cx + ex, -1);
      g.beginPath(); g.arc(cx, my + 34, 28, 1.15 * Math.PI, 1.85 * Math.PI); g.strokeStyle = INK; g.lineWidth = 10; g.stroke(); break;
    case 'smug': eye(cx - ex, 'half'); eye(cx + ex, 'half');
      g.beginPath(); g.arc(cx + 8, my - 12, 30, 0.1 * Math.PI, 0.7 * Math.PI); g.strokeStyle = INK; g.lineWidth = 10; g.stroke(); break;
    default: eye(cx - ex, 'dot'); eye(cx + ex, 'dot'); line(g, [[cx - 24, my], [cx + 24, my]], 10);
  }
}

/**
 * Gambar karakter referensi. opts:
 *  shirt '#f2c21b', pants '#1d2a52', helmet bool, hair bool, expr,
 *  armL/armR: [dx,dy] posisi tangan relatif bahu (default turun),
 *  legSpread, bob (px), blink 0..1, prop: 'hose'|'cup'|'umbrella'|'bill'|null
 *  (properti di tangan kanan), symbol: '?!'|'anger'|'sweat'|'shock'|null, t detik.
 * Mengembalikan posisi tangan kanan {x,y} (untuk titik asal semprotan dsb).
 */
export function drawRefChar(g, o = {}) {
  const cx = 300, bob = o.bob || 0;
  const hipY = 748 + bob, shY = 552 + bob, headCy = 356 + bob;
  const spread = o.legSpread ?? 46;
  // kaki stick
  line(g, [[cx - 28, hipY], [cx - spread, 970]], 17);
  line(g, [[cx + 28, hipY], [cx + spread, 970]], 17);
  // badan oval (kemeja) + celana
  ell(g, cx, 646 + bob, 140, 134, o.shirt || '#f2c21b', 15);
  g.save(); g.beginPath(); g.ellipse(cx, 646 + bob, 140, 134, 0, 0, Math.PI * 2); g.clip();
  g.fillStyle = o.pants || '#1d2a52'; g.fillRect(cx - 150, 714 + bob, 300, 92);
  g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(cx - 140, 516 + bob, 66, 200); // highlight kiri
  g.fillStyle = 'rgba(0,0,0,.13)'; g.fillRect(cx + 82, 516 + bob, 58, 200);   // bayangan kanan
  if (o.stripes !== false) { g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 5;
    for (let x = cx - 112; x <= cx + 112; x += 30) line(g, [[x, 520 + bob], [x, 714 + bob]], 5, 'rgba(0,0,0,.2)'); }
  g.restore();
  ell(g, cx, 646 + bob, 140, 134, null, 15);
  line(g, [[cx, 532 + bob], [cx, 714 + bob]], 7, 'rgba(0,0,0,.35)');
  for (let i = 0; i < 3; i++) ell(g, cx + 16, 586 + i * 44 + bob, 6, 6, INK);
  // lengan stick + tangan titik
  const hand = (side, v) => {
    const sx = cx + side * 124, sy = shY + 28;
    const hx = sx + (v ? v[0] : side * 66), hy = sy + (v ? v[1] : 150);
    line(g, [[sx, sy], [hx, hy]], 17); ell(g, hx, hy, 19, 19, INK);
    return { x: hx, y: hy };
  };
  const hL = hand(-1, o.armL), hR = hand(1, o.armR);
  // kepala putih bulat
  ell(g, cx, headCy, 160, 150, '#ffffff', 16);
  if (o.helmet) {
    g.beginPath(); g.ellipse(cx, headCy - 36, 164, 118, 0, Math.PI, 0); g.closePath();
    g.fillStyle = '#ffd21f'; g.fill(); g.strokeStyle = INK; g.lineWidth = 14; g.stroke();
    g.save(); g.beginPath(); g.ellipse(cx, headCy - 36, 164, 118, 0, Math.PI, 0); g.clip();
    g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(cx - 150, headCy - 160, 74, 130);
    g.fillStyle = 'rgba(190,120,0,.28)'; g.fillRect(cx + 92, headCy - 160, 72, 130); g.restore();
    rr(g, cx - 190, headCy - 52, 380, 32, 16, '#ffd21f', 13);
    rr(g, cx - 28, headCy - 172, 56, 40, 11, '#f0b90b', 10);
    rr(g, cx - 118, headCy - 96, 30, 26, 6, '#333', 0); // stiker helm
  } else if (o.hair !== false) {
    g.beginPath(); g.ellipse(cx, headCy - 56, 160, 100, 0, Math.PI * 1.02, Math.PI * 1.98);
    g.quadraticCurveTo(cx, headCy - 104, cx - 158, headCy - 60); g.closePath();
    g.fillStyle = '#191919'; g.fill();
    ell(g, cx + 62, headCy - 128, 68, 28, '#2c2c34');
  }
  if (o.headband) { // ikat kepala putih Kang Galih: oval putih + segitiga kecil di tengah
    g.save(); g.beginPath(); g.ellipse(cx, headCy, 160, 150, 0, 0, Math.PI * 2); g.clip();
    rr(g, cx - 165, headCy - 112, 330, 56, 18, '#ffffff', 10);
    g.restore();
    ell(g, cx, headCy - 84, 44, 27, '#ffffff', 9);
    g.beginPath(); g.moveTo(cx, headCy - 100); g.lineTo(cx + 17, headCy - 70);
    g.lineTo(cx - 17, headCy - 70); g.closePath();
    g.fillStyle = INK; g.fill();
  }
  face(g, o.expr || 'neutral', cx, headCy + 30, o.blink || 0);
  if (o.bumps) { // bentol gigitan nyamuk: titik pink di wajah + badan
    for (const [dx, dy, r] of [[-92, 6, 17], [96, 34, 14], [-58, 74, 12], [70, -38, 11],
                               [-84, 268, 15], [88, 310, 13], [40, 238, 11]])
      ell(g, cx + dx, headCy + dy + (dy > 150 ? 0 : 0), r, r * 0.82, '#f28bb4', 5);
  }
  if (o.towel) { // handuk putih di leher (Pak Slamet referensi)
    for (const sx of [-1, 1]) {
      rr(g, cx + sx * 62 - 27, headCy + 118, 54, 128, 12, '#ffffff', 9);
      g.fillStyle = '#d84a4a'; g.fillRect(cx + sx * 62 - 27, headCy + 214, 54, 11);
      g.fillStyle = '#3a7bd5'; g.fillRect(cx + sx * 62 - 27, headCy + 229, 54, 9);
    }
    g.beginPath(); g.arc(cx, headCy + 108, 76, 0.25 * Math.PI, 0.75 * Math.PI);
    g.strokeStyle = INK; g.lineWidth = 10; g.stroke();
  }
  if (o.symbol) emotionSymbol(g, o.symbol, cx + (o.symbol === '?!' ? -168 : 0), headCy - 128, 1, o.t || 0);
  // properti di tangan kanan
  const p = o.prop;
  if (p === 'hose') {
    line(g, [[hR.x - 150, hR.y + 170], [hR.x - 46, hR.y + 66], [hR.x, hR.y]], 21, '#1e9e4a');
    line(g, [[hR.x - 150, hR.y + 162], [hR.x - 46, hR.y + 58], [hR.x, hR.y - 6]], 7, '#5ed47e');
    line(g, [[hR.x, hR.y], [hR.x + 44, hR.y - 14]], 15, '#37474f');
  } else if (p === 'cup') {
    rr(g, hR.x - 6, hR.y - 34, 54, 46, 8, '#263238', 8);
    g.beginPath(); g.arc(hR.x + 56, hR.y - 12, 15, -1.2, 1.2); g.strokeStyle = INK; g.lineWidth = 8; g.stroke();
    line(g, [[hR.x + 12, hR.y - 52], [hR.x + 8, hR.y - 78]], 6, 'rgba(90,90,90,.7)');
    line(g, [[hR.x + 30, hR.y - 52], [hR.x + 34, hR.y - 78]], 6, 'rgba(90,90,90,.7)');
  } else if (p === 'umbrella') {
    line(g, [[hR.x, hR.y + 60], [hR.x, hR.y - 300]], 11);
    g.beginPath(); g.ellipse(hR.x, hR.y - 296, 215, 96, 0, Math.PI, 0); g.closePath();
    g.fillStyle = '#2456c8'; g.fill(); g.strokeStyle = INK; g.lineWidth = 12; g.stroke();
    for (const dx of [-140, -70, 0, 70, 140]) line(g, [[hR.x, hR.y - 388], [hR.x + dx, hR.y - 300]], 5, 'rgba(0,0,0,.3)');
  } else if (p === 'drill') { // bor tanah (auger): gagang T + ulir spiral ke bawah
    line(g, [[hR.x - 62, hR.y - 26], [hR.x + 62, hR.y - 26]], 17, '#7a4a26');
    line(g, [[hR.x, hR.y - 26], [hR.x, hR.y + 210]], 13, '#455a64');
    g.strokeStyle = '#78909c'; g.lineWidth = 11; g.lineCap = 'round';
    g.beginPath();
    for (let i = 0; i <= 40; i++) {
      const yy = hR.y + 6 + i * 5.1, xx = hR.x + Math.sin(i / 40 * Math.PI * 7) * 30;
      i ? g.lineTo(xx, yy) : g.moveTo(xx, yy);
    }
    g.stroke();
    g.beginPath(); g.moveTo(hR.x - 16, hR.y + 210); g.lineTo(hR.x + 16, hR.y + 210);
    g.lineTo(hR.x, hR.y + 248); g.closePath(); g.fillStyle = '#37474f'; g.fill();
  } else if (p === 'leaves') { // keranjang daun kering
    g.beginPath(); g.moveTo(hR.x - 58, hR.y - 6); g.lineTo(hR.x + 58, hR.y - 6);
    g.lineTo(hR.x + 42, hR.y + 78); g.lineTo(hR.x - 42, hR.y + 78); g.closePath();
    g.fillStyle = '#a9743c'; g.fill(); g.strokeStyle = INK; g.lineWidth = 9; g.stroke();
    for (const [dx, dy, col] of [[-34, -22, '#c98a2d'], [0, -34, '#e0a83c'], [34, -22, '#b57724'], [-16, -12, '#8a9a3c'], [18, -14, '#d98e2b']])
      ell(g, hR.x + dx, hR.y + dy, 26, 15, col, 6);
  } else if (p === 'spray') { // kaleng insektisida semprot
    g.save(); g.translate(hR.x, hR.y); g.rotate(-0.5);
    rr(g, -34, -150, 68, 158, 14, '#e53935', 9);
    rr(g, -34, -104, 68, 62, 6, '#fff3e0');
    g.fillStyle = '#b71c1c'; g.font = '900 25px Arial'; g.textAlign = 'center';
    g.fillText('ANTI', 0, -76); g.fillText('NYAMUK', 0, -50);
    rr(g, -16, -182, 32, 34, 6, '#37474f', 7);
    rr(g, 8, -196, 52, 20, 8, '#37474f', 7); // nosel
    g.restore();
  } else if (p === 'jar') { // toples kaca (o.jarFish = ada ikan di dalamnya)
    g.save(); g.translate(hR.x, hR.y);
    rr(g, -58, -128, 116, 140, 18, 'rgba(190,230,245,.55)', 9);
    rr(g, -58, -52, 116, 64, 14, 'rgba(80,180,230,.65)');
    rr(g, -64, -146, 128, 24, 10, '#c62828', 8);
    if (o.jarFish) for (const [dx, dy, col, fl] of [[-22, -26, '#ff8f2b', 1], [24, -40, '#3a7bd5', -1]]) {
      ell(g, dx, dy, 24, 13, col, 5);
      g.beginPath(); g.moveTo(dx - fl * 22, dy); g.lineTo(dx - fl * 44, dy - 15);
      g.lineTo(dx - fl * 44, dy + 15); g.closePath(); g.fillStyle = col; g.fill();
      g.strokeStyle = INK; g.lineWidth = 5; g.stroke();
      ell(g, dx + fl * 13, dy - 3, 4, 4, INK);
    }
    g.restore();
  } else if (p === 'bill') {
    g.save(); g.translate(hR.x + 8, hR.y - 96); g.rotate(0.05);
    rr(g, 0, 0, 118, 158, 8, '#ffffff', 9);
    rr(g, 0, 0, 118, 34, 8, '#d32f2f');
    g.fillStyle = '#fff'; g.font = '900 24px Arial'; g.textAlign = 'center'; g.fillText('PDAM', 59, 26);
    g.fillStyle = '#d32f2f'; g.font = '900 52px Arial'; g.fillText('3X!', 59, 104);
    g.fillStyle = '#888'; g.font = '700 17px Arial'; g.fillText('tagihan naik', 59, 136);
    g.restore();
  }
  return { handL: hL, handR: hR, head: { x: cx, y: headCy } };
}

/**
 * Caption karaoke kata-per-kata di bawah frame (gaya referensi):
 * teks putih outline hitam, kata aktif kuning. words: array string,
 * active: indeks kata aktif (float boleh; dibulatkan ke bawah).
 */
export function karaoke(g, W, H, words, active, y = null, size = 66) {
  if (!words || !words.length) return;
  g.save();
  g.font = `900 ${size}px Arial, sans-serif`; g.textAlign = 'left'; g.textBaseline = 'middle';
  const gap = size * 0.34;
  const widths = words.map((w) => g.measureText(w).width);
  const total = widths.reduce((a, b) => a + b, 0) + gap * (words.length - 1);
  const scale = Math.min(1, (W * 0.92) / total);
  g.translate(W / 2, y ?? H * 0.785); g.scale(scale, scale);
  let x = -total / 2;
  words.forEach((w, i) => {
    g.lineWidth = 16; g.strokeStyle = 'rgba(0,0,0,.94)'; g.lineJoin = 'round';
    g.strokeText(w, x, 0);
    g.fillStyle = i === Math.floor(active) ? '#ffd21f' : '#ffffff';
    g.fillText(w, x, 0);
    x += widths[i] + gap;
  });
  g.restore();
}

/** Plang teks terbaca (warung dll) sebagai canvas untuk tekstur 3D. */
export function signCanvas(lines, { w = 1024, h = 256, bg = '#1e5c2e', fg = '#fff7d6', sub = '#ffe082' } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = fg; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28);
  g.textAlign = 'center';
  g.fillStyle = fg; g.font = `900 ${lines[1] ? h * 0.42 : h * 0.52}px Arial`;
  g.fillText(lines[0], w / 2, lines[1] ? h * 0.52 : h * 0.66);
  if (lines[1]) { g.fillStyle = sub; g.font = `700 ${h * 0.2}px Arial`; g.fillText(lines[1], w / 2, h * 0.84); }
  return c;
}

// ---------- siap produksi (2026-12-12): label pojok, kartu akhir, karaoke VO ----------

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp01(t), 3);
const backOut = (t, s = 1.7) => { t = clamp01(t); return 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2); };

/**
 * Label pojok ala referensi/Si Tangan Kosong: pil lokasi/waktu di pojok atas.
 * Ganti per adegan cukup dengan memanggil ulang dengan text berbeda dan
 * progress = (frame - frameMulaiAdegan) / 12 (slide+fade masuk ~0,4 dtk).
 * opts: text (wajib), sub (baris kecil, mis. jam), icon ('pin'|'clock'|'sun'|
 * 'moon'|null), side 'left'|'right', progress 0..1, accent warna garis.
 */
export function cornerLabel(g, W, H, o = {}) {
  if (!o.text) return;
  const p = easeOut(o.progress ?? 1);
  if (p <= 0) return;
  g.save();
  g.font = '900 54px Arial, sans-serif'; g.textBaseline = 'middle';
  const tw = g.measureText(o.text).width;
  g.font = '700 36px Arial, sans-serif';
  const sw = o.sub ? g.measureText(o.sub).width : 0;
  const iconW = o.icon ? 58 : 0;
  const bw = Math.max(tw, sw) + iconW + 86, bh = o.sub ? 138 : 96;
  const x0 = o.side === 'right' ? W - 44 - bw : 44, y0 = 54;
  const dx = (o.side === 'right' ? 1 : -1) * (1 - p) * (bw * 0.55);
  g.globalAlpha = p;
  g.translate(dx, 0);
  // bayangan + pil gelap transparan + garis aksen kuning
  rr(g, x0 + 6, y0 + 8, bw, bh, 26, 'rgba(0,0,0,.35)');
  rr(g, x0, y0, bw, bh, 26, 'rgba(16,24,32,.82)', 5);
  rr(g, x0, y0, 18, bh, 9, o.accent || '#ffd21f');
  let tx = x0 + 44;
  if (o.icon) {
    const ix = tx + 22, iy = y0 + bh / 2;
    g.strokeStyle = '#ffd21f'; g.fillStyle = '#ffd21f'; g.lineWidth = 7; g.lineCap = 'round';
    if (o.icon === 'pin') {
      g.beginPath(); g.arc(ix, iy - 12, 19, Math.PI * 0.85, Math.PI * 2.15);
      g.lineTo(ix, iy + 30); g.closePath(); g.fill();
      ell(g, ix, iy - 12, 8, 8, 'rgba(16,24,32,.9)');
    } else if (o.icon === 'clock') {
      g.beginPath(); g.arc(ix, iy, 24, 0, Math.PI * 2); g.stroke();
      line(g, [[ix, iy], [ix, iy - 15]], 7, '#ffd21f');
      line(g, [[ix, iy], [ix + 12, iy + 6]], 7, '#ffd21f');
    } else if (o.icon === 'sun') {
      ell(g, ix, iy, 15, 15, '#ffd21f');
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2;
        line(g, [[ix + Math.cos(a) * 22, iy + Math.sin(a) * 22],
                 [ix + Math.cos(a) * 31, iy + Math.sin(a) * 31]], 6, '#ffd21f'); }
    } else if (o.icon === 'moon') {
      g.beginPath(); g.arc(ix, iy, 23, Math.PI * 0.35, Math.PI * 1.65); g.fill();
      g.beginPath(); g.arc(ix + 13, iy - 6, 19, 0, Math.PI * 2);
      g.fillStyle = 'rgba(16,24,32,.92)'; g.fill();
    }
    tx += iconW;
  }
  g.textAlign = 'left';
  g.font = '900 54px Arial, sans-serif'; g.fillStyle = '#ffffff';
  g.fillText(o.text, tx, o.sub ? y0 + 46 : y0 + bh / 2 + 2);
  if (o.sub) {
    g.font = '700 36px Arial, sans-serif'; g.fillStyle = '#ffe082';
    g.fillText(o.sub, tx, y0 + 100);
  }
  g.restore();
}

/**
 * Kelompokkan words.json dari timing.py ([{w,s,e}] detik) jadi frasa karaoke:
 * putus di tanda baca akhir, jeda > gap detik, atau maxWords kata.
 */
export function makePhrases(words, { maxWords = 6, gap = 0.45 } = {}) {
  const phrases = []; let cur = [];
  const flush = () => { if (cur.length) phrases.push(cur); cur = []; };
  for (let i = 0; i < (words || []).length; i++) {
    cur.push(words[i]);
    const next = words[i + 1];
    if (/[.!?…]["”']?$/.test(words[i].w) || cur.length >= maxWords ||
        (next && next.s - words[i].e > gap)) flush();
  }
  flush();
  return phrases;
}

/**
 * Caption karaoke mengikuti timing voiceover (words.json dari timing.py).
 * t = detik VO saat ini (frame/30). Kata aktif = kata terakhir yang sudah
 * mulai; kuning. Frasa tampil dari 0,05 dtk sebelum kata pertama sampai
 * 0,3 dtk sesudah kata terakhir. Kembalikan frasa aktif atau null.
 * phrases boleh hasil makePhrases(words) (cache di luar renderFrame).
 */
export function karaokeTimed(g, W, H, words, t, phrases = null, opts = {}) {
  if (!words || !words.length) return null;
  const ph = phrases || makePhrases(words, opts);
  for (const p of ph) {
    if (t >= p[0].s - 0.05 && t <= p[p.length - 1].e + 0.3) {
      let active = 0;
      p.forEach((w, i) => { if (t >= w.s) active = i; });
      karaoke(g, W, H, p.map((w) => w.w), active, opts.y ?? null, opts.size ?? 66);
      return p;
    }
  }
  return null;
}

/**
 * Kartu akhir gaya v2 (langit sore hangat, gunung berlapis, siluet rumah
 * atap merah, karakter tengah). mode 'bersambung' (default) atau 'tamat'
 * untuk video tuntas; title/sub bisa diganti. progress 0..1 untuk animasi
 * masuk (teks pop back.out, karakter naik) — murni fungsi frame:
 * progress = (frame - frameMulaiKartu) / 24. char: opts drawRefChar.
 */
export function endCard(g, W, H, o = {}) {
  const p = clamp01(o.progress ?? 1);
  const mode = o.mode || 'bersambung';
  const title = o.title || (mode === 'tamat' ? 'TAMAT' : 'BERSAMBUNG');
  const sub = o.sub ?? (mode === 'tamat' ? 'Sampai jumpa di cerita berikutnya!' : 'Lanjut di episode berikutnya…');
  g.save();
  // langit sore 3-stop
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#2c4a7d'); sky.addColorStop(0.42, '#e2703a');
  sky.addColorStop(0.72, '#ffb37a'); sky.addColorStop(1, '#ffd9a0');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  // matahari rendah + halo
  const sunY = H * 0.60;
  const halo = g.createRadialGradient(W / 2, sunY, 40, W / 2, sunY, 460);
  halo.addColorStop(0, 'rgba(255,236,180,.95)'); halo.addColorStop(1, 'rgba(255,180,90,0)');
  g.fillStyle = halo; g.fillRect(0, 0, W, H);
  ell(g, W / 2, sunY, 128, 128, '#fff3c4');
  // gunung berlapis
  const ridge = (baseY, amp, col, seed) => {
    g.fillStyle = col; g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 36) {
      const y = baseY - Math.abs(Math.sin(x * 0.004 + seed)) * amp
                     - Math.sin(x * 0.011 + seed * 2) * amp * 0.3;
      g.lineTo(x, y);
    }
    g.lineTo(W, H); g.closePath(); g.fill();
  };
  ridge(H * 0.70, 210, 'rgba(74,90,120,.75)', 1.7);
  ridge(H * 0.78, 150, 'rgba(52,74,66,.9)', 4.2);
  // tanah + siluet rumah atap merah + pohon
  g.fillStyle = '#2e4a34'; g.fillRect(0, H * 0.86, W, H * 0.14);
  const houseSil = (x, s, wall, roof) => {
    const y = H * 0.885;
    g.fillStyle = wall; g.fillRect(x, y - 120 * s, 190 * s, 120 * s);
    g.fillStyle = roof; g.beginPath();
    g.moveTo(x - 26 * s, y - 118 * s); g.lineTo(x + 95 * s, y - 208 * s);
    g.lineTo(x + 216 * s, y - 118 * s); g.closePath(); g.fill();
    g.fillStyle = '#ffe082'; g.fillRect(x + 34 * s, y - 84 * s, 36 * s, 40 * s);
    g.fillRect(x + 118 * s, y - 84 * s, 36 * s, 40 * s);
  };
  houseSil(36, 0.92, '#5a4632', '#a03a20');
  houseSil(W - 252, 1.05, '#4c3c2c', '#8f3319');
  houseSil(W / 2 - 320, 0.62, '#66503a', '#b04424');
  for (const [x, s] of [[268, 1], [W - 300, 0.85], [96, 0.7]]) {
    g.fillStyle = '#3a2c1e'; g.fillRect(x - 9 * s, H * 0.885 - 120 * s, 18 * s, 120 * s);
    ell(g, x, H * 0.885 - 168 * s, 86 * s, 74 * s, '#24402c');
    ell(g, x - 52 * s, H * 0.885 - 128 * s, 56 * s, 48 * s, '#2c4f36');
    ell(g, x + 54 * s, H * 0.885 - 132 * s, 58 * s, 50 * s, '#2c4f36');
  }
  // karakter tengah naik masuk
  const rise = easeOut(p);
  g.save();
  const cs = 0.92;
  g.translate(W / 2 - 300 * cs, H * 0.885 - 975 * cs + (1 - rise) * 130);
  g.scale(cs, cs);
  drawRefChar(g, o.char || { helmet: true, towel: true, shirt: '#5d7a52', expr: 'happy',
                             armR: [128, -118], armL: [-96, 96], legSpread: 56 });
  g.restore();
  // judul pop
  const pop = backOut(p);
  g.save();
  g.translate(W / 2, H * 0.205); g.scale(Math.max(0.01, pop), Math.max(0.01, pop));
  g.globalAlpha = clamp01(p * 2.2);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  let size = 148;
  g.font = `900 ${size}px Arial, sans-serif`;
  while (g.measureText(title).width > W * 0.92 && size > 60) {
    size -= 8; g.font = `900 ${size}px Arial, sans-serif`;
  }
  g.lineJoin = 'round'; g.lineWidth = 26; g.strokeStyle = INK;
  g.strokeText(title, 0, 0);
  g.fillStyle = '#ffd21f'; g.fillText(title, 0, 0);
  g.restore();
  if (sub) {
    g.save(); g.globalAlpha = clamp01((p - 0.35) * 2.4);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 56px Arial, sans-serif'; g.lineJoin = 'round';
    g.lineWidth = 15; g.strokeStyle = 'rgba(0,0,0,.9)';
    g.strokeText(sub, W / 2, H * 0.295);
    g.fillStyle = '#ffffff'; g.fillText(sub, W / 2, H * 0.295);
    g.restore();
  }
  g.restore();
}
