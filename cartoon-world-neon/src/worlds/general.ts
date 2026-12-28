// World 2: the general and his tank. Golden-hour proving ground in front of an open hangar: the hero in a peaked cap,
// shoulder boards and medals stands by a real tank and explains it with a pointer; around them sandbag lines, crates,
// barrels, a second tank, a radar, a helicopter, flood lights cutting beams through the dust, a sweeping searchlight.
// Layout: hero at (-1.25, 0, 0.9), tank_green centred at (2.5, 0, -1.0), hangar facade at z = -10.
import * as THREE from "three";
import {
  World, WAssets, place, placeSub, buildFacade, HeroRig, makeSky, makeBeam, aimBeam, Particles, makeFogCard, makeHalo, RIM, blinkAt,
  smoother, smooth, lerp, hash,
} from "../kit/worldsKit";
import { drawWorldHero, speechViseme } from "../kit/heroWorlds";
import { CHAR } from "../kit/shade";
import { cloudHD } from "../kit/paint";
import { NOINK } from "../kit/ink";

export const GENERAL_MODELS = [
  "tankGreen", "tankTan", "tankOlive", "sackTrench", "sackSmall", "tent", "searchlightPP", "radar", "heli", "floodLights", "searchlight",
  "milCrate", "oldCrate", "ammoBox", "jerrycan", "barrel1", "barrel3", "generator", "coveredCar", "fence", "tyre", "hangLamp", "barrier2",
  "cementBag", "lpg", "radio", "toolCart", "crate2", "compressor", "factory",
];
export const GENERAL_TEX = ["sandDiff", "sandNor", "dryDiff", "dryNor", "concDiff", "concNor"];

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export function makeGeneral(a: WAssets): World {
  const root = new THREE.Group();
  const fog = new THREE.Fog("#d9a27a", 18, 120);
  const SUN_DIR = V(-0.78, 0.4, 0.32).normalize(); // low golden sun from the left: warm side light, long shadows to the right

  root.add(makeSky({ bot: "#ffc285", mid: "#ef9a6a", top: "#5b5f9c", sun: "#ffd9a0", sunDir: SUN_DIR, sunSize: 3, sunK: 1.6 }));

  // ---------- light ----------
  const hemi = new THREE.HemisphereLight("#b4b8ec", "#8a6a50", 0.8);
  const sun = new THREE.DirectionalLight("#ffbe78", 5.6);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 120 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  const fill = new THREE.DirectionalLight("#9fb8ff", 0.75); fill.position.set(6, 5, 14);
  root.add(hemi, sun, sun.target, fill);

  // ---------- ground: gravel field + concrete apron in front of the hangar ----------
  a.tex.dryDiff.repeat.set(70, 70); a.tex.dryNor.repeat.set(70, 70);
  const gmat = new THREE.MeshStandardMaterial({ map: a.tex.dryDiff, normalMap: a.tex.dryNor, roughness: 0.95, color: "#ece2d6" });
  gmat.normalScale.set(0.6, 0.6);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), gmat);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; root.add(ground);
  const cmat = new THREE.MeshStandardMaterial({ map: a.tex.concDiff, normalMap: a.tex.concNor, roughness: 0.85, color: "#e8d8c6", polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  (cmat.map as THREE.Texture).repeat.set(5, 2);
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(30, 9), cmat);
  apron.rotation.x = -Math.PI / 2; apron.position.set(0, 0.004, -5.6); apron.receiveShadow = true; root.add(apron);
  // tank tracks pressed into the gravel (multiply decal)
  const trackTex = (() => {
    const c = document.createElement("canvas"); c.width = 64; c.height = 512;
    const g = c.getContext("2d")!; g.fillStyle = "#ffffff"; g.fillRect(0, 0, 64, 512);
    g.fillStyle = "#b39a84"; g.fillRect(6, 0, 52, 512);
    g.fillStyle = "#8f7866"; for (let y = 0; y < 512; y += 22) g.fillRect(8, y, 48, 9);
    const t = new THREE.CanvasTexture(c); t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 6); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const trackMat = new THREE.MeshBasicMaterial({ map: trackTex, transparent: false, depthWrite: false, blending: THREE.MultiplyBlending, premultipliedAlpha: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  for (const off of [-1.35, 1.35]) {
    const tr = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 26), trackMat);
    tr.rotation.set(-Math.PI / 2, 0, 0.93 - Math.PI / 2 + Math.PI / 2);
    const dir = V(-Math.cos(0.93), 0, Math.sin(0.93)); const side = V(dir.z, 0, -dir.x);
    tr.position.set(2.5, 0.01, -1.0).addScaledVector(dir, -11).addScaledVector(side, off);
    tr.rotation.set(-Math.PI / 2, 0, Math.atan2(dir.x, dir.z));
    root.add(tr);
  }

  const put = (g: THREE.Object3D, x: number, z: number, ry = 0, y = 0) => { g.position.set(x, y, z); g.rotation.y = ry; root.add(g); return g; };

  // ---------- hangar: modular brick factory facade, open double garage with a lit interior ----------
  const kit = a.models.factory;
  if (kit) {
    const row0 = ["wall_window_tall_large_01", "wall_door_garage_double_01", "wall_standard_standard_01", "wall_window_tall_large_02", "wall_door_centered_large_01", "wall_window_tall_large_03", "wall_window_tall_large_04"];
    const row1 = ["wall_window_tall_large_04", "wall_window_tall_large_05", "wall_window_tall_large_06", "wall_window_tall_large_08", "wall_window_tall_large_010", "wall_window_tall_large_01", "wall_window_tall_large_02", "wall_window_tall_large_03", "wall_window_tall_large_05"];
    const warm = new THREE.MeshStandardMaterial({ color: "#3a2a1c", emissive: "#ffb766", emissiveIntensity: 0.9, roughness: 0.3 });
    const dark = new THREE.MeshStandardMaterial({ color: "#2a3240", roughness: 0.15, metalness: 0.4 });
    const fac = buildFacade(kit, {
      floors: [row0, row1],
      inserts: (n) => (n.startsWith("wall_window") ? n.replace("wall_", "") : n === "wall_door_centered_large_01" ? "door_centered_large_01" : null),
      trims: { base: "base_standard_standard_01", cornice: "cornice01_standard_standard_01", crown: "crown_standard_standard_01" },
      glass: (c, f) => ((c * 3 + f * 5) % 4 === 1 ? warm : dark), corniceY: 0, crownY: 0.15,
    });
    fac.position.set(-12, 0, -10); root.add(fac);
    // interior behind the open garage (x -9 .. 0): box with warm lamps and a tank nose
    const inner = new THREE.Mesh(new THREE.BoxGeometry(9.2, 3.2, 9), new THREE.MeshStandardMaterial({ color: "#8a6a4e", roughness: 0.9, side: THREE.BackSide }));
    inner.position.set(-4.5, 1.6, -14.6); inner.receiveShadow = true; root.add(inner);
    // building mass behind the facade (so the roof line is solid from the low camera)
    const mass = new THREE.Mesh(new THREE.BoxGeometry(27, 6.4, 12), new THREE.MeshStandardMaterial({ color: "#7a5642", roughness: 0.9 }));
    mass.position.set(1.5, 3.2, -25.6); root.add(mass);
    for (const x of [-7.0, -2.0]) {
      const l = put(place(a, "hangLamp", 1.1), x, -12.5, 0, 1.9);
      void l;
      const pl = new THREE.PointLight("#ffc27a", 30, 10, 1.4); pl.position.set(x, 2.4, -12.5); root.add(pl);
      const h = makeHalo("#ffc27a", 1.2, 0.8); h.position.set(x, 2.15, -12.4); root.add(h);
    }
    put(place(a, "tankOlive", 2.4), -4.6, -13.4, -Math.PI / 2 + 0.35);
  }

  // ---------- hero tank ----------
  const TANK_POS = V(2.5, 0, -1.0), TANK_RY = 0.93;
  put(place(a, "tankGreen", 2.6, { boost: 1.08 }), TANK_POS.x, TANK_POS.z, TANK_RY);
  put(place(a, "tankTan", 2.3), -9.5, -4.5, 2.35);
  put(place(a, "coveredCar", 0, { boost: 1.0, cut: false }), 9.0, -4.2, -0.6);
  put(place(a, "heli", 3.4), 13.5, -17, 2.4);
  const helipad = new THREE.Mesh(new THREE.CircleGeometry(4.2, 48), new THREE.MeshStandardMaterial({ map: a.tex.concDiff, color: "#d8c8b6", roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  helipad.rotation.x = -Math.PI / 2; helipad.position.set(13.5, 0.005, -17); helipad.receiveShadow = true; root.add(helipad);
  const radar = put(place(a, "radar", 4.2), -15, -15, 0.6);
  put(place(a, "tent", 3.4), -15.5, -5.0, 1.2);

  // ---------- sandbag lines, crates, barrels, fuel, tools ----------
  put(place(a, "sackTrench", 1.05), -5.6, 4.4, 0.45);
  put(place(a, "sackSmall", 0.95), 4.3, 5.6, 0.35);
  put(place(a, "sackTrench", 1.05), 7.6, 3.4, -0.55);
  put(place(a, "sackSmall", 0.95), 10.5, 1.2, -1.2);
  put(place(a, "sackTrench", 1.0), -11.5, 0.5, 1.0);
  put(placeSub(a, "milCrate", "wooden_military_crate", 0.62), -3.4, -1.1, 0.3);
  put(placeSub(a, "milCrate", "wooden_military_crate", 0.62), -3.5, -1.15, 0.28, 0.62);
  put(placeSub(a, "milCrate", "wooden_military_crate", 0.62), -4.6, -0.6, 1.9);
  put(placeSub(a, "ammoBox", "ammo_box", 0.3), -3.2, -0.2, 0.7);
  put(placeSub(a, "ammoBox", "ammo_box", 0.3), -3.55, -0.05, 1.4);
  put(placeSub(a, "oldCrate", "old_military_crate_", 0.55), -6.4, -2.6, 0.5);
  put(placeSub(a, "crate2", "wooden_crate_02", 0.65), -2.2, -3.4, 1.2);
  for (let i = 0; i < 4; i++) put(placeSub(a, "jerrycan", "metal_jerrycan_green", 0.5), 5.4 + i * 0.42, -3.9 + hash(i, 3) * 0.2, 0.1 + hash(i, 4) * 0.3);
  put(place(a, "barrel1", 0.95), -7.4, -6.6, 0.2); put(place(a, "barrel3", 0.95), -6.7, -6.9, 1.0); put(place(a, "barrel1", 0.95), -7.0, -7.6, 2.0);
  put(place(a, "barrel3", 0.95), 6.6, -6.4, 0.5); put(place(a, "barrel3", 0.95), 7.3, -6.0, 2.5);
  put(placeSub(a, "generator", "portable_generator", 0.62), 4.6, -6.2, 2.6);
  put(place(a, "compressor", 1.15), -9.5, -8.4, 1.5);
  put(place(a, "toolCart", 0.95), 8.6, -7.6, 0.9);
  put(place(a, "lpg", 0.65), 9.4, -7.4, 0.3);
  put(place(a, "radio", 0.38), -3.25, -1.05, 0.9, 1.24);
  for (let i = 0; i < 3; i++) put(place(a, "tyre", 0.6), -10.8 + i * 0.05, -9.0, Math.PI / 2, 0.0 + i * 0.17).rotation.set(Math.PI / 2, 0, 0.3 * i);
  for (let i = 0; i < 4; i++) put(place(a, "barrier2", 1.1), 12.5 + i * 1.7, -1.5 - i * 0.6, -0.35);
  put(place(a, "cementBag", 0.2), -4.0, 4.0, 0.6, 0.0);
  // foreground dressing (fills the lower third of the frame)
  put(place(a, "sackTrench", 0.8), -3.6, 1.9, 0.25);
  put(placeSub(a, "ammoBox", "ammo_box", 0.3), -2.4, 1.3, 1.1);
  put(placeSub(a, "jerrycan", "metal_jerrycan_green", 0.5), -2.8, 1.5, 0.4);
  put(placeSub(a, "milCrate", "wooden_military_crate", 0.6), 5.1, 1.7, -0.5);
  put(placeSub(a, "milCrate", "wooden_military_crate", 0.6), 5.2, 1.65, -0.45, 0.6);
  put(place(a, "barrel3", 0.95), 6.0, 1.0, 0.8);
  put(place(a, "tyre", 0.6), 4.3, 2.4, 0.3, 0.08).rotation.set(Math.PI / 2, 0, 0.5);

  // chainlink fence along the right and the back
  const fenceKit = a.models.fence;
  if (fenceKit) {
    const seg = fenceKit.getObjectByName("modular_chainlink_fence_double"), post = fenceKit.getObjectByName("modular_chainlink_fence_post");
    const line = (x0: number, z0: number, ry: number, n: number) => {
      const g = new THREE.Group(); g.position.set(x0, 0, z0); g.rotation.y = ry;
      for (let i = 0; i < n; i++) {
        if (seg) { const s = seg.clone(true); s.position.set(-i * 2, 0, 0); s.rotation.set(0, 0, 0); g.add(s); }
        if (post) { const p = post.clone(true); p.position.set(-i * 2, 0, 0); p.rotation.set(0, 0, 0); g.add(p); }
      }
      g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
      root.add(g);
    };
    line(26, -8, 0, 10); line(-6, -22, 0, 12); line(18, 10, Math.PI / 2 - 0.15, 8);
  }

  // ---------- flood lights on stands, aimed at the tank, beams in the dust ----------
  const floods: { head: THREE.Vector3; aim: THREE.Vector3; beam: THREE.Mesh }[] = [];
  for (const [x, z, ry] of [[6.8, -5.0, -2.5], [-6.6, -5.6, 2.3]] as const) {
    const g = placeSub(a, "floodLights", "flood_lights_standing_double_a", 2.0);
    put(g, x, z, ry);
    const head = V(x, 1.95, z), aim = TANK_POS.clone().add(V(-0.6, 0.6, 1.4));
    const beam = makeBeam(head, aim.clone().addScaledVector(aim.clone().sub(head).normalize(), 2), 0.18, 1.3, "#fff0d0", 0.16, { soft: 1.6, floor: 0.3, noise: 0.7, endFade: 0.8 });
    root.add(beam);
    const h = makeHalo("#fff2d8", 1.4, 1.4); h.position.copy(head).add(aim.clone().sub(head).normalize().multiplyScalar(0.25)); root.add(h);
    const sp = new THREE.SpotLight("#ffe9c8", 4.5, 16, 0.42, 0.6, 1.4); sp.position.copy(head); sp.target.position.copy(aim); root.add(sp, sp.target);
    floods.push({ head, aim, beam });
  }
  // sweeping searchlight in the back (beam into the dusk sky)
  const sl = put(place(a, "searchlightPP", 1.5), -11.5, -12.5, 0.4, 0);
  void sl;
  const slHead = V(-11.5, 1.25, -12.5);
  const skyBeam = makeBeam(slHead, slHead.clone().add(V(10, 40, -12)), 0.25, 3.2, "#fff4dc", 0.2, { soft: 1.0, floor: 0.2, noise: 0.4, endFade: 0.15 });
  root.add(skyBeam);
  const slHalo = makeHalo("#fff4dc", 1.6, 1.6); slHalo.position.copy(slHead).add(V(0.2, 0.3, 0.3)); root.add(slHalo);

  // ---------- golden clouds ----------
  const cmaps = [0, 1, 2, 3].map((k2) => cloudHD(k2 + 10, { lit: "#ffe6c0", mid: "#f6b48c", shade: "#b8889c" }));
  const clouds: THREE.Mesh[] = [];
  for (let i = 0; i < 9; i++) {
    const ang = -1.25 + i * 0.3, d = 230 + (i % 3) * 30;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cmaps[i % 4], transparent: true, depthWrite: false, fog: false, opacity: 0.9 }));
    m.position.set(Math.sin(ang) * d, 26 + (i % 3) * 14, -Math.cos(ang) * d); m.scale.set(110, 46, 1); m.layers.set(NOINK); m.renderOrder = -0.5;
    clouds.push(m); root.add(m);
  }

  // ---------- distant hills, dust, haze ----------
  const hillMat = (c: string) => new THREE.MeshBasicMaterial({ color: c, fog: false });
  for (const [z, c, h, seed] of [[-110, "#b97a72", 14, 1], [-80, "#a66d6a", 9, 2]] as const) {
    const sh = new THREE.Shape(); sh.moveTo(-200, -5);
    for (let i = 0; i <= 80; i++) { const x = -200 + i * 5; sh.lineTo(x, h * (0.45 + 0.35 * Math.sin(x * 0.03 + seed) + 0.2 * Math.sin(x * 0.11 + seed * 3))); }
    sh.lineTo(200, -5); sh.closePath();
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), hillMat(c)); m.position.set(0, 0, z); root.add(m);
  }
  const fogCards = [makeFogCard(70, 8, "#ffcfa0", 0.35, 2.1), makeFogCard(90, 14, "#f2b48a", 0.45, 5.2), makeFogCard(30, 2.5, "#ffe2c0", 0.22, 8.3)];
  fogCards[0].position.set(0, 2.6, -24); fogCards[1].position.set(0, 4, -45); fogCards[2].position.set(1, 0.7, -6.5);
  fogCards.forEach((f) => root.add(f));
  const dust = new Particles({ count: 1400, box: [V(-10, 0, -10), V(10, 6, 8)], vel: [0.25, 0.05, 0.08], jit: [0.08, 0.04, 0.05], size: 0.022, sizeJit: 0.5,
    color: "#ffe0b0", opacity: 0.75, mode: "dot", wobble: 0.15, additive: true, seed: 21 });
  const grit = new Particles({ count: 260, box: [V(-8, 0.05, -4), V(8, 0.9, 7)], vel: [0.9, 0.02, 0.2], jit: [0.3, 0.05, 0.1], size: 0.018, sizeJit: 0.5,
    color: "#7a5a40", opacity: 0.6, mode: "speck", wobble: 0.1, additive: false, seed: 23 });
  root.add(dust.mesh, grit.mesh);

  const hero = new HeroRig(root, 1.6, 0.5);
  const HERO = V(-1.25, 0, 0.9);
  const tmp = new THREE.Vector3();

  return {
    root, fog, bloom: { intensity: 0.65, threshold: 0.85, radius: 0.7 }, exposure: 1.0,
    update(t, cam) {
      CHAR.uCharTint.value.set(1.0, 0.9, 0.76); CHAR.uCharShade.value = 0.9; CHAR.uGrad.value = 0.07; CHAR.uBodyGrad.value = 0.16;
      CHAR.uSideTint.value.set(0.82, 0.82, 1.0);
      RIM.uRimL.value.set(0.42, 0.2, 0.05); RIM.uRimR.value.set(0.12, 0.1, 0.06); RIM.uRimW.value = 1;
      RIM.uTopTint.value.set(1.02, 0.98, 0.94); RIM.uBotTint.value.set(0.9, 0.86, 0.86);

      // camera: slow low arc around hero + tank, gentle push in
      const k = smoother(t / 8);
      const ang = lerp(-0.4, 0.06, k), rad = lerp(6.6, 5.7, k);
      const cx = 0.55, cz = -0.2;
      cam.fov = 38; cam.near = 0.15; cam.far = 700; cam.updateProjectionMatrix();
      cam.position.set(cx + Math.sin(ang) * rad, lerp(1.0, 1.3, k) + 0.02 * Math.sin(t * 1.1), cz + Math.cos(ang) * rad);
      tmp.set(lerp(0.25, 0.2, k), lerp(1.4, 1.35, k), -0.4);
      cam.lookAt(tmp);
      cam.rotateZ(lerp(0.02, -0.015, k));

      sun.position.copy(SUN_DIR).multiplyScalar(50).add(V(0, 0, -2)); sun.target.position.set(0, 0, -2);

      // hero: talks about the tank, points, taps, turns to camera mid-way, back to the tank
      const toCam = smooth((t - 3.6) / 0.45) - smooth((t - 5.9) / 0.45);
      const look = lerp(0.7, -0.05, toCam);
      const beat = Math.max(0, Math.sin(t * 3.1));
      const arm = lerp(0.55 + 0.45 * smooth((t - 0.4) / 0.5), 0.35, toCam) + 0.06 * beat * (1 - toCam);
      const tap = Math.max(0, Math.sin(t * 6.2)) * (1 - toCam) * smooth((t - 1.0) / 0.3);
      const vis = speechViseme(t, 3);
      const expr = toCam > 0.5 ? "grin" : t < 2.2 ? "stern" : "smug";
      const blink = blinkAt(t, 7, 0.7);
      const tq = Math.round(t * 12.5) / 12.5;
      hero.update(HERO, cam, `gn_${tq}_${look.toFixed(2)}_${arm.toFixed(2)}_${tap.toFixed(1)}_${vis}_${expr}_${blink}`,
        (p) => drawWorldHero(p, { outfit: "general", t: tq, look, arm, tap, vis, blink, expr, light: -Math.PI * 0.8 }));

      // atmosphere
      for (const f of floods) { const u = (f.beam.material as THREE.ShaderMaterial).uniforms; u.uTime.value = t; }
      const swing = -0.55 + 0.5 * Math.sin(t * 0.35 + 0.6);
      aimBeam(skyBeam, slHead, slHead.clone().add(V(Math.sin(swing) * 26, 36, -Math.cos(swing) * 10 - 6)));
      (skyBeam.material as THREE.ShaderMaterial).uniforms.uTime.value = t;
      radar.children[0].rotation.y = t * 0.6;
      for (const c of clouds) c.lookAt(cam.position.x, c.position.y, cam.position.z);
      fogCards.forEach((f) => ((f.material as THREE.ShaderMaterial).uniforms.uTime.value = t));
      dust.set(t, fog); grit.set(t, fog);
      return { focus: HERO.clone().add(V(0.6, 1.45, -0.4)), cInf: 8.5 };
    },
  };
}
