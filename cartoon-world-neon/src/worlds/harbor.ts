// Harbor: a Caribbean pirate harbor, 1700s, late afternoon right after a storm. The hero (tricorn, frock coat,
// goggles, scarf, spyglass) stands near the end of a wet wooden pier and looks at a three-master lying at anchor;
// the camera pushes in slowly from behind his right shoulder. Low sun from the left behind torn storm clouds,
// sun shafts over the bay, wet planks with puddles, knocked-over barrels, a swamped rowboat, gulls back on the posts.
// Layout: water at y = 0, pier deck at y = DECK along -Z (shore at +Z), hero at HERO, ship at SHIP (far left),
// town on the left shore (x < -14), fort on a rocky headland on the right (x ~ 38, z ~ -75).
import * as THREE from "three";
import {
  World, WAssets, place, placeSub, eachMat, HeroRig, makeStormSky, makeWater, makeBeam, Particles, makeFogCard, makeHalo, RIM, blinkAt,
  smoother, smooth, lerp, hash,
} from "../kit/worldsKit";
import { drawWorldHero } from "../kit/heroWorlds";
import { CHAR } from "../kit/shade";
import { NOINK } from "../kit/ink";

export const HARBOR_MODELS = [
  "shipMed", "shipLarge", "pinnace", "pier", "fort", "cannon", "islandTree1", "islandTree2", "wineBarrel", "crate1", "crate2", "chest",
  "lantern", "woodLantern", "bucket", "tub", "coastRocks", "rockFace", "mossRocks", "compass", "palm", "plant", "house", "inn", "hut",
  "bags", "rowboat", "anchor", "cart", "fishBucket", "banner",
];
export const HARBOR_TEX = ["planksDiff", "planksNor", "sandDiff", "sandNor", "mossyDiff", "mossyNor"];

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const DECK = 1.3;                 // pier deck height above the water
const HERO = V(0.45, DECK, -1.6);
const SHIP = V(-17, 0, -44);

export function makeHarbor(a: WAssets): World {
  const root = new THREE.Group();
  const fog = new THREE.Fog("#d8a488", 40, 260);
  const SUN_DIR = V(-0.74, 0.2, -0.64).normalize(); // low sun, left and behind the ship: warm rims, long shadows toward us

  const sky = makeStormSky({ bot: "#ffc088", mid: "#c08a84", top: "#46506a", sun: "#fff0c8", sunDir: SUN_DIR, sunSize: 3, sunK: 1.9,
    dark: "#262a36", shade: "#565a6c", lit: "#ffae78", cover: 0.66, gap: 0.65, rays: 1.0, scale: 1.6 });
  root.add(sky.mesh);

  // ---------- light ----------
  const hemi = new THREE.HemisphereLight("#9fb2e0", "#6a4e3c", 0.85);
  const sun = new THREE.DirectionalLight("#ffc27e", 5.2);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 140 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  const fill = new THREE.DirectionalLight("#8fa8e8", 0.8); fill.position.set(8, 6, 14); // cold storm sky from the camera side
  root.add(hemi, sun, sun.target, fill);

  const put = (g: THREE.Object3D, x: number, z: number, ry = 0, y = 0) => { g.position.set(x, y, z); g.rotation.y = ry; root.add(g); return g; };
  const onDeck = (g: THREE.Object3D, x: number, z: number, ry = 0) => put(g, x, z, ry, DECK - 0.01);

  // ---------- water: teal bay with a light post-storm chop ----------
  const sea = makeWater({ shallow: "#1d5e64", deep: "#0a2a36", sky: "#b08a80", sun: "#ffe2b0", sunDir: SUN_DIR, nearFar: [4, 70],
    rippleAmp: 1.2, reflect: 0.3, skyK: 0.2, glint: 3, scatter: 0.18 });
  sea.mesh.position.set(0, 0, -100);
  root.add(sea.mesh);

  // ---------- left shore: sand strip, town, palms ----------
  const shoreShape = new THREE.Shape();
  shoreShape.moveTo(-200, 60);
  for (let i = 0; i <= 40; i++) { const z = 60 - i * 6; shoreShape.lineTo(-30 - 4 * Math.sin(i * 0.7) - 6 * hash(i, 2) + Math.max(0, (-z - 50)) * 0.12, z); }
  shoreShape.lineTo(-200, -180); shoreShape.closePath();
  const sandMat = new THREE.MeshStandardMaterial({ map: a.tex.sandDiff, normalMap: a.tex.sandNor, color: "#d8bc98", roughness: 0.8, side: THREE.DoubleSide });
  const shore = new THREE.Mesh(new THREE.ShapeGeometry(shoreShape), sandMat);
  shore.rotation.x = -Math.PI / 2; shore.scale.z = 1; shore.position.y = 0.35; shore.receiveShadow = true;
  // ShapeGeometry lies in XY: rotate so shape y -> world -z, flip to keep z
  shore.geometry.scale(1, -1, 1); root.add(shore);
  const town: [string, number, number, number, number][] = [
    ["inn", -40, -10, 8.5, 0.9], ["house", -37, -24, 6.5, 1.3], ["house", -44, -34, 7, 0.4], ["hut", -34, -44, 4.2, 2.0],
    ["inn", -38, -62, 9, 1.1], ["house", -30, -74, 6.5, 0.2], ["hut", -22, -84, 4, 1.6], ["house", -42, -80, 6.8, 1.0],
    ["house", -14, -92, 6, 2.4], ["hut", -6, -96, 4.2, 0.8],
  ];
  for (const [k, x, z, h, r] of town) put(place(a, k, h, { boost: 0.95, tint: "#f2dcc8" }), x, z, r, 0.33);
  const palms: [number, number, number, number][] = [
    [-32, -14, 10, 0.3], [-33, -30, 11.5, 1.7], [-29, -52, 9.5, 2.6], [-34, -4, 10.5, 4.0], [-26, -70, 12, 5.1], [-18, -88, 9, 0.9],
    [-44, -20, 12, 2.2], [-46, -46, 11, 3.3], [-10, -94, 10, 1.4], [-35, -66, 10.5, 2.9],
  ];
  for (const [x, z, h, r] of palms) put(place(a, "palm", h * (0.9 + 0.2 * hash(x, 3))), x, z, r, 0.3).rotation.z = 0.08 * (hash(z, 4) - 0.5);
  for (const [k, x, z, h, r] of [["islandTree1", -36, -38, 6, 0.3], ["islandTree2", -48, -28, 5, 1.2], ["islandTree1", -33, -78, 7, 2.1]] as const)
    put(place(a, k, h, { tint: "#e8f0c8" }), x, z, r, 0.3);
  // rocks along the waterline
  for (let i = 0; i < 11; i++) {
    const z = 10 - i * 9 - hash(i, 5) * 3, x = -30.5 + Math.max(0, -z - 50) * 0.12 + hash(i, 6) * 1.5;
    put(place(a, "coastRocks", 0.9 + hash(i, 7) * 0.8), x, z, hash(i, 8) * 6, -0.2);
  }
  // town practicals: warm windows / lamps at dusk
  for (const [x, z] of [[-36.5, -10], [-34, -24], [-27, -74], [-19, -84]] as const) {
    const l = new THREE.PointLight("#ffb060", 14, 9, 1.5); l.position.set(x, 2.2, z); root.add(l);
    const h = makeHalo("#ffb060", 1.1, 0.7); h.position.set(x, 2.2, z); root.add(h);
  }

  // ---------- right headland with the fort ----------
  const head = new THREE.Group(); head.position.set(40, 0, -78); head.rotation.y = -0.5; root.add(head);
  const mound = new THREE.Mesh(new THREE.CylinderGeometry(16, 26, 9, 24, 1), new THREE.MeshStandardMaterial({ map: a.tex.mossyDiff, normalMap: a.tex.mossyNor, color: "#9a8a72", roughness: 0.9 }));
  mound.position.y = 2.5; mound.receiveShadow = true; mound.castShadow = true; head.add(mound);
  for (let i = 0; i < 7; i++) {
    const g = place(a, "rockFace", 6 + hash(i, 11) * 4, { tint: "#d8c8b0" });
    const ang = -1.6 + i * 0.5; g.position.set(Math.sin(ang) * 22, -1, Math.cos(ang) * 22); g.rotation.y = ang + Math.PI; head.add(g);
  }
  const fortKit = a.models.fort;
  if (fortKit) {
    const piece = (name: string, x: number, z: number, ry: number) => {
      const src = fortKit.getObjectByName(name); if (!src) return;
      const c = src.clone(true); c.position.set(x, 7, z); c.rotation.set(0, ry, 0);
      c.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
      head.add(c);
    };
    piece("modular_fort_01_tower_round", -4, 2, 0);
    piece("modular_fort_01_wall_thick_straight_01", 2, -6, Math.PI / 2);
    piece("modular_fort_01_wall_thick_straight_02", 2, 9, Math.PI / 2);
  }
  // flag on the tower: a cloth plane that ripples
  const flagMat = new THREE.MeshStandardMaterial({ color: "#1a1a22", side: THREE.DoubleSide, roughness: 0.8 });
  const flagGeo = new THREE.PlaneGeometry(4, 2.4, 16, 4); flagGeo.translate(2, 0, 0);
  const flag = new THREE.Mesh(flagGeo, flagMat); flag.position.set(-4, 26, 2); head.add(flag);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 6, 8), new THREE.MeshStandardMaterial({ color: "#3a2a20" })); pole.position.set(-4, 23.5, 2); head.add(pole);
  const flagBase = (flagGeo.attributes.position.array as Float32Array).slice();

  // ---------- far islands (L1 silhouettes in haze) ----------
  for (const [z, c, h, seed, x0] of [[-230, "#a87d86", 26, 1, -60], [-190, "#94707e", 16, 2, 80], [-160, "#7f6a70", 11, 3, -120]] as const) {
    const sh = new THREE.Shape(); sh.moveTo(-140, -5);
    for (let i = 0; i <= 70; i++) { const x = -140 + i * 4; sh.lineTo(x, Math.max(0, h * (0.5 + 0.35 * Math.sin(x * 0.035 + seed) + 0.25 * Math.sin(x * 0.12 + seed * 3)) * Math.sin((i / 70) * Math.PI))); }
    sh.lineTo(140, -5); sh.closePath();
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: c, fog: false }));
    m.position.set(x0, -0.2, z); m.layers.set(NOINK); root.add(m);
  }

  // ---------- the ships ----------
  const ship = new THREE.Group(); ship.position.copy(SHIP); ship.rotation.y = 0.42; root.add(ship);
  const shipG = place(a, "shipMed", 0, { boost: 1.05 }); shipG.position.y = -2.0; ship.add(shipG); // native scale, waterline at 0
  for (const [k, x, z, r] of [["shipLarge", 30, -120, -0.6], ["pinnace", -55, -110, 0.9]] as const) {
    const g = place(a, k, 0, { boost: 0.95 }); g.position.set(x, -2.0, z); g.rotation.y = r; root.add(g);
  }
  // ship lanterns (stern) as practicals
  const sternL = new THREE.PointLight("#ffb055", 20, 12, 1.4); sternL.position.set(-3.5, 6.5, -45); root.add(sternL);

  // ---------- the pier ----------
  const pierKit = a.models.pier;
  const deckPieces: THREE.Object3D[] = [];
  if (pierKit) {
    const sec = ["modular_wooden_pier_section_02", "modular_wooden_pier_section_03", "modular_wooden_pier_section_01"];
    for (let i = 0; i < 12; i++) {
      const src = pierKit.getObjectByName(sec[i % 3]); if (!src) continue;
      const c = src.clone(true);
      c.position.set(-1.0, DECK - 2.68, -4 + i * 2.9); c.rotation.set(0, 0, 0);
      c.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
      root.add(c); deckPieces.push(c);
    }
  }
  // wet planks: darker, glossier
  for (const d of deckPieces) eachMat(d, (m) => { if (!m.userData.wet) { m.userData.wet = 1; m.color.multiplyScalar(0.8); m.roughness = 0.35; } });
  // puddles on the deck: thin glossy dark discs that pick up the sky
  const puddleMat = new THREE.MeshStandardMaterial({ color: "#3a3430", roughness: 0.05, metalness: 0.6, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  for (const [x, z, s] of [[-0.3, -0.4, 0.7], [0.5, 1.6, 0.5], [-0.5, 3.4, 0.9], [0.3, -3.0, 0.45]] as const) {
    const pd = new THREE.Mesh(new THREE.CircleGeometry(s, 24), puddleMat); pd.rotation.x = -Math.PI / 2; pd.scale.set(1, 0.6, 1);
    pd.position.set(x, DECK + 0.012, z); pd.receiveShadow = true; root.add(pd);
  }

  // ---------- dressing on the pier: clusters, knocked over by the storm ----------
  // cluster A (left side, mid): barrels + crates + bags, one barrel on its side
  onDeck(place(a, "wineBarrel", 0.87), -0.75, -3.2, 0.4);
  onDeck(place(a, "wineBarrel", 0.84), -0.85, -2.4, 1.7);
  const fallen = onDeck(place(a, "wineBarrel", 0.86), -0.2, -4.0, 0); fallen.rotation.set(0, 0.9, Math.PI / 2); fallen.position.y = DECK + 0.3;
  onDeck(place(a, "crate2", 0.46), -0.9, 0.6, 0.3);
  onDeck(place(a, "crate1", 0.36), -0.85, 0.65, 0.9).position.y = DECK + 0.45;
  onDeck(place(a, "bags", 0.5), -0.7, 1.4, 1.2);
  // cluster B (right edge near the hero): chest (hero prop), compass on it, bucket, fish, lantern post
  onDeck(place(a, "chest", 0.62, { boost: 1.1 }), 0.95, -2.5, -0.9);
  onDeck(place(a, "compass", 0.09), 0.92, -2.5, 0.6).position.y = DECK + 0.62;
  onDeck(place(a, "bucket", 0.5), 1.0, 0.4, 0.2);
  onDeck(place(a, "fishBucket", 0.42), 0.75, 0.9, 2.1);
  const tub = onDeck(place(a, "tub", 0.33), -0.4, 2.3, 0.5); tub.rotation.set(0.0, 0.5, 1.25); tub.position.y = DECK + 0.22;
  // cannon at the end of the pier, aimed out to sea
  onDeck(place(a, "cannon", 0.8), 0.2, -5.0, -Math.PI / 2 + 0.3);
  // anchor leaning on the right rail, ropes coiled on the deck
  const anc = onDeck(place(a, "anchor", 1.5, { tint: "#5a5650", boost: 1.0 }), 1.15, -3.9, Math.PI / 2); anc.rotation.z = -0.22;
  const ropeMat = new THREE.MeshStandardMaterial({ color: "#a88a60", roughness: 0.9 });
  for (const [x, z, r] of [[-0.75, 1.9, 0.32], [-0.5, -0.9, 0.26], [0.2, -3.3, 0.3]] as const) {
    const coil = new THREE.Group();
    for (let k = 0; k < 4; k++) { const t = new THREE.Mesh(new THREE.TorusGeometry(r - k * 0.045, 0.028, 8, 32), ropeMat); t.rotation.x = Math.PI / 2; t.position.y = 0.03 + k * 0.045; t.castShadow = true; coil.add(t); }
    onDeck(coil, x, z);
  }
  // lantern post next to the hero: a pole, an arm, the lantern hanging, a real warm light
  const postMat = new THREE.MeshStandardMaterial({ color: "#5a4030", roughness: 0.85 });
  const lpost = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.6, 10), postMat); lpost.position.set(1.2, DECK + 1.3, -2.9); lpost.castShadow = true; root.add(lpost);
  const larm = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.07, 0.07), postMat); larm.position.set(0.95, DECK + 2.5, -2.9); root.add(larm);
  const lantern = place(a, "lantern", 0.4, { cut: false }); lantern.position.set(0.72, DECK + 2.0, -2.9); root.add(lantern);
  eachMat(lantern, (m) => { if (/glass/i.test(m.name)) { m.emissive = new THREE.Color("#ffb050"); m.emissiveIntensity = 2.2; } });
  const lanternLight = new THREE.PointLight("#ffb860", 6, 6, 1.6); lanternLight.position.set(0.72, DECK + 2.15, -2.9); root.add(lanternLight);
  const lanternHalo = makeHalo("#ffc070", 0.9, 0.9); lanternHalo.position.set(0.72, DECK + 2.15, -2.88); root.add(lanternHalo);
  // mooring posts sticking out of the water along the pier (gull perches)
  const posts: THREE.Vector3[] = [];
  for (const [x, z, h] of [[-1.6, -4.4, 2.4], [1.6, -4.4, 2.2], [-1.6, 4.5, 2.1], [1.7, 7.5, 2.3], [-2.0, -12, 2.0], [3.2, -9, 1.9]] as const) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, h + 1, 10), postMat); p.position.set(x, (h - 1) / 2, z); p.castShadow = true; root.add(p);
    posts.push(V(x, h, z));
  }
  posts.forEach((p, i) => sea.uni.uFoamPts.value[i].set(p.x, p.z, 0.17, 1));
  // rowboat swamped against the pier: tilted, sitting low in the water
  const boat = put(place(a, "rowboat", 0.8), 2.8, 1.5, 0.15, -0.3); boat.rotation.z = 0.18;
  const boat2 = put(place(a, "rowboat", 0.8), -3.4, -7, 2.9, -0.12); boat2.rotation.z = -0.06;

  // ---------- storm debris and small craft in the bay (fills the water between the pier and the ship) ----------
  const floaters: { g: THREE.Object3D; ph: number; y: number }[] = [];
  const flo = (g: THREE.Object3D, x: number, z: number, ry: number, y: number, tilt = 0) => { put(g, x, z, ry, y); g.rotation.z = tilt; floaters.push({ g, ph: hash(x, z), y }); return g; };
  flo(place(a, "wineBarrel", 0.86), -3.4, -10, 0.3, -0.05, Math.PI / 2);
  flo(place(a, "crate2", 0.46), -5.2, -15, 0.8, -0.18, 0.3);
  flo(place(a, "crate1", 0.36), 2.6, -12, 1.9, -0.12, -0.2);
  const plankMat = new THREE.MeshStandardMaterial({ color: "#6a4a32", roughness: 0.8 });
  for (let i = 0; i < 6; i++) {
    const pl = new THREE.Mesh(new THREE.BoxGeometry(1.6 + hash(i, 61), 0.06, 0.22), plankMat); pl.castShadow = true;
    flo(pl, -7 + i * 2.2 + hash(i, 62) * 1.5, -8 - hash(i, 63) * 14, hash(i, 64) * 6, 0.01);
  }
  flo(place(a, "rowboat", 0.8), -9, -22, 1.2, -0.05, 0.04);
  flo(place(a, "rowboat", 0.8), -11, -26, 2.0, -0.05, -0.03);
  flo(place(a, "rowboat", 0.8), 6, -20, 0.4, -0.05, 0.05);
  // buoys: red-white floats on the anchor lines
  const buoyMat = new THREE.MeshStandardMaterial({ color: "#c8402c", roughness: 0.6 }), buoyW = new THREE.MeshStandardMaterial({ color: "#eee4d0", roughness: 0.6 });
  for (const [x, z] of [[-6, -18], [3.5, -26], [-12, -33]] as const) {
    const b = new THREE.Group(); const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.35, 14, 10), buoyMat); const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.3, 12), buoyW); b2.position.y = 0.35; b.add(b1, b2);
    flo(b, x, z, 0, 0.05);
  }
  // a second, short jetty on the far shore with a moored sloop
  put(place(a, "pinnace", 9, { boost: 0.95 }), -26, -58, 1.9, -0.6);

  // ---------- foreground framing (cut by the frame edge, out of focus) ----------
  onDeck(place(a, "crate2", 0.5), -1.0, 1.2, 0.25);
  onDeck(place(a, "crate1", 0.36), -0.95, 1.25, 0.7).position.y = DECK + 0.5;
  onDeck(place(a, "wineBarrel", 0.87), 1.0, 1.9, 0.9);
  // a rope coil on the near crate and a net draped over the left rail: low foreground, never in front of the hero
  const netMat = new THREE.MeshStandardMaterial({ color: "#4a4030", roughness: 0.9, side: THREE.DoubleSide, wireframe: true });
  const net = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.0, 14, 10), netMat); net.position.set(-1.28, DECK + 0.1, 2.6); net.rotation.set(0, Math.PI / 2, 0.15); root.add(net);

  // ---------- atmosphere: sun shafts, haze over the bay, spray, drizzle, gulls ----------
  const beams: THREE.Mesh[] = [];
  for (const [x, z, r0, r1, k] of [[-20, -70, 2.5, 7, 0.16], [-2, -90, 3, 9, 0.14], [-35, -55, 2, 6, 0.12]] as const) {
    const to = V(x, 0, z), from = to.clone().addScaledVector(SUN_DIR, 120);
    const b = makeBeam(from, to, r0, r1, "#ffd8a0", k, { soft: 1.2, floor: 2, noise: 0.8, endFade: 0.3 });
    beams.push(b); root.add(b);
  }
  const fogCards = [makeFogCard(140, 12, "#ffd2a8", 0.18, 1.4), makeFogCard(200, 20, "#e8b49a", 0.26, 4.6), makeFogCard(60, 3, "#ffe2c4", 0.12, 7.3)];
  fogCards[0].position.set(-10, 4, -60); fogCards[1].position.set(0, 8, -110); fogCards[2].position.set(-4, 1.2, -26);
  fogCards.forEach((f) => root.add(f));
  const motes = new Particles({ count: 1200, box: [V(-8, 0.2, -14), V(8, 6, 6)], vel: [0.25, 0.04, 0.05], jit: [0.06, 0.04, 0.04], size: 0.02, sizeJit: 0.5,
    color: "#ffe2b8", opacity: 0.7, mode: "dot", wobble: 0.18, additive: true, seed: 31 });
  const drizzle = new Particles({ count: 1400, box: [V(-10, 0, -24), V(10, 12, 4)], vel: [0.9, -9, 0.2], jit: [0.15, 1.0, 0.1], size: 0.006, sizeJit: 0.3,
    color: "#ffe6c8", opacity: 0.22, mode: "streak", streak: 0.03, additive: true, seed: 33, near: 0.6 });
  const rings = new Particles({ count: 600, box: [V(-12, 0.01, -30), V(12, 0.01, 6)], vel: [0, 0, 0], size: 0.22, sizeJit: 0.4,
    color: "#ffe8d0", opacity: 0.35, mode: "ring", additive: true, seed: 35 });
  root.add(motes.mesh, drizzle.mesh, rings.mesh);

  // gulls: simple white bodies with flapping wings (ink outlined); some fly, some sit on the posts
  const gullBody = new THREE.MeshStandardMaterial({ color: "#f4f0ea", roughness: 0.7 });
  const gullWing = new THREE.MeshStandardMaterial({ color: "#c8ccd6", roughness: 0.7, side: THREE.DoubleSide });
  const gullTip = new THREE.MeshStandardMaterial({ color: "#2a2a30", roughness: 0.7, side: THREE.DoubleSide });
  const beakMat = new THREE.MeshStandardMaterial({ color: "#f2b030", roughness: 0.6 });
  const makeGull = (s: number) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), gullBody); body.scale.set(1, 0.85, 2.0); g.add(body);
    const headM = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), gullBody); headM.position.set(0, 0.07, 0.24); g.add(headM);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.09, 6), beakMat); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.06, 0.33); g.add(beak);
    const wg = new THREE.PlaneGeometry(0.42, 0.16); wg.translate(0.21, 0, 0); wg.rotateX(-Math.PI / 2);
    const tg = new THREE.PlaneGeometry(0.14, 0.12); tg.translate(0.49, 0, -0.01); tg.rotateX(-Math.PI / 2);
    const wl = new THREE.Group(), wr = new THREE.Group();
    wl.add(new THREE.Mesh(wg, gullWing), new THREE.Mesh(tg, gullTip)); wr.add(new THREE.Mesh(wg, gullWing), new THREE.Mesh(tg, gullTip)); wr.scale.x = -1;
    wl.position.y = wr.position.y = 0.05; g.add(wl, wr); g.scale.setScalar(s);
    g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.castShadow = true; });
    root.add(g);
    return { g, wl, wr };
  };
  const flyers = [0, 1, 2, 3, 4].map((i) => ({ ...makeGull(1.0 + 0.2 * hash(i, 41)), i }));
  const sitters = [0, 1, 2].map((i) => {
    const gl = makeGull(1.0); const p = posts[[0, 1, 4][i]];
    gl.g.position.set(p.x, p.y + 0.1, p.z); gl.g.rotation.y = 0.6 + i * 1.7;
    gl.wl.rotation.z = -0.05; gl.wr.rotation.z = 0.05; gl.wl.rotation.y = 1.2; gl.wr.rotation.y = -1.2; // folded
    return gl;
  });
  void sitters;

  const hero = new HeroRig(root, 1.4, 0.5);
  const tmp = new THREE.Vector3();

  return {
    root, fog, bloom: { intensity: 0.6, threshold: 0.86, radius: 0.72 }, exposure: 0.92,
    update(t, cam) {
      // card light: warm rim from the low sun on the left, cool storm fill on the right
      CHAR.uCharTint.value.set(1.0, 0.9, 0.8); CHAR.uCharShade.value = 0.9; CHAR.uGrad.value = 0.07; CHAR.uBodyGrad.value = 0.16;
      CHAR.uSideTint.value.set(0.8, 0.84, 1.0);
      RIM.uRimL.value.set(0.5, 0.26, 0.08); RIM.uRimR.value.set(0.06, 0.08, 0.14); RIM.uRimW.value = 1;
      RIM.uTopTint.value.set(1.02, 0.97, 0.92); RIM.uBotTint.value.set(0.84, 0.82, 0.88);

      // camera: slow push in from behind the hero's right shoulder, a slight drift and roll (6 s)
      const k = smoother(t / 6);
      cam.fov = lerp(40, 36, k); cam.near = 0.15; cam.far = 800; cam.updateProjectionMatrix();
      cam.position.set(lerp(-0.6, -0.15, k) + 0.03 * Math.sin(t * 0.9), DECK + lerp(1.8, 1.65, k) + 0.02 * Math.sin(t * 1.3), lerp(6.2, 3.2, k));
      tmp.set(lerp(-3.6, -3.0, k), DECK + lerp(1.2, 1.35, k), -14);
      cam.lookAt(tmp);
      cam.rotateZ(lerp(0.015, -0.01, k));

      sun.position.copy(SUN_DIR).multiplyScalar(60).add(V(0, 0, -6)); sun.target.position.set(0, 0, -6);

      // hero: looks at the ship (screen left), raises the spyglass at ~2 s, holds, lowers a bit at the end
      const look = lerp(-0.45, -0.75, smooth((t - 1.2) / 0.6));
      const arm = smooth((t - 1.8) / 0.8) - 0.35 * smooth((t - 4.8) / 0.8);
      const expr = t < 1.8 ? "focus" : t < 4.8 ? "smug" : "grin";
      const blink = blinkAt(t, 5, 0.9);
      const tq = Math.round(t * 12.5) / 12.5;
      hero.update(HERO, cam, `pr_${tq}_${look.toFixed(2)}_${arm.toFixed(2)}_${expr}_${blink}`,
        (p) => drawWorldHero(p, { outfit: "pirate", t: tq, look, arm, blink, expr, light: -Math.PI * 0.85, scarfDir: 1 }));

      // ship rocks gently at anchor
      ship.rotation.z = 0.012 * Math.sin(t * 0.8); ship.rotation.x = 0.008 * Math.sin(t * 0.6 + 1); ship.position.y = 0.08 * Math.sin(t * 0.7);
      boat.rotation.x = 0.03 * Math.sin(t * 1.1);
      for (const f of floaters) { f.g.position.y = f.y + 0.06 * Math.sin(t * 1.3 + f.ph * 6); f.g.rotation.x = 0.05 * Math.sin(t * 1.1 + f.ph * 4); } boat2.rotation.z = -0.06 + 0.03 * Math.sin(t * 0.9 + 2);

      // flag ripple
      const fp = flagGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < fp.length; i += 3) { const x = flagBase[i]; fp[i + 2] = flagBase[i + 2] + Math.sin(x * 2.2 - t * 6) * 0.18 * (x / 4); }
      flagGeo.attributes.position.needsUpdate = true;

      // gulls circling over the water between the pier and the ship
      for (const f of flyers) {
        const u = t * (0.35 + 0.06 * f.i) + f.i * 1.3;
        const cx = -5 + f.i * 2.5, cz = -14 - f.i * 3, R = 3 + f.i;
        f.g.position.set(cx + R * Math.cos(u), 4.5 + f.i * 0.8 + 0.4 * Math.sin(u * 2), cz + R * 0.6 * Math.sin(u));
        f.g.rotation.set(0, -u + Math.PI, 0.35);
        const flap = 0.5 * Math.sin(t * (7 + f.i) + f.i);
        f.wl.rotation.z = flap; f.wr.rotation.z = -flap;
      }

      lanternLight.intensity = 6 * (0.88 + 0.12 * Math.sin(t * 11) * Math.sin(t * 5.3 + 1));
      for (const b of beams) (b.material as THREE.ShaderMaterial).uniforms.uTime.value = t;
      fogCards.forEach((f) => ((f.material as THREE.ShaderMaterial).uniforms.uTime.value = t));
      motes.set(t, fog); drizzle.set(t, fog); rings.set(t, fog);
      sea.update(t); sky.update(t);
      void placeSub;
      return { focus: HERO.clone().add(V(0, 1.45, 0)), cInf: 7 };
    },
  };
}
