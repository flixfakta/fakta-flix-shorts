// Build what no free model covers: vessels, columns, posts, awnings, walls, small scatter. At their size in the
// frame, simple shapes with a real texture, an ink outline and good light read as well as a scanned model.
// Example of a whole location built this way where CC0 had nothing (Roman insulae, amphorae, awnings): worlds/rome.ts.
import * as THREE from "three";
import { NOINK } from "./ink";

/** Scale a geometry's UVs so a texture tiles every `tile` meters on a w x h face (one texture, many wall sizes). */
export function uvTile(g: THREE.BufferGeometry, w: number, h: number, tile: number) {
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / tile, (uv.getY(i) * h) / tile);
  uv.needsUpdate = true;
  return g;
}

/** A turned object from a side profile [[radius, y], ...] bottom to top, in meters: amphora, vase, pot, column,
 *  baluster, bottle, lamp post, tree trunk. `handles`: loop handles as [[x, y], ...] curve points on one side. */
export function lathe(profile: [number, number][], mat: THREE.Material, opts: { segments?: number; handles?: [number, number][]; handleR?: number } = {}) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), opts.segments ?? 24), mat);
  g.add(body);
  if (opts.handles) {
    const c = new THREE.CatmullRomCurve3(opts.handles.map(([x, y]) => new THREE.Vector3(x, y, 0)));
    const hg = new THREE.TubeGeometry(c, 12, opts.handleR ?? 0.018, 6, false);
    for (const s of [1, -1]) { const h = new THREE.Mesh(hg, mat); h.scale.x = s; g.add(h); }
  }
  g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return g;
}

/** Ready profiles for lathe(), unit height 1 m: scale the group to the size you need. */
export const PROFILES: Record<string, [number, number][]> = {
  amphora: [[0, 0], [0.03, 0.02], [0.05, 0.09], [0.09, 0.2], [0.145, 0.36], [0.173, 0.53], [0.168, 0.64], [0.136, 0.73], [0.068, 0.78], [0.055, 0.84], [0.055, 0.95], [0.068, 0.97], [0.064, 1], [0, 1]],
  pot: [[0, 0], [0.16, 0], [0.2, 0.08], [0.26, 0.35], [0.27, 0.55], [0.22, 0.85], [0.18, 0.92], [0.2, 1], [0, 1]],
  vase: [[0, 0], [0.12, 0], [0.13, 0.05], [0.22, 0.3], [0.2, 0.55], [0.09, 0.78], [0.08, 0.9], [0.12, 1], [0, 1]],
  column: [[0, 0], [0.5, 0], [0.5, 0.04], [0.42, 0.06], [0.36, 0.1], [0.32, 0.9], [0.4, 0.94], [0.5, 0.96], [0.5, 1], [0, 1]],
  bottle: [[0, 0], [0.09, 0], [0.1, 0.03], [0.1, 0.6], [0.04, 0.75], [0.03, 0.95], [0.035, 1], [0, 1]],
};
export const AMPHORA_HANDLES: [number, number][] = [[0.045, 0.91], [0.13, 0.93], [0.145, 0.84], [0.127, 0.73]];

/** A cloth awning that sags between two bars: w x d meters, `sag` meters at the middle, stripes via a canvas map. */
export function awning(w: number, d: number, sag: number, mat: THREE.Material) {
  const g = new THREE.PlaneGeometry(w, d, 16, 6);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / w + 0.5;
    p.setZ(i, -Math.sin(u * Math.PI) * sag);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.rotation.x = -Math.PI / 2;
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

/** Many small things on the ground (straw, pebbles, leaves, grain, litter) as one instanced mesh. Marked NOINK:
 *  ink outlines on tiny bits turn them into black needles. `at(i)` returns [x, z, yaw, scale] for instance i. */
export function scatter(geo: THREE.BufferGeometry, mat: THREE.Material, count: number, at: (i: number) => [number, number, number, number], y = 0.005) {
  const im = new THREE.InstancedMesh(geo, mat, count);
  const o = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const [x, z, yaw, s] = at(i);
    o.position.set(x, y, z); o.rotation.set(0, yaw, 0); o.scale.setScalar(s); o.updateMatrix();
    im.setMatrixAt(i, o.matrix);
  }
  im.receiveShadow = true;
  im.layers.set(NOINK);
  return im;
}
