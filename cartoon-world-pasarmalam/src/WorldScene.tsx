// Renders one world from src/worlds/ on the full style stack: ink outlines, lens blur (depth of field), bloom,
// ACES tone mapping, vignette, MSAA 4x. A world is a module that lists its asset keys and builds a World
// (root group, fog, exposure, bloom, update(t, camera) -> focus point). Register it in src/worlds/index.ts.
// sampleTimes turns the composition into a stills sheet: frame i shows time sampleTimes[i].
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode, VignetteEffect } from "postprocessing";
import { InkPass, noInkFallback } from "./kit/ink";
import { LensBlur } from "./kit/lensblur";
import { renderDpr } from "./kit/dpr";
import { FPS, loadWorldAssets, World, WAssets, faceHalos } from "./kit/worldsKit";
import { WORLDS, WorldId } from "./worlds";
import { CUES } from "./cues";

const LITE = (getInputProps() as { post?: { lite?: boolean } }).post?.lite === true;
const makeBloom = (w: World) => {
  const b = new BloomEffect({
    blendFunction: BlendFunction.ADD, intensity: w.bloom.intensity, luminanceThreshold: w.bloom.threshold,
    luminanceSmoothing: 0.25, mipmapBlur: true, levels: LITE ? 3 : 6, radius: w.bloom.radius ?? 0.62,
  });
  const mip = b.mipmapBlurPass, setSize = mip.setSize.bind(mip);
  mip.setSize = (w2: number, h: number) => setSize(720, Math.round((720 * h) / Math.max(w2, 1)));
  return b;
};

const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();

const Inner: React.FC<{ id: WorldId; assets: WAssets; t: number }> = ({ id, assets, t }) => {
  const { camera, scene, gl } = useThree();
  const world = useMemo(() => WORLDS[id].make(assets), [id, assets]);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera, { widthNear: 3.4, widthFar: 2.0, creaseScale: 0.55, strength: 0.85 }),
    lens: new LensBlur({ maxCoC: 20, nearScale: 1.25 }),
    bloom: makeBloom(world),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }),
    vig: new VignetteEffect({ eskil: false, offset: 0.28, darkness: 0.34 }),
  }), [camera, scene, world]);
  useEffect(() => () => fx.ink.dispose(), [fx]);

  const post = useMemo(() => (
    <EffectComposer multisampling={4}>
      <primitive object={fx.ink} dispose={null} />
      {!LITE && <primitive object={fx.lens.pre} dispose={null} />}
      {!LITE && <primitive object={fx.lens.main} dispose={null} />}
      <primitive object={fx.bloom} dispose={null} />
      <primitive object={fx.tone} dispose={null} />
      <primitive object={fx.vig} dispose={null} />
    </EffectComposer>
  ), [fx]);

  const cam = camera as THREE.PerspectiveCamera;
  scene.fog = world.fog;
  gl.toneMappingExposure = world.exposure;
  const res = world.update(t, cam, gl);
  cam.updateMatrixWorld();
  faceHalos(world.root, cam);
  noInkFallback(world.root);
  cam.getWorldDirection(fwd);
  fpt.copy(res.focus);
  fx.lens.focus = Math.max(0.5, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = res.cInf;

  return (
    <>
      <primitive object={world.root} dispose={null} />
      {post}
    </>
  );
};

export const WorldScene: React.FC<{ id: WorldId; sampleTimes?: number[] }> = ({ id, sampleTimes }) => {
  const f = useCurrentFrame();
  const [assets, setAssets] = useState<WAssets | null>(null);
  const [handle] = useState(() => delayRender("world assets " + id, { timeoutInMilliseconds: 600000 }));
  useEffect(() => { loadWorldAssets(WORLDS[id].models, WORLDS[id].tex).then((a) => { setAssets(a); continueRender(handle); }); }, [handle, id]);
  if (!assets) return null;
  const t = sampleTimes ? sampleTimes[Math.min(sampleTimes.length - 1, f)] : f / FPS;
  const cue = sampleTimes ? undefined : CUES.find((c) => t >= c.start && t < c.end + 0.12);
  const cueWords = cue ? cue.text.split(" ") : [];
  return (
    <AbsoluteFill style={{ background: "#0b0d14" }}>
      <ThreeCanvas
        width={720}
        height={1280}
        dpr={renderDpr()}
        shadows
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.05 }}
        camera={{ fov: 40, near: 0.15, far: 800 }}
      >
        <Inner id={id} assets={assets} t={t} />
      </ThreeCanvas>
      {cue && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 150, textAlign: "center", fontFamily: "Arial Black, Arial, sans-serif", fontWeight: 900, fontSize: 44, lineHeight: 1.15, padding: "0 36px" }}>
          {cueWords.map((w, i) => (
            <span key={i} style={{ color: i === cueWords.length - 1 ? "#ffb02e" : "#ffffff", textShadow: "3px 3px 0 #000, -3px 3px 0 #000, 3px -3px 0 #000, -3px -3px 0 #000, 0 4px 0 #000" }}>{w}{i < cueWords.length - 1 ? " " : ""}</span>
          ))}
        </div>
      )}
    </AbsoluteFill>
  );
};
