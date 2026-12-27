// Satir aparat hukum kasus Silva (bos 2026-12-26): target aparat, bukan
// korban. Pengeroyokan TIDAK diperagakan, terdakwa anak TIDAK ditampilkan
// (tanpa wajah/nama/inisial). Bukti visual: kursi kelas kosong, kertas
// jadwal ujian di meja konferensi pers, buku undang-undang, papan
// jabatan dicopot, papan demosi, peta Malang->Surabaya, pintu sidang
// tertutup, kalender 7 Januari 2027. Tanpa kebiasaan karakter.
// Grammar: potong keras 1,7-3,6 dtk, skala wide/med/close bergantian,
// gerak per kata dari tangan/kepala/badan condong — kaki menapak,
// TIDAK loncat-loncat (bos 2026-12-26). Set satu bahasa: dinding
// plaster bertekstur, lantai papan, outline tinta, bayangan kontak,
// palet muram terkunci (biru-abu + kayu hangat + aksen merah).
import * as THREE from "three";
import { lam, Kit, V } from "../bridge/build";
import { Actor, Pool } from "../bridge/cast";
import { LIGHTS, LOOK } from "../bridge/lights";
import { TONE, CHAR, untone } from "../bridge/shade";
import { NOINK } from "../bridge/ink";
import { ctex, phTex, rep } from "../bridge/paint";
import { Pen, Expr, Outfit, INK } from "../bridge/toon";
import { drawGalih, drawPerson, armTo, WARGA } from "./castSatir";
import { textPlane, signDraw, glide } from "./hookV2";
import { sentenceAt, chunkIdxAt } from "./storySilva";
import { SENT_START, CHUNK_START } from "./timingSilva";

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

// lipsync HANYA dialog (bos 2026-12-26): narasi tidak dilipsync,
// mulut semua tokoh tertutup termasuk Galih narator. Satu-satunya
// dialog episode ini pertanyaan ibu (s6, mulai "kalau tidak viral"
// f>=856) — hanya mulut ibu yang bergerak di situ.
export const talkAt = (f: number, who: "galih" | "ibu"): number => {
  const si = sentenceAt(f);
  if (who !== "ibu" || si !== 5 || f < 856) return 0;
  const starts = CHUNK_START[si];
  let ci = 0; for (let i = 0; i < starts.length; i++) if (f >= starts[i]) ci = i;
  const start = starts[ci];
  const end = ci + 1 < starts.length ? starts[ci + 1]
    : (si + 1 < SENT_START.length ? SENT_START[si + 1] : start + 24);
  const age = f - start, dur = Math.max(6, end - start);
  if (age > dur - 3) return 0;
  return Math.round((0.45 + 0.55 * Math.abs(Math.sin(age * 0.85))) * 4) / 4;
};

const APARAT: Outfit = { jacket: "#2e3d5c", pants: "#232c42", boots: INK, hat: "cap", cap: "#1d2942", hair: "#17130f", buttons: "#d9c27a", skin: "#b97f52", build: "stout" };
const IBU: Outfit = { jacket: "#54687c", pants: "#3e3448", boots: INK, hat: null, dress: "#7d6a86", skin: "#c99067", build: "stout" };

type Key = { pos: [number, number, number]; look: [number, number, number]; fov: number };
type Place = { id: string; key: string; draw: (p: Pen) => void; x: number; z: number; scale?: number; rotZ?: number };
const K = (pos: [number, number, number], look: [number, number, number], fov = 46): Key => ({ pos, look, fov });
const AD = 1.72;

export class SilvaWorld {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private blobs: THREE.Mesh[] = [];
  private sun: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;
  private skyMat: THREE.ShaderMaterial;
  private groups: Record<string, THREE.Group> = {};
  private doorL!: THREE.Mesh; private doorR!: THREE.Mesh;
  private nameplate!: THREE.Group;
  private schedPaper!: THREE.Group;
  private lightSlit!: THREE.Mesh;

  constructor(kit: Kit) {
    void kit;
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
    const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 40, 20), this.skyMat);
    sky.renderOrder = -1; sky.frustumCulled = false; sky.layers.set(NOINK);
    R.add(sky);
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

    const blobTex = ctex("blobSilva", 128, 128, (g) => {
      const gr = g.createRadialGradient(64, 64, 8, 64, 64, 62);
      gr.addColorStop(0, "rgba(24,20,42,0.62)"); gr.addColorStop(1, "rgba(30,25,45,0)");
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
    this.buildSet();
  }

  private box(parent: THREE.Object3D, w: number, h: number, d: number,
    mat: THREE.Material, x: number, y: number, z: number, rz = 0) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.rotation.z = rz;
    m.castShadow = true; m.receiveShadow = true;
    parent.add(m); return m;
  }

  private buildSet() {
    const R = this.root;
    const wallM = lam("silvaWall", () => ({ map: rep(phTex("clay_plaster"), 3, 1.6), color: new THREE.Color(1.15, 1.42, 2.05) }));
    const wallLowM = lam("silvaWallLow", () => ({ map: rep(phTex("clay_plaster"), 3, 0.8), color: new THREE.Color(0.85, 0.98, 1.25) }));
    const floorM = lam("silvaFloor", () => ({ map: rep(phTex("wood_planks"), 18, 12), color: new THREE.Color(1.5, 1.32, 1.08) }));
    const woodM = lam("silvaWood", () => ({ map: rep(phTex("wood_planks"), 1.4, 1), color: "#8a5f3d" }));
    const woodDarkM = lam("silvaWoodDark", () => ({ map: rep(phTex("wood_planks"), 1.4, 1), color: "#5f4028" }));
    const paperM = lam("silvaPaper", () => ({ color: "#fff6df" }));
    const redM = lam("silvaRed", () => ({ color: "#b02a30" }));
    const navyM = lam("silvaNavy", () => ({ color: "#2e3d5c" }));
    const goldM = lam("silvaGold", () => ({ color: "#d9c27a" }));
    const glassM = lam("silvaGlass", () => ({ color: "#a8c8dc" }));

    void wallM; void wallLowM; void floorM; void glassM;
    // Latar TIDAK lagi satu dinding/lantai untuk semua beat (bos
    // 2026-12-26 "latarnya sama terus"): tiap lokasi punya set sendiri
    // di bawah (envKelas/envPers/envKantor/envJalan/envSidang/
    // envKalender) — warna dinding+lantai, properti, kedalaman, dan
    // cahaya berbeda, bahasa visual tetap sama (plaster/kayu
    // bertekstur, outline tinta, bayangan kontak).

    const grp = (name: string) => { const g = new THREE.Group(); g.visible = false; R.add(g); this.groups[name] = g; return g; };
    const sign = (parent: THREE.Object3D, key: string, lines: string[], bg: string, fg2: string,
      size: number, w: number, h: number, x: number, y: number, z: number) => {
      const m = textPlane(key, w, h, signDraw(lines, bg, fg2, size));
      m.position.set(x, y, z); parent.add(m); return m;
    };
    const chairDesk = (parent: THREE.Object3D, x: number, z: number, s = 1) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
      this.box(g, 1.5, 0.12, 0.85, woodM, 0, 1.02, 0.35);           // meja
      for (const [lx, lz] of [[-0.66, 0.05], [0.66, 0.05], [-0.66, 0.68], [0.66, 0.68]] as const)
        this.box(g, 0.1, 1.0, 0.1, woodDarkM, lx, 0.5, lz);
      this.box(g, 1.05, 0.11, 0.95, woodM, -1.15, 0.62, -0.2);        // dudukan kursi kosong
      for (const [lx, lz] of [[-1.61, -0.6], [-0.69, -0.6], [-1.61, 0.2], [-0.69, 0.2]] as const)
        this.box(g, 0.1, 0.62, 0.1, woodDarkM, lx, 0.31, lz);
      this.box(g, 1.05, 0.85, 0.1, woodM, -1.15, 1.28, -0.63);         // sandaran
      this.box(g, 0.8, 0.16, 0.06, paperM, 0, 1.12, 0.3);         // kertas di meja
      return g;
    };

    // ===== set per lokasi: dinding+lantai+properti berbeda tiap beat =====
    const tintM = (key: string, tex: "clay_plaster" | "wood_planks" | "park_dirt" | "leafy_grass",
      c: [number, number, number], rx = 3, ry = 1.6) =>
      lam(key, () => ({ map: rep(phTex(tex), rx, ry), color: new THREE.Color(c[0], c[1], c[2]) }));
    const solidM = (key: string, color: string) => lam(key, () => ({ color }));
    const cyl = (parent: THREE.Object3D, rT: number, rB: number, h: number,
      mat: THREE.Material, x: number, y: number, z: number, rz = 0, rx = 0) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(rT, rB, h, 14), mat);
      m.position.set(x, y, z); m.rotation.set(rx, 0, rz);
      m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
    };
    const ball = (parent: THREE.Object3D, r: number, mat: THREE.Material,
      x: number, y: number, z: number, sy = 1) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat);
      m.position.set(x, y, z); m.scale.y = sy;
      m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
    };
    const disc = (parent: THREE.Object3D, r: number, mat: THREE.Material,
      x: number, y: number, z: number) => {
      const m = new THREE.Mesh(new THREE.CircleGeometry(r, 24), mat);
      m.position.set(x, y, z); parent.add(m); return m;
    };
    // ruangan: lantai + dinding belakang + wainscot + lis, warna per lokasi
    const room = (parent: THREE.Object3D, key: string,
      wall: [number, number, number], floor: [number, number, number], low: [number, number, number],
      floorTex: "wood_planks" | "clay_plaster" = "wood_planks") => {
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(60, 40),
        tintM(`${key}Floor`, floorTex, floor, 16, 11));
      fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, 4); fl.receiveShadow = true; parent.add(fl);
      this.box(parent, 34, 16, 0.4, tintM(`${key}Wall`, "clay_plaster", wall, 3, 1.6), 0, 8, -4.6);
      this.box(parent, 30, 1.7, 0.46, tintM(`${key}Low`, "clay_plaster", low, 3, 0.8), 0, 0.85, -4.58);
      this.box(parent, 30, 0.22, 0.5, woodDarkM, 0, 1.78, -4.56);
      this.box(parent, 30, 0.3, 0.5, woodDarkM, 0, 8.2, -4.56);
    };
    const win = (parent: THREE.Object3D, x: number, y = 4.9, w = 1.7, h = 3.4,
      frame: THREE.Material = woodDarkM, glass: THREE.Material = solidM("silvaGlassDay", "#cfe6f2")) => {
      this.box(parent, w, h, 0.16, glass, x, y, -4.4);
      this.box(parent, w + 0.3, 0.2, 0.24, frame, x, y + h / 2 + 0.08, -4.38);
      this.box(parent, w + 0.3, 0.2, 0.24, frame, x, y - h / 2 - 0.08, -4.38);
      this.box(parent, 0.16, h, 0.24, frame, x, y, -4.38);
      this.box(parent, w, 0.14, 0.24, frame, x, y, -4.38);
    };
    const clock = (parent: THREE.Object3D, x: number, y: number) => {
      disc(parent, 0.52, paperM, x, y, -4.34);
      disc(parent, 0.58, woodDarkM, x, y, -4.37);
      this.box(parent, 0.07, 0.4, 0.05, navyM, x, y + 0.14, -4.3);
      this.box(parent, 0.34, 0.07, 0.05, navyM, x + 0.12, y, -4.3);
    };
    const plant = (parent: THREE.Object3D, x: number, z: number, s = 1) => {
      cyl(parent, 0.34 * s, 0.26 * s, 0.55 * s, solidM("silvaPot", "#a85b3a"), x, 0.28 * s, z);
      ball(parent, 0.55 * s, solidM("silvaLeaf", "#4d7a45"), x, 1.05 * s, z, 0.9);
      ball(parent, 0.4 * s, solidM("silvaLeaf2", "#5d8a50"), x + 0.3 * s, 1.35 * s, z, 0.9);
    };
    const shelf = (parent: THREE.Object3D, x: number, z: number) => {
      this.box(parent, 1.5, 4.4, 0.5, woodDarkM, x, 2.2, z);
      const cols = ["#b02a30", "#2e5a7a", "#c9a24a", "#4d7a45", "#7d4a6e", "#e0d6c0"];
      for (let r = 0; r < 4; r++) {
        this.box(parent, 1.34, 0.09, 0.56, woodM, x, 0.75 + r * 1.05, z + 0.02);
        for (let i = 0; i < 5; i++)
          this.box(parent, 0.17, 0.72, 0.4, solidM(`silvaBook${(r * 5 + i) % 6}`, cols[(r * 5 + i) % 6]),
            x - 0.48 + i * 0.24, 1.16 + r * 1.05, z + 0.04);
      }
    };

    // --- env kelas: dinding hijau sage, lantai terang, jendela, jam, rak buku
    const envKelas = grp("envKelas");
    room(envKelas, "kelas", [0.62, 1.02, 0.72], [1.28, 1.14, 0.92], [0.3, 0.62, 0.44], "clay_plaster");
    win(envKelas, -3.35); win(envKelas, 3.35);
    clock(envKelas, 2.55, 7.1);
    // bendera kecil di dinding kiri atas
    this.box(envKelas, 0.95, 0.3, 0.06, redM, -2.45, 7.25, -4.36);
    this.box(envKelas, 0.95, 0.3, 0.06, paperM, -2.45, 6.95, -4.36);
    shelf(envKelas, 3.55, -4.05);
    plant(envKelas, -3.5, -3.4, 1.15);
    // garis ubin lantai
    for (let i = -3; i <= 3; i++)
      this.box(envKelas, 0.07, 0.012, 15, solidM("silvaTileLine", "#8d8272"), i * 1.9, 0.012, 1.5);

    // --- env konferensi pers: backdrop navy berlogo, karpet merah gelap,
    //     tirai samping, lampu studio, kamera tripod foreground
    const envPers = grp("envPers");
    room(envPers, "pers", [0.26, 0.38, 0.92], [0.72, 0.3, 0.3], [0.16, 0.24, 0.55]);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++)
      disc(envPers, 0.21, solidM(r % 2 ? "silvaLogoGold" : "silvaLogoPale", r % 2 ? "#8a7434" : "#5d7396"),
        -3.6 + c * 1.2, 2.9 + r * 1.35, -4.37);
    for (const sx of [-4.15, 4.15]) {
      this.box(envPers, 1.15, 9.5, 0.35, solidM("silvaCurtain", "#1c2a47"), sx, 4.4, -4.25);
      // lampu studio di tiang
      cyl(envPers, 0.05, 0.05, 3.4, navyM, sx * 0.88, 1.7, -2.9);
      this.box(envPers, 0.62, 0.62, 0.4, navyM, sx * 0.88, 3.7, -2.9);
      disc(envPers, 0.24, solidM("silvaLampFace", "#fff2cf"), sx * 0.88, 3.7, -2.68);
    }
    for (const sx of [-2.75, 2.75]) {
      // kamera tripod foreground tepi frame (kedalaman)
      this.box(envPers, 0.55, 0.42, 0.85, solidM("silvaCamBody", "#20242e"), sx, 1.75, 5.1);
      cyl(envPers, 0.13, 0.16, 0.4, solidM("silvaCamLens", "#39435a"), sx, 1.75, 4.55, 0, Math.PI / 2);
      for (const [lx, rz] of [[-0.3, 0.32], [0.3, -0.32], [0, 0]] as const)
        cyl(envPers, 0.035, 0.035, 1.7, solidM("silvaTripod", "#20242e"), sx + lx * 0.6, 0.8, 5.1, rz);
      disc(envPers, 0.06, redM, sx + 0.18, 2.02, 5.55);
    }

    // --- env kantor aparat: dinding krem, panel kayu, lemari arsip,
    //     rak buku, bendera, piagam berbingkai
    const envKantor = grp("envKantor");
    room(envKantor, "kantor", [1.3, 1.08, 0.74], [1.18, 0.92, 0.66], [0.72, 0.5, 0.3]);
    for (const sx of [3.45]) {
      this.box(envKantor, 1.35, 4.1, 0.62, solidM("silvaCabinet", "#6d7a72"), sx, 2.05, -4.0);
      for (let r = 0; r < 4; r++) {
        this.box(envKantor, 1.15, 0.06, 0.05, solidM("silvaCabLine", "#46524a"), sx, 0.95 + r * 0.95, -3.67);
        this.box(envKantor, 0.4, 0.07, 0.06, goldM, sx, 1.32 + r * 0.95, -3.67);
      }
    }
    shelf(envKantor, -3.55, -4.08); // tepi kiri: tidak menutup papan peta/buku
    // bendera tiang kanan
    cyl(envKantor, 0.045, 0.045, 5.2, woodDarkM, 2.5, 2.6, -3.7);
    this.box(envKantor, 1.05, 0.34, 0.05, redM, 3.05, 4.85, -3.7);
    this.box(envKantor, 1.05, 0.34, 0.05, paperM, 3.05, 4.51, -3.7);
    // piagam berbingkai kiri atas
    this.box(envKantor, 1.25, 0.95, 0.08, goldM, -2.4, 6.9, -4.36);
    this.box(envKantor, 1.08, 0.8, 0.09, paperM, -2.4, 6.9, -4.35);
    plant(envKantor, 2.15, -3.3, 0.95);
    // meja kantor belakang tengah (di belakang tokoh, tidak tembus)
    this.box(envKantor, 3.6, 0.18, 1.2, woodDarkM, 0, 1.32, -2.9);
    this.box(envKantor, 3.4, 1.2, 0.18, woodM, 0, 0.66, -2.42);
    this.box(envKantor, 0.8, 0.5, 0.55, solidM("silvaMonitor", "#2c3442"), -0.9, 1.68, -2.95);
    this.box(envKantor, 0.7, 0.34, 0.05, paperM, 0.75, 1.45, -2.75);

    // --- env jalan massa: luar ruangan — langit, gedung jauh, gerbang
    //     besi, pohon, aspal bergaris, trotoar, kerucut
    const envJalan = grp("envJalan");
    const road = new THREE.Mesh(new THREE.PlaneGeometry(60, 40),
      tintM("jalanRoad", "park_dirt", [0.3, 0.36, 0.52], 14, 10));
    road.rotation.x = -Math.PI / 2; road.position.set(0, 0, 4); road.receiveShadow = true; envJalan.add(road);
    // gedung jauh beragam warna/tinggi
    const bCols: [number, number, number][] = [[0.95, 0.8, 0.62], [0.62, 0.72, 0.92], [0.9, 0.66, 0.55], [0.7, 0.85, 0.7], [0.85, 0.78, 0.95]];
    [[-6.2, 7.5, 3.4], [-3.4, 10, 2.8], [-0.6, 6.2, 3.2], [2.4, 9, 2.6], [5.4, 7, 3.4]].forEach(([bx, bh, bw], bi) => {
      this.box(envJalan, bw, bh, 1.6, tintM(`jalanBld${bi}`, "clay_plaster", bCols[bi], 1.4, 2.4), bx, bh / 2, -10.5);
      for (let wy = 1.6; wy < bh - 0.8; wy += 1.7)
        for (let wx = -bw / 2 + 0.55; wx < bw / 2 - 0.3; wx += 0.95)
          this.box(envJalan, 0.52, 0.72, 0.08, solidM("silvaBldWin", "#d9e8f2"), bx + wx, wy, -9.66);
    });
    // trotoar + garis tengah jalan putus-putus
    this.box(envJalan, 34, 0.14, 2.6, tintM("jalanWalk", "clay_plaster", [1.05, 1.02, 0.95], 8, 1), 0, 0.07, -3.1);
    for (let i = -4; i <= 4; i++)
      this.box(envJalan, 1.5, 0.015, 0.24, paperM, i * 2.6, 0.015, 0.9);
    // gerbang besi kantor di belakang massa
    for (let i = 0; i <= 16; i++)
      cyl(envJalan, 0.045, 0.045, 3.1, solidM("silvaGateIron", "#333a44"), -6.4 + i * 0.8, 1.95, -4.35);
    this.box(envJalan, 13.4, 0.14, 0.14, solidM("silvaGateIron", "#333a44"), 0, 3.45, -4.35);
    this.box(envJalan, 13.4, 0.14, 0.14, solidM("silvaGateIron", "#333a44"), 0, 1.1, -4.35);
    for (const sx of [-3.9, 3.9]) {
      this.box(envJalan, 0.85, 4.3, 0.85, tintM("jalanPillar", "clay_plaster", [1.1, 0.95, 0.8], 1, 2), sx, 2.15, -4.35);
      ball(envJalan, 0.34, goldM, sx, 4.55, -4.35);
    }
    // pohon tepi jalan
    for (const sx of [-4.9, 4.9]) {
      cyl(envJalan, 0.16, 0.24, 2.6, woodDarkM, sx, 1.3, -2.6);
      ball(envJalan, 1.25, solidM("silvaTree", "#4d7a45"), sx, 3.6, -2.6, 0.95);
      ball(envJalan, 0.9, solidM("silvaTree2", "#5d8a50"), sx + (sx < 0 ? 0.7 : -0.7), 4.4, -2.6, 0.95);
    }
    // kerucut lalu lintas foreground + rumput tepi
    cyl(envJalan, 0.06, 0.34, 0.85, solidM("silvaCone", "#d96a2e"), -2.55, 0.43, 5.3);
    cyl(envJalan, 0.2, 0.26, 0.2, paperM, -2.55, 0.45, 5.3);
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(40, 4.5),
      tintM("jalanGrass", "leafy_grass", [0.75, 0.95, 0.65], 10, 1.2));
    grass.rotation.x = -Math.PI / 2.3; grass.position.set(0, -0.5, 8.8); envJalan.add(grass);

    // --- env ruang sidang: panel kayu gelap, kolom, karpet merah tengah,
    //     bangku penonton foreground, lampu dinding
    const envSidang = grp("envSidang");
    room(envSidang, "sidang", [0.62, 0.44, 0.3], [0.78, 0.58, 0.4], [0.45, 0.3, 0.2]);
    for (let i = -4; i <= 4; i++)
      this.box(envSidang, 0.14, 8.4, 0.1, woodDarkM, i * 1.85, 4.2, -4.36);
    for (const sx of [-3.5, 3.5]) {
      cyl(envSidang, 0.42, 0.48, 8.6, tintM("sidangColumn", "clay_plaster", [1.18, 1.05, 0.85], 1, 3), sx, 4.3, -3.55);
      this.box(envSidang, 1.15, 0.4, 1.15, woodDarkM, sx, 8.15, -3.55);
      this.box(envSidang, 1.15, 0.5, 1.15, woodDarkM, sx, 0.25, -3.55);
      ball(envSidang, 0.17, solidM("silvaSconce", "#ffe9b0"), sx * 0.82, 6.3, -4.15);
    }
    // karpet merah lorong tengah
    this.box(envSidang, 3.1, 0.025, 15, solidM("silvaAisle", "#7e2430"), 0, 0.015, 1.2);
    // bangku penonton foreground tepi frame
    for (const sx of [-2.8, 2.8]) {
      this.box(envSidang, 1.9, 0.75, 0.22, woodDarkM, sx, 0.95, 5.0);
      this.box(envSidang, 1.9, 0.14, 0.7, woodM, sx, 0.55, 5.35);
      this.box(envSidang, 0.16, 0.55, 0.6, woodDarkM, sx - 0.8, 0.28, 5.35);
      this.box(envSidang, 0.16, 0.55, 0.6, woodDarkM, sx + 0.8, 0.28, 5.35);
    }

    // --- env kalender: lobi terang biru pucat, jendela besar, bangku
    //     tunggu, jam, tanaman — kalender jadi subjek di dindingnya
    const envKalender = grp("envKalender");
    room(envKalender, "kalender", [0.72, 0.94, 1.28], [1.12, 1.14, 1.16], [0.5, 0.68, 0.95], "clay_plaster");
    win(envKalender, 3.3, 5.1, 1.9, 4.0, solidM("silvaWinBlue", "#46617e"));
    win(envKalender, -3.3, 5.1, 1.9, 4.0, solidM("silvaWinBlue", "#46617e"));
    clock(envKalender, -2.5, 7.35);
    for (const sx of [-2.95, 2.95]) {
      this.box(envKalender, 1.9, 0.16, 0.65, solidM("silvaBench", "#46617e"), sx, 0.78, -3.55);
      this.box(envKalender, 1.9, 0.65, 0.14, solidM("silvaBench", "#46617e"), sx, 1.25, -3.85);
      this.box(envKalender, 0.14, 0.78, 0.55, navyM, sx - 0.8, 0.39, -3.55);
      this.box(envKalender, 0.14, 0.78, 0.55, navyM, sx + 0.8, 0.39, -3.55);
    }
    plant(envKalender, -2.2, -3.2, 1.05);
    plant(envKalender, 2.2, -3.2, 1.05);
    for (let i = -3; i <= 3; i++)
      this.box(envKalender, 0.07, 0.012, 15, solidM("silvaTileBlue", "#7d94ad"), i * 1.9, 0.012, 1.5);

    // --- kelas: papan tulis + deret meja, satu kursi kosong menonjol
    const kelas = grp("kelas");
    sign(kelas, "silvaPapanTulis", ["KELAS XII"], "#2e4a3e", "#e8f0e4", 150, 5.6, 2.2, 0, 5.2, -4.34);
    chairDesk(kelas, 0, 0.4, 1.25);
    chairDesk(kelas, -3.1, -1.5, 0.95); chairDesk(kelas, 3.1, -1.5, 0.95);
    chairDesk(kelas, -5.6, -2.6, 0.8); chairDesk(kelas, 5.6, -2.6, 0.8);

    // --- konferensi pers: meja panjang, mikrofon, kertas jadwal ujian
    const pers = grp("pers");
    this.box(pers, 6.4, 0.22, 1.5, woodDarkM, 0, 1.55, -1.2);
    this.box(pers, 6.4, 1.45, 0.24, navyM, 0, 0.8, -0.55);
    sign(pers, "silvaPersBanner", ["KONFERENSI PERS"], "#22304d", "#f2d492", 82, 4.1, 0.9, 0.35, 5.85, -4.34);
    for (const mx of [-1.7, 0, 1.7]) {
      const mic = new THREE.Group(); mic.position.set(mx, 1.66, -1.0); pers.add(mic);
      this.box(mic, 0.07, 0.85, 0.07, navyM, 0, 0.4, 0);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), redM);
      head.position.set(0, 0.92, 0); head.castShadow = true; mic.add(head);
      this.box(mic, 0.34, 0.3, 0.34, paperM, 0, 0.55, 0);
    }
    this.schedPaper = new THREE.Group(); this.schedPaper.position.set(0.08, 2.5, -0.6); pers.add(this.schedPaper);
    sign(this.schedPaper, "silvaJadwal", ["JADWAL", "UJIAN"], "#fff6df", "#b02a30", 150, 1.7, 1.7, 0, 0, 0);
    this.box(this.schedPaper, 1.82, 0.16, 0.08, redM, 0, 0.91, -0.03);

    // --- buku undang-undang besar
    const buku = grp("buku");
    const bk = new THREE.Group(); bk.position.set(0, 0, -0.8); bk.rotation.x = -0.1; buku.add(bk);
    this.box(bk, 2.6, 4.1, 0.55, navyM, 0, 2.15, 0);
    this.box(bk, 2.38, 3.85, 0.6, paperM, 0.08, 2.15, 0.02);
    sign(bk, "silvaBuku", ["UNDANG-", "UNDANG"], "#2e3d5c", "#f2d492", 138, 2.3, 3.4, 0, 2.3, 0.36);
    this.box(bk, 0.3, 1.6, 0.1, redM, 1.08, 0.9, 0.34);

    // --- papan urutan: jadwal di depan, keadilan di belakang
    const urutan = grp("urutan");
    sign(urutan, "silvaUrutanA", ["JADWAL UJIAN"], "#fff6df", "#b02a30", 102, 3.7, 1.3, -1.15, 4.75, -2.6);
    sign(urutan, "silvaUrutanB", ["KEADILAN"], "#5d6d86", "#dfe6f0", 150, 2.9, 1.15, 1.55, 3.75, -4.0);
    this.box(urutan, 0.16, 3.2, 0.16, woodDarkM, -1.5, 1.6, -2.7);
    this.box(urutan, 0.16, 2.2, 0.16, woodDarkM, 2.2, 1.1, -4.1);

    // --- publik: spanduk + tanda tanya ibu
    const publik = grp("publik");
    sign(publik, "silvaPublik", ["PUBLIK BERTANYA"], "#fff6df", "#241726", 92, 5.8, 1.4, 0, 5.7, -4.34);
    const tanya = grp("tanya");
    sign(tanya, "silvaTanya", ["KALAU TIDAK", "VIRAL?"], "#fff6df", "#b02a30", 138, 3.15, 1.95, 0.05, 5.45, -4.34);

    // --- kantor: papan nama jabatan yang dicopot + papan demosi
    const kantor = grp("kantor");
    this.box(kantor, 7.6, 3.4, 0.3, woodDarkM, 0, 4.6, -4.2);
    sign(kantor, "silvaKantor", ["KANTOR APARAT"], "#22304d", "#f2d492", 92, 4.9, 1.1, 0, 6.55, -4.34);
    this.nameplate = new THREE.Group(); this.nameplate.position.set(0, 4.7, -3.95); kantor.add(this.nameplate);
    sign(this.nameplate, "silvaNameplate", ["KEPALA KANTOR"], "#d9c27a", "#241726", 102, 3.4, 1.0, 0, 0, 0);
    const demosi5 = grp("demosi5");
    sign(demosi5, "silvaDemosi5", ["DEMOSI", "5 TAHUN"], "#fff6df", "#b02a30", 175, 3.6, 2.6, 0, 4.9, -3.85);
    const demosi7 = grp("demosi7");
    sign(demosi7, "silvaDemosi7", ["DEMOSI", "7 TAHUN"], "#fff6df", "#b02a30", 175, 3.6, 2.6, 0, 4.9, -3.85);
    const banding = grp("banding");
    sign(banding, "silvaBanding", ["BANDING", "DIAJUKAN"], "#e8ecf4", "#2e3d5c", 148, 3.7, 2.4, 0.25, 4.7, -4.34);
    this.box(banding, 0.16, 3.0, 0.16, woodDarkM, 0, 1.5, -4.45);

    // --- peta Malang -> Surabaya
    const peta = grp("peta");
    const mapDraw = (g: CanvasRenderingContext2D, W: number, H: number) => {
      g.fillStyle = "#eef0e2"; g.fillRect(0, 0, W, H);
      g.strokeStyle = "#8aa87a"; g.lineWidth = 26;
      g.beginPath(); g.moveTo(60, H - 80); g.bezierCurveTo(W * 0.3, H * 0.45, W * 0.6, H * 0.75, W - 90, 130); g.stroke();
      g.strokeStyle = "#b02a30"; g.lineWidth = 14; g.setLineDash([34, 22]);
      g.beginPath(); g.moveTo(150, H - 150); g.quadraticCurveTo(W / 2, H * 0.25, W - 170, 190); g.stroke();
      g.setLineDash([]);
      for (const [x, y] of [[150, H - 150], [W - 170, 190]] as const) {
        g.fillStyle = "#b02a30"; g.beginPath(); g.arc(x, y, 30, 0, 7); g.fill();
        g.fillStyle = "#ffffff"; g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill();
      }
      g.fillStyle = "#241726"; g.textAlign = "center";
      g.font = "900 78px Arial, sans-serif"; g.fillText("MALANG", 275, H - 215);
      g.fillText("SURABAYA", W - 245, 105);
    };
    const map = textPlane("silvaPeta", 6.0, 4.0, mapDraw);
    map.position.set(0, 5.0, -4.3); peta.add(map);
    this.box(peta, 6.3, 4.3, 0.18, woodDarkM, 0, 5.0, -4.42);

    // --- pintu sidang tertutup (+ celah cahaya saat dibuka untuk umum)
    const sidang = grp("sidang");
    this.box(sidang, 5.4, 6.6, 0.35, woodDarkM, 0, 3.3, -4.15);
    this.doorL = this.box(sidang, 2.35, 6.0, 0.22, woodM, -1.2, 3.0, -3.92);
    this.doorR = this.box(sidang, 2.35, 6.0, 0.22, woodM, 1.2, 3.0, -3.92);
    for (const dx of [-1.2, 1.2]) for (const py of [1.6, 3.4, 5.0])
      this.box(sidang, 1.7, 1.3, 0.1, woodDarkM, dx, py, -3.78);
    for (const dx of [-0.28, 0.28]) {
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), goldM);
      knob.position.set(dx, 3.0, -3.7); knob.castShadow = true; sidang.add(knob);
    }
    sign(sidang, "silvaSidang", ["RUANG SIDANG"], "#22304d", "#f2d492", 88, 5.2, 1.1, 0, 7.15, -4.3);
    sign(sidang, "silvaTertutup", ["TERTUTUP"], "#b02a30", "#ffffff", 138, 3.4, 1.2, 0, 5.9, -3.72);
    this.lightSlit = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 6.0),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.0, 1.2), transparent: true, opacity: 0 }));
    this.lightSlit.position.set(0, 3.0, -3.86); this.lightSlit.layers.set(NOINK); sidang.add(this.lightSlit);

    // --- kalender 7 Januari 2027 dilingkari
    const kalender = grp("kalender");
    const calDraw = (g: CanvasRenderingContext2D, W: number, H: number) => {
      g.fillStyle = "#fffdf4"; g.fillRect(0, 0, W, H);
      g.fillStyle = "#b02a30"; g.fillRect(0, 0, W, 150);
      g.fillStyle = "#ffffff"; g.textAlign = "center";
      g.font = "900 96px Arial, sans-serif"; g.fillText("JANUARI 2027", W / 2, 108);
      g.fillStyle = "#241726"; g.font = "700 74px Arial, sans-serif";
      let n = 1;
      for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) {
        if (n > 31) break;
        const x = 95 + c * 138, y = 270 + r * 128;
        g.fillText(String(n), x, y);
        if (n === 7) {
          g.strokeStyle = "#b02a30"; g.lineWidth = 13;
          g.beginPath(); g.ellipse(x, y - 26, 62, 52, -0.08, 0, 7); g.stroke();
        }
        n++;
      }
    };
    const cal = textPlane("silvaKalender", 4.8, 4.25, calDraw);
    cal.position.set(0, 5.05, -4.3); kalender.add(cal);
    this.box(kalender, 5.1, 4.55, 0.18, woodDarkM, 0, 5.05, -4.42);
  }

  // ---- shot grammar: potong keras per beat, skala bergantian ----
  private shot(f: number): { cam: Key; pan: number; show: string[]; places: Place[]; focus: [number, number, number] } {
    const si = sentenceAt(f), ci = chunkIdxAt(f), g = ci % 2;
    const swing = Math.sin(f / 7); // ayunan halus tangan/kepala, kaki diam
    const tG = talkAt(f, "galih"), tI = talkAt(f, "ibu");
    // gestur per kata: tangan berganti posisi tiap chunk, badan condong,
    // kepala menoleh — tanpa lompat sama sekali
    const galih = (expr: Expr, x: number, z: number, scale = AD): Place => ({
      id: "galih", key: `silva-galih-${expr}-t${tG}-g${g}`,
      draw: drawGalih(expr, { look: -0.4 + swing * 0.2, talk: tG, headTilt: swing * 3, tilt: g ? 2.5 : -1.5,
        armR: g ? armTo(1, [476, 470], [502, 620]) : armTo(1, [464, 590], [505, 720]),
        armL: g ? armTo(-1, [126, 540], [106, 690]) : undefined }),
      x, z, scale,
    });
    const aparat = (expr: Expr, x: number, z: number, scale = AD * 0.98): Place => ({
      id: "aparat", key: `silva-aparat-${expr}-g${g}`,
      draw: drawPerson(APARAT, expr, { seed: 21, look: 0.5, tilt: g ? -2 : 1.5,
        armR: g ? armTo(1, [484, 430], [504, 600]) : armTo(1, [470, 560], [505, 700]) }),
      x, z, scale,
    });
    const ibu = (expr: Expr, x: number, z: number, scale = AD): Place => ({
      id: "ibu", key: `silva-ibu-${expr}-t${tI}-g${g}`,
      draw: drawPerson(IBU, expr, { seed: 17, head: "hijab", look: 0.55, talk: tI, headTilt: swing * 2.5,
        armR: g ? armTo(1, [512, 425], [498, 605]) : armTo(1, [505, 590], [528, 725]) }),
      x, z, scale,
    });
    const warga = (i: number, expr: Expr, x: number, z: number, scale = AD * 0.92): Place => ({
      id: `warga${i}`, key: `silva-warga${i}-${expr}-g${g}`,
      draw: drawPerson(WARGA[i], expr, { seed: 13 + i * 3, look: -0.4, head: i % 2 ? null : "bun",
        tilt: g ? 2 : -2, armR: g ? armTo(1, [472, 470], [500, 620]) : undefined }),
      x, z, scale,
    });
    const wide = K([0, 2.7, 16.4], [0, 2.0, -0.6], 47);
    const med = K([0, 2.3, 11.6], [0, 1.95, -0.2], 46);
    const closeL = K([-1.5, 2.1, 8.8], [-1.25, 1.85, 0.6], 45);
    const closeR = K([1.5, 2.1, 8.8], [1.25, 1.85, 0.6], 45);
    const closeC = K([0, 2.05, 8.6], [0, 1.85, 0.4], 45);

    switch (si) {
      case 0: // hook: kursi kosong besar tengah, Galih reaksi kanan
        return { cam: med, pan: 0.15, show: ["kelas"], focus: [0, 1.8, 0.4], places: [
          galih("stern", 1.22, 2.85)] };
      case 1: // konferensi pers: aparat menunjuk jadwal ujian
        return f < 155
          ? { cam: wide, pan: -0.2, show: ["pers"], focus: [0, 2.2, -0.8], places: [
              aparat("neutral", 1.28, 1.90, AD * 0.96), galih("stern", -1.28, 2.85, AD * 0.94)] }
          : { cam: closeR, pan: 0.12, show: ["pers"], focus: [1.2, 2.2, -0.4], places: [
              aparat("neutral", 1.22, 2.35, AD * 1.02)] };
      case 2: // buku undang-undang
        return { cam: med, pan: 0.15, show: ["buku"], focus: [0, 2.2, -0.6], places: [
          galih("neutral", -1.30, 2.85, AD * 0.94), aparat("neutral", 1.30, 2.70, AD * 0.92)] };
      case 3: // urutan: jadwal di depan keadilan
        return f < 461
          ? { cam: closeL, pan: -0.12, show: ["urutan"], focus: [-1.2, 2.4, -1], places: [
              galih("stern", -1.12, 2.90, AD * 1.02), ibu("nervous", 1.30, 3.00, AD * 0.90)] }
          : { cam: med, pan: 0.15, show: ["urutan"], focus: [0, 2.4, -1.4], places: [
              galih("stern", -1.30, 2.90, AD * 0.94), aparat("nervous", 1.30, 2.70, AD * 0.92)] };
      case 4: // publik marah, ujian dilarang
        return f < 671
          ? { cam: wide, pan: 0.2, show: ["publik"], focus: [0, 2.0, 0.6], places: [
              warga(0, "stern", -2.15, 2.55, AD * 0.80), ibu("stern", -1.08, 2.95, AD * 0.84), warga(3, "stern", 0.0, 2.60, AD * 0.80),
              warga(4, "nervous", 1.08, 2.95, AD * 0.80), galih("neutral", 2.15, 2.70, AD * 0.84)] }
          : { cam: med, pan: -0.15, show: ["pers"], focus: [0, 2.2, -0.8], places: [
              aparat("nervous", 1.30, 2.45, AD * 0.94), ibu("stern", -1.30, 2.95, AD * 0.94)] };
      case 5: // ibu bertanya
        return f < 856
          ? { cam: med, pan: 0.12, show: ["publik"], focus: [-0.6, 1.9, 0.8], places: [
              ibu("nervous", -1.28, 2.90, AD * 0.94), galih("neutral", 1.30, 2.85, AD * 0.94)] }
          : { cam: closeL, pan: -0.1, show: ["tanya"], focus: [-1.3, 2.1, 0.6], places: [
              ibu("stern", -1.05, 2.90, AD * 1.04), aparat("nervous", 1.32, 2.75, AD * 0.90)] };
      case 6: // papan nama dicopot lalu demosi 5
        return f < 1068
          ? { cam: med, pan: 0.15, show: ["kantor"], focus: [0, 3.2, -2], places: [
              galih("neutral", -1.30, 2.90, AD * 0.94), warga(1, "nervous", 1.32, 2.85, AD * 0.92)] }
          : { cam: closeC, pan: -0.12, show: ["kantor", "demosi5"], focus: [0, 3.0, -2.4], places: [
              galih("stern", -0.42, 2.95, AD * 0.92)] };
      case 7: // demosi 7
        return { cam: med, pan: 0.12, show: ["kantor", "demosi7"], focus: [0, 3.0, -2.4], places: [
          galih("stern", 1.30, 2.90, AD * 0.94), ibu("neutral", -1.30, 2.95, AD * 0.94)] };
      case 8: // banding
        return { cam: closeR, pan: 0.1, show: ["banding"], focus: [0.8, 2.6, -1.6], places: [
          aparat("nervous", 1.05, 2.75, AD * 1.02)] };
      case 9: // peta Malang -> Surabaya
        return { cam: med, pan: 0.2, show: ["peta"], focus: [0, 2.8, -2], places: [
          galih("neutral", -1.30, 2.90, AD * 0.94), warga(5, "nervous", 1.32, 2.85, AD * 0.92)] };
      case 10: // pintu sidang tertutup
        return f < 1573
          ? { cam: wide, pan: -0.15, show: ["sidang"], focus: [0, 2.8, -2], places: [
              ibu("nervous", -1.30, 2.90, AD * 0.94), galih("neutral", 1.30, 2.90, AD * 0.94)] }
          : { cam: closeC, pan: 0.1, show: ["sidang"], focus: [0, 3.0, -2.6], places: [
              galih("stern", -1.22, 2.95, AD * 0.96)] };
      case 11: // keadilan jangan ikut tertutup: celah cahaya
        return { cam: med, pan: 0.12, show: ["sidang"], focus: [0, 2.8, -2], places: [
          ibu("stern", -1.30, 2.90, AD * 0.94), galih("stern", 1.30, 2.90, AD * 0.94)] };
      case 12: // kalender 7 Januari
        return f < 1869
          ? { cam: med, pan: -0.12, show: ["kalender"], focus: [0, 2.9, -2], places: [
              galih("neutral", -1.30, 2.90, AD * 0.94), ibu("neutral", 1.30, 2.95, AD * 0.94)] }
          : { cam: closeC, pan: 0.1, show: ["kalender"], focus: [0, 3.1, -2.6], places: [
              galih("stern", 1.22, 2.95, AD * 0.96)] };
      case 13: // aparat diuji, bukan jadwal
        return f < 2005
          ? { cam: closeR, pan: 0.12, show: ["pers"], focus: [1.2, 2.2, -0.4], places: [
              aparat("nervous", 1.05, 2.40, AD * 1.04)] }
          : { cam: med, pan: -0.15, show: ["sidang"], focus: [0, 2.8, -2], places: [
              galih("stern", -1.16, 2.90, AD * 0.92), ibu("stern", 1.16, 2.95, AD * 0.92)] };
      case 14: // kursi kosong kembali
        return { cam: med, pan: 0.1, show: ["kelas"], focus: [0, 1.8, 0.4], places: [
          galih("nervous", 1.30, 2.90, AD * 0.94), ibu("nervous", -1.30, 2.95, AD * 0.94)] };
      default: // penutup: kursi kosong close, hening
        return { cam: closeC, pan: 0, show: ["kelas"], focus: [0, 1.7, 0.4], places: [
          galih("stern", 0.92, 2.95, AD * 0.94)] };
    }
  }

  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const L = LIGHTS.day;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade);
    TONE.uShadeLift.value.set(...L.lift); TONE.uLambert.value = L.lambert;
    TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term;
    TONE.uSat.value = 1.02; // palet muram terkunci
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade;
    CHAR.uGrad.value = L.charGrad; CHAR.uBodyGrad.value = L.bodyGrad;
    CHAR.uSideTint.value.set(...L.sideTint);
    scene.background = untone(LOOK.day.sky.c[1]);
    scene.fog = new THREE.Fog(untone(L.fog), 34, 190);
    this.sun.intensity = L.sunI; this.sun.color.set(L.sunCol);
    this.hemi.intensity = L.hemiI; this.hemi.color.set(L.sky);

    const shot = this.shot(f);
    // potong keras: kamera diam push pelan + pan kecil dalam shot
    const si = sentenceAt(f);
    const shotStart = SENT_START[si];
    const k = clamp01((f - shotStart) / 90);
    const pushK = k * 0.045;
    const pos: [number, number, number] = [
      lerp(shot.cam.pos[0], shot.cam.look[0], pushK) + shot.pan * k,
      lerp(shot.cam.pos[1], shot.cam.look[1], pushK),
      lerp(shot.cam.pos[2], shot.cam.look[2], pushK),
    ];
    cam.layers.enable(NOINK);
    cam.position.set(pos[0], pos[1], pos[2]);
    cam.up.set(0, 1, 0);
    cam.lookAt(V(shot.cam.look[0], shot.cam.look[1], shot.cam.look[2]));
    cam.fov = shot.cam.fov; cam.near = 0.2; cam.far = 900;
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    this.sun.position.set(shot.cam.look[0] + 12, 17, shot.cam.look[2] + 13);
    this.sun.target.position.set(shot.cam.look[0], 0, shot.cam.look[2]);

    for (const [name, g] of Object.entries(this.groups)) g.visible = shot.show.includes(name);
    // lokasi per beat: set + cahaya berganti mengikuti beat, bukan satu
    // latar untuk semua (bos 2026-12-26)
    const envName = shot.show.includes("kelas") ? "envKelas"
      : shot.show.includes("pers") ? "envPers"
      : shot.show.includes("publik") || shot.show.includes("tanya") ? "envJalan"
      : shot.show.includes("sidang") ? "envSidang"
      : shot.show.includes("kalender") ? "envKalender"
      : "envKantor"; // buku/urutan/kantor/demosi/banding/peta
    if (this.groups[envName]) this.groups[envName].visible = true;
    const envLight: Record<string, { sun: number; hemi: number; sat: number; bg: string; fog: string }> = {
      envKelas: { sun: 1.05, hemi: 1.05, sat: 1.04, bg: "#a9c4a4", fog: "#b9cdb2" },
      envPers: { sun: 0.82, hemi: 0.9, sat: 1.0, bg: "#33415e", fog: "#3d4c6b" },
      envKantor: { sun: 0.95, hemi: 1.0, sat: 1.02, bg: "#c4ad8a", fog: "#cbb691" },
      envJalan: { sun: 1.3, hemi: 1.2, sat: 1.1, bg: "#9fc7e8", fog: "#bcd9ef" },
      envSidang: { sun: 0.78, hemi: 0.85, sat: 0.98, bg: "#5a4636", fog: "#66503e" },
      envKalender: { sun: 1.12, hemi: 1.1, sat: 1.03, bg: "#a9c6de", fog: "#bcd4e8" },
    };
    const el = envLight[envName];
    this.sun.intensity = L.sunI * el.sun;
    this.hemi.intensity = L.hemiI * el.hemi;
    TONE.uSat.value = el.sat;
    scene.background = untone(el.bg);
    scene.fog = new THREE.Fog(untone(el.fog), 34, 190);
    // papan nama jabatan: miring lalu jatuh saat "dicopot" (f1057)
    const fallK = si < 6 ? 0 : si === 6 ? glide(clamp01((f - 1057) / 40)) : 1;
    this.nameplate.visible = si === 6;
    this.nameplate.position.y = lerp(4.7, 1.05, fallK);
    this.nameplate.position.x = lerp(0, 1.18, fallK);
    this.nameplate.rotation.z = lerp(0, -0.20, fallK);
    // kertas jadwal: terangkat saat diumumkan, turun/dicoret setelah dilarang
    const schedK = si === 1 ? glide(clamp01((f - 155) / 30)) : si >= 4 ? 1 - glide(clamp01((f - 686) / 40)) : 1;
    this.schedPaper.position.y = lerp(2.35, 3.45, schedK);
    this.schedPaper.rotation.z = lerp(0.35, -0.06, schedK);
    // pintu sidang: celah cahaya membuka di "jangan ikut tertutup" + putusan
    const openK = si < 11 ? 0 : si === 11 ? glide(clamp01((f - 1718) / 45)) * 0.55
      : si === 12 ? 0.55 + glide(clamp01((f - 1869) / 40)) * 0.45 : si === 13 ? 1 : 0;
    this.doorL.position.x = -1.2 - openK * 0.55;
    this.doorR.position.x = 1.2 + openK * 0.55;
    (this.lightSlit.material as THREE.MeshBasicMaterial).opacity = openK * 0.9;
    this.lightSlit.scale.x = 0.4 + openK * 2.2;

    for (const a of this.actors) a.mesh.visible = false;
    for (const bl of this.blobs) bl.visible = false;
    shot.places.slice(0, this.actors.length).forEach((pl, i) => {
      const a = this.actors[i];
      a.r = this.pool.req(pl.key, 1080, 1800, 1.8, pl.draw);
      a.mesh.visible = true;
      const bob = (Math.sin(f / 11 + i * 2.1) + 1) * 0.012; // napas halus, kaki menapak tidak tenggelam
      a.mesh.position.set(pl.x, bob, pl.z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - pl.x, cam.position.z - pl.z),
        (pl.rotZ ?? 0) + Math.sin(f / 13 + i * 1.9) * 0.01);
      a.mesh.scale.setScalar(pl.scale ?? 1);
      a.mesh.castShadow = true;
      const bl = this.blobs[i];
      bl.visible = true;
      bl.position.set(pl.x, 0.04, pl.z + 0.06);
      bl.scale.setScalar((pl.scale ?? 1) * 1.34);
    });
    this.pool.flush();
    for (const a of this.actors) if (a.mesh.visible) a.bind();
    return V(shot.focus[0], shot.focus[1], shot.focus[2]);
  }
}
