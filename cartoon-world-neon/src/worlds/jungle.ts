// World 1: humid jungle. The camera glides through big foreground leaves and hanging lianas toward the hero (bush hat,
// pack, machete) in a small clearing among roots and ferns; sun shafts cut down through the canopy behind him, pollen
// and insects drift in the light, mist layers separate the planes. Layout: hero at the origin facing +Z (camera side).
import * as THREE from "three";
import {
  World, WAssets, place, placeSub, HeroRig, makeSky, makeBeam, Particles, makeFogCard, RIM, blinkAt,
  smoother, smooth, lerp, clamp01, hash,
} from "../kit/worldsKit";
import { drawWorldHero } from "../kit/heroWorlds";
import { CHAR } from "../kit/shade";
import { NOINK } from "../kit/ink";

export const JUNGLE_MODELS = [
  "jtreeA", "jtreeB", "jtreeC", "jtreeD", "jtreeE", "palmB", "palmC", "palmD", "bamboo", "taro", "monsteraA", "monsteraB", "jplantA",
  "jleafB", "vine", "vineBranch", "islandTree1", "islandTree2", "pachira", "calathea", "anthurium", "fern", "roots1", "roots2",
  "deadTrunk", "shrub2", "mossRocks", "mossRocks2", "nettle", "stump",
];
export const JUNGLE_TEX = ["leavesDiff", "leavesNor", "mudLeavesDiff", "mudLeavesNor"];

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export function makeJungle(a: WAssets): World {
  const root = new THREE.Group();
  const fog = new THREE.Fog("#78a890", 12, 115);
  const SUN_DIR = V(-0.58, 0.72, -0.38).normalize(); // toward the sun: high, upper left, a little behind: shafts cross the frame

  root.add(makeSky({ bot: "#a6d2b2", mid: "#7fbb9c", top: "#4f9482", sun: "#fff1c4", sunDir: SUN_DIR, sunSize: 2.5, sunK: 1.4 }));

  // ---------- light ----------
  const hemi = new THREE.HemisphereLight("#d8f5c4", "#4a4024", 1.45);
  const sun = new THREE.DirectionalLight("#ffe0a0", 4.6);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 90 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  const fill = new THREE.DirectionalLight("#c8ecff", 0.9); // sky bounce from the camera side
  fill.position.set(-4, 6, 12);
  root.add(hemi, sun, sun.target, fill);

  // ---------- ground ----------
  const gmat = new THREE.MeshStandardMaterial({ map: a.tex.leavesDiff, normalMap: a.tex.leavesNor, roughness: 0.92, color: "#e6dcae" });
  gmat.normalScale.set(1.2, 1.2);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 160, 1, 1), gmat);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  root.add(ground);
  const mud = new THREE.Mesh(new THREE.CircleGeometry(3.2, 48), new THREE.MeshStandardMaterial({ map: a.tex.mudLeavesDiff, normalMap: a.tex.mudLeavesNor, roughness: 0.7, color: "#a89a80", polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  mud.rotation.x = -Math.PI / 2; mud.position.set(0.2, 0.004, 0.4); mud.receiveShadow = true;
  root.add(mud);

  const put = (g: THREE.Object3D, x: number, z: number, ry = 0, y = 0) => { g.position.set(x, y, z); g.rotation.y = ry; root.add(g); return g; };

  // ---------- background: tall rainforest trees, palms, bamboo, bushy fill ----------
  const bigTrees: [string, number, number, number, number][] = [
    ["jtreeA", -6.5, -7.5, 19, 0.3], ["jtreeB", 5.8, -9.5, 21, 1.9], ["jtreeD", -13, -15, 23, 2.6], ["jtreeC", 12.5, -17, 22, 0.8],
    ["jtreeE", -2.5, -21, 24, 4.1], ["jtreeA", 19, -9, 20, 3.3], ["jtreeB", -19, -6, 19, 5.2], ["jtreeD", 3.5, -28, 25, 1.1],
    ["jtreeC", -26, -22, 22, 2.2], ["jtreeE", 25, -24, 23, 0.4], ["jtreeA", 9.5, -3.5, 18, 2.7], ["jtreeD", -10, 2, 20, 1.5],
  ];
  for (const [k, x, z, h, r] of bigTrees) put(place(a, k, h, { boost: 1.05 }), x, z, r);
  const palms: [string, number, number, number, number][] = [
    ["palmB", -4.2, -4.6, 7.5, 0.5], ["palmD", 3.6, -5.8, 8.5, 2.0], ["palmC", -9, -10.5, 9, 1.0], ["palmB", 8.8, -12, 10, 3.0],
    ["palmD", -15, -12, 9.5, 4.2], ["palmC", 15, -6, 8, 5.4],
  ];
  for (const [k, x, z, h, r] of palms) put(place(a, k, h), x, z, r);
  for (const [x, z, h, r] of [[-7.5, -3.2, 6.5, 0.2], [7.2, -6.8, 7.5, 1.3], [-11.5, -8.5, 8, 2.1], [13.5, -11.5, 8.5, 0.6]] as const)
    put(place(a, "bamboo", h, { boost: 0.95 }), x, z, r);
  for (const [k, x, z, h, r] of [["islandTree1", -2.8, -12, 7.5, 0.3], ["islandTree2", 4.8, -14.5, 7, 1.7], ["islandTree1", 11, -20, 9, 2.4], ["islandTree2", -9, -19, 8, 3.6]] as const)
    put(place(a, k, h, { tint: "#d8f0c8" }), x, z, r);
  // understory bands
  for (let i = 0; i < 14; i++) {
    const x = -14 + i * 2.1 + hash(i, 2) * 1.2, z = -5.5 - hash(i, 3) * 5;
    put(placeSub(a, "shrub2", ["shrub_02_a", "shrub_02_b", "shrub_02_c", "shrub_02_d"][i % 4], 1.6 + hash(i, 4) * 1.2, { tint: "#cfe8b0" }), x, z, hash(i, 5) * 6);
  }
  for (let i = 0; i < 6; i++) put(placeSub(a, "pachira", ["bark_", "leaves_"].map((p) => "pachira_aquatica_01_" + p + "abcd"[i % 4]), 3.2 + hash(i, 7) * 1.5), -9 + i * 3.6, -4 - hash(i, 8) * 2.5, hash(i, 9) * 6);

  // ---------- midground: clearing around the hero ----------
  put(place(a, "roots1", 1.05, { tint: "#e8dcc0" }), -2.7, -2.9, 0.4);
  put(place(a, "roots2", 0.25, { tint: "#d6c8a8" }), 1.6, -1.2, 2.2);
  put(place(a, "deadTrunk", 1.05, { tint: "#cdbf9e" }), -3.4, 0.6, -0.5);
  put(place(a, "stump", 0.75), 3.3, -2.6, 1.2);
  for (const [r, x, z, h, ry] of [["rock_moss_set_01_rock02", 2.6, 0.4, 0.75, 0.3], ["rock_moss_set_01_rock05", -2.2, 2.3, 0.5, 1.4], ["rock_moss_set_02_rock12", 3.6, -1.0, 0.9, 2.0], ["rock_moss_set_02_rock09", -4.2, -1.8, 1.1, 0.8]] as const)
    put(placeSub(a, r.startsWith("rock_moss_set_01") ? "mossRocks" : "mossRocks2", r, h), x, z, ry);
  const ferns: [number, number, number][] = [[-1.4, 1.2, 1.0], [1.5, 1.6, 1.1], [-2.6, -0.4, 1.3], [2.3, -1.6, 1.2], [0.6, -1.8, 1.0], [-0.6, 2.6, 0.8], [3.6, 1.8, 1.3], [-3.8, 1.6, 1.2], [4.6, -0.2, 1.4]];
  ferns.forEach(([x, z, h], i) => put(placeSub(a, "fern", ["fern_02_a", "fern_02_b", "fern_02_c", "fern_02_d"][i % 4], h * 0.9), x, z, hash(i, 11) * 6));
  [[2.0, 2.4, 0.8], [-2.9, 3.1, 0.7], [1.0, -2.6, 0.9]].forEach(([x, z, h], i) => put(placeSub(a, "calathea", ["calathea_orbifolia_01_a", "calathea_orbifolia_01_c", "calathea_orbifolia_01_e"][i], h), x, z, i * 2));
  [[-1.9, 2.0, 0.75], [3.0, 3.0, 0.7]].forEach(([x, z, h], i) => put(placeSub(a, "anthurium", ["anthurium_botany_01_a", "anthurium_botany_01_c"][i], h), x, z, i * 1.7));
  [[0.9, 1.3, 0.7], [-0.9, -0.9, 0.9], [4.2, 2.6, 0.8]].forEach(([x, z, h], i) => put(placeSub(a, "nettle", ["nettle_plant_tall_a", "nettle_plant_medium_a", "nettle_plant_tall_b"][i], h), x, z, i));
  put(place(a, "taro", 2.3), -4.9, -1.0, 0.6);
  put(place(a, "taro", 2.0), 5.1, -2.4, 2.4);
  put(place(a, "jplantA", 1.3), 2.9, 2.0, 1.0);
  put(place(a, "monsteraB", 1.6), -3.6, -3.0, 0.7);

  // ---------- foreground the camera glides through (all of it is behind the camera by ~2.6 s) ----------
  const fg: THREE.Object3D[] = [];
  fg.push(put(place(a, "monsteraA", 2.5), -2.0, 10.3, 0.9));
  fg.push(put(place(a, "taro", 2.5), 1.7, 10.9, 4.0));
  fg.push(put(place(a, "monsteraB", 1.8), 1.0, 9.3, 2.6));
  fg.push(put(place(a, "jplantA", 1.5), -1.3, 9.0, 2.0));
  fg.push(put(placeSub(a, "fern", "fern_02_d", 1.3), -0.5, 11.2, 1.3));
  // end-frame corners (low, at the edges of the last shot)
  put(placeSub(a, "fern", "fern_02_b", 1.0), -1.25, 5.9, 0.3);
  put(placeSub(a, "calathea", "calathea_orbifolia_01_b", 0.7), 2.35, 5.7, 1.1);
  put(place(a, "jleafB", 1.7), 3.6, 6.4, 5.1);
  put(place(a, "monsteraA", 2.0), -3.3, 6.8, 3.3);

  // stylised leaves glow a little where the sun comes through (fake subsurface)
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    for (const mm of (Array.isArray(m.material) ? m.material : [m.material]) as THREE.MeshStandardMaterial[]) {
      if (!mm.emissive || mm.userData.glow) continue;
      const n = mm.name.toLowerCase();
      if (/tiny_treats|atlas|leaf|leaves|green|foliage/.test(n) || /pachira_aquatica_01_leaves/.test(n)) {
        mm.emissive.copy(mm.color).multiplyScalar(0.22); mm.emissiveMap = mm.map ?? null; mm.userData.glow = 1;
      }
    }
  });

  // ---------- lianas: hanging woody vines with leaf curtains ----------
  const liana = new THREE.MeshStandardMaterial({ color: "#5b4a30", roughness: 0.85 });
  const lianas: [THREE.Vector3[], number][] = [
    [[V(-2.2, 15, 3.2), V(-1.7, 9, 3.4), V(-1.3, 4.6, 3.6), V(-0.8, 3.9, 3.7), V(-0.4, 4.4, 3.6)], 0.045],
    [[V(1.9, 15, 5.2), V(1.5, 8, 5.0), V(1.25, 5.2, 4.9), V(1.4, 4.5, 4.9)], 0.04],
    [[V(-6.5, 14, -7.5), V(-4, 7.5, -5.4), V(-1.2, 6.2, -4.2), V(2.5, 7.8, -6.5), V(5.8, 13, -9.5)], 0.07],
    [[V(-0.6, 15, 0.9), V(-0.4, 9, 0.6), V(-0.2, 6.4, 0.5)], 0.035],
    [[V(3.2, 15, 1.6), V(3.4, 10, 1.4), V(3.7, 5.8, 1.2), V(3.5, 4.9, 1.2)], 0.05],
    [[V(-5.6, 14, 1.0), V(-5.0, 8, 1.4), V(-4.6, 4.2, 1.7), V(-4.2, 2.6, 1.8), V(-4.8, 1.9, 1.9)], 0.06],
  ];
  lianas.forEach(([pts, r], i) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, r, 7), liana);
    m.castShadow = true; root.add(m);
    // leaf clusters along the lower half of each liana
    for (let k = 0; k < 5; k++) {
      const u = 0.35 + k * 0.13 + hash(i * 7 + k, 13) * 0.05;
      if (u > 0.97) break;
      const p = curve.getPointAt(u);
      const g = place(a, k % 2 ? "vine" : "vineBranch", 0.9 + hash(i + k, 14) * 0.6);
      g.position.copy(p).add(V(0, -0.4, 0)); g.rotation.y = hash(i * 3 + k, 15) * 6.2;
      root.add(g);
    }
  });

  // ---------- atmosphere: sun shafts, mist layers, pollen, insects ----------
  const beams: THREE.Mesh[] = [];
  const shafts: [number, number, number, number, number][] = [ // ground target x, z, r0, r1, intensity
    [1.9, -2.6, 0.22, 0.6, 0.26], [-0.6, -5.5, 0.35, 0.9, 0.24], [3.6, -7.5, 0.25, 0.7, 0.22], [-3.5, -9, 0.45, 1.1, 0.2],
    [0.9, -1.2, 0.15, 0.42, 0.16], [5.8, -4.2, 0.3, 0.8, 0.2], [-5.2, -3.6, 0.25, 0.65, 0.16], [1.8, -12, 0.5, 1.3, 0.2], [7.5, -10, 0.4, 1.0, 0.18]
  ];
  for (const [x, z, r0, r1, k] of shafts) {
    const to = V(x, 0, z), from = to.clone().addScaledVector(SUN_DIR, 26);
    const b = makeBeam(from, to, r0, r1, "#ffe2a0", k * 2.4, { soft: 1.3, floor: 0.9, noise: 0.85, endFade: 0.35 });
    beams.push(b); root.add(b);
  }
  const fogCards = [
    makeFogCard(46, 10, "#a8d4b0", 0.22, 1.3), makeFogCard(60, 14, "#98c8a6", 0.28, 4.1), makeFogCard(80, 20, "#8cc09e", 0.34, 7.7),
    makeFogCard(26, 3.2, "#dcefd2", 0.18, 2.2),
  ];
  fogCards[0].position.set(0, 3.5, -9.5); fogCards[1].position.set(0, 5, -14); fogCards[2].position.set(0, 7, -24); fogCards[3].position.set(0, 0.9, -3.2);
  fogCards.forEach((f) => root.add(f));
  const pollen = new Particles({ count: 900, box: [V(-7, 0, -8), V(7, 7, 9)], vel: [0.05, 0.035, 0.02], jit: [0.03, 0.03, 0.03], size: 0.022, sizeJit: 0.5,
    color: "#fff2c0", opacity: 0.85, mode: "dot", wobble: 0.22, additive: true, seed: 5 });
  const insects = new Particles({ count: 34, box: [V(-4, 0.4, -4), V(4, 3.2, 5)], vel: [0.0, 0.0, 0.0], size: 0.018, sizeJit: 0.3,
    color: "#20261a", opacity: 0.9, mode: "speck", wobble: 0.9, additive: false, seed: 9, flicker: 0.0 });
  const gnats = new Particles({ count: 60, box: [V(1.0, 1.0, -3.5), V(3.4, 3.4, -1.5)], vel: [0, 0, 0], size: 0.012, sizeJit: 0.3,
    color: "#fff6d0", opacity: 0.9, mode: "dot", wobble: 0.55, additive: true, seed: 12, flicker: 0.6 });
  root.add(pollen.mesh, insects.mesh, gnats.mesh);

  // ---------- butterfly (azure morpho, the hero's colour) ----------
  const wingTex = (() => {
    const c = document.createElement("canvas"); c.width = 256; c.height = 256;
    const g = c.getContext("2d")!;
    g.translate(0, 128);
    const grad = g.createLinearGradient(0, 0, 240, 0); grad.addColorStop(0, "#0a5fa8"); grad.addColorStop(0.6, "#1bb3ff"); grad.addColorStop(1, "#7fe0ff");
    g.fillStyle = grad; g.strokeStyle = "#141018"; g.lineWidth = 14;
    g.beginPath(); g.moveTo(4, -6); g.bezierCurveTo(60, -120, 210, -120, 236, -60); g.bezierCurveTo(250, -20, 180, 10, 150, 14);
    g.bezierCurveTo(200, 40, 190, 110, 120, 112); g.bezierCurveTo(60, 112, 20, 50, 4, 8); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#141018"; g.beginPath(); g.arc(196, -70, 9, 0, 6.3); g.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const wingMat = new THREE.MeshBasicMaterial({ map: wingTex, alphaTest: 0.5, side: THREE.DoubleSide, toneMapped: true });
  wingMat.color.setScalar(1.15);
  const flies = [0, 1].map(() => {
    const b = new THREE.Group();
    const geo = new THREE.PlaneGeometry(0.16, 0.16); geo.translate(0.08, 0, 0);
    const wl = new THREE.Mesh(geo, wingMat), wr = new THREE.Mesh(geo, wingMat);
    wr.scale.x = -1;
    const pl = new THREE.Group(), pr = new THREE.Group(); pl.add(wl); pr.add(wr);
    b.add(pl, pr); b.layers.enableAll(); pl.traverse((o) => o.layers.set(NOINK)); pr.traverse((o) => o.layers.set(NOINK));
    root.add(b);
    return { b, pl, pr };
  });

  const hero = new HeroRig(root, 1.6, 0.55);
  const tmp = new THREE.Vector3();

  return {
    root, fog, bloom: { intensity: 0.6, threshold: 0.86, radius: 0.7 }, exposure: 1.02,
    update(t, cam) {
      // card light: warm-green jungle key from behind, cool sky fill
      CHAR.uCharTint.value.set(1.0, 0.99, 0.9); CHAR.uCharShade.value = 0.9; CHAR.uGrad.value = 0.06; CHAR.uBodyGrad.value = 0.16;
      CHAR.uSideTint.value.set(0.86, 0.95, 0.92);
      RIM.uRimL.value.set(0.34, 0.26, 0.1); RIM.uRimR.value.set(0.0, 0.05, 0.03); RIM.uRimW.value = 1;
      RIM.uTopTint.value.set(1.02, 1.0, 0.94); RIM.uBotTint.value.set(0.86, 0.92, 0.84);

      // camera: through the leaves (8 s), then a slow settle
      const k = 1 - Math.pow(1 - clamp01(t / 7.8), 2.3); // already moving at the cut, quick through the leaves, slow settle
      cam.fov = lerp(44, 36, smooth(t / 8)); cam.near = 0.12; cam.far = 600; cam.updateProjectionMatrix();
      cam.position.set(lerp(-0.9, 0.85, k) + 0.06 * Math.sin(t * 0.9), lerp(1.0, 1.4, k) + 0.03 * Math.sin(t * 1.3 + 1), lerp(12.2, 4.4, k));
      tmp.set(lerp(-0.2, -0.15, k), lerp(1.55, 1.28, k), 0);
      cam.lookAt(tmp);
      cam.rotateZ(0.025 * Math.sin(t * 0.7) - 0.02 * (1 - k));

      sun.position.copy(SUN_DIR).multiplyScalar(40); sun.target.position.set(0, 0, -3);

      // hero: wary look off-screen, turns to us, raises the machete, glances at the light
      const look = lerp(lerp(-0.55, 0.1, smooth((t - 2.3) / 0.6)), 0.5, smooth((t - 6.0) / 0.5));
      const arm = smooth((t - 3.4) / 0.7) - 0.15 * smooth((t - 6.6) / 0.8);
      const expr = t < 2.3 ? "focus" : t < 3.4 ? "smug" : "grin";
      const blink = blinkAt(t, 3, 1.1);
      const pos = V(0, 0, 0);
      const tq = Math.round(t * 12.5) / 12.5;
      hero.update(pos, cam, `jg_${tq}_${look.toFixed(2)}_${arm.toFixed(2)}_${expr}_${blink}`,
        (p) => drawWorldHero(p, { outfit: "jungle", t: tq, look, arm, blink, expr, light: -Math.PI * 0.25 }));

      // atmosphere
      for (const b of beams) (b.material as THREE.ShaderMaterial).uniforms.uTime.value = t;
      fogCards.forEach((f) => ((f.material as THREE.ShaderMaterial).uniforms.uTime.value = t));
      pollen.set(t, fog); insects.set(t, fog); gnats.set(t, fog);

      flies.forEach((f, i) => {
        const u = t * (0.32 + i * 0.07) + i * 2.1;
        f.b.position.set(-1.6 + i * 3.6 + 1.3 * Math.sin(u * 1.3), 1.5 + i * 0.5 + 0.35 * Math.sin(u * 2.7), 1.6 - i * 2.8 + 0.9 * Math.cos(u));
        f.b.rotation.set(0.3, u * 1.3 + i, 0.15 * Math.sin(u * 3));
        const flap = 0.15 + 1.05 * Math.abs(Math.sin(t * 11 + i * 1.7));
        f.pl.rotation.y = flap; f.pr.rotation.y = -flap;
      });
      void clamp01;
      return { focus: V(0, 1.45, 0), cInf: lerp(9, 11, k) };
    },
  };
}
