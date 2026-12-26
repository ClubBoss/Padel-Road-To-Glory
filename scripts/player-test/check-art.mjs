// Рисунки: каждый файл career-art открывается по сети и без неё, на экранах нет битых картинок.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, OUT, serve } from './qa/browser-helpers.mjs';
const DIST = process.env.DIST ?? 'dist-release', walk = d => readdirSync(d, { withFileTypes: true }).flatMap(f => f.isDirectory() ? walk(join(d, f.name)) : [join(d, f.name)]);
const art = walk(join(DIST, 'assets/career-art')).filter(f => /\.(webp|png|jpg)$/.test(f)).map(f => f.slice(DIST.length));
const worker = readFileSync(join(DIST, 'sw.js'), 'utf8'), unlisted = art.filter(f => !worker.includes(`"${f}"`));
const { server, url } = await serve(DIST), browser = await chromium.launch();
const adopt = row => new Promise(async done => { const [{ name }] = await indexedDB.databases(), open = indexedDB.open(name);
  open.onsuccess = () => { const db = open.result, tx = db.transaction(['career', 'claims'], 'readwrite'); tx.objectStore('career').put(row); tx.oncomplete = () => { db.close(); localStorage.clear(); sessionStorage.clear(); done(true); }; }; });
const decode = async list => { const bad = []; await Promise.all(list.map(async src => { const i = new Image(); i.src = src; try { await i.decode(); if (!i.naturalWidth) throw 0; } catch { bad.push(src); } })); return bad; };
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, locale: 'en-US' });
const page = await context.newPage(), id = name => page.getByTestId(name).first(), errors = []; page.setDefaultTimeout(20_000); page.on('pageerror', e => errors.push(String(e)));
await page.goto(url + '/'); await id('hero-intro').waitFor();
assert.deepEqual(await page.evaluate(decode, art), [], 'по сети открываются все');
await page.evaluate(adopt, JSON.parse(readFileSync(join(process.env.CAREERS, `${process.env.SETS ?? 30}.json`), 'utf8')));
await page.reload(); await id('wx-tab-home').waitFor();
// Копия на телефоне: сразу код, через 20 секунд рисунки. Ждём, пока она перестанет расти.
await page.evaluate(() => navigator.serviceWorker.ready);
const kept = () => page.evaluate(async () => { let n = 0; for (const name of await caches.keys()) n += (await (await caches.open(name)).keys()).length; return n; });
const want = Object.keys(JSON.parse(/const LIST = (\{.*?\}); \/\//s.exec(worker)[1])).length && (l => Object.keys(l.core).length + Object.keys(l.rest).length)(JSON.parse(/const LIST = (\{.*?\}); \/\//s.exec(worker)[1]));
for (let i = 0; i < 60 && await kept() < want; i++) await page.waitForTimeout(1000);
console.log(`Рисунков ${art.length}, в копии на телефоне ${await kept()} из ${want} файлов, не внесены в копию: ${unlisted.length ? unlisted.join(', ') : 'нет'}`);
server.close(); server.closeAllConnections(); await context.setOffline(true);
await page.reload(); await id('wx-tab-home').waitFor(); await page.waitForTimeout(800);
const lost = await page.evaluate(decode, art.filter(f => !unlisted.includes(f))); assert.deepEqual(lost, [], 'без сети открываются все');
const broken = new Set(); let seen = new Set();
const look = async name => { for (const i of await page.evaluate(() => [...document.images].filter(i => i.checkVisibility()).map(i => [i.currentSrc || i.src, i.complete && i.naturalWidth > 0, i.loading]))) { seen.add(i[0]); if (!i[1] && i[2] !== 'lazy') broken.add(`${name}: ${i[0]}`); }
  if (OUT) await page.screenshot({ path: join(OUT, `art-${name}.jpg`), type: 'jpeg', quality: 82 }); };
for (const tab of ['home', 'career', 'matchday', 'athlete']) { await id('wx-tab-' + tab).tap(); await page.waitForTimeout(500); await look(tab);
  for (const t of await page.locator('[role=tab]:visible').evaluateAll(all => all.map(e => e.dataset.testid).filter(Boolean))) if (await id(t).isVisible()) { await id(t).tap(); await page.waitForTimeout(350); await look(`${tab}-${t}`); }
  for (const t of await page.locator('.cw-launch-row button:visible').evaluateAll(all => all.map(e => e.dataset.testid))) { await id(t).tap(); await page.waitForTimeout(500); await look(`${tab}-${t}`); await page.locator('dialog.cw-sheet[open] .cw-sheet-close').first().tap(); } }
await browser.close();
assert.deepEqual([...broken], [], 'битые картинки на экранах'); assert.deepEqual(errors, []);
console.log(`Без сети: все рисунки открылись, на экранах показано ${seen.size} разных картинок, битых нет`);
