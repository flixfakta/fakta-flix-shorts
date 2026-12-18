# Proof adaptasi Lorong Sebelas → kit Desa Kemang

Satu adegan dialog episode 4 Galih–Bu Painem gang barat, kal 6–12
(t asli 21,35–42,87 dtk → proof 0–22,00 dtk, 660 frame @30fps).
Salinan proyek `episode4-sebelas-langkah` (set/kit resmi ep4 persis,
proyek asli tidak diubah, tanpa gaya lukis baru). Audio dipotong dari
`out/episode4-sebelas-langkah.mp4` segmen sama (VO/dialog/SFX/BGM sudah
sinkron, langkah pelan), di-pad hening + fade-out di ekor 0,48 dtk.
Timing kata diukur dari VO asli (segmentasi envelope frasa file
narasi/dialog; kata dalam frasa dari batas suku kata envelope).

## Teknik Lorong Sebelas yang diterapkan (hanya yang bisa di kit kita)

1. **Kamera terkunci** hampir diam di tiap sub-shot (drift/handheld ep4
   dibuang); push 1,8% sangat pelan hanya saat kata penting
   ("keras-keras", "matanya berkaca-kaca", "kamboja"). Tokoh yang
   bergerak di dalam frame.
2. **Potong per frasa/kata penting**, bukan per kalimat: 9 sub-shot
   untuk 7 kalimat (medium pintu saat "sudah berdiri", potong lebih
   dekat saat "keras-keras", insert jejak saat "Langkah kesebelas",
   dua tokoh saat "berhenti", insert kamboja saat "dan bunga kamboja").
3. **Tiap kata penting dianimasikan tepat saat diucapkan** (daftar di
   bawah). Lip-sync hanya dialog; mulut tertutup saat narasi.
4. **Subtitle kalimat utuh 2 baris** (aturan bos) + kata aktif
   highlight kuning dan membesar 16% tepat saat diucapkan.
5. **Keheningan ditahan** sebelum dialog Painem (subtitle kosong +
   close-up diam 5,34–5,74 dtk, dialog mulai 5,79), palet malam
   konsisten ep4, dissolve dip eksposur halus antar potongan frasa.

## Daftar kata → aksi (t proof / t asli ep4)

| t proof | t asli | Kata | Aksi |
|---|---|---|---|
| 0,25–2,15 | 21,60–23,50 | (SFX langkah) + "langkah" 0,59 | Jejak basah muncul satu-satu sinkron SFX langkah pelan, menuju pintu Painem |
| 4,55 | 25,90 | "berdiri di pintunya" | Potong medium pintu (4,30); Painem menegak (skala badan, headTilt 0,16→0,04), gaze naik ke Galih, melangkah kecil dari ambang, tint menghangat |
| 5,34–5,79 | 26,69–27,14 | (hening) | Close-up Painem diam, mulut tertutup, subtitle kosong |
| 6,25 | 27,60 | "dihitung" | Tangan kanan Painem terangkat (armR) menahan Galih |
| 6,69 | 28,04 | "keras-keras" | Potong lebih dekat + push pelan; kepala menggeleng (headTilt/turn berosilasi mereda) |
| 7,39 | 28,74 | "Kang" | Tangan turun, gelengan berhenti |
| 9,42–9,60 | 30,77–30,95 | "Ibu tahu" | Lip-sync Galih mulai tepat di dialog; gaze beralih dari Painem ke gang |
| 9,60 | 30,95 | "tahu siapa" | Galih menunjuk gang/sumur (armR terentang) + gaze mengikuti arah tunjuk |
| 11,08 | 32,43 | "diam" | Close-up ekstrem Painem, mulut tertutup rapat, tidak bergerak |
| 12,11–12,75 | 33,46–34,10 | "matanya berkaca-kaca" | Tear naik 0,3→1, push sangat pelan |
| 12,55 | 33,90 | "berkaca-kaca" | Satu tetes air mata jatuh dari mata kanan |
| 13,56 | 34,91 | "Langkah" | Insert jejak rendah; jejak 1–10 muncul satu-satu |
| 13,95 | 35,30 | "kesebelas" | Jejak ke-11 muncul; (potong dua tokoh 14,75) kedua gaze turun ke jejak |
| 15,11 | 36,46 | "berhenti" | Jejak ke-11 berdenyut sekali, kedua tokoh membeku menatapnya |
| 16,61 | 37,96 | "Tidak ada orang" | Gaze Galih menyapu gang kosong |
| 18,60 | 39,95 | "sumur" | Gaze Galih beralih ke sumur tua |
| 19,24–20,34 | 40,59–41,69 | (jeda narasi) | Kekosongan ditahan, kamera terkunci, tidak ada gerak |
| 20,67 | 42,02 | "kamboja" | Potong insert; satu bunga kamboja jatuh berputar ke tanah dekat jejak terakhir, push pelan, tahan sampai akhir |

## Render

GitHub Actions repo `flixfakta/fakta-flix-shorts` branch
`proof-pengarahan-skala`, project `adaptasi-lorong-sebelas`,
total_frames 660, 12 shard. Hasil 1080p + 720p + qa_sheet.
Tidak di-upload ke YouTube.
