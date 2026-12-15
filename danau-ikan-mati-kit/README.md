# Danau Ikan Mati — versi kit, tahap 1 (still persetujuan bos)
- Pengganti versi Claude yang ditolak (hook danau malam kosong + karakter kaus oranye):
  hook detik pertama pagi, ikan mati mengambang memenuhi keramba, Pak Darma panik,
  Kang Galih resmi headband putih.
- VO Google TTS Puck 71,40 dtk; 26 jeda >0,30 dtk dipadatkan cap 0,28 dtk
  (compress_voice.py, isi suara utuh) -> voice.wav 64,72 dtk.
- Total 68,2 dtk / 2046 frame @30fps: VO + tahan penutup ~3,5 dtk, TANPA kartu TAMAT.
- 17 adegan (storyboard.md), timing silence-align (work/phrases.json, web/words.json),
  karaoke kata aktif kuning + label pojok per adegan.
- Aset Sculta 0.4.6 (make_assets.py -> assets-src/*.sculta -> web/assets/*.glb):
  keramba 25 KB, perahu 14 KB, ikan-hidup 64 KB, ikan-mati 64 KB, karung-pakan 70 KB.
  Origin semua di dasar (y=0, dicek bbox GLB): nempel air/dermaga, tidak melayang.
- TANPA titik-titik partikel: gas belerang = kabut lembut berlabel, hujan = garis miring,
  cipratan = cincin air.
- Audio siap: music.wav + sfx.wav danau (riak, burung, ciprat, angin/hujan, whoosh),
  mix_raw.wav 68,2 dtk, musik terukur -12,0 dB di bawah VO tanpa kick (mix.py).
- Still: stills/sheet.jpg + stills/01..17 + stills/aset-sculta-sheet.jpg.
- BELUM render penuh / upload — menunggu persetujuan bos.
