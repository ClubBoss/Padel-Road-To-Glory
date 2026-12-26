// Кнопка «Living home trial» в настройках: туда и обратно со значка (адрес всегда «/»), без сети, копии и заметки двух карьер не смешиваются.
// NEW: распакованная сборка. SHOTS: куда положить снимки. SIZE=390x844.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, serve } from './qa/browser-helpers.mjs';
const { NEW = 'dist-release', SHOTS, SIZE = '390x844' } = process.env, [width, height] = SIZE.split('x').map(Number), errors = [];
const { server, url } = await serve(NEW);
const context = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), 'phone-')), { viewport: { width, height }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
let page; const id = n => page.getByTestId(n).first();
const wait = ms => page.waitForTimeout(ms), shot = async n => { if (SHOTS) await page.screenshot({ path: join(SHOTS, `switch-${width}-${n}.jpg`), type: 'jpeg', quality: 85 }); };
const ready = async () => { await page.locator('[data-testid="wx-tab-home"], [data-testid="hero-intro-go"]').first().waitFor(); await wait(1500);
  if (await id('hero-intro-go').isVisible()) { await id('hero-intro-go').tap(); await wait(1500); } if (await id('cw-scene-close').isVisible()) { await id('cw-scene-close').tap(); await wait(1000); } };
// Значок: прежнее окно закрыто, новое открывает «/».
const icon = async () => { const next = await context.newPage(); await page?.close(); page = next; page.setDefaultTimeout(30_000); page.on('pageerror', e => errors.push(String(e))); await page.goto(url + '/'); await ready(); };
const settings = async () => { await page.locator('[data-testid="cw-settings-open"]').tap(); await id('cw-comfort').waitFor(); await wait(300); };
const flip = async () => { await settings(); const loaded = page.waitForEvent('load'); await id('cw-career-switch').tap(); await loaded; await ready(); };
const where = async (trial, text) => { assert.equal(await id('cw-trial-tag').count(), trial ? 1 : 0, text); assert.equal(new URL(page.url()).searchParams.get('career'), trial ? 'living' : null, text); };
const rows = () => page.evaluate(async () => { const all = {}; for (const { name } of await indexedDB.databases()) await new Promise(done => { const o = indexedDB.open(name); o.onsuccess = () => { const db = o.result; if (!db.objectStoreNames.contains('career')) { db.close(); return done(); } const q = db.transaction('career').objectStore('career').getAll(); q.onsuccess = () => { db.close(); all[name.endsWith('_living_home_test_v1') ? 'trial' : 'main'] = q.result.map(r => JSON.parse(JSON.parse(JSON.parse(JSON.parse(r.payload).payload).delta).payload).matchSeq); done(); }; }; }); return all; });
const notes = () => page.evaluate(() => ['sealed_cases', 'home_cards'].map(n => localStorage.getItem(`padel_rtg_career_world_${n}_v1`)));
const copy = async () => { await settings(); await id('cw-file').scrollIntoViewIfNeeded(); const [file] = await Promise.all([page.waitForEvent('download'), id('cw-file-save').tap()]); await wait(500); return { name: file.suggestedFilename(), text: readFileSync(await file.path(), 'utf8') }; };
const refuse = async (it, says, n) => { await id('cw-file-input').setInputFiles({ name: it.name, mimeType: 'application/json', buffer: Buffer.from(it.text) }); await page.locator('.cw-file .is-bad').waitFor(); assert.match(await page.locator('.cw-file .is-bad').innerText(), says); await wait(300); await shot(n); };

await icon(); await where(false, 'значок открывает обычную карьеру');
await id('wx-tab-matchday').tap(); await page.getByRole('button', { name: /^play/i }).last().tap(); await id('match-speed').tap(); await id('live-set-open-result').waitFor({ timeout: 100_000 }); await id('live-set-open-result').tap(); await wait(2500);
await icon(); const main = await copy(); assert.match(main.name, /^padel-career-/); const kept = await notes(); assert.ok(kept[0], 'заметка о кейсах есть');
await icon(); await settings(); await shot('main'); await id('cw-comfort').locator('.cw-shop-close').tap();
await flip(); await where(true, 'кнопка открывает пробную'); await shot('trial-home'); assert.deepEqual(await rows(), { main: [1], trial: [0] });
for (const tab of ['matchday', 'home']) { await id(`wx-tab-${tab}`).tap(); await wait(800); assert.ok(await id('cw-trial-tag').isVisible(), 'метка видна: ' + tab); }
assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'нет прокрутки вбок');
await icon(); await where(true, 'значок открывает ту, что была открыта последней');
await settings(); await shot('trial'); await id('cw-comfort').locator('.cw-shop-close').tap();
const trial = await copy(); assert.match(trial.name, /^padel-living-home-/); await refuse(main, /copy of your main career/, 'refuse-trial');
await icon(); await flip(); await where(false, 'кнопка возвращает обычную'); assert.deepEqual(await notes(), kept, 'заметки обычной карьеры целы'); assert.deepEqual(await rows(), { main: [1], trial: [0] });
await settings(); await refuse(trial, /copy of the Living home trial/, 'refuse-main');
await icon(); await where(false, 'значок снова открывает обычную');
// Без сети: сервер выключен.
await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForFunction(async () => (await caches.keys()).length === 1); await wait(6000);
server.closeAllConnections(); await new Promise(done => server.close(done)); await context.setOffline(true);
await icon(); await where(false, 'без сети обычная'); await flip(); await where(true, 'без сети туда'); await icon(); await where(true, 'без сети значок'); await flip(); await where(false, 'без сети обратно');
assert.deepEqual(await rows(), { main: [1], trial: [0] }); await context.close(); assert.deepEqual(errors, []);
console.log(`Переключение карьер ${SIZE}: пройдено, туда и обратно со значка, с сетью и без, копии и заметки не смешиваются`);
