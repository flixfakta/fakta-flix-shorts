import React from "react";
import { Composition } from "remotion";
import { SatirDanaDesa, SATIR_FRAMES } from "./videos/satir/Satir";
import { SatirHookV2, SATIR_HOOK_V2_FRAMES } from "./videos/satir/HookV2";
import { SatirDanaDesaV2, SATIR_V2_FRAMES } from "./videos/satir/SatirV2";
import { SatirGajiGuru, GURU_FRAMES, SatirGajiGuruProof, GURU_PROOF_FRAMES } from "./videos/satir/Guru";
import { SatirGajiGuruRombak, ROMBAK_FRAMES, SatirGajiGuruAsetProof } from "./videos/satir/Rombak";
import { SatirPohonPisang, PISANG_FRAMES, SatirPohonPisangProof, PISANG_PROOF_FRAMES } from "./videos/satir/Pisang";
import { SatirSilva, SILVA_FRAMES } from "./videos/satir/Silva";
import { SatirSilvaProof, SILVA_PROOF_FRAMES } from "./videos/satir/SilvaProof";
import { SatirSilvaFull, SILVA_FULL_FRAMES } from "./videos/satir/SilvaFull";
import { JembatanGalihProof, JEMBATAN_PROOF_FRAMES } from "./videos/jembatan/JembatanProof";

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
      id="SatirGajiGuruRombak"
      component={SatirGajiGuruRombak}
      durationInFrames={ROMBAK_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="SatirGajiGuruAsetProof"
      component={SatirGajiGuruAsetProof}
      durationInFrames={1}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="SatirPohonPisang"
      component={SatirPohonPisang}
      durationInFrames={PISANG_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="SatirPohonPisangProof"
      component={SatirPohonPisangProof}
      durationInFrames={PISANG_PROOF_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="SatirSilva"
      component={SatirSilva}
      durationInFrames={SILVA_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="SatirSilvaProof"
      component={SatirSilvaProof}
      durationInFrames={SILVA_PROOF_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="SatirSilvaFull"
      component={SatirSilvaFull}
      durationInFrames={SILVA_FULL_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="JembatanGalihProof"
      component={JembatanGalihProof}
      durationInFrames={JEMBATAN_PROOF_FRAMES}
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
