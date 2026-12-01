# PLAN V3 — Ban Bekas Pakde Slamet (Tahap 1: kode + stills)

Status: **SHEET REVISI RAIN v2 SELESAI — 5 still hujan diganti, sheet_v3.jpg
sudah Rain v2, SIAP ditunjukkan ke bos untuk persetujuan render penuh.**
Render penuh GitHub HANYA setelah bos menyetujui sheet revisi. V2 JANGAN di-upload / ditimpa. File hujan 2D lama tersimpan di stills/v3/old-rain/ + sheet_v3_oldrain.jpg (backup sheet lama).

## Yang diperbaiki dari v2 (7 poin bos)
1. **Gerak nyata** — walk() + arm pose berubah per fase: Pakde membungkuk (tilt 12, R 'reach') lalu mengangkat ban (R 'lift', ban naik 0.15→0.7 m); Andi BERJALAN (S5, step phase), LARI (S15–S16, speed 1.9, arms 'up', tilt 9), Pakde berjalan pergi bawa keranjang (S12), Andi mengintip (S12). Idle diperbesar: bob 0.05, tilt 5, headTilt 5.5.
2. **Set variatif + tokoh tambahan** — 5 set: Gang Melati, INTERIOR rumah Pakde (S10/S11: dinding dalam, lantai kayu, karpet merah, foto berbingkai, lampu gantung), beranda rumah Andi (S8), close-up selokan (S3/S4/S9), jalan hujan/banjir (S14–S17). Figuran: 3 warga S2, 3 warga di foto S11, 2 warga S14, 1 petugas truk sampah S13 (reuse outfit civA/civB/civC/workA/workB).
3. **Hujan visual** — fxAt() tidak lagi kosong: garis hujan jatuh tiap frame (S9 rintik 40 garis, S14–S17 deras 60 garis + cipratan), tanah basah (wetPlane gelap), air mengalir di selokan S9 (flowPlane), petir jauh S14 (flash 0.35, 3 frame tiap ~110 frame). S9 kembali cahaya hujan/soft, bukan pagi.
4. **Close-up + mouth flap** — S6/S7/S17: kamera punch-in fov 34→33, kepala + bahu memenuhi frame. Mouth flap: varian FACE baru di roman.js (talk_neutral_open/mid, talk_stubborn_open/mid, talk_smile_open/mid), siklus buka/tengah/tutup tiap 4 frame mengikuti jendela bicara di phrases.json. BUKAN lip-sync fonem sejati.
5. **Ikut storyboard baris demi baris** — lihat checklist di bawah.
6. **Stills dulu** — 19 stills tengah shot + 17 frame bukti gerak/mulut, 1 proses Chromium berurutan.
7. **V2 aman** — out-github/*.mp4 dan stills/a/ tidak disentuh. Stills v3 di folder baru stills/v3/.

## File
- Kode: web/story.js (ditulis ulang v3), web/main.js (set baru: bike, interior, porch, doorSet, peekFence, basket, liftTire, tiltFence, wetPlane, flowPlane; foto banjir kini 3 warga + kotak ungu), web/roman.js (varian FACE talk_*), web/toon.js (dibangun ulang: cat toonbase.js roman.js).
- Stills: stills/v3/f0060..f2410.jpg (19 frame tengah), stills/v3/sheet_v3.jpg (5×4).
- Bukti gerak: stills/v3/motion/ (f0030/f0090 S1 membungkuk→angkat; f0560/f0590 S5 jalan kaki bergantian; f1470/f1500 S12; f1850/f1880 S15 lari; f2230/f2243/f2320 S18; f1806-lightning.jpg petir S14).
- Bukti mulut: stills/v3/flap/ (f0696 terbuka / f0704 tertutup S6; f0792/f0800 S7; f2160/f2168 S17).

## CHECKLIST 19 ADEGAN (dibaca dari stills, bandingkan storyboard.md)
| Adegan | Frame | Status | Bukti visual |
|---|---|---|---|
| S1 Pakde menumpuk ban tiap pagi | 60 | OK | Pakde di gang, ban terangkat di depannya. Bukti gerak: f0030 membungkuk (tilt 12, tangan meraih ke tanah) → f0090 tegak, ban naik setinggi pinggang. |
| S2 Warga heran berbisik | 189 | OK | 3 warga figuran (civB/civC/workA) bergerombol di ujung gang, Pakde bekerja di latar kanan. |
| S3 Ban seperti pagar kecil | 303 | OK | Close-up 3 tumpukan ban di tepi selokan, ban merah di tengah. |
| S4 Ban merah dari sepeda tua | 434 | OK | Ban merah di tengah tumpukan; sepeda tua di belakangnya — stang + busur roda terlihat di kanan atas, bersandar di dinding. |
| S5 Andi lewat menutup hidung | 588 | OK | Andi tangan di pipi/hidung, ekspresi jijik, ban di samping. Bukti jalan: f0560 vs f0590 kaki bergantian maju + posisi bergeser. |
| S6 Andi protes (close-up) | 710 | OK | Close-up kepala + bahu, alis marah, mulut TERBUKA lebar. Bukti flap: f0696 mulut O besar → f0704 mulut tertutup (frown). Tangan menunjuk masuk frame. |
| S7 Pakde "Nanti kamu juga tahu" (close-up) | 832 | OK | Close-up Pakde tersenyum misterius, mulut 'o' kecil (fase flap mid). Andi bingung di shot yang sama (ekspresi stubborn). Bukti flap: f0792/f0800. |
| S8 Andi di beranda, usir nyamuk | 967 | OK | Andi di lantai kayu beranda rumah, tangan kiri melambai (wave) mengusir nyamuk, ekspresi kesal. Titik nyamuk ada tapi halus (bergerak tiap frame); isyarat utama adalah lambaian tangan. |
| S9 Hujan rintik, air mengalir | 1099 | OK — Rain v2 | Garis hujan rintik (Rain v2, drizzle 0.55) di seluruh frame, tanah basah gelap, ban terbaca, cahaya hujan/soft (bukan pagi). Air mengalir di selokan (flowPlane). |
| S10 Interior, foto lama, Pakde sedih | 1233 | OK | Dinding dalam + lantai kayu + karpet merah + foto berbingkai di dinding, Pakde menatap foto, ekspresi Sedih/Menyesal (frown). Lampu gantung sudah dipindah ke sudut — tidak lagi menutupi foto. Catatan kecil: langit terlihat di atas tepi dinding belakang (dinding 2,9 m). |
| S11 Close-up foto banjir | 1367 | OK | Foto memenuhi frame: Gang Melati terendam setinggi lutut, 3 warga mengangkat barang (kotak UNGU di atas kepala — dulu coklat, sama warna rumah jadi tak terbaca). |
| S12 Pakde pergi bawa keranjang, Andi mengintip | 1505 | OK | Pakde berjalan membawa keranjang pasar (terlihat jelas di tangan), Andi mengintip dari balik pagar kayu di kanan, ekspresi bingung (swirl bingung di dekat kepala). |
| S13 Andi + petugas angkat ban ke truk | 1635 | OK | Truk hijau + 2 ban di bak, petugas (topi ungu, seragam teal) di kiri truk, Andi di kanan, keduanya pose angkat. Selokan di belakang kosong (ban sudah di truk). |
| S14 Langit mendung, hujan deras, petir | 1758 | OK — Rain v2 | Hujan deras Rain v2 (storm 1.0, miring kena angin) di seluruh frame, langit gelap, 2 warga (civB rok pink, workA) lengan terangkat menutup jendela, lampu jalan menyala. Petir: bolt DIMATIKAN (tidak terlihat 2× uji), flash dipertahankan — bukti flash f1806 di rain-test/ (frame memutih, hujan tetap jalan). |
| S15 Air meluap, tanah longsor, pagar miring | 1892 | OK — Rain v2 | Andi LARI (lengan terangkat, mata melotot, mulut O) di tengah frame, pagar kayu MIRING, genangan biru gelap, hujan deras Rain v2 (wajah Andi bersih, tidak ada garis menembus wajah seperti hujan lama), ring ripple di genangan. |
| S16 Andi di ambang pintu, air hampir masuk | 2021 | OK — Rain v2 | Andi di ambang pintu gelap, mata melotot, tangan menahan pintu (R 'reach'), hujan Rain v2 di depannya (kotak spawn diperkecil khusus S16 — lihat catatan Rain v2). Wajah bersih. Catatan: hujan S16 paling ringan dari 5 adegan hujan (lihat Batasan jujur). |
| S17 Pakde pulang basah kuyup: "Ban itu tanggulnya" | 2143 | OK — Rain v2 | Close-up Pakde di tengah hujan deras Rain v2, garis hujan jelas di latar, wajah bersih, keranjang terlihat di kanan bawah. Bukti flap: f2160 mulut O terbuka di tengah jenggot → f2168 tertutup. |
| S18 Andi berlari mengambil ban, susun kembali | 2277 | OK | Andi lengan terangkat (fase lari) di samping tumpukan ban, Pakde membantu di belakang, ban angkat di kaki Andi. Bukti gerak: f2230/f2243/f2320. |
| S19 Hujan reda, langit terang, ban utuh | 2410 | OK | Andi & Pakde berdiri berdampingan di tepi selokan, langit terang, tumpukan ban utuh. Tetap berdiri (kartu tidak bisa duduk — sudah disetujui sebagai batas). Sarung Pakde tetap bawahan tunik coklat. |

**Hasil: 19/19 OK, 0 BELUM.**

## Batasan jujur (tetap berlaku)
- Mouth flap = siklus buka/tengah/tutup, BUKAN lip-sync fonem sejati.
- Karakter kartu tidak bisa menggenggam dengan jari, tidak bisa duduk (S19 berdiri).
- S4 sepeda sebagian tertutup tumpukan ban (sesuai storyboard: "di belakang ban merah").
- S8 titik nyamuk halus; isyarat utamanya lambaian tangan.
- S10 langit terlihat sedikit di atas dinding interior.
- S14 flash petir cukup kuat (frame memutih) tapi hanya 3 frame tiap ~110 frame.

## Langkah berikut (butuh persetujuan bos)
1. Bos lihat sheet_v3.jpg → setuju / minta revisi.
2. Jika setuju: salin project ke repo fakta-flix-shorts, trigger GitHub Actions (project=ban-bekas-pakde-slamet, total_frames=2473), QA video, serahkan. V2 tetap JANGAN di-upload.

## Rain v2 — procedural-weather (uji 2 frame, 2026-12-01)
Status: **UJI LOLOS, INTEGRASI SELESAI 2026-12-01 ~21:07 WIB — 5 still hujan
Rain v2 sudah menggantikan hujan lama di stills/v3/ dan sheet_v3.jpg sudah
diregenerasi (Rain v2). Sheet revisi SIAP ditunjukkan ke bos.**
Petir: bolt dimatikan setelah 2× uji gagal + verifikasi ulang hash-identik,
flash dipertahankan. S16 sempat nyaris tanpa hujan — diperbaiki dengan kotak
spawn khusus (lihat Rencana integrasi langkah 2).

### Sumber
- Repo: https://github.com/CK42BB/procedural-weather-threejs — **Lisensi MIT,
  Copyright (c) 2026 Kingsley.** Boleh dipakai, diubah, dan didistribusikan
  dengan mencantumkan copyright notice (dicantumkan di header web/rain.js).
  Clone hanya di /tmp/procedural-weather-threejs (tidak masuk workspace).
- Yang dipakai: Rain (LineSegments + shader), Splash (ring cipratan), Lightning
  (bolt cabang + flash). Snow/Dust/Aurora/Rainbow dan bagian WebGPU compute
  (WGSL) TIDAK dipakai.

### Kompatibilitas — WebGL2 fallback BISA dipakai di r160/SwiftShader, dengan 3 adaptasi
Skill itu menargetkan Three r170+ / WebGPU-first, tapi shader hujannya sendiri
adalah GLSL biasa (vertex shader + mod() wrapping) dan jalan di WebGL2 —
Three r160 sudah WebGL2. Yang TIDAK kompatibel apa adanya dan sudah diperbaiki:
1. `Math.random()` di build/update (RainSystem, Lightning, Splash) → hash
   deterministik `fract(sin(n)*43758.5453)` dari index/nomor strike.
2. `performance.now()` sebagai `time` → uniform `time = f / 30` (waktu frame).
3. `gl_VertexID` di rain.vert → atribut `aTop` (0 = ujung atas, 1 = ujung bawah).
4. Alpha skill (0.35 × 0.35 ≈ 0.12, nyaris tak terlihat) → vAlpha 0.85,
   opacity 1.0, warna (0.62, 0.72, 0.88), NormalBlending.
5. Count skill 30K–80K → 600 tetes dalam kotak 14×7×14 m mengikuti titik
   pandang kamera (shot 9:16 sempit). Tiap tetes = 3 garis sejajar (offset
   x ±0.025 m) karena linewidth WebGL selalu 1 px — trik penebal, tetap 1 draw call.
6. Mesh hujan ditandai `userData.ndSkip` supaya pass normal+depth engine
   (swapForNd di main.js) menyembunyikannya — hujan tidak kena outline tinta
   dan tidak merusak depth pass. depthTest tetap aktif di colour pass, jadi
   hujan di balik rumah/karakter tertutup dengan benar.

### File yang diubah (sudah, hanya untuk uji)
- BARU: web/rain.js — `createRain(scene)` → `{ update(f, cam, shotId, look) }`.
  Preset per shot (dari weather-types.md): S9 drizzle (intensity 0.55, gravity
  -9, dropLength 0.8, wind 1.2, splash 24); S14 storm (1.0, -14, 0.6, wind 2.5,
  splash 48 + petir); S15/S16 heavy (0.9, -13, 0.55, wind 2.2, splash 48,
  groundY 0.25 di atas genangan); S17 heavy (0.85). Hujan MATI di shot lain
  (termasuk interior S10/S11 — tidak ada hujan di dalam ruangan).
- web/story.js: `export const RAIN_V2 = true` + hujan 2D lama di fxAt() dimatikan
  saat flag ini aktif (ubah ke `false` untuk kembali ke hujan lama).
- web/main.js: `import { createRain }` + `rainSys.update(f, camera, S.id, C.look)`
  di renderFrame (pure function of f). Tanah basah tetap wetPlane/flowPlane
  lama; ripple ring menambah kesan basah.
- Petir S14: bolt cabang (midpoint displacement, seed = nomor strike) + flash
  cam.flash yang sudah ada; bolt hanya tampil 3 frame pertama tiap ~110 frame.

### Hasil uji (2 frame, 1 Chromium berurutan)
- LAMA: stills/v3/f1099.jpg (S9 rintik) + stills/v3/f1892.jpg (S15 deras) —
  ~20 garis putih tebal tersusun seperti grid, menembus wajah Andi di S15,
  tanpa cipratan yang terbaca.
- BARU: stills/v3/rain-test/f1099.jpg + stills/v3/rain-test/f1892.jpg —
  S15 deras: hujan padat, miring kena angin, terbaca jelas di langit gelap,
  wajah Andi bersih (tidak ada garis tebal menembus wajah), ring ripple kecil
  di atas genangan. S9 rintik: garis lebih panjang dan lebih banyak dari
  sebelumnya, terbaca sebagai rintik di seluruh frame + 3 ring kecil di jalan.
- Perbaikan selama uji: (1) splash ring pertama terlalu besar/terang (seperti
  gelembung sabun) → ring tipis 0.8–1.0, skala max ~0.15 m, opacity 0.32,
  warna 0x9db8d8, dan hanya di depan titik pandang (cipratan di antara kamera
  dan titik pandang jadi raksasa); (2) garis dekat kamera jadi goresan
  sepanjang frame → near-fade di shader (pudar <1,6 m dari kamera);
  (3) rintik S9 terlalu samar → intensity 0.4→0.55, dropLength 0.45→0.8.
- Determinisme TERBUKTI: f1892 di-render 2×, SHA256 identik
  (631a193fa87bc409a148aaa508139f952635d4ba542032a419c2e2704b91a2b9).
- Biaya render lokal: ~24–32 dtk/frame (VM, CPU bersama) vs ~15–20 dtk
  sebelumnya. Di runner GitHub (4 vCPU) v2 butuh 14–28 mnt/shard; perkiraan
  v3 masih dalam batas timeout 120 mnt/shard — pantau waktu shard saat
  render penuh; kalau mendekati batas, turunkan heavy count 600→450.

### Batasan jujur (tetap berlaku)
- Garis hujan adalah 1 px (batas WebGL) yang ditigakan; di still yang
  diperbesar masih terlihat sedikit putus-putus seperti rantai titik. Di
  video 30 fps garisnya bergerak 9–14 m/dtk dan mata menyatukannya sebagai
  hujan — ini alasan uji 2 frame masih dinilai lolos, tapi bos harus
  menilainya juga dari video, bukan hanya still.
- **S16 hujan paling ringan:** di still final f2021 hanya ~10 garis yang
  terbaca (bagian atas + pinggir frame), tanpa ripple yang terlihat —
  volume frustum di depan pintu kecil dan pintu gelap membuat kontras
  rendah. Di video gerakan jatuh akan menambah kesan hujan, tapi kalau bos
  masih merasa S16 "tidak ada hujan", opsi berikutnya: naikkan jumlah
  tetes khusus close-up (butuh mesh hujan kedua / count per-preset) atau
  kembalikan kartu hujan 2D hanya untuk S16. Garis diagonal samar
  (tetes sangat dekat kamera) masih terlihat tipis di pojok kiri atas f2021.
- **S14 flash kuat:** f1806 (frame kilat) memutih hampir seluruh frame —
  hanya 3 frame tiap ~110 frame di video, jadi kilat sesaat, tapi di still
  terlihat ekstrem. Bukan still S14 yang dipakai (f1758), jadi tidak
  memengaruhi sheet.
- Petir S14 (bolt garis) DIUJI 2026-12-01 ~21:00 WIB dan GAGAL 2× — tidak
  terlihat di f1695 maupun f1806, baik 1 garis (0xeef2ff) maupun 3 garis
  sejajar putih (offset ±0.04 m, trik penebal hujan). Penyebab: garis putih
  kalah oleh flash (frame memutih 35%) dan sebagian besar bolt tertutup atap
  rumah dari sudut kamera S14 (pos [0.2,2.2,5.0], look [0,1.4,-6.0]).
  KEPUTUSAN sesuai rencana: bolt DIMATIKAN (`BOLT_ENABLED = false` di
  web/rain.js, kode disimpan untuk nanti), flash dipertahankan — flash
  sudah terbukti di v3 dan dibaca sebagai petir. Uji ulang f1806 setelah
  dimatikan: tidak ada error, flash + hujan deras tetap jalan.
  Kalau mau dihidupkan lagi: pindahkan bolt ke langit kiri yang terbuka
  (x ≈ -4.5..-2.5, z ≈ -14..-10), jangan di tengah frame.
- Tidak ada pantulan air / permukaan basah reflektif sungguhan (butuh
  onBeforeCompile + PMREM seperti di skill — terlalu berat untuk engine
  ini, di luar cakupan). Yang ada: wetPlane gelap + flowPlane + ripple.

### Rencana integrasi (setelah bos menyetujui rain-test)
1. ~~Uji 1 frame S14 (f1806) untuk bolt petir~~ — SELESAI 2026-12-01: bolt
   tidak terlihat, dimatikan, flash dipertahankan (lihat di atas).
   DIVERIFIKASI ULANG 2026-12-01 ~21:05 WIB: f1806 di-render ulang dari kode
   final, SHA256 identik dengan rain-test/f1806.jpg
   (53a35bcd94c3d49dd97f79540d3d74eb84c36bdc3250ab63e88614c368b66c44) —
   frame flash tanpa bolt, hujan deras tetap jalan. Keputusan bolt MATI final.
2. ~~Ganti 5 still hujan di stills/v3/ (S9, S14, S15, S16, S17) dengan frame
   Rain v2, perbarui sheet_v3.jpg + checklist PLAN-V3.~~ — SELESAI 2026-12-01
   ~21:07 WIB: 5 frame hujan 2D lama dipindah ke stills/v3/old-rain/
   (f1099, f1758, f1892, f2021, f2143 — TIDAK dihapus), diganti versi Rain v2
   (S9 f1099, S14 f1758, S15 f1892, S16 f2021, S17 f2143); sheet lama
   dibackup ke stills/v3/sheet_v3_oldrain.jpg; sheet_v3.jpg diregenerasi
   5×4 (19 still, sel terakhir hitam) dan sheet_v3_rain2.jpg disamakan
   isinya dengan sheet baru. Keempat frame S9/S14/S15/S17 di-render ulang
   dari kode final dan SHA256-nya identik dengan rain-test/ (determinisme
   terkonfirmasi ulang). Checklist di atas sudah ditandai Rain v2.
   **Perbaikan S16 selama penggantian:** frame Rain v2 pertama f2021
   nyaris TANPA hujan terlihat — kamera close-up ambang pintu (jarak
   kamera–pintu cuma ~3,3 m) membuat kotak spawn 14×7×14 m terlalu renggang
   (kepadatan ~0,44 tetes/m³) dan cipratan jatuh di balik pintu (tertutup).
   Perbaikan di web/rain.js (preset s16 saja): kotak spawn diperkecil
   (radius 4, height 5 → ~1,9 tetes/m³), intensity 0.9→1.0, cipratan
   dipindah ke lantai depan pintu (splashY 0.07, splashZ0 +2.5, depth 4).
   Percobaan dropLength 1.0 DITOLAK: garis jadi goresan diagonal panjang
   menyeberang frame + satu garis samar membelah wajah Andi — dikembalikan
   ke 0.55. Frame final f2021 (SHA256
   25f9d56f9bcf5f8b804082578351a058c0c1b8b6f07427ce3191e2835146b955):
   ~10 garis hujan terbaca di bagian atas/pinggir frame, wajah bersih.
   Masih adegan hujan paling ringan — lihat Batasan jujur.
3. Bos setujui sheet v3 revisi → salin project ke repo, trigger GitHub
   (project=ban-bekas-pakde-slamet, total_frames=2473), QA video, serahkan.
   Rollback kapan saja: set `RAIN_V2 = false` di web/story.js (hujan lama
   masih ada di old-rain/ + sheet_v3_oldrain.jpg).
