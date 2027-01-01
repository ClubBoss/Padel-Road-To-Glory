/** Unified Alpha TEST journey in a real browser: opens the saved rows of alpha-journey.ts at 390x844 and 320x568.
 * node scripts/qa/alpha-journey-screens.mjs <release build> <folder of rows> <shots folder> [names…] */
import { readFileSync, mkdirSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { serve } from './browser-helpers.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [dist, rows, shots, ...only] = process.argv.slice(2); mkdirSync(shots, { recursive: true });
const { server, url } = await serve(dist), browser = await chromium.launch();
const put = r => new Promise((done, fail) => { indexedDB.databases().then(([{ name }]) => { const open = indexedDB.open(name); open.onsuccess = () => { const db = open.result, tx = db.transaction(['career'], 'readwrite'); tx.objectStore('career').put(r); tx.oncomplete = () => { db.close(); sessionStorage.clear(); done(); }; tx.onerror = () => fail(tx.error); }; }); });
const names = only.length ? only : readdirSync(rows).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5));
const errors = [];
for (const name of names) for (const [w, h] of [[390, 844], [320, 568]]) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, locale: 'en-US' }), page = await context.newPage();
  page.on('pageerror', e => errors.push(`${name} ${w}: ${e}`));
  const home = async () => { await page.locator('[data-testid="wx-tab-home"], .hl-intro, [role="dialog"]').first().waitFor({ timeout: 30000 }); await page.waitForTimeout(900); };
  await page.goto(url + '/?unifiedAlphaTest=1'); await home();
  await page.evaluate(put, JSON.parse(readFileSync(join(rows, name + '.json'), 'utf8'))); await page.reload(); await home();
  for (const tab of ['home', 'career', 'matchday']) {
    const button = page.getByTestId(`wx-tab-${tab}`).filter({ visible: true }).first();
    if (await button.count()) { await button.tap(); await page.waitForTimeout(700); }
    await page.screenshot({ path: join(shots, `${name}-${w}-${tab}.png`), fullPage: true });
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (wide > 0) errors.push(`${name} ${w} ${tab}: ${wide}px sideways`);
  }
  await context.close();
}
await browser.close(); server.close();
console.log(errors.length ? errors.join('\n') : 'no page errors, no sideways scroll');
