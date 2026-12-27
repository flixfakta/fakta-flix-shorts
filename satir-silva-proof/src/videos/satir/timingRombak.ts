// Measured from bos VO rombak 2026-12-25 19:25 WIB (faster-whisper small,
// word timestamps; timing.json). VO file 77.58s, last script word
// 'mengajar' ends 77.50s, waveform last loud sample 77.53s — the
// auto-transcript 'terima kasih' tail does NOT exist in the file, nothing
// to cut. Hook: amplop melayang at 4.48s (f134), kosong at 7.47s (f224).
export const SENT_START = [0, 134, 257, 329, 551, 718, 1076, 1276, 1313, 1444, 1556, 1691, 1814, 1967, 2152];
export const CHUNK_START = [
  [0, 49, 85],
  [134, 176, 205],
  [257, 283],
  [329, 381, 430, 464, 502],
  [551, 607, 659],
  [718, 764, 800, 856, 919, 947, 997, 1027],
  [1076, 1119, 1172, 1225],
  [1276],
  [1313, 1330, 1378, 1407],
  [1444, 1480, 1509],
  [1556, 1603, 1640],
  [1691, 1724, 1742, 1771],
  [1814, 1853, 1890, 1923],
  [1967, 1988, 2020, 2039, 2072, 2104],
  [2152, 2187, 2229, 2272],
];
export const TOTAL_FRAMES = 2361; // VO 2325f + 36f held ending
