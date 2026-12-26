// Крупный кейс на настоящем экране итога: первая победа, «Open case», рисунки закрытого, приоткрытого и открытого кейса, вещь, «Wear it» или «Done».
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { chromium, OUT, serve } from './qa/browser-helpers.mjs';
const { server, url } = await serve(process.env.DIST ?? 'dist-release'), browser = await chromium.launch(), errors = [], drawn = new Set();
const [width, height] = (process.env.SIZE ?? '390x844').split('x').map(Number), told = [];
for (let sets = 1; ; sets++) { assert.ok(sets <= 6, 'за шесть попыток ни одной победы в первом сете');
  const context = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await context.addInitScript(() => { for (const c of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) for (const f of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) if (c && f in c.prototype) c.prototype[f] = () => {}; });
  const page = await context.newPage(), id = n => page.getByTestId(n).first(); page.setDefaultTimeout(30_000); page.on('pageerror', e => errors.push(String(e)));
  page.on('response', r => { const m = /career-art\/cases\/([\w-]+)\.webp/.exec(r.url()); if (m && r.ok()) drawn.add(m[1]); });
  const shot = name => OUT && page.screenshot({ path: join(OUT, `case-${width}-${name}.jpg`), type: 'jpeg', quality: 85 });
  await page.goto(url + '/'); await id('hero-intro-go').tap(); await id('cw-scene-close').tap(); await id('wx-tab-matchday').tap();
  await page.getByRole('button', { name: /^play/i }).last().tap(); await id('match-speed').tap(); await id('live-set-open-result').waitFor({ timeout: 100_000 }); await id('live-set-open-result').tap(); await page.waitForTimeout(2500);
  if (!await id('cw-case-open').count()) { await context.close(); continue; }
  assert.equal(await page.locator('[aria-labelledby="x2-result-title"]').count(), 1, 'кейс стоит на экране итога'); await shot('1-result');
  const box = await id('cw-case-open').boundingBox(); assert.ok(box.x >= 0 && box.x + box.width <= width && box.y + box.height <= height, 'кейс целиком на первом экране');
  await id('cw-case-open').tap(); await id('cw-case').waitFor(); await page.waitForTimeout(700); await shot('2-shake'); await id('cw-case-item').waitFor(); await shot('3-open');
  const sequence = [];
  for (let reveals = 0; await id('cw-case-advance').count(); reveals++) {
    assert.ok(reveals < 12, 'the receipt must terminate in its summary');
    sequence.push(await id('cw-case').getAttribute('data-page'));
    await id('cw-case-advance').tap();
  }
  assert.equal(sequence[0], 'item'); assert.equal(await id('cw-case').getAttribute('data-page'), 'summary'); await shot('3-summary');
  const broken = await id('cw-case').evaluate(e => [...e.querySelectorAll('img')].filter(i => i.complete && !i.naturalWidth).map(i => i.src)); assert.deepEqual(broken, []);
  const foot = await id('cw-case-done').boundingBox(); assert.ok(foot.y + foot.height <= height, 'кнопка видна без прокрутки');
  told.push((await id('cw-case-item').innerText()).replace(/\s+/g, ' '));
  if (await id('cw-case-wear').count()) { await id('cw-case-wear').tap(); await page.waitForTimeout(1200); if (await id('cw-case-done').count()) await id('cw-case-done').tap(); } else await id('cw-case-done').tap();
  await id('cw-case').waitFor({ state: 'detached' }); assert.equal(await id('cw-case-open').count(), 0, 'кейс открыт один раз'); await shot('4-after');
  await page.locator('[data-testid="wx-reward-home"]').tap(); await id('wx-tab-home').waitFor(); await context.close(); break; }
await browser.close(); server.close(); assert.deepEqual(errors, []);
for (const part of ['closed', 'ajar', 'open']) assert.ok([...drawn].some(n => n.endsWith('-' + part)), `рисунок «${part}» показан: ${[...drawn]}`);
console.log(`Кейс на экране итога, ${width}px: открылся (${told}), рисунки ${[...drawn].join(', ')}`);
