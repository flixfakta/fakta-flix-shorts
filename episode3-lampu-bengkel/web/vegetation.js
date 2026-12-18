// Vegetasi custom Desa Kemang v4: pohon berlapis (batang bertekstur kulit,
// cabang, gumpalan daun terdisplace bergradasi warna + kartu daun instanced
// di permukaan kanopi), akasia payung terpecah, palem pelepah beralpha,
// semak, pohon jauh, tanaman rambat. Menggantikan plant kit low-poly
// (blob/kerucut) supaya siluet terbaca organik kena fog + lampu praktis.
// Semua deterministik dari seed; tiap pohon grup sendiri (bisa bergoyang
// per frame). Rim-light fresnel tipis: tepi daun kena cahaya bulan/lampu.
import * as THREE from 'three';
import { barkTexture, leafCardTexture, palmFrondTexture } from './textures.js';

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// Rim fresnel: tepi permukaan menghadap miring ke kamera menangkap cahaya
// hangat-sejuk tipis — kanopi tidak jatuh hitam rata di malam hari.
function rimPatch(mat, strength, warm = 0.55) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.uRimStrength = { value: strength };
    sh.uniforms.uRimWarm = { value: warm };
    sh.vertexShader = 'varying vec3 vRimNormal;\nvarying vec3 vRimView;\n' + sh.vertexShader
      .replace('#include <defaultnormal_vertex>',
        '#include <defaultnormal_vertex>\nvRimNormal = normalize(transformedNormal);')
      .replace('#include <project_vertex>',
        '#include <project_vertex>\nvRimView = normalize(-mvPosition.xyz);');
    sh.fragmentShader = 'varying vec3 vRimNormal;\nvarying vec3 vRimView;\n' +
      'uniform float uRimStrength;\nuniform float uRimWarm;\n' + sh.fragmentShader
      .replace('#include <opaque_fragment>', `
        float rimF = pow(1.0 - abs(dot(normalize(vRimNormal), normalize(vRimView))), 3.0);
        vec3 rimCol = mix(vec3(0.30, 0.42, 0.62), vec3(1.0, 0.62, 0.32), uRimWarm);
        outgoingLight += rimCol * rimF * uRimStrength;
        #include <opaque_fragment>`);
  };
  return mat;
}

const barkTex = barkTexture(97);
const barkMat = new THREE.MeshStandardMaterial({ map: barkTex, bumpMap: barkTex.userData.bump,
  bumpScale: 0.8, roughness: 0.97 });
const barkDarkMat = new THREE.MeshStandardMaterial({ map: barkTex, color: 0x8a7a68,
  bumpMap: barkTex.userData.bump, bumpScale: 0.8, roughness: 0.97 });
const clusterMat = rimPatch(new THREE.MeshStandardMaterial({ vertexColors: true,
  roughness: 0.96 }), 0.11, 0.55);
const farClusterMat = rimPatch(new THREE.MeshStandardMaterial({ vertexColors: true,
  roughness: 0.98 }), 0.05, 0.3);
const leafCardTex = leafCardTexture(101);
const leafCardMat = rimPatch(new THREE.MeshStandardMaterial({ map: leafCardTex,
  alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.95 }), 0.06, 0.55);
const frondTex = palmFrondTexture(109);
const frondMat = rimPatch(new THREE.MeshStandardMaterial({ map: frondTex,
  alphaTest: 0.38, side: THREE.DoubleSide, roughness: 0.95 }), 0.12, 0.5);
const frondDeadMat = new THREE.MeshStandardMaterial({ map: frondTex, color: 0xa8844e,
  alphaTest: 0.38, side: THREE.DoubleSide, roughness: 0.97 });

const C_DARK = new THREE.Color(0x2c4a26), C_MID = new THREE.Color(0x4a7038),
  C_LIGHT = new THREE.Color(0x74a04e), C_COOL = new THREE.Color(0x2c4248),
  C_YELLOW = new THREE.Color(0xa8b058),
  C_FAR_DARK = new THREE.Color(0x3a5a44), C_FAR_LIGHT = new THREE.Color(0x64905e);

// Gumpalan daun: ikosahedron terdisplace noise arah (organik, bukan bola),
// warna vertex bergradasi — bawah/dalam gelap sejuk, atas terang kekuningan.
// V5: displace lebih kuat + frekuensi lebih tinggi (siluet pecah tak rata),
// bercak gelap interior (celah antar daun) dan bercak menguning di atas
// supaya inti kanopi tidak terbaca massa halus stilasi.
function clusterGeo(r, seed, flatten = 0.84, far = false) {
  const geo = new THREE.IcosahedronGeometry(r, far ? 2 : 3);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3(), col = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const d = v.clone().normalize();
    const n = 1 + 0.16 * Math.sin(d.x * 5.1 + seed) * Math.sin(d.y * 4.3 + seed * 1.7)
      + 0.10 * Math.sin(d.z * 9.7 + seed * 2.3) + 0.07 * Math.sin((d.x + d.y) * 15.9 + seed * 3.1)
      + 0.03 * Math.sin(d.x * 27.3 - d.z * 21.7 + seed * 4.7);
    v.multiplyScalar(Math.max(0.76, n)); v.y *= flatten;
    pos.setXYZ(i, v.x, v.y, v.z);
    const up = d.y * 0.5 + 0.5;
    const tone = Math.max(0, Math.min(1, up * 0.72 + (n - 1) * 1.5 + 0.14));
    if (far) col.copy(C_FAR_DARK).lerp(C_FAR_LIGHT, tone);
    else {
      col.copy(C_DARK).lerp(C_MID, Math.min(1, tone * 1.5));
      if (tone > 0.62) col.lerp(C_LIGHT, (tone - 0.62) * 1.7);
      if (d.y < -0.25) { col.lerp(C_COOL, 0.55); col.multiplyScalar(0.85); } // perut kanopi gelap sejuk
    }
    // bercak: celah gelap interior + rumpun daun menguning, dari noise arah
    const patch = Math.sin(d.x * 7.3 + seed * 2.1) * Math.sin(d.y * 6.1 - seed)
      * Math.sin(d.z * 8.2 + seed * 1.3);
    if (patch > 0.42) col.multiplyScalar(1 - (patch - 0.42) * 0.55);
    else if (patch < -0.55 && up > 0.42 && !far)
      col.lerp(C_YELLOW, Math.min(0.3, (-patch - 0.55) * 0.65));
    colors.set([col.r, col.g, col.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const normals = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    normals.set([v.x, v.y, v.z], i * 3);
  }
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  return geo;
}

function limb(parent, from, to, r0, r1, mat = barkMat) {
  const dir = to.clone().sub(from), len = dir.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, 7), mat);
  m.position.copy(from).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}

// Kartu daun instanced berlapis di kulit gumpalan: siluet bergerigi daun
// sungguhan. V5: jauh lebih rapat, ukuran bervariasi (banyak kecil, sedikit
// besar), lapisan radius dari dalam kulit sampai menonjol keluar (kedalaman),
// orientasi condong menghadap keluar + jitter, warna ada yang gelap interior
// dan sebagian rumpun menguning. Cluster bisa minta jumlah sendiri (c.cards)
// dan tanpa inti (c.core=false, untuk akar gantung).
const cardGeo = new THREE.PlaneGeometry(0.46, 0.46);
function leafCards(parent, clusters, seed, perCluster = 26, sizeMul = 1.3) {
  const r = rng(seed);
  const total = clusters.reduce((a, c) => a + (c.cards ?? perCluster), 0);
  const inst = new THREE.InstancedMesh(cardGeo, leafCardMat, total);
  const dummy = new THREE.Object3D(), col = new THREE.Color();
  let idx = 0;
  for (const c of clusters) {
    const n = c.cards ?? perCluster;
    for (let i = 0; i < n; i++) {
      const th = r() * Math.PI * 2, ph = Math.acos(2 * r() - 1);
      const dir = new THREE.Vector3(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th));
      const rad = 0.88 + 0.44 * Math.pow(r(), 0.7); // lapisan dalam -> menonjol
      dummy.position.copy(c.pos).addScaledVector(dir, c.r * rad);
      dummy.position.y = c.pos.y + (dummy.position.y - c.pos.y) * (c.flatten || 0.84);
      dummy.lookAt(dummy.position.clone().add(dir));
      dummy.rotateZ(r() * Math.PI * 2);
      dummy.rotateX((r() - 0.5) * 1.15); dummy.rotateY((r() - 0.5) * 1.15);
      const s = (0.4 + Math.pow(r(), 1.6) * 1.05) * sizeMul * Math.min(1.25, c.r);
      dummy.scale.set(s, s * (0.82 + r() * 0.36), s);
      dummy.updateMatrix(); inst.setMatrixAt(idx, dummy.matrix);
      const depth = Math.max(0, Math.min(1, (rad - 0.88) / 0.44)); // 0 dalam, 1 kulit
      const tone = Math.max(0, Math.min(1,
        dir.y * 0.4 + 0.34 + depth * 0.34 + (r() - 0.5) * 0.36));
      col.setRGB(0.46 + tone * 0.54, 0.54 + tone * 0.5, 0.38 + tone * 0.42);
      if (r() < 0.11) col.lerp(new THREE.Color(0.92, 0.82, 0.4), 0.3); // menguning
      else if (r() < 0.16) col.multiplyScalar(0.55); // celah bayangan dalam
      inst.setColorAt(idx, col);
      idx++;
    }
  }
  inst.castShadow = false; inst.receiveShadow = true;
  inst.name = 'kartu-daun'; parent.add(inst); return inst;
}

function addClusters(parent, clusters, seed, far = false) {
  clusters.forEach((c, i) => {
    if (c.core === false) return; // hanya kartu daun (akar gantung)
    const m = new THREE.Mesh(clusterGeo(c.r, seed + i * 3.7, c.flatten || 0.84, far),
      far ? farClusterMat : clusterMat);
    m.position.copy(c.pos);
    m.rotation.y = (seed + i * 1.3) % (Math.PI * 2);
    m.castShadow = m.receiveShadow = true; parent.add(m);
  });
}

// Pohon daun lebar (mangga/beringin kampung): batang bercabang, kanopi
// berlapis 2 tingkat, tepi tidak rata.
export function broadleafTree(seed = 1, h = 5.6) {
  const r = rng(seed * 7919);
  const g = new THREE.Group(); g.name = 'pohon-daun-lebar';
  const lean = (r() - 0.5) * 0.35;
  const base = new THREE.Vector3(0, -0.1, 0);
  const fork = new THREE.Vector3(lean * 0.5, h * 0.52, (r() - 0.5) * 0.3);
  limb(g, base, fork, 0.21, 0.13);
  const flare = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.5, 8), barkDarkMat);
  flare.position.y = 0.12; flare.castShadow = flare.receiveShadow = true; g.add(flare);
  const clusters = [];
  const nBranch = 5;
  for (let i = 0; i < nBranch; i++) {
    const a = (i / nBranch) * Math.PI * 2 + r() * 0.8;
    const reach = h * (0.3 + r() * 0.14);
    const end = new THREE.Vector3(fork.x + Math.cos(a) * reach,
      h * (0.78 + r() * 0.16), fork.z + Math.sin(a) * reach);
    const mid = fork.clone().lerp(end, 0.55); mid.y += h * 0.05;
    limb(g, fork, mid, 0.1, 0.062); limb(g, mid, end, 0.06, 0.032);
    clusters.push({ pos: end, r: h * (0.2 + r() * 0.07) });
    if (r() < 0.75) { // gumpalan satelit lebih rendah: lapisan bawah kanopi
      const sat = end.clone(); sat.y -= h * 0.13;
      sat.x += (r() - 0.5) * 0.7; sat.z += (r() - 0.5) * 0.7;
      clusters.push({ pos: sat, r: h * (0.14 + r() * 0.05) });
    }
  }
  clusters.push({ pos: new THREE.Vector3(fork.x, h * 1.0, fork.z), r: h * 0.26 });
  limb(g, fork, clusters[clusters.length - 1].pos.clone().setY(h * 0.86), 0.09, 0.04);
  // Akar gantung / sulur menjuntai dari perut kanopi (beringin kampung):
  // untaian tipis + kartu daun kecil sepanjang untaian, tanpa inti gumpalan.
  const lower = clusters.filter(c => c.pos.y < h * 0.92);
  for (let i = 0; i < 4 && lower.length; i++) {
    const c = lower[Math.floor(r() * lower.length)];
    const sx = c.pos.x + (r() - 0.5) * c.r * 1.1, sz = c.pos.z + (r() - 0.5) * c.r * 1.1;
    const top = c.pos.y - c.r * 0.5, len = 0.75 + r() * 0.65;
    let prev = new THREE.Vector3(sx, top, sz);
    const steps = 4;
    for (let k = 1; k <= steps; k++) {
      const t = k / steps;
      const p = new THREE.Vector3(sx + Math.sin(t * 3.1 + seed + i) * 0.07,
        top - len * t, sz + Math.cos(t * 2.6 + i) * 0.06);
      limb(g, prev, p, 0.013, 0.008, barkDarkMat);
      clusters.push({ pos: p.clone(), r: 0.17 - t * 0.05, flatten: 0.75,
        core: false, cards: 9 });
      prev = p;
    }
  }
  addClusters(g, clusters, seed * 13.1);
  leafCards(g, clusters, seed * 31 + 7, 58);
  return g;
}

// Akasia: batang tinggi bercabang ke payung terpecah (bukan cakram utuh).
export function acaciaTree(seed = 2, h = 6.2) {
  const r = rng(seed * 104729);
  const g = new THREE.Group(); g.name = 'pohon-akasia';
  const fork = new THREE.Vector3((r() - 0.5) * 0.4, h * 0.58, (r() - 0.5) * 0.3);
  limb(g, new THREE.Vector3(0, -0.1, 0), fork, 0.17, 0.1);
  const flare = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.44, 8), barkDarkMat);
  flare.position.y = 0.1; flare.castShadow = flare.receiveShadow = true; g.add(flare);
  const clusters = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + r() * 0.7;
    const reach = h * (0.34 + r() * 0.12);
    const end = new THREE.Vector3(fork.x + Math.cos(a) * reach,
      h * (0.92 + r() * 0.1), fork.z + Math.sin(a) * reach);
    const mid = fork.clone().lerp(end, 0.5); mid.y -= h * 0.03;
    limb(g, fork, mid, 0.075, 0.05); limb(g, mid, end, 0.048, 0.026);
    clusters.push({ pos: end, r: h * (0.21 + r() * 0.06), flatten: 0.42 });
  }
  clusters.push({ pos: new THREE.Vector3(fork.x, h * 1.02, fork.z), r: h * 0.24, flatten: 0.45 });
  addClusters(g, clusters, seed * 17.3);
  leafCards(g, clusters, seed * 41 + 3, 50);
  return g;
}

// Palem kelapa: batang melengkung beruas, pelepah beralpha melengkung
// turun, kelapa muda, pelepah kering menggantung.
export function palmTree(seed = 3, h = 6.4) {
  const r = rng(seed * 31337);
  const g = new THREE.Group(); g.name = 'palem';
  const bendDir = r() * Math.PI * 2, bend = 0.5 + r() * 0.5;
  let prev = new THREE.Vector3(0, -0.1, 0);
  const segs = 6;
  for (let i = 1; i <= segs; i++) {
    const t = i / segs;
    const p = new THREE.Vector3(Math.cos(bendDir) * bend * t * t, h * t,
      Math.sin(bendDir) * bend * t * t);
    limb(g, prev, p, 0.17 - t * 0.07, 0.155 - t * 0.07, barkDarkMat);
    prev = p;
  }
  const crown = prev.clone();
  const frondGeo = new THREE.PlaneGeometry(1.25, 2.5, 1, 9);
  frondGeo.translate(0, 1.25, 0);
  {
    const pos = frondGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const t = pos.getY(i) / 2.5;
      pos.setZ(i, t * t * 1.15); // pelepah melengkung turun searah kemiringan
      pos.setX(i, pos.getX(i) * (1 - t * 0.35));
    }
    frondGeo.computeVertexNormals();
  }
  const nFrond = 15;
  for (let i = 0; i < nFrond; i++) {
    const holder = new THREE.Group();
    holder.position.copy(crown);
    holder.rotation.order = 'YXZ';
    holder.rotation.y = (i / nFrond) * Math.PI * 2 + r() * 0.4;
    holder.rotation.x = 0.68 + (i % 3) * 0.3 + r() * 0.2; // 3 tingkat kemiringan
    const f = new THREE.Mesh(frondGeo, frondMat);
    const s = 0.85 + r() * 0.35; f.scale.set(s, s, s);
    f.castShadow = true; holder.add(f); g.add(holder);
  }
  for (let i = 0; i < 4; i++) { // pelepah kering menggantung cokelat
    const holder = new THREE.Group();
    holder.position.copy(crown).y -= 0.12;
    holder.rotation.order = 'YXZ';
    holder.rotation.y = r() * Math.PI * 2;
    holder.rotation.x = 2.25 + r() * 0.4;
    const f = new THREE.Mesh(frondGeo, frondDeadMat);
    f.scale.setScalar(0.62 + r() * 0.2); holder.add(f); g.add(holder);
  }
  for (let i = 0; i < 7; i++) { // kelapa muda di pangkal tajuk
    const a = r() * Math.PI * 2;
    const nut = new THREE.Mesh(new THREE.SphereGeometry(0.095, 9, 8),
      new THREE.MeshStandardMaterial({ color: 0x7a8a44, roughness: 0.85 }));
    nut.position.set(crown.x + Math.cos(a) * 0.2, crown.y - 0.16 - r() * 0.14,
      crown.z + Math.sin(a) * 0.2);
    nut.castShadow = true; g.add(nut);
  }
  return g;
}

// Semak berlapis: ranting + gumpalan kecil + kartu daun.
export function shrub(seed = 4, s = 1) {
  const r = rng(seed * 6151);
  const g = new THREE.Group(); g.name = 'semak';
  const clusters = [];
  const n = 4 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, rr = r() * 0.34 * s;
    const pos = new THREE.Vector3(Math.cos(a) * rr, (0.34 + r() * 0.34) * s, Math.sin(a) * rr);
    limb(g, new THREE.Vector3(0, 0, 0), pos.clone().setY(pos.y * 0.72), 0.03 * s, 0.016 * s, barkDarkMat);
    clusters.push({ pos, r: (0.3 + r() * 0.2) * s });
  }
  addClusters(g, clusters, seed * 7.7);
  leafCards(g, clusters, seed * 19 + 5, 38, 1.0);
  return g;
}

// Tanaman pot/gantung kecil.
export function pottedPlant(seed = 5, s = 1) {
  const r = rng(seed * 8191);
  const g = new THREE.Group(); g.name = 'tanaman-pot';
  const clusters = [];
  for (let i = 0; i < 4; i++) {
    const a = r() * Math.PI * 2;
    clusters.push({ pos: new THREE.Vector3(Math.cos(a) * 0.09 * s,
      (0.1 + r() * 0.16) * s, Math.sin(a) * 0.09 * s), r: (0.13 + r() * 0.07) * s });
  }
  addClusters(g, clusters, seed * 3.3);
  leafCards(g, clusters, seed * 23 + 1, 24, 0.7);
  return g;
}

// Rambatan menjuntai (di tiang teras/gapura): batang tipis + kartu daun
// menurun melengkung, tidak menutupi papan.
export function hangingVine(seed = 6, len = 1.1) {
  const r = rng(seed * 4099);
  const g = new THREE.Group(); g.name = 'rambatan';
  const clusters = [];
  const sway = (r() - 0.5) * 0.3;
  let prev = new THREE.Vector3(0, 0, 0);
  const steps = 5;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const p = new THREE.Vector3(Math.sin(t * 2.4 + seed) * 0.09 + sway * t * t,
      -len * t, Math.cos(t * 2.1 + seed) * 0.07);
    limb(g, prev, p, 0.014, 0.009, barkDarkMat);
    clusters.push({ pos: p.clone(), r: 0.13 - t * 0.04, flatten: 0.7 });
    prev = p;
  }
  addClusters(g, clusters, seed * 5.9);
  leafCards(g, clusters, seed * 29 + 2, 18, 0.8);
  return g;
}

// Pohon jauh penutup horizon: siluet gelap biru-hijau berlapis, kartu daun
// jarang tapi besar supaya tepi siluet pecah di fog, bentuk tak beraturan.
export function farTree(seed = 7, h = 6) {
  const r = rng(seed * 12289);
  const g = new THREE.Group(); g.name = 'pohon-jauh';
  const fork = new THREE.Vector3((r() - 0.5) * 0.5, h * 0.5, 0);
  limb(g, new THREE.Vector3(0, -0.1, 0), fork, 0.2, 0.11, barkDarkMat);
  const clusters = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + r() * 0.9;
    const end = new THREE.Vector3(fork.x + Math.cos(a) * h * 0.32,
      h * (0.66 + r() * 0.2), Math.sin(a) * h * 0.32);
    limb(g, fork, end, 0.07, 0.035, barkDarkMat);
    clusters.push({ pos: end, r: h * (0.3 + r() * 0.09) });
  }
  clusters.push({ pos: new THREE.Vector3(fork.x, h * 0.94, 0), r: h * 0.34 });
  addClusters(g, clusters, seed * 11.7, true);
  leafCards(g, clusters, seed * 37 + 9, 18, 1.7);
  return g;
}
