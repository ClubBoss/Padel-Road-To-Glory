// Обновление: карьера, начатая в прежнем архиве, продолжается в новом на том же адресе. OLD и NEW: распакованные папки.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, symlinkSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium, serve } from './qa/browser-helpers.mjs';
const link = join(mkdtempSync(join(tmpdir(), 'site-')), 'site'), put = dir => { try { unlinkSync(link); } catch {} symlinkSync(resolve(dir), link); };
const rev = dir => /"rev":"(\w+)"/.exec(readFileSync(join(dir, 'sw.js'), 'utf8'))[1], { OLD, NEW } = process.env;
put(OLD); const { server, url } = await serve(link), dir = mkdtempSync(join(tmpdir(), 'phone-')), errors = [];
const open = async () => { const context = await chromium.launchPersistentContext(dir, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'ru-RU' });
  const page = await context.newPage(); page.setDefaultTimeout(30_000); page.on('pageerror', e => errors.push(String(e))); await page.goto(url + '/'); return { context, page, id: n => page.getByTestId(n).first() }; };
const caches_ = page => page.evaluate(() => caches.keys());
// Сцена сюжета может открыться сама: закрываем, как это сделает игрок.
let scenes = 0; const calm = async (page, id) => { await page.waitForTimeout(1500); if (await id('cw-scene-close').isVisible()) { scenes++; await id('cw-scene-close').tap(); await page.waitForTimeout(3000); } };
const facts = async (page, id) => { await calm(page, id); await id('wx-tab-career').tap(); await page.locator('[data-testid="cw-career-deck-archive"], [data-testid="cw-career-archive"] > summary').first().waitFor(); if (await id('cw-career-deck-archive').count()) await id('cw-career-deck-archive').tap(); else await id('cw-career-archive').locator('summary').first().tap(); const life = id('lc-career-details'); await life.locator('summary').first().tap();
  const record = /YOUR ATHLETE · \d+–\d+/i.exec(await life.innerText())?.[0]; return { record, name: await page.evaluate(() => localStorage.getItem('padel_rtg_career_world_comfort_v1')), cash: /\$[\d.,]+/.exec(await page.evaluate(() => document.body.innerText))[0] }; };
let { context, page, id } = await open();
await id('hero-intro-go').tap(); await id('cw-scene-close').tap(); await id('cw-settings-open').tap(); await id('cw-comfort-left').tap(); await id('cw-comfort-calm').tap(); await page.keyboard.press('Escape');
await id('wx-tab-matchday').tap(); await page.getByRole('button', { name: /^play/i }).last().tap(); await id('match-speed').tap();
await id('live-set-open-result').waitFor({ timeout: 100_000 }); await id('live-set-open-result').tap(); await page.waitForTimeout(3000);
await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForTimeout(3000); await context.close(); ({ context, page, id } = await open()); await id('wx-tab-career').waitFor(); await calm(page, id); const cases = await id('cw-case-open').count(); const was = await facts(page, id);
await page.waitForFunction(async () => (await caches.keys()).length > 0 && (await navigator.serviceWorker.getRegistration())?.active); await context.close();
put(NEW); let opened = 0, now;
for (; opened < 4;) { opened++; ({ context, page, id } = await open()); await id('wx-tab-career').waitFor(); now = await facts(page, id); assert.deepEqual(now, was, `открытие ${opened}: прогресс и настройки те же`);
  const names = await caches_(page); if (names.length === 1 && names[0].endsWith(rev(NEW))) break; await page.waitForTimeout(12_000); await context.close(); }
assert.ok(scenes <= 1, 'сцена сюжета открывается один раз'); await page.reload(); await id('wx-tab-home').waitFor(); await calm(page, id); assert.equal(await id('cw-case-open').count(), cases, 'неоткрытых кейсов столько же, сколько было');
const build = async () => { await id('cw-settings-open').tap(); return /Build \w+/.exec(await id('cw-comfort').innerText())[0]; };
assert.ok((await caches_(page))[0].endsWith(rev(NEW)), 'новая версия заняла место прежней');
console.log(`Обновление: пройдено. ${was.record}, ${was.cash}, настройки ${was.name} на месте. Новая версия (${await build()}) работает с открытия № ${opened}. Неоткрытых кейсов ${cases}. Сцена сюжета сама открылась ${scenes} раз`);
await context.close(); server.close(); assert.deepEqual(errors, []);
