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
