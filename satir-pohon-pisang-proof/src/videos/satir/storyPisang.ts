// "Jalan Katanya Sudah Diperbaiki, Kami Panen Pisang di Tengahnya" —
// satir pohon pisang, prinsip Garis Pustaka: satu aksi per shot, tokoh
// besar, kamera diam push pelan, potong cepat reaksi. Timing VO terukur.
import { SENT_START, CHUNK_START, TOTAL_FRAMES } from "./timingPisang";
export const SENTENCES = [
  "Jalan ini katanya sudah diperbaiki.",
  "Kemarin kami panen pisang di tengahnya.",
  "Pagi ini aku mengendus bau tanah basah, lubangnya sudah tiga bulan menganga di depan warung Bu Sari, jadi aku dan Dimas menanam pohon pisang di tengah jalan, supaya motor tidak masuk lubang lagi.",
  "Motor pertama menghindar ke kiri, motor kedua menghindar ke kanan, yang ketiga berhenti lalu memotret pisangnya sambil tertawa.",
  "Pak Hendra datang membawa teh, berkata tenang, ini proses, sambil mundur selangkah, tehnya tumpah.",
  "Dimas mengangkat tangan, Pak, ini jalan atau kebun?",
  "Semua langsung diam.",
  "Pak Hendra tertawa, lalu mobilnya lewat pelan-pelan, dan rodanya nyangkut di lubang sebelahnya.",
  "Ia turun masih memegang teh, menatap pisang itu, lalu berkata, prosesnya kita percepat hari ini.",
  "Sore itu warga mengurug lubang bersama, pohon pisangnya kami pindah ke pinggir jalan.",
  "Besok pagi motor lewat lurus, pisangnya berbuah di tempat yang benar.",
  "Lubangnya sudah ditutup, jangan ditanam lagi di tengah jalan."
];
export const TOTAL = TOTAL_FRAMES;
/** Caption gaya-diorama-3d: full script verbatim, chunk 1-2 kata
 *  HURUF KAPITAL saja (tanpa ganti warna, tanpa pop), timing kata VO. */
export const CAPTION_CHUNKS: string[][] = [
  ["JALAN INI", "KATANYA SUDAH", "DIPERBAIKI"],
  ["KEMARIN KAMI", "PANEN PISANG", "DI TENGAHNYA"],
  ["PAGI INI", "AKU MENGENDUS", "BAU TANAH", "BASAH", "LUBANGNYA SUDAH", "TIGA BULAN", "MENGANGA DI", "DEPAN WARUNG", "BU SARI", "JADI AKU", "DAN DIMAS", "MENANAM POHON", "PISANG DI", "TENGAH JALAN", "SUPAYA MOTOR", "TIDAK MASUK", "LUBANG LAGI"],
  ["MOTOR PERTAMA", "MENGHINDAR KE", "KIRI", "MOTOR KEDUA", "MENGHINDAR KE", "KANAN", "YANG KETIGA", "BERHENTI LALU", "MEMOTRET PISANGNYA", "SAMBIL TERTAWA"],
  ["PAK HENDRA", "DATANG MEMBAWA", "TEH", "BERKATA TENANG", "INI PROSES", "SAMBIL MUNDUR", "SELANGKAH", "TEHNYA TUMPAH"],
  ["DIMAS MENGANGKAT", "TANGAN", "PAK", "INI JALAN", "ATAU KEBUN"],
  ["SEMUA LANGSUNG", "DIAM"],
  ["PAK HENDRA", "TERTAWA", "LALU MOBILNYA", "LEWAT PELAN-PELAN", "DAN RODANYA", "NYANGKUT DI", "LUBANG SEBELAHNYA"],
  ["IA TURUN", "MASIH MEMEGANG", "TEH", "MENATAP PISANG", "ITU", "LALU BERKATA", "PROSESNYA KITA", "PERCEPAT HARI", "INI"],
  ["SORE ITU", "WARGA MENGURUG", "LUBANG BERSAMA", "POHON PISANGNYA", "KAMI PINDAH", "KE PINGGIR", "JALAN"],
  ["BESOK PAGI", "MOTOR LEWAT", "LURUS", "PISANGNYA BERBUAH", "DI TEMPAT", "YANG BENAR"],
  ["LUBANGNYA SUDAH", "DITUTUP", "JANGAN DITANAM", "LAGI DI", "TENGAH JALAN"],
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
  const si = sentenceAt(f); const starts = CHUNK_START[si]; let ci = 0;
  for (let i = 0; i < starts.length; i++) if (f >= starts[i]) ci = i;
  return CAPTION_CHUNKS[si][ci];
};
export const captionAge = (f: number): number => {
  const si = sentenceAt(f); const starts = CHUNK_START[si]; let ci = 0;
  for (let i = 0; i < starts.length; i++) if (f >= starts[i]) ci = i;
  return f - starts[ci];
};
