// World 3: rainy neon night city (light Blade Runner mood in the V2 cartoon look). The hero in a trench coat walks
// toward us under a black umbrella down a narrow wet street; the camera tracks back in front of him. Neon signs are
// shapes and icons only (no letters), the wet asphalt reflects them (planar reflection + puddles + rain rings), rain
// streaks and splashes, steam from a manhole, parked cars, a car driving away with its tail lights, a fire barrel.
// Layout: street along Z (x -4.5 .. 4.5), sidewalks to x = +-7.5, facades on both sides facing the street.
import * as THREE from "three";
import {
  World, WAssets, place, placeSub, buildFacade, HeroRig, makeSky, makeBeam, Particles, makeFogCard, makeHalo, RIM, blinkAt,
  WetGround, glyphTex, smoother, smooth, lerp, hash,
} from "../kit/worldsKit";
import { drawWorldHero } from "../kit/heroWorlds";
import { CHAR } from "../kit/shade";
import { NOINK } from "../kit/ink";

export const NEON_MODELS = [
  "apt", "factory", "fireEscape", "aircon", "wallLamp", "securityLight", "cagedLight", "trashbag", "trash", "cardboard", "barrelStove",
  "hydrant", "manhole", "utilbox", "utilbox2", "carSedan", "carSuv", "carSedanB", "carSport", "taxi", "shutterDoor", "rat", "ductRound", "pipes",
];
export const NEON_TEX = ["asphaltDiff", "asphaltNor", "cobbleDiff", "cobbleNor", "concDiff", "concNor"];

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const MAGENTA = "#ff2fd0", CYAN = "#21e4ff", AMBER = "#ffb02e", LIME = "#7dff4a", RED = "#ff3b4f", VIOLET = "#9a5cff";

// ---------------- neon painting (canvas): glowing tubes, icons and shapes, never letters ----------------
type G = CanvasRenderingContext2D;
const tube = (g: G, col: string, w: number, path: () => void, glow = 26) => {
  g.save(); g.lineCap = "round"; g.lineJoin = "round";
  g.shadowColor = col; g.shadowBlur = glow; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); path(); g.stroke();
  g.shadowBlur = glow * 0.5; g.stroke();
  g.shadowBlur = 0; g.strokeStyle = "rgba(255,255,255,0.85)"; g.lineWidth = w * 0.36; g.beginPath(); path(); g.stroke();
  g.restore();
};
const rrect = (g: G, x: number, y: number, w: number, h: number, r: number) => {
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
};
const ICONS: Record<string, (g: G, cx: number, cy: number, s: number, col: string) => void> = {
  cup: (g, cx, cy, s, c) => {
    tube(g, c, s * 0.07, () => { g.moveTo(cx - s * 0.3, cy - s * 0.12); g.lineTo(cx - s * 0.24, cy + s * 0.3); g.lineTo(cx + s * 0.2, cy + s * 0.3); g.lineTo(cx + s * 0.26, cy - s * 0.12); g.closePath(); });
    tube(g, c, s * 0.06, () => { g.arc(cx + s * 0.32, cy + s * 0.05, s * 0.11, -1.4, 1.4); });
    tube(g, "#ffffff", s * 0.04, () => { for (const dx of [-0.12, 0.04]) { g.moveTo(cx + dx * s, cy - s * 0.22); g.bezierCurveTo(cx + (dx + 0.08) * s, cy - s * 0.32, cx + (dx - 0.06) * s, cy - s * 0.4, cx + (dx + 0.03) * s, cy - s * 0.48); } });
  },
  bowl: (g, cx, cy, s, c) => {
    tube(g, c, s * 0.07, () => { g.moveTo(cx - s * 0.38, cy); g.lineTo(cx + s * 0.38, cy); g.arc(cx, cy, s * 0.38, 0, Math.PI); });
    tube(g, AMBER, s * 0.045, () => { g.moveTo(cx - s * 0.05, cy - s * 0.05); g.lineTo(cx + s * 0.3, cy - s * 0.45); g.moveTo(cx + s * 0.06, cy - s * 0.02); g.lineTo(cx + s * 0.42, cy - s * 0.38); });
    tube(g, "#ffffff", s * 0.035, () => { for (const dx of [-0.2, -0.05]) { g.moveTo(cx + dx * s, cy - s * 0.1); g.bezierCurveTo(cx + (dx + 0.07) * s, cy - s * 0.2, cx + (dx - 0.07) * s, cy - s * 0.28, cx + dx * s, cy - s * 0.38); } });
  },
  cat: (g, cx, cy, s, c) => {
    tube(g, c, s * 0.065, () => { g.moveTo(cx - s * 0.32, cy + s * 0.25); g.lineTo(cx - s * 0.34, cy - s * 0.2); g.lineTo(cx - s * 0.18, cy - s * 0.06); g.lineTo(cx + s * 0.18, cy - s * 0.06); g.lineTo(cx + s * 0.34, cy - s * 0.2); g.lineTo(cx + s * 0.32, cy + s * 0.25); g.quadraticCurveTo(cx, cy + s * 0.45, cx - s * 0.32, cy + s * 0.25); });
    tube(g, LIME, s * 0.05, () => { g.moveTo(cx - s * 0.16, cy + s * 0.1); g.lineTo(cx - s * 0.06, cy + s * 0.1); g.moveTo(cx + s * 0.06, cy + s * 0.1); g.lineTo(cx + s * 0.16, cy + s * 0.1); });
  },
  heart: (g, cx, cy, s, c) => tube(g, c, s * 0.075, () => { g.moveTo(cx, cy + s * 0.32); g.bezierCurveTo(cx - s * 0.55, cy - s * 0.05, cx - s * 0.25, cy - s * 0.5, cx, cy - s * 0.18); g.bezierCurveTo(cx + s * 0.25, cy - s * 0.5, cx + s * 0.55, cy - s * 0.05, cx, cy + s * 0.32); }),
  star: (g, cx, cy, s, c) => tube(g, c, s * 0.06, () => { for (let i = 0; i <= 10; i++) { const r = i % 2 ? s * 0.17 : s * 0.4, an = -Math.PI / 2 + (i * Math.PI) / 5; const x = cx + Math.cos(an) * r, y = cy + Math.sin(an) * r; if (i) g.lineTo(x, y); else g.moveTo(x, y); } }),
  moon: (g, cx, cy, s, c) => tube(g, c, s * 0.07, () => { g.arc(cx, cy, s * 0.34, 0.6, Math.PI * 2 - 0.6); g.arc(cx + s * 0.16, cy, s * 0.26, Math.PI * 2 - 0.9, 0.9, true); }),
  bolt: (g, cx, cy, s, c) => tube(g, c, s * 0.065, () => { g.moveTo(cx + s * 0.1, cy - s * 0.42); g.lineTo(cx - s * 0.18, cy + s * 0.04); g.lineTo(cx + s * 0.04, cy + s * 0.04); g.lineTo(cx - s * 0.1, cy + s * 0.42); g.lineTo(cx + s * 0.2, cy - s * 0.08); g.lineTo(cx - s * 0.02, cy - s * 0.08); g.closePath(); }),
  note: (g, cx, cy, s, c) => {
    tube(g, c, s * 0.06, () => { g.moveTo(cx - s * 0.1, cy + s * 0.25); g.lineTo(cx - s * 0.1, cy - s * 0.32); g.lineTo(cx + s * 0.25, cy - s * 0.4); g.lineTo(cx + s * 0.25, cy + s * 0.17); });
    tube(g, c, s * 0.06, () => { g.ellipse(cx - s * 0.18, cy + s * 0.27, s * 0.1, s * 0.07, -0.4, 0, 6.3); g.moveTo(cx + s * 0.27, cy + s * 0.19); g.ellipse(cx + s * 0.17, cy + s * 0.19, s * 0.1, s * 0.07, -0.4, 0, 6.3); });
  },
  eye: (g, cx, cy, s, c) => {
    tube(g, c, s * 0.06, () => { g.moveTo(cx - s * 0.42, cy); g.quadraticCurveTo(cx, cy - s * 0.38, cx + s * 0.42, cy); g.quadraticCurveTo(cx, cy + s * 0.38, cx - s * 0.42, cy); });
    tube(g, "#ffffff", s * 0.06, () => { g.arc(cx, cy, s * 0.1, 0, 6.3); });
  },
  diamond: (g, cx, cy, s, c) => tube(g, c, s * 0.07, () => { g.moveTo(cx, cy - s * 0.4); g.lineTo(cx + s * 0.3, cy); g.lineTo(cx, cy + s * 0.4); g.lineTo(cx - s * 0.3, cy); g.closePath(); }),
  waves: (g, cx, cy, s, c) => tube(g, c, s * 0.055, () => { for (const dy of [-0.18, 0, 0.18]) { g.moveTo(cx - s * 0.4, cy + dy * s); for (let i = 1; i <= 8; i++) g.lineTo(cx - s * 0.4 + i * s * 0.1, cy + dy * s + (i % 2 ? -1 : 1) * s * 0.06); } }),
};
/** vertical blade sign: rounded neon frame + a stack of icons */
const bladeTex = (key: string, frame: string, icons: [string, string][]) => glyphTex(key, 256, 1024, (g) => {
  tube(g, frame, 12, () => rrect(g, 22, 22, 212, 980, 34), 30);
  icons.forEach(([ic, col], i) => ICONS[ic](g, 128, 120 + i * ((1024 - 240) / Math.max(1, icons.length - 1)), 190, col));
});
/** wide shop sign: frame + icons + colour bars */
const shopTex = (key: string, frame: string, icons: [string, string][], bars: string[]) => glyphTex(key, 1024, 320, (g) => {
  tube(g, frame, 12, () => rrect(g, 20, 20, 984, 280, 40), 28);
  icons.forEach(([ic, col], i) => ICONS[ic](g, 150 + i * 240, 160, 220, col));
  bars.forEach((c, i) => tube(g, c, 10, () => { g.moveTo(150 + icons.length * 240 - 60, 100 + i * 50); g.lineTo(940, 100 + i * 50); }, 18));
});

export function makeNeon(a: WAssets): World {
  const root = new THREE.Group();
  const fog = new THREE.Fog("#1d1734", 9, 78);
  root.add(makeSky({ bot: "#3a2552", mid: "#171230", top: "#06070f" }));

  // ---------- base light: cool moon + dim city ambience ----------
  const hemi = new THREE.HemisphereLight("#4a5aa8", "#1c1424", 0.75);
  const moon = new THREE.DirectionalLight("#8aa0ff", 0.7);
  moon.position.set(-12, 30, -18); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 90 });
  moon.shadow.bias = -0.0005;
  root.add(hemi, moon, moon.target);
  const lights: THREE.PointLight[] = [];
  const plight = (col: string, i: number, d: number, x: number, y: number, z: number) => {
    const l = new THREE.PointLight(col, i, d, 1.6); l.position.set(x, y, z); root.add(l); lights.push(l); return l;
  };

  // ---------- ground: wet asphalt street with reflections, wet sidewalks, curbs ----------
  a.tex.asphaltDiff.repeat.set(3, 30); a.tex.asphaltNor.repeat.set(3, 30);
  const wet = new WetGround([9, 90], a.tex.asphaltDiff, a.tex.asphaltNor, 1024);
  wet.mesh.position.set(0, 0, -30); wet.uni.uPuddle.value = 0.5; wet.uni.uPuddleScale.value = 0.28; wet.uni.uDark.value = 0.42;
  root.add(wet.mesh);
  a.tex.cobbleDiff.repeat.set(2, 30); a.tex.cobbleNor.repeat.set(2, 30);
  const swMat = new THREE.MeshStandardMaterial({ map: a.tex.cobbleDiff, normalMap: a.tex.cobbleNor, color: "#6c6a78", roughness: 0.22, metalness: 0.15 });
  const curbMat = new THREE.MeshStandardMaterial({ map: a.tex.concDiff, color: "#8a8898", roughness: 0.35 });
  for (const sx of [-1, 1]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.15, 90), swMat); sw.position.set(sx * 6.0, 0.075, -30); sw.receiveShadow = true; root.add(sw);
    const cb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.17, 90), curbMat); cb.position.set(sx * 4.56, 0.085, -30); cb.receiveShadow = true; root.add(cb);
  }

  // ---------- facades: several buildings per side, varied height and colour, lit windows ----------
  const gl = (col: string, k: number) => new THREE.MeshStandardMaterial({ color: "#05060a", emissive: col, emissiveIntensity: k, roughness: 0.2 });
  const winMats = [gl("#ffb46a", 1.5), gl("#ffcf8a", 1.2), gl("#9fd2ff", 1.1), gl("#6f86ff", 0.9), gl("#ff7fc0", 1.0), gl("#ffe0b0", 0.8)];
  const darkGlass = new THREE.MeshStandardMaterial({ color: "#0c0f18", roughness: 0.08, metalness: 0.7 });
  const shopMats = [gl(CYAN, 2.4), gl(MAGENTA, 2.2), gl("#ffc070", 2.6), gl(VIOLET, 2.2), gl("#ffe9c0", 2.4)];
  const pick = (seed: number, c: number, f: number) => {
    const h = hash(c * 13 + f * 7 + seed, 31);
    if (f === 0) return shopMats[Math.floor(hash(c + seed, 33) * shopMats.length)];
    return h < 0.42 ? winMats[Math.floor(hash(c * 3 + f + seed, 37) * winMats.length)] : darkGlass;
  };
  type Bld = { kit: "apt" | "factory"; cols: number; floors: number; tint: string };
  const APT_UP = ["wall_window_centered_large_01", "wall_window_centered_double_01", "wall_window_offset_small_01", "wall_window_centered_small_01", "wall_window_centered_large_02", "wall_window_centered_double_02"];
  const APT_GF = ["wall_door_window_small_01", "wall_window_centered_large_03", "wall_door_window_small_05", "wall_window_centered_double_03", "wall_door_centered_large_01", "wall_door_window_small_09"];
  const FAC_UP = ["wall_window_tall_large_01", "wall_window_centered_large_01", "wall_window_centered_medium_02", "wall_window_tall_large_03", "wall_window_centered_double_01", "wall_window_offset_small_02"];
  const FAC_GF = ["wall_door_window_small_01", "wall_window_centered_large_03", "wall_door_window_small_03", "wall_window_centered_double_02", "wall_door_window_small_05", "wall_window_centered_large_04"];
  const side = (sx: number, blds: Bld[], seed: number) => {
    let off = 0;
    blds.forEach((b, bi) => {
      const kit = a.models[b.kit];
      if (!kit) return;
      const up = b.kit === "apt" ? APT_UP : FAC_UP, gf = b.kit === "apt" ? APT_GF : FAC_GF;
      const floors: string[][] = [];
      for (let f = 0; f < b.floors; f++) floors.push(Array.from({ length: b.cols }, (_, c) => (f === 0 ? gf : up)[Math.floor(hash(c * 5 + f * 11 + bi * 3 + seed, 41) * 6)]));
      const fac = buildFacade(kit, {
        floors,
        inserts: (n) => n.replace("wall_", ""),
        trims: b.kit === "apt"
          ? { base: "base_standard_01", dado: "dado_standard_standard_01", cornice: "cornice_standard_standard_01", crown: "crown_standard_standard_01" }
          : { base: "base_standard_standard_01", dado: "dado_standard_standard_01", cornice: "cornice01_standard_standard_01", crown: "crown_standard_standard_01" },
        glass: (c, f) => pick(seed + bi * 17, c, f), tint: b.tint, corniceY: 0, crownY: 0.2,
      });
      const L = b.cols * 3;
      // facade local +x runs along the street; local +z faces the street
      if (sx < 0) { fac.position.set(-7.5, 0, 14 - off); fac.rotation.y = Math.PI / 2; }
      else { fac.position.set(7.5, 0, 14 - off - L); fac.rotation.y = -Math.PI / 2; }
      root.add(fac);
      // mass behind each building
      const mass = new THREE.Mesh(new THREE.BoxGeometry(6, b.floors * 3 + 0.4, L), new THREE.MeshStandardMaterial({ color: "#1a1822", roughness: 0.9 }));
      mass.position.set(sx * 10.6, (b.floors * 3 + 0.4) / 2, 14 - off - L / 2); root.add(mass);
      off += L;
    });
  };
  side(-1, [
    { kit: "apt", cols: 4, floors: 5, tint: "#b8a6c8" }, { kit: "factory", cols: 4, floors: 4, tint: "#a08890" }, { kit: "apt", cols: 5, floors: 6, tint: "#8ea2c0" },
    { kit: "apt", cols: 4, floors: 4, tint: "#c0a090" }, { kit: "factory", cols: 6, floors: 5, tint: "#9890a8" }, { kit: "apt", cols: 5, floors: 7, tint: "#a0b0c8" },
  ], 3);
  side(1, [
    { kit: "factory", cols: 5, floors: 4, tint: "#a89098" }, { kit: "apt", cols: 4, floors: 6, tint: "#a8b4d0" }, { kit: "apt", cols: 5, floors: 5, tint: "#c8a8b8" },
    { kit: "factory", cols: 4, floors: 6, tint: "#9a90a0" }, { kit: "apt", cols: 6, floors: 5, tint: "#b0a0c0" }, { kit: "apt", cols: 4, floors: 7, tint: "#98a8c0" },
  ], 9);

  // ---------- neon signs (shapes and icons only) ----------
  const signMat = (tex: THREE.Texture, col: number) => {
    const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: true });
    m.color.setScalar(col); return m;
  };
  const backMat = new THREE.MeshStandardMaterial({ color: "#14121c", roughness: 0.5, metalness: 0.4 });
  type Sign = { mats: THREE.MeshBasicMaterial[]; base: number; light?: THREE.PointLight; li: number; flick: number; halo?: THREE.Mesh };
  const signs: Sign[] = [];
  const blade = (sx: number, z: number, y: number, h: number, frame: string, icons: [string, string][], flick = 0) => {
    const tex = bladeTex(`bl_${z}_${frame}`, frame, icons);
    const g = new THREE.Group(); g.position.set(sx * 6.9, y, z);
    const w = h / 4;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.16, h * 1.02, w * 1.04), backMat); back.castShadow = true; g.add(back);
    const mats: THREE.MeshBasicMaterial[] = [];
    for (const s of [-1, 1]) {
      const m = signMat(tex, 2.0); mats.push(m);
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.rotation.y = s * Math.PI / 2; p.position.x = s * 0.085; p.layers.set(NOINK); p.renderOrder = 6; g.add(p);
    }
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.06, 0.06), backMat); arm.position.set(-sx * 0.3, h * 0.45, 0); g.add(arm);
    root.add(g);
    const l = plight(frame, 7, 9, sx * 5.9, y, z);
    const halo = makeHalo(frame, h * 1.3, 0.35); halo.position.set(sx * 6.9, y, z); root.add(halo);
    signs.push({ mats, base: 2.0, light: l, li: 7, flick, halo });
  };
  const wall = (sx: number, z: number, y: number, w: number, frame: string, icons: [string, string][], bars: string[], flick = 0) => {
    const tex = shopTex(`sh_${z}_${frame}`, frame, icons, bars);
    const h = w * 0.3125;
    const g = new THREE.Group(); g.position.set(sx * 7.42, y, z); g.rotation.y = -sx * Math.PI / 2;
    const back = new THREE.Mesh(new THREE.BoxGeometry(w * 1.02, h * 1.06, 0.1), backMat); back.position.z = -0.02; g.add(back);
    const m = signMat(tex, 2.1);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.z = 0.04; p.layers.set(NOINK); p.renderOrder = 6; g.add(p);
    root.add(g);
    const l = plight(frame, 6, 8, sx * 6.2, y - 0.4, z);
    signs.push({ mats: [m], base: 2.1, light: l, li: 6, flick });
  };
  blade(-1, -3.5, 5.6, 3.6, MAGENTA, [["star", CYAN], ["eye", MAGENTA], ["diamond", AMBER], ["heart", MAGENTA]]);
  blade(1, -8.5, 6.4, 4.2, CYAN, [["moon", AMBER], ["waves", CYAN], ["bolt", LIME], ["diamond", MAGENTA]], 1);
  blade(-1, -15, 7.2, 4.4, AMBER, [["note", MAGENTA], ["star", AMBER], ["cat", CYAN], ["waves", AMBER]]);
  blade(1, -21, 6.0, 3.8, VIOLET, [["heart", RED], ["eye", CYAN], ["star", VIOLET]]);
  blade(-1, -29, 6.8, 4.0, CYAN, [["bolt", AMBER], ["diamond", CYAN], ["moon", MAGENTA]]);
  blade(1, -36, 7.5, 4.6, MAGENTA, [["cup", CYAN], ["star", MAGENTA], ["waves", AMBER], ["eye", LIME]]);
  wall(-1, 1.5, 3.55, 3.4, CYAN, [["bowl", CYAN]], [MAGENTA, AMBER]);
  wall(1, -2.0, 3.55, 3.2, AMBER, [["cup", AMBER]], [CYAN]);
  wall(1, -12.5, 3.55, 3.4, MAGENTA, [["cat", MAGENTA], ["heart", RED]], [], 2);
  wall(-1, -10.5, 3.55, 3.0, LIME, [["note", LIME]], [VIOLET, CYAN]);
  wall(-1, -22, 3.55, 3.4, RED, [["bowl", AMBER], ["star", RED]], []);
  wall(1, -27, 3.55, 3.2, CYAN, [["moon", CYAN]], [MAGENTA, LIME]);
  // long neon tubes under the first floor (colour bands)
  for (const [sx, z0, z1, col] of [[-1, 4, -6, MAGENTA], [1, 3, -9, CYAN], [-1, -12, -20, AMBER], [1, -15, -24, VIOLET]] as const) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, Math.abs(z1 - z0), 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(3), fog: false }));
    m.rotation.x = Math.PI / 2; m.position.set(sx * 7.36, 2.95, (z0 + z1) / 2); m.layers.set(NOINK); root.add(m);
  }

  // ---------- wall lamps with light cones in the rain ----------
  const beams: THREE.Mesh[] = [];
  for (const [sx, z] of [[1, 2.5], [-1, -6.5], [1, -17.5]] as const) {
    const g = place(a, "wallLamp", 0.45); g.position.set(sx * 7.3, 3.0, z); g.rotation.y = -sx * Math.PI / 2; root.add(g);
    const head = V(sx * 7.05, 2.95, z);
    const b = makeBeam(head, V(sx * 6.2, 0, z), 0.12, 1.6, "#ffd9a0", 0.22, { soft: 1.4, floor: 0.2, noise: 0.8, endFade: 0.4 });
    beams.push(b); root.add(b);
    plight("#ffc888", 5, 7, sx * 6.6, 2.6, z);
    const h = makeHalo("#ffd9a0", 0.9, 0.7); h.position.copy(head).add(V(-sx * 0.1, -0.12, 0)); root.add(h);
  }

  // ---------- overhead cables with paper lanterns ----------
  const cableMat = new THREE.MeshStandardMaterial({ color: "#0c0c12", roughness: 0.7 });
  const lanternMats = [RED, AMBER, MAGENTA].map((c) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.8), fog: true }));
  for (const [z, y, sag, lanterns] of [[-1, 7.5, 1.1, 0], [-6, 8.2, 1.4, 7], [-11, 7.0, 0.9, 0], [-18, 8.6, 1.3, 6], [-26, 7.8, 1.0, 0], [-34, 9.0, 1.4, 0]] as const) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push(V(lerp(-7.3, 7.3, u), y - sag * 4 * u * (1 - u), z + 0.4 * Math.sin(u * 3))); }
    const c = new THREE.CatmullRomCurve3(pts);
    root.add(new THREE.Mesh(new THREE.TubeGeometry(c, 40, 0.022, 5), cableMat));
    for (let i = 0; i < lanterns; i++) {
      const p = c.getPointAt((i + 0.5) / lanterns);
      const ln = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), lanternMats[i % 3]); ln.scale.y = 1.25; ln.position.copy(p).add(V(0, -0.32, 0)); root.add(ln);
      const hl = makeHalo(i % 3 === 0 ? RED : i % 3 === 1 ? AMBER : MAGENTA, 1.1, 0.45); hl.position.copy(ln.position); root.add(hl);
    }
  }

  // ---------- fire escapes, AC units, ducts ----------
  for (const [sx, z] of [[-1, -7.5], [1, -14.5], [-1, -24]] as const) {
    for (let f = 1; f <= 4; f++) {
      const g = placeSub(a, "fireEscape", ["modular_fire_escape_platform_middle", "modular_fire_escape_railing_middle"], 0);
      g.position.set(sx * 7.0, f * 3, z); g.rotation.y = -sx * Math.PI / 2; root.add(g);
    }
  }
  for (let i = 0; i < 12; i++) {
    const sx = i % 2 ? 1 : -1, z = 6 - i * 3.6 - hash(i, 51) * 1.5, f = 1 + Math.floor(hash(i, 52) * 4);
    const g = placeSub(a, "aircon", hash(i, 53) > 0.5 ? "exterior_aircon_unit_rusted" : "exterior_aircon_unit", 0.62);
    g.position.set(sx * 7.18, f * 3 + 0.4, z); g.rotation.y = -sx * Math.PI / 2; root.add(g);
  }

  // ---------- street furniture ----------
  const put = (g: THREE.Object3D, x: number, z: number, ry = 0, y = 0.15) => { g.position.set(x, y, z); g.rotation.y = ry; root.add(g); return g; };
  put(placeSub(a, "trash", "metal_trash_can", 0.95), -6.6, 0.6, 0.4);
  put(placeSub(a, "trash", "metal_trash_can_rust", 0.95), -6.8, -0.5, 1.4);
  for (let i = 0; i < 5; i++) put(place(a, "trashbag", 0.5 + hash(i, 61) * 0.2), -6.4 - hash(i, 62) * 0.6, 1.6 + i * 0.45, hash(i, 63) * 6);
  put(place(a, "cardboard", 0.38), -5.9, 2.9, 0.5); put(place(a, "cardboard", 0.38), -6.1, 3.4, 1.5);
  put(place(a, "barrelStove", 0.85), -6.0, -11.5, 0);
  const fire = plight("#ff7a2a", 9, 6, -6.0, 1.2, -11.5);
  const fireHalo = makeHalo("#ff8a3a", 1.6, 1.1); fireHalo.position.set(-6.0, 1.05, -11.5); root.add(fireHalo);
  put(placeSub(a, "hydrant", "fire_hydrant_aged", 0.8), 5.1, 0.2, 0.4);
  put(placeSub(a, "utilbox", "utility_box_01", 1.15), 7.0, -4.8, -Math.PI / 2);
  put(place(a, "utilbox2", 1.15), -7.0, -16.5, Math.PI / 2);
  put(place(a, "rat", 0.12), -5.4, 2.2, 2.2);
  put(placeSub(a, "shutterDoor", "rollershutter_door", 2.4), 7.38, -30, -Math.PI / 2);
  const manhole = put(placeSub(a, "manhole", ["water_manhole_cover_frame", "water_manhole_cover"], 0.06), 1.6, -5.2, 0.3, 0.0);
  void manhole;

  // ---------- cars: parked along the right curb, one driving away ----------
  const carDress = (g: THREE.Object3D, tail: number, head: number) => g.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    for (const mm of (Array.isArray(m.material) ? m.material : [m.material]) as THREE.MeshStandardMaterial[]) {
      if (mm.name === "TailLights") { mm.emissive.set("#ff2030"); mm.emissiveIntensity = tail; }
      if (mm.name === "Headlights") { mm.emissive.set("#fff4d8"); mm.emissiveIntensity = head; }
      if (mm.name === "Windows") { mm.color.set("#0b0e16"); mm.roughness = 0.05; mm.metalness = 0.8; }
      else if (mm.name !== "TailLights" && mm.name !== "Headlights") { mm.roughness = Math.min(mm.roughness, 0.3); mm.metalness = 0.35; }
    }
  });
  const parked: [string, number, number, string][] = [["carSedan", 3.3, -3.5, "#6a7090"], ["carSuv", 3.4, -10.5, "#403a50"], ["taxi", 3.2, -17, "#ffffff"], ["carSedanB", 3.3, -23, "#7a4058"], ["carSport", -3.3, -27, "#506878"]];
  for (const [k, x, z, tint] of parked) {
    const g = place(a, k, 0, { tint, boost: 1.0, keepPbr: true }); carDress(g, 0.6, 0);
    g.position.set(x, 0, z); g.rotation.y = x < 0 ? 0 : Math.PI; root.add(g);
  }
  const mover = place(a, "carSuv", 0, { tint: "#2a2f40", boost: 1.0, keepPbr: true }); carDress(mover, 3.0, 2.0);
  root.add(mover);
  const tailL = makeHalo("#ff2a3a", 1.2, 1.0), tailR = makeHalo("#ff2a3a", 1.2, 1.0);
  root.add(tailL, tailR);
  const tailLight = plight("#ff2a3a", 5, 7, 0, 0.8, 0);
  const crosser = place(a, "carSedan", 0, { tint: "#d0d0e0", boost: 1.0, keepPbr: true }); carDress(crosser, 1.0, 3.0);
  root.add(crosser);
  const headBeam = makeBeam(V(0, 0.6, 0), V(8, 0.2, 0), 0.18, 1.8, "#fff2d8", 0.28, { soft: 1.3, floor: 0.1, noise: 0.5, endFade: 0.6 });
  root.add(headBeam);

  // ---------- rain, splashes, steam, haze ----------
  const rainNear = new Particles({ count: 2600, box: [V(-4.5, 0, -3), V(4.5, 6.5, 10)], vel: [0.7, -13, 0.25], jit: [0.15, 1.2, 0.1], size: 0.004, sizeJit: 0.3,
    color: "#b8d4ff", opacity: 0.32, mode: "streak", streak: 0.032, additive: true, seed: 71, near: 0.5 });
  const rainFar = new Particles({ count: 9000, box: [V(-7.5, 0, -48), V(7.5, 16, -3)], vel: [0.7, -13, 0.25], jit: [0.15, 1.2, 0.1], size: 0.011, sizeJit: 0.3,
    color: "#a8c4ff", opacity: 0.4, mode: "streak", streak: 0.03, additive: true, seed: 73 });
  const splash = new Particles({ count: 1100, box: [V(-4.4, 0.012, -26), V(4.4, 0.012, 9)], vel: [0, 0, 0], size: 0.13, sizeJit: 0.4,
    color: "#d8e6ff", opacity: 0.55, mode: "ring", additive: true, seed: 75 });
  const splashSw = new Particles({ count: 500, box: [V(4.7, 0.16, -26), V(7.3, 0.16, 9)], vel: [0, 0, 0], size: 0.11, sizeJit: 0.4,
    color: "#d8e6ff", opacity: 0.45, mode: "ring", additive: true, seed: 77 });
  const splashSw2 = new Particles({ count: 500, box: [V(-7.3, 0.16, -26), V(-4.7, 0.16, 9)], vel: [0, 0, 0], size: 0.11, sizeJit: 0.4,
    color: "#d8e6ff", opacity: 0.45, mode: "ring", additive: true, seed: 79 });
  const steam = new Particles({ count: 60, box: [V(1.3, 0, -5.5), V(1.9, 3.2, -4.9)], vel: [0.12, 0.55, 0.05], jit: [0.08, 0.15, 0.05], size: 0.5, sizeJit: 0.35,
    color: "#a8a4c8", opacity: 0.045, mode: "dot", wobble: 0.35, additive: false, seed: 81, yFade: 1, grow: 1.4 });
  root.add(rainNear.mesh, rainFar.mesh, splash.mesh, splashSw.mesh, splashSw2.mesh, steam.mesh);
  const fogCards = [makeFogCard(22, 8, "#5a3f8a", 0.32, 1.7), makeFogCard(26, 12, "#3f4f9a", 0.38, 3.9), makeFogCard(30, 16, "#6a3f80", 0.45, 6.1), makeFogCard(16, 2.2, "#8a7ab8", 0.14, 9.2)];
  fogCards[0].position.set(0, 3.5, -18); fogCards[1].position.set(0, 5, -30); fogCards[2].position.set(0, 7, -44); fogCards[3].position.set(0.5, 0.8, -8);
  fogCards.forEach((f) => root.add(f));

  const hero = new HeroRig(root, 1.4, 0.5);
  const tmp = new THREE.Vector3();

  return {
    root, fog, bloom: { intensity: 1.05, threshold: 0.62, radius: 0.78 }, exposure: 1.12,
    update(t, cam, renderer) {
      void renderer;
      // night card: darker overall, magenta from the left, cyan from the right
      CHAR.uCharTint.value.set(0.92, 0.94, 1.0); CHAR.uCharShade.value = 0.92; CHAR.uGrad.value = 0.07; CHAR.uBodyGrad.value = 0.16;
      CHAR.uSideTint.value.set(0.8, 0.82, 1.0);
      RIM.uRimL.value.set(0.62, 0.08, 0.5); RIM.uRimR.value.set(0.05, 0.5, 0.68); RIM.uRimW.value = 1;
      RIM.uTopTint.value.set(0.68, 0.68, 0.86); RIM.uBotTint.value.set(0.44, 0.44, 0.6);

      // hero walks toward the camera
      const hz = lerp(-2.2, 1.9, t / 8), hx = -0.55 + 0.06 * Math.sin(t * 2.8);
      const HERO = V(hx, 0, hz);
      // camera tracks back in front of him, low and rising a little, slight arc
      const k = smoother(t / 8);
      cam.fov = lerp(40, 36, k); cam.near = 0.12; cam.far = 600; cam.updateProjectionMatrix();
      cam.position.set(lerp(1.05, 0.35, k) + 0.04 * Math.sin(t * 1.7), lerp(0.85, 1.3, k) + 0.015 * Math.sin(t * 5.6), hz + lerp(5.0, 4.2, k));
      tmp.set(hx + lerp(0.15, 0.05, k), lerp(1.65, 1.45, k), hz - 0.4);
      cam.lookAt(tmp);
      cam.rotateZ(lerp(-0.035, 0.01, k));

      const look = lerp(0, 0.55, smooth((t - 2.6) / 0.4)) * (1 - smooth((t - 4.6) / 0.4)) - 0.25 * smooth((t - 6.2) / 0.5);
      const expr = t > 2.6 && t < 4.8 ? "wow" : "smug";
      const blink = blinkAt(t, 11, 1.3);
      const arm = 0.25 + 0.1 * Math.sin(t * 1.3);
      const tq = Math.round(t * 12.5) / 12.5;
      hero.update(HERO, cam, `nn_${tq}_${look.toFixed(2)}_${arm.toFixed(2)}_${expr}_${blink}`,
        (p) => drawWorldHero(p, { outfit: "noir", t: tq, walk: 1, look, arm, blink, expr, light: -Math.PI * 0.5 }));

      // neon flicker (deterministic), light follows
      for (const s of signs) {
        let k2 = 1;
        if (s.flick === 1) { const f = Math.floor(t * 25); k2 = (f % 37 < 2 || (f > 120 && f < 124)) ? 0.25 : 1; }
        if (s.flick === 2) { const f = Math.floor(t * 25); k2 = (f % 53 < 3) ? 0.15 : (f % 53 < 5 ? 0.7 : 1); }
        for (const m of s.mats) m.color.setScalar(s.base * k2);
        if (s.light) s.light.intensity = s.li * k2;
        if (s.halo) (s.halo.material as THREE.MeshBasicMaterial).opacity = k2;
      }
      fire.intensity = 9 * (0.8 + 0.2 * Math.sin(t * 17) * Math.sin(t * 7.3 + 1));
      (fireHalo.material as THREE.MeshBasicMaterial).opacity = 0.8 + 0.2 * Math.sin(t * 13);

      // car driving away in the left lane, a car crossing far away
      const mz = lerp(-10.5, -48, smooth(t / 8) * 0.4 + (t / 8) * 0.6);
      mover.position.set(-2.1, 0, mz); mover.rotation.y = Math.PI;
      tailL.position.set(-2.1 - 0.7, 0.9, mz - 2.0); tailR.position.set(-2.1 + 0.7, 0.9, mz - 2.0);
      // tail lights face +z when the car points -z: rear at mz + 2.0
      tailL.position.z = tailR.position.z = mz + 2.05;
      tailLight.position.set(-2.1, 0.8, mz + 2.6);
      const cx = lerp(-16, 16, (t + 1.5) / 9);
      crosser.position.set(cx, 0, -47); crosser.rotation.y = Math.PI / 2;
      headBeam.position.set(cx + 2.1, 0.6, -47); headBeam.quaternion.setFromUnitVectors(V(0, -1, 0), V(1, -0.05, 0).normalize());

      // billboards and time
      for (const b of [...beams, headBeam]) (b.material as THREE.ShaderMaterial).uniforms.uTime.value = t;
      fogCards.forEach((f) => ((f.material as THREE.ShaderMaterial).uniforms.uTime.value = t));
      for (const p of [rainNear, rainFar, splash, splashSw, splashSw2, steam]) p.set(t, fog);
      // under the umbrella it is dry; rain between the lens and the hero is out of focus (soft, faint)
      const fd = cam.position.distanceTo(HERO.clone().add(V(0, 1.45, 0)));
      for (const p of [rainNear, splash]) {
        (p.mat.uniforms.uDry.value as THREE.Vector4).set(hx + 0.04, hz, 0.62, 2.3);
        (p.mat.uniforms.uDry2.value as THREE.Vector2).set(hx + 0.04, hz);
      }
      // the column toward the lens only for the near rain (rain between him and the camera would cross his face)
      const toCam = V(cam.position.x - hx, 0, cam.position.z - hz).normalize().multiplyScalar(1.3);
      (rainNear.mat.uniforms.uDry2.value as THREE.Vector2).set(hx + 0.04 + toCam.x, hz + toCam.z);
      rainNear.mat.uniforms.uFocusD.value = fd;
      wet.uni.uTime.value = t;
      return { focus: HERO.clone().add(V(0, 1.45, 0)), cInf: 13 };
    },
  };
}
