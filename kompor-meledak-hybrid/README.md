# Kompor Meledak Hybrid — tahap 1 (still + proof, BELUM render penuh)

Konsep bos: kejadian di footage yang dibahas — footage api dapur meledak jadi
hook, Kang Galih masuk frame bertanya, animasi dapur menjelaskan mekanisme
gas LPG bocor -> berkumpul di lantai -> percikan -> BOOM -> pencegahan.

## Angka
- VO Google TTS Puck asli **68,74 dtk**; jeda >0,55 dtk dipadatkan ->
  `voice.wav` **64,88 dtk** (isi suara tidak diubah).
- Total video **68,38 dtk / 2052 frame @30fps** = VO + tahan penutup 3,5 dtk,
  TANPA kartu TAMAT.
- 17 kalimat: kalimat 1 footage hook (0-4,55), kalimat 2-17 animasi dapur.
- Audio siap: musik terukur **-12,0 dB** di bawah VO tanpa kick, SFX ledakan
  hook + BOOM, desis bocor, klik knop/saklar, percikan, whoosh pintu/jendela,
  semprot + gelembung air sabun. `mix_raw.wav` 68,38 dtk.

## Footage
- Pexels "Flame of cooking" oleh Aida Shukuhi (ID 20131338):
  https://www.pexels.com/video/flame-of-cooking-20131338/
- Lisensi Pexels License — bebas personal/komersial, boleh dimodifikasi,
  atribusi tidak wajib.
- File `footage/pexels-20131338-flame-of-cooking.mp4` 1920x1080 25fps 11,54 dtk.
- Apa adanya: bukan badan kompor/tabung yang meledak literal; api sangat besar
  menyembur dari wajan di dapur gelap (flambé besar), kompor samar di bawahnya.
  Terbaca "api dapur meledak". Tidak ada korban/wajah/gore; hanya tangan
  bersarung di kanan awal klip (terpotong crop vertikal).
- Dipakai detik 2,2-5,2 (api terbesar ~2,9-4,9), crop vertikal 607x1080
  x=430, skala 1080x1920; freeze frame akhir + overlay Kang Galih masuk
  2,6-4,55 dtk, lalu transisi ke animasi kalimat 2.

## Aset Sculta (5, eval 34-169 ms/aset, origin dasar z=0 dicek bbox)
Kompor dua tungku + wajan 42 KB, tabung LPG hijau 64 KB,
regulator+selang oranye 56 KB (selang diperpanjang sampai tiba di sisi kompor
di meja, tidak melayang), saklar dinding 7 KB, botol air sabun semprot 27 KB.
Sumber `assets-src/*.sculta`, GLB `web/assets/`, preview
`stills/aset-sculta-sheet.jpg`.

## Hasil tahap 1
- Proof hybrid 5 detik pertama: `out/proof-hybrid-5dtk.mp4`
  (footage penuh -> Galih masuk -> "Kok bisa?" -> awal kalimat 2, audio mix).
- Sheet 17 adegan: `stills/sheet.jpg`; still kunci 01-hook-footage,
  02-galih-masuk, 05-gas-di-lantai, 09-percikan-saklar, 10-boom,
  15-cek-air-sabun, 16-gelembung, 18-penutup.
- Dapur animasi satu struktur menyatu: kabinet, backsplash, jendela/pintu
  membuka saat pencegahan, kulkas, wastafel, rak bumbu, papan HATI-HATI GAS.
  Lapisan + partikel gas kuning-hijau meninggi di lantai kalimat 4-8,
  percikan saklar, BOOM partikel + glow + guncangan kamera, asap abu-abu,
  gelembung sabun di regulator. Aksi-narasi sinkron, karaoke kuning,
  label pojok, checklist Pak Slamet.

## Render penuh (setelah bos setujui)
Render animasi frame 137-2051 (mulai kalimat 2) GitHub 6 shard seperti biasa,
overlay transparan frame 0-136 (`web/overlay.html`, render-overlay.mjs),
komposit ffmpeg: footage 2,2-5,2 crop vertikal + freeze + overlay untuk
0-4,55 dtk, sambung animasi, audio `mix_raw.wav`. total_frames 2052.

## Perbaikan visual gas v2 (14 Des, kritik bos "titik-titik itu apa?")
Partikel titik gas (800 puffs + 160 leak) diganti lapisan kabut:
volume shader bergradasi pekat di lantai memudar ke atas + permukaan atas
bergelombang halus + 64 gumpalan kabut lembut besar opacity rendah +
aliran lembut dari regulator turun ke lantai lalu menyebar. Gas mulai
terbentuk kalimat 3, meninggi kalimat 4-8, hilang terbakar di BOOM.
Label overlay "GAS LPG / lebih berat dari udara" + garis penunjuk ke
permukaan lapisan pada kalimat 4-6 (papan 3D lama di dinding dibuang).
Karakter digambar di atas lapisan gas agar tetap jelas. Still:
`stills/sheet-gas-v2.jpg` + `stills/*-gas-v2.jpg`. Belum render penuh,
menunggu persetujuan bos.

## Revisi tanpa titik-titik (14 Des 2026, kritik bos)
Semua partikel titik dihapus dari web/main.js (boomP/sparkP/bubbleP + import particles):
- BOOM: bola api sprite lembut membesar + flash inti + ring gelombang kejut + guncangan kamera.
- Asap sisa: gumpalan sprite abu-abu besar opacity rendah naik perlahan.
- Gelembung sabun: busa bola-bola putih kecil rapat menempel di regulator (hanya adegan sabun/gelembung; skala grup 0 di adegan lain).
- Percikan saklar: satu kilatan lembut terarah.
Still: stills/sheet-tanpa-titik.jpg, 10-boom-tanpa-titik.jpg, 11-asap-tanpa-titik.jpg, 16-gelembung-tanpa-titik.jpg, 09-percikan-tanpa-titik.jpg. Menunggu persetujuan bos sebelum render penuh.
