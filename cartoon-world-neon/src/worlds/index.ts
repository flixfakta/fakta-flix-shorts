// Every location of your video is one world file in this folder. Add it here with its asset keys.
// The examples show the level of detail to aim for (references/set-dressing.md); their assets come from
// examples/<name>.picks.json via tools/fetch_assets.py.
import type { World, WAssets } from "../kit/worldsKit";
import { JUNGLE_MODELS, JUNGLE_TEX, makeJungle } from "./jungle";
import { GENERAL_MODELS, GENERAL_TEX, makeGeneral } from "./general";
import { NEON_MODELS, NEON_TEX, makeNeon } from "./neon";
import { HARBOR_MODELS, HARBOR_TEX, makeHarbor } from "./harbor";
import { ROME_MODELS, ROME_TEX, makeRome } from "./rome";

export type WorldSpec = { models: string[]; tex: string[]; make: (a: WAssets) => World; frames: number };

export const WORLDS = {
  jungle: { models: JUNGLE_MODELS, tex: JUNGLE_TEX, make: makeJungle, frames: 200 },
  general: { models: GENERAL_MODELS, tex: GENERAL_TEX, make: makeGeneral, frames: 200 },
  neon: { models: NEON_MODELS, tex: NEON_TEX, make: makeNeon, frames: 200 },
  harbor: { models: HARBOR_MODELS, tex: HARBOR_TEX, make: makeHarbor, frames: 150 },
  // one entry per shot: the shot number goes into the world, the camera and the action change, the place stays
  "rome-s1": { models: ROME_MODELS, tex: ROME_TEX, make: (a: WAssets) => makeRome(a, 1), frames: 150 },
} satisfies Record<string, WorldSpec>;

export type WorldId = keyof typeof WORLDS;
