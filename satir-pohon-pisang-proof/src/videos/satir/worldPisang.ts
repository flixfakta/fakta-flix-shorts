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
import { SENT_START, CHUNK_START } from "./timingPisang";

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerp3 = (a: readonly number[], b: readonly number[], k: number): [number, number, number] =>
  [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

// ---------------- lipsync + aksi per kata (bos 2026-12-26) ----------------
// Mulut tokoh yang bicara membuka-menutup mengikuti timing kata VO terukur:
// terbuka di awal chunk, bergetar per suku kata, menutup di jeda antar chunk.
// Galih = narator; dialog: Hendra "tenang ini proses" + "prosesnya kita
// percepat", Dimas "Pak, ini jalan atau kebun?"; kalimat 7 semua diam.
export type Speaker = "galih" | "hendra" | "dimas" | "none";
export const speakerAt = (f: number): Speaker => {
  const si = sentenceAt(f);
  if (si === 6) return "none";
  if (si === 4 && f >= 823 && f < 930) return "hendra";
  if (si === 5 && f >= 1048) return "dimas";
  if (si === 8 && f >= 1471) return "hendra";
  return "galih";
};
export const talkAt = (f: number, who: Speaker): number => {
  if (speakerAt(f) !== who) return 0;
  const si = sentenceAt(f), starts = CHUNK_START[si];
  let ci = 0; for (let i = 0; i < starts.length; i++) if (f >= starts[i]) ci = i;
  const start = starts[ci];
  const end = ci + 1 < starts.length ? starts[ci + 1] : (si + 1 < SENT_START.length ? SENT_START[si + 1] : start + 24);
  const age = f - start, dur = Math.max(6, end - start);
  if (age > dur - 3) return 0; // jeda antar frasa: mulut menutup
  const open = 0.45 + 0.55 * Math.abs(Math.sin(age * 0.85));
  return Math.round(open * 4) / 4; // bucket 0..1 untuk cache tekstur
};
export const chunkIdxAt = (f: number): number => {
  const starts = CHUNK_START[sentenceAt(f)];
  let ci = 0; for (let i = 0; i < starts.length; i++) if (f >= starts[i]) ci = i;
  return ci;
};

// ---------------- card draws (props in hand, never floating) ----------------
const KID: Outfit = { jacket: "#f5f2ea", pants: "#b02a30", boots: INK, hat: "hair", hair: "#17130f", buttons: "#b02a30", skin: "#c99067", build: "kid" };
const drawDimas = (expr: Expr, raise = false, owScale?: number, talk = 0, wave = 0) =>
  drawPerson(KID, expr, { seed: 9, look: raise ? 0.4 : -0.3, owScale, talk,
    armR: raise ? armTo(1, [482 + wave * 26, 250 - Math.abs(wave) * 18], [505, 500]) : undefined });
const drawHendraTea = (expr: Expr, spill: number, look = -0.5, talk = 0) => (p: Pen) => {
  const k = clamp01(spill);
  const hand: [number, number] = [472 + 16 * k, 660 - 24 * k];
  drawPerson(HENDRA, expr, { seed: 7, look, talk, armR: { elbow: [500, 760], hand, front: true, handCol: HENDRA.skin } })(p);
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
const drawGalihDig = (expr: Expr, phase: number, talk = 0) => (p: Pen) => {
  const hand: [number, number] = [452, 660 + phase * 110];
  drawGalih(expr, { look: 0.5, talk, tilt: 2 + phase * 7, armR: { elbow: [500, 790], hand, front: true } })(p);
  shovelInCard(p, hand, -0.2 - phase * 0.45);
};
const drawWargaDig = (outfit: Outfit, expr: Expr, seed: number, phase: number, head?: "bun" | null, talk = 0) => (p: Pen) => {
  const hand: [number, number] = [452, 660 + phase * 110];
  drawPerson(outfit, expr, { seed, look: 0.5, talk, tilt: 2 + phase * 7, head: head ?? null, armR: { elbow: [500, 790], hand, front: true } })(p);
  shovelInCard(p, hand, -0.2 - phase * 0.45);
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
  id?: string;
  key: string; draw: (p: Pen) => void; x: number; z: number;
  scale?: number; y?: number; bob?: "idle" | "clap" | "step" | "none"; rotZ?: number;
  jump?: number; // lompatan aksi 0..1 di kata pukulan
};
type Shot = { a: Key; b: Key; focus?: [number, number, number]; places: Place[] };
const K = (pos: [number, number, number], look: [number, number, number], fov = 46, roll = 0): Key =>
  ({ pos, look, fov, roll });
// kamera diam push pelan: b = a digeser maju ~6%
const push = (k: Key): Key => K(
  [k.pos[0] + (k.look[0] - k.pos[0]) * 0.06, k.pos[1] + (k.look[1] - k.pos[1]) * 0.06, k.pos[2] + (k.look[2] - k.pos[2]) * 0.06],
  k.look, k.fov, k.roll);
const AD = 1.45, KD = 1.05; // skala tokoh: medium ~50% frame
// Proof analisis Indonesia (bos 2026-12-26): satu adegan motor -> teh
// tumpah -> pertanyaan Dimas -> semua diam, grammar potong keras ala
// Garis Pustaka (bukan glide diorama), skala per fungsi shot.
export const PROOF_START = 525; // kalimat 4, timing VO terukur
export const PROOF_FRAMES = 625; // s/d akhir kalimat 7 (frame 1150)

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
  { f: 1450, pos: [0.6, 2.45, 14.2], look: [0.3, 1.6, 0], fov: 47 },   // mobil nyangkut tetap wide
  { f: 1582, pos: [1.2, 2.25, 11.2], look: [0.9, 1.8, 0.7], fov: 46 },    // Hendra percepat mendekat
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
  private holeGroup = new THREE.Group();
  private coneGroup = new THREE.Group();
  private lineRestore!: THREE.Mesh;
  private clods: THREE.Mesh[] = [];
  private holePatch!: THREE.Mesh;
  private holePatch2!: THREE.Mesh;
  private puddle!: THREE.Mesh;
  private kit: Kit;
  private proof: boolean;

  constructor(kit: Kit, proof = false) {
    this.kit = kit;
    this.proof = proof;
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
      gr.addColorStop(0, `rgba(24,20,42,${this.proof ? 0.66 : 0.42})`); gr.addColorStop(1, "rgba(30,25,45,0)");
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
    // lubang utama (tengah) + lubang sebelah (mobil nyangkut) — grup
    // dinamis: bibir/retak/bongkahan ikut hilang saat jalan diperbaiki,
    // bukan tambalan bercak di atas lubang lama (bos 2026-12-26)
    const holeM = lam("lubangGelap", () => ({ color: "#241a12" }));
    const rimM = lam("bibirLubang", () => ({ map: phTex("park_dirt"), color: "#8a6a48" }));
    const crackM = lam("retakAspal", () => ({ color: "#33363c" }));
    for (const [hx, hz, r] of [[0, 0.6, 1.05], [2.3, 0.7, 0.8]] as const) {
      const disc = new THREE.Mesh(new THREE.CircleGeometry(r, 26), holeM);
      disc.rotation.x = -Math.PI / 2; disc.position.set(hx, 0.03, hz);
      disc.scale.set(1.25, 0.82, 1); disc.receiveShadow = true;
      this.holeGroup.add(disc);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 1.08, 0.16, 8, 26), rimM);
      rim.rotation.x = Math.PI / 2; rim.position.set(hx, 0.02, hz);
      rim.scale.set(1.25, 0.82, 0.55); rim.castShadow = true;
      this.holeGroup.add(rim);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + hx;
        const cx = hx + Math.cos(a) * r * 1.55, cz = hz + Math.sin(a) * r * 1.05;
        const crack = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.015, 0.1), crackM);
        crack.position.set(cx, 0.032, cz); crack.rotation.y = -a;
        this.holeGroup.add(crack);
      }
      for (let i = 0; i < 6; i++) {
        const a = i * 1.15 + hx * 2;
        const chunk = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.26), crackM);
        chunk.position.set(hx + Math.cos(a) * r * 1.35, 0.07, hz + Math.sin(a) * r * 0.95);
        chunk.rotation.set(0.2, a, 0.15); chunk.castShadow = true;
        this.holeGroup.add(chunk);
      }
    }
    this.root.add(this.holeGroup);
    // tumpukan tanah urugan (muncul saat mengurug, menyusut)
    this.dirtPile = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.85, 18),
      lam("tumpukanTanah", () => ({ map: phTex("park_dirt"), color: "#a87c50" })));
    this.dirtPile.position.set(-2.5, 0.4, 2.6);
    this.dirtPile.castShadow = true; this.dirtPile.visible = false;
    this.root.add(this.dirtPile);
    // tambalan aspal menutup lubang setelah diurug
    // tambalan = aspal yang sama persis dengan jalan (tekstur+warna),
    // lebih besar dari lubang+bibirnya, garis tengah digambar ulang di atasnya
    const patchM = lam("tambalanAspal", () => ({ map: rep(aspalTex, 3, 1.6), color: "#c4c8ce" }));
    const mkPatch = (hx: number, hz: number, r: number) => {
      const m = new THREE.Mesh(new THREE.CircleGeometry(r, 26), patchM);
      m.rotation.x = -Math.PI / 2; m.position.set(hx, 0.055, hz);
      m.scale.set(1.3, 0.86, 1); m.receiveShadow = true; m.visible = false;
      this.root.add(m); return m;
    };
    this.holePatch = mkPatch(0, 0.6, 1.42);
    this.holePatch2 = mkPatch(2.3, 0.7, 1.12);
    this.lineRestore = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.02, 0.2), lineM);
    this.lineRestore.position.set(1.15, 0.062, 0.52);
    this.lineRestore.visible = false;
    this.root.add(this.lineRestore);
    // gumpalan tanah beterbangan saat mengurug/menanam (aksi besar)
    const clodM = lam("gumpalanTanah", () => ({ map: phTex("park_dirt"), color: "#8a6238" }));
    for (let i = 0; i < 14; i++) {
      const c = new THREE.Mesh(new THREE.SphereGeometry(0.09 + (i % 3) * 0.035, 8, 6), clodM);
      c.castShadow = true; c.visible = false;
      this.clods.push(c); this.root.add(c);
    }
    // kerucut oranye penanda lubang (diangkat setelah jalan mulus)
    const coneM = lam("kerucutOranye", () => ({ color: "#e86a1e" }));
    for (const [cx, cz] of [[-2.45, 2.0], [2.5, 2.1], [2.2, -0.9]] as const) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.68, 16), coneM);
      cone.position.set(cx, 0.36, cz); cone.castShadow = true;
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.06, 0.54), coneM);
      base.position.set(cx, 0.03, cz);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.205, 0.16, 16), lineM);
      band.position.set(cx, 0.38, cz);
      this.coneGroup.add(cone, base, band);
    }
    this.root.add(this.coneGroup);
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
    const sign = textPlane("signWarungSari", 3.1, 0.62, signDraw(["WARUNG BU SARI"], "#1f6f5b", "#ffffff", 92));
    sign.position.set(wx + 2.6, wh + 0.42, wz + 1.55); sign.rotation.x = -0.06;
    this.root.add(sign);
    prop(b, kit, "food/banana", wx - 1.9, 1.12, wz + 1.7, 0.34, 0.5);
    prop(b, kit, "food/apple", wx - 1.2, 1.12, wz + 1.75, 0.3);
    prop(b, kit, "food/barrel", wx + 3.1, 0, wz + 2.2, 0.9, 0.6);
    prop(b, kit, "survival/bucket", wx - 3.2, 0, wz + 2.4, 0.46, 0.4);
    // rumah kampung satu lantai: dinding plaster, atap genteng tanah liat
    // miring lebar, teras + tiang kayu, jendela kayu (bukan rumah Eropa)
    const kampung = (hx: number, hz: number, w: number, wallCol: string) => {
      const hw = w / 2, hh = 2.7;
      const wm = lam("wallKampung" + hx, () => ({ map: rep(phTex("clay_plaster"), 2, 1), color: wallCol }));
      b.add(boxGeo(V(hx - hw, 0, hz - 1.8), V(hx + hw, hh, hz + 1.4), 0), wm);
      b.add(quad(V(hx - hw - 0.85, hh - 0.05, hz + 2.35), V(hx + hw + 0.85, hh - 0.05, hz + 2.35), V(hx + hw + 0.85, hh + 1.45, hz - 0.2), V(hx - hw - 0.85, hh + 1.45, hz - 0.2), 3.2, 0.85), roofM);
      b.add(quad(V(hx + hw + 0.85, hh - 0.05, hz - 2.75), V(hx - hw - 0.85, hh - 0.05, hz - 2.75), V(hx - hw - 0.85, hh + 1.45, hz - 0.2), V(hx + hw + 0.85, hh + 1.45, hz - 0.2), 3.2, 0.85), roofM);
      b.add(tri(V(hx - hw, hh, hz - 1.8), V(hx - hw, hh, hz + 1.4), V(hx - hw, hh + 1.35, hz - 0.2)), wm);
      b.add(tri(V(hx + hw, hh, hz + 1.4), V(hx + hw, hh, hz - 1.8), V(hx + hw, hh + 1.35, hz - 0.2)), wm);
      // teras: lantai + tiang kayu
      b.add(boxGeo(V(hx - hw, 0, hz + 1.4), V(hx + hw, 0.14, hz + 2.5)), M.wood());
      for (const dx of [-hw + 0.25, 0, hw - 0.25])
        b.add(boxGeo(V(hx + dx - 0.07, 0.14, hz + 2.32), V(hx + dx + 0.07, hh - 0.1, hz + 2.46)), M.woodDark());
      // pintu + jendela kayu
      b.add(boxGeo(V(hx - 0.45, 0.14, hz + 1.38), V(hx + 0.45, 2.15, hz + 1.48)), M.woodDark());
      for (const dx of [-hw + 0.95, hw - 0.95]) {
        b.add(boxGeo(V(hx + dx - 0.5, 1.15, hz + 1.38), V(hx + dx + 0.5, 2.15, hz + 1.48)), M.wood());
        b.add(boxGeo(V(hx + dx - 0.4, 1.25, hz + 1.46), V(hx + dx + 0.4, 2.05, hz + 1.52)), winM);
      }
    };
    kampung(7.6, -8.2, 6.4, "#ffe3b8");
    kampung(-13.5, -12, 7, "#ffd9c9");
    kampung(15.5, -14, 7.4, "#e8f0d8");
    kampung(4.5, -18, 7, "#ffe9c4");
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
    const fgM = lam("fgGelap", () => ({ map: rep(phTex("leafy_grass"), 14, 4), color: "#3d7031" }));
    const fgM2 = lam("fgGelap2", () => ({ map: rep(phTex("leafy_grass"), 10, 3), color: "#2f5c28" }));
    for (const [fx, fz, sx, sy] of [[-7.5, 8.6, 7.5, 1.55], [7.6, 8.8, 8, 1.65], [0, 11.4, 13, 1.35], [-12, 7.8, 6.5, 1.8], [12.5, 8.0, 7, 1.85]] as const)
      b.add(hill, fgM, new THREE.Matrix4().compose(V(fx, -1.35, fz), new THREE.Quaternion(), V(sx, sy, 3.2)));
    for (const [fx, fz, sx, sy] of [[-4.2, 7.6, 4.5, 1.0], [4.4, 7.8, 4.8, 1.05], [0, 9.2, 6, 0.9]] as const)
      b.add(hill, fgM2, new THREE.Matrix4().compose(V(fx, -1.15, fz), new THREE.Quaternion(), V(sx, sy, 2.6)));
    for (const [gx, gz] of [[-4.4, 6.4], [4.6, 6.6], [-7.2, 6.0], [7.4, 6.2]] as const)
      prop(b, kit, "grass_large", gx, 0, gz, 1.15, gx);
    prop(b, kit, "plant_bushLarge", -5.6, 0, 6.2, 1.7, 1.2);
    prop(b, kit, "plant_bushLarge", 5.8, 0, 6.4, 1.8, 2.4);
    if (this.proof) {
      // foreground bertekstur (bukan bidang hijau polos): batu tanah,
      // rumpun rumput dan pagar tepi sebagai lapisan depan diorama.
      const stoneM = lam("batuForeground", () => ({ map: phTex("park_dirt"), color: "#9a7a58" }));
      for (const [x, z, sc] of [[-4.9, 6.1, 0.55], [-3.9, 6.7, 0.38], [4.1, 6.5, 0.48], [5.2, 6.0, 0.62], [0.4, 7.3, 0.34]] as const) {
        const st = new THREE.Mesh(new THREE.DodecahedronGeometry(sc, 0), stoneM);
        st.position.set(x, sc * 0.42, z); st.scale.y = 0.62; st.rotation.set(0.4, x, 0.2);
        st.castShadow = true; st.receiveShadow = true; this.root.add(st);
      }
      for (const [x, z, h] of [[-3.4, 6.3, 1.5], [3.5, 6.4, 1.6], [-6.1, 5.8, 1.35], [6.3, 5.9, 1.4]] as const)
        prop(b, kit, "grass_large", x, 0, z, h, x * 2.1);
      // pita foreground bertekstur melintang: rumput gelap noise + tanah
      b.add(boxGeo(V(-16, -0.04, 6.35), V(16, 0.015, 10.5), 4.2),
        lam("fgBandProof", () => ({ map: rep(phTex("leafy_grass"), 30, 5), color: "#4d7d35" })));
      b.add(boxGeo(V(-16, -0.03, 6.05), V(16, 0.02, 6.4), 4.2),
        lam("fgTanahProof", () => ({ map: rep(phTex("park_dirt"), 24, 1.2), color: "#a8845c" })));
      for (let i = 0; i < 18; i++) {
        const x = -7.2 + i * 0.85, z = 7.35 + ((i * 37) % 4) * 0.45;
        prop(b, kit, i % 3 ? "grass_large" : "flower_yellowA", x, 0, z, i % 3 ? 0.55 : 0.42, i * 1.31);
      }
      prop(b, kit, "fantasy-town/fence", -6.4, 0, 5.6, 1.05, 0.35);
      prop(b, kit, "fantasy-town/fence", 6.5, 0, 5.7, 1.05, -0.35);
    }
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
    // daun pisang: bentuk daun memanjang meruncing + tulang tengah +
    // sobekan tepi, melengkung turun (bukan dayung hijau polos)
    const leafM = lam("daunPisang", () => ({ map: rep(phTex("leafy_grass"), 3, 1), color: "#63c455", side: THREE.DoubleSide, emissive: "#1d4d1a" }));
    const leafM2 = lam("daunPisang2", () => ({ map: rep(phTex("leafy_grass"), 3, 1), color: "#7ed45e", side: THREE.DoubleSide, emissive: "#245c1e" }));
    const ribM = lam("tulangDaun", () => ({ color: "#8fce62" }));
    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, 0);
    for (let i = 1; i <= 10; i++) { const t = i / 10; leafShape.lineTo(t * 2.3, Math.sin(t * Math.PI) * 0.34 * (1 - (i % 2) * 0.35)); }
    for (let i = 9; i >= 0; i--) { const t = i / 10; leafShape.lineTo(t * 2.3, -Math.sin(t * Math.PI) * 0.34 * (1 - (i % 2) * 0.35)); }
    const leafGeo = new THREE.ShapeGeometry(leafShape, 6);
    { // lengkungkan daun ke bawah sepanjang panjangnya
      const pos = leafGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) { const x = pos.getX(i); pos.setZ(i, -0.34 * x * x * 0.55); }
      leafGeo.computeVertexNormals();
    }
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.4;
      const holder = new THREE.Group();
      holder.position.set(0, 3.55 + Math.sin(i * 2.3) * 0.14, 0);
      holder.rotation.y = -a;
      const leaf = new THREE.Mesh(leafGeo, i % 2 ? leafM2 : leafM);
      leaf.rotation.x = -Math.PI / 2 + (this.proof ? 0.58 : 0.38); // rebah melengkung keluar
      leaf.castShadow = true;
      const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.035, 2.3, 6), ribM);
      rib.rotation.z = Math.PI / 2 - 0.32; rib.position.set(1.12, -0.18, 0);
      holder.add(leaf, rib);
      g.add(holder);
    }
    // tandan pisang: buah melengkung berbaris menghadap ke atas per sisir
    // (bukan kentang goreng), jantung merah di ujung bawah
    const bananaM = lam("pisangKuning", () => ({ color: "#f7d154" }));
    const bananaM2 = lam("pisangKuning2", () => ({ color: "#eec93e" }));
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.95, 8), ribM);
    stem.position.y = -0.32; this.bunch.add(stem);
    for (let ring = 0; ring < 4; ring++)
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + ring * 0.45;
        const bn = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.36, 4, 8), ring % 2 ? bananaM2 : bananaM);
        bn.position.set(Math.cos(a) * 0.27, -ring * 0.2 + 0.05, Math.sin(a) * 0.27);
        bn.rotation.set(Math.sin(a) * 0.95, 0, -Math.cos(a) * 0.95);
        bn.castShadow = true; this.bunch.add(bn);
      }
    const jantung = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.5, 12), lam("jantungPisang", () => ({ color: "#a02c46" })));
    jantung.position.y = -1.02; jantung.scale.setScalar(0.72); jantung.rotation.x = Math.PI; jantung.castShadow = true;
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
    // lipsync + gestur per chunk kata: tangan berganti tiap frasa,
    // lompat di kata pukulan (bos 2026-12-26 aksi diperbesar per kata)
    const tG = talkAt(f, "galih"), tH = talkAt(f, "hendra"), tD = talkAt(f, "dimas");
    const g = chunkIdxAt(f) % 2; // gestur bergantian per frasa
    const punch = (at: number) => { const d = f - at; return d >= 0 && d < 16 ? Math.sin((d / 16) * Math.PI) : 0; };
    const galih = (expr: Expr, x: number, z: number, extra: Partial<Place> = {}): Place =>
      ({ id: "galih", key: `galih-${expr}-t${tG}-g${g}-${extra.key ?? ""}`,
         draw: drawGalih(expr, { look: -0.4, talk: tG,
           armR: g ? armTo(1, [478, 430], [500, 600]) : armTo(1, [462, 560], [505, 700]),
           armL: g ? undefined : armTo(-1, [122, 520], [105, 680]) }),
         x, z, scale: AD, ...extra });
    const dimas = (expr: Expr, x: number, z: number, raise = false, extra: Partial<Place> = {}): Place =>
      ({ id: "dimas", key: `dimas-${expr}-${raise}-t${tD}-w${Math.round(Math.sin(f / 5) * 2)}`,
         draw: drawDimas(expr, raise, undefined, tD, Math.sin(f / 5)), x, z, scale: KD, ...extra });
    const sari = (expr: Expr, x = -3.4, z = -3.2): Place =>
      ({ id: "sari", key: `sari-${expr}`, draw: drawPerson(SARI, expr, { seed: 11, head: "bun", look: 0.5 }), x, z, scale: AD * 0.9 });
    const warga = (i: number, expr: Expr, x: number, z: number): Place =>
      ({ id: `warga${i}`, key: `warga${i}-${expr}-g${g}`,
         draw: drawPerson(WARGA[i], expr, { seed: 13 + i * 3, look: -0.4, head: i % 2 ? null : "bun",
           armR: g ? armTo(1, [470, 470], [500, 620]) : undefined }),
         x, z, scale: AD * 0.94 });
    const hendra = (expr: Expr, spill: number, x: number, z: number, extra: Partial<Place> = {}): Place =>
      ({ id: "hendra", key: `hendra-${expr}-${Math.round(spill * 4)}-t${tH}`,
         draw: drawHendraTea(expr, spill, -0.6, tH), x, z, scale: AD * 0.94, ...extra });
    switch (si) {
      case 0:
        return { a: K([0, 7.2, 18.5], [0, 1.1, -0.5], 50), b: K([0.4, 2.7, 12.4], [0, 1.7, 0.3], 46), focus: [0, 1.8, 1.5], places: [
          galih("shock", 1.95, 2.0, { jump: punch(50) }),
          dimas("shock", -1.95, 2.1, false, { jump: punch(56) }),
        ] };
      case 1:
        return { a: K([-1.4, 2.3, 10.6], [-0.4, 1.9, 0.4], 46), b: push(K([-1.4, 2.3, 10.6], [-0.4, 1.9, 0.4], 46)), places: [
          galih("laugh", -1.55, 1.6, { jump: punch(134) }),
          warga(0, "laugh", 1.65, 1.8),
          dimas("laugh", 2.6, 2.3),
        ] };
      case 2: {
        if (f < 257) return { a: K([1.6, 2.2, 9.2], [1.1, 1.9, 0.8], 44), b: push(K([1.6, 2.2, 9.2], [1.1, 1.9, 0.8], 44)), places: [
          { id: "galih", key: `galih-smell-t${tG}`, draw: drawGalih("nervous", { smell: true, look: -0.8, talk: tG, headTilt: -8 + Math.sin(f / 6) * 3 }), x: 1.5, z: 1.6, scale: AD },
          dimas("neutral", -1.9, 2.2),
        ] };
        if (f < 374) return { a: wide, b: push(wide), places: [
          galih("stern", 1.7, 1.7, { jump: punch(330) }),
          dimas("nervous", -1.8, 1.8), sari("stern"),
        ] };
        const ph = Math.floor(local / 7) % 2;
        return { a: med, b: push(med), places: [
          { id: "galih", key: `galih-dig${ph}-t${tG}`, draw: drawGalihDig("stern", ph, tG), x: 1.45, z: 1.55, scale: AD, bob: "step", jump: ph * 0.35 },
          { id: "dimas", key: `dimas-dig${1 - ph}`, draw: drawWargaDig(KID, "grin", 9, 1 - ph), x: -1.55, z: 1.7, scale: KD, bob: "step", jump: (1 - ph) * 0.35 },
          sari("smile", -3.2, -2.6),
        ] };
      }
      case 3: {
        const riderIdx = f < 589 ? 1 : f < 653 ? 2 : 3;
        return { a: wide, b: push(wide), places: [
          galih("grin", -1.95, 3.0, { jump: punch(565) + punch(622) }),
          dimas("laugh", 2.0, 3.1, false, { jump: punch(678) }),
          { id: "rider", key: `rider${riderIdx}`, draw: drawRider(WARGA[riderIdx], riderIdx === 3 ? "laugh" : "shock", 13 + riderIdx * 3, riderIdx === 3), x: 0, z: 1.0, scale: AD * 0.82, y: 0.32, bob: "none" },
        ] };
      }
      case 4: {
        const spill = clamp01((f - 881) / 45);
        const hx = lerp(1.15, 2.15, clamp01((f - 874) / 70));
        return { a: K([0.7, 2.3, 10.4], [0.6, 1.85, 0.6], 45), b: push(K([0.7, 2.3, 10.4], [0.6, 1.85, 0.6], 45)), places: [
          hendra(spill > 0.35 ? "shock" : "grin", spill, hx, 1.7, { jump: punch(930) * 0.7, rotZ: spill * 0.06 }),
          galih("nervous", -1.85, 1.9),
          dimas("neutral", -1.0, 2.4),
        ] };
      }
      case 5:
        return { a: K([-1.3, 2.1, 8.6], [-0.7, 1.75, 1.2], 45), b: push(K([-1.3, 2.1, 8.6], [-0.7, 1.75, 1.2], 45)), focus: [-1.1, 1.8, 1.2], places: [
          dimas("neutral", -1.25, 1.6, true, { jump: punch(1048) }),
          hendra("nervous", 0.55, 1.35, 1.7),
          galih("neutral", 2.5, 2.3),
        ] };
      case 6:
        return { a: med, b: push(med), places: [
          galih("shock", -1.95, 2.0, { bob: "none" }),
          dimas("shock", -1.05, 2.3, true, { bob: "none" }),
          hendra("shock", 0.7, 1.35, 1.9, { bob: "none" }),
          warga(4, "shock", 2.3, 2.2),
        ] };
      case 7:
        return { a: wide, b: push(wide), places: [
          galih("laugh", -1.9, 2.8, { jump: punch(1302) }),
          dimas("laugh", -1.15, 3.0, false, { jump: punch(1319) }),
          hendra("laugh", 0.3, 2.4, 2.7),
        ] };
      case 8:
        return { a: K([1.6, 2.2, 10.6], [1.1, 1.85, 0.9], 45), b: push(K([1.6, 2.2, 10.6], [1.1, 1.85, 0.9], 45)), places: [
          hendra(f < 1477 ? "nervous" : "grin", 0.25, 1.55, 2.0, { jump: punch(1507) * 0.6 }),
          galih("grin", -1.75, 2.0, { jump: punch(1546) * 0.6 }),
          dimas("grin", -2.45, 2.5),
        ] };
      case 9: {
        const ph = Math.floor(local / 7) % 2;
        return { a: wide, b: push(wide), places: [
          { id: "galih", key: `galih-urug${ph}-t${tG}`, draw: drawGalihDig("grin", ph, tG), x: 1.5, z: 2.0, scale: AD, bob: "step", jump: ph * 0.4 },
          { id: "warga0", key: `warga-urug${1 - ph}`, draw: drawWargaDig(WARGA[0], "grin", 13, 1 - ph), x: -1.7, z: 2.1, scale: AD * 0.94, bob: "step", jump: (1 - ph) * 0.4 },
          { id: "sari", key: `sari-urug${ph}`, draw: drawWargaDig(SARI, "smile", 11, ph, "bun"), x: 2.75, z: 2.4, scale: AD * 0.9, bob: "step", jump: ph * 0.3 },
          dimas("laugh", -2.5, 2.7, false, { jump: punch(1653) }),
          hendra("grin", 0.1, 3.0, 0.9),
        ] };
      }
      case 10:
        return { a: wide, b: push(wide), places: [
          galih("laugh", 2.15, 3.0, { jump: punch(1774) }),
          dimas("laugh", 2.95, 3.2, false, { jump: punch(1801) }),
          { id: "rider", key: "rider-lurus", draw: drawRider(WARGA[1], "laugh", 16), x: 0, z: 1.0, scale: AD * 0.82, y: 0.32, bob: "none" },
          sari("laugh", -2.45, -2.5),
        ] };
      default:
        return { a: K([0, 2.3, 11.0], [0, 1.85, 0.4], 46), b: push(K([0, 2.3, 11.0], [0, 1.85, 0.4], 46)), places: [
          galih("smile", 1.95, 2.0, { jump: punch(1918) * 0.7 }),
          dimas("grin", -1.95, 2.1, false, { jump: punch(1940) * 0.7 }),
        ] };
    }
  }

  // ---- proof: potong keras 1-3,6 detik, satu aksi dominan per shot ----
  private proofShot(f: number): { cam: Key; places: Place[]; focus: [number, number, number] } {
    const tG = talkAt(f, "galih"), tH = talkAt(f, "hendra"), tD = talkAt(f, "dimas");
    const ph = Math.floor(f / 4) % 4;              // pose kunci berganti tiap 4 frame
    const swing = Math.sin(f / 4.2);               // ayunan lengan/badan terus hidup
    const si = sentenceAt(f), starts = CHUNK_START[si];
    let ci = 0; for (let i = 0; i < starts.length; i++) if (f >= starts[i]) ci = i;
    const age = f - starts[ci];
    const punch = age < 15 ? Math.sin((age / 15) * Math.PI) : 0; // reaksi di kata itu
    const galih = (expr: Expr, x: number, z: number, scale = AD): Place => ({
      id: "galih", key: `proof-galih-${expr}-t${tG}-p${ph}`,
      draw: drawGalih(expr, { look: -0.5 + swing * 0.25, talk: tG, headTilt: swing * 5, tilt: swing * 2.5,
        armR: armTo(1, [478, 415 + swing * 55], [502, 600]),
        armL: armTo(-1, [124, 500 - swing * 48], [104, 675]) }),
      x, z, scale, bob: "step", jump: punch * 0.85,
    });
    const dimas = (expr: Expr, x: number, z: number, scale = KD, raise = false): Place => ({
      id: "dimas", key: `proof-dimas-${expr}-${raise}-t${tD}-p${ph}`,
      draw: drawDimas(expr, raise, undefined, tD, Math.sin(f / 3.6)), x, z, scale,
      bob: raise ? "step" : "clap", jump: punch * (raise ? 1 : 0.7),
    });
    const hendra = (expr: Expr, spill: number, x: number, z: number, scale = AD * 0.98): Place => ({
      id: "hendra", key: `proof-hendra-${expr}-${Math.round(spill * 6)}-t${tH}-p${ph}`,
      draw: drawHendraTea(expr, spill, -0.65, tH), x, z, scale,
      bob: "step", jump: punch * 0.55, rotZ: spill * 0.07 + swing * 0.012,
    });
    const sari = (expr: Expr): Place => ({
      id: "sari", key: `proof-sari-${expr}-p${ph}`,
      draw: drawPerson(SARI, expr, { seed: 11, head: "bun", look: 0.55, tilt: swing * 2,
        armR: armTo(1, [468, 480 + swing * 42], [500, 625]) }),
      x: -3.55, z: -2.9, scale: AD * 0.92, bob: "clap",
    });
    const warga = (i: number, expr: Expr, x: number, z: number): Place => ({
      id: `warga${i}`, key: `proof-warga${i}-${expr}-p${ph}`,
      draw: drawPerson(WARGA[i], expr, { seed: 13 + i * 3, look: -0.45, head: i % 2 ? null : "bun",
        tilt: -swing * 2, armR: armTo(1, [472, 455 - swing * 50], [500, 620]) }),
      x, z, scale: AD * 0.94, bob: "clap", jump: punch * 0.5,
    });
    const rider = (idx: number, photo = false): Place => ({
      id: "rider", key: `proof-rider${idx}-p${ph}`,
      draw: drawRider(WARGA[idx], photo ? "laugh" : "shock", 13 + idx * 3, photo),
      x: 0, z: 1.0, scale: AD * 0.86, y: 0.34 + Math.abs(Math.sin(f / 3.1)) * 0.045, bob: "none",
      rotZ: photo ? 0 : Math.cos(Math.min(1, Math.max(0, (f - (idx === 1 ? 525 : 589)) / 62)) * Math.PI) * (idx === 1 ? -0.1 : 0.1),
    });
    type PS = { a: number; b: number; cam: Key; pan: number; focus: [number, number, number]; places: Place[] };
    const spill = clamp01((f - 925) / 35);
    const hx = f < 820 ? lerp(3.3, 1.35, glide((f - 742) / 78)) : lerp(1.35, 2.15, clamp01((f - 874) / 56));
    const shots: PS[] = [
      // 1 WIDE 2,1 dtk: motor pertama menghindar kiri, tokoh ~18-22%
      { a: 525, b: 589, cam: K([0, 2.65, 16.6], [0, 1.5, 0], 47), pan: -0.25, focus: [0, 1.7, 1.2], places: [
        galih("shock", -2.25, 2.65), dimas("shock", 2.15, 2.75), sari("shock"), rider(1)] },
      // 2 MEDIUM 2,1 dtk: motor kedua kanan, reaksi Galih ~46%
      { a: 589, b: 653, cam: K([-1.75, 2.25, 10.4], [-1.15, 1.72, 1.7], 46), pan: 0.35, focus: [-1.7, 1.8, 2.6], places: [
        galih(f < 622 ? "shock" : "laugh", -1.95, 3.35, AD * 1.12), dimas("laugh", 0.95, 3.15, KD * 1.25), rider(2)] },
      // 3 CLOSE 3,0 dtk: Dimas tertawa ~57%, rider memotret di belakang
      { a: 653, b: 742, cam: K([0.25, 2.05, 8.6], [0.1, 1.68, 1.6], 45), pan: -0.2, focus: [0.85, 1.75, 3.4], places: [
        dimas("laugh", 0.85, 3.45, KD * 1.34), galih("laugh", -1.85, 3.1, AD * 0.98), rider(3, true)] },
      // 4 MEDIUM 2,7 dtk: Pak Hendra masuk membawa teh ~47%
      { a: 742, b: 823, cam: K([0.35, 2.25, 11.3], [0.2, 1.72, 1.7], 46), pan: 0.25, focus: [1.15, 1.8, 2.9], places: [
        hendra("grin", 0, Math.min(hx, 0.95), 3.0, AD * 1.04), galih("nervous", -1.45, 3.25, AD * 0.96), dimas("neutral", -0.45, 3.55, KD * 1.18)] },
      // 5 CLOSE 3,6 dtk: "tenang, ini proses" mundur, teh mulai tumpah ~55%
      { a: 823, b: 930, cam: K([1.65, 2.12, 8.9], [1.55, 1.74, 1.9], 45), pan: 0.3, focus: [1.75, 1.8, 3.1], places: [
        hendra(f < 913 ? "grin" : "shock", spill, hx, 3.15, AD * 1.1), galih("nervous", -1.55, 3.35, AD * 1.02)] },
      // 6 CLOSE 2,2 dtk: reaksi teh tumpah, Galih ~60%
      { a: 930, b: 997, cam: K([-0.85, 2.02, 9.5], [-0.95, 1.7, 2.0], 45), pan: -0.18, focus: [-1.5, 1.8, 3.45], places: [
        galih("shock", -1.55, 3.5, AD * 1.1), dimas("shock", -0.1, 3.75, KD * 1.3), hendra("shock", spill, 1.95, 2.8, AD * 0.96)] },
      // 7 MEDIUM 1,7 dtk: Dimas mengangkat tangan ~47%
      { a: 997, b: 1048, cam: K([-0.75, 2.15, 9.9], [-0.65, 1.72, 1.7], 46), pan: -0.15, focus: [-1.2, 1.8, 3.3], places: [
        dimas("neutral", -1.25, 3.35, KD * 1.62, true), hendra("nervous", spill, 1.55, 3.0, AD * 1.02), galih("neutral", 2.55, 3.3, AD)] },
      // 8 CLOSE 2,5 dtk: "Pak, ini jalan atau kebun?" Dimas ~58%
      { a: 1048, b: 1123, cam: K([-0.95, 1.98, 8.0], [-1.05, 1.7, 1.9], 45), pan: 0.12, focus: [-1.25, 1.78, 3.45], places: [
        dimas(f < 1088 ? "neutral" : "grin", -1.25, 3.5, KD * 1.42, true), hendra("nervous", spill, 1.65, 3.05, AD * 1.04)] },
      // 9 WIDE 0,9 dtk: semua diam, pose ditahan (hening disengaja)
      { a: 1123, b: 1151, cam: K([0, 2.65, 16.2], [0, 1.5, 0], 47), pan: 0, focus: [0, 1.7, 1.4], places: [
        { ...galih("shock", -2.05, 2.7), bob: "none", jump: 0 },
        { ...dimas("shock", -1.05, 2.95, KD * 1.12, true), bob: "none", jump: 0 },
        { ...hendra("shock", spill, 1.75, 2.75), bob: "none", jump: 0 },
        { ...warga(4, "shock", 2.75, 2.9), bob: "none", jump: 0 }, sari("shock")] },
    ];
    const shot = shots.find((x) => f >= x.a && f < x.b) ?? shots[shots.length - 1];
    const k = clamp01((f - shot.a) / Math.max(1, shot.b - shot.a));
    const pushK = k * 0.045; // push pelan saja; energi dari potong + aksi
    const pos: [number, number, number] = [
      lerp(shot.cam.pos[0], shot.cam.look[0], pushK) + shot.pan * k,
      lerp(shot.cam.pos[1], shot.cam.look[1], pushK),
      lerp(shot.cam.pos[2], shot.cam.look[2], pushK),
    ];
    return { cam: K(pos, shot.cam.look, shot.cam.fov), places: shot.places, focus: shot.focus };
  }


  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const si = sentenceAt(f);
    const local = sentenceLocal(f);
    const shot = this.shot(si, f, local);
    const proof = this.proof ? this.proofShot(f) : null;
    // cahaya: sore golden kalimat 10 (mengurug), pagi terang lainnya
    const goldK = si === 9 ? clamp01(local / 40) : si === 10 ? clamp01(1 - local / 40) : 0;
    const Ld = LIGHTS.day, Lg = LIGHTS.golden;
    TONE.uLitCol.value.set(...lerp3(Ld.lit, Lg.lit, goldK));
    TONE.uShadeCol.value.set(...lerp3(Ld.shade, Lg.shade, goldK));
    TONE.uShadeLift.value.set(...lerp3(Ld.lift, Lg.lift, goldK));
    TONE.uLambert.value = lerp(Ld.lambert, Lg.lambert, goldK);
    TONE.uSideK.value = lerp(Ld.sideK, Lg.sideK, goldK);
    TONE.uTerm.value = lerp(Ld.term, Lg.term, goldK);
    TONE.uSat.value = this.proof ? 1.16 : si === 0 ? 1.2 : lerp(LOOK.day.sat, LOOK.golden.sat, goldK); // palet siang terkunci di proof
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
    const { pos, look, fov } = proof ? proof.cam : camAt(f);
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
    const moveK = si < 9 ? 0 : si === 9 ? glide((f - 1653) / 70) : 1;
    // pinggir jalan seberang warung (bahu tanah), BUKAN tengah jalan lagi
    this.tree.position.set(lerp(0, -3.45, moveK), Math.sin(moveK * Math.PI) * 0.85, lerp(0.6, -3.35, moveK));
    this.tree.scale.setScalar((0.25 + 0.75 * plantK) * 0.86 * (si === 0 ? 1.12 : 1));
    if (si === 0) this.tree.position.x = -0.12;
    this.tree.rotation.z = Math.sin(f / (this.proof ? 15 : 26)) * (this.proof ? 0.03 : 0.012) + Math.sin(moveK * Math.PI) * 0.1;
    this.bunch.scale.setScalar(this.proof ? 0.88 : si >= 10 ? 1.45 : si === 0 ? 1.35 : 1);
    this.bunch.position.x = si === 0 ? -0.52 : 0.42;
    // jalan diperbaiki benar-benar: lubang+bibir+retak+bongkahan menyusut
    // lalu hilang, tambalan aspal sama menutup, garis tengah kembali,
    // kerucut diangkat. Setelah sore tidak ada lubang tersisa.
    this.dirtPile.visible = si === 9;
    const fillK = si < 9 ? 0 : si === 9 ? clamp01((f - 1606) / 95) : 1;
    this.holeGroup.visible = fillK < 0.98;
    const hs = Math.max(0.02, 1 - fillK * 0.92);
    this.holeGroup.scale.set(hs, 1, hs);
    this.holeGroup.position.set(1.15 * (1 - hs), -fillK * 0.05, 0.65 * (1 - hs));
    this.holePatch.visible = fillK > 0.03;
    this.holePatch.scale.set(1.3 * Math.max(0.05, fillK), 0.86 * Math.max(0.05, fillK), 1);
    this.holePatch2.visible = fillK > 0.25;
    const fill2 = clamp01((fillK - 0.25) / 0.75);
    this.holePatch2.scale.set(1.3 * Math.max(0.05, fill2), 0.86 * Math.max(0.05, fill2), 1);
    this.lineRestore.visible = fillK > 0.75;
    this.lineRestore.scale.x = clamp01((fillK - 0.75) / 0.25);
    this.coneGroup.visible = si < 9 || (si === 9 && f < 1680);
    if (si === 9) this.dirtPile.scale.setScalar(1 - clamp01(local / sentenceDur(9)) * 0.55);
    // gumpalan tanah beterbangan: menanam (s3) + mengurug (s10)
    const digActive = (si === 2 && f >= 374) || si === 9;
    this.clods.forEach((c, i) => {
      c.visible = digActive;
      if (!digActive) return;
      const t = ((f * 0.045 + i * 0.37) % 1);
      const srcX = i % 2 ? -1.55 : 1.45, srcZ = i % 2 ? 1.8 : 1.65;
      c.position.set(srcX + Math.sin(i * 2.7) * 0.9 * t, 0.25 + Math.sin(t * Math.PI) * (0.85 + (i % 3) * 0.22), srcZ - t * 0.85);
      c.rotation.set(f * 0.11 + i, i * 1.7, 0);
    });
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
        const z = 1.0 + (stop ? 0.35 : Math.sin(Math.min(1, Math.max(0, t)) * Math.PI) * swerve * 1.35);
        m.position.set(x, Math.abs(Math.sin(f / 3.4)) * 0.03, z);
        m.rotation.set(0, 0, stop ? 0 : Math.cos(Math.min(1, Math.max(0, t)) * Math.PI) * swerve * 0.24);
        m.visible = true;
        riderPos = [x - 0.25, z];
      }
    }
    if (si === 10) {
      const t = clamp01(local / (sentenceDur(10) * 0.92));
      const m = this.motors[1];
      const x = lerp(-8.5, 8.5, t);
      m.position.set(x, Math.abs(Math.sin(f / 3.4)) * 0.03, 1.0);
      m.rotation.set(0, 0, 0);
      m.visible = true;
      riderPos = [x - 0.25, 1.0];
    }
    // mobil: masuk s8, roda nyangkut lubang sebelah (x=3.4)
    this.car.visible = si === 7 || si === 8;
    if (this.car.visible) {
      const t = si === 7 ? clamp01((f - 1215) / 105) : 1;
      const x = lerp(9.5, 2.35, glide(t));
      const stuck = clamp01((t - 0.82) / 0.18);
      const shake = stuck > 0 && si === 7 ? Math.sin(f * 1.4) * 0.035 * (1 - stuck * 0.6) : 0;
      this.car.position.set(x, -0.24 * stuck + Math.abs(shake), 0.7);
      this.car.rotation.set(shake, Math.PI, 0.075 * stuck + shake);
    }
    // tea puddle
    const spillK = si === 4 ? clamp01((f - 930) / 50) : 0;
    this.puddle.visible = spillK > 0;
    if (this.puddle.visible) {
      this.puddle.position.set(2.15, 0.04, 2.0);
      this.puddle.scale.setScalar(0.4 + spillK * 0.9);
    }
    // actors + blobs — anti-pop: tokoh meluncur dari posisi beat sebelumnya
    // (masuk dari tepi / keluar ke tepi) selama 26 frame awal kalimat
    const prevPlaces = !this.proof && si > 0 && local < 26 ? this.shot(si - 1, SENT_START[si] - 1, 999).places : [];
    const transK = !this.proof && si > 0 && local < 26 ? glide(local / 26) : 1;
    const merged: Place[] = [...(proof ? proof.places : shot.places)];
    for (const pp of prevPlaces) {
      if (pp.id && pp.id !== "rider" && !merged.some((m) => m.id === pp.id) && transK < 1)
        merged.push({ ...pp, x: lerp(pp.x, pp.x + (pp.x < 0 ? -4.5 : 4.5), transK) });
    }
    for (const a of this.actors) a.mesh.visible = false;
    for (const bl of this.blobs) bl.visible = false;
    merged.slice(0, this.actors.length).forEach((pl, i) => {
      const a = this.actors[i];
      const isRider = pl.key.startsWith("rider");
      a.r = this.pool.req(pl.key, 1080, 1800, 1.8, pl.draw);
      a.mesh.visible = true;
      const bob = pl.bob === "clap" ? Math.abs(Math.sin(f / 3.2 + i * 1.7)) * 0.09
        : pl.bob === "step" ? Math.abs(Math.sin(f / 4.6 + i * 2.3)) * 0.055
        : pl.bob === "none" ? 0
        : Math.sin(f / 11 + i * 2.1) * 0.028;
      let px = isRider && riderPos ? riderPos[0] : pl.x;
      let pz = isRider && riderPos ? riderPos[1] : pl.z;
      if (!isRider && transK < 1 && pl.id) {
        const prev = prevPlaces.find((pp) => pp.id === pl.id);
        if (prev) { px = lerp(prev.x, pl.x, transK); pz = lerp(prev.z, pl.z, transK); }
        else px = lerp(pl.x + (pl.x < 0 ? -4.5 : 4.5), pl.x, transK); // masuk berjalan dari tepi
      }
      const jumpY = (pl.jump ?? 0) * 0.34;
      a.mesh.position.set(px, (pl.y ?? 0) + bob + jumpY, pz);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - px, cam.position.z - pz),
        (pl.rotZ ?? 0) + Math.sin(f / 13 + i * 1.9) * 0.012 + (pl.jump ?? 0) * 0.05);
      a.mesh.scale.setScalar((pl.scale ?? 1) * (1 + (pl.jump ?? 0) * 0.05));
      a.mesh.castShadow = this.proof; // bayangan kontak nyata dari kartu
      const bl = this.blobs[i];
      bl.visible = true;
      bl.position.set(px, 0.04, pz + 0.06);
      bl.scale.setScalar((pl.scale ?? 1) * (this.proof ? 1.34 : 1) * (1 - (pl.jump ?? 0) * 0.35));
    });
    this.pool.flush();
    for (const a of this.actors) if (a.mesh.visible) a.bind();
    const fc = proof ? proof.focus : shot.focus ?? look;
    return V(fc[0], fc[1], fc[2]);
  }
}
