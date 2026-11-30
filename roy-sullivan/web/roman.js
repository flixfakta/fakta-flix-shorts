FACE.snore = { eye: ["dash", "dash"], brow: [0, -1], mouth: "o" };
FACE.stubborn = { eye: ["lid", "lid"], brow: [4, -3], mouth: "frown" };
FACE.squint = { eye: ["slit", "slit"], brow: [3, -2], mouth: "dash" };

// ---------------- Roman-era cast (our own designs), built on the Pen / blob / face helpers above ----------------
const STEEL = "#aeb6bf", BRASS = "#d9a845", LEATHER = "#7a4a2a";
export const OUTFITS = {
  legion: { tunic: "#b8322f", cape: "#8f2228", skin: SKIN, helmet: true, armor: true, spear: true, shield: true },
  old: { tunic: "#9c4a3c", cape: "#6e3330", skin: "#f3d6bb", helmet: "old", armor: true, spear: true, shield: false, beard: "#f4f1ea", brows: "#f4f1ea" },
  toga: { tunic: "#f1ead8", skin: "#f5c9a0", toga: "#6b3c8f", hair: "#3b2a20", stout: true },
  civA: { tunic: "#4f7fb8", skin: "#f5c9a0", hair: "#5a3b2a" },
  civB: { tunic: "#d9a441", skin: SKIN, hair: "#2b211c", dress: "#c25a7a" },
  civC: { tunic: "#5d8a3a", skin: "#c99067", hair: "#1e1714", stout: true },
  workA: { tunic: "#8a5d3b", skin: "#f5c9a0", cap: "#c2733a", apron: "#d8c9a6" },
  workB: { tunic: "#3f6a6f", skin: "#ecd0b6", cap: "#5b4a8a", moustache: "#4a3020" },
  // ---- War of the Bucket (1325): Bologna red vs Modena blue, cloth caps, no Roman kit ----
  bol: { tunic: "#a83226", skin: SKIN, cap: "#6e2a22", spear: true, shield: true, shieldCol: "#c0302c" },
  mod: { tunic: "#2f5d8a", skin: SKIN, cap: "#2c4a5e", spear: true, shield: true, shieldCol: "#2f5d8a" },
  lordB: { tunic: "#7a1f1f", cape: "#5a1414", skin: SKIN, hair: "#2b211c", stout: true },
  lordM: { tunic: "#1f4a6e", cape: "#14324a", skin: "#e8c39a", hair: "#3a2a1a", stout: true },
  // ---- Leak Bali: day = smiling neighbour in kebaya; night = pale witch ----
  leakDay: { tunic: "#c25a7a", skin: SKIN, hair: "#1e1714", dress: "#c25a7a", toga: "#e8c268" },
  leakNight: { tunic: "#3a2a4a", skin: "#ead9c4", hair: "#0d0a08", dress: "#2e2138" },
  villager: { tunic: "#7a8a3a", skin: SKIN, cap: "#d8c9a6" },
  villager2: { tunic: "#3f6a6f", skin: "#ecd0b6", hair: "#2b211c", dress: "#8a5a7a" },
  // ---- Lawang Sewu: tour guide, Dutch official (1904), AMKA youths (1945) ----
  pemandu: { tunic: "#d9a441", skin: SKIN, cap: "#2f5d8a" },
  belanda: { tunic: "#ece2cf", skin: "#f5c9a0", hair: "#9a8a6a", moustache: "#9a8a6a" },
  amka: { tunic: "#6a7a3a", skin: SKIN, hair: "#1e1714", spear: true },
  amka2: { tunic: "#8a5d3b", skin: "#ecd0b6", cap: "#3a4a2a", spear: true },
  // ---- Roy Sullivan: US park ranger, green shirt, flat campaign hat, moustache ----
  roy: { tunic: "#3f6a3a", skin: SKIN, cap: "#2f4a2a", moustache: "#3a2a1a", hair: "#3a2a1a" },
  hiker: { tunic: "#c25a2a", skin: SKIN, cap: "#d9a441", hair: "#5a3b2a" },
};

/** galea: iron bowl, brass brow band, cheek guards, transverse red crest */
const galea = (p, H, cx, hc, light, thick, ow, old, u) => {
  const crest = old ? "#8d4b3f" : "#d2372f", bowl = old ? "#8f8a7e" : STEEL;
  // crest (behind the bowl top)
  const cy0 = hc - H.b * 0.98;
  const cr = ellPts(cx, cy0, 0.66 * 2 * H.a, 0.42 * 2 * H.b, 180, 360, 0, 40);
  cr.push([cx + 0.66 * 2 * H.a * 0.98, cy0 + 4 * u], [cx - 0.66 * 2 * H.a * 0.98, cy0 + 4 * u]);
  const crP = [...ellPts(cx, cy0 + 2 * u, 0.62 * 2 * H.a, 0.36 * 2 * H.b, 180, 360, 0, 40)];
  p.shadedFill(crP, crest, mul(crest, [0.7, 0.62, 0.7]), light, 0.62 * 2 * H.a, 0.3);
  p.clip(crP, () => { for (let i = -9; i <= 9; i++) p.stroke([[cx + i * 7.4 * u, cy0], [cx + i * 9.4 * u, cy0 - 0.62 * H.b * Math.cos(i / 11)]], 1.4 * u, mul(crest, [0.62, 0.55, 0.62])); });
  if (old) p.clip(crP, () => { for (let i = 0; i < 6; i++) p.ell(cx + (i - 3) * 22 * u, cy0 - 18 * u - (i % 2) * 10 * u, 9 * u, 5 * u, "#6f6a5e", 0); });
  p.inkRing(crP, ow * 0.85, thick);
  p.poly(rrect(cx - 10 * u, cy0 - 6 * u, cx + 10 * u, cy0 + 6 * u, 3 * u), BRASS, 2 * u);
  // bowl: upper head cap
  const bandY = hc - H.b * 0.42;
  const bp = ellPts(cx, bandY, H.a * 1.05, H.b * 0.66, 180, 360, 0, 48);
  p.shadedFill(bp, bowl, mul(bowl, [0.62, 0.64, 0.72]), light, H.a, 0.4);
  p.clip(bp, () => {
    p.stroke(ellPts(cx - 20 * u, bandY - 0.3 * H.b, 0.25 * H.a, 0.18 * H.b, 200, 300, 0, 16), 4 * u, "#ffffff55");
    if (old) for (let i = 0; i < 9; i++) p.ell(cx + Math.sin(i * 2.3) * 0.8 * H.a, bandY - (0.08 + 0.5 * ((i * 0.37) % 1)) * H.b, (3 + (i % 3) * 2) * u, (2 + (i % 2)) * u, "#8a4b22", 0);
  });
  p.inkRing(bp, ow * 0.9, thick);
  p.band([[cx - H.a * 1.04, bandY], [cx + H.a * 1.04, bandY]], old ? "#a88a4a" : BRASS, 7 * u, 1.8 * u, "round");
  for (const s of [-1, 1]) p.dot(cx + s * 0.55 * H.a, bandY, 2.2 * u, "#fff3c4");
};
const cheeks = (p, H, cx, hc, light, ow, old, u) => {
  const bowl = old ? "#8f8a7e" : STEEL;
  for (const s of [-1, 1]) {
    const x0 = cx + s * 0.78 * H.a, x1 = cx + s * 1.07 * H.a, y0 = hc - H.b * 0.42, y1 = hc + H.b * 0.48;
    const pts = [[x0, y0], [x1, y0], [x1 - s * 0.04 * H.a, y1 - 0.1 * H.b], [x0 + s * 0.06 * H.a, y1], [x0 - s * 0.05 * H.a, (y0 + y1) / 2]];
    p.shadedFill(pts, bowl, mul(bowl, [0.62, 0.64, 0.72]), light, 0.2 * H.a, 0.3);
    p.poly(pts, null, ow * 0.8);
    p.dot((x0 + x1) / 2, (y0 + y1) / 2 - 0.05 * H.b, 2.2 * u, BRASS);
  }
};
const cobweb = (p, cx, cy, r, u) => {
  const g = p.g; g.save(); g.globalAlpha = 0.8;
  for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.05 + 0.9 * i / 6); p.stroke([[cx, cy], [cx + Math.cos(a) * r, cy + Math.sin(a) * r]], 1.1 * u, "#f2f2f2"); }
  for (let k = 1; k <= 4; k++) { const rr = r * k / 4.3, pts = []; for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.05 + 0.9 * i / 6); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); } p.stroke(pts, 1 * u, "#f2f2f2"); }
  g.restore();
};

/** front-facing Roman-era character. opts: expr, blink, look, facing, seed, L/R arm poses, tilt, headTilt, bob, nohelmet, light */
export const romanFront = (p, key, opts = {}) => {
  const O = typeof key === "string" ? OUTFITS[key] : key;
  const { expr = "neutral", blink = 0, look = 0, facing = 0, seed = 3, L = "hang", R = O.spear ? "spear" : "hang", tilt = 0, headTilt = 0,
    bob = 0, nohelmet = false, light = rad(-120), web = false, step = 0 } = opts;
  const lid = lidOf(blink), skin = O.skin ?? SKIN;
  const H = headBlob(seed, 118, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const torsoL = O.stout ? 1.12 : 1.08, legsL = 1.38, sole = 975;
  const torsoBot = sole - legsL * HH - bob * HH, chin = torsoBot - torsoL * HH, hc = chin - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u, cx = 300;
  const legCol = mix(O.tunic, INK, 0.62), armCol = mix(O.tunic, INK, 0.5);
  const helmet = !!O.helmet && !nohelmet, old = O.helmet === "old";
  p.rot = null;
  // ---- cape behind everything ----
  if (O.cape) {
    const cp = [[cx - 0.48 * W, chin + 0.08 * HH], [cx + 0.48 * W, chin + 0.08 * HH], [cx + 0.62 * W, sole - 0.55 * HH], [cx + 0.2 * W, sole - 0.45 * HH], [cx - 0.2 * W, sole - 0.5 * HH], [cx - 0.62 * W, sole - 0.55 * HH]];
    p.gradFill(cp, O.cape, mul(O.cape, [0.6, 0.6, 0.7]), light); p.inkRing(cp, ow * 0.8, thick);
  }
  // ---- legs ----
  const dress = !!O.dress;
  for (const side of [-1, 1]) {
    const up = Math.max(0, Math.sin(Math.PI * 2 * (step + (side > 0 ? 0.5 : 0)))) * 30 * (step ? 1 : 0);
    const hx = cx + side * 16 * u, fx = cx + side * 22 * u, fy = sole - 4 * u - up;
    p.stroke(curve([hx, hipY], [(hx + fx) / 2 + side * 2 * u, (hipY + fy) / 2], [fx, fy]), 5.8 * u, legCol);
    const sandal = O.helmet ? LEATHER : "#5a3b2a";
    p.stroke([[fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u]], 7.5 * u + 3, INK);
    p.stroke([[fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u]], 7.5 * u, sandal);
    if (O.helmet) for (let k = 1; k <= 3; k++) p.stroke([[fx - 4 * u, fy - k * 0.07 * HH], [fx + 4 * u, fy - k * 0.07 * HH - 2 * u]], 2 * u, LEATHER);
  }
  // ---- upper body ----
  p.rot = tilt ? [rad(tilt), cx, hipY] : null;
  const T = { a: (0.4 * W) / 1.06 * (O.stout ? 1.12 : 1), b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: O.stout ? 0.17 : 0.12, asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = cx + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const S = (side) => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const arm = (side, pose) => {
    const s = S(side), X = (k) => tcx + side * (T.a * 1.1 + k * u);
    switch (pose) {
      case "spear": return { pts: [s, [X(6), s[1] + 0.42 * HH], [X(10), s[1] + 0.2 * HH]], front: false };
      case "point": return { pts: [s, [X(28), s[1] - 0.02 * HH], [X(62), s[1] - 0.1 * HH]], front: false, finger: true };
      case "up": return { pts: [s, [X(14), s[1] - 0.3 * HH], [X(22), s[1] - 0.75 * HH]], front: false };
      case "wave": return { pts: [s, [X(16), s[1] - 0.2 * HH], [X(30 + 10 * Math.sin(opts.wv || 0)), s[1] - 0.62 * HH]], front: false };
      case "hip": return { pts: [s, [X(22), s[1] + 0.3 * HH], [tcx + side * T.a * 0.95, torsoBot - 0.3 * HH]], front: false };
      case "belly": return { pts: [s, [X(8), s[1] + 0.45 * HH], [tcx + side * 0.25 * T.a, torsoBot - 0.35 * HH]], front: true };
      case "temple": return { pts: [s, [X(26), s[1] + 0.05 * HH], [cx + side * (H.a + 16 * u), hc - 0.1 * HH]], front: false, swirl: true };
      case "lift": return { pts: [s, [X(20), s[1] - 0.25 * HH], [X(4), s[1] - 0.82 * HH]], front: false };
      case "shield": return { pts: [s, [X(4), s[1] + 0.4 * HH], [tcx + side * 0.6 * T.a, torsoBot - 0.1 * HH]], front: true };
      case "cross": return { pts: [s, [X(2), s[1] + 0.38 * HH], [tcx - side * 0.45 * T.a, s[1] + 0.32 * HH]], front: true };
      case "reach": { const lf = (opts.lift || 0) * 0.62 * HH; return { pts: [s, [X(42), s[1] - 0.12 * HH - lf * 0.6], [X(82), s[1] - 0.5 * HH - lf]], front: false }; }
      case "cheek": return { pts: [s, [X(16), s[1] + 0.05 * HH], [cx + side * (H.a + 2 * u), hc + 0.25 * H.b]], front: false };
      case "thumb": return { pts: [s, [X(20), s[1] + 0.12 * HH], [X(44), s[1] - 0.12 * HH]], front: false, thumb: true };
      default: return { pts: [s, [X(4), s[1] + 0.48 * HH], [X(3), chin + 1.04 * HH]], front: false };
    }
  };
  const arms = [arm(-1, L), arm(1, R)];
  const drawArm = (a) => {
    p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 5.2 * u, armCol);
    const [hx, hy] = a.pts[2];
    p.dot(hx, hy, 5.5 * u);
    if (a.finger) { const dx = a.pts[2][0] - a.pts[1][0], dy = a.pts[2][1] - a.pts[1][1], l = Math.hypot(dx, dy); p.stroke([[hx, hy], [hx + dx / l * 14 * u, hy + dy / l * 14 * u]], 2.6 * u); }
    if (a.thumb) p.stroke([[hx, hy], [hx + Math.sign(hx - cx) * 6 * u, hy - 12 * u]], 2.6 * u);
  };
  // spear behind
  if (O.spear && R === "spear") {
    const [hx, hy] = arms[1].pts[2], s0 = [hx + 2 * u, sole - 2 * u], s1 = [hx - 3 * u, 70];
    p.band([s0, s1], old ? "#6d5236" : "#8a5a34", 4.2 * u, 1.4 * u, "round");
    const tip = [[s1[0] - 7 * u, s1[1] + 6 * u], [s1[0], s1[1] - 34 * u], [s1[0] + 7 * u, s1[1] + 6 * u], [s1[0], s1[1] + 14 * u]];
    p.poly(tip, old ? "#8b7c6a" : "#c9cfd6", 2 * u);
    if (web) cobweb(p, s1[0] - 2 * u, s1[1] + 60 * u, 70 * u, u);
  }
  for (const a of arms) if (!a.front) drawArm(a);
  // torso
  if (dress) {
    const D = { a: 0.5 * W * 0.98, b: 0.5 * ((sole - 0.35 * HH) - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.0, egg: 0.35, asym: 0, rot: 0, noise: 0.006, seed: seed + 9 };
    const dp = blobPts(cx, sole - 0.35 * HH - D.b, D);
    p.gradFill(dp, O.dress, mul(O.dress, SH_CLOTH), light); p.inkRing(dp, ow, thick);
  }
  // skirt / pteruges below the torso
  if (!dress) {
    const sk = [[tcx - 0.92 * T.a, torsoBot - 0.2 * HH], [tcx + 0.92 * T.a, torsoBot - 0.2 * HH], [tcx + 1.0 * T.a, torsoBot + 0.3 * HH], [tcx - 1.0 * T.a, torsoBot + 0.3 * HH]];
    p.gradFill(sk, O.tunic, mul(O.tunic, SH_CLOTH), light); p.poly(sk, null, ow * 0.8);
    if (O.armor) for (let i = -3; i <= 3; i++) { const x = tcx + i * 0.27 * T.a, st = [[x - 9 * u, torsoBot - 0.05 * HH], [x + 9 * u, torsoBot - 0.05 * HH], [x + 9 * u, torsoBot + 0.22 * HH], [x - 9 * u, torsoBot + 0.22 * HH]]; p.poly(st, old ? "#5e4632" : LEATHER, 1.6 * u); }
  }
  p.gradFill(tp, O.tunic, mul(O.tunic, SH_CLOTH), light);
  p.clip(tp, () => {
    if (O.armor) {
      const top = chin - 0.1 * HH, bot = torsoBot - 0.25 * HH, n = 5;
      for (let i = 0; i < n; i++) {
        const y0 = top + (bot - top) * i / n, y1 = top + (bot - top) * (i + 1) / n;
        const c = old ? (i % 2 ? "#8d8679" : "#9a9384") : (i % 2 ? "#a7b0ba" : "#bcc4cc");
        p.poly([[tcx - 1.5 * T.a, y0], [tcx + 1.5 * T.a, y0 + 3 * u], [tcx + 1.5 * T.a, y1 + 3 * u], [tcx - 1.5 * T.a, y1]], c, 1.8 * u);
      }
      p.band([[tcx - 1.4 * T.a, torsoBot - 0.2 * HH], [tcx + 1.4 * T.a, torsoBot - 0.2 * HH]], LEATHER, 0.08 * HH, 1.5 * u);
      for (let i = -2; i <= 2; i++) p.dot(tcx + i * 0.3 * T.a, torsoBot - 0.2 * HH, 2.4 * u, BRASS);
      if (old) for (let i = 0; i < 5; i++) p.ell(tcx + Math.sin(i * 1.7) * 0.7 * T.a, top + (bot - top) * ((i * 0.31) % 1), 6 * u, 3 * u, "#8a4b22", 0);
    } else {
      p.band([[tcx - 1.4 * T.a, torsoBot - 0.24 * HH], [tcx + 1.4 * T.a, torsoBot - 0.24 * HH]], O.apron ? "#5a3b2a" : "#e2c27a", 0.05 * HH, 1.2 * u);
      if (O.toga) p.band([[tcx - 1.0 * T.a, chin - 0.1 * HH], [tcx + 1.1 * T.a, torsoBot - 0.1 * HH]], O.toga, 0.16 * HH, 1.6 * u);
      if (O.apron) p.poly([[tcx - 0.55 * T.a, torsoBot - 0.2 * HH], [tcx + 0.55 * T.a, torsoBot - 0.2 * HH], [tcx + 0.6 * T.a, torsoBot + 0.2 * HH], [tcx - 0.6 * T.a, torsoBot + 0.2 * HH]], O.apron, 1.6 * u);
      p.stroke([[tcx - 0.2 * T.a, chin + 0.02 * HH], [tcx, chin + 0.16 * HH], [tcx + 0.2 * T.a, chin + 0.02 * HH]], 2 * u);
    }
  });
  p.inkRing(tp, ow, thick);
  if (O.armor) for (const s of [-1, 1]) { // shoulder plates
    const sp = ellPts(tcx + s * 0.72 * T.a, chin + 0.1 * HH, 0.42 * T.a, 0.13 * HH, 180, 360, s * 8, 20);
    p.poly(sp, old ? "#9a9384" : "#c5ccd3", 1.8 * u);
  }
  if (O.moss) {/* reserved */}
  for (const a of arms) if (a.front) drawArm(a);
  // shield in front, held by the left hand
  if (O.shield && L === "shield") {
    const sx = tcx - 0.55 * T.a, sy = torsoBot + 0.05 * HH, sw = 0.36 * W, sh = 0.78 * HH;
    const sp = rrect(sx - sw, sy - sh, sx + sw, sy + sh, 8 * u);
    p.gradFill(sp, O.shieldCol || "#c0302c", mul(O.shieldCol || "#c0302c", [0.55, 0.55, 0.6]), light);
    p.clip(sp, () => {
      p.band([[sx - sw, sy], [sx + sw, sy]], BRASS, 6 * u, 1.2 * u);
      p.band([[sx, sy - sh], [sx, sy + sh]], BRASS, 6 * u, 1.2 * u);
      for (const s of [-1, 1]) { p.stroke([[sx + s * 12 * u, sy - 14 * u], [sx + s * 34 * u, sy - 46 * u], [sx + s * 22 * u, sy - 44 * u], [sx + s * 46 * u, sy - 74 * u]], 3.5 * u, BRASS); p.stroke([[sx + s * 12 * u, sy + 14 * u], [sx + s * 34 * u, sy + 46 * u], [sx + s * 22 * u, sy + 44 * u], [sx + s * 46 * u, sy + 74 * u]], 3.5 * u, BRASS); }
      p.stroke(ellPts(sx - sw * 0.5, sy - sh * 0.7, sw * 0.3, sh * 0.1, 200, 320, 0, 10), 3 * u, "#ffffff44");
    });
    p.ell(sx, sy, 13 * u, 13 * u, "#e6c068", 2.2 * u);
    p.inkRing(sp, ow, thick);
  }
  // ---- head ----
  const [cpx, cpy] = rotAbout([cx, chin], rad(tilt), [cx, hipY]);
  const Ah = tilt + headTilt;
  p.rot = Ah ? [rad(Ah), cx, chin, cpx - cx, cpy - chin] : null;
  if (helmet) galea(p, H, cx, hc, light, thick, ow, old, u);
  const hp = blobPts(cx, hc, H);
  if (O.hair && !helmet) { const hb = blobPts(cx, hc - 0.03 * HH, { ...H, a: H.a * 1.04, b: H.b * 1.05 }); p.poly(hb, O.hair, 0); }
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  if (helmet) {
    const bandY = hc - H.b * 0.42, bp = ellPts(cx, bandY, H.a * 1.05, H.b * 0.66, 180, 360, 0, 48);
    p.shadedFill(bp, old ? "#8f8a7e" : STEEL, mul(old ? "#8f8a7e" : STEEL, [0.62, 0.64, 0.72]), light, H.a, 0.4);
    p.clip(bp, () => { p.stroke(ellPts(cx - 20 * u, bandY - 0.3 * H.b, 0.25 * H.a, 0.18 * H.b, 200, 300, 0, 16), 5 * u, "#ffffff66");
      if (old) for (let i = 0; i < 9; i++) p.ell(cx + Math.sin(i * 2.3) * 0.8 * H.a, bandY - (0.08 + 0.5 * ((i * 0.37) % 1)) * H.b, (4 + (i % 3) * 2) * u, (2.5 + (i % 2)) * u, "#8a4b22", 0); });
    p.poly(bp, null, ow * 0.9);
    p.band([[cx - H.a * 1.05, bandY], [cx + H.a * 1.05, bandY]], old ? "#a88a4a" : BRASS, 7 * u, 1.8 * u, "round");
    p.poly(rrect(cx - 4 * u, bandY - 0.55 * H.b, cx + 4 * u, bandY - 3 * u, 2 * u), old ? "#a88a4a" : BRASS, 1.5 * u);
    cheeks(p, H, cx, hc, light, ow, old, u);
  } else if (O.cap) hatOn(p, { hat: "cap", cap: O.cap, jacket: O.tunic }, hp, H, cx, hc, light, seed, facing, false);
  else if (O.hair) hatOn(p, { hat: "hair", hair: O.hair, jacket: O.tunic }, hp, H, cx, hc, light, seed, facing, false);
  else if (O.helmet && nohelmet) { // bald old head with white side tufts
    for (const s of [-1, 1]) p.ell(cx + s * 0.9 * H.a, hc - 0.1 * H.b, 0.22 * H.a, 0.3 * H.b, "#f4f1ea", 3 * u);
  }
  if (O.beard) {
    const bd = blobPts(cx + 6 * u * facing, hc + 0.85 * H.b, { a: 0.62 * H.a, b: 0.75 * H.b, nTop: 2.4, nBot: 1.6, egg: -0.35, asym: 0, rot: 0, noise: 0.02, seed: seed + 4 });
    p.shadedFill(bd, O.beard, mul(O.beard, [0.86, 0.86, 0.92]), light, 0.6 * H.a, 0.3);
    p.clip(bd, () => { for (let i = -3; i <= 3; i++) p.stroke([[cx + i * 9 * u, hc + 0.45 * H.b], [cx + i * 7 * u, hc + 1.35 * H.b]], 1.2 * u, "#c9c4bb"); });
    p.inkRing(bd, ow * 0.8, thick);
  }
  faceFront(p, cx, hc, W, expr, facing, look, lid, helmet, skin, O.beard ? O.beard : O.moustache, !!O.stout);
  if (O.brows) for (const s of [-1, 1]) p.ell(cx + 7 * u * facing + s * 14 * u, hc - 20 * u, 11 * u, 5 * u, O.brows, 2 * u);
  if (O.beard) { // re-draw the mouth over the beard for open mouths
    if (expr === "shock" || expr === "snore") p.ell(cx + 8 * u * facing, hc + 22 * u, 6 * u, 7 * u, "#5a1e28", 2 * u);
  }
  p.rot = null;
  if (arms.some((a) => a.swirl)) { // cuckoo swirl next to the temple
    const a = arms.find((x) => x.swirl), [hx, hy] = a.pts[2], ph = opts.swirl || 0, pts = [];
    for (let i = 0; i < 40; i++) { const t = i / 40 * Math.PI * 4 + ph, r = (4 + i * 0.7) * u; pts.push([hx + Math.cos(t) * r, hy - 40 * u + Math.sin(t) * r]); }
    p.stroke(pts, 3 * u, "#ffffff"); p.stroke(pts, 1.4 * u, INK);
  }
};

/** loose helmet prop card (lifted off the old soldier) */
export const helmetCard = (p) => {
  const H = headBlob(3, 118, 0), u = 2 * H.a / 100, hc = 560, light = rad(-120), thick = thickAngle(light), ow = 5 * u;
  galea(p, H, 300, hc, light, thick, ow, true, u);
  const bandY = hc - H.b * 0.42, bp = ellPts(300, bandY, H.a * 1.05, H.b * 0.66, 180, 360, 0, 48);
  // dark inside visible from below
  p.ell(300, bandY, H.a * 1.05, 0.12 * H.b, "#2a221e", 0);
  p.shadedFill(bp, "#8f8a7e", mul("#8f8a7e", [0.62, 0.64, 0.72]), light, H.a, 0.4);
  p.clip(bp, () => { for (let i = 0; i < 9; i++) p.ell(300 + Math.sin(i * 2.3) * 0.8 * H.a, bandY - (0.08 + 0.5 * ((i * 0.37) % 1)) * H.b, (4 + (i % 3) * 2) * u, (2.5 + (i % 2)) * u, "#8a4b22", 0); });
  p.poly(bp, null, ow * 0.9);
  p.band([[300 - H.a * 1.05, bandY], [300 + H.a * 1.05, bandY]], "#a88a4a", 7 * u, 1.8 * u, "round");
  cheeks(p, H, 300, hc, light, ow, true, u);
};

/** ZZZ for the sleeping guard */
export const fxZ = (p, t) => {
  const g = p.g; g.save(); g.font = "900 120px Arial Black, Arial"; g.lineJoin = "round";
  for (let i = 0; i < 3; i++) {
    const k = (t + i / 3) % 1, x = 220 + i * 70 + Math.sin(k * 6) * 20, y = 700 - k * 500, s = 0.5 + k * 0.7;
    g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = Math.min(1, (1 - k) * 2.5);
    g.lineWidth = 16; g.strokeStyle = INK; g.strokeText("Z", 0, 0); g.fillStyle = "#ffffff"; g.fillText("Z", 0, 0); g.restore();
  }
  g.restore();
};
/** falling leaf */
export const fxLeaf = (p, col) => { p.poly([[300, 380], [420, 470], [300, 620], [180, 470]], col, 14); p.stroke([[300, 400], [300, 600]], 8); };
/** dust cloud puff (k 0..1 growth) */
export const fxDust = (p, k, col = "#e8dcc4") => {
  const g = p.g; g.save(); g.globalAlpha = Math.max(0, 1 - k * k);
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, r = 90 + 150 * k; p.ell(300 + Math.cos(a) * r, 520 + Math.sin(a) * r * 0.6, 120 + 60 * k, 100 + 50 * k, col, 12); }
  p.ell(300, 520, 170 + 110 * k, 140 + 80 * k, col, 0);
  g.restore();
};
export const fxDrip = (p) => p.ell(300, 500, 40, 64, "#9fd4ff", 10);
export const fxWood = (p, seed) => { p.poly([[200, 420], [400, 400], [420, 560], [230, 600]], "#5b3d22", 14); p.stroke([[240, 450], [380, 440]], 6, "#3a2614"); p.ell(330, 520, 26, 18, "#4d7a32", 0); };

export const headCenter = (seed = 3) => { const H = headBlob(seed, 118, 0), HH = 2 * H.b; return 975 - 1.38 * HH - 1.08 * HH - H.b; };

/** side-view tiger (transformation): orange body, black stripes, tail up. Base at y ~780. */
export const tigerCard = (p) => {
  const u = 2.36;
  // tail (behind body)
  p.stroke([[120, 620], [80, 520], [110, 440]], 9 * u, "#e8852a");
  p.stroke([[120, 620], [80, 520], [110, 440]], 5 * u, "#c96a1e");
  // body
  p.ell(300, 620, 190, 92, "#e8852a", 5 * u);
  p.clip([[110, 528], [490, 528], [490, 712], [110, 712]], () => {
    for (let i = 0; i < 6; i++) p.stroke([[170 + i * 55, 545], [150 + i * 55, 700]], 6 * u, "#2b211c");
  });
  p.ell(300, 620, 190, 92, null, 5 * u);
  // legs
  for (const x of [180, 250, 360, 430]) p.stroke([[x, 680], [x, 780]], 11 * u, "#e8852a");
  for (const x of [180, 250, 360, 430]) p.stroke([[x, 680], [x, 780]], 6 * u, "#c96a1e");
  // head
  p.poly([[430, 500], [470, 450], [500, 505]], "#e8852a", 4 * u);
  p.poly([[520, 500], [560, 450], [580, 510]], "#e8852a", 4 * u);
  p.ell(500, 560, 78, 72, "#e8852a", 5 * u);
  p.ell(500, 560, 78, 72, null, 5 * u);
  p.ell(545, 540, 12, 14, "#1e1714", 0); // eye
  p.ell(568, 585, 14, 10, "#c25a7a", 0); // nose
  p.stroke([[568, 595], [560, 625], [580, 625]], 3 * u, "#2b211c");
};

/** side-view wild boar: dark bristly body, snout, white tusks. Base at y ~780. */
export const boarCard = (p) => {
  const u = 2.36;
  p.ell(300, 640, 175, 85, "#5a4a3a", 5 * u);
  p.clip([[125, 555], [475, 555], [475, 725], [125, 725]], () => {
    for (let i = 0; i < 8; i++) p.stroke([[180 + i * 40, 560], [170 + i * 40, 520]], 4 * u, "#2b211c");
  });
  p.ell(300, 640, 175, 85, null, 5 * u);
  for (const x of [190, 260, 360, 420]) p.stroke([[x, 700], [x, 780]], 10 * u, "#4a3a2c");
  // head + snout
  p.ell(470, 620, 70, 62, "#5a4a3a", 5 * u);
  p.ell(530, 640, 34, 26, "#6a5a4a", 4 * u);
  p.dot(545, 635, 3 * u, "#2b211c"); p.dot(545, 650, 3 * u, "#2b211c");
  p.poly([[500, 665], [520, 700], [535, 662]], "#f4f1ea", 2 * u); // tusk
  p.ell(460, 595, 10, 12, "#1e1714", 0); // eye
  p.poly([[430, 565], [450, 520], [475, 560]], "#5a4a3a", 4 * u); // ear
  // tail
  p.stroke([[130, 620], [95, 580], [110, 545]], 6 * u, "#4a3a2c");
};

/** Rangda, queen of the leak: wild white hair, pale face, red eyes, long tongue. */
export const rangdaCard = (p) => {
  const u = 2.36, cx = 300;
  // wild white hair mass
  p.ell(cx, 330, 185, 210, "#f4f1ea", 5 * u);
  for (let i = 0; i < 10; i++) { const a = -Math.PI * (0.05 + 0.9 * i / 9); p.stroke([[cx, 330], [cx + Math.cos(a) * 210, 330 + Math.sin(a) * 230]], 4 * u, "#f4f1ea"); }
  p.ell(cx, 330, 185, 210, null, 5 * u);
  // face
  p.ell(cx, 350, 95, 115, "#f2e8d8", 5 * u);
  p.ell(cx - 38, 330, 20, 12, "#c0302c", 2 * u); p.ell(cx + 38, 330, 20, 12, "#c0302c", 2 * u);
  p.dot(cx - 38, 330, 4 * u, "#1e1714"); p.dot(cx + 38, 330, 4 * u, "#1e1714");
  // fangs + long tongue
  p.poly([[cx - 30, 420], [cx - 12, 455], [cx - 2, 420]], "#ffffff", 2 * u);
  p.poly([[cx + 2, 420], [cx + 12, 455], [cx + 30, 420]], "#ffffff", 2 * u);
  const tongue = [[cx - 22, 430], [cx + 22, 430], [cx + 26, 600], [cx + 14, 640], [cx - 14, 640], [cx - 26, 600]];
  p.poly(tongue, "#c0302c", 4 * u);
  p.stroke([[cx, 450], [cx, 620]], 3 * u, "#8f2228");
  // dark robe body
  const body = [[cx - 130, 520], [cx + 130, 520], [cx + 170, 955], [cx - 170, 955]];
  p.gradFill(body, "#2e2138", "#171220", rad(-120));
  p.inkRing(body, 5 * u, thickAngle(rad(-120)));
  // clawed hands at the sides
  for (const s of [-1, 1]) {
    p.ell(cx + s * 165, 620, 26, 40, "#f2e8d8", 4 * u);
    for (let k = 0; k < 3; k++) p.stroke([[cx + s * 165, 650 + k * 12], [cx + s * 185, 665 + k * 12]], 3 * u, "#f4f1ea");
  }
};

/** Barong, the bright lion guardian: red mane, white face, gold trim. */
export const barongCard = (p) => {
  const u = 2.36, cx = 300;
  // spiky red mane
  const mane = [];
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 2 ? 150 : 205; mane.push([cx + Math.cos(a) * r, 350 + Math.sin(a) * r * 0.95]); }
  p.poly(mane, "#c0302c", 5 * u);
  p.clip(mane, () => { for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; p.ell(cx + Math.cos(a) * 120, 350 + Math.sin(a) * 115, 26, 18, "#e8c268", 0); } });
  p.ell(cx, 350, 205, 195, null, 5 * u);
  // white face
  p.ell(cx, 360, 115, 105, "#f7f3e8", 5 * u);
  p.ell(cx - 45, 335, 18, 20, "#1e1714", 0); p.ell(cx + 45, 335, 18, 20, "#1e1714", 0);
  p.dot(cx - 45, 335, 5 * u, "#ffffff"); p.dot(cx + 45, 335, 5 * u, "#ffffff");
  p.ell(cx, 395, 26, 18, "#d9a845", 3 * u); // gold nose
  // teeth along the jaw
  for (let i = -3; i <= 3; i++) p.poly([[cx + i * 26 - 10, 440], [cx + i * 26, 470], [cx + i * 26 + 10, 440]], "#ffffff", 2 * u);
  // small round ears
  p.ell(cx - 120, 210, 34, 26, "#c0302c", 4 * u); p.ell(cx + 120, 210, 34, 26, "#c0302c", 4 * u);
  // fur body with gold trim
  const body = [[cx - 140, 520], [cx + 140, 520], [cx + 175, 955], [cx - 175, 955]];
  p.gradFill(body, "#f7f3e8", "#d8c9a6", rad(-120));
  p.inkRing(body, 5 * u, thickAngle(rad(-120)));
  p.band([[cx - 140, 560], [cx + 140, 560]], "#d9a845", 14 * u, 2 * u, "round");
  for (let i = 0; i < 5; i++) p.ell(cx - 90 + i * 45, 700, 20, 26, "#c0302c", 0);
};

/** the wooden bucket: staved body, iron bands, rope handle. Base sits at the card soles (~y 955). */
export const bucketCard = (p) => {
  const g = p.g, u = 2.36; // ~ W/100 with W=236
  const cx = 300, top = 690, bot = 955, wTop = 150, wBot = 118;
  // rope handle (behind body)
  g.save(); g.lineWidth = 7 * u; g.strokeStyle = "#8a6a3c";
  g.beginPath(); g.arc(cx, top - 10, 150, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); g.restore();
  // body: trapezoid with plank seams
  const body = [[cx - wTop, top], [cx + wTop, top], [cx + wBot, bot], [cx - wBot, bot]];
  p.gradFill(body, "#8a5a34", "#5e3c1e", rad(-120));
  p.clip(body, () => {
    for (let i = -2; i <= 2; i++) p.stroke([[cx + i * 58, top + 4], [cx + i * 46, bot - 4]], 2.4 * u, "#4a2c14");
    p.stroke(ellPts(cx - wTop * 0.55, top + 62, 0.3 * wTop, 30, 200, 320, 0, 10), 4 * u, "#ffffff33");
  });
  p.inkRing(body, 5 * u, thickAngle(rad(-120)));
  // iron bands
  for (const y of [top + 52, (top + bot) / 2, bot - 52]) {
    const t = (y - top) / (bot - top), w = wTop + (wBot - wTop) * t;
    p.band([[cx - w - 4, y], [cx + w + 4, y]], "#5c5a57", 13 * u, 1.6 * u, "round");
    p.dot(cx - w * 0.7, y, 2.4 * u, "#c9cfd6"); p.dot(cx + w * 0.7, y, 2.4 * u, "#c9cfd6");
  }
  // water line inside the rim
  p.ell(cx, top + 6, wTop - 12, 14, "#3d6a86", 2 * u);
};

/** white sheet ghost: wavy hem, dark hollow eyes, small round mouth. Floats. */
export const ghostCard = (p) => {
  const u = 2.36, cx = 300;
  // sheet body: rounded top, wavy hem
  const body = [[cx - 150, 560], [cx - 165, 700], [cx - 150, 880], [cx - 105, 840], [cx - 55, 895], [cx, 845], [cx + 55, 895], [cx + 105, 840], [cx + 150, 880], [cx + 165, 700], [cx + 150, 560]];
  p.gradFill(body, "#f7f7f2", "#cfd4d8", rad(-120));
  p.clip(body, () => {
    p.ell(cx - 60, 620, 26, 34, "#1e1e28", 0); // left eye
    p.ell(cx + 60, 620, 26, 34, "#1e1e28", 0); // right eye
    p.ell(cx, 700, 22, 28, "#1e1e28", 0); // mouth
    p.ell(cx - 60, 610, 8, 10, "#ffffff", 0); p.ell(cx + 60, 610, 8, 10, "#ffffff", 0);
  });
  p.inkRing(body, 5 * u, thickAngle(rad(-120)));
  // little arms out at the sides
  for (const s of [-1, 1]) p.ell(cx + s * 175, 720, 30, 55, "#f7f7f2", 4 * u);
};

/** old steam locomotive, front view: black boiler, chimney, headlamp, red trim. */
export const trainCard = (p) => {
  const u = 2.36, cx = 300;
  // smoke puffs above the chimney
  for (let i = 0; i < 3; i++) p.ell(cx - 20 + i * 26, 300 - i * 55, 46 - i * 8, 40 - i * 6, "#d8d8d8", 0);
  // chimney
  p.poly([[cx - 34, 340], [cx + 34, 340], [cx + 26, 470], [cx - 26, 470]], "#2b2b30", 4 * u);
  p.poly([[cx - 48, 300], [cx + 48, 300], [cx + 38, 350], [cx - 38, 350]], "#2b2b30", 4 * u);
  // boiler (big front circle) with red trim ring
  p.ell(cx, 600, 165, 165, "#2b2b30", 5 * u);
  p.ell(cx, 600, 165, 165, null, 5 * u);
  p.ell(cx, 600, 138, 138, "#3a3a40", 2 * u);
  // brass dome on top of the boiler
  p.ell(cx, 440, 42, 34, "#d9a845", 4 * u);
  // headlamp
  p.ell(cx, 600, 52, 52, "#d9a845", 4 * u);
  p.ell(cx, 600, 34, 34, "#fff3c4", 0);
  // side lamps
  for (const s of [-1, 1]) { p.ell(cx + s * 130, 520, 20, 20, "#d9a845", 3 * u); p.ell(cx + s * 130, 520, 10, 10, "#fff3c4", 0); }
  // cowcatcher
  p.poly([[cx - 130, 780], [cx + 130, 780], [cx, 950]], "#8f2228", 4 * u);
  p.clip([[cx - 130, 780], [cx + 130, 780], [cx, 950]], () => {
    for (let i = -2; i <= 2; i++) p.stroke([[cx + i * 52, 790], [cx + i * 26, 930]], 3 * u, "#5a1414");
  });
  // wheels
  for (const s of [-1, 1]) { p.ell(cx + s * 150, 860, 52, 52, "#1e1e24", 4 * u); p.ell(cx + s * 150, 860, 20, 20, "#8a8a92", 2 * u); }
  // "NIS" plate under the lamp
  p.poly([[cx - 70, 690], [cx + 70, 690], [cx + 70, 740], [cx - 70, 740]], "#e8c268", 2 * u);
};

/** jagged lightning bolt: yellow body, white core. Tall card, base ~y 950. */
export const boltCard = (p) => {
  const u = 2.36, cx = 300;
  const bolt = [[cx + 40, 60], [cx - 90, 480], [cx - 10, 480], [cx - 60, 760], [cx - 10, 760], [cx + 110, 380], [cx + 20, 380], [cx + 110, 60]];
  // glow halo behind
  p.ell(cx, 420, 200, 380, "#ffe9a833", 0);
  p.poly(bolt, "#ffd94a", 5 * u);
  const core = [[cx + 40, 140], [cx - 40, 460], [cx + 5, 460], [cx - 30, 700], [cx + 10, 700], [cx + 70, 400], [cx + 25, 400], [cx + 80, 140]];
  p.poly(core, "#fff8d8", 0);
};

/** 1940s green park truck, side view: hood, cab, bed, two wheels. Base ~y 950. */
export const truckCard = (p) => {
  const u = 2.36;
  // bed (rear, left)
  const bed = [[60, 620], [300, 620], [300, 800], [60, 800]];
  p.gradFill(bed, "#3f6a3a", "#2c4a28", rad(-120));
  p.inkRing(bed, 5 * u, thickAngle(rad(-120)));
  // cab (right) + hood
  const cab = [[300, 560], [460, 560], [470, 800], [300, 800]];
  p.gradFill(cab, "#3f6a3a", "#2c4a28", rad(-120));
  p.inkRing(cab, 5 * u, thickAngle(rad(-120)));
  const hood = [[470, 640], [560, 640], [560, 800], [470, 800]];
  p.gradFill(hood, "#3f6a3a", "#2c4a28", rad(-120));
  p.inkRing(hood, 5 * u, thickAngle(rad(-120)));
  // windshield + side window
  p.poly([[320, 580], [440, 580], [440, 660], [320, 660]], "#9fc4d8", 3 * u);
  p.poly([[350, 690], [430, 690], [430, 770], [350, 770]], "#9fc4d8", 3 * u);
  // headlamp + grille
  p.ell(565, 720, 18, 18, "#d9a845", 3 * u); p.ell(565, 720, 9, 9, "#fff3c4", 0);
  for (let i = 0; i < 3; i++) p.stroke([[545, 690 + i * 18], [545, 700 + i * 18]], 3 * u, "#c9cfd6");
  // ranger star on the door
  p.ell(390, 730, 22, 22, "#d9a845", 2 * u);
  // wheels
  for (const x of [150, 470]) {
    p.ell(x, 860, 58, 58, "#1e1e24", 4 * u);
    p.ell(x, 860, 24, 24, "#8a8a92", 2 * u);
    p.ell(x, 860, 8, 8, "#c9cfd6", 0);
  }
  // running board
  p.poly([[300, 810], [470, 810], [470, 830], [300, 830]], "#2c4a28", 2 * u);
};

/** big red Guinness record book with gold lettering + medal. Base ~y 950. */
export const bookCard = (p) => {
  const u = 2.36, cx = 300;
  // gold medal hanging above the book
  p.stroke([[cx, 300], [cx, 430]], 5 * u, "#d9a845");
  p.ell(cx, 480, 62, 62, "#d9a845", 4 * u);
  p.ell(cx, 480, 44, 44, "#e8c268", 2 * u);
  p.poly([[cx, 450], [cx + 10, 472], [cx + 34, 472], [cx + 15, 488], [cx + 22, 510], [cx, 496], [cx - 22, 510], [cx - 15, 488], [cx - 34, 472], [cx - 10, 472]], "#fff3c4", 0);
  // book: red cover, cream pages, gold title
  const cover = [[cx - 170, 540], [cx + 170, 540], [cx + 170, 940], [cx - 170, 940]];
  p.gradFill(cover, "#a83226", "#6e1e16", rad(-120));
  p.inkRing(cover, 5 * u, thickAngle(rad(-120)));
  p.poly([[cx - 150, 560], [cx + 150, 560], [cx + 150, 920], [cx - 150, 920]], "#f7f3e8", 2 * u);
  const g = p.g; g.save(); g.fillStyle = "#a83226"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "900 64px Georgia, serif"; g.fillText("GUINNESS", cx, 640);
  g.font = "900 44px Georgia, serif"; g.fillText("WORLD", cx, 710); g.fillText("RECORDS", cx, 760);
  g.font = "700 34px Georgia, serif"; g.fillStyle = "#5a3a24"; g.fillText("7 STRIKES", cx, 850);
  g.restore();
};

/** small brown bear, side view, standing by the lake. Base ~y 950. */
export const bearCard = (p) => {
  const u = 2.36;
  // body
  p.ell(280, 700, 150, 110, "#6a4a2a", 5 * u);
  p.clip([[130, 590], [430, 590], [430, 810], [130, 810]], () => {
    for (let i = 0; i < 5; i++) p.stroke([[170 + i * 55, 610], [160 + i * 55, 800]], 4 * u, "#4a2e18");
  });
  p.ell(280, 700, 150, 110, null, 5 * u);
  // legs
  for (const x of [180, 250, 330, 390]) p.stroke([[x, 780], [x, 950]], 12 * u, "#5a3a22");
  // head + snout
  p.ell(430, 640, 66, 60, "#6a4a2a", 5 * u);
  p.ell(490, 665, 30, 24, "#8a6a44", 4 * u);
  p.dot(500, 660, 3 * u, "#2b211c"); p.dot(500, 672, 3 * u, "#2b211c");
  p.ell(420, 600, 9, 11, "#1e1714", 0); // eye
  p.ell(405, 590, 20, 16, "#6a4a2a", 4 * u); // ear
  p.ell(405, 590, 10, 8, "#8a6a44", 0);
  // tail
  p.stroke([[130, 680], [100, 640], [115, 610]], 7 * u, "#5a3a22");
  // fish in mouth
  p.poly([[500, 700], [545, 685], [545, 715]], "#7ab8c8", 2 * u);
  p.poly([[545, 685], [565, 672], [565, 700], [545, 700]], "#7ab8c8", 2 * u);
};
