// Shared kit for the three showcase worlds of video 41 (WorldsV3Scene.tsx): CC0 asset loading (Poly Haven glTF,
// poly.pizza CC0 GLB, Poly Haven PBR ground textures), modular facade builder, wet ground with planar reflection,
// volumetric light beams, GPU particles (motes, insects, rain streaks, splash rings), soft fog cards, the hero card
// with coloured rim light. Everything is a pure function of the time t, so every frame renders the same every time.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { staticFile } from "remotion";
import { clone as skClone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { NOINK } from "./ink";
import { cardShade, CARD_K } from "./cardshade";
import { Pool, Req } from "./cast";
import { Pen } from "./toon";

export const FPS = 25;
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
export const smoother = (x: number) => { const t = clamp01(x); return t * t * t * (t * (t * 6 - 15) + 10); };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const hash = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------- assets ----------------
// Nothing is hard-coded: every model and texture comes from public/assets/manifest.json, which
// tools/fetch_assets.py writes from your picks (references/set-dressing.md):
//   models: { key: { path, height_m } }            -> a.models[key], real height in a.heights[key]
//   tex:    { key: { diff, nor, rough, repeat } }  -> a.tex[key + "Diff"], a.tex[key + "Nor"], a.tex[key + "Rough"]
// A world lists the keys it needs. A texture entry may be "sand" (all maps) or "sandDiff" / "sandNor" (one map).
export type ManifestModel = { path: string; height_m?: number };
export type ManifestTex = { diff?: string; nor?: string; rough?: string; ao?: string; tile_m?: number; repeat?: number };
export type Manifest = { models: Record<string, ManifestModel>; tex: Record<string, ManifestTex> };
export type WAssets = { models: Record<string, THREE.Object3D>; tex: Record<string, THREE.Texture>; heights: Record<string, number> };

let manifestP: Promise<Manifest> | null = null;
export const loadManifest = (): Promise<Manifest> =>
  (manifestP ??= fetch(staticFile("assets/manifest.json")).then((r) => r.json() as Promise<Manifest>));

const cache = new Map<string, Promise<WAssets>>();
export function loadWorldAssets(models: string[], texs: string[]): Promise<WAssets> {
  const key = models.join(",") + "|" + texs.join(",");
  const hit = cache.get(key);
  if (hit) return hit;
  const gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder);
  const tl = new THREE.TextureLoader();
  const p = loadManifest().then((man) => {
    const jobs: [string, string, number, boolean][] = [];
    for (const k of texs) {
      const m = k.match(/^(.*?)(Diff|Nor|Rough)$/);
      const base = m ? m[1] : k;
      const e = man.tex[base];
      if (!e) { console.warn("texture not in manifest.json", base); continue; }
      for (const kind of m ? [m[2]] : ["Diff", "Nor", "Rough"]) {
        const path = kind === "Diff" ? e.diff : kind === "Nor" ? e.nor : e.rough;
        if (path) jobs.push([base + kind, path, e.repeat ?? 1, kind === "Diff"]);
      }
    }
    return Promise.all([
      Promise.all(models.map((k) => {
        const e = man.models[k];
        if (!e) { console.warn("model not in manifest.json", k); return Promise.resolve([k, null] as const); }
        return gl.loadAsync(staticFile(e.path)).then((g) => [k, g.scene] as const)
          .catch((err) => { console.warn("model failed", k, err); return [k, null] as const; });
      })),
      Promise.all(jobs.map(([k, path, rep, srgb]) => tl.loadAsync(staticFile(path)).then((t) => {
        t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 16;
        if (srgb) t.colorSpace = THREE.SRGBColorSpace;
        return [k, t] as const;
      }))),
    ]).then(([ms, ts]) => {
      const out: WAssets = { models: {}, tex: {}, heights: {} };
      for (const [k, s] of ms) if (s) { out.models[k] = s; out.heights[k] = man.models[k].height_m ?? 1; }
      for (const [k, t] of ts) out.tex[k] = t;
      return out;
    });
  });
  cache.set(key, p);
  return p;
}

/** place() at the model's real height from the manifest, times k (variation: k = 0.88 .. 1.12) */
export function placeReal(a: WAssets, key: string, k = 1, opts: Parameters<typeof place>[3] = {}) {
  return place(a, key, (a.heights[key] ?? 1) * k, opts);
}

/** V2 placeAsset() logic (height-normalised clone, bottom at y = 0, centred X/Z, colour boost, clamped PBR) but with
 *  SkeletonUtils.clone so skinned models (Quaternius tanks) keep their own bones, + foliage cut-outs. */
export function place(a: WAssets, key: string, h: number, opts: { tint?: string; boost?: number; cast?: boolean; rough?: number; metal?: number; keepPbr?: boolean; cut?: boolean } = {}) {
  const wrap = new THREE.Group();
  const src = a.models[key];
  if (!src) { console.warn("missing model", key); return wrap; }
  const cl = skClone(src) as THREE.Object3D;
  cl.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(cl, true);
  const sz = new THREE.Vector3(), ctr = new THREE.Vector3();
  box.getSize(sz); box.getCenter(ctr);
  const s = h > 0 ? h / Math.max(0.001, sz.y) : 1;
  cl.scale.multiplyScalar(s);
  cl.position.set(cl.position.x * s - ctr.x * s, cl.position.y * s - box.min.y * s, cl.position.z * s - ctr.z * s);
  const boost = opts.boost ?? 1.15;
  const tint = opts.tint ? new THREE.Color(opts.tint) : null;
  cl.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.castShadow = opts.cast ?? true; m.receiveShadow = true;
    if ((m as THREE.SkinnedMesh).isSkinnedMesh) m.frustumCulled = false;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    const cloned = mats.map((orig) => {
      const mm = orig.clone() as THREE.MeshStandardMaterial;
      if (mm.color) { if (tint) mm.color.multiply(tint); if (boost !== 1) mm.color.multiplyScalar(boost); }
      if (!opts.keepPbr) {
        if ("roughness" in mm) mm.roughness = Math.min(0.88, Math.max(0.28, mm.roughness ?? 0.65));
        if ("metalness" in mm) mm.metalness = Math.min(0.35, mm.metalness ?? 0.08);
      }
      if (opts.rough !== undefined) mm.roughness = opts.rough;
      if (opts.metal !== undefined) mm.metalness = opts.metal;
      return mm;
    });
    m.material = cloned.length === 1 ? cloned[0] : cloned;
  });
  wrap.add(cl);
  if (opts.cut ?? true) cutout(wrap);
  return wrap;
}

/** place() of a subset of a kit's top-level nodes (Poly Haven sets: rock_moss_set_01_rock03, fern_02_a ...) */
export function placeSub(a: WAssets, key: string, prefix: string | string[], h: number, opts: Parameters<typeof place>[3] = {}) {
  const tag = key + "#" + (Array.isArray(prefix) ? prefix.join("+") : prefix);
  if (!a.models[tag]) {
    const src = a.models[key];
    const g = new THREE.Group();
    const pre = Array.isArray(prefix) ? prefix : [prefix];
    if (src) for (const c of src.children) if (pre.some((p) => c.name.startsWith(p))) g.add(c.clone(true));
    if (!g.children.length) console.warn("placeSub: nothing matched", key, prefix);
    a.models[tag] = g;
  }
  return place(a, tag, h, opts);
}

/** alpha-blended foliage -> alpha-tested cut-out (writes depth: correct DOF, ink, sorting) */
export function cutout(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    for (const mat of (Array.isArray(m.material) ? m.material : [m.material]) as THREE.MeshStandardMaterial[]) {
      if (mat.map && (mat.transparent || mat.alphaTest > 0)) {
        const glassy = /glass|lens|bulb/i.test(mat.name);
        if (glassy) continue;
        mat.transparent = false; mat.depthWrite = true; mat.alphaTest = 0.45; mat.side = THREE.DoubleSide;
        mat.alphaToCoverage = false;
      }
    }
  });
}

/** every material of a subtree (after place(): the clones) */
export function eachMat(root: THREE.Object3D, fn: (m: THREE.MeshStandardMaterial, mesh: THREE.Mesh) => void) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    for (const mat of (Array.isArray(m.material) ? m.material : [m.material]) as THREE.MeshStandardMaterial[]) fn(mat, m);
  });
}

// ---------------- modular facade (Poly Haven modular_*_facade kits: 3 m modules, pivot at the right edge) ----------------
export type FacadeSpec = {
  floors: string[][];             // floors[0] = ground floor: wall piece names per column (left -> right)
  inserts?: (name: string) => string | null; // wall piece -> window/door insert name
  trims?: { base?: string; cornice?: string; crown?: string; dado?: string };
  glass?: (col: number, floor: number) => THREE.Material | null;
  tint?: string;
  width?: (name: string) => number;
  corniceY?: number; crownY?: number;
};
export function buildFacade(kit: THREE.Object3D, s: FacadeSpec) {
  const out = new THREE.Group();
  const piece = (name: string) => {
    const src = kit.getObjectByName(name);
    if (!src) { console.warn("facade piece missing", name); return null; }
    const c = src.clone(true);
    c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); c.scale.set(1, 1, 1);
    return c;
  };
  const tint = s.tint ? new THREE.Color(s.tint) : null;
  const H = 3;
  const wOf = s.width ?? ((n: string) => (/garage_double/.test(n) ? 9 : 3));
  let total = 0;
  s.floors.forEach((row, fi) => { let cx = 0; row.forEach((name, ci) => {
    cx += wOf(name);
    const x = cx, y = fi * H;
    if (fi === 0) total = cx;
    const w = piece(name);
    if (w) { w.position.set(x, y, 0); out.add(w); }
    const ins = s.inserts ? s.inserts(name) : null;
    if (ins) {
      const p = piece(ins);
      if (p) {
        p.position.set(x, y, 0);
        const gm = s.glass ? s.glass(ci, fi) : null;
        if (gm) p.traverse((o) => {
          const m = o as THREE.Mesh;
          if (!m.isMesh) return;
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          const rep = mats.map((mm) => (/glass/i.test(mm.name) ? gm : mm));
          m.material = Array.isArray(m.material) ? rep : rep[0];
        });
        out.add(p);
      }
    }
  }); });
  const tr = s.trims ?? {};
  for (let ci = 0; ci < Math.round(total / 3); ci++) {
    const x = (ci + 1) * 3;
    if (tr.base) { const b = piece(tr.base); if (b) { b.position.set(x, 0, 0); out.add(b); } }
    if (tr.dado) for (let fi = 1; fi < s.floors.length; fi++) { const d = piece(tr.dado); if (d) { d.position.set(x, fi * H - 0.25, 0); out.add(d); } }
    if (tr.cornice) { const c = piece(tr.cornice); if (c) { c.position.set(x, s.floors.length * H + (s.corniceY ?? -0.2), 0); out.add(c); } }
    if (tr.crown) { const c = piece(tr.crown); if (c) { c.position.set(x, s.floors.length * H + (s.crownY ?? 0), 0); out.add(c); } }
  }
  out.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.castShadow = true; m.receiveShadow = true;
    if (tint) {
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      const rep = mats.map((mm) => {
        if (/glass/i.test(mm.name) || (mm as THREE.MeshStandardMaterial).emissiveIntensity > 0.01) return mm;
        const c = (mm as THREE.MeshStandardMaterial).clone(); c.color.multiply(tint); return c;
      });
      m.material = Array.isArray(m.material) ? rep : rep[0];
    }
  });
  return out;
}

// ---------------- wet ground: PBR asphalt + planar reflection + puddles + rain ripples ----------------
const RIPPLE_GLSL = /* glsl */ `
float wHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float wNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(wHash(i), wHash(i + vec2(1, 0)), f.x), mix(wHash(i + vec2(0, 1)), wHash(i + vec2(1, 1)), f.x), f.y); }
float wFbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * wNoise(p); p *= 2.03; a *= 0.5; } return s; }
// expanding rain rings in a grid of cells: returns the ring slope (xy) for the normal
vec2 wRipples(vec2 p, float t) {
  vec2 acc = vec2(0.0);
  for (int k = 0; k < 2; k++) {
    vec2 q = p * (k == 0 ? 2.2 : 3.1) + float(k) * 7.31;
    vec2 c = floor(q);
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 cc = c + vec2(i, j);
      float h = wHash(cc);
      vec2 o = vec2(wHash(cc + 3.1), wHash(cc + 7.7));
      float ph = fract(t * 1.35 + h);
      vec2 d = q - (cc + o);
      float r = length(d);
      float ring = ph * 0.9;
      float w = sin((r - ring) * 38.0) * smoothstep(0.09, 0.0, abs(r - ring)) * (1.0 - ph) * (1.0 - ph);
      acc += normalize(d + 1e-5) * w;
    }
  }
  return acc;
}`;

export class WetGround {
  mesh: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  rt: THREE.WebGLRenderTarget;
  vcam = new THREE.PerspectiveCamera();
  uni = {
    tRefl: { value: null as THREE.Texture | null }, uTexMat: { value: new THREE.Matrix4() }, uTime: { value: 0 },
    uWet: { value: 1 }, uPuddle: { value: 0.55 }, uRain: { value: 1 }, uReflK: { value: 1 }, uDark: { value: 0.55 }, uPuddleScale: { value: 0.22 },
  };
  constructor(size: [number, number], map: THREE.Texture, nor: THREE.Texture, res = 1024) {
    this.rt = new THREE.WebGLRenderTarget(res * 2, res, { type: THREE.HalfFloatType, samples: 4 });
    this.rt.texture.generateMipmaps = true;
    this.rt.texture.minFilter = THREE.LinearMipmapLinearFilter;
    this.uni.tRefl.value = this.rt.texture;
    this.mat = new THREE.MeshStandardMaterial({ map, normalMap: nor, roughness: 0.55, metalness: 0.0, color: "#9aa0ab" });
    this.mat.normalScale.set(0.8, 0.8);
    const U = this.uni;
    this.mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nuniform mat4 uTexMat; varying vec4 vReflCoord; varying vec3 vWPos;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvReflCoord = uTexMat * vec4(transformed, 1.0); vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform sampler2D tRefl; uniform float uTime, uWet, uPuddle, uRain, uReflK, uDark, uPuddleScale; varying vec4 vReflCoord; varying vec3 vWPos;\n" + RIPPLE_GLSL + "\nfloat gPuddle;")
        .replace("#include <map_fragment>", `#include <map_fragment>
          gPuddle = smoothstep(uPuddle, uPuddle + 0.12, wFbm(vWPos.xz * uPuddleScale) + 0.12 * wNoise(vWPos.xz * 2.5));
          diffuseColor.rgb *= mix(1.0, uDark, uWet) * mix(1.0, 0.55, gPuddle);`)
        .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
          roughnessFactor = mix(roughnessFactor, mix(0.32, 0.04, gPuddle), uWet);`)
        .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
          { vec2 rp = wRipples(vWPos.xz, uTime) * uRain * (0.25 + 0.75 * gPuddle);
            vec3 tx = normalize((viewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz), tz = normalize((viewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz);
            normal = normalize(mix(normal, nonPerturbedNormal, gPuddle * 0.85) + (tx * rp.x + tz * rp.y) * 0.35); }`)
        .replace("#include <opaque_fragment>", `#include <opaque_fragment>
          { vec2 suv = vReflCoord.xy / vReflCoord.w;
            vec2 dist = (normal.xy - nonPerturbedNormal.xy) * mix(0.05, 0.02, gPuddle);
            float lod = mix(4.0, 0.6, gPuddle);
            vec3 rc = textureLod(tRefl, suv + dist, lod).rgb * 0.5 + textureLod(tRefl, suv + dist * 1.7 + vec2(0.0, 0.004), lod + 0.8).rgb * 0.5;
            float fres = 0.18 + 0.82 * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 5.0);
            float k = uWet * uReflK * mix(0.42, 1.0, gPuddle) * mix(0.55, 1.0, fres);
            gl_FragColor.rgb += rc * k; }`);
    };
    this.mat.customProgramCacheKey = () => "wetground3";
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(size[0], size[1]), this.mat);
    this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.receiveShadow = true;
    this.vcam.layers.enableAll();

    attachPlanarReflection(this.mesh, this.rt, this.uni.uTexMat.value, this.vcam);
  }
}

/** Planar mirror for a flat mesh (its local +Z is the plane normal, e.g. a PlaneGeometry rotated -90 deg about X):
 *  right before the mesh draws in the MAIN pass (skipped in the ink normal pass and inside its own target) it renders
 *  the scene from the mirrored camera into `rt` and writes the projective lookup matrix into `tm`. Shared by
 *  WetGround and makeWater. */
export function attachPlanarReflection(mesh: THREE.Mesh, rt: THREE.WebGLRenderTarget, tm: THREE.Matrix4, vc: THREE.PerspectiveCamera) {
    vc.layers.enableAll();
    const normal = new THREE.Vector3(), wp = new THREE.Vector3(), cp = new THREE.Vector3(), rot = new THREE.Matrix4();
    const look = new THREE.Vector3(), view = new THREE.Vector3(), target = new THREE.Vector3();
    const plane = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4();
    mesh.onBeforeRender = (renderer, scene, camera) => {
      if (scene.overrideMaterial) return;
      if (renderer.getRenderTarget() === rt) return;
      const self = mesh;
      wp.setFromMatrixPosition(self.matrixWorld); cp.setFromMatrixPosition(camera.matrixWorld);
      rot.extractRotation(self.matrixWorld); normal.set(0, 0, 1).applyMatrix4(rot);
      view.subVectors(wp, cp);
      if (view.dot(normal) > 0) return;
      view.reflect(normal).negate().add(wp);
      rot.extractRotation(camera.matrixWorld);
      look.set(0, 0, -1).applyMatrix4(rot).add(cp);
      target.subVectors(wp, look).reflect(normal).negate().add(wp);
      vc.position.copy(view); vc.up.set(0, 1, 0).applyMatrix4(rot).reflect(normal); vc.lookAt(target);
      vc.far = (camera as THREE.PerspectiveCamera).far; vc.near = (camera as THREE.PerspectiveCamera).near;
      vc.updateMatrixWorld(); vc.projectionMatrix.copy(camera.projectionMatrix);
      tm.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
      tm.multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse).multiply(self.matrixWorld);
      plane.setFromNormalAndCoplanarPoint(normal, wp).applyMatrix4(vc.matrixWorldInverse);
      clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
      const pm = vc.projectionMatrix.elements;
      q.x = (Math.sign(clip.x) + pm[8]) / pm[0]; q.y = (Math.sign(clip.y) + pm[9]) / pm[5]; q.z = -1; q.w = (1 + pm[10]) / pm[14];
      clip.multiplyScalar(2 / clip.dot(q));
      pm[2] = clip.x; pm[6] = clip.y; pm[10] = clip.z + 1 - 0.003; pm[14] = clip.w;
      self.visible = false;
      const cur = renderer.getRenderTarget(), sh = renderer.shadowMap.autoUpdate;
      renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(rt);
      renderer.state.buffers.depth.setMask(true);
      if (renderer.autoClear === false) renderer.clear();
      renderer.render(scene, vc);
      renderer.shadowMap.autoUpdate = sh;
      renderer.setRenderTarget(cur);
      const vp = (camera as THREE.PerspectiveCamera & { viewport?: THREE.Vector4 }).viewport;
      if (vp) renderer.state.viewport(vp);
      self.visible = true;
    };
}

// ---------------- volumetric beams (additive cones / shafts) ----------------
const BEAM_V = /* glsl */ `
varying float vAlong; varying vec3 vN; varying vec3 vV; varying vec3 vW;
void main() {
  vAlong = uv.y;
  vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
  vec4 mv = viewMatrix * w; vV = mv.xyz;
  vN = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * mv;
}`;
const BEAM_F = /* glsl */ `
uniform vec3 uColor; uniform float uInt, uTime, uSoft, uFloor, uNoise, uEndFade; uniform vec2 uFog;
varying float vAlong; varying vec3 vN; varying vec3 vV; varying vec3 vW;
float bh(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float bn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(bh(i), bh(i + vec3(1,0,0)), f.x), mix(bh(i + vec3(0,1,0)), bh(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(bh(i + vec3(0,0,1)), bh(i + vec3(1,0,1)), f.x), mix(bh(i + vec3(0,1,1)), bh(i + vec3(1,1,1)), f.x), f.y), f.z); }
void main() {
  float edge = pow(abs(dot(normalize(vN), normalize(-vV))), uSoft);
  float along = smoothstep(0.0, 0.08, 1.0 - vAlong) * pow(clamp(vAlong, 0.0, 1.0), uEndFade);
  float n = mix(1.0, 0.55 + 0.9 * bn(vW * 1.3 + vec3(0.0, -uTime * 0.25, uTime * 0.12)) * bn(vW * 0.45 - uTime * 0.05), uNoise);
  float fl = smoothstep(0.0, uFloor, vW.y + 0.02);
  float d = -vV.z;
  float fog = uFog.y > uFog.x ? 1.0 - 0.75 * smoothstep(uFog.x, uFog.y, d) : 1.0;
  float a = uInt * edge * along * n * fl * fog * smoothstep(0.2, 1.4, d);
  gl_FragColor = vec4(uColor * a, 1.0);
}`;
/** cone from `from` toward `to`; r0 at the source, r1 at the end. Additive, NOINK. */
export function makeBeam(from: THREE.Vector3, to: THREE.Vector3, r0: number, r1: number, color: THREE.ColorRepresentation, intensity: number,
  o: { soft?: number; floor?: number; noise?: number; endFade?: number } = {}) {
  const L = from.distanceTo(to);
  const geo = new THREE.CylinderGeometry(r0, r1, L, 48, 1, true);
  geo.translate(0, -L / 2, 0); // source at the origin, end at -Y (uv.y = 1 at the top/source)
  const mat = new THREE.ShaderMaterial({
    vertexShader: BEAM_V, fragmentShader: BEAM_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color(color) }, uInt: { value: intensity }, uTime: { value: 0 }, uSoft: { value: o.soft ?? 1.6 },
      uFloor: { value: o.floor ?? 0.5 }, uNoise: { value: o.noise ?? 0.7 }, uEndFade: { value: o.endFade ?? 0.6 }, uFog: { value: new THREE.Vector2(0, 0) } },
  });
  const m = new THREE.Mesh(geo, mat);
  m.position.copy(from);
  const dir = new THREE.Vector3().subVectors(to, from).normalize();
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
  m.layers.set(NOINK); m.renderOrder = 5; m.frustumCulled = false;
  return m;
}
export function aimBeam(m: THREE.Mesh, from: THREE.Vector3, to: THREE.Vector3) {
  m.position.copy(from);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3().subVectors(to, from).normalize());
}

// ---------------- GPU particles ----------------
export type ParticleOpts = {
  count: number; box: [THREE.Vector3, THREE.Vector3]; vel: [number, number, number]; jit?: [number, number, number];
  size: number; color: THREE.ColorRepresentation; opacity: number;
  mode: "dot" | "streak" | "ring" | "speck"; streak?: number; wobble?: number; additive?: boolean; flicker?: number; seed?: number;
  near?: number; sizeJit?: number; yFade?: number; grow?: number;
};
const P_V = /* glsl */ `
attribute vec4 aSeed;
uniform float uTime, uSize, uStreak, uWobble, uMode, uNear, uSizeJit, uYFade, uGrow, uFocusD;
uniform vec3 uMin, uBox, uVel, uJit;
uniform vec4 uDry;   // dry column (x, z, radius, top y): nothing falls under an umbrella
uniform vec2 uDry2;  // ... stretched as a capsule to this xz point (toward the lens)
float dryK(vec2 q) {
  if (uDry.z <= 0.0) return 1.0;
  vec2 a = uDry.xy, ab = uDry2 - a; float h = clamp(dot(q - a, ab) / max(dot(ab, ab), 1e-5), 0.0, 1.0);
  return smoothstep(uDry.z * 0.8, uDry.z, length(q - a - ab * h));
}
varying vec2 vUv; varying float vA; varying float vSeed;
void main() {
  vUv = position.xy + 0.5; vSeed = aSeed.w;
  vec3 v = uVel + (aSeed.wzy - 0.5) * 2.0 * uJit;
  float sz = uSize * (1.0 - uSizeJit + 2.0 * uSizeJit * aSeed.z);
  vec3 p = uMin + aSeed.xyz * uBox + v * uTime;
  p += uWobble * vec3(sin(uTime * (0.7 + aSeed.y) + aSeed.w * 40.0), sin(uTime * (0.9 + aSeed.x) + aSeed.z * 30.0) * 0.6, cos(uTime * (0.6 + aSeed.z) + aSeed.x * 20.0));
  p = uMin + mod(p - uMin, uBox);
  vA = 1.0;
  float dry = dryK(p.xz);
  if (p.y > uDry.w) dry = 1.0;
  if (uMode < 0.5 || uMode > 2.5) {               // dot / speck: camera-facing
    float hy = (p.y - uMin.y) / max(uBox.y, 1e-3);
    sz *= 1.0 + uGrow * hy;
    vec4 mv = viewMatrix * vec4(p, 1.0);
    mv.xy += position.xy * sz;
    vA = smoothstep(uNear, uNear * 2.5, -mv.z) * mix(1.0, smoothstep(0.0, 0.2, hy) * (1.0 - smoothstep(0.45, 1.0, hy)), uYFade);
    gl_Position = projectionMatrix * mv;
  } else if (uMode < 1.5) {                      // streak along the velocity, width uSize, length = speed x uStreak
    vec3 a = (viewMatrix * vec4(p, 1.0)).xyz, b = (viewMatrix * vec4(p - v * uStreak, 1.0)).xyz;
    vec2 d = b.xy / -b.z - a.xy / -a.z; float dl = length(d);
    vec2 dir = dl > 1e-6 ? d / dl : vec2(0.0, 1.0);
    vec3 c = mix(a, b, position.y + 0.5);
    float fg = uFocusD > 0.0 ? smoothstep(0.7, 2.6, uFocusD + a.z) : 0.0;   // in front of the focus plane: soft and faint
    c.xy += vec2(-dir.y, dir.x) * position.x * sz * (1.0 + 3.5 * fg);
    vA = smoothstep(uNear, uNear * 2.5, -c.z) * (1.0 - 0.8 * fg) * dry;
    gl_Position = projectionMatrix * vec4(c, 1.0);
  } else {                                       // ring: flat on the ground plane y = uMin.y, grows and fades
    float ph = fract(uTime * (1.2 + aSeed.y) + aSeed.w * 7.0);
    vec3 q = vec3(uMin.x + aSeed.x * uBox.x, uMin.y, uMin.z + aSeed.z * uBox.z);
    q.xz += position.xy * sz * (0.25 + ph);
    vA = (1.0 - ph) * (1.0 - ph) * dryK(q.xz);
    vSeed = ph;
    gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0);
  }
}`;
const P_F = /* glsl */ `
uniform vec3 uColor; uniform float uOpacity, uMode, uTime, uFlicker; uniform vec2 uFog;
varying vec2 vUv; varying float vA; varying float vSeed;
void main() {
  vec2 c = vUv - 0.5; float a;
  if (uMode < 0.5) a = smoothstep(0.5, 0.0, length(c)) ;
  else if (uMode < 1.5) a = smoothstep(0.5, 0.15, abs(c.x)) * smoothstep(0.0, 0.25, vUv.y) * (0.35 + 0.65 * vUv.y);
  else if (uMode < 2.5) { float r = length(c) * 2.0; a = smoothstep(0.12, 0.0, abs(r - 0.8)) ; }
  else a = smoothstep(0.5, 0.3, length(c));
  a *= vA * uOpacity * (1.0 - uFlicker * (0.5 + 0.5 * sin(uTime * 9.0 + vSeed * 60.0)));
  float d = gl_FragCoord.z / gl_FragCoord.w;
  if (uFog.y > uFog.x) a *= 1.0 - 0.85 * smoothstep(uFog.x, uFog.y, d);
  if (a < 0.003) discard;
  gl_FragColor = vec4(uColor, a);
}`;
export class Particles {
  mesh: THREE.Mesh; mat: THREE.ShaderMaterial;
  constructor(o: ParticleOpts) {
    const base = new THREE.PlaneGeometry(1, 1);
    const g = new THREE.InstancedBufferGeometry();
    g.index = base.index; g.setAttribute("position", base.getAttribute("position"));
    const seeds = new Float32Array(o.count * 4);
    for (let i = 0; i < o.count * 4; i++) seeds[i] = hash(i + 1, o.seed ?? 3);
    g.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seeds, 4));
    g.instanceCount = o.count;
    const [mn, mx] = o.box;
    const additive = o.additive ?? true;
    this.mat = new THREE.ShaderMaterial({
      vertexShader: P_V, fragmentShader: P_F, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: {
        uTime: { value: 0 }, uSize: { value: o.size }, uStreak: { value: o.streak ?? 0.02 }, uWobble: { value: o.wobble ?? 0 },
        uMode: { value: { dot: 0, streak: 1, ring: 2, speck: 3 }[o.mode] }, uNear: { value: o.near ?? 0.25 }, uSizeJit: { value: o.sizeJit ?? 0.4 },
        uYFade: { value: o.yFade ?? 0 }, uGrow: { value: o.grow ?? 0 }, uFocusD: { value: 0 }, uDry: { value: new THREE.Vector4(0, 0, 0, 0) }, uDry2: { value: new THREE.Vector2(0, 0) },
        uMin: { value: mn.clone() }, uBox: { value: new THREE.Vector3().subVectors(mx, mn) }, uVel: { value: new THREE.Vector3(...o.vel) },
        uJit: { value: new THREE.Vector3(...(o.jit ?? [0, 0, 0])) }, uColor: { value: new THREE.Color(o.color) }, uOpacity: { value: o.opacity },
        uFlicker: { value: o.flicker ?? 0 }, uFog: { value: new THREE.Vector2(0, 0) },
      },
    });
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.frustumCulled = false; this.mesh.layers.set(NOINK); this.mesh.renderOrder = 6;
  }
  set(t: number, fog?: THREE.Fog | null) {
    this.mat.uniforms.uTime.value = t;
    if (fog) (this.mat.uniforms.uFog.value as THREE.Vector2).set(fog.near, fog.far);
  }
}

// ---------------- fog / mist cards ----------------
const FOG_F = /* glsl */ `
uniform vec3 uColor; uniform float uOp, uTime, uSeed; varying vec2 vUv; varying float vD;
float fh(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float fn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(fh(i), fh(i + vec2(1, 0)), f.x), mix(fh(i + vec2(0, 1)), fh(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * fn(p); p *= 2.1; a *= 0.5; } return s; }
void main() {
  vec2 p = vUv * vec2(3.0, 1.2) + vec2(uTime * 0.03 + uSeed, uSeed * 0.7);
  float n = fb(p + fb(p * 0.7 + uTime * 0.02));
  float edge = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x) * smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.55, vUv.y);
  float a = uOp * edge * smoothstep(0.25, 0.8, n) * smoothstep(0.5, 3.0, vD);
  gl_FragColor = vec4(uColor, a);
}`;
export function makeFogCard(w: number, h: number, color: THREE.ColorRepresentation, op: number, seed: number) {
  const mat = new THREE.ShaderMaterial({
    vertexShader: "varying vec2 vUv; varying float vD; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }",
    fragmentShader: FOG_F, transparent: true, depthWrite: false,
    uniforms: { uColor: { value: new THREE.Color(color) }, uOp: { value: op }, uTime: { value: 0 }, uSeed: { value: seed } },
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.layers.set(NOINK); m.renderOrder = 4;
  return m;
}

// ---------------- hero card: V2 card shading + coloured rim lights + vertical ambient tint ----------------
const SU = 0.00216;
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const RIM = {
  uRimL: { value: new THREE.Vector3(0, 0, 0) }, uRimR: { value: new THREE.Vector3(0, 0, 0) }, uRimW: { value: 1 },
  uTopTint: { value: new THREE.Vector3(1, 1, 1) }, uBotTint: { value: new THREE.Vector3(1, 1, 1) },
};
export class HeroCard {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    const base = this.mat.onBeforeCompile;
    this.mat.onBeforeCompile = (sh, r) => {
      base.call(this.mat, sh, r);
      Object.assign(sh.uniforms, RIM);
      sh.fragmentShader = sh.fragmentShader
        .replace("uniform float uPx;", "uniform float uPx; uniform vec3 uRimL, uRimR, uTopTint, uBotTint; uniform float uRimW;")
        .replace("#include <opaque_fragment>", `
          { // coloured side light: multiplies the albedo, so ink stays ink; uu = -1 .. 1 across the body, screen left .. right
            float uu = clamp((vMapUv.x - 0.5) / 0.19, -1.0, 1.0) * sign(dFdx(vMapUv.x) + 1e-9);
            outgoingLight *= mix(uBotTint, uTopTint, smoothstep(0.05, 0.75, vMapUv.y));
            outgoingLight += diffuseColor.rgb * (uRimR * smoothstep(0.1, 0.95, uu) + uRimL * smoothstep(0.1, 0.95, -uu)) * uRimW; }
          #include <opaque_fragment>`);
    };
    this.mat.customProgramCacheKey = () => "card9rim2";
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(BODY, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? Math.max(rt.width, rt.height) : Math.max(r.domElement.width, r.domElement.height)) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}

/** soft dark contact blob under the feet (multiply) */
export function contactBlob(size: number, strength = 0.55) {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  const v = Math.round(255 * (1 - strength));
  gr.addColorStop(0, `rgb(${v},${v},${Math.min(255, v + 18)})`); gr.addColorStop(0.55, `rgb(${Math.round(v + (255 - v) * 0.55)},${Math.round(v + (255 - v) * 0.55)},${Math.round(v + (255 - v) * 0.6)})`); gr.addColorStop(1, "#ffffff");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size * 0.62), new THREE.MeshBasicMaterial({
    map: t, depthWrite: false, fog: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
    blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }));
  m.rotation.x = -Math.PI / 2; m.layers.set(NOINK); m.renderOrder = 0.5;
  return m;
}

/** canvas texture for an emissive glyph sign (no letters: shapes, icons, bars only) */
export function glyphTex(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d")!;
  g.clearRect(0, 0, w, h);
  draw(g);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.name = key;
  return t;
}

/** blink lid value 0..1 at time t: 4-frame blinks every ~2.2-3.4 s (seeded) */
export function blinkAt(t: number, seed = 1, first = 0.9) {
  const f = Math.round(t * FPS);
  let s = Math.round(first * FPS);
  for (let n = 0; s <= f && n < 50; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return [0.5, 1, 1, 0.5][k];
    s += Math.round((2.2 + 1.2 * hash(n + seed * 13, 5)) * FPS);
  }
  return 0;
}

// ---------------- world contract + hero rig + sky ----------------
export type WorldOut = { focus: THREE.Vector3; cInf: number };
export interface World {
  root: THREE.Group;
  fog: THREE.Fog;
  bloom: { intensity: number; threshold: number; radius?: number };
  exposure: number;
  update(t: number, cam: THREE.PerspectiveCamera, renderer: THREE.WebGLRenderer): WorldOut;
}

/** the hero card + contact blob; draw() is a canvas drawing in the 600 x 1000 design space */
export class HeroRig {
  pool = new Pool();
  card: HeroCard;
  blob: THREE.Mesh;
  constructor(parent: THREE.Object3D, blobSize = 1.5, blobK = 0.5) {
    this.card = new HeroCard(parent);
    this.blob = contactBlob(blobSize, blobK);
    parent.add(this.blob);
  }
  update(pos: THREE.Vector3, cam: THREE.Camera, key: string, draw: (p: Pen) => void, scale = 1.06) {
    this.card.r = this.pool.req(key, 1200, 2000, 2.0, draw);
    this.card.mesh.position.copy(pos);
    this.card.mesh.rotation.set(0, Math.atan2(cam.position.x - pos.x, cam.position.z - pos.z), 0);
    this.card.mesh.scale.setScalar(scale);
    this.blob.position.set(pos.x, pos.y + 0.02, pos.z);
    this.blob.rotation.set(-Math.PI / 2, 0, this.card.mesh.rotation.y);
    this.pool.flush();
    this.card.bind();
  }
}

/** gradient sky dome with a soft sun glow (NOINK, behind everything) */
export function makeSky(c: { bot: string; mid: string; top: string; sun?: string; sunDir?: THREE.Vector3; sunSize?: number; sunK?: number }) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      cBot: { value: new THREE.Color(c.bot) }, cMid: { value: new THREE.Color(c.mid) }, cTop: { value: new THREE.Color(c.top) },
      cSun: { value: new THREE.Color(c.sun ?? "#ffffff") }, uSun: { value: (c.sunDir ?? new THREE.Vector3(0, 1, 0)).clone().normalize() },
      uSunSize: { value: c.sunSize ?? 0.08 }, uSunK: { value: c.sunK ?? 0 },
    },
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform vec3 cBot, cMid, cTop, cSun, uSun; uniform float uSunSize, uSunK; varying vec3 vP;
      void main(){ vec3 d = normalize(vP); float y = clamp(d.y, -0.2, 1.0);
        vec3 c = mix(cBot, cMid, smoothstep(-0.05, 0.22, y));
        c = mix(c, cTop, smoothstep(0.22, 0.75, y));
        float s = max(dot(d, uSun), 0.0);
        c += cSun * uSunK * (pow(s, 6.0) * 0.35 + pow(s, 60.0) * 0.6 + smoothstep(1.0 - uSunSize * 0.02, 1.0 - uSunSize * 0.015, s) * 2.0);
        gl_FragColor = vec4(c, 1.0); }`,
    side: THREE.BackSide, depthWrite: false, fog: false,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(480, 48, 24), mat);
  m.layers.set(NOINK); m.renderOrder = -1;
  return m;
}

/** soft additive glow disc (always faces the camera: call face(cam) per frame) */
const haloTex = (() => {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.18, "rgba(255,255,255,0.55)"); gr.addColorStop(0.5, "rgba(255,255,255,0.12)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();
export function makeHalo(color: THREE.ColorRepresentation, size: number, k = 1) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({
    map: haloTex, color: new THREE.Color(color).multiplyScalar(k), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: true,
  }));
  m.layers.set(NOINK); m.renderOrder = 7; m.userData.halo = true;
  return m;
}
export function faceHalos(root: THREE.Object3D, cam: THREE.Camera) {
  root.traverse((o) => { if (o.userData.halo) o.quaternion.copy(cam.quaternion); });
}

// ---------------- stylised sea / harbour water ----------------
export type WaterOpts = {
  size?: [number, number];            // plane size in m (default 700 x 700)
  shallow?: THREE.ColorRepresentation; // body colour near the camera
  deep?: THREE.ColorRepresentation;    // body colour far from the camera
  nearFar?: [number, number];          // camera distance (m) where shallow turns into deep
  sky?: THREE.ColorRepresentation;     // colour of the soft fresnel sky tint
  sun?: THREE.ColorRepresentation;     // glint colour
  sunDir?: THREE.Vector3;              // direction TO the sun (world), same as the key light
  rippleScale?: number;                // 1 = waves of ~1.5..9 m; 2 = twice as small
  rippleSpeed?: number;                // 1 = natural deep-water speed
  rippleAmp?: number;                  // slope multiplier (0.3 = calm, 1 = light chop, 2 = rough)
  reflect?: number;                    // planar reflection strength at grazing angles (0..1, 0.35 = subtle)
  skyK?: number;                       // fresnel sky tint strength
  glint?: number;                      // sun glint / sparkle strength (HDR, blooms above ~1)
  glintPow?: number;                   // glint tightness (higher = narrower sun path)
  scatter?: number;                    // self-lit fraction of the body colour (keeps it readable in back light)
  foam?: THREE.ColorRepresentation;
  foamAt?: [number, number, number, number?][]; // contact rings: x, z, radius (m), strength (default 1); max 32
  res?: number;                        // reflection target height in px (0 = no planar reflection)
};
/**
 * makeWater: stylised sea / harbour water for the ink-and-toon look. A MeshStandardMaterial (so it receives the
 * shadows, lights and fog of the world) with a body colour that goes from `shallow` near the camera to `deep` far
 * away, analytic swell + noise chop as the normal (a pure function of t, footprint-filtered so far water does not
 * shimmer), sun glints and sparkles on the ripples, a soft fresnel sky tint and a subtle, blurred planar reflection
 * (WetGround's mirror, see attachPlanarReflection), plus optional foam / dark wet rings where piles and hulls meet
 * the surface. Lives on NOINK (no ink lines on the water). Call update(t) every frame.
 * Tune live through `uni` (uShallow, uDeep, uRipScale, uRipSpeed, uRipAmp, uReflK, uSkyK, uGlint, ...).
 *   const sea = makeWater({ shallow: "#2f7f86", deep: "#103a48", sunDir: SUN_DIR, foamAt: [[1.6, -4.4, 0.17]] });
 *   sea.mesh.position.set(0, 0, -100); root.add(sea.mesh);   // the plane lies at y = 0
 *   ... in update(t): sea.update(t);
 */
export function makeWater(o: WaterOpts = {}) {
  const res = o.res ?? 1024;
  const rt = new THREE.WebGLRenderTarget(Math.max(2, res * 2), Math.max(1, res), { type: THREE.HalfFloatType, samples: 4 });
  rt.texture.generateMipmaps = true; rt.texture.minFilter = THREE.LinearMipmapLinearFilter;
  const foamPts = Array.from({ length: 32 }, (_, i) => {
    const f = o.foamAt?.[i]; return f ? new THREE.Vector4(f[0], f[1], f[2], f[3] ?? 1) : new THREE.Vector4(0, 0, 0, 0);
  });
  const uni = {
    tRefl: { value: rt.texture as THREE.Texture }, uTexMat: { value: new THREE.Matrix4() }, uTime: { value: 0 },
    uShallow: { value: new THREE.Color(o.shallow ?? "#2f7f86") }, uDeep: { value: new THREE.Color(o.deep ?? "#0f3a48") },
    uNearFar: { value: new THREE.Vector2(...(o.nearFar ?? [4, 70])) },
    uSkyCol: { value: new THREE.Color(o.sky ?? "#c9a08c") }, uSunCol: { value: new THREE.Color(o.sun ?? "#ffe2b0") },
    uSunDir: { value: (o.sunDir ?? new THREE.Vector3(0, 0.3, -1)).clone().normalize() },
    uRipScale: { value: o.rippleScale ?? 1 }, uRipSpeed: { value: o.rippleSpeed ?? 1 }, uRipAmp: { value: o.rippleAmp ?? 1 },
    uReflK: { value: res > 0 ? o.reflect ?? 0.35 : 0 }, uSkyK: { value: o.skyK ?? 0.35 },
    uGlint: { value: o.glint ?? 3 }, uGlintPow: { value: o.glintPow ?? 220 }, uScatter: { value: o.scatter ?? 0.35 },
    uFoamCol: { value: new THREE.Color(o.foam ?? "#f2efe6") }, uFoamPts: { value: foamPts },
  };
  const mat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.42, metalness: 0 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nuniform mat4 uTexMat; varying vec4 vReflCoord; varying vec3 vWPos;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvReflCoord = uTexMat * vec4(transformed, 1.0); vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>
uniform sampler2D tRefl; uniform float uTime, uRipScale, uRipSpeed, uRipAmp, uReflK, uSkyK, uGlint, uGlintPow, uScatter;
uniform vec3 uShallow, uDeep, uSkyCol, uSunCol, uSunDir, uFoamCol; uniform vec2 uNearFar; uniform vec4 uFoamPts[32];
varying vec4 vReflCoord; varying vec3 vWPos;
${RIPPLE_GLSL}
// swell: sum of directional sines, returns (dh/dx, dh/dz, h); L = wavelength (m), s = steepness, fp = pixel footprint (m)
vec3 wWave(vec2 p, vec2 dir, float L, float s, float t, float fp) {
  float k = 6.2831853 / L, w = sqrt(9.81 * k);
  float ph = dot(dir, p) * k - w * t;
  float a = s / k * (1.0 - smoothstep(L * 0.12, L * 0.45, fp));
  return vec3(dir * (a * k * cos(ph)), a * sin(ph));
}
// noise chop: gradient of a drifting value-noise fbm (finite differences), faded by the footprint
vec3 wChop(vec2 p, vec2 vel, float sc, float t, float fp) {
  float fade = 1.0 - smoothstep(0.12 / sc, 0.5 / sc, fp);
  vec2 q = p * sc + vel * t; float e = 0.08;
  float h = wFbm(q), hx = wFbm(q + vec2(e, 0.0)), hz = wFbm(q + vec2(0.0, e));
  return vec3((hx - h) / e * sc, (hz - h) / e * sc, h) * fade;
}
vec3 gWN; float gH, gFoam, gWet, gDist;`)
      .replace("#include <color_fragment>", `#include <color_fragment>
  {
    vec2 p = vWPos.xz * uRipScale; float t = uTime * uRipSpeed;
    float fp = length(fwidth(vWPos.xz)) * uRipScale;
    vec3 g = vec3(0.0);
    g += wWave(p, normalize(vec2(0.8, 0.6)), 9.0, 0.10, t, fp);
    g += wWave(p, normalize(vec2(-0.3, 1.0)), 5.3, 0.10, t, fp);
    g += wWave(p, normalize(vec2(1.0, -0.25)), 3.1, 0.09, t, fp);
    g += wWave(p, normalize(vec2(0.45, 0.9)), 1.9, 0.08, t, fp);
    g += wWave(p, normalize(vec2(-0.85, 0.5)), 1.2, 0.06, t, fp);
    vec3 c1 = wChop(p, vec2(0.35, 0.22), 1.1, t, fp), c2 = wChop(p.yx, vec2(-0.3, 0.4), 2.6, t, fp);
    g.xy += (c1.xy * 0.10 + c2.xy * 0.06);
    g.xy *= uRipAmp;
    gH = g.z * uRipScale + (c1.z - 0.5) * 0.3;
    gWN = normalize(vec3(-g.x, 1.0, -g.y));
    // contact foam / wet darkening around piles and hulls
    gFoam = 0.0; gWet = 0.0;
    for (int i = 0; i < 32; i++) {
      vec4 f = uFoamPts[i]; if (f.w <= 0.0) continue;
      float d = length(vWPos.xz - f.xy) - f.z;
      float n = wNoise(vWPos.xz * 5.0 + vec2(uTime * 0.6, -uTime * 0.4)) * 0.6 + wNoise(vWPos.xz * 11.0 - uTime * 0.9) * 0.4;
      float band = 0.10 + 0.22 * f.z + 0.06 * sin(uTime * 2.1 + f.x * 3.0 + f.y);
      gFoam = max(gFoam, f.w * smoothstep(band, band * 0.25, d) * smoothstep(0.35, 0.65, n + 0.35 * smoothstep(band, 0.0, d)));
      gWet = max(gWet, f.w * smoothstep(band * 3.5, 0.0, d));
    }
    gDist = length(vWPos - cameraPosition);
    float df = smoothstep(uNearFar.x, uNearFar.y, gDist);
    vec3 body = mix(uShallow, uDeep, df);
    body *= 1.0 + clamp(gH, -0.4, 0.6) * 0.35;           // crests a touch lighter, troughs darker
    body *= 1.0 - 0.35 * gWet;
    diffuseColor.rgb = mix(body, uFoamCol, gFoam);
  }`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n  roughnessFactor = mix(roughnessFactor, 0.85, gFoam);")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n  normal = normalize((viewMatrix * vec4(mix(gWN, vec3(0.0, 1.0, 0.0), gFoam * 0.7), 0.0)).xyz);")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * uScatter * (1.0 - gFoam * 0.5);")
      .replace("#include <opaque_fragment>", `#include <opaque_fragment>
  {
    vec3 V = normalize(vViewPosition);
    float cosV = clamp(dot(normal, V), 0.0, 1.0);
    float fres = 0.02 + 0.98 * pow(1.0 - cosV, 5.0);
    // soft sky tint, strongest at grazing angles
    gl_FragColor.rgb = mix(gl_FragColor.rgb, uSkyCol, uSkyK * fres * (1.0 - gFoam));
    // subtle blurred planar reflection, tinted by the water so it never reads as a second sky
    if (uReflK > 0.0) {
      vec2 suv = vReflCoord.xy / vReflCoord.w;
      vec3 nV0 = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
      vec2 dist = (normal.xy - nV0.xy) * 0.06;
      vec3 rc = textureLod(tRefl, suv + dist, 2.2).rgb * 0.6 + textureLod(tRefl, suv + dist * 1.8, 3.4).rgb * 0.4;
      rc *= mix(vec3(1.0), uDeep * 3.0, 0.35);
      gl_FragColor.rgb = mix(gl_FragColor.rgb, rc, uReflK * fres * (1.0 - gFoam));
    }
    // sun glints: specular path toward the sun broken into twinkling sparkles on the ripples
    vec3 L = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz);
    vec3 R = reflect(-V, normal);
    float sp = pow(max(dot(R, L), 0.0), uGlintPow);
    float wide = pow(max(dot(R, L), 0.0), uGlintPow * 0.08);
    vec2 sq = vWPos.xz * uRipScale;
    float spark = smoothstep(0.55, 0.9, wNoise(sq * 3.1 + vec2(uTime * 1.3, -uTime * 0.9)) * wNoise(sq * 5.7 - vec2(uTime * 0.7, uTime * 1.1)) * 1.8);
    float far = 1.0 - smoothstep(uNearFar.y, uNearFar.y * 4.0, gDist) * 0.6;
    gl_FragColor.rgb += uSunCol * uGlint * (sp * (0.35 + 1.6 * spark) + wide * 0.01) * far * (1.0 - gFoam);
  }`);
  };
  mat.customProgramCacheKey = () => "water1";
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(...(o.size ?? [700, 700])), mat);
  mesh.rotation.x = -Math.PI / 2; mesh.receiveShadow = true;
  mesh.layers.set(NOINK);
  if (res > 0) attachPlanarReflection(mesh, rt, uni.uTexMat.value, new THREE.PerspectiveCamera());
  return { mesh, mat, uni, rt, update(t: number) { uni.uTime.value = t; } };
}

// ---------------- post-storm sky ----------------
export type StormSkyOpts = {
  top?: THREE.ColorRepresentation; mid?: THREE.ColorRepresentation; bot?: THREE.ColorRepresentation; // dome gradient
  sun?: THREE.ColorRepresentation; sunDir?: THREE.Vector3; sunSize?: number; sunK?: number;           // low sun
  dark?: THREE.ColorRepresentation;   // heavy cloud core (slate)
  shade?: THREE.ColorRepresentation;  // cloud body away from the sun
  lit?: THREE.ColorRepresentation;    // undersides / edges lit by the low sun
  cover?: number;      // 0..1, how overcast the upper sky is (0.7 = heavy)
  gap?: number;        // 0..1, how wide the clear break around the sun near the horizon is
  scale?: number;      // cloud size (1 = default, 2 = twice as large)
  drift?: [number, number]; // cloud drift in dome units per second
  rays?: number;       // strength of the sun rays through the gaps
  radius?: number;
};
/**
 * makeStormSky: dramatic post-storm sky dome (NOINK, fog-free, behind everything). Gradient like makeSky, then a
 * procedural cloud deck projected onto a virtual cloud plane (perspective: big masses overhead, thin streaks at the
 * horizon): heavy slate clouds high up that break into a clear warm gap around a low sun, undersides and edges lit
 * warm by the sun (light marched toward the sun through the deck), silver linings, crepuscular rays through the gaps,
 * soft edges everywhere. Drifts slowly, a pure function of t. Call update(t) every frame; tune through `uni`.
 *   const sky = makeStormSky({ sunDir: SUN_DIR, cover: 0.72, gap: 0.6 }); root.add(sky.mesh);
 *   ... in update(t): sky.update(t);
 */
export function makeStormSky(o: StormSkyOpts = {}) {
  const C = (c: THREE.ColorRepresentation | undefined, d: string) => new THREE.Color(c ?? d);
  const uni = {
    cTop: { value: C(o.top, "#2b3042") }, cMid: { value: C(o.mid, "#8a6f78") }, cBot: { value: C(o.bot, "#ffc58e") },
    cSun: { value: C(o.sun, "#fff0c8") }, uSun: { value: (o.sunDir ?? new THREE.Vector3(0, 0.2, -1)).clone().normalize() },
    uSunSize: { value: o.sunSize ?? 3 }, uSunK: { value: o.sunK ?? 1.8 },
    cDark: { value: C(o.dark, "#262a36") }, cShade: { value: C(o.shade, "#555869") }, cLit: { value: C(o.lit, "#ffb27a") },
    uCover: { value: o.cover ?? 0.7 }, uGap: { value: o.gap ?? 0.6 }, uScale: { value: o.scale ?? 1 },
    uDrift: { value: new THREE.Vector2(...(o.drift ?? [0.012, 0.004])) }, uRays: { value: o.rays ?? 0.6 }, uTime: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: uni,
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform vec3 cTop, cMid, cBot, cSun, uSun, cDark, cShade, cLit; uniform vec2 uDrift;
uniform float uSunSize, uSunK, uCover, uGap, uScale, uRays, uTime; varying vec3 vP;
float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float a = 0.5, s = 0.0; mat2 r = mat2(0.8, -0.6, 0.6, 0.8); for (int i = 0; i < 6; i++) { s += a * n2(p); p = r * p * 2.02 + 3.1; a *= 0.5; } return s; }
float fbm3(vec2 p) { float a = 0.5, s = 0.0; mat2 r = mat2(0.8, -0.6, 0.6, 0.8); for (int i = 0; i < 3; i++) { s += a * n2(p); p = r * p * 2.02 + 3.1; a *= 0.5; } return s / 0.875; }
vec2 cuv(vec3 d) { return d.xz / (max(d.y, 0.0) + 0.16) / uScale; }
// coverage threshold: heavy overhead, opening into a gap around the sun near the horizon
float gapAt(vec3 d) {
  vec2 hs = normalize(uSun.xz), hd = normalize(d.xz + 1e-5);
  float az = acos(clamp(dot(hs, hd), -1.0, 1.0));
  float g = exp(-az * az / (0.55 * uGap + 0.05)) * (1.0 - smoothstep(0.02, 0.42, d.y));
  return g;
}
float gThick, gN;
float dens(vec3 d, bool hq) {
  vec2 p = cuv(d) * 1.7 + uDrift * uTime;
  vec2 w = vec2(fbm3(p * 0.6 + 1.7), fbm3(p * 0.6 - 4.3)) - 0.5;
  float n = (hq ? fbm(p + w * 1.4) : fbm3(p + w * 1.4)) * 0.62 + fbm3(p * 0.3 - w * 0.6 + 9.0) * 0.38;
  float cov = uCover - 0.55 * uGap * gapAt(d) + 0.34 * smoothstep(0.05, 0.3, d.y); // heavier overhead
  float soft = 0.07 + 0.08 * smoothstep(0.35, 0.0, d.y); // softer, hazier near the horizon
  float th = 1.0 - cov * 0.9;
  n = (n - 0.5) * 1.9 + 0.5; gN = n; // widen the fbm's narrow value range so cover maps to real coverage
  float dn = smoothstep(th - soft * 0.3, th + soft, n);
  gThick = clamp((n - th) / 0.55, 0.0, 1.0) * smoothstep(-0.01, 0.07, d.y);
  return dn * smoothstep(-0.01, 0.07, d.y);
}
void main() {
  vec3 d = normalize(vP); float y = clamp(d.y, -0.2, 1.0);
  vec3 sky = mix(cBot, cMid, smoothstep(-0.02, 0.2, y));
  sky = mix(sky, cTop, smoothstep(0.07, 0.4, y));
  float s = max(dot(d, uSun), 0.0);
  vec3 glow = cSun * uSunK * (pow(s, 10.0) * 0.3 + pow(s, 60.0) * 0.6);
  float disk = smoothstep(1.0 - uSunSize * 0.02, 1.0 - uSunSize * 0.015, s) * 2.0 * uSunK;
  sky += glow;

  float D = dens(d, true); float T = gThick;
  // light from the sun: march toward it through the deck (a short 2D march along the cloud plane)
  vec3 toS = normalize(mix(d, uSun, 0.06));
  float occ = 0.0;
  for (int i = 1; i <= 4; i++) { vec3 q = normalize(d + normalize(uSun - d) * 0.012 * float(i)); occ += dens(q, false); }
  float light = exp(-occ * 1.4);
  float nearSun = pow(s, 7.0);
  float horizonLit = 1.0 - smoothstep(0.0, 0.5, d.y); // low sun lights the lower layers best
  // billow shading: tops catch the grey sky light, undersides catch the warm low sun, cores stay heavy and dark
  float e = 0.018;
  // compare the raw noise (same low quality, no height-dependent threshold) so only the cloud shape counts
  dens(d, false); float n0 = gN;
  dens(normalize(d + vec3(0.0, e, 0.0)), false); float nUp = gN;
  dens(normalize(d - vec3(0.0, e, 0.0)), false); float nDn = gN;
  float top = smoothstep(0.02, 0.12, n0 - nUp), under = smoothstep(0.02, 0.12, n0 - nDn);
  vec3 body = mix(cShade, cDark, smoothstep(0.0, 0.55, T) * (1.0 - 0.35 * horizonLit));
  body = mix(body, cShade * 1.35, top * 0.6);
  vec3 litC = cLit * (0.5 + 1.8 * nearSun);
  float sunSide = max(nearSun, horizonLit * horizonLit * 0.6);
  float warm = clamp((light * 0.9 + under * 0.7) * (0.06 + 0.94 * sunSide), 0.0, 1.0);
  vec3 cloud = mix(body, litC, warm);
  float rim = smoothstep(0.0, 0.25, D) * (1.0 - smoothstep(0.25, 0.7, D)) * light;
  cloud += cSun * rim * (0.15 + 2.2 * pow(s, 8.0));
  cloud = mix(cloud, cBot, (1.0 - smoothstep(0.0, 0.12, d.y)) * 0.55); // haze toward the horizon
  vec3 c = mix(sky + disk * (1.0 - D), cloud, D * 0.97);

  // crepuscular rays: average openness along the path toward the sun
  float open = 0.0;
  for (int i = 0; i < 10; i++) { vec3 q = normalize(mix(d, uSun, (float(i) + 0.5) / 10.0)); open += 1.0 - dens(q, false); }
  open /= 10.0;
  float fall = pow(s, 3.5) * smoothstep(0.0, 0.05, d.y + 0.02) * (1.0 - 0.6 * smoothstep(0.1, 0.35, d.y));
  c += cSun * uRays * fall * smoothstep(0.25, 0.85, open) * 0.55 * (1.0 - 0.5 * D);
  gl_FragColor = vec4(c, 1.0);
}`,
    side: THREE.BackSide, depthWrite: false, fog: false,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(o.radius ?? 480, 64, 32), mat);
  mesh.layers.set(NOINK); mesh.renderOrder = -1;
  return { mesh, mat, uni, update(t: number) { uni.uTime.value = t; } };
}
