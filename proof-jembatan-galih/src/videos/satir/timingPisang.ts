// Measured from bos VO pohon pisang 2026-12-25 22:13 WIB (faster-whisper
// small, word timestamps; timing.json). VO 65.29s, hook sentence 1 ends
// 2.26s, last script word ends 65.04s, waveform last loud sample 65.17s —
// auto-transcript 'terima kasih' tail does NOT exist in file, nothing cut.
export const SENT_START = [0, 92, 170, 525, 742, 997, 1123, 1151, 1369, 1582, 1729, 1876];
export const CHUNK_START = [[0, 31, 50], [92, 115, 134], [170, 189, 212, 226, 257, 279, 304, 319, 330, 359, 391, 409, 417, 429, 452, 467, 479], [525, 545, 565, 589, 607, 622, 653, 678, 700, 723], [742, 784, 799, 823, 874, 913, 930, 956], [997, 1021, 1048, 1072, 1088], [1123, 1144], [1151, 1187, 1215, 1232, 1271, 1302, 1319], [1369, 1387, 1408, 1430, 1447, 1471, 1507, 1531, 1546], [1582, 1601, 1615, 1653, 1678, 1690, 1699], [1729, 1758, 1774, 1801, 1823, 1832], [1876, 1893, 1918, 1931, 1940]];
export const TOTAL_FRAMES = 1995; // VO + 36f held ending
