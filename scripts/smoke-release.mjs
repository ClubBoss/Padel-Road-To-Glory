/** The release build as a player gets it: a public host name, the short address, a whole first match, its result and a reload.
 * npm run build:release && OUT=<folder> [PADEL_BROWSER_ROOT=<folder with playwright>] [LANG_CODE=en] [SIZE=390x844] node scripts/smoke-release.mjs */
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { chromium, OUT, serve } from './qa/browser-helpers.mjs';

const lang = process.env.LANG_CODE ?? 'en', [width, height] = (process.env.SIZE ?? '390x844').split('x').map(Number);
const { server, url } = await serve(process.env.DIST ?? 'dist-release');
const origin = url.replace('127.0.0.1', 'game.padel.example');
const browser = await chromium.launch({ args: ['--host-resolver-rules=MAP game.padel.example 127.0.0.1', '--unsafely-treat-insecure-origin-as-secure=' + origin] });
const problems = [];
try {
  const context = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'ru-RU' });
  const page = await context.newPage(), id = name => page.getByTestId(name).first();
  page.setDefaultTimeout(20_000);
  page.on('pageerror', error => problems.push(String(error)));
  page.on('response', response => { if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`); });
  const shot = async name => { if (OUT) await page.screenshot({ path: resolve(OUT, `${lang}-${width}-${name}.jpg`), type: 'jpeg', quality: 88 }); };
  const check = async name => {
    const seen = await page.evaluate(() => ({ text: document.body.innerText, wide: document.documentElement.scrollWidth - innerWidth }));
    assert.ok(!/\bTEST\b|\bLive\b/.test(seen.text), `${name}: a test word is visible: ${/.{0,40}\b(?:TEST|Live)\b.{0,40}/.exec(seen.text)?.[0]}`);
    assert.ok(seen.wide <= 0, `${name}: ${seen.wide}px sideways`);
    await shot(name);
  };
  await page.goto(origin + (lang === 'en' ? '/' : `/?lang=${lang}`));
  await id('wx-tab-home').waitFor();
  assert.equal(page.url(), `${origin}/?lang=${lang}`);
  // A new career begins with the player: one choice of hair is made, and the button goes on.
  await id('hero-intro').waitFor();
  await id('hl-hair-blond').tap();
  await check('your-player');
  await id('hero-intro-go').tap();
  // Then the raffle, once. It can be left at any line, and the racket then hangs at home.
  await id('cw-scene').waitFor();
  await check('raffle');
  await id('cw-scene-close').tap();
  await id('cw-scene').waitFor({ state: 'detached' });
  await id('cw-room-keepsake').waitFor();
  for (const tab of ['home', 'athlete', 'career', 'matchday']) { await id('wx-tab-' + tab).tap(); await page.waitForTimeout(500); await check(tab); }
  await page.getByRole('button', { name: /^(играть|play)/i }).last().tap();
  await id('match-speed').tap(); // key points only: the shortest honest way through a set
  await id('live-set-open-result').waitFor({ timeout: 100_000 });
  await page.waitForTimeout(400);
  await check('set-over');
  await id('live-set-open-result').tap();
  await page.waitForTimeout(2500);
  await check('result');
  // A won first match brings an item that can be worn right beside the score.
  if (await id('cw-prize-wear').count()) { await id('cw-prize-wear').tap(); await id('cw-prize-worn').waitFor(); }
  const saved = () => page.evaluate(async () => { const [db] = await indexedDB.databases(); const open = await new Promise(ok => { const r = indexedDB.open(db.name); r.onsuccess = () => ok(r.result); });
    const claims = await new Promise(ok => { const r = open.transaction('claims').objectStore('claims').count(); r.onsuccess = () => ok(r.result); }); open.close(); return claims; });
  assert.equal(await saved(), 1, 'one set, one settlement');
  await page.reload();
  await id('wx-tab-home').waitFor();
  await page.waitForTimeout(800);
  assert.equal(await saved(), 1, 'a reload settles nothing again');
  assert.equal(await page.locator('[data-testid="cw-scene"][data-chapter="0"]').count(), 0, 'the raffle is not told twice');
  await check('after-reload');
  assert.deepEqual(problems, []);
  console.log(`release smoke ${lang} ${width}x${height}: passed`);
} finally { await browser.close(); server.close(); }
