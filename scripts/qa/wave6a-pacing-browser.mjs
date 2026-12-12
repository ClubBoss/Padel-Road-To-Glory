// Wave VI.A match pacing: real disposable Power career route, real rAF (no test clock acceleration of the court).
// Env: DIST (built candidate), BASELINE_DIST (built PR93, optional, for the matched 1x frame sample), OUT, PADEL_BROWSER_ROOT.
// Steps: layouts (EN/RU, 320/393, both projections), takeover + cancellation with video, short 1x and 3x videos,
// one complete 3x Auto set settled exactly once and reloaded, and a small matched frame sample.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { renameSync } from 'node:fs';
import { chromium, serve, newPage, cdp, longTasks, save, OUT } from './browser-helpers.mjs';

const require = createRequire(join(process.env.PADEL_BROWSER_ROOT ?? process.cwd(), 'package.json'));
const axe = require('axe-core');
const only = new Set((process.env.STEPS ?? 'layout,takeover,video,career,perf').split(','));
const candidate = await serve(process.env.DIST);
const baseline = process.env.BASELINE_DIST ? await serve(process.env.BASELINE_DIST) : null;
const browser = await chromium.launch();
const report = { candidateSha: process.env.CANDIDATE_SHA, baselineSha: '38151e24afd01970d2e327043d3220f8d15c5838', browser: browser.version() };
const route = (base, { phys = '1', ru = false, power = true } = {}) =>
  base + '/?liveCareer=1&physical=' + phys + (power ? '&execution=power-v1' : '') + (ru ? '&lang=ru' : '');
const T = ru => (en, r) => ru ? r : en;

async function readCareer(page) {
  return page.evaluate(() => new Promise((resolve, reject) => {
    const open = indexedDB.open('padel_wave2_disposable_v1');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction(['career', 'claims'], 'readonly');
      const career = tx.objectStore('career').get('active-disposable-career');
      const claims = tx.objectStore('claims').getAll();
      tx.oncomplete = () => {
        db.close();
        if (!career.result) return resolve(null);
        const save = JSON.parse(JSON.parse(career.result.payload).payload);
        const state = JSON.parse(JSON.parse(save.delta).payload);
        resolve({ seq: state.matchSeq, xp: state.xp, result: save.result, interrupted: save.interrupted, rev: career.result.rev, claims: claims.result.length });
      };
      tx.onerror = () => reject(tx.error);
    };
  }));
}

async function openCourt(page, url, ru) {
  const t = T(ru);
  await page.clock.setFixedTime(1796800400000);
  await page.goto(url);
  await page.getByRole('button', { name: t(/^Prepare (club|champion) set$/, /^Подготовить (клубный сет|сет с чемпионом)$/) }).click();
  await page.getByRole('button', { name: t(/^(Play this set live|Resume live set)$/, /^(Сыграть этот сет вживую|Продолжить живой сет)$/) }).click();
  await page.getByTestId('live-practice-court').waitFor();
  await page.waitForFunction(() => ['ready', 'live'].includes(document.querySelector('main')?.dataset.phase ?? ''));
}
const speedOf = page => page.locator('main').getAttribute('data-speed');
async function setSpeed(page, want) {
  const button = page.getByTestId('match-speed');
  for (let i = 0; i < 3 && await speedOf(page) !== String(want); i++) await button.click();
  assert.equal(await speedOf(page), String(want));
}
async function waitLive(page) { await page.waitForFunction(() => document.querySelector('main')?.dataset.phase === 'live', null, { timeout: 30_000 }); }
async function touch(page, fx, fy, moves, end = 'touchEnd', hold = 0) {
  const view = await page.context().newCDPSession(page);
  const box = await page.getByTestId('live-practice-court').boundingBox();
  const x = Math.round(box.x + box.width * fx), y = Math.round(box.y + box.height * fy);
  await view.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (const [dx, dy] of moves) {
    await page.waitForTimeout(30);
    await view.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx, y: y + dy }] });
  }
  return async () => { if (hold) await page.waitForTimeout(hold); await view.send('Input.dispatchTouchEvent', { type: end, touchPoints: [] }); };
}

try {
  if (only.has('layout')) {
    report.layouts = [];
    for (const [width, height, ru, phys] of [[393, 852, false, '1'], [320, 568, true, '1'], [320, 568, false, '2'], [393, 852, true, '2']]) {
      const { ctx, page } = await newPage(browser, { width, height, dpr: 2, reducedMotion: 'reduce' });
      try {
        const t = T(ru);
        await openCourt(page, route(candidate.url, { phys, ru }), ru);
        const button = page.getByTestId('match-speed');
        assert.equal(await speedOf(page), '1', 'default is 1x');
        assert.equal(await button.getAttribute('aria-label'), t('Auto speed 1×. Switch to 2×', 'Скорость авто 1×. Переключить на 2×'));
        await button.focus();
        await page.keyboard.press('Enter');
        assert.equal(await speedOf(page), '2');
        await page.keyboard.press('Enter');
        assert.equal(await speedOf(page), '3');
        const header = await page.evaluate(() => {
          const r = s => document.querySelector(s)?.getBoundingClientRect();
          const [score, tools, back, speed, serve] = [r('.live-practice-score'), r('.live-practice-tools'), r('.live-practice-top a'), r('.live-practice-speed'), r('.live-practice-serve')];
          const hit = (a, b) => Boolean(a && b) && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
          const buttons = [...document.querySelectorAll('.live-practice-top a, .live-practice-tools button')].map(b => b.getBoundingClientRect());
          return { viewport: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth,
            overlap: score.right > tools.left - 2 || back.right > score.left - 2 || hit(speed, score) || hit(speed, serve)
              || buttons.some(b => b.left < 0 || b.right > document.documentElement.clientWidth),
            speed: [speed.left, speed.top, speed.right, speed.bottom].map(Math.round), tools: [tools.left, tools.right], score: [score.left, score.right],
            target: [...document.querySelectorAll('.live-practice-tools button')].map(b => Math.round(b.getBoundingClientRect().width)) };
        });
        assert(header.scroll <= header.viewport, 'no horizontal overflow');
        assert(!header.overlap, 'speed control does not overlap the score: ' + JSON.stringify(header));
        assert(header.target.every(w => w >= 44), 'touch targets');
        await page.addScriptTag({ content: axe.source });
        const audit = await page.evaluate(async () => (await window.axe.run(document, { runOnly: ['button-name', 'link-name', 'aria-valid-attr-value', 'color-contrast'] })).violations.map(v => v.id + ':' + v.nodes.length));
        await page.screenshot({ path: join(OUT, `court-${width}-${ru ? 'ru' : 'en'}-phys${phys}-3x.png`) });
        await page.keyboard.press('Enter');
        assert.equal(await speedOf(page), '1');
        // The existing pause/resume control still works with a speed chosen.
        await setSpeed(page, 2);
        await page.getByRole('button', { name: t('Pause', 'Пауза'), exact: true }).click();
        assert.equal(await page.locator('main').getAttribute('data-phase'), 'paused');
        await page.getByRole('button', { name: t('Resume', 'Продолжить'), exact: true }).first().click();
        assert.equal(await speedOf(page), '2', 'pause keeps the explicit choice');
        report.layouts.push({ width, height, lang: ru ? 'ru' : 'en', phys, header, axe: audit, errors: await page.evaluate(() => window.__errors) });
      } finally { await ctx.close(); }
    }
    // The PR92 comparator (no execution selector) keeps its original court without the control.
    const { ctx, page } = await newPage(browser, { width: 393, height: 852, dpr: 1, reducedMotion: 'reduce' });
    try {
      await openCourt(page, route(candidate.url, { power: false }), false);
      assert.equal(await page.getByTestId('match-speed').count(), 0);
      report.comparatorWithoutControl = true;
    } finally { await ctx.close(); }
  }

  if (only.has('takeover')) {
    const { ctx, page } = await newPage(browser, { width: 393, height: 852, dpr: 2, reducedMotion: 'no-preference', recordVideo: { dir: OUT, size: { width: 393, height: 852 } } });
    const video = page.video();
    const steps = [];
    try {
      await openCourt(page, route(candidate.url), false);
      await setSpeed(page, 3);
      await waitLive(page);
      // 1. Deliberate movement: drag on the left of the court at 3x, during a live rally (not between points).
      let release;
      for (let attempt = 0; attempt < 8; attempt++) {
        await waitLive(page);
        const phase = await page.locator('main').getAttribute('data-phase');
        release = await touch(page, 0.25, 0.72, [[14, -10], [30, -20], [40, -26]]);
        await page.waitForTimeout(120);
        steps.push({ step: 'drag at 3x', phaseAtTouch: phase, speed: await speedOf(page), disabled: await page.getByTestId('match-speed').isDisabled(),
          authority: await page.locator('.live-practice-authority').getAttribute('aria-label'),
          cue: await page.locator('.live-practice-cue').textContent({ timeout: 500 }).catch(() => null),
          sticks: await page.locator('.live-practice-stick').evaluateAll(n => n.map(e => !e.hidden)),
          hit: await page.evaluate(([fx, fy]) => { const b = document.querySelector('[data-testid=live-practice-court]').getBoundingClientRect();
            const el = document.elementFromPoint(b.left + b.width * fx, b.top + b.height * fy); return el ? el.tagName + '.' + el.className : null; }, [0.25, 0.72]) });
        console.log('takeover attempt', JSON.stringify(steps.at(-1)));
        if (steps.at(-1).speed === '1') break;
        await release();
        await page.waitForTimeout(300);
      }
      assert.equal(steps.at(-1).speed, '1', 'drag restores 1x');
      assert.equal(steps.at(-1).disabled, true, 'acceleration refused while held');
      await page.waitForTimeout(800);
      await release();
      await page.waitForTimeout(1500);
      steps.push({ step: 'released', speed: await speedOf(page) });
      assert.equal(steps.at(-1).speed, '1', 'release does not re-accelerate');
      // 2. Explicit selection accelerates again once nothing manual is pending.
      await page.waitForFunction(() => !document.querySelector('[data-testid=match-speed]')?.disabled, null, { timeout: 10_000 });
      await setSpeed(page, 3);
      await waitLive(page);
      let attemptsBefore = 0;
      // 3. A racket-zone touch cancelled by the platform at 3x: back to 1x, no swing committed.
      for (let attempt = 0; attempt < 6; attempt++) {
        await waitLive(page);
        attemptsBefore = (await readCareer(page))?.interrupted?.checkpoint.attempts.length ?? 0;
        const phase = await page.locator('main').getAttribute('data-phase');
        const hit = await page.evaluate(() => { const b = document.querySelector('[data-testid=live-practice-court]').getBoundingClientRect();
          const el = document.elementFromPoint(b.left + b.width * 0.8, b.top + b.height * 0.72); return el ? el.tagName + '.' + el.className : null; });
        const cancel = await touch(page, 0.8, 0.72, [], 'touchCancel');
        await page.waitForTimeout(120);
        const held = await speedOf(page);
        await cancel();
        await page.waitForTimeout(120);
        steps.push({ step: 'racket touch cancelled at 3x', phaseAtTouch: phase, hit, speedWhileHeld: held, speed: await speedOf(page),
          sticks: await page.locator('.live-practice-stick').evaluateAll(n => n.map(e => !e.hidden)) });
        console.log('cancel attempt', JSON.stringify(steps.at(-1)));
        if (held === '1') break;
        await page.waitForTimeout(300);
      }
      assert.equal(steps.at(-1).speedWhileHeld, '1', 'racket touch restores 1x');
      assert.equal(steps.at(-1).speed, '1', 'cancellation does not re-accelerate');
      // Let the point finish so its inputs are in the checkpoint.
      await page.waitForFunction(n => {
        const phase = document.querySelector('main')?.dataset.phase;
        return phase === 'ended' || n === -1;
      }, attemptsBefore, { timeout: 120_000 });
      await page.waitForTimeout(500);
      const after = await readCareer(page);
      const attempt = after.interrupted?.checkpoint.attempts[attemptsBefore] ?? after.result?.record.attempts[attemptsBefore];
      const swings = attempt.inputs.filter(i => i.racket && 'swing' in i.racket);
      steps.push({ step: 'cancelled point recorded', inputs: attempt.inputs, swings: swings.length });
      assert.equal(swings.length, 0, 'no unintended swing after cancellation');
      // 4. Lifecycle: losing focus pauses, speed choice is kept and no input is stale on resume.
      await setSpeed(page, 2);
      await waitLive(page); // blur pauses a live or ready point only
      await page.evaluate(() => window.dispatchEvent(new Event('blur')));
      await page.waitForFunction(() => document.querySelector('main')?.dataset.phase === 'paused');
      steps.push({ step: 'blur pauses', phase: 'paused', speed: await speedOf(page) });
      assert.equal(steps.at(-1).speed, '2');
      assert.deepEqual(await page.evaluate(() => window.__errors), []);
      report.takeover = steps;
    } finally {
      await ctx.close();
      renameSync(await video.path(), join(OUT, 'takeover-3x-to-1x.webm'));
    }
  }

  if (only.has('video')) {
    report.videos = [];
    for (const speed of [1, 3]) {
      const { ctx, page } = await newPage(browser, { width: 393, height: 852, dpr: 2, reducedMotion: 'no-preference', recordVideo: { dir: OUT, size: { width: 393, height: 852 } } });
      const video = page.video();
      try {
        await openCourt(page, route(candidate.url), false);
        await setSpeed(page, speed);
        const startTick = Date.now();
        await page.waitForTimeout(12_000);
        report.videos.push({ speed, ms: Date.now() - startTick, phase: await page.locator('main').getAttribute('data-phase'), file: `auto-${speed}x.webm` });
      } finally {
        await ctx.close();
        renameSync(await video.path(), join(OUT, `auto-${speed}x.webm`));
      }
    }
  }

  if (only.has('career')) {
    // One complete accelerated set in real time: chosen once at 3x, never touched, settled exactly once, reloaded.
    report.career = [];
    for (const phys of (process.env.CAREER_PHYS ?? '1').split(',')) {
      const { ctx, page } = await newPage(browser, { width: 393, height: 852, dpr: 1, reducedMotion: 'reduce' });
      try {
        await page.clock.setFixedTime(1796800400000);
        await page.goto(route(candidate.url, { phys }));
        await page.getByTestId('candidate-seq').waitFor();
        const fresh = await readCareer(page);
        assert.equal(fresh?.claims ?? 0, 0);
        await openCourt(page, route(candidate.url, { phys }), false);
        await setSpeed(page, 3);
        const started = Date.now();
        const speeds = new Set();
        while (!await page.getByTestId('live-set-result').isVisible()) {
          speeds.add(await speedOf(page));
          const phase = await page.locator('main').getAttribute('data-phase');
          assert(phase !== 'error', await page.locator('main').innerText());
          assert(Date.now() - started < 600_000, 'set deadline');
          await page.waitForTimeout(1000);
        }
        const wallMs = Date.now() - started;
        await page.getByText('Result saved. Return to the test career.').waitFor({ timeout: 30_000 });
        await page.getByRole('link', { name: 'Back to club', exact: true }).click();
        await page.getByTestId('candidate-result').waitFor();
        const text = await page.getByTestId('candidate-result').innerText();
        const settled = await readCareer(page);
        assert.equal(settled.seq, 1);
        assert.equal(settled.claims, 1);
        assert.equal(settled.result.receipt.execution, 'racket-power-v1');
        assert.equal(settled.result.receipt.kernelVersion, 'live-kernel-power-v1-physical-v' + phys);
        const inputs = settled.result.record.attempts.flatMap(a => a.inputs).length;
        assert.equal(inputs, 0, 'Auto set: no player input');
        const simulatedSec = settled.result.record.attempts.reduce((s, a) => s + a.ticks, 0) / 60;
        await page.reload();
        await page.getByTestId('candidate-result').waitFor();
        assert.equal(await page.getByTestId('candidate-result').innerText(), text);
        const reloaded = await readCareer(page);
        assert.equal(reloaded.claims, 1);
        assert.equal(reloaded.rev, settled.rev);
        assert.deepEqual(reloaded.result.receipt, settled.result.receipt);
        report.career.push({ phys, wallMs, simulatedSec: +simulatedSec.toFixed(1), speedup: +(simulatedSec * 1000 / wallMs).toFixed(2), speedsSeen: [...speeds],
          attempts: settled.result.record.attempts.length, outcome: settled.result.record.outcome, receipt: settled.result.receipt, xpGain: settled.xp - fresh.xp,
          claimsAfterReload: reloaded.claims, text, errors: await page.evaluate(() => window.__errors) });
        await page.screenshot({ path: join(OUT, `career-settled-phys${phys}.png`) });
      } finally { await ctx.close(); }
    }
  }

  if (only.has('perf')) {
    report.performance = [];
    const variants = [['candidate', candidate.url, 1], ['candidate', candidate.url, 3]];
    if (baseline) variants.unshift(['pr93', baseline.url, 1]);
    for (let trial = 0; trial < 3; trial++) for (const [variant, base, speed] of trial % 2 ? [...variants].reverse() : variants) {
      const { ctx, page } = await newPage(browser, { dpr: 2, reducedMotion: 'reduce' });
      try {
        const c = await cdp(page);
        await openCourt(page, route(base), false);
        if (speed > 1) await setSpeed(page, speed);
        await waitLive(page);
        const since = await page.evaluate(() => performance.now());
        const intervals = await page.evaluate(() => new Promise(resolve => {
          const frames = [];
          function sample(t) { frames.push(t); if (frames.length > 180) resolve(frames.slice(1).map((time, i) => time - frames[i])); else requestAnimationFrame(sample); }
          requestAnimationFrame(sample);
        }));
        const sorted = intervals.sort((a, b) => a - b);
        report.performance.push({ variant, speed, trial, frameP50: +sorted[89].toFixed(2), frameP95: +sorted[170].toFixed(2), frameMax: +sorted.at(-1).toFixed(2),
          longTasks: await longTasks(page, since), errors: await page.evaluate(() => window.__errors) });
        void c;
      } finally { await ctx.close(); }
    }
  }
  save('wave6a-pacing.json', report);
} finally {
  save('wave6a-pacing.json', report);
  await browser.close();
  await Promise.all([candidate, baseline].filter(Boolean).map(({ server }) => new Promise(resolve => server.close(resolve))));
}
