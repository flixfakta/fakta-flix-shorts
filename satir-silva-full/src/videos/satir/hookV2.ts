// Hook scene v2 — rebuilt in the DEMO's visual language after bos verdict on
// v1 ("Jelek bro, padahal pas video demo bagus loh", 2026-12-24 23:09 WIB).
// v1 (worldSatir.ts) was flat stage sets: plain box building, empty sky,
// locked camera, small subject. v2 uses what the bridge demo actually does:
// layered 3D kampung (relief building, side houses, hills), Kenney trees /
// stalls / lanterns / banners via prop(), painted HD textures (grassHD,
// cobbleHD, roofHD, cloudHD), sky-dome gradient + clouds + sun, fog depth,
// warm directional sun with real shadows, two-tone materials, and a camera
// that dollies/arcs from a Galih close-up out to the five-vs-one reveal.
// Sentences 1-2 only (~0-6.2 s, VO timing from timing.ts); old v1 untouched.
import * as THREE from "three";
import { Batch, boxGeo, quad, tri, lam, prop, house, kitClone, Kit, V } from "../bridge/build";
import { Actor, Pool } from "../bridge/cast";
import { LIGHTS, LOOK } from "../bridge/lights";
import { TONE, CHAR, untone } from "../bridge/shade";
import { NOINK } from "../bridge/ink";
import { ctex, grassHD, cobbleHD, cloudHD, roofHD, stoneHD } from "../bridge/paint";
import { drawGalih } from "./castSatir";

export const HOOK_V2_FRAMES = 187; // sentences 1-2, SENT_START[2] in timing.ts

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

// ---------- painted signs (NOINK so world ink never eats the text) ----------
export const textPlane = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void) => {
  const H = Math.round((1024 * h) / w);
  const tex = ctex(key, 1024, H, (g) => draw(g, 1024, H));
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
  m.layers.set(NOINK);
  return m;
};
export const bannerDraw = (g: CanvasRenderingContext2D, W: number, H: number) => {
  g.fillStyle = "#fff6df"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#c0353a"; g.fillRect(0, 0, W, 18); g.fillRect(0, H - 18, W, 18);
  g.textAlign = "center";
  g.fillStyle = "#241726"; g.font = "900 92px Arial, sans-serif";
  g.fillText("Dana Desa Lima Miliar", W / 2, H / 2 - 8);
  g.fillStyle = "#c0353a"; g.font = "900 68px Arial, sans-serif";
  g.fillText("untuk Kemang", W / 2, H / 2 + 76);
};
export const signDraw = (lines: string[], bg: string, fg: string, size: number) =>
  (g: CanvasRenderingContext2D, W: number, H: number) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.strokeStyle = fg; g.lineWidth = 12; g.strokeRect(16, 16, W - 32, H - 32);
    g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
    lines.forEach((ln, i) => {
      g.font = `900 ${size}px Arial, sans-serif`;
      g.fillText(ln, W / 2, (H * (i + 0.5)) / lines.length + 4);
    });
  };

// ---------- rice sack that reads as a sack, not a jar ----------
// Sagging lathe body (wide base, belly, pinched tied neck), burlap weave +
// seams + wrinkle shading in the texture, red BERAS band, rope knot with two
// floppy ears. BERAS painted at u=0.25 and u=0.75; rotate so one faces lens.
export const sackTexDraw = (g: CanvasRenderingContext2D, W: number, H: number) => {
  g.fillStyle = "#e6d7b4"; g.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 7) { g.fillStyle = `rgba(150,118,70,${0.05 + 0.05 * ((y / 7) % 2)})`; g.fillRect(0, y, W, 3); }
  for (let x = 0; x < W; x += 9) { g.fillStyle = "rgba(150,118,70,0.06)"; g.fillRect(x, 0, 3, H); }
  for (let i = 0; i < 26; i++) { // wrinkle streaks
    const x = (i * 173) % W;
    g.fillStyle = `rgba(120,90,50,${0.08 + (i % 3) * 0.04})`;
    g.fillRect(x, H * 0.08, 7 + (i % 4) * 4, H * 0.84);
  }
  g.fillStyle = "#c0353a"; g.fillRect(0, H * 0.36, W, H * 0.24);
  g.fillStyle = "#ffffff"; g.textAlign = "center"; g.font = "900 104px Arial, sans-serif";
  for (const u of [0.25, 0.75]) g.fillText("BERAS", W * u, H * 0.36 + 118);
  g.strokeStyle = "rgba(90,64,34,0.75)"; g.lineWidth = 6; g.setLineDash([16, 12]);
  for (const u of [0, 0.5]) { g.beginPath(); g.moveTo(W * u + 3, 0); g.lineTo(W * u + 3, H); g.stroke(); }
  g.setLineDash([]);
  g.fillStyle = "rgba(120,90,50,0.35)"; g.fillRect(0, H * 0.93, W, H * 0.07); // ground grime
};
export const sack = (seed: number) => {
  const prof: [number, number][] = [
    [0.02, 0], [0.36, 0.01], [0.48, 0.09], [0.54, 0.30], [0.55, 0.55],
    [0.51, 0.78], [0.41, 0.94], [0.25, 1.04], [0.175, 1.10], [0.21, 1.17],
  ];
  const geo = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 36);
  const mat = lam("sackBerasV2", () => ({ map: ctex("sackBerasV2", 1024, 512, (g) => sackTexDraw(g, 1024, 512)) }));
  const grp = new THREE.Group();
  const body = new THREE.Mesh(geo, mat);
  body.scale.set(1, 1, 0.78);
  body.castShadow = true; body.receiveShadow = true;
  grp.add(body);
  const rope = lam("sackRope", () => ({ color: "#9a6b3a" }));
  const knot = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.045, 10, 24), rope);
  knot.rotation.x = Math.PI / 2 - 0.18; knot.position.y = 1.10; knot.scale.set(1, 0.82, 1);
  knot.castShadow = true;
  grp.add(knot);
  const earMat = lam("sackEar", () => ({ color: "#eed9a8" }));
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.34, 12), earMat);
    ear.position.set(s * 0.13, 1.26, 0);
    ear.rotation.z = s * (0.85 + (seed % 3) * 0.12);
    ear.scale.set(1, 1, 0.55);
    ear.castShadow = true;
    grp.add(ear);
  }
  grp.rotation.z = ((seed * 37) % 5 - 2) * 0.012; // settled, not identical
  return grp;
};

export const M = {
  wall: () => lam("wallKopV2", () => ({ color: "#f7dc9e" })),
  red: () => lam("redKopV2", () => ({ color: "#b02a30" })),
  dark: () => lam("glassV2", () => ({ color: "#2c3e55" })),
  wood: () => lam("woodV2", () => ({ color: "#8a5a34" })),
  woodDark: () => lam("woodDarkV2", () => ({ color: "#5f3d22" })),
  trim: () => lam("trimV2", () => ({ color: "#efe3c8" })),
  white: () => lam("whiteV2", () => ({ color: "#f7f2e4" })),
};

export class HookV2World {
  root = new THREE.Group();
  private pool = new Pool();
  private galih: Actor;
  private flag: THREE.Mesh;
  private clouds: THREE.Mesh[] = [];

  constructor(kit: Kit) {
    const R = this.root;
    const L = LIGHTS.day;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term;
    TONE.uSat.value = LOOK.day.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade;
    CHAR.uGrad.value = L.charGrad; CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);

    // ---- sky dome (demo gradient stops), sun disc + halo, clouds ----
    const skyMat = new THREE.ShaderMaterial({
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
    const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 40, 20), skyMat);
    sky.renderOrder = -1; sky.frustumCulled = false; sky.layers.set(NOINK);
    R.add(sky);
    const sunTex = ctex("sunDiscV2", 128, 128, (g) => {
      const gr = g.createRadialGradient(64, 64, 20, 64, 64, 64);
      gr.addColorStop(0, "rgba(255,252,235,1)"); gr.addColorStop(0.45, "rgba(255,240,200,0.95)");
      gr.addColorStop(1, "rgba(255,240,200,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    });
    const sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: sunTex, color: new THREE.Color(3.2, 2.6, 1.7), fog: false, depthWrite: false, transparent: true,
    }));
    sunSprite.position.set(150, 120, -300); sunSprite.scale.setScalar(64);
    sunSprite.layers.set(NOINK); sunSprite.frustumCulled = false;
    R.add(sunSprite);
    for (let i = 0; i < 7; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({ map: cloudHD(i % 4, LOOK.day.cloud), transparent: true, depthWrite: false, fog: false }));
      const w = 62 + (i % 3) * 30;
      m.position.set(-210 + i * 70, 78 + (i % 3) * 22, -280 - (i % 2) * 50);
      m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK); m.frustumCulled = false;
      this.clouds.push(m); R.add(m);
    }

    // ---- lights: warm sun with real shadows (demo) ----
    const hemi = new THREE.HemisphereLight(L.sky, L.ground, L.hemiI);
    const sun = new THREE.DirectionalLight(L.sunCol, L.sunI);
    sun.castShadow = true;
    sun.shadow.mapSize.set(4096, 4096);
    const sc = sun.shadow.camera;
    sc.left = -17; sc.right = 17; sc.top = 17; sc.bottom = -17; sc.near = 1; sc.far = 70;
    sun.shadow.bias = L.bias; sun.shadow.normalBias = L.normalBias;
    sun.position.set(15, 19, 11); sun.target.position.set(0, 0, -3);
    const fill = new THREE.DirectionalLight("#9fb8ff", 0.35);
    fill.position.set(-12, 8, 14);
    R.add(hemi, sun, sun.target, fill, fill.target);

    const b = new Batch();
    // ---- ground: grass world, cobble plaza + path in front of koperasi ----
    const grassM = lam("grassHD", () => ({ map: grassHD() }));
    const cobbleM = lam("cobbleHD", () => ({ map: cobbleHD() }));
    b.add(quad(V(-160, -0.04, 60), V(160, -0.04, 60), V(160, -0.04, -160), V(-160, -0.04, -160), 80, 55), grassM);
    b.add(boxGeo(V(-8.6, -0.06, -6.4), V(8.6, 0.02, 9.5), 2), cobbleM); // plaza
    b.add(boxGeo(V(-3.4, -0.05, 9.5), V(3.4, 0.015, 30), 2), cobbleM); // path to lens
    // plaza edge stones
    const copeM = lam("copeV2", () => ({ map: stoneHD("copeV2", ["#e6dccd", "#ddd3c3", "#ece4d6", "#d6cbba"], "#aea293") }));
    b.add(boxGeo(V(-8.85, 0, -6.4), V(-8.6, 0.16, 9.5), 2), copeM);
    b.add(boxGeo(V(8.6, 0, -6.4), V(8.85, 0.16, 9.5), 2), copeM);

    // ---- koperasi building with relief: plinth, pillars, porch, gable roof ----
    b.add(boxGeo(V(-8, 0, -13), V(8, 6.15, -8), 0), M.wall()); // main block
    b.add(boxGeo(V(-8.25, 0, -13.2), V(8.25, 0.55, -7.75), 2), copeM); // plinth
    b.add(boxGeo(V(-8.3, 5.82, -13.3), V(8.3, 6.15, -7.7)), M.red()); // cornice band
    for (const x of [-7.2, -3.6, 3.6, 7.2]) // facade pilasters
      b.add(boxGeo(V(x - 0.34, 0, -8.18), V(x + 0.34, 6.15, -7.82)), M.red());
    // gable roof, ridge along x
    const roofM = lam("roofKopV2", () => ({ map: roofHD("#b5503c"), side: THREE.DoubleSide }));
    b.add(quad(V(-8.9, 6.0, -7.15), V(8.9, 6.0, -7.15), V(8.9, 8.45, -10.5), V(-8.9, 8.45, -10.5), 4.5, 1.1), roofM);
    b.add(quad(V(8.9, 6.0, -13.85), V(-8.9, 6.0, -13.85), V(-8.9, 8.45, -10.5), V(8.9, 8.45, -10.5), 4.5, 1.1), roofM);
    b.add(tri(V(-8, 6.15, -13), V(-8, 6.15, -8), V(-8, 8.3, -10.5)), M.wall());
    b.add(tri(V(8, 6.15, -8), V(8, 6.15, -13), V(8, 8.3, -10.5)), M.wall());
    b.add(boxGeo(V(-8.9, 8.35, -10.72), V(8.9, 8.63, -10.28)), M.red()); // ridge cap
    // porch: pillars + sloped canopy + steps
    for (const x of [-6.4, -2.2, 2.2, 6.4]) {
      b.add(boxGeo(V(x - 0.24, 0, -6.35), V(x + 0.24, 3.9, -5.87)), M.white());
      b.add(boxGeo(V(x - 0.34, 3.62, -6.45), V(x + 0.34, 3.9, -5.77)), M.red());
      b.add(boxGeo(V(x - 0.34, 0, -6.45), V(x + 0.34, 0.42, -5.77)), copeM);
    }
    b.add(quad(V(-7.6, 4.28, -5.35), V(7.6, 4.28, -5.35), V(7.6, 4.85, -8.1), V(-7.6, 4.85, -8.1), 3.8, 0.8), roofM);
    b.add(boxGeo(V(-7.6, 4.02, -5.5), V(7.6, 4.3, -5.32)), M.red()); // canopy fascia
    for (let i = 0; i < 3; i++)
      b.add(boxGeo(V(-2.6 - i * 0.35, 0, -6.1 + i * 0.42), V(2.6 + i * 0.35, 0.42 - i * 0.14, -5.0 + i * 0.42), 2), copeM);
    // door + windows with frames, shutters, sills
    b.add(boxGeo(V(-1.05, 0.42, -8.06), V(1.05, 3.3, -7.86)), M.woodDark());
    b.add(boxGeo(V(-0.08, 0.42, -7.9), V(0.08, 3.3, -7.8)), M.wood());
    for (const x of [-5.4, 5.4]) {
      b.add(boxGeo(V(x - 1.25, 1.55, -8.1), V(x + 1.25, 3.75, -7.88)), M.trim());
      b.add(boxGeo(V(x - 1.05, 1.75, -8.04), V(x + 1.05, 3.55, -7.9)), M.dark());
      b.add(boxGeo(V(x - 0.05, 1.75, -7.96), V(x + 0.05, 3.55, -7.86)), M.trim());
      b.add(boxGeo(V(x - 1.05, 2.6, -7.96), V(x + 1.05, 2.7, -7.86)), M.trim());
      for (const s of [-1, 1])
        b.add(boxGeo(V(x + s * 1.32 - 0.3, 1.62, -8.02), V(x + s * 1.32 + 0.3, 3.68, -7.9)), lam("shutterV2", () => ({ color: "#2f7a4a" })));
      b.add(boxGeo(V(x - 1.4, 1.38, -8.12), V(x + 1.4, 1.56, -7.78), 2), copeM);
    }
    // banner + sign on the facade, above the porch canopy line of sight
    const banner = textPlane("bannerV2", 7.8, 1.45, bannerDraw);
    banner.position.set(-0.45, 5.02, -5.02); banner.rotation.x = -0.05;
    const sgn = textPlane("signKopV2", 4.9, 1.12, signDraw(["KOPERASI DESA", "MERAH PUTIH"], "#b02a30", "#ffffff", 104));
    sgn.position.set(0, 3.6, -5.24); // on the canopy fascia, big and readable
    R.add(banner, sgn);

    // ---- kampung layers: side houses, distant houses, hills ----
    house(b, -15.5, -12.5, 0.3, 8, 7, 5.4, 1, 0);
    house(b, 15.8, -13.5, -0.28, 8, 7, 5.8, 4, 0);
    house(b, -25, -24, 0.14, 9, 8, 6.4, 2, 0);
    house(b, 26, -26, -0.1, 9, 8, 6, 6, 0);
    house(b, -13, -30, 0.05, 8, 7, 5.6, 5, 0);
    house(b, 12, -34, -0.04, 9, 8, 6.2, 3, 0);
    const hill = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
    const hm = [lam("hillV2a", () => ({ color: "#78b257" })), lam("hillV2b", () => ({ color: "#6aa24e" })), lam("hillV2c", () => ({ color: "#8bbf63" }))];
    ([[-95, -120, 85, 26, 55], [30, -150, 110, 34, 65], [125, -105, 75, 22, 50], [-150, -55, 70, 20, 55], [165, -45, 65, 18, 48]] as const)
      .forEach(([x, z, sx, sy, sz], i) =>
        b.add(hill, hm[i % 3], new THREE.Matrix4().compose(V(x, -2, z), new THREE.Quaternion(), V(sx, sy, sz))));

    // ---- Kenney dressing (demo prop() cartoon vegetation + models) ----
    const trees: [string, number, number, number][] = [
      ["tree_oak", -7.7, -2.6, 6.6], ["tree_default", 8.0, -2.2, 6.1],
      ["tree_fat", -12.5, -9.5, 6.4], ["tree_detailed", 13, -10, 7],
      ["tree_oak", -19, -17, 8.4], ["tree_default", 20, -19, 8],
      ["tree_cone", -8.8, -16, 6], ["tree-high-round", 9.2, -17, 7.4],
      ["tree_oak", -30, -34, 10], ["tree_fat", 32, -36, 9.4],
      ["tree_default", -6, -26, 7.6], ["tree_detailed", 5, -28, 8.2],
    ];
    for (const [n, x, z, h] of trees) prop(b, kit, n, x, 0, z, h, x * 1.7);
    for (const [x, z, h] of [[-7.6, -7.2, 1.25], [7.6, -7.2, 1.25], [-4.9, -7.4, 1.0], [4.9, -7.4, 1.0],
      [-9.3, 1.5, 1.35], [9.6, 2.2, 1.3], [-11, -6, 1.5], [11.4, -6.5, 1.45]] as const)
      prop(b, kit, "plant_bushLarge", x, 0, z, h, x);
    for (const [x, z] of [[-8.2, 5.5], [8.2, 6.2], [-10.5, -1], [10.8, -0.5]] as const)
      prop(b, kit, "hedge", x, 0, z, 1.15, x > 0 ? 0.25 : -0.25);
    const flowers = ["flower_redA", "flower_yellowA", "flower_purpleA"];
    for (let i = 0; i < 30; i++) {
      const x = -11 + ((i * 37) % 23) + (i % 3) * 0.4, z = -6.8 + ((i * 53) % 14);
      if (Math.abs(x) < 4.4 && z > -2) continue; // keep the stage clear
      prop(b, kit, flowers[i % 3], x, 0, z, 0.55, i);
    }
    for (let i = 0; i < 22; i++) {
      const x = -12 + ((i * 41) % 25), z = -7 + ((i * 29) % 15);
      if (Math.abs(x) < 4.6 && z > -2) continue;
      prop(b, kit, i % 2 ? "grass_large" : "grass", x, 0, z, 0.7, i * 2);
    }
    prop(b, kit, "stall-red", -6.7, 0, 0.9, 2.9, 0.55);
    prop(b, kit, "stall-green", 7.0, 0, 0.2, 2.9, -0.5);
    prop(b, kit, "cart", 6.1, 0, 4.6, 1.9, -0.8);
    prop(b, kit, "stall-bench", -5.9, 0, 3.6, 0.95, 0.35);
    prop(b, kit, "lantern", -5.9, 0, -3.4, 2.95);
    prop(b, kit, "lantern", 5.9, 0, -3.4, 2.95);
    prop(b, kit, "banner-red", -7.3, 0, -5.6, 3.9, 0.12);
    prop(b, kit, "banner-green", 7.3, 0, -5.6, 3.9, -0.12);

    // ---- fences along the plaza sides ----
    for (const sx of [-1, 1]) {
      for (let z = -3.5; z <= 7.5; z += 1.55)
        b.add(boxGeo(V(sx * 6.15 - 0.07, 0, z - 0.07), V(sx * 6.15 + 0.07, 1.02, z + 0.07)), M.woodDark());
      for (const y of [0.42, 0.82])
        b.add(boxGeo(V(sx * 6.15 - 0.045, y, -3.6), V(sx * 6.15 + 0.045, y + 0.11, 7.6)), M.wood());
    }
    // ---- bunting between two poles over the yard ----
    const buntCols = ["#d23b3b", "#f3d35a", "#3f6fb5", "#f7f1e1", "#2f8a4f"];
    for (const sx of [-1, 1])
      b.add(boxGeo(V(sx * 5.6 - 0.06, 0, -3.9 - 0.06), V(sx * 5.6 + 0.06, 3.55, -3.9 + 0.06)), M.woodDark());
    for (let i = 0; i < 17; i++) {
      const u = i / 16, x = -5.6 + u * 11.2, y = 3.55 - Math.sin(u * Math.PI) * 0.55;
      const g = tri(V(-0.21, 0, 0), V(0.21, 0, 0), V(0, -0.46, 0));
      b.add(g, lam("bunt" + buntCols[i % 5], () => ({ color: buntCols[i % 5], side: THREE.DoubleSide })),
        new THREE.Matrix4().makeTranslation(x, y, -3.9));
    }
    for (let i = 0; i < 16; i++) {
      const sx = i % 2 ? 1 : -1, x = sx * (3.9 + (i % 4) * 0.55), z = 5.2 + Math.floor(i / 2) * 0.85;
      prop(b, kit, flowers[i % 3], x, 0, z, 0.6, i * 1.3);
      prop(b, kit, "grass_large", sx * (4.6 + (i % 3) * 0.5), 0, z + 0.4, 0.75, i);
    }
    b.build(R);

    // ---- Indonesian flag on a pole, left of the building ----
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 7.4, 10), M.white());
    pole.position.set(-6.9, 3.7, -4.9); pole.castShadow = true;
    R.add(pole);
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
    this.flag.position.set(-6.9 + 0.87, 6.75, -4.9);
    this.flag.castShadow = true;
    R.add(this.flag);

    // ---- the evidence: five sacks vs one sack, with depth ----
    const stack: [number, number, number, number, number][] = [
      // x, y, z, rotY, scale — base row of three, two settled on top
      [-2.42, 0, 1.3, 2.0, 1.02], [-1.48, 0, 1.66, 1.8, 1.06], [-0.55, 0, 1.38, 2.15, 1.0],
      [-1.98, 0.86, 1.52, 1.95, 0.98], [-1.02, 0.88, 1.6, 2.1, 1.0],
    ];
    stack.forEach(([x, y, z, ry, s], i) => {
      const sk = sack(i + 1);
      sk.position.set(x, y, z); sk.rotation.y = ry; sk.scale.setScalar(s);
      R.add(sk);
    });
    const one = sack(9);
    one.position.set(1.92, 0, 3.05); one.rotation.y = 1.9; one.scale.setScalar(1.12);
    R.add(one);
    // wooden "5 KARUNG" board on a post beside the stack (not a floating tag)
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.9, 0.11), M.woodDark());
    post.position.set(-3.05, 0.95, 2.45); post.castShadow = true;
    R.add(post);
    const board = textPlane("board5V2", 1.5, 0.62, signDraw(["5 KARUNG"], "#b02a30", "#ffffff", 150));
    board.position.set(-3.05, 1.78, 2.51); board.rotation.y = 0.18;
    R.add(board);
    // foreground framing bush, bottom-left of the lens path (demo FOREGROUND)
    const fg = kitClone(kit, "plant_bushDetailed", 1.12);
    if (fg) { fg.position.set(-4.4, 0, 8.8); R.add(fg); }
    const fg2 = kitClone(kit, "flower_redA", 0.8);
    if (fg2) { fg2.position.set(4.1, 0, 8.2); R.add(fg2); }

    // contact blob under Galih (cards cast no shadow in day preset)
    const blobTex = ctex("blobV2", 128, 128, (g) => {
      const gr = g.createRadialGradient(64, 64, 8, 64, 64, 62);
      gr.addColorStop(0, "rgba(30,25,45,0.42)"); gr.addColorStop(1, "rgba(30,25,45,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    });
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5),
      new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
    blob.rotation.x = -Math.PI / 2; blob.position.set(0.82, 0.035, 2.45);
    blob.layers.set(NOINK); blob.renderOrder = 0.5;
    R.add(blob);

    this.galih = new Actor(R);
  }

  /** pose frame f (0..186); returns DOF focus point */
  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    scene.background = untone(LOOK.day.sky.c[1]);
    scene.fog = new THREE.Fog(untone(LIGHTS.day.fog), 34, 190);
    cam.layers.enable(NOINK);
    // camera: close on Galih + one sack -> pull-back arc revealing the five
    // sacks + banner -> settle wide-left with subject still large (demo glide)
    const KEYS = [
      { f: 0, pos: [2.85, 2.0, 7.9], look: [0.8, 1.82, 2.2], fov: 40, roll: -0.02 },
      { f: 58, pos: [1.5, 2.35, 12.7], look: [-0.25, 2.05, -0.8], fov: 46, roll: 0.0 },
      { f: 122, pos: [-2.0, 2.65, 14.6], look: [0.0, 2.15, -1.8], fov: 47, roll: 0.02 },
      { f: 186, pos: [-3.9, 2.85, 15.6], look: [0.25, 2.2, -2.2], fov: 47, roll: 0.03 },
    ] as const;
    let cur = KEYS[0] as (typeof KEYS)[number];
    let pos: number[] = [...cur.pos], look: number[] = [...cur.look], fov = cur.fov, roll = cur.roll;
    for (let i = 1; i < KEYS.length; i++) {
      const a = KEYS[i - 1], bK = KEYS[i];
      if (f <= a.f) break;
      const k = glide((f - a.f) / (bK.f - a.f));
      pos = a.pos.map((v, j) => v + (bK.pos[j] - v) * k);
      look = a.look.map((v, j) => v + (bK.look[j] - v) * k);
      fov = a.fov + (bK.fov - a.fov) * k;
      roll = a.roll + (bK.roll - a.roll) * k;
      cur = bK;
    }
    void cur;
    cam.position.set(pos[0], pos[1], pos[2]);
    cam.up.set(Math.sin(roll), Math.cos(roll), 0);
    cam.lookAt(V(look[0], look[1], look[2]));
    cam.fov = fov; cam.near = 0.2; cam.far = 900;
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    // Galih large foreground, shock, receipt in card hand, idle bob/sway
    const a = this.galih;
    a.r = this.pool.req("galih-hook-v2", 1080, 1800, 1.8,
      drawGalih("shock", { receipt: true, look: -0.9 }));
    a.mesh.visible = true;
    a.mesh.position.set(0.82, Math.sin(f / 11) * 0.03, 2.45);
    a.mesh.rotation.set(0, Math.atan2(cam.position.x - 0.82, cam.position.z - 2.45),
      Math.sin(f / 13) * 0.014);
    a.mesh.scale.setScalar(1.18);
    this.pool.flush();
    a.bind();
    this.flag.rotation.y = Math.sin(f / 17) * 0.1;
    this.clouds.forEach((c, i) => { c.position.x += Math.sin(f / 90 + i) * 0.004; });
    return V(0.4, 1.8, 2.2); // focus between Galih and the stack
  }
}
