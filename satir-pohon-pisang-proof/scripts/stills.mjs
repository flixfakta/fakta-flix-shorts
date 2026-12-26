// usage: node scripts/stills.mjs <CompId:frame:out.jpg> [...]
// Bundles once, renders each still with swangle GL (only renderer that creates a WebGL context in this VM).
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

const tmp = path.resolve("tmp");
fs.mkdirSync(tmp, { recursive: true });
process.env.TMPDIR = tmp;

const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const chromiumOptions = { gl: "swangle" };
const comps = {};
for (const spec of process.argv.slice(2)) {
  const [id, frame, output] = spec.split(":");
  const t0 = Date.now();
  const composition = comps[id] ??= await selectComposition({ serveUrl, id, chromiumOptions, timeoutInMilliseconds: 180000 });
  await renderStill({
    composition,
    serveUrl,
    frame: Number(frame),
    output,
    imageFormat: "jpeg",
    jpegQuality: 88,
    scale: 0.5,
    chromiumOptions,
    timeoutInMilliseconds: 180000,
    onBrowserLog: (l) => {
      if ((l.type === "error" || l.type === "warning") && !l.text.includes("404")) console.log(`[${l.type}]`, l.text.slice(0, 300));
    },
  });
  console.log("still", id, frame, output, ((Date.now() - t0) / 1000).toFixed(1) + "s");
}
