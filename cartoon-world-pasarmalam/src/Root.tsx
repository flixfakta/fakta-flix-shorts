import React from "react";
import { Composition, getInputProps } from "remotion";
import { WorldScene } from "./WorldScene";
import { WORLDS, WorldId } from "./worlds";

// <id>         the full shot, 720x1280 vertical, 25 fps
// <id>-stills  one frame per time in inputProps.times (default 0.5, half, end): test frames before a full render
const ids = Object.keys(WORLDS) as WorldId[];
const times = (getInputProps() as { times?: number[] }).times;

export const RemotionRoot: React.FC = () => (
  <>
    {ids.map((id) => (
      <React.Fragment key={id}>
        <Composition id={id} component={() => <WorldScene id={id} />} durationInFrames={WORLDS[id].frames} fps={25} width={720} height={1280} />
        <Composition
          id={`${id}-stills`}
          component={() => <WorldScene id={id} sampleTimes={times ?? [0.5, WORLDS[id].frames / 50, WORLDS[id].frames / 25 - 0.2]} />}
          durationInFrames={(times ?? [0, 0, 0]).length} fps={25} width={720} height={1280}
        />
      </React.Fragment>
    ))}
  </>
);
