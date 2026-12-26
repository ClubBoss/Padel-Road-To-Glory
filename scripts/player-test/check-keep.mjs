// Неоткрытый кейс и режим управления переживают полное закрытие игры; открытый кейс второй раз не предлагается.
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, OUT, serve } from './qa/browser-helpers.mjs';
const { server, url } = await serve(process.env.DIST ?? 'dist-release'), dir = mkdtempSync(join(tmpdir(), 'padel-')), errors = [];
const open = async () => { const context = await chromium.launchPersistentContext(dir, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'ru-RU' });
  await context.addInitScript(() => { for (const c of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) for (const f of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) if (c && f in c.prototype) c.prototype[f] = () => {}; });
  const page = await context.newPage(); page.setDefaultTimeout(30_000); page.on('pageerror', e => errors.push(String(e))); await page.goto(url + '/'); return { context, page, id: n => page.getByTestId(n).first() }; };
const shot = (page, name) => OUT && page.screenshot({ path: join(OUT, `keep-${name}.jpg`), type: 'jpeg', quality: 85 });
let { context, page, id } = await open(), sets = 0;
const again = async () => { await context.close(); ({ context, page, id } = await open()); await id('wx-tab-home').waitFor();
  // Сцена сюжета открывается сама, на занятой машине с опозданием: ждём и закрываем, как игрок.
  await id('cw-scene-close').waitFor({ timeout: 4000 }).then(() => id('cw-scene-close').tap()).catch(() => {}); await page.waitForTimeout(1200); };
await id('hero-intro-go').tap(); await id('cw-scene-close').tap();
// Первая победа приносит кейс. Поражение: ещё один сет.
for (let won = false; !won;) { assert.ok(++sets <= 8, 'за восемь сетов ни одной победы');
  await id('wx-tab-matchday').tap(); await page.getByRole('button', { name: /^play/i }).last().tap(); await id('match-speed').tap();
  await id('live-set-open-result').waitFor({ timeout: 100_000 }); await id('live-set-open-result').tap(); await page.waitForTimeout(2500);
  won = await id('cw-case-open').count() > 0; if (won) await shot(page, 'result'); await page.waitForTimeout(1500);
  await again(); if (await id('cw-scene-close').count()) await id('cw-scene-close').tap(); }
await id('cw-case-open').waitFor(); await shot(page, 'waiting');
await again(); assert.equal(await id('cw-case-open').count(), 1, 'кейс ждёт и после второго закрытия');
await id('cw-case-open').tap(); await id('cw-case-skip').tap(); await id('cw-case-item').waitFor(); await shot(page, 'opened');
const item = (await id('cw-case-item').innerText()).replace(/\s+/g, ' '); await id('cw-case-done').tap();
await again(); assert.equal(await id('cw-case-open').count(), 0, 'открытый кейс не предлагается снова');
// Режим управления.
const control = async () => { await id('cw-settings-open').tap(); await id('cw-control').waitFor(); return page.locator('[data-testid^="cw-control-"][aria-checked="true"]').getAttribute('data-testid'); };
assert.equal(await control(), 'cw-control-assisted', 'сначала Assisted');
for (const mode of ['manual', 'auto']) { await id('cw-control-' + mode).tap(); await page.waitForTimeout(200); await again(); assert.equal(await control(), 'cw-control-' + mode, `${mode} запомнился`); }
await shot(page, 'control'); await context.close(); server.close(); assert.deepEqual(errors, []);
console.log(`Кейс: ждал после двух закрытий, открылся (${item}), второй раз не предлагается; сетов до победы ${sets}. Режим управления: Manual и Auto запомнились`);
