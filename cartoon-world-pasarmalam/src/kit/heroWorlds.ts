// The V2 hero (bean head, plum-black ink, brass/cyan goggles, azure striped scarf) in three costumes for the
// "same hero, different channel" showcase of video 41 (WorldsV3Scene.tsx):
//   jungle  – bush hat with the goggles on its band, khaki field shirt, big pack + bedroll, neck bandana, machete
//   general – peaked cap with the goggles on its band, olive tunic, gold shoulder boards, ribbon bar + medals, pointer
//   noir    – aviator cap + goggles (as in V2), tan trench coat with collar up, scarf, black umbrella
//   roman   – laurel wreath with the goggles on the forehead, white tunic with red clavi, toga over the left shoulder, sandals, open-palm gesture
//   pirate  – tricorn hat with the goggles on its front, long red-brown frock coat with gold trim and cuffs, scarf, brass spyglass
// Same design space as heroV2.ts: 600 x 1000 units, centre x 300, sole at y 970 (the card in cast.ts / SU).
import { Pen, INK, SKIN, mul, blobPts, Blob } from "./toon";

type P2 = [number, number];
export type WorldOutfit = "jungle" | "general" | "noir" | "pirate" | "roman" | "galih";
export type Viseme = "_" | "A" | "O" | "E" | "S" | "M";

export type WorldHeroOpts = {
  outfit: WorldOutfit;
  t: number;            // seconds (idle bob, scarf flutter, walk cycle)
  walk?: number;        // 0 = stand, 1 = full walk cycle
  look?: number;        // -1 .. 1: where the face looks (screen left .. right)
  blink?: number;       // 0 open .. 1 shut
  expr?: "grin" | "smile" | "smug" | "stern" | "wow" | "focus";
  vis?: Viseme;         // mouth shape while talking
  arm?: number;         // 0..1 the gesture arm: jungle machete raise, general pointer raise, noir umbrella tilt
  tap?: number;         // general: pointer tap / jungle: wipe; small extra motion 0..1
  light?: number;       // canvas angle the key light comes FROM
  scarfDir?: number;    // -1 = scarf tail blows to screen left, 1 = right
};

const rad = (d: number) => (d * Math.PI) / 180;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const curve = (a: P2, k: P2, b: P2, n = 10): P2[] => {
  const c: P2 = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2];
  const out: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = 1 - t;
    out.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]);
  }
  return out;
};

const AZURE = "#1BB3FF", AZ_DARK = "#0c6ca8", GOLD = "#ffe066";

export function drawWorldHero(p: Pen, o: WorldHeroOpts) {
  const { outfit, t, walk = 0, look = 0, blink = 0, expr = "smile", vis = "_", arm = 0, tap = 0, light = -Math.PI * 0.72 } = o;
  const g = p.g;
  const sole = 970, ow = 13.5, thick = light + Math.PI;
  const speaking = vis !== "_";

  const bob = walk > 0 ? Math.abs(Math.sin(t * 5.6)) * 12 * walk : Math.sin(t * 2.6) * 4;
  const torsoBot = sole - 305 + bob - (outfit === "noir" ? -40 : 0);
  const chin = torsoBot - 245 - (outfit === "noir" ? 40 : 0);
  const hc = chin - 110;
  const hipY = torsoBot - 28;
  const lk = Math.max(-1, Math.min(1, look));

  // ---------------- legs + boots ----------------
  const legCol = outfit === "galih" ? "#1e3a6e" : outfit === "general" ? "#2f3a22" : outfit === "noir" ? "#1d2230" : outfit === "roman" ? "#f3c9a0" : "#252936";
  const legW = outfit === "general" ? 22 : 18;
  const drawBoot = (fx: number, fy: number, dir: number, ang = 0) => {
    p.rot = [rad(ang), fx, fy];
    if (outfit === "roman") {
      // caligae-style sandal: bare foot, leather sole, straps crossing up the shin
      p.poly([[fx - 16 * dir, fy - 18], [fx + 14 * dir, fy - 20], [fx + 48 * dir, fy - 2], [fx + 50 * dir, fy + 10], [fx - 20 * dir, fy + 10]], "#f3c9a0", 9);
      p.stroke([[fx - 22 * dir, fy + 12], [fx + 52 * dir, fy + 12]], 9, "#5a3418");
      for (let k = 0; k < 3; k++) p.stroke([[fx - 15 * dir, fy - 6 - k * 22], [fx + 14 * dir, fy - 16 - k * 22]], 6, "#7a4a24");
      p.stroke([[fx + 6 * dir, fy - 2], [fx + 34 * dir, fy + 2]], 6, "#7a4a24");
    } else if (outfit === "general") {
      // tall polished jackboot with a white shine
      p.poly([[fx - 22 * dir, fy - 120], [fx + 20 * dir, fy - 120], [fx + 22 * dir, fy - 16], [fx + 54 * dir, fy - 6], [fx + 56 * dir, fy + 16], [fx - 24 * dir, fy + 16]], "#16181d", 11);
      p.stroke([[fx - 6 * dir, fy - 104], [fx - 4 * dir, fy - 40]], 7, "#6c7488");
    } else {
      const col = outfit === "jungle" ? "#6b4526" : "#2a1f1c";
      p.poly([[fx - 20 * dir, fy - 60], [fx + 18 * dir, fy - 60], [fx + 22 * dir, fy - 14], [fx + 52 * dir, fy - 4], [fx + 54 * dir, fy + 16], [fx - 24 * dir, fy + 16]], col, 11);
      p.stroke([[fx - 22 * dir, fy + 14], [fx + 52 * dir, fy + 14]], 10, "#241726");
      if (outfit === "jungle") {
        p.stroke([[fx - 22 * dir, fy - 62], [fx + 20 * dir, fy - 62]], 14, "#e8dcc0"); // rolled socks
        p.stroke([[fx + 4 * dir, fy - 44], [fx + 16 * dir, fy - 40]], 5, "#f5e6cc");
        p.stroke([[fx + 6 * dir, fy - 30], [fx + 18 * dir, fy - 26]], 5, "#f5e6cc");
      }
    }
    p.rot = null;
  };
  {
    const s = Math.sin(t * 5.6) * walk;
    const lfx = 262 + s * 58, rfx = 338 - s * 58;
    const lfy = sole - 20 - Math.max(0, s) * 28, rfy = sole - 20 - Math.max(0, -s) * 28;
    const stance = outfit === "general" ? 10 : 0;
    p.stroke(curve([272, hipY], [(272 + lfx) / 2 + 6, (hipY + lfy) / 2], [lfx - stance, lfy]), legW, legCol);
    p.stroke(curve([328, hipY], [(328 + rfx) / 2 + 6, (hipY + rfy) / 2], [rfx + stance, rfy]), legW, legCol);
    drawBoot(lfx - stance, lfy, -1, -s * 10);
    drawBoot(rfx + stance, rfy, 1, s * 10);
    if (outfit === "jungle") {
      // khaki shorts under the shirt hem
      p.poly([[226, hipY - 30], [374, hipY - 30], [386, hipY + 58], [312, hipY + 62], [300, hipY + 30], [288, hipY + 62], [214, hipY + 58]], "#b9a26c", 10);
    }
  }

  const sway = Math.sin(t * 2.1) * 1.5 + (speaking ? Math.sin(t * 9.5) * 1.8 : 0);
  p.rot = [rad(sway + (walk > 0 ? 3 : 0)), 300, hipY];

  // ---------------- behind the torso: scarf tail, pack, umbrella shaft ----------------
  const w1 = Math.sin(t * 8.5) * 22, w2 = Math.cos(t * 7.2) * 28;
  const scarfDir = o.scarfDir ?? -1; // fixed wind side: never flips when the head turns
  if (outfit !== "general" && outfit !== "galih") {
    const len = outfit === "jungle" ? 0.55 : 1.0;
    const stx0 = 300 + scarfDir * 44, sty0 = chin + 28;
    const tail: P2[] = [
      [stx0, sty0 - 22], [stx0 + scarfDir * 115 * len, sty0 - 8 + w1 * len], [stx0 + scarfDir * 225 * len, sty0 + 24 + w2 * len],
      [stx0 + scarfDir * 212 * len, sty0 + 82 + w2 * len], [stx0 + scarfDir * 108 * len, sty0 + 48 + w1 * len], [stx0, sty0 + 26],
    ];
    p.poly(tail, AZURE, 11);
    p.clip(tail, () => {
      for (let k = 0; k < 4; k++) {
        const sx = stx0 + scarfDir * (45 + k * 48) * len;
        p.stroke([[sx, sty0 - 60], [sx - scarfDir * 14, sty0 + 130]], 16, k % 2 === 0 ? AZ_DARK : GOLD);
      }
    });
    p.poly(tail, null, 11);
  }
  if (outfit === "jungle") {
    // big field pack behind the torso (shows on both sides) + rolled bedroll above the shoulders
    p.poly([[176, chin + 20], [424, chin + 20], [440, torsoBot - 40], [404, torsoBot + 6], [196, torsoBot + 6], [160, torsoBot - 40]], "#56663a", 12);
    p.stroke([[172, chin + 120], [428, chin + 120]], 10, "#3d4a28");
    p.ell(300, chin + 2, 150, 34, "#cbb88a", 11);
    p.stroke([[214, chin - 26], [214, chin + 30]], 9, "#7a4a28");
    p.stroke([[386, chin - 26], [386, chin + 30]], 9, "#7a4a28");
    // side pouch + canteen
    p.poly([[148, torsoBot - 120], [186, torsoBot - 120], [190, torsoBot - 50], [146, torsoBot - 50]], "#4a5830", 9);
  }

  // ---------------- arms ----------------
  const lSh: P2 = [215, chin + 42], rSh: P2 = [385, chin + 42];
  const armCol = "#241726";
  const drawArm = (pts: [P2, P2, P2], col = armCol, w = 16) => {
    p.stroke(curve(pts[0], pts[1], pts[2]), w, col);
    p.dot(pts[2][0], pts[2][1], w, armCol);
  };
  const gs = outfit === "general" ? (lk < -0.45 ? -1 : 1) : lk >= 0 ? 1 : -1; // gesture side follows the look (the general keeps pointing at his tank)
  let handL: P2 = [168, chin + 245], handR: P2 = [432, chin + 245];
  if (outfit === "jungle") {
    // right hand: machete hanging -> raised to the shoulder (arm), left hand on the pack strap
    const a = arm;
    handR = [lerp(440, 470, a), lerp(chin + 238, chin - 30, a) + tap * -18];
    drawArm([rSh, [lerp(458, 492, a), lerp(chin + 150, chin + 90, a)], handR]);
    handL = [244, chin + 92];
    drawArm([lSh, [170, chin + 150], handL]);
  } else if (outfit === "general") {
    // pointer arm toward the look side, the other hand behind the back
    const a = arm;
    const px = 300 + gs * lerp(150, 228, a), py = lerp(chin + 150, chin + 10, a) - tap * 26;
    const sh = gs > 0 ? rSh : lSh;
    handR = [px, py];
    drawArm([sh, [300 + gs * lerp(150, 175, a), lerp(chin + 120, chin + 70, a)], handR]);
    const bs = gs > 0 ? lSh : rSh;
    handL = [300 - gs * 70, chin + 190];
    drawArm([bs, [300 - gs * 140, chin + 140], handL]);
  } else if (outfit === "roman") {
    // open-palm gesture toward the look side: hangs (arm 0) -> raised out to the side (arm 1); other hand holds the toga fold
    const a = arm;
    const sh = gs > 0 ? rSh : lSh;
    handR = [300 + gs * lerp(140, 236, a), lerp(chin + 232, chin + 70, a) - tap * 16];
    drawArm([sh, [300 + gs * lerp(170, 196, a), lerp(chin + 140, chin + 120, a)], handR], "#f3c9a0", 19);
    const bs = gs > 0 ? lSh : rSh;
    handL = [300 - gs * 70, torsoBot - 110];
    drawArm([bs, [300 - gs * 150, chin + 150], handL], "#f3c9a0", 19);
  } else if (outfit === "pirate") {
    // spyglass hand on the look side: hangs low (arm 0) -> raised to the eye (arm 1); the other fist on the hip
    const a = arm;
    const sh = gs > 0 ? rSh : lSh;
    handR = [300 + gs * lerp(150, 92, a), lerp(chin + 230, chin - 40, a)];
    drawArm([sh, [300 + gs * lerp(176, 168, a), lerp(chin + 140, chin + 60, a)], handR], "#7a2c1e", 20);
    const bs = gs > 0 ? lSh : rSh;
    handL = [300 - gs * 118, torsoBot - 92];
    drawArm([bs, [300 - gs * 168, chin + 130], handL], "#7a2c1e", 20);
  } else if (outfit === "galih") {
    // pointing arm toward the look side (white long sleeve), other arm resting down
    const a = arm;
    const sh = gs > 0 ? rSh : lSh;
    handR = [300 + gs * lerp(150, 240, a), lerp(chin + 235, chin + 55, a) - tap * 14];
    drawArm([sh, [300 + gs * lerp(175, 200, a), lerp(chin + 145, chin + 95, a)], handR], "#f5f2ea", 21);
    const bs = gs > 0 ? lSh : rSh;
    handL = [300 - gs * 138, chin + 245];
    drawArm([bs, [300 - gs * 168, chin + 150], handL], "#f5f2ea", 21);
  } else {
    // umbrella hand raised beside the head (left), right hand in the coat pocket
    handL = [lerp(170, 176, arm), chin + 6];
    drawArm([lSh, [lerp(170, 176, arm) - 6, chin + 74], handL]);
    handR = [362, torsoBot - 70];
    drawArm([rSh, [418, chin + 130], handR]);
  }

  if (outfit === "pirate") {
    // frock coat skirts: long flared tails down to the knees, split in the middle, gold edge
    const fl = Math.sin(t * 2.3) * 6;
    const skirtL: P2[] = [[214, torsoBot - 70], [298, torsoBot - 60], [292, torsoBot + 150], [190 + fl, torsoBot + 160], [176 + fl, torsoBot + 60]];
    const skirtR: P2[] = [[302, torsoBot - 60], [386, torsoBot - 70], [424 - fl, torsoBot + 60], [410 - fl, torsoBot + 160], [308, torsoBot + 150]];
    for (const sk of [skirtL, skirtR]) { p.gradFill(sk, "#8e3424", "#4e1a14", light, 0.25); p.poly(sk, null, 11); }
    p.stroke([[194 + fl, torsoBot + 150], [290, torsoBot + 142]], 7, "#d9a93a");
    p.stroke([[310, torsoBot + 142], [406 - fl, torsoBot + 150]], 7, "#d9a93a");
  }

  if (outfit === "roman") {
    // tunic skirt to the knees: white wool, red hem band, soft folds
    const fl = Math.sin(t * 2.3) * 4 + walk * Math.sin(t * 5.6) * 8;
    const sk: P2[] = [[206, torsoBot - 70], [394, torsoBot - 70], [410 - fl, torsoBot + 92], [300, torsoBot + 102], [190 + fl, torsoBot + 92]];
    p.gradFill(sk, "#fbf6ea", "#cfc6b4", light, 0.25);
    p.clip(sk, () => {
      p.stroke([[180, torsoBot + 86], [300, torsoBot + 96], [420, torsoBot + 86]], 14, "#b8322a");
      for (const x of [246, 300, 352]) p.stroke([[x, torsoBot - 30], [x + (x - 300) * 0.25, torsoBot + 90]], 4, "rgba(120,100,80,0.35)");
      p.stroke([[276, torsoBot - 70], [270, torsoBot + 100]], 12, "#b8322a");
      p.stroke([[324, torsoBot - 70], [330, torsoBot + 100]], 12, "#b8322a");
    });
    p.poly(sk, null, 11);
  }

  // ---------------- torso ----------------
  const T: Blob = { a: outfit === "noir" ? 104 : outfit === "pirate" ? 102 : 96, b: outfit === "noir" ? 172 : outfit === "pirate" ? 140 : 132, nTop: 2.1, nBot: outfit === "noir" ? 3.2 : 2.6, egg: outfit === "noir" ? 0.22 : 0.14, asym: 0.04 * gs, rot: 0, noise: 0.006, seed: 9 };
  const tp = blobPts(300, torsoBot - T.b, T);
  if (outfit === "jungle") {
    p.gradFill(tp, "#d2bb83", "#8e7848", light, 0.25);
    p.clip(tp, () => {
      p.stroke([[300, chin + 40], [300, torsoBot + 10]], 7, "#8a7240");
      // chest pockets with flaps
      for (const x of [230, 322]) {
        p.poly([[x, chin + 92], [x + 50, chin + 92], [x + 50, chin + 152], [x, chin + 152]], "#c2a96f", 7);
        p.poly([[x - 2, chin + 86], [x + 52, chin + 86], [x + 52, chin + 108], [x + 25, chin + 118], [x - 2, chin + 108]], "#b39a60", 7);
      }
      // pack straps over the shoulders
      p.band([[232, chin - 10], [246, torsoBot - 30]], "#6a4424", 22, 4);
      p.band([[368, chin - 10], [354, torsoBot - 30]], "#6a4424", 22, 4);
      p.stroke([[190, torsoBot - 16], [410, torsoBot - 16]], 18, "#5a3a20");
      p.poly([[284, torsoBot - 28], [316, torsoBot - 28], [316, torsoBot - 4], [284, torsoBot - 4]], "#c9a24a", 5);
    });
  } else if (outfit === "general") {
    p.gradFill(tp, "#6f7d45", "#3a4421", light, 0.25);
    p.clip(tp, () => {
      // lapels + collar tabs
      p.poly([[262, chin - 4], [300, chin + 70], [338, chin - 4], [352, chin + 30], [300, chin + 96], [248, chin + 30]], "#5c6a36", 7);
      p.poly([[262, chin + 6], [282, chin + 6], [282, chin + 30], [262, chin + 30]], "#c23a3a", 5);
      p.poly([[318, chin + 6], [338, chin + 6], [338, chin + 30], [318, chin + 30]], "#c23a3a", 5);
      // double row of gold buttons
      for (let k = 0; k < 4; k++) for (const x of [276, 324]) p.ell(x, chin + 112 + k * 34, 8, 8, "#f2c84b", 4);
      // ribbon bar (left chest as seen = screen right when facing us)
      const rx = 316, ry = chin + 62;
      const rib = ["#c23a3a", "#2d6fd1", "#f2c84b", "#2f8a4c", "#ffffff", "#c23a3a"];
      rib.forEach((c, i) => p.poly([[rx + (i % 3) * 18, ry + Math.floor(i / 3) * 12], [rx + (i % 3) * 18 + 17, ry + Math.floor(i / 3) * 12], [rx + (i % 3) * 18 + 17, ry + Math.floor(i / 3) * 12 + 11], [rx + (i % 3) * 18, ry + Math.floor(i / 3) * 12 + 11]], c, 3));
      // hanging medals
      for (let k = 0; k < 3; k++) {
        const mx = 236 + k * 24, my = chin + 74;
        p.poly([[mx - 7, my - 14], [mx + 7, my - 14], [mx + 7, my + 8], [mx - 7, my + 8]], ["#c23a3a", "#2d6fd1", "#2f8a4c"][k], 3);
        p.ell(mx, my + 20, 11, 11, "#f2c84b", 4);
        p.dot(mx - 3, my + 16, 3, "#fff6c8");
      }
      // belt
      p.stroke([[190, torsoBot - 40], [410, torsoBot - 40]], 22, "#3a2616");
      p.poly([[286, torsoBot - 54], [314, torsoBot - 54], [314, torsoBot - 26], [286, torsoBot - 26]], "#f2c84b", 5);
      // shoulder sash cord (aiguillette)
      p.stroke(curve([370, chin + 26], [330, chin + 120], [372, chin + 150]), 6, "#f2c84b");
    });
  } else if (outfit === "roman") {
    // white tunic with two red clavi, toga draped over the left shoulder (screen right) with a purple-red border, belt cord
    p.gradFill(tp, "#fcf8ee", "#cdc3b0", light, 0.25);
    p.clip(tp, () => {
      p.stroke([[276, chin - 10], [272, torsoBot + 10]], 12, "#b8322a");
      p.stroke([[324, chin - 10], [328, torsoBot + 10]], 12, "#b8322a");
      const toga: P2[] = [[300, chin - 14], [410, chin + 6], [414, torsoBot + 20], [300, torsoBot + 20], [200, torsoBot - 10], [196, torsoBot - 120]];
      p.gradFill(toga, "#f4ecd8", "#bfb39a", light, 0.3);
      p.stroke([[198, torsoBot - 116], [300, chin - 12]], 16, "#8e1f3a");
      p.stroke([[332, chin - 14], [412, chin + 10]], 14, "#8e1f3a");
      for (let k = 0; k < 4; k++) p.stroke([[236 + k * 34, torsoBot - 70 + k * 6], [340 + k * 16, chin + 40 + k * 20]], 4, "rgba(120,100,80,0.4)");
      p.poly(toga, null, 6);
      p.stroke([[190, torsoBot - 44], [300, torsoBot - 40]], 8, "#a8803c");
    });
  } else if (outfit === "pirate") {
    // frock coat: deep red-brown, cream shirt + waistcoat in the open front, gold buttons, wide leather belt, baldric
    p.gradFill(tp, "#9a3a28", "#521c14", light, 0.25);
    p.clip(tp, () => {
      p.poly([[262, chin - 6], [338, chin - 6], [330, torsoBot - 20], [270, torsoBot - 20]], "#e9dcc0", 7);
      p.poly([[270, chin + 60], [330, chin + 60], [326, torsoBot - 20], [274, torsoBot - 20]], "#c99a3a", 6);
      for (let k = 0; k < 4; k++) p.ell(300, chin + 84 + k * 30, 6, 6, "#7a5418", 3);
      // coat front edges with gold trim
      p.stroke([[262, chin - 6], [252, torsoBot + 10]], 9, "#d9a93a");
      p.stroke([[338, chin - 6], [348, torsoBot + 10]], 9, "#d9a93a");
      for (let k = 0; k < 4; k++) for (const x of [238, 362]) p.ell(x, chin + 70 + k * 38, 8, 8, "#f2c84b", 4);
      // baldric across the chest + belt with a big buckle
      p.band([[226, chin + 10], [372, torsoBot - 40]], "#4a2a16", 24, 4);
      p.stroke([[190, torsoBot - 40], [410, torsoBot - 40]], 26, "#3a2214");
      p.poly([[280, torsoBot - 58], [320, torsoBot - 58], [320, torsoBot - 22], [280, torsoBot - 22]], "#f2c84b", 6);
      p.poly([[290, torsoBot - 48], [310, torsoBot - 48], [310, torsoBot - 32], [290, torsoBot - 32]], "#3a2214", 0);
    });
  } else if (outfit === "galih") {
    // white long-sleeve shirt, black buttons down the front, chest pocket, dark blue trousers below the hem
    p.gradFill(tp, "#fbf9f2", "#cfc9ba", light, 0.25);
    p.clip(tp, () => {
      p.stroke([[300, chin + 34], [300, torsoBot + 12]], 6, "#b9b2a0");
      for (let k = 0; k < 4; k++) p.ell(300, chin + 78 + k * 40, 7, 7, "#1c1c22", 3);
      p.poly([[232, chin + 84], [276, chin + 84], [276, chin + 128], [232, chin + 128]], "#f0ebdd", 6);
      p.stroke([[190, torsoBot - 18], [410, torsoBot - 18]], 14, "#1e3a6e");
    });
  } else {
    // trench coat: long, belted, wet sheen
    p.gradFill(tp, "#b79660", "#6b5233", light, 0.25);
    p.clip(tp, () => {
      p.stroke([[300, chin + 30], [306, torsoBot + 20]], 7, "#5d4628");
      for (let k = 0; k < 3; k++) for (const x of [270, 334]) p.ell(x, chin + 90 + k * 46, 7, 7, "#3a2a18", 3);
      p.stroke([[190, torsoBot - 150], [410, torsoBot - 150]], 22, "#7c6037");
      p.poly([[284, torsoBot - 166], [316, torsoBot - 166], [316, torsoBot - 134], [284, torsoBot - 134]], "#3a2a18", 5);
      // coat skirt split + rain sheen streaks
      p.stroke([[300, torsoBot - 120], [300, torsoBot + 20]], 6, "#5d4628");
      for (let k = 0; k < 5; k++) p.stroke([[224 + k * 36, chin + 60 + (k % 2) * 40], [226 + k * 36, chin + 120 + (k % 2) * 40]], 4, "rgba(255,255,255,0.35)");
    });
  }
  p.inkRing(tp, ow, thick);

  // collars / neckwear in front
  if (outfit === "noir") {
    // upturned trench collar + scarf collar
    p.poly([[204, chin - 30], [252, chin + 6], [244, chin + 76], [196, chin + 40]], "#a08151", 10);
    p.poly([[396, chin - 30], [348, chin + 6], [356, chin + 76], [404, chin + 40]], "#a08151", 10);
  }
  if (outfit === "general") {
    // ascot in the signature stripes + gold shoulder boards with fringe
    const asc: P2[] = [[270, chin - 4], [330, chin - 4], [318, chin + 44], [300, chin + 58], [282, chin + 44]];
    p.poly(asc, AZURE, 8);
    p.clip(asc, () => { p.stroke([[292, chin - 8], [288, chin + 60]], 10, GOLD); p.stroke([[310, chin - 8], [306, chin + 60]], 10, AZ_DARK); });
    p.poly(asc, null, 8);
    for (const sgn of [-1, 1]) {
      const cx = 300 + sgn * 92;
      p.poly([[cx - 40, chin + 6], [cx + 40, chin + 6], [cx + 44 * 1, chin + 30], [cx - 44, chin + 30]].map(([x, y]) => [sgn > 0 ? x : x, y] as P2), "#e9bd3c", 8);
      for (let k = 0; k < 7; k++) p.stroke([[cx - 36 + k * 12, chin + 30], [cx - 36 + k * 12, chin + 48]], 5, "#d4a52a");
    }
  } else if (outfit !== "galih") {
    const colPoly: P2[] = outfit === "jungle"
      ? [[232, chin - 2], [368, chin - 2], [352, chin + 40], [300, chin + 88], [248, chin + 40]]   // neck bandana
      : [[220, chin - 2], [380, chin - 2], [392, chin + 48], [208, chin + 48]];
    p.poly(colPoly, AZURE, 11);
    p.clip(colPoly, () => {
      p.stroke([[258, chin - 8], [262, chin + 90]], 14, AZ_DARK);
      p.stroke([[302, chin - 8], [300, chin + 90]], 14, GOLD);
      p.stroke([[346, chin - 8], [340, chin + 90]], 14, AZ_DARK);
    });
    p.poly(colPoly, null, 11);
    if (outfit === "noir") {
      const flap: P2[] = [[328, chin + 34], [378, chin + 34], [392 + w1 * 0.2, chin + 158], [336 + w1 * 0.2, chin + 158]];
      p.poly(flap, AZURE, 10);
      p.stroke([[334, chin + 84], [384, chin + 84]], 12, GOLD);
      p.stroke([[336, chin + 120], [388, chin + 120]], 12, AZ_DARK);
      p.poly(flap, null, 10);
    }
  }

  // ---------------- props in the hands (in front of the torso) ----------------
  if (outfit === "jungle") {
    // machete: dark grip in the fist, long steel blade along the forearm direction
    const [hx, hy] = handR;
    const ang = lerp(rad(100), rad(-62), arm);
    const L = 250, dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx;
    p.band([[hx - dx * 30, hy - dy * 30], [hx + dx * 34, hy + dy * 34]], "#2b1d14", 20, 4, "round");
    const b0: P2 = [hx + dx * 34, hy + dy * 34], b1: P2 = [hx + dx * L, hy + dy * L];
    const blade: P2[] = [[b0[0] + nx * 12, b0[1] + ny * 12], [b1[0] + nx * 26, b1[1] + ny * 26], [b1[0] + dx * 20 + nx * 6, b1[1] + dy * 20 + ny * 6], [b1[0] - nx * 6, b1[1] - ny * 6], [b0[0] - nx * 12, b0[1] - ny * 12]];
    p.gradFill(blade, "#e9eef3", "#8a95a3", light, 0.3);
    p.poly(blade, null, 8);
    p.stroke([[b0[0] + nx * 6 + dx * 20, b0[1] + ny * 6 + dy * 20], [b1[0] + nx * 16 - dx * 10, b1[1] + ny * 16 - dy * 10]], 5, "#ffffff");
    p.dot(hx, hy, 17, INK);
  } else if (outfit === "general") {
    // wooden pointer with a white tip, from the fist outward-up
    const [hx, hy] = handR;
    const ang = gs > 0 ? lerp(rad(-10), rad(-32), arm) - tap * 0.12 : Math.PI - (lerp(rad(-10), rad(-32), arm) - tap * 0.12);
    const L = 280;
    const e: P2 = [hx + Math.cos(ang) * L, hy + Math.sin(ang) * L];
    p.band([[hx - Math.cos(ang) * 20, hy - Math.sin(ang) * 20], e], "#8b5a2b", 10, 4, "round");
    p.band([[e[0] - Math.cos(ang) * 26, e[1] - Math.sin(ang) * 26], e], "#f4efe2", 10, 4, "round");
    p.dot(hx, hy, 17, INK);
  } else if (outfit === "roman") {
    const [hx, hy] = handR;
    p.ell(hx + gs * 6, hy - 4, 20, 24, "#f3c9a0", 8);
    for (let k = 0; k < 4; k++) p.stroke([[hx + gs * (4 + k * 8), hy - 18], [hx + gs * (10 + k * 10), hy - 40 - (k === 1 || k === 2 ? 6 : 0)]], 9, "#f3c9a0");
    p.stroke([[hx - gs * 14, hy - 6], [hx - gs * 26, hy - 22]], 9, "#f3c9a0");
  } else if (outfit === "pirate") {
    // brass spyglass: hangs along the leg (arm 0), up to the eye pointing at the look side (arm 1)
    const [hx, hy] = handR;
    const ang = gs > 0 ? lerp(rad(95), rad(-8), arm) : Math.PI - lerp(rad(95), rad(-8), arm);
    const dx = Math.cos(ang), dy = Math.sin(ang);
    p.band([[hx - dx * 40, hy - dy * 40], [hx + dx * 70, hy + dy * 70]], "#c8922e", 22, 4, "butt");
    p.band([[hx + dx * 70, hy + dy * 70], [hx + dx * 150, hy + dy * 150]], "#e0b04a", 28, 4, "butt");
    p.band([[hx + dx * 150, hy + dy * 150], [hx + dx * 172, hy + dy * 172]], "#8a5a1a", 32, 4, "butt");
    p.stroke([[hx + dx * 76 - dy * 6, hy + dy * 76 + dx * 6], [hx + dx * 146 - dy * 6, hy + dy * 146 + dx * 6]], 5, "#fff2c0");
    p.dot(hx, hy, 18, INK);
  } else if (outfit === "galih") {
    // pointing hand: skin blob + index finger toward the look side
    const [hx, hy] = handR;
    p.ell(hx, hy, 19, 21, SKIN, 8);
    p.stroke([[hx + gs * 8, hy - 6], [hx + gs * 44, hy - 16]], 11, SKIN);
    p.ell(handL[0], handL[1], 17, 19, SKIN, 8);
  } else {
    // umbrella: J-handle in the left fist beside the head, shaft straight up, canopy right over the cap
    const [hx, hy] = handL;
    const tilt = rad(lerp(4, 10, arm));
    const rimY = hc - 156;
    const shaftTop: P2 = [hx + 40, rimY - 96];
    p.rot = [tilt, hx, hy];
    p.stroke(curve([hx + 4, hy + 34], [hx - 4, hy + 74], [hx + 24, hy + 72]), 12, "#2a1a10"); // J hook under the fist
    p.band([[hx + 2, hy + 36], shaftTop], "#1c1c22", 8, 3);
    p.rot = null;
    p.dot(hx, hy, 17, INK);
    // canopy (drawn last so it sits over the head)
    umbrellaCanopy = { cx: hx + 52, cy: rimY, tilt, px: hx, py: hy };
  }

  // ---------------- head ----------------
  const H: Blob = { a: 118, b: 111, nTop: 1.75, nBot: 2.3, egg: -0.05, asym: 0.05 * lk, rot: 0, noise: 0.008, seed: 2 };
  const hp = blobPts(300, hc, H);
  p.shadedFill(hp, SKIN, mul(SKIN, [0.95, 0.85, 0.82]), light, H.a);
  p.inkRing(hp, ow, thick);

  // ---------------- headwear + goggles ----------------
  const goggles = (y: number, scale = 1) => {
    for (const gx of [254, 346]) {
      const x = 300 + (gx - 300) * scale;
      p.ell(x, y, 42 * scale, 34 * scale, "#b8823c", 10);
      p.ell(x, y, 30 * scale, 23 * scale, "#49c6ff", 6);
      p.stroke([[x - 14 * scale, y - 8 * scale], [x + 4 * scale, y - 14 * scale]], 7, "#ffffff");
    }
    p.stroke([[300 - 6 * scale, y], [300 + 6 * scale, y]], 12, INK);
  };
  if (outfit === "jungle") {
    // bush hat: wide soft brim, crown with a band, goggles resting on the band
    p.poly(ellPts(300, hc - 74, 176, 34, -0.04), "#c8ad72", 12);
    const crown: P2[] = [];
    for (let i = 0; i <= 20; i++) { const a = Math.PI + (Math.PI * i) / 20; crown.push([300 + 112 * Math.cos(a), hc - 80 + 86 * Math.sin(a)]); }
    p.gradFill(crown, "#d6bc80", "#9a8150", light, 0.3);
    p.poly(crown, null, 12);
    p.stroke([[190, hc - 96], [410, hc - 96]], 22, "#6b4526");
    p.poly(ellPts(300, hc - 74, 176, 34, -0.04), null, 12);
    goggles(hc - 104, 0.86);
  } else if (outfit === "general") {
    // peaked cap: tall crown, gold-rimmed band, black visor, emblem; goggles on the band
    const crown: P2[] = [[194, hc - 82], [168, hc - 150], [214, hc - 184], [386, hc - 184], [432, hc - 150], [406, hc - 82]];
    p.gradFill(crown, "#6f7d45", "#3a4421", light, 0.3);
    p.poly(crown, null, 12);
    p.poly([[192, hc - 112], [408, hc - 112], [406, hc - 80], [194, hc - 80]], "#2b331a", 10);
    p.stroke([[192, hc - 114], [408, hc - 114]], 6, "#f2c84b");
    const vis2: P2[] = [[200, hc - 84], [400, hc - 84], [372, hc - 52], [300, hc - 44], [228, hc - 52]];
    p.poly(vis2, "#121418", 10);
    p.stroke([[236, hc - 62], [296, hc - 52]], 5, "#5a6273");
    // emblem: gold laurel oval + red star-ish centre (shape only)
    p.ell(300, hc - 150, 26, 22, "#f2c84b", 7);
    p.ell(300, hc - 150, 11, 11, "#c23a3a", 4);
    goggles(hc - 96, 0.78);
  } else if (outfit === "roman") {
    // goggles pushed up on the forehead, laurel wreath around the crown: two rows of leaves meeting at the front
    goggles(hc - 62, 0.82);
    for (const sgn of [-1, 1]) {
      for (let k = 0; k < 7; k++) {
        const ang = Math.PI * (0.5 + sgn * (0.12 + k * 0.105));
        const x = 300 + Math.cos(ang) * 116, y = hc - 40 - Math.sin(ang) * 62;
        const rot = (ang - Math.PI / 2) * 1.0 + sgn * 0.9;
        p.ell(x, y, 22, 9, k % 2 ? "#5f8f2e" : "#78a83a", 5, 0, 360, rot * 57.3);
        p.ell(x + Math.cos(ang) * 4, y + 12, 20, 8, k % 2 ? "#78a83a" : "#4d7a24", 5, 0, 360, (rot + sgn * 0.6) * 57.3);
      }
    }
    p.dot(300, hc - 108, 9, "#d9a93a");
  } else if (outfit === "pirate") {
    // tricorn: low crown, three upturned brim wings (left, right, front point), gold braid on the edge, goggles on the front
    const crown: P2[] = [];
    for (let i = 0; i <= 20; i++) { const a = Math.PI + (Math.PI * i) / 20; crown.push([300 + 104 * Math.cos(a), hc - 92 + 70 * Math.sin(a)]); }
    p.gradFill(crown, "#2e2420", "#14100e", light, 0.3);
    p.poly(crown, null, 12);
    const brim: P2[] = [[150, hc - 150], [196, hc - 104], [300, hc - 92], [404, hc - 104], [450, hc - 150], [440, hc - 76], [362, hc - 52], [300, hc - 36], [238, hc - 52], [160, hc - 76]];
    p.gradFill(brim, "#3a2c26", "#18120f", light, 0.25);
    p.poly(brim, null, 12);
    p.stroke([[160, hc - 80], [238, hc - 56], [300, hc - 40], [362, hc - 56], [440, hc - 80]], 9, "#d9a93a");
    p.stroke([[152, hc - 146], [198, hc - 108], [300, hc - 96], [402, hc - 108], [448, hc - 146]], 7, "#d9a93a");
    // a small skull-and-bones shape on the crown is letters-free: just a white cockade disc
    p.ell(388, hc - 116, 15, 15, "#efe6d2", 5);
    goggles(hc - 70, 0.8);
  } else if (outfit === "galih") {
    // black hair cap + white headband with a white oval and small triangle in the centre (Galih's markers)
    const hair: P2[] = [];
    for (let i = 0; i <= 24; i++) { const a = Math.PI + (Math.PI * i) / 24; hair.push([300 + 122 * Math.cos(a), hc - 18 + 112 * Math.sin(a)]); }
    hair.push([420, hc - 26], [300, hc - 44], [180, hc - 26]);
    p.gradFill(hair, "#2b2320", "#120e0c", light, 0.2);
    p.inkRing(hair, ow * 0.92, thick);
    const band: P2[] = [[186, hc - 58], [414, hc - 58], [418, hc - 14], [182, hc - 14]];
    p.gradFill(band, "#ffffff", "#d8d2c2", light, 0.2);
    p.poly(band, null, 10);
    p.ell(300, hc - 36, 30, 17, "#ffffff", 7);
    p.poly([[300, hc - 47], [312, hc - 27], [288, hc - 27]], "#2b2320", 4);
  } else {
    // V2 aviator cap + goggles on the forehead
    const capPts: P2[] = [];
    for (let i = 0; i <= 24; i++) { const a = Math.PI + (Math.PI * i) / 24; capPts.push([300 + 124 * Math.cos(a), hc - 14 + 114 * Math.sin(a)]); }
    capPts.push([424, hc - 6], [412, hc + 26], [394, hc + 8], [388, hc - 38], [212, hc - 38], [206, hc + 8], [188, hc + 26], [176, hc - 6]);
    p.gradFill(capPts, "#8c5835", "#54321c", light, 0.2);
    p.inkRing(capPts, ow * 0.92, thick);
    p.stroke([[184, hc - 54], [416, hc - 54]], 20, "#3b2314");
    goggles(hc - 58, 1);
  }

  // ---------------- face ----------------
  const ex = 300 + lk * 24, ey = hc + (outfit === "general" ? 10 : 16), eyeGap = 32;
  if (blink > 0.6) {
    p.stroke([[ex - eyeGap - 14, ey], [ex - eyeGap + 14, ey]], 9, INK);
    p.stroke([[ex + eyeGap - 14, ey], [ex + eyeGap + 14, ey]], 9, INK);
  } else if (blink > 0.25) {
    p.ell(ex - eyeGap, ey + 3, 11, 6, INK, 0);
    p.ell(ex + eyeGap, ey + 3, 11, 6, INK, 0);
  } else if (expr === "wow") {
    p.ell(ex - eyeGap, ey, 19, 22, "#ffffff", 8);
    p.ell(ex + eyeGap, ey, 19, 22, "#ffffff", 8);
    p.dot(ex - eyeGap + lk * 6, ey, 7, INK);
    p.dot(ex + eyeGap + lk * 6, ey, 7, INK);
  } else {
    p.dot(ex - eyeGap, ey, 11, INK);
    p.dot(ex + eyeGap, ey, 11, INK);
    p.dot(ex - eyeGap + 4 + lk * 2, ey - 4, 3.5, "#ffffff");
    p.dot(ex + eyeGap + 4 + lk * 2, ey - 4, 3.5, "#ffffff");
    if (expr === "smug" || expr === "focus") {
      p.stroke([[ex - eyeGap - 16, ey - 10], [ex - eyeGap + 16, ey - 6]], 9, INK);
      p.stroke([[ex + eyeGap - 16, ey - 6], [ex + eyeGap + 16, ey - 10]], 9, INK);
    }
  }
  // brows
  const browLift = speaking ? -6 * (vis === "A" || vis === "O" ? 1 : 0.4) : 0;
  const by = (expr === "wow" ? ey - 34 : ey - 24) + browLift;
  const st = expr === "stern" || expr === "focus";
  p.stroke([[ex - eyeGap - 15, by + (st ? -2 : 4)], [ex - eyeGap + 14, by + (st ? 7 : -3)]], 8, INK);
  p.stroke([[ex + eyeGap - 14, by + (st ? 7 : -3)], [ex + eyeGap + 15, by + (st ? -2 : 4)]], 8, INK);
  if (outfit === "general") {
    // general's moustache
    p.poly([[ex - 40, hc + 44], [ex - 4, hc + 36], [ex - 2, hc + 50], [ex - 34, hc + 58]], "#4a3020", 6);
    p.poly([[ex + 40, hc + 44], [ex + 4, hc + 36], [ex + 2, hc + 50], [ex + 34, hc + 58]], "#4a3020", 6);
  }
  const my = hc + (outfit === "general" ? 66 : 58);
  if (speaking) {
    if (vis === "A") {
      const mp: P2[] = [[ex - 30, my - 8], [ex + 30, my - 8], [ex + 22, my + 26], [ex - 22, my + 26]];
      p.poly(mp, "#5a1e28", 8); p.ell(ex, my + 17, 13, 7, "#e86e78", 0); p.stroke([[ex - 23, my - 1], [ex + 23, my - 1]], 8, "#ffffff"); p.poly(mp, null, 8);
    } else if (vis === "O") {
      p.ell(ex, my + 6, 18, 21, "#5a1e28", 9); p.ell(ex, my + 14, 10, 6, "#e86e78", 0);
    } else if (vis === "E") {
      const mp: P2[] = [[ex - 30, my - 4], [ex + 30, my - 4], [ex + 23, my + 14], [ex - 23, my + 14]];
      p.poly(mp, "#5a1e28", 8); p.stroke([[ex - 22, my + 2], [ex + 22, my + 2]], 8, "#ffffff"); p.poly(mp, null, 8);
    } else if (vis === "S") {
      p.poly([[ex - 28, my - 5], [ex + 28, my - 5], [ex + 24, my + 12], [ex - 24, my + 12]], "#ffffff", 8);
    } else {
      p.stroke(curve([ex - 24, my + 4], [ex, my + 9], [ex + 24, my + 4]), 10, INK);
    }
  } else if (expr === "grin") {
    const mp: P2[] = [[ex - 32, my - 4], [ex + 32, my - 4], [ex + 22, my + 22], [ex - 22, my + 22]];
    p.poly(mp, "#5a1e28", 8); p.stroke([[ex - 24, my + 2], [ex + 24, my + 2]], 8, "#ffffff");
  } else if (expr === "smug" || expr === "focus") {
    p.stroke(curve([ex - 24, my + 4], [ex + 4, my + 12], [ex + 28, my - 8]), 9, INK);
  } else if (expr === "wow") {
    p.ell(ex, my + 8, 16, 20, "#5a1e28", 9);
  } else if (expr === "stern") {
    p.stroke([[ex - 22, my + 6], [ex + 22, my + 4]], 9, INK);
  } else {
    p.stroke(curve([ex - 24, my + 2], [ex, my + 14], [ex + 24, my + 2]), 9, INK);
  }

  p.rot = null;

  // umbrella canopy over everything (noir)
  if (outfit === "noir" && umbrellaCanopy) {
    const { cx, cy, tilt, px, py } = umbrellaCanopy;
    p.rot = [tilt, px, py];
    const R = 226, top = cy - 30;
    const can: P2[] = [];
    for (let i = 0; i <= 32; i++) { const a = Math.PI + (Math.PI * i) / 32; can.push([cx + R * Math.cos(a), top + 30 + 118 * Math.sin(a) * 0.9]); }
    // scalloped lower edge between the rib tips
    const ribs = 8;
    for (let k = ribs; k >= 0; k--) {
      const x0 = cx - R + (2 * R * k) / ribs;
      can.push([x0, top + 30]);
      if (k > 0) can.push([x0 - R / ribs, top + 48]);
    }
    p.gradFill(can, "#2a3142", "#0b0e16", -Math.PI / 2, 0.15);
    for (let k = 1; k < ribs; k++) {
      const x0 = cx - R + (2 * R * k) / ribs;
      p.stroke(curve([cx, top - 78], [lerp(cx, x0, 0.6), top - 50], [x0, top + 30]), 4, "#3d4760");
    }
    // neon catch-lights on the wet canopy: cyan left edge, magenta right edge
    p.stroke(curve([cx - R + 14, top + 26], [cx - R * 0.62, top - 54], [cx - 40, top - 82]), 8, "rgba(70,220,255,0.85)");
    p.stroke(curve([cx + 50, top - 80], [cx + R * 0.6, top - 52], [cx + R - 16, top + 22]), 8, "rgba(255,70,190,0.8)");
    p.poly(can, null, 12);
    p.dot(cx, top - 84, 9, "#c9ccd6");
    p.rot = null;
    umbrellaCanopy = null;
  }
}

let umbrellaCanopy: { cx: number; cy: number; tilt: number; px: number; py: number } | null = null;

function ellPts(cx: number, cy: number, rx: number, ry: number, rot = 0, n = 48): P2[] {
  const pts: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2, x = rx * Math.cos(a), y = ry * Math.sin(a);
    pts.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]);
  }
  return pts;
}

/** deterministic "speech" mouth shapes for a talking card (no audio): syllables ~5/s with short pauses */
export function speechViseme(t: number, seed = 1): Viseme {
  const word = Math.floor(t * 1.6 + seed);
  const inPause = ((word * 7919 + seed * 31) % 5) === 0 && (t * 1.6 + seed) % 1 > 0.55;
  if (inPause) return "_";
  const syl = Math.floor(t * 5.2 + seed * 0.37);
  const order: Viseme[] = ["A", "E", "M", "O", "A", "S", "E", "A", "O", "M", "E", "A"];
  return order[(syl * 5 + seed) % order.length];
}
