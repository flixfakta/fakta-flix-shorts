// Proof adegan jembatan versi Galih (bos 2026-12-27): grammar referensi
// diterapkan ke tokoh/cerita kita sendiri — kamera terbang/orbit, set
// sungai-jembatan berlapis, siang terang matahari hangat, caption kecil
// 1 kata di ~75% frame. 18 detik, 6 shot x 90 frame.
export const JEMBATAN_FRAMES = 540;
const WORDS: [number, string][] = [
  [0, "jembatan"], [30, "baru"], [58, "diresmikan"],
  [92, "srek"], [122, "srek"], [152, "srek"],
  [182, "warga"], [214, "diam"], [244, "semua"],
  [272, "potongannya"], [314, "ringan"],
  [362, "ini"], [398, "busa!"],
  [452, "bukan"], [492, "beton."],
];
export const jembatanCaptionAt = (f: number): string => {
  let w = "";
  for (const [s, t] of WORDS) if (f >= s) w = t;
  return w;
};
const WHIPS = [90, 180, 270, 360, 450];
export const jembatanWhipAt = (f: number): number => {
  for (const c of WHIPS) { const d = Math.abs(f - c); if (d <= 5) return 1 - d / 5; }
  return 0;
};
