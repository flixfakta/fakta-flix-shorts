// "Gaji Guru Katanya Naik, Amplopnya Kosong Melayang" — rombak pola
// paradoks fisik (Garis Pustaka): amplop kosong melayang, ditangkap,
// ditimbang lawan kapur. Timing measured from bos VO (timingRombak.ts).
export const FPS = 30;
import { SENT_START, CHUNK_START, TOTAL_FRAMES } from "./timingRombak";
export const SENTENCES = [
  "Hari ini Bu Tini menerima amplop kenaikan gaji di depan sekolah.",
  "Amplopnya melayang tertiup angin, karena isinya kosong.",
  "Aku menangkapnya sebelum terbang ke atap.",
  "Kolom besarannya kosong, kolom tanggalnya kosong, yang terisi cuma kata nanti, nantinya orang Jawa.",
  "Bu Tini membetulkan ucapanku, bukan naik gaji, Galih, baru katanya mau naik.",
  "Pak Hendra datang membawa teh, membaca pantunnya, beli semangka di hari Rabu, makan bersama di atas papan, selamat Hari Guru untuk Bapak dan Ibu, saatnya nanti kita naikin gaji guru.",
  "Semua bertepuk tangan, tetapi Dimas mengangkat tangan, Pak, kalau gajinya naik, kenapa amplopnya bisa terbang?",
  "Semua langsung diam.",
  "Pak Hendra berkata tenang, ini proses, sambil mundur, tehnya tumpah.",
  "Bu Tini menaruh amplop itu di timbangan, jarumnya tidak bergerak.",
  "Ia menaruh sebatang kapur, kapurnya lebih berat daripada kenaikan gajinya.",
  "Kata Pak Hendra, kenaikan menunggu uang negara selamat dari koruptor.",
  "Bu Tini mengangguk, berarti gaji saya menunggu malingnya tertangkap dulu.",
  "Anak-anak lalu mengisi amplop kosong itu dengan bekal dan patungan warga, sampai amplopnya jatuh ke meja karena berat.",
  "Besok pagi Bu Tini mengajar paling awal, di papan tertulis besar, mbesok kami tetap mengajar.",
];
export const TOTAL = TOTAL_FRAMES;
/** Full-script captions rotating 2-5 word chunks verbatim, punch word *. */
export const CAPTION_CHUNKS: string[][] = [
  ["HARI INI *BU TINI*", "MENERIMA *AMPLOP* KENAIKAN", "*GAJI* DI DEPAN SEKOLAH."],
  ["AMPLOPNYA *MELAYANG*", "TERTIUP *ANGIN*,", "KARENA ISINYA *KOSONG*."],
  ["AKU *MENANGKAPNYA*", "SEBELUM TERBANG KE *ATAP*."],
  ["KOLOM BESARANNYA *KOSONG*,", "KOLOM TANGGALNYA *KOSONG*,", "YANG TERISI CUMA KATA", "*NANTI*,", "*NANTINYA* ORANG JAWA."],
  ["BU TINI MEMBETULKAN UCAPANKU,", "*BUKAN* NAIK GAJI, GALIH,", "BARU *KATANYA* MAU NAIK."],
  ["PAK HENDRA DATANG MEMBAWA *TEH*,", "MEMBACA *PANTUNNYA*,", "BELI *SEMANGKA* DI HARI RABU,", "MAKAN BERSAMA DI ATAS PAPAN,", "SELAMAT *HARI GURU*", "UNTUK BAPAK DAN IBU,", "SAATNYA *NANTI* KITA", "NAIKIN *GAJI GURU*."],
  ["SEMUA *BERTEPUK TANGAN*,", "TETAPI *DIMAS* MENGANGKAT TANGAN,", "PAK, KALAU GAJINYA *NAIK*,", "KENAPA AMPLOPNYA BISA *TERBANG*?"],
  ["SEMUA LANGSUNG *DIAM*."],
  ["PAK HENDRA BERKATA", "*TENANG*, INI PROSES,", "SAMBIL *MUNDUR*,", "TEHNYA *TUMPAH*."],
  ["BU TINI MENARUH *AMPLOP* ITU", "DI *TIMBANGAN*,", "*JARUM*NYA TIDAK BERGERAK."],
  ["IA MENARUH SEBATANG *KAPUR*,", "KAPURNYA LEBIH *BERAT*", "DARIPADA *KENAIKAN* GAJINYA."],
  ["KATA PAK HENDRA,", "*KENAIKAN* MENUNGGU", "*UANG NEGARA* SELAMAT", "DARI *KORUPTOR*."],
  ["BU TINI *MENGANGGUK*,", "BERARTI *GAJI* SAYA", "MENUNGGU *MALINGNYA*", "*TERTANGKAP* DULU."],
  ["ANAK-ANAK LALU", "*MENGISI* AMPLOP KOSONG ITU", "DENGAN *BEKAL*", "DAN *PATUNGAN* WARGA,", "SAMPAI AMPLOPNYA *JATUH*", "KE *MEJA* KARENA BERAT."],
  ["BESOK PAGI BU TINI", "*MENGAJAR* PALING AWAL,", "DI PAPAN TERTULIS *BESAR*,", "*MBESOK* KAMI TETAP MENGAJAR."],
];
export const sentenceAt = (f: number) => {
  let si = 0;
  for (let i = 0; i < SENT_START.length; i++) if (f >= SENT_START[i]) si = i;
  return si;
};
export const sentenceLocal = (f: number) => f - SENT_START[sentenceAt(f)];
export const sentenceDur = (si: number) =>
  (si + 1 < SENT_START.length ? SENT_START[si + 1] : TOTAL) - SENT_START[si];
export const captionAt = (f: number): string => {
  const si = sentenceAt(f);
  const starts = CHUNK_START[si];
  let ci = 0;
  for (let i = 0; i < starts.length; i++) if (f >= starts[i]) ci = i;
  return CAPTION_CHUNKS[si][ci];
};
