# PLAN — "Pesan dari Nomorku Sendiri" (Fakta Flix horror chat story)

Hero: Blender Dimas v2 (`web/dimas.glb`, expressions = separate baked mouth
meshes: neutral / grin / shock-open / worried-frown / nervous). Chat shots use
the GENERIC chat module (`web/chat.js`) — neutral slate header, soft-blue
outgoing bubbles, never WhatsApp branding. Sender: "Nomorku Sendiri".

## ✅ TIMING = MEASURED (voiceover received 2026-11-30)
Voiceover: `voice.mp3` (ElevenLabs, 50.52 s, mono 44.1 kHz, 825 KB),
**1516 frames @ 30 fps** (0–1515). `python3 timing.py voice.mp3 script.txt
--out work` → `work/phrases.json` (silence-align, cost 1.60). Shot
boundaries sit mid-gap in the 11–18-frame silences between sentences, so no
sentence is cut mid-word; longest in-sentence pause is 19 f (0.63 s) inside
S2 between "kalimat:" and "jangan…" (inside the chat shot — the typing
indicator covers it). First speech starts f0, last word ends f1509, file
ends f1516 (0.22 s tail). Chat message `start` = first frame of the
15-frame typing indicator; the bubble pops in 15 frames later.

| Shot | Frames (measured) | Speech (frames) | Sentence | Set / light | Camera | Hero expression | SFX cue |
|---|---|---|---|---|---|---|---|
| S1 | 0–83 | 0–76 | "Semalam, aku dapat pesan dari nomorku sendiri." | Bedroom, night | Medium, slow creep-in | neutral | Night ambience in; buzz f78 |
| S2 | 84–228 | 91–220 | "Pesannya cuma satu kalimat: jangan naik motor besok pagi, remnya blong." | Chat full-screen | Static + slow creep, dofAt focus 3.25, cinf 0 | — (chat card) | Buzz f84 (typing), m1 pops f99 |
| S3 | 229–393 | 238–386 | "Aku ketawa, lalu tidur, dan besok paginya rem motorku memang blong di tikungan." | Street corner, day | Medium-wide (d 7.0) so bike reads whole | grin (laughing shake) | Brake screech f350 |
| S4 | 394–491 | 402–486 | "Malam berikutnya, pesan lain masuk dari nomor yang sama." | Bedroom, night | Medium, creep-in | neutral | Buzz f486 |
| S5 | 492–619 | 498–612 | "Katanya, jangan naik lift kantor, kabelnya putus jam sembilan." | Chat full-screen | Static + creep, focus 3.25, cinf 0 | — | Buzz f492, m2 pops f507 (m1 above) |
| S6 | 620–748 | 627–741 | "Jam sembilan pagi, lift kantor memang jatuh dua lantai dan pintunya macet." | Lift interior, day | Medium from open front (d 3.8) | neutral | Lift rumble f690 + thud f735 |
| S7 | 749–854 | 757–847 | "Aku mulai takut, karena semua pesan itu selalu benar." | Bedroom, night | Medium, creep-in | worried (frown) | Low drone swells |
| S8 | 855–949 | 862–943 | "Pesan ketiga datang lebih cepat, jam sebelas malam." | Bedroom, night | Medium, creep-in | neutral | Buzz f943 |
| S9 | 950–1076 | 956–1069 | "Katanya, besok giliranmu yang mengirim pesan ini ke dirimu kemarin." | Chat full-screen | Static + creep, focus 3.25, cinf 0 | — | Buzz f950, m3 pops f965 (m1+m2 above) |
| S10 | 1077–1188 | 1085–1181 | "Aku menatap layar, jariku gemetar di atas tombol kirim." | Bedroom, night | Close-up (d 3.9), look +0.25 toward phone | nervous, head turned to phone | Typing ticks f1090+ |
| S11 | 1189–1277 | 1196–1271 | "Lalu aku sadar, pengirimnya bukan orang lain." | Bedroom, night | Push-in (5.2→4.4 m) + 2° roll | shock (open mouth) | STING — music stops at f1189, low drone only |
| S12 | 1278–1426 | 1284–1421 | "Pengirimnya aku, dari besok, yang sedang berusaha menyelamatkan diriku kemarin." | Bedroom, night | Medium, creep-in | neutral (determined — no separate "determined" mesh in v2; neutral is the closest read) | Drone continues |
| S13 | 1427–1515 | 1432–1509 | "Dan malam ini, giliranku mengirim pesan itu." | Bedroom, night | Closer (d 4.2), look +0.35 to phone | nervous → neutral at f1475 (resolve) | Typing ticks f1440+, final buzz f1505 |

## Sets (web/main.js, bridge world kept as-is)
- **Bedroom** (-40, 16): floor, back + side walls, bed (west wall), window
  with night sky + moon + stars, bedside table with glowing phone, rug.
- **Street corner** (-70, -18): asphalt + curb, house wall with shuttered
  windows behind hero, motorbike prop (torus wheels, red body) at his left.
- **Lift interior** (52, 18): floor, back wall with two sliding doors +
  glowing floor indicator, side walls, ceiling lamp panel, handrail; front open.
  (Moved twice during stills: a world bush sat inside it at (30,-18), then
  the temple hill's surface cut through it at (44,-18).)
- All sets staged clear of the bridge deck, houses and road; hero stands on
  the DECK=6 plane in every set. Night = leak-bali night preset, re-aimed
  (az 90, hemi 1.1, sunI 1.8) so the hero's front is lit, + water colours
  required by main.js applyLight; day = kit day preset.

## Chat messages (web/story.js CHAT)
- m1 (start f84, 22.14): "Jangan naik motor besok pagi, remnya blong."
- m2 (start f492, 21.47): "Jangan naik lift kantor, kabelnya putus jam sembilan."
- m3 (start f950, 23.00): "Besok giliranmu yang mengirim pesan ini ke dirimu kemarin."
All `side: 'in'`, from "Nomorku Sendiri". Later chat shots keep earlier
messages visible above (natural chat history).

## Motion fix (2026-11-30, after bos's note that Dimas "diem doang")
Root cause: the Blender hero had NO idle motion wired in — no breathing,
no blink, no head sway; `story.js` set `walk: 0, walking: false` and only
S3 had a laughing head shake, so Dimas stood in his bind pose in all 8
bedroom shots with only a slow camera creep moving the frame.
Fix (web/main.js `poseHeroGLB` + web/story.js `worldAt`, all pure functions
of frame): phone prop parented to the left Hand bone (glowing screen, tilted
so the camera sees it) held up in every bedroom shot; head pitched down
toward the phone (he looks AT it, not at the camera); breathing via the
Chest bone (4 s cycle, feet stay planted); irregular blinks (~2.8 s / ~4.2 s);
slow head sway + arm micro-sway; per-shot beats — S3 laugh shake, S7 worried
pull-back, S10/S13 tremble, S11 head snaps up from the phone (0.44 s) with
the phone lowering, S12 determined head-up, S13 resolves at f1475. The spare
phone on the bedside table is hidden (two glowing phones = continuity error).
Also fixed: the old S10 headYaw -0.4 looked AWAY from the phone (wrong side);
S10/S13 cameras tightened (d 3.4 / 3.6) on phone + face. No lip-sync (kit
cannot do it); reactions follow the sentence, not the word.
Proof: stills/sheet_b.jpg (13 frames: S1/S10/S11 early-mid-late + S3/S7/S6/
chat). Render cost unchanged ~8.5 s/frame. Re-render needs: push web/ to
flixfakta/fakta-flix-shorts, trigger run (pesan-nomorku-sendiri, 1516 frames).

## Audio (audio.py — stems regenerated to measured timing, NOT mixed yet)
Music: plucked-bass + brass-pad loop, NO drums at all (standing rule: music
−12 dB below voice in mix.py, NO low sine-sweep kick — it sounds like
farting on phone speakers). Music stops at the twist (S11, f1189); low drone
continues to the end. SFX: night ambience, phone buzz ×3, brake screech,
lift rumble + thud, sting at S11, typing ticks at S10/S13. `music.wav` /
`sfx.wav` are 50.53 s stems; mix.py needs `mix.py` copied in (not present
yet — leak-bali's mix.py/finish.sh are the templates) before mixing.

## Still missing before the full render
1. ~~Voiceover~~ — received 2026-11-30, `voice.mp3`, 50.52 s / 1516 frames.
2. ~~Re-timing~~ — done, see table above; `work/phrases.json` + `work/words.json`.
3. Stills approval from the user (stills/sheet_a.jpg, re-rendered at the real
   shot middles — see below).
4. Then: full render via GitHub Actions (project pesan-nomorku-sendiri,
   1516 frames, `node render.mjs frames "0-1515"`), copy in `mix.py` +
   `finish.sh` from leak-bali, `mix.py`, `finish.sh`.
