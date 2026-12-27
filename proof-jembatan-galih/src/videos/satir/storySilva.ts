import { SENT_START, CHUNK_START, TOTAL_FRAMES } from "./timingSilva";
export const SENTENCES = [
 "Silva sudah tidak bisa sekolah lagi.",
 "Yang diumumkan aparat justru jadwal ujian empat terdakwa anak.",
 "Hak pendidikan anak memang dilindungi undang-undang.",
 "Yang melukai publik adalah urutannya, jadwal ujian terdengar sebelum keadilan terasa jelas.",
 "Setelah publik marah dan massa turun, ujian itu dilarang dan status siswa mereka dicabut.",
 "Seorang ibu bertanya, kalau tidak viral, apakah keputusan berubah secepat ini?",
 "Kapolresta Malang Kota dicopot dua hari kemudian, lalu didemosi lima tahun.",
 "Kapolres Malang didemosi tujuh tahun.",
 "Sanksi diumumkan, banding pun diajukan.",
 "Sidangnya dipindah dari Malang ke Surabaya demi keamanan.",
 "Pemeriksaannya tertutup karena terdakwa masih anak, dan itu memang aturan.",
 "Tapi keadilan untuk Silva jangan ikut tertutup.",
 "Putusan tujuh Januari dua ribu dua puluh tujuh dibuka untuk umum.",
 "Di situlah aparat benar-benar diuji, bukan soal jadwal ujian, melainkan keberanian membuka kebenaran.",
 "Satu kursi di kelas akan tetap kosong.",
 "Jangan biarkan keadilan ikut kosong."
];
export const TOTAL = TOTAL_FRAMES;
export const CAPTION_CHUNKS: string[][] = [["SILVA SUDAH", "TIDAK BISA", "SEKOLAH LAGI"], ["YANG DIUMUMKAN", "APARAT JUSTRU", "JADWAL UJIAN", "EMPAT TERDAKWA", "ANAK"], ["HAK PENDIDIKAN", "ANAK MEMANG", "DILINDUNGI UNDANG-UNDANG"], ["YANG MELUKAI", "PUBLIK ADALAH", "URUTANNYA JADWAL", "UJIAN TERDENGAR", "SEBELUM KEADILAN", "TERASA JELAS"], ["SETELAH PUBLIK", "MARAH DAN", "MASSA TURUN", "UJIAN ITU", "DILARANG DAN", "STATUS SISWA", "MEREKA DICABUT"], ["SEORANG IBU", "BERTANYA KALAU", "TIDAK VIRAL", "APAKAH KEPUTUSAN", "BERUBAH SECEPAT", "INI"], ["KAPOLRESTA MALANG", "KOTA DICOPOT", "DUA HARI", "KEMUDIAN LALU", "DIDEMOSI LIMA", "TAHUN"], ["KAPOLRES MALANG", "DIDEMOSI TUJUH", "TAHUN"], ["SANKSI DIUMUMKAN", "BANDING PUN", "DIAJUKAN"], ["SIDANGNYA DIPINDAH", "DARI MALANG", "KE SURABAYA", "DEMI KEAMANAN"], ["PEMERIKSAANNYA TERTUTUP", "KARENA TERDAKWA", "MASIH ANAK", "DAN ITU", "MEMANG ATURAN"], ["TAPI KEADILAN", "UNTUK SILVA", "JANGAN IKUT", "TERTUTUP"], ["PUTUSAN TUJUH", "JANUARI DUA", "RIBU DUA", "PULUH TUJUH", "DIBUKA UNTUK", "UMUM"], ["DI SITULAH", "APARAT BENAR-BENAR", "DIUJI BUKAN", "SOAL JADWAL", "UJIAN MELAINKAN", "KEBERANIAN MEMBUKA", "KEBENARAN"], ["SATU KURSI", "DI KELAS", "AKAN TETAP", "KOSONG"], ["JANGAN BIARKAN", "KEADILAN IKUT", "KOSONG"]];
export const sentenceAt = (f: number) => { let si = 0; for (let i = 0; i < SENT_START.length; i++) if (f >= SENT_START[i]) si = i; return si; };
export const sentenceLocal = (f: number) => f - SENT_START[sentenceAt(f)];
export const captionAt = (f: number): string => { const si = sentenceAt(f); const st = CHUNK_START[si]; let ci = 0; for (let i = 0; i < st.length; i++) if (f >= st[i]) ci = i; return CAPTION_CHUNKS[si][ci]; };
export const captionAge = (f: number): number => { const si = sentenceAt(f); const st = CHUNK_START[si]; let ci = 0; for (let i = 0; i < st.length; i++) if (f >= st[i]) ci = i; return f - st[ci]; };
export const chunkIdxAt = (f: number): number => { const st = CHUNK_START[sentenceAt(f)]; let ci = 0; for (let i = 0; i < st.length; i++) if (f >= st[i]) ci = i; return ci; };
