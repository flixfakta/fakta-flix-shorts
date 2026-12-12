# Storyboard — Biopori Kang Galih (tahap 1: still untuk persetujuan bos)

VO bos 65,82 dtk (1.975 frame @30fps) + kartu TAMAT 2,5 dtk = total ±2.062 frame.
Naskah per kalimat: `script.txt`; timing kata: `work/words.json` (silence-align,
whisper tidak tersedia — periksa frasa terhadap audio sebelum render penuh).

| # | Detik | Adegan | Label pojok |
|---|-------|--------|-------------|
| 1 | 0,0–5,8 | HOOK: Kang Galih mengebor tanah, Pak Hendra tertawa mengejek | Gang Melati / pagi hari |
| 2 | 5,8–9,9 | Pak Hendra bangga di halaman beton barunya | Halaman Pak Hendra / baru dicor |
| 3 | 9,9–14,1 | Wide halaman beton mulus tanpa celah | Dicor semen tebal / mulus tanpa celah |
| 4 | 14,1–19,1 | Kang Galih mengebor lubang + pipa biopori isi daun | Halaman Kang Galih / dibor + diisi daun |
| 5 | 19,1–22,2 | Warga bertanya bingung, Kang Galih tersenyum santai | Ditanya warga / Kang Galih santai |
| 6 | 22,2–23,9 | Close-up Kang Galih: "Tunggu hujan deras, Pak" | Tunggu hujan deras / kata Kang Galih |
| 7 | 23,9–26,6 | Malam, hujan deras di desa | Malamnya / hujan deras tanpa henti |
| 8 | 26,6–28,9 | Pagi, warga + Pak Hendra panik | Paginya / warga kaget bukan main |
| 9 | 28,9–32,3 | Halaman beton banjir coklat, Pak Hendra panik | Halaman beton / banjir coklat meluber |
| 10 | 32,3–36,6 | Halaman Kang Galih kering bersih | Halaman Kang Galih / kering bersih! |
| 11 | 36,6–39,2 | Pak Hendra membungkuk mengintip lubang pipa | Pak Hendra bingung / mengintip lubang pipa |
| 12 | 39,2–42,1 | Kang Galih menunjuk pipa: lubang resapan biopori | Lubang resapan / BIOPORI |
| 13 | 42,1–47,3 | Cutaway bawah tanah: pipa daun, cacing, mikroba, pori, penggaris 1 METER | Di dalam tanah / cacing + mikroba bekerja |
| 14 | 47,3–50,7 | Cutaway + hujan: air tersedot meresap ke pori | Saat hujan turun / air tersedot meresap |
| 15 | 50,7–55,2 | Perbandingan BETON (menggenang) vs BIOPORI (meresap) + hujan | Beton vs Biopori / pori tanah tertutup |
| 16 | 55,2–58,7 | Sore oranye, Pak Hendra datang membawa bor tanah | Sorenya / Pak Hendra datang lagi |
| 17 | 58,7–60,9 | Pak Hendra minta diajari bikin lubang daun | Ajarin dong, Kang / bikin lubang daunnya |
| 18 | 60,9–66,4 | Kang Galih tertawa melambai, Pak Hendra tertawa | Siap! / daunnya jangan dibakar ya |
| 19 | 66,4–68,9 | Kartu akhir TAMAT (Kang Galih) | — |

Karakter: Kang Galih kemeja putih kancing hitam, celana biru tua, ikat kepala
putih oval+segitiga (fitur `headband` baru di kit, opt-in); Pak Hendra kemeja
kuning; warga variasi warna. Properti baru kit: bor tanah (`drill`),
keranjang daun (`leaves`).

Render penuh (setelah bos setuju): GitHub Actions 6 shard, total_frames 2062,
estimasi 30–50 menit. Musik −12 dB, tanpa kick (template mix.py/audio.py).
