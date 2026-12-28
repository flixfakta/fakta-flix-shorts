// Pasar malam (skill cartoon-world pipeline): Galih (drawWorldHero outfit "galih") in front of the genset +
// distribution panel, market stalls receding both sides, ferris wheel behind, string lights overhead, wet
// ground after rain. Assets hunted CC0 (hunt/pasarmalam picks), world built by the set-dressing layers:
// L1 ferris/palms/sky, L2 stalls/gazebo, L3 clusters, L4 genset+panel+cable, L5 foreground bulb/crate,
// L6 wet asphalt + scatter, particles steam/dust, practical lights at every visible lamp.
import * as THREE from "three";
import {
  World, WAssets, placeReal, HeroRig, makeSky, makeBeam, Particles, makeFogCard, makeHalo, RIM, blinkAt,
  WetGround, glyphTex, smoother, smooth, lerp, hash,
} from "../kit/worldsKit";
import { drawWorldHero } from "../kit/heroWorlds";
import { CHAR } from "../kit/shade";
import { NOINK } from "../kit/ink";

export const PASARMALAM_MODELS = [
  "ferris", "cagedLight", "securityLight", "palm", "stall", "stallB", "gazebo", "coffeeCart", "cart", "crate",
  "chair", "barrel", "propane", "jerrycan", "cardboard", "trashbag", "cone", "tableSet", "genset", "panel",
  "panelB", "cableCoil", "hangLamp", "lantern", "flag", "streetLamp", "motorcycle", "plasticCrate",
];
export const PASARMALAM_TEX = ["asphaltDiff", "asphaltNor", "mudDiff", "mudNor"];

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const WARM = "#ffb02e", RED = "#ff3b4f", CYAN = "#21e4ff", LIME = "#7dff4a", MAGENTA = "#ff2fd0";

export function makePasarMalam(a: WAssets): World {
  const root = new THREE.Group();
  const fog = new THREE.Fog("#14102c", 10, 70);
  root.add(makeSky({ bot: "#2a1745", mid: "#0d0a24", top: "#020308" }));

  const hemi = new THREE.HemisphereLight("#3d4a8a", "#1c130e", 0.55);
  const moon = new THREE.DirectionalLight("#7d92e8", 0.45);
  moon.position.set(-10, 26, 8); moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024);
  Object.assign(moon.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 80 });
  moon.shadow.bias = -0.0005;
  root.add(hemi, moon, moon.target);
  const plight = (col: string, i: number, d: number, x: number, y: number, z: number) => {
    const l = new THREE.PointLight(col, i, d, 1.6); l.position.set(x, y, z); root.add(l); return l;
  };
  plight(WARM, 14, 12, 0, 3.4, -4);
  plight("#ff8a3a", 8, 8, 1.4, 1.2, -0.8);
  plight(CYAN, 6, 14, -3, 4.5, -12);
  plight(MAGENTA, 6, 16, 3.5, 5, -16);

  a.tex.asphaltDiff.repeat.set(4, 12); a.tex.asphaltNor.repeat.set(4, 12);
  const wet = new WetGround([11, 44], a.tex.asphaltDiff, a.tex.asphaltNor, 1024);
  wet.mesh.position.set(0, 0, -14); wet.uni.uPuddle.value = 0.68; wet.uni.uPuddleScale.value = 0.3; wet.uni.uDark.value = 0.4;
  root.add(wet.mesh);
  a.tex.mudDiff.repeat.set(6, 16); a.tex.mudNor.repeat.set(6, 16);
  const mudMat = new THREE.MeshStandardMaterial({ map: a.tex.mudDiff, normalMap: a.tex.mudNor, color: "#7a6a58", roughness: 0.55 });
  for (const sx of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(7, 0.06, 44), mudMat);
    m.position.set(sx * 9, 0.01, -14); m.receiveShadow = true; root.add(m);
  }

  const put = (g: THREE.Object3D, x: number, z: number, ry = 0, y = 0) => { g.position.set(x, y, z); g.rotation.y = ry; root.add(g); return g; };

  put(placeReal(a, "ferris", 1.18, { boost: 1.7 }), 0.4, -23, 0.15);
  put(placeReal(a, "palm", 1), -7.5, -18, 0.6); put(placeReal(a, "palm", 0.85), 8, -15, -0.8);
  put(placeReal(a, "palm", 1.1), -9, -26, 1.2); put(placeReal(a, "palm", 0.9), 9.5, -24, 2.1);
  put(placeReal(a, "gazebo", 1), -5.6, -13.5, 0.5);

  const stallRows: [string, number, number, number][] = [
    ["stall", -2.75, -3.0, Math.PI / 2 - 0.45], ["stallB", 2.95, -4.2, -Math.PI / 2 + 0.45],
    ["stallB", -2.95, -6.4, Math.PI / 2 - 0.4], ["stall", 3.1, -8.0, -Math.PI / 2 + 0.4],
    ["stall", -3.15, -10.2, Math.PI / 2 - 0.35], ["stallB", 3.3, -12.0, -Math.PI / 2 + 0.35],
    ["stallB", -3.35, -14.2, Math.PI / 2 - 0.3], ["stall", 3.5, -16.2, -Math.PI / 2 + 0.3],
  ];
  stallRows.forEach(([k, x, z, ry], i) => put(placeReal(a, k, 0.94 + hash(i, 7) * 0.14), x, z, ry + (hash(i, 8) - 0.5) * 0.12));
  put(placeReal(a, "coffeeCart", 1), -2.35, -5.0, Math.PI / 2 - 0.3);
  put(placeReal(a, "cart", 1), 2.55, -6.4, -Math.PI / 2 + 0.3);

  const signMats: THREE.MeshBasicMaterial[] = [];
  const sign = (x: number, y: number, z: number, ry: number, col: string, shape: number) => {
    const tex = glyphTex(`pm_sign_${shape}_${col}`, 512, 192, (g) => {
      g.strokeStyle = col; g.lineWidth = 14; g.shadowColor = col; g.shadowBlur = 24;
      g.strokeRect(26, 26, 460, 140);
      g.beginPath();
      if (shape === 0) { g.arc(150, 96, 46, 0, 6.3); g.moveTo(250, 140); g.lineTo(330, 52); g.lineTo(410, 140); }
      else if (shape === 1) { for (let i = 0; i < 5; i++) { g.moveTo(110 + i * 70, 140); g.lineTo(140 + i * 70, 52); g.lineTo(170 + i * 70, 140); } }
      else { g.arc(150, 96, 44, 0.6, 5.7); g.moveTo(280, 60); g.lineTo(420, 60); g.moveTo(280, 96); g.lineTo(400, 96); g.moveTo(280, 132); g.lineTo(430, 132); }
      g.stroke();
    });
    const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    m.color.setScalar(1.9); signMats.push(m);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.72), m);
    p.position.set(x, y, z); p.rotation.y = ry; p.layers.set(NOINK); p.renderOrder = 6; root.add(p);
    plight(col, 4.5, 7, x + Math.sin(ry) * 0.7, y - 0.3, z + Math.cos(ry) * 0.7);
  };
  sign(-1.75, 2.5, -2.9, 0.5, RED, 0);
  sign(1.9, 2.5, -4.1, -0.5, CYAN, 1);
  sign(-1.95, 2.5, -6.3, 0.45, WARM, 2);
  sign(2.05, 2.5, -7.9, -0.45, LIME, 0);
  plight(WARM, 9, 8, -2.0, 2.0, -3.2); plight("#ffd9a0", 9, 8, 2.1, 2.0, -4.4);
  plight(WARM, 7, 8, -2.2, 2.0, -6.6); plight("#ffd9a0", 7, 8, 2.3, 2.0, -8.2);

  const cableMat = new THREE.MeshStandardMaterial({ color: "#0c0c12", roughness: 0.7 });
  const bulbCols = [WARM, RED, CYAN, LIME, MAGENTA];
  const bulbMats = bulbCols.map((c) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(2.2), fog: true }));
  const darkBulbMat = new THREE.MeshStandardMaterial({ color: "#2a2a30", roughness: 0.3 });
  let darkBulb: THREE.Mesh | null = null; let darkRing: THREE.Mesh | null = null;
  for (const [z, y, sag, n] of [[-1.6, 4.6, 0.8, 9], [-4.6, 4.9, 0.95, 11], [-7.8, 5.1, 1.0, 11], [-11.2, 5.3, 1.05, 11], [-15, 5.5, 1.1, 9]] as const) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push(V(lerp(-4.6, 4.6, u), y - sag * 4 * u * (1 - u), z)); }
    const curve = new THREE.CatmullRomCurve3(pts);
    root.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.018, 5), cableMat));
    for (let i = 0; i < n; i++) {
      const p = curve.getPointAt((i + 0.5) / n);
      const isDark = z === -4.6 && i === 5;
      const b = new THREE.Mesh(new THREE.SphereGeometry(isDark ? 0.17 : 0.085, 16, 12), isDark ? darkBulbMat : bulbMats[i % bulbMats.length]);
      b.position.copy(p).add(V(0, -0.13, 0)); b.layers.set(NOINK); root.add(b); if (isDark) darkBulb = b;
      if (!isDark && z >= -4.6 && i % 3 === 0) { const h = makeHalo(bulbCols[i % bulbCols.length], 0.85, 0.5); h.position.copy(b.position); root.add(h); }
      if (isDark) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.022, 8, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(RED).multiplyScalar(1.8), fog: false })); ring.position.copy(b.position); ring.layers.set(NOINK); root.add(ring); darkRing = ring; }
    }
  }

  // Ferris rim/cabin lights: readable wheel against night sky (practical bulbs on the rim)
  plight(CYAN, 34, 34, 0.4, 8.6, -18.5); plight(MAGENTA, 26, 34, -3.5, 6.5, -19); plight(WARM, 20, 30, 4, 10, -19);
  const wheelC = V(0.4, 8.6, -22.35);
  const rimGroup = new THREE.Group(); rimGroup.position.copy(wheelC); root.add(rimGroup);
  for (const [radius, n, br] of [[6.35, 30, 0.15], [4.55, 22, 0.11]] as const) {
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2 + radius;
      const b = new THREE.Mesh(new THREE.SphereGeometry(br, 12, 10), bulbMats[i % bulbMats.length]);
      b.position.set(Math.cos(ang) * radius, Math.sin(ang) * radius, 0);
      b.layers.set(NOINK); rimGroup.add(b);
      if (i % 3 === 0) { const h = makeHalo(bulbCols[i % bulbCols.length], 1.7, 0.65); h.position.copy(b.position); rimGroup.add(h); }
    }
  }
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + 0.39;
    const cab = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), bulbMats[0]);
    cab.position.set(Math.cos(ang) * 6.35, Math.sin(ang) * 6.35 - 0.55, 0.15);
    cab.layers.set(NOINK); rimGroup.add(cab);
    const h = makeHalo(WARM, 2.1, 0.7); h.position.copy(cab.position); rimGroup.add(h);
  }
  const hub = makeHalo(CYAN, 3.2, 0.8); hub.position.copy(wheelC); root.add(hub);

  put(placeReal(a, "genset", 1.3), 1.05, -0.7, -0.45);
  put(placeReal(a, "panel", 1.25), 1.6, -1.9, -0.25);
  put(placeReal(a, "panelB", 1.05), 2.35, -3.3, -0.4);
  put(placeReal(a, "cableCoil", 1), 0.55, -1.7, 0.4);
  put(placeReal(a, "jerrycan", 1), 1.85, -0.25, 0.7);
  const thickCable = (pts: THREE.Vector3[], r: number, col: string) => {
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, r, 7),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.55 }));
    m.castShadow = true; root.add(m); return m;
  };
  thickCable([V(1.25, 0.42, -0.7), V(1.7, 0.1, -1.2), V(2.1, 0.06, -1.6), V(2.25, 0.5, -1.9)], 0.045, "#14141a");
  thickCable([V(2.25, 1.15, -1.9), V(1.2, 0.05, -2.6), V(-0.6, 0.05, -3.0), V(-2.6, 0.5, -3.2)], 0.035, "#1c1c24");
  thickCable([V(2.25, 1.2, -1.95), V(2.8, 0.05, -3.4), V(2.9, 0.6, -4.3)], 0.035, "#1c1c24");
  const cover = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.09, 0.42),
    new THREE.MeshStandardMaterial({ color: "#e8b91c", roughness: 0.6 }));
  cover.position.set(0.1, 0.045, -2.85); cover.rotation.y = 0.18; cover.castShadow = true; cover.receiveShadow = true; root.add(cover);
  for (let i = 0; i < 4; i++) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.095, 0.43),
      new THREE.MeshStandardMaterial({ color: "#1c1c22", roughness: 0.6 }));
    stripe.position.set(0.1 + (i - 1.5) * 0.36, 0.048, -2.85 - (i - 1.5) * 0.065); stripe.rotation.y = 0.18; root.add(stripe);
  }
  for (let i = 0; i < 3; i++) {
    const ind = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(i === 1 ? RED : LIME).multiplyScalar(2.4), fog: false }));
    ind.position.set(1.42 + i * 0.15, 1.28, -1.6); ind.layers.set(NOINK); root.add(ind);
  }

  const jalurMats = [RED, CYAN, WARM].map((c) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(2.0), transparent: true, opacity: 0, fog: false }));
  const jalurPaths = [
    [V(2.25, 1.15, -1.9), V(1.2, 0.12, -2.6), V(-0.6, 0.12, -3.0), V(-2.6, 0.55, -3.2)],
    [V(2.25, 1.2, -1.95), V(2.8, 0.12, -3.4), V(2.9, 0.65, -4.3)],
    [V(2.25, 1.25, -2.0), V(1.4, 0.3, -6), V(0.6, 1.2, -12), V(0.4, 2.4, -20)],
  ];
  jalurPaths.forEach((pts, i) => {
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.028, 6), jalurMats[i]);
    m.layers.set(NOINK); root.add(m);
  });
  const flowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe9a0").multiplyScalar(2.6), fog: false });
  const flowPulses: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), flowMat); f.layers.set(NOINK); root.add(f); flowPulses.push(f); }
  const flowCurve = new THREE.CatmullRomCurve3([V(1.25, 0.45, -0.7), V(1.7, 0.15, -1.2), V(2.1, 0.1, -1.6), V(2.25, 0.6, -1.9)]);
  const rodMat = new THREE.MeshStandardMaterial({ color: "#8a8f96", roughness: 0.35, metalness: 0.7 });
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.85, 8), rodMat);
  rod.position.set(2.75, 0.42, -1.15); rod.castShadow = true; root.add(rod);
  thickCable([V(2.3, 0.9, -1.85), V(2.65, 0.45, -1.45), V(2.75, 0.8, -1.15)], 0.022, "#2e7d32");
  const rodGlow = makeHalo(LIME, 0.9, 0.0); rodGlow.position.set(2.75, 0.85, -1.15); root.add(rodGlow);

  const cluster = (x: number, z: number, seed: number) => {
    put(placeReal(a, "crate", 1), x, z, hash(seed, 1) * 3);
    put(placeReal(a, "crate", 0.9), x + 0.55, z + 0.2, hash(seed, 2) * 3, 0.3);
    put(placeReal(a, "plasticCrate", 1.4), x - 0.5, z + 0.35, hash(seed, 3) * 3);
    put(placeReal(a, "cardboard", 1.3), x + 0.3, z - 0.55, hash(seed, 4) * 3);
    put(placeReal(a, "trashbag", 1), x - 0.75, z - 0.4, hash(seed, 5) * 6);
  };
  cluster(-2.2, -1.7, 11); cluster(2.35, -5.6, 23); cluster(-2.45, -8.9, 37); cluster(0.9, -11.5, 51); cluster(-1.1, -13.8, 67);
  put(placeReal(a, "barrel", 1), -2.2, -4.6, 0.4); put(placeReal(a, "barrel", 0.95), 2.5, -7.4, 1.2);
  put(placeReal(a, "propane", 1), -2.35, -5.9, 0.3); put(placeReal(a, "propane", 1), 2.7, -6.1, 1.9);
  for (let i = 0; i < 4; i++) put(placeReal(a, "chair", 1), -1.9 + (i % 2) * 0.75, -6.4 - Math.floor(i / 2) * 0.8, 2.6 + hash(i, 9) * 0.7);
  put(placeReal(a, "tableSet", 1), 2.3, -9.6, -0.7);
  put(placeReal(a, "cone", 1), -1.5, -2.2, 0.3); put(placeReal(a, "cone", 1), 1.9, -3.6, 1.1);
  put(placeReal(a, "motorcycle", 1), -2.6, 0.9, 2.5);
  put(placeReal(a, "flag", 1), -3.1, -2.4, 0.2); put(placeReal(a, "flag", 0.9), 3.3, -3.4, -0.3);
  put(placeReal(a, "lantern", 1.15), -1.95, -3.9, 0.5, 1.55); put(placeReal(a, "lantern", 1.15), 2.1, -5.1, 1.2, 1.55); put(placeReal(a, "lantern", 1), -2.1, -7.6, 0.9, 1.55); put(placeReal(a, "lantern", 1), 2.2, -9.4, 0.2, 1.55);

  put(placeReal(a, "streetLamp", 1), -3.3, -9.8, Math.PI / 2);
  plight("#ffd9a0", 7, 10, -3.0, 3.6, -9.8);
  const beam = makeBeam(V(-3.05, 3.7, -9.8), V(-2.2, 0, -9.8), 0.14, 1.7, "#ffd9a0", 0.2, { soft: 1.4, floor: 0.2, noise: 0.8, endFade: 0.4 });
  root.add(beam);
  put(placeReal(a, "securityLight", 1), 2.6, -2.2, -0.6, 2.3);
  plight("#cfe4ff", 5, 8, 2.4, 2.25, -2.1);
  put(placeReal(a, "cagedLight", 1), -2.5, -6.8, 0.4, 2.2);
  put(placeReal(a, "hangLamp", 0.8), 2.7, -8.2, 0, 1.7);

  put(placeReal(a, "crate", 1.9), -1.45, 2.7, 0.5); put(placeReal(a, "cone", 1.25), 1.5, 2.4, 0.8); put(placeReal(a, "flag", 1.15), -2.05, 1.2, 0.35);
  put(placeReal(a, "trashbag", 1.2), -2.3, 1.7, 1.1);
  const fgBulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 10), bulbMats[0]);
  fgBulb.position.set(1.2, 2.5, 2.4); fgBulb.layers.set(NOINK); root.add(fgBulb);
  const fgHalo = makeHalo(WARM, 1.1, 0.55); fgHalo.position.copy(fgBulb.position); root.add(fgHalo);
  thickCable([V(1.2, 4.2, 2.4), V(1.2, 2.6, 2.4)], 0.014, "#0c0c12");

  // Foreground bottom fill: cable crossing + cover, crate/lantern left, coil/lantern/cone right
  thickCable([V(-2.7, 0.07, 2.95), V(-1.1, 0.05, 2.45), V(0.45, 0.05, 2.8), V(2.5, 0.07, 2.35)], 0.055, "#101016");
  thickCable([V(-2.5, 0.06, 2.25), V(-0.7, 0.05, 2.95), V(1.1, 0.05, 2.5), V(2.6, 0.06, 3.0)], 0.04, "#1c1c24");
  const cover2 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.11, 0.52),
    new THREE.MeshStandardMaterial({ color: "#e8b91c", roughness: 0.55 }));
  cover2.position.set(0.45, 0.055, 2.62); cover2.rotation.y = -0.22; cover2.castShadow = true; cover2.receiveShadow = true; root.add(cover2);
  for (let i = 0; i < 4; i++) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.115, 0.53),
      new THREE.MeshStandardMaterial({ color: "#1c1c22", roughness: 0.6 }));
    stripe.position.set(0.45 + (i - 1.5) * 0.42, 0.058, 2.62 + (i - 1.5) * 0.09); stripe.rotation.y = -0.22; root.add(stripe);
  }
  put(placeReal(a, "crate", 2.5), -1.58, 2.35, 0.55);
  put(placeReal(a, "plasticCrate", 1.8), -1.15, 2.75, -0.4);
  put(placeReal(a, "lantern", 1.5), -1.32, 2.08, 0.4, 0.95);
  put(placeReal(a, "cableCoil", 1.7), 1.58, 2.35, 0.3);
  put(placeReal(a, "lantern", 1.45), 1.22, 2.02, 1.1, 0.3);
  put(placeReal(a, "cone", 1.45), 1.85, 1.95, 0.7);
  put(placeReal(a, "jerrycan", 1.2), -1.88, 2.0, 0.9);
  plight(WARM, 7, 8, -1.6, 1.25, 2.3); plight("#ffd9a0", 6, 8, 1.5, 0.8, 2.2); plight(CYAN, 3.5, 7, 0, 0.6, 2.7);

  const smoke = new Particles({ count: 70, box: [V(-3.1, 1.2, -5.5), V(-2.6, 4.2, -4.9)], vel: [0.1, 0.5, 0.04], jit: [0.08, 0.14, 0.05], size: 0.42, sizeJit: 0.35,
    color: "#b8b0c8", opacity: 0.05, mode: "dot", wobble: 0.35, additive: false, seed: 91, yFade: 1, grow: 1.5 });
  const dust = new Particles({ count: 220, box: [V(-4, 0.2, -13), V(4, 4.5, 2)], vel: [0.05, -0.03, 0.02], jit: [0.05, 0.04, 0.05], size: 0.016, sizeJit: 0.4,
    color: "#ffd9a0", opacity: 0.5, mode: "speck", flicker: 0.6, additive: true, seed: 93, near: 1.2 });
  root.add(smoke.mesh, dust.mesh);
  const fogCards = [makeFogCard(16, 3, "#2c2450", 0.16, 2.3), makeFogCard(22, 4.5, "#241d44", 0.2, 5.1), makeFogCard(28, 6, "#2a1e4a", 0.24, 8.7)];
  fogCards[0].position.set(0, 1.6, -13); fogCards[1].position.set(0, 2.2, -20); fogCards[2].position.set(0, 2.8, -30);
  fogCards.forEach((f) => root.add(f));

  const hero = new HeroRig(root, 1.4, 0.5);
  const tmp = new THREE.Vector3();
  const HERO = V(-0.72, 0, 0.1);

  return {
    root, fog, bloom: { intensity: 0.95, threshold: 0.66, radius: 0.72 }, exposure: 1.14,
    update(t, cam, renderer) {
      void renderer;
      CHAR.uCharTint.value.set(1.0, 0.97, 0.94); CHAR.uCharShade.value = 0.94; CHAR.uGrad.value = 0.06; CHAR.uBodyGrad.value = 0.14;
      CHAR.uSideTint.value.set(0.9, 0.88, 1.0);
      RIM.uRimL.value.set(0.55, 0.1, 0.42); RIM.uRimR.value.set(0.5, 0.32, 0.08); RIM.uRimW.value = 1;
      RIM.uTopTint.value.set(0.95, 0.8, 0.6); RIM.uBotTint.value.set(0.4, 0.4, 0.55);

      // 10 shots mapped to measured VO sentence times (whisper base, 2026-12-28)
      const SHOTS = [0, 5.58, 8.76, 15.46, 24.38, 33.14, 42.6, 52.48, 59.64, 66.02, 80.52];
      let shot = 0; while (shot < 9 && t >= SHOTS[shot + 1]) shot++;
      const lt = t - SHOTS[shot], dur = SHOTS[shot + 1] - SHOTS[shot], u = smoother(Math.min(1, lt / dur));
      type Cam = { p: [number,number,number]; q: [number,number,number]; l: [number,number,number]; m: [number,number,number]; fov: number };
      const CAMS: Cam[] = [
        { p:[0.35,1.55,5.7], q:[0.05,1.42,4.9], l:[0.05,1.55,-1.4], m:[-0.1,1.45,-1.4], fov:50 },
        { p:[2.7,1.35,2.6], q:[2.3,1.2,-0.9], l:[-0.6,1.1,0], m:[-0.1,1.0,-2.4], fov:48 },
        { p:[3.1,1.6,2.0], q:[2.55,1.25,0.7], l:[1.05,0.75,-0.7], m:[1.3,0.85,-1.1], fov:46 },
        { p:[3.4,1.8,1.0], q:[3.0,2.0,-0.7], l:[1.7,1.25,-2.0], m:[0.4,1.8,-4.5], fov:48 },
        { p:[3.2,1.65,0.2], q:[2.85,1.5,-0.5], l:[1.75,1.25,-1.95], m:[1.6,1.2,-2.1], fov:44 },
        { p:[1.5,0.6,1.7], q:[-1.4,0.75,0.4], l:[0.1,0.15,-2.85], m:[0.1,0.3,-2.85], fov:50 },
        { p:[3.3,1.7,0.9], q:[3.05,1.15,0.1], l:[2.0,0.9,-1.6], m:[2.55,0.55,-1.25], fov:46 },
        { p:[0.4,1.6,5.6], q:[0.1,2.3,7.6], l:[0,1.7,-3], m:[0.3,3.2,-10], fov:52 },
        { p:[-2.6,2.0,6.8], q:[2.4,2.4,7.2], l:[0.2,2.6,-8], m:[0.4,3.4,-12], fov:54 },
        { p:[0.3,1.55,5.6], q:[0.05,1.42,4.9], l:[0.05,1.55,-1.4], m:[-0.1,1.45,-1.4], fov:50 },
      ];
      const c = CAMS[shot];
      cam.fov = c.fov; cam.near = 0.12; cam.far = 600; cam.updateProjectionMatrix();
      cam.position.set(lerp(c.p[0],c.q[0],u), lerp(c.p[1],c.q[1],u), lerp(c.p[2],c.q[2],u));
      tmp.set(lerp(c.l[0],c.m[0],u), lerp(c.l[1],c.m[1],u), lerp(c.l[2],c.m[2],u));
      cam.lookAt(tmp);
      cam.rotateZ(lerp(-0.015, 0.01, u));

      // hero position/action per shot (narration: mouth closed, vis default)
      let heroPos = HERO.clone(), walk = 0, look = 0.72, arm = 0.75, expr: "wow"|"smile"|"focus" = "wow";
      if (shot === 1) { heroPos = V(lerp(-0.72,-0.15,u), 0, lerp(0.1,-2.35,u)); walk = 1; look = 0.3; arm = 0.35; expr = "focus"; }
      else if (shot === 2) { heroPos = V(-0.25, 0, -0.15); look = 0.9; arm = 0.9; expr = "focus"; }
      else if (shot === 3) { heroPos = V(0.35, 0, -0.55); look = 0.85; arm = 0.65 + 0.3 * Math.sin(Math.min(1, lt / dur) * Math.PI * 3); expr = "focus"; }
      else if (shot === 4) { heroPos = V(0.35, 0, -0.55); look = 0.85; arm = t < 29.06 ? 0.7 : 1; expr = t < 29.06 ? "focus" : "wow"; }
      else if (shot === 5) { heroPos = V(lerp(-1.15, 0.95, u), 0, -2.15); walk = 1; look = 0.2; arm = 0.25; expr = "smile"; }
      else if (shot === 6) { heroPos = V(0.75, 0, -0.75); look = 0.9; arm = 0.95; expr = "focus"; }
      else if (shot === 7) { heroPos = V(-0.72, 0, 0.1); look = 0.6; arm = 0.8; expr = "smile"; }
      else if (shot === 8) { heroPos = V(-0.72, 0, 0.1); look = 0.5; arm = 0.9; expr = "wow"; }
      else if (shot === 9) { heroPos = HERO.clone(); look = t < 73.78 ? 0.72 : 0; arm = 0.85; expr = t < 73.78 ? "smile" : "wow"; }
      else { arm = 0.55 + 0.4 * smooth(t / 1.2); }
      const blink = blinkAt(t, 7, 1.1);
      const tq = Math.round(t * 12.5) / 12.5;
      hero.update(heroPos, cam, `pm_${shot}_${tq}_${arm.toFixed(2)}_${blink}_${expr}`,
        (p) => drawWorldHero(p, { outfit: "galih", t: tq, walk, look, arm, blink, expr, light: -Math.PI * 0.55 }));

      // events at spoken words
      if (darkBulb) (darkBulb.material as THREE.MeshStandardMaterial).color.set(t < 2.6 ? "#ffd9a0" : (t < 3.0 && Math.floor(t*25)%2 ? "#ffd9a0" : "#2a2a30"));
      if (darkRing) darkRing.visible = t >= 2.6;
      flowPulses.forEach((fp, i) => { const on = shot === 2 || shot === 3; fp.visible = on; if (on) fp.position.copy(flowCurve.getPointAt(((t * 0.55 + i / 6) % 1))); });
      jalurMats[0].opacity = t >= 17.72 && !(t >= 29.06 && t < 52.48) ? 0.85 : 0;
      jalurMats[1].opacity = t >= 20.12 ? 0.85 : 0;
      jalurMats[2].opacity = t >= 22.08 ? 0.85 : 0;
      signMats[0].color.setScalar(t >= 29.06 && t < 52.48 ? 0.25 : 1.9);
      rodGlow.visible = shot === 6 && t >= 46.72; (rodGlow.material as THREE.MeshBasicMaterial).color.set(LIME).multiplyScalar(0.9);
      rimGroup.rotation.z = t < 56.94 ? 0 : -Math.min(1, (t - 56.94) / 3) * 0.12 - Math.max(0, t - 59.94) * 0.045;

      const f = Math.floor(t * 25);
      signMats[1].color.setScalar(1.9 * ((f % 47 < 2) ? 0.3 : 1));
      (beam.material as THREE.ShaderMaterial).uniforms.uTime.value = t;
      fogCards.forEach((fc) => ((fc.material as THREE.ShaderMaterial).uniforms.uTime.value = t));
      smoke.set(t, fog); dust.set(t, fog);
      wet.uni.uTime.value = t;
      return { focus: HERO.clone().add(V(0, 1.5, 0)), cInf: 12 };
    },
  };
}
