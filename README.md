# Render Cartoon Short — GitHub Actions Paralel (Gratis)

Render video cartoon Fakta Flix yang tadinya 3 jam jadi **30-45 menit**, tanpa laptop, tanpa bayar. Caranya: 1.470 frame dipecah jadi 6 bagian, masing-masing di-render di mesin GitHub yang berbeda secara bersamaan, lalu digabung jadi MP4.

## Yang Kakak butuhkan

- Akun GitHub (gratis, bisa daftar dari HP di github.com)
- Repo di GitHub, **Public lebih bagus** karena menit Linux-nya unlimited. Repo Private juga bisa, jatahnya 2.000 menit/bulan = sekitar 10 video.
- File project video (sudah disiapkan Beibei di paket ini)

## Langkah 1 — Buat repo dari HP (5 menit)

1. Buka github.com di browser HP, login.
2. Tap `+` → **New repository**.
3. Nama repo: `fakta-flix-shorts`
4. Pilih **Public** (supaya gratis unlimited).
5. Centang **Add a README file**, tap **Create repository**.

## Langkah 2 — Upload file project (Beibei yang siapkan)

Beibei sudah menyiapkan folder bersih `fakta-flix-shorts/` dari project Leak Bali:
- `leak-bali/web/` — dunia, karakter, cerita
- `leak-bali/render.mjs`, `finish.sh`, `audio.py`, `mix.py`, `timing.py`
- `leak-bali/voice.mp3`, `script.txt`, `music.wav`, `sfx.wav`, `mix_raw.wav`
- `leak-bali/work/phrases.json` — total frame 1.470
- `leak-bali/package.json` — Playwright
- `.github/workflows/render.yml` — workflow paralel 6 shard
- `.gitignore` — frames/ dan MP4 tidak ikut ter-upload

Yang **tidak** ikut (supaya repo tetap kecil): `frames/` (350 MB), `out/*.mp4`, `node_modules/`, `stills/`.

Upload-nya bisa lewat GitHub web (Add file → Upload files) kalau file-nya kecil, atau Beibei yang push lewat terminal kalau Kakak sudah buat repo-nya dan kasih nama repo-nya.

## Langkah 3 — Jalankan render

1. Di repo GitHub, buka tab **Actions**.
2. Pilih **Render Cartoon Short** di kiri.
3. Tap **Run workflow**.
4. Isi:
   - **project:** `leak-bali`
   - **total_frames:** `1470`
   - **title:** `Penyihir-Bali-yang-Bukan-Sekadar-Jahat`
5. Tap **Run workflow**.

Akan muncul 6 job `Render shard 0` sampai `5` yang jalan bareng, lalu 1 job `Gabung jadi MP4`.

Perkiraan waktu: tiap shard 245 frame × ~7 detik = ~28 menit + setup ~3 menit = **~31 menit**. Total menit yang terpakai: 6 × 31 = 186 menit, tapi waktu tunggu Kakak cuma ~31 menit.

## Langkah 4 — Download hasilnya

1. Setelah job `Gabung jadi MP4` selesai (tanda centang hijau), buka job itu.
2. Di bawah, ada **Artifacts** → `video-final`.
3. Download, di dalamnya ada MP4 + `qa_sheet.jpg`.
4. Cek QA sheet-nya seperti biasa. Kalau ada frame beku/hitam, kabari Beibei.

## Kalau ada yang gagal

- **Satu shard gagal, yang lain sukses:** jangan run ulang semuanya. Buka workflow run-nya → **Re-run failed jobs**. Hanya shard yang gagal yang jalan ulang.
- **Frame tidak lengkap di job gabung:** job gabung sengaja digagalkan kalau jumlah frame tidak sama dengan `total_frames`. Cek shard mana yang jumlah frame-nya kurang, re-run shard itu.
- **Habis jatah menit (repo Private):** jatah reset tiap awal bulan. Solusi: ubah repo jadi Public (Settings → Change visibility), atau tunggu bulan depan.
- **Artifact shard hilang:** shard hanya disimpan 1 hari. Kalau lewat 1 hari baru mau gabung, harus render ulang. Video final disimpan 7 hari, jadi segera download.

## Untuk video berikutnya

1. Buat folder baru di repo, contoh: `lawang-sewu/`, dengan isi yang sama (web/, render.mjs, dll).
2. Jalankan workflow lagi dengan `project: lawang-sewu`, `total_frames` dari `work/phrases.json` video itu, dan `title` yang baru.
3. Tidak perlu ubah `render.yml`.

## Yang tidak berubah

- Kualitas video sama seperti render di mesin Beibei (1080×1920, 30 fps, CRF 17).
- Audio tetap dari `mix_raw.wav` yang sama, musik/SFX tetap -6 dB.
- `finish.sh` tetap yang sama, termasuk cek freeze/black dan loudness -14 LUFS.
