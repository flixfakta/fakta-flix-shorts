// Desa Kemang cast in the new kit's bean-head stickman language.
// Base body from bridge/toon.ts bodyFront(); identity details (Galih's headband,
// held props) are overlaid in the same 600x1000 design space, props in the card
// hand — never floating, no separate 3D hands (bos standing rule).
import { Pen, bodyFront, headBlob, INK, Outfit, Expr, ArmPose, Build } from "../bridge/toon";

/** head geometry bodyFront uses for an adult standing card (seed-fixed) */
const BUILD_GEOM: Record<Build, { a: number; torso: number; legs: number }> = {
  adult: { a: 160, torso: 0.55, legs: 0.95 }, stout: { a: 160, torso: 0.58, legs: 0.92 },
  kid: { a: 150, torso: 0.5, legs: 0.9 }, prop: { a: 128, torso: 0.82, legs: 1.08 },
};
const headGeom = (seed: number, build: Build = "adult") => {
  const Bd = BUILD_GEOM[build];
  const H = headBlob(seed, Bd.a, 0);
  const HH = 2 * H.b;
  const torsoBot = 975 - Bd.legs * HH;
  const chin = torsoBot - Bd.torso * HH;
  return { H, HH, chin, hc: chin - H.b, torsoBot };
};

/** lipsync mouth overlay (bos 2026-12-26): talk 0..1 openness following VO;
 *  skin patch covers the expression mouth, open mouth + teeth + tongue drawn
 *  big enough to read on a phone. facing shifts mouth like faceFront. */
export const talkMouth = (p: Pen, seed: number, skin: string, talk: number, facing = 0, moustache?: string, build?: string) => {
  if (talk <= 0.02) return;
  const Bd = BUILD_GEOM[(build as Build) ?? "adult"] ?? BUILD_GEOM.adult;
  const H = headBlob(seed, Bd.a, 0), HH = 2 * H.b;
  const hc = 975 - Bd.legs * HH - Bd.torso * HH - H.b;
  const u = (2 * H.a) / 100;
  const mx = 300 + 8 * u * facing, my = hc + 20 * u;
  p.ell(mx, my + 2 * u, 17 * u, 14 * u, skin, 0);
  const rx = (10 + 5 * talk) * u, ry = (3 + 11 * talk) * u;
  p.ell(mx, my + 2 * u, rx, ry, "#5a2430", 3.2 * u);
  p.ell(mx, my + 2 * u - ry * 0.55, rx * 0.82, ry * 0.34, "#ffffff", 0);
  if (talk > 0.45) p.ell(mx, my + 2 * u + ry * 0.55, rx * 0.5, ry * 0.3, "#d96a7a", 0);
  if (moustache) for (const sd of [-1, 1])
    p.stroke([[mx + sd * 2 * u, hc + 12.5 * u],[mx + sd * 18 * u, hc + 10 * u]], 5 * u, moustache);
};

export const GALIH: Outfit = {
  jacket: "#f5f2ea", pants: "#26355e", boots: INK, hat: null, hair: "#17130f",
  belt: null, buttons: INK, skin: "#c99067",
};
export const GALIH_SEED = 3;

/** Kang Galih: black hair cap, white headband with white oval + small triangle
 *  centre, white long-sleeve shirt black buttons, dark blue pants. */
export const drawGalih = (expr: Expr, opts: {
  receipt?: boolean; smell?: boolean; look?: number; phone?: boolean; bowl?: boolean;
  armL?: ArmPose; armR?: ArmPose; tilt?: number; headTilt?: number; owScale?: number; talk?: number; build?: Build;
} = {}) => (p: Pen) => {
  bodyFront(p, { ...GALIH, build: opts.build }, {
    expr, mode: "stand", seed: GALIH_SEED, facing: -1, look: opts.look ?? -0.7,
    headTilt: opts.headTilt ?? (opts.smell ? -6 : 0), tilt: opts.tilt ?? (opts.smell ? 3 : 0),
    armL: opts.armL, owScale: opts.owScale,
    armR: opts.armR ?? (opts.phone ? { elbow: [500, 760], hand: [430, 680], front: true, handCol: GALIH.skin } : undefined),
  });
  const { H, HH, hc } = headGeom(GALIH_SEED, opts.build);
  talkMouth(p, GALIH_SEED, GALIH.skin ?? "#c99067", opts.talk ?? 0, -1, undefined, opts.build);
  const u = (2 * H.a) / 100;
  // black hair cap on the crown only (bodyFront hat:null, identity drawn here)
  const hair: [number, number][] = [];
  for (let i = 0; i <= 16; i++) { const t = i / 16, a = Math.PI * (1 - t);
    hair.push([300 + 0.99 * H.a * Math.cos(a), hc - 0.34 * HH - 0.62 * H.b * Math.sin(a)]); }
  for (let i = 16; i >= 0; i--) { const t = i / 16, a = Math.PI * (1 - t);
    hair.push([300 + 0.99 * H.a * Math.cos(a), hc - 0.34 * HH - 0.2 * H.b * Math.sin(a) + 6]); }
  p.poly(hair, "#17130f", 4 * u * (opts.owScale ?? 1));
  // white headband across the forehead, under the hair cap edge
  const y0 = hc - 0.4 * HH, y1 = hc - 0.24 * HH, hw = 0.9 * H.a;
  const band: [number, number][] = [];
  for (let i = 0; i <= 12; i++) { const t = i / 12; band.push([300 - hw + 2 * hw * t, y0 + 10 * Math.sin(Math.PI * t)]); }
  for (let i = 12; i >= 0; i--) { const t = i / 12; band.push([300 - hw + 2 * hw * t, y1 + 10 * Math.sin(Math.PI * t)]); }
  p.poly(band, "#ffffff", 4.5 * u * (opts.owScale ?? 1));
  // white oval + small triangle in the centre of the band
  const cy = (y0 + y1) / 2 + 8;
  p.ell(300, cy, 17 * u, 10.5 * u, "#ffffff", 3.2 * u);
  p.poly([[300 - 6 * u, cy + 5 * u], [300 + 6 * u, cy + 5 * u], [300, cy - 6 * u]], "#c0353a", 1.6 * u);
  if (opts.receipt) {
    // receipt held in the left card hand (hang position of bodyFront, adult)
    const hx = 142, hy = 836;
    const g = p.g;
    g.save(); g.translate(hx, hy); g.rotate(-0.14);
    const q = new Pen(g);
    q.poly([[-58, -138], [58, -138], [58, 26], [-58, 26]], "#fffdf4", 5);
    g.fillStyle = "#c0353a"; g.font = "900 64px Arial, sans-serif"; g.textAlign = "center";
    g.fillText("5", 0, -62);
    g.fillStyle = "#241726"; g.font = "900 30px Arial, sans-serif";
    g.fillText("KARUNG", 0, -24);
    g.strokeStyle = "rgba(36,23,38,0.45)"; g.lineWidth = 4;
    for (const yy of [2, 16]) { g.beginPath(); g.moveTo(-42, yy); g.lineTo(42, yy); g.stroke(); }
    g.restore();
    p.dot(hx, hy, 13); // hand over the paper's lower edge
  }
  if (opts.phone) phoneInHand(p);
  if (opts.bowl) bowlInHand(p);
  if (opts.smell) {
    // scent wisps curling toward the nose (Galih smells the air first)
    for (const [dx, dy, s] of [[-215, -46, 1.15], [-235, 18, 0.95], [-205, 78, 0.8]] as const) {
      const pts: [number, number][] = [];
      for (let i = 0; i <= 20; i++) { const t = i / 20; pts.push([300 + dx + 118 * s * t, hc + dy - 34 * Math.sin(t * Math.PI * 1.7) * s]); }
      p.stroke(pts, 9, "rgba(46,140,80,0.9)");
    }
    // nostril flare dots at the nose
    p.dot(282, hc + 34, 6, "#241726"); p.dot(318, hc + 34, 6, "#241726");
  }
};

// ---------------- rest of the Desa Kemang cast ----------------
type P2 = [number, number];
const HAND_L: P2 = [142, 836], HAND_R: P2 = [458, 836];
const SH_L: P2 = [197, 559], SH_R: P2 = [403, 559];

/** posed-arm spec for bodyFront (arm drawn with the body, solid — the old
 *  destination-out eraseArm cut transparent holes through the torso). */
export const armTo = (side: -1 | 1, hand: P2, elbow?: P2, front = false, handCol?: string): ArmPose => ({
  elbow: elbow ?? [(side < 0 ? SH_L[0] : SH_R[0]) + side * 110, (hand[1] + 559) / 2 + 30],
  hand, front, handCol,
});
const peci = (p: Pen, seed: number, facing = 0, build: Build = "adult") => {
  const { H, HH, hc } = headGeom(seed, build); void facing;
  const top = hc - H.b - 26, bot = hc - 0.34 * HH, hw = 0.86 * H.a;
  p.poly([[300 - hw, bot], [300 - hw * 0.9, top], [300 + hw * 0.9, top], [300 + hw, bot]], "#1d1a24", 5);
};
const hijab = (p: Pen, seed: number, col: string, build: Build = "adult") => {
  const { H, HH, hc, chin } = headGeom(seed, build);
  // Kerudung rapi satu siluet utuh (bos 2026-12-26: merah lama aneh,
  // menembus wajah/badan): tudung menutup rambut dan bahu, lubang wajah
  // oval bersih — dahi, mata, mulut, dagu semua terbuka, tidak ada band
  // melintang wajah, tidak ada celah transparan antara tudung dan badan.
  const g = p.g;
  const outer: P2[] = [];
  // tudung: dari puncak kepala melebar ke bahu lalu jatuh ke dada
  for (let i = 0; i <= 24; i++) { const a = Math.PI * (1 - i / 24);
    outer.push([300 + 1.10 * H.a * Math.cos(a), hc - 0.16 * HH - 0.90 * H.b * Math.sin(a)]); }
  outer.push([300 + 1.12 * H.a, chin + 0.16 * HH], [300 + 0.98 * H.a, chin + 0.48 * HH],
    [300 + 0.52 * H.a, chin + 0.60 * HH], [300 - 0.52 * H.a, chin + 0.60 * HH],
    [300 - 0.98 * H.a, chin + 0.48 * HH], [300 - 1.12 * H.a, chin + 0.16 * HH]);
  g.save();
  g.beginPath();
  outer.forEach(([x, y], i) => { const [px, py] = p.P(x, y); if (i) g.lineTo(px, py); else g.moveTo(px, py); });
  g.closePath();
  // lubang wajah oval (evenodd): tidak menutup dahi/mata/mulut/dagu
  const [fx, fy] = p.P(300, hc + 0.03 * HH);
  g.ellipse(fx, fy, 0.80 * H.a, 0.86 * H.b, 0, 0, Math.PI * 2);
  g.fillStyle = col; g.fill("evenodd");
  g.restore();
  p.poly(outer, null, 5);
  p.ell(300, hc + 0.03 * HH, 0.80 * H.a, 0.86 * H.b, null, 4);
  // garis lipatan tudung di bahu (detail kain, bukan celah)
  for (const sd of [-1, 1])
    p.stroke([[300 + sd * 0.94 * H.a, chin + 0.10 * HH], [300 + sd * 0.86 * H.a, chin + 0.44 * HH]], 3.5, "rgba(36,23,38,0.35)");
};
const bun = (p: Pen, seed: number, col = "#241a14", build: Build = "adult") => {
  const { H, hc } = headGeom(seed, build);
  p.ell(300 + 0.72 * H.a, hc - 0.86 * H.b, 30, 27, col, 5);
};
const folderInHand = (p: Pen, col = "#7a2436") => {
  const g = p.g; g.save(); g.translate(HAND_L[0], HAND_L[1]); g.rotate(0.1);
  const q = new Pen(g);
  q.poly([[-62, -150], [62, -150], [62, 24], [-62, 24]], col, 5);
  q.poly([[-62, -150], [62, -150], [62, -118], [-62, -118]], "#ffffff", 4);
  g.fillStyle = "#241726"; g.font = "900 25px Arial, sans-serif"; g.textAlign = "center";
  g.fillText("KAS DESA", 0, -126);
  g.restore(); p.dot(HAND_L[0], HAND_L[1], 13);
};
const paperInHand = (p: Pen, lines: string[], col = "#c0353a") => {
  const g = p.g; g.save(); g.translate(HAND_R[0], HAND_R[1]); g.rotate(0.12);
  const q = new Pen(g);
  q.poly([[-66, -168], [66, -168], [66, 30], [-66, 30]], "#fffdf4", 5);
  g.textAlign = "center"; g.fillStyle = col;
  lines.forEach((ln, i) => { const fs = ln.length > 7 ? 21 : ln.length > 6 ? 24 : ln.length > 5 ? 28 : i === 0 ? 34 : 27; g.font = `900 ${fs}px Arial, sans-serif`; g.fillText(ln, 0, -112 + i * 42); });
  g.restore(); p.dot(HAND_R[0], HAND_R[1], 13);
};
const bookFront = (p: Pen) => {
  const g = p.g; g.save(); g.translate(300, 680);
  const q = new Pen(g);
  q.poly([[-118, -92], [0, -70], [0, 66], [-118, 44]], "#fff6df", 5);
  q.poly([[118, -92], [0, -70], [0, 66], [118, 44]], "#fffdf4", 5);
  g.fillStyle = "#8a3324"; g.font = "900 30px Arial, sans-serif"; g.textAlign = "center";
  g.fillText("BUKU", -58, -34); g.fillText("UTANG", 58, -34);
  g.strokeStyle = "rgba(36,23,38,0.5)"; g.lineWidth = 4;
  for (let i = 0; i < 3; i++) for (const x0 of [-96, 22]) {
    g.beginPath(); g.moveTo(x0, -6 + i * 24); g.lineTo(x0 + 74, -12 + i * 24); g.stroke();
  }
  g.restore();
  p.dot(180, 720, 13); p.dot(420, 720, 13);
};
const tasbihInHand = (p: Pen) => {
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    p.dot(HAND_R[0] + 34 * Math.sin(a), HAND_R[1] + 52 + 58 * Math.cos(a), 8, "#5a3a22");
  }
  p.dot(HAND_R[0], HAND_R[1] + 118, 10, "#c0353a");
  p.dot(HAND_R[0], HAND_R[1], 13);
};
const phoneInHand = (p: Pen) => {
  const g = p.g; g.save(); g.translate(430, 638); g.rotate(-0.08);
  const q = new Pen(g);
  q.poly([[-34, -58], [34, -58], [34, 58], [-34, 58]], "#1d2430", 5);
  q.poly([[-26, -48], [26, -48], [26, 42], [-26, 42]], "#bfe0f2", 3);
  g.fillStyle = "#c0353a"; g.font = "900 30px Arial, sans-serif"; g.textAlign = "center";
  g.fillText("5", 0, 2);
  g.restore(); p.dot(430, 680, 13);
};
const clapHands = (p: Pen) => {
  for (const [x, y] of [[258, 660], [346, 652], [302, 632]] as P2[])
    p.stroke([[x - 16, y + 12], [x, y - 12], [x + 16, y + 12]], 5, "#e8a13a");
};
const sackOverhead = (p: Pen) => {
  const g = p.g; g.save(); g.translate(300, 128); g.rotate(-0.04);
  const q = new Pen(g);
  q.poly([[-152, 96], [-164, -8], [-118, -78], [-42, -104], [42, -104], [118, -78], [164, -8], [152, 96]], "#e8dcc0", 7);
  q.poly([[-160, -22], [160, -22], [162, 42], [-162, 42]], "#c0353a", 4);
  g.fillStyle = "#ffffff"; g.font = "900 56px Arial, sans-serif"; g.textAlign = "center";
  g.fillText("BERAS", 0, 28);
  q.ell(0, -108, 42, 22, "#d9c9a4", 5);
  g.restore();
  p.dot(150, 300, 14); p.dot(450, 300, 14);
};
const bowlInHand = (p: Pen) => {
  const g = p.g; g.save(); g.translate(HAND_R[0], HAND_R[1]);
  const q = new Pen(g);
  q.ell(0, -34, 62, 30, "#fffdf4", 5);
  q.poly([[-72, -34], [72, -34], [44, 26], [-44, 26]], "#2e6f8e", 5);
  g.restore(); p.dot(HAND_R[0], HAND_R[1], 13);
};

export type PersonOpts = {
  seed?: number; look?: number; facing?: -1 | 0 | 1; wave?: number; headTilt?: number; tilt?: number;
  head?: "peci" | "hijab" | "bun" | "bunGrey" | null;
  prop?: "folder" | "paper" | "book" | "tasbih" | "phone" | "clap" | "liftSack" | "bowl" | null;
  paperLines?: string[];
  armL?: ArmPose; armR?: ArmPose; owScale?: number; talk?: number;
};
export const drawPerson = (outfit: Outfit, expr: Expr, opts: PersonOpts = {}) => (p: Pen) => {
  const seed = opts.seed ?? 5;
  const skin = outfit.skin;
  const propArms: { armL?: ArmPose; armR?: ArmPose } =
    opts.prop === "phone" ? { armR: { elbow: [500, 760], hand: [430, 680], front: true, handCol: skin } }
    : opts.prop === "clap" ? {
        armL: { elbow: [180, 790], hand: [282, 700], front: true, handCol: skin },
        armR: { elbow: [420, 782], hand: [322, 688], front: true, handCol: skin },
      }
    : opts.prop === "liftSack" ? {
        armL: { elbow: [120, 520], hand: [150, 300], handCol: skin },
        armR: { elbow: [480, 520], hand: [450, 300], handCol: skin },
      }
    : {};
  bodyFront(p, opts.head === "hijab" ? { ...outfit, hat: null, hair: undefined } : outfit, {
    expr, mode: "stand", seed, facing: opts.facing ?? 0, look: opts.look ?? 0,
    wave: opts.wave, headTilt: opts.headTilt ?? 0, tilt: opts.tilt ?? 0,
    armL: opts.armL ?? propArms.armL, armR: opts.armR ?? propArms.armR, owScale: opts.owScale,
  });
  talkMouth(p, seed, skin ?? "#c99067", opts.talk ?? 0, opts.facing ?? 0, outfit.moustache, outfit.build);
  if (opts.head === "peci") peci(p, seed, 0, outfit.build);
  else if (opts.head === "hijab") {
    hijab(p, seed, "#66788c", outfit.build);
    const shY = outfit.build === "prop" ? 562 : 600, shX = outfit.build === "prop" ? 398 : 452;
    for (const [arm, sh] of [[opts.armR, [shX, shY]], [opts.armL, [600 - shX, shY]]] as const) {
      if (!arm) continue;
      p.stroke([sh as P2, arm.elbow, arm.hand], 26, INK);
      p.stroke([sh as P2, arm.elbow, arm.hand], 18, outfit.jacket);
      p.dot(arm.hand[0], arm.hand[1], 22, INK);
      p.dot(arm.hand[0], arm.hand[1], 17, skin ?? "#c99067");
    }
  }
  else if (opts.head === "bun") bun(p, seed, "#241a14", outfit.build);
  else if (opts.head === "bunGrey") bun(p, seed, "#8d8578", outfit.build);
  switch (opts.prop) {
    case "folder": folderInHand(p); break;
    case "paper": paperInHand(p, opts.paperLines ?? ["KLARIFIKASI"]); break;
    case "book": bookFront(p); break;
    case "tasbih": tasbihInHand(p); break;
    case "phone": phoneInHand(p); break;
    case "clap": clapHands(p); break;
    case "liftSack": sackOverhead(p); break;
    case "bowl": bowlInHand(p); break;
  }
};

export const HENDRA: Outfit = { jacket: "#8a5a2b", pants: "#3a3230", boots: INK, hat: null, hair: "#2a2018", buttons: "#f2d492", skin: "#b97f52", build: "stout", moustache: "#2a2018" };
export const LESTARI: Outfit = { jacket: "#177e7a", pants: "#4a2e3a", boots: INK, hat: null, hair: "#241a14", buttons: "#ffffff", skin: "#d9a06b" };
export const SARI: Outfit = { jacket: "#a34d68", pants: "#5a3a4a", boots: INK, hat: "hair", hair: "#241a14", dress: "#c96f2e", skin: "#c99067", build: "stout" };
export const PAINEM: Outfit = { jacket: "#7a9a52", pants: "#4a5a3a", boots: INK, hat: "hair", hair: "#8d8578", dress: "#5b7a4a", skin: "#b97f52", build: "stout" };
export const WIRYO: Outfit = { jacket: "#4a5a6a", pants: "#3a4a3a", boots: INK, hat: null, hair: "#6a6258", buttons: "#d9dde0", skin: "#a8734a", moustache: "#6a6258" };
export const WARGA: Outfit[] = [
  { jacket: "#3e7cb1", pants: "#33383f", boots: INK, hat: "hair", hair: "#17130f", skin: "#c99067" },
  { jacket: "#c96f2e", pants: "#4a3a2e", boots: INK, hat: "cap", cap: "#b02a30", hair: "#17130f", skin: "#a8734a" },
  { jacket: "#6a9a52", pants: "#3a4a3a", boots: INK, hat: "hair", hair: "#241a14", dress: "#d9a03a", skin: "#d9a06b" },
  { jacket: "#7a5aa0", pants: "#33383f", boots: INK, hat: "hair", hair: "#17130f", skin: "#b97f52" },
  { jacket: "#b0526a", pants: "#4a2e3a", boots: INK, hat: "hair", hair: "#241a14", dress: "#3e7cb1", skin: "#c99067" },
  { jacket: "#4a7a6a", pants: "#2e3a34", boots: INK, hat: "cap", cap: "#2e5a8e", hair: "#17130f", skin: "#8a5f3d" },
];
