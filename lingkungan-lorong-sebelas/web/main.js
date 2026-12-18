// PROOF ADAPTASI LORONG SEBELAS -> kit Desa Kemang (19 Des 2026).
// Salinan proyek episode4-sebelas-langkah (set/kit resmi ep4 persis,
// proyek asli tidak diubah). Satu adegan dialog Galih-Bu Painem gang
// barat, kal 6-12 (t asli 21,35-42,87 dtk -> proof 0-22,00 dtk,
// 660 frame @30fps). Teknik Lorong Sebelas yang diterapkan di kit kita:
// kamera TERKUNCI (tokoh bergerak di dalam frame), potong per FRASA,
// tiap kata penting dianimasikan tepat saat diucapkan, subtitle kalimat
// utuh 2 baris + kata aktif highlight kuning membesar, keheningan
// ditahan sebelum dialog, dissolve dip halus antar potongan frasa.
// Atribusi Roamwright (MIT): Enes TAYLAN.
import * as THREE from 'three';
import { drawChar4, CHAR4_CANVAS } from './char4.js';
import { drawGalihBack } from './backview.js';
import { buildSumur, WELL } from './sumur.js';
import { yardTexture } from './textures.js';

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(1080, 1920, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a1620);
scene.fog = new THREE.FogExp2(0x0d1c26, 0.014);
const camera = new THREE.PerspectiveCamera(42, 1080 / 1920, 0.1, 240);
scene.add(camera);
const mat = (c, r = 0.95) => new THREE.MeshStandardMaterial({ color: c, roughness: r });

// langit malam teal gelap + bulan kecil (tanpa partikel titik)
const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color(0x06121e) }, hor: { value: new THREE.Color(0x16303c) } },
  vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `varying vec3 vP; uniform vec3 top; uniform vec3 hor;
    void main(){ float k = smoothstep(-0.05, 0.55, normalize(vP).y);
      gl_FragColor = vec4(mix(hor, top, k), 1.0); }` });
scene.add(new THREE.Mesh(new THREE.SphereGeometry(160, 24, 16), skyMat));
const moon = new THREE.Mesh(new THREE.CircleGeometry(2.6, 32),
  new THREE.MeshBasicMaterial({ color: 0xe8e4d2, fog: false, toneMapped: false }));
moon.position.set(-70, 42, -60); moon.lookAt(0, 2, 0); scene.add(moon);
const moonGlow = new THREE.Mesh(new THREE.CircleGeometry(5.2, 32),
  new THREE.MeshBasicMaterial({ color: 0x9fb6c4, transparent: true, opacity: 0.13, fog: false, toneMapped: false }));
moonGlow.position.copy(moon.position); moonGlow.lookAt(0, 2, 0); scene.add(moonGlow);

const hemi = new THREE.HemisphereLight(0x5e7d94, 0x1c1a16, 0.42); scene.add(hemi);
const sun = new THREE.DirectionalLight(0x8fb4cc, 0.5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -24; sun.shadow.camera.right = 24;
sun.shadow.camera.top = 24; sun.shadow.camera.bottom = -24;
sun.shadow.camera.far = 110; sun.shadow.bias = -0.0006;
scene.add(sun, sun.target);

// tanah dasar luas (di bawah set gang resmi)
{
  const tex = yardTexture(31); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(10, 10);
  const g = new THREE.Mesh(new THREE.PlaneGeometry(180, 180),
    new THREE.MeshStandardMaterial({ map: tex, color: 0x44504a, roughness: 0.98 }));
  g.rotation.x = -Math.PI / 2; g.position.set(-20, -0.03, 0); g.receiveShadow = true; scene.add(g);
}

// set resmi v5 gang barat + sumur tua + rumah Bu Painem
// (lingkungan diubah mengikuti Lorong Sebelas: bata, paving basah,
// jendela berjeruji menyala, pool cahaya; denah tidak berubah)
const sumur = buildSumur(true);
scene.add(sumur.group);

// pool cahaya lampu di paving basah + streak pantulan memanjang
// (ciri jalan lorong referensi: paving berkilau memantulkan lampu)
{
  const poolC = document.createElement('canvas'); poolC.width = poolC.height = 128;
  const pg = poolC.getContext('2d');
  const grad = pg.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,196,120,1)');
  grad.addColorStop(0.35, 'rgba(255,170,92,0.42)');
  grad.addColorStop(1, 'rgba(255,160,80,0)');
  pg.fillStyle = grad; pg.fillRect(0, 0, 128, 128);
  const poolTex2 = new THREE.CanvasTexture(poolC);
  const pools = [
    // [x, z, radius, opacity] lampu Painem, lampu gang, lampu sumur
    [-19.2, 0.55, 2.6, 0.30], [-14.8, -0.55, 2.9, 0.27], [-24.9, -2.35, 2.7, 0.29],
    [-19.6, -4.2, 2.2, 0.18], [-13.6, -4.2, 2.2, 0.18],
  ];
  for (const [x, z, r, o] of pools) {
    const pool = new THREE.Mesh(new THREE.CircleGeometry(r, 28),
      new THREE.MeshBasicMaterial({ map: poolTex2, transparent: true, opacity: o,
        blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    pool.rotation.x = -Math.PI / 2; pool.position.set(x, 0.045, z);
    pool.renderOrder = 3; scene.add(pool);
    // streak pantulan vertikal memanjang ke arah timur (arah kamera datang)
    const streak = new THREE.Mesh(new THREE.PlaneGeometry(0.34, r * 1.7),
      new THREE.MeshBasicMaterial({ map: poolTex2, transparent: true, opacity: o * 0.55,
        blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    streak.rotation.x = -Math.PI / 2; streak.rotation.z = Math.PI / 2;
    streak.position.set(x + r * 0.55, 0.05, z); streak.renderOrder = 3;
    scene.add(streak);
  }
}

// ---- sebelas jejak kaki basah: sumur -> pintu Bu Painem ----
// Jejak digambar di kanvas (telapak + jari), basah mengkilap memantulkan
// lampu: warna gelap kebiruan + highlight tepi. Motif angka sebelas.
function footprintTex() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(52,84,104,0.97)';
  g.beginPath(); g.ellipse(64, 150, 34, 62, 0, 0, Math.PI * 2); g.fill(); // telapak
  g.beginPath(); g.ellipse(64, 226, 26, 22, 0, 0, Math.PI * 2); g.fill(); // tumit
  for (const [x, y, r] of [[34, 66, 13], [56, 52, 15], [78, 52, 13], [96, 62, 11], [108, 78, 9]]) {
    g.beginPath(); g.ellipse(x, y, r, r * 1.25, 0, 0, Math.PI * 2); g.fill();
  }
  g.strokeStyle = 'rgba(205,232,245,0.9)'; g.lineWidth = 11;
  g.beginPath(); g.ellipse(64, 150, 34, 62, 0, Math.PI * 1.05, Math.PI * 1.75); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const fpTex = footprintTex();
const footprints = new THREE.Group(); scene.add(footprints);
const FP_PATH = [];
{
  // kurva dari bibir sumur timur (-24.6,-1.2) ke depan pintu Painem (-19.2,0.75)
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-24.55, 0, -1.15), new THREE.Vector3(-23.4, 0, -0.55),
    new THREE.Vector3(-22.2, 0, -0.15), new THREE.Vector3(-21.0, 0, 0.25),
    new THREE.Vector3(-19.95, 0, 0.55), new THREE.Vector3(-19.2, 0, 0.78)]);
  for (let i = 0; i < 11; i++) {
    const u = i / 10, p = curve.getPoint(u), tan = curve.getTangent(u);
    const side = i % 2 ? 1 : -1;
    const px = p.x + (-tan.z) * side * 0.14, pz = p.z + tan.x * side * 0.14;
    FP_PATH.push([px, pz]);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.68),
      new THREE.MeshBasicMaterial({ map: fpTex, transparent: true, opacity: 0.95,
        depthWrite: false, fog: false, toneMapped: false, color: 0xffffff }));
    m.geometry = m.geometry.clone(); m.geometry.rotateX(-Math.PI / 2);
    m.rotation.y = Math.atan2(tan.x, tan.z) + Math.PI / 2;
    if (side < 0) m.scale.x = -1;
    m.position.set(px, 0.035 + i * 0.0006, pz); m.renderOrder = 4;
    footprints.add(m);
  }
}
// bunga kamboja jatuh di ujung jejak (bau kamboja kal 12)
const kamboja = new THREE.Group(); scene.add(kamboja);
for (let i = 0; i < 7; i++) {
  const f = new THREE.Group();
  for (let p = 0; p < 5; p++) {
    const petal = new THREE.Mesh(new THREE.CircleGeometry(0.045, 8),
      new THREE.MeshBasicMaterial({ color: 0xf2ead8, side: THREE.DoubleSide, fog: false, toneMapped: false }));
    const a = p / 5 * Math.PI * 2;
    petal.position.set(Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05);
    petal.rotation.x = -Math.PI / 2; f.add(petal);
  }
  const core = new THREE.Mesh(new THREE.CircleGeometry(0.028, 8),
    new THREE.MeshBasicMaterial({ color: 0xf2c94e, side: THREE.DoubleSide, fog: false, toneMapped: false }));
  core.rotation.x = -Math.PI / 2; core.position.y = 0.004; f.add(core);
  f.position.set(-19.5 + Math.sin(i * 2.7) * 0.55, 0.045, 0.35 + Math.cos(i * 1.9) * 0.4);
  kamboja.add(f);
}

// ember seng berisi air (dibawa Painem / diletakkan di pintu tetangga)
const bucket = new THREE.Group(); scene.add(bucket);
{
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.145, 0.32, 18, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x9aa4a8, roughness: 0.45, metalness: 0.55, side: THREE.DoubleSide }));
  body.position.y = 0.16; body.castShadow = true; bucket.add(body);
  const water = new THREE.Mesh(new THREE.CircleGeometry(0.175, 18),
    new THREE.MeshStandardMaterial({ color: 0x2e4a5c, roughness: 0.15, metalness: 0.3,
      emissive: 0x8fb4cc, emissiveIntensity: 0.25 }));
  water.rotation.x = -Math.PI / 2; water.position.y = 0.29; bucket.add(water);
  const base = new THREE.Mesh(new THREE.CircleGeometry(0.145, 18), mat(0x7e888e, 0.5));
  base.rotation.x = -Math.PI / 2; base.position.y = 0.005; bucket.add(base);
  const handlePts = [];
  for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI;
    handlePts.push(new THREE.Vector3(Math.cos(a) * 0.19, 0.3 + Math.sin(a) * 0.17, 0)); }
  const handle = new THREE.Mesh(new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(handlePts), 20, 0.011, 6), mat(0xb8bcc2, 0.35));
  bucket.add(handle);
}

// ---- kartu karakter v3 ----
const poolTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(0.5, 'rgba(255,255,255,.38)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();
function charCanvas(o) {
  const c = document.createElement('canvas');
  c.width = CHAR4_CANVAS.width * 0.8; c.height = CHAR4_CANVAS.height * 0.8;
  const g = c.getContext('2d'); g.setTransform(0.8, 0, 0, 0.8, 0, 0);
  if (o.view === 'back') drawGalihBack(g, o);
  else drawChar4(g, { who: o.who || 'galih', expr: o.expr || 'smile', blink: o.blink || 0,
    gazeX: o.gazeX || 0, gazeY: o.gazeY || 0, turn: o.turn || 0, headTilt: o.headTilt || 0,
    walk: o.walk || null, bob: o.bob || 0, armL: o.armL, armR: o.armR,
    elbowL: o.elbowL, elbowR: o.elbowR, tear: o.tear,
    mouth: o.mouthOpen !== undefined ? o.mouthOpen : null, mouthShape: o.mouthShape || 'a' });
    if (o.tearFall > 0) { // tetes air mata JATUH dari mata kanan (adaptasi: kata "berkaca-kaca")
      const k = Math.min(1, o.tearFall);
      const ex = 200 + 300 + 78, ey = 160 + 238 + 42 + 40 + k * k * 150;
      g.strokeStyle = `rgba(121,196,236,${0.85 * (1 - k * 0.4)})`; g.lineWidth = 9; g.lineCap = 'round';
      g.beginPath(); g.moveTo(ex, ey - 46); g.lineTo(ex + 3, ey - 8); g.stroke();
      g.fillStyle = 'rgba(150,215,245,0.95)';
      g.beginPath(); g.ellipse(ex + 4, ey + 8, 11, 17, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.9)';
      g.beginPath(); g.ellipse(ex, ey + 2, 3.5, 6, 0, 0, Math.PI * 2); g.fill();
    }
    if (o.tear > 0 && o.expr === 'smile') { // tersenyum sambil menangis
      g.strokeStyle = 'rgba(121,196,236,0.9)'; g.lineWidth = 11; g.lineCap = 'round';
      for (const sx of [-1, 1]) {
        const ex = 200 + 300 + sx * 78, ey = 160 + 238 + 42 + 34;
        g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex + sx * 6, ey + 52); g.stroke();
        g.fillStyle = 'rgba(121,196,236,0.95)';
        g.beginPath(); g.ellipse(ex + sx * 7, ey + 66, 9, 14, 0, 0, Math.PI * 2); g.fill();
      }
    }
  return c;
}
function makeChar(who, h) {
  const tex = new THREE.CanvasTexture(charCanvas({ who }));
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(
    h * CHAR4_CANVAS.width / CHAR4_CANVAS.designHeight,
    h * CHAR4_CANVAS.height / CHAR4_CANVAS.designHeight),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.45,
      color: 0xe8d8c8, depthWrite: true, fog: false, toneMapped: false, side: THREE.DoubleSide }));
  m.geometry.translate(0, h * ((CHAR4_CANVAS.height / 2 - CHAR4_CANVAS.padBottom)
    / CHAR4_CANVAS.designHeight), 0);
  m.castShadow = true;
  const grp = new THREE.Group(); grp.add(m); grp.userData.card = m;
  grp.userData.setPose = o => {
    const t = new THREE.CanvasTexture(charCanvas({ who, ...o }));
    t.colorSpace = THREE.SRGBColorSpace;
    m.material.map.dispose(); m.material.map = t;
  };
  const soft = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.66),
    new THREE.MeshBasicMaterial({ map: poolTex, color: 0x03070c, transparent: true,
      opacity: 0.55, depthWrite: false, fog: false }));
  soft.rotation.x = -Math.PI / 2; soft.position.y = 0.018; soft.renderOrder = 2;
  grp.add(soft); scene.add(grp); return grp;
}
const galih = makeChar('galih', 1.75);
const painem = makeChar('painem', 1.58);
const ibu = makeChar('lastri', 1.55); // ibu Bu Painem (kenangan)

// daun foreground blur di tepi frame (kedalaman)
const fgLeaf = (() => {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920;
  const g = c.getContext('2d');
  let seed = 777; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const cluster = (cx, cy, spread, n, baseA) => {
    for (let i = 0; i < n; i++) {
      const x = cx + (rnd() - 0.5) * spread, y = cy + (rnd() - 0.5) * spread * 1.4;
      const a = baseA + (rnd() - 0.5) * 1.2, l = 90 + rnd() * 150, w = 26 + rnd() * 34;
      g.save(); g.translate(x, y); g.rotate(a);
      g.fillStyle = `rgba(${10 + rnd() * 14},${26 + rnd() * 22},${20 + rnd() * 14},${0.8 + rnd() * 0.2})`;
      g.beginPath(); g.ellipse(l / 2, 0, l / 2, w / 2, 0, 0, Math.PI * 2); g.fill(); g.restore();
    }
  };
  cluster(-110, 30, 260, 20, 0.7); cluster(1190, 120, 240, 14, 2.5);
  cluster(-140, 1840, 300, 16, -0.5); cluster(1210, 1900, 280, 12, 3.6);
  const blurred = document.createElement('canvas');
  blurred.width = 1080; blurred.height = 1920;
  const bg = blurred.getContext('2d');
  bg.filter = 'blur(18px)'; bg.drawImage(c, 0, 0); bg.filter = 'none';
  const tex = new THREE.CanvasTexture(blurred); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.51, 0.905),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.8,
      depthTest: false, depthWrite: false, fog: false, toneMapped: false }));
  m.position.set(0, 0, -1.16); m.renderOrder = 40; camera.add(m); return m;
})();

// subtitle kalimat utuh 2 baris seimbang
const subCanvas = document.createElement('canvas');
subCanvas.width = 1080; subCanvas.height = 1920;
const subTex = new THREE.CanvasTexture(subCanvas); subTex.colorSpace = THREE.SRGBColorSpace;
const subPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.51, 0.905),
  new THREE.MeshBasicMaterial({ map: subTex, transparent: true, depthTest: false,
    depthWrite: false, fog: false, toneMapped: false }));
subPlane.position.set(0, 0, -1.18); subPlane.renderOrder = 50; camera.add(subPlane);
// Subtitle kalimat utuh 2 baris (aturan bos) + kata penting AKTIF
// di-highlight kuning dan sedikit membesar tepat saat diucapkan
// (adaptasi Lorong Sebelas, tanpa caption 1-3 kata raksasa).
function drawSubtitle(lines, activeWord = null) {
  const g = subCanvas.getContext('2d');
  g.clearRect(0, 0, 1080, 1920);
  if (!lines.length) { subTex.needsUpdate = true; return; }
  let fs = 46; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  const setFont = (scale = 1) => { g.font = `600 ${Math.round(fs * scale)}px system-ui, sans-serif`; };
  setFont();
  while (fs > 30 && Math.max(...lines.map(l => g.measureText(l).width)) > 860) { fs -= 2; setFont(); }
  const norm = w => w.toLowerCase().replace(/[^a-z-]/g, '');
  const y0 = 1920 - 168 - (lines.length - 1) * 58;
  lines.forEach((ln, i) => {
    const tokens = ln.split(' ');
    setFont();
    const widths = tokens.map(tk => g.measureText(tk).width);
    const spaceW = fs * 0.44; // measureText(' ') = 0 di font ini
    const total = widths.reduce((a, b) => a + b, 0) + spaceW * (tokens.length - 1);
    const y = y0 + i * 58;
    g.fillStyle = 'rgba(8,12,16,0.72)';
    g.beginPath(); g.roundRect(540 - total / 2 - 30, y - 47, total + 60, 64, 15); g.fill();
    let x = 540 - total / 2;
    tokens.forEach((tk, j) => {
      const active = activeWord && norm(tk) === activeWord;
      if (active) {
        setFont(1.10); g.fillStyle = '#ffd94e';
        const w2 = g.measureText(tk).width;
        g.fillText(tk, x - (w2 - widths[j]) / 2, y + 2);
        setFont();
      } else {
        g.fillStyle = '#fff6e6'; g.fillText(tk, x, y);
      }
      x += widths[j] + spaceW;
    });
  });
  subTex.needsUpdate = true;
}

// grade filmic: bloom + ACES + split-tone teal malam + vignette
const rtScene = new THREE.WebGLRenderTarget(1080, 1920, { type: THREE.HalfFloatType, samples: 2 });
const rtA = new THREE.WebGLRenderTarget(270, 480, { type: THREE.HalfFloatType });
const rtB = new THREE.WebGLRenderTarget(270, 480, { type: THREE.HalfFloatType });
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quadScene = new THREE.Scene();
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null);
quad.frustumCulled = false; quadScene.add(quad);
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const brightMat = new THREE.ShaderMaterial({ vertexShader: VERT, depthTest: false, depthWrite: false,
  uniforms: { tSrc: { value: null } },
  fragmentShader: `varying vec2 vUv; uniform sampler2D tSrc;
    void main(){ vec3 c = texture2D(tSrc, vUv).rgb;
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      gl_FragColor = vec4(c * smoothstep(0.72, 1.25, l), 1.0); }` });
const blurMat = new THREE.ShaderMaterial({ vertexShader: VERT, depthTest: false, depthWrite: false,
  uniforms: { tSrc: { value: null }, uDir: { value: new THREE.Vector2(1, 0) },
    uTexel: { value: new THREE.Vector2(1 / 270, 1 / 480) }, uRadius: { value: 1 } },
  fragmentShader: `varying vec2 vUv; uniform sampler2D tSrc;
    uniform vec2 uDir; uniform vec2 uTexel; uniform float uRadius;
    void main(){ vec2 step = uDir * uTexel * uRadius;
      vec3 c = texture2D(tSrc, vUv).rgb * 0.227;
      c += (texture2D(tSrc, vUv + step).rgb + texture2D(tSrc, vUv - step).rgb) * 0.194;
      c += (texture2D(tSrc, vUv + step * 2.0).rgb + texture2D(tSrc, vUv - step * 2.0).rgb) * 0.121;
      c += (texture2D(tSrc, vUv + step * 3.0).rgb + texture2D(tSrc, vUv - step * 3.0).rgb) * 0.054;
      c += (texture2D(tSrc, vUv + step * 4.0).rgb + texture2D(tSrc, vUv - step * 4.0).rgb) * 0.016;
      gl_FragColor = vec4(c, 1.0); }` });
const compMat = new THREE.ShaderMaterial({ vertexShader: VERT, depthTest: false, depthWrite: false,
  uniforms: { tScene: { value: null }, tBloom: { value: null },
    uExposure: { value: 0.98 }, uWarm: { value: 0 } },
  fragmentShader: `varying vec2 vUv;
    uniform sampler2D tScene; uniform sampler2D tBloom;
    uniform float uExposure; uniform float uWarm;
    vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
    void main(){
      vec3 c = texture2D(tScene, vUv).rgb;
      c += texture2D(tBloom, vUv).rgb * 0.34;
      c = aces(c * uExposure); c = pow(c, vec3(0.4545));
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(c, c * c * (3.0 - 2.0 * c), 0.18);
      // bayangan teal gelap konsisten; kenangan digeser hangat
      c += mix(vec3(-0.004, 0.010, 0.030), vec3(0.030, 0.012, -0.012), uWarm) * pow(1.0 - l, 2.0);
      c *= mix(vec3(1.0), vec3(1.05, 0.99, 0.93), smoothstep(0.45, 0.95, l));
      float d = distance(vUv, vec2(0.5, 0.46));
      c *= 1.0 - 0.44 * smoothstep(0.40, 0.95, d);
      gl_FragColor = vec4(c, 1.0); }` });
const pass = (m, target) => { quad.material = m; renderer.setRenderTarget(target);
  renderer.render(quadScene, quadCam); };
function gradePass() {
  renderer.setRenderTarget(rtScene); renderer.render(scene, camera);
  brightMat.uniforms.tSrc.value = rtScene.texture; pass(brightMat, rtA);
  let src = rtA, dst = rtB;
  for (const radius of [1.0, 2.3]) {
    blurMat.uniforms.uRadius.value = radius;
    blurMat.uniforms.tSrc.value = src.texture; blurMat.uniforms.uDir.value.set(1, 0);
    pass(blurMat, dst); [src, dst] = [dst, src];
    blurMat.uniforms.tSrc.value = src.texture; blurMat.uniforms.uDir.value.set(0, 1);
    pass(blurMat, dst); [src, dst] = [dst, src];
  }
  compMat.uniforms.tScene.value = rtScene.texture;
  compMat.uniforms.tBloom.value = src.texture;
  pass(compMat, null);
}

// preset: malam teal konsisten; kenangan lebih hangat (flashback)
const PRESETS = {
  malam: { bg: 0x0a1620, fog: 0x0d1c26, fogD: 0.014, top: 0x06121e, hor: 0x16303c,
    hemi: 0.42, sun: 0.5, expo: 0.98, warm: 0, tint: 0xe8d8c8 },
  kenangan: { bg: 0x1c1a24, fog: 0x2a2430, fogD: 0.011, top: 0x141428, hor: 0x4a3644,
    hemi: 0.55, sun: 0.62, expo: 1.0, warm: 1, tint: 0xf2ddc4 },
};
function applyPreset(name) {
  const p = PRESETS[name];
  scene.background.set(p.bg); scene.fog.color.set(p.fog); scene.fog.density = p.fogD;
  skyMat.uniforms.top.value.set(p.top); skyMat.uniforms.hor.value.set(p.hor);
  hemi.intensity = p.hemi; sun.intensity = p.sun;
  compMat.uniforms.uExposure.value = p.expo;
  compMat.uniforms.uWarm.value = p.warm;
  [galih, painem, ibu].forEach(ch => ch.userData.card.material.color.set(p.tint));
}

// storyboard 16 shot (timing estimasi still; final dari VO asli)
const SHOTS = [
  { n: 1, kal: '1-2', waktu: 'malam',
    isi: 'Pembuka berani: gang barat KOSONG TOTAL gelap memanjang, TIDAK ada Galih di gang (ia masih di dalam rumah, mendengar langkah). Sumur tua dan lampu teras Painem jauh di ujung. Kekosongan ditahan.',
    sub: ['Tengah malam, di gang barat,', 'terdengar langkah kaki basah.'],
    cam: [-6.4, 2.7, -1.5], look: [-24.5, 1.0, -1.2],
    chars: {},
    show: { fp: 0 } },
  { n: 2, kal: '2', waktu: 'malam',
    isi: 'Insert rendah: sebelas jejak kaki basah mengkilap dari sumur menuju pintu Bu Painem, dihitung satu-satu. Motif angka. Belum ada tokoh di gang.',
    sub: ['Satu, dua, tiga, sampai sebelas langkah,', 'lalu berhenti.'],
    cam: [-18.9, 1.95, -3.5], look: [-22.9, 0.0, -0.1],
    chars: {}, show: { fp: 1 } },
  { n: 3, kal: '3', waktu: 'malam',
    isi: 'Galih BARU keluar rumah dan masuk dari mulut gang timur (ambang pagar gang), berhenti cemas menatap gang kosong tanah kering memanjang ke sumur. Medium.',
    sub: ['Aku keluar, gangnya kosong,', 'tanahnya kering.'],
    cam: [-6.6, 2.1, 0.9], look: [-13.2, 1.05, -1.65],
    chars: { galih: { pos: [-11.6, 0, -1.6], pose: { expr: 'worried', gazeX: -0.8, turn: -0.45, headTilt: 0.08, walk: { phase: 0.22, amp: 0.55 } } } },
    show: { fp: 0 } },
  { n: 4, kal: '4-5', waktu: 'malam',
    isi: 'Over-shoulder Galih: sebelas jejak basah di depan sumur tua, jejak terakhir menghadap pintu rumah Bu Painem berlampu hangat.',
    sub: ['Tapi di depan sumur tua, ada sebelas', 'jejak kaki basah.'],
    cam: [-19.7, 2.45, -4.9], look: [-22.4, 0.6, 0.7],
    chars: { galih: { pos: [-20.85, 0, -3.25], pose: { view: 'back', shoulder: 0.7, armRaise: 0.4, headTurn: 0.3 } } },
    show: { fp: 1 } },
  { n: 5, kal: '6-7', waktu: 'malam',
    isi: 'Malam berikutnya: Bu Painem sudah berdiri di pintunya, kecil dalam gelap, Galih jauh di gang. Ruang kosong besar di antara mereka.',
    sub: ['Besok malamnya, langkah itu', 'datang lagi.'],
    cam: [-12.9, 2.6, -3.1], look: [-20.4, 1.15, 0.2],
    chars: { painem: { pos: [-19.2, 0, 0.95], pose: { expr: 'sad', tear: 0.25, gazeX: 0.5, gazeY: 0.25 } },
             galih: { pos: [-16.4, 0, -1.85], pose: { view: 'back', shoulder: 0.4, headTurn: -0.2 } } },
    show: { fp: 0.5 } },
  { n: 6, kal: '8', waktu: 'malam',
    isi: 'CLOSE-UP dialog: wajah Bu Painem memenuhi frame, berbisik, mata berkaca-kaca, lampu teras hangat dari samping.',
    sub: ['Bu Painem berbisik, "Jangan dihitung', 'keras-keras, Kang."'],
    cam: [-18.15, 1.62, -0.55], look: [-19.2, 1.32, 0.95],
    chars: { painem: { pos: [-19.2, 0, 0.95], pose: { expr: 'worried', tear: 0.55, gazeX: 0.65, mouthOpen: 0.42, mouthShape: 'i', headTilt: 0.1 } } },
    show: { fp: 0 } },
  { n: 7, kal: '9', waktu: 'malam',
    isi: 'CLOSE-UP Galih bertanya, wajah memenuhi frame, alis cemas menatap Bu Painem di luar frame.',
    sub: ['Aku bertanya, "Ibu tahu', 'siapa itu?"'],
    cam: [-16.9, 1.78, -0.15], look: [-18.0, 1.45, -1.55],
    chars: { galih: { pos: [-18.0, 0, -1.55], pose: { expr: 'worried', gazeX: -0.7, turn: -0.35, mouthOpen: 0.5, mouthShape: 'a' } } },
    show: { fp: 0 } },
  { n: 8, kal: '10', waktu: 'malam',
    isi: 'CLOSE-UP ekstrem Bu Painem diam, mata berkaca-kaca air mata jatuh, mulut tertutup rapat. Akting wajah.',
    sub: ['Bu Painem diam, matanya', 'berkaca-kaca.'],
    cam: [-18.35, 1.58, -0.15], look: [-19.2, 1.34, 0.95],
    chars: { painem: { pos: [-19.2, 0, 0.95], pose: { expr: 'sad', tear: 1, gazeY: 0.45, mouthOpen: 0, headTilt: 0.13 } } },
    show: { fp: 0 } },
  { n: 9, kal: '11-12', waktu: 'malam',
    isi: 'Dua tokoh kecil berdampingan, kekosongan gelap besar di depan mereka, jejak terakhir berhenti di kaki mereka, bunga kamboja jatuh.',
    sub: ['Langkah kesebelas berhenti', 'tepat di depan kami.'],
    cam: [-14.7, 2.55, -2.9], look: [-19.8, 0.95, 0.1],
    chars: { painem: { pos: [-19.35, 0, 0.75], pose: { expr: 'sad', tear: 0.7, gazeY: 0.5 } },
             galih: { pos: [-18.35, 0, -0.55], pose: { expr: 'surprised', gazeY: 0.55, gazeX: -0.5, turn: -0.3 } } },
    show: { fp: 1, kamboja: true } },
  { n: 10, kal: '13-14', waktu: 'kenangan',
    isi: 'KENANGAN hangat: Painem muda mengantar ember air dari sumur tua tengah malam, dialog pelan. Dissolve masuk.',
    sub: ['"Dulu, sebelas langkah dari sumur', 'ke rumah Ibu saya."'],
    cam: [-21.8, 2.0, -4.3], look: [-24.6, 1.05, -0.9],
    chars: { painem: { pos: [-23.9, 0, -0.85], pose: { expr: 'sad', tear: 0.35, gazeX: 0.55, gazeY: 0.3, mouthOpen: 0.4, mouthShape: 'e', walk: { phase: 0.3, amp: 0.65 }, armR: [55, 120] } } },
    show: { fp: 0.8, bucket: [-23.35, 0.42, -0.55] } },
  { n: 11, kal: '15-16', waktu: 'kenangan',
    isi: 'KENANGAN: ibu Bu Painem menunggu di pintu menghitung langkah, Painem muda mendekat membawa ember. Dialog.',
    sub: ['"Kalau langkahnya sebelas, berarti saya', 'pulang dengan selamat."'],
    cam: [-16.2, 2.2, -2.9], look: [-19.9, 1.1, 0.75],
    chars: { ibu: { pos: [-19.2, 0, 1.05], pose: { expr: 'worried', gazeX: 0.6, gazeY: 0.2, headTilt: 0.1 } },
             painem: { pos: [-21.15, 0, 0.15], pose: { expr: 'smile', gazeX: -0.5, mouthOpen: 0.38, mouthShape: 'a', walk: { phase: 0.62, amp: 0.7 }, armR: [55, 120] } } },
    show: { fp: 1, bucket: [-20.6, 0.42, 0.45] } },
  { n: 12, kal: '17-18', waktu: 'malam',
    isi: 'Kini: Bu Painem tua tetap mengantar ember air tengah malam melewati sumur, langkah pelan, dissolve kembali ke malam teal.',
    sub: ['Tapi Bu Painem masih mengantar air', 'setiap tengah malam.'],
    cam: [-21.3, 2.05, -4.55], look: [-23.9, 1.0, -0.8],
    chars: { painem: { pos: [-23.2, 0, -0.8], pose: { expr: 'sad', tear: 0.3, gazeY: 0.4, walk: { phase: 0.15, amp: 0.6 }, armR: [55, 120], headTilt: 0.1 } } },
    show: { fp: 0.8, bucket: [-22.65, 0.42, -0.5] } },
  { n: 13, kal: '19-20', waktu: 'malam',
    isi: 'Bu Painem meletakkan ember di pintu rumah tetangga selatan yang jendelanya menyala hangat, tetangga sakit tinggal sendiri.',
    sub: ['Untuk tetangga sebelah yang sekarang sakit', 'dan tinggal sendiri.'],
    cam: [-15.9, 2.3, -0.6], look: [-20.3, 1.05, -4.6],
    chars: { painem: { pos: [-19.85, 0, -4.05], pose: { expr: 'smile', gazeX: -0.45, gazeY: 0.35, headTilt: 0.12, armR: [48, 95] } } },
    show: { fp: 0.4, bucket: [-20.35, 0.02, -4.35] } },
  { n: 14, kal: '21-22', waktu: 'malam',
    isi: 'Malam ini: Galih dan Bu Painem berdampingan menghitung dalam hati, gang kosong gelap di depan, jejak muncul satu-satu.',
    sub: ['Satu, dua, tiga, aku dan Bu Painem', 'menghitung dalam hati.'],
    cam: [-14.1, 2.75, 3.5], look: [-21.0, 0.95, -0.7],
    chars: { painem: { pos: [-19.3, 0, 0.8], pose: { expr: 'sad', tear: 0.5, gazeX: -0.65, gazeY: 0.35 } },
             galih: { pos: [-18.15, 0, -0.35], pose: { expr: 'worried', gazeX: -0.8, gazeY: 0.4, turn: -0.35 } } },
    show: { fp: 1 } },
  { n: 15, kal: '23', waktu: 'malam',
    isi: 'CLOSE-UP Bu Painem tersenyum sambil menangis di langkah kesebelas, wajah memenuhi frame, lampu hangat.',
    sub: ['Di langkah kesebelas, Bu Painem', 'tersenyum sambil menangis.'],
    cam: [-18.2, 1.6, -0.45], look: [-19.2, 1.33, 0.95],
    chars: { painem: { pos: [-19.2, 0, 0.95], pose: { expr: 'smile', tear: 1, gazeX: 0.35, gazeY: 0.18, headTilt: 0.09 } } },
    show: { fp: 0 } },
  { n: 16, kal: '24-25', waktu: 'malam',
    isi: 'Penutup menyisakan rasa: gang kosong gelap lebar, Bu Painem kecil di pintunya menjawab ke kekosongan, Galih tampak belakang jauh. Ditahan, tidak tertutup rapi.',
    sub: ['"Iya, Mak, saya pulang."', ''],
    cam: [-10.6, 2.9, -2.4], look: [-21.5, 1.0, -0.3],
    chars: { painem: { pos: [-19.2, 0, 0.95], pose: { expr: 'smile', tear: 0.8, gazeX: 0.7, mouthOpen: 0.45, mouthShape: 'a' } },
             galih: { pos: [-15.8, 0, -1.95], pose: { view: 'back', shoulder: 0.15, headTurn: -0.15 } } },
    show: { fp: 1, kamboja: true } },
];

const CHARS = { galih, painem, ibu };
function applyShot(shot) {
  applyPreset(shot.waktu);
  camera.position.set(...shot.cam);
  camera.lookAt(...shot.look);
  sun.position.set(shot.look[0] - 18, 26, shot.look[2] - 10);
  sun.target.position.set(shot.look[0], 0, shot.look[2]);
  for (const [name, ch] of Object.entries(CHARS)) {
    const spec = shot.chars[name];
    ch.visible = !!spec;
    if (spec) {
      ch.position.set(...spec.pos);
      ch.userData.setPose(spec.pose || {});
      ch.userData.card.rotation.y = Math.atan2(
        camera.position.x - ch.position.x, camera.position.z - ch.position.z);
    }
  }
  footprints.visible = !!shot.show.fp;
  footprints.children.forEach(m => { m.material.opacity = 0.95 * (shot.show.fp || 0); });
  kamboja.visible = !!shot.show.kamboja;
  bucket.visible = !!shot.show.bucket;
  if (shot.show.bucket) bucket.position.set(...shot.show.bucket);
  drawSubtitle(shot.sub.filter(Boolean));
  sumur.update(1.3);
}
window.SHOTS = SHOTS.map(s => ({ n: s.n, kal: s.kal, isi: s.isi, sub: s.sub }));
window.renderShot = n => {
  const t0 = performance.now();
  applyShot(SHOTS[n - 1]);
  gradePass();
  return { ms: performance.now() - t0, shot: n };
};
applyShot(SHOTS[0]); gradePass();
window.ready = true;

// ---- ANIMASI PROOF ADAPTASI (kal 6-12, offset -21,35 dtk) ----
// Timing kata DIUKUR dari VO asli (segmentasi envelope frasa pada file
// narasi/dialog bos; kata di dalam frasa dari batas suku kata envelope).
// t proof = t asli - 21,35. Audio dipotong dari MP4 ep4 segmen sama.
const SUBS = {
  6:['Besok malamnya, langkah itu','datang lagi.'],
  7:['Kali ini Bu Painem sudah berdiri','di pintunya.'],
  8:['Bu Painem berbisik, "Jangan dihitung','keras-keras, Kang."'],
  9:['Aku bertanya, "Ibu tahu','siapa itu?"'],
  10:['Bu Painem diam, matanya','berkaca-kaca.'],
  11:['Langkah kesebelas berhenti','tepat di depan kami.'],
  12:['Tidak ada orang, hanya bau air sumur','dan bunga kamboja.']};
// [mulai, selesai, kal] — jeda antar kal = keheningan ditahan (subtitle kosong)
const KAL_T = [[0,2.55,6],[2.72,5.34,7],[5.74,7.94,8],[8.34,10.35,9],
  [10.75,13.30,10],[13.56,16.40,11],[16.61,22.0,12]];
// kata aktif untuk highlight: [mulai, selesai, kata ternormalisasi]
const WORDS = [
  [0.05,0.30,'besok'],[0.35,0.55,'malamnya'],[0.59,1.08,'langkah'],[1.18,1.34,'itu'],
  [1.37,1.70,'datang'],[1.87,2.26,'lagi'],
  [2.72,2.91,'kali'],[2.98,3.20,'ini'],[3.25,3.38,'bu'],[3.38,3.56,'painem'],
  [4.30,4.55,'sudah'],[4.55,4.90,'berdiri'],[4.95,5.05,'di'],[5.05,5.32,'pintunya'],
  [5.79,6.05,'jangan'],[6.25,6.57,'dihitung'],[6.69,7.30,'keras-keras'],[7.39,7.55,'kang'],
  [8.36,8.60,'aku'],[8.60,9.20,'bertanya'],[9.42,9.60,'ibu'],[9.60,9.76,'tahu'],
  [9.87,10.10,'siapa'],[10.10,10.30,'itu'],
  [10.76,10.87,'bu'],[10.87,11.04,'painem'],[11.08,11.42,'diam'],
  [12.11,12.50,'matanya'],[12.55,13.14,'berkaca-kaca'],
  [13.56,13.90,'langkah'],[13.90,14.47,'kesebelas'],[15.11,15.57,'berhenti'],
  [15.57,15.75,'tepat'],[15.80,15.88,'di'],[15.90,16.05,'depan'],[16.05,16.19,'kami'],
  [16.61,16.96,'tidak'],[17.01,17.30,'ada'],[17.30,17.56,'orang'],
  [17.59,17.85,'hanya'],[17.85,18.05,'bau'],[18.05,18.30,'air'],[18.60,19.24,'sumur'],
  [20.34,20.50,'dan'],[20.50,20.64,'bunga'],[20.67,21.06,'kamboja']];
window.TOTAL_FRAMES = 660; // 22,00 dtk @30fps
const smoother = x => { x = Math.min(1, Math.max(0, x)); return x*x*x*(x*(x*6-15)+10); };
const seg = (t, a, b) => smoother((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;
const inWin = (t, wins) => wins.some(([a, b]) => t >= a && t < b);
// cache pose agar redraw kanvas tidak tiap frame
for (const ch of Object.values(CHARS)) {
  const orig = ch.userData.setPose; let lastKey = '';
  ch.userData.setPose = o => {
    const key = JSON.stringify(o, (k, v) => typeof v === 'number' ? Math.round(v*24)/24 : v);
    if (key !== lastKey) { lastKey = key; orig(o); }
  };
}
// jejak diperbesar agar telapak terbaca & sebelasnya terhitung
footprints.children.forEach(m => m.scale.set(m.scale.x*2.15, 2.15, 1));
const fpBaseScale = footprints.children.map(m => [m.scale.x, m.scale.y]);
// bunga kamboja pertama dipakai untuk jatuh saat kata "kamboja"
const kambojaFall = kamboja.children[0];
const kambojaBase = kambojaFall.position.clone();

// SUB-SHOT per frasa. Kamera TERKUNCI di tiap sub-shot (tanpa drift/
// handheld ep4); push sangat pelan HANYA saat kata penting (pushWin).
// [mulai, cam, look, pushWin|null]
const SUBSHOTS = [
  [0.00, SHOTS[4].cam, SHOTS[4].look, null],                 // A wide gang, jejak datang
  [4.30, [-17.7, 1.92, 1.8], [-19.15, 1.15, 0.55], null],  // B medium pintu: "sudah berdiri"
  [5.34, [-17.45, 1.66, -0.55], [-19.05, 1.22, 0.5], null],                 // C close Painem, hold hening -> dialog
  [6.69, [-18.35, 1.58, -0.28], [-19.05, 1.32, 0.5], [6.69, 7.30]], // D potong LEBIH DEKAT "keras-keras"
  [8.34, [-16.05, 1.88, 0.42], [-18.05, 1.32, -1.55], null],                 // E close Galih bertanya
  [10.35, [-18.3, 1.56, -0.22], [-19.05, 1.32, 0.5], [12.11, 13.14]], // F ekstrem Painem diam berkaca-kaca
  [13.56, [-18.0, 2.05, -2.95], [-20.7, 0.0, 0.35], null],  // G insert jejak "Langkah kesebelas"
  [14.75, SHOTS[8].cam, SHOTS[8].look, null],                // H dua tokoh, gaze turun, "berhenti... kami"
  [20.34, [-18.05, 1.65, -2.35], [-19.75, 0.18, 0.55], [20.67, 21.30]], // I insert kamboja jatuh
];
const CUTS = SUBSHOTS.slice(1).map(s => s[0]);
let lastSubKey = '';
window.renderFrame = frame => {
  const t0 = performance.now();
  const t = Math.min(frame / 30, 21.99);
  let si = 0;
  while (si < SUBSHOTS.length - 1 && t >= SUBSHOTS[si + 1][0]) si++;
  const [shotStart, camPos, look, pushWin] = SUBSHOTS[si];
  applyPreset('malam'); // palet malam konsisten ep4
  // KAMERA TERKUNCI: posisi tetap; push 1,8% sangat pelan hanya di kata penting
  const push = pushWin ? 0.018 * seg(t, pushWin[0], pushWin[1]) : 0;
  camera.position.set(
    lerp(camPos[0], look[0], push), lerp(camPos[1], look[1], push),
    lerp(camPos[2], look[2], push));
  camera.lookAt(...look);
  sun.position.set(look[0] - 18, 26, look[2] - 10);
  sun.target.position.set(look[0], 0, look[2]);
  const blink = (t % 3.7) < 0.13 ? 1 : 0;
  // lip-sync HANYA dialog (jendela kata dialog); narasi mulut tertutup
  const painemSpeak = inWin(t, [[5.79,6.05],[6.25,6.57],[6.69,7.30],[7.39,7.55]]);
  const galihSpeak = inWin(t, [[9.42,10.30]]);
  const mouthP = painemSpeak ? 0.20 + 0.36 * Math.abs(Math.sin(t * 8.5)) : 0;
  const mouthG = galihSpeak ? 0.22 + 0.34 * Math.abs(Math.sin(t * 9.5)) : 0;

  // ---- Bu Painem: tiap kata penting = aksi tepat saat diucapkan ----
  const tegak = seg(t, 4.55, 5.05);            // "berdiri di pintunya": tegak + gaze ke Galih
  const handUp = seg(t, 6.25, 6.57) * (1 - seg(t, 7.39, 7.75)); // "dihitung": tangan terangkat
  const shakeK = t >= 6.69 && t < 7.45 ? Math.exp(-(t - 6.69) * 2.2) : 0; // "keras-keras": menggeleng
  const tearK = lerp(0.3, 1, seg(t, 12.11, 12.75)); // "matanya berkaca-kaca": tear naik
  const gazeDown = seg(t, 13.95, 14.40);       // "kesebelas": gaze turun ke jejak ke-11
  const painemPose = {
    expr: si >= 5 ? 'sad' : 'worried',
    tear: si >= 5 ? tearK : 0.35,
    tearFall: t >= 12.55 && t < 13.35 ? (t - 12.55) / 0.8 : 0,
    gazeX: lerp(lerp(0.2, 0.65, tegak), -0.35, gazeDown),
    gazeY: lerp(lerp(0.45, 0.05, tegak), 0.62, gazeDown),
    headTilt: lerp(0.16, 0.04, tegak) + 0.11 * Math.sin((t - 6.69) * 17) * shakeK
      + 0.09 * gazeDown,
    turn: 0.28 * Math.sin((t - 6.69) * 17 - 0.7) * shakeK,
    armR: [lerp(42, 92, handUp), lerp(205, -165, handUp)],
    elbowR: lerp(18, 85, handUp),
    mouthOpen: mouthP, mouthShape: 'i', blink,
  };
  const painemPos = si === 7 ? [-19.35, 0, 0.75]
    : [lerp(-19.42, -19.05, tegak), 0, lerp(0.95, 0.5, tegak)]; // melangkah keluar dari ambang saat berdiri
  painem.visible = si !== 4 && si !== 6 && si !== 8;
  if (painem.visible) {
    painem.position.set(...painemPos);
    painem.scale.set(1, lerp(0.965, 1, tegak), 1); // badan menegak
    painem.userData.setPose(painemPose);
    painem.userData.card.material.color.setHex(t < 4.55 ? 0xcbb9a4 : 0xe8d8c8);
    painem.userData.card.rotation.y = Math.atan2(
      camera.position.x - painem.position.x, camera.position.z - painem.position.z);
  }
  // ---- Galih ----
  const pointK = seg(t, 9.60, 9.95);           // "tahu siapa": menunjuk gang/sumur
  const sweepK = seg(t, 16.61, 17.56);         // "Tidak ada orang": gaze menyapu gang kosong
  const sumurK = seg(t, 18.60, 19.10);         // "sumur": gaze ke sumur tua
  const galihPose = si === 4
    ? { expr: 'worried', turn: lerp(-0.35, -0.08, pointK),
        gazeX: lerp(-0.7, 0.85, pointK), gazeY: lerp(0, 0.18, pointK),
        headTilt: lerp(0, -0.05, pointK),
        armR: [lerp(42, 165, pointK), lerp(205, 48, pointK)], elbowR: lerp(18, 6, pointK),
        mouthOpen: mouthG, mouthShape: 'a', blink }
    : si === 7
    ? { expr: 'surprised', turn: -0.3, mouthOpen: 0, blink, headTilt: 0.10 * (1 - Math.max(sweepK, sumurK)),
        gazeX: lerp(lerp(-0.5, 0.55, sweepK), -0.85, sumurK),
        gazeY: lerp(0.62, 0.15, Math.max(sweepK, sumurK)) }
    : { view: 'back', shoulder: 0.4, headTurn: -0.2 };
  galih.visible = si === 0 || si === 4 || si === 7;
  if (galih.visible) {
    galih.position.set(...(si === 4 ? [-18.0, 0, -1.55]
      : si === 7 ? [-17.85, 0, -1.2] : [-17.1, 0, -2.55]));
    galih.userData.setPose(galihPose);
    galih.userData.card.rotation.y = Math.atan2(
      camera.position.x - galih.position.x, camera.position.z - galih.position.z);
  }
  ibu.visible = false; bucket.visible = false;
  // ---- jejak basah: muncul satu-satu ----
  let fpCount = 0, fpOpacity = 0.98;
  if (si === 0) { // sinkron SFX langkah pelan ep4 (0,25 + i*0,19), kata "langkah" 0,59
    fpCount = Math.min(11, Math.max(0, Math.floor((t - 0.25) / 0.19) + 1));
    fpOpacity = 0.98;
  } else if (si === 1) { fpCount = 11; fpOpacity = 0.55; }
  else if (si === 6) { // insert: 1-10 saat "Langkah", ke-11 tepat "kesebelas" 13,95
    fpCount = t >= 13.95 ? 11 : Math.min(10, 1 + Math.floor((t - 13.56) / 0.04));
  } else if (si === 7) { fpCount = 11; }
  else if (si === 8) { fpCount = 11; fpOpacity = 0.9; }
  footprints.visible = fpCount > 0;
  footprints.children.forEach((m, i) => {
    m.visible = i < fpCount;
    m.material.opacity = fpOpacity;
    // jejak ke-11 berdenyut sekali saat "berhenti" (15,11)
    const pulse = i === 10 && t >= 15.11 && t < 15.75
      ? 1 + 0.16 * Math.sin((t - 15.11) / 0.64 * Math.PI) : 1;
    m.scale.set(fpBaseScale[i][0] * pulse, fpBaseScale[i][1] * pulse, 1);
  });
  // ---- kamboja: terlihat di dua tokoh; satu bunga JATUH saat "kamboja" ----
  kamboja.visible = si === 7 || si === 8;
  if (si === 8 && t >= 20.67) {
    const k = Math.min(1, (t - 20.67) / 0.85);
    kambojaFall.visible = true;
    kambojaFall.position.set(kambojaBase.x + Math.sin(k * 5) * 0.08 * (1 - k),
      lerp(1.05, kambojaBase.y, k * k), kambojaBase.z);
    kambojaFall.rotation.set(k * 4.2, k * 2.6, 0);
    kambojaFall.scale.setScalar(1.35); // terbaca di insert
  } else {
    kambojaFall.visible = si === 7;
    kambojaFall.position.copy(kambojaBase);
    kambojaFall.rotation.set(0, 0, 0); kambojaFall.scale.setScalar(1);
  }
  kamboja.children.forEach((f, i) => { if (i > 0) f.scale.setScalar(si === 8 ? 1.15 : 1); });
  // ---- subtitle + highlight kata aktif ----
  const kalEntry = KAL_T.find(([a, b]) => t >= a && t < b);
  const active = WORDS.find(([a, b]) => t >= a && t < b);
  const subKey = `${kalEntry ? kalEntry[2] : 0}|${active ? active[2] : ''}`;
  if (subKey !== lastSubKey) {
    lastSubKey = subKey;
    drawSubtitle(kalEntry ? SUBS[kalEntry[2]] : [], active ? active[2] : null);
  }
  // dissolve halus antar potongan frasa: dip eksposur singkat (teknik kit)
  let dip = 0;
  for (const ct of CUTS) dip = Math.max(dip, 1 - Math.abs(t - ct) / 0.13);
  if (dip > 0) compMat.uniforms.uExposure.value *= (1 - 0.38 * Math.max(0, dip));
  sumur.update(1.3); // lampu tetap (kamera terkunci, dunia diam)
  gradePass();
  return { ms: performance.now() - t0, t, shot: si + 1 };
};
