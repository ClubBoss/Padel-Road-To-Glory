// Run after a release build. Fresh disposable browser contexts; no imported career or forced match result.
// DIST=<build> PADEL_BROWSER_ROOT=<Playwright install> node scripts/qa/match-sheets.mjs
import assert from 'node:assert/strict';
import {chromium, newPage, serve} from './browser-helpers.mjs';

const {server, url} = await serve(process.env.DIST);
const browser = await chromium.launch(process.env.CHROME_PATH ? {executablePath: process.env.CHROME_PATH} : {});
try {
  for (const width of [320, 390]) {
    const {ctx, page} = await newPage(browser, {width, height: width === 320 ? 568 : 844, dpr: 1});
    try {
      const id = name => page.getByTestId(name).first();
      const errors = []; page.on('pageerror', e => errors.push(String(e)));
      await page.clock.setFixedTime(width === 320 ? 1798402033000 : 1796800400000);
      await page.goto(url + '/?lang=en');
      await id('hero-intro-go').tap(); await id('cw-scene-close').tap();
      await id('wx-tab-matchday').tap(); await id('cw-prepare-open').tap();
      const prep = id('road8-prep-notes');
      await prep.locator(':scope > summary').tap();
      assert.equal(await prep.getAttribute('open'), '');
      const instruction = await prep.getByTestId('pv-tactic-action').innerText();
      assert.ok(instruction.trim());
      assert.equal((await prep.innerText()).split(instruction).length - 1, 1, 'Current tactic appears once in the briefing');
      await page.locator('dialog[open] .cw-sheet-close').tap();
      await id('cw-rival-open').tap();
      const comp = id('road8-scout-compare');
      await comp.locator(':scope > summary').tap();
      assert.ok((await comp.innerText()).includes('Accuracy'));
      await page.locator('dialog[open] .cw-sheet-close').tap();
      await id('wx-tab-home').tap(); await id('wx-home-play').tap();
      await id('match-speed').waitFor(); await page.locator('button:has(svg.lucide-settings):visible').first().tap();
      const menu = page.locator('.live-practice-menu');
      assert.equal(await menu.locator('fieldset legend').first().innerText(), 'Control');
      assert.equal(await menu.getByTestId('cw-control').count(), 1);
      const settings = menu.getByTestId('road9-court-options');
      await settings.locator(':scope > summary').tap();
      const contrast = settings.getByTestId('court-high-contrast-switch');
      const prior = await contrast.getAttribute('aria-checked');
      await contrast.tap(); assert.notEqual(await contrast.getAttribute('aria-checked'), prior);
      await contrast.tap(); assert.equal(await contrast.getAttribute('aria-checked'), prior);
      await settings.locator(':scope > summary').tap();
      await menu.locator('button[aria-label]').first().tap();
      await page.locator('.live-finish-resume').tap();
      await id('match-speed').tap();
      await id('live-set-open-result').waitFor({timeout: 195000});
      await id('live-set-open-result').tap();
      await id('watch-recorded-rally-compact').tap();
      const play = id('recorded-rally-play');
      await play.waitFor();
      // locator.tap() would scroll an obscured player into view, hiding this 320px regression.
      const point = await play.evaluate(btn => {
        const r = btn.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
        return {x, y, visible: btn.contains(document.elementFromPoint(x, y))};
      });
      assert.ok(point.visible, 'Playback must be operable without a scroll');
      await page.touchscreen.tap(point.x, point.y);
      await id('recorded-rally-dialog').getByRole('button', {name:'Back to Result'}).tap();
      await id('cw-result-more').tap();
      const sheet = id('cw-result-details');
      for(const name of ['road8-rally-report', 'road8-receipts']) {
        const fold = sheet.getByTestId(name);
        await fold.locator(':scope > summary').tap();
        assert.equal(await fold.getAttribute('open'), '');
        if (name === 'road8-receipts') assert.match(await fold.innerText(), /Cash \+\$[\d.,]+ · XP \+\d+/);
        await fold.locator(':scope > summary').tap();
      }
      await sheet.locator('.cw-sheet-close').tap();
      // Once Mia & Leo have a recorded result the extra score pill must still fit.
      await id('wx-reward-home').tap(); await id('wx-tab-matchday').tap();
      await id('cw-prepare-open').tap();
      const rivals = page.locator('dialog[open] [data-testid="wx-opponent-selector"]');
      const record = rivals.locator('button[data-h2h-pill="true"]');
      await record.first().waitFor();
      const clipped = await rivals.locator('button').evaluateAll(rows => rows.flatMap(row => {
        const r = row.getBoundingClientRect();
        return Array.from(row.querySelectorAll('.wf-rival-art,.wf-rival-name,.x2-pick-record,.cw-pick-tags,.cw-win-prize,.cw-stars'))
          .filter(node => node.getClientRects().length)
          .filter(node => { const q = node.getBoundingClientRect(); return q.left < r.left - .5 || q.right > r.right + .5; })
          .map(node => [row.getAttribute('data-testid'), node.className]);
      }));
      assert.deepEqual(clipped, [], 'Every rival portrait, name, score and prize fits inside its own button');
      await page.locator('dialog[open] .cw-sheet-close').tap();
      assert.deepEqual(errors, []);
      console.log(width, 'PASS: scout, preparation, pause/resume, result story, receipt');
    } finally { await ctx.close(); }
  }
} finally { await browser.close(); server.close(); }
