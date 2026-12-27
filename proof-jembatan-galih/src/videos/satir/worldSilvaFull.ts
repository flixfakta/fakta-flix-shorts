// Full Silva grammar proof (bos 2026-12-27 "Nice ini lebih baik, coba full
// render tapi tangan jangan angkat angkat mulu"): grammar proof diterapkan
// ke seluruh episode — kamera bergerak tiap shot, whip pan antar lokasi,
// foreground blur selalu ada, set miring 4 lapis, satu cahaya praktis
// terlihat per adegan, bukti = benda dipegang/diinsert (bukan papan
// melayang), caption kecil 1 kata, skala wide/insert/medium/close berani.
// TANGAN HEMAT: default semua tangan turun istirahat (hang). Angkat hanya
// beat penting: warga marah sebentar, ibu saat bertanya, Galih menunjuk
// peta; memegang kertas = tangan di kertas, bukan melambai. Tidak ada
// gestur per kata. Lipsync HANYA dialog ibu (f856-1000), narasi mulut
// semua tertutup termasuk Galih. Tanpa kebiasaan karakter, terdakwa anak
// tidak ditampilkan, pengeroyokan tidak diperagakan.
// Perbaikan framing (bos 2026-12-27 "kameranya terlalu deket, polisi yang
// didemosi tidak tampil, lebih banyak tulisan yang dipegang daripada
// karakter yang disebutkan"): kamera ditarik jauh (subjek utuh 40-55%
// frame + konteks set), Kapolresta & Kapolres tampil sebagai karakter
// aparat berbeda saat dicopot/demosi 5 & 7 tahun, karakter yang
// disebutkan jadi subjek utama, tulisan hanya pendukung kecil (kertas
// kecil di tangan bawah, papan/peta/kalender dikecilkan di latar).
// Perbaikan proporsi+tembus (bos 2026-12-27 "karakter kurang proporsional,
// masih ada yang tembus benda"): build "prop" semua tokoh (kepala 34%,
// torso/kaki/tangan seimbang, skala dewasa seragam), posisi digeser jauh
// dari meja-kursi/papan/peta/kalender/pintu, tokoh sebidang dipisah,
// figur foreground terpotong dihapus.
import * as THREE from "three";
import { lam, Kit, V } from "../bridge/build";
import { Actor, Pool } from "../bridge/cast";
import { LIGHTS } from "../bridge/lights";
import { TONE, CHAR, untone } from "../bridge/shade";
import { NOINK } from "../bridge/ink";
import { ctex, phTex, rep } from "../bridge/paint";
import { Pen, Expr, Outfit, INK } from "../bridge/toon";
import { drawGalih, drawPerson, armTo, WARGA } from "./castSatir";
import { signDraw, textPlane, glide } from "./hookV2";
import { fullWhipAt } from "./storySilvaFull";

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerp3 = (a: number[], b: number[], k: number): [number, number, number] =>
  [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

const APARAT: Outfit = { jacket: "#31497a", pants: "#232c42", boots: INK, hat: "cap", cap: "#1d2942", hair: "#17130f", buttons: "#ffd97a", skin: "#d9a06b", build: "prop" };
// Dua pejabat yang didemosi tampil sebagai karakter berbeda (bukan papan):
// Kapolresta = kekar, kumis hitam, papan bahu emas; Kapolres = lebih
// ramping, kumis abu, papan bahu perak. Tanpa nama orang asli.
const KAPOLRESTA: Outfit = { jacket: "#27396b", pants: "#1d2742", boots: INK, hat: "cap", cap: "#16233f", hair: "#17130f", buttons: "#ffd97a", skin: "#c99067", build: "stout", moustache: "#241a14" };
const KAPOLRES: Outfit = { jacket: "#3d4f78", pants: "#26304c", boots: INK, hat: "cap", cap: "#24365c", hair: "#3a3630", buttons: "#dfe6f0", skin: "#a8734a", moustache: "#6a6258", build: "prop" };
const IBU: Outfit = { jacket: "#8a5aa8", pants: "#3e3448", boots: INK, hat: null, dress: "#a34d8a", skin: "#e0aa76", build: "prop" };

/** kertas KECIL pendukung di tangan bawah (bos: tulisan jangan mendominasi;
 *  kata-kata dibawa caption). Tangan diam memegang, tidak diangkat. */
const smallPaper = (p: Pen, lines: string[], col = "#c0353a") => {
  const g = p.g; g.save(); g.translate(445, 769); g.rotate(0.1);
  const q = new Pen(g);
  q.poly([[-42, -100], [42, -100], [42, 18], [-42, 18]], "#fffdf4", 5);
  g.textAlign = "center"; g.fillStyle = col;
  lines.forEach((ln, i) => {
    const fs = ln.length > 7 ? 14.5 : ln.length > 6 ? 16 : 19;
    g.font = `900 ${fs}px Arial, sans-serif`;
    g.fillText(ln, 0, -58 + i * 28);
  });
  g.restore(); p.dot(445, 769, 12);
};
/** tanda pangkat pejabat: papan bahu + lencana dada; sesudah demosi
 *  papan bahu jadi kusam (pangkat turun terlihat di badan, bukan papan). */
const officerMarks = (p: Pen, col: string, demoted: boolean) => {
  const c = demoted ? "#7d8494" : col;
  for (const sd of [-1, 1]) {
    const x0 = 300 + sd * 82, x1 = 300 + sd * 138;
    p.poly([[x0, 542], [x1, 558], [x1, 582], [x0, 566]], c, 4);
  }
  p.ell(362, 632, 16, 19, c, 4);
  p.poly([[228, 626], [284, 626], [284, 642], [228, 642]], demoted ? "#7d8494" : "#f2d492", 3.5);
};

type Place = { id: string; key: string; draw: (p: Pen) => void; x: number; z: number; scale: number; rotZ?: number };
type CamKey = { from: number[]; to: number[]; lookFrom: number[]; lookTo: number[]; fovFrom: number; fovTo: number };
type Shot = { cam: CamKey; u: number; show: string; places: Place[]; focus: [number, number, number] };

const tint = (key: string, tex: "clay_plaster" | "wood_planks" | "park_dirt" | "leafy_grass",
  c: [number, number, number], rx = 3, ry = 1.6) =>
  lam(key, () => ({ map: rep(phTex(tex), rx, ry), color: new THREE.Color(c[0], c[1], c[2]) }));
const solid = (key: string, color: string) => lam(key, () => ({ color }));

export class SilvaFullWorld {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private blobs: THREE.Mesh[] = [];
  private sun: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;
  private groups: Record<string, THREE.Group> = {};
  private nameplate!: THREE.Group;
  private doorL!: THREE.Mesh; private doorR!: THREE.Mesh;
  private lightSlit!: THREE.Mesh;
  private queueA!: THREE.Group; private queueB!: THREE.Group;

  constructor(kit: Kit) {
    void kit;
    const R = this.root;
    const skyMat = new THREE.ShaderMaterial({
      uniforms: { top: { value: untone("#2c4470") }, mid: { value: untone("#5d7ba8") }, hor: { value: untone("#e8b07a") } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 top, mid, hor; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(hor, mid, smoothstep(-0.02, 0.22, el));
          c = mix(c, top, smoothstep(0.2, 0.65, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), skyMat);
    sky.renderOrder = -1; sky.frustumCulled = false; sky.layers.set(NOINK);
    R.add(sky);
    const L = LIGHTS.day;
    this.hemi = new THREE.HemisphereLight("#8fb0e0", "#3a3a4a", L.hemiI * 0.75);
    this.sun = new THREE.DirectionalLight("#ffb36b", L.sunI * 0.85);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = -17; sc.right = 17; sc.top = 17; sc.bottom = -17; sc.near = 1; sc.far = 90;
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias;
    R.add(this.hemi, this.sun, this.sun.target);

    const blobTex = ctex("blobSilvaFull", 128, 128, (g) => {
      const gr = g.createRadialGradient(64, 64, 8, 64, 64, 62);
      gr.addColorStop(0, "rgba(16,16,34,0.66)"); gr.addColorStop(1, "rgba(16,16,34,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    });
    for (let i = 0; i < 10; i++) {
      this.actors.push(new Actor(R));
      const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5),
        new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
      blob.rotation.x = -Math.PI / 2; blob.position.y = 0.035;
      blob.layers.set(NOINK); blob.renderOrder = 0.5; blob.visible = false;
      this.blobs.push(blob); R.add(blob);
    }
    this.buildJalan();
    this.buildPers();
    this.buildKelas();
    this.buildKantor();
    this.buildSidang();
    this.buildKalender();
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
  /** cahaya praktis terlihat: bohlam emissive >1 (bloom) + halo + point light */
  private practicalLamp(parent: THREE.Object3D, x: number, y: number, z: number, r = 0.22) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.3, 1.15) }));
    bulb.position.set(x, y, z); bulb.layers.set(NOINK); parent.add(bulb);
    const glowTex = ctex("lampGlowFull", 128, 128, (g) => {
      const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
      gr.addColorStop(0, "rgba(255,196,110,0.85)"); gr.addColorStop(0.4, "rgba(255,170,80,0.32)");
      gr.addColorStop(1, "rgba(255,160,70,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    });
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(r * 7, r * 7),
      new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false }));
    glow.position.set(x, y, z); glow.layers.set(NOINK); glow.renderOrder = 2;
    glow.name = "lampGlow"; parent.add(glow);
    const pl = new THREE.PointLight("#ffb36b", 55, 20, 1.8);
    pl.position.set(x, y, z + 0.4); parent.add(pl);
    return bulb;
  }
  /** ruangan miring: dinding belakang diputar, dinding samping, lantai diagonal */
  private room(parent: THREE.Object3D, key: string, wall: [number, number, number],
    floor: [number, number, number], floorTex: "wood_planks" | "clay_plaster", ry: number) {
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(70, 44),
      tint(`${key}Floor`, floorTex, floor, 16, 11));
    fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, 5); fl.receiveShadow = true; parent.add(fl);
    const back = new THREE.Group(); back.position.set(0.4, 0, -4.6); back.rotation.y = ry; parent.add(back);
    this.box(back, 30, 16, 0.4, tint(`${key}Wall`, "clay_plaster", wall, 3, 1.6), 0, 8, 0);
    this.box(back, 30, 1.7, 0.46, tint(`${key}Low`, "clay_plaster",
      [wall[0] * 0.55, wall[1] * 0.55, wall[2] * 0.6], 3, 0.8), 0, 0.85, 0.03);
    const side = new THREE.Group(); side.position.set(ry > 0 ? -8.5 : 8.5, 0, -1); side.rotation.y = ry > 0 ? 1.15 : -1.15; parent.add(side);
    this.box(side, 18, 16, 0.4, tint(`${key}Side`, "clay_plaster",
      [wall[0] * 0.8, wall[1] * 0.8, wall[2] * 0.85], 3, 1.6), 0, 8, 0);
    return back;
  }
  private buildJalan() {
    const g = new THREE.Group(); this.root.add(g); this.groups.jalan = g;
    const tint = (key: string, tex: "clay_plaster" | "wood_planks" | "park_dirt" | "leafy_grass",
      c: [number, number, number], rx = 3, ry = 1.6) =>
      lam(key, () => ({ map: rep(phTex(tex), rx, ry), color: new THREE.Color(c[0], c[1], c[2]) }));
    const solid = (key: string, color: string) => lam(key, () => ({ color }));
    const woodDark = tint("fullWoodDark", "wood_planks", [0.42, 0.3, 0.22], 1.4, 1);
    const paper = solid("fullPaper", "#fff6df");

    // lapis 1 foreground: aspal gelap diagonal + garis jalan miring + trotoar
    const road = new THREE.Mesh(new THREE.PlaneGeometry(70, 44),
      tint("fullRoad", "park_dirt", [0.24, 0.3, 0.46], 16, 11));
    road.rotation.x = -Math.PI / 2; road.position.set(0, 0, 5); road.receiveShadow = true; g.add(road);
    for (let i = -4; i <= 4; i++)
      this.box(g, 1.7, 0.02, 0.26, paper, i * 2.7 - 1.5, 0.02, 3.4 - i * 0.55, 0.42);
    this.box(g, 40, 0.16, 2.4, tint("fullWalk", "clay_plaster", [0.72, 0.74, 0.8], 10, 1), 0, 0.08, -2.9, 0.1);
    // kerucut foreground kiri bawah (blur DOF)
    this.cyl(g, 0.07, 0.4, 1.0, solid("fullCone", "#e06a24"), -2.9, 0.5, 5.6);
    this.cyl(g, 0.23, 0.3, 0.22, paper, -2.9, 0.52, 5.6);
    // rumput tepi kanan foreground
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(16, 5),
      tint("fullGrass", "leafy_grass", [0.4, 0.62, 0.4], 8, 1.4));
    grass.rotation.x = -Math.PI / 2.15; grass.rotation.z = 0.3;
    grass.position.set(6.5, -0.4, 7.5); g.add(grass);

    // lapis 3: gerbang besi kantor MIRING 0.38 rad + pilar + pohon
    const gate = new THREE.Group(); gate.position.set(0.6, 0, -4.6); gate.rotation.y = 0.38; g.add(gate);
    const iron = solid("fullIron", "#2c3442");
    for (let i = 0; i <= 18; i++)
      this.cyl(gate, 0.05, 0.05, 3.3, iron, -7.2 + i * 0.8, 2.05, 0);
    this.box(gate, 15, 0.15, 0.15, iron, 0, 3.65, 0);
    this.box(gate, 15, 0.15, 0.15, iron, 0, 1.15, 0);
    for (const sx of [-4.4, 4.4]) {
      this.box(gate, 0.95, 4.6, 0.95, tint("fullPillar", "clay_plaster", [0.85, 0.74, 0.62], 1, 2.2), sx, 2.3, 0);
      this.ball(gate, 0.36, solid("fullGold", "#d9c27a"), sx, 4.85, 0);
    }
    // papan nama kantor di gerbang (benda dunia, satu-satunya teks set)
    const sign = textPlane("fullKantorSign", 3.6, 0.8, signDraw(["KANTOR APARAT"], "#22304d", "#f2d492", 96));
    sign.position.set(0, 4.35, 0.12); gate.add(sign);
    for (const [tx, tz, ts] of [[-5.6, -3.2, 1.15], [6.2, -4.4, 1.35], [-8.5, -6.5, 1.6]] as const) {
      this.cyl(g, 0.18 * ts, 0.27 * ts, 2.8 * ts, woodDark, tx, 1.4 * ts, tz);
      this.ball(g, 1.35 * ts, solid("fullTree", "#3d6a42"), tx, 3.9 * ts, tz, 0.95);
      this.ball(g, 0.95 * ts, solid("fullTree2", "#4d7d4c"), tx + 0.8 * ts, 4.7 * ts, tz, 0.95);
    }
    // lapis 4: gedung jauh miring beragam, jendela menyala hangat
    const bCols: [number, number, number][] = [[0.62, 0.55, 0.52], [0.45, 0.55, 0.78], [0.66, 0.5, 0.46], [0.5, 0.64, 0.58], [0.58, 0.52, 0.72]];
    [[-8.5, 9, 3.8, 0.3], [-4.2, 12, 3.2, -0.18], [0.2, 7.5, 3.6, 0.22], [4.4, 10.5, 3, -0.3], [8.6, 8.5, 3.8, 0.16]]
      .forEach(([bx, bh, bw, ry], bi) => {
        const b = new THREE.Group(); b.position.set(bx, 0, -12.5); b.rotation.y = ry; g.add(b);
        this.box(b, bw, bh, 2.2, tint(`fullBld${bi}`, "clay_plaster", bCols[bi], 1.4, 2.6), 0, bh / 2, 0);
        this.box(b, bw + 0.5, 0.4, 2.7, woodDark, 0, bh + 0.2, 0);
        for (let wy = 1.8; wy < bh - 0.9; wy += 1.8)
          for (let wx = -bw / 2 + 0.6; wx < bw / 2 - 0.3; wx += 1.0) {
            const lit = (Math.round(wy * 3 + wx * 7 + bi) % 3) !== 0;
            const win = this.box(b, 0.55, 0.75, 0.08,
              lit ? new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.12, 0.62) })
                  : solid("fullWinDark", "#33415e"), wx, wy, 1.14);
            if (lit) win.layers.set(NOINK);
          }
      });
    // cahaya praktis: lampu jalan kanan, bohlam terlihat + halo
    this.cyl(g, 0.07, 0.1, 5.6, iron, 3.6, 2.8, -1.6);
    this.cyl(g, 0.05, 0.05, 1.7, iron, 2.95, 5.55, -1.6, Math.PI / 2.25);
    this.box(g, 0.55, 0.18, 0.4, iron, 2.35, 5.72, -1.6);
    this.practicalLamp(g, 2.35, 5.5, -1.6, 0.24);
    // lampu jalan kedua jauh kiri (kedalaman)
    this.cyl(g, 0.07, 0.1, 5.6, iron, -7.6, 2.8, -6.8);
    this.practicalLamp(g, -7.6, 5.65, -6.8, 0.2);
  }

  private buildPers() {
    const g = new THREE.Group(); this.root.add(g); this.groups.pers = g;
    const tint = (key: string, tex: "clay_plaster" | "wood_planks" | "park_dirt",
      c: [number, number, number], rx = 3, ry = 1.6) =>
      lam(key, () => ({ map: rep(phTex(tex), rx, ry), color: new THREE.Color(c[0], c[1], c[2]) }));
    const solid = (key: string, color: string) => lam(key, () => ({ color }));
    const woodDark = tint("fullWoodDark2", "wood_planks", [0.4, 0.29, 0.21], 1.4, 1);
    // lantai karpet merah gelap (foreground bawah)
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 40),
      tint("fullCarpet", "clay_plaster", [0.5, 0.2, 0.24], 14, 10));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 5); floor.receiveShadow = true; g.add(floor);
    // backdrop navy MIRING + logo titik + tirai samping
    const back = new THREE.Group(); back.position.set(0.4, 0, -4.2); back.rotation.y = -0.3; g.add(back);
    this.box(back, 17, 11, 0.4, tint("fullBackdrop", "clay_plaster", [0.2, 0.3, 0.72], 3, 1.8), 0, 5.5, 0);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) {
      const d = new THREE.Mesh(new THREE.CircleGeometry(0.22, 20),
        solid(r % 2 ? "fullLogoGold" : "fullLogoPale", r % 2 ? "#8a7434" : "#5d7396"));
      d.position.set(-5.2 + c * 1.3, 3.1 + r * 1.45, 0.24); back.add(d);
    }
    const banner = textPlane("fullPersBanner", 3.4, 0.74, signDraw(["KONFERENSI PERS"], "#22304d", "#f2d492", 84));
    banner.position.set(0.2, 6.35, 0.26); back.add(banner);
    for (const sx of [-5.4, 6.2])
      this.box(g, 1.3, 10.5, 0.4, solid("fullCurtain", "#18263f"), sx, 4.9, -3.4, sx < 0 ? 0.45 : -0.45);
    // meja pers miring + mikrofon (benda dunia)
    const table = new THREE.Group(); table.position.set(0.3, 0, -1.5); table.rotation.y = 0.16; g.add(table);
    this.box(table, 6.8, 0.22, 1.6, woodDark, 0, 1.55, 0);
    this.box(table, 6.8, 1.45, 0.24, solid("fullTableFront", "#22304d"), 0, 0.8, 0.68);
    for (const mx of [-2.6, 0.0, 2.3]) {
      this.cyl(table, 0.035, 0.035, 0.95, solid("fullMicStem", "#20242e"), mx, 2.1, 0.25, 0.18);
      this.ball(table, 0.19, solid("fullMicHead", "#c0353a"), mx + 0.09, 2.62, 0.25);
      this.box(table, 0.36, 0.32, 0.36, solid("fullMicBox", "#fff6df"), mx + 0.04, 2.2, 0.25);
    }
    // cahaya praktis: lampu studio kiri terlihat + halo; kanan redup
    for (const [sx, on] of [[-4.3, true], [4.9, false]] as const) {
      this.cyl(g, 0.05, 0.05, 3.9, solid("fullStand", "#20242e"), sx, 1.95, -2.2);
      this.box(g, 0.78, 0.78, 0.5, solid("fullLampBox", "#20242e"), sx, 4.25, -2.2, sx < 0 ? 0.5 : -0.5);
      if (on) this.practicalLamp(g, sx + 0.28, 4.25, -1.95, 0.3);
      else {
        const face = new THREE.Mesh(new THREE.CircleGeometry(0.27, 20), solid("fullLampOff", "#5d6d86"));
        face.position.set(sx - 0.24, 4.25, -1.98); face.rotation.y = -0.5; g.add(face);
      }
    }
    // kamera tripod foreground kanan tepi (blur)
    const camBody = solid("fullCamBody", "#171c26");
    this.box(g, 0.62, 0.48, 0.95, camBody, 3.1, 1.9, 5.4, -0.3);
    this.cyl(g, 0.15, 0.19, 0.45, solid("fullCamLens", "#39435a"), 2.95, 1.9, 4.85, 0, Math.PI / 2);
    for (const [lx, rz] of [[-0.34, 0.34], [0.34, -0.34], [0, 0]] as const)
      this.cyl(g, 0.04, 0.04, 1.9, camBody, 3.1 + lx * 0.6, 0.85, 5.4, rz);
    const rec = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.3, 0.3) }));
    rec.position.set(3.32, 2.2, 5.85); rec.layers.set(NOINK); g.add(rec);
  }

  private buildKelas() {
    const g = new THREE.Group(); this.root.add(g); this.groups.kelas = g;
    const wood = tint("fullWood", "wood_planks", [0.62, 0.44, 0.3], 1.4, 1);
    const woodDark = tint("fullWoodDark", "wood_planks", [0.4, 0.29, 0.21], 1.4, 1);
    const paper = solid("fullPaper", "#fff6df");
    const back = this.room(g, "fullKelas", [0.5, 0.78, 0.58], [0.9, 0.82, 0.66], "clay_plaster", 0.34);
    // papan tulis miring + jendela cahaya sore + jam
    const board = textPlane("fullPapanTulis", 4.4, 1.75, signDraw(["KELAS XII"], "#2e4a3e", "#e8f0e4", 150));
    board.position.set(-0.15, 5.3, 0.28); back.add(board);
    for (const wx of [3.9, -4.9]) {
      const win = this.box(back, 1.8, 3.6, 0.14,
        new THREE.MeshBasicMaterial({ color: new THREE.Color(1.45, 1.12, 0.68) }), wx, 5.0, 0.26);
      win.layers.set(NOINK);
      this.box(back, 2.05, 0.2, 0.24, woodDark, wx, 6.9, 0.28);
      this.box(back, 0.16, 3.6, 0.24, woodDark, wx, 5.0, 0.28);
      this.box(back, 1.8, 0.14, 0.24, woodDark, wx, 5.0, 0.28);
    }
    // bendera kecil + rak buku samping
    this.box(back, 1.0, 0.32, 0.06, solid("fullRed", "#b02a30"), 2.2, 7.5, 0.28);
    this.box(back, 1.0, 0.32, 0.06, paper, 2.2, 7.18, 0.28);
    const shelf = new THREE.Group(); shelf.position.set(4.6, 0, -3.2); shelf.rotation.y = -0.5; g.add(shelf);
    this.box(shelf, 1.6, 4.4, 0.55, woodDark, 0, 2.2, 0);
    const cols = ["#b02a30", "#2e5a7a", "#c9a24a", "#4d7a45", "#7d4a6e", "#e0d6c0"];
    for (let r = 0; r < 4; r++) for (let i = 0; i < 5; i++)
      this.box(shelf, 0.18, 0.72, 0.42, solid(`fullBook${(r * 5 + i) % 6}`, cols[(r * 5 + i) % 6]),
        -0.5 + i * 0.25, 1.0 + r * 1.02, 0.08);
    // deret meja-kursi miring; SATU kursi kosong besar foreground tengah
    const chairDesk = (x: number, z: number, s: number, ry: number) => {
      const d = new THREE.Group(); d.position.set(x, 0, z); d.scale.setScalar(s); d.rotation.y = ry; g.add(d);
      this.box(d, 1.6, 0.13, 0.9, wood, 0.55, 1.05, 0.3);
      for (const [lx, lz] of [[-0.15, 0.0], [1.25, 0.0], [-0.15, 0.62], [1.25, 0.62]] as const)
        this.box(d, 0.11, 1.02, 0.11, woodDark, lx, 0.51, lz);
      this.box(d, 1.1, 0.12, 0.95, wood, -0.75, 0.64, -0.15);       // dudukan kursi kosong
      for (const [lx, lz] of [[-1.22, -0.55], [-0.28, -0.55], [-1.22, 0.25], [-0.28, 0.25]] as const)
        this.box(d, 0.11, 0.64, 0.11, woodDark, lx, 0.32, lz);
      this.box(d, 1.1, 0.9, 0.11, wood, -0.75, 1.32, -0.6);          // sandaran
      this.box(d, 0.85, 0.17, 0.07, paper, 0.55, 1.16, 0.28);       // kertas di meja
      return d;
    };
    chairDesk(-1.15, 1.55, 1.45, 0.3);                               // kursi kosong subjek hook
    chairDesk(-3.6, -0.9, 1.0, 0.42); chairDesk(4.7, -1.9, 1.0, 0.2);
    chairDesk(-5.8, -2.8, 0.85, 0.5); chairDesk(5.9, -3.0, 0.85, 0.12);
    chairDesk(-4.9, 5.4, 1.55, 0.55);                                 // foreground blur tepi kiri
    // cahaya praktis: bohlam gantung kelas
    this.cyl(g, 0.03, 0.03, 2.2, solid("fullIron", "#2c3442"), 1.9, 7.6, -0.6);
    this.cyl(g, 0.42, 0.14, 0.4, solid("fullShade", "#2e4a3e"), 1.9, 6.55, -0.6);
    this.practicalLamp(g, 1.9, 6.32, -0.6, 0.2);
    // tanaman pot foreground kanan
    this.cyl(g, 0.36, 0.27, 0.6, solid("fullPot", "#a85b3a"), 3.5, 0.3, 4.6);
    this.ball(g, 0.62, solid("fullLeaf", "#4d7a45"), 3.5, 1.15, 4.6, 0.9);
  }

  private buildKantor() {
    const g = new THREE.Group(); this.root.add(g); this.groups.kantor = g;
    const wood = tint("fullWood2", "wood_planks", [0.6, 0.43, 0.29], 1.4, 1);
    const woodDark = tint("fullWoodDark2", "wood_planks", [0.38, 0.27, 0.2], 1.4, 1);
    const paper = solid("fullPaper2", "#fff6df");
    const back = this.room(g, "fullKantor", [0.98, 0.82, 0.58], [0.72, 0.54, 0.38], "wood_planks", -0.32);
    // lemari arsip + bendera + piagam di dinding miring
    const cab = new THREE.Group(); cab.position.set(4.9, 0, -3.4); cab.rotation.y = -0.55; g.add(cab);
    this.box(cab, 1.5, 4.3, 0.7, solid("fullCabinet", "#6d7a72"), 0, 2.15, 0);
    for (let r = 0; r < 4; r++) {
      this.box(cab, 1.28, 0.06, 0.06, solid("fullCabLine", "#46524a"), 0, 1.0 + r * 0.98, 0.38);
      this.box(cab, 0.42, 0.08, 0.07, solid("fullGold", "#d9c27a"), 0, 1.38 + r * 0.98, 0.38);
    }
    this.box(back, 1.35, 1.0, 0.1, solid("fullGold2", "#d9c27a"), -3.6, 7.0, 0.28);
    this.box(back, 1.16, 0.84, 0.12, paper, -3.6, 7.0, 0.29);
    const sign = textPlane("fullKantorSign", 3.8, 0.88, signDraw(["KANTOR APARAT"], "#22304d", "#f2d492", 92));
    sign.position.set(0.3, 6.7, 0.28); back.add(sign);
    // papan nama jabatan yang jatuh saat "dicopot"
    this.nameplate = new THREE.Group(); this.nameplate.position.set(3.55, 4.55, -3.85); g.add(this.nameplate);
    const plate = textPlane("fullNameplate", 2.3, 0.68, signDraw(["KEPALA KANTOR"], "#d9c27a", "#241726", 102));
    this.nameplate.add(plate);
    this.box(this.nameplate, 2.5, 0.14, 0.1, woodDark, 0, 0.42, -0.05);
    // meja kantor miring foreground + buku undang-undang besar di atasnya (insert)
    const desk = new THREE.Group(); desk.position.set(-3.7, 0, -1.0); desk.rotation.y = 0.34; g.add(desk);
    this.box(desk, 4.6, 0.22, 1.9, woodDark, 0, 1.5, 0);
    this.box(desk, 4.6, 1.42, 0.26, wood, 0, 0.76, 0.82);
    this.box(desk, 0.95, 0.58, 0.6, solid("fullMonitor", "#2c3442"), -1.5, 1.92, -0.25);
    const bk = new THREE.Group(); bk.position.set(0.85, 1.62, 0.25); bk.scale.setScalar(0.52); bk.rotation.set(-0.32, -0.2, 0); desk.add(bk);
    this.box(bk, 1.35, 1.95, 0.36, solid("fullBookNavy", "#2e3d5c"), 0, 1.05, 0);
    const bkSign = textPlane("fullBukuUU", 1.22, 1.75, signDraw(["UNDANG-", "UNDANG"], "#2e3d5c", "#f2d492", 150));
    bkSign.position.set(0, 1.05, 0.24); bk.add(bkSign);
    this.box(bk, 0.24, 1.1, 0.08, solid("fullRed2", "#b02a30"), 0.72, 0.25, 0.24);
    // papan antre urutan: JADWAL di depan, KEADILAN di belakang (fisik, miring)
    const mkQueue = (lines: string[], bg: string, fg: string, x: number, z: number, ry: number) => {
      const q = new THREE.Group(); q.position.set(x, 0, z); q.rotation.y = ry; g.add(q);
      this.cyl(q, 0.06, 0.08, 2.6, woodDark, 0, 1.3, 0);
      this.cyl(q, 0.55, 0.65, 0.22, woodDark, 0, 0.11, 0);
      const s = textPlane(`fullQueue${lines[0]}`, 2.0, 0.82, signDraw(lines, bg, fg, 118));
      s.position.set(0, 3.0, 0.1); q.add(s);
      return q;
    };
    this.queueA = mkQueue(["JADWAL UJIAN"], "#fff6df", "#b02a30", -1.7, -2.7, 0.3);
    this.queueB = mkQueue(["KEADILAN"], "#5d6d86", "#dfe6f0", 1.85, -3.6, -0.22);
    // peta Malang->Surabaya di easel miring
    const mapDraw = (cv: CanvasRenderingContext2D, W: number, H: number) => {
      cv.fillStyle = "#eef0e2"; cv.fillRect(0, 0, W, H);
      cv.strokeStyle = "#8aa87a"; cv.lineWidth = 26;
      cv.beginPath(); cv.moveTo(60, H - 80); cv.bezierCurveTo(W * 0.3, H * 0.45, W * 0.6, H * 0.75, W - 90, 130); cv.stroke();
      cv.strokeStyle = "#b02a30"; cv.lineWidth = 14; cv.setLineDash([34, 22]);
      cv.beginPath(); cv.moveTo(150, H - 150); cv.quadraticCurveTo(W / 2, H * 0.25, W - 170, 190); cv.stroke();
      cv.setLineDash([]);
      for (const [x, y] of [[150, H - 150], [W - 170, 190]] as const) {
        cv.fillStyle = "#b02a30"; cv.beginPath(); cv.arc(x, y, 30, 0, 7); cv.fill();
        cv.fillStyle = "#ffffff"; cv.beginPath(); cv.arc(x, y, 13, 0, 7); cv.fill();
      }
      cv.fillStyle = "#241726"; cv.textAlign = "center"; cv.font = "900 78px Arial, sans-serif";
      cv.fillText("MALANG", 275, H - 215); cv.fillText("SURABAYA", W - 245, 105);
    };
    const easel = new THREE.Group(); easel.position.set(1.85, 0, -2.5); easel.rotation.y = 0.26; g.add(easel);
    easel.name = "petaEasel";
    const map = textPlane("fullPeta", 3.7, 2.45, mapDraw); map.position.set(0, 3.15, 0.12); easel.add(map);
    this.box(easel, 3.95, 2.7, 0.16, woodDark, 0, 3.15, 0);
    for (const lx of [-1.5, 1.5]) this.cyl(easel, 0.06, 0.06, 2.1, woodDark, lx, 0.85, -0.25, lx < 0 ? 0.22 : -0.22);
    // cahaya praktis: lampu meja hijau menyala
    this.cyl(g, 0.05, 0.08, 1.5, solid("fullIron2", "#2c3442"), -4.85, 2.25, 0.1, 0.3);
    this.cyl(g, 0.16, 0.5, 0.45, solid("fullShade2", "#2e6a4a"), -4.63, 3.05, 0.1);
    this.practicalLamp(g, -4.63, 2.86, 0.1, 0.17);
    // tumpukan berkas foreground kanan blur
    for (let i = 0; i < 4; i++)
      this.box(g, 1.5, 0.34, 1.1, i % 2 ? paper : solid("fullFolder", "#7a2436"),
        3.3 + (i % 2) * 0.14, 0.2 + i * 0.36, 4.7, 0.4 - i * 0.12);
  }

  private buildSidang() {
    const g = new THREE.Group(); this.root.add(g); this.groups.sidang = g;
    const wood = tint("fullWood3", "wood_planks", [0.56, 0.4, 0.27], 1.4, 1);
    const woodDark = tint("fullWoodDark3", "wood_planks", [0.34, 0.24, 0.17], 1.4, 1);
    const back = this.room(g, "fullSidang", [0.5, 0.36, 0.26], [0.62, 0.46, 0.32], "wood_planks", 0.3);
    for (let i = -5; i <= 5; i++)
      this.box(back, 0.16, 9.0, 0.12, woodDark, i * 1.85, 4.5, 0.28);
    // kolom + lampu dinding praktis
    for (const sx of [-4.4, 4.4]) {
      this.cyl(g, 0.44, 0.5, 9.2, tint("fullColumn", "clay_plaster", [0.95, 0.85, 0.68], 1, 3), sx, 4.6, -3.1);
      this.box(g, 1.2, 0.42, 1.2, woodDark, sx, 8.7, -3.1);
      this.box(g, 1.2, 0.52, 1.2, woodDark, sx, 0.26, -3.1);
    }
    this.practicalLamp(g, -4.35, 6.4, -2.45, 0.19);
    this.practicalLamp(g, 4.35, 6.4, -2.45, 0.19);
    // pintu sidang besar miring + tanda TERTUTUP di pintu + celah cahaya
    const door = new THREE.Group(); door.position.set(0.35, 0, -3.55); door.rotation.y = 0.3; g.add(door);
    this.box(door, 5.6, 7.0, 0.38, woodDark, 0, 3.5, 0);
    this.doorL = this.box(door, 2.45, 6.4, 0.24, wood, -1.25, 3.2, 0.24);
    this.doorR = this.box(door, 2.45, 6.4, 0.24, wood, 1.25, 3.2, 0.24);
    for (const dx of [-1.25, 1.25]) for (const py of [1.7, 3.6, 5.3])
      this.box(door, 1.75, 1.35, 0.12, woodDark, dx, py, 0.4);
    for (const dx of [-0.3, 0.3]) {
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), solid("fullGold3", "#d9c27a"));
      knob.position.set(dx, 3.2, 0.52); knob.castShadow = true; door.add(knob);
    }
    const sign = textPlane("fullSidangSign", 3.9, 0.85, signDraw(["RUANG SIDANG"], "#22304d", "#f2d492", 88));
    sign.position.set(0, 7.65, 0.3); door.add(sign);
    const closed = textPlane("fullTertutup", 2.2, 0.78, signDraw(["TERTUTUP"], "#b02a30", "#ffffff", 138));
    closed.position.set(0, 6.15, 0.46); door.add(closed);
    this.lightSlit = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 6.4),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.0, 1.2), transparent: true, opacity: 0 }));
    this.lightSlit.position.set(0, 3.2, 0.3); this.lightSlit.layers.set(NOINK); door.add(this.lightSlit);
    // karpet merah lorong diagonal + bangku penonton foreground blur
    this.box(g, 3.3, 0.03, 17, solid("fullAisle", "#7e2430"), -0.4, 0.02, 1.6, 0.16);
    for (const [sx, ry] of [[-3.2, 0.4], [3.3, -0.35]] as const) {
      const bench = new THREE.Group(); bench.position.set(sx, 0, 5.1); bench.rotation.y = ry; g.add(bench);
      this.box(bench, 2.1, 0.8, 0.24, woodDark, 0, 1.0, 0);
      this.box(bench, 2.1, 0.16, 0.78, wood, 0, 0.58, 0.36);
      this.box(bench, 0.18, 0.58, 0.66, woodDark, -0.9, 0.29, 0.36);
      this.box(bench, 0.18, 0.58, 0.66, woodDark, 0.9, 0.29, 0.36);
    }
  }

  private buildKalender() {
    const g = new THREE.Group(); this.root.add(g); this.groups.kalender = g;
    const woodDark = tint("fullWoodDark4", "wood_planks", [0.38, 0.27, 0.2], 1.4, 1);
    const back = this.room(g, "fullKalender", [0.56, 0.74, 1.02], [0.88, 0.9, 0.92], "clay_plaster", -0.34);
    for (const wx of [4.3, -4.3]) {
      const win = this.box(back, 2.0, 4.2, 0.14,
        new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 1.18, 0.92) }), wx, 5.3, 0.26);
      win.layers.set(NOINK);
      this.box(back, 0.18, 4.2, 0.24, solid("fullWinBlue", "#46617e"), wx, 5.3, 0.28);
      this.box(back, 2.0, 0.16, 0.24, solid("fullWinBlue2", "#46617e"), wx, 5.3, 0.28);
    }
    // kalender besar miring, tanggal 7 dilingkari (insert)
    const calDraw = (cv: CanvasRenderingContext2D, W: number, H: number) => {
      cv.fillStyle = "#fffdf4"; cv.fillRect(0, 0, W, H);
      cv.fillStyle = "#b02a30"; cv.fillRect(0, 0, W, 150);
      cv.fillStyle = "#ffffff"; cv.textAlign = "center";
      cv.font = "900 96px Arial, sans-serif"; cv.fillText("JANUARI 2027", W / 2, 108);
      cv.fillStyle = "#241726"; cv.font = "700 74px Arial, sans-serif";
      let n = 1;
      for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) {
        if (n > 31) break;
        const x = 95 + c * 138, y = 270 + r * 128;
        cv.fillText(String(n), x, y);
        if (n === 7) {
          cv.strokeStyle = "#b02a30"; cv.lineWidth = 13;
          cv.beginPath(); cv.ellipse(x, y - 26, 62, 52, -0.08, 0, 7); cv.stroke();
        }
        n++;
      }
    };
    const cal = new THREE.Group(); cal.position.set(1.35, 0, -2.85); cal.rotation.y = -0.24; g.add(cal);
    const calPlane = textPlane("fullKalender", 3.3, 2.95, calDraw);
    calPlane.position.set(0, 3.5, 0.14); cal.add(calPlane);
    this.box(cal, 3.55, 3.2, 0.18, woodDark, 0, 3.5, 0);
    for (const lx of [-1.45, 1.45]) this.cyl(cal, 0.06, 0.06, 2.0, woodDark, lx, 0.8, -0.2, lx < 0 ? 0.2 : -0.2);
    // bangku tunggu miring + tanaman foreground + jam
    for (const [sx, ry] of [[-3.4, 0.45], [3.5, -0.4]] as const) {
      const bench = new THREE.Group(); bench.position.set(sx, 0, 3.9); bench.rotation.y = ry; g.add(bench);
      this.box(bench, 2.2, 0.18, 0.72, solid("fullBench", "#46617e"), 0, 0.82, 0);
      this.box(bench, 2.2, 0.72, 0.16, solid("fullBench2", "#46617e"), 0, 1.32, -0.32);
      this.box(bench, 0.16, 0.82, 0.6, solid("fullNavy", "#22304d"), -0.92, 0.41, 0);
      this.box(bench, 0.16, 0.82, 0.6, solid("fullNavy2", "#22304d"), 0.92, 0.41, 0);
    }
    this.cyl(g, 0.4, 0.3, 0.68, solid("fullPot2", "#a85b3a"), -3.1, 0.34, 5.6);
    this.ball(g, 0.72, solid("fullLeaf2", "#4d7a45"), -3.1, 1.35, 5.6, 0.9);
    // cahaya praktis: bohlam gantung lobi
    this.cyl(g, 0.03, 0.03, 2.4, solid("fullIron3", "#2c3442"), 2.4, 7.7, -0.4);
    this.cyl(g, 0.46, 0.15, 0.42, solid("fullShade3", "#46617e"), 2.4, 6.55, -0.4);
    this.practicalLamp(g, 2.4, 6.32, -0.4, 0.2);
  }

  // ---- shot grammar full: kamera tidak pernah diam, tangan hemat ----
  private shot(f: number): Shot {
    // lipsync HANYA dialog ibu f856-1000; narasi semua mulut tertutup
    const talkIbu = f >= 856 && f <= 1000
      ? Math.round((0.45 + 0.55 * Math.abs(Math.sin((f - 856) * 0.85))) * 4) / 4 : 0;
    // gestur hemat: raise hanya jendela beat penting, selebihnya rest
    const ibuRaise = f >= 856 && f < 922;          // ibu bertanya "kalau tidak viral"
    const wargaRaise = f >= 608 && f < 645;        // publik marah sebentar
    const galihPoint = f >= 1421 && f < 1470;      // menunjuk Surabaya di peta
    // Framing baru (bos 2026-12-27): kamera jauh, subjek utama utuh
    // ~40-55% tinggi frame dengan konteks set; karakter yang disebutkan
    // jadi subjek, tulisan hanya kertas kecil di tangan bawah / papan
    // kecil di latar. Skala subjek 1.55-1.72, pendamping 1.42-1.58,
    // foreground tepi x ±2.6 z 3.6 (blur, tidak menutup subjek).
    const galih = (expr: Expr, x: number, z: number, scale: number, look = -0.4): Place => ({
      id: "galih", key: `full2-galih-${expr}-${galihPoint ? "point" : "rest"}`,
      draw: drawGalih(expr, { look, talk: 0, build: "prop", tilt: galihPoint ? 2 : 0,
        armR: galihPoint ? armTo(1, [478, 472], [452, 605]) : undefined }),
      x, z, scale,
    });
    const ibu = (expr: Expr, x: number, z: number, scale: number): Place => ({
      id: "ibu", key: `full2-ibu-${expr}-t${talkIbu}-${ibuRaise ? "raise" : "rest"}`,
      draw: drawPerson(IBU, expr, { seed: 17, head: "hijab", look: 0.55, talk: talkIbu,
        tilt: ibuRaise ? 1.5 : 0,
        armR: ibuRaise ? armTo(1, [472, 452], [455, 600]) : undefined }),
      x, z, scale,
    });
    // aparat pengumum: kertas KECIL di tangan bawah, badan utuh subjek
    const aparat = (expr: Expr, x: number, z: number, scale: number, paperLines: string[] | null): Place => ({
      id: "aparat", key: `full2-aparat-${expr}-${paperLines ? paperLines.join("/") : "rest"}`,
      draw: (p: Pen) => {
        drawPerson(APARAT, expr, { seed: 21, look: -0.5 })(p);
        if (paperLines) smallPaper(p, paperLines);
      },
      x, z, scale,
    });
    // pejabat yang didemosi: karakter aparat berbeda tampil utuh jadi
    // subjek; pangkat kusam sesudah demosi, kertas kecil pendukung saja
    const pejabat = (who: "resta" | "res", expr: Expr, x: number, z: number,
      scale: number, paperLines: string[] | null, demoted: boolean, bow = 0): Place => ({
      id: who, key: `full2-${who}-${expr}-${demoted ? "dem" : "pre"}-${paperLines ? paperLines.join("/") : "rest"}-b${bow}`,
      draw: (p: Pen) => {
        drawPerson(who === "resta" ? KAPOLRESTA : KAPOLRES, expr,
          { seed: who === "resta" ? 31 : 47, look: -0.45, headTilt: bow })(p);
        officerMarks(p, who === "resta" ? "#e8c25a" : "#c8d2e0", demoted);
        if (paperLines) smallPaper(p, paperLines);
      },
      x, z, scale,
    });
    const warga = (i: number, expr: Expr, x: number, z: number, scale: number): Place => ({
      id: `warga${i}`, key: `full2-warga${i}-${expr}-${wargaRaise && i % 2 === 0 ? "raise" : "rest"}`,
      draw: drawPerson({ ...WARGA[i], build: "prop" }, expr, { seed: 13 + i * 3, look: -0.4, head: i % 2 ? null : "bun",
        armR: wargaRaise && i % 2 === 0 ? armTo(1, [464, 455], [452, 600]) : undefined }),
      x, z, scale,
    });
    const C = (from: number[], to: number[], lookFrom: number[], lookTo: number[],
      fovFrom = 47, fovTo = 44): CamKey => ({ from, to, lookFrom, lookTo, fovFrom, fovTo });

    // s1 hook kelas: Galih utuh di samping kursi kosong, konteks kelas
    if (f < 98) return { cam: C([-4.4, 2.9, 11.6], [-0.6, 2.7, 10.2], [0.5, 1.9, 0.8], [0.7, 1.9, 0.9], 48, 45),
      u: f / 98, show: "kelas", focus: [0.8, 1.9, 1.0], places: [
        galih("stern", 2.25, 0.45, 1.7)] };
    // s2 pers: aparat pengumum utuh subjek, kertas kecil di tangan bawah
    if (f < 230) return { cam: C([3.9, 2.9, 11.2], [1.2, 2.6, 9.8], [0.2, 1.9, 0.4], [0.35, 1.9, 0.5], 47, 44),
      u: (f - 98) / 132, show: "pers", focus: [0.4, 1.9, 0.6], places: [
        aparat("neutral", 0.85, 0.55, 1.72, ["JADWAL", "UJIAN"]),
        galih("stern", -1.05, 0.75, 1.64)] };
    // s3 kantor hak pendidikan: aparat + Galih subjek, buku kecil di meja samping
    if (f < 344) return { cam: C([-4.6, 3.0, 11.4], [-1.4, 2.7, 10.0], [0.1, 1.95, 0.3], [0.3, 1.95, 0.4], 47, 44),
      u: (f - 230) / 114, show: "kantor", focus: [0.4, 1.95, 0.5], places: [
        aparat("neutral", 1.05, 0.35, 1.7, null), galih("neutral", -0.85, 0.6, 1.66)] };
    // s4 urutan: Galih + ibu subjek di depan, papan antre kecil di latar
    if (f < 461) return { cam: C([-4.2, 2.8, 11.8], [0.8, 2.6, 10.4], [0.0, 1.95, 0.2], [0.15, 1.95, 0.3], 48, 45),
      u: (f - 344) / 117, show: "kantor", focus: [0.1, 1.95, 0.4], places: [
        galih("stern", -0.95, 0.6, 1.68), ibu("nervous", 1.05, 0.45, 1.64)] };
    // s5 jadwal terdengar: aparat utuh + kertas kecil, ibu reaksi samping
    if (f < 581) return { cam: C([4.1, 2.8, 11.0], [1.5, 2.55, 9.6], [0.15, 1.9, 0.4], [0.3, 1.9, 0.5], 47, 44),
      u: (f - 461) / 120, show: "kantor", focus: [0.35, 1.9, 0.55], places: [
        aparat("nervous", 0.85, 0.5, 1.7, ["JADWAL", "UJIAN"]),
        ibu("stern", -1.1, 0.7, 1.62)] };
    // s5 massa jalan: wide berlapis utuh, massa maju, tangan rest
    if (f < 671) {
      const adv = glide(clamp01((f - 634) / 34));
      return { cam: C([-4.8, 2.3, 13.2], [2.2, 2.6, 11.4], [0.2, 2.0, -0.6], [-0.2, 1.95, 0.0], 49, 46),
        u: (f - 581) / 90, show: "jalan", focus: [-0.2, 2.0, 0.6], places: [
          ibu("stern", -1.15, 0.8 + adv * 0.6, 1.68),
          galih("stern", 0.6, 0.45 + adv * 0.5, 1.66),
          warga(3, "stern", 2.05, -0.1 + adv * 0.5, 1.58),
          warga(4, "nervous", -2.35, -1.2 + adv * 0.6, 1.52),
          warga(5, "stern", -0.3, -1.9 + adv * 0.7, 1.5)] };
    }
    // s5b pers ujian dilarang: aparat utuh subjek, teks kertas kecil berganti
    if (f < 780) return { cam: C([-4.0, 2.9, 11.2], [-1.1, 2.6, 9.9], [0.25, 1.9, 0.4], [0.4, 1.9, 0.5], 47, 44),
      u: (f - 671) / 109, show: "pers", focus: [0.45, 1.9, 0.55], places: [
        { ...aparat(f >= 728 ? "nervous" : "neutral", 0.85, 0.5, 1.7,
          f >= 686 ? ["UJIAN", "DILARANG"] : ["JADWAL", "UJIAN"]), rotZ: f >= 728 ? 0.03 : 0 },
        galih("stern", -1.05, 0.7, 1.64)] };
    // s6 jalan: ibu + Galih utuh, konteks gerbang/lampu jalan
    if (f < 856) return { cam: C([4.3, 2.5, 11.8], [1.4, 2.6, 10.2], [-0.1, 1.95, 0.3], [-0.25, 1.95, 0.45], 47, 44),
      u: (f - 780) / 76, show: "jalan", focus: [-0.4, 1.95, 0.6], places: [
        ibu("nervous", -1.0, 0.65, 1.7), galih("neutral", 0.95, 0.45, 1.64),
        warga(4, "stern", 2.6, -1.0, 1.52)] };
    // s6b dialog ibu: ibu utuh subjek (lipsync + satu angkat), aparat latar kecil
    if (f < 1001) return { cam: C([-3.6, 2.8, 10.8], [-0.4, 2.6, 9.6], [-0.25, 1.95, 0.55], [-0.3, 1.95, 0.65], 46, 43),
      u: (f - 856) / 145, show: "jalan", focus: [-0.35, 1.95, 0.7], places: [
        ibu(f >= 922 ? "nervous" : "stern", -0.35, 0.65, 1.74),
        aparat("nervous", 2.3, -1.2, 1.54, null), galih("stern", -1.7, -0.7, 1.56)] };
    // s7 Kapolresta DICOPOT: pejabatnya tampil utuh subjek, papan nama
    // jabatan jatuh di sampingnya, Galih saksi samping
    if (f < 1068) return { cam: C([-4.3, 2.9, 11.6], [-0.9, 2.65, 10.2], [0.35, 2.0, 0.1], [0.5, 1.95, 0.25], 47, 44),
      u: (f - 1001) / 67, show: "kantor", focus: [0.55, 1.95, 0.35], places: [
        pejabat("resta", f >= 1043 ? "nervous" : "neutral", 0.85, 0.35, 1.72, null, f >= 1043, f >= 1043 ? 5 : 0),
        galih("neutral", -1.05, 0.65, 1.62)] };
    // s7b DEMOSI 5 TAHUN: Kapolresta yang sama utuh subjek, pangkat kusam,
    // kertas kecil pendukung di tangan bawah, menunduk
    if (f < 1159) return { cam: C([3.9, 2.85, 11.2], [1.3, 2.6, 9.9], [0.3, 1.95, 0.35], [0.45, 1.95, 0.45], 47, 44),
      u: (f - 1068) / 91, show: "kantor", focus: [0.5, 1.95, 0.5], places: [
        pejabat("resta", "nervous", 0.85, 0.45, 1.72, ["DEMOSI", "5 TAHUN"], true, 6),
        galih("stern", -1.05, 0.7, 1.62)] };
    // s8 Kapolres DEMOSI 7 TAHUN: pejabat kedua tampil utuh subjek
    if (f < 1259) return { cam: C([-4.0, 2.85, 11.2], [-1.2, 2.6, 9.9], [0.25, 1.95, 0.35], [0.4, 1.95, 0.45], 47, 44),
      u: (f - 1159) / 100, show: "kantor", focus: [0.45, 1.95, 0.5], places: [
        pejabat("res", "nervous", 0.85, 0.45, 1.7, ["DEMOSI", "7 TAHUN"], true, 6),
        ibu("neutral", -1.1, 0.7, 1.62)] };
    // s9 sanksi + banding: KEDUA pejabat tampil utuh berdampingan subjek,
    // kertas banding kecil di tangan Kapolresta
    if (f < 1379) return { cam: C([4.2, 2.8, 11.8], [1.1, 2.6, 10.4], [0.1, 1.95, 0.3], [0.2, 1.95, 0.4], 47, 44),
      u: (f - 1259) / 120, show: "kantor", focus: [0.2, 1.95, 0.45], places: [
        pejabat("resta", "nervous", -0.95, 0.5, 1.7, ["BANDING"], true, 3),
        pejabat("res", "nervous", 1.05, 0.4, 1.68, null, true, 3)] };
    // s10 sidang dipindah: Galih utuh subjek menunjuk sekali, peta kecil
    // di latar samping, warga pendamping
    if (f < 1502) return { cam: C([-4.4, 2.85, 11.8], [-0.7, 2.65, 10.4], [0.15, 2.0, 0.1], [0.35, 2.0, 0.25], 47, 44),
      u: (f - 1379) / 123, show: "kantor", focus: [-0.2, 1.95, 0.5], places: [
        galih("neutral", -0.55, 0.55, 1.7)] };
    // s11 pemeriksaan tertutup: ibu + Galih utuh subjek, pintu konteks latar
    if (f < 1573) return { cam: C([-4.5, 2.7, 12.2], [-1.0, 2.6, 10.8], [0.1, 2.05, -0.2], [0.25, 2.05, -0.05], 48, 45),
      u: (f - 1502) / 71, show: "sidang", focus: [0.0, 2.0, 0.4], places: [
        ibu("nervous", -1.05, 0.55, 1.66), galih("neutral", 1.05, 0.45, 1.64)] };
    // s11b masih anak, itu aturan: Galih utuh subjek, ibu samping, pintu latar
    if (f < 1650) return { cam: C([4.1, 2.75, 11.6], [1.3, 2.6, 10.2], [0.2, 2.0, 0.0], [0.3, 2.0, 0.15], 47, 44),
      u: (f - 1573) / 77, show: "sidang", focus: [0.35, 2.0, 0.35], places: [
        galih("stern", 0.75, 0.45, 1.7), ibu("nervous", -1.2, 0.7, 1.62)] };
    // s12 keadilan jangan ikut tertutup: ibu + Galih subjek, celah cahaya
    // pintu membuka di latar
    if (f < 1782) return { cam: C([-4.3, 2.7, 12.0], [-0.8, 2.6, 10.6], [0.1, 2.05, -0.1], [0.25, 2.05, 0.05], 48, 45),
      u: (f - 1650) / 132, show: "sidang", focus: [0.0, 2.0, 0.4], places: [
        ibu("stern", -1.05, 0.55, 1.66), galih("stern", 1.05, 0.45, 1.64)] };
    // s13 putusan 7 Januari: Galih + ibu subjek, kalender kecil latar samping
    if (f < 1869) return { cam: C([-4.4, 2.85, 11.8], [-0.9, 2.65, 10.4], [0.1, 2.0, 0.1], [0.25, 2.0, 0.25], 47, 44),
      u: (f - 1782) / 87, show: "kalender", focus: [-0.2, 1.95, 0.5], places: [
        galih("neutral", -0.05, 0.55, 1.68), ibu("neutral", -1.6, 0.3, 1.6)] };
    // s13b dibuka untuk umum: Galih + ibu utuh, kalender konteks samping
    if (f < 1915) return { cam: C([4.0, 2.8, 11.4], [1.4, 2.65, 10.1], [0.15, 2.0, 0.2], [0.3, 2.0, 0.3], 47, 44),
      u: (f - 1869) / 46, show: "kalender", focus: [-0.1, 1.95, 0.5], places: [
        galih("stern", -0.05, 0.5, 1.66), ibu("neutral", -1.65, 0.3, 1.6)] };
    // s14 aparat benar-benar diuji: aparat utuh subjek di pers, ibu samping
    if (f < 2005) return { cam: C([-4.1, 2.85, 11.4], [-1.0, 2.6, 10.1], [0.25, 1.95, 0.3], [0.4, 1.95, 0.4], 47, 44),
      u: (f - 1915) / 90, show: "pers", focus: [0.5, 1.95, 0.5], places: [
        { ...aparat("nervous", 1.05, 0.45, 1.7, null), rotZ: 0.03 },
        ibu("stern", -0.95, 0.7, 1.62)] };
    // s14b bukan jadwal ujian, keberanian membuka kebenaran: Galih + ibu
    // subjek, pintu bercahaya konteks latar
    if (f < 2168) return { cam: C([4.4, 2.7, 12.2], [1.0, 2.6, 10.8], [0.1, 2.05, -0.1], [0.2, 2.05, 0.05], 48, 45),
      u: (f - 2005) / 163, show: "sidang", focus: [0.05, 2.0, 0.4], places: [
        galih("stern", -1.05, 0.55, 1.66), ibu("stern", 1.05, 0.45, 1.64)] };
    // s15 satu kursi tetap kosong: Galih + ibu utuh, kursi konteks tengah
    if (f < 2273) return { cam: C([4.3, 2.65, 11.8], [1.1, 2.55, 10.4], [0.2, 1.9, 0.5], [0.35, 1.9, 0.6], 47, 44),
      u: (f - 2168) / 105, show: "kelas", focus: [0.5, 1.9, 0.7], places: [
        galih("nervous", 2.2, 0.4, 1.66)] };
    // s16 penutup: Galih utuh di samping kursi kosong, kamera jauh pelan
    return { cam: C([-3.9, 2.75, 11.6], [-0.9, 2.6, 10.3], [0.35, 1.9, 0.7], [0.5, 1.9, 0.8], 47, 44),
      u: (f - 2273) / 95, show: "kelas", focus: [0.7, 1.85, 0.9], places: [
        galih("stern", 2.2, 0.45, 1.68)] };
  }
  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const L = LIGHTS.day;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade);
    TONE.uShadeLift.value.set(...L.lift); TONE.uLambert.value = L.lambert;
    TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term;
    TONE.uSat.value = 1.12;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade;
    CHAR.uGrad.value = L.charGrad; CHAR.uBodyGrad.value = L.bodyGrad;
    CHAR.uSideTint.value.set(...L.sideTint);
    scene.background = untone("#46608c");
    scene.fog = new THREE.Fog(untone("#54688c"), 26, 120);

    const shot = this.shot(f);
    const k = glide(clamp01(shot.u));
    const whip = fullWhipAt(f);
    const look = lerp3(shot.cam.lookFrom, shot.cam.lookTo, k);
    const posRaw = lerp3(shot.cam.from, shot.cam.to, k);
    const pos: [number, number, number] = [
      look[0] + (posRaw[0] - look[0]) * 0.92, posRaw[1],
      look[2] + (posRaw[2] - look[2]) * 0.92];
    const whipDir = Math.floor(f / 300) % 2 ? -1 : 1;
    pos[0] += whip * whipDir * 1.35;
    look[0] += whip * whipDir * 2.2;
    cam.layers.enable(NOINK);
    cam.position.set(pos[0], pos[1], pos[2]);
    cam.up.set(0, 1, 0);
    cam.lookAt(V(look[0], look[1], look[2]));
    cam.rotateZ(whip * 0.05 + Math.sin(f / 40) * 0.012);
    cam.fov = lerp(shot.cam.fovFrom, shot.cam.fovTo, k) + whip * 14;
    cam.near = 0.2; cam.far = 900;
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    this.sun.position.set(look[0] + 11, 14, look[2] + 10);
    this.sun.target.position.set(look[0], 0, look[2]);
    this.root.traverse((o) => { if (o.name === "lampGlow") o.quaternion.copy(cam.quaternion); });

    for (const [name, g] of Object.entries(this.groups)) g.visible = name === shot.show;
    // properti kantor per beat: tidak menumpuk semua sekaligus
    this.nameplate.visible = f >= 1001 && f < 1068; // jatuh saat dicopot, lalu hilang
    const fallK = glide(clamp01((f - 1024) / 38)); // jatuh di kata "dicopot"
    this.nameplate.position.y = lerp(4.55, 0.55, fallK);
    this.nameplate.position.x = lerp(3.55, 3.3, fallK);
    this.nameplate.rotation.z = lerp(0, -0.2, fallK);
    this.queueA.visible = this.queueB.visible = f >= 344 && f < 581;
    const easel = this.groups.kantor.getObjectByName("petaEasel");
    if (easel) easel.visible = f >= 1379 && f < 1502;
    // pintu sidang: celah cahaya membuka s12, penuh s13-s14
    const openK = f < 1650 ? 0 : f < 1782 ? glide(clamp01((f - 1718) / 45)) * 0.55
      : f < 1915 ? 0.55 + glide(clamp01((f - 1869) / 40)) * 0.45 : f < 2168 ? 1 : 0;
    this.doorL.position.x = -1.25 - openK * 0.55;
    this.doorR.position.x = 1.25 + openK * 0.55;
    (this.lightSlit.material as THREE.MeshBasicMaterial).opacity = openK * 0.9;
    this.lightSlit.scale.x = 0.4 + openK * 2.2;

    for (const a of this.actors) a.mesh.visible = false;
    for (const bl of this.blobs) bl.visible = false;
    shot.places.slice(0, this.actors.length).forEach((pl, i) => {
      const a = this.actors[i];
      a.r = this.pool.req(pl.key, 1080, 1800, 1.8, pl.draw);
      a.mesh.visible = true;
      const bob = (Math.sin(f / 11 + i * 2.1) + 1) * 0.012; // napas, kaki menapak
      a.mesh.position.set(pl.x, bob, pl.z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - pl.x, cam.position.z - pl.z),
        (pl.rotZ ?? 0) + Math.sin(f / 13 + i * 1.9) * 0.01);
      a.mesh.scale.setScalar(pl.scale);
      a.mesh.castShadow = true;
      const bl = this.blobs[i];
      bl.visible = true;
      bl.position.set(pl.x, 0.04, pl.z + 0.06);
      bl.scale.setScalar(pl.scale * 1.34);
    });
    this.pool.flush();
    for (const a of this.actors) if (a.mesh.visible) a.bind();
    return V(shot.focus[0], shot.focus[1], shot.focus[2]);
  }
}
