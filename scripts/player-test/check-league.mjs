// Мировая лига: во время события деньги собираются, кнопка игры не запирается, событие не теряется после перезапуска, сет лиги открывается.
// С PR 176 лига стоит последней, поэтому карьера взята такая, где она уже открыта: LEAGUE_ROW, old-ranked-2932cbed/league-done.json.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, OUT, serve } from './qa/browser-helpers.mjs';
const { server, url } = await serve(process.env.DIST ?? 'dist-release'), browser = await chromium.launch(), errors = [];
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), page = await context.newPage(), id = n => page.getByTestId(n).first(); page.setDefaultTimeout(15_000); page.on('pageerror', e => errors.push(String(e)));
const shot = name => OUT && page.screenshot({ path: join(OUT, `league-${name}.jpg`), type: 'jpeg', quality: 85 });
const put = r => new Promise(done => { indexedDB.databases().then(([{ name }]) => { const open = indexedDB.open(name); open.onsuccess = () => { const db = open.result, tx = db.transaction(['career'], 'readwrite'); tx.objectStore('career').put(r); tx.oncomplete = () => { db.close(); sessionStorage.clear(); done(); }; }; }); });
const saved = () => page.evaluate(async () => { const [{ name }] = await indexedDB.databases(); return new Promise(done => { const open = indexedDB.open(name); open.onsuccess = () => { const db = open.result, all = db.transaction('career').objectStore('career').getAll(); all.onsuccess = () => { db.close(); const s = JSON.parse(JSON.parse(all.result[0].payload).payload), d = JSON.parse(JSON.parse(s.delta).payload); done({ cash: d.athlete.economy.cashCents, event: Boolean(JSON.stringify(s).includes('rankedWorldV1')), keys: Object.keys(s) }); }; }; }); });
const calm = async () => { await page.waitForTimeout(1500); for (const n of ['cw-scene-close', 'cw-return-close']) if (await id(n).isVisible()) await id(n).tap(); };
await page.goto(url + '/'); await page.waitForTimeout(1500); await page.evaluate(put, JSON.parse(readFileSync(process.env.LEAGUE_ROW, 'utf8'))); await page.reload(); await id('wx-tab-career').waitFor(); await calm(); await shot('0');
await id('wx-tab-career').tap(); await id('cw-career-deck-season').tap(); await id('cw-event-league').tap(); await id('cw-tour-go').tap(); await page.waitForTimeout(2500); await shot('1-started');
assert.ok((await saved()).event, 'событие лиги началось');
const collect = async when => { await id('wx-tab-home').tap(); await page.waitForTimeout(700); const before = (await saved()).cash; const button = page.locator('[data-testid="cw-bank"], [data-testid="inc2-collect"], button[aria-label^="Collect"], button:has-text("Collect")').filter({ visible: true }).first();
  assert.ok(await button.count(), `${when}: на Доме есть что собрать`); await button.tap(); await page.waitForTimeout(1500); const after = (await saved()).cash; assert.ok(after > before, `${when}: деньги пришли, ${before} и ${after}`); return `${when} $${before / 100} → $${after / 100}`; };
const told = [await collect('между сетами')]; await shot('2-collected');
const free = async when => { await id('wx-tab-matchday').tap(); await page.waitForTimeout(700); assert.ok(await id('ranked-league-play').isEnabled(), `${when}: «Play set» не заперта`); };
await free('после сбора'); await page.reload(); await id('wx-tab-matchday').waitFor(); await calm(); await free('после перезапуска');
// Отказ в действии посреди события не должен запирать игру: пробуем тренировку.
await id('wx-tab-athlete').tap(); await id('wx-subtab-training').tap(); const train = page.getByRole('button', { name: /^train/i }).filter({ visible: true }).first(); if (await train.count() && await train.isEnabled()) { await train.tap(); await page.waitForTimeout(600); await shot('3-refused'); await page.waitForTimeout(4500); told.push('отказ в тренировке игру не запер'); } else told.push('тренировка на время события закрыта');
await free('после отказа'); await id('ranked-league-play').tap(); await page.waitForTimeout(3000); await shot('4-set');
assert.ok(await page.locator('canvas, [data-testid="live-practice-court"]').count(), 'сет лиги открылся на корте');
await browser.close(); server.close(); assert.deepEqual(errors, []); console.log(`Мировая лига: ${told.join('; ')}; сет открывается`);
