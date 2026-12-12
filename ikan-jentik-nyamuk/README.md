# Template produksi — gaya referensi (storytelling edukasi)

Kit gaya referensi yang proof v2-nya disetujui bos (2026-12-12): karakter
wajah putih stick + ekspresi kuat, desa 3D padat hangat, label pojok,
caption karaoke mengikuti voiceover, kartu akhir BERSAMBUNG/TAMAT.

## Mulai proyek baru

```bash
bash ~/workspace/custom-skills/cartoon-audio-short/kit/tools/setup.sh ~/workspace/shorts/<nama-proyek>
cp -r ~/workspace/custom-skills/cartoon-audio-short/kit/template-refstyle/* ~/workspace/shorts/<nama-proyek>/
cd ~/workspace/shorts/<nama-proyek>
```

`setup.sh` menyalin engine kit (termasuk `refstyle.js` + `village.js`),
aset 3D, three.js, GSAP, dan memasang Playwright lokal bila instalasi
global tidak ada. Template ini menimpa `web/main.js` contoh lama dengan
struktur adegan gaya referensi.

## Langkah produksi

1. **Naskah dari bos** — bos menyiapkan topik, naskah (per kalimat),
   storyboard, dan judul. Simpan naskah di `script.txt`, satu kalimat
   per baris.
2. **Voiceover** — ElevenLabs suara Pratama (default channel). Simpan
   sebagai `voice.mp3` di folder proyek. (Edge TTS tidak dipakai.)
3. **Timing kata** — `python3 timing.py voice.mp3 script.txt --out work`
   menghasilkan `work/words.json` + `work/phrases.json`
   (`frames30` = total frame video). Salin ke web:
   `cp work/words.json web/words.json`. Caption karaoke otomatis
   mengikuti timing ini (`karaokeTimed` di `refstyle.js`, kata aktif
   kuning). Periksa `phrases.json` terhadap audio; betulkan manual
   bila ada frasa nyangkut di jeda yang salah.
4. **Adegan** — edit `web/main.js`: daftar `SHOTS` (rentang detik,
   label pojok, kamera, pose/ekspresi karakter). Label pojok diganti
   per adegan lewat `label: { text, sub, icon }`. Kartu akhir diatur
   `END_CARD` (`mode: 'bersambung'` atau `'tamat'`).
5. **Still untuk persetujuan bos** — render still tiap adegan dulu,
   kirim ke bos, tunggu persetujuan sebelum render penuh:
   `node render.mjs stills 0,90,180,...` lalu buat kontak sheet
   (`python3 sheet.py` bila perlu).
6. **Render penuh di GitHub Actions** — commit folder proyek ke repo
   `flixfakta/fakta-flix-shorts` (yang di-commit: `web/`, `render.mjs`,
   `finish.sh`, `audio.py`, `mix.py`, `timing.py`, `voice.mp3`,
   `script.txt`, `music.wav`, `sfx.wav`, `work/phrases.json`,
   `package.json`, `package-lock.json`; JANGAN commit `frames/` dan
   `out/*.mp4`). Jalankan workflow "Render Cartoon Short" dengan
   `project`, `total_frames` (= `frames30` + frame kartu akhir),
   dan `title`. 6 shard paralel; video ~75 dtk gaya v2 diperkirakan
   35–60 menit. Push/commit hanya atas izin bos.
7. **Audio** — `python3 audio.py` membuat bed musik + SFX
   (`music.wav`, `sfx.wav`), lalu `python3 mix.py voice.mp3 music.wav sfx.wav`
   mencampur jadi `mix_raw.wav`. Aturan standing bos: **musik −12 dB
   di bawah voiceover** (gain 0,25× RMS voice; sudah dikunci di
   `mix.py`) dan **tanpa low sine-sweep kick drum** (di speaker HP
   terdengar seperti kentut; bed hanya pluck, brass pad, gong pelan).
8. **Encode final** — di GitHub, job combine menjalankan
   `bash finish.sh "Judul"` → `out/<Judul>.mp4` + `out/qa_sheet.jpg`.
   Lokal juga bisa: `bash finish.sh "Judul"` setelah `frames/` lengkap.

## Aturan yang tidak boleh dilanggar

- Deterministik per frame: semua animasi fungsi dari nomor frame.
  GSAP hanya lewat `G.timeline` + `tl.seekFrame(f)`, tidak pernah
  `.play()` real-time (render shard harus identik urutan apa pun).
- Musik −12 dB di bawah VO, tanpa kick drum sine-sweep rendah.
- Still dulu, persetujuan bos, baru render penuh. Jangan timpa file
  versi yang sudah disetujui/dikirim.
- 9:16, 1080×1920, 30 fps.

## Isi template

- `web/main.js` — contoh struktur adegan (SHOTS + label pojok +
  karaokeTimed + endCard). Ganti isi adegannya, pertahankan polanya.
- `web/words.example.json` — contoh format timing; proyek nyata
  memakai `web/words.json` hasil `timing.py`.
- `audio.py` — bed musik synth (pluck/brass/gong, tanpa kick) + SFX dasar.
- `mix.py` — mix VO + musik (−12 dB) + SFX → `mix_raw.wav`.
- `package.json` — dependensi Playwright untuk GitHub Actions
  (`npm ci` butuh `package-lock.json`; buat sekali dengan
  `npm install` lokal lalu commit lock-nya).
