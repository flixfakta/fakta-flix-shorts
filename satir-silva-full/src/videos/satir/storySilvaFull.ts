// Full Silva grammar proof (bos 2026-12-27 "Nice ini lebih baik, coba full
// render tapi tangan jangan angkat angkat mulu"): caption kecil 1 kata,
// timing kata terukur whisper-raw.json, teks naskah verbatim.
export const FULL_FRAMES = 2368;
const WORDS: [number, string][] = [[0, "SILVA"], [19, "SUDAH"], [26, "TIDAK"], [32, "BISA"], [41, "SEKOLAH"], [52, "LAGI"], [98, "YANG"], [103, "DIUMUMKAN"], [119, "APARAT"], [130, "JUSTRU"], [155, "JADWAL"], [168, "UJIAN"], [178, "EMPAT"], [185, "TERDAKWA"], [198, "ANAK"], [230, "HAK"], [250, "PENDIDIKAN"], [262, "ANAK"], [273, "MEMANG"], [295, "DILINDUNGI"], [308, "UNDANG-UNDANG"], [344, "YANG"], [362, "MELUKAI"], [372, "PUBLIK"], [383, "ADALAH"], [392, "URUTANNYA"], [440, "JADWAL"], [461, "UJIAN"], [473, "TERDENGAR"], [491, "SEBELUM"], [505, "KEADILAN"], [518, "TERASA"], [528, "JELAS"], [581, "SETELAH"], [600, "PUBLIK"], [608, "MARAH"], [622, "DAN"], [634, "MASSA"], [640, "TURUN"], [671, "UJIAN"], [678, "ITU"], [683, "DI-LARANG"], [695, "DAN"], [708, "STATUS"], [719, "SISWA"], [728, "MEREKA"], [736, "DICABUT"], [780, "SEORANG"], [800, "IBU"], [806, "BERTANYA"], [839, "KALAU"], [856, "TIDAK"], [863, "VIRAL"], [894, "APAKAH"], [907, "KEPUTUSAN"], [922, "BERUBAH"], [934, "SECEPAT"], [944, "INI?"], [1001, "KAPOL-RESTA-"], [1024, "MALANG"], [1036, "KOTA"], [1043, "DICOPOT"], [1057, "DUA"], [1062, "HARI"], [1068, "KEMUDIAN"], [1101, "LALU"], [1111, "DI-DEMOSI"], [1124, "LIMA"], [1133, "TAHUN"], [1159, "KAPOL-RES"], [1183, "MALANG"], [1202, "DI-DEMOSI"], [1217, "TUJUH"], [1224, "TAHUN"], [1259, "SANKSI"], [1273, "DIUMUMKAN"], [1310, "BANDING"], [1326, "PUN"], [1333, "DIAJUKAN"], [1379, "SIDANGNYA"], [1395, "DIPINDAH"], [1406, "DARI"], [1412, "MALANG"], [1421, "KE"], [1429, "SURABAYA"], [1438, "DEMI"], [1454, "KEAMANAN"], [1502, "PEMERIKSAANNYA"], [1521, "TERTUTUP"], [1537, "KARENA"], [1558, "TERDAKWA"], [1573, "MASIH"], [1579, "ANAK"], [1609, "DAN"], [1611, "ITU"], [1617, "MEMANG"], [1621, "ATURAN"], [1650, "TAPI"], [1670, "KEADILAN"], [1683, "UNTUK"], [1690, "SILVA"], [1718, "JANGAN"], [1727, "IKUT"], [1734, "TERTUTUP"], [1782, "PUTUSAN"], [1796, "TUJUH"], [1802, "JANUARI"], [1816, "DUA"], [1821, "RIBU"], [1827, "DUA"], [1832, "PULUH"], [1838, "TUJUH"], [1843, "DIBUKA"], [1869, "UNTUK"], [1875, "UMUM"], [1915, "DI"], [1924, "SITULAH"], [1933, "APARAT"], [1942, "BENAR-BENAR"], [1969, "DI-UJI"], [2005, "BUKAN"], [2016, "SOAL"], [2024, "JADWAL"], [2032, "UJIAN"], [2072, "MELAINKAN"], [2085, "KEBERANIAN"], [2099, "MEMBUKA"], [2115, "KEBENARAN"], [2168, "SATU"], [2185, "KURSI"], [2194, "DI"], [2206, "KELAS"], [2218, "AKAN"], [2231, "TETAP"], [2240, "KOSONG"], [2273, "JANGAN"], [2287, "BIARKAN"], [2295, "KEADILAN"], [2312, "IKUT"], [2318, "KOSONG"]];
export const fullCaptionAt = (f: number): string => {
  if (f > 2345) return "";
  let w = "";
  for (const [s, t] of WORDS) if (f >= s) w = t;
  return w;
};
// whip pan di transisi lokasi/shot besar
const WHIPS = [98,230,344,461,581,671,780,856,1001,1068,1159,1259,1379,1502,1650,1782,1915,2005,2168,2273];
export const fullWhipAt = (f: number): number => {
  for (const c of WHIPS) { const d = Math.abs(f - c); if (d <= 5) return 1 - d / 5; }
  return 0;
};
