// Wave IV.B browser proof: physical coordination execution in the disposable career. Env: BASE (default http://127.0.0.1:4197), OUT, ASSIST=1 to inject touch drags.
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const base = process.env.BASE ?? 'http://127.0.0.1:4197';
const OUT = process.env.OUT ?? '/tmp/ev';
const assist = process.env.ASSIST === '1';
const browser = await chromium.launch();
const errors = [];
const context = await browser.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true });
context.on('page', p => p.on('pageerror', e => errors.push(e.message)));
await context.addInitScript(() => {
  let time = performance.now();
  window.requestAnimationFrame = cb => window.setTimeout(() => cb(time += 100), 0);
  window.cancelAnimationFrame = id => window.clearTimeout(id);
});
const phys = process.env.PHYS ?? '1'; // PHYS=2: Wave V.A physical-progression-v2
const url = new URL(`/?liveCareer=1&physical=${phys}`, base).href;
const page = await context.newPage();
await page.clock.setFixedTime(1796800400000);
await page.goto(url);
await page.getByRole('button', { name: 'Prepare club set' }).click();
await page.getByRole('button', { name: 'Play this set live' }).click();
await page.getByTestId('live-practice-court').waitFor();
const court = page.getByTestId('live-practice-court');
const started = Date.now();
const deadline = started + 900_000;
let pulses = 0;
while (!await page.getByTestId('live-set-result').isVisible()) {
  if (Date.now() >= deadline) throw new Error('set deadline');
  if (assist) {
    const box = await court.boundingBox();
    if (box) { // right-side touch: hold then release with a drag (racket input); left-side stick left untouched
      const x = box.x + box.width * 0.75, y = box.y + box.height * 0.7;
      await page.mouse.move(x, y); await page.mouse.down(); await page.waitForTimeout(40);
      await page.mouse.move(x + 20, y - 60, { steps: 3 }); await page.mouse.up(); pulses++;
    }
  }
  await page.waitForTimeout(assist ? 400 : 3000);
}
await page.getByText('Result saved. Return to the test career.').waitFor({ timeout: 30_000 });
await page.screenshot({ path: join(OUT, `physical-court-end${phys === '2' ? '-v2' : ''}${assist ? '-assist' : ''}.png`) });
const read = () => page.evaluate(async () => {
  const open = indexedDB.open('padel_wave2_disposable_v1');
  return await new Promise(res => { open.onsuccess = () => { const db = open.result; const tx = db.transaction(db.objectStoreNames[0], 'readonly'); const all = tx.objectStore(db.objectStoreNames[0]).getAll(); all.onsuccess = () => res(all.result.map(r => ({ rev: r.rev, payload: r.payload ? JSON.parse(JSON.parse(r.payload).payload) : null }))); }; });
});
await page.getByRole('link', { name: /Back to/ }).click();
await page.getByTestId('candidate-result').waitFor();
const text1 = await page.getByTestId('candidate-result').innerText();
await page.reload();
await page.getByTestId('candidate-result').waitFor();
const text2 = await page.getByTestId('candidate-result').innerText();
assert.equal(text1, text2);
const seq = await page.getByTestId('candidate-seq').innerText();
assert.equal(seq, '1');
const rows = await read();
const save = rows.find(r => r.payload?.schema === 'padel.disposable-career')?.payload;
assert(save, 'save row');
const receipt = save.result.receipt;
assert.equal(save.result.source, 'live');
assert.equal(receipt.kernelVersion, phys === '2' ? 'live-kernel-physical-progression-1' : 'live-kernel-physical-coordination-1');
assert.equal(receipt.execution, 'racket-coordination-v1');
const heldInputs = save.result.record.attempts.reduce((n, a) => n + a.inputs.filter(i => i.racket?.held).length, 0);
// next match continues after reload
await page.getByRole('button', { name: /Prepare (club|champion) set/ }).click();
await page.getByRole('button', { name: 'Play this set live' }).waitFor();
const report = { base, assist, pulses, elapsedMs: Date.now() - started, result: text2, seq, receipt, attempts: save.result.record.attempts.length, heldInputs, score: save.result.record.outcome.finalScore, nextMatchPrepared: true, errors };
await writeFile(join(OUT, `physical-browser${phys === '2' ? '-v2' : ''}${assist ? '-assist' : ''}.json`), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report));
await browser.close();
