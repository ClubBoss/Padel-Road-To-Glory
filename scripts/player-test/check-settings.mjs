// Настройки: каждая включается, действует, остаётся после закрытия и выключается обратно; экраны с крупным текстом не ломаются.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { chromium, OUT, serve } from './qa/browser-helpers.mjs';
const { server, url } = await serve(process.env.DIST ?? 'dist-release'), browser = await chromium.launch(), errors = [];
async function run(buzz) {
  const context = await browser.newContext({ viewport: { width: 393, height: 852 }, screen: { width: 393, height: 852 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, locale: 'ru-RU', reducedMotion: 'no-preference' });
  await context.addInitScript(() => { window.__buzz = 0; Navigator.prototype.vibrate = p => { if (p !== 0) window.__buzz++; return true; };
    for (const c of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) for (const f of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) if (c && f in c.prototype) c.prototype[f] = () => {}; });
  let page, id; const open = async () => { page = await context.newPage(); page.setDefaultTimeout(20_000); page.on('pageerror', e => errors.push(String(e))); id = n => page.getByTestId(n).first(); await page.goto(url + '/'); };
  const state = () => page.evaluate(() => ({ width: innerWidth, calm: matchMedia('(prefers-reduced-motion: reduce)').matches }));
  const rows = async () => Object.fromEntries(await Promise.all(['big', 'calm', 'buzz', 'left', 'clear'].map(async k => [k, await id('cw-comfort-' + k).getAttribute('aria-checked') === 'true'])));
  // Сцена сюжета может открыться сама после первого сета: закрываем, как это сделает игрок.
  const sheet = async () => { await page.waitForTimeout(1500); if (await id('cw-scene-close').isVisible()) { await id('cw-scene-close').tap(); await page.waitForTimeout(1500); } await id('cw-settings-open').tap(); await id('cw-comfort').waitFor(); };
  const close = async () => { await id('cw-comfort').getByRole('button', { name: 'Close' }).tap(); await id('cw-comfort').waitFor({ state: 'detached' }); };
  const shot = async name => OUT && page.screenshot({ path: join(OUT, `settings-${name}.jpg`), type: 'jpeg', quality: 85 });
  await open(); await id('hero-intro-go').tap(); await id('cw-scene-close').tap(); await id('wx-tab-home').waitFor();
  await sheet(); assert.deepEqual(await rows(), { big: false, calm: false, buzz: true, left: false, clear: false }, 'начальные значения');
  assert.deepEqual(await state(), { width: 393, calm: false });
  for (const k of ['big', 'calm', 'left', 'clear', ...(buzz ? [] : ['buzz'])]) { await id('cw-comfort-' + k).tap(); await page.waitForTimeout(150); }
  const chosen = { big: true, calm: true, buzz, left: true, clear: true }; assert.deepEqual(await rows(), chosen, 'всё переключилось');
  if (buzz) await shot('sheet');
  await page.close(); await open(); await id('wx-tab-home').waitFor(); await page.waitForTimeout(500);
  assert.deepEqual(await state(), { width: 320, calm: true }, 'после закрытия действует: крупный текст и спокойное движение');
  await sheet(); assert.deepEqual(await rows(), chosen, 'после закрытия сохранилось'); await close();
  for (const tab of ['home', 'athlete', 'career', 'matchday']) { await id('wx-tab-' + tab).tap(); await page.waitForTimeout(400);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${tab}: крупный текст не вылезает вбок`); if (buzz) await shot('big-' + tab); }
  await page.getByRole('button', { name: /^play/i }).last().tap(); await id('match-speed').waitFor();
  await page.evaluate(() => { window.__buzz = 0; }); await page.waitForTimeout(25_000); if (buzz) await shot('court');
  const taps = await page.evaluate(() => window.__buzz);
  assert.ok(buzz ? taps > 0 : taps === 0, `вибрация ${buzz ? 'включена' : 'выключена'}, сигналов ${taps}`);
  await page.locator('button:has(svg.lucide-settings):visible').first().tap();
  assert.equal(await id('court-aim-left-switch').getAttribute('aria-checked'), 'true', 'на корте прицел слева');
  await page.close(); await open(); await id('cw-settings-open').waitFor(); await sheet();
  for (const [k, on] of Object.entries(await rows())) if (on) { await id('cw-comfort-' + k).tap(); await page.waitForTimeout(150); }
  assert.deepEqual(await state(), { width: 393, calm: false }, 'выключается обратно');
  await context.close(); return taps;
}
const [on, off] = await Promise.all([run(true), run(false)]); await browser.close(); server.close();
assert.deepEqual(errors, []); console.log(`Настройки: пройдены. Вибрация за 25 секунд матча: включена ${on}, выключена ${off}`);
