// Word-by-word captions from the voice timing: white bold letters with a black outline, one word at a time, hard
// swaps on each word (no pop, no slide, so nothing jitters). On by default whenever public/words.json exists
// (scripts/stills.mjs and scripts/render-mb.mjs copy it there from voice/words.json). Off: inputProps { captions: false },
// or CAPTIONS=0 for the scripts. A composition without words.json (the bridge and cap demos) draws nothing here.
//
// Placement: the middle of the word sits at y = 1290 of 1920 (never lower than ~1300, so the platform's buttons and
// description never cover it), which keeps it over the characters' bodies and clear of faces in medium and close shots.
import React, { useEffect, useMemo, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, getInputProps, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

export type Word = { w: string; s: number; e: number };
type Cue = { text: string; a: number; b: number }; // frames [a, b)

export const CAPTION_Y = 1290; // centre of the caption line, px of 1920
const FONT = 92; // px at 1080x1920; long words shrink to fit 920 px
const STROKE = 15; // px; half of it shows outside the letters (~7 px of black, like the reference captions)
const FAMILY = '"Arial Black", "Arial Bold", "Helvetica Neue", Helvetica, Arial, sans-serif';
const MIN_FRAMES = 5; // a word shorter than this joins the next one, so the caption never flickers
const GAP_HIDE = 0.45; // s: a pause this long between words clears the caption

export const captionsOn = () => (getInputProps() as { captions?: boolean }).captions !== false;

/** words -> cues: one word each, a very short word joins its neighbour, a cue stays up until the next one starts */
export const buildCues = (words: Word[], fps: number, offsetS = 0): Cue[] => {
  const ws = words.map((x) => ({ text: String(x.w).replace(/[́]/g, "").trim(), s: x.s - offsetS, e: x.e - offsetS })).filter((x) => x.text);
  const cues: Cue[] = [];
  for (let i = 0; i < ws.length; i++) {
    const cur = { text: ws[i].text, s: ws[i].s, e: ws[i].e };
    while (i + 1 < ws.length && (ws[i + 1].s - cur.s) * fps < MIN_FRAMES && cur.text.split(" ").length < 3) { i++; cur.text += " " + ws[i].text; cur.e = ws[i].e; }
    const a = Math.round(cur.s * fps);
    const next = ws[i + 1];
    const end = next && next.s - cur.e < GAP_HIDE ? next.s : cur.e + 0.15;
    cues.push({ text: cur.text, a, b: Math.max(a + 1, Math.round(end * fps)) });
  }
  for (let i = 0; i + 1 < cues.length; i++) cues[i].b = Math.min(cues[i].b, cues[i + 1].a); // never two at once
  return cues;
};

const measure = (() => {
  let ctx: CanvasRenderingContext2D | null = null;
  return (text: string, px: number) => {
    if (typeof document === "undefined") return text.length * px * 0.62;
    ctx = ctx ?? document.createElement("canvas").getContext("2d");
    if (!ctx) return text.length * px * 0.62;
    ctx.font = `900 ${px}px ${FAMILY}`;
    return ctx.measureText(text).width;
  };
})();

const useWords = (src: string) => {
  const [words, setWords] = useState<Word[] | null>(null);
  const [handle] = useState(() => delayRender("captions words.json"));
  useEffect(() => {
    let done = false;
    const finish = (w: Word[]) => { if (!done) { done = true; setWords(w); continueRender(handle); } };
    if (!captionsOn()) { finish([]); return; }
    fetch(staticFile(src)).then((r) => (r.ok ? r.json() : [])).then((j) => finish(Array.isArray(j) ? j : [])).catch(() => finish([]));
  }, [handle, src]);
  return words;
};

/** offsetS: the voice time (s) at this composition's frame 0 */
export const Captions: React.FC<{ src?: string; offsetS?: number }> = ({ src = "words.json", offsetS = 0 }) => {
  const frame = useCurrentFrame();
  const { fps, height, width } = useVideoConfig();
  const words = useWords(src);
  const cues = useMemo(() => (words ? buildCues(words, fps, offsetS) : []), [words, fps, offsetS]);
  const cue = cues.find((c) => frame >= c.a && frame < c.b);
  if (!cue) return null;
  const text = cue.text;
  const px = Math.min(FONT, (FONT * 920) / Math.max(1, measure(text, FONT)));
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <svg width={width} height={height} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0 }}>
        <text x={540} y={CAPTION_Y} textAnchor="middle" dominantBaseline="central" fontFamily={FAMILY} fontWeight={900} fontSize={px}
          fill="#ffffff" stroke="#000000" strokeWidth={STROKE} strokeLinejoin="round" paintOrder="stroke">
          {text}
        </text>
      </svg>
    </AbsoluteFill>
  );
};
