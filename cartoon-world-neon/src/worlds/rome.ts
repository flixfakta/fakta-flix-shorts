// Rome: a busy market street (via) near the Forum, 1st century AD, midday, hot high sun, dusty air.
// Shot 1: the hero (laurel wreath, toga, sandals, goggles, scarf) walks toward the camera past market stalls and
// gestures with an open palm at the amphora stall on screen right; the camera tracks back slowly (6 s).
// A minute ago a cart unloaded amphorae: one toppled and broke (shards + wine stain), straw spilled, pigeons
// peck spilled grain, a dog sleeps in the shade, a brazier smokes at the bread stall.
// Layout: street along Z (camera at +Z looking to -Z), paving |x| < 4, raised sidewalks 4 < |x| < 6, insula
// facades at |x| = 6. Hero walks along x = -0.35 from z = -3.4 to z = -0.6. Arch over the street at z = -26,
// temple at the end of the street (z = -52), cypresses and hills behind.
import * as THREE from "three";
import {
  World, WAssets, place, placeReal, eachMat, HeroRig, makeSky, makeBeam, Particles, makeFogCard, makeHalo, glyphTex, RIM, blinkAt,
  smoother, smooth, lerp, hash,
} from "../kit/worldsKit";
import { drawWorldHero } from "../kit/heroWorlds";
import { CHAR } from "../kit/shade";
import { NOINK } from "../kit/ink";

export const ROME_MODELS = [
  "stallA", "stallB", "stallsMany", "cart", "brokenCart", "pergola", "arch", "pedestal", "donkey", "horse", "dog", "cypress",
  "potLarge", "potsStack", "clayJug", "bags", "bagOpen", "hay", "carrots", "fruitCrate", "cauldron", "tableBig", "bench",
  "wineBarrel", "crate1", "crate2", "basket1", "basket2", "terraPot", "ewer", "brassPot", "ceramicJug", "diya", "bust",
  "plant1", "plant2", "olive", "woodTable", "apple",
];
export const ROME_TEX = ["paving", "plaster", "roof", "sandstone"];

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const WALK0 = -3.4, WALK1 = -0.6, HX = -0.35;

/** scale a geometry's uv so a texture tiles every `tile` meters on a w x h face */
function uvTile(g: THREE.BufferGeometry, w: number, h: number, tile: number) {
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / tile, uv.getY(i) * h / tile);
  uv.needsUpdate = true;
  return g;
}

/** a Roman transport amphora: pointed toe, oval body, shoulder, tall neck, two loop handles */
const amphoraGeo = (() => {
  const prof: [number, number][] = [[0.0, 0.0], [0.03, 0.02], [0.05, 0.1], [0.1, 0.22], [0.16, 0.4], [0.19, 0.58], [0.185, 0.7], [0.15, 0.8],
    [0.075, 0.86], [0.06, 0.92], [0.06, 1.04], [0.075, 1.07], [0.07, 1.1], [0.0, 1.1]];
  const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 24);
  return g;
})();
const handleGeo = (() => {
  const c = new THREE.CatmullRomCurve3([V(0.05, 1.0, 0), V(0.14, 1.02, 0), V(0.16, 0.92, 0), V(0.14, 0.8, 0)]);
  return new THREE.TubeGeometry(c, 12, 0.018, 6, false);
})();
function makeAmphora(h: number, col: THREE.Color) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.82 });
  const body = new THREE.Mesh(amphoraGeo, m); g.add(body);
  for (const s of [1, -1]) { const hd = new THREE.Mesh(handleGeo, m); hd.scale.x = s; g.add(hd); }
  g.scale.setScalar(h / 1.1);
  g.traverse((o) => { const mm = o as THREE.Mesh; if (mm.isMesh) { mm.castShadow = true; mm.receiveShadow = true; } });
  return g;
}

export function makeRome(a: WAssets, shot = 1): World {
  void shot;
  const root = new THREE.Group();
  const fog = new THREE.Fog("#eadcc2", 22, 150);
  const SUN_DIR = V(0.42, 0.86, -0.3).normalize(); // high midday sun, a little right and behind the street: short shadows toward us

  root.add(makeSky({ bot: "#f6e8cc", mid: "#c9dcea", top: "#5e94cc", sun: "#fff6e0", sunDir: SUN_DIR, sunSize: 2, sunK: 1.2 }));

  // ---------- light ----------
  const hemi = new THREE.HemisphereLight("#bcd6f0", "#b48a5c", 1.05);
  const sun = new THREE.DirectionalLight("#fff0d6", 5.4);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 30, bottom: -30, near: 1, far: 160 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  const fill = new THREE.DirectionalLight("#ffd8a8", 0.7); fill.position.set(-4, 3, 12); // warm bounce off the stone
  root.add(hemi, sun, sun.target, fill);

  const put = (g: THREE.Object3D, x: number, z: number, ry = 0, y = 0) => { g.position.set(x, y, z); g.rotation.y = ry; root.add(g); return g; };

  // ---------- ground: paved street, raised sidewalks, stepping stones ----------
  const T = a.tex;
  const paveMat = new THREE.MeshStandardMaterial({ map: T.pavingDiff, normalMap: T.pavingNor, roughnessMap: T.pavingRough, color: "#e8dcc8", roughness: 0.9 });
  const street = new THREE.Mesh(uvTile(new THREE.PlaneGeometry(8, 140), 8, 140, 2.0), paveMat);
  street.rotation.x = -Math.PI / 2; street.position.set(0, 0, -50); street.receiveShadow = true; root.add(street);
  const swMat = new THREE.MeshStandardMaterial({ map: T.sandstoneDiff, normalMap: T.sandstoneNor, color: "#f0dcc0", roughness: 0.9 });
  for (const s of [-1, 1]) {
    const sw = new THREE.Mesh(uvTile(new THREE.BoxGeometry(2.2, 0.28, 140), 2.2, 140, 1.5), swMat);
    sw.position.set(s * 5.1, 0.14, -50); sw.receiveShadow = true; sw.castShadow = true; root.add(sw);
  }
  // stepping stones across the street (Roman crossing), wheel ruts between them
  const stoneMat = new THREE.MeshStandardMaterial({ map: T.sandstoneDiff, color: "#d8c4a4", roughness: 0.9 });
  for (const z of [-11, -24]) for (const x of [-2.2, 0, 2.2]) {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 0.3, 9), stoneMat); st.scale.z = 0.7;
    st.position.set(x, 0.15, z); st.castShadow = true; st.receiveShadow = true; root.add(st);
  }
  // scatter on the paving: straw bits, pebbles, leaves, grain (instanced, pure functions of the index)
  const scatter = (n: number, geo: THREE.BufferGeometry, col: string, box: [number, number, number, number], seed: number, yaw = true, s0 = 1) => {
    const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: col, roughness: 0.9 }), n);
    const o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      o.position.set(lerp(box[0], box[1], hash(i, seed)), 0.005, lerp(box[2], box[3], hash(i, seed + 1)));
      o.rotation.set(0, yaw ? hash(i, seed + 2) * 6.28 : 0, 0);
      o.scale.setScalar(s0 * (0.6 + 0.8 * hash(i, seed + 3)));
      o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    }
    m.receiveShadow = true; m.castShadow = false; m.layers.set(NOINK); root.add(m); return m;
  };
  scatter(260, new THREE.BoxGeometry(0.14, 0.004, 0.006), "#f0d890", [-3.8, 3.8, -16, 4], 11);            // straw
  scatter(200, new THREE.BoxGeometry(0.18, 0.005, 0.008), "#e8cc80", [0.8, 3.6, -3.6, 0.2], 13);            // spilled straw at the amphora stall
  scatter(300, new THREE.DodecahedronGeometry(0.025, 0), "#a89478", [-3.9, 3.9, -30, 5], 15);              // pebbles
  scatter(160, new THREE.CircleGeometry(0.03, 5).rotateX(-Math.PI / 2), "#7a8a3a", [-3.9, 3.9, -20, 4], 17); // olive leaves
  scatter(340, new THREE.SphereGeometry(0.012, 5, 3), "#e8cc88", [-3.3, -1.6, -6.6, -4.8], 19);             // spilled grain (pigeons)
  // wine stain + shards of the toppled amphora (story detail)
  const stain = new THREE.Mesh(new THREE.CircleGeometry(0.75, 28), new THREE.MeshStandardMaterial({ color: "#5a1a20", roughness: 0.25, transparent: true, opacity: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  stain.rotation.x = -Math.PI / 2; stain.scale.set(1.3, 0.8, 1); stain.position.set(1.85, 0.006, -4.3); stain.receiveShadow = true; root.add(stain);
  const terra = (k: number) => new THREE.Color("#c06a3c").offsetHSL(0.01 * (hash(k, 3) - 0.5), 0.05 * (hash(k, 4) - 0.5), 0.08 * (hash(k, 5) - 0.5));
  const shardMat = new THREE.MeshStandardMaterial({ color: "#b8603a", roughness: 0.8, side: THREE.DoubleSide });
  for (let i = 0; i < 9; i++) {
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.16 + 0.08 * hash(i, 31), 8, 6, 0, 1.2 + hash(i, 32), 0, 1.2), shardMat);
    sh.position.set(1.6 + hash(i, 33) * 0.9, 0.04, -4.6 + hash(i, 34) * 0.9); sh.rotation.set(hash(i, 35) * 3, hash(i, 36) * 6, hash(i, 37) * 3);
    sh.castShadow = true; root.add(sh);
  }
  const neck = makeAmphora(0.9, terra(1)); neck.position.set(2.3, 0.12, -4.0); neck.rotation.set(Math.PI / 2 - 0.1, 0.6, 0); neck.scale.multiplyScalar(1); root.add(neck);

  // ---------- insulae: plastered houses with shop openings, balconies, tiled roofs ----------
  const roofMat = new THREE.MeshStandardMaterial({ map: T.roofDiff, normalMap: T.roofNor, color: "#ffd8c0", roughness: 0.8, side: THREE.DoubleSide });
  const woodMat = new THREE.MeshStandardMaterial({ color: "#6a4a30", roughness: 0.85 });
  const darkMat = new THREE.MeshStandardMaterial({ color: "#2a1c14", roughness: 0.95 });
  const shopLights: THREE.PointLight[] = [];
  const cloths: THREE.Mesh[] = [];
  const tints = ["#f4dcb4", "#e8b48c", "#f0e0c8", "#d89a74", "#ecc898", "#f6e6cc"];
  const house = (side: number, z0: number, len: number, floors: number, ti: number) => {
    const H = floors * 3.1, x = side * 6.2;
    const mat = new THREE.MeshStandardMaterial({ map: T.plasterDiff, normalMap: T.plasterNor, color: tints[ti % tints.length], roughness: 0.92 });
    const wall = new THREE.Mesh(uvTile(new THREE.BoxGeometry(0.4, H, len), len, H, 2.3), mat);
    wall.position.set(x + side * 0.2, H / 2, z0 - len / 2); wall.castShadow = true; wall.receiveShadow = true; root.add(wall);
    // red-painted dado along the bottom (Pompeii style)
    const dado = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.9, len), new THREE.MeshStandardMaterial({ color: ti % 2 ? "#9a3424" : "#a86a2a", roughness: 0.9 }));
    dado.position.set(x - side * 0.01, 0.45 + 0.28, z0 - len / 2); root.add(dado);
    // ground floor: wide shop openings (tabernae) with a dark interior, shelves of pots and a warm oil lamp
    const nShops = Math.max(1, Math.floor(len / 4.2));
    for (let i = 0; i < nShops; i++) {
      const zc = z0 - (i + 0.5) * (len / nShops), w = Math.min(3.0, len / nShops - 0.9);
      const hole = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.5, w), darkMat);
      hole.position.set(x + side * 0.55, 0.28 + 1.25, zc); root.add(hole);
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.22, w + 0.4), woodMat); lintel.position.set(x - side * 0.05, 2.88, zc); lintel.castShadow = true; root.add(lintel);
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.05, w * 0.9), woodMat); shelf.position.set(x + side * 1.15, 1.7, zc); root.add(shelf);
      for (let k = 0; k < 4; k++) {
        const pt = makeAmphora(0.38, terra(ti * 10 + i * 4 + k)); pt.position.set(x + side * 1.15, 1.72, zc - w * 0.35 + k * w * 0.23); root.add(pt);
      }
      // counter at the opening (masonry counter with a white marble top)
      if ((i + ti) % 2 === 0) {
        const ctr = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.95, w * 0.5), mat); ctr.position.set(x - side * 0.1, 0.28 + 0.47, zc + w * 0.22); ctr.castShadow = true; root.add(ctr);
        const top = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.05, w * 0.52), new THREE.MeshStandardMaterial({ color: "#f2eee6", roughness: 0.4 }));
        top.position.set(x - side * 0.1, 1.24, zc + w * 0.22); root.add(top);
      }
      if (Math.abs(zc) < 34) {
        const l = new THREE.PointLight("#ffa850", 5, 4.5, 1.6); l.position.set(x + side * 0.8, 2.1, zc); root.add(l); shopLights.push(l);
      }
    }
    // upper floors: small windows with wooden shutters, a wooden balcony (maenianum) on the first floor
    for (let f = 1; f < floors; f++) {
      const nW = Math.max(1, Math.floor(len / 2.6));
      for (let i = 0; i < nW; i++) {
        const zc = z0 - (i + 0.5) * (len / nW);
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.7), darkMat); win.position.set(x - side * 0.01, f * 3.1 + 1.4, zc); root.add(win);
        const sh = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.95, 0.36), new THREE.MeshStandardMaterial({ color: ["#3f6a4a", "#7a3a24", "#5a4a32"][(ti + i) % 3], roughness: 0.8 }));
        sh.position.set(x - side * 0.08, f * 3.1 + 1.4, zc + 0.56); sh.rotation.y = side * 0.5; sh.castShadow = true; root.add(sh);
      }
    }
    if (floors > 1 && ti % 2 === 0) {
      const by = 3.1;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, len * 0.7), woodMat); deck.position.set(x - side * 0.6, by, z0 - len / 2); deck.castShadow = true; root.add(deck);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, len * 0.7), woodMat); rail.position.set(x - side * 1.15, by + 0.9, z0 - len / 2); root.add(rail);
      for (let k = 0; k <= Math.floor(len * 0.7 / 0.35); k++) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.9, 0.04), woodMat); b.position.set(x - side * 1.15, by + 0.45, z0 - len * 0.15 - k * 0.35); root.add(b);
      }
      // laundry / cloth hanging over the rail
      const cl = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.9, 6, 6), new THREE.MeshStandardMaterial({ color: ["#c84a2a", "#e8d8b0", "#4a6aa0"][ti % 3], roughness: 0.9, side: THREE.DoubleSide }));
      cl.rotation.y = Math.PI / 2; cl.position.set(x - side * 1.18, by + 0.5, z0 - len * 0.4); cl.castShadow = true; root.add(cl); cloths.push(cl);
      for (let k = 0; k < 3; k++) { // beam ends under the balcony
        const be = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.16, 0.16), woodMat); be.position.set(x - side * 0.6, by - 0.14, z0 - len * 0.2 - k * len * 0.3); root.add(be);
      }
    }
    // roof: tiled slope overhanging the street, rafter ends
    const roof = new THREE.Mesh(uvTile(new THREE.PlaneGeometry(4.2, len + 0.4), 4.2, len + 0.4, 2.5), roofMat);
    roof.rotation.set(-Math.PI / 2, 0, 0); roof.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1), side * -0.42);
    roof.position.set(x + side * 1.1, H + 0.75, z0 - len / 2); roof.castShadow = true; roof.receiveShadow = true; root.add(roof);
    const mass = new THREE.Mesh(new THREE.BoxGeometry(6, H, len), new THREE.MeshStandardMaterial({ color: tints[ti % tints.length], roughness: 0.95 }));
    mass.position.set(x + side * 3.4, H / 2, z0 - len / 2); root.add(mass);
  };
  // right side (x > 0), left side (x < 0): from near the camera to the arch
  const rightRow: [number, number, number][] = [[12, 7, 2], [5, 8, 3], [-3, 9, 2], [-12, 7, 3], [-19, 7, 2]];
  const leftRow: [number, number, number][] = [[12, 8, 3], [4, 7, 2], [-3, 8, 3], [-11, 9, 2], [-20, 6, 3]];
  rightRow.forEach(([z0, len, fl], i) => house(1, z0, len, fl, i * 2 + 1));
  leftRow.forEach(([z0, len, fl], i) => house(-1, z0, len, fl, i * 2));
  // beyond the arch: more houses, lower, in the haze
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) house(s, -28 - i * 7, 6.5, 2 + ((i + (s > 0 ? 1 : 0)) % 2), i + (s > 0 ? 3 : 0));

  // ---------- arch over the street, temple at the end, cypresses, hills ----------
  const arch = put(place(a, "arch", 7.4, { tint: "#f4e4cc", boost: 1.0 }), 0, -31, 0);
  void arch;
  const temple = new THREE.Group(); temple.position.set(0, 0, -54); root.add(temple);
  const marble = new THREE.MeshStandardMaterial({ map: T.sandstoneDiff, color: "#d8ccb8", roughness: 0.7 });
  const podium = new THREE.Mesh(new THREE.BoxGeometry(16, 3.2, 14), marble); podium.position.y = 1.6; temple.add(podium);
  for (let k = 0; k < 6; k++) { const st = new THREE.Mesh(new THREE.BoxGeometry(10, 0.3, 0.5), marble); st.position.set(0, 0.15 + k * 0.3, 7.5 + (6 - k) * 0.5); temple.add(st); }
  const colGeo = new THREE.CylinderGeometry(0.55, 0.65, 9, 20);
  for (let k = 0; k < 6; k++) for (const zz of [6, 3]) {
    const c = new THREE.Mesh(colGeo, marble); c.position.set(-6.25 + k * 2.5, 3.2 + 4.5, zz); c.castShadow = true; temple.add(c);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.5, 1.5), marble); cap.position.set(-6.25 + k * 2.5, 12.45, zz); temple.add(cap);
  }
  const cella = new THREE.Mesh(new THREE.BoxGeometry(13, 9, 9), marble); cella.position.set(0, 7.7, -3); temple.add(cella);
  const door = new THREE.Mesh(new THREE.BoxGeometry(2.6, 5, 0.2), darkMat); door.position.set(0, 5.7, 1.55); temple.add(door);
  const entab = new THREE.Mesh(new THREE.BoxGeometry(15.6, 1.4, 15), marble); entab.position.set(0, 13.4, 0); temple.add(entab);
  const ped = new THREE.Shape(); ped.moveTo(-7.8, 0); ped.lineTo(7.8, 0); ped.lineTo(0, 3.2); ped.closePath();
  const pedM = new THREE.Mesh(new THREE.ExtrudeGeometry(ped, { depth: 15, bevelEnabled: false }), marble); pedM.position.set(0, 14.1, -7.5); temple.add(pedM);
  const tRoof = new THREE.MeshStandardMaterial({ map: T.roofDiff, color: "#ffc8a8", roughness: 0.8, side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 15.4), tRoof); r.rotation.set(-Math.PI / 2, 0, 0); r.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1), s * -0.39);
    r.position.set(s * 3.95, 15.75, 0); temple.add(r);
  }
  // gilded quadriga-like statue silhouette on the pediment top: a bronze group (pedestal + bust as stand-in)
  const statue = place(a, "bust", 1.6, { tint: "#d8a850", metal: 0.6, rough: 0.35 }); statue.position.set(0, 17.3, 7.2); temple.add(statue);
  temple.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  for (const [x, z, h] of [[-11, -50, 11], [11.5, -49, 12], [-13, -58, 10], [13.5, -60, 11], [-8.5, -66, 13], [9, -70, 12], [-18, -40, 9], [18, -42, 10]] as const) {
    const c = put(place(a, "cypress", h, { tint: "#7a9a5a" }), x, z, hash(x, 1) * 6); c.scale.x *= 0.38; c.scale.z *= 0.38;
  }
  for (const [x, z] of [[-9, -36], [9.5, -38]] as const) put(place(a, "olive", 5.5, { tint: "#d8e0b0" }), x, z, hash(z, 2) * 6);
  for (const [z, c, h, seed] of [[-170, "#b8c4cc", 30, 1], [-130, "#a8b2a8", 18, 2]] as const) {
    const sh = new THREE.Shape(); sh.moveTo(-220, -5);
    for (let i = 0; i <= 88; i++) { const xx = -220 + i * 5; sh.lineTo(xx, h * (0.45 + 0.35 * Math.sin(xx * 0.025 + seed) + 0.2 * Math.sin(xx * 0.09 + seed * 3))); }
    sh.lineTo(220, -5); sh.closePath();
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: c, fog: false })); m.position.set(0, 0, z); m.layers.set(NOINK); root.add(m);
  }

  // ---------- striped awnings (canvas planes that sag), one per stall, and a long one along the right ----------
  const stripes = (k: string, c1: string, c2: string) => {
    const t = glyphTex(k, 256, 64, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? c1 : c2; g.fillRect(i * 32, 0, 32, 64); } });
    t.wrapS = THREE.RepeatWrapping; return t;
  };
  const awnTex = [stripes("aw1", "#b83228", "#f2e6cc"), stripes("aw2", "#2f5f8a", "#efe2c4"), stripes("aw3", "#c88a2a", "#f4ead2")];
  const awning = (x: number, z: number, w: number, d: number, y: number, side: number, ti: number) => {
    const g = new THREE.PlaneGeometry(w, d, 12, 6);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w + 0.5; p.setZ(i, -Math.sin(u * Math.PI) * 0.12 - (p.getY(i) / d + 0.5) * 0.0); }
    g.computeVertexNormals();
    const t = awnTex[ti % 3].clone(); t.needsUpdate = true; t.repeat.set(w / 1.6, 1);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, side: THREE.DoubleSide }));
    m.rotation.set(-Math.PI / 2 + 0.0, 0, 0); m.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1), side * 0.28);
    m.rotation.order = "YXZ"; m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; root.add(m);
    // poles
    for (const dz of [-d / 2 + 0.1, d / 2 - 0.1]) {
      const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, y - 0.2, 6), woodMat); pl.position.set(x - side * (w / 2 - 0.1), (y - 0.2) / 2, z + dz); pl.castShadow = true; root.add(pl);
    }
    return m;
  };
  // the amphora stall awning (hero zone, right), the long awning over the right sidewalk near the camera (frames the top right)
  awning(3.4, -2.2, 2.4, 3.6, 2.55, 1, 0);
  awning(3.8, 4.5, 2.2, 9.0, 2.75, 1, 1);
  awning(-3.4, -5.5, 2.4, 3.2, 2.5, -1, 2);
  awning(-3.6, 1.4, 2.2, 3.4, 2.6, -1, 0);
  awning(3.4, -9.5, 2.2, 3.4, 2.5, 1, 2);
  awning(-3.5, -13.5, 2.2, 3.6, 2.5, -1, 1);
  awning(3.5, -17.5, 2.2, 3.4, 2.5, 1, 0);
  awning(-3.8, 6.0, 2.2, 8.0, 2.7, -1, 2);
  // garlands of dried herbs, garlic and sausages hanging from the near awnings (frame the top corners)
  const hangMat = [new THREE.MeshStandardMaterial({ color: "#e8dcc0", roughness: 0.8 }), new THREE.MeshStandardMaterial({ color: "#7a2a1e", roughness: 0.6 }), new THREE.MeshStandardMaterial({ color: "#6a7a34", roughness: 0.9 })];
  for (const [x, z0, n, y] of [[-2.75, 0.4, 9, 2.45], [2.75, 1.0, 9, 2.55], [2.45, -3.6, 5, 2.3], [-2.55, -6.9, 5, 2.25]] as const) {
    for (let i = 0; i < n; i++) {
      const g = new THREE.Group(); const L = 0.35 + 0.35 * hash(i + x, 91); const ki = Math.floor(hash(i, z0) * 3);
      const str = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, L, 4), darkMat); str.position.y = -L / 2; g.add(str);
      for (let j = 0; j < 3; j++) {
        const b = new THREE.Mesh(ki === 1 ? new THREE.CapsuleGeometry(0.035, 0.14, 3, 8) : new THREE.SphereGeometry(ki === 0 ? 0.05 : 0.07, 8, 6), hangMat[ki]);
        b.position.y = -L - j * (ki === 1 ? 0.17 : 0.09); b.castShadow = true; g.add(b);
      }
      g.position.set(x, y, z0 + i * 0.42); root.add(g);
    }
  }
  // shop sign boards: an amphora icon over the wine shop, a loaf over the bakery (shapes, no letters)
  const signTex = (k: string, icon: (g: CanvasRenderingContext2D) => void) => glyphTex(k, 256, 128, (g) => {
    g.fillStyle = "#e8d2a4"; g.fillRect(0, 0, 256, 128); g.strokeStyle = "#5a3a20"; g.lineWidth = 10; g.strokeRect(5, 5, 246, 118); icon(g);
  });
  const ampIcon = (g: CanvasRenderingContext2D) => { g.fillStyle = "#a8402a"; for (const cx of [80, 128, 176]) { g.beginPath(); g.moveTo(cx, 112); g.quadraticCurveTo(cx - 26, 70, cx - 8, 40); g.lineTo(cx - 6, 22); g.lineTo(cx + 6, 22); g.lineTo(cx + 8, 40); g.quadraticCurveTo(cx + 26, 70, cx, 112); g.fill(); } };
  const breadIcon = (g: CanvasRenderingContext2D) => { g.fillStyle = "#b8742a"; g.beginPath(); g.arc(128, 70, 42, 0, Math.PI * 2); g.fill(); g.strokeStyle = "#7a4a1a"; g.lineWidth = 5; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(128, 70); g.lineTo(128 + 42 * Math.cos(i * Math.PI / 4), 70 + 42 * Math.sin(i * Math.PI / 4)); g.moveTo(128, 70); g.lineTo(128 - 42 * Math.cos(i * Math.PI / 4), 70 - 42 * Math.sin(i * Math.PI / 4)); g.stroke(); } };
  for (const [x, z, ry, tex] of [[5.95, -2.2, -Math.PI / 2, signTex("sgA", ampIcon)], [-5.95, -5.0, Math.PI / 2, signTex("sgB", breadIcon)], [5.95, -12, -Math.PI / 2, signTex("sgC", ampIcon)]] as const) {
    const sg = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.7, 0.05), [woodMat, woodMat, woodMat, woodMat, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }), woodMat]);
    sg.position.set(x, 3.3, z); sg.rotation.y = ry; sg.castShadow = true; root.add(sg);
  }

  // ---------- L4 hero zone: the amphora stall (right, z -0.6 .. -3.8) ----------
  const tableM = place(a, "woodTable", 0.8); put(tableM, 3.3, -2.0, Math.PI / 2);
  // wooden rack with amphorae leaning in rows, toes in a sand trough
  const rack = new THREE.Group(); rack.position.set(3.95, 0.28, -2.3); root.add(rack);
  const trough = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.18, 3.4), new THREE.MeshStandardMaterial({ color: "#d8c098", roughness: 1 })); trough.position.y = 0.09; rack.add(trough);
  const railR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 3.4), woodMat); railR.position.set(0.35, 0.95, 0); rack.add(railR);
  for (const dz of [-1.6, 0, 1.6]) { const pst = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.0, 0.08), woodMat); pst.position.set(0.35, 0.5, dz); rack.add(pst); }
  for (let k = 0; k < 8; k++) {
    const am = makeAmphora(1.05 + 0.08 * hash(k, 41), terra(100 + k)); am.position.set(0.05, 0.05, -1.45 + k * 0.42); am.rotation.set(0, hash(k, 42) * 3, -0.32); rack.add(am);
  }
  rack.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  // on the table: jugs, a brass ewer (best model, hero prop), clay cups, a hanging oil lamp under the awning
  put(place(a, "ewer", 0.53, { boost: 1.05, keepPbr: true }), 3.05, -2.4, 0.6, 0.8);
  put(place(a, "ceramicJug", 0.34, { tint: "#e8a878" }), 3.2, -1.7, 1.2, 0.8);
  put(place(a, "brassPot", 0.29, { keepPbr: true }), 3.35, -2.9, 0.3, 0.8);
  put(place(a, "clayJug", 0.42, { tint: "#d89060" }), 3.0, -1.35, 2.0, 0.8);
  for (let k = 0; k < 3; k++) put(place(a, "terraPot", 0.16), 3.45 + 0.12 * k, -1.1 - 0.1 * k, k, 0.8);
  // standing amphorae on the street edge in front of the stall, one big one leaning on the table
  for (let k = 0; k < 5; k++) {
    const am = makeAmphora(0.95 + 0.12 * hash(k, 51), terra(200 + k));
    am.position.set(2.35 + 0.28 * hash(k, 52), 0.1, -0.8 - k * 0.55); am.rotation.set(0.05 * (hash(k, 53) - 0.5), hash(k, 54) * 6, -0.08 - 0.12 * hash(k, 55));
    root.add(am);
  }
  const big = makeAmphora(1.4, terra(300)); big.position.set(2.75, 0.05, -3.4); big.rotation.set(0, 0.4, -0.22); root.add(big);
  put(place(a, "potsStack", 0.75), 4.3, -0.4, 0.3, 0.28);
  put(place(a, "potLarge", 0.62), 4.4, -3.95, 1.0, 0.28);
  put(place(a, "wineBarrel", 0.87), 4.5, 0.25, 0.2, 0.28);
  put(place(a, "hay", 0.7), 2.6, -4.6, 0.5);
  const diya = place(a, "diya", 0.38, { keepPbr: true, cut: false }); diya.position.set(2.6, 1.95, -2.2); root.add(diya);
  const lampL = new THREE.PointLight("#ffb060", 3.5, 3.5, 1.6); lampL.position.set(2.6, 2.05, -2.2); root.add(lampL);
  const lampH = makeHalo("#ffc070", 0.45, 0.9); lampH.position.set(2.6, 2.08, -2.2); root.add(lampH);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.5, 4), darkMat); cord.position.set(2.6, 2.33, -2.2); root.add(cord);

  // ---------- L3 left: bread / produce stall with a smoking brazier, baskets, sacks ----------
  put(place(a, "tableBig", 0.8), -3.3, -5.4, Math.PI / 2);
  put(place(a, "fruitCrate", 0.35), -3.2, -5.0, 0.2, 0.8);
  put(place(a, "carrots", 0.33), -3.35, -5.8, 1.1, 0.8);
  put(place(a, "basket2", 0.24), -3.1, -6.2, 0.5, 0.8);
  for (let k = 0; k < 7; k++) put(place(a, "apple", 0.085), -3.25 + 0.09 * hash(k, 61), -4.7 + 0.06 * k, k, 0.8 + 0.01);
  put(place(a, "bags", 0.55), -2.75, -4.3, 0.8);
  put(place(a, "bagOpen", 0.6), -2.7, -6.7, 2.2);
  put(place(a, "basket1", 0.13), -2.6, -3.7, 0.3);
  put(place(a, "crate2", 0.46), -4.4, -6.6, 0.3, 0.28);
  put(place(a, "crate1", 0.35), -4.4, -6.6, 0.8, 0.74);
  put(place(a, "cauldron", 0.55), -2.75, -5.4 + 1.0, 0.0);
  // brazier fire: glowing coals + flame cards + warm light
  const fireBase = V(-2.75, 0.5, -4.4);
  const coal = new THREE.Mesh(new THREE.CircleGeometry(0.2, 16), new THREE.MeshBasicMaterial({ color: "#ff7a20", toneMapped: false }));
  coal.rotation.x = -Math.PI / 2; coal.position.copy(fireBase); coal.layers.set(NOINK); root.add(coal);
  const fireL = new THREE.PointLight("#ff9a40", 6, 5, 1.6); fireL.position.copy(fireBase).add(V(0, 0.4, 0)); root.add(fireL);
  const fireH = makeHalo("#ff9a40", 0.9, 1.0); fireH.position.copy(fireBase).add(V(0, 0.2, 0)); root.add(fireH);
  // left near group (in front of the camera path): stacked crates, sacks, olive jar, potted plants on the sidewalk
  put(place(a, "crate1", 0.35), -3.0, 0.4, 0.4);
  put(place(a, "bags", 0.55), -3.3, 0.9, 1.6);
  put(place(a, "potLarge", 0.62), -3.6, 1.8, 2.1, 0.0);
  put(place(a, "plant1", 1.35), -4.6, 2.6, 0.4, 0.28);
  put(place(a, "plant2", 0.84), -4.5, -1.3, 1.3, 0.28);
  put(place(a, "bench", 0.45), -4.6, -2.6, Math.PI / 2, 0.28);
  put(place(a, "basket2", 0.22), -4.7, -2.3, 0.2, 0.73);
  put(place(a, "plant2", 0.84), 4.6, -6.4, 0.5, 0.28);

  // ---------- L3 midground down the street: stalls, cart + donkey, horse, barrels, people-less bustle ----------
  put(place(a, "stallA", 2.6), -3.6, -9.5, Math.PI / 2);
  put(place(a, "stallB", 2.6), 3.6, -13.5, -Math.PI / 2);
  put(place(a, "stallsMany", 2.4, { boost: 1.05 }), -2.8, -18.5, 0.4);
  put(place(a, "pergola", 2.8), 3.6, -21, 0);
  const cart = put(place(a, "cart", 2.0), 1.4, -12.5, 0.15);
  void cart;
  put(place(a, "donkey", 1.3), 1.0, -14.6, 0.2);
  put(place(a, "brokenCart", 1.0), -2.6, -23, 1.2);
  put(place(a, "horse", 1.65), 2.2, -23.5, -0.9);
  for (let k = 0; k < 4; k++) put(place(a, "wineBarrel", 0.87), 4.4 + 0.5 * (k % 2), -10.8 - 0.6 * k, k, 0.28);
  for (let k = 0; k < 6; k++) {
    const am = makeAmphora(0.9 + 0.1 * hash(k, 71), terra(400 + k)); am.position.set(-4.4 + 0.3 * (k % 2), 0.3, -11.6 - 0.4 * k); am.rotation.set(0, k, 0.1); root.add(am);
  }
  put(place(a, "potsStack", 0.75), -4.3, -15.0, 0.4, 0.28);
  put(place(a, "pedestal", 1.1, { tint: "#fff4e6" }), 4.6, -7.6, 0.2, 0.28);
  put(place(a, "bust", 0.52, { tint: "#fffaf2" }), 4.6, -7.6, -0.6, 1.38);
  put(place(a, "hay", 0.8), 0.4, -16.5, 1.1);
  put(place(a, "crate2", 0.46), 2.4, -11.5, 0.7);

  // dog asleep in the shade of the left awning, pigeons on the grain
  const dog = put(place(a, "dog", 0.5), -3.0, -7.0, 1.3); dog.rotation.z = Math.PI / 2 * 0.9; dog.position.y = 0.17;
  const pgBody = new THREE.MeshStandardMaterial({ color: "#8a8e9a", roughness: 0.7 }), pgHead = new THREE.MeshStandardMaterial({ color: "#5a6a7a", roughness: 0.6 });
  const pigeons: { g: THREE.Group; ph: number }[] = [];
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), pgBody); b.scale.set(0.8, 0.8, 1.5); b.position.y = 0.11; g.add(b);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), pgHead); h.position.set(0, 0.2, 0.12); g.add(h);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.12), pgHead); tl.position.set(0, 0.1, -0.16); g.add(tl);
    g.position.set(-2.4 - hash(i, 81) * 0.9, 0, -5.0 - hash(i, 82) * 1.5); g.rotation.y = hash(i, 83) * 6.28;
    g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.castShadow = true; });
    root.add(g); pigeons.push({ g, ph: hash(i, 84) * 10 });
  }

  // ---------- atmosphere: haze cards, a sun shaft between the awnings, dust, smoke, flies ----------
  const fogCards = [makeFogCard(40, 10, "#f2e4c8", 0.22, 1.7), makeFogCard(60, 18, "#eadcc4", 0.3, 3.9), makeFogCard(90, 26, "#e4dccc", 0.35, 6.1)];
  fogCards[0].position.set(0, 3, -18); fogCards[1].position.set(0, 6, -34); fogCards[2].position.set(0, 9, -62);
  fogCards.forEach((f) => root.add(f));
  const beams: THREE.Mesh[] = [];
  for (const [x, z, k] of [[-1.2, -7.5, 0.18], [1.0, -15, 0.15], [-0.5, -21, 0.14]] as const) {
    const to = V(x, 0, z), from = to.clone().addScaledVector(SUN_DIR, 30);
    const b = makeBeam(from, to, 0.8, 1.6, "#fff0d0", k, { soft: 1.4, floor: 0.6, noise: 0.8, endFade: 0.4 }); beams.push(b); root.add(b);
  }
  const dust = new Particles({ count: 1400, box: [V(-5, 0.1, -16), V(5, 5, 2)], vel: [0.12, 0.04, 0.06], jit: [0.06, 0.04, 0.04], size: 0.011, sizeJit: 0.5, near: 1.5,
    color: "#fff0cc", opacity: 0.45, mode: "dot", wobble: 0.16, additive: true, seed: 41 });
  const smoke = new Particles({ count: 260, box: [V(-3.0, 0.6, -4.7), V(-2.5, 4.0, -4.1)], vel: [0.12, 0.55, 0.0], jit: [0.08, 0.15, 0.06], size: 0.08, sizeJit: 0.6,
    color: "#b8ae9e", opacity: 0.12, mode: "speck", wobble: 0.25, additive: false, seed: 43, grow: 3, yFade: 1 });
  const embers = new Particles({ count: 60, box: [V(-2.95, 0.55, -4.6), V(-2.55, 1.6, -4.2)], vel: [0, 0.7, 0], jit: [0.1, 0.2, 0.1], size: 0.015, sizeJit: 0.5,
    color: "#ffb050", opacity: 1, mode: "dot", wobble: 0.08, additive: true, seed: 45, flicker: 0.6 });
  const flies = new Particles({ count: 40, box: [V(-3.6, 0.9, -6.0), V(-2.6, 1.6, -4.6)], vel: [0, 0, 0], size: 0.012, color: "#1a1410", opacity: 0.9, mode: "speck", wobble: 0.35, additive: false, seed: 47 });
  const chaff = new Particles({ count: 300, box: [V(-4, 0.02, -10), V(4, 0.5, 4)], vel: [0.5, 0.02, 0.15], jit: [0.2, 0.03, 0.1], size: 0.014, sizeJit: 0.5,
    color: "#c8a868", opacity: 0.6, mode: "speck", wobble: 0.1, additive: false, seed: 49 });
  root.add(dust.mesh, smoke.mesh, embers.mesh, flies.mesh, chaff.mesh);

  const hero = new HeroRig(root, 1.5, 0.5);
  const tmp = new THREE.Vector3(), heroPos = new THREE.Vector3();
  const clothBase = cloths.map((c) => (c.geometry.attributes.position.array as Float32Array).slice());
  void eachMat; void placeReal;

  return {
    root, fog, bloom: { intensity: 0.5, threshold: 0.9, radius: 0.6 }, exposure: 1.0,
    update(t, cam) {
      // card light: hot white sun from above-right, warm stone bounce from below, blue sky rim on the left
      CHAR.uCharTint.value.set(1.0, 0.96, 0.9); CHAR.uCharShade.value = 0.88; CHAR.uGrad.value = 0.06; CHAR.uBodyGrad.value = 0.14;
      CHAR.uSideTint.value.set(0.86, 0.9, 1.0);
      RIM.uRimL.value.set(0.1, 0.14, 0.22); RIM.uRimR.value.set(0.42, 0.32, 0.18); RIM.uRimW.value = 1;
      RIM.uTopTint.value.set(1.04, 1.0, 0.95); RIM.uBotTint.value.set(0.96, 0.88, 0.8);

      // hero walks toward the camera; slows near the amphora stall while he gestures at it
      const k = smoother(t / 6);
      const hz = lerp(WALK0, WALK1, k);
      heroPos.set(HX, 0, hz);
      const walk = 1 - 0.55 * smooth((t - 2.2) / 0.6) * (1 - smooth((t - 4.6) / 0.6));

      // camera: tracks back with him, a touch higher and wider at the end, slight drift and roll
      cam.fov = lerp(36, 38, k); cam.near = 0.12; cam.far = 700; cam.updateProjectionMatrix();
      cam.position.set(lerp(0.9, 0.7, k) + 0.03 * Math.sin(t * 0.8), lerp(1.5, 1.62, k) + 0.015 * Math.sin(t * 1.3), hz + lerp(5.0, 5.6, k));
      tmp.set(lerp(0.75, 0.55, k), lerp(1.55, 1.5, k), hz - 6);
      cam.lookAt(tmp);
      cam.rotateZ(lerp(-0.012, 0.01, k));

      sun.position.copy(SUN_DIR).multiplyScalar(60).add(V(0, 0, hz - 6)); sun.target.position.set(0, 0, hz - 6);

      // gesture: looks right at the amphorae from ~1.4 s, raises the open palm 1.9-4.8 s, then back to camera
      const lookR = smooth((t - 1.2) / 0.5) * (1 - smooth((t - 4.9) / 0.5));
      const look = lerp(0.1, 0.75, lookR);
      const arm = smooth((t - 1.8) / 0.6) * (1 - smooth((t - 4.7) / 0.6));
      const tap = arm > 0.9 ? Math.max(0, Math.sin(t * 5.5)) * 0.6 : 0;
      const expr = t < 1.6 ? "smile" : t < 4.9 ? "wow" : "grin";
      const blink = blinkAt(t, 3, 0.8);
      const tq = Math.round(t * 12.5) / 12.5;
      hero.update(heroPos, cam, `ro_${tq}_${look.toFixed(2)}_${arm.toFixed(2)}_${tap.toFixed(1)}_${walk.toFixed(2)}_${expr}_${blink}`,
        (p) => drawWorldHero(p, { outfit: "roman", t: tq, walk, look, arm, tap, blink, expr, light: -Math.PI * 0.62, scarfDir: -1 }));

      // pigeons peck, cloth sways, fire flickers
      for (const pg of pigeons) { const h = pg.g.children[1]; h.position.y = 0.2 - 0.09 * Math.max(0, Math.sin(t * 4 + pg.ph)); h.position.z = 0.12 + 0.04 * Math.max(0, Math.sin(t * 4 + pg.ph)); }
      cloths.forEach((c, i) => {
        const pa = c.geometry.attributes.position.array as Float32Array, b = clothBase[i];
        for (let j = 0; j < pa.length; j += 3) pa[j + 2] = b[j + 2] + 0.05 * Math.sin(b[j] * 3 + t * 2.2 + i) * (0.45 - b[j + 1]);
        c.geometry.attributes.position.needsUpdate = true;
      });
      const fl = 0.85 + 0.15 * Math.sin(t * 13) * Math.sin(t * 7.1 + 1);
      fireL.intensity = 6 * fl; lampL.intensity = 3.5 * (0.92 + 0.08 * Math.sin(t * 11));
      for (const l of shopLights) l.intensity = 5 * (0.9 + 0.1 * Math.sin(t * 9 + l.position.z));
      for (const b of beams) (b.material as THREE.ShaderMaterial).uniforms.uTime.value = t;
      fogCards.forEach((f) => ((f.material as THREE.ShaderMaterial).uniforms.uTime.value = t));
      dust.set(t, fog); smoke.set(t, fog); embers.set(t, fog); flies.set(t, fog); chaff.set(t, fog);
      return { focus: heroPos.clone().add(V(0.3, 1.45, 0)), cInf: 9 };
    },
  };
}
