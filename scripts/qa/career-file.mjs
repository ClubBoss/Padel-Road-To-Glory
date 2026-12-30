/** Career copy in a real browser: save from Settings, restore on an empty phone, over a played career, back again, and bad files.
 * node career-file.mjs <release build> <careers folder of phone-careers.ts> <shots folder> [<careers folder of an older build>] */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { serve } from './browser-helpers.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [dist, careers, shots, older] = process.argv.slice(2); mkdirSync(shots, { recursive: true });
const { server, url } = await serve(dist), browser = await chromium.launch(), out = [];
const check = (name, ok, more = '') => { out.push(ok); console.log(ok ? 'ok  ' : 'FAIL', name, more); };
const row = (folder, n) => JSON.parse(readFileSync(join(folder, `${n}.json`), 'utf8'));
const put = r => new Promise(done => { indexedDB.databases().then(([{ name }]) => { const open = indexedDB.open(name); open.onsuccess = () => { const db = open.result, tx = db.transaction(['career'], 'readwrite'); tx.objectStore('career').put(r); tx.oncomplete = () => { db.close(); sessionStorage.clear(); done(); }; }; }); });
const stored = page => page.evaluate(async () => { const [{ name }] = await indexedDB.databases(); return new Promise(done => { const open = indexedDB.open(name); open.onsuccess = () => { const db = open.result, all = db.transaction('career').objectStore('career').getAll(); all.onsuccess = () => { db.close(); done(all.result); }; }; }); });
const setsOf = r => JSON.parse(JSON.parse(JSON.parse(JSON.parse(r.payload).payload).delta).payload);
async function phone(w, h, career, tap) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'en-US' }), page = await context.newPage();
  page.on('pageerror', e => check('no page error', false, String(e)));
  if (tap) await context.addInitScript(tap);
  await page.goto(url + '/?lang=en'); await home(page);
  if (career) { await page.evaluate(put, career); await page.reload(); await home(page); }
  return page;
}
const home = async page => { await page.locator('[data-testid="wx-tab-home"], .hl-intro, [role="dialog"]').first().waitFor(); await page.waitForTimeout(700); };
const settings = async page => { await page.locator('button[aria-label="Settings"]').filter({ visible: true }).first().tap(); await page.getByTestId('cw-comfort-backup').tap(); await page.waitForTimeout(250); };
const pick = (page, text, name = 'padel-career.json') => page.getByTestId('cw-file-input').setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(text) });
/** A tab that was open before the restore: its next write is refused, and Reopen brings the restored career. */
const follows = async (other, name) => {
  await other.bringToFront(); const reopen = other.locator('button:has-text("Reopen")').filter({ visible: true }).first();
  await reopen.waitFor({ timeout: 6000 }); await reopen.tap(); await reopen.waitFor({ state: 'detached', timeout: 6000 }).catch(() => {});
  await other.waitForTimeout(300); const text = await other.locator('body').innerText();
  check(`other tab follows ${name}`, await other.getByTestId('wx-tab-home').count() > 0 && !/Reopen|not opened/.test(text), text.slice(0, 160).replace(/\s+/g, ' ')); await other.close();
};
const confirm = async page => { const loaded = page.waitForEvent('load'); await page.getByTestId('cw-file-confirm').tap(); await loaded; await home(page); };

try {
  const a = await phone(393, 660, row(careers, 30)); await settings(a); await a.screenshot({ path: join(shots, 'settings-393.png') });
  const [download] = await Promise.all([a.waitForEvent('download'), a.getByTestId('cw-file-save').tap()]);
  const text = readFileSync(await download.path(), 'utf8'); writeFileSync(join(shots, 'copy.json'), text);
  check('downloaded', /^padel-career-.*\.json$/.test(download.suggestedFilename()), `${download.suggestedFilename()} ${Math.round(text.length / 1024)} KB`);
  await a.locator('.cw-file [role=status]').waitFor(); check('says so', (await a.getByTestId('cw-file').innerText()).includes('Look in Downloads'));

  for (const [w, h] of [[393, 660], [320, 454]]) {
    const b = await phone(w, h, row(careers, 4)); await settings(b); await b.screenshot({ path: join(shots, `settings-${w}.png`) });
    for (const [kind, bad, says] of [['foreign', 'hello', 'not a career copy'], ['damaged', text.slice(0, -400), 'damaged'], ['version', JSON.stringify({ ...JSON.parse(text), v: 2 }), 'another version']]) {
      await pick(b, bad); await b.locator('.cw-file .is-bad').waitFor(); check(`${kind} ${w}`, (await b.locator('.cw-file .is-bad').innerText()).includes(says));
      if (kind === 'damaged') { await b.locator('.cw-file .is-bad').scrollIntoViewIfNeeded(); await b.screenshot({ path: join(shots, `damaged-${w}.png`) }); }
    }
    await pick(b, text); await b.getByTestId('cw-file-ask').waitFor(); await b.waitForTimeout(300); await b.screenshot({ path: join(shots, `ask-${w}.png`) });
    check(`no sideways scroll ${w}`, await b.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('.cw-comfort').scrollWidth <= document.querySelector('.cw-comfort').clientWidth));
    const other = await b.context().newPage(); await other.goto(url + '/?lang=en'); await home(other);
    await confirm(b); const rows = await stored(b), now = rows.find(r => r.careerId !== 'before-restore');
    check(`restored ${w}`, setsOf(now).matchSeq === 30 && rows.length === 2, `sets ${setsOf(now).matchSeq}`); await b.screenshot({ path: join(shots, `restored-${w}.png`) });
    check(`home opens ${w}`, await b.getByTestId('wx-tab-home').count() > 0 && !(await b.locator('body').innerText()).includes('Career not opened'));
    await follows(other, w);
    await b.bringToFront(); await settings(b); await b.getByTestId('cw-file-before').tap(); await b.getByTestId('cw-file-ask').waitFor(); await confirm(b);
    check(`back again ${w}`, setsOf((await stored(b)).find(r => r.careerId !== 'before-restore')).matchSeq === 4);
    await b.context().close();
  }
  const c = await phone(393, 660); await c.screenshot({ path: join(shots, 'new-phone.png') });
  // A new phone: past the first screen, Settings and the way back are there before the first set.
  await c.locator('button:has-text("Start")').first().tap(); await c.waitForTimeout(1500); const skip = c.getByTestId('cw-scene-close'); if (await skip.count()) { await skip.tap(); await c.waitForTimeout(700); } await c.screenshot({ path: join(shots, 'new-phone-2.png') });
  await settings(c); await pick(c, text); await c.getByTestId('cw-file-ask').waitFor(); await c.screenshot({ path: join(shots, 'ask-new.png') });
  const tab = await c.context().newPage(); await tab.goto(url + '/?lang=en'); await home(tab); await c.bringToFront();
  const freshSide = c.getByTestId('cw-file-ask').locator('[data-side="phone"]');
  const freshWarning = await freshSide.innerText();
  // The heading is visually uppercase via CSS; the warning applies to this phone, not the incoming copy.
  const freshName = (await freshSide.locator('dd b').innerText()).trim();
  check('a fresh career is named and no undo is promised', /on this phone/i.test(freshWarning) && freshName.length > 0 && freshWarning.includes('0 sets') && freshWarning.includes('No undo for a career with no sets.') && freshWarning.includes('Save a copy first to keep it.'), freshWarning.replace(/\s+/g, ' '));
  await c.keyboard.press('Escape'); await c.getByTestId('cw-file-ask').waitFor({ state: 'detached' });
  await c.waitForFunction(() => document.activeElement?.getAttribute('data-testid') === 'cw-file-open');
  check('cancel returns to Restore inside Settings', await c.getByTestId('cw-file-open').evaluate(e => document.activeElement === e));
  await pick(c, text); await c.getByTestId('cw-file-ask').waitFor();
  await confirm(c); check('new phone has the career', setsOf((await stored(c)).find(r => r.careerId !== 'before-restore')).matchSeq === 30); await follows(tab, 'of another career');
  // The recovery screen: this phone's career no longer opens.
  const broken = row(careers, 4); await c.evaluate(put, { ...broken, payload: 'broken' }); await c.reload(); await c.getByTestId('cw-file-open').waitFor(); await c.screenshot({ path: join(shots, 'recovery.png') });
  const source = older ? JSON.stringify({ kind: 'padel-career', v: 1, savedAt: 0, build: 'old', career: row(older, 30).payload, notes: {} }) : text;
  await pick(c, source); await c.getByTestId('cw-file-ask').waitFor(); await confirm(c);
  check(older ? 'an older build\'s copy, from the recovery screen' : 'from the recovery screen', setsOf((await stored(c)).find(r => r.careerId !== 'before-restore')).matchSeq === 30); await c.screenshot({ path: join(shots, 'recovered.png') });
  // iPhone: the share sheet gets the file; a used-up tap asks for one more.
  const i = await phone(393, 660, row(careers, 4), () => { Object.defineProperty(navigator, 'userAgent', { value: 'iPhone' }); navigator.canShare = () => true; let n = 0;
    navigator.share = async ({ files }) => { n += 1; if (n === 1) throw new DOMException('', 'NotAllowedError'); if (n === 2) throw new DOMException('', 'AbortError'); window.shared = [files[0].name, (await files[0].text()).length]; }; });
  await settings(i); const said = async () => { await i.getByTestId('cw-file-save').tap(); await i.waitForTimeout(400); return (await i.locator('.cw-file [role=status]').innerText().catch(() => '')).trim(); };
  check('share: one more tap', (await said()).includes('once more')); check('share: cancelled is silent', await said() === ''); check('share: done', (await said()).startsWith('Copy made'), String(await i.evaluate(() => window.shared)));
} finally { await browser.close(); server.close(); }
if (out.includes(false)) process.exitCode = 1;
