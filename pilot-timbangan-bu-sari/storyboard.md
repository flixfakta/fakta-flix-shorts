# Storyboard Pilot 1 — Timbangan Bu Sari

Naskah 27 kalimat (disetujui bos) dipetakan ke 18 adegan, target 85–100 detik.
Format blueprint: 4 shot (wide kosong / medium dua tokoh / close-up wajah besar /
insert benda bukti), caption raksasa 1–3 kata tengah-bawah, tanpa label pojok,
tanpa karaoke, cahaya hangat, kabut lembut (sprite gradien, bukan titik partikel).
Tokoh tetap: Kang Galih (desain resmi), Bu Sari (kerudung kuning + celemek),
Pak Hendra. Benda bukti: timbangan jarum (10 kg = jarum tegak di tengah),
karung beras 10 kg, anak timbangan standar 10 kg.
Aksi narasi diperankan: menimbang, mengangkat karung, menaruh anak timbangan,
menyimpan karung, menimbang ulang. Ending loop ke komposisi adegan 1.

| # | Kalimat | Beat | Shot | Visual + aksi | Caption |
|---|---------|------|------|---------------|---------|
| 1 | 1–2 | 1 hook+bukti | Medium warung malam | Kang Galih menimbang karung di timbangan depan warung Bu Sari, menunjuk jarum tegak; Bu Sari di samping. Papan timbangan "10 KG". Lampu warung hangat, kabut tipis. | SAYA TIMBANG / SENDIRI |
| 2 | 3–4 | 2 taruhan | Medium warung siang | Pak Hendra datang mengangkat karung yang sama dengan dua tangan, wajah kesal; Bu Sari kaget, Kang Galih menoleh. | KURANG / DUA ONS |
| 3 | 5 | 2 taruhan | Close-up Bu Sari | Wajah Bu Sari besar, sedih, tangan bicara membela diri; warung di belakang. | SAYA TIDAK / MENGURANGI |
| 4 | 6 | 3 bukti | Close-up Kang Galih | Wajah besar bingung "?!"; angka tidak bohong. | ANGKA TIDAK / BOHONG |
| 5 | 7–8 | 4 dugaan diuji | Insert timbangan malam | Kang Galih menaruh anak timbangan standar 10 kg di platform timbangan, tangan menempel di gagang; Bu Sari menyaksikan. | ANAK TIMBANGAN / STANDAR |
| 6 | 9 | 4 dugaan gugur | Insert jarum | Jarum tegak pas di tengah angka 10; Kang Galih menunjuk, ekspresi bingung. Papan "10 KG". | TIMBANGANNYA / SEHAT |
| 7 | 10–11 | 5 petunjuk | Medium dapur Pak Hendra | Karung beras di lantai dapur dekat kompor menyala; Pak Hendra menunjuk kompor, Kang Galih mendengarkan. | DISIMPAN / DI DAPUR |
| 8 | 12 | 5 penyelidikan | Medium warung malam | Kang Galih mengangkat karung baru dari tumpukan karung di samping warung, Bu Sari membantu menunjuk. | KARUNG / BARU |
| 9 | 13 | 5 suasana | Wide gang/warung | Hujan baru berhenti: genangan memantulkan lampu, kabut lembut di atas jalan, tiga tokoh kecil di depan warung. | UDARA MASIH / BASAH |
| 10 | 14 | 3/6 bukti angka | Medium bertiga malam | Karung di timbangan, jarum miring melewati 10, papan "10 KG 2 ONS"; Kang Galih menunjuk, Pak Hendra + Bu Sari melihat. | SEPULUH KILO / DUA ONS |
| 11 | 15 | 6 uji | Medium ruang kering | Kang Galih menyimpan karung di rak kayu ruang kering berlampu hangat, tangan menempel karung. | DISIMPAN / SEMALAM |
| 12 | 16–17 | 6 hasil | Medium bertiga pagi | Pagi subuh, bertiga menimbang lagi dalam hening; jarum tegak, papan "10 KG". | PAGINYA / DITIMBANG LAGI |
| 13 | 18 | 6 twist angka | Insert timbangan pagi | Karung + jarum tegak 10; Kang Galih menunjuk jarum, wajah takjub. | DUA ONS / HILANG |
| 14 | 19–20 | 6 mekanisme | Cutaway butir beras | Butir-butir beras raksasa menyerap uap air (kabut lembut + tetes biru + panah masuk). Istilah sains baru di sini. | MENYERAP / UAP AIR |
| 15 | 21 | 6 mekanisme | Cutaway satu butir | Satu butir beras besar, air biru di dalamnya keluar (panah keluar, tetes menjauh). | BUKAN BERASNYA / AIRNYA PERGI |
| 16 | 22–24 | 7 pilihan | Medium warung pagi | Pak Hendra mengangkat karungnya sendiri, kepala menunduk minta maaf ke Bu Sari; Kang Galih di samping. | YANG KURANG / SAYA |
| 17 | 25–26 | 7/8 rasa berbalik | Medium warung pagi | Bu Sari tersenyum menimbang ulang karung di depan Kang Galih + Pak Hendra; jarum tegak "10 KG". | SEPULUH KILO / PAS |
| 18 | 27 | 8 loop+komentar | Wide warung pagi | Komposisi sama seperti adegan 1 tapi pagi terang; Kang Galih menoleh ke penonton bertanya. Tanpa kartu TAMAT. | BERASMU DISIMPAN / DI MANA? |

Catatan produksi:
- Angka bukti "dua ons / sepuluh kilo" muncul di adegan 1, 2, 6, 10, 13, 17.
- Cutaway mekanisme hanya satu rangkaian (adegan 14–15), setelah penyelidikan.
- Musik −12 dB di bawah VO, tanpa kick sine; SFX timbangan/jarum diperkuat di
  bawah suara; hening pendek sebelum adegan 13 dan 18 (tahap render penuh).
- Still tiap adegan 1080×1920 di `stills/`, sheet gabungan `stills/sheet.jpg`.
  Render ulang: `node render.mjs stills/raw 15,45,75,105,135,165,195,225,255,285,315,345,375,405,435,465,495,525`
  (frame tengah tiap adegan 30 frame). Belum render video penuh / upload:
  menunggu persetujuan bos atas stills.
