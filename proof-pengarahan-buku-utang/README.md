# Proof Pengarahan 20 Detik — Buku Utang Bu Sari

Proof pengarahan baru (bedah shot-per-shot Lorong Sebelas) untuk dinilai bos.
Tanpa voiceover; caption raksasa 1–3 kata mensimulasikan narasi.
Ambience/musik sangat pelan tanpa kick sine. 1080×1920, 30 fps, 600 frame.
Render lokal 6 shard paralel; tidak push ke GitHub.

## Shot list
1. 0–3 dtk Wide kosong warung subuh dari gang, lampu hangat, kabut lembut,
   tanpa tokoh. Kamera diam. Caption "JUMAT PAGI".
2. 3–5 dtk Insert buku utang terbuka di meja + pensil. Push-in sangat lambat.
   Caption "BUKU UTANG".
3. 5–8 dtk Kang Galih berjalan masuk dari ujung gang (kedalaman), membesar,
   berhenti menoleh ke buku. Kamera diam. Caption "SAYA DATANG".
4. 8–10 dtk Insert bukti: nama tercoret lunas, tulisan tangan berbeda,
   stempel LUNAS. Diam. Caption "SUDAH LUNAS".
5. 10–14 dtk Close-up reaksi Bu Sari ditahan, mata berkaca, air mata menetes,
   napas/blink halus. Push-in sangat lambat. Caption "BUKAN TULISAN SAYA".
6. 14–17 dtk Two-shot master: Bu Sari menyentuh halaman buku, Kang Galih
   menoleh dari buku ke Bu Sari. Caption "SIAPA YANG MENULIS?".
7. 17–20 dtk Frame loop komposisi wide shot 1, Bu Sari kecil di pintu warung
   memegang buku; caption "JUMAT PAGI" lalu 1 detik terakhir tanpa caption.
   Tanpa kartu TAMAT.

## Aturan yang dibuktikan
Benda dulu sebelum wajah; wide kosong → tokoh masuk dari kedalaman;
insert bukti cepat → close-up reaksi ditahan; kamera diam kecuali push-in
pengakuan/insert; arah pandang dijawab potong; durasi shot tidak seragam;
frame akhir berima dengan frame pertama untuk loop.

## Revisi skala (15 Des 2026 malam)
Bos: tokoh sebesar warung + tembus meja. Perbaikan: warung x1.5
(dinding 4.8, atap 5.55, papan 6.93), rumah x1.3 (pintu 2.8),
tokoh Galih 2.75 / Sari 2.65, meja top 0.66 setinggi pinggul,
buku skala 0.62 di meja / 0.5 dipegang. Tokoh di sisi jauh meja
(occlusion benar), loop Sari di kanan meja memegang buku di depan
badan. Render lokal selesai lebih dulu; GitHub Actions run
49592720393 di branch proof-pengarahan-skala (persetujuan bos
23:38 WIB) sebagai jalur verifikasi berikutnya.

## Revisi opak + subtitle lengkap (15 Des 2026 malam)
Bos: Kang Galih tembus warung; subtitle 1-3 kata tidak lengkap/aneh,
jangan kegedean menutupi layar. Penyebab tembus: bank kabut sprite di
depan tokoh (z -3 vs tokoh -3.55) + gradasi bawah menutupi kaki +
jalur jalan x=-2.6 di belakang etalase warung (tepi kiri warung x=-3.1)
dan semak rumah di jalur. Perbaikan: material kartu alphaTest 0.45,
depthWrite, fog:false, toneMapped:false, renderOrder di atas kabut;
bank kabut dipindah ke belakang tokoh/latar; gradasi bawah dihapus;
jalur jalan gang kiri x=-3.6 lalu belok di depan bangku ke meja;
rumah/semak penghalang digeser. Subtitle kalimat lengkap per shot,
56px maks 2 baris di bawah, kata kunci kuning, detik terakhir loop
tanpa subtitle. Render GitHub Actions (persetujuan bos 23:38 WIB).

## Upgrade komposisi + cahaya + grading (16 Des 2026 dini hari)
Berdasarkan bedah-beda-kualitas-visual.md, tiga prioritas teratas:
1. Komposisi diketatkan: wide kamera lebih dekat/rendah (papan tidak
   mendominasi, tanah kosong dipotong), close-up Bu Sari wajah/bahu,
   two-shot tanah minimal, insert buku memenuhi frame, jalur jalan
   Galih digeser agar tetap terbaca masuk dari kedalaman.
2. Cahaya praktis + bayangan: shadow map PCFSoft nyala (render ulang
   hanya saat caster bergerak), PointLight hangat lampu warung + 2
   lampu jalan menerangi dinding/tanah/meja, directional biru subuh
   pembawa bayangan, hemi dingin rendah. Tokoh terintegrasi cahaya:
   overlay sisi lampu hangat vs sisi biru (source-atop, badan tetap
   opak), tint subuh, bayangan kontak lebih kuat. Halaman buku
   MeshLambert menerima cahaya.
3. Grading/atmosfer: saturasi diturunkan + kontras, split-tone biru
   subuh vs kuning lampu, vignette halus, grain sangat halus, fog
   adegan 20-150, kabut berlapis biru di latar saja, papan nama
   diredupkan, halaman tanah digelapkan.
Shot list, gaya v3, skala, subtitle lengkap ukuran sedang, audio sama.
Render lokal 600 frame 6 shard (GitHub masih terhalang persetujuan
terpisah).

## Set warung/gang hidup + layout sisi jalan (16 Des 2026)
Prioritas 4 bedah kualitas + koreksi bos "warung jangan di tengah jalan":
jalan tanah melintas di kiri (pusat x=-3.3), warung berdiri di sisi kanan
jalan (pusat x=5.2), teras/halaman bertekstur di antara tepi jalan dan
etalase, rumah tetangga di sisi warung dan seberang jalan (jendela menyala
sebagian, jemuran, tiang listrik + kabel). Kang Galih menyusuri jalan lalu
belok masuk halaman menuju meja buku. Interior warung berlapis: rak
belakang 3 tingkat barang beragam (toples tidak identik, kaleng, botol,
bungkus kopi/gula, telur, mie instan, ketel, karung kecil), etalase kaca
isi beragam + gorengan + barang gantung (sachet, kerupuk, pisang), lampu
dalam, kalender/poster, label harga + lap di muka counter. Teras: karung
beras/gula, krat botol bertumpuk, timbangan, papan harga, sapu, ember, pot
tanaman, sepeda, batu pijakan, genangan memantulkan lampu, rumput liar di
tepi. Gunung/awan siluet biru berkabut. Barang tinggi dihindari di belakang
kepala tokoh close-up/two-shot. Render GitHub Actions (aturan tetap bos).

## Poles kualitas (16 Des 2026 dini hari)
Bos: poles lagi. Perbaikan kekurangan versi set warung:
- Wide/loop FOV 55: warung sisi kanan + jalan + rumah/jemuran/jendela
  menyala seberang kiri satu frame; foreground teras diisi jalur batu
  pijakan, genangan pantulan lampu, rumput liar, bayangan panjang;
  prop kanan (krat/pot/sepeda) utuh di frame; Bu Sari loop tidak terpotong.
- Karung beras bentuk karung sungguhan (lathe gemuk melorot, anyaman,
  mulut terikat + simpul, label), bukan vas. Lap gantung kotak-kotak
  bergelombang digeser dari tengah insert buku; latar insert diisi
  kalender + rentengan sachet.
- Gunung diredupkan menyatu kabut (fog:false, warna siluet gelap),
  garis pohon jauh menutup pita horizon pucat; kaca etalase lebih jernih
  + kusen + pantulan lampu + label harga, isi terbaca di wide.
- Akting wajah: blink halus dan arah pandang (gazeX/gazeY) digambar di
  char4; mata melirik buku/Bu Sari sesuai shot. Telapak + jari menempel
  halaman buku pada two-shot (overlay di atas kertas + pose sentuh kartu).
- Buku bukti dirawat: sampul bertekstur berlabel, tepi halaman bertumpuk,
  halaman melengkung bertekstur kertas/noda/ring kopi, tulisan tangan
  miring bervariasi, stempel LUNAS di ruang kosong bawah daftar (tidak
  bertabrakan nominal), pensil berpenghapus.
Render GitHub Actions (aturan tetap bos), 600 frame.

## Revisi telapak tangan lepas (16 Des 2026 pagi)
Bos mengirim screenshot two-shot: overlay telapak tangan datar di
halaman buku terlihat lepas menggambar di atas kertas. Perbaikan:
overlay telapak (handOverlay) dan telapak+jari di char4 (touchL/
touchR) dihapus sepenuhnya; lengan Galih/Sari menjangkau dari bahu
ke tepi meja/halaman dengan tangan bulat kecil khas v3 di ujung
lengan, terhubung lengan-badan. Shot insert/loop diperiksa, tidak
ada telapak lepas. Render GitHub Actions.

## Poles tangan terpotong + semak (16 Des 2026 pagi)
Bos: tangan tokoh detik 15 seperti terpotong; semak belukar menutupi
rumah warga. Penyebab tangan: tangan bulat berhenti tepat di garis
tepi jauh meja sehingga separuh bawahnya tertutup meja/buku, dan
ujung lengan Galih dekat tepi kartu karakter. Perbaikan: ujung lengan
two-shot diangkat ke atas permukaan meja dan ditarik masuk dari tepi
kartu, tangan bulat utuh menyambung bahu-lengan-tangan di atas tepi
halaman, tanpa telapak lepas. Semak: semak dinding rumah dikecilkan
jadi aksen sudut saja (tidak menutupi pintu/jendela/dinding), semak
pagar/pot/warung/standalone dikecilkan, pohon foreground digeser ke
latar agar rumah tetangga dan seberang jalan terbaca. Render GitHub
Actions.

## Perbaikan kotak pembatas karakter (16 Des 2026 pagi)
Bos: kotak pembatas tidak terlihat, tapi saat animasi berjalan bagian
tubuh terpotong melewati kotak, mis. tangan atau sanggul. Penyebab:
ruang desain char4 lama 600x1000 terlalu sempit — sanggul Bu Lastri
mulai y≈-41, lidah topi Mas Dedi menyentuh x=0, layangan Dimas
mencapai x≈596, tangan terentang penuh keluar kanvas. Perbaikan:
kanvas karakter diperbesar jadi 1000x1240 dengan padding aman
200 kiri/kanan, 160 atas, 80 bawah (CHAR4_CANVAS di char4.js, gambar
digeser padLeft/padTop); ukuran kartu 3D dikompensasi
(lebar h*1000/1000, tinggi h*1240/1000, geometry digeser
h*(0.5-80/1000)) sehingga skala tokoh di dunia, proporsi v3, dan
kaki menapak bayangan kontak tetap sama. Berlaku juga di
tes-warga-kampung (12 warga) dan tes-gaya-karakter-baru.
Uji pose ekstrem 12 warga: margin alpha terkecil 45px (layangan
Dimas), sanggul Bu Lastri margin atas 106px. Render GitHub Actions.

## Perbaikan kaki hilang (16 Des 2026 pagi)
Bos: kaki Kang Galih hilang parah setelah perbaikan kotak pembatas.
Penyebab: rumus kompensasi geometry kartu salah —
h*(0.5-padBottom/designHeight) menggeser kartu turun 0.15h sehingga
kaki tenggelam di bawah tanah. Rumus benar
h*((height/2-padBottom)/designHeight) agar garis tanah desain tetap
di origin mesh (placeChar menaruh origin 0.03h di bawah tanah,
sepatu y~970 menapak). Padding kanvas aman tetap (sanggul/tangan/
layangan tidak terpotong). Kamera two-shot diturunkan
(cam y 2.35 -> 1.78, mundur z 0.55 -> 1.45) agar kaki kedua tokoh
terlihat di bawah meja, tidak tertutup daun meja. Render GitHub Actions.

## Rumah kampung tahap 1 (16 Des 2026)
- Sesuai denah disetujui bos: rumah Kang Galih (timur jalan, selatan warung;
  dinding krem, genteng merah, bangku + meja buku catatan teras, lampu kuning,
  pohon mangga, jemuran samping), rumah Pak Hendra (barat seberang warung;
  dinding biru muda, atap pelana seng bergelombang + bubungan tertutup, radio
  tua antena di teras, pot berjejer rapi, pagar bambu), Bu Lastri (barat utara
  Hendra; ungu muda, tas anyaman), Mbak Rani (timur selatan Galih; biru muda,
  koper besar + kardus teras), Dimas (barat selatan Hendra; kuning, layangan +
  gelasan + bola), plus 4 rumah generik pengisi kedua sisi jalan.
- Tiap rumah: halaman + jalur batu + pagar celah gerbang, jemuran samping,
  pot, lampu teras; sebagian jendela menyala tidak seragam. Skala 1.32-1.44
  (pintu 2.84-3.10 > tokoh v3), semak aksen kecil, cahaya praktis teras
  Galih/Hendra ditambah, grading subuh dipertahankan.
- char4.js disamakan dengan tes-warga-kampung (12 warga, kanvas berpadded).
- Still: `HASH='#still' node render.mjs stills/rumah-raw 0-3` ->
  stills/rumah-01..04 + stills/sheet-rumah-kampung.jpg (1080x1920).
- Proof 20 detik tidak berubah shot list; rumah baru masuk frame wide/jalan/loop.

## Tata ulang kampung rapi (16 Des 2026 pagi)
Bos: kampung berantakan, jalan ketutup pagar; pikirkan kampung beneran,
rumah rapi tanpa mengorbankan jalan. Perbaikan: jalan koridor bersih
lebar 5,2 (x -5,6..-0,4) ujung ke ujung dengan bahu + garis tepi lurus;
garis pagar sejajar timur x=0,15 / barat x=-6,15; semua rumah skala
seragam 1,36 setback sama dari garis pagar (pusat timur 7,15, barat
-13,15), halaman depan kecil selebar plot, pagar rendah + gerbang +
jalur batu lurus; jemuran dipindah belakang rumah, pohon di belakang
rumah, prop khas di teras/halaman masing-masing; pagar tambahan tepi
jalan, jemuran melintang, batu diagonal foreground, krat/pot foreground
dihapus dari koridor. Warung tetap sisi timur tengah kampung, pagar
halaman sejajar garis timur dengan gerbang z -6..-2; Kang Galih jalan
di tengah jalan lalu belok lewat gerbang ke meja. Posisi denah tidak
berpindah. Still stills/sheet-kampung-rapi.jpg, render GitHub Actions.

## Arah hadap warung sejajar rumah (16 Des 2026 pagi)
Bos: kampung mulai rapi, posisi menghadap warung mengikuti rumah saja.
Warung diputar ry=-PI/2 sama rumah sisi timur: fasad, etalase, dan papan
sejajar garis jalan menghadap barat ke jalan, lebar membujur utara-selatan
(z -15,25..-2,35), etalase x=3,63, bangku teras x=2,13, pagar x=0,15,
gerbang z -9,5..-6,5, jalur batu lurus barat-timur z=-6,7 ke meja teras
(x=1,25,z=-8, sumbu panjang sejajar fasad). Prop teras ditata ulang di
ujung utara/selatan fasad, kamera wide/insert/close-up/two-shot/loop
disesuaikan dari sisi jalan barat, Kang Galih masuk lewat gerbang.
Jalan koridor bersih dan rumah segaris dipertahankan. Render GitHub Actions.

## Pos ronda + kentongan (16 Des 2026 pagi)
Tahap berikutnya denah: pos ronda di mulut gang jembatan, utara warung,
sudut timur-laut mulut gang (pusat x=2,9, z=-19,9). Pos terbuka khas
kampung: panggung papan + tangga barat/selatan, 6 tiang kayu, atap
pelana seng bubungan utara-selatan tertutup + gable papan, dinding
belakang timur, bale L, sarung kotak tersampir, meja kecil catur +
2 gelas kopi + teko, papan JADWAL RONDA, papan PENGUMUMAN kerja bakti,
jam dinding, papan nama POS RONDA menghadap jalan, lampu gantung
hangat + cahaya praktis. Kentongan bambu beruas tergantung braket di
sudut barat-selatan (celah bunyi, ikatan rotan, tali) + pemukul kayu
tergantung di sampingnya; terbaca dari jalan, gang, dan close-up.
Gang jembatan: jalan tanah timur bersih z -18,1..-15,5 dari bahu timur
jalan utama menuju timur, garis tepi lurus, batu pijakan dua sisi,
papan KE JEMBATAN di mulut gang, pagar garis timur depan pos dengan
celah gerbang, rumpun bambu + kabut di ujung gang arah sungai.
Rumah generik timur digeser utara z=-26,4 membuka gang; jalan koridor
bersih, rumah segaris, warung menghadap jalan tidak berubah.
Still `HASH='#still' node render.mjs stills/pos-raw 5-8` ->
stills/sheet-pos-ronda.jpg (1080x1920): wide pos di mulut gang, medium
Kang Galih + Pak Hendra ronda lampu hangat, close-up kentongan,
keramaian pagi warung pos di latar. Proof 20 detik shot list sama,
pos masuk latar wide/jalan/loop; render GitHub Actions.

## Musala + rumah Pak Wiryo (16 Des 2026 pagi)
Tahap berikutnya denah: musala di gang jembatan sebelum sungai, sisi
utara gang timur pos ronda (pusat x=10,6, z=-23,6), serambi menghadap
selatan ke gang, pagar rendah sejajar gang di garis z=-18,55 dengan
gerbang + jalur batu; gang diperpanjang bersih ke timur sampai
rumpun bambu arah sungai. Musala: dinding putih-hijau muda lis hijau,
atap bertingkat dua + kubah kecil hijau + bulan sabit emas, toa kecil
di tiang sudut depan atap menghadap gang, serambi terbuka 4 tiang,
pintu/jendela lengkung menyala hangat, papan MUSALA + jadwal salat
subuh 04.30, lampu gantung serambi + cahaya praktis, rak sandal dua
tingkat + sandal warga, bedug di ujung serambi, tempat wudu sisi
timur (bak + tiga kran + bangku + genangan), kamboja kecil sudut
halaman. Rumah Pak Wiryo kecil di samping timur musala (x=17,6):
dinding krem-hijau, atap perisai cokelat, teras bangku + peci putih +
sarung terlipat, kunci musala tergantung samping pintu, jendela
menyala, jemuran samping, pagar sejajar gang + gerbang + papan
PAK WIRYO. Rumah generik timur digeser utara z=-34,6 dan pohon
belakang digeser membuka lahan musala; jalan koridor bersih, rumah
segaris, warung menghadap jalan, pos ronda tidak berubah.
Still `HASH='#still' node render.mjs stills/musala-raw3 9-12` ->
stills/sheet-musala.jpg (1080x1920): wide gang pos ronda ke musala,
medium musala subuh Pak Wiryo membuka + warga datang, close-up
serambi/toa/rak sandal, warga berangkat subuh di gang; still 13
medium rumah Pak Wiryo. Proof 20 detik shot list sama, kubah/toa
musala masuk latar wide; render GitHub Actions.

## Jembatan + sungai + rumah Pak Karto + sawah awal (16 Des 2026)
Tahap berikutnya denah: ujung timur gang jembatan. Sungai utara-selatan
pusat x=27,5, air cokelat-kehijauan bertekstur arus + kilau subuh +
pantulan lampu, tepian lereng tanah/rumput + batu, rumpun bambu empat
sudut tepian, kabut lembut di atas air utara/selatan (latar, di belakang
tokoh opak). Jembatan papan melengkung ringan menyeberangi gang
(z=-16,8, dek y 0,48 ujung -> 0,84 tengah): papan dek melintang,
balok bawah, tiang penyangga masuk air + penguat silang, pangkal batu +
tanjakan kedua ujung, pegangan bambu dua sisi (tiang + dua rel mengikuti
lengkung), lampu hangat + cahaya praktis di kedua ujung, papan JEMBATAN
di mulut barat. Tokoh menyeberang kaki menapak dek (placeStill y=dek).
Seberang sungai: jalan setapak bersih ke timur + saluran irigasi sisi
selatan; rumah Pak Karto utara jalan setapak muka selatan (dinding
krem-cokelat lis tanah, atap perisai cokelat-merah bubungan tertutup,
teras bangku, caping tergantung + cangkul bersandar tiang, karung bibit,
bakul, ember, lampu teras, jemuran samping, pagar sejajar jalan setapak
+ gerbang + jalur batu + papan PAK KARTO). Sawah awal empat petak
(timur laut padi tinggi, utara rumah, tenggara bibit muda, ujung timur):
pematang, air memantulkan subuh, rumpun padi instanced bertahap, gubuk
sawah, orang-orangan, kabut tipis sawah jauh. Gang, musala, pos ronda,
warung menghadap jalan, jalan koridor bersih tidak berubah.
Still `HASH='#still' node render.mjs stills/jembatan-final 14-17` ->
stills/sheet-jembatan.jpg (1080x1920): wide gang musala ke jembatan,
Kang Galih menyeberang Pak Karto menunggu, close-up dek/pegangan/lampu
sungai di bawah, rumah Pak Karto + sawah Pak Karto berangkat.
Proof 20 detik shot list sama; render GitHub Actions.

## Gang barat + rumah Bu Painem + sumur tua (16 Des 2026)
Tahap berikutnya denah: gang barat dari jalan utama (mulut di celah
rumah Pak Hendra-Dimas, pusat z=-0,6) membujur barat bersih lebar 2,6
ke sumur tua di ujung gang (x=-36,8), tepi lurus + batu pijakan bahu,
papan KE SUMUR TUA di sudut utara mulut gang menghadap jalan, pagar
sisi gang ruas timur sejajar garis pagar rumah gang (utara z=-2,15,
selatan z=0,95). Rumah warga segaris kedua sisi gang skala seragam
1,36: utara generik hijau + rumah Bu Painem dekat sumur (dinding krem,
atap cokelat kemerahan, bangku + mukena putih terlipat + sajadah
tergulung + buku pengajian + ember sumur di teras, papan BU PAINEM,
lampu teras praktis), selatan generik krem/cokelat dan biru muda/abu
dekat sumur sesuai denah rumah tanpa nama; gerbang + jalur batu,
jemuran belakang rumah, sebagian jendela menyala. Lampu gang hangat
di bahu selatan x=-23,5 dan -34 lengan ke gang. Sumur tua: plaza
semen basah berkilau + genangan pantulan lampu, bibir batu bata
melingkar berlumut terbuka, dinding dalam gelap + air berkilau di
bawah, tiang utara/selatan + atap kecil pelana bubungan tertutup,
katrol berjari-jari + as + tali + timba seng tergantung di atas mulut
sumur + engkol di tiang selatan, ember/jeriken warga, bangku + gayung,
pohon besar barat laut menaungi tanpa menutupi gang, pisang, pagar
bambu sebagian roboh, kabut tipis di belakang sumur. Jalan utama
koridor bersih, rumah segaris, warung menghadap jalan, pos ronda,
musala, jembatan tidak berubah.
Still `HASH='#still' node render.mjs stills/gang-barat-final 18-21` ->
stills/sheet-gang-barat.jpg (1080x1920): wide jalan utama ke mulut
gang, medium gang rumah Bu Painem warga lalu lalang, close-up sumur
tua, Bu Painem + Bu Sari ngobrol di sumur. Proof 20 detik shot list
sama; render GitHub Actions.

## Bengkel + rumah Mas Dedi (16 Des 2026)
Tahap berikutnya denah: bengkel sisi barat jalan ujung selatan kampung
(plot barat z=26,5, setelah rumah generik merah muda), rumah Mas Dedi
sisi timur seberang jalan (plot timur z=34,8, setelah rumah generik
ungu) sesuai denah terkunci — rumah tidak di samping bengkel. Bengkel
muka terbuka menghadap timur ke jalan, fasad sejajar garis pagar barat
x=-6,15, gerbang lebar untuk motor, koridor jalan tetap bersih: atap
seng lebar miring satu arah + kasau terlihat, papan besar BENGKEL DEDI
— TAMBAL BAN • SERVIS MOTOR, neon putih dingin di bawah balok muka
(satu-satunya cahaya dingin kampung) + lampu gantung hangat di dalam,
lantai semen noda oli/bekas ban. Isi: motor bebek merah dibongkar di
stand tengah (roda belakang terangkat, bak kopling + baut terbuka,
kunci pas menempel baut di tangan Mas Dedi), papan PERALATAN kunci
pas/obeng, rak suku cadang (botol oli, kotak, ban dalam, jeriken),
meja kerja + ragum + gir + aki + lap, kompresor + selang merah,
tumpukan ban bekas, drum oli, toolbox terbuka, bak oli bekas, kalender
+ poster OLI MESIN, sepeda pelanggan di pelataran, papan BUKA di
gerbang. Rumah Mas Dedi skala seragam 1,36 pagar sejajar garis timur:
dinding biru kehijauan, atap cokelat oranye, bangku + helm merah +
toolbox + ban cadangan + jeriken oli di teras, papan MAS DEDI, lampu
teras praktis, jemuran belakang, pohon belakang rumah. Bahu jalan +
garis tepi diperpanjang ke selatan, lampu jalan + tiang listrik selatan,
kabut ujung selatan jalan. Jalan koridor bersih, rumah segaris, warung
menghadap jalan, pos ronda, musala, jembatan, gang barat tidak berubah.
Still `HASH='#still' node render.mjs stills/bengkel-final2 22-25` ->
stills/sheet-bengkel.jpg (1080x1920): wide pendekatan selatan bengkel
barat + rumah Mas Dedi timur, medium Mas Dedi servis motor Kang Galih
masuk gerbang, close-up tangan + kunci pas di mesin, warga tambal ban
(Pak Hendra langganan, Dimas menonton). Proof 20 detik shot list sama;
render GitHub Actions.

## Sekolah dasar + rumah Bu Tini (16 Des 2026)
Tahap berikutnya denah: SD di ujung gang selatan sisi barat (±180 m
dari warung, lokasi terjauh di dalam kampung), rumah Bu Tini sisi
selatan gang samping sekolah menghadap utara ke gang. Gang selatan
membujur barat dari jalan utama di selatan bengkel (pusat z=40,5,
koridor tanah bersih lebar 2,6, pagar sejajar dua sisi ruas timur,
papan KE SEKOLAH di mulut gang, dua lampu gang hangat di bahu
selatan); tiang listrik bengkel di mulut gang tidak digeser. Gedung
kelas panjang dinding kuning pucat lis hijau SD, atap genteng pelana
bubungan utara-selatan tertutup, teras bertiang + atap teras genteng,
papan besar SDN DESA KEMANG — SEKOLAH DASAR NEGERI di atas teras
menghadap halaman/gang, tiga pintu KELAS 1/2/3 (tengah terbuka:
papan tulis + cahaya hangat), jendela berpasangan dua ruang menyala
satu gelap. Isi halaman semen luas berpagar keliling + gerbang timur
di sumbu gang + jalur batu gerbang-teras + garis baris upacara:
tiang bendera merah putih tengah halaman, bel sekolah kuningan
tergantung di balok teras + tali sampai tangan Bu Tini, papan tulis
portabel SELAMAT PAGI 2+3=5 4+4=8, meja guru + buku absen terbuka +
pensil + buku paket, rak sepatu murid, pot bunga tepi teras, papan
pengumuman UPACARA SENIN JAM 07.00 dekat gerbang, ayunan halaman
selatan, ring basket + bola halaman utara, pohon besar sudut timur
laut halaman, sepeda murid parkir rapi pagar selatan, lampu teras +
lampu gerbang hangat praktis, genangan halaman. Rumah Bu Tini skala
seragam 1,36 pagar sejajar garis selatan gang: dinding biru muda,
atap cokelat, bangku teras + tumpukan buku + tas kain guru + meja
kecil buku absen + kotak kacamata, papan BU TINI, pot teras, lampu
teras praktis, sepeda ontel di halaman, batu pijakan gang-gerbang.
Karakter baru murid1/murid2 seragam SD merah putih (dasi merah, tali
ransel) gaya v3; Bu Tini cepol + tas kain sesuai sheet warga. Jalan
koridor bersih, rumah segaris, warung, pos ronda, musala, jembatan,
gang barat, bengkel tidak berubah. Still 26-29 ->
stills/sekolah-01-wide-gang-selatan.jpg, sekolah-02-bel-masuk.jpg,
sekolah-03-bel-sekolah.jpg, sekolah-04-upacara-pagi.jpg +
stills/sheet-sekolah.jpg (1080x1920): wide gang selatan anak sekolah
+ Kang Galih + Dimas menuju gerbang Bu Tini menyambut, medium Bu
Tini membunyikan bel murid berbaris Kang Galih menyapa, close-up bel
kuningan + tali di tangan Bu Tini papan tulis di belakang, upacara
pagi barisan murid + Dimas menghadap tiang bendera Bu Tini memimpin
Kang Galih menonton. Proof 20 detik shot list warung sama (regresi);
render GitHub Actions tahap ini menunggu persetujuan bos (lihat
laporan tahap) — MP4 proof di out/ masih render tahap bengkel.
Ganti nama desa (16 Des 2026, keputusan bos): kampung ini namanya
Desa Kemang (Galih hanya nama karakter, bukan nama desa). Papan
sekolah jadi SDN DESA KEMANG, judul still wide rumah jadi DESA
KEMANG; still sekolah-01..04 + sheet-sekolah dan rumah-01 +
sheet-rumah-kampung dirender ulang lokal. Proof 20 detik dirender
GitHub Actions run 49758739204 (commit 160d203, sukses ±5 mnt 20 dtk,
20,000 dtk 1080x1920 30 fps) setelah bos menyetujui repo disentuh
lagi; shot list tetap regresi warung.

## Sawah Desa Kemang (16 Des 2026)
Tahap pendukung berikutnya denah: sawah timur laut seberang sungai,
perluasan petak awal tahap jembatan tanpa menggeser petak lama, rumah
Pak Karto, gubuk kecil, jalan setapak, dan kanal selatan. Grid petak
bertahap ke utara dan timur sampai garis pohon kaki bukit: bibit muda
di air memantulkan fajar (jalur pantulan oranye), hijau tumbuh, tinggi
rapat, dan satu petak menguning siap panen di timur dengan
orang-orangan kedua berbaju merah; pematang grid terbaca, jalur
pematang selatan/timur/utara petak lama + spur batu dari jalan setapak
koridor bersih. Saluran irigasi utara dua jalur + talang bambu dari
sungai; pintu air bambu utama di kanal selatan masuk petak bibit
tenggara (bilah melintang, gagang angkat, aliran + riak, ikat bibit +
bakul anyaman di pematang) plus tiga pintu kecil di saluran utara.
Saung utama Pak Karto di pematang utara petak lama menghadap selatan:
panggung tiang, dinding anyaman, atap jerami, bangku, tikar, kendi,
caping tergantung, cangkul bersandar, nampan bibit, rantang, lampu
hangat praktis, tangga batu, papan SAUNG PAK KARTO. Bebek empat ekor
di petak bibit tenggara dengan riak air. Garis pohon utara + timur,
rumpun bambu, kabut latar di atas petak jauh; tenggara danau keramba
Pak Darma dibiarkan kosong untuk tahap berikutnya. Still 30-33 ->
stills/sawah-01-wide-sawah.jpg, sawah-02-pematang.jpg,
sawah-03-pintu-air.jpg, sawah-04-saung.jpg + stills/sheet-sawah.jpg
(1080x1920): wide jembatan/jalan setapak/rumah Pak Karto foreground
hamparan petak + saung + garis pohon Kang Galih datang Pak Karto di
pematang Dimas di spur, medium Pak Karto pegang cangkul menjelaskan di
pematang Kang Galih mendengarkan orang-orangan + petak menguning latar,
close-up pintu air bambu tangan Pak Karto di gagang air masuk petak
bibit bebek foreground, istirahat di saung Bu Painem antar rantang
Pak Karto + Kang Galih di pematang. Proof 20 detik shot list warung
sama (regresi); render GitHub Actions.

## Keramba Pak Darma (16 Des 2026)
Tahap pendukung berikutnya denah: danau kecil tenggara seberang sungai,
di ujung gang jembatan membelok selatan lewat celah pematang timur
sawah. Jalan tanah belok selatan + papan KE KERAMBA menuju dermaga
kayu berpapan KERAMBA PAK DARMA; danau beriak memantulkan fajar,
tepian lumpur + batu + ilalang, garis pohon dan siluet gunung selatan.
Grid enam petak keramba bambu/kayu berjaring di garis air dengan
pelampung drum, jalan papan utara/selatan dan antar petak; petak
tengah-utara aktif: Pak Darma menabur pakan dari ember di tangannya,
ikan naik + riak. Gubuk jaga apung di rakit barat: atap jerami,
dinding anyaman, bangku, tikar, karung PAKAN, ember, bakul ikan,
serok, gulungan tali, jeriken, caping, lampu hangat praktis, papan
GUBUK JAGA. Perahu kayu berlis tepi + bangku + dayung + ember
tertambat di barat dermaga. Kang Galih datang lewat gang jembatan,
jalan setapak timur, belokan selatan, dermaga, lalu jalan keramba.
Still 34-37 -> stills/keramba-01-wide-dermaga.jpg,
keramba-02-memberi-pakan.jpg, keramba-03-ikan-naik.jpg,
keramba-04-beli-ikan.jpg + stills/sheet-keramba.jpg (1080x1920):
wide dermaga papan nama danau grid keramba gubuk perahu Kang Galih
datang Pak Darma memberi pakan Dimas di dermaga, medium Pak Darma
menabur pakan Kang Galih menonton, close-up ember pakan tangan
menabur ikan naik beriak, Bu Sari membeli ikan di jalan keramba
Pak Darma menyambut Kang Galih + Dimas ikut. Proof 20 detik shot
list warung sama (regresi); render GitHub Actions. Tersisa
kebun/pemakaman.

## Kebun + Pemakaman Desa Kemang (16 Des 2026) — TAHAP SET TERAKHIR
Tahap pendukung terakhir denah: barat laut di belakang sumur tua,
sudut paling tua kampung. Setapak tanah meneruskan plaza sumur ke
barat (papan KE PEMAKAMAN + KE KEBUN di tepi plaza): kebun di sisi
selatan setapak, pemakaman di sisi utara. Kebun: pagar bambu
sejajar setapak + gerbang, bedengan cabai berbuah merah/kuning,
singkong, rumpun pisang, pepaya berbuah, mangga, tumpukan kompos,
gembor, bakul panen, bangku + caping tergantung, layangan Dimas.
Pemakaman: pagar bambu + semak pagar keliling, gerbang selatan
berpapan PEMAKAMAN DESA KEMANG dengan daun gerbang terbuka, jalur
batu tengah di antara baris makam (tidak di atas makam), 26 makam
gundukan tanah + nisan kepala/kaki (sebagian berlumut tua, sebagian
baru, beberapa bertabur bunga), kendi air + bakul bunga di jalur,
empat kamboja berbunga putih-merah muda dengan kelopak jatuh,
beringin tua berakar gantung di sudut barat laut menaungi makam
paling tua, bangku + lampu taman hangat dekat gerbang, sapu lidi.
Nada hangat dan hormat: ziarah Jumat, Pak Wiryo menyapu, Bu Painem
tabur bunga; Kang Galih datang lewat gang barat + sumur tua lalu
setapak. Garis pohon + siluet gunung barat menutup horizon senja.
Still 38-41 -> stills/pemakaman-01-wide-gerbang.jpg,
pemakaman-02-ziarah-jumat.jpg, pemakaman-03-tabur-bunga.jpg,
pemakaman-04-panen-kebun.jpg + stills/sheet-pemakaman.jpg
(1080x1920): wide setapak gerbang papan nama beringin Galih datang
Wiryo di dalam Dimas di kebun, medium ziarah Jumat Wiryo menyapu
Painem tabur bunga Galih tiba di jalur batu, close-up tabur bunga
tangan Painem di atas gundukan nisan + kelopak, panen kebun Bu Sari
petik cabai Galih + bakul Dimas main layangan. Proof 20 detik shot
list warung sama (regresi); render GitHub Actions.
SEMUA TAHAP SET DESA KEMANG SELESAI: warung, rumah warga segaris,
pos ronda + kentongan, musala + rumah Pak Wiryo, jembatan + sungai
+ rumah Pak Karto, gang barat + rumah Bu Painem + sumur tua,
bengkel + rumah Mas Dedi, sekolah SDN Desa Kemang + rumah Bu Tini,
sawah + saung Pak Karto, keramba Pak Darma, kebun + pemakaman.
