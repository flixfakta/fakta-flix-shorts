// SatirGajiGuru composition: 15 sentences gaji guru in the hook-v2 demo
// language (worldGuru.ts). Same synchronous postprocessing composer as
// SatirV2.tsx (ink -> lens DOF -> bloom/tone/grade, MSAA 4) — never
// @react-three/postprocessing's async EffectComposer. Same Caption +
// captionAt (full-script rotating chunks); grade day, golden last sentence.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import { BlendFunction, BloomEffect, EffectComposer, EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { loadKit } from "../bridge/world";
import { InkPass, noInkFallback } from "../bridge/ink";
import { LensBlur } from "../bridge/lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "../bridge/grade";
import { Kit } from "../bridge/build";
import { GuruWorld } from "./worldGuru";
import { Caption } from "./Satir";
import { TOTAL, captionAt, sentenceAt } from "./story";

export const GURU_FRAMES = TOTAL; // 2303f, VO timing from timing.ts
/** RicksClips-fix proof: sentences 7-8, global frames 991..1278 (288f) */
export const GURU_PROOF_FRAMES = 288;
export const GURU_PROOF_OFFSET = 991;

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("satir gaji guru kit"));
  useEffect(() => { loadKit().then((k) => { setKit(k); continueRender(handle); }); }, [handle]);
  return kit;
};

const Inner: React.FC<{ kit: Kit; proof?: boolean }> = ({ kit, proof = false }) => {
  const f = useCurrentFrame();
  const { camera, scene, gl } = useThree();
  const world = useMemo(() => new GuruWorld(kit, proof), [kit, proof]);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day),
  }), [camera, scene]);
  const composer = useMemo(() => {
    const c = new EffectComposer(gl, { multisampling: 4, frameBufferType: THREE.HalfFloatType });
    c.addPass(new RenderPass(scene, camera));
    c.addPass(fx.ink);
    c.addPass(new EffectPass(camera, fx.lens.pre));
    c.addPass(new EffectPass(camera, fx.lens.main));
    c.addPass(new EffectPass(camera, fx.bloom, fx.tone, fx.grade));
    return c;
  }, [gl, scene, camera, fx]);
  useEffect(() => () => { composer.dispose(); fx.ink.dispose(); }, [composer, fx]);
  const sizeRef = useMemo(() => ({ w: -1, h: -1, pr: -1 }), []);
  useFrame((_, delta) => {
    const size = gl.getSize(new THREE.Vector2());
    const pr = gl.getPixelRatio();
    if (size.x !== sizeRef.w || size.y !== sizeRef.h || pr !== sizeRef.pr) {
      composer.setSize(size.x, size.y);
      sizeRef.w = size.x; sizeRef.h = size.y; sizeRef.pr = pr;
    }
    composer.render(delta);
  }, 1);
  const cam = camera as THREE.PerspectiveCamera;
  const focus = world.update(f, cam, scene);
  noInkFallback(world.root);
  const fwd = new THREE.Vector3();
  cam.getWorldDirection(fwd);
  fx.lens.focus = Math.max(0.3, focus.clone().sub(cam.position).dot(fwd));
  fx.lens.cInf = 9; // demo DOF, mild enough that signs stay readable
  gradeFor(fx.grade, !proof && sentenceAt(f) >= 14 ? "golden" : "day");
  return <primitive object={world.root} dispose={null} />;
};

const GuruScene: React.FC<{ proof?: boolean }> = ({ proof = false }) => {
  const f = useCurrentFrame();
  const kit = useKit();
  if (!kit) return null;
  return (
    <AbsoluteFill style={{ background: "#7db3e8" }}>
      <ThreeCanvas width={1080} height={1920} shadows
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 45, near: 0.2, far: 900 }}>
        <Inner kit={kit} proof={proof} />
      </ThreeCanvas>
      <Caption text={captionAt(proof ? GURU_PROOF_OFFSET + f : f)} />
    </AbsoluteFill>
  );
};

export const SatirGajiGuru: React.FC = () => <GuruScene />;
export const SatirGajiGuruProof: React.FC = () => <GuruScene proof />;
