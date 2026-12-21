// Tekstur canvas prosedural set tes Roamwright Desa Kemang v3.
// Semua digambar kode (tanpa aset luar), deterministik dari seed tetap.
// V3: resolusi naik, bumpMap dari luminansi kanvas yang sama, variasi
// per papan/genteng, label barang terbaca, sachet bergerigi mengilap.
import * as THREE from 'three';

const texCache = new Map();
function cached(key, make) {
  if (!texCache.has(key)) texCache.set(key, make());
  return texCache.get(key);
}
function canvasTex(w, h, draw, rx = 1, ry = 1, bump = false, aniso = 8) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.anisotropy = aniso;
  if (bump) { // bump dari luminansi gambar yang sama; objek jauh cukup 256
    const bw = Math.min(bump === true ? 512 : bump, w), bh = Math.round(h * bw / w);
    const bc = document.createElement('canvas'); bc.width = bw; bc.height = bh;
    const bg = bc.getContext('2d'); bg.drawImage(c, 0, 0, bw, bh);
    const img = bg.getImageData(0, 0, bw, bh), d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      const v = Math.max(0, Math.min(255, (lum - 110) * 1.7 + 128));
      d[i] = d[i + 1] = d[i + 2] = v;
    }
    bg.putImageData(img, 0, 0);
    const bt = new THREE.CanvasTexture(bc);
    bt.wrapS = bt.wrapT = THREE.RepeatWrapping; bt.repeat.set(rx, ry);
    bt.anisotropy = aniso;
    t.userData.bump = bt;
  }
  return t;
}
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function shade(hex, v) {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map(x => Math.max(0, Math.min(255, Math.round(x * v))));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}
function mix(hexA, hexB, t) {
  const a = parseInt(hexA.slice(1), 16), b = parseInt(hexB.slice(1), 16);
  const c = [0, 8, 16].map(s => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t));
  return `rgb(${c[2]},${c[1]},${c[0]})`;
}

// Dinding papan vertikal: tiap papan beda rona (sebagian kelabu lapuk),
// sambungan ujung berselang, serat halus, mata kayu, paku, noda lembap.
function plankTextureRaw(base = '#8a6844', dark = '#6e5133', seed = 7) {
  return canvasTex(1024, 1024, (g, w, h) => {
    const r = rng(seed); const pw = 128;
    for (let x = 0; x < w; x += pw) {
      const weather = r() < 0.28 ? 0.35 + r() * 0.4 : r() * 0.15; // papan lapuk kelabu
      const col = mix(base, '#8d8578', weather);
      const v = 0.82 + r() * 0.36;
      g.fillStyle = shade(col.startsWith('#') ? col : base, 1);
      g.fillStyle = col; g.globalAlpha = 1; g.fillRect(x, 0, pw, h);
      g.fillStyle = `rgba(${v < 1 ? '30,20,10' : '255,238,210'},${Math.abs(v - 1) * 0.55})`;
      g.fillRect(x, 0, pw, h);
      // gradasi melintang papan: tengah terang, tepi gelap (bentuk papan)
      const grad = g.createLinearGradient(x, 0, x + pw, 0);
      grad.addColorStop(0, 'rgba(24,15,7,0.42)'); grad.addColorStop(0.14, 'rgba(24,15,7,0)');
      grad.addColorStop(0.55, 'rgba(255,240,214,0.07)'); grad.addColorStop(1, 'rgba(24,15,7,0.30)');
      g.fillStyle = grad; g.fillRect(x, 0, pw, h);
      g.fillStyle = 'rgba(18,11,5,0.85)'; g.fillRect(x, 0, 4, h); // celah antar papan
      g.fillStyle = 'rgba(255,235,200,0.13)'; g.fillRect(x + 4, 0, 3, h);
      for (let i = 0; i < 44; i++) { // serat kayu halus
        g.strokeStyle = `rgba(52,34,16,${0.04 + r() * 0.11})`; g.lineWidth = 0.8 + r() * 1.7;
        const gx = x + 8 + r() * (pw - 16); g.beginPath(); g.moveTo(gx, -10);
        g.bezierCurveTo(gx + r() * 8 - 4, h * 0.33, gx + r() * 8 - 4, h * 0.66, gx + r() * 6 - 3, h + 10);
        g.stroke();
      }
      for (let i = 0; i < 10; i++) { // serat terang
        g.strokeStyle = `rgba(232,205,165,${0.05 + r() * 0.08})`; g.lineWidth = 1 + r() * 2;
        const gx = x + 8 + r() * (pw - 16); g.beginPath(); g.moveTo(gx, 0);
        g.lineTo(gx + r() * 6 - 3, h); g.stroke();
      }
      if (r() < 0.75) { // mata kayu berlingkar
        const kx = x + 24 + r() * (pw - 48), ky = r() * h;
        for (let ring = 4; ring > 0; ring--) {
          g.strokeStyle = `rgba(46,29,14,${0.14 + ring * 0.07})`; g.lineWidth = 2;
          g.beginPath(); g.ellipse(kx, ky, ring * 4.6, ring * 6.4, 0, 0, 7); g.stroke();
        }
        g.fillStyle = 'rgba(38,23,11,0.9)';
        g.beginPath(); g.ellipse(kx, ky, 5, 7.5, 0, 0, 7); g.fill();
      }
      // sambungan ujung papan (butt joint) berselang + paku di sambungan
      const jy = ((x / pw) % 3) * h / 3 + r() * 120;
      g.fillStyle = 'rgba(20,12,6,0.65)'; g.fillRect(x + 2, jy, pw - 4, 4);
      g.fillStyle = 'rgba(255,238,210,0.10)'; g.fillRect(x + 2, jy + 4, pw - 4, 3);
      for (const py of [jy - 22, jy + 26, 30, h - 30]) {
        g.fillStyle = 'rgba(26,20,16,0.9)';
        g.beginPath(); g.arc(x + pw / 2, ((py % h) + h) % h, 3.4, 0, 7); g.fill();
        g.fillStyle = 'rgba(200,190,175,0.5)';
        g.beginPath(); g.arc(x + pw / 2 - 1, ((py % h) + h) % h - 1, 1.2, 0, 7); g.fill();
      }
      if (r() < 0.5) { // garis noda air menurun
        const sx = x + 14 + r() * (pw - 28);
        const sg = g.createLinearGradient(0, 0, 0, h);
        sg.addColorStop(0, 'rgba(34,26,16,0.30)'); sg.addColorStop(1, 'rgba(34,26,16,0)');
        g.fillStyle = sg; g.fillRect(sx, 0, 5 + r() * 9, h * (0.4 + r() * 0.6));
      }
    }
    const grad = g.createLinearGradient(0, h * 0.7, 0, h); // lembap bawah
    grad.addColorStop(0, 'rgba(28,22,13,0)'); grad.addColorStop(1, 'rgba(28,22,13,0.5)');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { // bintik kotor halus
      g.fillStyle = `rgba(30,22,13,${r() * 0.16})`;
      g.fillRect(r() * w, h * 0.55 + r() * h * 0.45, 2 + r() * 7, 2 + r() * 4);
    }
  }, 1, 1, true);
}

// Genteng tanah liat: ubin individual berirama, punggung terang, bayangan
// baris, sebagian gelap/pecah/berlumut, bintik tanah.
function tileTextureRaw(seed = 11) {
  return canvasTex(1024, 1024, (g, w, h) => {
    const r = rng(seed); const tw = 128, th = 116;
    g.fillStyle = '#4a2a1a'; g.fillRect(0, 0, w, h);
    for (let row = 0; row * th < h + th; row++) {
      const off = (row % 2) * tw / 2;
      for (let col = -1; col * tw < w + tw; col++) {
        const x = col * tw + off, y = row * th;
        const kind = r();
        const v = kind < 0.1 ? 0.55 + r() * 0.15 : 0.8 + r() * 0.5; // sebagian gelap
        const baseC = kind < 0.08 ? '#7a5a44' : '#a55a3c';
        const grad = g.createLinearGradient(x, 0, x + tw, 0);
        grad.addColorStop(0, shade('#6e3a28', v * 0.8));
        grad.addColorStop(0.38, shade(baseC, v * 1.12));
        grad.addColorStop(0.55, shade(baseC, v));
        grad.addColorStop(1, shade('#5d2f1f', v * 0.85));
        g.fillStyle = grad;
        g.beginPath(); g.moveTo(x + 3, y - 6); g.lineTo(x + tw - 3, y - 6);
        g.lineTo(x + tw - 9, y + th); g.quadraticCurveTo(x + tw / 2, y + th + 16, x + 9, y + th);
        g.closePath(); g.fill();
        // garis punggung ubin + kilau tipis
        g.strokeStyle = `rgba(255,214,170,${0.10 + r() * 0.14})`; g.lineWidth = 5;
        g.beginPath(); g.moveTo(x + tw * 0.42, y); g.lineTo(x + tw * 0.44, y + th - 8); g.stroke();
        g.strokeStyle = 'rgba(40,20,10,0.35)'; g.lineWidth = 3;
        g.beginPath(); g.moveTo(x + tw * 0.62, y); g.lineTo(x + tw * 0.6, y + th - 8); g.stroke();
        // bayangan baris di bawah ubin
        const sh = g.createLinearGradient(0, y + th - 18, 0, y + th + 10);
        sh.addColorStop(0, 'rgba(24,12,6,0)'); sh.addColorStop(1, 'rgba(24,12,6,0.62)');
        g.fillStyle = sh; g.fillRect(x, y + th - 18, tw, 28);
        if (r() < 0.2) { // lumut
          for (let i = 0; i < 5; i++) {
            g.fillStyle = `rgba(84,104,56,${0.14 + r() * 0.22})`;
            g.beginPath(); g.ellipse(x + r() * tw, y + r() * th, 7 + r() * 20, 5 + r() * 11, r(), 0, 7); g.fill();
          }
        }
        if (r() < 0.07) { // retak rambut
          g.strokeStyle = 'rgba(30,16,8,0.55)'; g.lineWidth = 2;
          let cx = x + r() * tw, cy = y + 8; g.beginPath(); g.moveTo(cx, cy);
          for (let s = 0; s < 4; s++) { cx += r() * 22 - 11; cy += th / 4; g.lineTo(cx, cy); }
          g.stroke();
        }
        for (let i = 0; i < 16; i++) { // bintik tanah liat
          g.fillStyle = `rgba(${r() < 0.5 ? '52,28,16' : '226,180,140'},${r() * 0.18})`;
          g.fillRect(x + r() * tw, y + r() * th, 2 + r() * 4, 2 + r() * 3);
        }
      }
    }
  }, 5, 3, true);
}

// Jalan tanah: bercak besar lembut + butir halus, bekas roda bertepi
// terang, kerikil bervariasi, bercak lembap. Repeat diturunkan agar
// pola tidak terbaca berulang.
function roadTextureRaw(seed = 23) {
  return canvasTex(1024, 1024, (g, w, h) => {
    const r = rng(seed);
    g.fillStyle = '#846e50'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { // bercak besar nada tanah
      g.fillStyle = `rgba(${pickC(r, ['138,114,82', '116,94,66', '150,126,92', '104,86,60'])},${0.12 + r() * 0.16})`;
      g.beginPath(); g.ellipse(r() * w, r() * h, 60 + r() * 190, 40 + r() * 120, r() * 3, 0, 7); g.fill();
    }
    for (const fx of [0.30, 0.70]) { // bekas roda: cekung gelap beruas, tidak lurus rel
      for (let seg = 0; seg < 26; seg++) {
        const y0 = seg * h / 26, hh = h / 26;
        const wob = Math.sin(seg * 1.7 + fx * 9) * 7; // jalur roda bergelombang halus
        const rut = g.createLinearGradient(w * (fx - 0.075) + wob, 0, w * (fx + 0.075) + wob, 0);
        const a = 0.55 + r() * 0.45;
        rut.addColorStop(0, 'rgba(66,50,32,0)');
        rut.addColorStop(0.25, `rgba(66,50,32,${0.20 * a})`);
        rut.addColorStop(0.5, `rgba(54,40,25,${0.32 * a})`);
        rut.addColorStop(0.75, `rgba(66,50,32,${0.20 * a})`);
        rut.addColorStop(1, 'rgba(66,50,32,0)');
        g.fillStyle = rut; g.fillRect(w * (fx - 0.075) + wob, y0, w * 0.15, hh + 1);
      }
      for (let i = 0; i < 130; i++) { // goresan di dalam bekas roda
        g.strokeStyle = `rgba(48,36,22,${0.08 + r() * 0.16})`; g.lineWidth = 1.5 + r() * 2.5;
        const gx = w * fx + (r() - 0.5) * w * 0.1, gy = r() * h;
        g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx + r() * 6 - 3, gy + 26 + r() * 60); g.stroke();
      }
    }
    for (let i = 0; i < 5200; i++) { // butir halus
      g.fillStyle = `rgba(${pickC(r, ['160,138,102', '122,100,70', '176,154,116', '96,78,54'])},${0.25 + r() * 0.5})`;
      g.fillRect(r() * w, r() * h, 1.5 + r() * 3.5, 1.2 + r() * 2.6);
    }
    for (let i = 0; i < 260; i++) { // kerikil berbayang
      const x = r() * w, y = r() * h, s = 2.5 + r() * 6;
      g.fillStyle = 'rgba(50,38,24,0.45)';
      g.beginPath(); g.ellipse(x + 1.5, y + 2, s, s * 0.66, r() * 3, 0, 7); g.fill();
      g.fillStyle = shade(pickC(r, ['#a89a80', '#94876e', '#b8ab90', '#7d7260']), 0.75 + r() * 0.55);
      g.beginPath(); g.ellipse(x, y, s, s * 0.66, r() * 3, 0, 7); g.fill();
    }
    for (let i = 0; i < 16; i++) { // lembap gelap, gradasi lembut bukan polkadot
      const x = r() * w, y = r() * h, rad = 60 + r() * 130;
      const grad = g.createRadialGradient(x, y, 4, x, y, rad);
      grad.addColorStop(0, `rgba(54,43,28,${0.10 + r() * 0.10})`);
      grad.addColorStop(1, 'rgba(54,43,28,0)');
      g.fillStyle = grad;
      g.save(); g.translate(x, y); g.scale(1, 0.55); g.translate(-x, -y);
      g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); g.restore();
    }
    for (let i = 0; i < 240; i++) { // rumput kering tersebar di tengah jalan
      g.strokeStyle = `rgba(150,138,92,${0.2 + r() * 0.3})`; g.lineWidth = 1.6;
      const x = w * (0.44 + r() * 0.12), y = r() * h;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 10 - 5, y - 7 - r() * 9); g.stroke();
    }
  }, 1, 16, true);
}
function pickC(r, a) { return a[Math.floor(r() * a.length)]; }

// Halaman rumput/tanah.
function yardTextureRaw(seed = 31) {
  return canvasTex(512, 512, (g, w, h) => {
    const r = rng(seed);
    g.fillStyle = '#57663d'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 110; i++) {
      g.fillStyle = `rgba(${pickC(r, ['96,112,66', '78,94,54', '108,124,76', '70,86,50'])},${0.14 + r() * 0.18})`;
      g.beginPath(); g.ellipse(r() * w, r() * h, 50 + r() * 160, 34 + r() * 100, r() * 3, 0, 7); g.fill();
    }
    for (let i = 0; i < 26; i++) { // tanah telanjang
      g.fillStyle = `rgba(120,98,66,${0.2 + r() * 0.32})`;
      g.beginPath(); g.ellipse(r() * w, r() * h, 26 + r() * 85, 16 + r() * 48, r() * 3, 0, 7); g.fill();
    }
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = `rgba(${pickC(r, ['110,130,78', '86,104,60', '126,144,88'])},${0.3 + r() * 0.45})`;
      g.fillRect(r() * w, r() * h, 2 + r() * 5, 1.6 + r() * 3.4);
    }
    g.lineWidth = 1.7;
    for (let i = 0; i < 650; i++) {
      g.strokeStyle = `rgba(${pickC(r, ['128,150,90', '104,126,72', '90,110,62'])},${0.35 + r() * 0.4})`;
      const x = r() * w, y = r() * h;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 7 - 3.5, y - 6 - r() * 10); g.stroke();
    }
  }, 8, 11, 256, 4);
}

// Beton teras: agregat, sambungan pelat, retak, noda, tepi aus.
function concreteTextureRaw(seed = 41) {
  return canvasTex(512, 512, (g, w, h) => {
    const r = rng(seed);
    g.fillStyle = '#968b78'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) {
      g.fillStyle = `rgba(${pickC(r, ['164,152,132', '142,132,112', '176,164,144'])},${0.12 + r() * 0.16})`;
      g.beginPath(); g.ellipse(r() * w, r() * h, 30 + r() * 100, 20 + r() * 64, r() * 3, 0, 7); g.fill();
    }
    for (let i = 0; i < 5200; i++) {
      g.fillStyle = `rgba(${pickC(r, ['178,166,146', '132,122,104', '196,184,162', '110,102,86'])},${0.3 + r() * 0.5})`;
      g.fillRect(r() * w, r() * h, 1.6 + r() * 4, 1.4 + r() * 3);
    }
    g.strokeStyle = 'rgba(66,58,46,0.55)'; g.lineWidth = 3; // sambungan pelat
    g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
    g.strokeStyle = 'rgba(220,208,188,0.25)'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(w / 2 + 3, 0); g.lineTo(w / 2 + 3, h); g.moveTo(0, h / 2 + 3); g.lineTo(w, h / 2 + 3); g.stroke();
    g.strokeStyle = 'rgba(64,56,44,0.5)';
    for (let i = 0; i < 9; i++) { // retak rambut menjalar
      g.lineWidth = 0.9 + r() * 1.1;
      let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y);
      for (let s = 0; s < 7; s++) { x += r() * 52 - 26; y += r() * 52 - 26; g.lineTo(x, y); }
      g.stroke();
    }
    for (let i = 0; i < 12; i++) { // noda lembap/minyak
      g.fillStyle = `rgba(70,60,44,${0.08 + r() * 0.14})`;
      g.beginPath(); g.ellipse(r() * w, r() * h, 22 + r() * 66, 14 + r() * 38, r() * 3, 0, 7); g.fill();
    }
  }, 3, 3, 256, 4);
}

// Plester dinding (mendekati putih agar bisa mengalikan warna vertex kit):
// noda rembes dari atas, retak, tambalan, kotoran bawah.
function plasterTextureRaw(seed = 43) {
  return canvasTex(512, 512, (g, w, h) => {
    const r = rng(seed);
    g.fillStyle = '#e9e2d2'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      g.fillStyle = `rgba(${pickC(r, ['216,206,186', '202,192,170', '232,224,204'])},${0.14 + r() * 0.18})`;
      g.beginPath(); g.ellipse(r() * w, r() * h, 34 + r() * 110, 24 + r() * 76, r() * 3, 0, 7); g.fill();
    }
    for (let i = 0; i < 4200; i++) {
      g.fillStyle = `rgba(${pickC(r, ['206,196,174', '226,218,198', '190,180,158'])},${0.25 + r() * 0.4})`;
      g.fillRect(r() * w, r() * h, 1.6 + r() * 4, 1.4 + r() * 3);
    }
    for (let i = 0; i < 9; i++) { // rembesan dari atas
      const x = r() * w, len = h * (0.25 + r() * 0.6);
      const grad = g.createLinearGradient(0, 0, 0, len);
      grad.addColorStop(0, 'rgba(122,106,80,0.34)'); grad.addColorStop(1, 'rgba(122,106,80,0)');
      g.fillStyle = grad; g.fillRect(x, 0, 6 + r() * 20, len);
    }
    g.strokeStyle = 'rgba(110,98,78,0.45)';
    for (let i = 0; i < 6; i++) {
      g.lineWidth = 0.9 + r();
      let x = r() * w, y = r() * h * 0.5; g.beginPath(); g.moveTo(x, y);
      for (let s = 0; s < 6; s++) { x += r() * 30 - 15; y += 22 + r() * 40; g.lineTo(x, y); }
      g.stroke();
    }
    const grad = g.createLinearGradient(0, h * 0.78, 0, h); // kotoran bawah
    grad.addColorStop(0, 'rgba(96,84,62,0)'); grad.addColorStop(1, 'rgba(96,84,62,0.42)');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
  }, 2, 1, 256, 4);
}

// Bambu pagar: ruas vertikal berbuku, serat, variasi hijau-cokelat.
function bambooTextureRaw(seed = 47) {
  return canvasTex(256, 512, (g, w, h) => {
    const r = rng(seed); const bw = 64;
    for (let x = 0; x < w; x += bw) {
      const col = mix('#a8894e', '#7d8a4e', r() * 0.55);
      g.fillStyle = col; g.fillRect(x, 0, bw, h);
      const grad = g.createLinearGradient(x, 0, x + bw, 0);
      grad.addColorStop(0, 'rgba(40,32,14,0.5)'); grad.addColorStop(0.3, 'rgba(255,244,200,0.16)');
      grad.addColorStop(0.62, 'rgba(255,244,200,0.02)'); grad.addColorStop(1, 'rgba(40,32,14,0.44)');
      g.fillStyle = grad; g.fillRect(x, 0, bw, h);
      for (let i = 0; i < 34; i++) {
        g.strokeStyle = `rgba(84,66,30,${0.06 + r() * 0.12})`; g.lineWidth = 1 + r() * 1.6;
        const gx = x + 6 + r() * (bw - 12);
        g.beginPath(); g.moveTo(gx, 0); g.lineTo(gx + r() * 4 - 2, h); g.stroke();
      }
      for (let y = 60 + r() * 40; y < h; y += 118 + r() * 30) { // buku bambu
        g.fillStyle = 'rgba(58,46,22,0.75)'; g.fillRect(x, y, bw, 6);
        g.fillStyle = 'rgba(240,226,180,0.4)'; g.fillRect(x, y + 6, bw, 4);
        g.fillStyle = 'rgba(58,46,22,0.3)'; g.fillRect(x, y + 12, bw, 8);
      }
      g.fillStyle = 'rgba(24,18,8,0.8)'; g.fillRect(x, 0, 3, h);
    }
  }, 1, 1, 256, 4);
}

// Papan nama: teks auto-fit, serat papan dicat, bingkai.
function signTextureRaw(main, sub, bg = '#2e6b46', fg = '#ffffff') {
  return canvasTex(1024, 256, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    const r = rng(53);
    for (let i = 0; i < 130; i++) { // serat papan di bawah cat
      g.strokeStyle = `rgba(0,0,0,${0.04 + r() * 0.07})`; g.lineWidth = 1 + r() * 2;
      const y = r() * h; g.beginPath(); g.moveTo(0, y);
      g.bezierCurveTo(w * 0.3, y + r() * 6 - 3, w * 0.7, y + r() * 6 - 3, w, y); g.stroke();
    }
    for (const y of [h / 3, 2 * h / 3]) {
      g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(0, y, w, 3);
      g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(0, y + 3, w, 2);
    }
    for (let i = 0; i < 240; i++) { // cat mengelupas kecil
      g.fillStyle = `rgba(214,196,160,${r() * 0.16})`;
      g.fillRect(r() * w, r() * h, 2 + r() * 9, 1.5 + r() * 3);
    }
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 7; g.strokeRect(16, 16, w - 32, h - 32);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    let fs = sub ? 104 : 118;
    g.font = `bold ${fs}px sans-serif`;
    while (g.measureText(main).width > w - 110 && fs > 40) { fs -= 6; g.font = `bold ${fs}px sans-serif`; }
    g.fillText(main, w / 2, sub ? h * 0.40 : h * 0.52);
    if (sub) { g.font = 'bold 44px sans-serif'; g.fillStyle = '#ffe9a8';
      let ss = 44; while (g.measureText(sub).width > w - 140 && ss > 24) { ss -= 4; g.font = `bold ${ss}px sans-serif`; }
      g.fillText(sub, w / 2, h * 0.76); }
  });
}

// Poster/kalender dinding (teks generik orisinal, bukan merek asli).
function posterTextureRaw(lines, bg, fg, accent) {
  return canvasTex(256, 340, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = accent; g.fillRect(0, 0, w, 64);
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.textAlign = 'center';
    g.font = 'bold 25px sans-serif'; g.fillText('★ WARUNG ★', w / 2, 42);
    g.fillStyle = fg;
    lines.forEach((ln, i) => {
      let fs = i === 0 ? 40 : 30; g.font = `bold ${fs}px sans-serif`;
      while (g.measureText(ln).width > w - 28 && fs > 16) { fs -= 3; g.font = `bold ${fs}px sans-serif`; }
      g.fillText(ln, w / 2, 108 + i * 52);
    });
    const r = rng(61);
    for (let i = 0; i < 220; i++) { g.fillStyle = `rgba(90,70,40,${r() * 0.13})`;
      g.fillRect(r() * w, r() * h, 3 + r() * 10, 2); }
    const grad = g.createLinearGradient(0, h * 0.8, 0, h);
    grad.addColorStop(0, 'rgba(90,70,40,0)'); grad.addColorStop(1, 'rgba(90,70,40,0.22)');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
  });
}

// Label barang generik terbaca: kata besar + garis kecil + segel atas/bawah.
function packetTextureRaw(bg, band, word = 'KOPI') {
  return canvasTex(192, 240, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    const gloss = g.createLinearGradient(0, 0, w, h);
    gloss.addColorStop(0, 'rgba(255,255,255,0.22)'); gloss.addColorStop(0.4, 'rgba(255,255,255,0)');
    gloss.addColorStop(1, 'rgba(0,0,0,0.18)');
    g.fillStyle = gloss; g.fillRect(0, 0, w, h);
    g.fillStyle = band; g.fillRect(0, 26, w, 62);
    g.fillStyle = 'rgba(255,255,255,0.95)'; g.textAlign = 'center';
    let fs = 44; g.font = `bold ${fs}px sans-serif`;
    while (g.measureText(word).width > w - 24 && fs > 20) { fs -= 4; g.font = `bold ${fs}px sans-serif`; }
    g.fillText(word, w / 2, 72);
    g.beginPath(); g.arc(w / 2, 138, 34, 0, 7); g.fill();
    g.fillStyle = band; g.font = 'bold 30px sans-serif'; g.fillText('★', w / 2, 149);
    g.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 3; i++) g.fillRect(30, 188 + i * 13, w - 60 - i * 20, 5);
    for (const y of [0, h - 12]) { // segel bergerigi
      g.fillStyle = 'rgba(0,0,0,0.28)';
      for (let x = 0; x < w; x += 12) {
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6, y + 12); g.lineTo(x + 12, y); g.fill();
      }
    }
  });
}

// Label melingkar toples/botol/kaleng: pita warna + kata terbaca.
function labelTextureRaw(word, bg, fg = '#ffffff') {
  return canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.92)'; g.fillRect(0, 30, w, 68);
    g.fillStyle = bg; g.textAlign = 'center';
    let fs = 46; g.font = `bold ${fs}px sans-serif`;
    while (g.measureText(word).width > 118 && fs > 18) { fs -= 4; g.font = `bold ${fs}px sans-serif`; }
    g.fillText(word, w / 2, 78);
    g.fillStyle = fg; g.font = 'bold 19px sans-serif';
    g.fillText('★ ★ ★', w / 2, 22); g.fillText('ASLI', w / 2, 118);
    const gloss = g.createLinearGradient(0, 0, w, 0);
    gloss.addColorStop(0, 'rgba(0,0,0,0.30)'); gloss.addColorStop(0.5, 'rgba(255,255,255,0.14)');
    gloss.addColorStop(1, 'rgba(0,0,0,0.30)');
    g.fillStyle = gloss; g.fillRect(0, 0, w, h);
  });
}

// Rentengan sachet: tiap bungkus bergerigi, mengilap, kata terbaca.
function sachetTextureRaw(seed = 71) {
  return canvasTex(128, 640, (g, w, h) => {
    const r = rng(seed);
    const items = [['#b8542e', 'KOPI'], ['#2e6b8a', 'SUSU'], ['#c9a227', 'TEH'],
      ['#5d7a3a', 'GULA'], ['#8a3a4a', 'MIE'], ['#7a4a8a', 'KECAP']];
    const n = 6, ph = h / n;
    for (let i = 0; i < n; i++) {
      const [col, word] = items[(i + seed) % items.length];
      const y = i * ph;
      g.fillStyle = col; g.fillRect(5, y + 4, w - 10, ph - 8);
      const gloss = g.createLinearGradient(0, y, w, y + ph);
      gloss.addColorStop(0, 'rgba(255,255,255,0.30)'); gloss.addColorStop(0.45, 'rgba(255,255,255,0.02)');
      gloss.addColorStop(1, 'rgba(0,0,0,0.24)');
      g.fillStyle = gloss; g.fillRect(5, y + 4, w - 10, ph - 8);
      g.fillStyle = 'rgba(255,255,255,0.94)'; g.fillRect(15, y + 20, w - 30, 34);
      g.fillStyle = col; g.textAlign = 'center';
      let fs = 27; g.font = `bold ${fs}px sans-serif`;
      while (g.measureText(word).width > w - 40 && fs > 14) { fs -= 3; g.font = `bold ${fs}px sans-serif`; }
      g.fillText(word, w / 2, y + 46);
      g.beginPath(); g.arc(w / 2, y + 76, 13, 0, 7);
      g.fillStyle = 'rgba(255,255,255,0.9)'; g.fill();
      g.fillStyle = col; g.font = 'bold 16px sans-serif'; g.fillText('★', w / 2, y + 82);
      g.fillStyle = 'rgba(255,255,255,0.8)';
      g.fillRect(24, y + ph - 24, w - 48, 4); g.fillRect(32, y + ph - 14, w - 64, 3.5);
      for (const sy of [y + 4, y + ph - 12]) { // segel bergerigi
        g.fillStyle = 'rgba(0,0,0,0.32)';
        for (let x = 5; x < w - 5; x += 10) {
          g.beginPath(); g.moveTo(x, sy); g.lineTo(x + 5, sy + 8); g.lineTo(x + 10, sy); g.fill();
        }
      }
      if (r() < 0.6) { g.fillStyle = 'rgba(255,255,255,0.16)'; g.fillRect(9, y + 4, 9, ph - 8); }
    }
  });
}

// Kartu harga kecil di tepi rak.
function priceTagTextureRaw(price) {
  return canvasTex(128, 80, (g, w, h) => {
    g.fillStyle = '#f4ecd8'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(120,90,50,0.6)'; g.lineWidth = 3; g.strokeRect(3, 3, w - 6, h - 6);
    g.fillStyle = '#a83226'; g.textAlign = 'center';
    g.font = 'bold 34px sans-serif'; g.fillText(price, w / 2, 52);
  });
}

// Jam dinding warung, jarum di 21.17 (detail cerita, bukan merek).
function clockTextureRaw() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#3a2e20'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill();
    g.fillStyle = '#f2ead8'; g.beginPath(); g.arc(128, 128, 108, 0, 7); g.fill();
    g.fillStyle = '#3a2e20'; g.textAlign = 'center'; g.font = 'bold 34px sans-serif';
    for (let i = 1; i <= 12; i++) {
      const a = i / 12 * Math.PI * 2 - Math.PI / 2;
      g.fillText(String(i), 128 + Math.cos(a) * 82, 128 + Math.sin(a) * 82 + 12);
    }
    const hand = (ang, len, wd, col) => {
      g.strokeStyle = col; g.lineWidth = wd; g.lineCap = 'round';
      g.beginPath(); g.moveTo(128, 128);
      g.lineTo(128 + Math.cos(ang) * len, 128 + Math.sin(ang) * len); g.stroke();
    };
    hand((9.283 / 12) * Math.PI * 2 - Math.PI / 2, 56, 11, '#3a2e20'); // jam 9 lewat
    hand((17 / 60) * Math.PI * 2 - Math.PI / 2, 84, 7, '#3a2e20');     // menit 17
    hand((42 / 60) * Math.PI * 2 - Math.PI / 2, 90, 3, '#a83226');      // detik
    g.fillStyle = '#a83226'; g.beginPath(); g.arc(128, 128, 8, 0, 7); g.fill();
  });
}

// Gorden jendela hangat.
function curtainTextureRaw() {
  return canvasTex(256, 256, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#e8b96a'); grad.addColorStop(1, '#c98a3e');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 18) {
      g.fillStyle = 'rgba(120,70,20,0.28)'; g.fillRect(x, 0, 7, h);
      g.fillStyle = 'rgba(255,240,200,0.30)'; g.fillRect(x + 9, 0, 5, h);
    }
    g.fillStyle = 'rgba(146,64,40,0.55)';
    for (let y = 34; y < h; y += 52) for (let x = 20; x < w; x += 44) {
      g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
  });
}

export function plankTexture(...a) { return cached('plankTexture'+JSON.stringify(a), () => plankTextureRaw(...a)); }

export function tileTexture(...a) { return cached('tileTexture'+JSON.stringify(a), () => tileTextureRaw(...a)); }

export function roadTexture(...a) { return cached('roadTexture'+JSON.stringify(a), () => roadTextureRaw(...a)); }

export function yardTexture(...a) { return cached('yardTexture'+JSON.stringify(a), () => yardTextureRaw(...a)); }

export function concreteTexture(...a) { return cached('concreteTexture'+JSON.stringify(a), () => concreteTextureRaw(...a)); }

export function plasterTexture(...a) { return cached('plasterTexture'+JSON.stringify(a), () => plasterTextureRaw(...a)); }

export function bambooTexture(...a) { return cached('bambooTexture'+JSON.stringify(a), () => bambooTextureRaw(...a)); }

export function signTexture(...a) { return cached('signTexture'+JSON.stringify(a), () => signTextureRaw(...a)); }

export function posterTexture(...a) { return cached('posterTexture'+JSON.stringify(a), () => posterTextureRaw(...a)); }

export function packetTexture(...a) { return cached('packetTexture'+JSON.stringify(a), () => packetTextureRaw(...a)); }

export function labelTexture(...a) { return cached('labelTexture'+JSON.stringify(a), () => labelTextureRaw(...a)); }

export function sachetTexture(...a) { return cached('sachetTexture'+JSON.stringify(a), () => sachetTextureRaw(...a)); }

export function priceTagTexture(...a) { return cached('priceTagTexture'+JSON.stringify(a), () => priceTagTextureRaw(...a)); }

export function clockTexture(...a) { return cached('clockTexture'+JSON.stringify(a), () => clockTextureRaw(...a)); }

export function curtainTexture(...a) { return cached('curtainTexture'+JSON.stringify(a), () => curtainTextureRaw(...a)); }

// ---- V4: tekstur vegetasi (kulit pohon + kartu daun beralpha) ----
// Kulit pohon: celah vertikal dalam, punggungan terang, lumut di pangkal.
function barkTextureRaw(seed = 97) {
  return canvasTex(256, 512, (g, w, h) => {
    const r = rng(seed);
    g.fillStyle = '#5d4832'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) { // lempeng kulit memanjang
      const x = r() * w, wd = 14 + r() * 30;
      g.fillStyle = shade(pickC(r, ['#6e563c', '#4e3a26', '#7d6444', '#584330']), 0.8 + r() * 0.45);
      g.beginPath(); g.ellipse(x, r() * h, wd / 2, 60 + r() * 130, (r() - 0.5) * 0.14, 0, 7); g.fill();
    }
    for (let i = 0; i < 70; i++) { // celah gelap berliku
      g.strokeStyle = `rgba(26,18,10,${0.35 + r() * 0.4})`; g.lineWidth = 1.6 + r() * 3.2;
      let x = r() * w, y = -10; g.beginPath(); g.moveTo(x, y);
      while (y < h + 10) { y += 34 + r() * 50; x += r() * 14 - 7; g.lineTo(x, y); }
      g.stroke();
    }
    for (let i = 0; i < 60; i++) { // punggungan terang di sisi celah
      g.strokeStyle = `rgba(214,188,148,${0.10 + r() * 0.18})`; g.lineWidth = 1.2 + r() * 2;
      let x = r() * w, y = -10; g.beginPath(); g.moveTo(x, y);
      while (y < h + 10) { y += 40 + r() * 56; x += r() * 12 - 6; g.lineTo(x, y); }
      g.stroke();
    }
    for (let i = 0; i < 26; i++) { // lumut hijau di pangkal
      g.fillStyle = `rgba(86,106,58,${0.10 + r() * 0.2})`;
      g.beginPath(); g.ellipse(r() * w, h * (0.62 + r() * 0.38), 12 + r() * 34, 8 + r() * 20, r(), 0, 7); g.fill();
    }
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(${pickC(r, ['40,28,16', '150,124,90', '110,88,60'])},${0.25 + r() * 0.4})`;
      g.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 5);
    }
  }, 2, 2, 256, 4);
}
export function barkTexture(...a) { return cached('barkTexture'+JSON.stringify(a), () => barkTextureRaw(...a)); }

// Kartu daun: gumpalan daun kecil beralpha, tengah-bawah gelap, ujung terang.
// Dipasang instanced di permukaan kanopi supaya siluet terbaca daun, bukan blob.
function leafCardTextureRaw(seed = 101) {
  return canvasTex(256, 256, (g, w, h) => {
    const r = rng(seed);
    g.clearRect(0, 0, w, h);
    const greens = ['#466636', '#55763e', '#658a48', '#759a52', '#38542c', '#84a55c'];
    for (let i = 0; i < 150; i++) {
      const a = r() * Math.PI * 2, rr = Math.pow(r(), 0.6) * 104;
      const x = 128 + Math.cos(a) * rr, y = 128 + Math.sin(a) * rr * 0.92;
      const len = 23 + r() * 30, wd = len * (0.42 + r() * 0.2);
      const light = Math.max(0, Math.min(1, (rr / 104) * 0.55 + (1 - y / 256) * 0.45));
      g.save(); g.translate(x, y); g.rotate(r() * Math.PI * 2);
      g.fillStyle = shade(pickC(r, greens), 0.62 + light * 0.75);
      g.beginPath(); g.ellipse(0, 0, len / 2, wd / 2, 0, 0, 7); g.fill();
      g.strokeStyle = 'rgba(220,238,180,0.28)'; g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(-len / 2, 0); g.lineTo(len / 2, 0); g.stroke();
      g.restore();
    }
  });
}
export function leafCardTexture(...a) { return cached('leafCardTexture'+JSON.stringify(a), () => leafCardTextureRaw(...a)); }

// Daun pisang: bilah panjang, tulang tengah, urat sejajar, sobekan tepi.
function bananaLeafTextureRaw(seed = 103) {
  return canvasTex(256, 512, (g, w, h) => {
    const r = rng(seed);
    g.clearRect(0, 0, w, h);
    const grad = g.createLinearGradient(0, h, 0, 0);
    grad.addColorStop(0, '#3f6a30'); grad.addColorStop(0.55, '#548040'); grad.addColorStop(1, '#6a9a4c');
    g.fillStyle = grad;
    g.beginPath(); // bilah: pangkal sempit, lebar tengah, ujung runcing
    g.moveTo(118, h); g.bezierCurveTo(30, h * 0.72, 14, h * 0.4, 52, h * 0.16);
    g.bezierCurveTo(80, h * 0.05, 112, 8, 128, 2);
    g.bezierCurveTo(144, 8, 176, h * 0.05, 204, h * 0.16);
    g.bezierCurveTo(242, h * 0.4, 226, h * 0.72, 138, h);
    g.closePath(); g.fill();
    g.save(); g.clip();
    for (let y = 16; y < h; y += 13) { // urat sejajar miring ke tepi
      g.strokeStyle = `rgba(28,52,20,${0.16 + r() * 0.14})`; g.lineWidth = 2;
      g.beginPath(); g.moveTo(128, y); g.lineTo(8, y + 34); g.stroke();
      g.beginPath(); g.moveTo(128, y); g.lineTo(248, y + 34); g.stroke();
      g.strokeStyle = 'rgba(214,238,170,0.12)';
      g.beginPath(); g.moveTo(128, y + 4); g.lineTo(10, y + 37); g.stroke();
      g.beginPath(); g.moveTo(128, y + 4); g.lineTo(246, y + 37); g.stroke();
    }
    for (let i = 0; i < 26; i++) { // bercak kuning/cokelat daun tua
      g.fillStyle = `rgba(${pickC(r, ['168,150,70', '128,104,52', '96,122,58'])},${0.10 + r() * 0.18})`;
      g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 36, 6 + r() * 20, r() * 3, 0, 7); g.fill();
    }
    const shadeGrad = g.createLinearGradient(0, 0, w, 0); // lipatan V di tulang
    shadeGrad.addColorStop(0, 'rgba(16,34,12,0.42)'); shadeGrad.addColorStop(0.5, 'rgba(255,246,200,0.10)');
    shadeGrad.addColorStop(1, 'rgba(16,34,12,0.42)');
    g.fillStyle = shadeGrad; g.fillRect(0, 0, w, h);
    g.restore();
    g.strokeStyle = '#7da858'; g.lineWidth = 7; // tulang tengah
    g.beginPath(); g.moveTo(128, h); g.lineTo(128, 6); g.stroke();
    g.strokeStyle = 'rgba(230,246,190,0.5)'; g.lineWidth = 2.4;
    g.beginPath(); g.moveTo(125, h); g.lineTo(125, 10); g.stroke();
    // sobekan dari tepi ke tulang (ciri daun pisang kena angin)
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 9; i++) {
      const y = 50 + r() * (h - 130), side = r() < 0.5 ? 0 : 1;
      const depth = 46 + r() * 62;
      g.beginPath();
      g.moveTo(side ? w : 0, y);
      g.lineTo(side ? w - depth : depth, y + 16 + r() * 14);
      g.lineTo(side ? w : 0, y + 7 + r() * 6);
      g.closePath(); g.fill();
    }
    g.globalCompositeOperation = 'source-over';
  });
}
export function bananaLeafTexture(...a) { return cached('bananaLeafTexture'+JSON.stringify(a), () => bananaLeafTextureRaw(...a)); }

// Daun pepaya: lobus menjari bergerigi dari satu pangkal.
function papayaLeafTextureRaw(seed = 107) {
  return canvasTex(256, 256, (g, w, h) => {
    const r = rng(seed);
    g.clearRect(0, 0, w, h);
    const cx = 128, cy = 216;
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI / 2 + (i - 4) * 0.34 + (r() - 0.5) * 0.06;
      const len = 168 - Math.abs(i - 4) * 17 + r() * 14;
      g.save(); g.translate(cx, cy); g.rotate(a + Math.PI / 2);
      const grad = g.createLinearGradient(0, 0, 0, -len);
      grad.addColorStop(0, '#3c6630'); grad.addColorStop(1, '#639048');
      g.fillStyle = grad;
      g.beginPath(); // lobus runcing bergerigi kasar
      g.moveTo(0, 0);
      const wd = 21 - Math.abs(i - 4) * 1.6;
      for (let s = 1; s <= 5; s++) {
        const t = s / 5, yy = -len * t, ww = wd * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.62);
        g.lineTo(-ww, yy + 7); g.lineTo(-ww * 0.55, yy - 3);
      }
      g.lineTo(0, -len - 8);
      for (let s = 5; s >= 1; s--) {
        const t = s / 5, yy = -len * t, ww = wd * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.62);
        g.lineTo(ww * 0.55, yy - 3); g.lineTo(ww, yy + 7);
      }
      g.closePath(); g.fill();
      g.strokeStyle = 'rgba(224,242,186,0.4)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -len); g.stroke();
      g.restore();
    }
  });
}
export function papayaLeafTexture(...a) { return cached('papayaLeafTexture'+JSON.stringify(a), () => papayaLeafTextureRaw(...a)); }

// Pelepah palem: tulang tengah + anak daun miring beralpha.
function palmFrondTextureRaw(seed = 109) {
  return canvasTex(256, 512, (g, w, h) => {
    const r = rng(seed);
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < 54; i++) {
      const t = i / 54, y = h - 14 - t * (h - 40);
      const len = 26 + Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.72) * 92;
      for (const side of [-1, 1]) {
        const droop = 30 + t * 26;
        g.strokeStyle = shade(pickC(r, ['#40682f', '#4f7a38', '#5d8a42', '#37592a']), 0.75 + r() * 0.5);
        g.lineWidth = 8.5 - t * 3.4; g.lineCap = 'round';
        g.beginPath(); g.moveTo(128, y);
        g.quadraticCurveTo(128 + side * len * 0.62, y - 16, 128 + side * len, y + droop * 0.42);
        g.stroke();
      }
    }
    g.strokeStyle = '#6a7a3e'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.moveTo(128, h); g.lineTo(128, 8); g.stroke();
    g.strokeStyle = 'rgba(226,240,180,0.35)'; g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(125, h); g.lineTo(125, 12); g.stroke();
  });
}
export function palmFrondTexture(...a) { return cached('palmFrondTexture'+JSON.stringify(a), () => palmFrondTextureRaw(...a)); }

// ---- Adaptasi lingkungan Lorong Sebelas (19 Des 2026) ----
// Dinding bata merah bertekstur: bata per biji beda rona, nat semen
// gelap, permukaan kasar, noda lembap bawah, sebagian bata gelap/retak.
function brickTextureRaw(seed = 131) {
  return canvasTex(1024, 1024, (g, w, h) => {
    const r = rng(seed); const bw = 172, bh = 72;
    g.fillStyle = '#5d5148'; g.fillRect(0, 0, w, h); // nat
    for (let row = 0; row * bh < h + bh; row++) {
      const off = (row % 2) * bw / 2;
      for (let col = -1; col * bw < w + bw; col++) {
        const x = col * bw + off, y = row * bh;
        const kind = r();
        const base = kind < 0.12 ? '#7a3a2c' : kind < 0.3 ? '#8f4632'
          : kind < 0.75 ? '#a35238' : '#b25f3e';
        const v = 0.78 + r() * 0.42;
        g.fillStyle = shade(base, v);
        g.fillRect(x + 5, y + 5, bw - 10, bh - 10);
        const grad = g.createLinearGradient(x, y, x, y + bh);
        grad.addColorStop(0, 'rgba(255,220,190,0.16)');
        grad.addColorStop(0.5, 'rgba(255,220,190,0)');
        grad.addColorStop(1, 'rgba(30,14,8,0.34)');
        g.fillStyle = grad; g.fillRect(x + 5, y + 5, bw - 10, bh - 10);
        g.fillStyle = 'rgba(255,226,196,0.20)'; g.fillRect(x + 5, y + 5, bw - 10, 4);
        g.fillStyle = 'rgba(26,12,7,0.45)'; g.fillRect(x + 5, y + bh - 9, bw - 10, 4);
        for (let i = 0; i < 90; i++) { // pori/bintik bata
          g.fillStyle = `rgba(${r() < 0.5 ? '52,24,16' : '226,170,132'},${0.10 + r() * 0.24})`;
          g.fillRect(x + 8 + r() * (bw - 16), y + 8 + r() * (bh - 16), 2 + r() * 5, 1.6 + r() * 3);
        }
        if (r() < 0.16) { // bata retak/terkelupas
          g.strokeStyle = 'rgba(38,18,11,0.55)'; g.lineWidth = 2;
          let cx = x + 16 + r() * (bw - 32), cy = y + 8;
          g.beginPath(); g.moveTo(cx, cy);
          for (let s = 0; s < 4; s++) { cx += r() * 26 - 13; cy += bh / 4.4; g.lineTo(cx, cy); }
          g.stroke();
        }
        if (r() < 0.22) { // noda hitam bakar/lembap
          g.fillStyle = `rgba(34,24,20,${0.10 + r() * 0.20})`;
          g.beginPath(); g.ellipse(x + r() * bw, y + r() * bh, 22 + r() * 52, 10 + r() * 20, r(), 0, 7); g.fill();
        }
      }
    }
    for (let i = 0; i < 2600; i++) { // butir nat
      g.fillStyle = `rgba(${pickC(r, ['122,108,94', '92,80,68', '148,134,116'])},${0.25 + r() * 0.4})`;
      g.fillRect(r() * w, r() * h, 2 + r() * 4, 1.6 + r() * 3);
    }
    const grad = g.createLinearGradient(0, h * 0.72, 0, h); // lembap + lumut bawah
    grad.addColorStop(0, 'rgba(34,40,26,0)'); grad.addColorStop(1, 'rgba(34,40,26,0.5)');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
  }, 1, 1, true);
}
export function brickTexture(...a) { return cached('brickTexture'+JSON.stringify(a), () => brickTextureRaw(...a)); }

// Paving block basah (wet-look): blok persegi panjang berselang, permukaan
// gelap jenuh, tepi terang kena lampu, bercak air mengkilap, nat gelap.
// Dipakai roughness rendah di material agar memantulkan lampu jalan.
function pavingTextureRaw(seed = 137) {
  return canvasTex(1024, 1024, (g, w, h) => {
    const r = rng(seed); const bw = 256, bh = 128;
    g.fillStyle = '#2c2f33'; g.fillRect(0, 0, w, h); // nat basah gelap
    for (let row = 0; row * bh < h + bh; row++) {
      const off = (row % 2) * bw / 2;
      for (let col = -1; col * bw < w + bw; col++) {
        const x = col * bw + off, y = row * bh;
        const v = 0.72 + r() * 0.5;
        const base = pickC(r, ['#5d6468', '#525a60', '#666e6a', '#4c545c', '#5a5f5c']);
        g.fillStyle = shade(base, v);
        g.fillRect(x + 6, y + 6, bw - 12, bh - 12);
        // gradasi basah: tengah lebih gelap jenuh, tepi atas menangkap cahaya
        const grad = g.createLinearGradient(x, y, x + bw, y + bh);
        grad.addColorStop(0, 'rgba(210,230,240,0.20)');
        grad.addColorStop(0.45, 'rgba(210,230,240,0.02)');
        grad.addColorStop(1, 'rgba(8,14,20,0.38)');
        g.fillStyle = grad; g.fillRect(x + 6, y + 6, bw - 12, bh - 12);
        g.fillStyle = 'rgba(226,240,248,0.34)'; g.fillRect(x + 6, y + 6, bw - 12, 5);
        g.fillStyle = 'rgba(10,16,22,0.55)'; g.fillRect(x + 6, y + bh - 11, bw - 12, 5);
        g.fillStyle = 'rgba(200,224,238,0.16)'; g.fillRect(x + 6, y + 6, 5, bh - 12);
        for (let i = 0; i < 150; i++) { // agregat paving
          g.fillStyle = `rgba(${pickC(r, ['170,182,188', '96,106,112', '140,150,150', '70,80,88'])},${0.16 + r() * 0.3})`;
          g.fillRect(x + 10 + r() * (bw - 20), y + 10 + r() * (bh - 20), 2 + r() * 4, 1.6 + r() * 3);
        }
        if (r() < 0.55) { // bercak air mengkilap di permukaan blok
          const px = x + 30 + r() * (bw - 60), py = y + 22 + r() * (bh - 44);
          const pg = g.createRadialGradient(px, py, 2, px, py, 42 + r() * 58);
          pg.addColorStop(0, `rgba(196,226,244,${0.20 + r() * 0.22})`);
          pg.addColorStop(1, 'rgba(196,226,244,0)');
          g.fillStyle = pg;
          g.save(); g.translate(px, py); g.scale(1, 0.5); g.translate(-px, -py);
          g.beginPath(); g.arc(px, py, 42 + r() * 58, 0, 7); g.fill(); g.restore();
        }
        if (r() < 0.3) { // lumut di nat/tepi
          g.fillStyle = `rgba(74,96,58,${0.14 + r() * 0.2})`;
          g.beginPath(); g.ellipse(x + r() * bw, y + bh - 8, 26 + r() * 50, 6 + r() * 8, 0, 0, 7); g.fill();
        }
      }
    }
  }, 1, 1, true);
}
export function pavingTexture(...a) { return cached('pavingTexture'+JSON.stringify(a), () => pavingTextureRaw(...a)); }
