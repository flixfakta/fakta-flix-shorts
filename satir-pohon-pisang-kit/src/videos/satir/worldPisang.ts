// Satir pohon pisang world — prinsip Garis Pustaka (bos 2026-12-25):
// tokoh billboard besar (kepala 40%, kaki stik, outline tebal, utuh),
// latar diorama terang 4 lapis (langit/bukit, warung/rumah, jalan+lubang,
// foreground gelap bawah), gaya-diorama-3d (bos 2026-12-25): kamera
// MELUNCUR pindah fokus dalam satu lokasi, hard cut hanya ganti waktu
// (sore f1582, besok pagi f1729), penutup kembali wide pembuka (loop),
// aset seperlunya: jalan, lubang, pohon
// pisang, motor, mobil, kerucut. Satu lokasi: jalan depan warung Bu Sari.
import * as THREE from "three";
import { Batch, boxGeo, quad, tri, lam, prop, house, Kit, V } from "../bridge/build";
import { Actor, Pool } from "../bridge/cast";
import { LIGHTS, LOOK } from "../bridge/lights";
import { TONE, CHAR, untone } from "../bridge/shade";
import { NOINK } from "../bridge/ink";
import { ctex, cloudHD, phTex, rep } from "../bridge/paint";
import { Pen, Expr, Outfit, INK } from "../bridge/toon";
import { drawGalih, drawPerson, armTo, HENDRA, SARI, WARGA } from "./castSatir";
import { textPlane, signDraw, glide, M } from "./hookV2";
import { sentenceAt, sentenceLocal, sentenceDur } from "./storyPisang";
import { SENT_START } from "./timingPisang";

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerp3 = (a: readonly number[], b: readonly number[], k: number): [number, number, number] =>
  [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

// ---------------- card draws (props in hand, never floating) ----------------
const KID: Outfit = { jacket: "#f5f2ea", pants: "#b02a30", boots: INK, hat: "hair", hair: "#17130f", buttons: "#b02a30", skin: "#c99067", build: "kid" };
const drawDimas = (expr: Expr, raise = false, owScale?: number) =>
  drawPerson(KID, expr, { seed: 9, look: raise ? 0.4 : -0.3, owScale, armR: raise ? armTo(1, [482, 270], [505, 500]) : undefined });
const drawHendraTea = (expr: Expr, spill: number, look = -0.5) => (p: Pen) => {
  const k = clamp01(spill);
  const hand: [number, number] = [472 + 16 * k, 660 - 24 * k];
  drawPerson(HENDRA, expr, { seed: 7, look, armR: { elbow: [500, 760], hand, front: true, handCol: HENDRA.skin } })(p);
  const g = p.g; g.save(); g.translate(hand[0], hand[1] - 8); g.rotate(0.1 - 0.75 * k); g.scale(1.7, 1.7);
  const q = new Pen(g);
  q.poly([[-34, -52], [34, -52], [28, 6], [-28, 6]], "#fffdf4", 5);
  q.ell(0, -52, 34, 11, "#c47b2a", 4);
  g.restore();
  if (k > 0.05) {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push([hand[0] - 40 - 170 * k * t, hand[1] - 120 - 60 * Math.sin(t * Math.PI * 0.7) + 300 * t * t]); }
    p.stroke(pts, 11, "rgba(196,123,42,0.9)");
    for (const [dx, dy, r] of [[60, -110, 12], [96, -80, 9], [116, -20, 10], [110, 60, 8]] as const)
      p.ell(hand[0] + dx * k, hand[1] + dy, r, r * 1.5, "rgba(196,123,42,0.85)", 0);
  }
  p.dot(hand[0], hand[1], 15);
};
const shovelInCard = (p: Pen, hand: [number, number], ang: number) => {
  const g = p.g; g.save(); g.translate(hand[0], hand[1]); g.rotate(ang);
  const q = new Pen(g);
  q.poly([[-9, -190], [9, -190], [9, 120], [-9, 120]], "#8a5a34", 4);
  q.poly([[-42, 120], [42, 120], [30, 230], [0, 262], [-30, 230]], "#7d848c", 5);
  g.restore(); p.dot(hand[0], hand[1], 15);
};
const drawGalihDig = (expr: Expr, phase: number) => (p: Pen) => {
  const hand: [number, number] = [452, 700 + phase * 60];
  drawGalih(expr, { look: 0.5, tilt: 4 + phase * 3, armR: { elbow: [500, 790], hand, front: true } })(p);
  shovelInCard(p, hand, -0.35 - phase * 0.25);
};
const drawWargaDig = (outfit: Outfit, expr: Expr, seed: number, phase: number, head?: "bun" | null) => (p: Pen) => {
  const hand: [number, number] = [452, 700 + phase * 60];
  drawPerson(outfit, expr, { seed, look: 0.5, tilt: 4 + phase * 3, head: head ?? null, armR: { elbow: [500, 790], hand, front: true } })(p);
  shovelInCard(p, hand, -0.35 - phase * 0.25);
};
const drawRider = (outfit: Outfit, expr: Expr, seed: number, photo = false) =>
  drawPerson(outfit, expr, {
    seed, look: photo ? -0.6 : 0.8,
    armL: armTo(-1, [150, 760], [150, 680]),
    armR: photo ? { elbow: [500, 760], hand: [438, 660], front: true } : armTo(1, [450, 760], [450, 680]),
    prop: photo ? "phone" : null,
  });

type Key = { pos: [number, number, number]; look: [number, number, number]; fov: number; roll: number };
type Place = {
  key: string; draw: (p: Pen) => void; x: number; z: number;
  scale?: number; y?: number; bob?: "idle" | "clap" | "step" | "none"; rotZ?: number;
};
type Shot = { a: Key; b: Key; focus?: [number, number, number]; places: Place[] };
const K = (pos: [number, number, number], look: [number, number, number], fov = 46, roll = 0): Key =>
  ({ pos, look, fov, roll });
// kamera diam push pelan: b = a digeser maju ~6%
const push = (k: Key): Key => K(
  [k.pos[0] + (k.look[0] - k.pos[0]) * 0.06, k.pos[1] + (k.look[1] - k.pos[1]) * 0.06, k.pos[2] + (k.look[2] - k.pos[2]) * 0.06],
  k.look, k.fov, k.roll);
const AD = 1.45, KD = 1.05; // skala tokoh: medium ~50% frame

// Jalur kamera diorama: kunci per beat fokus, diinterpolasi smootherstep
// melintasi batas kalimat (tanpa potong). `cut:true` = hard cut ganti
// waktu saja: sore (1582) dan besok pagi (1729). Kunci terakhir =
// wide pembuka persis, supaya shot penutup menyerupai pembuka (loop).
type CamKey = { f: number; pos: [number, number, number]; look: [number, number, number]; fov: number; cut?: boolean };
const OPEN_WIDE: CamKey = { f: 0, pos: [0, 7.2, 18.5], look: [0, 1.1, -0.5], fov: 50 };
const CAM_KEYS: CamKey[] = [
  OPEN_WIDE,
  { f: 92, pos: [0.4, 2.7, 12.4], look: [0, 1.7, 0.3], fov: 46 },        // tukikan hook selesai
  { f: 170, pos: [-0.6, 2.5, 11.6], look: [-0.3, 1.75, 0.4], fov: 46 }, // panen pisang
  { f: 240, pos: [1.6, 2.2, 9.2], look: [1.1, 1.9, 0.8], fov: 44 },     // Galih mengendus
  { f: 330, pos: [0, 2.5, 14.8], look: [0, 1.55, -0.5], fov: 47 },      // lubang + warung Bu Sari
  { f: 450, pos: [0, 2.25, 11.8], look: [0, 1.6, 0], fov: 46 },         // menanam
  { f: 560, pos: [0, 2.5, 14.8], look: [0, 1.55, -0.5], fov: 47 },      // motor menghindar
  { f: 742, pos: [0, 2.4, 13.9], look: [0, 1.6, -0.2], fov: 46 },       // creep selama motor ketiga
  { f: 820, pos: [0.7, 2.3, 10.4], look: [0.6, 1.85, 0.6], fov: 45 },   // Pak Hendra teh
  { f: 997, pos: [0.55, 2.25, 9.9], look: [0.45, 1.85, 0.7], fov: 45 }, // creep, teh tumpah
  { f: 1060, pos: [-1.3, 2.1, 7.8], look: [-1.05, 1.75, 1.2], fov: 44 },// Dimas angkat tangan
  { f: 1180, pos: [0, 2.3, 12.2], look: [0, 1.65, 0.2], fov: 46 },      // semua diam, tarik mundur
  { f: 1260, pos: [0, 2.5, 14.8], look: [0, 1.55, -0.5], fov: 47 },     // mobil lewat nyangkut
  { f: 1450, pos: [2.0, 2.2, 9.6], look: [1.6, 1.85, 0.9], fov: 45 },   // Hendra turun, percepat
  { f: 1582, pos: [1.85, 2.2, 9.3], look: [1.5, 1.85, 0.9], fov: 45 },    // creep akhir beat Hendra
  { f: 1582, pos: [-1.5, 3.2, 15.5], look: [0, 1.5, 0], fov: 47, cut: true }, // CUT sore
  { f: 1729, pos: [0.8, 2.4, 12.0], look: [0, 1.6, 0], fov: 46 },       // mengurug, pisang pindah
  { f: 1729, pos: [1.5, 3.0, 15.0], look: [0, 1.55, 0], fov: 47, cut: true }, // CUT besok pagi
  { f: 1876, pos: [0, 2.5, 13.5], look: [0, 1.6, 0], fov: 46 },         // motor lewat lurus
  { f: 1970, pos: OPEN_WIDE.pos, look: OPEN_WIDE.look, fov: OPEN_WIDE.fov }, // loop: wide pembuka
  { f: 1995, pos: OPEN_WIDE.pos, look: OPEN_WIDE.look, fov: OPEN_WIDE.fov },
];
const camAt = (f: number): { pos: [number, number, number]; look: [number, number, number]; fov: number } => {
  let i = 0;
  for (let j = 0; j < CAM_KEYS.length; j++) if (f >= CAM_KEYS[j].f) i = j;
  const a = CAM_KEYS[i];
  const b = CAM_KEYS[Math.min(i + 1, CAM_KEYS.length - 1)];
  if (b === a || b.f === a.f) return { pos: a.pos, look: a.look, fov: a.fov };
  const k = glide((f - a.f) / (b.f - a.f));
  return {
    pos: [lerp(a.pos[0], b.pos[0], k), lerp(a.pos[1], b.pos[1], k), lerp(a.pos[2], b.pos[2], k)],
    look: [lerp(a.look[0], b.look[0], k), lerp(a.look[1], b.look[1], k), lerp(a.look[2], b.look[2], k)],
    fov: lerp(a.fov, b.fov, k),
  };
};

export class PisangWorld {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private blobs: THREE.Mesh[] = [];
  private sun: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;
  private sky: THREE.Mesh;
  private skyMat: THREE.ShaderMaterial;
  private sunSprite: THREE.Sprite;
  private clouds: THREE.Mesh[] = [];
  private cloudBase: number[] = [];
  private tree = new THREE.Group();
  private bunch = new THREE.Group();
  private motors: THREE.Group[] = [];
  private car = new THREE.Group();
  private dirtPile!: THREE.Mesh;
  private holePatch!: THREE.Mesh;
  private holePatch2!: THREE.Mesh;
  private puddle!: THREE.Mesh;
  private kit: Kit;

  constructor(kit: Kit) {
    this.kit = kit;
    const R = this.root;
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
    for (let i = 0; i < 7; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({ map: cloudHD(i % 4, LOOK.day.cloud), transparent: true, depthWrite: false, fog: false }));
      const w = 62 + (i % 3) * 30;
      m.position.set(-210 + i * 70, 78 + (i % 3) * 22, -280 - (i % 2) * 50);
      m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK); m.frustumCulled = false;
      this.clouds.push(m); this.cloudBase.push(m.position.x); R.add(m);
    }
    const L = LIGHTS.day;
    this.hemi = new THREE.HemisphereLight(L.sky, L.ground, L.hemiI);
    this.sun = new THREE.DirectionalLight(L.sunCol, L.sunI);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = -17; sc.right = 17; sc.top = 17; sc.bottom = -17; sc.near = 1; sc.far = 80;
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias;
    const fill = new THREE.DirectionalLight("#9fb8ff", 0.35);
    fill.position.set(-12, 8, 14);
    R.add(this.hemi, this.sun, this.sun.target, fill, fill.target);

    const blobTex = ctex("blobV2", 128, 128, (g) => {
      const gr = g.createRadialGradient(64, 64, 8, 64, 64, 62);
      gr.addColorStop(0, "rgba(30,25,45,0.42)"); gr.addColorStop(1, "rgba(30,25,45,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    });
    for (let i = 0; i < 14; i++) {
      this.actors.push(new Actor(R));
      const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5),
        new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
      blob.rotation.x = -Math.PI / 2; blob.position.y = 0.035;
      blob.layers.set(NOINK); blob.renderOrder = 0.5; blob.visible = false;
      this.blobs.push(blob); R.add(blob);
    }

    const b = new Batch();
    this.buildSet(b);
    b.build(R);
    this.buildTree();
    this.buildVehicles();
    // tea puddle
    const pudTex = ctex("teaPuddle", 128, 128, (g) => {
      g.fillStyle = "rgba(150,92,36,0.85)";
      g.beginPath(); g.ellipse(64, 64, 56, 34, 0.2, 0, 7); g.fill();
      g.fillStyle = "rgba(190,128,52,0.8)";
      g.beginPath(); g.ellipse(50, 56, 30, 17, 0.2, 0, 7); g.fill();
    });
    this.puddle = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.0),
      new THREE.MeshBasicMaterial({ map: pudTex, transparent: true, depthWrite: false }));
    this.puddle.rotation.x = -Math.PI / 2;
    this.puddle.layers.set(NOINK); this.puddle.renderOrder = 0.5; this.puddle.visible = false;
    R.add(this.puddle);
  }

  private buildSet(b: Batch) {
    const kit = this.kit;
    const grassM = lam("phGrass", () => ({ map: phTex("leafy_grass"), color: "#b9d98a" }));
    const dirtM = lam("phDirt", () => ({ map: phTex("park_dirt"), color: new THREE.Color(1.85, 1.55, 1.15) }));
    // lapis 1: tanah + bukit jauh hijau kebiruan
    b.add(quad(V(-120, -0.06, 90), V(160, -0.06, 90), V(160, -0.06, -190), V(-120, -0.06, -190), 130, 95), grassM);
    const hill = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
    const hm = [lam("hillPisangA", () => ({ color: "#6fae5a" })), lam("hillPisangB", () => ({ color: "#5d9c72" })), lam("hillPisangC", () => ({ color: "#84bd63" }))];
    ([[-80, -150, 100, 32, 58], [60, -170, 130, 40, 68], [185, -145, 105, 31, 58], [-200, -125, 85, 25, 52]] as const)
      .forEach(([x, z, sx, sy, sz], i) =>
        b.add(hill, hm[i % 3], new THREE.Matrix4().compose(V(x, -2, z), new THREE.Quaternion(), V(sx, sy, sz))));
    // lapis 3: jalan aspal melintang + bahu tanah + garis tengah putus
    const aspalTex = ctex("aspalNoise", 256, 256, (g, r) => {
      g.fillStyle = "#787e88"; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 2600; i++) {
        g.fillStyle = ["#666c76", "#8a9099", "#5b616b", "#979da6"][i % 4];
        g.fillRect(r() * 256, r() * 256, 2 + r() * 4, 1 + r() * 3);
      }
    });
    const aspalM = lam("aspalPisang", () => ({ map: rep(aspalTex, 12, 2), color: "#c4c8ce" }));
    b.add(boxGeo(V(-30, -0.05, -2.4), V(30, 0.02, 5.2), 3.5), aspalM);
    b.add(boxGeo(V(-30, -0.05, -4.6), V(30, 0.0, -2.4), 3.5), dirtM);
    b.add(boxGeo(V(-30, -0.05, 5.2), V(30, 0.0, 6.4), 3.5),
      lam("bahuDepanGelap", () => ({ map: rep(phTex("leafy_grass"), 26, 2.2), color: "#35652c" })));
    const lineM = lam("garisJalan", () => ({ color: "#f2ead2" }));
    for (let x = -28; x < 29; x += 3.2) {
      if (Math.abs(x) < 2.4 || Math.abs(x - 2.3) < 2.2) continue; // garis putus di lubang
      b.add(boxGeo(V(x, 0.02, 0.42), V(x + 1.7, 0.045, 0.62)), lineM);
    }
    // lubang utama (tengah) + lubang sebelah (mobil nyangkut)
    const holeM = lam("lubangGelap", () => ({ color: "#241a12" }));
    const rimM = lam("bibirLubang", () => ({ map: phTex("park_dirt"), color: "#8a6a48" }));
    const crackM = lam("retakAspal", () => ({ color: "#33363c" }));
    for (const [hx, hz, r] of [[0, 0.6, 1.05], [2.3, 0.7, 0.8]] as const) {
      const disc = new THREE.CircleGeometry(r, 26);
      b.add(disc, holeM, new THREE.Matrix4().compose(V(hx, 0.03, hz),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), V(1.25, 0.82, 1)));
      const rim = new THREE.TorusGeometry(r * 1.08, 0.16, 8, 26);
      b.add(rim, rimM, new THREE.Matrix4().compose(V(hx, 0.02, hz),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), V(1.25, 0.82, 0.55)));
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + hx;
        const cx = hx + Math.cos(a) * r * 1.55, cz = hz + Math.sin(a) * r * 1.05;
        b.add(boxGeo(V(cx - 0.4, 0.025, cz - 0.05), V(cx + 0.4, 0.04, cz + 0.05)), crackM,
          new THREE.Matrix4().makeRotationY(a));
      }
      // bongkahan aspal di bibir lubang
      for (let i = 0; i < 6; i++) {
        const a = i * 1.15 + hx * 2;
        b.add(boxGeo(V(-0.16, 0, -0.13), V(0.16, 0.14, 0.13)), crackM,
          new THREE.Matrix4().compose(V(hx + Math.cos(a) * r * 1.35, 0.02, hz + Math.sin(a) * r * 0.95),
            new THREE.Quaternion().setFromEuler(new THREE.Euler(0.2, a, 0.15)), V(1, 1, 1)));
      }
    }
    // tumpukan tanah urugan (muncul saat mengurug, menyusut)
    this.dirtPile = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.85, 18),
      lam("tumpukanTanah", () => ({ map: phTex("park_dirt"), color: "#a87c50" })));
    this.dirtPile.position.set(-2.5, 0.4, 2.6);
    this.dirtPile.castShadow = true; this.dirtPile.visible = false;
    this.root.add(this.dirtPile);
    // tambalan aspal menutup lubang setelah diurug
    const patchM = lam("tambalanAspal", () => ({ map: rep(phTex("park_dirt"), 2, 1.4), color: "#666a72" }));
    const mkPatch = (hx: number, hz: number, r: number) => {
      const m = new THREE.Mesh(new THREE.CircleGeometry(r, 26), patchM);
      m.rotation.x = -Math.PI / 2; m.position.set(hx, 0.055, hz);
      m.scale.set(1.3, 0.86, 1); m.receiveShadow = true; m.visible = false;
      this.root.add(m); return m;
    };
    this.holePatch = mkPatch(0, 0.6, 1.18);
    this.holePatch2 = mkPatch(2.3, 0.7, 0.92);
    // kerucut oranye penanda lubang
    const coneM = lam("kerucutOranye", () => ({ color: "#e86a1e" }));
    for (const [cx, cz] of [[-2.45, 2.0], [2.5, 2.1], [2.2, -0.9]] as const) {
      b.add(new THREE.ConeGeometry(0.24, 0.68, 16), coneM, new THREE.Matrix4().makeTranslation(cx, 0.36, cz));
      b.add(boxGeo(V(cx - 0.27, 0, cz - 0.27), V(cx + 0.27, 0.06, cz + 0.27)), coneM);
      b.add(new THREE.CylinderGeometry(0.165, 0.205, 0.16, 16), lineM, new THREE.Matrix4().makeTranslation(cx, 0.38, cz));
    }
    // lapis 2: warung Bu Sari kiri + rumah kanan + pohon + pagar
    const wallM = lam("wallWarungPH", () => ({ map: rep(phTex("clay_plaster"), 2.4, 1.2), color: "#ffe9c4" }));
    const roofM = lam("roofGentengPH", () => ({ map: phTex("clay_roof_tiles_02"), color: "#ffc9a8", side: THREE.DoubleSide }));
    const winM = lam("winWarung", () => ({ color: "#2c3e55" }));
    const wx = -4.9, wz = -6.4, ww = 3.4, wh = 3.1;
    b.add(boxGeo(V(wx - ww, 0, wz - 1.6), V(wx + ww, wh, wz + 1.2), 0), wallM);
    b.add(quad(V(wx - ww - 0.7, wh - 0.1, wz + 2.0), V(wx + ww + 0.7, wh - 0.1, wz + 2.0), V(wx + ww + 0.7, wh + 1.5, wz - 0.2), V(wx - ww - 0.7, wh + 1.5, wz - 0.2), 3.4, 0.9), roofM);
    b.add(quad(V(wx + ww + 0.7, wh - 0.1, wz - 2.4), V(wx - ww - 0.7, wh - 0.1, wz - 2.4), V(wx - ww - 0.7, wh + 1.5, wz - 0.2), V(wx + ww + 0.7, wh + 1.5, wz - 0.2), 3.4, 0.9), roofM);
    b.add(tri(V(wx - ww, wh, wz - 1.6), V(wx - ww, wh, wz + 1.2), V(wx - ww, wh + 1.4, wz - 0.2)), wallM);
    b.add(tri(V(wx + ww, wh, wz + 1.2), V(wx + ww, wh, wz - 1.6), V(wx + ww, wh + 1.4, wz - 0.2)), wallM);
    // etalase warung: meja + rak + jendela
    b.add(boxGeo(V(wx - 2.6, 0.95, wz + 1.2), V(wx + 0.6, 1.08, wz + 2.1)), M.woodDark());
    for (const dx of [-2.45, 0.45]) b.add(boxGeo(V(wx + dx - 0.09, 0, wz + 1.95), V(wx + dx + 0.09, 0.95, wz + 2.13)), M.woodDark());
    b.add(boxGeo(V(wx - 2.7, 1.5, wz + 1.14), V(wx + 0.7, 2.6, wz + 1.24)), winM);
    for (let i = 0; i < 4; i++)
      b.add(boxGeo(V(wx - 2.45 + i * 0.8, 1.72, wz + 1.26), V(wx - 1.95 + i * 0.8, 2.25, wz + 1.34)),
        lam("toples" + i, () => ({ color: ["#e8a13a", "#c0353a", "#2f7a4a", "#e8dcc0"][i] })));
    b.add(boxGeo(V(wx + 1.5, 0, wz + 1.14), V(wx + 2.6, 2.5, wz + 1.26)), M.wood());
    const sign = textPlane("signWarungSari", 4.4, 0.82, signDraw(["WARUNG BU SARI"], "#1f6f5b", "#ffffff", 92));
    sign.position.set(wx + 1.55, wh + 0.55, wz + 1.55); sign.rotation.x = -0.06;
    this.root.add(sign);
    prop(b, kit, "food/banana", wx - 1.9, 1.12, wz + 1.7, 0.34, 0.5);
    prop(b, kit, "food/apple", wx - 1.2, 1.12, wz + 1.75, 0.3);
    prop(b, kit, "food/barrel", wx + 3.1, 0, wz + 2.2, 0.9, 0.6);
    prop(b, kit, "survival/bucket", wx - 3.2, 0, wz + 2.4, 0.46, 0.4);
    house(b, 8.6, -8.5, -0.22, 7.5, 6.5, 5.2, 2, 0);
    house(b, -14.5, -13, 0.3, 8, 7, 5.6, 4, 0);
    house(b, 17, -15, -0.14, 8.5, 7, 6, 1, 0);
    house(b, 6.5, -19, 0.06, 8, 7, 5.8, 5, 0);
    const trees: [string, number, number, number][] = [
      ["tree_oak", -9.8, -4.2, 6.8], ["tree_default", 10.6, -3.8, 6.2],
      ["tree_fat", -13, -9, 6.6], ["tree_detailed", 14.5, -10, 7.2],
      ["tree_oak", -7.5, -14, 8], ["tree_default", 12, -16, 7.6],
    ];
    for (const [n, x, z, th] of trees) prop(b, kit, n, x, 0, z, th, x * 1.7);
    for (const sx of [-1, 1]) {
      prop(b, kit, "fantasy-town/fence", sx * 6.8, 0, -3.4, 0.9, 0);
      prop(b, kit, "fantasy-town/fence", sx * 9.4, 0, -3.4, 0.9, 0);
      prop(b, kit, "plant_bushLarge", sx * 4.6, 0, -3.6, 1.25, sx);
      prop(b, kit, "lantern", sx * 5.4, 0, -3.1, 3.0);
    }
    for (let i = 0; i < 16; i++) {
      const x = -12 + ((i * 41) % 25), z = -4.4 + ((i * 29) % 3) * 0.5;
      prop(b, kit, ["flower_redA", "flower_yellowA", "flower_purpleA"][i % 3], x, 0, z, 0.55, i);
    }
    // lapis 4: foreground gelap bawah (gundukan rumput gelap + semak tepi)
    const fgM = lam("fgGelap", () => ({ map: rep(phTex("leafy_grass"), 6, 2), color: "#2f5c28" }));
    for (const [fx, fz, sx, sy] of [[-6.8, 8.2, 7.5, 2.7], [7.0, 8.4, 8, 2.9], [0, 10.8, 12, 2.5], [-11, 7.4, 6.5, 3.1], [11.5, 7.6, 7, 3.2]] as const)
      b.add(hill, fgM, new THREE.Matrix4().compose(V(fx, -1.15, fz), new THREE.Quaternion(), V(sx, sy, 3.2)));
    for (const [gx, gz] of [[-4.4, 6.4], [4.6, 6.6], [-7.2, 6.0], [7.4, 6.2]] as const)
      prop(b, kit, "grass_large", gx, 0, gz, 1.15, gx);
    prop(b, kit, "plant_bushLarge", -5.6, 0, 6.2, 1.7, 1.2);
    prop(b, kit, "plant_bushLarge", 5.8, 0, 6.4, 1.8, 2.4);
  }

  private buildTree() {
    const g = this.tree;
    const trunkM = lam("batangPisang", () => ({ color: "#7fae4e" }));
    const trunkM2 = lam("batangPisang2", () => ({ color: "#67963e" }));
    for (let i = 0; i < 4; i++) {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.17 - i * 0.018, 0.2 - i * 0.018, 0.85, 12), i % 2 ? trunkM2 : trunkM);
      seg.position.set(Math.sin(i * 0.55) * 0.09, 0.42 + i * 0.8, 0);
      seg.rotation.z = Math.cos(i * 0.55) * 0.07;
      seg.castShadow = true; g.add(seg);
    }
    const leafM = lam("daunPisang", () => ({ map: rep(phTex("leafy_grass"), 3, 1), color: "#4da653", side: THREE.DoubleSide }));
    const leafM2 = lam("daunPisang2", () => ({ map: rep(phTex("leafy_grass"), 3, 1), color: "#63bd58", side: THREE.DoubleSide }));
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.4;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 8), i % 2 ? leafM2 : leafM);
      leaf.scale.set(Math.sin(a) > 0.5 ? 0.72 : 1.3, 0.07, 0.23);
      leaf.position.set(Math.cos(a) * 0.95, 3.68 + Math.sin(i * 2.3) * 0.18, Math.sin(a) * 0.95);
      leaf.rotation.set(Math.sin(a) * 0.42, -a, -Math.cos(a) * 0.42 - 0.22);
      leaf.castShadow = true; g.add(leaf);
    }
    // tandan pisang + jantung merah
    const bananaM = lam("pisangKuning", () => ({ color: "#f7d154" }));
    for (let ring = 0; ring < 3; ring++)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + ring * 0.5;
        const bn = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.3, 4, 8), bananaM);
        bn.position.set(Math.cos(a) * 0.2, -ring * 0.24, Math.sin(a) * 0.2);
        bn.rotation.set(Math.sin(a) * 1.05, 0, -Math.cos(a) * 1.05);
        bn.castShadow = true; this.bunch.add(bn);
      }
    const jantung = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.5, 12), lam("jantungPisang", () => ({ color: "#a02c46" })));
    jantung.position.y = -0.78; jantung.scale.setScalar(0.72); jantung.rotation.x = Math.PI; jantung.castShadow = true;
    this.bunch.add(jantung);
    this.bunch.position.set(0.42, 3.15, 0.3);
    g.add(this.bunch);
    g.position.set(0, 0, 0.6);
    this.root.add(g);
  }

  private buildVehicles() {
    const tyreM = lam("banKendaraan", () => ({ color: "#22242a" }));
    const chromeM = lam("kromKendaraan", () => ({ color: "#c9ced6" }));
    const cols = ["#c0353a", "#2e6f8e", "#e8a13a"];
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Group();
      const bodyM = lam("motor" + i, () => ({ color: cols[i] }));
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.42, 0.4), bodyM);
      body.position.y = 0.62; body.castShadow = true; m.add(body);
      const tank = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10), bodyM);
      tank.scale.set(1.5, 0.75, 0.85); tank.position.set(0.28, 0.88, 0); tank.castShadow = true; m.add(tank);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.16, 0.42), lam("jokMotor", () => ({ color: "#2a2c33" })));
      seat.position.set(-0.42, 0.9, 0); seat.castShadow = true; m.add(seat);
      const shield = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.62, 0.44), bodyM);
      shield.position.set(0.82, 0.85, 0); shield.rotation.z = -0.3; shield.castShadow = true; m.add(shield);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), lam("lampuMotor", () => ({ color: "#fff3c4" })));
      lamp.position.set(0.95, 1.02, 0); m.add(lamp);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.78, 8), chromeM);
      bar.rotation.x = Math.PI / 2; bar.position.set(0.68, 1.22, 0); m.add(bar);
      for (const dx of [-0.72, 0.78]) {
        const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.11, 10, 22), tyreM);
        wheel.position.set(dx, 0.36, 0); wheel.castShadow = true; m.add(wheel);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 12), chromeM);
        hub.rotation.x = Math.PI / 2; hub.position.set(dx, 0.36, 0); m.add(hub);
      }
      m.visible = false;
      this.motors.push(m); this.root.add(m);
    }
    // mobil Pak Hendra
    const car = this.car;
    const carM = lam("mobilHendra", () => ({ color: "#3e7cb1" }));
    const lower = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.72, 1.65), carM);
    lower.position.y = 0.68; lower.castShadow = true; car.add(lower);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.72, 1.5), lam("kacaMobil", () => ({ color: "#2c3e55" })));
    cabin.position.set(-0.15, 1.36, 0); cabin.castShadow = true; car.add(cabin);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.12, 1.56), carM);
    roof.position.set(-0.15, 1.76, 0); roof.castShadow = true; car.add(roof);
    for (const dx of [-1.2, 1.2]) for (const dz of [-0.82, 0.82]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 18), tyreM);
      wheel.rotation.x = Math.PI / 2; wheel.position.set(dx, 0.42, dz); wheel.castShadow = true; car.add(wheel);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.32, 14), chromeM);
      hub.rotation.x = Math.PI / 2; hub.position.set(dx, 0.42, dz); car.add(hub);
    }
    for (const dz of [-0.55, 0.55]) {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), lam("lampuMobil", () => ({ color: "#fff3c4" })));
      lamp.position.set(1.76, 0.78, dz); car.add(lamp);
    }
    car.visible = false;
    this.root.add(car);
  }

  private shot(si: number, f: number, local: number): Shot {
    const wide = K([0, 2.5, 14.8], [0, 1.55, -0.5], 47);
    const med = K([0, 2.25, 11.8], [0, 1.6, 0], 46);
    const galih = (expr: Expr, x: number, z: number, extra: Partial<Place> = {}): Place =>
      ({ key: `galih-${expr}-${extra.key ?? ""}`, draw: drawGalih(expr, { look: -0.4 }), x, z, scale: AD, ...extra });
    const dimas = (expr: Expr, x: number, z: number, raise = false): Place =>
      ({ key: `dimas-${expr}-${raise}`, draw: drawDimas(expr, raise), x, z, scale: KD });
    const sari = (expr: Expr): Place =>
      ({ key: `sari-${expr}`, draw: drawPerson(SARI, expr, { seed: 11, head: "bun", look: 0.5 }), x: -3.5, z: -3.4, scale: AD * 0.92 });
    const warga = (i: number, expr: Expr, x: number, z: number): Place =>
      ({ key: `warga${i}-${expr}`, draw: drawPerson(WARGA[i], expr, { seed: 13 + i * 3, look: -0.4, head: i % 2 ? null : "bun" }), x, z, scale: AD * 0.96 });
    switch (si) {
      case 0: { // gaya-diorama-3d: pembuka wide dari atas menukik ke pelaku
        // utama ~2 detik dalam SATU set (kamera meluncur, bukan potong).
        // Tokoh medium di sisi, pisang+lubang tengah tidak tertutup.
        const a = K([0, 7.2, 18.5], [0, 1.1, -0.5], 50);
        const b = K([0.4, 2.7, 12.4], [0, 1.7, 0.3], 46);
        return { a, b, focus: [0, 1.8, 1.5], places: [
          { key: "galih-hook-diorama", draw: drawGalih("shock", { look: -0.8, armL: armTo(-1, [96, 600], [120, 730]) }), x: 1.95, z: 2.0, scale: AD },
          { key: "dimas-hook-diorama", draw: drawDimas("shock", false), x: -1.95, z: 2.1, scale: KD },
        ] };
      }
      case 1: // panen pisang: Galih memegang tandan? reaksi tertawa + pisang
        return { a: K([-1.4, 2.3, 10.6], [-0.4, 1.9, 0.4], 46), b: push(K([-1.4, 2.3, 10.6], [-0.4, 1.9, 0.4], 46)), places: [
          galih("laugh", -1.55, 1.6, { key: "panen", draw: drawGalih("laugh", { look: 0.6, armR: armTo(1, [478, 430], [500, 600]) }) }),
          warga(0, "laugh", 1.65, 1.8),
        ] };
      case 2: { // mengendus -> lubang -> menanam (sub-beat per frasa)
        if (f < 257) return { a: K([1.6, 2.2, 9.2], [1.1, 1.9, 0.8], 44), b: push(K([1.6, 2.2, 9.2], [1.1, 1.9, 0.8], 44)), places: [
          { key: "galih-smell", draw: drawGalih("nervous", { smell: true, look: -0.8 }), x: 1.5, z: 1.6, scale: AD },
        ] };
        if (f < 374) return { a: wide, b: push(wide), places: [
          galih("stern", 1.7, 1.7, { key: "tunjuk", draw: drawGalih("stern", { look: -0.7, armL: armTo(-1, [110, 640], [110, 720]) }) }),
          dimas("nervous", -1.8, 1.8), sari("stern"),
        ] };
        const ph = Math.floor(local / 12) % 2;
        return { a: med, b: push(med), places: [
          { key: `galih-dig${ph}`, draw: drawGalihDig("stern", ph), x: 1.45, z: 1.55, scale: AD, bob: "step" },
          { key: `dimas-dig${1 - ph}`, draw: drawWargaDig(KID, "grin", 9, 1 - ph), x: -1.55, z: 1.7, scale: KD, bob: "step" },
        ] };
      }
      case 3: { // motor menghindar kiri/kanan/berhenti foto (motor di update)
        const riderIdx = f < 589 ? 1 : f < 653 ? 2 : 3;
        return { a: wide, b: push(wide), places: [
          galih("grin", -2.15, 2.6, { key: "awas", draw: drawGalih("grin", { look: 0.7, armR: armTo(1, [478, 430], [500, 600]) }) }),
          dimas("laugh", 2.25, 2.7),
          { key: `rider${riderIdx}`, draw: drawRider(WARGA[riderIdx], riderIdx === 3 ? "laugh" : "shock", 13 + riderIdx * 3, riderIdx === 3), x: 0, z: 1.4, scale: AD * 0.85, y: 0.32, bob: "none" },
        ] };
      }
      case 4: { // Pak Hendra teh proses mundur tumpah
        const spill = clamp01((f - 881) / 60);
        const hx = lerp(1.35, 1.95, clamp01((f - 881) / 90));
        return { a: K([0.7, 2.3, 10.4], [0.6, 1.85, 0.6], 45), b: push(K([0.7, 2.3, 10.4], [0.6, 1.85, 0.6], 45)), places: [
          { key: `hendra-tea${Math.round(spill * 4)}`, draw: drawHendraTea(spill > 0.4 ? "shock" : "grin", spill), x: hx, z: 1.7, scale: AD },
          galih("nervous", -1.65, 1.8, { key: "dengar" }),
          dimas("neutral", -0.9, 2.2),
        ] };
      }
      case 5: // Dimas angkat tangan close-up
        return { a: K([-1.3, 2.1, 7.8], [-1.05, 1.75, 1.2], 44), b: push(K([-1.3, 2.1, 7.8], [-1.05, 1.75, 1.2], 44)), focus: [-1.1, 1.8, 1.2], places: [
          dimas("neutral", -1.15, 1.5, true),
          { key: "hendra-dengar", draw: drawHendraTea("nervous", 0.55, -0.8), x: 1.55, z: 1.6, scale: AD },
        ] };
      case 6: // semua diam: reaksi berjejer diam
        return { a: med, b: push(med), places: [
          galih("shock", -2.0, 1.9, { key: "diam", bob: "none" }),
          dimas("shock", -0.9, 2.2, true),
          { key: "hendra-diam", draw: drawHendraTea("shock", 0.7, -0.6), x: 1.6, z: 1.8, scale: AD, bob: "none" },
          warga(4, "shock", 2.6, 2.1),
        ] };
      case 7: // mobil lewat nyangkut (mobil di update), Hendra tertawa dulu
        return { a: wide, b: push(wide), places: [
          galih("laugh", -2.2, 2.6, { key: "lihat-mobil", draw: drawGalih("laugh", { look: 0.8 }) }),
          dimas("laugh", -1.25, 2.8),
        ] };
      case 8: // Hendra turun teh, menatap pisang, percepat
        return { a: K([2.0, 2.2, 9.6], [1.6, 1.85, 0.9], 45), b: push(K([2.0, 2.2, 9.6], [1.6, 1.85, 0.9], 45)), places: [
          { key: "hendra-percepat", draw: drawHendraTea(f < 1477 ? "nervous" : "grin", 0.25, -0.9), x: 1.75, z: 1.9, scale: AD },
          galih("grin", -1.6, 1.9, { key: "setuju", draw: drawGalih("grin", { look: 0.7, armR: armTo(1, [478, 430], [500, 600]) }) }),
        ] };
      case 9: { // warga mengurug + pisang pindah pinggir
        const ph = Math.floor(local / 12) % 2;
        return { a: wide, b: push(wide), places: [
          { key: `galih-urug${ph}`, draw: drawGalihDig("grin", ph), x: 1.5, z: 1.9, scale: AD, bob: "step" },
          { key: `warga-urug${1 - ph}`, draw: drawWargaDig(WARGA[0], "grin", 13, 1 - ph), x: -1.6, z: 2.0, scale: AD * 0.96, bob: "step" },
          { key: `sari-urug${ph}`, draw: drawWargaDig(SARI, "smile", 11, ph, "bun"), x: 2.7, z: 2.3, scale: AD * 0.92, bob: "step" },
          dimas("laugh", -2.7, 2.6),
        ] };
      }
      case 10: // motor lewat lurus + pisang berbuah pinggir
        return { a: wide, b: push(wide), places: [
          galih("laugh", 2.0, 2.7, { key: "lurus", draw: drawGalih("laugh", { look: -0.6, armL: armTo(-1, [122, 430], [110, 600]) }) }),
          dimas("laugh", 2.9, 2.9),
          { key: "rider-lurus", draw: drawRider(WARGA[1], "laugh", 16), x: 0, z: 1.4, scale: AD * 0.85, y: 0.32, bob: "none" },
        ] };
      default: // penutup loop: komposisi menyerupai pembuka (Galih kanan,
        // Dimas kiri, kamera kembali wide atas), jalan mulus pisang pinggir
        return { a: K([0, 2.3, 11.0], [0, 1.85, 0.4], 46), b: push(K([0, 2.3, 11.0], [0, 1.85, 0.4], 46)), places: [
          galih("smile", 1.95, 2.0, { key: "tutup", draw: drawGalih("smile", { look: -0.3 }) }),
          dimas("grin", -1.95, 2.1),
        ] };
    }
  }

  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const si = sentenceAt(f);
    const local = sentenceLocal(f);
    const shot = this.shot(si, f, local);
    // cahaya: sore golden kalimat 10 (mengurug), pagi terang lainnya
    const goldK = si === 9 ? clamp01(local / 40) : si === 10 ? clamp01(1 - local / 40) : 0;
    const Ld = LIGHTS.day, Lg = LIGHTS.golden;
    TONE.uLitCol.value.set(...lerp3(Ld.lit, Lg.lit, goldK));
    TONE.uShadeCol.value.set(...lerp3(Ld.shade, Lg.shade, goldK));
    TONE.uShadeLift.value.set(...lerp3(Ld.lift, Lg.lift, goldK));
    TONE.uLambert.value = lerp(Ld.lambert, Lg.lambert, goldK);
    TONE.uSideK.value = lerp(Ld.sideK, Lg.sideK, goldK);
    TONE.uTerm.value = lerp(Ld.term, Lg.term, goldK);
    TONE.uSat.value = si === 0 ? 1.2 : lerp(LOOK.day.sat, LOOK.golden.sat, goldK);
    CHAR.uCharTint.value.set(...lerp3(Ld.charTint, Lg.charTint, goldK));
    CHAR.uCharShade.value = lerp(Ld.charShade, Lg.charShade, goldK);
    CHAR.uGrad.value = lerp(Ld.charGrad, Lg.charGrad, goldK);
    CHAR.uBodyGrad.value = lerp(Ld.bodyGrad, Lg.bodyGrad, goldK);
    CHAR.uSideTint.value.set(...lerp3(Ld.sideTint, Lg.sideTint, goldK));
    const u = this.skyMat.uniforms;
    (["c0", "c1", "c2", "c3", "c4"] as const).forEach((cn, i) => {
      const day = untone(LOOK.day.sky.c[i]), gold = untone(LOOK.golden.sky.c[i]);
      u[cn].value.copy(day).lerp(gold, goldK);
    });
    scene.background = untone(goldK > 0.5 ? LOOK.golden.sky.c[1] : LOOK.day.sky.c[1]);
    scene.fog = new THREE.Fog(untone(Ld.fog).lerp(untone(Lg.fog), goldK), 34, 190);
    this.sun.intensity = lerp(Ld.sunI, Lg.sunI, goldK);
    this.sun.color.set(Ld.sunCol).lerp(new THREE.Color(Lg.sunCol), goldK);
    this.hemi.intensity = lerp(Ld.hemiI, Lg.hemiI, goldK);
    this.hemi.color.set(Ld.sky).lerp(new THREE.Color(Lg.sky), goldK);
    // kamera diorama: meluncur antar fokus satu lokasi, hard cut hanya
    // sore/besok (CAM_KEYS), penutup kembali wide pembuka (loop)
    const { pos, look, fov } = camAt(f);
    cam.layers.enable(NOINK);
    cam.position.set(pos[0], pos[1], pos[2]);
    cam.up.set(0, 1, 0);
    cam.lookAt(V(look[0], look[1], look[2]));
    cam.fov = fov; cam.near = 0.2; cam.far = 900;
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    this.sun.position.set(look[0] + 14, 18, look[2] + 12);
    this.sun.target.position.set(look[0], 0, look[2]);
    this.sky.position.x = cam.position.x;
    this.sunSprite.position.set(cam.position.x + 150, 120, -300);
    this.clouds.forEach((c, i) => {
      c.position.x = cam.position.x + this.cloudBase[i] + Math.sin(f / 90 + i) * 2.2;
      const cm = c.material as THREE.MeshBasicMaterial;
      cm.color.set("#ffffff").lerp(new THREE.Color("#ffd9b0"), goldK);
    });
    // pohon pisang: tumbuh saat menanam (s3), di lubang s/d s9, pindah
    // pinggir s10, berbuah besar s11+
    const plantK = si < 2 ? 1 : si === 2 ? clamp01((f - 374) / 55) : 1;
    this.tree.visible = plantK > 0.02;
    const moveK = si < 9 ? 0 : si === 9 ? glide((f - 1653) / 60) : 1;
    this.tree.position.set(lerp(0, -3.1, moveK), 0, lerp(0.6, 2.9, moveK));
    this.tree.scale.setScalar((0.25 + 0.75 * plantK) * 0.86 * (si === 0 ? 1.12 : 1));
    if (si === 0) this.tree.position.x = -0.12;
    this.tree.rotation.z = Math.sin(f / 26) * 0.012;
    this.bunch.scale.setScalar(si >= 10 ? 1.45 : si === 0 ? 1.35 : 1);
    this.bunch.position.x = si === 0 ? -0.52 : 0.42;
    // tumpukan tanah + lubang tertutup (skala lubang tetap; tanah menutup s10+)
    this.dirtPile.visible = si === 9;
    const fillK = si < 9 ? 0 : si === 9 ? clamp01((f - 1606) / 90) : 1;
    this.holePatch.visible = fillK > 0.02;
    this.holePatch.scale.set(1.3 * Math.max(0.05, fillK), 0.86 * Math.max(0.05, fillK), 1);
    this.holePatch2.visible = si >= 10;
    if (si === 9) this.dirtPile.scale.setScalar(1 - clamp01(local / sentenceDur(9)) * 0.55);
    // motor: s4 tiga motor menghindar, s11 lewat lurus
    this.motors.forEach((m) => { m.visible = false; });
    let riderPos: [number, number] | null = null;
    if (si === 3) {
      const beats: [number, number, number][] = [ // [startF, motorIdx, swerveZ]
        [525, 0, -1.15], [589, 1, 1.25], [653, 2, 0],
      ];
      for (const [start, idx, swerve] of beats) {
        const t = (f - start) / 62;
        if (t < 0 || t > 1.25) continue;
        const m = this.motors[idx];
        const stop = idx === 2;
        const x = stop ? lerp(-8.5, -1.3, glide(Math.min(1, t))) : lerp(-8.5, 8.5, t);
        const z = 1.35 + (stop ? 0.55 : Math.sin(Math.min(1, Math.max(0, t)) * Math.PI) * swerve);
        m.position.set(x, Math.abs(Math.sin(f / 3.4)) * 0.03, z);
        m.rotation.set(0, 0, stop ? 0 : Math.cos(Math.min(1, Math.max(0, t)) * Math.PI) * swerve * 0.14);
        m.visible = true;
        riderPos = [x - 0.25, z];
      }
    }
    if (si === 10) {
      const t = clamp01(local / (sentenceDur(10) * 0.92));
      const m = this.motors[1];
      const x = lerp(-8.5, 8.5, t);
      m.position.set(x, Math.abs(Math.sin(f / 3.4)) * 0.03, 1.35);
      m.rotation.set(0, 0, 0);
      m.visible = true;
      riderPos = [x - 0.25, 1.35];
    }
    // mobil: masuk s8, roda nyangkut lubang sebelah (x=3.4)
    this.car.visible = si === 7 || si === 8;
    if (this.car.visible) {
      const t = si === 7 ? clamp01((f - 1215) / 105) : 1;
      const x = lerp(10.5, 3.1, glide(t));
      const stuck = clamp01((t - 0.82) / 0.18);
      this.car.position.set(x, -0.22 * stuck, 0.7);
      this.car.rotation.set(0, Math.PI, 0.055 * stuck);
    }
    // tea puddle
    const spillK = si === 4 ? clamp01((f - 930) / 50) : 0;
    this.puddle.visible = spillK > 0;
    if (this.puddle.visible) {
      this.puddle.position.set(2.15, 0.04, 2.0);
      this.puddle.scale.setScalar(0.4 + spillK * 0.9);
    }
    // actors + blobs
    for (const a of this.actors) a.mesh.visible = false;
    for (const bl of this.blobs) bl.visible = false;
    shot.places.forEach((pl, i) => {
      const a = this.actors[i];
      const isRider = pl.key.startsWith("rider");
      a.r = this.pool.req(pl.key, 1080, 1800, 1.8, pl.draw);
      a.mesh.visible = true;
      const bob = pl.bob === "clap" ? Math.abs(Math.sin(f / 3.2 + i * 1.7)) * 0.09
        : pl.bob === "step" ? Math.abs(Math.sin(f / 4.6 + i * 2.3)) * 0.055
        : pl.bob === "none" ? 0
        : Math.sin(f / 11 + i * 2.1) * 0.028;
      const px = isRider && riderPos ? riderPos[0] : pl.x;
      const pz = isRider && riderPos ? riderPos[1] : pl.z;
      a.mesh.position.set(px, (pl.y ?? 0) + bob, pz);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - px, cam.position.z - pz),
        (pl.rotZ ?? 0) + Math.sin(f / 13 + i * 1.9) * 0.012);
      a.mesh.scale.setScalar(pl.scale ?? 1);
      const bl = this.blobs[i];
      bl.visible = true;
      bl.position.set(px, 0.035, pz + 0.06);
      bl.scale.setScalar(pl.scale ?? 1);
    });
    this.pool.flush();
    for (const a of this.actors) if (a.mesh.visible) a.bind();
    const fc = shot.focus ?? look;
    return V(fc[0], fc[1], fc[2]);
  }
}
