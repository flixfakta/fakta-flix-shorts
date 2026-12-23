// Render proof polesan Desa Kemang lokal (Playwright + SwiftShader).
// usage: node render.mjs stills           -> frame kunci ke stills/
//        node render.mjs frames <outdir>  -> semua frame 0..515 jpeg
// Deterministik: frame yang sama di-seek ulang harus hash sama.
import http from 'http'; import fs from 'fs'; import path from 'path'; import os from 'os';
const root = path.resolve('.');
const MIME = { '.js': 'text/javascript', '.json': 'application/json', '.html': 'text/html' };
const srv = http.createServer((q, s) => {
  const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { console.log('404', q.url, '->', p); s.writeHead(404); return s.end(); }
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
pg.on('requestfailed', r => console.log('REQFAIL', r.url(), r.failure()?.errorText));
const t0 = Date.now();
await pg.goto(`http://localhost:${srv.address().port}/web/index.html?${process.env.Q || 'sore&view=ep8anim'}`,
  { timeout: 180000, waitUntil: 'domcontentloaded' });
await pg.waitForFunction(() => window.ready, null, { timeout: 120000 });
console.log('load+build ms', Date.now() - t0);

const mode = process.argv[2] || 'stills';
if (mode === 'stills') {
  const hashes = await pg.evaluate(async () => {
    const c = document.getElementById('c');
    const hash = async () => {
      const buf = await crypto.subtle.digest('SHA-256',
        new TextEncoder().encode(c.toDataURL('image/jpeg', 0.92)));
      return [...new Uint8Array(buf)].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 16);
    };
    window.renderFrame(900); const a = await hash();
    window.renderFrame(1500);
    window.renderFrame(900); const bb = await hash();
    window.renderFrame(901); const d = await hash();
    return { a, b: bb, d };
  });
  console.log('frame300 #1', hashes.a, '| #2 setelah seek', hashes.b,
    '| frame301', hashes.d, '| deterministik:', hashes.a === hashes.b && hashes.a !== hashes.d);
  const outDir = path.resolve('stills');
  fs.mkdirSync(outDir, { recursive: true });
  const frames = (process.env.FRAMES || '30,240,420,600,750,900,1050,1200,1350,1500,1650,1800,1950,2100,2280,2400,2700')
    .split(',').map(Number);
  for (const f of frames) {
    const r = await pg.evaluate(fr => {
      const info = window.renderFrame(fr);
      return { ms: info.ms, t: info.t, shot: info.shot };
    }, f);
    const file = path.join(outDir, `f${String(f).padStart(3, '0')}.jpg`);
    await pg.screenshot({ path: file, type: 'jpeg', quality: 92, timeout: 180000 });
    console.log('frame', f, 't', r.t.toFixed(2), 'shot', r.shot, 'render ms', r.ms.toFixed(0), '->', file);
  }
} else if (mode === 'frames') {
  // workflow GitHub: node render.mjs frames "START-END" (outdir frames/)
  const arg3 = process.argv[3] || 'frames';
  const rangeArg = /^\d+-\d+$/.test(arg3) ? arg3 : null;
  const outDir = path.resolve(rangeArg ? 'frames' : arg3);
  fs.mkdirSync(outDir, { recursive: true });
  const total = await pg.evaluate(() => window.TOTAL_FRAMES);
  const start = Date.now();
  const [f0, f1] = (rangeArg || process.env.RANGE || `0-${total - 1}`).split('-').map(Number);
  for (let f = f0; f <= f1; f++) {
    await pg.evaluate(fr => window.renderFrame(fr), f);
    await pg.screenshot({ path: path.join(outDir, `f${String(f).padStart(4, '0')}.jpg`),
      type: 'jpeg', quality: 90, timeout: 180000 });
    if (f % 30 === 0) console.log('frame', f, '/', total,
      ((Date.now() - start) / 1000).toFixed(1) + 's');
  }
  console.log(`done frames, ${((Date.now() - start) / 1000).toFixed(1)}s total`);
}
await b.close(); srv.close();
