// usage: node render.mjs <outdir> <frames: "a-b" or "1,2,3"> [step] [quality]
// Playwright: coba 'playwright' dulu; kalau tidak ada (mis. instalasi global
// hilang dari mesin), fallback 'playwright-core' + Chromium ter-cache di
// ~/.cache/ms-playwright. CHROME=<path> memaksa executable tertentu.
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
    // Browser bawaan versi playwright ini belum terunduh (mis. paket baru
    // dipasang lokal, cache masih versi lama): pakai Chromium ter-cache.
    const exe = process.env.CHROME || cachedChrome();
    if (!exe) throw e;
    console.log('Chromium bawaan tidak ada; pakai ter-cache:', exe);
    return chromium.launch({ executablePath: exe, args });
  }
}

const [,, outdir, spec, step = '1', qual = '0.96'] = process.argv;
fs.mkdirSync(outdir, { recursive: true });
let frames = [];
for (const part of spec.split(',')) { if (part.includes('-')) { const [a, b] = part.split('-').map(Number); for (let f = a; f <= b; f += +step) frames.push(f); } else frames.push(+part); }
const root = process.env.WEB || path.resolve('web');
const MIME = { '.js': 'text/javascript', '.json': 'application/json', '.html': 'text/html' };
const srv = http.createServer((q, s) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(s); }).listen(0);
await new Promise(r => srv.on('listening', r));
const b = await launchChromium();
const pg = await b.newPage({ viewport: { width: 1080, height: 1920 } });
pg.on('console', m => console.log('PAGE', m.text())); pg.on('pageerror', e => console.log('ERR', e.message));
await pg.goto(`http://localhost:${srv.address().port}/${process.env.PAGE||'index.html'}${process.env.HASH||""}`);
await pg.waitForFunction(() => window.ready || window.err, null, { timeout: 180000 });
if (await pg.evaluate(() => window.err)) { console.log('page error'); process.exit(1); }
const t0 = Date.now();
for (const f of frames) {
  if (process.env.RESUME && fs.existsSync(path.join(outdir, `f${String(f).padStart(4, '0')}.jpg`))) continue;
  const d = await pg.evaluate(([f, q]) => { if (window.location.hash==="#nd") window.DEBUG_ND=1; if (window.location.hash==="#e") window.DEBUG_E=1; window.renderFrame(f); return document.getElementById('c').toDataURL('image/jpeg', q); }, [f, +qual]);
  fs.writeFileSync(path.join(outdir, `f${String(f).padStart(4, '0')}.jpg`), Buffer.from(d.split(',')[1], 'base64'));
}
console.log(`done ${frames.length} frames, ${((Date.now() - t0) / frames.length / 1000).toFixed(2)} s/frame`);
await b.close(); srv.close();
