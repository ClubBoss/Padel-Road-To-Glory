// Карьера, которая не открывалась в прежнем архиве после победы над парой прежнего клуба, открывается после обновления в том же браузере.
// OLD и NEW: распакованные папки, BROKEN: строка сохранения (broken-career-5e4058c5/broken.json), SHOTS: папка снимков.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, symlinkSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium, serve } from './qa/browser-helpers.mjs';
const link = join(mkdtempSync(join(tmpdir(), 'site-')), 'site'), put = dir => { try { unlinkSync(link); } catch {} symlinkSync(resolve(dir), link); };
const { OLD, NEW, BROKEN, SHOTS } = process.env, rev = dir => /"rev":"(\w+)"/.exec(readFileSync(join(dir, 'sw.js'), 'utf8'))[1], row = JSON.parse(readFileSync(BROKEN, 'utf8'));
put(OLD); const { server, url } = await serve(link), dir = mkdtempSync(join(tmpdir(), 'phone-')), errors = [];
const open = async () => { const context = await chromium.launchPersistentContext(dir, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'en-US' });
  const page = await context.newPage(); page.setDefaultTimeout(30_000); page.on('pageerror', e => errors.push(String(e))); await page.goto(url + '/'); return { context, page }; };
const shot = (page, name) => SHOTS ? page.screenshot({ path: join(SHOTS, name) }) : undefined;
const either = page => page.locator('[data-testid="wx-tab-home"], [data-testid="cw-file-open"], #career-recovery-title').first().waitFor();
const refused = page => page.locator('#career-recovery-title').isVisible();
const stored = page => page.evaluate(async () => { const [{ name }] = await indexedDB.databases(); return new Promise(done => { const o = indexedDB.open(name); o.onsuccess = () => { const db = o.result, all = db.transaction('career').objectStore('career').getAll(); all.onsuccess = () => { db.close(); done(all.result); }; }; }); });
const setsOf = r => JSON.parse(JSON.parse(JSON.parse(JSON.parse(r.payload).payload).delta).payload).matchSeq;
const sets = async page => setsOf((await stored(page)).find(r => r.careerId === row.careerId));

let { context, page } = await open(); await page.getByTestId('hero-intro-go').waitFor();
await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForTimeout(3000);
await page.evaluate(r => new Promise(done => { indexedDB.databases().then(([{ name }]) => { const o = indexedDB.open(name); o.onsuccess = () => { const db = o.result, tx = db.transaction(['career'], 'readwrite'); tx.objectStore('career').put(r); tx.oncomplete = () => { db.close(); sessionStorage.clear(); done(); }; }; }); }), row);
await context.close(); ({ context, page } = await open()); await either(page); await page.waitForTimeout(1500);
assert.ok(await refused(page), 'прежний архив эту карьеру не открывает'); await shot(page, 'broken-old.png'); assert.equal(await sets(page), setsOf(row)); await context.close();

put(NEW); let opened = 0;
for (; opened < 4;) { opened++; ({ context, page } = await open()); await either(page); await page.waitForTimeout(1500); if (!await refused(page)) break; await page.waitForTimeout(15_000); await context.close(); }
assert.ok(!await refused(page), 'новый архив открывает карьеру');
assert.ok((await page.evaluate(() => caches.keys())).some(k => k.endsWith(rev(NEW))), 'открыла именно новая версия');
await page.getByTestId('wx-tab-home').first().waitFor(); assert.equal(await sets(page), setsOf(row), 'сетов столько же'); await shot(page, 'broken-new.png'); await context.close();
({ context, page } = await open()); await either(page); await page.waitForTimeout(1500); assert.ok(!await refused(page), 'открывается и в следующий раз'); assert.equal(await sets(page), setsOf(row));
const scene = page.getByTestId('cw-scene-close').first(); if (await scene.isVisible()) { await scene.tap(); await page.waitForTimeout(2000); }
await page.getByTestId('wx-tab-career').first().tap(); await page.waitForTimeout(1500); await shot(page, 'broken-new-career.png');
console.log(`Сломанная карьера (${setsOf(row)} сетов): прежний архив не открывает, новый открывает с открытия № ${opened} и в следующий раз тоже`);
await context.close(); server.close(); assert.deepEqual(errors, []);
