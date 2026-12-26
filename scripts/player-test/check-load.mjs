// Первая загрузка на телефоне со средней связью: 9 Мбит/с, 150 мс, процессор вчетверо медленнее, файлы сжаты как на Cloudflare.
import { createServer } from 'node:http'; import { gzipSync } from 'node:zlib'; import { readFileSync, existsSync, statSync } from 'node:fs'; import { resolve, extname } from 'node:path';
import { chromium } from './qa/browser-helpers.mjs';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json' }, zip = new Map();
const mb = n => (n / 1048576).toFixed(2), browser = await chromium.launch();
for (const dist of process.argv.slice(2)) {
  const server = createServer((q, r) => { let f = resolve(dist, '.' + decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!existsSync(f) || !statSync(f).isFile()) f = resolve(dist, 'index.html');
    r.setHeader('content-type', T[extname(f)] ?? 'application/octet-stream'); let b = readFileSync(f); if (/html|js|css|json|svg/.test(extname(f))) { if (!zip.has(f)) zip.set(f, gzipSync(b)); b = zip.get(f); r.setHeader('content-encoding', 'gzip'); } r.setHeader('content-length', b.length); r.end(b); });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok)); const runs = [];
  for (let n = 0; n < 3; n++) { const c = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 }), page = await c.newPage(), s = await c.newCDPSession(page); let bytes = 0;
    await s.send('Network.enable'); await s.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 9e6 / 8, uploadThroughput: 3e6 / 8 }); await s.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    s.on('Network.loadingFinished', e => { bytes += e.encodedDataLength; }); const t = Date.now(); await page.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: 'commit' });
    await page.getByTestId('hero-intro-go').waitFor(); const ready = Date.now() - t, need = bytes; await page.waitForLoadState('load'); await page.waitForTimeout(500); runs.push({ ready, need, all: bytes }); await c.close(); }
  runs.sort((a, b) => a.ready - b.ready); const m = runs[1], list = JSON.parse(/\{"rev":.*?\}\}/s.exec(readFileSync(resolve(dist, 'sw.js'), 'utf8'))[0]), sum = o => Object.keys(o).reduce((x, p) => { const f = resolve(dist, '.' + (p === '/' ? '/index.html' : p)); return x + (/html|js$|css|json|svg/.test(f) ? gzipSync(readFileSync(f)).length : statSync(f).size); }, 0);
  console.log(`${dist}: первый экран ${runs.map(r => (r.ready / 1000).toFixed(1)).join(' / ')} с, до него ${mb(m.need)} МБ, с картинками ${mb(m.all)} МБ. Копия без сети: сначала ${mb(sum(list.core))} МБ (${Object.keys(list.core).length} файлов), потом ${mb(sum(list.rest))} МБ (${Object.keys(list.rest).length})`); server.close(); }
await browser.close();
