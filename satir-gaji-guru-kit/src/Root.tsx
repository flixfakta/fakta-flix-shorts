import React from "react";
import { Composition } from "remotion";
import { SatirDanaDesa, SATIR_FRAMES } from "./videos/satir/Satir";
import { SatirHookV2, SATIR_HOOK_V2_FRAMES } from "./videos/satir/HookV2";
import { SatirDanaDesaV2, SATIR_V2_FRAMES } from "./videos/satir/SatirV2";
import { SatirGajiGuru, GURU_FRAMES, SatirGajiGuruProof, GURU_PROOF_FRAMES } from "./videos/satir/Guru";

export const Root: React.FC = () => (
  <>
    <Composition
      id="SatirDanaDesa"
      component={SatirDanaDesa}
      durationInFrames={SATIR_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="SatirHookV2"
      component={SatirHookV2}
      durationInFrames={SATIR_HOOK_V2_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="SatirDanaDesaV2"
      component={SatirDanaDesaV2}
      durationInFrames={SATIR_V2_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="SatirGajiGuruProof"
      component={SatirGajiGuruProof}
      durationInFrames={GURU_PROOF_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="SatirGajiGuru"
      component={SatirGajiGuru}
      durationInFrames={GURU_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
  </>
);
