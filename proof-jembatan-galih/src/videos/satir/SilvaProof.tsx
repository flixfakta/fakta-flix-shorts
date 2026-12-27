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
import { SilvaProofWorld } from "./worldSilvaProof";
import { PROOF_FRAMES, proofCaptionAt, whipAt } from "./storySilvaProof";

export const SILVA_PROOF_FRAMES = PROOF_FRAMES;

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("satir silva proof kit"));
  useEffect(() => { loadKit().then((k) => { setKit(k); continueRender(handle); }); }, [handle]);
  return kit;
};

const Inner: React.FC<{ kit: Kit }> = ({ kit }) => {
  const f = useCurrentFrame();
  const { camera, scene, gl } = useThree();
  const world = useMemo(() => new SilvaProofWorld(kit), [kit]);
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
  fx.lens.cInf = 17; // DOF kuat: foreground blur, subjek tajam
  gradeFor(fx.grade, "golden"); // hangat lawan senja biru
  return <primitive object={world.root} dispose={null} />;
};


/** Caption kecil 1 kata (prinsip contoh bos): ~75% tinggi frame di atas
 *  foreground gelap, putih outline hitam, tidak bersaing dengan subjek. */
const CaptionSmall: React.FC<{ text: string }> = ({ text }) => {
  if (!text) return null;
  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 1440 }}>
      <div style={{
        fontFamily: "Arial, Helvetica, sans-serif", fontWeight: 900, fontSize: 56,
        letterSpacing: 1, textAlign: "center", lineHeight: 1.08, whiteSpace: "nowrap",
        WebkitTextStroke: "10px #241726", paintOrder: "stroke fill",
        textShadow: "0 4px 0 rgba(36,23,38,0.55)", color: "#ffffff",
      }}>{text}</div>
    </AbsoluteFill>
  );
};

/** Whip pan motion-blur: garis sapuan horizontal saat transisi lokasi. */
const WhipStreaks: React.FC<{ amount: number }> = ({ amount }) => {
  if (amount <= 0.02) return null;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: amount * 0.55,
      background: "repeating-linear-gradient(to bottom, rgba(255,240,214,0.20) 0px, rgba(255,240,214,0) 26px, rgba(30,42,70,0.22) 52px, rgba(30,42,70,0) 84px)",
      filter: "blur(6px)", transform: "scaleX(1.6)" }} />
  );
};

const SilvaScene: React.FC = () => {
  const f = useCurrentFrame();
  const kit = useKit();
  if (!kit) return null;
  return (
    <AbsoluteFill style={{ background: "#46608c" }}>
      <ThreeCanvas width={1080} height={1920} shadows
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 45, near: 0.2, far: 900 }}>
        <Inner kit={kit} />
      </ThreeCanvas>
      {/* foreground gelap bawah ~28% (vignette alas caption, Garis Pustaka) */}
      <AbsoluteFill style={{ justifyContent: "flex-end", pointerEvents: "none" }}>
        <div style={{ height: 210, background: "linear-gradient(to bottom, rgba(18,38,20,0) 0%, rgba(18,38,20,0.10) 55%, rgba(12,30,16,0.26) 100%)" }} />
      </AbsoluteFill>
      <WhipStreaks amount={whipAt(f)} />
      <CaptionSmall text={proofCaptionAt(f)} />
    </AbsoluteFill>
  );
};


export const SatirSilvaProof: React.FC = () => <SilvaScene />;

