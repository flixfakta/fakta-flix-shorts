// Proof satu adegan Silva — prinsip video contoh bos (bedah frame by frame
// 2026-12-27, research_notes/contoh-vs-silva): kamera bergerak tiap shot
// (dolly/orbit 10-20%+), whip pan antar lokasi, foreground blur selalu ada,
// set miring 4 lapis, satu cahaya praktis terlihat (lampu jalan / lampu
// studio) hangat lawan senja biru, bukti = kertas jadwal ujian DIPEGANG
// aparat lalu berganti cap DILARANG (bukan papan melayang), caption kecil
// 1 kata, skala wide->insert->medium->close-up berani, kerumunan berlapis
// kedalaman. Lipsync HANYA dialog ibu (f>=275 "kalau tidak viral..."),
// narasi mulut semua tertutup termasuk Galih. Tanpa kebiasaan karakter,
// terdakwa anak tidak ditampilkan, pengeroyokan tidak diperagakan.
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
import { whipAt } from "./storySilvaProof";

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerp3 = (a: number[], b: number[], k: number): [number, number, number] =>
  [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

const APARAT: Outfit = { jacket: "#31497a", pants: "#232c42", boots: INK, hat: "cap", cap: "#1d2942", hair: "#17130f", buttons: "#ffd97a", skin: "#d9a06b", build: "stout" };
const IBU: Outfit = { jacket: "#8a5aa8", pants: "#3e3448", boots: INK, hat: null, dress: "#a34d8a", skin: "#e0aa76", build: "stout" };

type Place = { id: string; key: string; draw: (p: Pen) => void; x: number; z: number; scale: number; rotZ?: number };
type CamKey = { from: number[]; to: number[]; lookFrom: number[]; lookTo: number[]; fovFrom: number; fovTo: number };

export class SilvaProofWorld {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private blobs: THREE.Mesh[] = [];
  private sun: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;
  private groups: Record<string, THREE.Group> = {};
  private lampLights: THREE.PointLight[] = [];

  constructor(kit: Kit) {
    void kit;
    const R = this.root;
    // langit senja biru, horizon hangat tipis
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

    const blobTex = ctex("blobSilvaProof", 128, 128, (g) => {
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
  /** cahaya praktis terlihat: bohlam emissive >1 (bloom) + halo + point light hangat */
  private practicalLamp(parent: THREE.Object3D, x: number, y: number, z: number, r = 0.22) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.3, 1.15) }));
    bulb.position.set(x, y, z); bulb.layers.set(NOINK); parent.add(bulb);
    const glowTex = ctex("lampGlowProof", 128, 128, (g) => {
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
    pl.position.set(x, y, z + 0.4); parent.add(pl); this.lampLights.push(pl);
    return bulb;
  }

  private buildJalan() {
    const g = new THREE.Group(); this.root.add(g); this.groups.jalan = g;
    const tint = (key: string, tex: "clay_plaster" | "wood_planks" | "park_dirt" | "leafy_grass",
      c: [number, number, number], rx = 3, ry = 1.6) =>
      lam(key, () => ({ map: rep(phTex(tex), rx, ry), color: new THREE.Color(c[0], c[1], c[2]) }));
    const solid = (key: string, color: string) => lam(key, () => ({ color }));
    const woodDark = tint("proofWoodDark", "wood_planks", [0.42, 0.3, 0.22], 1.4, 1);
    const paper = solid("proofPaper", "#fff6df");

    // lapis 1 foreground: aspal gelap diagonal + garis jalan miring + trotoar
    const road = new THREE.Mesh(new THREE.PlaneGeometry(70, 44),
      tint("proofRoad", "park_dirt", [0.24, 0.3, 0.46], 16, 11));
    road.rotation.x = -Math.PI / 2; road.position.set(0, 0, 5); road.receiveShadow = true; g.add(road);
    for (let i = -4; i <= 4; i++)
      this.box(g, 1.7, 0.02, 0.26, paper, i * 2.7 - 1.5, 0.02, 3.4 - i * 0.55, 0.42);
    this.box(g, 40, 0.16, 2.4, tint("proofWalk", "clay_plaster", [0.72, 0.74, 0.8], 10, 1), 0, 0.08, -2.9, 0.1);
    // kerucut foreground kiri bawah (blur DOF)
    this.cyl(g, 0.07, 0.4, 1.0, solid("proofCone", "#e06a24"), -2.9, 0.5, 5.6);
    this.cyl(g, 0.23, 0.3, 0.22, paper, -2.9, 0.52, 5.6);
    // rumput tepi kanan foreground
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(16, 5),
      tint("proofGrass", "leafy_grass", [0.4, 0.62, 0.4], 8, 1.4));
    grass.rotation.x = -Math.PI / 2.15; grass.rotation.z = 0.3;
    grass.position.set(6.5, -0.4, 7.5); g.add(grass);

    // lapis 3: gerbang besi kantor MIRING 0.38 rad + pilar + pohon
    const gate = new THREE.Group(); gate.position.set(0.6, 0, -4.6); gate.rotation.y = 0.38; g.add(gate);
    const iron = solid("proofIron", "#2c3442");
    for (let i = 0; i <= 18; i++)
      this.cyl(gate, 0.05, 0.05, 3.3, iron, -7.2 + i * 0.8, 2.05, 0);
    this.box(gate, 15, 0.15, 0.15, iron, 0, 3.65, 0);
    this.box(gate, 15, 0.15, 0.15, iron, 0, 1.15, 0);
    for (const sx of [-4.4, 4.4]) {
      this.box(gate, 0.95, 4.6, 0.95, tint("proofPillar", "clay_plaster", [0.85, 0.74, 0.62], 1, 2.2), sx, 2.3, 0);
      this.ball(gate, 0.36, solid("proofGold", "#d9c27a"), sx, 4.85, 0);
    }
    // papan nama kantor di gerbang (benda dunia, satu-satunya teks set)
    const sign = textPlane("proofKantorSign", 4.6, 1.0, signDraw(["KANTOR APARAT"], "#22304d", "#f2d492", 96));
    sign.position.set(0, 4.35, 0.12); gate.add(sign);
    for (const [tx, tz, ts] of [[-5.6, -3.2, 1.15], [6.2, -4.4, 1.35], [-8.5, -6.5, 1.6]] as const) {
      this.cyl(g, 0.18 * ts, 0.27 * ts, 2.8 * ts, woodDark, tx, 1.4 * ts, tz);
      this.ball(g, 1.35 * ts, solid("proofTree", "#3d6a42"), tx, 3.9 * ts, tz, 0.95);
      this.ball(g, 0.95 * ts, solid("proofTree2", "#4d7d4c"), tx + 0.8 * ts, 4.7 * ts, tz, 0.95);
    }
    // lapis 4: gedung jauh miring beragam, jendela menyala hangat
    const bCols: [number, number, number][] = [[0.62, 0.55, 0.52], [0.45, 0.55, 0.78], [0.66, 0.5, 0.46], [0.5, 0.64, 0.58], [0.58, 0.52, 0.72]];
    [[-8.5, 9, 3.8, 0.3], [-4.2, 12, 3.2, -0.18], [0.2, 7.5, 3.6, 0.22], [4.4, 10.5, 3, -0.3], [8.6, 8.5, 3.8, 0.16]]
      .forEach(([bx, bh, bw, ry], bi) => {
        const b = new THREE.Group(); b.position.set(bx, 0, -12.5); b.rotation.y = ry; g.add(b);
        this.box(b, bw, bh, 2.2, tint(`proofBld${bi}`, "clay_plaster", bCols[bi], 1.4, 2.6), 0, bh / 2, 0);
        this.box(b, bw + 0.5, 0.4, 2.7, woodDark, 0, bh + 0.2, 0);
        for (let wy = 1.8; wy < bh - 0.9; wy += 1.8)
          for (let wx = -bw / 2 + 0.6; wx < bw / 2 - 0.3; wx += 1.0) {
            const lit = (Math.round(wy * 3 + wx * 7 + bi) % 3) !== 0;
            const win = this.box(b, 0.55, 0.75, 0.08,
              lit ? new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.12, 0.62) })
                  : solid("proofWinDark", "#33415e"), wx, wy, 1.14);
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
    const woodDark = tint("proofWoodDark2", "wood_planks", [0.4, 0.29, 0.21], 1.4, 1);
    // lantai karpet merah gelap (foreground bawah)
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 40),
      tint("proofCarpet", "clay_plaster", [0.5, 0.2, 0.24], 14, 10));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 5); floor.receiveShadow = true; g.add(floor);
    // backdrop navy MIRING + logo titik + tirai samping
    const back = new THREE.Group(); back.position.set(0.4, 0, -4.2); back.rotation.y = -0.3; g.add(back);
    this.box(back, 17, 11, 0.4, tint("proofBackdrop", "clay_plaster", [0.2, 0.3, 0.72], 3, 1.8), 0, 5.5, 0);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) {
      const d = new THREE.Mesh(new THREE.CircleGeometry(0.22, 20),
        solid(r % 2 ? "proofLogoGold" : "proofLogoPale", r % 2 ? "#8a7434" : "#5d7396"));
      d.position.set(-5.2 + c * 1.3, 3.1 + r * 1.45, 0.24); back.add(d);
    }
    const banner = textPlane("proofPersBanner", 4.4, 0.95, signDraw(["KONFERENSI PERS"], "#22304d", "#f2d492", 84));
    banner.position.set(0.2, 6.6, 0.26); back.add(banner);
    for (const sx of [-5.4, 6.2])
      this.box(g, 1.3, 10.5, 0.4, solid("proofCurtain", "#18263f"), sx, 4.9, -3.4, sx < 0 ? 0.45 : -0.45);
    // meja pers miring + mikrofon (benda dunia)
    const table = new THREE.Group(); table.position.set(0.3, 0, -1.5); table.rotation.y = 0.16; g.add(table);
    this.box(table, 6.8, 0.22, 1.6, woodDark, 0, 1.55, 0);
    this.box(table, 6.8, 1.45, 0.24, solid("proofTableFront", "#22304d"), 0, 0.8, 0.68);
    for (const mx of [-1.9, -0.2, 1.6]) {
      this.cyl(table, 0.035, 0.035, 0.95, solid("proofMicStem", "#20242e"), mx, 2.1, 0.25, 0.18);
      this.ball(table, 0.19, solid("proofMicHead", "#c0353a"), mx + 0.09, 2.62, 0.25);
      this.box(table, 0.36, 0.32, 0.36, solid("proofMicBox", "#fff6df"), mx + 0.04, 2.2, 0.25);
    }
    // cahaya praktis: lampu studio kiri terlihat + halo; kanan redup
    for (const [sx, on] of [[-4.3, true], [4.9, false]] as const) {
      this.cyl(g, 0.05, 0.05, 3.9, solid("proofStand", "#20242e"), sx, 1.95, -2.2);
      this.box(g, 0.78, 0.78, 0.5, solid("proofLampBox", "#20242e"), sx, 4.25, -2.2, sx < 0 ? 0.5 : -0.5);
      if (on) this.practicalLamp(g, sx + 0.28, 4.25, -1.95, 0.3);
      else {
        const face = new THREE.Mesh(new THREE.CircleGeometry(0.27, 20), solid("proofLampOff", "#5d6d86"));
        face.position.set(sx - 0.24, 4.25, -1.98); face.rotation.y = -0.5; g.add(face);
      }
    }
    // kamera tripod foreground kanan tepi (blur)
    const camBody = solid("proofCamBody", "#171c26");
    this.box(g, 0.62, 0.48, 0.95, camBody, 3.1, 1.9, 5.4, -0.3);
    this.cyl(g, 0.15, 0.19, 0.45, solid("proofCamLens", "#39435a"), 2.95, 1.9, 4.85, 0, Math.PI / 2);
    for (const [lx, rz] of [[-0.34, 0.34], [0.34, -0.34], [0, 0]] as const)
      this.cyl(g, 0.04, 0.04, 1.9, camBody, 3.1 + lx * 0.6, 0.85, 5.4, rz);
    const rec = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.3, 0.3) }));
    rec.position.set(3.32, 2.2, 5.85); rec.layers.set(NOINK); g.add(rec);
  }

  // ---- shot grammar: kamera tidak pernah diam ----
  private shot(f: number): { cam: CamKey; u: number; show: string; places: Place[]; focus: [number, number, number] } {
    const g = Math.floor(f / 13) % 2; // pose berganti per ~kata, kaki menapak
    const swing = Math.sin(f / 7);
    // lipsync HANYA dialog ibu f>=275; narasi semua mulut tertutup
    const talkIbu = f >= 275 && f <= 392
      ? Math.round((0.45 + 0.55 * Math.abs(Math.sin((f - 275) * 0.85))) * 4) / 4 : 0;
    const galih = (expr: Expr, x: number, z: number, scale: number): Place => ({
      id: "galih", key: `proof-galih-${expr}-g${g}`,
      draw: drawGalih(expr, { look: -0.4 + swing * 0.2, talk: 0, headTilt: swing * 3, tilt: g ? 2.5 : -1.5,
        armR: g ? armTo(1, [476, 470], [502, 620]) : armTo(1, [464, 590], [505, 720]),
        armL: g ? armTo(-1, [126, 540], [106, 690]) : undefined }),
      x, z, scale,
    });
    const ibu = (expr: Expr, x: number, z: number, scale: number): Place => ({
      id: "ibu", key: `proof-ibu-${expr}-t${talkIbu}-g${g}`,
      draw: drawPerson(IBU, expr, { seed: 17, head: "hijab", look: 0.55, talk: talkIbu, headTilt: swing * 2.5,
        tilt: g ? 2 : -1.5,
        armR: g ? armTo(1, [512, 425], [498, 605]) : armTo(1, [505, 590], [528, 725]),
        armL: g ? undefined : armTo(-1, [118, 560], [100, 700]) }),
      x, z, scale,
    });
    const aparat = (expr: Expr, x: number, z: number, scale: number, paperLines: string[] | null): Place => ({
      id: "aparat", key: `proof-aparat-${expr}-g${g}-${paperLines ? paperLines.join("/") : "nopaper"}`,
      draw: drawPerson(APARAT, expr, { seed: 21, look: -0.5, tilt: g ? -2.5 : 1.5,
        prop: paperLines ? "paper" : null, paperLines: paperLines ?? undefined,
        armR: paperLines ? armTo(1, [458, 836], [520, 720], true, APARAT.skin)
          : g ? armTo(1, [484, 430], [504, 600]) : armTo(1, [470, 560], [505, 700]),
        armL: g ? armTo(-1, [116, 480], [96, 640]) : undefined }),
      x, z, scale,
    });
    const warga = (i: number, expr: Expr, x: number, z: number, scale: number): Place => ({
      id: `warga${i}`, key: `proof-warga${i}-${expr}-g${g}`,
      draw: drawPerson(WARGA[i], expr, { seed: 13 + i * 3, look: -0.4, head: i % 2 ? null : "bun",
        tilt: g ? 2.5 : -2,
        armR: g ? armTo(1, [488, 400], [508, 590]) : armTo(1, [470, 570], [502, 710]),
        armL: g ? undefined : armTo(-1, [112, 470], [92, 630]) }),
      x, z, scale,
    });

    if (f < 90) {
      // A wide jalan senja: orbit+dolly, kerumunan BERLAPIS (fg besar tepi,
      // ibu/Galih tengah, warga kecil belakang), massa maju saat "turun" f59
      const adv = glide(clamp01((f - 53) / 34));
      return {
        cam: { from: [-4.6, 1.55, 11.2], to: [3.2, 2.05, 8.4], lookFrom: [0.4, 2.0, -1.2], lookTo: [-0.5, 1.95, 0.2], fovFrom: 51, fovTo: 46 },
        u: f / 90, show: "jalan", focus: [-0.5, 2.0, 0.8],
        places: [
          warga(0, "stern", -3.8 + adv * 0.3, 4.9 + adv * 0.5, 2.1),   // foreground tepi kiri, blur
          ibu("stern", -0.85, 1.15 + adv * 0.85, 1.78),
          galih("stern", 1.15, 0.55 + adv * 0.7, 1.72),
          warga(3, "stern", 2.5, 1.5 + adv * 0.6, 1.6),
          warga(4, "nervous", -2.35, -0.5 + adv * 0.8, 1.45),
          warga(5, "stern", 0.15, -1.15 + adv * 0.9, 1.38),
          warga(1, "stern", 4.7, 4.6 + adv * 0.4, 2.05),                  // foreground tepi kanan, blur
        ],
      };
    }
    if (f < 127) {
      // B1 insert ekstrem: kertas JADWAL UJIAN di tangan aparat memenuhi frame,
      // kamera push+orbit; cap berganti saat "dilarang" f102
      const banned = f >= 102;
      return {
        cam: { from: [2.9, 2.4, 6.8], to: [1.45, 1.8, 4.35], lookFrom: [0.7, 1.65, 1.2], lookTo: [0.95, 1.3, 1.35], fovFrom: 48, fovTo: 44 },
        u: (f - 90) / 37, show: "pers", focus: [0.95, 1.35, 1.35],
        places: [aparat(banned ? "nervous" : "neutral", 0.02, 1.35, 2.05,
          banned ? ["UJIAN", "DILARANG"] : ["JADWAL", "UJIAN"])],
      };
    }
    if (f < 198) {
      // B2 medium pers: aparat kertas DILARANG, bahu ibu foreground blur kiri,
      // kamera orbit keluar; "dicabut" f155 aparat menunduk (tilt)
      return {
        cam: { from: [-3.4, 2.45, 7.6], to: [-0.85, 2.05, 5.55], lookFrom: [0.3, 1.9, 0.6], lookTo: [0.55, 1.85, 0.8], fovFrom: 48, fovTo: 45 },
        u: (f - 127) / 71, show: "pers", focus: [0.55, 1.9, 0.8],
        places: [
          ibu("stern", -2.85, 4.1, 1.95),                                  // foreground blur
          { ...aparat(f >= 155 ? "nervous" : "neutral", 0.75, 0.75, 1.85, ["UJIAN", "DILARANG"]),
            rotZ: f >= 155 ? 0.045 : 0 },
          galih("stern", 2.45, 0.2, 1.55),
        ],
      };
    }
    if (f < 268) {
      // C medium jalan: ibu+Galih, dolly orbit, lampu jalan praktis di frame,
      // kerucut+bahu warga foreground; narasi mulut tertutup
      return {
        cam: { from: [4.1, 1.65, 9.0], to: [1.1, 2.05, 6.5], lookFrom: [-0.1, 2.0, 0.2], lookTo: [-0.55, 1.95, 0.7], fovFrom: 49, fovTo: 45 },
        u: (f - 198) / 70, show: "jalan", focus: [-0.6, 2.0, 0.8],
        places: [
          ibu(f >= 227 ? "stern" : "nervous", -0.85, 0.85, 1.82),
          galih("neutral", 1.05, 0.35, 1.7),
          warga(2, "nervous", -3.2, 4.7, 2.25),                           // foreground blur
          warga(4, "stern", 2.7, -0.9, 1.42),
        ],
      };
    }
    // D close-up ibu dialog: skala 60-70%, orbit push pelan terus, aparat
    // foreground blur kanan, halo lampu jalan di belakang ibu
    return {
      cam: { from: [-2.7, 2.3, 6.6], to: [0.7, 2.05, 5.45], lookFrom: [-0.4, 2.05, 0.9], lookTo: [-0.3, 2.0, 1.0], fovFrom: 47, fovTo: 43 },
      u: (f - 268) / 182, show: "jalan", focus: [-0.32, 2.05, 1.0],
      places: [
        ibu(f >= 313 ? "nervous" : "stern", -0.35, 1.0, 1.86),
        aparat("nervous", 2.55, 3.7, 2.35, null),                         // foreground blur kanan
        galih("stern", -2.5, -0.6, 1.5),
      ],
    };
  }

  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const L = LIGHTS.day;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade);
    TONE.uShadeLift.value.set(...L.lift); TONE.uLambert.value = L.lambert;
    TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term;
    TONE.uSat.value = 1.12; // subjek jenuh lawan senja biru
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade;
    CHAR.uGrad.value = L.charGrad; CHAR.uBodyGrad.value = L.bodyGrad;
    CHAR.uSideTint.value.set(...L.sideTint);
    scene.background = untone("#46608c");
    scene.fog = new THREE.Fog(untone("#54688c"), 26, 120);

    const shot = this.shot(f);
    const k = glide(clamp01(shot.u));
    const whip = whipAt(f);
    const pos = lerp3(shot.cam.from, shot.cam.to, k);
    const look = lerp3(shot.cam.lookFrom, shot.cam.lookTo, k);
    // whip pan: sapuan yaw cepat + fov melebar di transisi
    const whipDir = f < 150 ? 1 : -1;
    pos[0] += whip * whipDir * 1.35;
    look[0] += whip * whipDir * 2.2;
    cam.layers.enable(NOINK);
    cam.position.set(pos[0], pos[1], pos[2]);
    cam.up.set(0, 1, 0);
    cam.lookAt(V(look[0], look[1], look[2]));
    cam.rotateZ(whip * 0.05 + Math.sin(f / 40) * 0.012); // roll hidup halus
    cam.fov = lerp(shot.cam.fovFrom, shot.cam.fovTo, k) + whip * 14;
    cam.near = 0.2; cam.far = 900;
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    this.sun.position.set(look[0] + 11, 14, look[2] + 10);
    this.sun.target.position.set(look[0], 0, look[2]);
    // halo lampu selalu menghadap kamera
    this.root.traverse((o) => { if (o.name === "lampGlow") o.quaternion.copy(cam.quaternion); });

    for (const [name, g] of Object.entries(this.groups)) g.visible = name === shot.show;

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
