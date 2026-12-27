// Proof adegan jembatan versi Galih (bos 2026-12-27 "adegan, animasi,
// pencahayaan dan semuanya harus mirip, karakter yang gergaji pakai
// galih"): grammar referensi bos diterapkan ke tokoh kita sendiri —
// kamera terbang masuk di atas sungai lalu orbit, set 4 lapis (foreground
// rumput/batu blur, sungai berkilau, jembatan+papan nama+warga, rumah/
// palma/bukit/langit biru), siang terang matahari hangat, Galih yang
// menggergaji tiang jembatan, serpihan busa beterbangan, reaksi warga,
// caption kecil 1 kata. Tangan hemat: hanya tangan gergaji Galih yang
// bergerak karena aksinya; warga angkat tangan sebentar saat kaget lalu
// turun. Tanpa lipsync (tidak ada dialog/VO di proof ini).
import * as THREE from "three";
import { lam, Kit, V } from "../bridge/build";
import { Actor, Pool } from "../bridge/cast";
import { LIGHTS } from "../bridge/lights";
import { TONE, CHAR, untone } from "../bridge/shade";
import { NOINK } from "../bridge/ink";
import { ctex, phTex, rep } from "../bridge/paint";
import { Pen, Expr, Outfit, INK } from "../bridge/toon";
import { drawGalih, drawPerson, armTo, WARGA } from "../satir/castSatir";
import { signDraw, textPlane, glide } from "../satir/hookV2";
import { jembatanWhipAt } from "./storyJembatan";

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerp3 = (a: number[], b: number[], k: number): [number, number, number] =>
  [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

const IBU: Outfit = { jacket: "#8a5aa8", pants: "#3e3448", boots: INK, hat: null, dress: "#a34d8a", skin: "#e0aa76", build: "prop" };
const HENDRA: Outfit = { jacket: "#5a6e46", pants: "#3a4034", boots: INK, hat: null, hair: "#3a3630", skin: "#b97f52", build: "prop", moustache: "#4a4238" };

/** gergaji di tangan kanan kartu Galih: bilah bergerigi menjulur ke kiri
 *  (ke arah tiang), gagang kayu di tangan; phase = ayunan maju-mundur. */
const sawInHand = (p: Pen, phase: number, foam: boolean) => {
  const g = p.g; g.save();
  const dx = phase * 34;
  g.translate(438 + dx, 694); g.rotate(-0.06 + phase * 0.05);
  const q = new Pen(g);
  // bilah baja bergerigi ke kiri
  const blade: [number, number][] = [[-6, -34], [-348, -18]];
  for (let i = 0; i <= 16; i++) {
    const x = -348 + i * 21.4;
    blade.push([x, 16 + (i % 2 ? 13 : 0)]);
  }
  blade.push([-6, 26]);
  q.poly(blade, "#c8d2dc", 5);
  q.stroke([[-330, -8], [-40, -20]], 4, "rgba(36,23,38,0.35)");
  // gagang kayu tertutup di tangan
  q.poly([[-14, -46], [58, -40], [66, 34], [-8, 44], [-26, 4]], "#a85b3a", 6);
  q.poly([[8, -26], [44, -22], [48, 18], [10, 24], [0, 0]], "#7a3f26", 4);
  g.restore();
  p.dot(438 + dx, 694, 17, INK); p.dot(438 + dx, 694, 13, "#c99067");
  if (foam) {
    // serpihan busa putih beterbangan di ujung bilah (titik kontak tiang)
    const bits: [number, number, number][] = [
      [86, 636, 13], [64, 676, 10], [104, 706, 9], [52, 724, 12],
      [128, 654, 8], [92, 748, 9], [142, 716, 7], [70, 606, 8],
    ];
    bits.forEach(([x, y, r], i) => {
      const wob = Math.sin(phase * 6 + i * 1.7) * 9;
      p.ell(x + wob, y + Math.cos(phase * 5 + i) * 7, r, r * 0.78, "#ffffff", 3.5);
    });
  }
};
/** potongan busa di tangan kiri Galih (beat bukti): gumpalan putih ringan. */
const foamChunk = (p: Pen) => {
  const g = p.g; g.save(); g.translate(168, 560); g.rotate(-0.16);
  const q = new Pen(g);
  q.poly([[-88, 40], [-96, -28], [-52, -74], [18, -88], [84, -52], [96, 22], [52, 66], [-30, 74]],
    "#ffffff", 6);
  for (const [x, y, r] of [[-44, -30, 15], [22, -44, 12], [48, 8, 14], [-16, 22, 11], [-62, 28, 9]] as const)
    q.ell(x, y, r, r * 0.72, "#dfe9f2", 3);
  g.restore();
  p.dot(168, 612, 17, INK); p.dot(168, 612, 13, "#c99067");
};

type Place = { id: string; key: string; draw: (p: Pen) => void; x: number; y?: number; z: number; scale: number; rotZ?: number };
type CamKey = { from: number[]; to: number[]; lookFrom: number[]; lookTo: number[]; fovFrom: number; fovTo: number };
type Shot = { cam: CamKey; u: number; places: Place[]; focus: [number, number, number] };

const tint = (key: string, tex: "clay_plaster" | "wood_planks" | "park_dirt" | "leafy_grass",
  c: [number, number, number], rx = 3, ry = 1.6) =>
  lam(key, () => ({ map: rep(phTex(tex), rx, ry), color: new THREE.Color(c[0], c[1], c[2]) }));
const solid = (key: string, color: string) => lam(key, () => ({ color }));

export class JembatanWorld {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private blobs: THREE.Mesh[] = [];
  private sun: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;
  private waterTex!: THREE.Texture;
  private foamBits: THREE.Mesh[] = [];
  private chunk!: THREE.Group;
  private ducks: THREE.Group[] = [];
  private bunting: THREE.Mesh[] = [];

  constructor(kit: Kit) {
    void kit;
    const R = this.root;
    // langit biru siang terang seperti referensi
    const skyMat = new THREE.ShaderMaterial({
      uniforms: { top: { value: untone("#3a7bd5") }, mid: { value: untone("#7fb2e8") }, hor: { value: untone("#dceef8") } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 top, mid, hor; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(hor, mid, smoothstep(-0.02, 0.2, el));
          c = mix(c, top, smoothstep(0.18, 0.62, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), skyMat);
    sky.renderOrder = -1; sky.frustumCulled = false; sky.layers.set(NOINK);
    R.add(sky);
    const L = LIGHTS.day;
    this.hemi = new THREE.HemisphereLight("#bcd8f4", "#5a6a4a", L.hemiI * 0.95);
    this.sun = new THREE.DirectionalLight("#ffe3b0", L.sunI * 1.05);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = -19; sc.right = 19; sc.top = 19; sc.bottom = -19; sc.near = 1; sc.far = 95;
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias;
    R.add(this.hemi, this.sun, this.sun.target);

    const blobTex = ctex("blobJembatan", 128, 128, (g) => {
      const gr = g.createRadialGradient(64, 64, 8, 64, 64, 62);
      gr.addColorStop(0, "rgba(18,30,20,0.6)"); gr.addColorStop(1, "rgba(18,30,20,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    });
    for (let i = 0; i < 10; i++) {
      this.actors.push(new Actor(R));
      const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5),
        new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
      blob.rotation.x = -Math.PI / 2; blob.layers.set(NOINK); blob.renderOrder = 0.5;
      blob.visible = false; this.blobs.push(blob); R.add(blob);
    }
    this.buildSet();
  }

  private box(parent: THREE.Object3D, w: number, h: number, d: number,
    mat: THREE.Material, x: number, y: number, z: number, ry = 0, rz = 0) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.rotation.y = ry; m.rotation.z = rz;
    m.castShadow = true; m.receiveShadow = true;
    parent.add(m); return m;
  }
  private cyl(parent: THREE.Object3D, rT: number, rB: number, h: number,
    mat: THREE.Material, x: number, y: number, z: number, rz = 0, rx = 0) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rT, rB, h, 14), mat);
    m.position.set(x, y, z); m.rotation.set(rx, 0, rz);
    m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  }
  private ball(parent: THREE.Object3D, r: number, mat: THREE.Material,
    x: number, y: number, z: number, sy = 1) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat);
    m.position.set(x, y, z); m.scale.y = sy;
    m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  }

  private buildSet() {
    const g = this.root;
    const grass = tint("jbGrass", "leafy_grass", [0.46, 0.72, 0.42], 14, 8);
    const grassDark = tint("jbGrassDark", "leafy_grass", [0.34, 0.58, 0.36], 10, 6);
    const dirt = tint("jbDirt", "park_dirt", [0.66, 0.55, 0.4], 8, 5);
    const concrete = tint("jbConcrete", "clay_plaster", [0.82, 0.84, 0.86], 2, 2);
    const concreteDark = tint("jbConcreteDark", "clay_plaster", [0.58, 0.62, 0.68], 2, 2);
    const wood = tint("jbWood", "wood_planks", [0.62, 0.44, 0.3], 1.6, 1);
    const woodDark = tint("jbWoodDark", "wood_planks", [0.42, 0.3, 0.21], 1.6, 1);
    const red = solid("jbRed", "#c0353a");
    const white = solid("jbWhite", "#fff6df");
    const iron = solid("jbIron", "#3a4452");

    // ---- lapis jauh: bukit hijau + rumah di bukit + awan ----
    for (const [hx, hz, hr, hh] of [[-17, -30, 17, 7], [13, -34, 20, 9], [0, -42, 26, 11]] as const) {
      const hill = this.ball(g, hr, grassDark, hx, -hr + hh, hz, 0.55);
      hill.castShadow = false;
    }
    const house = (x: number, y: number, z: number, s: number, wall: [number, number, number], ry: number) => {
      const h = new THREE.Group(); h.position.set(x, y, z); h.scale.setScalar(s); h.rotation.y = ry; g.add(h);
      this.box(h, 3.4, 2.3, 2.6, tint(`jbHouse${x}`, "clay_plaster", wall, 1.4, 1.2), 0, 1.15, 0);
      const roof = this.cyl(h, 0.02, 2.85, 1.5, solid(`jbRoof${x}`, "#a84a3a"), 0, 3.0, 0);
      roof.scale.z = 0.78; roof.rotation.y = Math.PI / 4;
      this.box(h, 0.72, 1.25, 0.1, woodDark, 0, 0.62, 1.34);
      for (const wx of [-1.05, 1.05]) {
        const win = this.box(h, 0.66, 0.72, 0.08,
          new THREE.MeshBasicMaterial({ color: new THREE.Color(1.25, 1.08, 0.72) }), wx, 1.45, 1.34);
        win.layers.set(NOINK);
      }
      return h;
    };
    house(-8.6, 1.6, -17, 1.15, [0.96, 0.88, 0.74], 0.3);
    house(9.4, 2.2, -19, 1.3, [0.9, 0.8, 0.68], -0.25);
    house(-3.4, 3.4, -26, 1.5, [0.94, 0.86, 0.72], 0.12);
    house(5.8, 0.4, -13.5, 0.95, [0.88, 0.78, 0.64], -0.4);
    for (const [cx, cy, cz, cs] of [[-11, 13.5, -34, 1.6], [7, 15, -38, 2.0], [16, 12, -30, 1.3]] as const) {
      const cloud = new THREE.Group(); cloud.position.set(cx, cy, cz); cloud.scale.setScalar(cs); g.add(cloud);
      const cm = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.12, 1.12, 1.14) });
      for (const [ox, oy, r] of [[0, 0, 1.5], [-1.5, -0.25, 1.05], [1.5, -0.3, 1.1], [0.5, 0.55, 1.0]] as const) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), cm);
        b.position.set(ox, oy, 0); b.scale.y = 0.55; b.layers.set(NOINK); cloud.add(b);
      }
    }
    // palma miring tepi sungai
    const palm = (x: number, z: number, s: number, lean: number) => {
      const p = new THREE.Group(); p.position.set(x, 0, z); p.scale.setScalar(s); p.rotation.z = lean; g.add(p);
      for (let i = 0; i < 5; i++)
        this.cyl(p, 0.13 - i * 0.012, 0.16 - i * 0.012, 1.15, woodDark, Math.sin(i * 0.32) * 0.34, 0.55 + i * 1.05, 0, -0.14);
      const topX = Math.sin(4 * 0.32) * 0.34 + 0.55, topY = 5.6;
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const leaf = this.box(p, 2.5, 0.09, 0.5, solid("jbPalmLeaf", "#4d8a44"),
          topX + Math.cos(a) * 1.05, topY - Math.abs(Math.sin(a)) * 0.35, Math.sin(a) * 1.05, -a, Math.cos(a) * 0.42);
        leaf.castShadow = true;
      }
      this.ball(p, 0.24, solid("jbCoconut", "#6a4a2e"), topX - 0.2, topY - 0.35, 0.15);
      this.ball(p, 0.21, solid("jbCoconut2", "#7a5636"), topX + 0.22, topY - 0.42, -0.1);
    };
    palm(-7.4, -6.4, 1.25, 0.1); palm(8.2, -7.6, 1.45, -0.12); palm(-11.5, -11, 1.7, 0.06);
    // pohon rindang
    for (const [tx, tz, ts] of [[-6.4, -11.5, 1.05], [7.2, -13, 1.2], [13, -10, 1.0]] as const) {
      this.cyl(g, 0.2 * ts, 0.32 * ts, 3.0 * ts, woodDark, tx, 1.5 * ts, tz);
      this.ball(g, 1.6 * ts, solid("jbTree", "#4d7d42"), tx, 4.1 * ts, tz, 0.92);
      this.ball(g, 1.1 * ts, solid("jbTree2", "#5d8f4c"), tx + 0.95 * ts, 4.9 * ts, tz, 0.92);
      this.ball(g, 0.95 * ts, solid("jbTree3", "#43703a"), tx - 1.0 * ts, 4.7 * ts, tz, 0.92);
    }

    // ---- tanah tepi sungai (bank kiri-kanan) + jalan tanah ----
    const bankL = new THREE.Mesh(new THREE.PlaneGeometry(18, 34), grass);
    bankL.rotation.x = -Math.PI / 2; bankL.position.set(-14, 0.02, -2); bankL.receiveShadow = true; g.add(bankL);
    const bankR = new THREE.Mesh(new THREE.PlaneGeometry(18, 34), grass);
    bankR.rotation.x = -Math.PI / 2; bankR.position.set(13, 0.02, -2); bankR.receiveShadow = true; g.add(bankR);
    const farBank = new THREE.Mesh(new THREE.PlaneGeometry(60, 22), grassDark);
    farBank.rotation.x = -Math.PI / 2; farBank.position.set(0, 0.0, -19); farBank.receiveShadow = true; g.add(farBank);
    // jalan tanah menuju jembatan (diagonal foreground)
    const path = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 26), dirt);
    path.rotation.x = -Math.PI / 2; path.rotation.z = 0.24;
    path.position.set(6.8, 0.06, 5.0); path.receiveShadow = true; g.add(path);

    // ---- sungai berkilau mengalir di bawah jembatan (foreground) ----
    this.waterTex = ctex("jbWater", 512, 512, (cv) => {
      cv.fillStyle = "#3f7fb8"; cv.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 260; i++) {
        const x = (i * 173) % 512, y = (i * 291) % 512, len = 18 + (i % 5) * 13;
        cv.strokeStyle = i % 3 ? "rgba(220,242,255,0.75)" : "rgba(255,255,255,0.95)";
        cv.lineWidth = 3 + (i % 3);
        cv.beginPath(); cv.moveTo(x, y);
        cv.quadraticCurveTo(x + len / 2, y - 5, x + len, y); cv.stroke();
      }
      for (let i = 0; i < 90; i++) {
        cv.fillStyle = "rgba(255,255,255,0.9)";
        cv.beginPath(); cv.arc((i * 211) % 512, (i * 157) % 512, 2.6, 0, 7); cv.fill();
      }
    });
    this.waterTex.wrapS = this.waterTex.wrapT = THREE.RepeatWrapping;
    this.waterTex.repeat.set(2.2, 5);
    const river = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 46),
      new THREE.MeshLambertMaterial({ map: this.waterTex, color: new THREE.Color(1.05, 1.08, 1.1) }));
    river.rotation.x = -Math.PI / 2; river.position.set(-0.4, -0.55, 3);
    river.receiveShadow = true; g.add(river);
    // tepi sungai berbatu
    for (let i = 0; i < 22; i++) {
      const side = i % 2 ? 1 : -1;
      const rock = this.ball(g, 0.32 + (i % 4) * 0.13, concreteDark,
        -0.4 + side * (4.15 + (i % 3) * 0.22), -0.28, 9.5 - i * 1.05, 0.62);
      rock.rotation.y = i * 0.7;
    }
    // bebek putih di sungai (hidup, seperti referensi)
    for (const [dx, dz] of [[-1.7, 4.6], [0.9, 6.4]] as const) {
      const duck = new THREE.Group(); duck.position.set(dx, -0.42, dz); g.add(duck);
      this.ball(duck, 0.34, white, 0, 0.16, 0, 0.78);
      this.ball(duck, 0.2, white, 0.3, 0.44, 0);
      this.box(duck, 0.3, 0.09, 0.2, solid("jbBeak", "#e8a13a"), 0.52, 0.42, 0);
      this.ball(duck, 0.055, solid("jbEye", "#241726"), 0.4, 0.52, 0.14);
      this.ducks.push(duck);
    }

    // ---- JEMBATAN: dek beton, pagar merah-putih, tiang tengah ----
    const bridge = new THREE.Group(); bridge.position.set(0, 0, -1.6); bridge.rotation.y = 0.1; g.add(bridge);
    this.box(bridge, 19, 0.55, 3.6, concrete, 0, 2.35, 0);                    // dek
    this.box(bridge, 19, 0.34, 3.9, concreteDark, 0, 2.02, 0);                // balok bawah
    this.box(bridge, 18.6, 0.1, 3.0, tint("jbDeckTop", "park_dirt", [0.55, 0.58, 0.62], 10, 2), 0, 2.68, 0);
    for (const px of [-5.6, 0.2, 5.8]) {                                       // tiang-tiang
      this.box(bridge, 1.5, 2.6, 2.7, concrete, px, 0.75, 0);
      this.box(bridge, 1.9, 0.5, 3.1, concreteDark, px, 1.95, 0);
      this.box(bridge, 1.9, 0.45, 3.1, concreteDark, px, -0.35, 0);
    }
    // pagar: tiang merah + rel putih (sisi kamera dan sisi jauh)
    for (const pz of [1.72, -1.72]) {
      for (let i = 0; i <= 14; i++)
        this.box(bridge, 0.17, 1.15, 0.17, red, -8.9 + i * 1.27, 3.28, pz);
      this.box(bridge, 18.4, 0.17, 0.2, white, 0, 3.92, pz);
      this.box(bridge, 18.4, 0.13, 0.16, white, 0, 3.32, pz);
    }
    // spanduk di pagar: klaim yang dibuktikan Galih
    const banner = textPlane("jbBanner", 5.6, 1.05,
      signDraw(["BETON ASLI, DIJAMIN!"], "#fff6df", "#b02a30", 92));
    banner.position.set(-3.4, 3.35, 1.86); bridge.add(banner);
    // pita peresmian merah melintang dek + gunting pita di tiang
    this.box(bridge, 0.34, 0.16, 3.7, red, 3.1, 3.55, 0);
    // kerucut + ember semen di dek (properti hidup)
    this.cyl(bridge, 0.09, 0.42, 1.05, solid("jbCone", "#e06a24"), -6.8, 3.25, 1.1);
    this.cyl(bridge, 0.34, 0.27, 0.55, iron, 4.6, 3.0, 1.15);
    this.ball(bridge, 0.3, concreteDark, 4.6, 3.3, 1.15, 0.5);

    // ---- papan nama gerbang jembatan (hijau, seperti referensi) ----
    const gate = new THREE.Group(); gate.position.set(-4.25, 0, 1.9); gate.rotation.y = 0.32; g.add(gate);
    for (const sx of [-2.9, 2.9]) {
      this.box(gate, 0.42, 6.4, 0.42, woodDark, sx, 3.2, 0);
      this.box(gate, 0.72, 0.5, 0.72, concrete, sx, 0.25, 0);
    }
    this.box(gate, 6.9, 0.34, 0.5, woodDark, 0, 6.55, 0);
    const sign = textPlane("jbSign", 6.3, 1.95,
      signDraw(["JEMBATAN KEMANG", "IURAN WARGA 3 TAHUN"], "#1e7a4a", "#f2d492", 104));
    sign.position.set(0, 5.45, 0.3); gate.add(sign);
    this.box(gate, 6.6, 2.2, 0.22, woodDark, 0, 5.45, 0.05);

    // ---- tenda peresmian merah-putih di belakang ----
    const tent = (x: number, z: number, s: number, ry: number) => {
      const t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(s); t.rotation.y = ry; g.add(t);
      for (const [px, pz] of [[-2.2, 1.4], [2.2, 1.4], [-2.2, -1.4], [2.2, -1.4]] as const)
        this.cyl(t, 0.07, 0.07, 3.1, iron, px, 1.55, pz);
      for (let i = 0; i < 6; i++)
        this.box(t, 0.92, 0.14, 3.6, i % 2 ? white : red, -2.3 + i * 0.92, 3.55 - Math.abs(i - 2.5) * 0.16, 0, 0, (i - 2.5) * 0.1);
      this.box(t, 5.4, 0.62, 0.1, red, 0, 2.95, 1.62);
      for (let i = 0; i < 7; i++)
        this.box(t, 0.5, 0.34, 0.06, i % 2 ? red : white, -2.4 + i * 0.8, 2.52, 1.64);
      const tb = textPlane(`jbTent${x}`, 4.4, 0.58, signDraw(["PERESMIAN HARI INI"], "#c0353a", "#ffffff", 76));
      tb.position.set(0, 2.95, 1.7); t.add(tb);
    };
    tent(-8.8, -4.6, 1.15, 0.42); tent(8.6, -5.4, 1.3, -0.36); tent(0.5, -9.8, 1.5, 0.08);

    // bendera umbul-umbul merah-putih berjajar (berkibar di update)
    for (const [fx, fz] of [[-7.6, 2.6], [-2.2, 3.4], [6.9, 2.2], [10.4, -1.8]] as const) {
      this.cyl(g, 0.05, 0.07, 5.4, woodDark, fx, 2.7, fz);
      for (let i = 0; i < 5; i++) {
        const flag = this.box(g, 0.34, 0.62 - i * 0.07, 0.05, i % 2 ? white : red,
          fx + 0.2, 5.05 - i * 0.68, fz);
        flag.name = `bunting${i}`;
        this.bunting.push(flag);
      }
    }
    // panggung kecil + meja peresmian kanan
    this.box(g, 4.4, 0.5, 3.0, wood, 7.4, 0.25, 1.6, -0.3);
    this.box(g, 2.6, 0.16, 1.1, woodDark, 7.4, 1.25, 1.6, -0.3);
    this.box(g, 2.6, 0.72, 0.12, red, 7.15, 0.86, 2.08, -0.3);

    // ---- platform kayu Galih di samping tiang tengah (tempat menggergaji) ----
    const plat = new THREE.Group(); plat.position.set(1.85, 0, 1.05); plat.rotation.y = 0.22; g.add(plat);
    for (let i = 0; i < 5; i++)
      this.box(plat, 2.9, 0.16, 0.52, wood, 0, 0.62, -1.05 + i * 0.54);
    for (const [px, pz] of [[-1.25, -1.1], [1.25, -1.1], [-1.25, 1.1], [1.25, 1.1]] as const)
      this.cyl(plat, 0.11, 0.13, 1.5, woodDark, px, 0.0, pz);
    // tumpukan busa putih yang sudah terpotong di platform (bukti)
    this.box(plat, 0.62, 0.38, 0.52, white, -1.05, 0.89, 0.75, 0.4, 0.12);
    this.box(plat, 0.48, 0.34, 0.44, white, -0.58, 0.87, 0.95, -0.3, -0.1);
    this.box(plat, 0.4, 0.3, 0.36, solid("jbFoamShade2", "#e6eef6"), -0.9, 1.2, 0.82, 0.7, 0.2);

    // potongan busa besar yang jatuh ke sungai (beat 4, dianimasikan)
    this.chunk = new THREE.Group(); g.add(this.chunk);
    this.ball(this.chunk, 0.55, white, 0, 0, 0, 0.8);
    this.ball(this.chunk, 0.4, white, 0.42, 0.18, 0.15, 0.8);
    this.ball(this.chunk, 0.34, solid("jbFoamShade", "#e6eef6"), -0.4, 0.12, -0.1, 0.8);
    this.chunk.visible = false;

    // serpihan busa 3D beterbangan di titik gergaji
    for (let i = 0; i < 26; i++) {
      const bit = new THREE.Mesh(new THREE.SphereGeometry(0.05 + (i % 4) * 0.025, 8, 6),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(1.15, 1.15, 1.16) }));
      bit.layers.set(NOINK); bit.visible = false;
      this.foamBits.push(bit); g.add(bit);
    }

    // ---- foreground blur: rumput tinggi, batu, daun tepi frame ----
    for (let i = 0; i < 16; i++) {
      const side = i % 2 ? 1 : -1;
      const blade = this.cyl(g, 0.015, 0.07, 1.5 + (i % 4) * 0.4,
        solid(i % 3 ? "jbReed" : "jbReed2", i % 3 ? "#5d9a4c" : "#74b45c"),
        side * (3.1 + (i % 5) * 0.55), 0.55, 6.6 + (i % 4) * 0.9, side * (0.14 + (i % 3) * 0.09));
      blade.castShadow = false;
    }
    this.ball(g, 0.85, concreteDark, -3.9, -0.25, 7.4, 0.66);
    this.ball(g, 0.65, concrete, 4.3, -0.3, 8.1, 0.62);
    const bushFg = this.ball(g, 1.15, solid("jbBushFg", "#4d8a44"), -4.6, 0.35, 5.6, 0.82);
    bushFg.castShadow = false;
    const bushFg2 = this.ball(g, 0.95, solid("jbBushFg2", "#5d9a4c"), 5.0, 0.3, 6.3, 0.82);
    bushFg2.castShadow = false;
  }

  private shot(f: number): Shot {
    const sawPhase = Math.sin(f * 0.55);                       // ayunan gergaji
    const sawQ = Math.round(sawPhase * 4) / 4;                 // kuantisasi tekstur kartu
    const galihSaw = (expr: Expr, x: number, y: number, z: number, scale: number): Place => ({
      id: "galih", key: `jb-galih-saw-${expr}-${sawQ}`,
      draw: (p: Pen) => {
        drawGalih(expr, { look: -0.85, talk: 0, build: "prop", tilt: 3 + sawQ * 2.2,
          headTilt: 4, armR: armTo(1, [438 + sawQ * 34, 694], [486, 812], true, "#c99067") })(p);
        sawInHand(p, sawQ, true);
      },
      x, y, z, scale,
    });
    const galihHold = (expr: Expr, x: number, y: number, z: number, scale: number): Place => ({
      id: "galih", key: `jb-galih-hold-${expr}`,
      draw: (p: Pen) => {
        drawGalih(expr, { look: 0.3, talk: 0, build: "prop", tilt: -1.5,
          armL: armTo(-1, [168, 612], [128, 760], true, "#c99067"),
          armR: armTo(1, [438, 740], [492, 846], true, "#c99067") })(p);
        sawInHand(p, 0.15, false);
        foamChunk(p);
      },
      x, y, z, scale,
    });
    const warga = (i: number, expr: Expr, x: number, y: number, z: number, scale: number,
      raise = false): Place => ({
      id: `warga${i}`, key: `jb-warga${i}-${expr}-${raise ? "raise" : "rest"}`,
      draw: drawPerson({ ...WARGA[i % WARGA.length], build: "prop" }, expr,
        { seed: 13 + i * 3, look: 0.55, head: i % 2 ? null : "bun",
          armR: raise ? armTo(1, [468, 452], [456, 602]) : undefined }),
      x, y, z, scale,
    });
    const ibu = (expr: Expr, x: number, y: number, z: number, scale: number, raise = false): Place => ({
      id: "ibu", key: `jb-ibu-${expr}-${raise ? "raise" : "rest"}`,
      draw: drawPerson(IBU, expr, { seed: 17, head: "hijab", look: 0.6, tilt: raise ? 1.5 : 0,
        armR: raise ? armTo(1, [472, 452], [455, 600]) : undefined }),
      x, y, z, scale,
    });
    const hendra = (expr: Expr, x: number, y: number, z: number, scale: number): Place => ({
      id: "hendra", key: `jb-hendra-${expr}`,
      draw: drawPerson(HENDRA, expr, { seed: 29, head: "peci", look: 0.55 }),
      x, y, z, scale,
    });
    const C = (from: number[], to: number[], lookFrom: number[], lookTo: number[],
      fovFrom = 48, fovTo = 45): CamKey => ({ from, to, lookFrom, lookTo, fovFrom, fovTo });
    // posisi Galih di platform samping tiang tengah (x~2.55, dek platform y0.7)
    const GX = 2.05, GY = 0.7, GZ = 1.05;

    // s1 terbang masuk di atas sungai menuju jembatan (hook lebar)
    if (f < 90) return { cam: C([-3.4, 6.9, 18.6], [-1.7, 4.4, 13.4], [0.7, 2.0, -0.9], [1.25, 1.95, -0.35], 52, 47),
      u: f / 90, focus: [1.4, 2.1, 0.2], places: [
        galihSaw("stern", GX, GY, GZ, 1.62),
        hendra("neutral", -3.1, 2.73, -1.3, 1.5),
        ibu("neutral", -4.3, 2.73, -1.5, 1.46),
        warga(3, "neutral", 5.6, 2.73, -1.4, 1.48),
        warga(4, "neutral", -6.2, 0.05, 2.6, 1.44)] };
    // s2 orbit medium Galih menggergaji tiang, busa beterbangan
    if (f < 180) return { cam: C([7.4, 2.7, 9.6], [5.2, 2.45, 8.0], [1.6, 1.9, 0.55], [1.8, 1.85, 0.7], 47, 44),
      u: (f - 90) / 90, focus: [2.1, 2.0, 1.0], places: [
        galihSaw(f >= 140 ? "nervous" : "stern", GX, GY, GZ, 1.74),
        warga(5, "nervous", 5.9, 2.73, -1.5, 1.46)] };
    // s3 reaksi warga di bawah papan nama: diam, kaget, satu angkat tangan
    if (f < 270) {
      const shock = f >= 196;
      const raise = f >= 196 && f < 232;
      return { cam: C([-9.8, 4.4, 12.8], [-6.6, 3.5, 10.6], [-3.7, 2.7, 0.7], [-3.4, 2.55, 0.85], 48, 45),
        u: (f - 180) / 90, focus: [-3.2, 2.3, 1.0], places: [
          hendra(shock ? "shock" : "stern", -3.0, 0.05, 1.15, 1.66),
          ibu(shock ? "shock" : "nervous", -4.55, 0.05, 0.85, 1.6, raise),
          warga(2, shock ? "shock" : "neutral", -1.55, 0.05, 0.7, 1.56),
          warga(4, shock ? "nervous" : "neutral", -5.9, 0.05, -0.4, 1.5)] };
    }
    // s4 insert: potongan busa jatuh ke sungai, Galih memegang potongan
    if (f < 360) return { cam: C([6.2, 2.45, 8.8], [4.5, 2.25, 7.3], [1.75, 1.8, 0.65], [1.95, 1.75, 0.8], 46, 43),
      u: (f - 270) / 90, focus: [2.2, 1.85, 1.05], places: [
        galihHold(f >= 314 ? "grin" : "nervous", GX, GY, GZ, 1.76)] };
    // s5 lebar: Galih angkat bukti busa, warga mundur selangkah dari dek
    if (f < 450) {
      const back = glide(clamp01((f - 372) / 42));
      return { cam: C([-7.6, 5.8, 16.2], [-3.4, 4.3, 13.0], [0.7, 2.15, -0.8], [1.05, 2.05, -0.4], 50, 46),
        u: (f - 360) / 90, focus: [1.6, 2.1, 0.2], places: [
          galihHold("grin", GX, GY, GZ, 1.68),
          hendra("nervous", -3.1 - back * 0.8, 2.73, -1.3 - back * 0.5, 1.52),
          ibu("shock", -4.4 - back * 0.7, 2.73, -1.5 - back * 0.4, 1.48),
          warga(3, "nervous", 5.7 + back * 0.8, 2.73, -1.4 - back * 0.4, 1.5),
          warga(2, "nervous", -1.7, 0.05, 0.9, 1.52)] };
    }
    // s6 close-up Galih senyum memegang busa + gergaji, orbit push pelan
    return { cam: C([6.6, 2.8, 8.6], [5.3, 2.6, 7.1], [2.25, 2.05, 0.85], [2.4, 2.0, 0.95], 45, 42),
      u: (f - 450) / 90, focus: [2.55, 2.05, 1.05], places: [
        galihHold("grin", GX, GY, GZ, 1.82),
        ibu("relief", 5.3, 0.05, -0.6, 1.48)] };
  }

  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const L = LIGHTS.day;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade);
    TONE.uShadeLift.value.set(...L.lift); TONE.uLambert.value = L.lambert;
    TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term;
    TONE.uSat.value = 1.14;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade;
    CHAR.uGrad.value = L.charGrad; CHAR.uBodyGrad.value = L.bodyGrad;
    CHAR.uSideTint.value.set(...L.sideTint);
    scene.background = untone("#7fb2e8");
    scene.fog = new THREE.Fog(untone("#c4dff2"), 34, 150);

    const shot = this.shot(f);
    const k = glide(clamp01(shot.u));
    const whip = jembatanWhipAt(f);
    const look = lerp3(shot.cam.lookFrom, shot.cam.lookTo, k);
    const pos = lerp3(shot.cam.from, shot.cam.to, k);
    const whipDir = Math.floor(f / 90) % 2 ? -1 : 1;
    pos[0] += whip * whipDir * 1.5;
    look[0] += whip * whipDir * 2.4;
    cam.layers.enable(NOINK);
    cam.position.set(pos[0], pos[1], pos[2]);
    cam.up.set(0, 1, 0);
    cam.lookAt(V(look[0], look[1], look[2]));
    cam.rotateZ(whip * 0.05 + Math.sin(f / 46) * 0.011);
    cam.fov = lerp(shot.cam.fovFrom, shot.cam.fovTo, k) + whip * 13;
    cam.near = 0.2; cam.far = 900;
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    this.sun.position.set(look[0] + 13, 17, look[2] + 11);
    this.sun.target.position.set(look[0], 0, look[2]);

    // sungai mengalir + bebek hanyut pelan + umbul-umbul berkibar
    this.waterTex.offset.y = -f * 0.006;
    this.waterTex.offset.x = Math.sin(f / 60) * 0.02;
    this.ducks.forEach((d, i) => {
      d.position.z += 0; // posisi dasar tetap; goyangan saja (seek-idempotent)
      d.position.y = -0.42 + Math.sin(f / 13 + i * 2.4) * 0.045;
      d.rotation.y = Math.sin(f / 40 + i * 1.8) * 0.35 + (i ? -0.5 : 0.4);
      d.rotation.z = Math.sin(f / 11 + i) * 0.05;
    });
    this.bunting.forEach((b, i) => {
      b.rotation.y = Math.sin(f / 9 + i * 0.9) * 0.4;
    });

    // serpihan busa di titik kontak gergaji-tiag (shot gergaji saja)
    const sawing = f < 270;
    this.foamBits.forEach((bit, i) => {
      bit.visible = sawing;
      if (!sawing) return;
      const t = ((f * 0.045 + i * 0.37) % 1);
      bit.position.set(
        0.55 + Math.sin(i * 2.39) * 0.55 * t - t * 0.5,
        1.55 + t * 0.85 - t * t * 1.15 + Math.cos(i * 1.7) * 0.12,
        0.95 + Math.cos(i * 3.1) * 0.5 * t);
      const s = 1 - t * 0.45;
      bit.scale.setScalar(s);
    });
    // potongan busa jatuh ke sungai lalu mengapung (beat 4-5)
    if (f >= 282 && f < 470) {
      this.chunk.visible = true;
      const fall = glide(clamp01((f - 282) / 34));
      const bob = f > 316 ? Math.sin((f - 316) / 12) * 0.07 : 0;
      this.chunk.position.set(lerp(0.65, 0.2, fall), lerp(1.7, -0.28, fall) + bob, lerp(0.95, 3.4, fall));
      this.chunk.rotation.set(fall * 1.4, fall * 2.1, fall * 0.8);
    } else this.chunk.visible = false;

    for (const a of this.actors) a.mesh.visible = false;
    for (const bl of this.blobs) bl.visible = false;
    shot.places.slice(0, this.actors.length).forEach((pl, i) => {
      const a = this.actors[i];
      a.r = this.pool.req(pl.key, 1080, 1800, 1.8, pl.draw);
      a.mesh.visible = true;
      const bob = (Math.sin(f / 11 + i * 2.1) + 1) * 0.012;
      a.mesh.position.set(pl.x, (pl.y ?? 0) + bob, pl.z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - pl.x, cam.position.z - pl.z),
        (pl.rotZ ?? 0) + Math.sin(f / 13 + i * 1.9) * 0.01);
      a.mesh.scale.setScalar(pl.scale);
      a.mesh.castShadow = true;
      const bl = this.blobs[i];
      bl.visible = true;
      bl.position.set(pl.x, (pl.y ?? 0) + 0.04, pl.z + 0.06);
      bl.scale.setScalar(pl.scale * 1.34);
    });
    this.pool.flush();
    for (const a of this.actors) if (a.mesh.visible) a.bind();
    return V(shot.focus[0], shot.focus[1], shot.focus[2]);
  }
}
