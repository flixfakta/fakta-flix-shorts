// SatirDanaDesa composition. Post chain = synchronous postprocessing composer
// (same fix as bridge/Bridge.tsx — never @react-three/postprocessing's
// <EffectComposer>, which builds async and renders flat blue under Remotion).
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
import { SatirWorld } from "./worldSatir";
import { TOTAL, captionAt, sentenceAt } from "./story";

export const SATIR_FRAMES = TOTAL;

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("satir kit"));
  useEffect(() => { loadKit().then((k) => { setKit(k); continueRender(handle); }); }, [handle]);
  return kit;
};

const Inner: React.FC<{ kit: Kit }> = ({ kit }) => {
  const f = useCurrentFrame();
  const { camera, scene, gl } = useThree();
  const world = useMemo(() => new SatirWorld(kit), [kit]);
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
  fx.lens.cInf = 7;
  gradeFor(fx.grade, sentenceAt(f) >= 21 ? "golden" : "day");
  return <primitive object={world.root} dispose={null} />;
};

/** Caption style bos approved, full script rotating in chunks (story.ts
 *  CAPTION_CHUNKS): centre bottom, white bold outline, orange punch word. */
export const Caption: React.FC<{ text: string }> = ({ text }) => {
  const parts = text.split(/(\*[^*]+\*)/g).filter(Boolean);
  const plainLen = text.replace(/\*/g, "").length;
  const fontSize = plainLen <= 20 ? 92 : plainLen <= 26 ? 84 : 74; // max 2 lines at phone size
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 150 }}>
      <div style={{
        fontFamily: "Arial, Helvetica, sans-serif", fontWeight: 900, fontSize,
        letterSpacing: 1, textAlign: "center", lineHeight: 1.08, maxWidth: 980,
        WebkitTextStroke: "14px #241726", paintOrder: "stroke fill",
        textShadow: "0 6px 0 rgba(36,23,38,0.55)",
      }}>
        {parts.map((p, i) => p.startsWith("*")
          ? <span key={i} style={{ color: "#ffb020" }}>{p.slice(1, -1)}</span>
          : <span key={i} style={{ color: "#ffffff" }}>{p}</span>)}
      </div>
    </AbsoluteFill>
  );
};

export const SatirDanaDesa: React.FC = () => {
  const f = useCurrentFrame();
  const kit = useKit();
  if (!kit) return null;
  return (
    <AbsoluteFill style={{ background: "#7db3e8" }}>
      <ThreeCanvas width={1080} height={1920} shadows
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 42, near: 0.2, far: 300 }}>
        <Inner kit={kit} />
      </ThreeCanvas>
      <Caption text={captionAt(f)} />
    </AbsoluteFill>
  );
};
