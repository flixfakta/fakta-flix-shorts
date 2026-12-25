// Desa Kemang world for the satire episode, built on the bridge kit engine:
// Batch/lam two-tone materials, Kenney props via kitClone, Actor cards on NOINK.
// Locations sit side by side along +x (balai 0, koperasi interior 40, pos ronda +
// rumah Hendra 80, warung Bu Sari 120, antrean 160, dapur malam 200); the camera
// cuts between them per sentence. Placeholder timing 120f/sentence (story.ts).
import * as THREE from "three";
import { Batch, boxGeo, lam, kitClone, Kit, V } from "../bridge/build";
import { Actor, Pool } from "../bridge/cast";
import { LIGHTS } from "../bridge/lights";
import { TONE, CHAR, untone } from "../bridge/shade";
import { NOINK } from "../bridge/ink";
import { ctex } from "../bridge/paint";
import { Pen } from "../bridge/toon";
import { drawGalih, drawPerson, HENDRA, LESTARI, SARI, PAINEM, WIRYO, WARGA } from "./castSatir";
import { sentenceAt, sentenceLocal, sentenceDur } from "./story";

const textPlane = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void) => {
  const H = Math.round((1024 * h) / w);
  const tex = ctex(key, 1024, H, (g) => draw(g, 1024, H));
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }),
  );
  m.layers.set(NOINK); // painted signs stay readable: no world ink over text
  return m;
};

const sign = (key: string, w: number, h: number, lines: string[], bg = "#b02a30", fg = "#ffffff", sizes?: number[]) =>
  textPlane(key, w, h, (g, W, H) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.strokeStyle = fg; g.lineWidth = 10; g.strokeRect(14, 14, W - 28, H - 28);
    g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
    const n = lines.length;
    lines.forEach((ln, i) => {
      g.font = `900 ${sizes?.[i] ?? Math.min(120, (H * 0.72) / n)}px Arial, sans-serif`;
      g.fillText(ln, W / 2, (H * (i + 0.5)) / n + 4);
    });
  });

const bannerTex = (g: CanvasRenderingContext2D, W: number, H: number) => {
  g.fillStyle = "#fff6df"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#c0353a"; g.fillRect(0, 0, W, 16); g.fillRect(0, H - 16, W, 16);
  g.textAlign = "center";
  g.fillStyle = "#241726"; g.font = "900 62px Arial, sans-serif";
  g.fillText("Dana Desa Lima Miliar", W / 2, H / 2 - 6);
  g.fillStyle = "#c0353a"; g.font = "900 50px Arial, sans-serif";
  g.fillText("untuk Kemang", W / 2, H / 2 + 52);
};

const tagTex = (label: string, fs = 190) => (g: CanvasRenderingContext2D, W: number, H: number) => {
  g.fillStyle = "#c0353a";
  g.beginPath(); g.roundRect(6, 6, W - 12, H - 12, 60); g.fill();
  g.strokeStyle = "#ffffff"; g.lineWidth = 12; g.stroke();
  g.fillStyle = "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `900 ${fs}px Arial, sans-serif`;
  g.fillText(label, W / 2, H / 2 + 8);
};

const sackTex = (g: CanvasRenderingContext2D, W: number, H: number) => {
  g.fillStyle = "#e8dcc0"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#c0353a"; g.fillRect(0, H * 0.34, W, H * 0.2);
  g.fillStyle = "#ffffff"; g.textAlign = "center"; g.font = "900 54px Arial, sans-serif";
  for (const x of [W * 0.125, W * 0.375, W * 0.625, W * 0.875]) g.fillText("BERAS", x, H * 0.34 + 74);
  g.fillStyle = "rgba(120,90,50,0.25)";
  for (let i = 0; i < 40; i++) g.fillRect((i * 173) % W, (i * 271) % H, 26, 8);
};

/** a tied rice sack ~0.85 m wide, 1.05 m tall, base at y=0 */
const sack = () => {
  const pts: THREE.Vector2[] = [];
  const prof: [number, number][] = [[0.01, 0], [0.38, 0.02], [0.46, 0.15], [0.48, 0.5], [0.45, 0.8], [0.36, 0.95], [0.2, 1.02], [0.17, 1.08]];
  for (const [x, y] of prof) pts.push(new THREE.Vector2(x, y));
  const geo = new THREE.LatheGeometry(pts, 28);
  const mat = lam("sackBeras", () => ({ map: ctex("sackBeras", 1024, 512, (g) => sackTex(g, 1024, 512)) }));
  const grp = new THREE.Group();
  const body = new THREE.Mesh(geo, mat);
  body.castShadow = true; body.receiveShadow = true;
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), lam("sackKnot", () => ({ color: "#d9c9a4" })));
  knot.position.y = 1.09; knot.scale.set(1, 0.55, 0.82); knot.castShadow = true;
  body.scale.z = 0.82; grp.add(body, knot);
  return grp;
};

/** opened sack: rolled rim, top surface half white rice / half brown husk */
const openSack = () => {
  const grp = new THREE.Group();
  const pts: THREE.Vector2[] = [];
  const prof: [number, number][] = [[0.01, 0], [0.42, 0.02], [0.52, 0.18], [0.54, 0.55], [0.5, 0.82], [0.54, 0.92]];
  for (const [x, y] of prof) pts.push(new THREE.Vector2(x, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 28),
    lam("sackBeras", () => ({ map: ctex("sackBeras", 1024, 512, (g) => sackTex(g, 1024, 512)) })));
  body.castShadow = true; body.receiveShadow = true; body.scale.z = 0.85;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.07, 10, 28), lam("sackKnot", () => ({ color: "#d9c9a4" })));
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.92; rim.scale.set(1, 0.85, 1); rim.castShadow = true;
  const rice = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24, 0, Math.PI),
    lam("riceTop", () => ({ color: "#fffdf2" })));
  rice.rotation.x = -Math.PI / 2; rice.rotation.z = Math.PI / 2; rice.position.y = 0.9; rice.scale.set(1, 0.85, 1);
  const husk = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24, 0, Math.PI),
    lam("huskTop", () => ({ color: "#a87b3f" })));
  husk.rotation.x = -Math.PI / 2; husk.rotation.z = -Math.PI / 2; husk.position.y = 0.9; husk.scale.set(1, 0.85, 1);
  grp.add(body, rim, rice, husk);
  // husk flecks spilling on the ground
  for (let i = 0; i < 14; i++) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.16, 5), lam("huskTop", () => ({ color: "#a87b3f" })));
    const a = i * 2.4, r = 0.62 + (i % 4) * 0.13;
    f.position.set(Math.cos(a) * r, 0.03, Math.sin(a) * r * 0.8 + 0.25);
    f.rotation.set(Math.PI / 2.2, 0, a);
    grp.add(f);
  }
  return grp;
};

const MAT = {
  wall: () => lam("wallKoperasi", () => ({ color: "#f3e3c2" })),
  red: () => lam("redKoperasi", () => ({ color: "#b02a30" })),
  dark: () => lam("darkGlass", () => ({ color: "#2c3e55" })),
  wood: () => lam("woodKemang", () => ({ color: "#8a5a34" })),
  woodDark: () => lam("woodDarkKemang", () => ({ color: "#5f3d22" })),
  step: () => lam("stepKemang", () => ({ color: "#b7a888" })),
  grass: () => lam("grassKemang", () => ({ color: "#6aab4f" })),
  white: () => lam("whiteKemang", () => ({ color: "#f7f2e4" })),
  metal: () => lam("metalKemang", () => ({ color: "#8d949c" })),
  black: () => lam("blackKemang", () => ({ color: "#2a2d33" })),
};
const paveMat = () => lam("pavingKemang", () => ({
  map: ctex("pavingKemang", 512, 512, (g) => {
    g.fillStyle = "#cbb693"; g.fillRect(0, 0, 512, 512);
    g.strokeStyle = "rgba(90,70,45,0.55)"; g.lineWidth = 6;
    for (let i = 0; i <= 4; i++) {
      g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke();
      g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke();
    }
    g.fillStyle = "rgba(120,90,50,0.18)";
    for (let i = 0; i < 60; i++) g.fillRect((i * 197) % 512, (i * 149) % 512, 30, 12);
  }),
}));

type Place = { key: string; draw: (p: Pen) => void; x: number; z: number; scale?: number; y?: number };
type Shot = {
  cam: [number, number, number]; look: [number, number, number]; fov?: number;
  focus: [number, number, number]; night?: boolean; places: Place[];
};

export class SatirWorld {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private sun: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;
  private hookSacks = new THREE.Group();
  private podium = new THREE.Group();
  private boardA = new THREE.Group();
  private boardB = new THREE.Group();
  private boardC = new THREE.Group();
  private steam: THREE.Mesh[] = [];
  private kit: Kit;

  constructor(kit: Kit) {
    this.kit = kit;
    this.hemi = new THREE.HemisphereLight("#dcecff", "#b49a78", 0.55);
    this.sun = new THREE.DirectionalLight("#fff3e0", 2.8);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = -14; sc.right = 14; sc.top = 14; sc.bottom = -14; sc.near = 1; sc.far = 60;
    this.sun.shadow.bias = -0.00025; this.sun.shadow.normalBias = 0.015;
    this.root.add(this.hemi, this.sun, this.sun.target);
    for (let i = 0; i < 16; i++) this.actors.push(new Actor(this.root));
    this.buildBalai();
    this.buildInterior(40);
    this.buildPosRumah(80);
    this.buildWarung(120);
    this.buildAntre(160);
    this.buildDapur(200);
  }

  private put(name: string, x: number, z: number, h: number, yaw = 0) {
    const o = kitClone(this.kit, name, h);
    if (o) { o.position.set(x, 0, z); o.rotation.y = yaw; this.root.add(o); }
  }
  private ground(b: Batch, cx: number, mat = paveMat()) {
    b.add(boxGeo(V(cx - 16, -0.1, -14), V(cx + 16, 0, 10), 2), mat);
    b.add(boxGeo(V(cx - 16, -0.08, -14), V(cx + 16, 0.01, -9.6), 2), MAT.grass());
  }

  private buildBalai() {
    const b = new Batch();
    this.ground(b, 0);
    b.add(boxGeo(V(-7.5, 0, -11.5), V(7.5, 5.6, -9)), MAT.wall());
    b.add(boxGeo(V(-7.9, 5.6, -11.8), V(7.9, 5.95, -8.7)), MAT.red());
    b.add(boxGeo(V(-8.3, 5.95, -10.9), V(8.3, 6.5, -9.6)), MAT.red());
    for (const x of [-6.8, -3.4, 3.4, 6.8]) b.add(boxGeo(V(x - 0.28, 0, -8.85), V(x + 0.28, 5.6, -8.55)), MAT.red());
    b.add(boxGeo(V(-1.1, 0, -9.05), V(1.1, 3.1, -8.9)), MAT.wood());
    for (const x of [-5.1, 5.1]) b.add(boxGeo(V(x - 1.15, 1.5, -9.05), V(x + 1.15, 3.4, -8.9)), MAT.dark());
    b.add(boxGeo(V(-3.2, 0, -8.6), V(3.2, 0.28, -7.4)), MAT.step());
    b.build(this.root);
    const banner = textPlane("bannerDanaDesa", 8.6, 1.45, bannerTex);
    banner.position.set(0, 4.95, -8.45);
    const sgn = sign("signKoperasi", 5.4, 1.3, ["KOPERASI DESA", "MERAH PUTIH"], "#b02a30", "#ffffff", [88, 88]);
    sgn.position.set(0, 3.5, -8.48);
    this.root.add(banner, sgn);
    this.put("tree_oak", -8.6, -7.5, 5.2);
    this.put("tree_default", 8.8, -7, 4.6);
    this.put("stall-red", -6.4, -5.4, 2.6, 0.35);
    this.put("lantern", 5.9, -4.6, 2.4);
    this.put("plant_bushLarge", -4.6, -8.2, 1.1);
    this.put("plant_bushLarge", 4.6, -8.2, 1.1);
    // hook sacks (hidden in speech scenes: "karungnya belum terlihat")
    const stack: [number, number, number, number][] = [
      [-1.85, 0, 3.1, 2.0], [-1.05, 0, 3.35, 2.25], [-0.25, 0, 3.1, 2.45],
      [-1.45, 0.94, 3.25, 2.1], [-0.65, 0.94, 3.3, 2.35],
    ];
    for (const [x, y, z, ry] of stack) {
      const s = sack(); s.position.set(x, y, z); s.rotation.y = ry; this.hookSacks.add(s);
    }
    const one = sack(); one.position.set(1.48, 0, 4.55); one.rotation.y = 2.25; one.scale.setScalar(1.05);
    this.hookSacks.add(one);
    const tag5 = textPlane("tag5Karung", 1.35, 0.55, tagTex("5 KARUNG"));
    tag5.position.set(-1.05, 2.48, 3.5);
    this.hookSacks.add(tag5);
    this.root.add(this.hookSacks);
    // podium + mic for Hendra's speeches
    const pb = new Batch();
    pb.add(boxGeo(V(-0.55, 0, -0.4), V(0.55, 1.15, 0.4)), MAT.woodDark());
    pb.add(boxGeo(V(-0.68, 1.15, -0.5), V(0.68, 1.28, 0.5)), MAT.wood());
    pb.build(this.podium);
    const micStand = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.5, 8), MAT.black());
    micStand.position.set(0.42, 1.9, 0.25); micStand.rotation.z = -0.35;
    const mic = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), MAT.black());
    mic.position.set(0.68, 2.58, 0.25);
    this.podium.add(micStand, mic);
    this.podium.position.set(0, 0.28, -6.6);
    this.root.add(this.podium);
  }

  private chair(b: Batch, x: number, z: number, col: string) {
    const m = lam("chair" + col, () => ({ color: col }));
    b.add(boxGeo(V(x - 0.26, 0.44, z - 0.24), V(x + 0.26, 0.52, z + 0.24)), m);
    b.add(boxGeo(V(x - 0.26, 0.52, z - 0.3), V(x + 0.26, 1.02, z - 0.22)), m);
    for (const [dx, dz] of [[-0.2, -0.18], [0.2, -0.18], [-0.2, 0.18], [0.2, 0.18]] as const)
      b.add(boxGeo(V(x + dx - 0.03, 0, z + dz - 0.03), V(x + dx + 0.03, 0.44, z + dz + 0.03)), m);
  }
  private table(b: Batch, x: number, z: number, w = 2.2) {
    b.add(boxGeo(V(x - w / 2, 0.74, z - 0.45), V(x + w / 2, 0.84, z + 0.45)), MAT.wood());
    for (const [dx, dz] of [[-w / 2 + 0.12, -0.34], [w / 2 - 0.12, -0.34], [-w / 2 + 0.12, 0.34], [w / 2 - 0.12, 0.34]] as const)
      b.add(boxGeo(V(x + dx - 0.05, 0, z + dz - 0.05), V(x + dx + 0.05, 0.74, z + dz + 0.05)), MAT.woodDark());
  }
  private board(lines: string[], bg = "#fff6df", fg = "#241726") {
    const g = new THREE.Group();
    const b = new Batch();
    b.add(boxGeo(V(-1.35, 0.75, -0.06), V(1.35, 2.75, 0.06)), MAT.white());
    b.add(boxGeo(V(-1.2, 0, -0.05), V(-1.05, 0.85, 0.05)), MAT.woodDark());
    b.add(boxGeo(V(1.05, 0, -0.05), V(1.2, 0.85, 0.05)), MAT.woodDark());
    b.build(g);
    const t = sign("board" + lines.join("|"), 2.55, 1.85, lines, bg, fg);
    t.position.set(0, 1.75, 0.09);
    g.add(t);
    return g;
  }

  private buildInterior(cx: number) {
    const b = new Batch();
    b.add(boxGeo(V(cx - 9, -0.1, -10), V(cx + 9, 0, 8), 2),
      lam("floorTile", () => ({ color: "#d8c9a8" })));
    b.add(boxGeo(V(cx - 8, 0, -8.6), V(cx + 8, 6.4, -8)), lam("wallInterior", () => ({ color: "#f7ead0" })));
    b.add(boxGeo(V(cx - 8.4, 0, -8.6), V(cx - 7.8, 6.4, 2)), lam("wallInterior", () => ({ color: "#f7ead0" })));
    b.add(boxGeo(V(cx + 7.8, 0, -8.6), V(cx + 8.4, 6.4, 2)), lam("wallInterior", () => ({ color: "#f7ead0" })));
    b.add(boxGeo(V(cx - 8.4, 6.4, -8.6), V(cx + 8.4, 6.75, 2)), MAT.red());
    for (const x of [-5.6, 5.6]) b.add(boxGeo(V(cx + x - 1, 1.6, -8.1), V(cx + x + 1, 3.6, -7.95)), MAT.dark());
    // rows of empty plastic chairs + tables, no rice anywhere
    const cols = ["#b02a30", "#2e6f8e", "#b02a30", "#2e6f8e"];
    for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++)
      this.chair(b, cx - 3.4 + i * 1.15 + (r % 2) * 0.3, -3.4 + r * 1.5, cols[(i + r) % 4]);
    this.table(b, cx + 3.6, -4.6); this.table(b, cx + 3.6, -2.2);
    b.build(this.root);
    const banner = textPlane("bannerDanaDesa", 8.6, 1.45, bannerTex);
    banner.position.set(cx, 5.15, -7.9);
    const sgn = sign("signKoperasi", 5.4, 1.3, ["KOPERASI DESA", "MERAH PUTIH"], "#b02a30", "#ffffff", [88, 88]);
    sgn.position.set(cx, 3.85, -7.92);
    this.root.add(banner, sgn);
    this.boardA = this.board(["KLARIFIKASI 1", "2 KARUNG", "DIALIHKAN"]);
    this.boardA.position.set(cx - 1.72, 0, -0.6); this.boardA.rotation.y = 0.12;
    this.boardB = this.board(["KLARIFIKASI 2", "TOTAL PROGRAM", "KAS 300 JUTAAN"]);
    this.boardB.position.set(cx - 1.72, 0, -0.6); this.boardB.rotation.y = 0.12;
    this.boardC = this.board(["KLARIFIKASI 3", "MASIH DALAM", "PROSES"]);
    this.boardC.position.set(cx - 1.72, 0, -0.6); this.boardC.rotation.y = 0.12;
    this.root.add(this.boardA, this.boardB, this.boardC);
    this.put("banner-red", cx - 6.6, -6.8, 2.8);
    this.put("banner-green", cx + 6.6, -6.8, 2.8);
    this.put("plant_bushLarge", cx - 7, -1, 1.0);
  }

  private buildPosRumah(cx: number) {
    const b = new Batch();
    this.ground(b, cx);
    // pos ronda (left): posts, bench, pyramid roof
    for (const [dx, dz] of [[-1.5, -1.2], [1.5, -1.2], [-1.5, 1.2], [1.5, 1.2]] as const)
      b.add(boxGeo(V(cx - 2.95 + dx - 0.11, 0, -5 + dz - 0.11), V(cx - 2.95 + dx + 0.11, 2.9, -5 + dz + 0.11)), MAT.woodDark());
    b.add(boxGeo(V(cx - 4.65, 0.55, -6.3), V(cx - 1.25, 0.72, -3.7)), MAT.wood());
    b.add(boxGeo(V(cx - 4.65, 0, -6.3), V(cx - 1.25, 0.55, -6.05)), MAT.woodDark());
    // rumah Pak Hendra (right)
    b.add(boxGeo(V(cx + 1.1, 0, -9.5), V(cx + 6.3, 3.6, -6.4)), lam("wallRumah", () => ({ color: "#e8d9b8" })));
    b.add(boxGeo(V(cx + 1.5, 0, -6.55), V(cx + 2.6, 2.4, -6.35)), MAT.wood());
    for (const x of [3.9, 5.4]) b.add(boxGeo(V(cx + x - 0.55, 1.5, -6.55), V(cx + x + 0.55, 2.7, -6.35)), MAT.dark());
    b.add(boxGeo(V(cx + 0.8, 0, -6.4), V(cx + 6.6, 0.24, -5.2)), MAT.step());
    b.build(this.root);
    const roofPos = new THREE.Mesh(new THREE.ConeGeometry(3.1, 1.5, 4), MAT.red());
    roofPos.position.set(cx - 2.95, 3.65, -5); roofPos.rotation.y = Math.PI / 4; roofPos.castShadow = true;
    const roofRumah = new THREE.Mesh(new THREE.ConeGeometry(4.6, 1.9, 4), lam("roofTile", () => ({ color: "#a34a34" })));
    roofRumah.position.set(cx + 3.7, 4.55, -7.95); roofRumah.rotation.y = Math.PI / 4;
    roofRumah.scale.set(1.15, 1, 0.72); roofRumah.castShadow = true;
    this.root.add(roofPos, roofRumah);
    const sPos = sign("signPosRonda", 2.6, 0.72, ["POS RONDA"], "#2e5a3a", "#ffffff", [110]);
    sPos.position.set(cx - 2.95, 2.62, -3.62);
    const sRumah = sign("signRumahHendra", 3.2, 0.72, ["RUMAH PAK HENDRA"], "#5f3d22", "#fff6df", [86]);
    sRumah.position.set(cx + 3.7, 3.15, -6.3);
    this.root.add(sPos, sRumah);
    const s1 = sack(); s1.position.set(cx - 2.95, 0.72, -4.4); s1.rotation.y = 2.25; s1.scale.setScalar(1.1);
    const s2 = sack(); s2.position.set(cx + 3.9, 0.24, -4.6); s2.rotation.y = 2.25; s2.scale.setScalar(1.1);
    this.root.add(s1, s2);
    const t1 = textPlane("tagOperasional", 2.2, 0.55, tagTex("OPERASIONAL", 104));
    t1.position.set(cx - 2.95, 1.92, -3.55);
    const t2 = textPlane("tagTamu", 2.6, 0.55, tagTex("TAMU KEHORMATAN", 82));
    t2.position.set(cx + 3.75, 1.9, -3.95);
    this.root.add(t1, t2);
    this.put("tree_oak", cx - 8, -6.5, 5);
    this.put("lantern", cx - 0.6, -4.2, 2.4);
    this.put("plant_bushLarge", cx + 7.8, -5.4, 1.1);
    this.put("hedge", cx - 7.6, -3.4, 1.0);
  }

  private buildWarung(cx: number) {
    const b = new Batch();
    this.ground(b, cx);
    b.add(boxGeo(V(cx - 6.5, 0, -9.5), V(cx + 6.5, 4.2, -6.8)), lam("wallWarung", () => ({ color: "#f0dfba" })));
    b.add(boxGeo(V(cx - 7, 4.2, -9.9), V(cx + 7, 4.55, -6.4)), lam("roofTile", () => ({ color: "#a34a34" })));
    // awning over the counter
    b.add(boxGeo(V(cx - 5.6, 3.05, -6.9), V(cx + 5.6, 3.22, -4.4)), MAT.red());
    for (const x of [-5.3, 5.3]) b.add(boxGeo(V(cx + x - 0.09, 0, -4.55), V(cx + x + 0.09, 3.1, -4.37)), MAT.woodDark());
    // counter + shelves with jars
    b.add(boxGeo(V(cx - 4.6, 0, -5.6), V(cx + 0.6, 1.05, -4.7)), MAT.wood());
    b.add(boxGeo(V(cx - 4.8, 1.05, -5.75), V(cx + 0.8, 1.18, -4.55)), MAT.woodDark());
    b.add(boxGeo(V(cx - 5.8, 1.7, -6.75), V(cx - 1.2, 1.82, -6.45)), MAT.wood());
    b.add(boxGeo(V(cx - 5.8, 2.45, -6.75), V(cx - 1.2, 2.57, -6.45)), MAT.wood());
    const jarCols = ["#c96f2e", "#3e7cb1", "#b02a30", "#6a9a52", "#d9a03a", "#7a5aa0"];
    for (let i = 0; i < 12; i++) {
      const x = cx - 5.45 + (i % 6) * 0.78, y = i < 6 ? 1.82 : 2.57;
      b.add(boxGeo(V(x - 0.17, y, -6.72), V(x + 0.17, y + 0.52, -6.48)),
        lam("jar" + jarCols[i % 6], () => ({ color: jarCols[i % 6] })));
    }
    b.build(this.root);
    const sgn = sign("signWarung", 5.6, 1.05, ["WARUNG BU SARI"], "#2e6f8e", "#ffffff", [104]);
    sgn.position.set(cx, 3.72, -6.72);
    this.root.add(sgn);
    // timbangan: post, beam, dial, pan with the one sack
    const tb = new Batch();
    tb.add(boxGeo(V(cx + 2.15, 0, -4.35), V(cx + 2.45, 2.5, -4.05)), MAT.metal());
    tb.add(boxGeo(V(cx + 1.15, 2.42, -4.32), V(cx + 3.45, 2.56, -4.08)), MAT.metal());
    tb.add(boxGeo(V(cx + 1.7, 0, -4.75), V(cx + 2.9, 0.16, -3.65)), MAT.black());
    tb.build(this.root);
    const dial = textPlane("dialTimbangan", 1.25, 1.25, (g, W, H) => {
      g.fillStyle = "#fffdf4"; g.beginPath(); g.arc(W / 2, H / 2, W * 0.47, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "#241726"; g.lineWidth = 16; g.stroke();
      g.fillStyle = "#c0353a"; g.textAlign = "center";
      g.font = "900 190px Arial, sans-serif"; g.fillText("1", W / 2, H * 0.44);
      g.font = "900 92px Arial, sans-serif"; g.fillText("KARUNG", W / 2, H * 0.62);
      g.strokeStyle = "#241726"; g.lineWidth = 14; g.beginPath();
      g.moveTo(W / 2, H / 2); g.lineTo(W * 0.68, H * 0.3); g.stroke();
    });
    dial.position.set(cx + 2.3, 1.78, -3.98);
    this.root.add(dial);
    const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.7, 0.12, 24), MAT.metal());
    pan.position.set(cx + 3.35, 0.62, -4.2); pan.castShadow = true;
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.75, 6), MAT.black());
    chain.position.set(cx + 3.35, 1.55, -4.2);
    const onPan = sack(); onPan.position.set(cx + 3.35, 0.68, -4.2); onPan.rotation.y = 2.25; onPan.scale.setScalar(0.92);
    this.root.add(pan, chain, onPan);
    // paper evidence: 5 on paper
    const paper = sign("paper5", 1.5, 1.9, ["TANDA TERIMA", "5 KARUNG"], "#fffdf4", "#c0353a", [76, 120]);
    paper.position.set(cx - 2.55, 2.15, -4.35); paper.rotation.z = -0.05;
    this.root.add(paper);
    this.put("tree_default", cx - 8.4, -6, 4.8);
    this.put("stall-green", cx + 6.8, -5, 2.6, -0.3);
    this.put("cart", cx + 5.6, -2.6, 1.5, 0.5);
    this.put("plant_bushLarge", cx - 6.2, -4.2, 1.0);
  }

  private buildAntre(cx: number) {
    const b = new Batch();
    this.ground(b, cx);
    // balai wall behind the queue
    b.add(boxGeo(V(cx - 8, 0, -10.5), V(cx + 8, 4.6, -8.6)), MAT.wall());
    b.add(boxGeo(V(cx - 8.4, 4.6, -10.9), V(cx + 8.4, 5.0, -8.3)), MAT.red());
    for (const x of [-5.4, 5.4]) b.add(boxGeo(V(cx + x - 1, 1.5, -8.75), V(cx + x + 1, 3.3, -8.55)), MAT.dark());
    b.add(boxGeo(V(cx - 1, 0, -8.75), V(cx + 1, 2.9, -8.55)), MAT.wood());
    // distribution table
    this.table(b, cx + 3.4, -5.6, 3.2);
    b.build(this.root);
    const sgn = sign("signPembagian", 5.2, 1.0, ["PEMBAGIAN BANTUAN"], "#2e5a3a", "#ffffff", [92]);
    sgn.position.set(cx, 3.95, -8.5);
    this.root.add(sgn);
    const os = openSack();
    os.position.set(cx + 0.95, 0, 2.9); os.scale.setScalar(1.38); os.rotation.y = 0.4;
    this.root.add(os);
    const tSekam = textPlane("tagSekam", 1.05, 0.42, tagTex("SEKAM", 150));
    tSekam.position.set(cx + 1.7, 1.5, 3.55); tSekam.rotation.z = -0.08;
    this.root.add(tSekam);
    this.put("tree_oak", cx - 8.4, -6.4, 5.2);
    this.put("tree_cone", cx + 8.6, -6.8, 4.6);
    this.put("lantern", cx - 5.8, -3.6, 2.4);
    this.put("hedge", cx + 7.4, -3.2, 1.0);
    this.put("flower_redA", cx - 4.4, -2.4, 0.8);
    this.put("flower_yellowA", cx + 5.2, -1.8, 0.8);
  }

  private buildDapur(cx: number) {
    const b = new Batch();
    b.add(boxGeo(V(cx - 16, -0.1, -14), V(cx + 16, 0, 10), 2),
      lam("yardNight", () => ({ color: "#8a7a5e" })));
    b.add(boxGeo(V(cx - 8, 0, -10.5), V(cx + 8, 4.4, -7.6)), lam("wallDapur", () => ({ color: "#e2cfa6" })));
    b.add(boxGeo(V(cx - 8.5, 4.4, -11), V(cx + 8.5, 4.85, -7.2)), lam("roofTile", () => ({ color: "#a34a34" })));
    for (const x of [-4.8, 4.8]) b.add(boxGeo(V(cx + x - 0.95, 1.5, -7.75), V(cx + x + 0.95, 3.1, -7.55)), lam("windowWarm", () => ({ color: "#ffca7a" })));
    b.add(boxGeo(V(cx - 0.95, 0, -7.75), V(cx + 0.95, 2.8, -7.55)), MAT.woodDark());
    // porch posts + mat
    for (const x of [-5.6, 5.6]) b.add(boxGeo(V(cx + x - 0.11, 0, -3.4), V(cx + x + 0.11, 3.4, -3.18)), MAT.woodDark());
    b.add(boxGeo(V(cx - 6, 3.4, -7.6), V(cx + 6, 3.62, -3)), lam("roofTile", () => ({ color: "#a34a34" })));
    b.add(boxGeo(V(cx - 2.95, 0.02, -1.6), V(cx + 3.6, 0.09, 2.6)), lam("matWoven", () => ({ color: "#b0526a" })));
    b.build(this.root);
    // big communal pot on a stove, fire, steam
    const stove = new Batch();
    stove.add(boxGeo(V(cx - 3.3, 0, 0.55), V(cx - 1.9, 0.62, 1.75)), MAT.black());
    stove.build(this.root);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.78, 0.85, 26), MAT.metal());
    pot.position.set(cx - 2.6, 1.05, 1.15); pot.scale.setScalar(0.82); pot.castShadow = true;
    const riceTop = new THREE.Mesh(new THREE.CircleGeometry(0.86, 26), lam("riceTop", () => ({ color: "#fffdf2" })));
    riceTop.rotation.x = -Math.PI / 2; riceTop.position.set(cx - 2.6, 1.42, 1.15); riceTop.scale.setScalar(0.82);
    this.root.add(pot, riceTop);
    for (let i = 0; i < 5; i++) {
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.55, 8),
        new THREE.MeshBasicMaterial({ color: i % 2 ? "#ff8a3a" : "#ffc23a" }));
      flame.position.set(cx - 3.05 + i * 0.22, 0.42, 1.82);
      flame.layers.set(NOINK);
      this.root.add(flame);
    }
    for (let i = 0; i < 6; i++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.2 + i * 0.045, 14, 10),
        new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.26, depthWrite: false }));
      s.position.set(cx - 2.6 + Math.sin(i * 1.7) * 0.3, 1.8 + i * 0.34, 1.15);
      s.scale.set(1.25, 0.62, 1);
      s.layers.set(NOINK);
      this.steam.push(s); this.root.add(s);
    }
    // hanging warm lanterns
    for (const x of [-3.4, 3.4]) {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10),
        new THREE.MeshBasicMaterial({ color: "#ffd9a0" }));
      lamp.position.set(cx + x, 3.05, -3.6); lamp.layers.set(NOINK);
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.55, 6), MAT.black());
      cord.position.set(cx + x, 3.42, -3.6);
      this.root.add(lamp, cord);
    }
    const sgn = sign("signDapurSari", 4.2, 0.85, ["DAPUR BU SARI"], "#5f3d22", "#fff6df", [96]);
    sgn.position.set(cx + 0.6, 3.12, -2.92);
    this.root.add(sgn);
    this.put("tree_oak", cx - 9, -5.5, 5.4);
    this.put("tree_default", cx + 9.2, -5, 4.8);
    this.put("lantern", cx - 6.4, -1.5, 2.4);
    this.put("lantern", cx + 6.4, -1.5, 2.4);
  }

  private wargaRow(cx: number, z: number, n: number, expr: "grin" | "smile_closed" | "neutral", clap = false, spread = 1.35): Place[] {
    const out: Place[] = [];
    for (let i = 0; i < n; i++) {
      const x = cx + (i - (n - 1) / 2) * spread;
      out.push({
        key: `warga${i}-${expr}-${clap ? "clap" : "stand"}`,
        draw: drawPerson(WARGA[i % WARGA.length], expr, {
          seed: 11 + i * 3, prop: clap ? "clap" : null,
          head: WARGA[i % WARGA.length].dress ? "bun" : null,
        }),
        x, z: z + (i % 2) * 0.35, scale: 1.0,
      });
    }
    return out;
  }

  private shot(si: number, local: number): Shot {
    const galih = (key: string, expr: Parameters<typeof drawGalih>[0], opts: Parameters<typeof drawGalih>[1], x: number, z: number, scale = 1.15): Place =>
      ({ key, draw: drawGalih(expr, opts), x, z, scale });
    switch (si) {
      case 0: case 1: // hook (approved still 1 framing)
        return {
          cam: [0.15, 2.45, 12.5], look: [-0.05, 2.05, -2], fov: 46, focus: [0.1, 1.7, 4.6],
          places: [galih("galih-hook", "shock", { receipt: true, look: -0.9 }, 0.52, 6.4, 1.22)],
        };
      case 2: // Galih smells the air nose-first before the balai
        return {
          cam: [-0.4, 2.3, 11.6], look: [-0.2, 2.3, -4], fov: 46, focus: [-1.1, 1.9, 5.2],
          places: [galih("galih-smell", "neutral", { smell: true, look: -0.4 }, -1.15, 5.2, 1.3)],
        };
      case 3: // the big banner is the subject
        return {
          cam: [0.6, 2.0, 8.6], look: [0, 4.1, -8.5], fov: 48, focus: [0, 4.4, -8.5],
          places: [galih("galih-banner", "shock", { look: 0.3 }, 1.7, 3.4, 1.05)],
        };
      case 4: // Hendra speech, warga applauding, no sacks
        return {
          cam: [0, 2.55, 10.4], look: [0, 2.25, -3], fov: 46, focus: [0, 2.3, -3.8],
          places: [
            { key: "hendra-speech", draw: drawPerson(HENDRA, "grin", { seed: 7, head: "peci", wave: 0.6, look: 0.2 }), x: 0, z: -3.85, scale: 1.34, y: 0.28 },
            ...this.wargaRow(0, 2.9, 5, "grin", true, 1.28),
          ],
        };
      case 5: // warga applaud, sacks still nowhere
        return {
          cam: [0.4, 2.3, 10.2], look: [0, 1.9, -2], fov: 46, focus: [0, 1.7, 2.2],
          places: [
            { key: "hendra-speech", draw: drawPerson(HENDRA, "grin", { seed: 7, head: "peci", wave: 0.6, look: 0.2 }), x: 0, z: -3.85, scale: 1.2, y: 0.28 },
            ...this.wargaRow(-0.5, 2.4, 5, "grin", true, 1.22),
            galih("galih-clap-look", "neutral", { look: 0.6 }, 2.85, 3.6, 1.08),
          ],
        };
      case 6: // Lestari hands the receipt, Galih photographs it
        return {
          cam: [40, 2.4, 11.0], look: [40, 2.1, -2], fov: 46, focus: [40, 1.95, 2.2],
          places: [
            { key: "lestari-folder", draw: drawPerson(LESTARI, "smile", { seed: 9, head: "hijab", look: 0.5 }), x: 39.0, z: 2.2, scale: 1.24 },
            galih("galih-photo", "neutral", { phone: true, look: -0.6 }, 41.15, 2.9, 1.18),
          ],
        };
      case 7: // koperasi interior: chairs, tables, banners, no rice
        return {
          cam: [40.4, 2.8, 12.2], look: [40.1, 2.2, -5], fov: 48, focus: [40.4, 1.9, 0.4],
          places: [
            galih("galih-interior", "shock", { look: -0.5 }, 41.9, 1.4, 1.14),
            { key: "lestari-folder", draw: drawPerson(LESTARI, "smile", { seed: 9, head: "hijab", look: 0.5 }), x: 43.0, z: 0.2, scale: 1.0 },
          ],
        };
      case 8: case 9: // clarifications 1 + 2 at the board
        return {
          cam: [40.1, 2.55, 13.0], look: [39.9, 2.15, -1], fov: 46, focus: [39.9, 1.95, 0.8],
          places: [
            { key: "lestari-paper" + si, draw: drawPerson(LESTARI, "neutral", {
                seed: 9, head: "hijab", look: -0.3, prop: "paper",
                paperLines: si === 8 ? ["KLARIFIKASI", "2 KARUNG", "DIALIHKAN"] : ["KLARIFIKASI", "TOTAL PROGRAM", "KAS 300 JUTAAN"],
              }), x: 40.45, z: 1.2, scale: 1.2 },
            galih("galih-clarify", "stern", { look: 0.7 }, 41.95, 2.4, 1.05),
          ],
        };
      case 10: // pos ronda operasional + rumah tamu kehormatan
        return {
          cam: [80.3, 2.9, 15.5], look: [80.3, 2.3, -4], fov: 48, focus: [80.3, 2.0, -3.6],
          places: [galih("galih-pos", "stern", { look: -0.7 }, 80.15, 3.4, 1.14)],
        };
      case 11: // weighing at warung Bu Sari: five on paper, one on scale
        return {
          cam: [120.3, 2.55, 12.4], look: [120.2, 2.1, -3], fov: 46, focus: [120.4, 1.85, -2.2],
          places: [
            { key: "sari-warung", draw: drawPerson(SARI, "neutral", { seed: 13, head: "bun", look: 0.5 }), x: 118.4, z: -2.6, scale: 1.12 },
            galih("galih-weigh", "stern", { receipt: true, look: 0.7 }, 120.75, 1.0, 1.16),
          ],
        };
      case 12: // debt book insert
        return {
          cam: [119.6, 2.3, 9.4], look: [119.6, 1.95, -2], fov: 46, focus: [119.2, 1.85, 0.6],
          places: [
            { key: "sari-book", draw: drawPerson(SARI, "smile", { seed: 13, head: "bun", prop: "book", look: 0.4 }), x: 118.6, z: 0.6, scale: 1.28 },
            galih("galih-book", "neutral", { look: -0.7 }, 121.1, 1.8, 1.1),
          ],
        };
      case 13: // queue, Bu Painem at the front
        return {
          cam: [160.2, 2.5, 11.6], look: [160, 2.0, -3], fov: 46, focus: [159.4, 1.8, 1.4],
          places: [
            { key: "painem-queue", draw: drawPerson(PAINEM, "stern", { seed: 15, head: "bunGrey", look: 0.4 }), x: 158.7, z: 1.6, scale: 1.2 },
            ...[0, 1, 2, 3].map((i): Place => ({
              key: `queue${i}`, draw: drawPerson(WARGA[(i + 1) % WARGA.length], i % 2 ? "neutral" : "smile_closed", {
                seed: 21 + i * 4, head: WARGA[(i + 1) % WARGA.length].dress ? "bun" : null,
              }),
              x: 159.9 + i * 1.28, z: 0.7 - i * 0.85, scale: 1.06 - i * 0.05,
            })),
            galih("galih-queue", "neutral", { look: -0.6 }, 157.2, 3.2, 1.08),
          ],
        };
      case 14: // last sack opened: half rice, half husk (evidence close)
        return {
          cam: [160.4, 3.6, 11.2], look: [160.35, 1.55, 0.4], fov: 46, focus: [160.95, 1.15, 2.9],
          places: [
            { key: "painem-shock", draw: drawPerson(PAINEM, "shock", { seed: 15, head: "bunGrey", look: 0.5 }), x: 158.85, z: 1.5, scale: 1.16 },
            galih("galih-husk", "shock", { look: -0.5 }, 162.0, 0.9, 1.08),
          ],
        };
      case 15: // Hendra again: "jangan lupa makan" over the hungry queue
        return {
          cam: [0, 2.55, 10.4], look: [0, 2.25, -3], fov: 46, focus: [0, 2.3, -3.8],
          places: [
            { key: "hendra-speech2", draw: drawPerson(HENDRA, "grin", { seed: 7, head: "peci", wave: -0.4, look: 0.2 }), x: 0, z: -3.85, scale: 1.34, y: 0.28 },
            { key: "painem-hungry", draw: drawPerson(PAINEM, "pained", { seed: 15, head: "bunGrey", look: 0.3 }), x: -1.75, z: 2.6, scale: 1.12 },
            ...this.wargaRow(1.35, 2.8, 3, "neutral", false, 1.28),
          ],
        };
      case 16: // klarifikasi ketiga
        return {
          cam: [40.1, 2.55, 13.0], look: [39.9, 2.15, -1], fov: 46, focus: [39.9, 1.95, 0.8],
          places: [
            { key: "lestari-paper16", draw: drawPerson(LESTARI, "neutral", {
                seed: 9, head: "hijab", look: -0.3, prop: "paper",
                paperLines: ["KLARIFIKASI 3", "MASIH DALAM", "PROSES"],
              }), x: 40.45, z: 1.2, scale: 1.2 },
            galih("galih-clarify3", "stern", { look: 0.7 }, 41.95, 2.4, 1.05),
          ],
        };
      case 17: // process on paper, husk in our sack
        return {
          cam: [160.4, 3.6, 11.2], look: [160.35, 1.55, 0.4], fov: 46, focus: [160.95, 1.15, 2.9],
          places: [
            galih("galih-paper-husk", "stern", { receipt: true, look: 0.5 }, 158.9, 1.8, 1.14),
            { key: "painem-stern", draw: drawPerson(PAINEM, "stern", { seed: 15, head: "bunGrey", look: -0.4 }), x: 162.3, z: 1.6, scale: 1.1 },
          ],
        };
      case 18: // Pak Wiryo, tasbih, long advice no sanction
        return {
          cam: [160.2, 2.4, 10.6], look: [160.1, 2.0, -2], fov: 46, focus: [160.1, 1.9, 1.2],
          places: [
            { key: "wiryo-tasbih", draw: drawPerson(WIRYO, "neutral", { seed: 17, head: "peci", prop: "tasbih", headTilt: Math.sin(local / 9) * 4, look: 0.3 }), x: 159.6, z: 1.2, scale: 1.24 },
            galih("galih-wiryo", "neutral", { look: -0.6 }, 161.9, 2.4, 1.08),
          ],
        };
      case 19: case 20: // Bu Painem lifts the last sack, punchline to Hendra
        return {
          cam: [0.2, 2.45, 10.9], look: [0.1, 2.1, -3], fov: 46, focus: [-0.7, 2.0, 1.8],
          places: [
            { key: "painem-lift", draw: drawPerson(PAINEM, si === 20 ? "stern" : "pained", { seed: 15, head: "bunGrey", prop: "liftSack", look: 0.5 }), x: -0.85, z: 1.8, scale: 1.22 },
            { key: "hendra-bg", draw: drawPerson(HENDRA, "nervous", { seed: 7, head: "peci", look: -0.4 }), x: 1.75, z: -4.6, scale: 1.05, y: 0.28 },
            galih("galih-punch", "smile", { look: -0.6 }, 1.72, 2.9, 1.0),
          ],
        };
      default: // 21-22 warm night closing, communal cooking
        return {
          cam: [200.2, 2.5, 11.6], look: [200.1, 2.0, -2], fov: 46, focus: [200.1, 1.8, 0.6], night: true,
          places: [
            { key: "sari-night", draw: drawPerson(SARI, "smile_closed", { seed: 13, head: "bun", look: 0.4 }), x: 198.75, z: -0.7, scale: 1.08 },
            { key: "painem-night", draw: drawPerson(PAINEM, "smile_closed", { seed: 15, head: "bunGrey", prop: "bowl", look: -0.3 }), x: 202.15, z: 0.4, scale: 1.1 },
            galih("galih-night", "relief", { smell: si === 21, bowl: si === 22, look: 0.2 }, 200.55, 3.4, 1.16),
            ...this.wargaRow(200.1, -2.8, 4, "smile_closed", false, 1.6).map((p, i) => ({ ...p, x: [196.8, 198.2, 201.4, 202.7][i], scale: 0.9 })),
          ],
        };
    }
  }

  /** pose the shot for frame f; returns the focus point for DOF */
  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const si = sentenceAt(f);
    const local = sentenceLocal(f);
    const shot = this.shot(si, local);
    const night = !!shot.night;
    const L = night ? LIGHTS.golden : LIGHTS.day;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade;
    CHAR.uGrad.value = L.charGrad; CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    scene.background = untone(night ? "#1b2a4a" : "#7db3e8");
    scene.fog = new THREE.Fog(untone(night ? "#2a3350" : "#b8d0ec"), night ? 18 : 26, night ? 60 : 90);
    this.sun.intensity = night ? 1.15 : 2.8;
    this.sun.color.set(night ? "#ffb36b" : "#fff3e0");
    this.hemi.intensity = night ? 0.32 : 0.55;
    const cx = shot.look[0];
    this.sun.position.set(cx + 7, 11, 7);
    this.sun.target.position.set(cx, 0, -2);
    // scene visibility gates
    this.hookSacks.visible = si <= 1;
    this.podium.visible = [4, 5, 15, 19, 20].includes(si);
    this.podium.position.z = si === 19 || si === 20 ? -5.2 : -3.1;
    this.boardA.visible = si === 8;
    this.boardB.visible = si === 9;
    this.boardC.visible = si === 16;
    for (let i = 0; i < this.steam.length; i++) {
      const s = this.steam[i];
      s.visible = night;
      s.position.y = 1.8 + i * 0.34 + Math.sin(f / 14 + i * 1.3) * 0.06;
    }
    cam.layers.enable(NOINK);
    // slow push-in over the sentence (held shot still creeps)
    const u = Math.min(1, local / Math.max(1, sentenceDur(si)));
    const push = 0.5 * (u * u * (3 - 2 * u));
    const dir = V(shot.look[0] - shot.cam[0], 0, shot.look[2] - shot.cam[2]).normalize();
    cam.position.set(shot.cam[0] + dir.x * push, shot.cam[1], shot.cam[2] + dir.z * push);
    cam.up.set(0, 1, 0);
    cam.lookAt(V(...shot.look));
    cam.fov = shot.fov ?? 46; cam.near = 0.2; cam.far = 300;
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    // actors
    for (const a of this.actors) a.mesh.visible = false;
    shot.places.forEach((pl, i) => {
      const a = this.actors[i];
      a.r = this.pool.req(pl.key, 1080, 1800, 1.8, pl.draw);
      a.mesh.visible = true;
      const clap = si === 5 || (si === 4 && i > 0);
      const bob = clap ? Math.abs(Math.sin(f / 3.2 + i * 1.7)) * 0.09
                       : Math.sin(f / 11 + i * 2.1) * 0.028;
      a.mesh.position.set(pl.x, (pl.y ?? 0) + bob, pl.z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - pl.x, cam.position.z - pl.z),
        Math.sin(f / (clap ? 3.2 : 13) + i * 1.9) * (clap ? 0.035 : 0.012));
      a.mesh.scale.setScalar(pl.scale ?? 1);
    });
    this.pool.flush();
    for (const a of this.actors) if (a.mesh.visible) a.bind();
    return V(...shot.focus);
  }
}
