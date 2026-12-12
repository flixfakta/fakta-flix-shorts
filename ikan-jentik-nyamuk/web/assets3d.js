// assets3d.js — pustaka model 3D CC0 (GLB) untuk cartoon kit.
// Semua model dimuat SEKALI saat init, sebelum frame 0. renderFrame(f) tidak
// pernah memuat apa pun, jadi render tetap deterministik dan seek-idempotent.
// Cara pakai (di story.js):
//   export const ASSETS3D = [
//     { name: 'rumah-1', x: 60, y: 6, z: 0, rotY: 0, scale: 3 },
//     { name: 'mangga',   x: 58, y: 6, z: 6, rotY: 1.2 },
//   ];
// main.js memuat model yang dipakai lalu menempatkannya sebelum window.ready.
// `scale` boleh dikosongkan: dipakai scale_hint dari catalog.json.
// Koordinat: x/z = posisi di dunia (meter), y = alas model (semua model di
// library ini origin-nya di tanah, y=0 di alas), rotY = radian.
// Lisensi: semua model CC0 (public domain) — lihat assets/3d/README.md.
import * as THREE from './lib/three.module.js';
import { GLTFLoader } from './lib/GLTFLoader.js';

const loader = new GLTFLoader();
const templates = new Map(); // name -> { root, entry }
let _scene = null;
let _catalog = null;

export async function initAssets3D(scene, baseUrl = './assets/3d', names = null) {
  _scene = scene;
  const res = await fetch(`${baseUrl}/catalog.json`);
  if (!res.ok) throw new Error(`assets3d: catalog.json tidak ditemukan di ${baseUrl}`);
  _catalog = await res.json();
  const wanted = names || _catalog.models.map((m) => m.name);
  for (const name of wanted) {
    const entry = _catalog.models.find((m) => m.name === name);
    if (!entry) throw new Error(`assets3d: model '${name}' tidak ada di catalog.json`);
    if (templates.has(name)) continue;
    const gltf = await loader.loadAsync(`${baseUrl}/${entry.file}`);
    const root = gltf.scene;
    root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    templates.set(name, { root, entry });
  }
  return _catalog;
}

export function assetInfo(name) {
  const t = templates.get(name);
  if (!t) return null;
  return { name, file: t.entry.file, category: t.entry.category, dims: t.entry.dims, scale_hint: t.entry.scale_hint };
}

/** Tempatkan satu model di scene (dipanggil saat init, BUKAN di renderFrame).
 *  Mengembalikan instance (THREE.Group) — boleh di-show/hide per frame. */
export function placeAsset(name, { parent = null, x = 0, y = 0, z = 0, rotY = 0, scale = null } = {}) {
  const t = templates.get(name);
  if (!t) throw new Error(`assets3d: '${name}' belum dimuat — panggil initAssets3D() dulu`);
  const inst = t.root.clone(true);
  inst.position.set(x, y, z);
  inst.rotation.y = rotY;
  inst.scale.setScalar(scale ?? t.entry.scale_hint ?? 1);
  (_scene && parent === null ? _scene : parent || _scene).add(inst);
  return inst;
}

/** Muat + tempatkan seluruh daftar ASSETS3D dari story.js. Dipakai main.js. */
export async function buildAssets3D(scene, list, baseUrl = './assets/3d') {
  if (!list || !list.length) return [];
  const names = [...new Set(list.map((p) => p.name))];
  await initAssets3D(scene, baseUrl, names);
  return list.map((p) => placeAsset(p.name, p));
}

export function assetsReady() { return _catalog !== null; }
