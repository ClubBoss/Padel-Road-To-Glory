/** How a phone sees each screen: length in screens, what the first screen shows, buttons too small for a finger.
 * npm run build:release && npx tsx phone-careers.ts <careers> && CAREERS=<folder> [OUT=<folder>] [SIZES=393x660,375x553,320x454] [ONLY=4,30] node scripts/qa/phone-audit.mjs
 * LIVING=1 opens the Living Home trial and needs careers made with LIVING=1.
 * Sizes are what a phone browser leaves with its own bars open: iPhone 15, iPhone SE 2-3, iPhone SE 1. */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, OUT, serve } from './browser-helpers.mjs';

const folder = process.env.CAREERS ?? 'phone-careers', only = process.env.ONLY?.split(',');
const careers = readdirSync(folder).map(f => f.replace('.json', '')).filter(n => !only || only.includes(n)).sort((a, b) => a - b);
const sizes = (process.env.SIZES ?? '393x660,375x553,320x454').split(',').map(s => s.split('x').map(Number));
const { server, url } = await serve(process.env.DIST ?? 'dist-release');
const browser = await chromium.launch(), rows = [], problems = [];
/** Puts a simulated career in the place of the new one, as the game itself stores it. */
const adopt = row => new Promise(async done => {
  const [{ name }] = await indexedDB.databases(), open = indexedDB.open(name);
  open.onsuccess = () => { const db = open.result, tx = db.transaction(['career', 'claims'], 'readwrite'); tx.objectStore('career').put(row);
    tx.oncomplete = () => { db.close(); localStorage.clear(); sessionStorage.clear(); done(true); }; };
});
/** `need` is what the player came for: its bottom edge must be above the tab bar, or above the play button that covers it on Match. */
const read = need => {
  const shown = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 4 && r.height > 4 && s.visibility !== 'hidden' && s.clipPath === 'none' && e.checkVisibility(); };
  const dock = document.querySelector('.x2-dock'), box = document.querySelector('[data-testid="unified-career"]') ?? document.body;
  let scroller = box; while (scroller && !(scroller.scrollHeight > scroller.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(scroller).overflowY))) scroller = scroller.parentElement;
  scroller ??= document.scrollingElement;
  const play = document.querySelector('[data-testid="wx-play-actions"]');
  const bottom = play && shown(play) ? play.getBoundingClientRect().top : dock && shown(dock) ? dock.getBoundingClientRect().top : innerHeight, top = document.querySelector('.x2-top')?.getBoundingClientRect().bottom ?? 0, off = scroller.scrollTop;
  const main = [...document.querySelectorAll(need)].find(shown), at = main?.getBoundingClientRect();
  const taps = [...box.querySelectorAll('button, a[href], summary, input, select')].filter(shown);
  return { screens: +((scroller.scrollHeight - (innerHeight - bottom) - top) / (bottom - top)).toFixed(1), main: at ? Math.round(at.bottom + off - bottom) : null,
    taps: taps.length, small: taps.map(e => [e.dataset.testid ?? e.textContent.trim().slice(0, 24), e.getBoundingClientRect()]).filter(([, r]) => r.height < 43.5 || r.width < 43.5).map(([n, r]) => `${n} ${Math.round(r.width)}x${Math.round(r.height)}`),
    wide: scroller.scrollWidth - scroller.clientWidth, words: (box.innerText.match(/\S+/g) ?? []).length, height: scroller.scrollHeight };
};
const SCREENS = [
  ['home', ['wx-tab-home'], '[data-testid="wx-home-play"], [data-testid="wx-next-ticket"] .is-gold'],
  ['match', ['wx-tab-matchday'], '.living-plans'],
  ['gear', ['wx-tab-athlete', 'wx-subtab-equipment'], '[data-testid="wx-slot-detail"] .cw-gear, .cw-gear'],
  ['training', ['wx-tab-athlete', 'wx-subtab-training'], '[data-testid^="cw-drill-"], [data-testid*="train"] button'],
  ['skills', ['wx-tab-athlete', 'wx-subtab-talents'], '[data-testid*="t3-"], .t3-node'],
  ['partner', ['wx-tab-athlete', 'wx-subtab-partner'], '.x2-partner'],
  ['career', ['wx-tab-career'], '[data-testid="cw-goal-go"], [data-testid="cw-draw-go"]'],
].filter(([name]) => !process.env.SCREENS || process.env.SCREENS.split(',').includes(name));
async function visit(career, [width, height]) {
  const context = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, deviceScaleFactor: Number(process.env.DPR ?? 1), locale: 'en-US' });
  const page = await context.newPage(), id = name => page.getByTestId(name).first(); page.setDefaultTimeout(20_000);
  page.on('pageerror', e => problems.push(`${career} ${width}: ${e}`));
  await page.goto(url + (process.env.LIVING === '1' ? '/?career=living' : '/?lang=en')); await id('wx-tab-home').waitFor(); await page.waitForTimeout(400);
  await page.evaluate(adopt, JSON.parse(readFileSync(join(folder, `${career}.json`), 'utf8')));
  await page.reload(); await id('wx-tab-home').waitFor(); await page.waitForTimeout(900);
  const look = async (screen, need) => {
    const row = { career: Number(career), width, screen, ...await page.evaluate(read, need) }; rows.push(row);
    if (!OUT) return;
    const name = join(OUT, `${career}-${width}-${screen}`);
    await page.screenshot({ path: `${name}.jpg`, type: 'jpeg', quality: 85 });
    if (process.env.FULL) { await page.setViewportSize({ width, height: row.height }); await page.waitForTimeout(250); await page.screenshot({ path: `${name}-full.jpg`, type: 'jpeg', quality: 80 }); await page.setViewportSize({ width, height }); await page.waitForTimeout(100); }
  };
  for (const [screen, path, need] of SCREENS) {
    let there = true;
    for (const step of path) { if (!await id(step).count()) { there = false; break; } await id(step).tap(); await page.waitForTimeout(450); }
    if (there) await look(screen, need);
  }
  // One whole set, then the screen a player sees most often. Quick where the career has it, key points only on court elsewhere.
  if (process.env.RESULT === '1') {
    await id('wx-tab-matchday').tap(); await page.waitForTimeout(400);
    const quick = page.locator('[data-testid="wx-play-event"], [data-testid="wx-quick-result"]').first();
    if (await quick.count()) await quick.tap();
    else { await id('wx-play-now').tap(); await id('match-speed').tap(); const done = page.getByTestId('live-set-open-result').or(page.getByRole('button', { name: 'View reward' })).first(); await done.waitFor({ timeout: 600_000 }); await done.tap(); }
    await id('wx-result').or(page.locator('[data-testid*="result"]')).first().waitFor(); await page.waitForTimeout(6000);
    await look('result', process.env.RESULT_MAIN ?? '.x2-cta, .is-gold');
  }
  await context.close();
}
const jobs = careers.flatMap(c => sizes.map(s => () => visit(c, s).catch(e => problems.push(`${c} ${s}: ${String(e).slice(0, 300)}`))));
await Promise.all(Array.from({ length: 3 }, async () => { for (let j; (j = jobs.shift());) await j(); }));
await browser.close(); server.close();
rows.sort((a, b) => a.width - b.width || SCREENS.findIndex(s => s[0] === a.screen) - SCREENS.findIndex(s => s[0] === b.screen) || a.career - b.career);
for (const r of rows) console.log(`${r.width} ${r.screen.padEnd(9)}${String(r.career).padStart(4)} sets: ${String(r.screens).padStart(4)} screens, main ${r.main === null ? 'not found' : r.main <= 0 ? 'seen' : `${r.main}px below`}, ${r.taps} taps, ${r.words} words${r.wide > 0 ? `, ${r.wide}px sideways` : ''}${r.small.length ? `, small: ${r.small.slice(0, 5).join('; ')}` : ''}`);
if (OUT) writeFileSync(join(OUT, 'phone-audit.json'), JSON.stringify(rows, null, 1));
if (problems.length) { console.log(problems.join('\n')); process.exitCode = 1; }
