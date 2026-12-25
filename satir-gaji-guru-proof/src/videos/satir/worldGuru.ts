// Satir gaji guru world — 15 sentences, sekolah Desa Kemang pagi, demo
// language of hookV2/worldV2: layered 3D (relief school, side + distant
// houses, hills), Kenney prop() dressing, painted HD ground/roof, sky dome +
// clouds + sun, fog depth, warm sun with real shadows, camera glide per
// sentence, subject large (50-80% frame), one phrase one subject, evidence
// boards/calendars fully readable and never cropped (text block shifted away
// from the foreground character who may occlude only the decorative strip).
// Locations: halaman sekolah x=0 (gate z=11.5), kelas x=60. Grade day,
// golden for the last sentence (handled in Guru.tsx + light lerp here).
import * as THREE from "three";
import { Batch, boxGeo, quad, tri, lam, prop, house, kitClone, Kit, V } from "../bridge/build";
import { Actor, Pool } from "../bridge/cast";
import { LIGHTS, LOOK } from "../bridge/lights";
import { TONE, CHAR, untone } from "../bridge/shade";
import { NOINK } from "../bridge/ink";
import { ctex, grassHD, cobbleHD, cloudHD, roofHD, stoneHD } from "../bridge/paint";
import { Pen, Expr, Outfit, INK, headBlob } from "../bridge/toon";
import { drawGalih, drawPerson, armTo, HENDRA, SARI, PAINEM, WIRYO, WARGA } from "./castSatir";
import { textPlane, signDraw, glide, M } from "./hookV2";
import { sentenceAt, sentenceLocal, sentenceDur } from "./story";
import { SENT_START } from "./timing";

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerp3 = (a: readonly number[], b: readonly number[], k: number): [number, number, number] =>
  [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

// ---------------- Bu Tini + card-hand props (never floating, no 3D hands) ----
export const TINI: Outfit = {
  jacket: "#1f6f5b", pants: "#7a4a2e", boots: INK, hat: null, hair: "#241a14",
  buttons: "#f2d492", skin: "#d9a06b",
};
/** hijab sopan: cap + drapes, wajah terbuka penuh (tanpa band dagu) */
const hijabTini = (p: Pen) => {
  const H = headBlob(21, 118, 0), HH = 2 * H.b;
  const torsoBot = 975 - 1.4 * HH, chin = torsoBot - 1.1 * HH, hc = chin - H.b;
  const col = "#f2e3c8";
  const cap: [number, number][] = [];
  for (let i = 0; i <= 18; i++) { const a = Math.PI * (1 - i / 18);
    cap.push([300 + 1.07 * H.a * Math.cos(a), hc - 0.28 * HH - 0.8 * H.b * Math.sin(a)]); }
  for (let i = 18; i >= 0; i--) { const a = Math.PI * (1 - i / 18);
    cap.push([300 + 0.95 * H.a * Math.cos(a), hc - 0.34 * HH - 0.52 * H.b * Math.sin(a)]); }
  p.poly(cap, col, 5);
  for (const sd of [-1, 1]) {
    p.poly([
      [300 + sd * 0.99 * H.a, hc - 0.42 * HH], [300 + sd * 1.14 * H.a, hc + 0.12 * HH],
      [300 + sd * 1.04 * H.a, chin + 0.62 * HH], [300 + sd * 0.66 * H.a, chin + 0.42 * HH],
      [300 + sd * 0.82 * H.a, hc + 0.2 * HH],
    ], col, 5);
  }
  p.dot(300, chin + 0.3 * HH, 11, "#c0353a"); // bros
};
const HAND_R: [number, number] = [416, 651];
const chalkInHand = (p: Pen, hand: [number, number], ang = -0.7, tremble = false) => {
  const g = p.g; g.save(); g.translate(hand[0], hand[1]); g.rotate(ang);
  const q = new Pen(g);
  q.poly([[-11, -58], [11, -58], [13, 16], [-13, 16]], "#ffffff", 5); // kapur stick
  q.poly([[-11, -58], [11, -58], [11, -40], [-11, -40]], "#f2d492", 3);
  g.restore();
  p.dot(hand[0], hand[1], 14, "#d9a06b"); // card hand over the chalk
  if (tremble) { // shaking marks + chalk dust around the hand
    for (const [dx, dy] of [[-46, -34], [44, -42], [-38, 30], [48, 22]] as const)
      p.stroke([[hand[0] + dx, hand[1] + dy - 14], [hand[0] + dx + 8, hand[1] + dy], [hand[0] + dx, hand[1] + dy + 14]], 6, "#e8a13a");
    for (const [dx, dy, r] of [[-30, -66, 7], [26, -78, 6], [4, -92, 5]] as const)
      p.dot(hand[0] + dx, hand[1] + dy, r, "rgba(255,255,255,0.95)");
  }
};

/** Bu Tini: guru hijab + kebaya sopan, kapur selalu di tangan kartu.
 *  Arm poses are integrated into bodyFront (solid body, no erased holes);
 *  `hand` lets the proof animate pointing/writing frame by frame. */
export const drawTini = (expr: Expr, opts: {
  pose?: "chalk" | "pointL" | "pointR" | "circle" | "read" | "write";
  look?: number; tremble?: boolean; hand?: [number, number];
  headTilt?: number; tilt?: number;
} = {}) => (p: Pen) => {
  const pose = opts.pose ?? "chalk";
  let armL, armR;
  let chalkHand: [number, number] = HAND_R, chalkAng = -0.7;
  if (pose === "pointR" || pose === "circle" || pose === "write") {
    chalkHand = opts.hand ?? (pose === "circle" ? [486, 372] : [492, 420]);
    armR = armTo(1, chalkHand, undefined, pose === "write", TINI.skin);
    chalkAng = -1.15;
  } else if (pose === "pointL") {
    chalkHand = opts.hand ?? [108, 420];
    armL = armTo(-1, chalkHand, undefined, false, TINI.skin);
    chalkAng = 1.15;
  } else if (pose === "read") {
    armL = armTo(-1, [186, 652], [148, 612], true, TINI.skin);
    armR = armTo(1, HAND_R, [452, 612], true, TINI.skin);
  }
  drawPerson(TINI, expr, {
    seed: 21, head: null, look: opts.look ?? 0, armL, armR,
    headTilt: opts.headTilt ?? 0, tilt: opts.tilt ?? 0,
  })(p);
  hijabTini(p);
  const posed = armR ?? armL;
  if (posed && pose !== "read") { // arm in front of the hijab drape, solid
    const sh: [number, number] = armR ? [372, 452] : [228, 452];
    p.line([sh, posed.elbow, posed.hand], TINI.jacket, 15);
    p.dot(posed.hand[0], posed.hand[1], 14, TINI.skin);
  }
  if (pose === "read") {
    // pantun paper held in both card hands, chalk still in the right hand
    const g = p.g; g.save(); g.translate(300, 618); g.rotate(-0.03);
    const q = new Pen(g);
    q.poly([[-128, -104], [128, -104], [128, 84], [-128, 84]], "#fffdf4", 6);
    g.fillStyle = "#c0353a"; g.textAlign = "center"; g.font = "900 40px Arial, sans-serif";
    g.fillText("PANTUN", 0, -52);
    g.strokeStyle = "rgba(36,23,38,0.55)"; g.lineWidth = 5;
    for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-98, -18 + i * 34); g.lineTo(98, -24 + i * 34); g.stroke(); }
    g.restore();
    p.dot(186, 652, 14, "#d9a06b");
    chalkInHand(p, HAND_R, -0.7, opts.tremble);
  } else {
    chalkInHand(p, chalkHand, chalkAng, opts.tremble ?? pose === "chalk");
    if (pose === "circle") p.arc(chalkHand[0] + 6, chalkHand[1] - 66, 52, 40, -30, 300, 7, "#c0353a");
    if (pose === "write") // chalk underline stroke trailing the moving hand
      p.stroke([[chalkHand[0] - 118, chalkHand[1] + 34], [chalkHand[0] - 40, chalkHand[1] + 42], [chalkHand[0] + 8, chalkHand[1] + 30]], 8, "#f2d492");
  }
};

/** Pak Hendra membawa teh di tangan kartu; spill 0..1 = teh makin tumpah,
 *  tangan + gelas bergerak mengikuti (proof animasi per kata). */
const drawHendraTea = (expr: Expr, spill: boolean | number, look = -0.5) => (p: Pen) => {
  const k = typeof spill === "number" ? Math.max(0, Math.min(1, spill)) : spill ? 1 : 0;
  const hand: [number, number] = [442 + 18 * k, 528 - 20 * k];
  drawPerson(HENDRA, expr, {
    seed: 7, head: "peci", look, tilt: -3.5 * k,
    armR: armTo(1, hand, [472, 646], true, HENDRA.skin),
    armL: armTo(-1, [172 - 34 * k, 638 - 26 * k], [148, 556], false, HENDRA.skin),
  })(p);
  const g = p.g; g.save(); g.translate(hand[0], hand[1] - 6); g.rotate(0.12 + 0.55 * k); g.scale(1.5, 1.5);
  const q = new Pen(g);
  q.poly([[-30, -92], [30, -92], [24, 24], [-24, 24]], "#dceef2", 6); // glass
  q.poly([[-27, -62], [27, -62], [23, 20], [-23, 20]], "#b06a28", 3); // tea
  q.ell(0, -92, 30, 9, "#e8a13a", 4);
  g.restore();
  p.dot(hand[0], hand[1], 14, HENDRA.skin);
  if (k > 0.2) { // amber arc + droplets, grows with the spill
    const pts: [number, number][] = [];
    for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push([hand[0] + 48 + 150 * k * t, hand[1] - 150 - 70 * Math.sin(t * Math.PI * 0.72) + 260 * t * t]); }
    p.stroke(pts, 10 + 10 * k, "#b06a28");
    for (const [dx, dy, r] of [[72, -132, 11], [104, -104, 9], [122, -48, 10], [128, 30, 8], [92, -152, 7]] as const)
      p.dot(hand[0] + dx * (0.7 + 0.9 * k), hand[1] + dy * 1.25, r * (0.8 + 0.8 * k), "#c07a30");
  }
};

const KID1: Outfit = { jacket: "#f5f2ea", pants: "#b02a30", boots: INK, hat: "hair", hair: "#17130f", buttons: "#b02a30", skin: "#c99067", build: "kid" };
const KID2: Outfit = { jacket: "#f5f2ea", pants: "#b02a30", boots: INK, hat: "hair", hair: "#241a14", buttons: "#b02a30", skin: "#d9a06b", build: "kid" };
/** anak SD dengan buku besar terbuka di kedua tangan kartu. */
const drawKidBook = (outfit: Outfit, expr: Expr, seed: number, words: [string, string]) => (p: Pen) => {
  drawPerson(outfit, expr, { seed, look: 0.2 })(p);
  const g = p.g; g.save(); g.translate(300, 648);
  const q = new Pen(g);
  q.poly([[-168, -118], [0, -88], [0, 96], [-168, 62]], "#fff6df", 7);
  q.poly([[168, -118], [0, -88], [0, 96], [168, 62]], "#fffdf4", 7);
  q.poly([[-168, -118], [0, -88], [0, -66], [-168, -96]], "#b02a30", 4);
  q.poly([[168, -118], [0, -88], [0, -66], [168, -96]], "#b02a30", 4);
  g.fillStyle = "#241726"; g.textAlign = "center"; g.font = "900 62px Arial, sans-serif";
  g.fillText(words[0], -84, 6); g.fillText(words[1], 84, 6);
  g.strokeStyle = "rgba(36,23,38,0.45)"; g.lineWidth = 5;
  for (let i = 0; i < 2; i++) for (const x0 of [-138, 30]) {
    g.beginPath(); g.moveTo(x0, 34 + i * 30); g.lineTo(x0 + 108, 28 + i * 30); g.stroke();
  }
  g.restore();
  p.dot(150, 680, 15, outfit.skin); p.dot(450, 680, 15, outfit.skin);
};
const drawKid = (outfit: Outfit, expr: Expr, seed: number) => (p: Pen) =>
  drawPerson(outfit, expr, { seed, look: 0.3 })(p);

/** warga with a paint brush in the card hand (making the new calendar). */
/** siluet maling besar dengan karung uang Rp di atas kepala. */
const drawMaling = (p: Pen) => {
  drawPerson({ jacket: "#241726", pants: "#241726", boots: INK, hat: "cap", cap: "#241726", hair: "#241726", skin: "#3a2c3a" },
    "dazed", { seed: 41, prop: "liftSack", look: 0.4 })(p);
  const g = p.g; g.save(); g.translate(300, 128); g.rotate(-0.04);
  g.fillStyle = "#c0353a"; g.fillRect(-158, -24, 316, 68);
  g.fillStyle = "#ffffff"; g.textAlign = "center"; g.font = "900 58px Arial, sans-serif";
  g.fillText("Rp Rp Rp", 0, 26);
  g.restore();
};
const drawBrush = (outfit: Outfit, expr: Expr, seed: number, head: "bun" | null) => (p: Pen) => {
  const hand: [number, number] = [470, 470];
  drawPerson(outfit, expr, { seed, head, look: -0.4, armR: armTo(1, hand, undefined, true, outfit.skin) })(p);
  const g = p.g; g.save(); g.translate(hand[0], hand[1]); g.rotate(-0.9);
  const q = new Pen(g);
  q.poly([[-9, -96], [9, -96], [9, 18], [-9, 18]], "#8a5a34", 4);
  q.poly([[-16, -140], [16, -140], [10, -94], [-10, -94]], "#c0353a", 4);
  g.restore();
  p.dot(hand[0], hand[1], 14, outfit.skin);
};

// ---------------- evidence panels (kalender / papan tulis) ------------------
type Draw = (g: CanvasRenderingContext2D, W: number, H: number) => void;
const fit = (g: CanvasRenderingContext2D, text: string, cx: number, y: number,
  maxW: number, size: number, col: string, align: CanvasTextAlign = "center") => {
  g.font = `900 ${size}px Arial, sans-serif`;
  const w = g.measureText(text).width;
  if (w > maxW) g.font = `900 ${Math.floor(size * maxW / w)}px Arial, sans-serif`;
  g.fillStyle = col; g.textAlign = align; g.textBaseline = "middle";
  g.fillText(text, cx, y);
};
const calBase = (title: string) => (g: CanvasRenderingContext2D, W: number, H: number) => {
  g.fillStyle = "#fff6df"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#c0353a"; g.fillRect(0, 0, W, H * 0.17);
  fit(g, title, W * 0.42, H * 0.09, W * 0.78, 84, "#ffffff");
  g.fillStyle = "#241726";
  for (const x of [0.08, 0.92]) { g.beginPath(); g.arc(W * x, H * 0.055, 17, 0, 7); g.fill(); }
  g.strokeStyle = "rgba(36,23,38,0.25)"; g.lineWidth = 5; g.strokeRect(14, 14, W - 28, H - 28);
};
const boardBase = (title: string) => (g: CanvasRenderingContext2D, W: number, H: number) => {
  g.fillStyle = "#24584a"; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 26; i++) { // chalk smudge
    g.fillStyle = `rgba(255,255,255,${0.025 + (i % 3) * 0.015})`;
    g.beginPath(); g.ellipse((i * 211) % W, (i * 137) % H, 90 + (i % 4) * 40, 26, 0.3, 0, 7); g.fill();
  }
  if (title) fit(g, title, W * 0.42, H * 0.1, W * 0.76, 76, "#f2d492");
};
const gridCoret = (g: CanvasRenderingContext2D, x0: number, y0: number, cw: number, ch: number, cols: number, rows: number) => {
  g.lineWidth = 4;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = x0 + c * cw, y = y0 + r * ch;
    g.strokeStyle = "rgba(36,23,38,0.4)"; g.strokeRect(x, y, cw - 6, ch - 6);
    g.fillStyle = "rgba(36,23,38,0.65)"; g.font = "900 30px Arial, sans-serif";
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(String(r * cols + c + 1), x + cw / 2 - 3, y + ch / 2 - 3);
    g.strokeStyle = "#c0353a"; g.lineWidth = 7; g.beginPath();
    g.moveTo(x + 7, y + 7); g.lineTo(x + cw - 13, y + ch - 13);
    g.moveTo(x + cw - 13, y + 7); g.lineTo(x + 7, y + ch - 13); g.stroke(); g.lineWidth = 4;
  }
};


// ---- big canvas icons: visual berubah tiap baris/item (review Keysha) ----
const iconSemangka = (g: CanvasRenderingContext2D, cx: number, cy: number, r: number) => {
  g.fillStyle = "#2f8a4f"; g.beginPath(); g.arc(cx, cy, r, 0.15 * Math.PI, 0.85 * Math.PI); g.closePath(); g.fill();
  g.fillStyle = "#e8f2d8"; g.beginPath(); g.arc(cx, cy, r * 0.88, 0.15 * Math.PI, 0.85 * Math.PI); g.closePath(); g.fill();
  g.fillStyle = "#d23b4b"; g.beginPath(); g.arc(cx, cy, r * 0.76, 0.15 * Math.PI, 0.85 * Math.PI); g.closePath(); g.fill();
  g.fillStyle = "#241726";
  for (const [dx, dy] of [[-0.45, 0.32], [0, 0.48], [0.45, 0.32], [-0.22, 0.62], [0.24, 0.62]] as const) {
    g.beginPath(); g.ellipse(cx + dx * r, cy + dy * r, r * 0.055, r * 0.09, 0, 0, 7); g.fill();
  }
};
const iconMakan = (g: CanvasRenderingContext2D, cx: number, cy: number, r: number) => {
  g.fillStyle = "#8a5a34"; g.fillRect(cx - r, cy + r * 0.08, r * 2, r * 0.16);
  g.fillRect(cx - r * 0.85, cy + r * 0.24, r * 0.14, r * 0.62);
  g.fillRect(cx + r * 0.71, cy + r * 0.24, r * 0.14, r * 0.62);
  for (const dx of [-0.55, 0, 0.55]) {
    g.fillStyle = "#fffdf4"; g.beginPath(); g.ellipse(cx + dx * r, cy, r * 0.34, r * 0.13, 0, 0, 7); g.fill();
    g.strokeStyle = "#241726"; g.lineWidth = 4; g.stroke();
    g.fillStyle = "#f2d492"; g.beginPath(); g.ellipse(cx + dx * r, cy - r * 0.03, r * 0.2, r * 0.08, 0, 0, 7); g.fill();
    g.fillStyle = "#c99067"; g.beginPath(); g.arc(cx + dx * r, cy - r * 0.52, r * 0.2, 0, 7); g.fill();
    g.strokeStyle = "#241726"; g.lineWidth = 4; g.stroke();
  }
};
const iconBunga = (g: CanvasRenderingContext2D, cx: number, cy: number, r: number) => {
  g.strokeStyle = "#2f8a4f"; g.lineWidth = r * 0.07;
  for (const dx of [-0.4, 0, 0.4]) { g.beginPath(); g.moveTo(cx, cy + r * 0.85); g.lineTo(cx + dx * r, cy - r * 0.25); g.stroke(); }
  const cols = ["#d23b4b", "#f2b63a", "#e87aa0"];
  [-0.45, 0, 0.45].forEach((dx, i) => {
    const fx = cx + dx * r, fy = cy - r * (i === 1 ? 0.55 : 0.35);
    g.fillStyle = cols[i];
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      g.beginPath(); g.arc(fx + Math.cos(a) * r * 0.17, fy + Math.sin(a) * r * 0.17, r * 0.16, 0, 7); g.fill();
    }
    g.fillStyle = "#fff2c8"; g.beginPath(); g.arc(fx, fy, r * 0.13, 0, 7); g.fill();
  });
  g.fillStyle = "#c0353a"; g.beginPath();
  g.moveTo(cx - r * 0.34, cy + r * 0.42); g.lineTo(cx + r * 0.34, cy + r * 0.42);
  g.lineTo(cx, cy + r * 0.95); g.closePath(); g.fill();
};
const iconPanahNaik = (g: CanvasRenderingContext2D, cx: number, cy: number, r: number) => {
  g.strokeStyle = "#f2b63a"; g.lineWidth = r * 0.2; g.lineCap = "round"; g.beginPath();
  g.moveTo(cx - r * 0.8, cy + r * 0.65); g.lineTo(cx - r * 0.15, cy + r * 0.05);
  g.lineTo(cx + r * 0.28, cy + r * 0.3); g.lineTo(cx + r * 0.78, cy - r * 0.62); g.stroke();
  g.fillStyle = "#f2b63a"; g.beginPath();
  g.moveTo(cx + r * 0.98, cy - r * 0.95); g.lineTo(cx + r * 0.42, cy - r * 0.82);
  g.lineTo(cx + r * 0.82, cy - r * 0.38); g.closePath(); g.fill();
  fit(g, "Rp", cx - r * 0.55, cy - r * 0.62, r * 0.9, Math.round(r * 0.62), "#ffffff");
};
const iconBekal = (g: CanvasRenderingContext2D, cx: number, cy: number, r: number) => {
  g.fillStyle = "#2e6f8e"; g.beginPath(); g.roundRect(cx - r * 0.85, cy - r * 0.3, r * 1.7, r * 0.95, r * 0.16); g.fill();
  g.strokeStyle = "#241726"; g.lineWidth = 6; g.stroke();
  g.fillStyle = "#f2b63a"; g.fillRect(cx - r * 0.85, cy - r * 0.3, r * 1.7, r * 0.26);
  g.strokeStyle = "#241726"; g.lineWidth = r * 0.09; g.beginPath();
  g.arc(cx, cy - r * 0.3, r * 0.42, Math.PI, 0); g.stroke();
  fit(g, "BEKAL", cx, cy + r * 0.32, r * 1.4, Math.round(r * 0.44), "#ffffff");
};
const iconMotor = (g: CanvasRenderingContext2D, cx: number, cy: number, r: number) => {
  g.strokeStyle = "#241726"; g.lineWidth = r * 0.11;
  for (const dx of [-0.62, 0.62]) { g.beginPath(); g.arc(cx + dx * r, cy + r * 0.42, r * 0.3, 0, 7); g.stroke(); }
  g.strokeStyle = "#c0353a"; g.lineWidth = r * 0.14; g.lineCap = "round"; g.beginPath();
  g.moveTo(cx - r * 0.62, cy + r * 0.42); g.lineTo(cx - r * 0.1, cy - r * 0.18);
  g.lineTo(cx + r * 0.42, cy - r * 0.18); g.lineTo(cx + r * 0.62, cy + r * 0.42); g.stroke();
  g.strokeStyle = "#241726"; g.lineWidth = r * 0.1; g.beginPath();
  g.moveTo(cx - r * 0.42, cy - r * 0.34); g.lineTo(cx + r * 0.05, cy - r * 0.34);
  g.moveTo(cx + r * 0.42, cy - r * 0.18); g.lineTo(cx + r * 0.66, cy - r * 0.62); g.stroke();
  g.fillStyle = "#c99067"; g.beginPath(); g.arc(cx - r * 0.18, cy - r * 0.72, r * 0.22, 0, 7); g.fill();
  g.strokeStyle = "#241726"; g.lineWidth = 4; g.stroke();
};
const iconAtap = (g: CanvasRenderingContext2D, cx: number, cy: number, r: number) => {
  g.fillStyle = "#fff6df"; g.fillRect(cx - r * 0.62, cy - r * 0.05, r * 1.24, r * 0.8);
  g.strokeStyle = "#241726"; g.lineWidth = 6; g.strokeRect(cx - r * 0.62, cy - r * 0.05, r * 1.24, r * 0.8);
  g.fillStyle = "#b5503c"; g.beginPath();
  g.moveTo(cx - r * 0.95, cy - r * 0.02); g.lineTo(cx, cy - r * 0.85); g.lineTo(cx + r * 0.95, cy - r * 0.02);
  g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#5f3d22"; g.fillRect(cx - r * 0.2, cy + r * 0.22, r * 0.4, r * 0.53);
  g.strokeStyle = "#e8a13a"; g.lineWidth = r * 0.09; g.beginPath();
  g.moveTo(cx + r * 0.55, cy - r * 0.78); g.lineTo(cx + r * 0.82, cy - r * 0.5); g.stroke();
};

const pantunDraw = (active: number): Draw => (g, W, H) => {
  boardBase("PANTUN HARI GURU")(g, W, H);
  const lines = [
    "Beli semangka di hari Rabu,",
    "makan bersama di atas papan,",
    "selamat Hari Guru untuk Bapak dan Ibu,",
    "saatnya NANTI kita naikin gaji guru.",
  ];
  lines.forEach((ln, i) =>
    fit(g, ln, W * 0.045, H * (0.27 + i * 0.135), W * 0.63, 62,
      i === active ? "#f2d492" : "rgba(255,255,255,0.62)", "left"));
  const icons = [iconSemangka, iconMakan, iconBunga, iconPanahNaik];
  if (active >= 0) {
    g.fillStyle = "rgba(255,246,223,0.16)";
    g.beginPath(); g.ellipse(W * 0.36, H * 0.855, W * 0.31, H * 0.13, 0, 0, 7); g.fill();
    icons[active](g, W * 0.36, H * 0.83, H * 0.155);
  }
};
const cal30Draw = (hl: number): Draw => (g, W, H) => {
  calBase("CORETAN 30 HARI")(g, W, H);
  gridCoret(g, W * 0.045, H * 0.21, W * 0.068, H * 0.105, 10, 3);
  const labels = ["PENGUMUMAN", "BESARAN", "TANGGAL"];
  labels.forEach((lb, i) => {
    const x = W * 0.045 + i * W * 0.245, y = H * 0.58, w = W * 0.225, h = H * 0.36;
    if (i === hl) {
      g.fillStyle = "#fde9a8"; g.fillRect(x - 8, y - 8, w + 16, h + 16);
      g.fillStyle = "#c0353a"; g.beginPath();
      g.moveTo(x + w / 2 - 30, y - H * 0.075); g.lineTo(x + w / 2 + 30, y - H * 0.075);
      g.lineTo(x + w / 2, y - H * 0.02); g.closePath(); g.fill();
    }
    g.strokeStyle = i === hl ? "#c0353a" : "#241726"; g.lineWidth = i === hl ? 13 : 7;
    g.strokeRect(x, y, w, h);
    g.fillStyle = "#241726"; g.fillRect(x, y, w, H * 0.1);
    fit(g, lb, x + w / 2, y + H * 0.052, w - 12, 42, "#ffffff");
    fit(g, "KOSONG", x + w / 2, y + h * 0.66, w - 10, i === hl ? 82 : 62, "#c0353a");
  });
  fit(g, "?", W * 0.9, H * 0.42, 130, 170, "rgba(192,53,58,0.75)");
};
const wargaDraw = (hl: number): Draw => (g, W, H) => {
  g.fillStyle = "#fff6df"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#1f6f5b"; g.fillRect(0, 0, W, H * 0.17);
  fit(g, "KALENDER BARU WARGA", W * 0.42, H * 0.09, W * 0.8, 76, "#ffffff");
  const rows: [string, string][] = [
    ["SENIN", "BEKAL BERGILIR"], ["SELASA", "ANTAR JEMPUT"], ["RABU", "PERBAIKAN ATAP"],
  ];
  const icons = [iconBekal, iconMotor, iconAtap];
  rows.forEach(([day, txt], i) => {
    const y = H * (0.34 + i * 0.24);
    if (i === hl) { g.fillStyle = "#fde9a8"; g.fillRect(W * 0.03, y - H * 0.105, W * 0.72, H * 0.21); }
    g.strokeStyle = "#241726"; g.lineWidth = 7; g.strokeRect(W * 0.05, y - H * 0.075, 62, 62);
    g.strokeStyle = "#1f6f5b"; g.lineWidth = 13; g.beginPath();
    g.moveTo(W * 0.05 + 10, y); g.lineTo(W * 0.05 + 28, y + 22); g.lineTo(W * 0.05 + 56, y - 30); g.stroke();
    fit(g, day, W * 0.16, y - H * 0.055, W * 0.2, 40, "#c0353a", "left");
    fit(g, txt, W * 0.16, y + H * 0.035, W * 0.46, i === hl ? 78 : 66, "#241726", "left");
    if (i === hl) icons[i](g, W * 0.68, y, H * 0.115);
  });
};

const PANEL_DRAWS: Record<string, Draw> = {
  calHook: (g, W, H) => {
    calBase("KENAIKAN GAJI GURU")(g, W, H);
    const x = W * 0.045, y = H * 0.24, w = W * 0.31, h = H * 0.64;
    g.strokeStyle = "#c0353a"; g.lineWidth = 12; g.strokeRect(x, y, w, h);
    g.fillStyle = "#241726"; g.fillRect(x, y, w, H * 0.17);
    fit(g, "TANGGAL", x + w / 2, y + H * 0.048, w - 14, 52, "#ffffff");
    fit(g, "KENAIKAN", x + w / 2, y + H * 0.125, w - 14, 52, "#ffffff");
    g.strokeStyle = "rgba(192,53,58,0.85)"; g.lineWidth = 7; g.setLineDash([18, 13]);
    g.strokeRect(x + 24, y + H * 0.27, w - 48, H * 0.2); g.setLineDash([]);
    fit(g, "KOSONG", x + w / 2, y + H * 0.37, w - 34, 66, "#c0353a");
    fit(g, "NANTI...", W * 0.54, H * 0.47, W * 0.44, 175, "#c0353a");
    fit(g, "(katanya)", W * 0.56, H * 0.72, W * 0.44, 60, "rgba(36,23,38,0.7)");
  },
  calNanti: (g, W, H) => {
    calBase("KALENDER")(g, W, H);
    fit(g, "NANTI", W * 0.38, H * 0.42, W * 0.7, 240, "#c0353a");
    fit(g, "ORANG JAWA", W * 0.38, H * 0.72, W * 0.72, 140, "#241726");
    g.fillStyle = "#f2b63a"; g.beginPath(); g.arc(W * 0.88, H * 0.34, 74, 0, 7); g.fill();
    fit(g, "?", W * 0.88, H * 0.35, 110, 130, "#241726");
  },
  cal30: cal30Draw(-1),
  cal30a: cal30Draw(0),
  cal30b: cal30Draw(1),
  cal30c: cal30Draw(2),
  boardKatanya: (g, W, H) => {
    boardBase("")(g, W, H);
    fit(g, "NAIK GAJI", W * 0.66, H * 0.3, W * 0.6, 140, "#ffffff");
    g.strokeStyle = "#e8a13a"; g.lineWidth = 16; g.beginPath();
    g.moveTo(W * 0.24, H * 0.4); g.lineTo(W * 0.92, H * 0.2); g.stroke();
    fit(g, "BARU KATANYA...", W * 0.66, H * 0.66, W * 0.6, 108, "#f2d492");
    fit(g, "— Bu Tini —", W * 0.66, H * 0.88, W * 0.42, 54, "rgba(255,255,255,0.8)");
  },
  pantun: pantunDraw(-1),
  pantun0: pantunDraw(0),
  pantun1: pantunDraw(1),
  pantun2: pantunDraw(2),
  pantun3: pantunDraw(3),
  boardNanti: (g, W, H) => {
    boardBase("")(g, W, H);
    fit(g, "NANTI", W * 0.58, H * 0.38, W * 0.72, 270, "#f2d492");
    fit(g, "TANGGAL BERAPA?", W * 0.58, H * 0.74, W * 0.76, 104, "#ffffff");
    fit(g, "?", W * 0.1, H * 0.4, 130, 210, "rgba(255,255,255,0.85)");
  },
  bagan: (g, W, H) => {
    g.fillStyle = "#fff6df"; g.fillRect(0, 0, W, H);
    g.strokeStyle = "rgba(36,23,38,0.25)"; g.lineWidth = 5; g.strokeRect(14, 14, W - 28, H - 28);
    fit(g, "BAGAN UANG NEGARA", W * 0.58, H * 0.1, W * 0.76, 72, "#241726");
    const box = (cx: number, cy: number, w: number, h: number, col: string, t1: string, t2: string) => {
      g.fillStyle = col; g.beginPath(); g.roundRect(cx - w / 2, cy - h / 2, w, h, 26); g.fill();
      g.strokeStyle = "#241726"; g.lineWidth = 6; g.stroke();
      fit(g, t1, cx, cy - h * 0.18, w - 24, 56, "#ffffff");
      fit(g, t2, cx, cy + h * 0.24, w - 24, 56, "#ffffff");
    };
    box(W * 0.42, H * 0.36, W * 0.34, H * 0.3, "#2e6f8e", "UANG", "NEGARA");
    box(W * 0.42, H * 0.78, W * 0.34, H * 0.26, "#1f6f5b", "GAJI", "GURU");
    g.strokeStyle = "#c0353a"; g.lineWidth = 10; g.setLineDash([22, 16]); g.beginPath();
    g.moveTo(W * 0.42, H * 0.52); g.lineTo(W * 0.42, H * 0.63); g.stroke(); g.setLineDash([]);
    fit(g, "MENUNGGU...", W * 0.42, H * 0.575, W * 0.34, 44, "#c0353a");
    // maling silhouette with money bag + borgol, right side of the chart
    const mx = W * 0.8, my = H * 0.44;
    g.fillStyle = "#241726";
    g.beginPath(); g.arc(mx, my - H * 0.16, 46, 0, 7); g.fill();
    g.beginPath(); g.roundRect(mx - 52, my - H * 0.1, 104, H * 0.34, 40); g.fill();
    g.beginPath(); g.ellipse(mx + 96, my + H * 0.05, 62, 76, 0.3, 0, 7); g.fill();
    fit(g, "Rp", mx + 96, my + H * 0.05, 90, 58, "#f2d492");
    g.strokeStyle = "#8d949c"; g.lineWidth = 13;
    for (const dx of [-86, 6]) { g.beginPath(); g.arc(mx + dx, my + H * 0.3, 40, 0, 7); g.stroke(); }
    g.lineWidth = 8; g.beginPath(); g.moveTo(mx - 48, my + H * 0.3); g.lineTo(mx - 32, my + H * 0.3); g.stroke();
    fit(g, "KORUPTOR", mx, H * 0.88, W * 0.3, 54, "#c0353a");
  },
  calBesok: (g, W, H) => {
    calBase("KALENDER KELAS")(g, W, H);
    gridCoret(g, W * 0.05, H * 0.22, W * 0.052, H * 0.1, 7, 3);
    ["BESOK", "LUSA", "MBESOK"].forEach((w, i) =>
      fit(g, w, W * 0.68, H * (0.34 + i * 0.24), W * 0.5, 128, i === 2 ? "#c0353a" : "#241726"));
    g.strokeStyle = "#c0353a"; g.lineWidth = 9; g.beginPath();
    g.ellipse(W * 0.68, H * 0.82, W * 0.2, H * 0.11, -0.04, 0, 7); g.stroke();
  },
  boardBaca: (g, W, H) => {
    boardBase("BELAJAR MEMBACA")(g, W, H);
    fit(g, "A  B  C", W * 0.5, H * 0.36, W * 0.8, 170, "#ffffff");
    fit(g, "BA-CA", W * 0.22, H * 0.68, W * 0.42, 128, "#f2d492");
    fit(g, "BU-KU", W * 0.78, H * 0.68, W * 0.42, 128, "#f2d492");
  },
  boardWarga: wargaDraw(-1),
  boardWargaA: wargaDraw(0),
  boardWargaB: wargaDraw(1),
  boardWargaC: wargaDraw(2),
  calHariIni: (g, W, H) => {
    calBase("KALENDER WARGA")(g, W, H);
    const x = W * 0.045, y = H * 0.24, w = W * 0.3, h = H * 0.62;
    g.strokeStyle = "#241726"; g.lineWidth = 7; g.strokeRect(x, y, w, h);
    g.fillStyle = "#241726"; g.fillRect(x, y, w, H * 0.13);
    fit(g, "KENAIKAN", x + w / 2, y + H * 0.045, w - 14, 46, "#ffffff");
    fit(g, "TANGGAL:", x + w / 2, y + H * 0.105, w - 14, 42, "#ffffff");
    g.strokeStyle = "rgba(192,53,58,0.8)"; g.lineWidth = 6; g.setLineDash([16, 12]);
    g.strokeRect(x + 22, y + H * 0.24, w - 44, H * 0.2); g.setLineDash([]);
    fit(g, "(kosong)", x + w / 2, y + H * 0.34, w - 30, 48, "rgba(192,53,58,0.9)");
    fit(g, "HARI INI", W * 0.55, H * 0.5, W * 0.46, 145, "#241726");
    g.strokeStyle = "#c0353a"; g.lineWidth = 19; g.beginPath();
    g.ellipse(W * 0.55, H * 0.5, W * 0.245, H * 0.175, -0.05, 0, 7); g.stroke();
    fit(g, "warga saling menjaga", W * 0.55, H * 0.84, W * 0.46, 52, "#1f6f5b");
  },
  boardMbesok: (g, W, H) => {
    boardBase("")(g, W, H);
    fit(g, "MBESOK", W * 0.5, H * 0.22, W * 0.8, 205, "#f2d492");
    fit(g, "KAMI TETAP", W * 0.5, H * 0.46, W * 0.52, 118, "#ffffff");
    fit(g, "MENGAJAR", W * 0.5, H * 0.68, W * 0.5, 132, "#ffffff");
    g.strokeStyle = "#f2b63a"; g.lineWidth = 9;
    g.beginPath(); g.arc(W * 0.88, H * 0.16, 42, 0, 7); g.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.beginPath();
      g.moveTo(W * 0.88 + Math.cos(a) * 56, H * 0.16 + Math.sin(a) * 56);
      g.lineTo(W * 0.88 + Math.cos(a) * 78, H * 0.16 + Math.sin(a) * 78); g.stroke();
    }
  },
};

type Key = { pos: [number, number, number]; look: [number, number, number]; fov: number; roll: number };
type Place = {
  key: string; draw: (p: Pen) => void; x: number; z: number;
  scale?: number; y?: number; bob?: "idle" | "clap" | "step" | "none"; rotZ?: number;
};
type Shot = { a: Key; b: Key; u?: number; focus?: [number, number, number]; places: Place[] };
const K = (pos: [number, number, number], look: [number, number, number], fov = 46, roll = 0): Key =>
  ({ pos, look, fov, roll });

const YARD = 0, CLS = 60;

export class GuruWorld {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private blobs: THREE.Mesh[] = [];
  private sun: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;
  private sky: THREE.Mesh;
  private skyMat: THREE.ShaderMaterial;
  private sunSprite: THREE.Sprite;
  private clouds: THREE.Mesh[] = [];
  private cloudBase: number[] = [];
  private flag!: THREE.Mesh;
  private panels = new Map<string, THREE.Group>();
  private puddle!: THREE.Mesh;
  private borgol = new THREE.Group();
  private kit: Kit;
  private proof: boolean;

  constructor(kit: Kit, proof = false) {
    this.kit = kit;
    this.proof = proof;
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: {
        c0: { value: untone(LOOK.day.sky.c[0]) }, c1: { value: untone(LOOK.day.sky.c[1]) },
        c2: { value: untone(LOOK.day.sky.c[2]) }, c3: { value: untone(LOOK.day.sky.c[3]) },
        c4: { value: untone(LOOK.day.sky.c[4]) },
        e: { value: new THREE.Vector4(...LOOK.day.sky.e.slice(1).map((d) => (d * Math.PI) / 180)) },
      },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(600, 40, 20), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    const sunTex = ctex("sunDiscV2", 128, 128, (g) => {
      const gr = g.createRadialGradient(64, 64, 20, 64, 64, 64);
      gr.addColorStop(0, "rgba(255,252,235,1)"); gr.addColorStop(0.45, "rgba(255,240,200,0.95)");
      gr.addColorStop(1, "rgba(255,240,200,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    });
    this.sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: sunTex, color: new THREE.Color(3.2, 2.6, 1.7), fog: false, depthWrite: false, transparent: true,
    }));
    this.sunSprite.scale.setScalar(64); this.sunSprite.layers.set(NOINK); this.sunSprite.frustumCulled = false;
    R.add(this.sunSprite);
    for (let i = 0; i < 7; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({ map: cloudHD(i % 4, LOOK.day.cloud), transparent: true, depthWrite: false, fog: false }));
      const w = 62 + (i % 3) * 30;
      m.position.set(-210 + i * 70, 78 + (i % 3) * 22, -280 - (i % 2) * 50);
      m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK); m.frustumCulled = false;
      this.clouds.push(m); this.cloudBase.push(m.position.x); R.add(m);
    }
    const L = LIGHTS.day;
    this.hemi = new THREE.HemisphereLight(L.sky, L.ground, L.hemiI);
    this.sun = new THREE.DirectionalLight(L.sunCol, L.sunI);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    const sc = this.sun.shadow.camera;
    sc.left = -17; sc.right = 17; sc.top = 17; sc.bottom = -17; sc.near = 1; sc.far = 80;
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias;
    const fill = new THREE.DirectionalLight("#9fb8ff", 0.35);
    fill.position.set(-12, 8, 14);
    R.add(this.hemi, this.sun, this.sun.target, fill, fill.target);

    const blobTex = ctex("blobV2", 128, 128, (g) => {
      const gr = g.createRadialGradient(64, 64, 8, 64, 64, 62);
      gr.addColorStop(0, "rgba(30,25,45,0.42)"); gr.addColorStop(1, "rgba(30,25,45,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    });
    for (let i = 0; i < 16; i++) {
      this.actors.push(new Actor(R));
      const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5),
        new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
      blob.rotation.x = -Math.PI / 2; blob.position.y = 0.035;
      blob.layers.set(NOINK); blob.renderOrder = 0.5; blob.visible = false;
      this.blobs.push(blob); R.add(blob);
    }

    const b = new Batch();
    const grassM = lam("grassHD", () => ({ map: grassHD() }));
    const cobbleM = lam("cobbleHD", () => ({ map: cobbleHD() }));
    b.add(quad(V(-90, -0.04, 80), V(150, -0.04, 80), V(150, -0.04, -170), V(-90, -0.04, -170), 120, 85), grassM);
    const copeM = lam("copeV2", () => ({ map: stoneHD("copeV2", ["#e6dccd", "#ddd3c3", "#ece4d6", "#d6cbba"], "#aea293") }));
    // schoolyard plaza + path through the gate
    b.add(boxGeo(V(-8.6, -0.06, -6.4), V(8.6, 0.02, 11.4), 2), cobbleM);
    b.add(boxGeo(V(-3.4, -0.05, 11.4), V(3.4, 0.015, 34), 2), cobbleM);
    b.add(boxGeo(V(-8.85, 0, -6.4), V(-8.6, 0.16, 11.4), 2), copeM);
    b.add(boxGeo(V(8.6, 0, -6.4), V(8.85, 0.16, 11.4), 2), copeM);
    const hill = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
    const hm = [lam("hillV2a", () => ({ color: "#78b257" })), lam("hillV2b", () => ({ color: "#6aa24e" })), lam("hillV2c", () => ({ color: "#8bbf63" }))];
    ([[-70, -145, 95, 30, 55], [55, -165, 125, 38, 65], [175, -140, 100, 30, 55], [-190, -120, 80, 24, 50]] as const)
      .forEach(([x, z, sx, sy, sz], i) =>
        b.add(hill, hm[i % 3], new THREE.Matrix4().compose(V(x, -2, z), new THREE.Quaternion(), V(sx, sy, sz))));
    this.buildYard(b);
    this.buildClass(b);
    b.build(R);
    this.buildPanels();
    if (proof) {
      // foreground depth for the RicksClips-fix proof: near plant + hanging
      // lamp at the frame edges, desks already sit at z=6 in the classroom
      const fgPlant = kitClone(kit, "plant_bushDetailed", 1.35);
      if (fgPlant) { fgPlant.position.set(CLS - 3.1, 0, 5.3); R.add(fgPlant); }
      const fgFlower = kitClone(kit, "flower_redA", 0.95);
      if (fgFlower) { fgFlower.position.set(CLS + 3.0, 0, 5.0); R.add(fgFlower); }
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.7, 8), M.woodDark());
      cord.position.set(CLS + 2.15, 5.85, 4.4); R.add(cord);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.5, 20, 1, true),
        lam("lampShadeProof", () => ({ color: "#1f6f5b", side: THREE.DoubleSide })));
      shade.position.set(CLS + 2.15, 4.95, 4.4); shade.castShadow = true; R.add(shade);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.0, 1.2), fog: false }));
      bulb.position.set(CLS + 2.15, 4.78, 4.4); bulb.layers.set(NOINK); R.add(bulb);
    }
    // tea puddle (sentence 8, grows as the tea spills)
    const pudTex = ctex("teaPuddle", 128, 128, (g) => {
      g.fillStyle = "rgba(150,92,36,0.85)";
      g.beginPath(); g.ellipse(64, 64, 56, 34, 0.2, 0, 7); g.fill();
      g.fillStyle = "rgba(190,128,52,0.8)";
      g.beginPath(); g.ellipse(50, 56, 30, 17, 0.2, 0, 7); g.fill();
    });
    this.puddle = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.0),
      new THREE.MeshBasicMaterial({ map: pudTex, transparent: true, depthWrite: false }));
    this.puddle.rotation.x = -Math.PI / 2;
    this.puddle.layers.set(NOINK); this.puddle.renderOrder = 0.5; this.puddle.visible = false;
    R.add(this.puddle);
    // borgol besar: two steel rings + chain links, gated to sentence 10
    const steel = lam("borgolSteel", () => ({ color: "#aab2ba" }));
    for (const dx of [-0.34, 0.34]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.055, 12, 32), steel);
      ring.position.set(dx, 0, 0); ring.castShadow = true;
      this.borgol.add(ring);
    }
    for (let i = 0; i < 3; i++) {
      const link = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.028, 8, 18), steel);
      link.position.set(-0.14 + i * 0.14, 0.02, 0);
      link.rotation.y = i % 2 ? Math.PI / 2 : 0;
      this.borgol.add(link);
    }
    this.borgol.position.set(CLS - 0.78, 1.02, 2.85);
    this.borgol.scale.setScalar(0.92);
    this.borgol.visible = false;
    R.add(this.borgol);
  }

  /** relief school: plinth, pilasters, porch, gable roofHD, shuttered windows */
  private buildYard(b: Batch) {
    const kit = this.kit;
    const wallM = lam("wallSekolah", () => ({ color: "#f3e2b8" }));
    const accM = lam("accSekolah", () => ({ color: "#b02a30" }));
    const copeM = lam("copeV2", () => ({ map: stoneHD("copeV2", ["#e6dccd", "#ddd3c3", "#ece4d6", "#d6cbba"], "#aea293") }));
    const roofM = lam("roofHD#b5503c", () => ({ map: roofHD("#b5503c"), side: THREE.DoubleSide }));
    const winM = lam("winSekolah", () => ({ color: "#2c3e55" }));
    const shutM = lam("shutSekolah", () => ({ color: "#2f7a4a" }));
    const hw = 8, h = 6.15;
    b.add(boxGeo(V(-hw, 0, -13), V(hw, h, -8), 0), wallM);
    b.add(boxGeo(V(-hw - 0.25, 0, -13.2), V(hw + 0.25, 0.55, -7.75), 2), copeM);
    b.add(boxGeo(V(-hw - 0.3, h - 0.33, -13.3), V(hw + 0.3, h, -7.7)), accM);
    for (const x of [-0.9, -0.45, 0.45, 0.9])
      b.add(boxGeo(V(x * hw - 0.34, 0, -8.18), V(x * hw + 0.34, h, -7.82)), accM);
    const ridgeY = h + 2.3;
    b.add(quad(V(-hw - 0.9, h - 0.15, -7.15), V(hw + 0.9, h - 0.15, -7.15), V(hw + 0.9, ridgeY, -10.5), V(-hw - 0.9, ridgeY, -10.5), 4.5, 1.1), roofM);
    b.add(quad(V(hw + 0.9, h - 0.15, -13.85), V(-hw - 0.9, h - 0.15, -13.85), V(-hw - 0.9, ridgeY, -10.5), V(hw + 0.9, ridgeY, -10.5), 4.5, 1.1), roofM);
    b.add(tri(V(-hw, h, -13), V(-hw, h, -8), V(-hw, ridgeY - 0.15, -10.5)), wallM);
    b.add(tri(V(hw, h, -8), V(hw, h, -13), V(hw, ridgeY - 0.15, -10.5)), wallM);
    b.add(boxGeo(V(-hw - 0.9, ridgeY - 0.1, -10.72), V(hw + 0.9, ridgeY + 0.18, -10.28)), accM);
    for (const x of [-0.8, -0.275, 0.275, 0.8]) {
      const px = x * hw;
      b.add(boxGeo(V(px - 0.24, 0, -6.35), V(px + 0.24, 3.9, -5.87)), M.white());
      b.add(boxGeo(V(px - 0.34, 3.62, -6.45), V(px + 0.34, 3.9, -5.77)), accM);
      b.add(boxGeo(V(px - 0.34, 0, -6.45), V(px + 0.34, 0.42, -5.77)), copeM);
    }
    b.add(quad(V(-hw + 0.4, 4.28, -5.35), V(hw - 0.4, 4.28, -5.35), V(hw - 0.4, 4.85, -8.1), V(-hw + 0.4, 4.85, -8.1), 3.8, 0.8), roofM);
    b.add(boxGeo(V(-hw + 0.4, 4.02, -5.5), V(hw - 0.4, 4.3, -5.32)), accM);
    for (let i = 0; i < 3; i++)
      b.add(boxGeo(V(-2.6 - i * 0.35, 0, -6.1 + i * 0.42), V(2.6 + i * 0.35, 0.42 - i * 0.14, -5.0 + i * 0.42), 2), copeM);
    b.add(boxGeo(V(-1.05, 0.42, -8.06), V(1.05, 3.3, -7.86)), M.woodDark());
    b.add(boxGeo(V(-0.08, 0.42, -7.9), V(0.08, 3.3, -7.8)), M.wood());
    for (const x of [-0.675, 0.675]) {
      const wx = x * hw;
      b.add(boxGeo(V(wx - 1.25, 1.55, -8.1), V(wx + 1.25, 3.75, -7.88)), M.trim());
      b.add(boxGeo(V(wx - 1.05, 1.75, -8.04), V(wx + 1.05, 3.55, -7.9)), winM);
      b.add(boxGeo(V(wx - 0.05, 1.75, -7.96), V(wx + 0.05, 3.55, -7.86)), M.trim());
      b.add(boxGeo(V(wx - 1.05, 2.6, -7.96), V(wx + 1.05, 2.7, -7.86)), M.trim());
      for (const s of [-1, 1])
        b.add(boxGeo(V(wx + s * 1.32 - 0.3, 1.62, -8.02), V(wx + s * 1.32 + 0.3, 3.68, -7.9)), shutM);
      b.add(boxGeo(V(wx - 1.4, 1.38, -8.12), V(wx + 1.4, 1.56, -7.78), 2), copeM);
    }
    const sgn = textPlane("signSekolah", 4.6, 0.85, signDraw(["SDN DESA KEMANG"], "#1f6f5b", "#ffffff", 76));
    sgn.position.set(0, 5.35, -5.05); sgn.rotation.x = -0.05;
    const banner = textPlane("bannerGuru", 4.2, 0.78, (g, W, H) => {
      g.fillStyle = "#fff6df"; g.fillRect(0, 0, W, H);
      g.fillStyle = "#c0353a"; g.fillRect(0, 0, W, 16); g.fillRect(0, H - 16, W, 16);
      fit(g, "SELAMAT HARI GURU", W / 2, H / 2 + 4, W * 0.92, 104, "#241726");
    });
    banner.position.set(0, 3.62, -5.24);
    this.root.add(sgn, banner);
    // kampung layers + Kenney dressing
    house(b, -15.5, -12.5, 0.3, 8, 7, 5.4, 1, 0);
    house(b, 15.8, -13.5, -0.28, 8, 7, 5.8, 4, 0);
    house(b, -25, -24, 0.14, 9, 8, 6.4, 2, 0);
    house(b, 26, -26, -0.1, 9, 8, 6, 6, 0);
    house(b, -13, -30, 0.05, 8, 7, 5.6, 5, 0);
    house(b, 12, -34, -0.04, 9, 8, 6.2, 3, 0);
    const trees: [string, number, number, number][] = [
      ["tree_oak", -7.7, -2.6, 6.6], ["tree_default", 8.0, -2.2, 6.1],
      ["tree_fat", -12.5, -9.5, 6.4], ["tree_detailed", 13, -10, 7],
      ["tree_oak", -19, -17, 8.4], ["tree_default", 20, -19, 8],
      ["tree_cone", -8.8, -16, 6], ["tree-high-round", 9.2, -17, 7.4],
    ];
    for (const [n, x, z, th] of trees) prop(b, kit, n, x, 0, z, th, x * 1.7);
    for (const [x, z, ph] of [[-7.6, -7.2, 1.25], [7.6, -7.2, 1.25], [-4.9, -7.4, 1.0], [4.9, -7.4, 1.0],
      [-9.3, 1.5, 1.35], [9.6, 2.2, 1.3], [-5.2, 10.6, 1.2], [5.2, 10.6, 1.2]] as const)
      prop(b, kit, "plant_bushLarge", x, 0, z, ph, x);
    for (const [x, z] of [[-8.2, 5.5], [8.2, 6.2], [-10.5, -1], [10.8, -0.5]] as const)
      prop(b, kit, "hedge", x, 0, z, 1.15, x > 0 ? 0.25 : -0.25);
    const flowers = ["flower_redA", "flower_yellowA", "flower_purpleA"];
    for (let i = 0; i < 30; i++) {
      const x = -11 + ((i * 37) % 23) + (i % 3) * 0.4, z = -6.8 + ((i * 53) % 17);
      if (Math.abs(x) < 4.6 && z > -2) continue;
      prop(b, kit, flowers[i % 3], x, 0, z, 0.55, i);
    }
    for (let i = 0; i < 22; i++) {
      const x = -12 + ((i * 41) % 25), z = -7 + ((i * 29) % 18);
      if (Math.abs(x) < 4.8 && z > -2) continue;
      prop(b, kit, i % 2 ? "grass_large" : "grass", x, 0, z, 0.7, i * 2);
    }
    prop(b, kit, "stall-bench", -6.4, 0, 3.4, 0.95, 0.35);
    prop(b, kit, "stall-bench", 6.6, 0, 2.6, 0.95, -0.4);
    prop(b, kit, "cart", 6.3, 0, 6.4, 1.9, -0.8);
    prop(b, kit, "lantern", -5.9, 0, -3.4, 2.95);
    prop(b, kit, "lantern", 5.9, 0, -3.4, 2.95);
    prop(b, kit, "banner-red", -7.3, 0, -5.6, 3.9, 0.12);
    prop(b, kit, "banner-green", 7.3, 0, -5.6, 3.9, -0.12);
    for (const sx of [-1, 1]) {
      for (let z = -3.5; z <= 10.5; z += 1.55)
        b.add(boxGeo(V(sx * 6.15 - 0.07, 0, z - 0.07), V(sx * 6.15 + 0.07, 1.02, z + 0.07)), M.woodDark());
      for (const y of [0.42, 0.82])
        b.add(boxGeo(V(sx * 6.15 - 0.045, y, -3.6), V(sx * 6.15 + 0.045, y + 0.11, 10.6)), M.wood());
    }
    // bunting over the yard (Hari Guru)
    const buntCols = ["#d23b3b", "#f3d35a", "#3f6fb5", "#f7f1e1", "#2f8a4f"];
    for (const sx of [-1, 1])
      b.add(boxGeo(V(sx * 5.6 - 0.06, 0, -3.96), V(sx * 5.6 + 0.06, 3.55, -3.84)), M.woodDark());
    for (let i = 0; i < 17; i++) {
      const u = i / 16, x = -5.6 + u * 11.2, y = 3.55 - Math.sin(u * Math.PI) * 0.55;
      b.add(tri(V(-0.21, 0, 0), V(0.21, 0, 0), V(0, -0.46, 0)),
        lam("bunt" + buntCols[i % 5], () => ({ color: buntCols[i % 5], side: THREE.DoubleSide })),
        new THREE.Matrix4().makeTranslation(x, y, -3.9));
    }
    // gate: brick pillars + arch + low side walls (z=11.5, behind yard camera)
    const brickM = lam("brickGate", () => ({ color: "#a34a34" }));
    for (const sx of [-1, 1]) {
      b.add(boxGeo(V(sx * 2.0 - 0.42, 0, 11.08), V(sx * 2.0 + 0.42, 3.05, 11.92)), brickM);
      b.add(boxGeo(V(sx * 2.0 - 0.55, 3.05, 10.95), V(sx * 2.0 + 0.55, 3.3, 12.05)), copeM);
      b.add(boxGeo(V(sx * 2.0 - 0.5, 0, 11.0), V(sx * 2.0 + 0.5, 0.5, 12.0)), copeM);
      b.add(boxGeo(V(sx > 0 ? 2.42 : -8.6, 0, 11.3), V(sx > 0 ? 8.6 : -2.42, 1.05, 11.7)), wallM);
      b.add(boxGeo(V(sx > 0 ? 2.42 : -8.6, 1.05, 11.24), V(sx > 0 ? 8.6 : -2.42, 1.22, 11.76)), accM);
      for (let x = 3.3; x <= 8.3; x += 1.0)
        b.add(boxGeo(V(sx * x - 0.045, 1.22, 11.44), V(sx * x + 0.045, 1.85, 11.56)), M.woodDark());
      b.add(boxGeo(V(sx > 0 ? 2.9 : -8.5, 1.68, 11.45), V(sx > 0 ? 8.5 : -2.9, 1.8, 11.55)), M.wood());
    }
    b.add(boxGeo(V(-2.55, 3.3, 11.12), V(2.55, 4.0, 11.88)), accM);
    b.add(boxGeo(V(-2.72, 4.0, 11.02), V(2.72, 4.18, 11.98)), copeM);
    const gateSign = textPlane("gateSign", 2.75, 0.52, signDraw(["SDN DESA KEMANG"], "#b02a30", "#ffffff", 72));
    gateSign.position.set(0, 3.65, 11.94);
    const gateSignIn = textPlane("gateSign", 2.75, 0.52, signDraw(["SDN DESA KEMANG"], "#b02a30", "#ffffff", 72));
    gateSignIn.position.set(0, 3.65, 11.06); gateSignIn.rotation.y = Math.PI;
    this.root.add(gateSign, gateSignIn);
    // flag pole + Indonesian flag
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 7.4, 10), M.white());
    pole.position.set(-5.4, 3.7, -4.6); pole.castShadow = true;
    this.root.add(pole);
    const flagTex = ctex("flagID", 256, 160, (g) => {
      g.fillStyle = "#d23b3b"; g.fillRect(0, 0, 256, 80);
      g.fillStyle = "#ffffff"; g.fillRect(0, 80, 256, 80);
    });
    flagTex.wrapS = flagTex.wrapT = THREE.ClampToEdgeWrapping;
    const flagGeo = new THREE.PlaneGeometry(1.7, 1.05, 14, 4);
    const fp = flagGeo.attributes.position;
    for (let i = 0; i < fp.count; i++) {
      const x = fp.getX(i);
      fp.setZ(i, Math.sin((x + 0.85) * 3.4) * 0.09 * ((x + 0.85) / 1.7));
    }
    flagGeo.computeVertexNormals();
    this.flag = new THREE.Mesh(flagGeo, lam("flagIDm", () => ({ map: flagTex, side: THREE.DoubleSide })));
    this.flag.position.set(-5.4 + 0.87, 6.75, -4.6);
    this.flag.castShadow = true;
    this.root.add(this.flag);
    const fg = kitClone(kit, "plant_bushDetailed", 1.12);
    if (fg) { fg.position.set(-4.4, 0, 8.8); this.root.add(fg); }
    const fg2 = kitClone(kit, "flower_redA", 0.8);
    if (fg2) { fg2.position.set(4.1, 0, 8.2); this.root.add(fg2); }
  }

  private desk(b: Batch, x: number, z: number, yaw = 0) {
    const rot = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z);
    const ub = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, m: THREE.Material) =>
      b.add(boxGeo(V(x0, y0, z0), V(x1, y1, z1)), m, rot);
    ub(-0.62, 0.72, -0.34, 0.62, 0.82, 0.34, M.wood());
    ub(-0.62, 0.6, -0.3, 0.62, 0.72, 0.3, M.woodDark());
    for (const [dx, dz] of [[-0.52, -0.24], [0.52, -0.24], [-0.52, 0.24], [0.52, 0.24]] as const)
      ub(dx - 0.04, 0, dz - 0.04, dx + 0.04, 0.72, dz + 0.04, M.woodDark());
    // bench behind the desk + a book left on top
    ub(-0.55, 0.42, -0.95, 0.55, 0.5, -0.62, M.wood());
    for (const dx of [-0.45, 0.45]) ub(dx - 0.04, 0, -0.86, dx + 0.04, 0.42, -0.7, M.woodDark());
    ub(-0.3, 0.82, -0.16, 0.05, 0.9, 0.18, lam("bookRed", () => ({ color: "#b02a30" })));
    ub(0.14, 0.82, -0.1, 0.44, 0.88, 0.16, lam("bookBlue", () => ({ color: "#2e6f8e" })));
  }

  private buildClass(b: Batch) {
    const cx = CLS;
    const floorM = lam("floorTileV2", () => ({ map: stoneHD("floorTileV2", ["#e8dcc0", "#ded0b2", "#efe4c8", "#d5c5a2"], "#b3a284") }));
    const wallM = lam("wallKelas", () => ({ color: "#f7ead0" }));
    b.add(boxGeo(V(cx - 9.5, -0.1, -10), V(cx + 9.5, 0, 10), 2), floorM);
    b.add(boxGeo(V(cx - 3.9, 0.01, -3.2), V(cx + 3.9, 0.07, 5.4), 2), lam("rugKelas", () => ({ color: "#9a6a58" })));
    b.add(boxGeo(V(cx - 3.55, 0.07, -2.85), V(cx + 3.55, 0.1, 5.05), 2), lam("rugKelasIn", () => ({ color: "#a87a62" })));
    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(17.4, 0.25, 13.6),
      lam("ceilingKelas", () => ({ color: "#fff2d8" })));
    ceiling.position.set(cx, 6.72, -2.2);
    ceiling.receiveShadow = true;
    this.root.add(ceiling);
    b.add(boxGeo(V(cx - 8.5, 0, -8.7), V(cx + 8.5, 6.6, -8.1)), wallM);
    b.add(boxGeo(V(cx - 8.7, 0, -8.7), V(cx - 8.1, 6.6, 4.5)), wallM);
    b.add(boxGeo(V(cx + 8.1, 0, -8.7), V(cx + 8.7, 6.6, 4.5)), wallM);
    b.add(boxGeo(V(cx - 8.5, 0, -8.16), V(cx + 8.5, 1.05, -8.04)), lam("wainsKelas", () => ({ color: "#1f6f5b" })));
    b.add(boxGeo(V(cx - 8.5, 5.9, -8.16), V(cx + 8.5, 6.25, -8.04)), lam("accSekolah", () => ({ color: "#b02a30" })));
    for (const z of [-7.6, -4.6, -1.6, 1.4])
      b.add(boxGeo(V(cx - 8.5, 6.42, z - 0.11), V(cx + 8.5, 6.6, z + 0.11)),
        lam("beamWarmV2", () => ({ color: "#a06a38" })));
    const winWarm = lam("winWarmIn", () => ({ color: "#ffd9a0" }));
    for (const x of [-6.1, 6.1]) {
      b.add(boxGeo(V(cx + x - 1.15, 1.7, -8.14), V(cx + x + 1.15, 3.9, -8.02)), M.trim());
      b.add(boxGeo(V(cx + x - 0.95, 1.9, -8.1), V(cx + x + 0.95, 3.7, -8.0)), winWarm);
      b.add(boxGeo(V(cx + x - 0.05, 1.9, -8.06), V(cx + x + 0.05, 3.7, -7.98)), M.trim());
      b.add(boxGeo(V(cx + x - 0.95, 2.75, -8.06), V(cx + x + 0.95, 2.85, -7.98)), M.trim());
    }
    for (const sx of [-1, 1]) for (const z of [-5.5, -1.5, 2.0]) {
      b.add(boxGeo(V(cx + sx * 8.12 - 0.06, 1.9, z - 1.0), V(cx + sx * 8.12 + 0.06, 3.7, z + 1.0)), winWarm);
      b.add(boxGeo(V(cx + sx * 8.1 - 0.08, 1.75, z - 1.12), V(cx + sx * 8.1 + 0.08, 1.9, z + 1.12)), M.trim());
    }
    // alphabet poster + clock + small flag on the back wall
    const poster = textPlane("posterABC", 2.6, 1.7, (g, W, H) => {
      g.fillStyle = "#fff6df"; g.fillRect(0, 0, W, H);
      const cols = ["#c0353a", "#2e6f8e", "#1f6f5b", "#e8a13a"];
      "ABCDEFGHIJKL".split("").forEach((ch, i) =>
        fit(g, ch, W * (0.12 + (i % 6) * 0.155), H * (0.3 + Math.floor(i / 6) * 0.42), W * 0.14, 120, cols[i % 4]));
    });
    poster.position.set(cx - 4.3, 4.55, -8.0);
    const clock = textPlane("clockKelas", 1.15, 1.15, (g, W, H) => {
      g.fillStyle = "#fffdf4"; g.beginPath(); g.arc(W / 2, H / 2, W * 0.46, 0, 7); g.fill();
      g.strokeStyle = "#241726"; g.lineWidth = 18; g.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        g.lineWidth = 9; g.beginPath();
        g.moveTo(W / 2 + Math.cos(a) * W * 0.38, H / 2 + Math.sin(a) * H * 0.38);
        g.lineTo(W / 2 + Math.cos(a) * W * 0.43, H / 2 + Math.sin(a) * H * 0.43); g.stroke();
      }
      g.lineWidth = 20; g.beginPath(); g.moveTo(W / 2, H / 2); g.lineTo(W / 2, H * 0.24); g.stroke();
      g.lineWidth = 14; g.beginPath(); g.moveTo(W / 2, H / 2); g.lineTo(W * 0.68, H * 0.58); g.stroke();
    });
    (clock.material as THREE.MeshBasicMaterial).transparent = true;
    clock.position.set(cx + 4.4, 4.7, -8.0);
    this.root.add(poster, clock);
    // desk rows (sides + foreground corners, stage centre kept clear)
    for (const [dx, dz] of [[-3.4, -4.4], [-3.4, -2.2], [3.4, -4.4], [3.4, -2.2],
      [-3.6, 0.4], [3.6, 0.4], [-1.28, 6.0], [1.28, 6.2]] as const)
      this.desk(b, cx + dx, dz, (dx > 0 ? -1 : 1) * 0.05);
    // teacher desk + globe + book shelves
    this.desk(b, cx + 4.6, -6.2, 0.12);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 14),
      lam("globeKelas", () => ({ color: "#3e7cb1" })));
    globe.position.set(cx + 4.6, 1.45, -6.2); globe.castShadow = true;
    const globeStand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.22, 0.3, 10), M.woodDark());
    globeStand.position.set(cx + 4.6, 0.98, -6.2);
    this.root.add(globe, globeStand);
    const jarCols = ["#c96f2e", "#3e7cb1", "#b02a30", "#6a9a52", "#d9a03a", "#7a5aa0"];
    for (const y of [1.5, 2.3, 3.1]) {
      b.add(boxGeo(V(cx + 7.15, y, -6.6), V(cx + 7.95, y + 0.1, -3.4)), M.wood());
      for (let i = 0; i < 6; i++) {
        const z = -6.25 + i * 0.52;
        b.add(boxGeo(V(cx + 7.32, y + 0.1, z - 0.16), V(cx + 7.78, y + 0.62, z + 0.16)),
          lam("jar" + jarCols[(i + Math.round(y * 10)) % 6], () => ({ color: jarCols[(i + Math.round(y * 10)) % 6] })));
      }
    }
    prop(b, this.kit, "plant_bushLarge", cx - 7.3, 0, -0.6, 1.05);
    prop(b, this.kit, "plant_bushLarge", cx + 7.3, 0, 1.2, 1.0);
    prop(b, this.kit, "banner-red", cx - 7.1, 0, -7.0, 3.1);
    prop(b, this.kit, "banner-green", cx + 7.1, 0, -7.0, 3.1);
    // warm light shafts from the back windows
    const shaftMat = new THREE.MeshBasicMaterial({
      color: "#ffdfae", transparent: true, opacity: 0.15, depthWrite: false,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    });
    for (const x of [-6.1, 6.1]) {
      const shaft = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 7.5), shaftMat);
      shaft.position.set(cx + x + 0.7, 2.1, -4.6);
      shaft.rotation.set(1.05, 0, 0.12);
      shaft.layers.set(NOINK); shaft.renderOrder = 0.4;
      this.root.add(shaft);
    }
  }

  /** standing evidence panel: posts + frame + readable text plane, grounded */
  private panel(name: string, w: number, h: number, x: number, z: number, frameCol: string) {
    const g = new THREE.Group();
    const b = new Batch();
    const cy = 2.62;
    b.add(boxGeo(V(-w / 2 - 0.09, cy - h / 2 - 0.09, -0.09), V(w / 2 + 0.09, cy + h / 2 + 0.09, 0.02)),
      lam("frame" + frameCol, () => ({ color: frameCol })));
    for (const sx of [-1, 1])
      b.add(boxGeo(V(sx * (w / 2 - 0.42) - 0.07, 0, -0.07), V(sx * (w / 2 - 0.42) + 0.07, cy - h / 2 + 0.1, 0.05)), M.woodDark());
    b.add(boxGeo(V(-w / 2 + 0.2, 0.32, -0.05), V(w / 2 - 0.2, 0.44, 0.03)), M.wood());
    b.add(boxGeo(V(-w / 2 - 0.09, cy - h / 2 - 0.2, -0.02), V(w / 2 + 0.09, cy - h / 2 - 0.08, 0.22)), M.wood()); // chalk tray
    b.build(g);
    const t = textPlane("panel-" + name, w, h, PANEL_DRAWS[name]);
    t.position.set(0, cy, 0.06);
    g.add(t);
    // chalk sticks resting on the tray
    for (const dx of [-w / 2 + 0.5, w / 2 - 0.55]) {
      const chalk = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 8), M.white());
      chalk.rotation.z = Math.PI / 2; chalk.position.set(dx, cy - h / 2 - 0.1, 0.12);
      g.add(chalk);
    }
    g.position.set(x, 0, z);
    this.root.add(g);
    this.panels.set(name, g);
  }

  private buildPanels() {
    // yard pengumuman board (left of stage, character foreground right)
    this.panel("calHook", 4.35, 2.75, -0.4, -2.1, "#8a5a34");
    this.panel("calNanti", 4.35, 2.75, -0.4, -2.1, "#8a5a34");
    for (const n of ["cal30", "cal30a", "cal30b", "cal30c"])
      this.panel(n, 4.5, 2.85, -0.35, -2.2, "#8a5a34");
    // classroom papan tulis / kalender dinding besar
    this.panel("boardKatanya", 4.35, 2.75, CLS - 0.4, -2.1, "#5f3d22");
    for (const n of ["pantun", "pantun0", "pantun1", "pantun2", "pantun3"])
      this.panel(n, 4.6, 2.9, CLS - 0.35, -2.3, "#5f3d22");
    this.panel("boardNanti", 4.35, 2.75, CLS + 0.4, -2.1, "#5f3d22");
    this.panel("bagan", 4.5, 2.85, CLS + 0.35, -2.2, "#8a5a34");
    this.panel("calBesok", 4.35, 2.75, CLS + 0.4, -2.1, "#8a5a34");
    this.panel("boardBaca", 4.35, 2.75, CLS, -2.4, "#5f3d22");
    for (const n of ["boardWarga", "boardWargaA", "boardWargaB", "boardWargaC"])
      this.panel(n, 4.5, 2.85, CLS - 0.35, -2.2, "#1f6f5b");
    this.panel("calHariIni", 4.5, 2.85, CLS - 0.35, -2.2, "#8a5a34");
    this.panel("boardMbesok", 4.6, 2.9, CLS, -2.5, "#5f3d22");
  }

  // ---------- cast helpers ----------
  private galih(key: string, expr: Expr, opts: Parameters<typeof drawGalih>[1],
    x: number, z: number, scale = 1.3, extra: Partial<Place> = {}): Place {
    return { key, draw: drawGalih(expr, opts), x, z, scale, ...extra };
  }
  private tini(key: string, expr: Expr, opts: Parameters<typeof drawTini>[1],
    x: number, z: number, scale = 1.5, extra: Partial<Place> = {}): Place {
    return { key, draw: drawTini(expr, opts), x, z, scale, ...extra };
  }
  private warga(i: number, expr: Expr, x: number, z: number, scale = 1.05,
    prop: "clap" | null = null): Place {
    const o = WARGA[i % WARGA.length];
    return {
      key: `warga${i}-${expr}-${prop ?? "stand"}`,
      draw: drawPerson(o, expr, { seed: 11 + i * 3, prop, head: o.dress ? "bun" : null }),
      x, z, scale, bob: prop === "clap" ? "clap" : "idle",
    };
  }

  private shot(si: number, f: number, local: number): Shot {
    switch (si) {
      case 0: // HOOK frame pertama: kalender besar, kolom TANGGAL KENAIKAN
        // KOSONG, NANTI... besar, Bu Tini menunjuk kolom itu (review Keysha)
        return {
          a: K([0.95, 2.3, 8.8], [-0.05, 2.05, -0.7], 45, -0.015),
          b: K([0.3, 2.4, 9.4], [-0.12, 2.1, -0.95], 46, 0.01),
          places: [
            this.tini("tini-hook", "shock", { pose: "pointL", look: -0.8, tremble: true }, 1.1, 2.15, 1.56),
          ],
        };
      case 1: // close kalender NANTI ORANG JAWA besar, Galih reaksi
        return {
          a: K([0.75, 2.3, 8.4], [-0.15, 2.15, -1.0], 45, 0.012),
          b: K([-0.15, 2.4, 9.0], [-0.3, 2.2, -1.2], 46, -0.01),
          places: [
            this.galih("galih-nanti", "shock", { look: -0.8 }, 1.02, 2.2, 1.5),
            this.tini("tini-nanti-bg", "nervous", { pose: "chalk", look: -0.4 }, -1.68, 0.6, 1.1),
          ],
        };
      case 2: { // Galih masuk gerbang sekolah, hidung dulu mengendus bau kapur
        const walk = glide(local / 70);
        return {
          a: K([1.7, 2.55, 18.6], [0.1, 2.1, 9.2], 46, -0.012),
          b: K([-0.8, 2.4, 17.4], [0.0, 2.05, 8.8], 46, 0.01),
          places: [
            this.galih("galih-gate-smell", "neutral", { smell: true, look: -0.4 },
              lerp(0.55, 0.1, walk), lerp(12.9, 10.6, walk), 1.52,
              { bob: walk > 0.02 && walk < 0.98 ? "step" : "idle", rotZ: 0.03 + Math.sin(f / 9) * 0.02 }),
            this.tini("tini-gate-bg", "smile", { pose: "chalk", look: 0.4 }, -2.1, 3.4, 1.18),
            { key: "kid-gate", draw: drawKid(KID1, "grin", 31), x: 2.25, z: 4.2, scale: 1.0 },
          ],
        };
      }
      case 3: { // coretan 30 hari; KOSONG 3x: kolom pengumuman/besaran/
        // tanggal menyala + ditunjuk Bu Tini bergantian per chunk (Keysha)
        const col = f < 378 ? -1 : f < 425 ? 0 : f < 463 ? 1 : 2;
        return {
          a: K([-0.75, 2.35, 9.2], [-0.15, 2.1, -0.8], 46, -0.012),
          b: K([0.45, 2.45, 9.6], [0.0, 2.15, -1.0], 47, 0.012),
          places: [
            this.tini("tini-kosong", "stern", { pose: "pointL", look: -0.7, tremble: true },
              [1.16, 1.16, 1.12, 1.08][col + 1], 2.25, 1.52),
            this.galih("galih-cal30", "shock", { look: 0.6 }, -1.2, 3.0, 1.08),
          ],
        };
      }
      case 4: // Bu Tini besar membetulkan, kapur gemetar; Galih reaksi kanan
        return {
          a: K([CLS - 0.55, 2.3, 8.8], [CLS - 0.1, 2.0, 0.2], 46, -0.012),
          b: K([CLS + 0.55, 2.4, 9.2], [CLS + 0.05, 2.05, 0.0], 46, 0.012),
          places: [
            this.tini("tini-betulkan", "stern", { pose: "chalk", look: 0.6, tremble: true },
              CLS - 1.02, 2.2, 1.6, { rotZ: Math.sin(f / 2.6) * 0.008 }),
            this.galih("galih-betulkan", "nervous", { look: -0.7 }, CLS + 1.18, 3.0, 1.1),
          ],
        };
      case 5: // papan pantun terbaca, Bu Tini membaca, murid kecil latar
        return {
          a: K([CLS + 0.65, 2.4, 9.4], [CLS - 0.1, 2.15, -0.9], 47, 0.012),
          b: K([CLS - 0.45, 2.5, 9.8], [CLS - 0.2, 2.2, -1.1], 47, -0.01),
          places: [
            this.tini("tini-pantun", "smile", { pose: "read", look: -0.5 }, CLS + 1.04, 2.15, 1.5),
            { key: "kid-pantun-1", draw: drawKid(KID1, "grin", 31), x: CLS - 1.72, z: 1.6, scale: 1.0 },
            { key: "kid-pantun-2", draw: drawKid(KID2, "smile_closed", 37), x: CLS - 1.08, z: 2.6, scale: 0.96 },
          ],
        };
      case 6: // Bu Tini menunjuk kata NANTI besar di papan, tanda tanya
        return {
          a: K([CLS - 0.65, 2.35, 8.9], [CLS + 0.1, 2.1, -0.6], 46, -0.014),
          b: K([CLS + 0.4, 2.45, 9.4], [CLS + 0.2, 2.15, -0.9], 46, 0.012),
          places: [
            this.tini("tini-point-nanti", "stern", { pose: "pointR", look: 0.7, tremble: true }, CLS - 0.98, 2.2, 1.54),
            this.galih("galih-point-nanti", "neutral", { look: 0.6 }, CLS + 1.44, 3.3, 0.98),
          ],
        };
      case 7: { // Pak Hendra bawa teh, mundur, teh tumpah terlihat
        const back = glide((local - 55) / 75);
        return {
          a: K([-0.6, 2.35, 9.0], [0.05, 2.0, 0.2], 46, -0.012),
          b: K([0.55, 2.45, 9.4], [0.2, 2.05, -0.2], 46, 0.012),
          places: [
            { key: back > 0.45 ? "hendra-teh-tumpah" : "hendra-teh",
              draw: drawHendraTea(back > 0.45 ? "nervous" : "grin", back > 0.45),
              x: lerp(0.45, 0.84, back), z: lerp(2.5, 1.35, back), scale: 1.56,
              bob: back > 0.02 && back < 0.98 ? "step" : "idle",
              rotZ: -0.02 - back * 0.045 },
            this.galih("galih-teh", "shock", { look: 0.7 }, -1.04, 2.8, 1.24),
            this.tini("tini-teh-bg", "stern", { pose: "chalk", look: 0.5 }, -1.78, 0.4, 1.05),
          ],
        };
      }
      case 8: // bagan uang negara + borgol/maling siluet jauh, Bu Tini menatap
        return {
          a: K([CLS - 0.7, 2.4, 9.3], [CLS + 0.1, 2.12, -0.8], 47, -0.012),
          b: K([CLS + 0.45, 2.5, 9.7], [CLS + 0.2, 2.18, -1.0], 47, 0.012),
          places: [
            this.tini("tini-bagan", "stern", { pose: "chalk", look: 0.8 }, CLS - 1.04, 2.25, 1.5),
          ],
        };
      case 9: // punchline visual kuat: siluet maling BESAR tertangkap +
        // borgol besar di depannya, Bu Tini menunjuk (review Keysha)
        return {
          a: K([CLS + 0.55, 2.3, 8.9], [CLS + 0.05, 2.02, 0.2], 46, 0.014),
          b: K([CLS - 0.35, 2.4, 9.3], [CLS, 2.08, 0.0], 46, -0.01),
          places: [
            { key: "maling-tertangkap", draw: drawMaling,
              x: CLS - 0.95, z: 2.3, scale: 1.4, rotZ: 0.03 },
            this.tini("tini-punchline", "stern", { pose: "pointL", look: -0.7, tremble: true }, CLS + 1.0, 2.35, 1.58),
          ],
        };
      case 10: // Bu Tini mengajar anak-anak, coretan BESOK LUSA MBESOK di kalender
        return {
          a: K([CLS - 0.6, 2.45, 9.5], [CLS + 0.05, 2.1, -0.7], 47, -0.012),
          b: K([CLS + 0.5, 2.55, 9.9], [CLS + 0.15, 2.15, -0.9], 47, 0.012),
          places: [
            this.tini("tini-mengajar", "smile", { pose: "pointR", look: 0.5 }, CLS - 0.96, 2.1, 1.48),
            { key: "kid-ajar-1", draw: drawKid(KID1, "neutral", 31), x: CLS - 1.3, z: 3.6, scale: 1.0 },
            { key: "kid-ajar-2", draw: drawKid(KID2, "smile", 37), x: CLS + 1.3, z: 3.7, scale: 0.98 },
            { key: "kid-ajar-3", draw: drawKid(KID1, "grin", 43), x: CLS + 1.88, z: 1.1, scale: 0.92 },
          ],
        };
      case 11: // anak-anak belajar membaca buku besar, Bu Tini di tengah
        return {
          a: K([CLS + 0.6, 2.4, 9.3], [CLS, 2.05, 0.4], 47, 0.012),
          b: K([CLS - 0.5, 2.5, 9.7], [CLS - 0.05, 2.1, 0.2], 47, -0.01),
          places: [
            this.tini("tini-baca", "smile", { pose: "chalk", look: 0.2 }, CLS, 0.5, 1.48),
            { key: "kid-buku-1", draw: drawKidBook(KID1, "grin", 31, ["BA", "CA"]), x: CLS - 0.98, z: 3.0, scale: 1.42 },
            { key: "kid-buku-2", draw: drawKidBook(KID2, "smile", 37, ["BU", "KU"]), x: CLS + 0.98, z: 3.1, scale: 1.38 },
          ],
        };
      case 12: { // warga membuat kalender baru; bekal/antar jemput/atap
        // visual beda + baris menyala bergantian ikut chunk (review Keysha)
        const item = f < 1830 ? -1 : f < 1866 ? 0 : f < 1895 ? 1 : 2;
        return {
          a: K([CLS - 0.65, 2.4, 9.4], [CLS - 0.05, 2.1, -0.8], 47, -0.012),
          b: K([CLS + 0.5, 2.5, 9.8], [CLS + 0.05, 2.15, -1.0], 47, 0.012),
          places: [
            { key: "sari-kuas", draw: drawBrush({ ...SARI, dress: undefined }, "grin", 13, "bun"),
              x: CLS + [1.28, 1.28, 1.14, 1.0][item + 1], z: 2.2, scale: 1.46 },
            { key: "painem-kalender", draw: drawPerson({ ...PAINEM, dress: undefined }, "smile", { seed: 15, head: "bunGrey", prop: "clap", look: 0.4 }),
              x: CLS - 1.38, z: 2.85, scale: 1.1, bob: "clap" },
            { key: "wiryo-kalender", draw: drawPerson(WIRYO, "smile_closed", { seed: 17, head: "peci", look: -0.3 }),
              x: CLS + 1.92, z: 0.6, scale: 1.02 },
          ],
        };
      }
      case 13: // Bu Tini melingkari HARI INI besar, kolom kenaikan tetap kosong
        return {
          a: K([CLS + 0.65, 2.4, 9.3], [CLS - 0.05, 2.12, -0.8], 47, 0.012),
          b: K([CLS - 0.45, 2.5, 9.7], [CLS - 0.15, 2.18, -1.0], 47, -0.01),
          places: [
            this.tini("tini-hari-ini", "smile", { pose: "pointL", look: -0.7 }, CLS + 1.24, 2.2, 1.52),
            this.warga(0, "smile", CLS - 1.46, 2.85, 0.98, "clap"),
          ],
        };
      default: // 14 pagi berikutnya: MBESOK KAMI TETAP MENGAJAR, golden hangat
        return {
          a: K([CLS - 0.55, 2.45, 9.6], [CLS, 2.15, -0.6], 47, -0.01),
          b: K([CLS + 0.45, 2.55, 10.0], [CLS + 0.05, 2.2, -0.8], 47, 0.01),
          places: [
            this.tini("tini-mbesok", "smile_closed", { pose: "chalk", look: 0.4 }, CLS - 1.02, 2.35, 1.5),
            this.galih("galih-mbesok", "relief", { smell: true, look: -0.3 }, CLS + 1.05, 2.5, 1.42,
              { rotZ: 0.025 + Math.sin(f / 10) * 0.015 }),
            { key: "kid-mbesok-1", draw: drawKid(KID1, "grin", 31), x: CLS - 1.78, z: 1.1, scale: 0.92 },
            { key: "kid-mbesok-2", draw: drawKid(KID2, "smile_closed", 37), x: CLS + 1.82, z: 1.2, scale: 0.92 },
          ],
        };
    }
  }


  /** RicksClips-fix proof (bos 2026-12-25): one classroom scene, VO segment
   *  sentences 7-8 (global frames 991..1278). Solid characters (integrated
   *  arm poses), camera never still (orbit/push/crane/roll per beat),
   *  characters act the spoken word (write/point/react/enter/back/spill),
   *  new visual every ~1.5 s. Pose variants quantised to 4-frame steps. */
  private proofShot(pf: number): Shot {
    const q = Math.floor(pf / 4);
    const beat = pf < 36 ? 0 : pf < 72 ? 1 : pf < 118 ? 2 : pf < 166 ? 3 : pf < 220 ? 4 : 5;
    const starts = [0, 36, 72, 118, 166, 220], ends = [36, 72, 118, 166, 220, 288];
    const lin = clamp01((pf - starts[beat]) / (ends[beat] - starts[beat]));
    const u = 0.3 * lin + 0.7 * glide(lin); // never fully still at beat ends
    const tap = q % 2 ? -16 : 12;
    switch (beat) {
      case 0: { // "Bu Tini menunjuk kata nanti" — writing underline, hand travels
        const step = Math.floor(clamp01(pf / 34) * 8) / 8;
        const hand: [number, number] = [452 + 82 * step, 462 - 68 * step + (q % 2 ? -7 : 7)];
        return {
          u,
          a: K([CLS + 2.9, 3.0, 10.3], [CLS + 0.05, 2.1, 0.7], 48, -0.055),
          b: K([CLS - 2.5, 2.2, 8.7], [CLS - 0.2, 2.0, 0.6], 43, 0.045),
          places: [
            this.tini(`proof-tini-write-${q}`, pf < 18 ? "stern" : "shock",
              { pose: "write", hand, look: 0.75, tremble: true, headTilt: Math.sin(q * 1.3) * 3 },
              CLS - 0.82, 2.0, 1.58, { rotZ: Math.sin(pf / 7) * 0.018 }),
            this.galih(`proof-galih-write-${q}`, "nervous",
              { look: -0.8, headTilt: -4 + (q % 3) * 2, armR: armTo(1, [432, 318 + tap], [474, 478], true, "#c99067") },
              CLS + 1.08, 3.15, 1.0, { bob: "idle" }),
          ],
        };
      }
      case 1: { // "nanti itu tanggal berapa?" — board insert, tapping point, Galih jumps
        const jump = pf >= 44 && pf < 58 ? Math.sin((pf - 44) / 14 * Math.PI) * 0.16 : 0;
        return {
          u,
          a: K([CLS - 2.7, 1.7, 9.0], [CLS + 0.2, 2.5, -1.3], 45, 0.055),
          b: K([CLS + 2.1, 3.2, 10.4], [CLS + 0.05, 2.3, -0.8], 50, -0.045),
          places: [
            this.tini(`proof-tini-tap-${q}`, "stern",
              { pose: "pointR", hand: [498, 408 + tap], look: 0.8, tremble: true, headTilt: q % 2 ? 3 : -2 },
              CLS - 1.08, 2.3, 1.44),
            this.galih(`proof-galih-jump-${q}`, "shock",
              { look: -0.7, tilt: q % 2 ? 3 : -3, armL: armTo(-1, [150, 330 + tap], [128, 500], false, "#c99067"),
                armR: armTo(1, [452, 322 - tap], [476, 492], false, "#c99067") },
              CLS + 1.18, 3.3, 1.2, { y: jump, bob: "none" }),
          ],
        };
      }
      case 2: { // "Pak Hendra membawa teh" — enters walking, camera orbits opposite
        const enter = glide((pf - 72) / 44);
        return {
          u,
          a: K([CLS + 3.3, 3.3, 11.0], [CLS + 0.25, 1.9, 1.6], 52, -0.04),
          b: K([CLS - 3.0, 2.0, 9.3], [CLS + 0.1, 2.0, 1.2], 46, 0.05),
          places: [
            { key: `proof-hendra-enter-${q}`, draw: drawHendraTea("grin", 0.04, -0.65),
              x: lerp(CLS + 2.75, CLS + 0.78, enter), z: lerp(4.7, 2.7, enter), scale: 1.52,
              bob: "step", rotZ: Math.sin(pf / 5.5) * 0.03 },
            this.tini(`proof-tini-enter-${q}`, "stern",
              { pose: "pointR", hand: [492, 416 + tap], look: 0.85, tremble: true },
              CLS - 1.42, 2.1, 1.44),
            this.galih(`proof-galih-enter-${q}`, "neutral", { look: 0.75 },
              CLS - 0.15, 0.75, 1.0, { bob: "idle" }),
          ],
        };
      }
      case 3: { // "tenang, ini proses" — Hendra CU, palm wave, grin curdles
        const waveHand: [number, number] = [150 + (q % 4) * 26, 356 + (q % 2 ? -22 : 14)];
        return {
          u,
          a: K([CLS - 2.3, 2.0, 9.7], [CLS + 0.45, 2.05, 1.3], 47, 0.05),
          b: K([CLS + 1.85, 2.9, 7.9], [CLS + 0.55, 2.1, 1.4], 41, -0.04),
          places: [
            { key: `proof-hendra-proses-${q}`,
              draw: (p: Pen) => {
                drawPerson(HENDRA, pf < 142 ? "grin" : "nervous", {
                  seed: 7, head: "peci", look: -0.65, tilt: Math.sin(q * 1.1) * 2.4,
                  armR: armTo(1, [446, 548 + tap], [474, 646], true, HENDRA.skin),
                  armL: armTo(-1, waveHand, [132, 540], false, HENDRA.skin),
                })(p);
                const g = p.g; g.save(); g.translate(446, 542 + tap); g.rotate(0.16);
                const qq = new Pen(g);
                qq.poly([[-30, -92], [30, -92], [24, 24], [-24, 24]], "#dceef2", 6);
                qq.poly([[-27, -62], [27, -62], [23, 20], [-23, 20]], "#b06a28", 3);
                qq.ell(0, -92, 30, 9, "#e8a13a", 4);
                g.restore(); p.dot(446, 548 + tap, 14, HENDRA.skin);
              },
              x: CLS + 0.55, z: 2.6, scale: 1.64, bob: "idle", rotZ: Math.sin(pf / 8) * 0.016 },
            this.tini(`proof-tini-proses-${q}`, "stern",
              { pose: "pointR", hand: [496, 410 + tap], look: 0.85, tremble: true },
              CLS - 1.26, 2.25, 1.4),
            this.galih(`proof-galih-proses-${q}`, "shock", { look: 0.7 },
              CLS + 1.95, 1.15, 1.02, { bob: "idle" }),
          ],
        };
      }
      case 4: { // "katanya sambil mundur" — steps back, arms windmill, spill starts
        const back = glide((pf - 166) / 52);
        const spill = Math.round((0.22 + 0.46 * back) * 10) / 10;
        return {
          u,
          a: K([CLS + 3.1, 2.7, 10.1], [CLS + 0.4, 2.0, 1.4], 48, -0.06),
          b: K([CLS - 2.8, 1.8, 8.7], [CLS + 0.55, 1.9, 1.0], 44, 0.055),
          places: [
            { key: `proof-hendra-mundur-${q}-${spill}`,
              draw: drawHendraTea("nervous", spill, -0.7),
              x: lerp(CLS + 0.55, CLS + 1.3, back), z: lerp(2.6, 1.1, back), scale: 1.58,
              bob: "step", rotZ: -0.03 - back * 0.07 + Math.sin(pf / 5) * 0.028 },
            this.tini(`proof-tini-mundur-${q}`, "stern",
              { pose: "pointR", hand: [500, 404 + tap], look: 0.85, tremble: true },
              lerp(CLS - 1.55, CLS - 0.85, back), lerp(2.25, 2.85, back), 1.5, { bob: "step" }),
            this.galih(`proof-galih-mundur-${q}`, "shock",
              { look: 0.75, armR: armTo(1, [450, 330 + tap], [474, 492], false, "#c99067") },
              CLS - 2.0, 3.65, 1.16, { bob: "idle" }),
          ],
        };
      }
      default: { // "tehnya tumpah" — spill CU, reactions, push-in roll
        const spill = Math.round((0.72 + 0.28 * clamp01((pf - 220) / 40)) * 10) / 10;
        const jump = pf >= 228 && pf < 244 ? Math.sin((pf - 228) / 16 * Math.PI) * 0.13 : 0;
        return {
          u,
          a: K([CLS - 2.7, 1.65, 9.6], [CLS + 0.25, 2.0, 1.2], 46, 0.06),
          b: K([CLS + 0.35, 2.8, 8.3], [CLS + 0.35, 2.05, 1.35], 41, -0.035),
          places: [
            { key: `proof-hendra-tumpah-${q}-${spill}`,
              draw: drawHendraTea(q % 3 === 2 ? "dazed" : "shock", spill, -0.55),
              x: CLS + 0.98, z: 2.35, scale: 1.62, bob: "idle",
              rotZ: -0.06 + Math.sin(pf / 6) * 0.03 },
            this.tini(`proof-tini-tumpah-${q}`, "stern",
              { pose: "pointL", hand: [104, 402 + tap], look: 0.8, tremble: true },
              CLS - 1.42, 2.55, 1.44),
            this.galih(`proof-galih-tumpah-${q}`, "shock",
              { look: 0.8, tilt: q % 2 ? 3.5 : -3.5,
                armL: armTo(-1, [148, 338 + tap], [126, 502], false, "#c99067"),
                armR: armTo(1, [454, 330 - tap], [478, 494], false, "#c99067") },
              CLS - 0.42, 3.8, 1.16, { y: jump, bob: "none" }),
          ],
        };
      }
    }
  }

  /** pose frame f (0..2302; proof mode: f 0..287 maps to global 991..1278);
   *  returns DOF focus point */
  update(fIn: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const f = this.proof ? 991 + fIn : fIn;
    const si = sentenceAt(f);
    const local = sentenceLocal(f);
    const shot = this.proof ? this.proofShot(fIn) : this.shot(si, f, local);
    // ---- light: day -> golden over the first 45f of the last sentence ----
    const goldK = si >= 14 ? clamp01((f - SENT_START[14]) / 45) : 0;
    const Ld = LIGHTS.day, Lg = LIGHTS.golden;
    TONE.uLitCol.value.set(...lerp3(Ld.lit, Lg.lit, goldK));
    TONE.uShadeCol.value.set(...lerp3(Ld.shade, Lg.shade, goldK));
    TONE.uShadeLift.value.set(...lerp3(Ld.lift, Lg.lift, goldK));
    TONE.uLambert.value = lerp(Ld.lambert, Lg.lambert, goldK);
    TONE.uSideK.value = lerp(Ld.sideK, Lg.sideK, goldK);
    TONE.uTerm.value = lerp(Ld.term, Lg.term, goldK);
    TONE.uSat.value = lerp(LOOK.day.sat, LOOK.golden.sat, goldK);
    CHAR.uCharTint.value.set(...lerp3(Ld.charTint, Lg.charTint, goldK));
    CHAR.uCharShade.value = lerp(Ld.charShade, Lg.charShade, goldK);
    CHAR.uGrad.value = lerp(Ld.charGrad, Lg.charGrad, goldK);
    CHAR.uBodyGrad.value = lerp(Ld.bodyGrad, Lg.bodyGrad, goldK);
    CHAR.uSideTint.value.set(...lerp3(Ld.sideTint, Lg.sideTint, goldK));
    const u = this.skyMat.uniforms;
    (["c0", "c1", "c2", "c3", "c4"] as const).forEach((cn, i) => {
      const day = untone(LOOK.day.sky.c[i]), gold = untone(LOOK.golden.sky.c[i]);
      u[cn].value.copy(day).lerp(gold, goldK);
    });
    scene.background = untone(goldK > 0.5 ? LOOK.golden.sky.c[1] : LOOK.day.sky.c[1]);
    scene.fog = new THREE.Fog(untone(Ld.fog).lerp(untone(Lg.fog), goldK), 34, 190);
    this.sun.intensity = lerp(Ld.sunI, Lg.sunI, goldK);
    this.sun.color.set(Ld.sunCol).lerp(new THREE.Color(Lg.sunCol), goldK);
    this.hemi.intensity = lerp(Ld.hemiI, Lg.hemiI, goldK);
    this.hemi.color.set(Ld.sky).lerp(new THREE.Color(Lg.sky), goldK);
    if (this.proof) { // light breathes with the beats, never flat
      const swell = 1 + 0.1 * Math.sin(fIn / 23) + (fIn >= 220 ? -0.06 : 0);
      this.sun.intensity *= swell;
      this.hemi.intensity *= 2 - swell;
    }
    // ---- camera glide ----
    const dur = Math.max(1, sentenceDur(si));
    const uu = shot.u ?? glide(local / (dur * 0.92));
    const pos = shot.a.pos.map((v, j) => lerp(v, shot.b.pos[j], uu));
    const look = shot.a.look.map((v, j) => lerp(v, shot.b.look[j], uu));
    cam.layers.enable(NOINK);
    cam.position.set(pos[0], pos[1], pos[2]);
    const roll = lerp(shot.a.roll, shot.b.roll, uu);
    cam.up.set(Math.sin(roll), Math.cos(roll), 0);
    cam.lookAt(V(look[0], look[1], look[2]));
    cam.fov = lerp(shot.a.fov, shot.b.fov, uu); cam.near = 0.2; cam.far = 900;
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    this.sun.position.set(look[0] + 14, 18, look[2] + 12);
    this.sun.target.position.set(look[0], 0, look[2]);
    this.sky.position.x = cam.position.x;
    this.sunSprite.position.set(cam.position.x + 150, 120, -300);
    this.clouds.forEach((c, i) => {
      c.position.x = cam.position.x + this.cloudBase[i] + Math.sin(f / 90 + i) * 2.2;
      const cm = c.material as THREE.MeshBasicMaterial;
      cm.color.set("#ffffff").lerp(new THREE.Color("#ffd9b0"), goldK);
    });
    this.flag.rotation.y = Math.sin(f / 17) * 0.1;
    // ---- panel visibility gates (one evidence subject per sentence) ----
    const visible: Record<number, string> = {
      0: "calHook", 1: "calNanti", 4: "boardKatanya",
      6: "boardNanti", 7: "calHook", 8: "bagan", 9: "bagan", 10: "calBesok",
      11: "boardBaca", 13: "calHariIni", 14: "boardMbesok",
      // chunk-following variants (review Keysha): kosong 3x, pantun 4 baris,
      // bekal/antar jemput/atap — panel berganti tepat di chunk timing VO
      3: f < 378 ? "cal30" : f < 425 ? "cal30a" : f < 463 ? "cal30b" : "cal30c",
      5: f < 748 ? "pantun" : f < 796 ? "pantun0" : f < 841 ? "pantun1" : f < 914 ? "pantun2" : "pantun3",
      12: f < 1830 ? "boardWarga" : f < 1866 ? "boardWargaA" : f < 1895 ? "boardWargaB" : "boardWargaC",
    };
    for (const [name, g] of this.panels) g.visible = this.proof ? name === "boardNanti" : visible[si] === name;
    this.borgol.visible = !this.proof && si === 9;
    if (this.borgol.visible) this.borgol.rotation.z = Math.sin(f / 9) * 0.05;
    // tea puddle grows under Hendra as he backs away spilling (sentence 8)
    const spillK = this.proof ? clamp01((fIn - 196) / 60) : si === 7 ? clamp01((local - 80) / 60) : 0;
    this.puddle.visible = spillK > 0;
    if (this.puddle.visible) {
      this.puddle.position.set(this.proof ? CLS + 1.55 : 1.32, 0.04, this.proof ? 2.35 : 1.9);
      this.puddle.scale.setScalar(0.4 + spillK * 0.9);
    }
    // ---- actors + blobs ----
    for (const a of this.actors) a.mesh.visible = false;
    for (const bl of this.blobs) bl.visible = false;
    shot.places.forEach((pl, i) => {
      const a = this.actors[i];
      a.r = this.pool.req(pl.key, 1080, 1800, 1.8, pl.draw);
      a.mesh.visible = true;
      const bob = pl.bob === "clap" ? Math.abs(Math.sin(f / 3.2 + i * 1.7)) * 0.09
        : pl.bob === "step" ? Math.abs(Math.sin(f / 4.6 + i * 2.3)) * 0.055
        : pl.bob === "none" ? 0
        : Math.sin(f / 11 + i * 2.1) * 0.028;
      a.mesh.position.set(pl.x, (pl.y ?? 0) + bob, pl.z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - pl.x, cam.position.z - pl.z),
        (pl.rotZ ?? 0) + Math.sin(f / (pl.bob === "clap" ? 3.2 : 13) + i * 1.9) * (pl.bob === "clap" ? 0.035 : 0.012));
      a.mesh.scale.setScalar(pl.scale ?? 1);
      const bl = this.blobs[i];
      bl.visible = true;
      bl.position.set(pl.x, 0.035, pl.z + 0.06);
      bl.scale.setScalar(pl.scale ?? 1);
    });
    this.pool.flush();
    for (const a of this.actors) if (a.mesh.visible) a.bind();
    const fc = shot.focus ?? look;
    return V(fc[0], fc[1], fc[2]);
  }
}
