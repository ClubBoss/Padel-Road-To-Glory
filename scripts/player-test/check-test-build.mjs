// Условия теста: телефон с русским языком открывает короткий адрес, играет сет, закрывает игру и открывает её снова, в том числе без сети.
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, OUT, serve } from './qa/browser-helpers.mjs';
const { server, url } = await serve('dist-release');
const dir = mkdtempSync(join(tmpdir(), 'padel-')), outside = new Set(), errors = [];
const open = async () => {
  const context = await chromium.launchPersistentContext(dir, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'ru-RU' });
  context.on('request', r => { if (!r.url().startsWith(url) && /^https?:/.test(r.url())) outside.add(new URL(r.url()).host); });
  const page = await context.newPage(); page.setDefaultTimeout(30_000); page.on('pageerror', e => errors.push(String(e)));
  await page.goto(url + '/');
  return { context, page, id: name => page.getByTestId(name).first() };
};
const text = page => page.evaluate(() => document.body.innerText);
const record = async id => {
  await id('wx-tab-career').tap();
  await id('cw-career-deck-archive').tap();
  const life = id('lc-career-details'); await life.locator('summary').first().tap();
  return (await life.innerText()).replace(/\s+/g, ' ');
};
let { context, page, id } = await open();
await id('hero-intro').waitFor(); assert.match(page.url(), /\?lang=en$/);
assert.ok(!/[А-Яа-яЁё]/.test(await text(page)), 'английский с первого экрана');
await id('hero-intro-go').tap(); await id('cw-scene').waitFor(); await id('cw-scene-close').tap(); await id('wx-tab-matchday').tap();
await page.getByRole('button', { name: /^play/i }).last().tap();
await id('match-speed').tap();
await id('live-set-open-result').waitFor({ timeout: 100_000 });
assert.equal(await page.locator('.live-practice-result[data-final] .live-frozen-cast').count(), 0);
await page.evaluate(() => {
  const states = [];
  const check = () => {
    const state = document.querySelector('.living-result[data-testid="unified-result"]') ? 'result'
      : document.querySelector('.live-practice') ? 'court'
      : document.querySelector('[data-testid="wx-tab-home"]') ? 'interim-career' : 'other';
    if (states.at(-1) !== state) states.push(state);
  };
  const observer = new MutationObserver(check);
  observer.observe(document.body, { childList: true, subtree: true, attributes: true });
  check();
  window.resultHandoff = () => { observer.disconnect(); return states; };
});
await id('live-set-open-result').tap();
await id('wx-reward-home').waitFor();
assert.deepEqual(await page.evaluate(() => window.resultHandoff()), ['court', 'result'],
  'finished court connects directly to the prewarmed, settled result');
await page.waitForTimeout(3000);
await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForTimeout(27_000);
await context.close();
({ context, page, id } = await open());
await id('wx-tab-career').waitFor();
// После первой победы новая глава доступна, но продолжение не блокирует сценой.
await page.waitForTimeout(3000); assert.equal(await id('hero-intro').count(), 0, 'героя не спрашивают заново');
assert.equal(await id('cw-scene').count(), 0, 'после пролога новая сцена не открывается сама');
if (OUT) await page.screenshot({ path: join(OUT, 'reopened.jpg'), type: 'jpeg', quality: 85 });
await id('wx-tab-home').tap();
const chapter = await id('cw-quests').getAttribute('data-chapter');
if (chapter === '1') {
  await id('cw-story-row').tap(); await id('cw-story-open').tap();
  await page.locator('[data-testid="cw-scene"][data-chapter="1"]').waitFor();
  await id('cw-scene-close').tap(); await page.waitForTimeout(350);
  const openedSheet = page.locator('[data-testid="cw-story-sheet"][open] .cw-sheet-close');
  if (await openedSheet.isVisible()) await openedSheet.tap();
}
const before = await record(id); assert.match(before, /YOUR ATHLETE · (1–0|0–1)/i, 'сыгранный сет записан');
assert.equal(chapter === '1', /YOUR ATHLETE · 1–0/i.test(before), 'вторая глава доступна после победы');
console.log('После перезапуска:', before.slice(0, 260));
if (OUT) await page.screenshot({ path: join(OUT, 'records.jpg'), type: 'jpeg', quality: 85 });
await context.setOffline(true); server.close(); server.closeAllConnections();
await page.reload(); await id('wx-tab-career').waitFor(); await page.waitForTimeout(1500);
assert.equal(await id('cw-scene').count(), 0, 'сцена не открывается сама даже без сети');
assert.equal(await record(id), before, 'без сети та же карьера');
await context.close();
assert.deepEqual([...outside], [], 'никаких запросов на чужие адреса'); assert.deepEqual(errors, []);
console.log('Проверка условий теста: пройдена');
