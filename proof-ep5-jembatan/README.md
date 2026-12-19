# Proof satu adegan ep5 — tengah jembatan (kal 7-12)

Bos ragu animasinya, minta proof dulu sebelum render penuh.
Adegan: Galih sampai jembatan, dipanggil dari bawah, membeku tidak
berani menunduk, panggilan kedua dari gelap (anak TIDAK terlihat),
berlari sandal hampir lepas. 23,8 dtk, 714 frame @30fps.

Basis still disetujui episode5-pulang-jembatan (set/kit resmi,
lingkungan Lorong Sebelas). Kamera terkunci tokoh bergerak, potong
per frasa, tiap kata penting dianimasikan tepat saat diucapkan
(jembatan→naik dek, memanggil→membeku bahu naik, Galih→mata melebar,
menunduk→gaze coba turun lalu naik, kedua→suara dari gelap tanpa
sosok, berlari→lari, sandal→sandal tertinggal), subtitle kalimat
utuh + kata aktif highlight kuning.

Timing diukur deteksi jeda VO asli bos
(Generated_Audio_December_19__2026_-_2_53AM_4_m8ke.wav):
kal7 22,72 / kal8 27,36 / kal9 31,62 / kal10 36,00 / kal11 39,07 /
kal12 42,70, akhir 45,20. Proof t = t VO - 22,40.
Audio: VO segmen itu saja, air sungai + jangkrik pelan, langkah dek
lembut sekitar -30 dBFS, bisikan panggilan sangat pelan, BGM piano
tipis -16 dB ducking -4. Render GitHub Actions, tidak di-upload,
bukan render penuh.

## Perbaikan sinkron 19 Des (bos: narasi-animasi tidak nyambung)
Diagnosis: timing kata lama proporsional di dalam frasa. Diukur ulang
forced-alignment faster-whisper word timestamps dari VO asli.
Proof t = t VO - 22,40.
| kata | ucapan (proof) | aksi sebelum | aksi sesudah |
| jembatan | 0,68 | 1,05 | 0,68 naik dek |
| memanggil | 6,90 | 7,05 | 6,90 membeku |
| Galih | 9,00 | 9,22 | 9,00 close-up mata melebar |
| menunduk | 15,14 | 15,25 | 15,14 gaze coba turun |
| kedua | 16,90 | 17,45 | 16,90 insert gelap (cut 16,54 awal kalimat) |
| berlari | 20,44 | 20,70 (lari mulai 20,30) | 20,44 lari mulai |
| sandal | 21,40 | 21,42 | 21,40 sandal tertinggal |
Render GitHub run 50435565835, 714 frame 12 shard. QA frame pada
timestamp kata: qa/sheet-sync-kata.jpg.

## Perbaikan ujung proof 19 Des (bos: narasi sampai musala, adegan masih jembatan)
Diagnosis: audio lama 22,40-46,20 VO, padahal kal13 "Sampai di musala"
mulai 46,00, jadi narasi musala terdengar saat visual masih lari.
Proof diperpanjang kal 7-13 tuntas: audio 22,40-49,20, durasi 26,8 dtk
804 frame. Cut 23,60 ("Sampai") ke halaman musala, Galih masuk berlari
melambat berhenti terengah, Pak Wiryo terjaga; kata musala 24,10,
terjaga 25,66 aksi tepat kata. Akhir proof sesudah kal13 selesai
(48,52 VO), tidak masuk kal14.
