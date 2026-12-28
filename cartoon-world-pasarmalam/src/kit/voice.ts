// Lip-sync data from tools/visemes.py (public/voice/visemes.json). Load once before the first frame with
// loadVisemes() inside the world's asset promise, then visemeAt(t) per frame. Without the file the mouth stays shut.
import { staticFile } from "remotion";
import type { Viseme } from "./heroWorlds";

type Data = { fps: number; vis: string; amp: number[] };
let data: Data | null = null;

export async function loadVisemes(file = "voice/visemes.json") {
  try { data = await (await fetch(staticFile(file))).json(); } catch { data = null; }
  return data;
}

/** mouth shape and loudness (0..1) at time t in seconds of the voice track (t = shot start + local time) */
export function visemeAt(t: number): { vis: Viseme; amp: number } {
  if (!data) return { vis: "_", amp: 0 };
  const f = Math.max(0, Math.floor(t * data.fps));
  return { vis: (data.vis[f] ?? "_") as Viseme, amp: data.amp[f] ?? 0 };
}
