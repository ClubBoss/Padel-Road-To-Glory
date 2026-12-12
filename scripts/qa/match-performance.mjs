// Matched cold and warm comparisons on one production build, using the runtime extraction flag as the control.
import assert from 'node:assert/strict';
import { chromium, serve, newPage, cdp, NET, canvasBytes, imageBytes, longTasks, netLog, summarize, save } from './browser-helpers.mjs';

const { server, url } = await serve(process.env.DIST, { cache: 'immutable' });
const browser = await chromium.launch();
const runs = [];
const iterations = Number(process.env.REPEATS ?? 5);
assert(Number.isInteger(iterations) && iterations >= 1);

async function ready(page, net, session, launch, source) {
  const time = Date.now();
  const origin = await page.evaluate(() => performance.timeOrigin + performance.now());
  await launch();
  const stage = page.locator(`[data-testid="integrated-match-stage"][data-pack-ready="true"][data-pack-source="${source}"]`);
  await stage.waitFor({ timeout: 60_000 });
  const readyMs = Date.now() - time;
  const intervals = await page.evaluate(() => new Promise(resolve => {
    let previous = performance.now();
    const durations = [];
    const sample = now => {
      durations.push(now - previous);
      previous = now;
      if (durations.length < 30) requestAnimationFrame(sample);
      else resolve(durations.slice(1));
    };
    requestAnimationFrame(sample);
  }));
  const frameTimes = intervals.sort((a, b) => a - b);
  return {
    readyMs, wireKB: summarize(net.since(time)).wireKB,
    decodedMB: (await imageBytes(page)).bytes / 2 ** 20,
    canvasMB: (await canvasBytes(page, session)).bytes / 2 ** 20,
    rafP50Ms: frameTimes[Math.floor(frameTimes.length / 2)],
    rafP95Ms: frameTimes[Math.ceil(frameTimes.length * .95) - 1],
    longTasks: await longTasks(page, Math.max(0, origin - await page.evaluate(() => performance.timeOrigin))),
  };
}

try {
  for (const profile of ['local', 'phone-emulation']) {
    if (process.env.PROFILE && process.env.PROFILE !== profile) continue;
    for (let trial = 0; trial < iterations; trial += 1) {
      const order = trial % 2 ? ['prebaked', 'runtime'] : ['runtime', 'prebaked'];
      for (const source of order) {
        const { ctx, page } = await newPage(browser, { dpr: 2 });
        try {
          const session = await cdp(page, profile === 'phone-emulation' ? { cpu: 4, net: NET.phone4g } : {});
          const net = await netLog(page, session);
          const start = Date.now();
          await page.goto(url + (source === 'runtime' ? '/?runtimeSprites=1' : '/'), { waitUntil: 'domcontentloaded' });
          const play = page.getByTestId('v10e-home-play');
          await play.waitFor();
          await page.getByTestId('living-world-room-art').evaluate(image => image.decode());
          const homeVisibleMs = Date.now() - start;
          await page.waitForLoadState('networkidle');
          const homeWireKB = summarize(net.since(start)).wireKB;
          const cold = await ready(page, net, session, () => play.click(), source);
          const warm = await ready(page, net, session, () => page.reload({ waitUntil: 'domcontentloaded' }), source);
          assert.equal(await page.getByTestId('integrated-match-fallback').count(), 0);
          const errors = await page.evaluate(() => window.__errors);
          assert.deepEqual(errors, []);
          const run = { profile, trial, source, homeVisibleMs, homeWireKB, cold, warm };
          runs.push(run);
          console.log(JSON.stringify(run));
        } finally {
          await ctx.close();
        }
      }
    }
  }
  save('match-performance.json', { sha: process.env.CANDIDATE_SHA, browser: browser.version(), repeats: iterations, runs });
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
