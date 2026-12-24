# cartoon-3d-short proof (2026-12-24)

Bos ordered the kit replaced with mromidev/claude-animated-shorts ("nomor 1 saja").
Skill installed at `~/workspace/custom-skills/cartoon-3d-short/` (commit e3b817b, MIT).
This folder is the runnable proof project: `templates/bridge/` copied to `src/videos/bridge/`,
Remotion 4.0.548 + @remotion/three + three 0.187 + @react-three/fiber 9.8 + @react-three/postprocessing 3.2.2.
Kenney GLBs complete in `public/bridge/kenney/` (26/26 + Textures/colormap.png, CC0 Nature +
Fantasy Town kits via shorepine/kenney mirror, also stored in the skill's templates/public/).

## Proven
- `out/still-400-raw.jpg`: world + cast render (composer off). GL renderer must be `swangle`;
  `angle`/`egl`/`swiftshader` fail to create a WebGL context in this VM.
- Post chain FIXED 2026-12-24: `out/still-100-post-fixed.jpg`, `out/still-400-post-fixed.jpg`,
  `out/still-1500-post-fixed.jpg` (day + golden, ink/DOF/bloom/grade on), via `node scripts/stills.mjs
  BridgeShort:400:out/x.jpg ...` (bundles once). Root cause: @react-three/postprocessing's
  `<EffectComposer>` builds its composer in useEffect+setState, but Remotion's manual advance()
  fires first → priority-1 subscriber returns early → flat blue, no error (also would hit the first
  frame of every render shard). Fix in `src/videos/bridge/Bridge.tsx` (ported to the skill template):
  build the `postprocessing` EffectComposer synchronously in useMemo and render in useFrame priority 1.
  @react-three/postprocessing no longer needed by the template (kept here only for TestCubePost diagnostics).
  `npx tsc --noEmit` clean.

## Not yet proven
GitHub Actions sharded render route for this Remotion kit, and the full Kenney asset set
(only 9 of 26 GLBs copied; `Textures/colormap.png` missing → 404 warnings, props untextured/skipped).
Prove both before the first full episode. Old cartoon-audio-short kit stays archive/fallback.
