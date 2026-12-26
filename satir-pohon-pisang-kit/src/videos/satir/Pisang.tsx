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
import { PisangWorld } from "./worldPisang";
import { TOTAL, captionAt, captionAge, sentenceAt } from "./storyPisang";

export const PISANG_FRAMES = TOTAL; // VO timing from timingPisang.ts

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("satir pohon pisang kit"));
  useEffect(() => { loadKit().then((k) => { setKit(k); continueRender(handle); }); }, [handle]);
  return kit;
};

const Inner: React.FC<{ kit: Kit; wide?: boolean }> = ({ kit, wide }) => {
  const frame = useCurrentFrame();
  const f = wide ? 180 : frame;
  const { camera, scene, gl } = useThree();
  const world = useMemo(() => new PisangWorld(kit), [kit]);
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
    if (wide) { // asset-proof wide: gate frames the enriched yard, envelope beat held
      const c = camera as THREE.PerspectiveCamera;
      c.position.set(0, 3.4, 10.9); c.up.set(0, 1, 0); c.lookAt(0, 1.9, -2.5);
      c.fov = 58; c.updateProjectionMatrix(); c.updateMatrixWorld();
    }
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
  gradeFor(fx.grade, sentenceAt(f) === 9 ? "golden" : "day");
  return <primitive object={world.root} dispose={null} />;
};


/** Caption gaya-diorama-3d: 1-2 kata, tengah ~65% tinggi frame, putih
 *  outline hitam, penekanan hanya HURUF KAPITAL (tanpa ganti warna),
 *  muncul langsung tanpa pop/bounce. */
const CaptionPop: React.FC<{ text: string; age: number }> = ({ text }) => {
  const parts = text.split(/(\*[^*]+\*)/g).filter(Boolean);
  const plainLen = text.replace(/\*/g, "").length;
  const fontSize = Math.min(104, Math.floor(900 / (plainLen * 0.60))); // satu baris, tidak wrap
  const scale = 1;
  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 1230 }}>
      <div style={{
        fontFamily: "Arial, Helvetica, sans-serif", fontWeight: 900, fontSize,
        letterSpacing: 1, textAlign: "center", lineHeight: 1.08, maxWidth: 980, whiteSpace: "nowrap",
        WebkitTextStroke: "15px #241726", paintOrder: "stroke fill",
        textShadow: "0 6px 0 rgba(36,23,38,0.55)", transform: `scale(${scale})`,
      }}>
        {parts.map((p, i) => (
          <span key={i} style={{ color: "#ffffff" }}>{p.startsWith("*") ? p.slice(1, -1) : p}</span>
        ))}
      </div>
    </AbsoluteFill>
  );
};

const PisangScene: React.FC = () => {
  const f = useCurrentFrame();
  const kit = useKit();
  if (!kit) return null;
  return (
    <AbsoluteFill style={{ background: "#7db3e8" }}>
      <ThreeCanvas width={1080} height={1920} shadows
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 45, near: 0.2, far: 900 }}>
        <Inner kit={kit} />
      </ThreeCanvas>
      {/* foreground gelap bawah ~28% (vignette alas caption, Garis Pustaka) */}
      <AbsoluteFill style={{ justifyContent: "flex-end", pointerEvents: "none" }}>
        <div style={{ height: 240, background: "linear-gradient(to bottom, rgba(18,38,20,0) 0%, rgba(18,38,20,0.10) 55%, rgba(12,30,16,0.26) 100%)" }} />
      </AbsoluteFill>
      <CaptionPop text={captionAt(f)} age={captionAge(f)} />
    </AbsoluteFill>
  );
};

export const SatirPohonPisang: React.FC = () => <PisangScene />;

