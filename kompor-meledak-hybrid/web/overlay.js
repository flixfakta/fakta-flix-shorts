// Hybrid proof: Kang Galih (refstyle) + pisang Sculta di atas footage pasar asli.
// Overlay transparan 1080x1920, dikomposit ke footage pakai ffmpeg.
import * as THREE from './lib/three.module.js';
import { drawRefChar, charAction, cornerLabel, karaokeTimed, makePhrases } from './refstyle.js';
import { GLTFLoader } from './lib/GLTFLoader.js';

const W = 1080, H = 1920, FPS = 30;
const out = document.getElementById('c'), og = out.getContext('2d');
const glCanvas = document.createElement('canvas'); glCanvas.width = W; glCanvas.height = H;
const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
// kamera orto satuan piksel: x 0..1080, y 0..1920 (y ke atas)
const camera = new THREE.OrthographicCamera(0, W, H, 0, -1000, 1000);
camera.position.z = 100;
scene.add(new THREE.HemisphereLight('#fff2df', '#6b5a44', 1.15));
const sun = new THREE.DirectionalLight('#ffe9c4', 2.2); sun.position.set(300, 1600, 600); scene.add(sun);

// karakter: kartu refstyle 600x1000, tinggi tampil 980px, kaki di y=300
const CHAR_H = 900, CHAR_W = CHAR_H * 0.6, FEET_Y = 330;
const cc = document.createElement('canvas'); cc.width = 600; cc.height = 1000;
const tex = new THREE.CanvasTexture(cc); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
const charMesh = new THREE.Mesh(new THREE.PlaneGeometry(CHAR_W, CHAR_H),
  new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.03, color: '#f5ead9' }));
charMesh.geometry.translate(0, CHAR_H / 2, 0);
scene.add(charMesh);
// bayangan kontak elips lembut di lantai footage
const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 40),
  new THREE.MeshBasicMaterial({ color: 0x1a1208, transparent: true, opacity: 0.34, depthWrite: false }));
shadow.scale.set(215, 34, 1); shadow.position.y = FEET_Y + 6; scene.add(shadow);

const banana = new THREE.Group(); banana.visible=false; scene.add(banana);
async function loadBanana() {
  const gltf = await new GLTFLoader().loadAsync('assets/pisang-kuning.glb');
  const obj = gltf.scene;
  obj.position.y = -1.5; // origin Sculta 1,5 di bawah sisir (pelajaran pisang melayang)
  banana.add(obj);
  banana.scale.setScalar(128);
}

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => { t = clamp01(t); return t * t * (3 - 2 * t); };
const GALIH = { shirt: '#ffffff', stripes: false, pants: '#1d2a52', headband: true };
// kalimat contoh karaoke 0,4-8,6 dtk
let WORDS_REAL = [], PHRASES_REAL = [];

window.renderFrame = (f) => {
  const t = f / FPS;
  og.clearRect(0, 0, W, H);
  // 0-3,6 jalan masuk dari kiri; 3,6-4,4 berhenti; 4,4-6 angkat pisang; tahan senyum
  const walkK = ease((t - 2.6) / 1.6);
  const cx = lerp(-300, 430, walkK);
  const raiseK = ease((t - 4.2) / 0.8);
  charMesh.visible = t >= 2.6; shadow.visible = t >= 2.6;
  let opts;
  if (t < 4.2) {
    opts = { ...GALIH, ...charAction('walk', t, { dir: 1, expr: 'panic' }) };
  } else {
    opts = { ...GALIH, ...charAction('confused', t) };
  }
  opts.blink = (f % 83) < 3 ? 1 : 0; opts.t = t;
  const g = cc.getContext('2d'); g.clearRect(0, 0, 600, 1000);
  drawRefChar(g, opts); tex.needsUpdate = true;
  const bob = t < 4.2 ? Math.abs(Math.sin(t * 1.55 * Math.PI * 2)) * 9 : 0;
  charMesh.position.set(cx, FEET_Y + bob, 10);
  shadow.position.x = cx + 8;
  shadow.material.opacity = 0.34 - bob * 0.006;
  // tangan kanan: bahu (424,580) + armR dalam kanvas 600x1000 -> piksel frame
  const handCx = 424 + opts.armR[0], handCy = 580 + opts.armR[1] + (opts.bob || 0);
  const handX = cx + (handCx - 300) / 600 * CHAR_W;
  const handY = FEET_Y + bob + (1000 - handCy) / 1000 * CHAR_H;
  banana.position.set(handX, handY, 20);
  banana.rotation.set(-0.14, 0.45, Math.PI + lerp(0.16, -0.05, raiseK) + Math.sin(t * 2.2) * 0.02);
  renderer.render(scene, camera);
  og.drawImage(glCanvas, 0, 0);
  cornerLabel(og, W, H, { text: 'Kompor meledak?!', sub: 'padahal apinya kecil', icon: 'pin', progress: f / 12 });
  karaokeTimed(og, W, H, WORDS_REAL, t, PHRASES_REAL);
  return true;
};
fetch('words.json').then(r=>r.json()).then(w=>{WORDS_REAL=w;PHRASES_REAL=makePhrases(w);window.ready=true;}).catch(e=>{window.err=String(e)});
