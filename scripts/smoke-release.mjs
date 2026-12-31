/** The release build as a player gets it: a public host name, the short address, the security headers of `_headers`,
 * a whole first match, its result and a reload. Then the host goes away: the kept copy opens, plays a set and saves a file.
 * npm run build:release && OUT=<folder> [PADEL_BROWSER_ROOT=<folder with playwright>] [LANG_CODE=en] [SIZE=390x844] node scripts/smoke-release.mjs */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium, OUT, serve } from './qa/browser-helpers.mjs';

const lang = process.env.LANG_CODE ?? 'en', [width, height] = (process.env.SIZE ?? '390x844').split('x').map(Number);
const dist = resolve(process.env.DIST ?? 'dist-release');
const { server, url } = await serve(dist);
// What the phone is to keep, as written into the worker (scripts/release-offline.mjs).
const list = JSON.parse(/const LIST = (\{.*?\});/.exec(readFileSync(resolve(dist, 'sw.js'), 'utf8'))[1]);
const workers = readdirSync(resolve(dist, 'assets')).filter(file => /\.worker-[\w-]+\.js$/.test(file));
const origin = url.replace('127.0.0.1', 'game.padel.example');
// The full headless browser: the light one ignores the secure-origin flag, and then there is no offline copy to check.
const browser = await chromium.launch({ channel: 'chromium', args: ['--host-resolver-rules=MAP game.padel.example 127.0.0.1', '--unsafely-treat-insecure-origin-as-secure=' + origin] });
const problems = [];
try {
  const context = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'ru-RU' });
  const page = await context.newPage(), id = name => page.getByTestId(name).first();
  page.setDefaultTimeout(20_000);
  page.on('pageerror', error => problems.push(String(error)));
  // Anything the security headers block is a failure, on screen or not.
  await context.addInitScript(() => addEventListener('securitypolicyviolation', event => console.error(`blocked by CSP: ${event.violatedDirective} ${event.blockedURI}`)));
  page.on('console', message => { if (/blocked by CSP|Content Security Policy/i.test(message.text())) problems.push(message.text()); });
  page.on('response', response => { if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`); });
  const shot = async name => { if (OUT) await page.screenshot({ path: resolve(OUT, `${lang}-${width}-${name}.jpg`), type: 'jpeg', quality: 88 }); };
  const check = async name => {
    const seen = await page.evaluate(() => ({ text: document.body.innerText, wide: document.documentElement.scrollWidth - innerWidth }));
    assert.ok(!/\bTEST\b|\bLive\b/.test(seen.text), `${name}: a test word is visible: ${/.{0,40}\b(?:TEST|Live)\b.{0,40}/.exec(seen.text)?.[0]}`);
    assert.ok(seen.wide <= 0, `${name}: ${seen.wide}px sideways`);
    await shot(name);
  };
  const first = await page.goto(origin + (lang === 'en' ? '/' : `/?lang=${lang}`));
  assert.match(first.headers()['content-security-policy'] ?? '', /script-src 'self' 'sha256-/, 'the page came without its security headers');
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
  // A reload keeps the last result on screen; Home puts it away.
  const goHome = async () => {
    await id('wx-tab-home').waitFor();
    await page.waitForTimeout(500);
    const home = page.getByRole('dialog').getByRole('button', { name: /^(home|домой|дом)$/i }).first();
    if (await home.count()) await home.tap();
  };
  const saved = () => page.evaluate(async () => { const [db] = await indexedDB.databases(); const open = await new Promise(ok => { const r = indexedDB.open(db.name); r.onsuccess = () => ok(r.result); });
    const claims = await new Promise(ok => { const r = open.transaction('claims').objectStore('claims').count(); r.onsuccess = () => ok(r.result); }); open.close(); return claims; });
  assert.equal(await saved(), 1, 'one set, one settlement');
  await page.reload();
  await id('wx-tab-home').waitFor();
  await page.waitForTimeout(800);
  assert.equal(await saved(), 1, 'a reload settles nothing again');
  assert.equal(await page.locator('[data-testid="cw-scene"][data-chapter="0"]').count(), 0, 'the raffle is not told twice');
  await check('after-reload');

  // The two background workers of the game start under the policy.
  assert.ok(workers.length >= 2, 'the build has no workers to try');
  for (const file of workers) await page.evaluate(path => new Promise((ok, fail) => {
    const worker = new Worker(path, { type: 'module' });
    worker.onerror = () => fail(new Error(`worker did not start: ${path}`));
    setTimeout(() => { worker.terminate(); ok(); }, 1000);
  }), `/assets/${file}`);

  // The whole offline copy, the later art too, is kept under the same policy; the game asks for that art after 15 s.
  await page.evaluate(() => navigator.serviceWorker.ready.then(registration => registration.active.postMessage('padel-fill')));
  const wanted = Object.keys(list.core).length + Object.keys(list.rest).length;
  await page.waitForFunction(async count => {
    let kept = 0;
    for (const name of await caches.keys()) kept += (await (await caches.open(name)).keys()).length;
    return kept >= count;
  }, wanted, { timeout: 60_000, polling: 500 });

  // Now without the host.
  server.closeAllConnections();
  server.close();
  const offline = await page.reload();
  assert.ok(offline.fromServiceWorker(), 'the page did not come from the kept copy');
  assert.match(offline.headers()['content-security-policy'] ?? '', /script-src 'self' 'sha256-/, 'the kept page lost its security headers');
  await goHome();
  for (const tab of ['athlete', 'career', 'matchday']) { await id('wx-tab-' + tab).tap(); await page.waitForTimeout(500); await check(`offline-${tab}`); }
  await page.getByRole('button', { name: /^(играть|play)/i }).last().tap();
  await id('match-speed').waitFor();
  await page.waitForTimeout(1500);
  await check('offline-court');
  await page.locator('button[aria-label*="Pause" i], button[aria-label*="Пауз" i]').first().tap();
  await id('finish-auto').tap();
  for (let left = 120; await saved() !== 2; left -= 1) { assert.ok(left, 'the offline set was not settled'); await page.waitForTimeout(250); }
  await page.reload();
  await goHome();
  assert.equal(await saved(), 2, 'the offline set is still there after a reload');
  // The career leaves as a file and comes back from it.
  await id('cw-settings-open').tap();
  const [download] = await Promise.all([page.waitForEvent('download'), id('cw-file-save').tap()]);
  const copy = readFileSync(await download.path(), 'utf8');
  assert.ok(JSON.parse(copy).career, 'the saved copy has no career');
  await page.getByTestId('cw-file-input').setInputFiles({ name: 'padel-career.json', mimeType: 'application/json', buffer: Buffer.from(copy) });
  await id('cw-file-confirm').tap();
  await id('wx-tab-home').waitFor();
  await page.waitForTimeout(800);
  await check('offline-restored');
  assert.deepEqual(problems, []);
  console.log(`release smoke ${lang} ${width}x${height}: passed`);
} catch (error) {
  if (problems.length) console.error(problems.slice(0, 10)); // Often the reason a step never came.
  throw error;
} finally { await browser.close(); server.close(); }
