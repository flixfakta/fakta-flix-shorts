// village.js — set desa prosedural gaya referensi (opt-in): rumah atap
// genteng oranye berteras, pohon rimbun + kelapa, gunung berlapis berkabut,
// awan + burung, warung berplang, dak beton + bekisting + bata + genangan
// mengkilap, interior hangat bocor, cutaway molekul, blok beton split-screen,
// partikel deterministik (semprotan/hujan/tetes/uap) dan langit
// siang→sore→malam. Semua animasi murni fungsi dari frame f (seek-idempotent).
// v2 (2026-12-12): jauh lebih padat & hangat mengikuti referensi bos —
// tekstur prosedural (genteng, bata, kayu, beton, rumput), lapisan latar,
// properti desa (jemuran, pagar, toren, tumpukan bata, karung semen).
import * as THREE from './lib/three.module.js';
import { signCanvas } from './refstyle.js';

export const mat = (color, opts = {}) => new THREE.MeshLambertMaterial({ color, ...opts });
const box = (w, h, d, m, x = 0, y = 0, z = 0, parent) => {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  o.position.set(x, y, z); o.castShadow = o.receiveShadow = true;
  if (parent) parent.add(o); return o;
};
const cyl = (r0, r1, h, m, x = 0, y = 0, z = 0, parent, seg = 10) => {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m);
  o.position.set(x, y, z); o.castShadow = o.receiveShadow = true;
  if (parent) parent.add(o); return o;
};
const sph = (r, m, x = 0, y = 0, z = 0, parent, seg = 12) => {
  const o = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(8, seg - 2)), m);
  o.position.set(x, y, z); o.castShadow = o.receiveShadow = true;
  if (parent) parent.add(o); return o;
};
// RNG deterministik untuk tekstur/properti (seed tetap → seek aman).
const rng = (seed0) => { let s = seed0 >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; };

// ---------- tekstur prosedural ----------
const texCache = {};
function canvasTex(key, w, h, draw, rx = 1, ry = 1) {
  if (texCache[key]) return texCache[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  texCache[key] = t; return t;
}
const shade = (hex, f, a = 1) => {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgba(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)},${a})`;
};
/** Genteng: baris lengkung, arsir mengikuti warna dasar (oranye/coklat/abu). */
export const roofTex = (base = '#d8542a') => canvasTex('roof' + base, 256, 256, (g) => {
  const rnd = rng(41);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  const rowH = 32, colW = 32;
  for (let y = 0; y < 256 + rowH; y += rowH) {
    for (let x = -colW; x < 256 + colW; x += colW) {
      const off = (Math.floor(y / rowH) % 2) * colW / 2;
      const l = 0.88 + rnd() * 0.24;
      g.fillStyle = shade(base, l);
      g.beginPath(); g.arc(x + off + colW / 2, y + rowH, colW / 2, Math.PI, 0); g.fill();
      g.strokeStyle = shade(base, 0.42, 0.55); g.lineWidth = 3; g.stroke();
      g.fillStyle = shade(base, 1.45, 0.35);
      g.beginPath(); g.arc(x + off + colW / 2 - 5, y + rowH - 4, colW / 4.5, Math.PI, 0); g.fill();
    }
    g.fillStyle = shade(base, 0.35, 0.5); g.fillRect(0, y + rowH - 4, 256, 4);
  }
}, 3, 2);
/** Dinding bata merah dengan nat krem. */
export const brickTex = () => canvasTex('brick', 256, 256, (g) => {
  const rnd = rng(97);
  g.fillStyle = '#e6d7bd'; g.fillRect(0, 0, 256, 256);
  const bh = 28, bw = 74;
  for (let y = 0, row = 0; y < 256; y += bh, row++) {
    for (let x = -bw; x < 256 + bw; x += bw) {
      const off = (row % 2) * bw / 2, l = 0.85 + rnd() * 0.3;
      g.fillStyle = `rgb(${168 * l | 0},${76 * l | 0},${56 * l | 0})`;
      g.fillRect(x + off + 3, y + 3, bw - 6, bh - 6);
      g.fillStyle = 'rgba(255,200,160,.18)'; g.fillRect(x + off + 3, y + 3, bw - 6, 5);
    }
  }
}, 7, 3);
/** Papan kayu bekisting: serat + paku. */
export const woodTex = () => canvasTex('wood', 256, 256, (g) => {
  const rnd = rng(53);
  g.fillStyle = '#c68b4e'; g.fillRect(0, 0, 256, 256);
  for (let p = 0; p < 4; p++) {
    const y = p * 64, l = 0.9 + rnd() * 0.2;
    g.fillStyle = `rgb(${198 * l | 0},${139 * l | 0},${78 * l | 0})`; g.fillRect(0, y, 256, 64);
    g.strokeStyle = 'rgba(110,64,28,.5)'; g.lineWidth = 2;
    for (let i = 0; i < 7; i++) { g.beginPath(); const yy = y + 8 + rnd() * 48;
      g.moveTo(0, yy); g.bezierCurveTo(80, yy + rnd() * 6 - 3, 170, yy + rnd() * 6 - 3, 256, yy); g.stroke(); }
    g.fillStyle = 'rgba(70,40,16,.85)'; g.fillRect(0, y + 61, 256, 3);
    for (const x of [18, 238]) { g.beginPath(); g.arc(x, y + 32, 4, 0, 7); g.fillStyle = '#5a4632'; g.fill(); }
  }
}, 3, 1);
/** Beton dak: abu dengan noda basah + bercak. */
export const concreteTex = () => canvasTex('concrete', 512, 512, (g) => {
  const rnd = rng(71);
  g.fillStyle = '#9aa1a8'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 46; i++) { // bercak basah/kering besar
    const x = rnd() * 512, y = rnd() * 512, r = 40 + rnd() * 130;
    const gr = g.createRadialGradient(x, y, 4, x, y, r);
    const dark = rnd() < 0.62;
    gr.addColorStop(0, dark ? 'rgba(84,94,104,.38)' : 'rgba(190,196,200,.4)');
    gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '60,66,72' : '200,205,208'},${.12 + rnd() * .22})`;
    g.fillRect(rnd() * 512, rnd() * 512, 2 + rnd() * 4, 2 + rnd() * 4); }
  g.strokeStyle = 'rgba(70,76,82,.55)'; g.lineWidth = 3;
  for (const p of [0, 170, 341, 512]) { g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 512); g.stroke();
    g.beginPath(); g.moveTo(0, p); g.lineTo(512, p); g.stroke(); }
}, 2, 2);
/** Rumput: hijau segar berbercak + titik bunga. */
export const grassTex = () => canvasTex('grass', 512, 512, (g) => {
  const rnd = rng(31);
  g.fillStyle = '#5da244'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 60; i++) { const x = rnd() * 512, y = rnd() * 512, r = 26 + rnd() * 90;
    const gr = g.createRadialGradient(x, y, 2, x, y, r);
    gr.addColorStop(0, rnd() < .5 ? 'rgba(64,138,52,.55)' : 'rgba(140,196,92,.5)');
    gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  for (let i = 0; i < 5200; i++) { g.strokeStyle = `rgba(${40 + rnd() * 60 | 0},${120 + rnd() * 70 | 0},40,.8)`;
    g.lineWidth = 2; const x = rnd() * 512, y = rnd() * 512;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd() * 4 - 2, y - 5 - rnd() * 6); g.stroke(); }
  for (let i = 0; i < 46; i++) { g.fillStyle = ['#ffd94d', '#ffffff', '#ff9ec4'][i % 3];
    g.beginPath(); g.arc(rnd() * 512, rnd() * 512, 2.2, 0, 7); g.fill(); }
}, 16, 16);
/** Dinding krem hangat bertekstur halus + lis bawah. */
export const wallTex = (base = '#f6e3bc') => canvasTex('wall' + base, 256, 256, (g) => {
  const rnd = rng(17);
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, base); gr.addColorStop(1, shade(base, 0.9));
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) { g.fillStyle = shade(base, 0.78, .05 + rnd() * .1);
    g.fillRect(rnd() * 256, rnd() * 256, 3, 3); }
}, 2, 1);
const texMat = (tex, opts = {}) => new THREE.MeshLambertMaterial({ map: tex, ...opts });

/** Jendela berbingkai kayu + kaca gradasi + daun jendela krepyak. */
function windowUnit(w = 1.15, h = 1.25, night = false) {
  const g = new THREE.Group();
  box(w + 0.18, h + 0.18, 0.09, mat('#ffffff'), 0, 0, 0, g);
  box(w + 0.06, h + 0.06, 0.1, mat('#7a4a26'), 0, 0, 0.012, g);
  const glassC = document.createElement('canvas'); glassC.width = 64; glassC.height = 64;
  const gg = glassC.getContext('2d'), gr = gg.createLinearGradient(0, 0, 64, 64);
  if (night) { gr.addColorStop(0, '#1b2c52'); gr.addColorStop(1, '#0d1836');
    gg.fillStyle = gr; gg.fillRect(0, 0, 64, 64);
    const rnd = rng(9); gg.fillStyle = '#fff';
    for (let i = 0; i < 26; i++) gg.fillRect(rnd() * 64, rnd() * 64, 2, 2);
    gg.beginPath(); gg.arc(48, 15, 7, 0, 7); gg.fillStyle = '#f7ecc8'; gg.fill();
    gg.beginPath(); gg.arc(51, 12, 6, 0, 7); gg.fillStyle = '#16264c'; gg.fill();
  } else { gr.addColorStop(0, '#bfe0f2'); gr.addColorStop(0.55, '#5d84a0'); gr.addColorStop(1, '#33566e');
    gg.fillStyle = gr; gg.fillRect(0, 0, 64, 64);
    gg.fillStyle = 'rgba(255,255,255,.5)'; gg.beginPath();
    gg.moveTo(6, 64); gg.lineTo(34, 0); gg.lineTo(48, 0); gg.lineTo(20, 64); gg.fill(); }
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.52, h * 0.92),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(glassC) }));
  glass.position.set(-w * 0.22, 0, 0.07); g.add(glass);
  // daun krepyak cokelat di separuh kanan (ciri referensi)
  const shut = box(w * 0.42, h * 0.92, 0.05, mat('#8a5a33'), w * 0.26, 0, 0.07, g);
  for (let i = 0; i < 6; i++) box(w * 0.42, 0.045, 0.02, mat('#6e4525'), w * 0.26, -h * 0.38 + i * h * 0.15, 0.1, g).castShadow = false;
  box(w + 0.3, 0.1, 0.22, mat('#ffffff'), 0, -h / 2 - 0.12, 0.06, g); // ambang
  return g;
}
/** Pintu kayu berpanel + gagang. */
function doorUnit(w = 1.0, h = 2.15, color = '#7a4a26') {
  const g = new THREE.Group();
  box(w + 0.16, h + 0.1, 0.09, mat('#ffffff'), 0, h / 2, 0, g);
  box(w, h, 0.11, mat(color), 0, h / 2, 0.02, g);
  box(w * 0.72, h * 0.34, 0.04, mat('#8a5a33'), 0, h * 0.72, 0.08, g);
  box(w * 0.72, h * 0.4, 0.04, mat('#8a5a33'), 0, h * 0.28, 0.08, g);
  sph(0.055, mat('#d9a441'), w * 0.36, h * 0.5, 0.12, g, 8);
  return g;
}

/**
 * Rumah desa padat: dinding krem bertekstur, atap perisai genteng oranye
 * (tekstur genteng), lisplang, teras berpilar + kanopi, 2 jendela krepyak,
 * pintu panel, fondasi, toren/antena opsional. Alas y=0, muka +z.
 */
export function house({ w = 6.4, d = 5.2, h = 3.5, wall = '#f6e3bc', roof = '#d8542a',
                        porch = true, toren = false, antenna = false, seed = 3,
                        bareRoof = false } = {}) {
  const g = new THREE.Group(), rnd = rng(seed * 131 + 7);
  box(w + 0.35, 0.42, d + 0.35, mat('#b9a888'), 0, 0.21, 0, g);            // fondasi
  const body = box(w, h, d, texMat(wallTex(wall)), 0, h / 2 + 0.3, 0, g);
  box(w + 0.06, 0.34, d + 0.06, mat('#e8cf9f'), 0, 0.55, 0, g);            // lis bawah
  // atap perisai (piramida segi-4) bertekstur genteng + lisplang
  const rh = h * 0.78;
  if (!bareRoof) {
    const roofMesh = new THREE.Mesh(new THREE.ConeGeometry(1, rh, 4, 1), texMat(roofTex(roof)));
    roofMesh.rotation.y = Math.PI / 4;
    roofMesh.scale.set((w / 2 + 0.75) * Math.SQRT2, 1, (d / 2 + 0.75) * Math.SQRT2);
    roofMesh.position.y = h + 0.3 + rh / 2; roofMesh.castShadow = roofMesh.receiveShadow = true; g.add(roofMesh);
    box(0.5, 0.22, 0.5, mat('#b23c1e'), 0, h + 0.3 + rh + 0.04, 0, g);     // bubungan
  }
  // bareRoof: atap dipasang sendiri oleh pemanggil (mis. panel Sculta pelana),
  // lisplang/plafon tetap ada sebagai penutup atas dinding.
  const lis = bareRoof ? 0.5 : 1.35;
  box(w + lis, 0.17, d + lis, mat('#fdf6e3'), 0, h + 0.32, 0, g);          // lisplang
  // muka: pintu + 2 jendela
  const door = doorUnit(); door.position.set(-w * 0.26, 0.3, d / 2 + 0.03); g.add(door);
  const win1 = windowUnit(); win1.position.set(w * 0.27, h * 0.58 + 0.3, d / 2 + 0.03); g.add(win1);
  const win2 = windowUnit(0.95, 1.05); win2.position.set(-w * 0.26, h * 0.82 + 0.3, d / 2 + 0.03); g.add(win2);
  const winS = windowUnit(0.95, 1.05); winS.rotation.y = Math.PI / 2;
  winS.position.set(w / 2 + 0.03, h * 0.58 + 0.3, 0); g.add(winS);
  if (porch) {
    const pw = w * 0.94, pd = 1.7, py = 2.85;
    box(pw, 0.16, pd, texMat(roofTex(roof)), 0, py, d / 2 + pd / 2 - 0.1, g).rotation.x = 0.16;
    box(pw, 0.12, 0.12, mat('#fdf6e3'), 0, py - 0.22, d / 2 + pd - 0.16, g);
    for (const px of [-pw / 2 + 0.25, pw / 2 - 0.25])
      cyl(0.09, 0.11, py - 0.3, mat('#fdf6e3'), px, (py - 0.3) / 2 + 0.15, d / 2 + pd - 0.35, g, 8);
    box(pw, 0.24, pd + 0.2, mat('#cbb590'), 0, 0.12, d / 2 + pd / 2 - 0.05, g);
    // pot tanaman di teras
    for (const px of [-pw / 2 + 0.7, pw / 2 - 0.7]) {
      cyl(0.24, 0.17, 0.4, mat('#b85c38'), px, 0.44, d / 2 + pd - 0.5, g, 10);
      const b = bush(0.29, seed + (px > 0 ? 5 : 2)); b.position.set(px, 0.56, d / 2 + pd - 0.5); g.add(b);
    }
  }
  if (toren) {
    const t = new THREE.Group(); t.position.set(w * 0.3, h + 0.3, -d * 0.18); g.add(t);
    for (const [lx, lz] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]])
      cyl(0.05, 0.05, 1.5, mat('#6b5636'), lx, 0.75, lz, t, 6);
    cyl(0.78, 0.78, 1.35, mat('#1f6fd0'), 0, 2.15, 0, t, 18);
    cyl(0.82, 0.82, 0.16, mat('#185aab'), 0, 2.9, 0, t, 18);
    cyl(0.06, 0.06, 1.6, mat('#185aab'), 0.5, 0.9, 0.5, t, 6);
  }
  if (antenna) {
    const a = new THREE.Group(); a.position.set(-w * 0.34, h + rh * 0.55, -d * 0.2); g.add(a);
    cyl(0.03, 0.03, 2.6, mat('#444'), 0, 1.3, 0, a, 6);
    for (let i = 0; i < 4; i++) box(1.15 - i * 0.16, 0.04, 0.04, mat('#555'), 0, 1.7 + i * 0.3, 0, a);
  }
  // semak aksen kecil di sudut dinding saja: tidak menutupi pintu/jendela/dinding
  for (const sx of [-1, 1]) {
    const b = bush(0.27 + rnd() * 0.08, seed + (sx > 0 ? 3 : 0));
    b.position.set(sx * (w / 2 - 0.38), 0.18, d / 2 + (porch ? 1.82 : 0.42));
    g.add(b);
  }
  return g;
}

/** Semak rimbun: gumpalan daun + titik bunga. */
export function bush(r = 0.55, seed = 5) {
  const g = new THREE.Group(), rnd = rng(seed * 77 + 3);
  const greens = ['#2f8f3e', '#37a24a', '#27823a', '#45b657'];
  for (let i = 0; i < 7; i++) {
    const s = new THREE.Mesh(new THREE.IcosahedronGeometry(r * (0.55 + rnd() * 0.5), 1),
      mat(greens[i % 4], { flatShading: true }));
    s.position.set((rnd() - .5) * r * 1.5, r * 0.45 + rnd() * r * 0.55, (rnd() - .5) * r * 1.2);
    s.scale.y = 0.78; s.castShadow = s.receiveShadow = true; g.add(s);
  }
  for (let i = 0; i < 9; i++)
    sph(0.055, mat(['#ff6b9d', '#ffd94d', '#ffffff'][i % 3]),
      (rnd() - .5) * r * 1.9, r * (0.6 + rnd() * 0.7), r * 0.55, g, 6).castShadow = false;
  return g;
}

/** Pohon berdaun lebat (mangga dsb): batang bercabang + tajuk gumpalan. */
export function leafyTree(h = 6.5, seed = 8) {
  const g = new THREE.Group(), rnd = rng(seed * 91 + 11);
  cyl(0.17, 0.3, h * 0.52, mat('#6e4f30'), 0, h * 0.26, 0, g, 8);
  for (let i = 0; i < 3; i++) {
    const br = cyl(0.07, 0.12, h * 0.34, mat('#6e4f30'), 0, h * 0.55, 0, g, 7);
    br.rotation.z = (i - 1) * 0.55; br.rotation.y = i * 2.1;
    br.position.x = Math.sin((i - 1) * 0.55) * h * 0.1;
  }
  const greens = ['#2c7f36', '#358f42', '#3fa34e', '#267034', '#4cab58'];
  for (let i = 0; i < 19; i++) {
    const a = rnd() * Math.PI * 2, rad = rnd() * h * 0.3;
    const s = new THREE.Mesh(new THREE.IcosahedronGeometry(h * (0.12 + rnd() * 0.11), 1),
      mat(greens[i % 5], { flatShading: true }));
    s.position.set(Math.cos(a) * rad * 1.25, h * (0.68 + rnd() * 0.4), Math.sin(a) * rad);
    s.scale.y = 0.82; s.castShadow = s.receiveShadow = true; g.add(s);
  }
  for (let i = 0; i < 7; i++) // buah mangga kecil
    sph(0.11, mat('#f2b33d'), (rnd() - .5) * h * 0.55, h * (0.62 + rnd() * 0.3), h * 0.24, g, 8).castShadow = false;
  return g;
}

/** Pohon pisang: daun lebar melengkung. */
export function banana(h = 4.2, seed = 4) {
  const g = new THREE.Group(), rnd = rng(seed * 37 + 5);
  cyl(0.16, 0.24, h * 0.62, mat('#7fae56'), 0, h * 0.31, 0, g, 8);
  for (let i = 0; i < 8; i++) {
    const leaf = new THREE.Group(); leaf.rotation.y = i / 8 * Math.PI * 2 + rnd() * .4;
    leaf.position.y = h * 0.62; g.add(leaf);
    for (let k = 0; k < 3; k++) {
      const seg = box(1.15, 0.045, 0.62 - k * 0.13, mat(k % 2 ? '#3da34d' : '#4cb75c'),
        0.6 + k * 1.02, 0.42 - k * k * 0.24, 0, leaf);
      seg.rotation.z = 0.62 - k * 0.5; seg.castShadow = false;
    }
  }
  return g;
}

/** Pohon kelapa rimbun: batang miring bersegmen + pelepah lebar + buah. */
export function palm(h = 7.5, lean = 0.16, seed = 6) {
  const g = new THREE.Group(), rnd = rng(seed * 43 + 2);
  let x = 0, y = 0; const seg = 7;
  for (let i = 0; i < seg; i++) {
    const c = cyl(0.16 - i * 0.011, 0.21 - i * 0.011, h / seg + 0.12,
      mat(i % 2 ? '#96754f' : '#7d5f3d'), x, y + h / seg / 2, 0, g, 8);
    c.rotation.z = -lean; x += Math.sin(lean) * h / seg; y += Math.cos(lean) * h / seg;
  }
  const top = new THREE.Group(); top.position.set(x, y, 0); g.add(top);
  for (let i = 0; i < 13; i++) {
    const a = i / 13 * Math.PI * 2 + rnd() * 0.25;
    const frond = new THREE.Group(); frond.rotation.y = a; top.add(frond);
    const droop = 0.85 + rnd() * 0.35;
    for (let k = 0; k < 4; k++) {
      const leaf = box(1.3, 0.05, 0.92 - k * 0.16, mat(k % 2 ? '#2c9440' : '#37ab4e'),
        0.6 + k * 1.02, 0.5 - k * k * 0.19 * droop, 0, frond);
      leaf.rotation.z = 0.66 - k * 0.46 * droop; leaf.castShadow = false;
    }
  }
  for (let i = 0; i < 6; i++)
    sph(0.23, mat('#6d8f3a'), Math.cos(i * 1.35) * 0.34, -0.3, Math.sin(i * 1.35) * 0.34, top, 9);
  return g;
}

/** Pegunungan berlapis: 3 punggungan gradasi berkabut (bukan segitiga polos). */
export function mountain(w = 170, h = 40, color = '#7d9b76') {
  const g = new THREE.Group();
  const ridge = (ww, hh, col, z, seed) => {
    const rnd = rng(seed), shape = new THREE.Shape(), n = 26;
    shape.moveTo(-ww / 2, -2);
    for (let i = 0; i <= n; i++) {
      const x = -ww / 2 + ww * i / n;
      const env = Math.sin(i / n * Math.PI);               // puncak di tengah
      const y = hh * (0.3 + 0.7 * Math.pow(env, 1.6)) * (0.9 + rnd() * 0.16);
      shape.lineTo(x, y);
    }
    shape.lineTo(ww / 2, -2); shape.closePath();
    const geo = new THREE.ShapeGeometry(shape);
    // gradasi vertikal via vertex color
    const pos = geo.attributes.position, cols = [];
    const cTop = new THREE.Color(col).lerp(new THREE.Color('#7d94b4'), 0.16);
    const cBot = new THREE.Color(col).multiplyScalar(0.82), tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      tmp.copy(cBot).lerp(cTop, Math.max(0, Math.min(1, pos.getY(i) / hh)));
      cols.push(tmp.r, tmp.g, tmp.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); // warna sudah diredupkan manual: tidak jadi pita pucat oleh fog
    m.position.z = z; g.add(m); return m;
  };
  ridge(w * 1.25, h * 1.05, '#33465e', -26, 101);   // jauh: siluet biru redup menyatu kabut
  ridge(w, h * 0.86, '#263d4c', -13, 202);
  ridge(w * 0.8, h * 0.58, '#1c3038', 0, 303);      // dekat: gelap atmosferik, bukan hijau terang
  return g;
}

/** Awan gembul: gumpalan bola pipih putih hangat. Geser via position dari frame. */
export function cloudGroup(scale = 1, seed = 12) {
  const g = new THREE.Group(), rnd = rng(seed * 59 + 1);
  const m = new THREE.MeshLambertMaterial({ color: '#93a9c4', transparent: true, opacity: 0.72,
    emissive: '#5d7494', emissiveIntensity: 0.35 });
  for (let i = 0; i < 8; i++) {
    const s = sph((1.1 + rnd() * 1.5) * scale, m, (i - 3.5) * 1.35 * scale + (rnd() - .5),
      (rnd() - .5) * 0.7 * scale, (rnd() - .5) * 1.2 * scale, g, 14);
    s.scale.y = 0.55; s.castShadow = s.receiveShadow = false;
  }
  const shade = sph(2.6 * scale, new THREE.MeshLambertMaterial({ color: '#7e96b4', transparent: true, opacity: 0.45, emissive: '#4a607e', emissiveIntensity: 0.3 }),
    0, -0.55 * scale, 0, g, 14);
  shade.scale.set(1.7, 0.32, 0.8); shade.castShadow = shade.receiveShadow = false;
  return g;
}

/** Kawanan burung kecil: siluet "m" mengepak. update(f) murni fungsi frame. */
export function birds(n = 7, seed = 21) {
  const g = new THREE.Group(), rnd = rng(seed * 67);
  const wings = [];
  for (let i = 0; i < n; i++) {
    const b = new THREE.Group();
    const wm = new THREE.MeshBasicMaterial({ color: '#41566b', side: THREE.DoubleSide });
    const mk = (side) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(
        [0, 0, 0, side * 0.55, 0.16, 0.1, side * 0.5, -0.05, -0.14], 3));
      geo.computeVertexNormals();
      const w = new THREE.Mesh(geo, wm); b.add(w); return w;
    };
    wings.push({ l: mk(-1), r: mk(1), b, ph: rnd() * 6.28, ox: (rnd() - .5) * 9, oy: (rnd() - .5) * 2.4, oz: (rnd() - .5) * 4 });
    g.add(b);
  }
  g.userData.update = (f) => {
    const t = f / 30;
    for (const w of wings) {
      const flap = Math.sin(t * 9 + w.ph) * 0.65;
      w.l.rotation.z = flap; w.r.rotation.z = -flap;
      w.b.position.set(w.ox + Math.sin(t * 0.23 + w.ph) * 2.2, w.oy + Math.sin(t * 1.7 + w.ph) * 0.22, w.oz);
      w.b.rotation.y = Math.cos(t * 0.23 + w.ph) * 0.5;
    }
  };
  return g;
}

/** Matahari: cakram + halo glow (sprite). Posisikan caller mengikuti skyT. */
export function sunDisc(r = 7) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(128, 128, 8, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,252,230,1)'); gr.addColorStop(0.24, 'rgba(255,236,170,.98)');
  gr.addColorStop(0.42, 'rgba(255,196,110,.55)'); gr.addColorStop(1, 'rgba(255,160,80,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false }));
  sp.scale.set(r * 4.4, r * 4.4, 1);
  return sp;
}

/** Tanah rumput bertekstur + jalan tanah + petak sawah/kebun opsional. */
export function groundSet(w = 340, d = 340) {
  const g = new THREE.Group();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(w, d), texMat(grassTex()));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true; g.add(ground);
  // petak kebun/sawah beraneka hijau di kejauhan
  const rnd = rng(1234);
  for (let i = 0; i < 14; i++) {
    const pw = 16 + rnd() * 26, pd = 10 + rnd() * 16;
    const p = new THREE.Mesh(new THREE.PlaneGeometry(pw, pd),
      mat(['#6cb04e', '#57a047', '#7fbc58', '#4c9440'][i % 4]));
    p.rotation.x = -Math.PI / 2; p.rotation.z = (rnd() - .5) * 0.5;
    p.position.set((rnd() - .5) * 190, 0.005 + i * 0.0012, -34 - rnd() * 70);
    p.receiveShadow = true; g.add(p);
  }
  return g;
}
/** Jalan tanah desa melengkung sederhana (bidang bertekstur tanah). */
export function dirtRoad(w = 110, d = 5.4) {
  const tex = canvasTex('dirt', 256, 256, (g) => {
    const rnd = rng(87);
    g.fillStyle = '#b39a72'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2400; i++) { g.fillStyle = `rgba(${120 + rnd() * 70 | 0},${95 + rnd() * 55 | 0},60,${.2 + rnd() * .3})`;
      g.fillRect(rnd() * 256, rnd() * 256, 3 + rnd() * 6, 2 + rnd() * 4); }
    g.fillStyle = 'rgba(110,86,58,.5)';
    g.fillRect(0, 52, 256, 26); g.fillRect(0, 178, 256, 26);   // bekas roda
    g.fillStyle = 'rgba(90,140,70,.55)';
    for (let i = 0; i < 160; i++) g.fillRect(rnd() * 256, rnd() < .5 ? rnd() * 26 : 230 + rnd() * 26, 4, 7);
  }, 8, 1);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(w, d), texMat(tex));
  road.rotation.x = -Math.PI / 2; road.receiveShadow = true;
  return road;
}

/** Pagar kayu/bambu + tanaman rambat. */
export function fence(len = 10, seed = 15) {
  const g = new THREE.Group(), rnd = rng(seed * 71);
  const n = Math.round(len / 1.15);
  for (let i = 0; i <= n; i++)
    box(0.13, 1.25 + rnd() * 0.16, 0.13, mat('#8a6a44'), -len / 2 + i * len / n, 0.62, 0, g);
  for (const y of [0.42, 0.95]) box(len, 0.1, 0.07, mat('#a07a4e'), 0, y, 0.05, g);
  for (let i = 0; i < Math.round(len / 3.4); i++) { // semak pagar kecil, aksen saja
    const b = bush(0.15 + rnd() * 0.06, seed + i * 4);
    b.position.set(-len / 2 + 1.2 + i * 3.4 + rnd() * 0.5, 0.11, 0.3); g.add(b);
  }
  return g;
}

/** Jemuran: tiang + tali melengkung + pakaian warna-warni berkibar (update f). */
export function clothesline(len = 7) {
  const g = new THREE.Group();
  for (const sx of [-1, 1]) cyl(0.06, 0.08, 2.7, mat('#7d5f3d'), sx * len / 2, 1.35, 0, g, 7);
  const a = new THREE.Vector3(-len / 2, 2.62, 0), b = new THREE.Vector3(len / 2, 2.62, 0);
  g.add(wire(a, b, 0.34));
  const cols = ['#e84a4a', '#f6f2e8', '#3a7bd5', '#ffd94d', '#7ac74f', '#ff8fb3'];
  const cloths = [];
  for (let i = 0; i < 6; i++) {
    const t = 0.1 + i * 0.16, x = -len / 2 + len * t;
    const y = 2.62 - Math.sin(t * Math.PI) * 0.34;
    const cw = 0.72 + (i % 3) * 0.14, ch = 0.85 + (i % 2) * 0.3;
    const geo = new THREE.PlaneGeometry(cw, ch, 6, 5); geo.translate(0, -ch / 2, 0);
    const cloth = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({
      color: cols[i], side: THREE.DoubleSide }));
    cloth.position.set(x, y, 0); cloth.castShadow = true; g.add(cloth);
    cloths.push({ cloth, geo, base: geo.attributes.position.array.slice(), ph: i * 1.7, ch });
  }
  g.userData.update = (f) => {
    const t = f / 30;
    for (const c of cloths) {
      const pos = c.geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const bx = c.base[i * 3], by = c.base[i * 3 + 1];
        const k = -by / c.ch;
        pos.setZ(i, Math.sin(t * 3.1 + c.ph + bx * 4 + k * 2.4) * 0.16 * k);
        pos.setX(i, bx + Math.sin(t * 2.2 + c.ph) * 0.05 * k);
      }
      pos.needsUpdate = true; c.geo.computeVertexNormals();
    }
  };
  return g;
}

/** Tiang listrik + kabel melengkung ke titik berikutnya (opsional). */
export function powerPole(h = 8.5) {
  const g = new THREE.Group();
  cyl(0.11, 0.15, h, mat('#5d4a36'), 0, h / 2, 0, g, 8);
  box(2.3, 0.15, 0.15, mat('#5d4a36'), 0, h - 0.5, 0, g);
  box(1.7, 0.13, 0.13, mat('#5d4a36'), 0, h - 1.3, 0, g);
  for (const sx of [-1, 0, 1]) cyl(0.09, 0.11, 0.24, mat('#e8e2d4'), sx * 0.95, h - 0.3, 0, g, 8);
  const lampArm = cyl(0.04, 0.04, 1.5, mat('#444'), 0.7, h - 1.95, 0, g, 6); lampArm.rotation.z = 1.25;
  sph(0.17, new THREE.MeshBasicMaterial({ color: '#fff2c4' }), 1.38, h - 2.25, 0, g, 10).castShadow = false;
  return g;
}
export function wire(a, b, sag = 0.9) {
  const mid = a.clone().add(b).multiplyScalar(0.5); mid.y -= sag;
  const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
  const geo = new THREE.TubeGeometry(curve, 24, 0.035, 5);
  return new THREE.Mesh(geo, mat('#222222'));
}

/** Warung kopi padat: interior berlapis terlihat dari etalase/pintu,
 *  rak belakang barang beragam, etalase kaca, barang gantung, plang terbaca,
 *  atap seng miring, bangku, lampu gantung, tanaman. Set andalan kampung
 *  tetap (prioritas 4 bedah kualitas). Catatan komposisi proof: barang
 *  TINGGI dihindari di x lokal -2.9..-0.8 agar tidak berdiri tepat di
 *  belakang kepala tokoh pada close-up/two-shot; di celah itu hanya
 *  barang rendah (telur, kaleng pendek, bungkus). */
function labelPlane(text, w, h, bg, fg = '#fff8e8') {
  const c = document.createElement('canvas'); c.width = 256; c.height = Math.round(256 * h / w);
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = fg; g.lineWidth = 7; g.strokeRect(9, 9, c.width - 18, c.height - 18);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `900 ${Math.min(58, c.height * 0.42)}px Arial`;
  const words = text.split(' ');
  if (words.length > 1 && c.height > 90) {
    g.fillText(words[0], c.width / 2, c.height * 0.32);
    g.font = `900 ${Math.min(46, c.height * 0.34)}px Arial`;
    g.fillText(words.slice(1).join(' '), c.width / 2, c.height * 0.68);
  } else g.fillText(text, c.width / 2, c.height / 2);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
    new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(c) }));
  m.castShadow = false; return m;
}
function jar(g, x, y, z, r, h, fill, lid) {
  cyl(r * 0.92, r, h * 0.82, mat(fill), x, y + h * 0.41, z, g, 12);
  cyl(r * 1.04, r * 1.04, h * 0.16, mat(lid), x, y + h * 0.9, z, g, 12);
  const band = cyl(r * 1.01, r * 1.01, h * 0.3, mat('#f4ead2'), x, y + h * 0.42, z, g, 12);
  band.castShadow = false;
}
function can(g, x, y, z, r, h, col, bandCol) {
  cyl(r, r, h, mat(col), x, y + h / 2, z, g, 11);
  cyl(r * 1.02, r * 1.02, h * 0.42, mat(bandCol), x, y + h * 0.5, z, g, 11).castShadow = false;
  cyl(r * 0.96, r * 0.96, 0.025, mat('#c9cdd2'), x, y + h + 0.012, z, g, 11);
}
function bottle(g, x, y, z, h, col, capCol) {
  cyl(0.085, 0.095, h * 0.72, mat(col), x, y + h * 0.36, z, g, 10);
  cyl(0.035, 0.07, h * 0.22, mat(col), x, y + h * 0.82, z, g, 8);
  cyl(0.042, 0.042, 0.06, mat(capCol), x, y + h * 0.96, z, g, 8);
  cyl(0.097, 0.097, h * 0.3, mat('#f4ead2'), x, y + h * 0.36, z, g, 10).castShadow = false;
}
function packet(g, x, y, z, w, h, col, lean = 0.1) {
  const p = box(w, h, 0.07, mat(col), x, y + h / 2, z, g);
  p.rotation.x = -lean;
  const stripe = box(w * 0.92, h * 0.3, 0.02, mat('#f8f2df'), x, y + h * 0.58, z + 0.045, g);
  stripe.rotation.x = -lean; stripe.castShadow = false;
  return p;
}
export function warung(lines = ['WARUNG KOPI', 'KOPI HITAM • GORENGAN • TEH']) {
  const g = new THREE.Group();
  const wood = texMat(woodTex());
  const woodDark = mat('#5d3d22');
  // ---- cangkang bangunan: dinding belakang/samping, lantai, plafon balok.
  // Bukan kotak padat: interior benar-benar dalam dan terlihat dari depan.
  box(7.6, 3.2, 0.22, wood, 0, 1.6, -2.35, g);                    // dinding belakang
  box(0.22, 3.2, 3.9, wood, -3.7, 1.6, -0.45, g);                 // dinding kiri
  box(0.22, 3.2, 3.9, wood, 3.7, 1.6, -0.45, g);                  // dinding kanan
  box(7.6, 0.14, 4.1, mat('#7c5a38'), 0, 0.07, -0.4, g);          // lantai papan
  box(7.6, 0.72, 0.2, wood, 0, 2.86, 1.5, g);                     // panel atas muka
  for (const sx of [-3.62, 3.62]) box(0.26, 3.2, 0.26, woodDark, sx, 1.6, 1.5, g); // tiang muka
  box(7.6, 0.24, 0.3, woodDark, 0, 2.52, 1.5, g);                 // balok lintel
  for (let i = 0; i < 5; i++) box(0.18, 0.2, 4.0, woodDark, -3 + i * 1.5, 3.18, -0.4, g); // balok plafon
  // noda gelap bawah dinding belakang (sudut yang tenggelam)
  const stain = box(7.5, 0.8, 0.04, mat('#4a3018'), 0, 0.45, -2.22, g); stain.castShadow = false;

  // ---- rak belakang 3 tingkat + barang beragam (interior hidup)
  const shelfZ = -2.05;
  for (const sy of [1.55, 2.08, 2.6]) {
    box(6.9, 0.09, 0.52, woodDark, 0, sy, shelfZ, g);
    for (const sx of [-3.3, 0, 3.3]) box(0.12, 0.5, 0.44, woodDark, sx, sy - 0.28, shelfZ, g);
  }
  // tingkat atas: kaleng + botol + bungkus, ukuran/warna tidak seragam
  can(g, -3.15, 2.65, shelfZ, 0.14, 0.42, '#b23c1e', '#f2c21b');
  can(g, -2.78, 2.65, shelfZ, 0.11, 0.34, '#2e6da4', '#f4ead2');
  bottle(g, -2.38, 2.65, shelfZ, 0.52, '#7a4a1e', '#c62828');
  bottle(g, -2.08, 2.65, shelfZ, 0.44, '#3f6d45', '#f2c21b');
  packet(g, -1.55, 2.65, shelfZ, 0.42, 0.5, '#8a3324');
  packet(g, -1.05, 2.65, shelfZ, 0.36, 0.44, '#274a6b');
  can(g, -0.45, 2.65, shelfZ, 0.13, 0.38, '#d9a441', '#7a2e2e');
  jar(g, 0.15, 2.65, shelfZ, 0.17, 0.46, '#e8d9a8', '#2e6da4');
  packet(g, 0.78, 2.65, shelfZ, 0.4, 0.48, '#3f6d45');
  bottle(g, 1.32, 2.65, shelfZ, 0.5, '#5d3a6b', '#f4ead2');
  can(g, 1.78, 2.65, shelfZ, 0.12, 0.36, '#c95f2e', '#274a6b');
  jar(g, 2.35, 2.65, shelfZ, 0.19, 0.5, '#d9b48a', '#b23c1e');
  packet(g, 3.0, 2.65, shelfZ, 0.44, 0.52, '#a8742c');
  // tingkat tengah: toples besar di sisi, celah tengah barang lebih rendah
  jar(g, -3.2, 2.13, shelfZ, 0.24, 0.44, '#e8c9a0', '#8a3324');
  jar(g, -2.62, 2.13, shelfZ, 0.19, 0.38, '#c9d6b8', '#274a6b');
  can(g, -2.05, 2.13, shelfZ, 0.12, 0.3, '#7a2e2e', '#f2c21b');
  packet(g, -1.5, 2.13, shelfZ, 0.34, 0.36, '#b23c1e');
  can(g, -0.95, 2.13, shelfZ, 0.1, 0.26, '#2e6da4', '#f4ead2');
  can(g, -0.55, 2.13, shelfZ, 0.1, 0.26, '#d9a441', '#8a3324');
  packet(g, 0.05, 2.13, shelfZ, 0.36, 0.38, '#6b4a8a');
  bottle(g, 0.62, 2.13, shelfZ, 0.42, '#8a5a1e', '#c62828');
  jar(g, 1.25, 2.13, shelfZ, 0.21, 0.42, '#e8d9a8', '#3f6d45');
  can(g, 1.85, 2.13, shelfZ, 0.13, 0.34, '#274a6b', '#f2c21b');
  packet(g, 2.45, 2.13, shelfZ, 0.4, 0.42, '#c95f2e');
  jar(g, 3.15, 2.13, shelfZ, 0.22, 0.44, '#d9c2a8', '#7a2e2e');
  // tingkat bawah rak: karung kecil, kotak mie, telur, ketel
  for (let i = 0; i < 3; i++) {
    const sack = sph(0.25, mat(['#d8c9a3', '#cbb894', '#e2d4b4'][i]), -3.0 + i * 0.62, 1.74, shelfZ, g, 12);
    sack.scale.set(1, 0.78, 0.8);
  }
  const eggTray = box(0.95, 0.09, 0.62, mat('#a98a5f'), -0.55, 1.64, shelfZ, g);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++)
    sph(0.085, mat(i % 2 ? '#e8c39a' : '#f0d8b8'), -0.92 + i * 0.19, 1.74, shelfZ - 0.18 + j * 0.18, g, 9)
      .scale.y = 1.18;
  for (let i = 0; i < 4; i++)
    box(0.52, 0.34, 0.4, mat(['#d8542a', '#f2c21b', '#3a7bd5', '#c62828'][i]),
      0.55 + (i % 2) * 0.58, 1.77 + Math.floor(i / 2) * 0.36, shelfZ, g).rotation.y = (i % 2 ? -1 : 1) * 0.06;
  cyl(0.24, 0.3, 0.42, mat('#8b9299'), 2.15, 1.81, shelfZ, g, 14);          // ketel
  const spout = cyl(0.045, 0.07, 0.4, mat('#8b9299'), 2.48, 1.95, shelfZ, g, 8);
  spout.rotation.z = -0.8;
  cyl(0.3, 0.34, 0.5, mat('#6e4525'), 2.95, 1.85, shelfZ, g, 12);           // kendi/gentong kecil
  // kalender + poster tulisan tangan di dinding belakang kanan
  const cal = labelPlane('2026', 0.62, 0.8, '#f4ead2', '#8a3324');
  cal.position.set(3.35, 2.95, -2.2); g.add(cal);
  const poster = labelPlane('KOPI 5RB', 0.95, 0.55, '#f8f2df', '#274a6b');
  poster.position.set(-3.25, 2.98, -2.2); poster.rotation.z = -0.03; g.add(poster);

  // ---- etalase depan: meja counter + kaca + isi beragam
  box(7.6, 1.02, 0.95, wood, 0, 0.72, 1.45, g);                             // badan counter
  box(7.85, 0.1, 1.18, woodDark, 0, 1.28, 1.48, g);                         // papan atas counter
  box(7.15, 0.78, 0.05, mat('#cfeaf5', { transparent: true, opacity: 0.15 }), 0, 1.72, 1.9, g)
    .castShadow = false;                                                    // kaca etalase jernih, isi terbaca
  for (const mx of [-2.38, -1.19, 0, 1.19, 2.38])                          // kusen kaca
    box(0.07, 0.82, 0.07, woodDark, mx, 1.72, 1.92, g).castShadow = false;
  for (const [gx2, gw] of [[-2.1, 0.55], [0.7, 0.8], [2.6, 0.5]]) {        // pantulan lampu di kaca
    const streak = new THREE.Mesh(new THREE.PlaneGeometry(gw, 0.72),
      new THREE.MeshBasicMaterial({ color: '#ffe2a0', transparent: true, opacity: 0.13,
        blending: THREE.AdditiveBlending, depthWrite: false }));
    streak.position.set(gx2, 1.74, 1.94); streak.rotation.z = 0.5; g.add(streak);
  }
  for (const [tx, txt] of [[-3.25, '5rb'], [-0.35, '3rb'], [0.78, '5rb'], [2.45, '4rb']]) {
    const tag = labelPlane(txt, 0.3, 0.2, '#f8f2df', '#8a3324');           // label harga di etalase
    tag.position.set(tx, 1.42, 1.95); tag.rotation.z = -0.06; g.add(tag);
  }
  box(7.3, 0.09, 0.62, woodDark, 0, 2.16, 1.72, g);                         // rak atas etalase
  for (const sx of [-3.58, 3.58]) box(0.1, 0.86, 0.55, woodDark, sx, 1.72, 1.68, g);
  // isi etalase di atas counter (y alas 1.33): toples TIDAK identik,
  // celah x -2.9..-0.8 hanya barang rendah agar tidak di belakang kepala tokoh
  jar(g, -3.25, 1.33, 1.62, 0.2, 0.62, '#e8d9a8', '#b23c1e');
  jar(g, -2.78, 1.33, 1.58, 0.16, 0.5, '#d9a06b', '#274a6b');
  can(g, -2.3, 1.33, 1.66, 0.11, 0.28, '#c62828', '#f4ead2');
  packet(g, -1.85, 1.33, 1.6, 0.34, 0.34, '#f2c21b');
  can(g, -1.38, 1.33, 1.68, 0.1, 0.24, '#2e6da4', '#f2c21b');
  packet(g, -0.95, 1.33, 1.6, 0.32, 0.32, '#3f6d45');
  jar(g, -0.35, 1.33, 1.62, 0.18, 0.56, '#c9d6b8', '#8a3324');
  bottle(g, 0.22, 1.33, 1.66, 0.58, '#7a4a1e', '#c62828');
  jar(g, 0.78, 1.33, 1.6, 0.21, 0.66, '#e8b4a0', '#274a6b');
  can(g, 1.35, 1.33, 1.68, 0.12, 0.34, '#d9a441', '#7a2e2e');
  packet(g, 1.85, 1.33, 1.6, 0.38, 0.44, '#8a3324');
  jar(g, 2.45, 1.33, 1.62, 0.19, 0.58, '#bcd3e8', '#3f6d45');
  bottle(g, 3.0, 1.33, 1.66, 0.52, '#3f6d45', '#f2c21b');
  jar(g, 3.42, 1.33, 1.6, 0.16, 0.48, '#e8d9a8', '#c62828');
  // detail muka counter: label harga + lap gantung + panel vertikal
  for (const [lx, txt, bg] of [[-2.9, 'BERAS', '#274a6b'], [0.9, 'KOPI', '#8a3324'], [2.9, 'GULA', '#3f6d45']]) {
    const lab = labelPlane(txt, 0.85, 0.42, bg);
    lab.position.set(lx, 0.78, 1.94); g.add(lab);
  }
  { // lap kotak-kotak bergelombang, di sisi kanan counter (bukan bidang kosong tengah insert)
    const tc = document.createElement('canvas'); tc.width = tc.height = 128;
    const tg = tc.getContext('2d');
    tg.fillStyle = '#dfe6ea'; tg.fillRect(0, 0, 128, 128);
    tg.fillStyle = 'rgba(58,110,160,.55)';
    for (let i = 0; i < 128; i += 32) { tg.fillRect(i, 0, 13, 128); tg.fillRect(0, i, 128, 13); }
    tg.fillStyle = 'rgba(198,40,40,.8)'; tg.fillRect(0, 104, 128, 10);
    const tgeo = new THREE.PlaneGeometry(0.42, 0.72, 8, 6);
    const tp = tgeo.attributes.position;
    for (let i = 0; i < tp.count; i++)
      tp.setZ(i, Math.sin(tp.getX(i) * 22) * 0.028 * (0.5 - tp.getY(i)));
    tgeo.computeVertexNormals();
    const towel = new THREE.Mesh(tgeo, new THREE.MeshLambertMaterial({
      map: new THREE.CanvasTexture(tc), side: THREE.DoubleSide }));
    towel.position.set(2.1, 0.86, 1.96); towel.rotation.z = 0.04;
    towel.castShadow = true; g.add(towel);
  }
  for (const px of [-3.7, -1.25, 1.25, 3.7]) box(0.14, 1.05, 0.06, woodDark, px, 0.72, 1.94, g);
  // gorengan di nampan + gelas kopi di counter kanan, timbangan kecil kiri
  cyl(0.42, 0.46, 0.07, mat('#9aa1a8'), 2.95, 1.36, 1.98, g, 16);
  const rndG = rng(123);
  for (let i = 0; i < 9; i++) {
    const frit = sph(0.11 + rndG() * 0.05, mat(i % 2 ? '#c98a3b' : '#b5762e'),
      2.95 + (rndG() - .5) * 0.55, 1.46 + (i > 5 ? 0.12 : 0), 1.98 + (rndG() - .5) * 0.4, g, 9);
    frit.scale.y = 0.62;
  }
  for (const [gx, gz] of [[1.55, 2.0], [1.95, 2.05], [-3.35, 2.0]])
    cyl(0.09, 0.07, 0.2, mat('#3a2a1c'), gx, 1.43, gz, g, 10);
  // barang gantung: rentengan sachet kiri-kanan + kerupuk + pisang
  for (const sx of [-3.35, 3.35]) {
    cyl(0.02, 0.02, 0.5, mat('#333'), sx, 2.28, 1.78, g, 6);
    for (let r = 0; r < 4; r++) for (let cIdx = 0; cIdx < 2; cIdx++)
      packet(g, sx - 0.14 + cIdx * 0.28, 1.62 + r * 0.17, 1.78, 0.24, 0.16,
        ['#d8542a', '#f2c21b', '#3a7bd5', '#7ac74f'][(r + cIdx) % 4], 0.02);
  }
  for (const kx of [-2.75, 2.75]) {
    cyl(0.015, 0.015, 0.42, mat('#333'), kx, 2.32, 1.82, g, 6);
    const bag = sph(0.18, mat('#f0e2c4', { transparent: true, opacity: 0.75 }), kx, 1.94, 1.82, g, 12);
    bag.scale.set(1, 1.25, 0.72); bag.castShadow = false;
    sph(0.11, mat('#e8d3a0'), kx, 1.9, 1.82, g, 10).scale.set(1, 1.2, 0.7);
  }
  { // setandan pisang gantung kanan
    cyl(0.02, 0.02, 0.4, mat('#333'), 2.15, 2.34, 1.8, g, 6);
    for (let i = 0; i < 6; i++) {
      const b = cyl(0.045, 0.06, 0.42, mat(i % 2 ? '#f2c21b' : '#e8b83a'),
        2.15 + Math.sin(i * 1.05) * 0.17, 1.98, 1.8 + Math.cos(i * 1.05) * 0.1, g, 7);
      b.rotation.z = Math.sin(i * 1.05) * 0.55; b.rotation.x = Math.cos(i * 1.05) * 0.3;
    }
  }

  // ---- atap seng miring + talang + bayangan bawah atap
  const roof = box(8.6, 0.16, 5.4, mat('#7d4436'), 0, 3.72, 0.05, g); roof.rotation.x = 0.13;
  for (let i = 0; i < 13; i++) {
    const rib = box(0.08, 0.06, 5.4, mat(i % 2 ? '#6b382c' : '#8a4f3e'), -4.2 + i * 0.7, 3.8, 0.05, g);
    rib.rotation.x = 0.13;
  }
  const gutter = cyl(0.09, 0.09, 8.4, mat('#5d4a36'), 0, 3.38, 2.62, g, 10);
  gutter.rotation.z = Math.PI / 2;
  cyl(0.06, 0.06, 3.3, mat('#5d4a36'), 4.05, 1.68, 2.62, g, 8);             // pipa talang turun
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(7.9, 1.55),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(signCanvas(lines)) }));
  sign.position.set(0, 4.62, 1.32); g.add(sign);
  box(8.1, 1.75, 0.12, mat('#274a30'), 0, 4.62, 1.2, g);
  for (const sx of [-3.4, 3.4]) cyl(0.07, 0.07, 1.1, mat('#5d4a36'), sx, 3.85, 1.2, g, 7);
  // bangku kayu bertekstur, tidak simetris persis
  for (const [bx, bz, ry] of [[-3.35, 2.95, 0.04], [1.7, 3.05, -0.03], [3.15, 2.9, 0.09]]) { // celah di zona tokoh x -2.9..-0.8
    const bench = new THREE.Group(); bench.position.set(bx, 0, bz); bench.rotation.y = ry; g.add(bench);
    box(1.45, 0.11, 0.55, wood, 0, 0.62, 0, bench);
    box(0.13, 0.62, 0.5, woodDark, -0.58, 0.31, 0, bench);
    box(0.13, 0.62, 0.5, woodDark, 0.58, 0.31, 0, bench);
  }
  // lampu gantung luar + lampu dalam terlihat
  cyl(0.03, 0.03, 0.8, mat('#333'), 0, 3.2, 2.35, g, 6);
  sph(0.19, new THREE.MeshBasicMaterial({ color: '#ffe9a8' }), 0, 2.74, 2.35, g, 12).castShadow = false;
  cyl(0.03, 0.03, 0.55, mat('#333'), 0.6, 3.0, -0.7, g, 6);
  sph(0.16, new THREE.MeshBasicMaterial({ color: '#ffd98a' }), 0.6, 2.68, -0.7, g, 12).castShadow = false;
  const b2 = bush(0.33, 37); b2.position.set(4.45, 0.2, 1.9); g.add(b2);
  return g;
}

/** Tumpukan bata + karung semen + ember + papan: properti proyek bangunan. */
export function buildingProps(seed = 19) {
  const g = new THREE.Group(), rnd = rng(seed * 83);
  for (let layer = 0; layer < 5; layer++)
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
      const b = box(0.62, 0.2, 0.3, mat(['#b0402c', '#a83a28', '#bc4a32'][(i + layer) % 3]),
        -0.75 + i * 0.5 + (layer % 2) * 0.22, 0.1 + layer * 0.21, j * 0.36 - 0.18, g);
      b.rotation.y = (rnd() - .5) * 0.07;
    }
  for (let i = 0; i < 3; i++) {
    const sack = box(0.95, 0.34, 0.62, mat(i % 2 ? '#cfc4ae' : '#bfb49c'), 1.75, 0.17 + i * 0.35, (rnd() - .5) * .2, g);
    sack.rotation.y = (rnd() - .5) * 0.35;
    box(0.97, 0.1, 0.64, mat('#3a7bd5'), 1.75, 0.3 + i * 0.35, sack.position.z, g).rotation.y = sack.rotation.y;
  }
  const bk = bucket('#37474f', 0.34, 0.5); bk.position.set(1.15, 0, 0.85); g.add(bk);
  const plank = box(2.6, 0.09, 0.42, texMat(woodTex()), -0.4, 0.3, 1.05, g);
  plank.rotation.z = 0.1; plank.rotation.y = 0.4;
  return g;
}

/**
 * Dak beton segar gaya referensi: slab bertekstur beton bernoda basah,
 * bekisting papan kayu keliling, dinding bata di muka bawah (foreground),
 * besi tulangan mencuat, genangan mengkilap (userData.puddle, skala caller),
 * cincin riak (userData.ripples, animasikan skala/opasitas dari frame).
 */
export function dakSlab(w = 15, d = 10.5) {
  const g = new THREE.Group();
  const slab = box(w, 0.5, d, texMat(concreteTex()), 0, -0.25, 0, g);
  // bekisting papan keliling (lebih tinggi, terbaca dari kamera atas)
  const wk = texMat(woodTex());
  box(w + 0.35, 0.62, 0.26, wk, 0, 0.1, d / 2 + 0.12, g);
  box(w + 0.35, 0.62, 0.26, wk, 0, 0.1, -d / 2 - 0.12, g);
  box(0.26, 0.62, d + 0.35, wk, w / 2 + 0.12, 0.1, 0, g);
  box(0.26, 0.62, d + 0.35, wk, -w / 2 - 0.12, 0.1, 0, g);
  for (let i = 0; i < 7; i++) { // tiang penyangga bekisting muka
    box(0.2, 1.5, 0.2, mat('#8a5f36'), -w / 2 + 0.8 + i * (w - 1.6) / 6, -0.55, d / 2 + 0.34, g);
  }
  // dinding bawah dak: bata di muka (foreground referensi), krem di sisi lain
  box(w - 0.4, 3.4, 0.42, texMat(brickTex()), 0, -2.2, d / 2 - 0.21, g);
  box(w - 0.4, 3.4, 0.42, texMat(wallTex()), 0, -2.2, -d / 2 + 0.21, g);
  box(0.42, 3.4, d - 0.4, texMat(wallTex()), w / 2 - 0.21, -2.2, 0, g);
  box(0.42, 3.4, d - 0.4, texMat(brickTex()), -w / 2 + 0.21, -2.2, 0, g);
  const win = windowUnit(1.25, 1.35); win.position.set(w * 0.27, -2.0, d / 2 + 0.04); g.add(win);
  const door = doorUnit(1.05, 2.3); door.position.set(-w * 0.3, -3.9, d / 2 + 0.04); g.add(door);
  // besi tulangan mencuat di sudut (kolom berikutnya)
  const rebar = (x, z) => { for (const [dx, dz] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]])
    cyl(0.035, 0.035, 2.3, mat('#4a4a52'), x + dx, 1.05, z + dz, g, 6);
    for (const y of [0.5, 1.25, 1.95]) { box(0.56, 0.05, 0.05, mat('#4a4a52'), x, y, z - 0.22, g);
      box(0.56, 0.05, 0.05, mat('#4a4a52'), x, y, z + 0.22, g);
      box(0.05, 0.05, 0.56, mat('#4a4a52'), x - 0.22, y, z, g);
      box(0.05, 0.05, 0.56, mat('#4a4a52'), x + 0.22, y, z, g); } };
  rebar(-w / 2 + 0.85, -d / 2 + 0.85); rebar(w / 2 - 0.85, -d / 2 + 0.85);
  // genangan mengkilap memantulkan langit
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(1, 44),
    new THREE.MeshPhongMaterial({ color: '#8fc6de', transparent: true, opacity: 0.8,
      shininess: 160, specular: '#ffffff' }));
  puddle.rotation.x = -Math.PI / 2; puddle.position.y = 0.035; puddle.receiveShadow = true;
  g.add(puddle); g.userData.puddle = puddle;
  const ripples = [];
  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 40),
      new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.055; g.add(ring); ripples.push(ring);
  }
  g.userData.ripples = ripples;
  return g;
}

/** Ember penampung: badan berwarna, air mengkilap, gagang, lis. */
export function bucket(color = '#f2c21b', r = 0.42, h = 0.62) {
  const g = new THREE.Group();
  const body = cyl(r, r * 0.76, h, mat(color), 0, h / 2, 0, g, 20);
  body.material.side = THREE.DoubleSide;
  cyl(r * 1.02, r * 1.02, 0.09, mat('#ffffff'), 0, h - 0.05, 0, g, 20);
  const water = new THREE.Mesh(new THREE.CircleGeometry(r * 0.9, 26),
    new THREE.MeshPhongMaterial({ color: '#a8d8ee', shininess: 140, specular: '#ffffff' }));
  water.rotation.x = -Math.PI / 2; water.position.y = h * 0.82; g.add(water);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(r * 0.96, 0.032, 6, 26, Math.PI), mat('#37474f'));
  handle.position.y = h; g.add(handle);
  return g;
}

/**
 * Interior hangat bocor gaya referensi: dinding krem + wainscot, balok
 * plafon + noda & retak rambut, jendela malam berbintang, pintu, meja+kursi
 * + cangkir + buah, karpet bermotif, lukisan + jam dinding, lampu kap
 * menyala hangat, genangan cipratan di lantai keramik.
 */
export function leakRoom(w = 12, h = 6.8, d = 10) {
  const g = new THREE.Group();
  // plafon: noda cokelat + retak rambut
  const crackC = document.createElement('canvas'); crackC.width = crackC.height = 512;
  const cg = crackC.getContext('2d');
  cg.fillStyle = '#f3ead6'; cg.fillRect(0, 0, 512, 512);
  const rnd0 = rng(7);
  for (const [sx, sy, sr] of [[150, 150, 105], [370, 300, 88], [250, 430, 66]]) {
    const gr = cg.createRadialGradient(sx, sy, 6, sx, sy, sr);
    gr.addColorStop(0, 'rgba(150,105,55,.62)'); gr.addColorStop(0.7, 'rgba(170,130,75,.3)');
    gr.addColorStop(1, 'rgba(0,0,0,0)'); cg.fillStyle = gr;
    cg.beginPath(); cg.arc(sx, sy, sr, 0, 7); cg.fill();
  }
  cg.strokeStyle = 'rgba(60,48,38,.9)'; cg.lineCap = 'round';
  const crack = (x, y, a, len, wd) => {
    if (len < 13 || wd < 0.6) return;
    const nx = x + Math.cos(a) * len, ny = y + Math.sin(a) * len;
    cg.lineWidth = wd; cg.beginPath(); cg.moveTo(x, y); cg.lineTo(nx, ny); cg.stroke();
    crack(nx, ny, a + (rnd0() - 0.5) * 0.9, len * 0.72, wd * 0.75);
    if (rnd0() < 0.78) crack(nx, ny, a + (rnd0() < 0.5 ? 1 : -1) * (0.5 + rnd0() * 0.6), len * 0.55, wd * 0.6);
  };
  crack(150, 150, 0.4, 125, 4.2); crack(150, 150, 2.7, 105, 3.4);
  crack(370, 300, -0.7, 110, 3.8); crack(370, 300, 2.1, 92, 3);
  crack(250, 430, 1.1, 80, 3);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(w, d),
    new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(crackC) }));
  ceil.rotation.x = Math.PI / 2; ceil.position.y = h; g.add(ceil);
  for (let i = 0; i < 4; i++) box(w, 0.3, 0.34, mat('#8a5f36'), 0, h - 0.16, -d / 2 + 1.4 + i * (d - 2.8) / 3, g); // balok
  // lantai keramik hangat
  const floorC = document.createElement('canvas'); floorC.width = floorC.height = 256;
  const fg = floorC.getContext('2d');
  fg.fillStyle = '#efe3cc'; fg.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++)
    if ((i + j) % 2) { fg.fillStyle = '#e2d0ac'; fg.fillRect(i * 64, j * 64, 64, 64); }
  fg.strokeStyle = '#b8a37e'; fg.lineWidth = 3;
  for (let i = 0; i <= 4; i++) { fg.beginPath(); fg.moveTo(i * 64, 0); fg.lineTo(i * 64, 256); fg.stroke();
    fg.beginPath(); fg.moveTo(0, i * 64); fg.lineTo(256, i * 64); fg.stroke(); }
  const floorTex = new THREE.CanvasTexture(floorC);
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(3, 3);
  floorTex.colorSpace = THREE.SRGBColorSpace;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d),
    new THREE.MeshPhongMaterial({ map: floorTex, shininess: 60, specular: '#ffe9c4' }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  // dinding krem + wainscot hijau + lis
  const wallM = texMat(wallTex('#f7e8c8'));
  box(w, h, 0.3, wallM, 0, h / 2, -d / 2, g);
  box(0.3, h, d, wallM, -w / 2, h / 2, 0, g);
  box(0.3, h, d, wallM, w / 2, h / 2, 0, g);
  box(w, 1.5, 0.08, mat('#7d9b76'), 0, 0.75, -d / 2 + 0.19, g);
  box(w, 0.14, 0.1, mat('#ffffff'), 0, 1.56, -d / 2 + 0.2, g);
  box(0.08, 1.5, d, mat('#74906e'), -w / 2 + 0.19, 0.75, 0, g);
  box(0.08, 1.5, d, mat('#74906e'), w / 2 - 0.19, 0.75, 0, g);
  // pintu + jendela malam + gorden
  const door = doorUnit(1.35, 3.0, '#6e4525'); door.position.set(w * 0.31, 0, -d / 2 + 0.18); g.add(door);
  const win = windowUnit(1.7, 1.9, true); win.position.set(-w * 0.27, h * 0.6, -d / 2 + 0.18); g.add(win);
  for (const sx of [-1, 1]) {
    const cur = box(0.42, 2.3, 0.09, mat('#c85a4a'), -w * 0.27 + sx * 1.12, h * 0.6, -d / 2 + 0.3, g);
    cur.rotation.z = sx * 0.05;
  }
  cyl(0.035, 0.035, 2.9, mat('#8a6a44'), -w * 0.27, h * 0.6 + 1.22, -d / 2 + 0.3, g, 7).rotation.z = Math.PI / 2;
  // lukisan pemandangan + jam dinding
  const paintC = document.createElement('canvas'); paintC.width = 256; paintC.height = 170;
  const pg = paintC.getContext('2d');
  const pgr = pg.createLinearGradient(0, 0, 0, 170);
  pgr.addColorStop(0, '#8ec9e8'); pgr.addColorStop(0.55, '#cfe8c9'); pgr.addColorStop(1, '#5da244');
  pg.fillStyle = pgr; pg.fillRect(0, 0, 256, 170);
  pg.fillStyle = '#7d9b76'; pg.beginPath(); pg.moveTo(0, 105); pg.lineTo(85, 42); pg.lineTo(160, 105); pg.fill();
  pg.fillStyle = '#5f8a58'; pg.beginPath(); pg.moveTo(110, 110); pg.lineTo(195, 55); pg.lineTo(256, 110); pg.fill();
  pg.fillStyle = '#d8542a'; pg.beginPath(); pg.moveTo(96, 128); pg.lineTo(128, 104); pg.lineTo(160, 128); pg.fill();
  pg.fillStyle = '#f6e3bc'; pg.fillRect(104, 128, 48, 30);
  pg.fillStyle = '#ffd94d'; pg.beginPath(); pg.arc(222, 32, 16, 0, 7); pg.fill();
  box(2.15, 1.5, 0.09, mat('#7a4a26'), w * 0.05, h * 0.68, -d / 2 + 0.2, g);
  const paint = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 1.3),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(paintC) }));
  paint.position.set(w * 0.05, h * 0.68, -d / 2 + 0.26); g.add(paint);
  const clock = cyl(0.52, 0.52, 0.09, mat('#ffffff'), -w * 0.42, h * 0.8, -d / 2 + 0.22, g, 26);
  clock.rotation.x = Math.PI / 2;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.06, 8, 30), mat('#7a4a26'));
  rim.position.copy(clock.position); rim.position.z += 0.03; g.add(rim);
  box(0.06, 0.38, 0.03, mat('#222'), -w * 0.42, h * 0.8 + 0.14, -d / 2 + 0.3, g);
  box(0.3, 0.06, 0.03, mat('#222'), -w * 0.42 + 0.11, h * 0.8, -d / 2 + 0.3, g);
  // meja + kursi + cangkir + jeruk
  const table = new THREE.Group(); table.position.set(2.9, 0, -2.2); g.add(table);
  box(2.5, 0.14, 1.35, texMat(woodTex()), 0, 1.32, 0, table);
  for (const [lx, lz] of [[-1.1, -0.52], [1.1, -0.52], [-1.1, 0.52], [1.1, 0.52]])
    box(0.13, 1.32, 0.13, mat('#7a4a26'), lx, 0.66, lz, table);
  cyl(0.17, 0.13, 0.26, mat('#ffffff'), -0.7, 1.52, 0.15, table, 14);
  sph(0.21, mat('#f28c28'), 0.55, 1.58, -0.1, table, 14);
  sph(0.19, mat('#f5a83d'), 0.95, 1.56, 0.22, table, 14);
  const chair = (x, z, ry) => { const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; g.add(c);
    box(1.0, 0.12, 0.95, mat('#3f7a4a'), 0, 0.95, 0, c);
    box(1.0, 1.25, 0.12, texMat(woodTex()), 0, 1.85, -0.46, c);
    for (const [lx, lz] of [[-0.42, -0.4], [0.42, -0.4], [-0.42, 0.4], [0.42, 0.4]])
      box(0.11, 0.95, 0.11, mat('#7a4a26'), lx, 0.47, lz, c); };
  chair(-3.3, -1.6, 0.5); chair(2.7, -0.75, Math.PI + 0.25);
  // karpet bermotif
  const rugC = document.createElement('canvas'); rugC.width = rugC.height = 256;
  const rg = rugC.getContext('2d');
  rg.fillStyle = '#a83a32'; rg.fillRect(0, 0, 256, 256);
  rg.strokeStyle = '#f2d492'; rg.lineWidth = 7; rg.strokeRect(16, 16, 224, 224);
  rg.strokeStyle = '#7d2a24'; rg.lineWidth = 4; rg.strokeRect(38, 38, 180, 180);
  rg.fillStyle = '#f2d492';
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
    rg.save(); rg.translate(58 + i * 35, 58 + j * 35); rg.rotate(Math.PI / 4);
    rg.fillRect(-8, -8, 16, 16); rg.restore();
  }
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 3.9),
    new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(rugC) }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.02, -0.7); rug.receiveShadow = true; g.add(rug);
  // lampu kap gantung hangat + glow
  cyl(0.03, 0.03, 1.5, mat('#5d4a36'), 0, h - 0.75, -0.8, g, 6);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.85, 26, 1, true),
    new THREE.MeshLambertMaterial({ color: '#f7e3b0', side: THREE.DoubleSide,
      emissive: '#ffca7a', emissiveIntensity: 0.55 }));
  shade.position.set(0, h - 1.85, -0.8); g.add(shade);
  sph(0.21, new THREE.MeshBasicMaterial({ color: '#fff3cf' }), 0, h - 2.18, -0.8, g, 14).castShadow = false;
  const lamp = new THREE.PointLight('#ffd98a', 60, 34, 1.55); lamp.position.set(0, h - 2.2, -0.8); g.add(lamp);
  // genangan cipratan di lantai
  const splashes = [];
  for (const [sx, sz, sr] of [[-1.5, 1.5, 0.95], [1.7, 1.2, 0.85], [-2.4, -1.2, 0.7], [0.3, -0.4, 0.6]]) {
    const p = new THREE.Mesh(new THREE.CircleGeometry(sr, 30),
      new THREE.MeshPhongMaterial({ color: '#9fd2e8', transparent: true, opacity: 0.66,
        shininess: 150, specular: '#ffffff' }));
    p.rotation.x = -Math.PI / 2; p.position.set(sx, 0.035, sz); g.add(p); splashes.push(p);
  }
  g.userData.splashes = splashes;
  return g;
}

/** Cutaway molekul besar: kristal semen + bola air + batang ikatan menyala. */
export function moleculeCluster(n = 26, seed0 = 3) {
  const g = new THREE.Group(), rnd = rng(seed0 * 101 + 5);
  const centers = [];
  for (let i = 0; i < n; i++) {
    const r = 0.55 + rnd() * 0.75;
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0),
      mat(['#4d84a8', '#5b93b5', '#3d6e8f', '#6aa3c4'][i % 4], { flatShading: true }));
    const a = rnd() * Math.PI * 2, b = Math.acos(2 * rnd() - 1), rad = Math.pow(rnd(), 0.55) * 3.1;
    c.position.set(rad * Math.sin(b) * Math.cos(a), rad * Math.cos(b) * 0.8, rad * Math.sin(b) * Math.sin(a));
    c.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
    c.castShadow = c.receiveShadow = true; g.add(c); centers.push(c.position);
  }
  const waterGeo = new THREE.SphereGeometry(0.21, 14, 11);
  const rodMat = new THREE.MeshBasicMaterial({ color: '#d8f4ff' });
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 58; i++) {
    const a = rnd() * Math.PI * 2, b = Math.acos(2 * rnd() - 1), rad = 1.6 + rnd() * 3.0;
    const p = new THREE.Vector3(rad * Math.sin(b) * Math.cos(a), rad * Math.cos(b) * 0.86, rad * Math.sin(b) * Math.sin(a));
    const s = new THREE.Mesh(waterGeo, new THREE.MeshBasicMaterial({ color: '#eaf9ff' }));
    s.position.copy(p); g.add(s);
    let best = centers[0], bd = 1e9;
    for (const c of centers) { const d = c.distanceTo(p); if (d < bd) { bd = d; best = c; } }
    if (bd < 2.6) {
      const dir = best.clone().sub(p), len = dir.length();
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, len, 6), rodMat);
      rod.position.copy(p).add(best).multiplyScalar(0.5);
      rod.quaternion.setFromUnitVectors(up, dir.normalize()); g.add(rod);
    }
  }
  return g;
}

/** Blok beton split-screen: kering retak vs basah utuh mengkilap. */
export function concreteBlock({ cracked = false, wet = false } = {}) {
  const g = new THREE.Group();
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const cg = c.getContext('2d');
  cg.fillStyle = wet ? '#7e97a8' : '#d3d5d2'; cg.fillRect(0, 0, 256, 256);
  const rnd = rng(cracked ? 11 : 5);
  for (let i = 0; i < 320; i++) { cg.fillStyle = `rgba(90,95,95,${0.12 + rnd() * 0.2})`;
    cg.fillRect(rnd() * 256, rnd() * 256, 3 + rnd() * 5, 3 + rnd() * 5); }
  if (cracked) {
    cg.strokeStyle = 'rgba(28,30,34,.96)'; cg.lineCap = 'round';
    const crack = (x, y, a, len, wd) => { if (len < 12) return;
      const nx = x + Math.cos(a) * len, ny = y + Math.sin(a) * len;
      cg.lineWidth = wd; cg.beginPath(); cg.moveTo(x, y); cg.lineTo(nx, ny); cg.stroke();
      crack(nx, ny, a + (rnd() - 0.5), len * 0.7, wd * 0.8);
      crack(nx, ny, a + (rnd() < 0.5 ? 0.9 : -0.9), len * 0.5, wd * 0.6); };
    crack(128, 8, 1.5, 86, 5.5); crack(58, 0, 1.2, 64, 3.6); crack(202, 0, 1.8, 70, 3.6);
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const blk = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.8, 2.7),
    new THREE.MeshLambertMaterial({ map: tex }));
  blk.position.y = 0.9; blk.castShadow = blk.receiveShadow = true; g.add(blk);
  box(3.7, 0.14, 2.8, mat(wet ? '#5d7d90' : '#b9bcb8'), 0, 1.84, 0, g);
  if (wet) { const top = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 2.6),
    new THREE.MeshPhongMaterial({ color: '#a8d8ee', transparent: true, opacity: 0.9,
      shininess: 170, specular: '#ffffff' }));
    top.rotation.x = -Math.PI / 2; top.position.y = 1.93; g.add(top); }
  return g;
}

// ---------- partikel deterministik ----------
/** Points partikel; update(fn) mengisi posisi dari fungsi murni frame. */
export function particles(count, { color = '#dff4ff', size = 0.09, opacity = 0.9 } = {}) {
  const pos = new Float32Array(count * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  if (!particles._sprite) {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.6, 'rgba(255,255,255,.9)');
    gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    particles._sprite = new THREE.CanvasTexture(c);
  }
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({
    color, size, map: particles._sprite, transparent: true, opacity,
    depthWrite: false, sizeAttenuation: true }));
  pts.frustumCulled = false;
  const rnds = new Float32Array(count * 4);
  const rnd = rng(1234567);
  for (let i = 0; i < rnds.length; i++) rnds[i] = rnd();
  pts.userData.update = (fn) => {
    for (let i = 0; i < count; i++) {
      const p = fn(i, rnds[i * 4], rnds[i * 4 + 1], rnds[i * 4 + 2], rnds[i * 4 + 3]);
      pos[i * 3] = p[0]; pos[i * 3 + 1] = p[1]; pos[i * 3 + 2] = p[2];
    }
    geo.attributes.position.needsUpdate = true;
  };
  return pts;
}
/**
 * Semprotan selang tebal berbusa: inti parabola padat + percikan mahkota
 * di titik jatuh + kabut halus. Pakai 2-3 sistem particles ukuran beda.
 */
export const sprayAt = (f, origin, target, spread = 0.55) => (i, r0, r1, r2, r3) => {
  if (r3 > 0.62) { // percikan mahkota
    const t = ((f / 30) * (1.9 + r0 * 1.2) + r1 * 7) % 1;
    const a = r2 * Math.PI * 2, v = 0.9 + r0 * 2.1;
    return [target[0] + Math.cos(a) * v * t,
            target[1] + (2.0 + r1 * 2.2) * t - 4.6 * t * t,
            target[2] + Math.sin(a) * v * t * 0.72];
  }
  const t = ((f / 30) * 2.3 + r0 * 11) % 1;
  const thick = (0.16 + t * spread) * (r3 - 0.31) * 2;
  const x = origin[0] + (target[0] - origin[0]) * t + (r1 - 0.5) * thick;
  const z = origin[2] + (target[2] - origin[2]) * t + (r2 - 0.5) * thick * 0.85;
  const y = origin[1] + (target[1] - origin[1]) * t + Math.sin(t * Math.PI) * 0.95 - t * t * 0.5
          + (r1 - 0.5) * thick * 0.55;
  return [x, y, z];
};
/** Hujan deras berlapis miring angin; tetes plafon dari titik tetap. */
export const rainAt = (f, { w = 26, h = 15, d = 18, y0 = 0 } = {}) => (i, r0, r1, r2) => {
  const t = ((f / 30) * (0.72 + r2 * 0.4) + r0 * 13) % 1;
  return [(r0 - 0.5) * w + t * 3.0, y0 + h * (1 - t), (r1 - 0.5) * d];
};
export const dripAt = (f, points, floorY = 0.4) => (i, r0, r1, r2) => {
  const p = points[i % points.length];
  const t = ((f / 30) * (0.55 + r2 * 0.4) + r0 * 9) % 1;
  return [p[0] + (r1 - 0.5) * 0.1, p[1] - (p[1] - floorY) * t * t, p[2] + (r0 - 0.5) * 0.08];
};
/** Uap panas naik bergelombang dari permukaan blok. */
export const steamAt = (f, cx, cy, cz, w = 2.6) => (i, r0, r1, r2) => {
  const t = ((f / 30) * 0.36 + r0 * 7) % 1;
  return [cx + (r1 - 0.5) * w + Math.sin(t * 9 + r2 * 6) * 0.24, cy + t * 2.9, cz + (r2 - 0.5) * 1.7];
};

// ---------- langit siang → sore → malam (kaya, hangat) ----------
const SKY = [
  { t: 0, top: '#2f7fc9', mid: '#79b8e4', hor: '#e6f3f8', sun: '#fff3d6', sunI: 2.9, hemi: 1.12, fog: '#d8ecf4' },
  { t: 0.45, top: '#3d84c6', mid: '#93c2e2', hor: '#fbeed2', sun: '#ffe9ba', sunI: 2.6, hemi: 1.05, fog: '#f0e2c4' },
  { t: 0.72, top: '#4a6fb4', mid: '#c98d7a', hor: '#ffb056', sun: '#ffab4a', sunI: 2.15, hemi: 0.9, fog: '#eeb287' },
  { t: 0.88, top: '#3c3f74', mid: '#8a5a7d', hor: '#ff7e47', sun: '#ff8a3c', sunI: 1.55, hemi: 0.66, fog: '#c47a63' },
  { t: 1, top: '#0d1730', mid: '#1d2c50', hor: '#33456e', sun: '#8fb4e8', sunI: 0.32, hemi: 0.4, fog: '#1c2942' },
];
const _c1 = new THREE.Color(), _c2 = new THREE.Color();
export function skyAt(t) {
  t = Math.max(0, Math.min(1, t));
  let a = SKY[0], b = SKY[SKY.length - 1];
  for (let i = 0; i < SKY.length - 1; i++) if (t >= SKY[i].t && t <= SKY[i + 1].t) { a = SKY[i]; b = SKY[i + 1]; break; }
  const k = (t - a.t) / Math.max(1e-6, b.t - a.t);
  const mix = (ka, kb) => _c1.set(ka).lerp(_c2.set(kb), k).clone();
  return { top: mix(a.top, b.top), mid: mix(a.mid, b.mid), hor: mix(a.hor, b.hor),
           sun: mix(a.sun, b.sun), fog: mix(a.fog, b.fog),
           sunI: a.sunI + (b.sunI - a.sunI) * k, hemi: a.hemi + (b.hemi - a.hemi) * k };
}
export function makeSky() {
  const u = { top: { value: new THREE.Color('#2f7fc9') },
              mid: { value: new THREE.Color('#79b8e4') },
              hor: { value: new THREE.Color('#e6f3f8') } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(620, 28, 14), new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform vec3 top, mid, hor; varying vec3 vP;
      void main(){ float h=clamp(vP.y,-.08,1.);
        vec3 c = h < .18 ? mix(hor, mid, smoothstep(0.,.18,h))
                         : mix(mid, top, smoothstep(.18,.75,h));
        gl_FragColor=vec4(c,1.); }`,
  }));
  sky.userData.u = u;
  return sky;
}

// ---------- anti-tembus karakter (2026-12-13) ----------
/** Bayangan kontak lembut di bawah kaki: cakram gelap transparan di tanah.
 *  Selalu pasang + ikuti posisi karakter supaya tidak terasa melayang. */
export function contactShadow(rx = 1.05, rz = 0.42, opacity = 0.34) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(1, 28),
    new THREE.MeshBasicMaterial({ color: '#1d3319', transparent: true,
      opacity, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.scale.set(rx, rz, 1); m.renderOrder = 2;
  return m;
}
/**
 * Taruh kartu karakter menapak tanah + bayangan kontak mengikuti.
 * mesh: plane kartu tinggi h (geometri diterjemahkan h/2, kaki di y=970/1000
 * tekstur). groundY: permukaan tanah adegan. bobY: angkat badan saat
 * melangkah/tertawa (bayangan mengecil+memudar, kaki tidak tenggelam).
 */
export function placeChar(mesh, shadow, x, z, groundY, h, bobY = 0) {
  mesh.position.set(x, groundY - h * 0.03 + Math.max(0, bobY), z);
  if (shadow) {
    shadow.position.set(x, groundY + 0.02, z);
    const k = Math.max(0.55, 1 - Math.max(0, bobY) * 1.6);
    shadow.scale.set(1.05 * k, 0.42 * k, 1);
    shadow.material.opacity = 0.34 * k;
  }
}
/**
 * Dorong titik (x,z) keluar dari rintangan supaya karakter tidak menembus
 * bak/kolam/pagar/dinding. obstacles: {x,z,r} lingkaran atau
 * {minX,maxX,minZ,maxZ} kotak; radius = jari-jari badan karakter.
 * Kembalikan [x,z] terkoreksi (deterministik, murni fungsi posisi).
 */
export function avoidObstacles(x, z, obstacles = [], radius = 0.55) {
  let px = x, pz = z;
  for (const ob of obstacles) {
    if (ob.r != null) {
      const dx = px - ob.x, dz = pz - ob.z, d = Math.hypot(dx, dz), min = ob.r + radius;
      if (d < min) {
        const s = d > 0.001 ? min / d : 0;
        px = d > 0.001 ? ob.x + dx * s : ob.x + min;
        pz = d > 0.001 ? ob.z + dz * s : ob.z;
      }
    } else {
      const cx = Math.max(ob.minX, Math.min(ob.maxX, px));
      const cz = Math.max(ob.minZ, Math.min(ob.maxZ, pz));
      const dx = px - cx, dz = pz - cz, d = Math.hypot(dx, dz);
      if (d < radius) {
        if (d > 0.001) { px = cx + dx / d * radius; pz = cz + dz / d * radius; }
        else { // titik di dalam kotak: keluar lewat sisi terdekat
          const exits = [[px - ob.minX, ob.minX - radius, pz], [ob.maxX - px, ob.maxX + radius, pz],
                         [pz - ob.minZ, px, ob.minZ - radius], [ob.maxZ - pz, px, ob.maxZ + radius]];
          exits.sort((a, b) => a[0] - b[0]); px = exits[0][1]; pz = exits[0][2];
        }
      }
    }
  }
  return [px, pz];
}
