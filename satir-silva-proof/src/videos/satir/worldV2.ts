// Satir dana desa v2 world — ALL 23 sentences rebuilt in the hook-v2 demo
// language (bos approved hook v2, ordered every scene rebuilt, 2026-12-25).
// Locations along +x: koperasi yard 0, interior 60, pos+rumah 120, warung 180,
// antrean 240, dapur malam 300. Each demo-dressed: relief building, side +
// distant house() layers, hills, Kenney prop() dressing, fences/bunting,
// grassHD + cobbleHD, foreground framing, sky dome/clouds/sun following the
// camera, fog, warm sun with real shadows following the shot centre.
// Camera GLIDES per sentence (dolly/arc/push, small roll, fov change), subject
// large, one phrase one subject, actions at keyword frames (CHUNK_START).
// Hook sentences 1-2 reuse hookV2 staging/camera exactly. Timing/VO unchanged.
import * as THREE from "three";
import { Batch, boxGeo, quad, tri, lam, prop, house, kitClone, Kit, V } from "../bridge/build";
import { Actor, Pool } from "../bridge/cast";
import { LIGHTS, LOOK } from "../bridge/lights";
import { TONE, CHAR, untone } from "../bridge/shade";
import { NOINK } from "../bridge/ink";
import { ctex, grassHD, cobbleHD, cloudHD, roofHD, stoneHD } from "../bridge/paint";
import { Pen, Expr } from "../bridge/toon";
import { drawGalih, drawPerson, HENDRA, LESTARI, SARI, PAINEM, WIRYO, WARGA } from "./castSatir";
import { textPlane, bannerDraw, signDraw, sack, glide, M } from "./hookV2";
import { sentenceAt, sentenceLocal, sentenceDur } from "./story";
import { SENT_START, CHUNK_START } from "./timing";

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerp3 = (a: readonly number[], b: readonly number[], k: number): [number, number, number] =>
  [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

const tagDraw = (label: string, fs = 150) => (g: CanvasRenderingContext2D, W: number, H: number) => {
  g.fillStyle = "#c0353a";
  g.beginPath(); g.roundRect(6, 6, W - 12, H - 12, 54); g.fill();
  g.strokeStyle = "#ffffff"; g.lineWidth = 12; g.stroke();
  g.fillStyle = "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `900 ${fs}px Arial, sans-serif`;
  g.fillText(label, W / 2, H / 2 + 8);
};
const signPlane = (key: string, w: number, h: number, lines: string[], bg: string, fg: string, size: number) =>
  textPlane(key, w, h, signDraw(lines, bg, fg, size));

/** burlap-only weave (rim/ears/folds of the opened sack, no BERAS band) */
const burlapDraw = (g: CanvasRenderingContext2D, W: number, H: number) => {
  g.fillStyle = "#e2cf9f"; g.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 6) { g.fillStyle = `rgba(140,105,55,${0.07 + 0.06 * ((y / 6) % 2)})`; g.fillRect(0, y, W, 3); }
  for (let x = 0; x < W; x += 8) { g.fillStyle = "rgba(140,105,55,0.08)"; g.fillRect(x, 0, 3, H); }
  for (let i = 0; i < 30; i++) {
    const x = (i * 149) % W;
    g.fillStyle = `rgba(110,80,40,${0.1 + (i % 3) * 0.05})`;
    g.fillRect(x, H * 0.05, 6 + (i % 4) * 5, H * 0.9);
  }
};
/** opened-sack texture: sagging burlap, wrinkle/sag shading, BERAS band with
 *  smaller type so the whole word survives the curvature (BERA crop fix) */
const openSackTexDraw = (g: CanvasRenderingContext2D, W: number, H: number) => {
  burlapDraw(g, W, H);
  for (const y of [0.3, 0.62, 0.85]) { // horizontal sag creases
    g.fillStyle = "rgba(110,80,40,0.28)"; g.fillRect(0, H * y, W, 7);
    g.fillStyle = "rgba(255,246,220,0.35)"; g.fillRect(0, H * y + 7, W, 5);
  }
  g.fillStyle = "#c0353a"; g.fillRect(0, H * 0.38, W, H * 0.23);
  g.fillStyle = "#ffffff"; g.textAlign = "center"; g.font = "900 82px Arial, sans-serif";
  for (const u of [0.25, 0.75]) g.fillText("BERAS", W * u, H * 0.38 + 96);
  g.strokeStyle = "rgba(90,64,34,0.8)"; g.lineWidth = 6; g.setLineDash([16, 12]);
  for (const u of [0, 0.5]) { g.beginPath(); g.moveTo(W * u + 3, 0); g.lineTo(W * u + 3, H); g.stroke(); }
  g.setLineDash([]);
  g.fillStyle = "rgba(110,80,40,0.4)"; g.fillRect(0, H * 0.92, W, H * 0.08);
};

/** opened sack, reads as a sack not a pot: sagging burlap body with fold
 *  rings, irregular rolled rim, tied ears folded DOWN the sides, inner wall,
 *  top split left white rice / right brown husk with grain flecks on both.
 *  Rotate y~1.57 so a BERAS band centres on the lens. */
const openSack = () => {
  const grp = new THREE.Group();
  const prof: [number, number][] = [[0.02, 0], [0.42, 0.01], [0.56, 0.08], [0.6, 0.28], [0.57, 0.52], [0.53, 0.72], [0.55, 0.86], [0.58, 0.94]];
  const body = new THREE.Mesh(
    new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 36),
    lam("sackOpenV2", () => ({ map: ctex("sackOpenV2", 1024, 512, (g) => openSackTexDraw(g, 1024, 512)) })));
  body.scale.set(1, 1, 0.82); body.castShadow = true; body.receiveShadow = true;
  grp.add(body);
  const burlapM = lam("burlapV2", () => ({ map: ctex("burlapV2", 512, 256, (g) => burlapDraw(g, 512, 256)) }));
  const burlapDark = lam("burlapDarkV2", () => ({ color: "#c9ab72" }));
  // sag fold rings around the belly
  for (const [ry, rr, tilt] of [[0.3, 0.6, 0.03], [0.56, 0.565, -0.025]] as const) {
    const fold = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.022, 8, 36), burlapDark);
    fold.rotation.x = Math.PI / 2; fold.rotation.y = tilt;
    fold.position.y = ry; fold.scale.set(1, 0.82, 1); fold.castShadow = true;
    grp.add(fold);
  }
  // irregular rolled rim: torus with wavy radius/height, burlap texture
  const rimGeo = new THREE.TorusGeometry(0.545, 0.08, 10, 40);
  const rp = rimGeo.attributes.position;
  for (let i = 0; i < rp.count; i++) {
    const x = rp.getX(i), y = rp.getY(i), z = rp.getZ(i);
    const a = Math.atan2(y, x);
    const wob = 1 + Math.sin(a * 5 + 1.3) * 0.045 + Math.sin(a * 9) * 0.02;
    rp.setXYZ(i, x * wob, y * wob, z + Math.sin(a * 4 + 0.6) * 0.035);
  }
  rimGeo.computeVertexNormals();
  const rim = new THREE.Mesh(rimGeo, burlapM);
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.94; rim.scale.set(1, 0.82, 1);
  rim.castShadow = true;
  grp.add(rim);
  // tied ears folded down the outside, tips pointing down the body
  for (const sd of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.46, 12), burlapM);
    ear.position.set(sd * 0.56, 0.74, 0.1);
    ear.rotation.z = sd * 2.75; // apex down-out, base tucked at the rim
    ear.scale.set(1, 1, 0.5);
    ear.castShadow = true;
    grp.add(ear);
    const knot = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.032, 8, 16),
      lam("sackRope", () => ({ color: "#9a6b3a" })));
    knot.position.set(sd * 0.5, 0.93, 0.12); knot.rotation.y = sd * 0.5;
    grp.add(knot);
  }
  // inner wall below the rim so the top reads as contents, not a lid
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.53, 0.48, 0.2, 32, 1, true),
    lam("sackInnerV2", () => ({ color: "#b99a63", side: THREE.DoubleSide })));
  inner.position.y = 0.87; inner.scale.set(1, 1, 0.82);
  grp.add(inner);
  // contents: left half white rice, right half brown husk, clear from camera
  const rice = new THREE.Mesh(new THREE.CircleGeometry(0.53, 28, 0, Math.PI),
    lam("riceTopV2", () => ({ color: "#fff8e6" })));
  rice.rotation.set(-Math.PI / 2, 0, Math.PI / 2); rice.position.y = 0.92; rice.scale.set(1, 0.82, 1);
  const husk = new THREE.Mesh(new THREE.CircleGeometry(0.53, 28, 0, Math.PI),
    lam("huskTopV2", () => ({ color: "#9c6b30" })));
  husk.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); husk.position.y = 0.92; husk.scale.set(1, 0.82, 1);
  grp.add(rice, husk);
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.03, 0.84), burlapDark);
  ridge.position.y = 0.915;
  grp.add(ridge);
  // grain flecks on both halves so the split survives shading/DOF
  for (let i = 0; i < 18; i++) {
    const a = i * 2.399, r = 0.14 + ((i * 37) % 10) * 0.034;
    const hx = 0.07 + Math.abs(Math.cos(a)) * r * 0.85, hz = Math.sin(a) * r * 0.82;
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.12, 5),
      lam("huskFleckV2", () => ({ color: "#6e451c" })));
    fl.position.set(hx, 0.945, hz);
    fl.rotation.set(Math.PI / 2.3, 0, a);
    grp.add(fl);
    const gr = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6),
      lam("riceGrainV2", () => ({ color: "#ffffff" })));
    gr.position.set(-hx, 0.94, -hz);
    gr.scale.set(1.7, 0.55, 0.8); gr.rotation.y = a;
    grp.add(gr);
  }
  for (let i = 0; i < 16; i++) { // husk flecks spilled on the ground
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.13, 5),
      lam("huskTopV2", () => ({ color: "#8a5a28" })));
    const a = i * 2.4, r = 0.68 + (i % 4) * 0.14;
    fl.position.set(Math.cos(a) * r, 0.04, Math.sin(a) * r * 0.8 + 0.3);
    fl.rotation.set(Math.PI / 2.2, 0, a);
    grp.add(fl);
  }
  return grp;
};

type Key = { pos: [number, number, number]; look: [number, number, number]; fov: number; roll: number };
type Place = {
  key: string; draw: (p: Pen) => void; x: number; z: number;
  scale?: number; y?: number; bob?: "idle" | "clap" | "step" | "strain" | "none"; rotZ?: number;
};
type Shot = { a: Key; b: Key; u?: number; focus?: [number, number, number]; places: Place[] };
const K = (pos: [number, number, number], look: [number, number, number], fov = 45, roll = 0): Key =>
  ({ pos, look, fov, roll });

const YARD = 0, IN = 60, POS = 120, WAR = 180, ANT = 240, DAP = 300;

export class SatirV2World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private blobs: THREE.Mesh[] = [];
  private sun: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;
  private sky: THREE.Mesh;
  private skyMat: THREE.ShaderMaterial;
  private sunSprite: THREE.Sprite;
  private moonSprite: THREE.Sprite;
  private clouds: THREE.Mesh[] = [];
  private cloudBase: number[] = [];
  private flag!: THREE.Mesh;
  private hookSacks = new THREE.Group();
  private podium = new THREE.Group();
  private boardA = new THREE.Group();
  private boardB = new THREE.Group();
  private boardC = new THREE.Group();
  private openGrp = new THREE.Group();
  private sekamTag = new THREE.Group();
  private tableSack = new THREE.Group();
  private panGrp = new THREE.Group();
  private needle!: THREE.Mesh;
  private flash!: THREE.Sprite;
  private steam: THREE.Mesh[] = [];
  private flames: THREE.Mesh[] = [];
  private lampGlows: THREE.Sprite[] = [];
  private kit: Kit;

  constructor(kit: Kit) {
    this.kit = kit;
    const R = this.root;
    // ---- sky dome (mutable stops: day -> warm night), sun, moon, clouds ----
    this.skyMat = new THREE.ShaderMaterial({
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
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(600, 40, 20), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    const sunTex = ctex("sunDiscV2", 128, 128, (g) => {
      const gr = g.createRadialGradient(64, 64, 20, 64, 64, 64);
      gr.addColorStop(0, "rgba(255,252,235,1)"); gr.addColorStop(0.45, "rgba(255,240,200,0.95)");
      gr.addColorStop(1, "rgba(255,240,200,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    });
    this.sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: sunTex, color: new THREE.Color(3.2, 2.6, 1.7), fog: false, depthWrite: false, transparent: true,
    }));
    this.sunSprite.scale.setScalar(64); this.sunSprite.layers.set(NOINK); this.sunSprite.frustumCulled = false;
    R.add(this.sunSprite);
    const moonTex = ctex("moonV2", 128, 128, (g) => {
      const gr = g.createRadialGradient(64, 64, 26, 64, 64, 64);
      gr.addColorStop(0, "rgba(255,250,230,1)"); gr.addColorStop(0.42, "rgba(240,238,220,0.95)");
      gr.addColorStop(0.5, "rgba(220,225,245,0.35)"); gr.addColorStop(1, "rgba(220,225,245,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      g.fillStyle = "rgba(190,190,180,0.5)";
      for (const [x, y, r] of [[52, 54, 7], [76, 70, 5], [62, 82, 4]] as const) {
        g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      }
    });
    this.moonSprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: moonTex, color: new THREE.Color(1.6, 1.55, 1.4), fog: false, depthWrite: false, transparent: true, opacity: 0,
    }));
    this.moonSprite.scale.setScalar(46); this.moonSprite.layers.set(NOINK); this.moonSprite.frustumCulled = false;
    R.add(this.moonSprite);
    for (let i = 0; i < 7; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({ map: cloudHD(i % 4, LOOK.day.cloud), transparent: true, depthWrite: false, fog: false }));
      const w = 62 + (i % 3) * 30;
      m.position.set(-210 + i * 70, 78 + (i % 3) * 22, -280 - (i % 2) * 50);
      m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK); m.frustumCulled = false;
      this.clouds.push(m); this.cloudBase.push(m.position.x); R.add(m);
    }
    // ---- lights: warm sun, real shadows, follows shot centre ----
    const L = LIGHTS.day;
    this.hemi = new THREE.HemisphereLight(L.sky, L.ground, L.hemiI);
    this.sun = new THREE.DirectionalLight(L.sunCol, L.sunI);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    const sc = this.sun.shadow.camera;
    sc.left = -17; sc.right = 17; sc.top = 17; sc.bottom = -17; sc.near = 1; sc.far = 80;
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias;
    const fill = new THREE.DirectionalLight("#9fb8ff", 0.35);
    fill.position.set(-12, 8, 14);
    R.add(this.hemi, this.sun, this.sun.target, fill, fill.target);

    // ---- actor pool + contact blobs ----
    const blobTex = ctex("blobV2", 128, 128, (g) => {
      const gr = g.createRadialGradient(64, 64, 8, 64, 64, 62);
      gr.addColorStop(0, "rgba(30,25,45,0.42)"); gr.addColorStop(1, "rgba(30,25,45,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    });
    for (let i = 0; i < 16; i++) {
      this.actors.push(new Actor(R));
      const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5),
        new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
      blob.rotation.x = -Math.PI / 2; blob.position.y = 0.035;
      blob.layers.set(NOINK); blob.renderOrder = 0.5; blob.visible = false;
      this.blobs.push(blob); R.add(blob);
    }

    const b = new Batch();
    // world grass + per-location cobble plaza/path (interior gets tile floor)
    const grassM = lam("grassHD", () => ({ map: grassHD() }));
    const cobbleM = lam("cobbleHD", () => ({ map: cobbleHD() }));
    b.add(quad(V(-90, -0.04, 70), V(390, -0.04, 70), V(390, -0.04, -170), V(-90, -0.04, -170), 170, 85), grassM);
    const copeM = lam("copeV2", () => ({ map: stoneHD("copeV2", ["#e6dccd", "#ddd3c3", "#ece4d6", "#d6cbba"], "#aea293") }));
    for (const cx of [YARD, POS, WAR, ANT, DAP]) {
      b.add(boxGeo(V(cx - 8.6, -0.06, -6.4), V(cx + 8.6, 0.02, 9.5), 2), cobbleM);
      b.add(boxGeo(V(cx - 3.4, -0.05, 9.5), V(cx + 3.4, 0.015, 30), 2), cobbleM);
      b.add(boxGeo(V(cx - 8.85, 0, -6.4), V(cx - 8.6, 0.16, 9.5), 2), copeM);
      b.add(boxGeo(V(cx + 8.6, 0, -6.4), V(cx + 8.85, 0.16, 9.5), 2), copeM);
    }
    // one far hill range behind ALL locations (per-location hills collided
    // across the 60 m spacing and walled off warung/dapur in stills round 1)
    const hill = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
    const hm = [lam("hillV2a", () => ({ color: "#78b257" })), lam("hillV2b", () => ({ color: "#6aa24e" })), lam("hillV2c", () => ({ color: "#8bbf63" }))];
    ([[-70, -145, 95, 30, 55], [80, -165, 125, 38, 65], [235, -150, 105, 33, 58],
      [385, -135, 90, 27, 52], [-190, -120, 80, 24, 50], [490, -125, 85, 25, 50]] as const)
      .forEach(([x, z, sx, sy, sz], i) =>
        b.add(hill, hm[i % 3], new THREE.Matrix4().compose(V(x, -2, z), new THREE.Quaternion(), V(sx, sy, sz))));
    this.buildYard(b);
    this.buildInterior(b);
    this.buildPosRumah(b);
    this.buildWarung(b);
    this.buildAntre(b);
    this.buildDapur(b);
    b.build(R);
    this.buildEvidence();
  }

  // ---------- shared set builders ----------
  /** relief building: plinth, pilasters, porch pillars + canopy, gable roofHD,
   *  shuttered windows, steps (hook koperasi, parametrised per location) */
  private relief(b: Batch, cx: number, o: {
    w?: number; h?: number; wall?: string; accent?: string; roof?: string;
    win?: string; shutter?: string; porchH?: number;
  } = {}) {
    const w = o.w ?? 16, h = o.h ?? 6.15, hw = w / 2;
    const wallM = lam("wall" + (o.wall ?? "#f7dc9e"), () => ({ color: o.wall ?? "#f7dc9e" }));
    const accM = lam("acc" + (o.accent ?? "#b02a30"), () => ({ color: o.accent ?? "#b02a30" }));
    const copeM = lam("copeV2", () => ({ map: stoneHD("copeV2", ["#e6dccd", "#ddd3c3", "#ece4d6", "#d6cbba"], "#aea293") }));
    const roofM = lam("roofHD" + (o.roof ?? "#b5503c"), () => ({ map: roofHD(o.roof ?? "#b5503c"), side: THREE.DoubleSide }));
    const winM = lam("win" + (o.win ?? "#2c3e55"), () => ({ color: o.win ?? "#2c3e55" }));
    const shutM = lam("shut" + (o.shutter ?? "#2f7a4a"), () => ({ color: o.shutter ?? "#2f7a4a" }));
    const porchH = o.porchH ?? 3.9;
    b.add(boxGeo(V(cx - hw, 0, -13), V(cx + hw, h, -8), 0), wallM);
    b.add(boxGeo(V(cx - hw - 0.25, 0, -13.2), V(cx + hw + 0.25, 0.55, -7.75), 2), copeM);
    b.add(boxGeo(V(cx - hw - 0.3, h - 0.33, -13.3), V(cx + hw + 0.3, h, -7.7)), accM);
    for (const x of [-0.9, -0.45, 0.45, 0.9])
      b.add(boxGeo(V(cx + x * hw - 0.34, 0, -8.18), V(cx + x * hw + 0.34, h, -7.82)), accM);
    const ridgeY = h + 2.3;
    b.add(quad(V(cx - hw - 0.9, h - 0.15, -7.15), V(cx + hw + 0.9, h - 0.15, -7.15), V(cx + hw + 0.9, ridgeY, -10.5), V(cx - hw - 0.9, ridgeY, -10.5), 4.5, 1.1), roofM);
    b.add(quad(V(cx + hw + 0.9, h - 0.15, -13.85), V(cx - hw - 0.9, h - 0.15, -13.85), V(cx - hw - 0.9, ridgeY, -10.5), V(cx + hw + 0.9, ridgeY, -10.5), 4.5, 1.1), roofM);
    b.add(tri(V(cx - hw, h, -13), V(cx - hw, h, -8), V(cx - hw, ridgeY - 0.15, -10.5)), wallM);
    b.add(tri(V(cx + hw, h, -8), V(cx + hw, h, -13), V(cx + hw, ridgeY - 0.15, -10.5)), wallM);
    b.add(boxGeo(V(cx - hw - 0.9, ridgeY - 0.1, -10.72), V(cx + hw + 0.9, ridgeY + 0.18, -10.28)), accM);
    for (const x of [-0.8, -0.275, 0.275, 0.8]) {
      const px = cx + x * hw;
      b.add(boxGeo(V(px - 0.24, 0, -6.35), V(px + 0.24, porchH, -5.87)), M.white());
      b.add(boxGeo(V(px - 0.34, porchH - 0.28, -6.45), V(px + 0.34, porchH, -5.77)), accM);
      b.add(boxGeo(V(px - 0.34, 0, -6.45), V(px + 0.34, 0.42, -5.77)), copeM);
    }
    b.add(quad(V(cx - hw + 0.4, porchH + 0.38, -5.35), V(cx + hw - 0.4, porchH + 0.38, -5.35),
      V(cx + hw - 0.4, porchH + 0.95, -8.1), V(cx - hw + 0.4, porchH + 0.95, -8.1), 3.8, 0.8), roofM);
    b.add(boxGeo(V(cx - hw + 0.4, porchH + 0.12, -5.5), V(cx + hw - 0.4, porchH + 0.4, -5.32)), accM);
    for (let i = 0; i < 3; i++)
      b.add(boxGeo(V(cx - 2.6 - i * 0.35, 0, -6.1 + i * 0.42), V(cx + 2.6 + i * 0.35, 0.42 - i * 0.14, -5.0 + i * 0.42), 2), copeM);
    b.add(boxGeo(V(cx - 1.05, 0.42, -8.06), V(cx + 1.05, 3.3, -7.86)), M.woodDark());
    b.add(boxGeo(V(cx - 0.08, 0.42, -7.9), V(cx + 0.08, 3.3, -7.8)), M.wood());
    for (const x of [-0.675, 0.675]) {
      const wx = cx + x * hw;
      b.add(boxGeo(V(wx - 1.25, 1.55, -8.1), V(wx + 1.25, 3.75, -7.88)), M.trim());
      b.add(boxGeo(V(wx - 1.05, 1.75, -8.04), V(wx + 1.05, 3.55, -7.9)), winM);
      b.add(boxGeo(V(wx - 0.05, 1.75, -7.96), V(wx + 0.05, 3.55, -7.86)), M.trim());
      b.add(boxGeo(V(wx - 1.05, 2.6, -7.96), V(wx + 1.05, 2.7, -7.86)), M.trim());
      for (const s of [-1, 1])
        b.add(boxGeo(V(wx + s * 1.32 - 0.3, 1.62, -8.02), V(wx + s * 1.32 + 0.3, 3.68, -7.9)), shutM);
      b.add(boxGeo(V(wx - 1.4, 1.38, -8.12), V(wx + 1.4, 1.56, -7.78), 2), copeM);
    }
  }

  /** demo dressing around an outdoor location: houses, hills, Kenney props,
   *  fences, optional bunting, foreground framing */
  private dress(b: Batch, cx: number, seed: number, festive: boolean) {
    const kit = this.kit;
    house(b, cx - 15.5, -12.5, 0.3, 8, 7, 5.4, seed % 7, 0);
    house(b, cx + 15.8, -13.5, -0.28, 8, 7, 5.8, (seed + 3) % 7, 0);
    house(b, cx - 25, -24, 0.14, 9, 8, 6.4, (seed + 1) % 7, 0);
    house(b, cx + 26, -26, -0.1, 9, 8, 6, (seed + 5) % 7, 0);
    house(b, cx - 13, -30, 0.05, 8, 7, 5.6, (seed + 4) % 7, 0);
    house(b, cx + 12, -34, -0.04, 9, 8, 6.2, (seed + 2) % 7, 0);
    void seed;
    const trees: [string, number, number, number][] = [
      ["tree_oak", -7.7, -2.6, 6.6], ["tree_default", 8.0, -2.2, 6.1],
      ["tree_fat", -12.5, -9.5, 6.4], ["tree_detailed", 13, -10, 7],
      ["tree_oak", -19, -17, 8.4], ["tree_default", 20, -19, 8],
      ["tree_cone", -8.8, -16, 6], ["tree-high-round", 9.2, -17, 7.4],
      ["tree_oak", -30, -34, 10], ["tree_fat", 32, -36, 9.4],
      ["tree_default", -6, -26, 7.6], ["tree_detailed", 5, -28, 8.2],
    ];
    for (const [n, x, z, h] of trees) prop(b, kit, n, cx + x, 0, z, h, x * 1.7 + seed);
    for (const [x, z, h] of [[-7.6, -7.2, 1.25], [7.6, -7.2, 1.25], [-4.9, -7.4, 1.0], [4.9, -7.4, 1.0],
      [-9.3, 1.5, 1.35], [9.6, 2.2, 1.3], [-11, -6, 1.5], [11.4, -6.5, 1.45]] as const)
      prop(b, kit, "plant_bushLarge", cx + x, 0, z, h, x + seed);
    for (const [x, z] of [[-8.2, 5.5], [8.2, 6.2], [-10.5, -1], [10.8, -0.5]] as const)
      prop(b, kit, "hedge", cx + x, 0, z, 1.15, x > 0 ? 0.25 : -0.25);
    const flowers = ["flower_redA", "flower_yellowA", "flower_purpleA"];
    for (let i = 0; i < 30; i++) {
      const x = -11 + ((i * 37 + seed * 13) % 23) + (i % 3) * 0.4, z = -6.8 + ((i * 53 + seed * 7) % 14);
      if (Math.abs(x) < 4.4 && z > -2) continue;
      prop(b, kit, flowers[i % 3], cx + x, 0, z, 0.55, i + seed);
    }
    for (let i = 0; i < 22; i++) {
      const x = -12 + ((i * 41 + seed * 17) % 25), z = -7 + ((i * 29 + seed * 11) % 15);
      if (Math.abs(x) < 4.6 && z > -2) continue;
      prop(b, kit, i % 2 ? "grass_large" : "grass", cx + x, 0, z, 0.7, i * 2 + seed);
    }
    const sgn = seed % 2 ? 1 : -1;
    prop(b, kit, "stall-red", cx - 6.7 * sgn, 0, 0.9, 2.9, 0.55 * sgn);
    prop(b, kit, "stall-green", cx + 7.0 * sgn, 0, 0.2, 2.9, -0.5 * sgn);
    prop(b, kit, "cart", cx + 6.1 * sgn, 0, 4.6, 1.9, -0.8 * sgn);
    prop(b, kit, "stall-bench", cx - 5.9 * sgn, 0, 3.6, 0.95, 0.35 * sgn);
    prop(b, kit, "lantern", cx - 5.9, 0, -3.4, 2.95);
    prop(b, kit, "lantern", cx + 5.9, 0, -3.4, 2.95);
    prop(b, kit, "banner-red", cx - 7.3, 0, -5.6, 3.9, 0.12);
    prop(b, kit, "banner-green", cx + 7.3, 0, -5.6, 3.9, -0.12);
    for (const sx of [-1, 1]) {
      for (let z = -3.5; z <= 7.5; z += 1.55)
        b.add(boxGeo(V(cx + sx * 6.15 - 0.07, 0, z - 0.07), V(cx + sx * 6.15 + 0.07, 1.02, z + 0.07)), M.woodDark());
      for (const y of [0.42, 0.82])
        b.add(boxGeo(V(cx + sx * 6.15 - 0.045, y, -3.6), V(cx + sx * 6.15 + 0.045, y + 0.11, 7.6)), M.wood());
    }
    if (festive) {
      const buntCols = ["#d23b3b", "#f3d35a", "#3f6fb5", "#f7f1e1", "#2f8a4f"];
      for (const sx of [-1, 1])
        b.add(boxGeo(V(cx + sx * 5.6 - 0.06, 0, -3.96), V(cx + sx * 5.6 + 0.06, 3.55, -3.84)), M.woodDark());
      for (let i = 0; i < 17; i++) {
        const u = i / 16, x = cx - 5.6 + u * 11.2, y = 3.55 - Math.sin(u * Math.PI) * 0.55;
        b.add(tri(V(-0.21, 0, 0), V(0.21, 0, 0), V(0, -0.46, 0)),
          lam("bunt" + buntCols[i % 5], () => ({ color: buntCols[i % 5], side: THREE.DoubleSide })),
          new THREE.Matrix4().makeTranslation(x, y, -3.9));
      }
    }
    for (let i = 0; i < 16; i++) {
      const sx = i % 2 ? 1 : -1, x = sx * (3.9 + (i % 4) * 0.55), z = 5.2 + Math.floor(i / 2) * 0.85;
      prop(b, kit, flowers[i % 3], cx + x, 0, z, 0.6, i * 1.3 + seed);
      prop(b, kit, "grass_large", cx + sx * (4.6 + (i % 3) * 0.5), 0, z + 0.4, 0.75, i + seed);
    }
    const fg = kitClone(kit, "plant_bushDetailed", 1.12);
    if (fg) { fg.position.set(cx - 4.4, 0, 8.8); this.root.add(fg); }
    const fg2 = kitClone(kit, "flower_redA", 0.8);
    if (fg2) { fg2.position.set(cx + 4.1, 0, 8.2); this.root.add(fg2); }
  }

  private buildYard(b: Batch) {
    // exact hook-v2 koperasi (approved) at x=0
    this.relief(b, YARD);
    const banner = textPlane("bannerV2", 4.4, 0.82, bannerDraw);
    banner.position.set(0, 5.3, -5.02); banner.rotation.x = -0.05;
    const sgn = signPlane("signKopV2", 3.5, 0.8, ["KOPERASI DESA", "MERAH PUTIH"], "#b02a30", "#ffffff", 104);
    sgn.position.set(0, 4.08, -5.24);
    this.root.add(banner, sgn);
    this.dress(b, YARD, 0, true);
    // Indonesian flag (hook-v2)
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 7.4, 10), M.white());
    pole.position.set(-6.9, 3.7, -4.9); pole.castShadow = true;
    this.root.add(pole);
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
    this.root.add(this.flag);
    // podium + mic (gated: speech / makan / lift / punchline)
    const pb = new Batch();
    pb.add(boxGeo(V(-0.55, 0, -0.4), V(0.55, 1.15, 0.4)), M.woodDark());
    pb.add(boxGeo(V(-0.68, 1.15, -0.5), V(0.68, 1.28, 0.5)), M.wood());
    pb.add(boxGeo(V(-0.6, 0.55, 0.4), V(0.6, 0.68, 0.46)), lam("acc#b02a30", () => ({ color: "#b02a30" })));
    pb.build(this.podium);
    const micStand = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.5, 8),
      lam("blackV2", () => ({ color: "#2a2d33" })));
    micStand.position.set(0.42, 1.9, 0.25); micStand.rotation.z = -0.35;
    const mic = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10),
      lam("blackV2", () => ({ color: "#2a2d33" })));
    mic.position.set(0.68, 2.58, 0.25);
    this.podium.add(micStand, mic);
    this.podium.position.set(0, 0, -3.35);
    this.root.add(this.podium);
  }

  private chair(b: Batch, x: number, z: number, col: string, yaw = 0) {
    const m = lam("chair" + col, () => ({ color: col }));
    const rot = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z);
    const ub = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) =>
      b.add(boxGeo(V(x0, y0, z0), V(x1, y1, z1)), m, rot);
    ub(-0.27, 0.44, -0.25, 0.27, 0.53, 0.25);
    ub(-0.27, 0.53, -0.31, 0.27, 1.04, -0.23);
    ub(-0.27, 0.82, -0.3, 0.27, 0.9, -0.24);
    for (const [dx, dz] of [[-0.21, -0.19], [0.21, -0.19], [-0.21, 0.19], [0.21, 0.19]] as const)
      ub(dx - 0.03, 0, dz - 0.03, dx + 0.03, 0.44, dz + 0.03);
  }
  private table(b: Batch, x: number, z: number, w = 2.2) {
    b.add(boxGeo(V(x - w / 2, 0.74, z - 0.45), V(x + w / 2, 0.84, z + 0.45)), M.wood());
    b.add(boxGeo(V(x - w / 2, 0.62, z - 0.38), V(x + w / 2, 0.74, z + 0.38)), M.woodDark());
    for (const [dx, dz] of [[-w / 2 + 0.12, -0.34], [w / 2 - 0.12, -0.34], [-w / 2 + 0.12, 0.34], [w / 2 - 0.12, 0.34]] as const)
      b.add(boxGeo(V(x + dx - 0.05, 0, z + dz - 0.05), V(x + dx + 0.05, 0.74, z + dz + 0.05)), M.woodDark());
  }
  private board(lines: string[], key: string) {
    const g = new THREE.Group();
    const b = new Batch();
    b.add(boxGeo(V(-1.18, 0.72, -0.07), V(1.18, 2.62, 0.07)), M.white());
    b.add(boxGeo(V(-1.26, 2.56, -0.09), V(1.26, 2.72, 0.09)), lam("acc#b02a30", () => ({ color: "#b02a30" })));
    b.add(boxGeo(V(-1.02, 0, -0.05), V(-0.88, 0.8, 0.05)), M.woodDark());
    b.add(boxGeo(V(0.88, 0, -0.05), V(1.02, 0.8, 0.05)), M.woodDark());
    b.add(boxGeo(V(-1.02, 0.18, -0.05), V(1.02, 0.3, 0.05)), M.wood());
    b.build(g);
    const t = signPlane(key, 2.2, 1.72, lines, "#fff6df", "#241726", 104);
    t.position.set(0, 1.68, 0.1);
    g.add(t);
    return g;
  }

  private buildInterior(b: Batch) {
    const cx = IN;
    const floorM = lam("floorTileV2", () => ({ map: stoneHD("floorTileV2", ["#e8dcc0", "#ded0b2", "#efe4c8", "#d5c5a2"], "#b3a284") }));
    const wallM = lam("wallInteriorV2", () => ({ color: "#f7ead0" }));
    b.add(boxGeo(V(cx - 9.5, -0.1, -10), V(cx + 9.5, 0, 9), 2), floorM);
    // patterned rug filling the floor foreground (QA: empty floor bottom 20%)
    b.add(boxGeo(V(cx - 3.7, 0.01, -2.8), V(cx + 3.7, 0.07, 4.9), 2),
      lam("rugV2", () => ({ color: "#9a5560" })));
    b.add(boxGeo(V(cx - 3.35, 0.07, -2.45), V(cx + 3.35, 0.1, 4.55), 2),
      lam("rugInV2", () => ({ color: "#a85f68" })));
    for (let i = 0; i < 5; i++)
      b.add(boxGeo(V(cx - 3.35, 0.1, -1.9 + i * 1.45), V(cx + 3.35, 0.115, -1.72 + i * 1.45), 2),
        lam("rugStripeV2", () => ({ color: "#c08088" })));
    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(17.4, 0.25, 12.6),
      lam("ceilingV2", () => ({ color: "#f6e3bc" })));
    ceiling.position.set(cx, 6.72, -2.6);
    ceiling.receiveShadow = true; // castShadow stays false: sun enters the room
    this.root.add(ceiling);
    b.add(boxGeo(V(cx - 8.5, 0, -8.7), V(cx + 8.5, 6.6, -8.1)), wallM);
    b.add(boxGeo(V(cx - 8.7, 0, -8.7), V(cx - 8.1, 6.6, 3.5)), wallM);
    b.add(boxGeo(V(cx + 8.1, 0, -8.7), V(cx + 8.7, 6.6, 3.5)), wallM);
    // wainscot + cornice bands, ceiling beams (no slab: sun still enters)
    b.add(boxGeo(V(cx - 8.5, 0, -8.16), V(cx + 8.5, 1.05, -8.04)), lam("acc#b02a30", () => ({ color: "#b02a30" })));
    b.add(boxGeo(V(cx - 8.5, 5.9, -8.16), V(cx + 8.5, 6.25, -8.04)), lam("acc#b02a30", () => ({ color: "#b02a30" })));
    for (const z of [-7.6, -4.6, -1.6, 1.4])
      b.add(boxGeo(V(cx - 8.5, 6.25, z - 0.14), V(cx + 8.5, 6.6, z + 0.14)),
        lam("beamWarmV2", () => ({ color: "#a06a38" }))); // warm wood, not grey
    // warm windows on back + side walls, with frames and mullions
    const winWarm = lam("winWarmIn", () => ({ color: "#ffd9a0" }));
    for (const x of [-5.9, 5.9]) {
      b.add(boxGeo(V(cx + x - 1.15, 1.7, -8.14), V(cx + x + 1.15, 3.9, -8.02)), M.trim());
      b.add(boxGeo(V(cx + x - 0.95, 1.9, -8.1), V(cx + x + 0.95, 3.7, -8.0)), winWarm);
      b.add(boxGeo(V(cx + x - 0.05, 1.9, -8.06), V(cx + x + 0.05, 3.7, -7.98)), M.trim());
      b.add(boxGeo(V(cx + x - 0.95, 2.75, -8.06), V(cx + x + 0.95, 2.85, -7.98)), M.trim());
    }
    for (const sx of [-1, 1]) for (const z of [-5.5, -1.5]) {
      b.add(boxGeo(V(cx + sx * 8.12 - 0.06, 1.9, z - 1.0), V(cx + sx * 8.12 + 0.06, 3.7, z + 1.0)), winWarm);
      b.add(boxGeo(V(cx + sx * 8.1 - 0.08, 1.75, z - 1.12), V(cx + sx * 8.1 + 0.08, 1.9, z + 1.12)), M.trim());
    }
    // rows of empty plastic chairs + tables, NO rice anywhere
    const cols = ["#b02a30", "#2e6f8e", "#c96f2e", "#2e6f8e"];
    for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++)
      this.chair(b, cx - 3.6 + i * 1.18 + (r % 2) * 0.3, -3.6 + r * 1.55, cols[(i + r) % 4], (i % 3 - 1) * 0.06);
    this.table(b, cx + 4.1, -4.9, 2.6); this.table(b, cx + 4.1, -2.4, 2.6);
    this.table(b, cx - 5.6, -5.4, 2.2);
    // dressed shelves right wall: jars, books, boxes (no rice sacks)
    const jarCols = ["#c96f2e", "#3e7cb1", "#b02a30", "#6a9a52", "#d9a03a", "#7a5aa0"];
    for (const y of [1.5, 2.3, 3.1]) {
      b.add(boxGeo(V(cx + 7.15, y, -6.6), V(cx + 7.95, y + 0.1, -3.4)), M.wood());
      for (let i = 0; i < 6; i++) {
        const z = -6.25 + i * 0.52;
        b.add(boxGeo(V(cx + 7.32, y + 0.1, z - 0.16), V(cx + 7.78, y + 0.62, z + 0.16)),
          lam("jar" + jarCols[(i + Math.round(y * 10)) % 6], () => ({ color: jarCols[(i + Math.round(y * 10)) % 6] })));
      }
    }
    for (let i = 0; i < 5; i++)
      b.add(boxGeo(V(cx - 6.9 + i * 0.34, 0.84, -5.75), V(cx - 6.62 + i * 0.34, 1.3, -5.35)),
        lam("jar" + jarCols[i % 6], () => ({ color: jarCols[i % 6] })));
    prop(b, this.kit, "banner-red", cx - 7.1, 0, -7.0, 3.1);
    prop(b, this.kit, "banner-green", cx + 7.1, 0, -7.0, 3.1);
    prop(b, this.kit, "plant_bushLarge", cx - 7.3, 0, -0.6, 1.05);
    prop(b, this.kit, "plant_bushLarge", cx + 7.3, 0, 0.8, 1.0);
    prop(b, this.kit, "stall-bench", cx - 6.4, 0, 2.6, 0.9, 0.4);
    // foreground dressing: chair backs + table edge low in frame
    this.chair(b, cx - 1.0, 5.15, "#2e6f8e", Math.PI + 0.18);
    this.chair(b, cx + 1.05, 5.3, "#b02a30", Math.PI - 0.14);
    this.table(b, cx - 2.35, 5.55, 2.4);
    const banner = textPlane("bannerV2", 4.4, 0.82, bannerDraw);
    banner.position.set(cx, 5.35, -7.95);
    const sgn = signPlane("signKopV2", 3.5, 0.8, ["KOPERASI DESA", "MERAH PUTIH"], "#b02a30", "#ffffff", 104);
    sgn.position.set(cx, 4.15, -7.97);
    this.root.add(banner, sgn);
    // warm light shafts from the back windows
    const shaftMat = new THREE.MeshBasicMaterial({
      color: "#ffdfae", transparent: true, opacity: 0.16, depthWrite: false,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    });
    for (const x of [-5.9, 5.9]) {
      const shaft = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 7.5), shaftMat);
      shaft.position.set(cx + x + 0.7, 2.1, -4.6);
      shaft.rotation.set(1.05, 0, 0.12);
      shaft.layers.set(NOINK); shaft.renderOrder = 0.4;
      this.root.add(shaft);
    }
    this.boardA = this.board(["KLARIFIKASI 1", "2 KARUNG", "DIALIHKAN"], "boardK1V2");
    this.boardB = this.board(["KLARIFIKASI 2", "TOTAL PROGRAM", "KAS 300 JUTAAN"], "boardK2V2");
    this.boardC = this.board(["KLARIFIKASI 3", "MASIH DALAM", "PROSES"], "boardK3V2");
    for (const bd of [this.boardA, this.boardB, this.boardC]) {
      bd.position.set(cx - 0.82, 0, 0.2); bd.rotation.y = 0.06; bd.scale.setScalar(1.0);
      this.root.add(bd);
    }
    // phone-camera flash sprite (sentence 7, at "memotretnya")
    const flashTex = ctex("flashV2", 128, 128, (g) => {
      const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
      gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,246,210,0.9)");
      gr.addColorStop(1, "rgba(255,246,210,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      g.strokeStyle = "rgba(255,255,255,0.95)"; g.lineWidth = 5;
      for (const a of [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4]) {
        g.beginPath();
        g.moveTo(64 - Math.cos(a) * 60, 64 - Math.sin(a) * 60);
        g.lineTo(64 + Math.cos(a) * 60, 64 + Math.sin(a) * 60);
        g.stroke();
      }
    });
    this.flash = new THREE.Sprite(new THREE.SpriteMaterial({
      map: flashTex, color: new THREE.Color(2.4, 2.3, 2.0), transparent: true,
      depthWrite: false, opacity: 0, fog: false,
    }));
    this.flash.position.set(cx + 0.95, 2.25, 2.35);
    this.flash.layers.set(NOINK); this.flash.visible = false;
    this.root.add(this.flash);
  }

  private buildPosRumah(b: Batch) {
    const cx = POS;
    this.dress(b, cx, 2, false);
    // pos ronda (left): posts, bench platform, pyramid roofHD, sign
    for (const [dx, dz] of [[-1.6, -1.3], [1.6, -1.3], [-1.6, 1.3], [1.6, 1.3]] as const)
      b.add(boxGeo(V(cx - 3.1 + dx - 0.12, 0, -5 + dz - 0.12), V(cx - 3.1 + dx + 0.12, 3.0, -5 + dz + 0.12)), M.woodDark());
    b.add(boxGeo(V(cx - 4.9, 0.52, -6.5), V(cx - 1.3, 0.72, -3.5)), M.wood());
    b.add(boxGeo(V(cx - 4.9, 0, -6.5), V(cx - 1.3, 0.52, -6.2)), M.woodDark());
    b.add(boxGeo(V(cx - 4.9, 0, -3.8), V(cx - 1.3, 0.52, -3.5)), M.woodDark());
    b.add(boxGeo(V(cx - 4.75, 2.86, -6.35), V(cx - 1.45, 3.02, -3.65)), M.wood());
    const roofPos = new THREE.Mesh(new THREE.ConeGeometry(3.25, 1.6, 4),
      lam("roofHD#b5503c", () => ({ map: roofHD("#b5503c"), side: THREE.DoubleSide })));
    roofPos.position.set(cx - 3.1, 3.82, -5); roofPos.rotation.y = Math.PI / 4;
    roofPos.castShadow = true; roofPos.receiveShadow = true;
    this.root.add(roofPos);
    const sPos = signPlane("signPosV2", 2.1, 0.58, ["POS RONDA"], "#2e5a3a", "#ffffff", 118);
    sPos.position.set(cx - 2.85, 2.75, -3.6);
    this.root.add(sPos);
    // kentongan hanging in the pos
    const kent = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.95, 12), M.wood());
    kent.position.set(cx - 4.35, 2.15, -4.4); kent.castShadow = true;
    this.root.add(kent);
    // rumah Pak Hendra (right): house() relief + porch steps + sign post
    house(b, cx + 4.3, -10.6, -0.06, 7.4, 6, 4.3, 4, 0);
    const copeM = lam("copeV2", () => ({ map: stoneHD("copeV2", ["#e6dccd", "#ddd3c3", "#ece4d6", "#d6cbba"], "#aea293") }));
    for (let i = 0; i < 3; i++)
      b.add(boxGeo(V(cx + 2.6 - i * 0.3, 0, -7.3 + i * 0.4), V(cx + 6.0 + i * 0.3, 0.4 - i * 0.13, -6.4 + i * 0.4), 2), copeM);
    for (const x of [2.75, 5.85]) {
      b.add(boxGeo(V(cx + x - 0.11, 0, -6.35), V(cx + x + 0.11, 2.7, -6.13)), M.white());
      b.add(boxGeo(V(cx + x - 0.17, 2.48, -6.41), V(cx + x + 0.17, 2.7, -6.07)), lam("acc#b02a30", () => ({ color: "#b02a30" })));
    }
    b.add(quad(V(cx + 2.2, 2.95, -5.95), V(cx + 6.4, 2.95, -5.95), V(cx + 6.4, 3.45, -7.7), V(cx + 2.2, 3.45, -7.7), 2, 0.5),
      lam("roofHD#a34a34", () => ({ map: roofHD("#a34a34"), side: THREE.DoubleSide })));
    const sRumah = signPlane("signRumahV2", 2.7, 0.61, ["RUMAH PAK HENDRA"], "#5f3d22", "#fff6df", 92);
    sRumah.position.set(cx + 4.05, 2.85, -5.9);
    this.root.add(sRumah);
  }

  private buildWarung(b: Batch) {
    const cx = WAR;
    this.relief(b, cx, { w: 13.5, h: 5.0, wall: "#f0dfba", accent: "#2e6f8e", roof: "#a34a34", shutter: "#b02a30", porchH: 3.35 });
    const sgn = signPlane("signWarungV2", 4.3, 0.82, ["WARUNG BU SARI"], "#2e6f8e", "#ffffff", 104);
    sgn.position.set(cx, 3.55, -5.2);
    this.root.add(sgn);
    this.dress(b, cx, 3, false);
    // counter + shelves with jars under the porch
    b.add(boxGeo(V(cx - 4.9, 0, -5.7), V(cx + 0.3, 1.05, -4.8)), M.wood());
    b.add(boxGeo(V(cx - 5.1, 1.05, -5.85), V(cx + 0.5, 1.18, -4.65)), M.woodDark());
    for (const y of [1.75, 2.5]) {
      b.add(boxGeo(V(cx - 5.9, y, -7.85), V(cx - 1.1, y + 0.1, -7.5)), M.wood());
      const jarCols = ["#c96f2e", "#3e7cb1", "#b02a30", "#6a9a52", "#d9a03a", "#7a5aa0"];
      for (let i = 0; i < 6; i++) {
        const x = cx - 5.5 + i * 0.8;
        b.add(boxGeo(V(x - 0.18, y + 0.1, -7.82), V(x + 0.18, y + 0.64, -7.54)),
          lam("jar" + jarCols[(i + Math.round(y * 10)) % 6], () => ({ color: jarCols[(i + Math.round(y * 10)) % 6] })));
      }
    }
    // hanging snack packets + scale: post, beam, dial, needle, pan (animated)
    const metal = lam("metalV2", () => ({ color: "#8d949c" }));
    const black = lam("blackV2", () => ({ color: "#2a2d33" }));
    b.add(boxGeo(V(cx + 1.75, 0, -3.85), V(cx + 2.05, 2.55, -3.55)), metal);
    b.add(boxGeo(V(cx + 0.75, 2.47, -3.82), V(cx + 3.05, 2.61, -3.58)), metal);
    b.add(boxGeo(V(cx + 1.25, 0, -4.3), V(cx + 2.55, 0.16, -3.1)), black);
    const dial = textPlane("dialV2", 1.3, 1.3, (g, W, H) => {
      g.fillStyle = "#fffdf4"; g.beginPath(); g.arc(W / 2, H / 2, W * 0.47, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "#241726"; g.lineWidth = 16; g.stroke();
      for (let i = 0; i <= 10; i++) {
        const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
        g.lineWidth = 7; g.beginPath();
        g.moveTo(W / 2 + Math.cos(a) * W * 0.38, H / 2 + Math.sin(a) * H * 0.38);
        g.lineTo(W / 2 + Math.cos(a) * W * 0.44, H / 2 + Math.sin(a) * H * 0.44);
        g.stroke();
      }
      g.fillStyle = "#c0353a"; g.textAlign = "center";
      g.font = "900 200px Arial, sans-serif"; g.fillText("1", W / 2, H * 0.42);
      g.font = "900 96px Arial, sans-serif"; g.fillText("KARUNG", W / 2, H * 0.64);
    });
    (dial.material as THREE.MeshBasicMaterial).transparent = true;
    dial.position.set(cx + 1.9, 1.82, -3.47);
    this.root.add(dial);
    const needleGeo = new THREE.BoxGeometry(0.045, 0.52, 0.03);
    needleGeo.translate(0, 0.2, 0);
    this.needle = new THREE.Mesh(needleGeo, lam("acc#b02a30", () => ({ color: "#b02a30" })));
    this.needle.position.set(cx + 1.9, 1.82, -3.41);
    this.root.add(this.needle);
    const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.72, 0.12, 26), metal);
    pan.position.y = 0.62; pan.castShadow = true;
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.8, 6), black);
    chain.position.y = 1.58;
    const onPan = sack(4);
    onPan.position.y = 0.68; onPan.rotation.y = 1.38; onPan.scale.setScalar(0.98);
    this.panGrp.add(pan, chain, onPan);
    this.panGrp.position.set(cx + 2.65, 0, -3.7);
    this.root.add(this.panGrp);
    // paper evidence on an easel: five on paper
    const easelGrp = new THREE.Group();
    const easel = new Batch();
    easel.add(boxGeo(V(-0.62, 0, -0.05), V(-0.5, 1.7, 0.05)), M.woodDark());
    easel.add(boxGeo(V(0.5, 0, -0.05), V(0.62, 1.7, 0.05)), M.woodDark());
    easel.add(boxGeo(V(-0.72, 0.62, -0.04), V(0.72, 0.74, 0.06)), M.wood());
    easel.build(easelGrp);
    easelGrp.position.set(cx - 1.95, 0, -3.18);
    const paper = signPlane("paper5V2", 1.45, 1.8, ["TANDA TERIMA", "5 KARUNG"], "#fffdf4", "#c0353a", 118);
    paper.position.set(cx - 1.95, 1.62, -3.1); paper.rotation.z = -0.04;
    this.root.add(easelGrp, paper);
  }

  private buildAntre(b: Batch) {
    const cx = ANT;
    this.relief(b, cx, { w: 16, h: 5.6, wall: "#f3e3c2", accent: "#2e5a3a", roof: "#8a5a34", shutter: "#2e5a3a", porchH: 3.6 });
    const sgn = signPlane("signBagiV2", 3.9, 0.7, ["PEMBAGIAN BANTUAN"], "#2e5a3a", "#ffffff", 72);
    sgn.position.set(cx, 3.85, -5.2);
    const banner = textPlane("bannerV2", 4.4, 0.82, bannerDraw);
    banner.position.set(cx, 4.95, -5.05); banner.rotation.x = -0.05;
    this.root.add(sgn, banner);
    this.dress(b, cx, 4, true);
    this.table(b, cx + 2.7, -2.9, 2.6);
    this.table(b, cx - 4.6, -4.9, 2.4);
  }

  private buildDapur(b: Batch) {
    const cx = DAP;
    this.relief(b, cx, {
      w: 15, h: 4.9, wall: "#e2cfa6", accent: "#5f3d22", roof: "#a34a34",
      win: "#ffca7a", shutter: "#5f3d22", porchH: 3.3,
    });
    const sgn = signPlane("signDapurV2", 4.2, 0.84, ["DAPUR BU SARI"], "#5f3d22", "#fff6df", 104);
    sgn.position.set(cx + 0.2, 3.5, -5.2);
    // no banner-memory plane here (QA: it cropped at the frame edge);
    // DAPUR BU SARI is the named sign of the closing shot
    this.root.add(sgn);
    this.dress(b, cx, 5, false);
    // woven mat, communal pot on stove, fire, steam, hanging lanterns
    b.add(boxGeo(V(cx - 3.1, 0.02, -1.8), V(cx + 3.9, 0.09, 2.9), 2),
      lam("matWovenV2", () => ({ color: "#8a4f58" })));
    b.add(boxGeo(V(cx - 1.82, 0, 0.95), V(cx - 0.42, 0.62, 2.2)), lam("blackV2", () => ({ color: "#2a2d33" })));
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.8, 0.88, 28),
      lam("metalV2", () => ({ color: "#8d949c" })));
    pot.position.set(cx - 1.12, 1.0, 1.55); pot.scale.setScalar(0.78); pot.castShadow = true;
    const riceTop = new THREE.Mesh(new THREE.CircleGeometry(0.88, 28),
      lam("riceTopV2", () => ({ color: "#fffdf2" })));
    riceTop.rotation.x = -Math.PI / 2; riceTop.position.set(cx - 1.12, 1.36, 1.55); riceTop.scale.setScalar(0.78);
    this.root.add(pot, riceTop);
    for (let i = 0; i < 5; i++) {
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.58, 8),
        new THREE.MeshBasicMaterial({ color: i % 2 ? "#ff8a3a" : "#ffc23a" }));
      flame.position.set(cx - 1.6 + i * 0.24, 0.44, 2.27);
      flame.layers.set(NOINK); flame.visible = false;
      this.flames.push(flame); this.root.add(flame);
    }
    for (let i = 0; i < 7; i++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.22 + i * 0.05, 14, 10),
        new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.17, depthWrite: false }));
      s.position.set(cx - 1.12 + Math.sin(i * 1.7) * 0.3, 1.7 + i * 0.34, 1.55);
      s.scale.set(1.3, 0.62, 1);
      s.layers.set(NOINK); s.visible = false;
      this.steam.push(s); this.root.add(s);
    }
    const glowTex = ctex("glowV2", 128, 128, (g) => {
      const gr = g.createRadialGradient(64, 64, 6, 64, 64, 64);
      gr.addColorStop(0, "rgba(255,214,150,0.95)"); gr.addColorStop(0.4, "rgba(255,180,100,0.45)");
      gr.addColorStop(1, "rgba(255,180,100,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    });
    for (const x of [-4.3, 4.0]) {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10),
        new THREE.MeshBasicMaterial({ color: "#ffd9a0" }));
      lamp.position.set(cx + x, 2.95, -3.7); lamp.layers.set(NOINK);
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.6, 6),
        lam("blackV2", () => ({ color: "#2a2d33" })));
      cord.position.set(cx + x, 3.42, -3.7);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTex, color: new THREE.Color(1.8, 1.3, 0.8), transparent: true,
        depthWrite: false, opacity: 0, fog: false,
      }));
      glow.position.set(cx + x, 2.95, -3.55); glow.scale.setScalar(3.4);
      glow.layers.set(NOINK);
      this.lampGlows.push(glow);
      this.root.add(lamp, cord, glow);
    }
    // low lesehan table on the mat, bowls ON the table (not on the ground)
    b.add(boxGeo(V(cx - 0.55, 0.4, 0.35), V(cx + 1.75, 0.52, 1.55)), M.wood());
    for (const [dx, dz] of [[-0.4, 0.5], [1.8, 0.5], [-0.4, 1.4], [1.8, 1.4]] as const)
      b.add(boxGeo(V(cx + dx - 0.06, 0, dz - 0.06), V(cx + dx + 0.06, 0.4, dz + 0.06)), M.woodDark());
    for (const [x, z] of [[-0.15, 1.15], [0.7, 0.75], [1.45, 1.2], [0.85, 1.35]] as const) {
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.19, 0.18, 18),
        lam("bowlV2", () => ({ color: "#2e6f8e" })));
      bowl.position.set(cx + x, 0.61, z); bowl.castShadow = true;
      const fillTop = new THREE.Mesh(new THREE.CircleGeometry(0.26, 18),
        lam("riceTopV2", () => ({ color: "#fffdf2" })));
      fillTop.rotation.x = -Math.PI / 2; fillTop.position.set(cx + x, 0.71, z);
      this.root.add(bowl, fillTop);
    }
  }

  /** gated evidence props: hook sacks, pos/rumah sacks+tags, open sekam sack */
  private buildEvidence() {
    const stack: [number, number, number, number, number][] = [
      [-2.42, 0, 1.3, 2.0, 1.02], [-1.48, 0, 1.66, 1.8, 1.06], [-0.55, 0, 1.38, 2.15, 1.0],
      [-1.98, 0.86, 1.52, 1.95, 0.98], [-1.02, 0.88, 1.6, 2.1, 1.0],
    ];
    stack.forEach(([x, y, z, ry, s], i) => {
      const sk = sack(i + 1);
      sk.position.set(x, y, z); sk.rotation.y = ry; sk.scale.setScalar(s);
      this.hookSacks.add(sk);
    });
    const one = sack(9);
    one.position.set(1.92, 0, 3.05); one.rotation.y = 1.9; one.scale.setScalar(1.12);
    this.hookSacks.add(one);
    // no 5 KARUNG board: it cropped at the frame edge in every hook key;
    // five sacks vs one + Galih's receipt carry the evidence
    this.root.add(this.hookSacks);
    // pos + rumah sacks with tags on posts
    const s1 = sack(6); s1.position.set(POS - 3.05, 0.72, -3.85); s1.rotation.y = 1.72; s1.scale.setScalar(1.5);
    const s2 = sack(7); s2.position.set(POS + 4.3, 0, -4.6); s2.rotation.y = 1.42; s2.scale.setScalar(1.55);
    this.root.add(s1, s2);
    const mkTag = (key: string, label: string, fs: number, x: number, y: number, z: number, w: number) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.09, y, 0.09), M.woodDark());
      p.position.set(x, y / 2, z - 0.06); p.castShadow = true;
      const t = textPlane(key, w, 0.52, tagDraw(label, fs));
      (t.material as THREE.MeshBasicMaterial).transparent = true;
      t.position.set(x, y, z);
      this.root.add(p, t);
    };
    mkTag("tagOpsV2", "OPERASIONAL", 96, POS - 2.8, 2.18, -2.95, 1.7);
    mkTag("tagTamuV2", "TAMU KEHORMATAN", 78, POS + 3.95, 2.32, -4.85, 1.95);
    // closed sack on the distribution table (queue sentence), then opened
    const ts = sack(8);
    ts.position.set(ANT + 2.7, 0.84, -2.9); ts.rotation.y = 1.35; ts.scale.setScalar(1.15);
    this.tableSack.add(ts);
    this.root.add(this.tableSack);
    const os = openSack();
    os.rotation.y = 1.6; // BERAS band centred on the lens (was BERA at 1.95)
    this.openGrp.add(os);
    this.root.add(this.openGrp);
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.55, 0.09), M.woodDark());
    sp.position.set(0, 0.78, -0.06); sp.castShadow = true;
    const st = textPlane("tagSekamV2", 0.88, 0.38, tagDraw("SEKAM", 150));
    (st.material as THREE.MeshBasicMaterial).transparent = true;
    st.position.set(0, 1.62, 0); st.rotation.z = -0.06;
    this.sekamTag.add(sp, st);
    this.root.add(this.sekamTag);
  }

  // ---------- cast helpers ----------
  private galih(key: string, expr: Expr, opts: Parameters<typeof drawGalih>[1],
    x: number, z: number, scale = 1.15, extra: Partial<Place> = {}): Place {
    return { key, draw: drawGalih(expr, opts), x, z, scale, ...extra };
  }
  private warga(i: number, expr: Expr, x: number, z: number, scale = 1.02,
    prop: "clap" | "bowl" | null = null): Place {
    const o = WARGA[i % WARGA.length];
    return {
      key: `warga${i}-${expr}-${prop ?? "stand"}`,
      draw: drawPerson(o, expr, { seed: 11 + i * 3, prop, head: o.dress ? "bun" : null }),
      x, z, scale, bob: prop === "clap" ? "clap" : "idle",
    };
  }
  private wargaRow(cx: number, z: number, n: number, expr: Expr, clap = false, spread = 1.3, scale = 1.02): Place[] {
    const out: Place[] = [];
    for (let i = 0; i < n; i++)
      out.push(this.warga(i, expr, cx + (i - (n - 1) / 2) * spread, z + (i % 2) * 0.35, scale, clap ? "clap" : null));
    return out;
  }
  /** Hendra speech arm: wave value cycles 4 bucketed draw keys */
  private hendraSpeech(f: number, x: number, z: number, scale: number): Place {
    const wb = Math.floor(f / 7) % 4;
    const wave = [-1, -0.25, 0.55, 1][wb];
    return {
      key: `hendra-speech-w${wb}`,
      draw: drawPerson(HENDRA, "grin", { seed: 7, head: "peci", wave, look: 0.2 }),
      x, z, scale,
    };
  }

  private shot(si: number, f: number, local: number): Shot {
    switch (si) {
      case 0: case 1: { // hook: exact hook-v2 keys across f0..186
        const KEYS = [
          { f: 0, k: K([2.85, 2.0, 7.9], [0.8, 1.82, 2.2], 40, -0.02) },
          { f: 58, k: K([1.5, 2.35, 12.7], [-0.25, 2.05, -0.8], 46, 0) },
          { f: 122, k: K([-2.0, 2.65, 14.6], [0.0, 2.15, -1.8], 47, 0.02) },
          { f: 186, k: K([-3.9, 2.85, 15.6], [0.25, 2.2, -2.2], 47, 0.03) },
        ];
        let a = KEYS[0], bb = KEYS[1];
        for (let i = 1; i < KEYS.length; i++) if (f >= KEYS[i - 1].f) { a = KEYS[i - 1]; bb = KEYS[i]; }
        return {
          a: a.k, b: bb.k, u: glide((f - a.f) / (bb.f - a.f)), focus: [0.4, 1.8, 2.2],
          places: [this.galih("galih-hook-v2", "shock", { receipt: true, look: -0.9 }, 0.82, 2.45, 1.18)],
        };
      }
      case 2: // Galih smells the air nose-first, large, banner+sign full behind
        return {
          a: K([1.35, 2.05, 8.7], [0.0, 1.45, 1.6], 46, -0.015),
          b: K([-0.55, 2.2, 9.0], [-0.05, 1.5, 1.7], 46, 0.01),
          places: [this.galih("galih-smell-v2", "neutral", { smell: true, look: -0.4 }, 0.1, 3.95, 1.4,
            { rotZ: 0.03 + Math.sin(f / 9) * 0.02 })],
        };
      case 3: // banner reveal: tilt up from Galih to the spanduk, fully in frame
        return {
          a: K([1.1, 1.85, 9.4], [0.25, 2.1, 0.5], 45, 0),
          b: K([-0.7, 2.35, 12.6], [-0.1, 4.1, -5.0], 47, 0.015),
          u: glide((local - 18) / 95),
          places: [this.galih("galih-banner-v2", "shock", { look: 0.3 }, 2.0, 3.7, 1.22)],
        };
      case 4: // Hendra speech large in front of podium, warga foreground pair
        return {
          a: K([-0.3, 2.15, 7.3], [0.0, 1.75, 0.2], 46, -0.015),
          b: K([0.3, 2.25, 7.5], [0.05, 1.8, 0.1], 46, 0.012),
          places: [
            this.hendraSpeech(f, 0, 0.4, 1.72),
            this.warga(0, "grin", -0.7, 2.6, 0.9, "clap"),
            this.warga(1, "grin", 0.7, 2.7, 0.9, "clap"),
          ],
        };
      case 5: // warga tepuk tangan large foreground, karungnya belum terlihat
        return {
          a: K([0.3, 2.2, 7.6], [0.0, 1.8, 0.4], 46, 0.015),
          b: K([-0.3, 2.3, 7.8], [-0.05, 1.85, 0.3], 46, -0.012),
          places: [
            this.hendraSpeech(f, 0, 0.2, 1.58),
            this.warga(0, "grin", -0.8, 2.7, 0.92, "clap"),
            this.warga(1, "grin", 0.0, 2.95, 0.95, "clap"),
            this.warga(2, "grin", 0.8, 2.7, 0.92, "clap"),
            this.galih("galih-claplook-v2", "neutral", { look: 0.6 }, 1.08, 1.7, 1.1),
          ],
        };
      case 6: // Lestari hands the receipt, Galih photographs it (flash chunk 3)
        return {
          a: K([IN - 0.6, 2.25, 7.6], [IN - 0.05, 1.8, 1.2], 46, -0.015),
          b: K([IN + 0.55, 2.15, 7.3], [IN + 0.05, 1.8, 1.3], 46, 0.01),
          places: [
            { key: "lestari-receipt-v2", draw: drawPerson(LESTARI, "smile", {
                seed: 9, head: "hijab", look: 0.5, prop: "paper",
                paperLines: ["TANDA TERIMA", "5 KARUNG"],
              }), x: IN - 0.78, z: 1.55, scale: 1.42 },
            this.galih("galih-photo-v2", "neutral", { phone: true, look: -0.6 }, IN + 0.82, 1.85, 1.36),
          ],
        };
      case 7: // interior: chairs + empty floor where rice should be, Galih large
        return {
          a: K([IN - 1.3, 2.55, 9.6], [IN - 0.45, 1.62, -1.6], 47, -0.01),
          b: K([IN + 1.2, 2.45, 9.8], [IN + 0.3, 1.58, -1.2], 47, 0.012),
          places: [
            this.galih("galih-interior-v2", "shock", { look: -0.5 }, IN + 1.35, 2.9, 1.34),
            { key: "lestari-folder-v2", draw: drawPerson(LESTARI, "smile", {
                seed: 9, head: "hijab", look: 0.5, prop: "folder",
              }), x: IN - 1.85, z: -0.6, scale: 1.12 },
          ],
        };
      case 8: case 9: case 16: { // klarifikasi: Lestari large + board, Galih bg
        const lines = si === 8 ? ["KLARIFIKASI 1", "2 KARUNG"]
          : si === 9 ? ["KLARIFIKASI 2", "300 JUTAAN"]
          : ["KLARIFIKASI 3", "PROSES"];
        const flip = si === 9 ? -1 : 1;
        return {
          a: K([IN + 1.1 * flip, 2.3, 9.3], [IN - 0.05, 1.78, 0.3], 46, -0.012 * flip),
          b: K([IN - 0.55 * flip, 2.2, 9.5], [IN - 0.05, 1.8, 0.25], 46, 0.01 * flip),
          places: [
            { key: `lestari-paper${si}-v2`, draw: drawPerson(LESTARI, "neutral", {
                seed: 9, head: "hijab", look: -0.3, prop: "paper", paperLines: lines,
              }), x: IN + 0.85, z: 1.95, scale: 1.52 },
          ],
        };
      }
      case 10: { // pos sack+tag -> rumah sack+tag pan, Galih walks with the pan
        const panU = glide((local - 40) / 55);
        return {
          a: K([POS - 1.85, 2.25, 3.5], [POS - 2.15, 1.8, -3.0], 46, -0.015),
          b: K([POS + 3.05, 2.3, 3.1], [POS + 3.5, 1.85, -3.4], 46, 0.015),
          u: panU,
          places: [this.galih("galih-pos-v2", "stern", { look: panU < 0.5 ? -0.7 : 0.6 },
            POS + lerp(-1.35, 2.8, panU), -2.25, 1.42, { bob: panU > 0.02 && panU < 0.98 ? "step" : "idle" })],
        };
      }
      case 11: // warung: paper easel + dial + pan sack all in frame, Sari large
        return {
          a: K([WAR - 0.45, 2.35, 8.5], [WAR + 0.1, 1.85, -1.6], 52, -0.012),
          b: K([WAR + 0.65, 2.45, 8.8], [WAR + 0.15, 1.9, -1.8], 52, 0.01),
          places: [
            { key: "sari-warung-v2", draw: drawPerson(SARI, "neutral", { seed: 13, head: "bun", look: 0.5 }),
              x: WAR - 0.65, z: -0.55, scale: 1.62 },
            this.galih("galih-weigh-v2", "stern", { receipt: true, look: 0.7 }, WAR + 0.42, 2.35, 1.62),
          ],
        };
      case 12: // debt book close: Sari + book large, Galih reaction
        return {
          a: K([WAR + 0.55, 2.25, 7.5], [WAR - 0.05, 1.8, 0.9], 46, 0.012),
          b: K([WAR - 0.55, 2.15, 7.2], [WAR - 0.1, 1.82, 1.0], 46, -0.01),
          places: [
            { key: "sari-book-v2", draw: drawPerson(SARI, "smile", { seed: 13, head: "bun", prop: "book", look: 0.4 }),
              x: WAR - 0.98, z: 1.25, scale: 1.52 },
            this.galih("galih-book-v2", "neutral", { look: -0.7 }, WAR + 0.85, 1.75, 1.36),
          ],
        };
      case 13: { // queue shuffles forward, Bu Painem large at the front
        const step = glide(clamp01(local / Math.max(1, sentenceDur(13))) * 1.15);
        const q: Place[] = [
          { key: "painem-queue-v2", draw: drawPerson(PAINEM, "stern", { seed: 15, head: "bunGrey", look: 0.4 }),
            x: ANT + 1.45 + step * 0.35, z: 0.85 - step * 0.25, scale: 1.58, bob: "step" },
        ];
        const qpos: [number, number, number][] = [[0.5, 1.75, 1.28], [-0.45, 2.55, 1.22], [-1.05, 3.0, 1.16]];
        qpos.forEach(([qx, qz, qs], i) => {
          const p = this.warga(i + 1, i % 2 ? "neutral" : "smile_closed",
            ANT + qx + step * 0.35, qz - step * 0.25, qs);
          p.bob = "step";
          q.push(p);
        });
        return {
          a: K([ANT - 0.85, 2.45, 8.9], [ANT + 0.3, 1.9, -0.4], 47, -0.012),
          b: K([ANT + 0.95, 2.55, 9.2], [ANT + 0.55, 1.92, -0.7], 47, 0.01),
          places: q,
        };
      }
      case 14: // last sack opened: sack evidence large, Painem/Galih large sides
        return {
          a: K([ANT - 0.35, 3.4, 9.2], [ANT + 0.3, 1.6, 1.2], 47, -0.01),
          b: K([ANT + 0.75, 3.25, 8.9], [ANT + 0.38, 1.55, 1.35], 47, 0.01),
          u: glide((local - 25) / 70),
          places: [
            { key: "painem-shock-v2", draw: drawPerson(PAINEM, "shock", { seed: 15, head: "bunGrey", look: 0.5 }),
              x: ANT - 0.92, z: 1.55, scale: 1.56 },
            this.galih("galih-husk-v2", "shock", { look: -0.5 }, ANT + 1.68, 1.45, 1.5),
            this.warga(2, "shock", ANT - 1.9, -1.7, 0.98),
            this.warga(4, "neutral", ANT + 2.05, -1.6, 0.98),
          ],
        };
      case 15: // Hendra "jangan lupa makan" large, hungry Painem/Galih foreground
        return {
          a: K([0.35, 2.2, 7.6], [0.0, 1.82, 0.2], 46, 0.012),
          b: K([-0.35, 2.3, 7.9], [-0.05, 1.85, 0.1], 46, -0.01),
          u: glide((local - 45) / 70),
          places: [
            this.hendraSpeech(f, 0, 0.35, 1.68),
            { key: "painem-hungry-v2", draw: drawPerson(PAINEM, "pained", { seed: 15, head: "bunGrey", look: 0.3 }),
              x: -0.72, z: 2.45, scale: 1.14 },
            this.galih("galih-makan-v2", "stern", { look: -0.6 }, 0.72, 2.5, 1.12),
          ],
        };
      case 17: // process on paper, husk in our sack: Galih + sack + Painem large
        return {
          a: K([ANT - 0.45, 2.7, 8.8], [ANT + 0.25, 1.7, 1.0], 47, -0.012),
          b: K([ANT + 0.5, 2.85, 8.5], [ANT + 0.32, 1.65, 1.15], 47, 0.01),
          places: [
            this.galih("galih-paperhusk-v2", "stern", { receipt: true, look: 0.5 }, ANT - 0.66, 2.1, 1.4),
            { key: "painem-stern-v2", draw: drawPerson(PAINEM, "stern", { seed: 15, head: "bunGrey", look: -0.4 }),
              x: ANT + 1.62, z: 1.3, scale: 1.34 },
          ],
        };
      case 18: { // Pak Wiryo large: tasbih, head shake (bucketed), Galih reaction
        const hb = Math.round(Math.sin(local / 8) * 2); // -2..2
        return {
          a: K([ANT - 0.75, 2.35, 8.1], [ANT + 0.05, 1.85, 0.8], 46, -0.012),
          b: K([ANT + 0.85, 2.45, 8.4], [ANT + 0.15, 1.88, 0.7], 46, 0.01),
          places: [
            { key: `wiryo-tasbih-h${hb}`, draw: drawPerson(WIRYO, "neutral", {
                seed: 17, head: "peci", prop: "tasbih", headTilt: hb * 2.2, look: 0.3,
              }), x: ANT - 0.58, z: 1.65, scale: 1.56 },
            this.galih("galih-wiryo-v2", "neutral", { look: -0.6 }, ANT + 1.08, 2.05, 1.32),
            this.warga(3, "neutral", ANT - 1.98, -1.3, 0.94),
            this.warga(5, "smile_closed", ANT + 2.05, -1.4, 0.94),
          ],
        };
      }
      case 19: { // Bu Painem lifts the last sack overhead, large
        const lift = glide((local - 8) / 52);
        return {
          a: K([-0.65, 2.5, 8.5], [0.0, 2.0, 0.5], 47, -0.012),
          b: K([0.65, 2.65, 8.8], [0.05, 2.1, 0.4], 47, 0.01),
          u: glide(local / 70),
          places: [
            { key: "painem-lift-v2", draw: drawPerson(PAINEM, "pained", {
                seed: 15, head: "bunGrey", prop: "liftSack", look: 0.5,
              }), x: -0.78, z: 1.95, scale: 1.52, y: -0.16 + lift * 0.46, bob: "strain",
              rotZ: Math.sin(f / 7) * 0.012 },
            { key: "hendra-bg-v2", draw: drawPerson(HENDRA, "nervous", { seed: 7, head: "peci", look: -0.4 }),
              x: 1.85, z: -2.0, scale: 1.46 },
            this.galih("galih-lift-v2", "smile", { look: -0.6 }, 1.08, 2.35, 1.3),
            this.warga(0, "shock", -1.55, 0.25, 1.04),
            this.warga(2, "grin", -1.8, -1.5, 0.96),
          ],
        };
      }
      case 20: // punchline hold: Painem large stern, Hendra nervous, Galih grin
        return {
          a: K([0.55, 2.55, 8.7], [0.1, 2.05, 0.6], 47, 0.01),
          b: K([0.95, 2.5, 9.0], [0.2, 2.05, 0.5], 47, 0.015),
          places: [
            { key: "painem-punch-v2", draw: drawPerson(PAINEM, "stern", {
                seed: 15, head: "bunGrey", prop: "liftSack", look: 0.5,
              }), x: -0.82, z: 2.0, scale: 1.54, y: 0.3, bob: "strain" },
            { key: "hendra-nervous-v2", draw: drawPerson(HENDRA, "nervous", { seed: 7, head: "peci", look: -0.5 }),
              x: 1.72, z: -2.0, scale: 1.5 },
            this.galih("galih-punch-v2", "smile", { look: -0.6 }, 1.18, 2.75, 1.26),
          ],
        };
      case 21: // warm night: pot+steam left, Galih smells warm rice large right
        return {
          a: K([DAP - 0.55, 2.5, 9.4], [DAP - 0.12, 1.9, 0.9], 48, -0.012),
          b: K([DAP + 0.45, 2.42, 9.1], [DAP - 0.05, 1.88, 1.0], 48, 0.01),
          places: [
            { key: "sari-night-v2", draw: drawPerson(SARI, "smile_closed", { seed: 13, head: "bun", look: 0.4 }),
              x: DAP - 0.38, z: -0.85, scale: 1.3 },
            { key: "painem-night-v2", draw: drawPerson(PAINEM, "smile_closed", {
                seed: 15, head: "bunGrey", prop: "bowl", look: -0.3,
              }), x: DAP + 1.85, z: -1.0, scale: 1.26 },
            this.galih("galih-night-smell-v2", "relief", { smell: true, look: 0.2 }, DAP + 0.7, 3.0, 1.5,
              { rotZ: 0.025 + Math.sin(f / 10) * 0.015 }),
            this.warga(0, "smile_closed", DAP - 2.4, -1.9, 0.96, "bowl"),
          ],
        };
      default: // 22 closing: pot+steam left, Galih bowl large, Sari/Painem visible
        return {
          a: K([DAP + 0.4, 2.52, 9.5], [DAP - 0.08, 1.92, 0.95], 48, 0.01),
          b: K([DAP - 0.4, 2.45, 9.2], [DAP - 0.12, 1.9, 1.05], 48, -0.008),
          places: [
            { key: "sari-night-v2", draw: drawPerson(SARI, "smile_closed", { seed: 13, head: "bun", look: 0.4 }),
              x: DAP - 0.52, z: 0.15, scale: 1.34 },
            { key: "painem-night-v2", draw: drawPerson(PAINEM, "smile_closed", {
                seed: 15, head: "bunGrey", prop: "bowl", look: -0.3,
              }), x: DAP + 1.8, z: -0.6, scale: 1.3 },
            this.galih("galih-closing-v2", "relief", { bowl: true, look: 0.15 }, DAP + 0.5, 3.1, 1.52),
            this.warga(0, "smile_closed", DAP - 2.45, -2.2, 0.94, "bowl"),
          ],
        };
    }
  }

  /** pose frame f (0..2684); returns DOF focus point */
  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const si = sentenceAt(f);
    const local = sentenceLocal(f);
    const shot = this.shot(si, f, local);
    // ---- light: day -> warm night over the first 45f of sentence 22 ----
    const nightK = si >= 21 ? clamp01((f - SENT_START[21]) / 45) : 0;
    const Ld = LIGHTS.day, Lg = LIGHTS.golden;
    TONE.uLitCol.value.set(...lerp3(Ld.lit, Lg.lit, nightK));
    TONE.uShadeCol.value.set(...lerp3(Ld.shade, Lg.shade, nightK));
    TONE.uShadeLift.value.set(...lerp3(Ld.lift, Lg.lift, nightK));
    TONE.uLambert.value = lerp(Ld.lambert, Lg.lambert, nightK);
    TONE.uSideK.value = lerp(Ld.sideK, Lg.sideK, nightK);
    TONE.uTerm.value = lerp(Ld.term, Lg.term, nightK);
    TONE.uSat.value = lerp(LOOK.day.sat, LOOK.golden.sat, nightK);
    CHAR.uCharTint.value.set(...lerp3(Ld.charTint, Lg.charTint, nightK));
    CHAR.uCharShade.value = lerp(Ld.charShade, Lg.charShade, nightK);
    CHAR.uGrad.value = lerp(Ld.charGrad, Lg.charGrad, nightK);
    CHAR.uBodyGrad.value = lerp(Ld.bodyGrad, Lg.bodyGrad, nightK);
    CHAR.uSideTint.value.set(...lerp3(Ld.sideTint, Lg.sideTint, nightK));
    const nightSky = ["#5a4a63", "#35406b", "#24335c", "#1a2850", "#121f42"];
    const u = this.skyMat.uniforms;
    (["c0", "c1", "c2", "c3", "c4"] as const).forEach((cn, i) => {
      const day = untone(LOOK.day.sky.c[i]), night = untone(nightSky[i]);
      u[cn].value.copy(day).lerp(night, nightK);
    });
    scene.background = untone(nightK > 0.5 ? "#1d2c52" : LOOK.day.sky.c[1]);
    const fogCol = untone(Ld.fog).lerp(untone("#2a3350"), nightK);
    scene.fog = new THREE.Fog(fogCol, lerp(34, 20, nightK), lerp(190, 95, nightK));
    this.sun.intensity = lerp(Ld.sunI, 1.35, nightK);
    this.sun.color.set(Ld.sunCol).lerp(new THREE.Color("#ffb36b"), nightK);
    this.hemi.intensity = lerp(Ld.hemiI, 0.34, nightK);
    this.hemi.color.set(Ld.sky).lerp(new THREE.Color("#5a6aa8"), nightK);
    // ---- camera glide ----
    const dur = Math.max(1, sentenceDur(si));
    const uu = shot.u ?? glide(local / (dur * 0.92));
    const pos = shot.a.pos.map((v, j) => lerp(v, shot.b.pos[j], uu));
    const look = shot.a.look.map((v, j) => lerp(v, shot.b.look[j], uu));
    cam.layers.enable(NOINK);
    cam.position.set(pos[0], pos[1], pos[2]);
    const roll = lerp(shot.a.roll, shot.b.roll, uu);
    cam.up.set(Math.sin(roll), Math.cos(roll), 0);
    cam.lookAt(V(look[0], look[1], look[2]));
    cam.fov = lerp(shot.a.fov, shot.b.fov, uu); cam.near = 0.2; cam.far = 900;
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    // sun + sky follow the shot centre / camera x
    this.sun.position.set(look[0] + 14, 18, look[2] + 12);
    this.sun.target.position.set(look[0], 0, look[2]);
    this.sky.position.x = cam.position.x;
    this.sunSprite.position.set(cam.position.x + 150, 120, -300);
    (this.sunSprite.material as THREE.SpriteMaterial).opacity = 1 - nightK;
    this.moonSprite.position.set(cam.position.x + 55, 105, -300);
    (this.moonSprite.material as THREE.SpriteMaterial).opacity = nightK;
    this.clouds.forEach((c, i) => {
      c.position.x = cam.position.x + this.cloudBase[i] + Math.sin(f / 90 + i) * 2.2;
      const cm = c.material as THREE.MeshBasicMaterial;
      cm.color.set("#ffffff").lerp(new THREE.Color("#3a4666"), nightK);
      cm.opacity = lerp(1, 0.55, nightK);
    });
    this.flag.rotation.y = Math.sin(f / 17) * 0.1;
    // ---- visibility gates ----
    this.hookSacks.visible = si <= 1; // hook evidence only, sentences 1-2
    this.podium.visible = [4, 5, 15, 19, 20].includes(si);
    this.podium.position.x = si === 19 || si === 20 ? 1.72 : 0;
    this.podium.position.z = si === 19 || si === 20 ? -2.95 : -0.55;
    this.boardA.visible = si === 8;
    this.boardB.visible = si === 9;
    this.boardC.visible = si === 16;
    this.tableSack.visible = si === 13;
    this.openGrp.visible = [14, 17].includes(si);
    this.sekamTag.visible = [14, 17].includes(si);
    if (si === 14) { this.openGrp.position.set(ANT + 0.35, 0, 2.0); this.openGrp.scale.setScalar(1.62); }
    if (si === 17) { this.openGrp.position.set(ANT + 0.45, 0, 2.05); this.openGrp.scale.setScalar(1.5); }
    this.sekamTag.position.set(
      this.openGrp.position.x + 0.82, 0, this.openGrp.position.z + 0.25);
    // scale needle + pan bob while weighing (sentence 12)
    const weighK = si === 11 ? clamp01(local / 40) : 0;
    this.needle.rotation.z = si === 11
      ? -0.85 + weighK * 0.55 + Math.sin(local / 4.5) * 0.22 * (1 - weighK * 0.7)
      : -0.3;
    this.panGrp.position.y = si === 11 ? Math.sin(local / 5) * 0.045 * (1 - weighK * 0.6) : 0;
    this.panGrp.rotation.z = si === 11 ? Math.sin(local / 6) * 0.02 : 0;
    // phone flash at "memotretnya" (sentence 7 chunk 3)
    const flashF = CHUNK_START[6][2] + 3;
    const flashOn = f >= flashF && f <= flashF + 9;
    this.flash.visible = flashOn;
    if (flashOn) {
      const k = (f - flashF) / 9;
      this.flash.scale.setScalar(1.1 + k * 1.6);
      (this.flash.material as THREE.SpriteMaterial).opacity = 1 - k;
    }
    // night cooking: steam soft blobs, flames, lamp glow
    const night = si >= 21;
    this.steam.forEach((s, i) => {
      s.visible = night;
      s.position.y = 1.7 + i * 0.34 + Math.sin(f / 14 + i * 1.3) * 0.07;
      s.position.x = DAP - 1.12 + Math.sin(f / 22 + i * 1.7) * 0.28;
    });
    this.flames.forEach((fl, i) => {
      fl.visible = night;
      fl.scale.set(1, 0.85 + Math.abs(Math.sin(f / 3.4 + i * 1.9)) * 0.45, 1);
    });
    this.lampGlows.forEach((g) => {
      (g.material as THREE.SpriteMaterial).opacity = nightK * 0.85;
    });
    // ---- actors + blobs ----
    for (const a of this.actors) a.mesh.visible = false;
    for (const bl of this.blobs) bl.visible = false;
    shot.places.forEach((pl, i) => {
      const a = this.actors[i];
      a.r = this.pool.req(pl.key, 1080, 1800, 1.8, pl.draw);
      a.mesh.visible = true;
      const bob = pl.bob === "clap" ? Math.abs(Math.sin(f / 3.2 + i * 1.7)) * 0.09
        : pl.bob === "step" ? Math.abs(Math.sin(f / 4.6 + i * 2.3)) * 0.055
        : pl.bob === "strain" ? Math.sin(f / 5.2 + i) * 0.022
        : pl.bob === "none" ? 0
        : Math.sin(f / 11 + i * 2.1) * 0.028;
      a.mesh.position.set(pl.x, (pl.y ?? 0) + bob, pl.z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - pl.x, cam.position.z - pl.z),
        (pl.rotZ ?? 0) + Math.sin(f / (pl.bob === "clap" ? 3.2 : 13) + i * 1.9) * (pl.bob === "clap" ? 0.035 : 0.012));
      a.mesh.scale.setScalar(pl.scale ?? 1);
      const bl = this.blobs[i];
      bl.visible = true;
      bl.position.set(pl.x, 0.035 + Math.max(0, pl.y ?? 0) * 0.02, pl.z + 0.06);
      bl.scale.setScalar((pl.scale ?? 1) * (1 - Math.max(0, pl.y ?? 0) * 0.25));
    });
    this.pool.flush();
    for (const a of this.actors) if (a.mesh.visible) a.bind();
    const fc = shot.focus ?? look;
    return V(fc[0], fc[1], fc[2]);
  }
}
