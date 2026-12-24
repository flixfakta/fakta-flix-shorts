import React from "react";
import { Composition } from "remotion";
import { SatirDanaDesa, SATIR_FRAMES } from "./videos/satir/Satir";

export const Root: React.FC = () => (
  <Composition
    id="SatirDanaDesa"
    component={SatirDanaDesa}
    durationInFrames={SATIR_FRAMES}
    fps={30}
    width={1080}
    height={1920}
  />
);
