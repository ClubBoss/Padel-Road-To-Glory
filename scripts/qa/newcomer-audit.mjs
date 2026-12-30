// What a new player can see and tap, screen by screen, at 0 sets and at the saved early sets.
// npm run build:release && npx tsx scripts/qa/phone-careers.ts <careers> 1,2,3,4,5,6,8,10,12 && CAREERS=<careers> OUT=<folder> node scripts/qa/newcomer-audit.mjs
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, OUT, serve } from './browser-helpers.mjs';
const folder = process.env.CAREERS, [width, height] = (process.env.SIZE ?? '390x664').split('x').map(Number);
const sets = [0, ...readdirSync(folder).map(f => +f.replace('.json', '')).sort((a, b) => a - b)].filter(n => !process.env.ONLY || process.env.ONLY.split(',').includes(String(n)));
const { server, url } = await serve('dist-release'), browser = await chromium.launch(), all = {};
const adopt = row => new Promise(async done => {
  const [{ name }] = await indexedDB.databases(), open = indexedDB.open(name);
  open.onsuccess = () => { const db = open.result, tx = db.transaction(['career', 'claims'], 'readwrite'); tx.objectStore('career').put(row);
    tx.oncomplete = () => { db.close(); localStorage.clear(); sessionStorage.clear(); done(true); }; };
});
for (const n of sets) {
  const context = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, locale: 'en-US' });
  const page = await context.newPage(), id = name => page.getByTestId(name).first(), seen = {}; page.setDefaultTimeout(15_000);
  page.on('pageerror', e => console.log(n, String(e)));
  await page.goto(url + '/'); await page.waitForTimeout(1200);
  if (n) { await page.evaluate(adopt, JSON.parse(readFileSync(join(folder, `${n}.json`), 'utf8'))); await page.reload(); await page.waitForTimeout(1500); }
  const look = async name => {
    seen[name] = await page.evaluate(() => {
      const open = document.querySelector('dialog[open]'), box = open ?? document.body;
      const shown = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 4 && r.height > 4 && s.visibility !== 'hidden' && e.checkVisibility() && !(open === null && e.closest('dialog')); };
      return { taps: [...box.querySelectorAll('button, a[href], summary')].filter(shown).map(e => `${e.dataset.testid ?? ''}|${(e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 60)}${e.disabled ? ' (off)' : ''}`),
        text: box.innerText.replace(/\n+/g, ' / ').slice(0, 1500), height: document.scrollingElement.scrollHeight };
    });
    await page.screenshot({ path: join(OUT, `${n}-${name}.jpg`), type: 'jpeg', quality: 75 });
  };
  await look('first');
  if (await id('hero-intro-go').count()) { await id('hero-intro-go').tap(); await page.waitForTimeout(1500); await look('after-start'); }
  for (let i = 0; i < 12 && await page.locator('dialog[open] [data-testid="cw-scene-next"]').count(); i++) { await id('cw-scene-next').tap(); await page.waitForTimeout(500); await look(`story-${i}`); }
  const sheets = async name => {
    const openers = await page.locator('.cw-launch-row button:visible').evaluateAll(a => a.map(e => e.dataset.testid).filter(Boolean));
    openers.push(...{ home: ['cn-home-actions', 'cw-settings-open'], matchday: ['cw-rival-open', 'cw-prepare-open', 'cw-practice-open'] }[name] ?? []);
    for (const one of openers) { try { await id(one).tap(); await page.locator('dialog[open]').first().waitFor({ timeout: 2500 }); await page.waitForTimeout(250); await look(`${name}+${one}`); await page.keyboard.press('Escape'); await page.waitForTimeout(200); } catch (e) { console.log(n, name, one, 'no sheet'); await page.keyboard.press('Escape'); } }
  };
  for (const tab of ['home', 'matchday', 'career', 'athlete']) {
    if (!await id('wx-tab-' + tab).count()) continue;
    await id('wx-tab-' + tab).tap(); await page.waitForTimeout(600); await look(tab); await sheets(tab);
    if (tab === 'athlete') for (const sub of await page.locator('[data-testid^="wx-subtab-"]').evaluateAll(a => a.map(e => e.dataset.testid))) { await id(sub).tap(); await page.waitForTimeout(500); await look(sub); }
  }
  all[n] = seen; await context.close();
}
writeFileSync(join(OUT, process.env.NAME ?? 'seen.json'), JSON.stringify(all, null, 1));
await browser.close(); server.close();
