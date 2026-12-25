# satir1-kit-baru — Dana Desa Lima Karung, yang Sampai Satu Karung

Satire episode 1 rebuilt in the NEW kit (cartoon-3d-short / mromidev style) on
bos's order 2026-12-24 ("Coba satir dana desa bro", then "Kasil saya still 1
dulu bro saya mau lihat" — hook still first, rest after his verdict).

- Script: 23 sentences in `src/videos/satir/story.ts` (sentence 10 = corrected
  clarification line, never "400 juta"). VO does not exist yet; placeholder
  timing 120f/sentence, re-measure from bos's VO before any render.
- Engine: bridge kit files in `src/videos/bridge/` (toon Pen, cast Pool/Actor,
  Batch/lam, ink/lens/grade, synchronous postprocessing composer fix).
- New code: `src/videos/satir/` — story.ts (sentences+captions), castSatir.ts
  (Galih identity overlay + receipt in card hand), worldSatir.ts (koperasi yard,
  banner/sign text planes, lathe sacks, Kenney dressing), Satir.tsx
  (composition SatirDanaDesa + ep8-style caption overlay).
- Kenney complete in `public/bridge/kenney/` (26 GLBs + colormap).
- node_modules is a symlink to ../cartoon-3d-short-proof/node_modules for local
  stills; package.json/lock are real for the GitHub route later.
- Stills: `node scripts/stills.mjs SatirDanaDesa:30:out/still-01-hook.jpg`
  (bundle once, swangle, scale 0.5).

## Status
- 2026-12-24: still 1 (hook) DONE at `out/still-01-hook.jpg` (frame 30, scale
  0.5, ~74 s/still) after 4 fix rounds (camera pull-back, sack shape, headband,
  tag cropping). Awaiting bos verdict. Other 7 stills, VO blocks, timing,
  GitHub render all wait for that verdict. No MP4, no upload.
- Known defects in still 1: sacks still read a bit jar/pot-like; sky top
  ~18% empty; Galih headband+hair can read slightly cap-like; no "1 KARUNG"
  tag (kept cropping behind Galih — lone sack + caption carry it).
- Caption rule (bos 2026-12-24: "Captionnya bagus seperti itu tapi aku mau
  naskahnya full jadi bergantian gitu"): style stays (centre bottom, white
  bold outline, yellow-orange punch word), text covers the FULL script —
  every sentence split into sequential 2-5 word chunks in
  `CAPTION_CHUNKS` (story.ts) that joined reproduce the sentence verbatim
  (machine-checked 23/23), rotating evenly across the sentence duration for
  now, re-timed to VO words later. Proof stills
  `out/still-01-hook-caption-a.jpg` (frame 30) / `-b.jpg` (frame 90).
  Banner top-line clipping and sack "BERAS" clipping fixed same round.
- 2026-12-24 21:35 WIB bos approved still 1 + full-script captions
  ("Cocok, lanjut still berikutnya" / "Langsung semua still saja").
  Stills 2-10 DONE same night, all viewed full-size, 2 fix rounds
  (subject framing, cropped signs/boards, peci, sack overhead, sekam
  top view, closing pot/steam). Contact sheet
  `out/sheet-satir1-kit-baru.jpg` (still 1 caption-b + stills 2-10).
  Mapping: 2 smell f285 (sent 3), 3 speech f555 (5), 4 klarifikasi
  f1180 (10, board "TOTAL PROGRAM / KAS 300 JUTAAN", never 400 juta),
  5 pos+rumah f1245 (11), 6 warung f1395 (12), 7 sekam f1780 (15),
  8 makan f1905 (16), 9 punchline f2430 (21), 10 closing f2700 (23).
  Scenes: balai/koperasi yard x0, interior x40, pos+rumah x80,
  warung x120, antrean x160, dapur malam x200.
  Remaining honest defects: sacks jar/pot-like; sky top empty in
  daytime shots; Hendra still mid-size behind podium; warga clap arms
  subtle; smell wisps small green squiggles; board text tight to
  edges; closing pot cropped left, steam soft blobs; thin dark line
  artifact across pavement in still 8. Awaiting bos verdict on sheet.
  Next: bos verdict -> VO copy blocks (bos runs Google TTS) ->
  VO-measured timing -> GitHub 12-shard render. No MP4/push/upload yet.

## Full production 2026-12-24 night (bos approved stills+captions, sent VO)
- VO `Generated_Audio_December_24__2026_-_10_29PM_0_loc3.wav` 88.69s verified
  faster-whisper small word timestamps (timing_vo.py/timing.json): all 23
  sentences present, voice 0.01-88.51s, NO "terima kasih" tail (chat
  auto-transcript was wrong; energy ends 88.51), head starts immediately.
  Hook sentence ends 2.76s (gate <3s PASS). Total 2685f = 89.5s with held
  closing beat, no TAMAT card.
- Scenes + caption chunks re-timed to measured VO words (src/videos/satir/
  timing.ts SENT_START/CHUNK_START). Idle bob/sway, applause bounce,
  push-in per sentence, steam at night closing.
- Mix `audio/mix.wav` (mix.py): VO front, piano BGM ep1 -16dB gated ducking
  -4, real CC0 SFX on spoken words (applause, shutter, shop bell, scale
  ding, sack thuds, soft gong punchline, queue steps -32dB, fire crackle
  closing), loudnorm -16.6 LUFS TP -1.5.
- Check stills at new timings: out/check-hook/klarifikasi/sekam/closing.jpg
  viewed full-size, captions correct chunk at each frame.
- GitHub render: repo flixfakta/fakta-flix-shorts commit 0d006fb,
  run 51616580220, 12 shards, 2685 frames.

## Upload package (DO NOT upload, bos verdict first)
- Title: Dana Desa Lima Karung, yang Sampai Satu Karung
- Category: Entertainment. AI label: Yes. Not made for kids.
- Description:
  Satir dana desa di Desa Kemang: lima karung bantuan berangkat, satu
  karung yang sampai. Spanduk Koperasi Desa Merah Putih menulis Dana Desa
  Lima Miliar, tapi klarifikasinya berubah tiga kali dan karung terakhir
  isinya separuh sekam. Kang Galih menimbang buktinya di warung Bu Sari.
  Satir kampung tentang dana desa, koperasi desa merah putih, dan bantuan
  yang menyusut di jalan, dari Gimana Sih, Kang?
  [transcript 23 sentences]
  #Satir #DanaDesa #KoperasiDesaMerahPutih #DesaKemang #KangGalih #GimanaSihKang
- Opening comment: "Di kampung kalian, yang di spanduk sama yang sampai
  pernah beda jauh juga nggak?"
- FINAL: run 51616580220 SUCCESS (~25 min), out/satir1-dana-desa-720p.mp4
  720x1280 h264+aac 89.50s 17.6MB, frames 0.1/38/60/80/88.8 verified viewed,
  first frame hook (not blue), captions present. Audit 7.0/10.

## Hook v2 rebuild 2026-12-24 23:09 WIB (bos verdict on v1 video)
- Bos: "Jelek bro, padahal pas video demo bagus loh" -> chose
  "Buat ulang 1 adegan gaya demo". v1 kept intact; new composition
  `SatirHookV2` (187f, sentences 1-2) in `src/videos/satir/hookV2.ts` +
  `HookV2.tsx`, registered in Root.tsx next to SatirDanaDesa.
- Demo language applied: layered 3D kampung (relief koperasi building with
  porch/pillars/gable roof, side+distant houses via house(), hills), Kenney
  trees/bushes/hedges/flowers/grass/stalls/cart/lanterns/banners via prop(),
  painted HD textures (grassHD/cobbleHD/roofHD/cloudHD), sky-dome gradient +
  clouds + sun sprite, fog depth, warm sun + real shadows, two-tone mats,
  bunting, Indonesian flag, fences. Sacks rebuilt sagging/tied with rope
  knot + ears, burlap seams/wrinkles, BERAS band readable.
- Camera glides (demo smootherstep): close Galih face + one sack (f0) ->
  pull-back reveal five-vs-one + banner (f58) -> arc left wide (f122-186),
  roll -0.02..0.03, fov 40->47. Post chain ON (ink/DOF cInf 9/bloom/grade).
  Captions full-script rotating chunks from story.ts, VO timing unchanged.
- Stills scale 0.5, viewed full-size, 3 fix rounds (banner occluded by
  canopy -> hung across porch front; stage compressed + camera widened so
  5-vs-1 fits; banner narrowed/shifted so "Lima Miliar" not cropped):
  out/hook-v2-a.jpg (f15, 0.5s), out/hook-v2-b.jpg (f75, 2.5s),
  out/hook-v2-c.jpg (f150, 5s). tsc clean.
- Honest remaining gap vs demo: frontal building fills frame so side
  houses/trees/hills mostly hide behind it (layers exist, barely seen);
  plaza foreground still plain cobble; Galih medium-small by f150; sack
  ears read grey in shade; no warga/life in yard yet.
- Next: bos verdict on hook v2 -> rebuild all scenes in this language ->
  re-render GitHub with same VO/mix/timing. No MP4/push/upload yet.

## Full v2 world 2026-12-25 (bos approved hook v2, all scenes rebuilt)
- New `src/videos/satir/worldV2.ts` + `SatirV2.tsx`, composition
  `SatirDanaDesaV2` (2685f, same VO timing/captions, grade day -> golden
  sentences 22-23). Shared helpers exported from hookV2.ts (glide, textPlane,
  bannerDraw, signDraw, sack, sackTexDraw, M); SatirHookV2 untouched.
- Locations +x: yard 0, interior 60, pos+rumah 120, warung 180, antrean 240,
  dapur malam 300. Relief buildings, house() layers, one far hill range,
  Kenney prop() dressing, fences/bunting, sky/clouds/sun/moon following
  camera, fog, sun shadows following shot centre, blob shadows per actor.
- Per-sentence glide cameras, keyword actions (smell, banner tilt, wave
  buckets + clap, receipt + phone flash, chair pan, boards 1/2/3 swap,
  pos->rumah pan, scale needle/pan, book close, queue shuffle, sekam close,
  makan, paper vs husk, tasbih shake, sack lift rising, punchline hold,
  night pot steam, closing bowl). Board 2: TOTAL PROGRAM / KAS 300 JUTAAN.
- Stills out/v2-still-01..10-*.jpg (f75/270/555/1170/1345/1480/1845/1975/
  2420/2640, scale 0.5, ~64-71 s each local swangle), sheet
  out/sheet-satir1-v2.jpg. 3 fix rounds viewed full-size (hill collision
  across locations, cropped subjects/signs, floating rumah sack, dial/tag
  black corners, lamp over sign). tsc clean. No MP4/push/upload: parent QA
  + GitHub render next.

## QA fix round v2b 2026-12-25 (parent sheet/full-size review, 8 defect classes)
- Signs: banner planes 7.8->4.4 m and raised, KOPERASI sign 3.5 m raised
  (heads no longer occlude), PEMBAGIAN BANTUAN 3.9 m + font 72 (text was
  cropped inside its own texture), WARUNG/DAPUR signs shrunk+raised,
  closing banner-memory plane REMOVED (DAPUR BU SARI is the sign), hook
  5 KARUNG board removed (cropped every hook key). All named signs fully
  in frame + readable in every still.
- Subject size: cameras closer + actors forward/scaled per shot (Hendra
  speech/makan in front of podium ~53% frame, Galih smell ~57%, Lestari
  klarifikasi + board large, Sari warung beside counter large-ish, sekam
  Painem/Galih large sides, warga rows narrowed, arc extremes checked).
  Hook sacks gated to sentences 1-2 only (si<=1).
- Open sack rebuilt: sagging burlap texture w/ sag creases, fold rings,
  irregular rolled rim, tied ears folded down sides + knots, inner wall,
  top split white rice / brown husk with grain flecks, BERAS band centred
  (rotY 1.6, smaller type) — reads sack, not pot.
- Interior: patterned rug, foreground chair backs + table edge, warm
  ceiling/beams, Lestari+board larger, cropped Galih witness removed.
- Closing/night: pot+steam+flames left in frame, Galih bowl centre-right
  large, Sari/Painem visible, bowls on low lesehan table (not ground).
- Warung: easel paper + dial + pan sack (BERAS facing lens) all in frame,
  Sari beside counter, Galih receipt. Pos-rumah: sacks/tags forward+bigger,
  Galih walks with the pan, in frame both halves (check f1290 + f1345).
- Stills out/v2b-still-01..10-*.jpg (same frames as v2 sheet), sheet
  out/sheet-satir1-v2b.jpg; extra checks out/v2-check-*.jpg f680 clap,
  800 receipt, 900 interior, 1030 klar1, 1290 pos, 1600 book, 1710 antre,
  2050 klar3, 2140 paper-husk, 2260 Wiryo, 2340 lift, 2520 night pot.
  All viewed full-size, 3 fix rounds. tsc clean. No push/MP4/upload.
- Remaining honest minors: receipt/paper text partly behind holder's body
  (drawing), antre table sack mostly behind Painem, book-shot bg easel/pan
  partial at edges, steam soft ellipses, interior ceiling beam bands,
  hook Galih medium-small at f75 (approved hook staging kept).

## V2 full rebuild + render 2026-12-25 (bos approved hook v2)
- Bos: "Cocok, bangun ulang semua adegan" 2026-12-25 06:20 WIB.
- New composition SatirDanaDesaV2 (worldV2.ts/SatirV2.tsx), all 23 sentences
  in demo language: layered relief buildings, Kenney dressing, glide cameras,
  subject-large framing, keyword actions, night closing. V1 intact.
- QA: 10 stills + 12 extra checks viewed full-size, 2 fix rounds (sign
  cropping class, subject size, open-sack rebuild, interior dressing,
  closing pot framing, pos-rumah pan with Galih walking). Sheet
  out/sheet-satir1-v2b.jpg. Captions joined = script verbatim 23/23.
- GitHub: commit 2d61b62, run 51700365089, 2685f, 12 shards, wall 34m13s
  (01:16:41-01:50:54Z), fastest shard 15m05s, slowest 32m28s, combine 1m07s,
  timeout 180m/shard. Estimate was 30-50m, actual inside range.
- Final out/satir1-dana-desa-v2-720p.mp4: 720x1280 h264+aac 89.50s 2685f
  30.5MB. Frames 0.5/2.5/39/61.5/80.7/88.3 extracted+viewed. Finished-file
  audio transcribed head ("5 karung bantuan berangkat, 1 karung yang sampai,
  tanda terimanya 5, timbangannya 1") and tail ("Malam itu kami masak
  bersama... 5 miliar di spanduk, satu karung di perut warga").
- Download link upload outcome unknown (service restarted mid-upload,
  not retried). Not uploaded to YouTube; bos verdict first.
