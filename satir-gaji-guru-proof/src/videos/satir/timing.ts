// Measured from bos VO 2026-12-25 (faster-whisper small, word timestamps;
// timing.json). VO file 75.65s, last script word 'mengajar' ends 75.54s;
// no 'terima kasih' tail exists in the file (whisper + waveform checked),
// so nothing to cut. Hook sentence ends 2.90s, 'nanti orang Jawa' ends 6.24s.
export const SENT_START = [0, 100, 211, 302, 506, 699, 991, 1108, 1280, 1370, 1486, 1669, 1774, 1935, 2173];
export const CHUNK_START = [[0, 27], [100, 155], [211, 253], [302, 334, 378, 425, 463], [506, 568, 625], [699, 748, 796, 841, 877, 914, 946], [991, 1009, 1033], [1108, 1151, 1211, 1245], [1280, 1305, 1329], [1370, 1396, 1417, 1446], [1486, 1527, 1572], [1669, 1685, 1706], [1774, 1797, 1830, 1866, 1895], [1935, 1960, 1995, 2046, 2069, 2098, 2127], [2173, 2216]];
export const TOTAL_FRAMES = 2303;
