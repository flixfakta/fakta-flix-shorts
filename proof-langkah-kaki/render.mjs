// Render proof animasi Desa Kemang (fondasi Roamwright v5) per frame.
// usage: node render.mjs <outdir> <frames: "a-b" atau "1,2,3">
// Pola sama dengan proyek episode: GitHub Actions 6 shard memanggil
// node render.mjs frames "START-END", frame ditulis f%04d.jpg.
// Semua gerak fungsi nomor frame (web/proof-anim.js), seek deterministik.
import http from 'http'; import fs from 'fs'; import path from 'path'; import os from 'os';

function cachedChrome() {
  const cache = path.join(os.homedir(), '.cache', 'ms-playwright');
  const candidates = [];
  if (fs.existsSync(cache)) for (const d of fs.readdirSync(cache).sort().reverse()) {
    candidates.push(path.join(cache, d, 'chrome-linux', 'chrome'));
    candidates.push(path.join(cache, d, 'chrome-headless-shell-linux64', 'chrome-headless-shell'));
  }
  return candidates.find((c) => fs.existsSync(c));
}

async function launchChromium() {
  const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  let chromium;
  try { chromium = (await import('playwright')).chromium; }
  catch { chromium = (await import('playwright-core')).chromium; }
  try {
    return await chromium.launch({ executablePath: process.env.CHROME || undefined, args });
  } catch (e) {
    const exe = process.env.CHROME || cachedChrome();
    if (!exe) throw e;
    console.log('Chromium bawaan tidak ada; pakai ter-cache:', exe);
    return chromium.launch({ executablePath: exe, args });
  }
}

const [, , outdir, spec] = process.argv;
fs.mkdirSync(outdir, { recursive: true });
let frames = [];
for (const part of spec.split(',')) {
  if (part.includes('-')) {
    const [a, b] = part.split('-').map(Number);
    for (let f = a; f <= b; f++) frames.push(f);
  } else frames.push(+part);
}
const root = path.resolve('.');
const MIME = { '.js': 'text/javascript', '.json': 'application/json', '.html': 'text/html' };
const srv = http.createServer((q, s) => {
  const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(s);
}).listen(0);
await new Promise(r => srv.on('listening', r));
const b = await launchChromium();
const pg = await b.newPage({ viewport: { width: 1080, height: 1920 } });
pg.on('console', m => console.log('PAGE', m.text()));
pg.on('pageerror', e => console.log('ERR', e.message));
await pg.goto(`http://localhost:${srv.address().port}/web/index.html?malam&view=legproof`,
  { timeout: 180000, waitUntil: 'domcontentloaded' });
await pg.waitForFunction(() => window.ready, null, { timeout: 180000 });
const t0 = Date.now();
for (const f of frames) {
  const d = await pg.evaluate(fr => {
    window.renderFrame(fr);
    return document.getElementById('c').toDataURL('image/jpeg', 0.96);
  }, f);
  fs.writeFileSync(path.join(outdir, `f${String(f).padStart(4, '0')}.jpg`),
    Buffer.from(d.split(',')[1], 'base64'));
}
console.log(`done ${frames.length} frames, ${((Date.now() - t0) / frames.length / 1000).toFixed(2)} s/frame`);
await b.close(); srv.close();
