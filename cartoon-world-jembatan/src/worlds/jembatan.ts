// Jembatan Desa Kemang: vertical 720x1280 adaptation of the cartoon-world engine.
// Galih (2D ink-outline card) at the mouth of a white-red concrete bridge, crowd side-on,
// bent river, kampung houses, palms, rice fields, layered set dressing, daylight.
import * as THREE from "three";
import { World, WAssets, makeSky, makeFogCard, Particles, glyphTex, contactBlob, hash, lerp, smoother } from "../kit/worldsKit";
import { NOINK } from "../kit/ink";

export const JEMBATAN_MODELS: string[] = [];
export const JEMBATAN_TEX: string[] = [];

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const GALIH = V(5.2, 1.35, 5.2);

type PersonOpts = {
  shirt: string; pants: string; skin?: string; hair?: string;
  hijab?: string; caping?: boolean; headband?: boolean; saw?: boolean;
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
    // near arm: Galih holds the saw forward-down; crowd arms rest / point
    if (o.saw) {
      limb([[238, 440], [168, 560], [150, 668]], o.shirt, 50);
      ell(150, 682, 29, 32, skin, 10);
      // saw: wooden handle + toothed blade pointing down-left
      g.save(); g.translate(150, 690); g.rotate(0.62);
      shape([[-16, -58], [52, -58], [52, 30], [-16, 30]], "#8a5a30", 11);
      g.beginPath(); g.moveTo(10, 18); g.lineTo(16, 330);
      for (let i = 0; i < 12; i++) { g.lineTo(34, 330 - i * 26); g.lineTo(18, 316 - i * 26); }
      g.lineTo(44, 18); g.closePath();
      g.fillStyle = "#cfd6da"; g.fill(); g.strokeStyle = ink; g.lineWidth = 10; g.stroke();
      g.restore();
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

export function makeJembatan(_a: WAssets): World {
  const root = new THREE.Group();
  const fog = new THREE.Fog("#cfe4ee", 34, 130);
  const SUN_DIR = V(-0.55, 0.85, 0.35).normalize();
  root.add(makeSky({ bot: "#e8f2e2", mid: "#a8d4ee", top: "#5fa8dc", sun: "#fff3d0", sunDir: SUN_DIR, sunSize: 2.2, sunK: 0.8 }));

  const hemi = new THREE.HemisphereLight("#d8ecff", "#7a6a4e", 1.15); root.add(hemi);
  const sun = new THREE.DirectionalLight("#fff0d2", 3.4);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 120 });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
  sun.position.copy(SUN_DIR).multiplyScalar(55); root.add(sun, sun.target);
  const fill = new THREE.DirectionalLight("#bcd8f2", 0.7); fill.position.set(14, 10, 24); root.add(fill);

  const std = (color: string, rough = 0.9, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
  const box = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; return b;
  };

  // ---------- terrain: grass slope, far bank rises, foreground falls toward camera ----------
  const grassTex = canvasTex("grass", 512, 512, (g) => {
    g.fillStyle = "#8fae4e"; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5200; i++) {
      const x = hash(i, 1) * 512, y = hash(i, 2) * 512;
      g.strokeStyle = ["#7c9c40", "#a4c05e", "#c2c078", "#6d8c38"][i % 4];
      g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (hash(i, 3) - 0.5) * 7, y - 6 - hash(i, 4) * 9); g.stroke();
    }
    for (let i = 0; i < 26; i++) { g.fillStyle = "rgba(190,170,100,0.20)"; g.beginPath(); g.ellipse(hash(i, 5) * 512, hash(i, 6) * 512, 26 + hash(i, 7) * 46, 12 + hash(i, 8) * 20, hash(i, 9) * 3, 0, 7); g.fill(); }
  }, 14, 14);
  const riverSamples: [number, number][] = [];
  { const c0 = new THREE.CatmullRomCurve3([V(-26, 0, 20), V(-17, 0, 10), V(-10.5, 0, 2), V(-5.5, 0, -4.5), V(1.5, 0, -11), V(9, 0, -18), V(16, 0, -27), V(22, 0, -38)]);
    for (let i = 0; i <= 60; i++) { const q = c0.getPoint(i / 60); riverSamples.push([q.x, q.z]); } }
  const groundH = (x: number, z: number) => {
    let h = 0;
    h += Math.max(0, (-z - 7)) * 0.16;                    // far slope up
    h += Math.max(0, (z - 9)) * -0.10;                    // foreground falls
    h += 0.35 * Math.sin(x * 0.16) * Math.cos(z * 0.13);
    let dMin = 1e9;
    for (const [sx, sz] of riverSamples) { const d = (x - sx) * (x - sx) + (z - sz) * (z - sz); if (d < dMin) dMin = d; }
    const d = Math.sqrt(dMin);
    if (d < 7) h = Math.min(h, -0.55 + Math.max(0, d - 3.4) * 0.55);  // carve the river channel
    return h;
  };
  const terrGeo = new THREE.PlaneGeometry(110, 95, 72, 60);
  terrGeo.rotateX(-Math.PI / 2);
  { const p = terrGeo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, groundH(p.getX(i), p.getZ(i) - 8));
    terrGeo.computeVertexNormals(); }
  const terrain = new THREE.Mesh(terrGeo, new THREE.MeshStandardMaterial({ map: grassTex, color: "#b9c48e", roughness: 1 }));
  terrain.position.z = -8; terrain.receiveShadow = true; root.add(terrain);
  const gy = (x: number, z: number) => groundH(x, z);

  // ---------- river: bent ribbon, teal with ripple texture ----------
  const riverPts = [V(-26, 0, 20), V(-17, 0, 10), V(-10.5, 0, 2), V(-5.5, 0, -4.5), V(1.5, 0, -11), V(9, 0, -18), V(16, 0, -27), V(22, 0, -38)];
  const curve = new THREE.CatmullRomCurve3(riverPts);
  const rippleTex = canvasTex("ripple", 256, 256, (g) => {
    g.fillStyle = "#3f9db4"; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 130; i++) {
      g.strokeStyle = i % 3 ? "rgba(190,235,240,0.5)" : "rgba(24,96,116,0.55)";
      g.lineWidth = 2 + hash(i, 11) * 3;
      const y = hash(i, 12) * 256, x = hash(i, 13) * 256, l = 22 + hash(i, 14) * 60;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 5, x + l, y); g.stroke();
    }
  }, 2, 9);
  const ribbon = (width: number, y: number, mat: THREE.Material) => {
    const N = 90, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N, p = curve.getPoint(u), tan = curve.getTangent(u);
      const nx = -tan.z, nz = tan.x, w = width * (0.82 + 0.35 * Math.sin(u * Math.PI));
      pos.push(p.x - nx * w, y, p.z - nz * w, p.x + nx * w, y, p.z + nz * w);
      uv.push(0, u * 9, 1, u * 9);
      if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; return m;
  };
  root.add(ribbon(4.7, -0.02, std("#9a6b42", 1)));                                     // muddy banks
  const water = ribbon(4.0, 0.14, new THREE.MeshStandardMaterial({ map: rippleTex, roughness: 0.18, metalness: 0.25 }));
  root.add(water);
  // rocks along banks
  const rockMat = std("#8d8578", 0.95, { flatShading: true });
  for (let i = 0; i < 34; i++) {
    const u = 0.06 + 0.88 * hash(i, 21), p = curve.getPoint(u), tan = curve.getTangent(u);
    const side = i % 2 ? 1 : -1, off = 3.6 + hash(i, 22) * 1.4;
    const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28 + hash(i, 23) * 0.5, 0), rockMat);
    r.position.set(p.x - tan.z * off * side, 0.18, p.z + tan.x * off * side);
    r.rotation.set(hash(i, 24) * 3, hash(i, 25) * 3, 0); r.castShadow = r.receiveShadow = true; root.add(r);
  }

  // ---------- bridge: white deck, red rails, pillars, sign ----------
  const bridge = new THREE.Group(); bridge.position.set(-4.5, 0, 0.6); bridge.rotation.y = 0.10; root.add(bridge);
  const DECK_Y = 2.05;
  const concrete = std("#e8e4da", 0.85), redPaint = std("#c93a30", 0.6), asphalt = std("#5a5e62", 0.95);
  bridge.add(box(24, 0.55, 3.6, concrete, 0, DECK_Y - 0.28, 0));
  bridge.add(box(24, 0.14, 3.2, asphalt, 0, DECK_Y + 0.02, 0));
  for (const sz of [-1.72, 1.72]) {
    bridge.add(box(24, 0.85, 0.16, concrete, 0, DECK_Y + 0.5, sz));                  // parapet wall
    bridge.add(box(24, 0.13, 0.2, redPaint, 0, DECK_Y + 1.18, sz));                 // red top rail
    bridge.add(box(24, 0.09, 0.12, redPaint, 0, DECK_Y + 0.95, sz));
    for (let i = 0; i < 13; i++) bridge.add(box(0.13, 0.5, 0.13, redPaint, -11.4 + i * 1.9, DECK_Y + 0.98, sz));
  }
  for (const px of [-8.5, -3.5, 1.5, 6.5]) for (const pz of [-1.25, 1.25]) {
    const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, DECK_Y + 0.6, 14), std("#cfc9bc", 0.9));
    pil.position.set(px, (DECK_Y - 0.6) / 2, pz); pil.castShadow = pil.receiveShadow = true; bridge.add(pil);
    bridge.add(box(1.3, 0.35, 1.3, std("#bdb5a4", 0.95), px, 0.12, pz));
  }
  const signTex = glyphTex("sign", 1024, 300, (g) => {
    g.fillStyle = "#f6f1e6"; g.fillRect(0, 0, 1024, 300);
    g.strokeStyle = "#c93a30"; g.lineWidth = 14; g.strokeRect(14, 14, 996, 272);
    g.fillStyle = "#c93a30"; g.textAlign = "center"; g.font = "900 118px Arial, sans-serif";
    g.fillText("BETON ASLI", 512, 138); g.fillText("DIJAMIN!", 512, 262);
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.35),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.7 }));
  sign.position.set(4.6, DECK_Y + 0.52, 1.83); bridge.add(sign);
  // mouth stairs down to the crowd bank
  for (let i = 0; i < 4; i++) bridge.add(box(1.1, 0.34, 3.2, concrete, 12.4 + i * 0.95, DECK_Y - 0.35 - i * 0.42, 0));
  // dirt path from mouth toward foreground
  const dirtTex = canvasTex("dirt", 256, 256, (g) => {
    g.fillStyle = "#a87c4e"; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) { g.fillStyle = ["#96693c", "#bc8f5c", "#8a5f36"][i % 3];
      g.beginPath(); g.ellipse(hash(i, 31) * 256, hash(i, 32) * 256, 3 + hash(i, 33) * 9, 2 + hash(i, 34) * 5, 0, 0, 7); g.fill(); }
  }, 2, 6);
  const path = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 17), new THREE.MeshStandardMaterial({ map: dirtTex, roughness: 1 }));
  path.rotation.set(-Math.PI / 2, 0, 0.35); path.position.set(8.6, 0.62, 8.5); path.receiveShadow = true; root.add(path);

  // ---------- kampung houses ----------
  const roofTex = canvasTex("roof", 256, 256, (g) => {
    g.fillStyle = "#b4552f"; g.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      g.fillStyle = ["#c26138", "#a84c28", "#cd6f42"][(r + c) % 3];
      g.beginPath(); g.arc(c * 32 + 16, r * 32 + 30, 17, Math.PI, 0); g.fill();
      g.strokeStyle = "rgba(90,40,20,0.5)"; g.lineWidth = 3; g.stroke();
    }
  }, 3, 2);
  const house = (x: number, z: number, w: number, h: number, d: number, wall: string, ry: number, twoFloor = false) => {
    const gHouse = new THREE.Group(); const y0 = gy(x, z);
    gHouse.position.set(x, y0, z); gHouse.rotation.y = ry;
    gHouse.add(box(w + 0.5, 0.5, d + 0.5, std("#a99c86", 0.95), 0, 0.25, 0));
    gHouse.add(box(w, h, d, std(wall, 0.9), 0, 0.5 + h / 2, 0));
    const roofH = h * 0.52;
    const roofGeo = new THREE.CylinderGeometry(0.01, 1, 1, 4, 1);
    const roof = new THREE.Mesh(roofGeo, new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.9, flatShading: true }));
    roof.scale.set((w / 2 + 0.55) * 1.42, roofH, (d / 2 + 0.55) * 1.42);
    roof.rotation.y = Math.PI / 4; roof.position.y = 0.5 + h + roofH / 2;
    roof.castShadow = roof.receiveShadow = true; gHouse.add(roof);
    const glass = std("#2c4a5e", 0.25, { metalness: 0.4 }), frame = std("#6a4a30", 0.85);
    const win = (wx: number, wy: number) => {
      gHouse.add(box(0.95, 1.15, 0.1, frame, wx, wy, d / 2 + 0.03));
      gHouse.add(box(0.78, 0.98, 0.12, glass, wx, wy, d / 2 + 0.05));
      gHouse.add(box(0.07, 0.98, 0.14, frame, wx, wy, d / 2 + 0.06));
    };
    win(-w / 4 - 0.4, 0.5 + h * 0.58); win(w / 4 + 0.4, 0.5 + h * 0.58);
    if (twoFloor) { win(-w / 4 - 0.4, 0.5 + h * 0.86); win(w / 4 + 0.4, 0.5 + h * 0.86); }
    gHouse.add(box(1.05, 2.05, 0.12, std("#7a4a2a", 0.85), 0, 1.52, d / 2 + 0.04));
    // porch posts + awning
    for (const px of [-w / 2 + 0.3, w / 2 - 0.3]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.3, 8), frame);
      post.position.set(px, 1.65, d / 2 + 1.15); post.castShadow = true; gHouse.add(post);
    }
    const awn = box(w + 0.4, 0.1, 1.5, new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.9 }), 0, 2.85, d / 2 + 0.65);
    awn.rotation.x = 0.28; gHouse.add(awn);
    root.add(gHouse); return gHouse;
  };
  house(-13.5, -15.5, 6.4, 5.6, 5.4, "#f0e8da", 0.35, true);   // big house cut by top-left
  house(-1.5, -19.5, 5.2, 3.1, 4.4, "#f4efe2", 0.18);          // small red-roof house far bank
  house(11.5, -24, 4.6, 2.9, 4, "#ead9c2", -0.3);
  house(-21, -9, 4.8, 3, 4.2, "#e6dcc8", 0.55);

  // ---------- rice fields (left far bank) ----------
  const sawahCols = ["#b9c94e", "#a3bd42", "#cdd45e"];
  [[-16.5, -14.5, 8, 5, 0.22], [-9.5, -20.5, 7, 4.5, 0.18], [-21, -19, 9, 6, 0.15]].forEach(([x, z, w, d, r], i) => {
    const f = new THREE.Group(); f.position.set(x, gy(x, z) + 0.85, z); f.rotation.y = r;
    const bed = box(w, 0.22, d, std(sawahCols[i % 3], 1), 0, 0, 0); f.add(bed);
    for (let k = 0; k < 7; k++) f.add(box(w * 0.96, 0.1, 0.16, std("#7d9c3a", 1), 0, 0.14, -d / 2 + (k + 0.5) * (d / 7)));
    f.add(box(w + 0.4, 0.3, 0.35, std("#8a6b42", 1), 0, 0.05, d / 2));
    f.add(box(w + 0.4, 0.3, 0.35, std("#8a6b42", 1), 0, 0.05, -d / 2));
    root.add(f);
  });

  // ---------- palms + banana + bushes + grass tufts ----------
  const trunkMat = std("#7d6248", 0.95), leafMat = std("#4e8c3a", 0.9, { side: THREE.DoubleSide });
  const palm = (x: number, z: number, h: number, lean: number) => {
    const gPalm = new THREE.Group(); gPalm.position.set(x, gy(x, z), z);
    let px = 0, py = 0;
    for (let i = 0; i < 6; i++) {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.16 - i * 0.012, 0.19 - i * 0.012, h / 6 + 0.15, 8), trunkMat);
      px += lean * (h / 6) * (i / 5); py += h / 6;
      seg.position.set(px, py - h / 12, 0); seg.rotation.z = -lean * (0.4 + i * 0.14);
      seg.castShadow = true; gPalm.add(seg);
    }
    for (let i = 0; i < 11; i++) {
      const frond = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 0.36, 6, 1), leafMat);
      const pp = frond.geometry.attributes.position;
      for (let j = 0; j < pp.count; j++) { const fx = pp.getX(j); pp.setY(j, pp.getY(j) * (1 - Math.abs(fx) / 2.4) - Math.max(0, fx) * Math.max(0, fx) * 0.30); }
      frond.geometry.translate(1.95, 0, 0); frond.geometry.computeVertexNormals();
      const holder = new THREE.Group(); holder.position.set(px, py + 0.1, 0);
      holder.rotation.y = (i / 11) * Math.PI * 2 + hash(i, x) * 0.4;
      frond.rotation.z = 0.5 - hash(i, z) * 0.35; frond.castShadow = true;
      holder.add(frond); gPalm.add(holder);
    }
    for (let i = 0; i < 4; i++) {
      const nut = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), std("#6d8c3a", 0.9));
      nut.position.set(px + (hash(i, 41) - 0.5) * 0.5, py - 0.18, (hash(i, 42) - 0.5) * 0.5); gPalm.add(nut);
    }
    root.add(gPalm);
  };
  palm(-8.5, -13, 8.6, 0.16); palm(-5.6, -15.5, 7.4, 0.22); palm(7.5, -17, 8, -0.14);
  palm(-16.5, -6.5, 6.8, 0.2); palm(14.5, -12, 7.6, -0.2); palm(-24, -16, 9, 0.12);
  const bush = (x: number, z: number, s: number, seed: number) => {
    const gBush = new THREE.Group(); gBush.position.set(x, gy(x, z), z);
    for (let i = 0; i < 6; i++) {
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(s * (0.4 + hash(i, seed) * 0.35), 1),
        std(["#4e7d32", "#5d8f3a", "#6da344"][i % 3], 1, { flatShading: true }));
      b.position.set((hash(i, seed + 1) - 0.5) * s * 1.3, s * 0.34, (hash(i, seed + 2) - 0.5) * s);
      b.scale.y = 0.72; b.castShadow = b.receiveShadow = true; gBush.add(b);
    }
    root.add(gBush);
  };
  bush(-7.5, 6.5, 1.5, 51); bush(-12.5, 11, 1.4, 52); bush(3.2, -6.8, 1.3, 53); bush(12.5, 7.5, 1.6, 54);
  bush(-14, -4, 1.4, 55); bush(6.5, -12.5, 1.2, 56); bush(-6.5, 15.5, 1.3, 57); bush(15, 1, 1.4, 58);
  // foreground grass tufts (instanced cones, NOINK via scatter rule: small things get no outline)
  const tuft = new THREE.InstancedMesh(new THREE.ConeGeometry(0.13, 0.4, 5), std("#7fae4c", 1, { flatShading: true }), 260);
  { const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (let i = 0; i < 260; i++) {
      const x = -20 + hash(i, 61) * 40, z = -16 + hash(i, 62) * 34;
      e.set((hash(i, 63) - 0.5) * 0.5, hash(i, 64) * 3, (hash(i, 65) - 0.5) * 0.5); q.setFromEuler(e);
      const s = 0.55 + hash(i, 66) * 0.8;
      m4.compose(V(x, gy(x, z) + 0.26 * s, z), q, V(s, s, s)); tuft.setMatrixAt(i, m4);
    } }
  tuft.layers.set(NOINK); root.add(tuft);
  // fence + lamp + sacks near the mouth (set dressing layers)
  for (let i = 0; i < 6; i++) {
    const fx = 11.5 + i * 1.35, fz = -1.5 + i * 0.4;
    root.add(box(0.14, 1.15, 0.14, std("#7a5a38", 0.95), fx, gy(fx, fz) + 0.55, fz));
  }
  const fenceRail = box(7.4, 0.1, 0.08, std("#8a683f", 0.95), 14.9, gy(15, 0) + 0.95, -0.5);
  fenceRail.rotation.y = -0.29; root.add(fenceRail);
  const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.6, 8), std("#4a4e52", 0.7));
  lampPost.position.set(10.8, gy(10.8, 6.8) + 1.8, 6.8); lampPost.castShadow = true; root.add(lampPost);
  root.add(box(0.5, 0.22, 0.3, std("#3c4044", 0.6), 10.45, gy(10.8, 6.8) + 3.62, 6.8));
  for (let i = 0; i < 3; i++) {
    const sack = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 9), std("#c9b18a", 1));
    sack.scale.set(1, 0.78, 0.85); sack.position.set(9.6 + i * 0.55, gy(10, 0.4) + 0.3 + (i === 2 ? 0.5 : 0), 0.2 + (i % 2) * 0.4);
    sack.castShadow = sack.receiveShadow = true; root.add(sack);
  }
  for (let i = 0; i < 7; i++) {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.27 + hash(i, 81) * 0.13, 0.33, 0.13, 9), std("#9a9184", 0.95, { flatShading: true }));
    const sx = 6.8 - i * 0.55, sz = 13.5 - i * 1.15;
    st.position.set(sx, gy(sx, sz) + 0.62, sz); st.castShadow = st.receiveShadow = true; root.add(st);
  }
  bush(12, 14.5, 1.6, 59); bush(-4.5, 15.5, 1.5, 60);
  const fogCards = [makeFogCard(90, 9, "#e4f0e8", 0.16, 2.2), makeFogCard(130, 14, "#d8ecf4", 0.2, 5.1)];
  fogCards[0].position.set(-4, 5, -34); fogCards[1].position.set(4, 8, -52);
  fogCards.forEach((f) => root.add(f));
  const dust = new Particles({ count: 260, box: [V(-14, 0.4, -10), V(14, 7, 12)], vel: [0.22, 0.05, 0.04],
    jit: [0.05, 0.03, 0.03], size: 0.011, sizeJit: 0.5, color: "#fff2cc", opacity: 0.4, mode: "dot", wobble: 0.15, seed: 71 });
  root.add(dust.mesh);

  // ---------- people: Galih hero card + side-on crowd ----------
  const card = (tex: THREE.Texture, h: number, x: number, y: number, z: number, ry: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(h * 0.6, h),
      new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.45, side: THREE.DoubleSide }));
    m.position.set(x, y + h / 2, z); m.rotation.y = ry; m.layers.set(NOINK); m.renderOrder = 2;
    root.add(m);
    const blob = contactBlob(h * 0.72, 0.5); blob.position.set(x, y + 0.04, z); root.add(blob);
    return m;
  };
  const galihTex = personTex("galih", { shirt: "#f7f3ea", pants: "#26355e", headband: true, saw: true, look: -0.75, expr: "focus" });
  const galih = card(galihTex, 3.15, GALIH.x, GALIH.y, GALIH.z, 0.42);
  const crowd: [PersonOpts, number, number, number][] = [
    [{ shirt: "#3f7d5a", pants: "#4a3a2c", caping: true, look: -0.8, expr: "wow" }, 7.0, 4.6, 1.78],
    [{ shirt: "#b04a3a", pants: "#333a44", look: -0.7, expr: "wow" }, 8.0, 6.0, 1.85],
    [{ shirt: "#e8e0ce", pants: "#5e4a6e", hijab: "#7a8ba8", skirt: true, look: -0.65 }, 8.9, 4.8, 1.72],
    [{ shirt: "#d9a03c", pants: "#3c4a3a", look: -0.75, expr: "wow" }, 9.6, 6.6, 1.8],
    [{ shirt: "#4a6ea8", pants: "#2e3440", look: -0.6 }, 10.4, 5.2, 1.88],
    [{ shirt: "#c97b9a", pants: "#6e3a4e", hijab: "#a85e7d", skirt: true, look: -0.7, expr: "wow" }, 11.2, 7.0, 1.7],
    [{ shirt: "#5a8c4a", pants: "#4e4234", look: -0.8 }, 8.4, 8.0, 1.76],
    [{ shirt: "#8c5aa8", pants: "#36303e", look: -0.55 }, 10.0, 8.6, 1.82],
    [{ shirt: "#e0d6c2", pants: "#54432e", caping: true, look: -0.7 }, 11.9, 5.6, 1.74],
  ];
  const crowdMeshes = crowd.map(([o, x, z, h], i) =>
    card(personTex("warga" + i, o), h * 1.34, x - 2.1, Math.max(0.55, gy(x, z) + 0.55), z + 0.8, 0.55 + (i % 3) * 0.14));

  return {
    root, fog, exposure: 1.06, bloom: { intensity: 0.32, threshold: 0.88, radius: 0.55 },
    update(t, cam) {
      const k = smoother(Math.min(1, t / 6));
      cam.fov = lerp(60, 57, k); cam.near = 0.15; cam.far = 500; cam.updateProjectionMatrix();
      cam.position.set(lerp(4.6, 5.2, k), lerp(10.2, 9.7, k), lerp(21.5, 20.4, k));
      cam.lookAt(lerp(2.2, 2.5, k), 1.0, -4.5);
      cam.rotateZ(0.008);
      rippleTex.offset.y = -t * 0.045;
      galih.position.y = GALIH.y + 3.15 / 2 + 0.035 * Math.sin(t * 2.1);
      galih.rotation.z = 0.02 * Math.sin(t * 2.1);
      crowdMeshes.forEach((m, i) => { m.rotation.z = 0.014 * Math.sin(t * 1.7 + i * 1.3); });
      fogCards.forEach((f) => ((f.material as THREE.ShaderMaterial).uniforms.uTime.value = t));
      dust.set(t, fog);
      return { focus: GALIH.clone().add(V(0, 1.85, 0)), cInf: 5.5 };
    },
  };
}
