// Render episode 6 per frame (GitHub Actions shard + stills lokal).
// usage: node render.mjs frames "START-END" | node render.mjs stills
import http from 'http'; import fs from 'fs'; import path from 'path'; import os from 'os';
const root = path.resolve('.');
const MIME = { '.js': 'text/javascript', '.json': 'application/json', '.html': 'text/html' };
const srv = http.createServer((q, s) => {
  const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(s);
}).listen(0);
await new Promise(r => srv.on('listening', r));
function cachedChrome() {
  const cache = path.join(os.homedir(), '.cache', 'ms-playwright');
  const c = [];
  if (fs.existsSync(cache)) for (const d of fs.readdirSync(cache).sort().reverse()) {
    c.push(path.join(cache, d, 'chrome-linux', 'chrome'));
    c.push(path.join(cache, d, 'chrome-headless-shell-linux64', 'chrome-headless-shell'));
  }
  return c.find(x => fs.existsSync(x));
}
let chromium;
try { chromium = (await import('playwright')).chromium; }
catch { chromium = (await import('playwright-core')).chromium; }
let b;
try { b = await chromium.launch({ executablePath: process.env.CHROME || undefined,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); }
catch (e) { const exe = cachedChrome(); if (!exe) throw e;
  b = await chromium.launch({ executablePath: exe,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); }
const pg = await b.newPage({ viewport: { width: 1080, height: 1920 } });
pg.on('pageerror', e => console.log('ERR', e.message));
const t0 = Date.now();
await pg.goto(`http://localhost:${srv.address().port}/web/index.html?senja&view=ep6anim`,
  { timeout: 180000, waitUntil: 'domcontentloaded' });
await pg.waitForFunction(() => window.ready, null, { timeout: 120000 });
console.log('load+build ms', Date.now() - t0);
const mode = process.argv[2] || 'stills';
if (mode === 'stills') {
  const frames = (process.env.FRAMES || '0,90,300,900,1500,2100,2700,3300,3875').split(',').map(Number);
  fs.mkdirSync('stills', { recursive: true });
  for (const f of frames) {
    const r = await pg.evaluate(fr => window.renderFrame(fr), f);
    await pg.screenshot({ path: `stills/f${String(f).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 92, timeout: 180000 });
    console.log('frame', f, JSON.stringify(r).slice(0, 120));
  }
} else {
  const arg3 = process.argv[3] || 'frames';
  const rangeArg = /^\d+-\d+$/.test(arg3) ? arg3 : null;
  const outDir = path.resolve(rangeArg ? 'frames' : arg3);
  fs.mkdirSync(outDir, { recursive: true });
  const total = await pg.evaluate(() => window.TOTAL_FRAMES);
  const [f0, f1] = (rangeArg || process.env.RANGE || `0-${total - 1}`).split('-').map(Number);
  const start = Date.now();
  for (let f = f0; f <= f1; f++) {
    await pg.evaluate(fr => window.renderFrame(fr), f);
    await pg.screenshot({ path: path.join(outDir, `f${String(f).padStart(4, '0')}.jpg`),
      type: 'jpeg', quality: 90, timeout: 180000 });
    if (f % 30 === 0) console.log('frame', f, '/', total, ((Date.now() - start) / 1000).toFixed(1) + 's');
  }
  console.log(`done frames ${f0}-${f1}, ${((Date.now() - start) / 1000).toFixed(1)}s total`);
}
await b.close(); srv.close();
