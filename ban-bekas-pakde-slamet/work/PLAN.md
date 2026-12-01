# PLAN — "Ban Bekas Pakde Slamet" (VIDEO PENUH, 19 shot)

Autopilot #1, Pilar C. Voiceover ElevenLabs Pratama 82.442 s, TOTAL = 2473 frame @ 30 fps.
Timing: timing.py (silence-align, cost 5.33), phrases.json digabung jadi 19 kalimat (pecahan koma digabung).
Shot boundaries = titik tengah jeda antar kalimat. Musik -12 dB vs VO (mix.py Roy, gain 0.25x gated RMS),
bed plucks + brass pads + gong, tanpa kick/snare. SFX: hujan, whoosh, thud, truk, air meluap, sting di twist.
TIDAK ada caption/teks di dalam video. Idle diperbesar (bob 0.018, tilt 2.8, headTilt 3.2) supaya terlihat.

| Shot | Frames | Detik VO | Kalimat | Setting / cahaya | Kamera | Karakter / pose / ekspresi | SFX |
|---|---|---|---|---|---|---|---|
| s1 | 0-121 | 0.00-3.75 | Setiap pagi, Pakde Slamet menumpuk ban bekas di pinggir selokan. | Gang Melati pagi hangat | Slow Push-In | Pakde lift, Netral | thunk ban |
| s2 | 122-256 | 4.37-8.25 | Warga Gang Melati menganggap kebiasaan itu aneh dan mengganggu pemandangan. | Gang pagi | Pan Right | Pakde bekerja di latar, Andi menatap, Marah | whoosh |
| s3 | 257-350 | 8.90-11.63 | Ban-ban hitam itu disusun rapi seperti pagar kecil di tepi jalan. | Selokan pagi | Slow Push-In | Tanpa karakter (insert ban) | thunk |
| s4 | 351-517 | 11.76-16.93 | Di antara ban itu, terselip satu ban merah milik sepeda lamanya. | Selokan pagi | Quick Punch-In | Tanpa karakter (insert ban merah) | ting |
| s5 | 518-658 | 17.59-21.63 | Andi, tetangga mudanya, selalu menutup hidung setiap kali lewat sana. | Gang pagi | Pan Left | Andi cheek, Marah | whoosh |
| s6 | 659-761 | 22.27-25.05 | "Buat apa sih, Pakde, menumpuk sampah di depan rumah orang?" | Gang pagi | Quick Punch-In | Andi point, Marah; Pakde Netral | thud |
| s7 | 762-902 | 25.76-29.78 | Pakde Slamet hanya tersenyum dan berkata, "Nanti kamu juga tahu." | Gang pagi | Slow Push-In | Pakde hip, Netral; Andi Netral bingung | ambient |
| s8 | 903-1031 | 30.40-34.08 | Sejak saat itu, Andi makin yakin ban itu hanya sarang nyamuk. | Beranda pagi | Pan Right | Andi, Marah | whoosh |
| s9 | 1032-1166 | 34.68-38.59 | Padahal setiap hujan, air selokan tidak pernah masuk ke halaman warga. | Selokan hujan rintik | Slow Push-In | Tanpa karakter | water/rain |
| s10 | 1167-1300 | 39.23-43.09 | Di dinding rumah Pakde, tergantung foto lama banjir besar tahun lalu. | Dinding rumah Pakde pagi | Slow Push-In | Pakde, Sedih | ambient |
| s11 | 1301-1433 | 43.66-47.48 | Foto itu menunjukkan air setinggi lutut merendam seluruh Gang Melati. | Close-up foto | Quick Punch-In | Tanpa karakter (foto) | whoosh |
| s12 | 1434-1576 | 48.09-52.27 | Suatu siang, saat Pakde pergi ke pasar, Andi mengambil keputusan nekat. | Gang siang | Pan Left | Pakde pergi, Andi mengintip, Marah | whoosh |
| s13 | 1577-1694 | 52.84-56.25 | Ia memanggil truk sampah dan membuang semua ban itu sekaligus. | Gang siang | Quick Punch-In | Andi lift, Marah; truk hijau | thud, whoosh |
| s14 | 1695-1821 | 56.73-60.47 | Sore itu, langit mendung dan hujan deras turun tanpa henti. | Gang mendung hujan | Slow Push-In | Tanpa karakter | thunder, rain |
| s15 | 1822-1963 | 60.99-65.16 | Air selokan meluap, tanah tepi jalan longsor dan menggerus halaman rumah. | Banjir, mendung gelap | Quick Punch-In | Andi shock, blink 0 | rumble, splash |
| s16 | 1964-2078 | 65.75-69.02 | Andi panik melihat air keruh hampir masuk ke pintu rumahnya. | Pintu rumah banjir | Slow Push-In | Andi shock, blink 0 | splash |
| s17 | 2079-2207 | 69.59-73.28 | Pakde Slamet pulang dan hanya berkata, "Ban itu tanggulnya." | Gang hujan | Quick Punch-In | Pakde Netral, Andi shock, blink 0 | sting di 71.8 dtk |
| s18 | 2208-2347 | 73.89-77.99 | Tanpa banyak bicara, Andi mengumpulkan ban bekas dan menyusunnya kembali. | Selokan, hujan reda | Pan Right | Andi lift, Sedih; Pakde membantu, Netral | thud x2 |
| s19 | 2348-2472 | 78.51-82.28 | Ia menunggu Pakde di tepi selokan sampai hujan benar-benar reda. | Gang setelah hujan, hangat | Slow Push-In | Pakde Netral, Andi Sedih, berdiri berdampingan | gong lembut |

Teknik (reuse storybook-code-test / stills):
- Dunia 3D primitives + tekstur paint.js; selokan x=+2.6, tumpukan ban torus hitam + 1 ban merah.
- Toggle dunia di main.js worldState: ban s1-s12 + s18-s19, hilang s13-s17; truk hanya s13; banjir s15-s16; longsor s15-s17.
- Karakter kartu canvas-drawn di roman.js: pakde (cap coklat, janggut putih), andi (kaos biru, rambut hitam).
  Ekspresi FACE: neutral, stubborn (Marah), shock (Kaget, blink dimatikan), sad (Sedih).
- Catatan staging: S19 "duduk" divisualkan berdiri (kartu karakter tidak bisa duduk); sarung Pakde = bawahan tunik coklat.

## Look-check video penuh
- Stills lama (sheet_a.jpg, 4x2): S1, S3, S5, S10, S13, S15, S17, S19 — sudah disetujui bos via pengiriman VO.
- QA frame baru (sheet_b.jpg): mid-frame shot baru S2, S4, S6, S7, S8, S9, S11, S12, S14, S16, S18.
- Render GitHub Actions: 6 shard paralel, total_frames=2473, title=Ban-Bekas-Pakde-Slamet.
