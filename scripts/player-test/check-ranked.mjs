// Карьеры прежнего архива с кубками и Мировой лигой после обновления в том же браузере: открываются, сеты, деньги, кубки и лига те же, кнопка ведёт дальше.
// OLD и NEW: распакованные папки, ROWS: папка строк сохранения (old-ranked-2932cbed), ONE: одно имя строки, SHOTS: папка снимков.
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, symlinkSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium, serve } from './qa/browser-helpers.mjs';
const { OLD, NEW, ROWS, ONE, SHOTS } = process.env, rev = dir => /"rev":"(\w+)"/.exec(readFileSync(join(dir, 'sw.js'), 'utf8'))[1];
const parts = r => { const s = JSON.parse(JSON.parse(r.payload).payload), d = JSON.parse(JSON.parse(s.delta).payload); return { sets: d.matchSeq, wins: d.wins, cash: d.athlete.economy.cashCents, clubs: d.cleared, items: d.archive?.owned?.length, league: s.rankedWorldV1 ?? null, cups: s.rankedCupV1 ?? null }; };
async function one(name) {
  const row = JSON.parse(readFileSync(join(ROWS, name), 'utf8')), want = parts(row), errors = [], tag = name.replace('.json', '');
  const link = join(mkdtempSync(join(tmpdir(), 'site-')), 'site'), put = dir => { try { unlinkSync(link); } catch {} symlinkSync(resolve(dir), link); };
  put(OLD); const { server, url } = await serve(link), dir = mkdtempSync(join(tmpdir(), 'phone-'));
  const open = async () => { const context = await chromium.launchPersistentContext(dir, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'en-US' });
    const page = await context.newPage(); page.setDefaultTimeout(30_000); page.on('pageerror', e => errors.push(String(e))); await page.goto(url + '/'); return { context, page }; };
  const shot = (page, n) => SHOTS && page.screenshot({ path: join(SHOTS, `ranked-${tag}-${n}.jpg`), type: 'jpeg', quality: 85 });
  const ready = async page => { await page.locator('[data-testid="wx-tab-home"], #career-recovery-title').first().waitFor(); await page.waitForTimeout(1500); assert.ok(!await page.locator('#career-recovery-title').isVisible(), `${name}: карьера открывается`); };
  const stored = page => page.evaluate(async () => { const [{ name }] = await indexedDB.databases(); return new Promise(done => { const o = indexedDB.open(name); o.onsuccess = () => { const db = o.result, all = db.transaction('career').objectStore('career').getAll(); all.onsuccess = () => { db.close(); done(all.result); }; }; }); });
  const now = async page => parts((await stored(page)).find(r => r.careerId === row.careerId));
  let { context, page } = await open(); await page.getByTestId('hero-intro-go').waitFor(); await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForTimeout(3000);
  await page.evaluate(r => new Promise(done => { indexedDB.databases().then(([{ name }]) => { const o = indexedDB.open(name); o.onsuccess = () => { const db = o.result, tx = db.transaction(['career'], 'readwrite'); tx.objectStore('career').put(r); tx.oncomplete = () => { db.close(); sessionStorage.clear(); done(); }; }; }); }), row);
  await context.close(); ({ context, page } = await open()); await ready(page); assert.deepEqual(await now(page), want, `${name}: в прежнем архиве`); await context.close();
  put(NEW); let opened = 0;
  for (; opened < 4;) { opened++; ({ context, page } = await open()); await ready(page); if ((await page.evaluate(() => caches.keys())).some(k => k.endsWith(rev(NEW))) && opened > 1) break; await page.waitForTimeout(12_000); await context.close(); }
  assert.ok((await page.evaluate(() => caches.keys())).some(k => k.endsWith(rev(NEW))), 'открыла новая версия');
  assert.deepEqual(await now(page), want, `${name}: после обновления всё то же`);
  for (const n of ['cw-scene-close', 'cw-return-close']) { const b = page.getByTestId(n).first(); if (await b.isVisible()) { await b.tap(); await page.waitForTimeout(1500); } }
  await shot(page, 'home'); await page.getByTestId('wx-tab-career').first().tap(); await page.waitForTimeout(1200); await shot(page, 'career');
  const season = page.getByTestId('cw-career-deck-season').first(); if (await season.count()) { await season.tap(); await page.waitForTimeout(1200); await shot(page, 'season'); }
  const text = (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ');
  // Начатое событие доигрывается: сет открывается на корте. Иначе новое событие начинается из сезона.
  const active = want.league?.active ?? want.cups?.active;
  if (!active) { await page.getByTestId('cw-tour-go').first().tap(); await page.waitForTimeout(2500); } else { await page.keyboard.press('Escape'); await page.waitForTimeout(500); }
  if (active) { const go = page.getByTestId('cw-event-go').first(), matchday = page.getByTestId('wx-tab-matchday').first(); if (await go.isVisible()) await go.tap(); else await matchday.tap(); await page.waitForTimeout(1500); }
  const play = page.locator('[data-testid="ranked-league-play"], [data-testid="ranked-cup-play"]').first(); if (!await play.isVisible()) await page.getByTestId('wx-tab-matchday').first().tap();
  await play.waitFor(); await shot(page, 'event'); assert.ok(await play.isEnabled()); await play.tap(); await page.waitForTimeout(3000);
  assert.ok(await page.locator('canvas, [data-testid="live-practice-court"]').count(), `${name}: сет открылся на корте`); await shot(page, 'set');
  await context.close(); server.close(); assert.deepEqual(errors, []);
  return `${tag}: ${want.sets} сетов, лига ${want.league?.completed.length ?? 0} событий, кубков ${want.cups?.completed.length ?? 0}, всё на месте с открытия № ${opened}; ${active ? 'начатое событие продолжается' : 'новое событие начинается'}. Сезон: ${/(Season|SEASON).{0,260}/.exec(text)?.[0] ?? ''}`;
}
const names = ONE ? [`${ONE}.json`] : readdirSync(ROWS).filter(n => n.endsWith('.json'));
for (let i = 0; i < names.length; i += 2) for (const line of await Promise.all(names.slice(i, i + 2).map(one))) console.log(line);
console.log('Карьеры с кубками и лигой после обновления: пройдена');
