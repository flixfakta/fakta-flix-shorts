import type { World, WAssets } from "../kit/worldsKit";
import { PASARMALAM_MODELS, PASARMALAM_TEX, makePasarMalam } from "./pasarmalam";

export type WorldSpec = { models: string[]; tex: string[]; make: (a: WAssets) => World; frames: number };

export const WORLDS = {
  pasarmalam: { models: PASARMALAM_MODELS, tex: PASARMALAM_TEX, make: makePasarMalam, frames: 2013 },
} satisfies Record<string, WorldSpec>;

export type WorldId = keyof typeof WORLDS;
