// "Gaji Guru Katanya Naik, Tanggalnya Nanti Orang Jawa" — satire episode 2.
// Facts checked 2026-12-25: pantun + "nantinya orang Jawa" spoken at Hari
// Guru Nasional 26 Nov 2026, no amount/date announced. Timing measured
// from bos VO (timing.ts / timing.json).
export const FPS = 30;
import { SENT_START, CHUNK_START, TOTAL_FRAMES } from "./timing";
export const SENTENCE_FRAMES = 120;
export const SENTENCES = [
  "Gaji Bu Tini katanya mau naik.",
  "Tanggalnya ditulis nanti, nantinya orang Jawa.",
  "Aku masuk sekolah, mengendus bau kapur.",
  "Kalendernya penuh coretan tiga puluh hari, pengumuman kenaikan kosong, besarannya kosong, tanggalnya kosong.",
  "Bu Tini membetulkan ucapanku, bukan naik gaji, Galih, baru katanya mau naik.",
  "Ia membaca pantunnya, beli semangka di hari Rabu, makan bersama di atas papan, selamat Hari Guru untuk Bapak dan Ibu, saatnya nanti kita naikin gaji guru.",
  "Bu Tini menunjuk kata nanti, nanti itu tanggal berapa?",
  "Pak Hendra membawa teh, tenang, ini proses, katanya sambil mundur, tehnya tumpah.",
  "Kenaikan itu menunggu uang negara selamat dari koruptor.",
  "Berarti gaji saya menunggu malingnya tertangkap dulu, kata Bu Tini.",
  "Ia tetap mengajar, coretan bertambah, besok, lusa, mbesok.",
  "Anak-anak tidak bisa belajar membaca nanti orang Jawa, katanya.",
  "Warga lalu membuat kalender baru, bekal bergilir, antar jemput, perbaikan atap.",
  "Kolom tanggal kenaikan tetap kosong, Bu Tini melingkari hari ini, kalau nanti tidak punya tanggal, warga memberi tanggal untuk saling menjaga.",
  "Besok pagi tertulis besar, mbesok kami tetap mengajar."
];
export const TOTAL = TOTAL_FRAMES;
/** Full-script captions rotating 2-5 word chunks verbatim, punch word *. */
export const CAPTION_CHUNKS: string[][] = [
  [
    "GAJI *BU TINI*",
    "KATANYA MAU *NAIK*."
  ],
  [
    "TANGGALNYA DITULIS *NANTI*,",
    "*NANTINYA* ORANG JAWA."
  ],
  [
    "AKU MASUK *SEKOLAH*,",
    "MENGENDUS *BAU KAPUR*."
  ],
  [
    "KALENDERNYA PENUH CORETAN",
    "*TIGA PULUH* HARI,",
    "PENGUMUMAN KENAIKAN *KOSONG*,",
    "BESARANNYA *KOSONG*,",
    "TANGGALNYA *KOSONG*."
  ],
  [
    "BU TINI MEMBETULKAN UCAPANKU,",
    "*BUKAN* NAIK GAJI, GALIH,",
    "BARU *KATANYA* MAU NAIK."
  ],
  [
    "IA MEMBACA *PANTUNNYA*,",
    "BELI *SEMANGKA* DI HARI RABU,",
    "MAKAN BERSAMA DI ATAS PAPAN,",
    "SELAMAT *HARI GURU*",
    "UNTUK BAPAK DAN IBU,",
    "SAATNYA *NANTI* KITA",
    "NAIKIN *GAJI GURU*."
  ],
  [
    "BU TINI MENUNJUK",
    "KATA *NANTI*,",
    "*NANTI* ITU TANGGAL BERAPA?"
  ],
  [
    "PAK HENDRA MEMBAWA *TEH*,",
    "TENANG, INI *PROSES*,",
    "KATANYA SAMBIL *MUNDUR*,",
    "TEHNYA *TUMPAH*."
  ],
  [
    "KENAIKAN ITU MENUNGGU",
    "UANG NEGARA *SELAMAT*",
    "DARI *KORUPTOR*."
  ],
  [
    "BERARTI GAJI SAYA",
    "MENUNGGU *MALINGNYA*",
    "TERTANGKAP DULU,",
    "KATA *BU TINI*."
  ],
  [
    "IA TETAP *MENGAJAR*,",
    "CORETAN BERTAMBAH,",
    "BESOK, LUSA, *MBESOK*."
  ],
  [
    "ANAK-ANAK TIDAK BISA",
    "BELAJAR MEMBACA",
    "*NANTI* ORANG JAWA, KATANYA."
  ],
  [
    "WARGA LALU MEMBUAT",
    "*KALENDER BARU*,",
    "BEKAL BERGILIR,",
    "ANTAR JEMPUT,",
    "PERBAIKAN *ATAP*."
  ],
  [
    "KOLOM TANGGAL KENAIKAN",
    "TETAP *KOSONG*,",
    "BU TINI MELINGKARI *HARI INI*,",
    "KALAU *NANTI* TIDAK",
    "PUNYA TANGGAL,",
    "WARGA MEMBERI TANGGAL",
    "UNTUK *SALING MENJAGA*."
  ],
  [
    "BESOK PAGI TERTULIS *BESAR*,",
    "*MBESOK* KAMI TETAP MENGAJAR."
  ]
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
