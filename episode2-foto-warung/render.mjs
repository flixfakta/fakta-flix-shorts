// Render episode 2 per frame. Waktu hari berganti per shot
// (sore->senja->malam, kilas pagi): halaman dimuat ulang hanya saat
// segmen waktu berganti (shard GH contiguous = maks ~4 reload).
// usage: node render-ep2.mjs <outdir> <frames: "a-b" atau "1,2,3">
import http from 'http'; import fs from 'fs'; import path from 'path'; import os from 'os';
const root = path.resolve('.');
const timing = JSON.parse(fs.readFileSync(
  path.join(root, 'web/episode2-timing.js'), 'utf8')
  .match(/EP2_TIMING = (\{.*\});/s)[1]);
const waktuAt = f => {
  const t = f / 30;
  const shot = timing.shots.find(s => t < s.e + 0.35) || timing.shots[14];
  return shot.waktu;
};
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
async function launchChromium() {
  const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  let chromium;
  try { chromium = (await import('playwright')).chromium; }
  catch { chromium = (await import('playwright-core')).chromium; }
  try { return await chromium.launch({ executablePath: process.env.CHROME || undefined, args }); }
  catch (e) {
    const exe = process.env.CHROME || cachedChrome();
    if (!exe) throw e;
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
frames.sort((a, b) => a - b);
const b = await launchChromium();
let pg = null, curWaktu = null;
const t0 = Date.now();
for (const f of frames) {
  const w = waktuAt(f);
  if (w !== curWaktu) {
    if (pg) await pg.close();
    pg = await b.newPage({ viewport: { width: 1080, height: 1920 } });
    pg.on('pageerror', e => console.log('ERR', e.message));
    await pg.goto(`http://localhost:${srv.address().port}/web/index.html?${w}&view=ep2anim`,
      { timeout: 180000, waitUntil: 'domcontentloaded' });
    await pg.waitForFunction(() => window.ready, null, { timeout: 180000 });
    curWaktu = w;
    console.log('segmen', w, 'mulai frame', f);
  }
  const d = await pg.evaluate(fr => {
    window.renderFrame(fr);
    return document.getElementById('c').toDataURL('image/jpeg', 0.92);
  }, f);
  fs.writeFileSync(path.join(outdir, `f${String(f).padStart(4, '0')}.jpg`),
    Buffer.from(d.split(',')[1], 'base64'));
}
console.log(`done ${frames.length} frames, ${((Date.now() - t0) / frames.length / 1000).toFixed(2)} s/frame`);
await b.close(); srv.close();
