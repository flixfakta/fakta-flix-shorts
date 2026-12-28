// Motion blur by subframes (180 deg shutter). The camera in these shorts glides fast: near hangers, rails and chains
// cross 50-100 px per frame, and without blur they strobe, which reads as flicker. scripts/render-mb.mjs renders each
// frame N times at times f + offset (N from the camera's screen speed, neighbouring samples <= STEP px apart) and
// averages them. N = 1 when the camera is slow, so still shots cost nothing extra.
// The plan is a pure function of the frame, so the render script (Node) and the composition (browser) agree on it.
import * as THREE from "three";
import { getInputProps } from "remotion";
import { CAMS, SHOTS, camAt, shotAt } from "./story";

export const SHUTTER = 0.5; // frames the shutter stays open (180 deg)
export const STEP = 2; // px between neighbouring subframes on screen
export const LEVELS = [1, 2, 3, 4, 6, 8, 12, 16]; // allowed subframe counts (fewer render batches)

const W = 1080, H = 1920;
const cam = new THREE.PerspectiveCamera(40, W / H, 0.2, 1500);
const fw = new THREE.Vector3(), rt = new THREE.Vector3(), up = new THREE.Vector3(), p = new THREE.Vector3();

const place = (id: number, f: number) => {
  const c = camAt(id, f);
  cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
  cam.fov = c.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  return c;
};

/** fastest screen speed (px per frame, 1080x1920) of a grid of points at 0.5x / 1x / 2x the look distance */
export const screenSpeed = (id: number, f: number) => {
  const c = place(id, f);
  cam.getWorldDirection(fw);
  rt.crossVectors(fw, cam.up).normalize(); up.crossVectors(rt, fw);
  const L = Math.hypot(c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]);
  const pts: THREE.Vector3[] = [];
  for (const k of [0.5, 1, 2]) for (const sx of [-1, 0, 1]) for (const sy of [-1, 0, 1]) {
    const d = L * k, hh = Math.tan((c.fov * Math.PI) / 360) * d;
    pts.push(cam.position.clone().addScaledVector(fw, d).addScaledVector(rt, sx * hh * 0.5).addScaledVector(up, sy * hh * 0.9));
  }
  const a = pts.map((q) => p.copy(q).project(cam).clone());
  place(id, f + SHUTTER);
  let m = 0;
  pts.forEach((q, i) => { p.copy(q).project(cam); m = Math.max(m, Math.hypot((p.x - a[i].x) * W / 2, (p.y - a[i].y) * H / 2)); });
  return m / SHUTTER; // px per frame
};

/** cut-free time window around frame f inside shot id: [from, to) (subframes never cross a cut or a shot change) */
const cutWindow = (id: number, f: number): [number, number] => {
  const s = SHOTS[id - 1];
  let a = s.a, b = s.b;
  for (const k of CAMS[id]) if (k.cut) { if (k.f <= f) a = Math.max(a, k.f); else b = Math.min(b, k.f); }
  return [a, b];
};

/** subframe count for frame f (id = shot; default: the shot on screen at f) */
export const samplesAt = (f: number, id = shotAt(f).id) => {
  const [a, b] = cutWindow(id, f);
  if (f + 1 >= b || f <= a) return 1; // frame next to a cut: keep it sharp, the cut itself must not smear
  const v = screenSpeed(id, f), need = Math.ceil((v * SHUTTER) / STEP) + 1;
  if (v > 400) return 1; // a jump, not a glide
  return LEVELS.find((n) => n >= need) ?? LEVELS[LEVELS.length - 1];
};

/** time for subframe k of n at frame f, kept inside the cut-free window */
export const subTime = (id: number, f: number, k: number, n: number) => {
  if (n <= 1) return f;
  const [a, b] = cutWindow(id, f), t = f + (k / (n - 1) - 0.5) * SHUTTER;
  return Math.min(b - 1e-3, Math.max(a, t));
};

/** inputProps { mb: { k } } – which subframe this render pass draws (absent = plain render) */
export const mbPass = (): number | null => {
  const m = (getInputProps() as { mb?: { k?: number } }).mb;
  return m && typeof m.k === "number" ? m.k : null;
};

/** the time the composition should draw at integer frame f (motion-blur pass or plain) */
export const drawTime = (id: number, f: number, planId?: number) => {
  const k = mbPass();
  if (k === null) return f;
  const n = samplesAt(f, planId);
  return subTime(id, f, k % n, n);
};
