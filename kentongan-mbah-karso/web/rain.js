// Rain v2 — adaptasi procedural-weather-threejs (CK42BB, MIT, Copyright (c) 2026 Kingsley)
// untuk engine project ini. Lihat work/PLAN-V3.md bagian "Rain v2 — procedural-weather".
//
// Yang diambil dari skill itu (SKILL.md + weather-shaders.md):
//   - RainSystem: LineSegments, 2 vertex per tetes, fall di vertex shader dengan
//     mod() wrapping, wind displacement, intensity gating per-seed, distance fade.
//   - SplashSystem: ring cipratan di tanah saat tetes menyentuh tanah.
//   - LightningSystem: bolt cabang (midpoint displacement) + flash.
// Yang DIUBAH (agar jalan di engine ini — Three r160, WebGL/SwiftShader, render
// frame-by-frame deterministik via window.renderFrame(f)):
//   1. Math.random() -> hash deterministik dari index (fract(sin(n)*43758.5453)).
//      Tidak ada random saat build maupun saat render.
//   2. performance.now() / Date.now() -> uniform time = f / 30 (waktu frame).
//   3. gl_VertexID (tidak bisa diandalkan di ShaderMaterial) -> atribut aTop (0/1).
//   4. Alpha skill (0.35 * 0.35 ~ 0.12, nyaris tak terlihat) -> vAlpha 0.85,
//      opacity 0.9, warna biru-putih pucat, NormalBlending (bukan Additive, supaya
//      garis terbaca di langit gelap maupun terang).
//   5. Count skill 30K-80K (untuk scene game 40 m) -> 600 tetes dalam kotak
//      14 x 7 x 14 m yang mengikuti titik pandang kamera (shot 9:16 sempit).
//   6. Mesh ditandai userData.ndSkip agar pass normal+depth engine (swapForNd di
//      main.js) menyembunyikannya — hujan tidak kena outline tinta dan tidak
//      merusak depth pass. depthTest tetap aktif di colour pass, jadi hujan di
//      balik rumah/karakter tertutup dengan benar (hujan 2D lama selalu di depan
//      segalanya, sampai menembus wajah Andi di S15).
//   7. Hujan hanya aktif di shot hujan (S9, S14-S17). Di interior (S10/S11) mati.
import * as THREE from './lib/three.module.js';

const hash = (n) => { const s = Math.sin(n) * 43758.5453; return s - Math.floor(s); };

const RAIN_COUNT = 600;
const SPAWN_RADIUS = 7;   // x/z +/-7 m di sekitar titik pandang
const SPAWN_HEIGHT = 7;   // jatuh dari y=7 ke y=0
// Tiap tetes digambar 3 garis sejajar (offset x +/-0.025 m) — trik penebal:
// linewidth WebGL selalu 1 px, jadi 1 garis nyaris hilang setelah pass DOF.
// 3 garis = ~3 px di layar, masih 1 draw call.
const LINE_TRIPLE = 3;

// Preset per shot — dari weather-types.md: drizzle rain 0.3, rain 0.7,
// heavyRain 1.0, storm 1.0 + lightning 0.8.
const PRESETS = {
  s9:  { intensity: 0.55, gravity: -9,  dropLength: 0.8, wind: [1.2, 0, 0.4], splash: 24 }, // drizzle / rintik — garis lebih panjang supaya tetap terbaca sebagai hujan rintik, bukan titik-titik
  s14: { intensity: 1.0,  gravity: -14, dropLength: 0.6,  wind: [2.5, 0, 0.6], splash: 48 }, // storm / deras + petir
  s15: { intensity: 0.9,  gravity: -13, dropLength: 0.55, wind: [2.2, 0, 0.5], splash: 48 }, // heavy / banjir
  s16: { intensity: 1.0,  gravity: -13, dropLength: 0.55, wind: [2.2, 0, 0.5], splash: 48,
    // Close-up ambang pintu: kamera sangat dekat dengan pintu (pos z -0.4, look z -3.7),
    // jadi kotak hujan 14x7x14 terlalu renggang — di frame tengah f2021 hujan Rain v2
    // nyaris tidak terlihat (hanya beberapa garis samar), padahal hujan 2D lama jelas.
    // Perkecil kotak spawn di sekitar titik pandang supaya rapat di frustum sempit:
    radius: 4, height: 5, splashY: 0.07, splashZ0: 2.5, splashZDepth: 4 }, // cipratan di lantai ambang pintu (di depan pintu), bukan di balik pintu
  s17: { intensity: 0.85, gravity: -13, dropLength: 0.55, wind: [2.2, 0, 0.5], splash: 48 },
};

const RAIN_VERT = `
attribute vec2 aRandom;
attribute float aTop;
uniform float time;
uniform float intensity;
uniform vec3 windForce;
uniform float gravity;
uniform float spawnHeight;
uniform float spawnRadius;
uniform float dropLength;
varying float vAlpha;
void main() {
  float seed = aRandom.x;
  float phase = aRandom.y;
  vec3 pos = position;
  float fallSpeed = gravity * (0.8 + seed * 0.4);
  float t = time + phase * 10.0;
  pos.y = mod(pos.y + fallSpeed * t, spawnHeight);
  float fallProgress = 1.0 - pos.y / spawnHeight;
  pos.x += windForce.x * fallProgress * 0.5;
  pos.z += windForce.z * fallProgress * 0.5;
  pos.x = mod(pos.x + spawnRadius, spawnRadius * 2.0) - spawnRadius;
  pos.z = mod(pos.z + spawnRadius, spawnRadius * 2.0) - spawnRadius;
  if (aTop > 0.5) {
    float stretch = dropLength * (1.0 + length(windForce) * 0.05);
    pos.y -= stretch;
    pos.x += windForce.x * 0.01;
  }
  vAlpha = step(seed, intensity) * 0.85;
  float dist = length(pos.xz);
  vAlpha *= smoothstep(spawnRadius, spawnRadius * 0.6, dist);
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  // Tetes yang terlalu dekat dengan kamera (<1 m) akan jadi garis panjang
  // menembus seluruh frame — pudarkan, jangan biarkan jadi "goresan".
  vAlpha *= smoothstep(0.6, 1.6, -mv.z);
  gl_Position = projectionMatrix * mv;
}
`;

const RAIN_FRAG = `
precision highp float;
uniform float opacity;
varying float vAlpha;
void main() {
  if (vAlpha < 0.01) discard;
  // Biru lebih gelap dari skill (0.78,0.85,0.96) supaya terbaca di langit
  // terang S9, bukan cuma di langit gelap S14-S17.
  gl_FragColor = vec4(0.62, 0.72, 0.88, vAlpha * opacity);
}
`;

export function createRain(scene) {
  // ---- LineSegments hujan (adaptasi RainSystem skill) ----
  // Tiap tetes = 3 garis sejajar (offset x -0.025 / 0 / +0.025) supaya tebal ~3 px.
  const SEG = RAIN_COUNT * LINE_TRIPLE;
  const positions = new Float32Array(SEG * 6);
  const randoms = new Float32Array(SEG * 2);
  const tops = new Float32Array(SEG * 2);
  for (let i = 0; i < RAIN_COUNT; i++) {
    const x = (hash(i * 3 + 1) - 0.5) * SPAWN_RADIUS * 2;
    const y = hash(i * 3 + 2) * SPAWN_HEIGHT;
    const z = (hash(i * 3 + 3) - 0.5) * SPAWN_RADIUS * 2;
    for (let k = 0; k < LINE_TRIPLE; k++) {
      const j = i * LINE_TRIPLE + k, ox = (k - 1) * 0.025;
      positions.set([x + ox, y, z, x + ox, y, z], j * 6);
      randoms[j * 2] = hash(i * 7 + 11);
      randoms[j * 2 + 1] = hash(i * 7 + 23);
      tops[j * 2] = 0; tops[j * 2 + 1] = 1;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aRandom', new THREE.BufferAttribute(randoms, 2));
  geo.setAttribute('aTop', new THREE.BufferAttribute(tops, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 }, intensity: { value: 0 },
      windForce: { value: new THREE.Vector3() },
      gravity: { value: -13 }, spawnHeight: { value: SPAWN_HEIGHT },
      spawnRadius: { value: SPAWN_RADIUS }, dropLength: { value: 0.55 },
      opacity: { value: 1.0 },
    },
    vertexShader: RAIN_VERT, fragmentShader: RAIN_FRAG,
    transparent: true, depthWrite: false, depthTest: true,
    blending: THREE.NormalBlending,
  });
  const mesh = new THREE.LineSegments(geo, mat);
  mesh.frustumCulled = false;
  mesh.userData.ndSkip = true;
  mesh.visible = false;
  scene.add(mesh);

  // ---- Cipratan / ripple (adaptasi SplashSystem skill, deterministik) ----
  // Ring di tanah: umur = fract(time/0.28 + phase), membesar lalu reset.
  const SPLASH_MAX = 48;
  // Ring TIPIS (0.8-1.0) dan kecil: versi sebelumnya (0.45-0.62, opacity 0.55,
  // putih terang) jadi lingkaran raksasa seperti gelembung sabun di jalan.
  const splashGeo = new THREE.RingGeometry(0.8, 1.0, 24);
  splashGeo.rotateX(-Math.PI / 2);
  const splashMat = new THREE.MeshBasicMaterial({
    color: 0x9db8d8, transparent: true, opacity: 0.32,
    depthWrite: false, side: THREE.DoubleSide,
  });
  const splashes = new THREE.InstancedMesh(splashGeo, splashMat, SPLASH_MAX);
  splashes.frustumCulled = false;
  splashes.userData.ndSkip = true;
  splashes.visible = false;
  scene.add(splashes);
  const dummy = new THREE.Object3D();

  // ---- Petir S14 (adaptasi LightningSystem skill, deterministik) ----
  // Bolt cabang via midpoint displacement, seed = nomor strike.
  // MATI (2026-12-01): bolt diuji 2× dan TIDAK terlihat di frame — 1 garis
  // (f1695, f1806) maupun 3 garis sejajar putih (f1695, f1806, ulang).
  // Penyebab: garis putih 1 px kalah oleh flash (frame memutih 35%) dan
  // sebagian besar bolt tertutup atap rumah dari sudut kamera S14
  // (pos [0.2,2.2,5.0], look [0,1.4,-6.0]). Sesuai rencana di PLAN-V3:
  // bolt dimatikan, flash saja yang dipertahankan — flash sudah terbukti
  // di v3 (motion/f1806-lightning.jpg) dan dibaca sebagai petir.
  // Untuk menghidupkan lagi: set BOLT_ENABLED = true dan pindahkan bolt
  // ke langit kiri yang terbuka (x ≈ -4.5..-2.5, z ≈ -14..-10).
  const BOLT_ENABLED = false;
  const BOLT_PTS = 32;
  const boltGeo = new THREE.BufferGeometry();
  // 3 garis sejajar per segmen (offset x ±0.04) — trik penebal yang sama seperti
  // hujan: 1 garis WebGL selalu 1 px dan hilang setelah pass DOF/flash.
  // Uji 2026-12-01: bolt 1 garis TIDAK terlihat di f1695 maupun f1806.
  boltGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((BOLT_PTS - 1) * 3 * 2 * 3), 3));
  const boltMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 });
  const bolt = new THREE.LineSegments(boltGeo, boltMat);
  bolt.frustumCulled = false;
  bolt.userData.ndSkip = true;
  bolt.visible = false;
  scene.add(bolt);

  const buildBolt = (strike) => {
    // Titik awal/akhir deterministik dari nomor strike.
    let pts = [
      [-2 + hash(strike * 7 + 1) * 4, 11, -16],
      [-2 + hash(strike * 7 + 2) * 4 + (hash(strike * 7 + 3) - 0.5) * 5, 0.5, -11],
    ];
    let jitter = 2.2;
    for (let g = 0; g < 4; g++) {
      const next = [pts[0]];
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1];
        const mid = [
          (a[0] + b[0]) / 2 + (hash(strike * 31 + i * 7 + g * 13 + 1) - 0.5) * jitter,
          (a[1] + b[1]) / 2 + (hash(strike * 31 + i * 7 + g * 13 + 2) - 0.5) * jitter * 0.4,
          (a[2] + b[2]) / 2 + (hash(strike * 31 + i * 7 + g * 13 + 3) - 0.5) * jitter,
        ];
        next.push(mid, b);
      }
      pts = next; jitter *= 0.55;
    }
    // Resample ke 32 titik (ambil merata dari polyline hasil subdivisi),
    // lalu tulis sebagai 3 garis sejajar (offset x ±0.04 m) per segmen.
    const res = [];
    for (let i = 0; i < BOLT_PTS; i++) {
      const t = i / (BOLT_PTS - 1) * (pts.length - 1);
      const k = Math.min(pts.length - 2, Math.floor(t)), u = t - k;
      res.push([
        pts[k][0] + (pts[k + 1][0] - pts[k][0]) * u,
        pts[k][1] + (pts[k + 1][1] - pts[k][1]) * u,
        pts[k][2] + (pts[k + 1][2] - pts[k][2]) * u,
      ]);
    }
    const pos = boltGeo.attributes.position.array;
    let w = 0;
    for (let i = 0; i < BOLT_PTS - 1; i++) {
      for (let k = -1; k <= 1; k++) {
        const ox = k * 0.04;
        pos[w++] = res[i][0] + ox; pos[w++] = res[i][1]; pos[w++] = res[i][2];
        pos[w++] = res[i + 1][0] + ox; pos[w++] = res[i + 1][1]; pos[w++] = res[i + 1][2];
      }
    }
    boltGeo.attributes.position.needsUpdate = true;
  };

  // Pure function of frame f. cam = THREE camera (sudah diposisikan renderFrame).
  // look = titik pandang kamera [x,y,z] dari camAt (dilewatkan sebagai argumen).
  function update(f, cam, shotId, look) {
    const P = PRESETS[shotId];
    const time = f / 30;
    if (!P) {
      mesh.visible = false; splashes.visible = false; bolt.visible = false;
      return;
    }
    // Hujan: kotak mengikuti titik pandang (seperti skill: recenter on camera).
    mesh.visible = true;
    mesh.position.set(look[0], 0, look[2]);
    mat.uniforms.time.value = time;
    mat.uniforms.intensity.value = P.intensity;
    mat.uniforms.gravity.value = P.gravity;
    mat.uniforms.dropLength.value = P.dropLength;
    mat.uniforms.spawnRadius.value = P.radius ?? SPAWN_RADIUS;
    mat.uniforms.spawnHeight.value = P.height ?? SPAWN_HEIGHT;
    mat.uniforms.windForce.value.set(P.wind[0], P.wind[1], P.wind[2]);
    // Cipratan: di jalan (y=0.07) atau di atas genangan banjir (y=0.25, S15/S16).
    const groundY = P.splashY ?? ((shotId === 's15' || shotId === 's16') ? 0.25 : 0.07);
    const big = (shotId === 's15' || shotId === 's16') ? 1.6 : 1.0;
    splashes.visible = true;
    splashes.count = P.splash;
    for (let i = 0; i < P.splash; i++) {
      const phase = hash(i * 13 + 5);
      const age = ((time / 0.28 + phase) % 1 + 1) % 1;
      const s = (0.05 + age * 0.10) * big; // max ~0.15 m — ripple kecil, bukan gelembung
      dummy.position.set(
        // Hanya di DEPAN titik pandang (z lebih negatif dari look), menjauhi kamera:
        // cipratan yang jatuh di antara kamera dan titik pandang jadi raksasa di frame.
        // Pengecualian S16: ambang pintu — cipratan harus di lantai depan pintu
        // (splashZ0 +2.5), kalau tidak semuanya jatuh di balik pintu dan tertutup.
        look[0] + (hash(i * 3 + 1) - 0.5) * 7,
        groundY,
        look[2] + (P.splashZ0 ?? -1) - hash(i * 3 + 2) * (P.splashZDepth ?? 6),
      );
      dummy.scale.setScalar(s);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      splashes.setMatrixAt(i, dummy.matrix);
    }
    splashes.instanceMatrix.needsUpdate = true;
    // Petir S14: kilat tiap ~110 frame, bolt hanya 3 frame pertama (sinkron cam.flash).
    if (shotId === 's14' && BOLT_ENABLED) {
      const strike = Math.floor((f - 1695) / 110);
      const ph = (f - 1695) % 110;
      if (ph < 3) { buildBolt(strike); bolt.visible = true; boltMat.opacity = 1; }
      else { bolt.visible = false; boltMat.opacity = 0; }
    } else {
      bolt.visible = false; boltMat.opacity = 0;
    }
  }

  return { update, mesh, splashes, bolt };
}
