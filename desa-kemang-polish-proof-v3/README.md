# Proof polesan Desa Kemang V3 — kamera & gerakan

Satu adegan 17,2 detik, 1080x1920, 30 fps, 516 frame, 4 shot.
Adegan sama dengan v2 (kentongan pos ronda senja, bukan warung) supaya
bos bisa membandingkan langsung. Bos 18 Des 17:46: yang paling kurang
dibanding Lorong Sebelas adalah kamera dan gerakannya. Render MP4 di
GitHub Actions (aturan bos: selalu GitHub). Set Roamwright (MIT,
copyright Enes TAYLAN) — lihat `vendor-roamwright/LICENSE`.

## Diagnosis robotik v2 -> perbaikan v3

1. **Kamera tracking terkunci tokoh** (eye = posisi tokoh - offset
   persis) -> kamera mengikuti dengan lag 0,45 dtk + handheld mikro
   halus (drift napas 1-2 cm, roll sangat kecil), bukan goyang.
2. **Pose tokoh melompat antar-bucket cache** (fase langkah 1/24,
   bahu/lengan/kepala 1/4, bob 4 unit) -> bucket halus (fase 1/72,
   pose 1/24, bob 1 unit), gerak nyaris kontinu per frame.
3. **Gerak linear/berhenti mendadak** -> semua easing smootherstep /
   profil kecepatan lonceng; push-in kentongan terus mendekat pelan
   selama tok, tidak berhenti di tengah.
4. **Tokoh tanpa antisipasi** -> profil kecepatan nyata: ramp berangkat,
   tok pertama -> deselerasi 2,7 dtk, lirikan sebelum menoleh penuh,
   lengan naik dengan overshoot kecil lalu settle, napas idle, kedip,
   secondary motion ekor headband (tertinggal fase langkah) + kelim
   kemeja + ayunan lengan berlawanan kaki.
5. **Warga latar kaki meluncur** (fase dari waktu, posisi easing) ->
   fase langkah dari jarak tempuh masing-masing.
6. **Shot pendek-pendek** (5 shot/14 dtk) -> 4 shot/17,2 dtk, hold
   1-2 dtk sesudah tok/reaksi, potongan pada beat bunyi, subtitle fade.

Shot: S1 wide lag-follow 0-6,2 (parallax pagar foreground) ->
S2 over-shoulder 6,2-10,8 (berhenti, menoleh, hold bernafas) ->
S3 insert kentongan push-in 10,8-14,4 -> S4 reaksi ditahan
14,4-17,2 (tok terakhir 15,6, tanpa subtitle di akhir).

Audio tok masih ketukan kayu CC0, bukan kentongan asli (proof saja).

## Hasil render GitHub + penilaian jujur

Run final 50283609425 (12 shard + combine, ~6,5 menit; dua run
sebelumnya 50281101778/50282261631 dibuang sesudah QA menemukan kepala
Galih menyusup frame insert dan bank kabut menyusup depan frame reaksi
— keduanya diperbaiki, bukan diabaikan). MP4 17,2 dtk 1080x1920 30fps
H.264+AAC 27,0 MB, blackdetect bersih, deterministik (seek frame 300
dua kali hash sama).

Bukti gerak lebih halus (beda antar-frame, di luar potongan shot):
v3 mean 1,87 / p95 3,67 / maks 6,2 vs v2 mean 2,65 / p95 5,93 /
maks 10,36 — tidak ada lagi lompatan pose bucket.

Skor jujur kamera+gerakan: v2 ~6/10 -> v3 ~7,5/10. Keseluruhan proof
~7,3/10 (v2 7/10), kira-kira 72-77% rasa visual Lorong Sebelas pada
adegan ini, belum parity. Naik nyata: kamera bernafas tidak terkunci
tokoh, parallax pagar, hold lama, deselerasi antisipasi, secondary
motion, potongan pada tok. Masih kurang: kartu tokoh tetap frontal/
belakang 2D (tidak ada putaran tubuh 3D sungguhan), kepala belakang
masih kotak gelap besar, set low-poly, jendela kuning sejajar kepala
di shot reaksi, audio tok bukan kentongan asli, handheld mikro sangat
halus mungkin nyaris tak terbaca di HP (sengaja: grammar mereka kamera
hampir diam).
