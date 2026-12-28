// Supersampling (SSAA): the WebGL buffer is drawn at `dpr` x the frame size and the browser scales it down, so thin
// hangers, rails, chains, window bars and ink lines stop crawling and sparkling when the camera moves. Every pixel
// size (ink width, lens blur, bloom) is computed from the buffer height / 1920, so the look does not change.
// Default 2 for renders; quick stills pass inputProps { post: { dpr: 1 } } (scripts/stills.mjs does by default).
import { getInputProps } from "remotion";

export const renderDpr = (): number => (getInputProps() as { post?: { dpr?: number } }).post?.dpr ?? 2;
