// Пробная карьера «живой дом»: /?career=living после обновления прежнего архива. Своё сохранение, без сети, значок открывает обычную.
// OLD и NEW: распакованные папки. SHOTS: куда положить снимки.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, symlinkSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium, serve } from './qa/browser-helpers.mjs';
const { OLD, NEW, SHOTS } = process.env, link = join(mkdtempSync(join(tmpdir(), 'site-')), 'site'), put = dir => { try { unlinkSync(link); } catch {} symlinkSync(resolve(dir), link); };
const rev = dir => /"rev":"(\w+)"/.exec(readFileSync(join(dir, 'sw.js'), 'utf8'))[1], TRIAL = '/?career=living', errors = [];
put(OLD ?? NEW); const { server, url } = await serve(link);
const context = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), 'phone-')), { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
let page; const id = n => page.getByTestId(n).first();
// Одна вкладка, как на телефоне: прежняя закрывается.
const open = async path => { const next = await context.newPage(); await page?.close(); page = next; page.setDefaultTimeout(30_000); page.on('pageerror', e => errors.push(String(e))); await page.goto(url + path); await page.locator('[data-testid="wx-tab-home"], [data-testid="hero-intro-go"]').first().waitFor(); await page.waitForTimeout(2500); };
const calm = async () => { if (await id('hero-intro-go').isVisible()) { await id('hero-intro-go').tap(); await page.waitForTimeout(1500); } if (await id('cw-scene-close').isVisible()) { await id('cw-scene-close').tap(); await page.waitForTimeout(1500); } };
const shot = async n => { if (SHOTS) await page.screenshot({ path: join(SHOTS, `living-${n}.jpg`), type: 'jpeg', quality: 85 }); };
// Все сохранения по базам: сколько сыграно, есть ли блок пробной версии, что тренируется.
const saves = () => page.evaluate(async () => { const all = {}; for (const { name } of await indexedDB.databases()) all[name] = await new Promise(done => { const o = indexedDB.open(name); o.onsuccess = () => { const db = o.result; if (!db.objectStoreNames.contains('career')) { db.close(); return done(null); } const q = db.transaction('career').objectStore('career').getAll(); q.onsuccess = () => { db.close(); done(q.result.map(r => { const s = JSON.parse(JSON.parse(JSON.parse(JSON.parse(r.payload).payload).delta).payload); return { sets: s.matchSeq, living: Boolean(s.livingV1), drill: s.livingV1?.now?.drill ?? null }; })); }; }; }); return all; });
const of = async trial => Object.entries(await saves()).filter(([name, rows]) => rows && name.endsWith('_living_home_test_v1') === trial).flatMap(([, rows]) => rows);
const play = async () => { await id('wx-tab-matchday').tap(); await page.getByRole('button', { name: /^play/i }).last().tap(); await id('match-speed').tap(); await id('live-set-open-result').waitFor({ timeout: 100_000 }); await id('live-set-open-result').tap(); await page.waitForTimeout(3000); };

await open('/'); await calm(); await play(); await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForTimeout(3000);
const ordinary = await of(false); assert.equal(ordinary[0].sets, 1); assert.equal(ordinary[0].living, false);
put(NEW); let openings = 0;
// Обновление начинается с открытия пробного адреса: новая сборка должна прийти и так.
for (; openings < 4;) { openings++; await open(TRIAL); const names = await page.evaluate(() => caches.keys()); if (names.length === 1 && names[0].endsWith(rev(NEW)) && (await of(true)).length) break; await page.waitForTimeout(12_000); }
await calm(); await page.reload(); await id('wx-tab-home').waitFor(); await page.waitForTimeout(2000); await calm();
assert.equal(new URL(page.url()).searchParams.get('career'), 'living', 'адрес пробной карьеры остаётся после перезагрузки');
assert.deepEqual((await of(true)).map(r => [r.sets, r.living]), [[0, true]], 'пробная карьера новая и своя'); await shot('new');
await play(); await open(TRIAL); await calm(); assert.equal((await of(true))[0].sets, 1, 'сет пробной карьеры сохранён');
await id('wx-tab-home').tap(); await id('lh-hero').tap(); await id('lh-train').waitFor(); await page.locator('button[data-testid^="lh-drill-"]:not([disabled])').first().tap(); if (await id('cn-lh-action').isVisible()) await id('cn-lh-action').tap(); await page.waitForTimeout(1500); await shot('train');
const trial = await of(true); assert.ok(trial[0].drill, 'тренировка началась'); assert.deepEqual(await of(false), ordinary, 'обычная карьера не изменилась');
await page.waitForFunction(async () => (await caches.keys()).length === 1); await page.waitForTimeout(8000);
// Без сети: сервер выключен, обе карьеры открываются и помнят своё.
server.closeAllConnections(); await new Promise(done => server.close(done)); await context.setOffline(true);
await open(TRIAL); await calm(); assert.deepEqual(await of(true), trial, 'без сети пробная та же'); assert.ok(await id('lh-hero').count(), 'без сети открыт живой дом'); await shot('offline');
await open('/'); await calm(); assert.equal(await id('lh-hero').count(), 0, 'короткий адрес открывает обычную'); assert.deepEqual(await of(false), ordinary, 'без сети обычная та же'); assert.deepEqual(await of(true), trial); await shot('ordinary');
await context.close(); assert.deepEqual(errors, []);
console.log(`Живой дом: пройдено. Своё сохранение, обычная карьера та же, без сети открываются обе. Новая версия с открытия № ${openings}, тренировка ${trial[0].drill}`);
