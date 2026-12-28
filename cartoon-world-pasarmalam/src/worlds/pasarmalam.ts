// Pasar malam hook still: vertical 720x1280, cartoon-world engine.
// Galih (2D ink-outline hero card) large in front of the genset behind a night market:
// hundreds of stall + ferris-wheel lights on, thick cable to the distribution panel,
// one dead bulb as the hook evidence. Script voice: "aku" only, never "aku Galih".
import * as THREE from "three";
import { World, WAssets, makeSky, makeFogCard, Particles, glyphTex, contactBlob, hash, lerp, smoother } from "../kit/worldsKit";
import { NOINK } from "../kit/ink";

export const PASARMALAM_MODELS: string[] = [];
export const PASARMALAM_TEX: string[] = [];

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const GALIH = V(2.35, 0, 4.6);

type PersonOpts = {
  shirt: string; pants: string; skin?: string; hair?: string;
  hijab?: string; caping?: boolean; headband?: boolean; point?: boolean; stickman?: boolean;
  look?: number; expr?: "smile" | "wow" | "focus"; skirt?: boolean;
};

// Draw one villager as a flat ink-outlined card (600x1000 design space), side-ish pose looking left.
function personTex(key: string, o: PersonOpts) {
  return glyphTex(key, 600, 1000, (g) => {
    const ink = "#1c1410", skin = o.skin ?? "#c98a5a", hair = o.hair ?? "#201612";
    g.lineJoin = "round"; g.lineCap = "round";
    const shape = (pts: [number, number][], fill: string, lw = 13) => {
      g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
      g.fillStyle = fill; g.fill(); g.strokeStyle = ink; g.lineWidth = lw; g.stroke();
    };
    const ell = (x: number, y: number, rx: number, ry: number, fill: string, lw = 13) => {
      g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      g.fillStyle = fill; g.fill(); g.strokeStyle = ink; g.lineWidth = lw; g.stroke();
    };
    const limb = (pts: [number, number][], fill: string, w: number) => {
      g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.strokeStyle = ink; g.lineWidth = w + 15; g.stroke();
      g.strokeStyle = fill; g.lineWidth = w; g.stroke();
    };
    if (o.stickman) {
      // Benchmark stickman hero: round head, narrow capsule body, stick arms/legs.
      // Galih markers simplified but readable: white headband, white buttoned shirt, dark-blue legs.
      const look = o.look ?? -0.6, fx = look * 22;
      // stick legs (dark blue = celana) + small shoes
      limb([[272, 630], [262, 790], [256, 928]], o.pants, 17);
      limb([[338, 630], [350, 790], [360, 928]], o.pants, 17);
      ell(244, 950, 42, 18, "#2c211a", 10); ell(374, 950, 42, 18, "#2c211a", 10);
      // far stick arm resting down
      limb([[368, 408], [438, 540], [430, 668]], o.shirt, 21);
      ell(430, 684, 23, 25, skin, 10);
      // narrow capsule shirt body, rounded bottom like benchmark coat
      g.beginPath();
      g.moveTo(238, 352); g.lineTo(372, 352);
      g.quadraticCurveTo(392, 352, 390, 470); g.lineTo(382, 596);
      g.quadraticCurveTo(380, 656, 305, 656); g.quadraticCurveTo(230, 656, 228, 596);
      g.lineTo(220, 470); g.quadraticCurveTo(218, 352, 238, 352); g.closePath();
      g.fillStyle = o.shirt; g.fill(); g.strokeStyle = ink; g.lineWidth = 15; g.stroke();
      // collar + black buttons down the middle
      shape([[272, 352], [338, 352], [305, 398]], "#e8e2d2", 9);
      g.fillStyle = ink;
      for (const y of [452, 526, 600]) { g.beginPath(); g.arc(305, y, 10, 0, Math.PI * 2); g.fill(); }
      // near stick arm pointing left at the genset
      limb([[242, 414], [140, 442], [66, 428]], o.shirt, 23);
      ell(56, 426, 25, 23, skin, 10);
      limb([[56, 426], [14, 418]], skin, 15);
      // round head
      ell(305, 218, 120, 120, skin, 15);
      // black hair cap above the headband
      g.beginPath(); g.ellipse(305, 168, 118, 74, 0, Math.PI * 1.04, Math.PI * 1.96);
      g.quadraticCurveTo(305, 118, 190, 168); g.closePath();
      g.fillStyle = hair; g.fill(); g.strokeStyle = ink; g.lineWidth = 11; g.stroke();
      // white headband with oval + triangle marker
      shape([[190, 168], [420, 168], [420, 216], [190, 216]], "#f7f3ea", 11);
      ell(305, 192, 32, 17, "#ffffff", 7);
      shape([[305, 181], [319, 203], [291, 203]], "#d8d2c4", 5);
      // face: round surprised eyes, raised brows, blush, O mouth (benchmark expression)
      const ey = 262;
      for (const dx of [-44, 42]) {
        ell(305 + fx + dx, ey, 21, 24, "#ffffff", 8);
        ell(305 + fx + dx + look * 5, ey + 3, 9, 11, ink, 4);
      }
      g.strokeStyle = ink; g.lineWidth = 9;
      g.beginPath(); g.moveTo(305 + fx - 66, ey - 42); g.lineTo(305 + fx - 26, ey - 52); g.stroke();
      g.beginPath(); g.moveTo(305 + fx + 22, ey - 52); g.lineTo(305 + fx + 62, ey - 42); g.stroke();
      g.fillStyle = "rgba(232,120,90,0.5)";
      g.beginPath(); g.ellipse(305 + fx - 74, ey + 40, 22, 12, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(305 + fx + 72, ey + 40, 22, 12, 0, 0, Math.PI * 2); g.fill();
      ell(305 + fx, ey + 58, 16, 20, "#7a3a2c", 8);
      return;
    }
    // legs / skirt
    if (o.skirt) {
      shape([[238, 600], [368, 600], [398, 920], [212, 920]], o.pants);
      ell(248, 945, 44, 20, "#3a2a20"); ell(362, 945, 44, 20, "#3a2a20");
    } else {
      limb([[272, 620], [258, 790], [252, 925]], o.pants, 62);
      limb([[336, 620], [352, 790], [362, 925]], o.pants, 62);
      ell(240, 950, 50, 21, "#2c211a"); ell(376, 950, 50, 21, "#2c211a");
    }
    // far arm (behind torso)
    limb([[392, 430], [440, 580], [428, 700]], o.shirt, 46);
    ell(426, 716, 27, 30, skin, 10);
    // torso, slight side lean
    shape([[226, 392], [384, 392], [402, 640], [212, 640]], o.shirt, 15);
    if (o.headband) { // white shirt black buttons
      g.fillStyle = ink;
      for (const y of [470, 540, 610]) { g.beginPath(); g.arc(302, y, 11, 0, Math.PI * 2); g.fill(); }
    }
    // near arm: Galih points left toward the genset; crowd arms rest
    if (o.point) {
      limb([[238, 440], [132, 470], [62, 452]], o.shirt, 50);
      ell(52, 450, 30, 27, skin, 10);
      limb([[52, 450], [8, 442]], skin, 17);
    } else {
      limb([[232, 440], [182, 580], [196, 706]], o.shirt, 48);
      ell(198, 722, 28, 31, skin, 10);
    }
    // head: rounded-square chibi, face turned toward screen-left (look)
    const look = o.look ?? -0.6, fx = look * 26;
    if (o.hijab) {
      ell(302, 252, 138, 158, o.hijab, 15);
      shape([[196, 330], [410, 330], [438, 470], [172, 470]], o.hijab, 14);
      ell(302 + fx * 0.4, 262, 92, 104, skin, 12);
    } else {
      ell(302, 258, 122, 132, skin, 15);
      // hair cap
      g.beginPath(); g.ellipse(302, 196, 124, 78, 0, Math.PI * 1.02, Math.PI * 2.02);
      g.quadraticCurveTo(302, 150, 178, 200); g.closePath();
      g.fillStyle = hair; g.fill(); g.strokeStyle = ink; g.lineWidth = 12; g.stroke();
    }
    if (o.headband) {
      shape([[182, 196], [424, 196], [424, 248], [182, 248]], "#f7f3ea", 12);
      ell(303, 222, 34, 19, "#ffffff", 8);
      shape([[303, 210], [318, 234], [288, 234]], "#d8d2c4", 6);
    }
    if (o.caping) {
      shape([[118, 238], [302, 96], [492, 238], [430, 262], [176, 262]], "#d9b96a", 13);
      g.strokeStyle = "#a8843c"; g.lineWidth = 6;
      for (const dx of [-110, -55, 0, 55, 110]) { g.beginPath(); g.moveTo(302, 108); g.lineTo(302 + dx * 1.55, 250); g.stroke(); }
    }
    // face: big oval eyes, blush, mouth by expression
    const ey = 282;
    for (const dx of [-46, 42]) {
      ell(302 + fx + dx, ey, 17, 27, "#ffffff", 7);
      ell(302 + fx + dx + look * 6, ey + 3, 9, 15, ink, 4);
    }
    g.strokeStyle = ink; g.lineWidth = 9;
    g.beginPath(); g.moveTo(302 + fx - 66, ey - 48); g.lineTo(302 + fx - 28, ey - 56); g.stroke();
    g.beginPath(); g.moveTo(302 + fx + 24, ey - 56); g.lineTo(302 + fx + 62, ey - 48); g.stroke();
    g.fillStyle = "rgba(232,120,90,0.55)";
    g.beginPath(); g.ellipse(302 + fx - 76, ey + 44, 24, 13, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(302 + fx + 74, ey + 44, 24, 13, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = ink; g.lineWidth = 10;
    if (o.expr === "wow") { ell(302 + fx, ey + 66, 17, 22, "#7a3a2c", 8); }
    else if (o.expr === "focus") { g.beginPath(); g.moveTo(302 + fx - 24, ey + 68); g.lineTo(302 + fx + 24, ey + 62); g.stroke(); }
    else { g.beginPath(); g.arc(302 + fx, ey + 44, 30, 0.25, Math.PI - 0.25); g.stroke(); }
  });
}



function canvasTex(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rx = 1, ry = 1) {
  const t = glyphTex(key, w, h, draw);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  return t;
}

export function makePasarMalam(_a: WAssets): World {
  const root = new THREE.Group();
  const fog = new THREE.Fog("#1a2440", 26, 95);
  root.add(makeSky({ bot: "#3a2c4e", mid: "#1e2a52", top: "#0b1230", sun: "#ffe9b0", sunDir: V(-0.4, 0.7, -0.6), sunSize: 1.4, sunK: 0.25 }));

  root.add(new THREE.HemisphereLight("#8093c8", "#33241c", 0.85));
  const moon = new THREE.DirectionalLight("#b9c8ff", 1.5);
  moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 110 });
  moon.shadow.bias = -0.0005; moon.shadow.normalBias = 0.03;
  moon.position.set(-18, 30, 10); root.add(moon, moon.target);
  const warm = new THREE.PointLight("#ffb45e", 260, 42, 1.9); warm.position.set(0, 6.5, -6); root.add(warm);
  const warm2 = new THREE.PointLight("#ff9a4e", 130, 30, 1.9); warm2.position.set(-6, 4.5, 1); root.add(warm2);
  const cool = new THREE.PointLight("#7fd4ff", 60, 30, 2); cool.position.set(7, 7, -9); root.add(cool);

  const std = (color: string, rough = 0.9, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
  const glow = (color: string, k = 2.6) =>
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k, roughness: 0.4 });
  const box = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; return b;
  };
  const cyl = (r1: number, r2: number, h: number, m: THREE.Material, x = 0, y = 0, z = 0, seg = 14) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), m);
    c.position.set(x, y, z); c.castShadow = true; c.receiveShadow = true; return c;
  };
  const tube = (pts: THREE.Vector3[], r: number, m: THREE.Material) => {
    const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, r, 10), m);
    t.castShadow = true; t.receiveShadow = true; return t;
  };

  // ---------- ground: packed dirt fairground with warm pools ----------
  const dirtTex = canvasTex("pm-dirt", 512, 512, (g) => {
    g.fillStyle = "#4c3a2c"; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = ["#5a4634", "#3e2f22", "#68523c", "#2f241a"][i % 4];
      g.beginPath(); g.ellipse(hash(i, 1) * 512, hash(i, 2) * 512, 2 + hash(i, 3) * 10, 1.5 + hash(i, 4) * 5, hash(i, 5) * 3, 0, 7); g.fill();
    }
    for (let i = 0; i < 500; i++) {
      g.strokeStyle = ["#55663a", "#46562e"][i % 2]; g.lineWidth = 2;
      const x = hash(i, 6) * 512, y = hash(i, 7) * 512;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (hash(i, 8) - 0.5) * 6, y - 5 - hash(i, 9) * 7); g.stroke();
    }
  }, 10, 10);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 80),
    new THREE.MeshStandardMaterial({ map: dirtTex, color: "#9a8468", roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.z = -14; ground.receiveShadow = true; root.add(ground);
  // gravel pad under genset + panel
  root.add(box(11.5, 0.16, 5.6, std("#6a6058", 1), -1.2, 0.08, -1.6));

  // ---------- ferris wheel (bianglala) backdrop ----------
  const wheel = new THREE.Group(); wheel.position.set(-2.2, 7.6, -19); root.add(wheel);
  const wheelSpin = new THREE.Group(); wheel.add(wheelSpin);
  const rimMat = std("#d8dee8", 0.45, { metalness: 0.55 });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.09, 10, 72), rimMat); wheelSpin.add(rim);
  const rim2 = new THREE.Mesh(new THREE.TorusGeometry(4.1, 0.06, 8, 60), rimMat); wheelSpin.add(rim2);
  const bulbCols = ["#ffd76a", "#ff7d9c", "#7fd4ff", "#9dff8a", "#ffb45e"];
  const cabinCols = ["#c93a30", "#2e7db8", "#e8a13c", "#3f9d63", "#8c5aa8", "#d96a8a"];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const spoke = cyl(0.045, 0.045, 5.6, rimMat, Math.cos(a) * 2.8, Math.sin(a) * 2.8, 0, 8);
    spoke.rotation.z = a - Math.PI / 2; wheelSpin.add(spoke);
    const cab = new THREE.Group(); cab.position.set(Math.cos(a) * 5.6, Math.sin(a) * 5.6 - 0.55, 0);
    cab.add(box(1.05, 0.95, 0.8, std(cabinCols[i % 6], 0.6), 0, 0, 0));
    cab.add(box(1.2, 0.14, 0.95, std("#f2e8d8", 0.7), 0, 0.56, 0));
    cab.add(box(0.8, 0.5, 0.06, glow("#ffe9a8", 1.8), 0, 0.05, 0.42));
    wheelSpin.add(cab);
  }
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), glow(bulbCols[i % 5], 3.2));
    b.position.set(Math.cos(a) * 5.6, Math.sin(a) * 5.6, 0.16); b.layers.set(NOINK); wheelSpin.add(b);
  }
  const hub = cyl(0.5, 0.5, 0.5, glow("#ffd76a", 2.2), 0, 0, 0); hub.rotation.x = Math.PI / 2; wheel.add(hub);
  for (const sx of [-1, 1]) {
    const leg = cyl(0.14, 0.18, 8.6, rimMat, sx * 2.1, -3.9, 0);
    leg.rotation.z = sx * 0.27; wheel.add(leg);
  }

  // ---------- stalls (lapak) rows with striped tarps + goods + lamps ----------
  const tarpTex = (c1: string, c2: string) => canvasTex("tarp" + c1 + c2, 256, 256, (g) => {
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? c1 : c2; g.fillRect(i * 32, 0, 32, 256); }
    g.fillStyle = "rgba(0,0,0,0.13)"; for (let i = 0; i < 8; i++) g.fillRect(i * 32, 0, 5, 256);
  }, 2, 1);
  const stall = (x: number, z: number, ry: number, c1: string, c2: string, sign: string) => {
    const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = ry;
    const wood = std("#7a5a38", 0.95), darkWood = std("#5c422a", 0.95);
    for (const [px, pz] of [[-1.9, -1.1], [1.9, -1.1], [-1.9, 1.1], [1.9, 1.1]] as const)
      s.add(cyl(0.07, 0.08, 3.1, wood, px, 1.55, pz, 8));
    const roof = box(4.6, 0.1, 3.1, new THREE.MeshStandardMaterial({ map: tarpTex(c1, c2), roughness: 0.85 }), 0, 3.25, 0);
    roof.rotation.x = 0.16; s.add(roof);
    const flap = box(4.6, 0.85, 0.06, new THREE.MeshStandardMaterial({ map: tarpTex(c2, c1), roughness: 0.85 }), 0, 2.72, 1.42);
    s.add(flap);
    s.add(box(4.0, 0.14, 1.7, darkWood, 0, 1.12, 0.55));                       // counter
    s.add(box(4.0, 1.05, 0.12, wood, 0, 0.55, 1.32));                          // counter front
    s.add(box(4.0, 0.12, 1.1, darkWood, 0, 1.95, -0.55));                      // back shelf
    // goods: jars, boxes, hanging toys
    for (let i = 0; i < 7; i++) {
      const gx = -1.65 + i * 0.55;
      const jar = cyl(0.17, 0.19, 0.5, std(bulbCols[i % 5], 0.35), gx, 1.45, 0.75, 12); s.add(jar);
      s.add(cyl(0.18, 0.18, 0.09, std("#c93a30", 0.6), gx, 1.74, 0.75, 12));
      s.add(box(0.42, 0.34, 0.42, std(cabinCols[(i + 2) % 6], 0.8), gx + 0.2, 2.18, -0.55));
    }
    for (let i = 0; i < 5; i++) {
      const toy = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), std(bulbCols[(i + 1) % 5], 0.7));
      toy.position.set(-1.5 + i * 0.75, 2.35, 1.15); toy.castShadow = true; s.add(toy);
      s.add(cyl(0.015, 0.015, 0.5, std("#222222", 0.9), -1.5 + i * 0.75, 2.72, 1.15, 5));
    }
    // stall sign + hanging lamp row
    const signTex = glyphTex("sign" + sign, 512, 128, (g) => {
      g.fillStyle = "#20304e"; g.fillRect(0, 0, 512, 128);
      g.strokeStyle = "#ffd76a"; g.lineWidth = 7; g.strokeRect(9, 9, 494, 110);
      g.fillStyle = "#ffe9a8"; g.textAlign = "center"; g.font = "900 62px Arial, sans-serif";
      g.fillText(sign, 256, 86);
    });
    const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 0.68),
      new THREE.MeshStandardMaterial({ map: signTex, emissive: "#ffffff", emissiveMap: signTex, emissiveIntensity: 0.55, roughness: 0.7 }));
    signMesh.position.set(0, 3.62, 1.05); signMesh.rotation.x = 0.12; s.add(signMesh);
    for (let i = 0; i < 5; i++) {
      const lx = -1.7 + i * 0.85;
      s.add(cyl(0.015, 0.015, 0.42, std("#1c1c22", 0.9), lx, 2.95, 1.28, 5));
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), glow("#ffd98a", 3.4));
      bulb.position.set(lx, 2.68, 1.28); bulb.layers.set(NOINK); s.add(bulb);
    }
    const lamp = new THREE.PointLight("#ffb45e", 26, 11, 2); lamp.position.set(0, 2.6, 1.6); s.add(lamp);
    root.add(s); return s;
  };
  stall(-8.6, -8.5, 0.5, "#c93a30", "#f2e8d8", "ES TEH");
  stall(-3.4, -11.5, 0.22, "#2e7db8", "#f2e8d8", "SATE");
  stall(3.2, -11.8, -0.18, "#3f9d63", "#f6e7c8", "MAINAN");
  stall(8.8, -8.6, -0.52, "#e8a13c", "#c93a30", "BAKSO");
  stall(-11.5, -3.5, 0.85, "#8c5aa8", "#f2e8d8", "JAGUNG");
  stall(11.6, -3.6, -0.85, "#d96a8a", "#f6e7c8", "KOPI");

  // ---------- string lights overhead (ratusan lampu) ----------
  const stringLights = (a: THREE.Vector3, b: THREE.Vector3, sag: number, n: number, seed: number) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const u = i / 24, p = a.clone().lerp(b, u); p.y -= Math.sin(u * Math.PI) * sag; pts.push(p);
    }
    root.add(tube(pts, 0.022, std("#14141c", 0.9)));
    for (let i = 1; i < n; i++) {
      const u = i / n, p = a.clone().lerp(b, u); p.y -= Math.sin(u * Math.PI) * sag;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 8),
        glow(bulbCols[(i + seed) % 5], 3.4));
      bulb.position.set(p.x, p.y - 0.17, p.z); bulb.layers.set(NOINK); root.add(bulb);
      root.add(cyl(0.018, 0.018, 0.14, std("#14141c", 0.9), p.x, p.y - 0.05, p.z, 5));
    }
  };
  stringLights(V(-11, 6.4, -4), V(11, 6.8, -5), 1.15, 17, 0);
  stringLights(V(-9, 7.4, -10), V(9.5, 7.2, -11), 1.3, 17, 2);
  stringLights(V(-12, 5.6, 2.5), V(-1, 6.6, -7), 0.9, 11, 1);
  stringLights(V(12, 5.8, 2.5), V(1.5, 6.8, -7.5), 0.9, 11, 3);
  stringLights(V(-7, 8.6, -15), V(7, 8.8, -16), 1.2, 15, 4);
  for (const [px, pz] of [[-11, -4], [11, -5], [-12, 2.5], [12, 2.5]] as const)
    root.add(cyl(0.07, 0.09, 6.6, std("#4c4238", 0.95), px, 3.3, pz, 8));

  // ---------- GENSET: big diesel unit left-center ----------
  const genset = new THREE.Group(); genset.position.set(-3.1, 0.16, -1.4); genset.rotation.y = 0.34; root.add(genset);
  const genBody = std("#d97c26", 0.55, { metalness: 0.25 }), genDark = std("#3c4046", 0.7, { metalness: 0.4 });
  genset.add(box(4.7, 0.32, 2.3, genDark, 0, 0.16, 0));                          // skid base
  genset.add(box(4.4, 2.15, 2.05, genBody, 0, 1.4, 0));                          // canopy
  genset.add(box(4.55, 0.18, 2.2, std("#b85f18", 0.6), 0, 2.56, 0));             // roof lip
  for (let i = 0; i < 6; i++) genset.add(box(0.1, 1.5, 0.06, genDark, -1.85 + i * 0.34, 1.35, 1.05)); // vents
  genset.add(box(1.5, 1.5, 0.08, genDark, 1.35, 1.4, 1.05));                     // control door
  genset.add(box(1.1, 0.62, 0.06, glow("#9fe8ff", 1.5), 1.35, 1.78, 1.1));      // meter screen
  for (let i = 0; i < 3; i++) {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), glow(["#7dff8a", "#ffd76a", "#ff6a5e"][i], 3));
    dot.position.set(0.95 + i * 0.4, 1.22, 1.12); dot.layers.set(NOINK); genset.add(dot);
  }
  const genSignTex = glyphTex("genset-sign", 640, 160, (g) => {
    g.fillStyle = "#f6f1e6"; g.fillRect(0, 0, 640, 160);
    g.strokeStyle = "#20304e"; g.lineWidth = 10; g.strokeRect(10, 10, 620, 140);
    g.fillStyle = "#20304e"; g.textAlign = "center"; g.font = "900 84px Arial, sans-serif";
    g.fillText("GENSET", 320, 108);
  });
  const genSign = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.53),
    new THREE.MeshStandardMaterial({ map: genSignTex, roughness: 0.7 }));
  genSign.position.set(-0.95, 2.18, 1.06); genset.add(genSign);
  const exhaust = cyl(0.13, 0.15, 1.5, genDark, -1.9, 3.2, -0.6); genset.add(exhaust);
  genset.add(cyl(0.2, 0.2, 0.16, genDark, -1.9, 3.98, -0.6));
  const fuel = cyl(0.42, 0.42, 1.15, std("#8c2f26", 0.6, { metalness: 0.3 }), 2.85, 0.72, 0.55);
  genset.add(fuel);
  // exhaust puffs (soft spheres, no dot particles)
  const puffs: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.3 + i * 0.13, 12, 10),
      new THREE.MeshStandardMaterial({ color: "#aeb8c8", transparent: true, opacity: 0.34 - i * 0.05, roughness: 1 }));
    p.position.set(-1.9 - i * 0.34, 4.25 + i * 0.42, -0.6); p.layers.set(NOINK); genset.add(p); puffs.push(p);
  }

  // ---------- distribution PANEL with breakers ----------
  const panel = new THREE.Group(); panel.position.set(1.55, 0.16, -2.7); panel.rotation.y = -0.22; root.add(panel);
  panel.add(box(1.7, 2.5, 0.55, std("#5a6672", 0.55, { metalness: 0.45 }), 0, 1.45, 0));
  panel.add(box(1.86, 0.16, 0.7, std("#454f59", 0.6), 0, 2.78, 0));
  panel.add(box(1.34, 1.7, 0.07, std("#2c343e", 0.7), 0, 1.62, 0.3));
  const panelSignTex = glyphTex("panel-sign", 512, 128, (g) => {
    g.fillStyle = "#ffd76a"; g.fillRect(0, 0, 512, 128);
    g.strokeStyle = "#20304e"; g.lineWidth = 9; g.strokeRect(9, 9, 494, 110);
    g.fillStyle = "#20304e"; g.textAlign = "center"; g.font = "900 66px Arial, sans-serif";
    g.fillText("PANEL", 256, 88);
  });
  const panelSign = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.34),
    new THREE.MeshStandardMaterial({ map: panelSignTex, emissive: "#ffffff", emissiveMap: panelSignTex, emissiveIntensity: 0.35, roughness: 0.7 }));
  panelSign.position.set(0, 2.42, 0.31); panel.add(panelSign);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const on = !(r === 1 && c === 2);
    panel.add(box(0.3, 0.42, 0.1, std(on ? "#e8e4da" : "#8a8f96", 0.6), -0.42 + c * 0.42, 1.92 - r * 0.56, 0.36));
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8),
      on ? glow("#7dff8a", 3) : std("#3a3f46", 0.8));
    dot.position.set(-0.42 + c * 0.42, 2.06 - r * 0.56, 0.43); dot.layers.set(NOINK); panel.add(dot);
  }
  for (const lx of [-0.65, 0.65]) panel.add(box(0.14, 0.45, 0.4, std("#454f59", 0.7), lx, 0.22, 0));

  // ---------- thick cables: genset -> panel -> stalls / wheel ----------
  const cableMat = std("#17171f", 0.75), cableRed = std("#8c2f26", 0.75);
  root.add(tube([V(-0.9, 0.75, -0.6), V(0.1, 0.34, -1.3), V(0.95, 0.4, -2.2), V(1.45, 0.85, -2.6)], 0.13, cableMat));
  root.add(tube([V(-0.9, 0.6, -0.35), V(0.15, 0.26, -1.05), V(1.0, 0.3, -1.95), V(1.5, 0.68, -2.45)], 0.09, cableRed));
  root.add(tube([V(1.8, 2.7, -3.0), V(0.5, 4.6, -5.5), V(-2.5, 5.2, -8.5), V(-6.5, 4.4, -8.2), V(-8.4, 3.4, -8.3)], 0.07, cableMat));
  root.add(tube([V(1.9, 2.7, -3.0), V(3.8, 4.8, -6), V(6.8, 4.6, -8), V(8.6, 3.4, -8.4)], 0.07, cableMat));
  root.add(tube([V(1.6, 2.85, -3.1), V(0.2, 5.6, -8), V(-1.6, 7.0, -14), V(-2.2, 7.6, -18.4)], 0.06, cableMat));
  // cable ramp crossing the walkway
  const ramp = box(3.6, 0.18, 0.8, std("#e8c93c", 0.8), 0.2, 0.12, 1.9); ramp.rotation.y = -0.46; root.add(ramp);
  root.add(tube([V(-1.6, 0.3, 0.9), V(0.2, 0.3, 1.9), V(2.0, 0.28, 2.9)], 0.085, cableMat));

  // ---------- THE dead bulb (hook evidence): big, dark, hanging by the panel ----------
  const deadGroup = new THREE.Group(); deadGroup.position.set(0.15, 5.55, 0.4); root.add(deadGroup);
  deadGroup.add(cyl(0.03, 0.03, 1.7, std("#14141c", 0.9), 0, 0.95, 0, 6));
  deadGroup.add(cyl(0.16, 0.19, 0.34, std("#3c4046", 0.6, { metalness: 0.5 }), 0, 0.12, 0, 12));
  const deadBulb = new THREE.Mesh(new THREE.SphereGeometry(0.52, 24, 18),
    new THREE.MeshStandardMaterial({ color: "#4a4f58", roughness: 0.25, metalness: 0.15 }));
  deadBulb.position.y = -0.55; deadBulb.scale.y = 1.18; deadGroup.add(deadBulb);
  const filament = tube([V(-0.18, -0.32, 0.42), V(-0.06, -0.52, 0.47), V(0.08, -0.4, 0.47), V(0.2, -0.6, 0.4)], 0.022, std("#23262c", 0.8));
  deadGroup.add(filament);
  // small red tag on the dead bulb cord
  const tagTex = glyphTex("dead-tag", 256, 256, (g) => {
    g.fillStyle = "#c93a30"; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill();
    g.strokeStyle = "#f6f1e6"; g.lineWidth = 17; g.lineCap = "round";
    g.beginPath(); g.moveTo(72, 72); g.lineTo(184, 184); g.moveTo(184, 72); g.lineTo(72, 184); g.stroke();
  });
  const tag = new THREE.Mesh(new THREE.CircleGeometry(0.34, 24),
    new THREE.MeshBasicMaterial({ map: tagTex, transparent: true }));
  tag.position.set(0.52, -0.18, 0.3); tag.layers.set(NOINK); deadGroup.add(tag);
  // lit twin bulb beside it for contrast
  const litBulb = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 14), glow("#ffd98a", 3.6));
  litBulb.position.set(-1.35, 4.85, 0.2); litBulb.scale.y = 1.15; litBulb.layers.set(NOINK); root.add(litBulb);
  root.add(cyl(0.025, 0.025, 1.4, std("#14141c", 0.9), -1.35, 5.75, 0.2, 6));
  const litLight = new THREE.PointLight("#ffc46a", 40, 13, 2); litLight.position.set(-1.35, 4.85, 0.6); root.add(litLight);

  // ---------- foreground dressing: crates, drum, traffic cone, grass tufts ----------
  for (let i = 0; i < 3; i++)
    root.add(box(0.95, 0.62, 0.95, std(["#8a683f", "#7a5a38", "#96693c"][i], 0.95), -6.4 + (i % 2) * 1.05, 0.32 + Math.floor(i / 2) * 0.64, 2.6));
  root.add(cyl(0.42, 0.42, 1.15, std("#2e6e8c", 0.65, { metalness: 0.3 }), -5.2, 0.58, 1.2));
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.85, 16), std("#e8641e", 0.7));
  cone.position.set(5.9, 0.44, 1.4); cone.castShadow = true; root.add(cone);
  root.add(box(0.72, 0.09, 0.72, std("#c94f14", 0.8), 5.9, 0.05, 1.4));
  const tuft = new THREE.InstancedMesh(new THREE.ConeGeometry(0.1, 0.3, 5), std("#4c6636", 1, { flatShading: true }), 130);
  { const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (let i = 0; i < 130; i++) {
      const x = -16 + hash(i, 61) * 32, z = -14 + hash(i, 62) * 17;
      e.set((hash(i, 63) - 0.5) * 0.5, hash(i, 64) * 3, (hash(i, 65) - 0.5) * 0.5); q.setFromEuler(e);
      const s = 0.55 + hash(i, 66) * 0.85;
      m4.compose(V(x, 0.24 * s, z), q, V(s, s, s)); tuft.setMatrixAt(i, m4);
    } }
  tuft.layers.set(NOINK); root.add(tuft);
  const fogCards = [makeFogCard(90, 10, "#8093c8", 0.13, 2.2), makeFogCard(130, 16, "#5a6ea8", 0.16, 5.1)];
  fogCards[0].position.set(0, 5, -30); fogCards[1].position.set(2, 8, -48);
  fogCards.forEach((f) => root.add(f));
  const motes = new Particles({ count: 240, box: [V(-13, 0.4, -12), V(13, 8, 8)], vel: [0.16, 0.05, 0.03],
    jit: [0.05, 0.03, 0.03], size: 0.011, sizeJit: 0.5, color: "#ffd98a", opacity: 0.45, mode: "dot", wobble: 0.15, seed: 71 });
  root.add(motes.mesh);

  // ---------- people: Galih hero large, pointing at the genset; few visitors behind ----------
  const card = (tex: THREE.Texture, h: number, x: number, y: number, z: number, ry: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(h * 0.6, h),
      new THREE.MeshLambertMaterial({ map: tex, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: 0.62, alphaTest: 0.45, side: THREE.DoubleSide }));
    m.position.set(x, y + h / 2, z); m.rotation.y = ry; m.layers.set(NOINK); m.renderOrder = 2;
    root.add(m);
    const blob = contactBlob(h * 0.74, 0.55); blob.position.set(x, y + 0.04, z); root.add(blob);
    return m;
  };
  const galihTex = personTex("galih-pm-stick", { shirt: "#f7f3ea", pants: "#26355e", headband: true, point: true, stickman: true, look: -0.8, expr: "wow" });
  const GALIH_H = 5.1;
  const galih = card(galihTex, GALIH_H, GALIH.x, 0, GALIH.z, 0.34);
  const visitors: [PersonOpts, number, number, number][] = [
    [{ shirt: "#b04a3a", pants: "#333a44", look: -0.5, expr: "wow" }, -6.9, -5.4, 2.5],
    [{ shirt: "#e8e0ce", pants: "#5e4a6e", hijab: "#7a8ba8", skirt: true, look: 0.4 }, 6.6, -5.8, 2.42],
    [{ shirt: "#d9a03c", pants: "#3c4a3a", look: -0.4 }, 5.4, -6.6, 2.56],
    [{ shirt: "#3f7d5a", pants: "#4a3a2c", caping: true, look: 0.5 }, -5.6, -6.8, 2.48],
  ];
  const visitorMeshes = visitors.map(([o, x, z, h], i) =>
    card(personTex("pengunjung" + i, o), h, x, 0, z, (i % 2 ? -0.4 : 0.45)));

  return {
    root, fog, exposure: 1.12, bloom: { intensity: 0.55, threshold: 0.72, radius: 0.6 },
    update(t, cam) {
      const k = smoother(Math.min(1, t / 6));
      cam.fov = lerp(60, 57, k); cam.near = 0.15; cam.far = 500; cam.updateProjectionMatrix();
      cam.position.set(lerp(0.4, 0.7, k), lerp(3.1, 2.95, k), lerp(14.6, 13.8, k));
      cam.lookAt(lerp(-0.5, -0.3, k), 3.1, -5);
      cam.rotateZ(0.006);
      wheelSpin.rotation.z = t * 0.11;
      genset.position.y = 0.16 + 0.012 * Math.sin(t * 31);
      puffs.forEach((p, i) => { const s = 1 + 0.1 * Math.sin(t * 2.2 + i); p.scale.set(s, s, s); });
      deadGroup.rotation.z = 0.05 * Math.sin(t * 1.6);
      galih.position.y = GALIH_H / 2 + 0.04 * Math.sin(t * 2.1);
      galih.rotation.z = 0.018 * Math.sin(t * 2.1);
      visitorMeshes.forEach((m, i) => { m.rotation.z = 0.014 * Math.sin(t * 1.7 + i * 1.3); });
      fogCards.forEach((f) => ((f.material as THREE.ShaderMaterial).uniforms.uTime.value = t));
      motes.set(t, fog);
      return { focus: GALIH.clone().add(V(0, 2.6, 0)), cInf: 6.5 };
    },
  };
}
