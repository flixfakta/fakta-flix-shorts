// Proof satu adegan Silva (bos 2026-12-27 "Oke"): beat publik marah ->
// ujian dilarang -> ibu bertanya (kalimat 5-6, global f581-1001).
// Timing kata terukur whisper-raw.json, caption 1 kata kecil.
export const PROOF_FRAMES = 450; // 15,0 dtk, global f581..1030
export const PROOF_OFFSET = 581;
const WORDS: [number, string][] = [
  [0, "SETELAH"], [19, "PUBLIK"], [27, "MARAH"], [40, "DAN"], [53, "MASSA"],
  [59, "TURUN"], [90, "UJIAN"], [97, "ITU"], [102, "DILARANG"], [115, "DAN"],
  [127, "STATUS"], [139, "SISWA"], [147, "MEREKA"], [155, "DICABUT"],
  [199, "SEORANG"], [219, "IBU"], [227, "BERTANYA"], [258, "KALAU"],
  [275, "TIDAK"], [282, "VIRAL"], [313, "APAKAH"], [326, "KEPUTUSAN"],
  [341, "BERUBAH"], [353, "SECEPAT"], [363, "INI?"],
];
export const proofCaptionAt = (f: number): string => {
  if (f > 392) return "";
  let w = WORDS[0][1];
  for (const [s, t] of WORDS) if (f >= s) w = t;
  return w;
};
// whip pan antar lokasi: 90 jalan->pers, 198 pers->jalan, 268 medium->close ibu
export const whipAt = (f: number): number => {
  for (const c of [90, 198, 268]) {
    const d = Math.abs(f - c);
    if (d <= 5) return 1 - d / 5;
  }
  return 0;
};
