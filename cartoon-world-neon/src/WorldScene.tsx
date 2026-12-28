// Renders one world from src/worlds/ on the full style stack: ink outlines, lens blur (depth of field), bloom,
// ACES tone mapping, vignette, MSAA 4x. A world is a module that lists its asset keys and builds a World
// (root group, fog, exposure, bloom, update(t, camera) -> focus point). Register it in src/worlds/index.ts.
// sampleTimes turns the composition into a stills sheet: frame i shows time sampleTimes[i].
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode, VignetteEffect } from "postprocessing";
import { InkPass, noInkFallback } from "./kit/ink";
import { LensBlur } from "./kit/lensblur";
import { renderDpr } from "./kit/dpr";
import { FPS, loadWorldAssets, World, WAssets, faceHalos } from "./kit/worldsKit";
import { WORLDS, WorldId } from "./worlds";

const makeBloom = (w: World) => {
  const b = new BloomEffect({
    blendFunction: BlendFunction.ADD, intensity: w.bloom.intensity, luminanceThreshold: w.bloom.threshold,
    luminanceSmoothing: 0.25, mipmapBlur: true, levels: 6, radius: w.bloom.radius ?? 0.62,
  });
  const mip = b.mipmapBlurPass, setSize = mip.setSize.bind(mip);
  mip.setSize = (w2: number, h: number) => setSize(1920, Math.round((1920 * h) / Math.max(w2, 1)));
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
      <primitive object={fx.lens.pre} dispose={null} />
      <primitive object={fx.lens.main} dispose={null} />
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
  const [handle] = useState(() => delayRender("world assets " + id, { timeoutInMilliseconds: 170000 }));
  useEffect(() => { loadWorldAssets(WORLDS[id].models, WORLDS[id].tex).then((a) => { setAssets(a); continueRender(handle); }); }, [handle, id]);
  if (!assets) return null;
  const t = sampleTimes ? sampleTimes[Math.min(sampleTimes.length - 1, f)] : f / FPS;
  return (
    <AbsoluteFill style={{ background: "#0b0d14" }}>
      <ThreeCanvas
        width={1920}
        height={1080}
        dpr={renderDpr()}
        shadows
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.05 }}
        camera={{ fov: 40, near: 0.15, far: 800 }}
      >
        <Inner id={id} assets={assets} t={t} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
