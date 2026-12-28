import type { World, WAssets } from "../kit/worldsKit";
import { JEMBATAN_MODELS, JEMBATAN_TEX, makeJembatan } from "./jembatan";

export type WorldSpec = { models: string[]; tex: string[]; make: (a: WAssets) => World; frames: number };

export const WORLDS = {
  jembatan: { models: JEMBATAN_MODELS, tex: JEMBATAN_TEX, make: makeJembatan, frames: 150 },
} satisfies Record<string, WorldSpec>;

export type WorldId = keyof typeof WORLDS;
