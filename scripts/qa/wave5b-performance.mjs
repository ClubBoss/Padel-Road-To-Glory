// Paired mobile-emulated cold career entry + court rAF on exact PR92 and candidate builds.
import assert from 'node:assert/strict';
import { chromium, serve, newPage, cdp, longTasks, canvasBytes, netLog, summarize, save } from './browser-helpers.mjs';

assert(process.env.BASELINE_DIST);
const baseline = await serve(process.env.BASELINE_DIST);
const candidate = await serve(process.env.DIST);
const browser = await chromium.launch();
const runs = [];
try {
  for (let trial = 0; trial < 5; trial++) for (const variant of trial % 2 ? ['candidate', 'control'] : ['control', 'candidate']) {
    const { ctx, page } = await newPage(browser, { dpr: 2, reducedMotion: 'reduce' });
    try {
      const c = await cdp(page);
      const net = await netLog(page, c);
      const start = performance.now();
      const networkStart = Date.now();
      await page.clock.setFixedTime(1796800400000 + trial);
      await page.goto((variant === 'control' ? baseline.url : candidate.url) + '/?liveCareer=1&physical=1' +
        (variant === 'control' ? '' : '&execution=power-v1'), { waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: 'Prepare club set' }).click();
      const launch = performance.now();
      await page.getByRole('button', { name: 'Play this set live' }).click();
      await page.getByRole('button', { name: 'Pause', exact: true }).waitFor();
      const ready = performance.now();
      const intervals = await page.evaluate(() => new Promise(resolve => {
        const frames = [];
        function sample(t) {
          frames.push(t);
          if (frames.length > 100) resolve(frames.slice(1).map((time, i) => time - frames[i]));
          else requestAnimationFrame(sample);
        }
        requestAnimationFrame(sample);
      }));
      assert.deepEqual(await page.evaluate(() => window.__errors), []);
      const sorted = intervals.sort((a, b) => a - b);
      runs.push({ variant, trial, careerStartMs: +(launch - start).toFixed(1), courtReadyMs: +(ready - launch).toFixed(1),
        frameP50: sorted[49], frameP95: sorted[94], longTasks: await longTasks(page), canvas: await canvasBytes(page),
        wireKB: summarize(net.since(networkStart)).wireKB });
    } finally { await ctx.close(); }
  }
  save('performance.json', { baselineSha: 'f565bc39d3efdb1befc001613fb17a621dd0a170', candidateSha: process.env.CANDIDATE_SHA, browser: browser.version(), runs });
} finally {
  await browser.close();
  await Promise.all([baseline, candidate].map(({ server }) => new Promise(resolve => server.close(resolve))));
}
