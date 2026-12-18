// Render stills episode 3 (gerbang persetujuan bos). Lokal, still saja.
// usage: node render-stills.mjs [shot...]
import http from 'http'; import fs from 'fs'; import path from 'path'; import os from 'os';
const root = path.resolve('.');
const outDir = path.resolve('stills');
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
const b = await chromium.launch({ executablePath: process.env.CHROME || cachedChrome() || undefined,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await b.newPage({ viewport: { width: 1080, height: 1920 } });
pg.on('console', m => console.log('PAGE', m.text()));
pg.on('pageerror', e => console.log('ERR', e.message));
const t0 = Date.now();
await pg.goto(`http://localhost:${srv.address().port}/web/index.html`,
  { timeout: 180000, waitUntil: 'domcontentloaded' });
await pg.waitForFunction(() => window.ready, null, { timeout: 120000 });
console.log('load+build ms', Date.now() - t0);
fs.mkdirSync(outDir, { recursive: true });
const shots = process.argv.slice(2).map(Number);
const list = shots.length ? shots : Array.from({ length: 16 }, (_, i) => i + 1);
for (const n of list) {
  const r = await pg.evaluate(nn => window.renderShot(nn), n);
  const file = path.join(outDir, `shot${String(n).padStart(2, '0')}.jpg`);
  await pg.screenshot({ path: file, type: 'jpeg', quality: 92, timeout: 180000 });
  console.log('shot', n, 'render ms', r.ms.toFixed(0), '->', file);
}
await b.close(); srv.close();
