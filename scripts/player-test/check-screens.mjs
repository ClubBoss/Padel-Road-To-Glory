// Продолжение карьеры: все вкладки, матч за титул до результата, возвращение через 10 часов и через 4 дня.
// Карьеры (3, 8 и 30 сетов, все перед титульным матчем) пишет scripts/qa/phone-careers.ts в папку CAREERS.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, OUT, serve } from './qa/browser-helpers.mjs';
const { server, url } = await serve('dist-release'), browser = await chromium.launch(), problems = [], log = [];
const adopt = row => new Promise(async done => {
  const [{ name }] = await indexedDB.databases(), open = indexedDB.open(name);
  open.onsuccess = () => { const db = open.result, tx = db.transaction(['career', 'claims'], 'readwrite'); tx.objectStore('career').put(row);
    tx.oncomplete = () => { db.close(); localStorage.clear(); sessionStorage.clear(); done(true); }; };
});
async function run(sets, width, height, tabsOnly) {
  const at = `${sets} сетов, ${width}px`, mark = what => log.push(`${at}: ${what}`);
  const context = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, locale: 'ru-RU' });
  // Без видеокарты корт рисуется минутами. Матч и счёт считаются как всегда, не рисуется только картинка WebGL.
  await context.addInitScript(() => { for (const c of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) if (c) for (const f of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) if (f in c.prototype) c.prototype[f] = () => {}; });
  context.on('response', r => { if (r.status() >= 400) problems.push(`${at}: ${r.status()} ${r.url()}`); });
  let page, id;
  const open = async () => { page = await context.newPage(); id = name => page.getByTestId(name).first(); page.setDefaultTimeout(20_000);
    page.on('pageerror', e => problems.push(`${at}: ${e}`)); await page.goto(url + '/'); };
  const look = async name => {
    const seen = await page.evaluate(() => ({ ru: /[А-Яа-яЁё]+/.exec(document.body.innerText)?.[0], wide: document.documentElement.scrollWidth - innerWidth, words: document.body.innerText.length }));
    if (seen.ru) problems.push(`${at}, ${name}: русский текст «${seen.ru}»`);
    if (seen.wide > 0) problems.push(`${at}, ${name}: ${seen.wide}px вбок`);
    if (seen.words < 40) problems.push(`${at}, ${name}: пустой экран`);
    if (OUT) await page.screenshot({ path: join(OUT, `${sets}-${width}-${name}.jpg`), type: 'jpeg', quality: 80 });
  };
  await open(); await id('hero-intro').waitFor();
  await page.evaluate(adopt, JSON.parse(readFileSync(join(process.env.CAREERS, `${sets}.json`), 'utf8')));
  await page.reload(); await id('wx-tab-home').waitFor(); await page.waitForTimeout(700);
  // Вкладки: четыре главные, части «Атлета» и все карточки внутри.
  let opened = 0;
  const sheet = async name => { const box = page.locator('dialog.cw-sheet[open]').first(); await box.waitFor(); await page.waitForTimeout(350); opened++; await look(name);
    for (const tab of await box.locator('[role=tab]:visible').evaluateAll(all => all.map(e => e.dataset.testid).filter(Boolean))) { await id(tab).tap(); await page.waitForTimeout(200); opened++; await look(`${name}-${tab}`); }
    await box.locator('.cw-sheet-close').tap(); await box.waitFor({ state: 'hidden' }); };
  const decks = async name => {
    for (const one of await page.locator('.cw-launch-row button:visible').evaluateAll(all => all.map(e => e.dataset.testid))) { await id(one).tap(); await sheet(`${name}-${one}`); }
    if (name === 'matchday') for (const label of ['You and them', 'Match preparation']) { await page.getByRole('button', { name: label }).first().tap(); await sheet(`${name}-${label.replaceAll(' ', '-')}`); }
  };
  for (const name of ['home', 'career', 'matchday']) { await id('wx-tab-' + name).tap(); await page.locator(`[data-testid="wx-tab-${name}"][aria-current="page"]`).waitFor(); await page.waitForTimeout(350); await look(name); await decks(name); }
  await id('wx-tab-athlete').tap(); await page.waitForTimeout(350);
  const parts = await page.locator('[data-testid^="wx-subtab-"]').evaluateAll(all => all.map(e => e.dataset.testid));
  assert.ok(parts.length >= 3, `${at}: части «Атлета» не найдены`);
  for (const part of parts) { await id(part).tap(); await page.waitForTimeout(350); opened++; await look(part); }
  if (opened < 10) problems.push(`${at}: разделов открыто только ${opened}, проверьте, не поменялись ли экраны`);
  mark(`разделов внутри экранов открыто ${opened}`);
  if (tabsOnly) return context.close(); // Полный сет идёт до 7 минут: JOBS=30:375x667 MATCH_MS=420000
  // Матч за титул.
  await id('wx-tab-matchday').tap(); await page.waitForTimeout(350);
  const play = page.getByRole('button', { name: /play for the title/i }).first(); await play.waitFor(); await play.tap();
  await id('match-speed').tap();
  const done = page.getByTestId('live-set-open-result').or(page.getByRole('button', { name: 'View reward' })).first();
  await done.waitFor({ timeout: Number(process.env.MATCH_MS ?? 110_000) }); await look('title-over'); const over = (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, ' '); await done.tap(); await page.waitForTimeout(2500); await look('title-result');
  const result = (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ');
  mark(`матч за титул (${/title won|champion|new title/i.test(over + result) ? 'победа' : 'без титула'}): ` + over.slice(0, 200));
  await page.close();
  // Возвращение: часы телефона ушли вперёд, игра открыта заново.
  let shift = 0;
  for (const [name, hours] of [['10h', 10], ['4d', 96]]) {
    shift += hours * 3_600_000; await context.clock.setSystemTime(Date.now() + shift);
    await open(); await id('return-summary').waitFor(); await page.waitForTimeout(500); await look('return-' + name);
    mark(`возвращение ${name}: ` + (await id('return-summary').innerText()).replace(/\s+/g, ' ').slice(0, 170));
    if (await id('return-summary').getAttribute('data-return-compact') !== null) {
      // В ранней карьере одна основная кнопка на Доме, а не две.
      assert.equal(await id('return-summary-play').count(), 0);
      assert.equal(await id('return-summary-collect').count(), 0);
      await id('wx-home-play').waitFor();
      // Matchday verifies the route without starting another saved set.
      await id('wx-tab-matchday').tap();
    } else await id('return-summary-play').tap();
    await page.getByRole('button', { name: /^(play|quick)/i }).last().waitFor(); await page.close();
  }
  await context.close();
}
const jobs = (process.env.JOBS ?? '3:390x844,8:320x568,30:375x667:tabs').split(',').map(j => { const [n, w, h, tabs] = j.split(/[:x]/); return [+n, +w, +h, tabs === 'tabs']; });
await Promise.all(jobs.map(job => run(...job).catch(e => problems.push(`${job[0]} сетов: ${String(e).slice(0, 400)}`))));
await browser.close(); server.close();
console.log(log.join('\n')); if (problems.length) { console.log('НЕ ПРОЙДЕНО\n' + [...new Set(problems)].join('\n')); process.exit(1); }
console.log('Проверка вкладок, титула и возвращения: пройдена');
