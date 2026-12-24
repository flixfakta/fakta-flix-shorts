// "Dana Desa Lima Karung, yang Sampai Satu Karung" — satire episode 1, new kit.
// Script approved by bos 2026-12-24; sentence 10 is the corrected clarification line
// (Keysha fact note) — never "400 juta". Timing measured from bos VO 2026-12-24 (timing.ts / timing.json).
export const FPS = 30;
import { SENT_START, CHUNK_START, TOTAL_FRAMES } from "./timing";
export const SENTENCE_FRAMES = 120; // legacy placeholder, unused
export const SENTENCES = [
  "Lima karung bantuan berangkat, satu karung yang sampai.",
  "Tanda terimanya lima, timbangannya satu.",
  "Sebelum masuk balai, aku mencium bau dulu, bau cat Koperasi Desa Merah Putih.",
  "Spanduknya besar, Dana Desa Lima Miliar untuk Kemang.",
  "Pak Hendra pidato, saudara-saudara kita naik kelas, koruptor saya kejar sampai ujung dunia.",
  "Warga tepuk tangan, karungnya belum terlihat.",
  "Bu Lestari menyerahkan tanda terima lima karung, aku memotretnya.",
  "Gedung koperasi isinya kursi, meja, dan spanduk, berasnya belum ada.",
  "Klarifikasi pertama, dua karung dialihkan ke koperasi, bukan hilang.",
  "Klarifikasi kedua, lima miliar itu total semua program, yang masuk kas desa tiga ratus jutaan.",
  "Di pos ronda satu karung untuk operasional, di rumah Pak Hendra satu untuk tamu kehormatan.",
  "Di warung Bu Sari aku menimbang sisanya, lima di kertas, satu di timbangan.",
  "Buku utang Bu Sari rapi, karung yang hilang tidak dicatat.",
  "Warga antre sejak pagi, Bu Painem paling depan.",
  "Karung terakhir dibuka, isinya separuh beras, separuh sekam.",
  "Pak Hendra pidato lagi, yang penting program berjalan, jangan lupa makan.",
  "Klarifikasi ketiga, sisanya masih dalam proses.",
  "Prosesnya di kertas, sekamnya di karung kami.",
  "Pak Wiryo menggeleng memutar tasbih, nasihatnya panjang, sanksinya tidak ada.",
  "Bu Painem mengangkat karung terakhir itu.",
  "Niatnya sampai, Pak, berasnya yang tidak.",
  "Malam itu kami masak bersama, bau nasi hangat dari dapur Bu Sari.",
  "Lima miliar di spanduk, satu karung di perut warga.",
];
export const TOTAL = TOTAL_FRAMES;

/** Full-script captions, bos verdict 2026-12-24: "Captionnya bagus seperti itu
 *  tapi aku mau naskahnya full jadi bergantian gitu" — ep8 style stays (centre
 *  bottom, white bold outline, yellow-orange punch word marked *), but the text
 *  now covers EVERY sentence verbatim, rotating in sequential 2-5 word chunks
 *  as spoken. Chunks of a sentence joined with spaces reproduce it exactly
 *  (uppercase display). They advance evenly across the sentence placeholder
 *  duration for now; re-time chunk boundaries to VO words before render. */
export const CAPTION_CHUNKS: string[][] = [
  ["*LIMA* KARUNG BANTUAN BERANGKAT,", "*SATU* KARUNG YANG SAMPAI."],
  ["TANDA TERIMANYA *LIMA*,", "TIMBANGANNYA *SATU*."],
  ["SEBELUM MASUK *BALAI*,", "AKU *MENCIUM* BAU DULU,", "BAU CAT KOPERASI DESA", "*MERAH PUTIH*."],
  ["SPANDUKNYA *BESAR*,", "DANA DESA *LIMA MILIAR*", "UNTUK KEMANG."],
  ["PAK HENDRA *PIDATO*,", "SAUDARA-SAUDARA KITA *NAIK KELAS*,", "*KORUPTOR* SAYA KEJAR SAMPAI", "UJUNG DUNIA."],
  ["WARGA *TEPUK TANGAN*,", "KARUNGNYA *BELUM* TERLIHAT."],
  ["BU LESTARI MENYERAHKAN", "TANDA TERIMA *LIMA KARUNG*,", "AKU MEMOTRETNYA."],
  ["GEDUNG KOPERASI ISINYA", "KURSI, MEJA, DAN *SPANDUK*,", "BERASNYA *BELUM ADA*."],
  ["*KLARIFIKASI* PERTAMA,", "*DUA* KARUNG DIALIHKAN", "KE KOPERASI, *BUKAN HILANG*."],
  ["*KLARIFIKASI* KEDUA,", "*LIMA MILIAR* ITU TOTAL", "SEMUA PROGRAM,", "YANG MASUK *KAS DESA*", "*TIGA RATUS* JUTAAN."],
  ["DI POS RONDA", "*SATU* KARUNG UNTUK OPERASIONAL,", "DI RUMAH PAK HENDRA", "*SATU* UNTUK TAMU KEHORMATAN."],
  ["DI WARUNG BU SARI", "AKU *MENIMBANG* SISANYA,", "*LIMA* DI KERTAS,", "*SATU* DI TIMBANGAN."],
  ["BUKU UTANG BU SARI RAPI,", "KARUNG YANG HILANG", "*TIDAK* DICATAT."],
  ["WARGA *ANTRE* SEJAK PAGI,", "BU PAINEM *PALING DEPAN*."],
  ["KARUNG *TERAKHIR* DIBUKA,", "ISINYA *SEPARUH* BERAS,", "SEPARUH *SEKAM*."],
  ["PAK HENDRA PIDATO LAGI,", "YANG PENTING PROGRAM BERJALAN,", "JANGAN LUPA *MAKAN*."],
  ["*KLARIFIKASI* KETIGA,", "SISANYA MASIH DALAM *PROSES*."],
  ["PROSESNYA DI *KERTAS*,", "*SEKAMNYA* DI KARUNG KAMI."],
  ["PAK WIRYO MENGGELENG", "MEMUTAR *TASBIH*,", "NASIHATNYA *PANJANG*,", "SANKSINYA *TIDAK ADA*."],
  ["BU PAINEM *MENGANGKAT*", "KARUNG *TERAKHIR* ITU."],
  ["*NIATNYA* SAMPAI, PAK,", "BERASNYA YANG *TIDAK*."],
  ["MALAM ITU KAMI", "MASAK BERSAMA,", "BAU *NASI HANGAT*", "DARI DAPUR BU SARI."],
  ["*LIMA MILIAR* DI SPANDUK,", "*SATU* KARUNG DI", "PERUT WARGA."],
];

export const sentenceAt = (f: number) => {
  let si = 0;
  for (let i = 0; i < SENT_START.length; i++) if (f >= SENT_START[i]) si = i;
  return si;
};
export const sentenceLocal = (f: number) => f - SENT_START[sentenceAt(f)];
export const sentenceDur = (si: number) =>
  (si + 1 < SENT_START.length ? SENT_START[si + 1] : TOTAL) - SENT_START[si];

/** Caption chunk at frame f, boundaries measured from VO word starts. */
export const captionAt = (f: number): string => {
  const si = sentenceAt(f);
  const starts = CHUNK_START[si];
  let ci = 0;
  for (let i = 0; i < starts.length; i++) if (f >= starts[i]) ci = i;
  return CAPTION_CHUNKS[si][ci];
};
