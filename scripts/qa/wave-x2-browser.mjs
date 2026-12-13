// Wave X.2 browser proof: disposable Chromium profiles, localhost static hosts, real rAF on court.
// Env: DIST (candidate), BASE_DIST (PR99 Wave X.1, optional), PR98_DIST (optional), OUT, PADEL_BROWSER_ROOT,
//      CANDIDATE_SHA, STEPS (comma list: shots,journey,earned,perf), FIXTURE (earned save row JSON for "earned").
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';
import { chromium, serve, newPage, cdp, metrics, canvasBytes, longTasks, netLog, summarize, save, OUT } from './browser-helpers.mjs';

const require = createRequire(join(process.env.PADEL_BROWSER_ROOT ?? process.cwd(), 'package.json'));
let axe = null;
try { axe = require('axe-core'); } catch { /* optional */ }
const only = new Set((process.env.STEPS ?? 'shots,journey').split(','));
const hosts = { x2: await serve(process.env.DIST) };
if (process.env.BASE_DIST) hosts.x1 = await serve(process.env.BASE_DIST);
if (process.env.PR98_DIST) hosts.pr98 = await serve(process.env.PR98_DIST);
const browser = await chromium.launch();
const fixedTime = 1796800400007;
const DB = 'padel_wave9_unified_career_v1';
const report = { sha: process.env.CANDIDATE_SHA, browser: browser.version(), fixedTime, steps: [...only] };
const route = (variant, ru) => {
  const host = hosts[variant === 'x1' ? (hosts.x1 ? 'x1' : 'x2') : variant === 'pr98' ? (hosts.pr98 ? 'pr98' : 'x2') : 'x2'].url;
  const ux = variant === 'x2' ? '&ux=wave-x2' : variant === 'x1' ? '&ux=wave-x' : '';
  return host + '/career/live?proof=1&fx=0' + ux + (ru ? '&lang=ru' : '');
};

async function persisted(page) {
  return page.evaluate(name => new Promise((resolve, reject) => {
    const request = indexedDB.open(name);
    request.onupgradeneeded = () => request.transaction.abort();
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction(['career', 'claims'], 'readonly');
      const rows = tx.objectStore('career').getAll();
      const claims = tx.objectStore('claims').getAll();
      tx.oncomplete = () => { db.close(); resolve({ rows: rows.result, claims: claims.result }); };
      tx.onerror = () => reject(tx.error);
    };
  }), DB);
}
const envelope = data => JSON.parse(JSON.parse(data.rows[0].payload).payload);
const delta = data => JSON.parse(JSON.parse(envelope(data).delta).payload);
async function inject(page, row) { // writes a genuinely earned save row produced by the real engine write path
  await page.evaluate(([name, row]) => new Promise((resolve, reject) => {
    const request = indexedDB.open(name);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction(['career', 'claims'], 'readwrite');
      tx.objectStore('career').clear(); tx.objectStore('claims').clear();
      tx.objectStore('career').put(row);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => reject(tx.error);
    };
  }), [DB, row]);
}
async function shot(page, name) { if (OUT) await page.screenshot({ path: join(OUT, name + '.png') }); }
async function fit(page) {
  return page.evaluate(() => {
    const w = document.documentElement.clientWidth;
    const small = [...document.querySelectorAll('button, a, [role=radio], summary, input')].filter(el => {
      const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && (r.height < 40 || r.width < 40);
    }).map(el => (el.dataset.testid || el.textContent.trim().slice(0, 20)) + ':' + Math.round(el.getBoundingClientRect().width) + 'x' + Math.round(el.getBoundingClientRect().height));
    return { width: w, scrollWidth: document.documentElement.scrollWidth, overflow: document.documentElement.scrollWidth > w, smallTargets: small.slice(0, 12) };
  });
}
async function audit(page) {
  if (!axe) return null;
  await page.addScriptTag({ content: axe.source });
  return page.evaluate(async () => (await window.axe.run(document, { runOnly: ['button-name', 'link-name', 'aria-valid-attr-value', 'color-contrast', 'image-alt'] }))
    .violations.map(v => v.id + ':' + v.nodes.length + ':' + v.nodes.slice(0, 3).map(n => n.target.join(' ')).join('|')));
}
const ready = page => page.getByTestId('unified-career').waitFor({ timeout: 20_000 });
// Fully visible and not hidden under the fixed bottom tab dock.
const inView = (page, id) => page.getByTestId(id).evaluate(el => {
  const r = el.getBoundingClientRect(); const dock = document.querySelector('.x2-dock, nav[class*=dock]')?.getBoundingClientRect();
  const limit = dock && dock.top > 0 ? Math.min(innerHeight, dock.top) : innerHeight;
  return r.top >= 0 && r.bottom <= limit + 0.5 && r.width > 0;
});
async function tab(page, id) { await page.getByTestId('wx-tab-' + id).click(); await page.waitForTimeout(150); }

try {
  if (only.has('shots')) {
    report.shots = [];
    for (const [w, h, ru] of [[393, 852, false], [320, 568, true], [393, 852, true], [320, 568, false]]) {
      for (const variant of ['x2', 'x1', 'pr98']) {
        if (variant !== 'x2' && !(w === 393 && !ru) && !(w === 320 && ru)) continue;
        const { ctx, page, log } = await newPage(browser, { width: w, height: h, dpr: 2, reducedMotion: 'reduce' });
        const tag = `${w}-${ru ? 'ru' : 'en'}`;
        try {
          await page.clock.setFixedTime(fixedTime);
          await page.goto(route(variant, ru));
          await ready(page);
          await page.waitForTimeout(600);
          await shot(page, `${variant}-home-${tag}`);
          const entry = { variant, tag, home: await fit(page) };
          if (variant === 'x2') {
            entry.playAboveFold = await inView(page, 'wx-home-play');
            entry.axeHome = await audit(page);
            for (const [t, sub] of [['athlete', 'equipment'], ['athlete', 'training'], ['athlete', 'partner'], ['matchday'], ['career']]) {
              await tab(page, t);
              if (sub) { await page.getByTestId('wx-subtab-' + sub).click(); await page.waitForTimeout(150); }
              await page.evaluate(() => window.scrollTo(0, 0));
              await shot(page, `x2-${sub ?? t}-${tag}`);
              entry[sub ?? t] = await fit(page);
              if (t === 'matchday') entry.matchdayPlayInView = await inView(page, 'wx-play-now');
              if (w === 393 && !ru) entry['axe-' + (sub ?? t)] = await audit(page);
            }
            await tab(page, 'home');
          }
          entry.errors = await page.evaluate(() => window.__errors);
          entry.console = log.console.slice(0, 5);
          report.shots.push(entry);
        } finally { await ctx.close(); }
      }
    }
    console.log('shots done');
  }

  if (only.has('journey')) {
    const { ctx, page, log } = await newPage(browser, { width: 393, height: 852, dpr: 2, reducedMotion: 'reduce' });
    page.setDefaultTimeout(20_000);
    const live = page.locator('main.live-practice');
    const j = report.journey = {};
    try {
      await page.clock.setFixedTime(fixedTime);
      await page.goto(route('x2', false));
      await ready(page);
      // Taps from Home to a running live set.
      let taps = 0;
      await page.getByTestId('wx-home-play').click(); taps++;
      await page.waitForFunction(() => ['ready', 'live'].includes(document.querySelector('main.live-practice')?.dataset.phase ?? ''), null, { timeout: 20_000 });
      j.tapsHomeToLiveCourt = taps;
      const prepared = delta(await persisted(page));
      j.preparedRival = prepared.draft?.rivalName;
      await page.waitForFunction(() => document.querySelector('main.live-practice')?.dataset.phase === 'live', null, { timeout: 30_000 });
      await page.waitForTimeout(1200);
      await shot(page, 'x2-live-auto-393-en');
      j.liveFit = await fit(page);
      j.equipmentOnCourt = await live.getAttribute('data-equipment');
      // Interrupted-match recovery: reload mid-set, the prepared set resumes.
      await page.waitForTimeout(4000);
      let interrupted;
      for (let i = 0; i < 80; i++) { interrupted = envelope(await persisted(page)).interrupted; if (interrupted?.checkpoint?.attempts?.length) break; await page.waitForTimeout(250); }
      j.attemptsBeforeReload = interrupted?.checkpoint?.attempts?.length ?? 0;
      await page.setViewportSize({ width: 320, height: 568 });
      await page.goto(route('x2', true));
      await ready(page);
      await page.waitForTimeout(500);
      await shot(page, 'x2-resume-matchday-320-ru');
      j.resumeFit = await fit(page);
      j.resumeButtonInView = await inView(page, 'wx-play-live');
      await page.getByTestId('wx-play-live').click();
      await page.waitForFunction(() => document.querySelector('main.live-practice')?.dataset.phase === 'live', null, { timeout: 30_000 });
      const resumed = envelope(await persisted(page)).interrupted;
      j.resumedKeepsAttempts = JSON.stringify(resumed.checkpoint.attempts.slice(0, j.attemptsBeforeReload)) === JSON.stringify(interrupted.checkpoint.attempts);
      const speed = page.getByTestId('match-speed');
      for (let i = 0; i < 3 && await live.getAttribute('data-speed') !== '3'; i++) await speed.click();
      const t0 = Date.now();
      await page.getByTestId('live-set-result').waitFor({ timeout: 420_000 });
      j.setDurationAt3xMs = Date.now() - t0;
      await live.getByRole('button', { name: 'Посмотреть награду' }).click({ timeout: 25_000 });
      await page.getByTestId('unified-result').waitFor();
      await page.waitForTimeout(700);
      await shot(page, 'x2-reward-live-320-ru');
      j.rewardFit = await fit(page);
      const settled = await persisted(page);
      const d = delta(settled);
      j.outcome = await page.getByTestId('unified-result').getAttribute('data-outcome');
      j.claims = settled.claims.map(c => c.state);
      j.matchSeq = d.matchSeq;
      j.owned = d.archive?.owned;
      j.rewardPrimary = await page.locator('.x2-sheet .x2-cta').first().getAttribute('data-testid');
      j.hasEquip = await page.getByTestId('wx-reward-equip').count();
      if (j.hasEquip) {
        await page.getByTestId('wx-reward-equip').click();
        await page.waitForTimeout(400);
        await shot(page, 'x2-equipped-after-reward-320-ru');
        j.equippedAfter = delta(await persisted(page)).archive.equipped;
      }
      await page.reload();
      await ready(page);
      const again = await persisted(page);
      j.reloadSameSeq = delta(again).matchSeq === d.matchSeq;
      j.reloadClaims = again.claims.map(c => c.state);
      j.errors = await page.evaluate(() => window.__errors);
      j.console = log.console.slice(0, 8);
    } finally { await ctx.close(); }
    console.log('journey done', JSON.stringify(report.journey));
  }

  if (only.has('earned') && process.env.FIXTURE) {
    report.earned = {};
    for (const [kind, file] of [['affordable', process.env.FIXTURE], ['deep', process.env.FIXTURE_DEEP]]) {
    if (!file) continue;
    const row = JSON.parse(readFileSync(file, 'utf8'));
    const e = report.earned[kind] = {};
    for (const [w, h, ru] of [[393, 852, false], [320, 568, true]]) {
      const { ctx, page } = await newPage(browser, { width: w, height: h, dpr: 2, reducedMotion: 'reduce' });
      const tag = `${kind}-${w}-${ru ? 'ru' : 'en'}`;
      try {
        await page.clock.setFixedTime(Date.now());
        await page.goto(route('x2', ru));
        await ready(page);
        await inject(page, row);
        await page.reload();
        await ready(page);
        await page.waitForTimeout(600);
        const before = delta(await persisted(page));
        e['before-' + tag] = { matchSeq: before.matchSeq, cleared: before.cleared, ppHalf: before.archive.ppHalf, owned: before.archive.owned, equipped: before.archive.equipped };
        await shot(page, `x2-earned-home-${tag}`);
        for (const t of ['matchday', 'career']) { await tab(page, t); await shot(page, `x2-earned-${t}-${tag}`); }
        await tab(page, 'athlete');
        await page.getByTestId('wx-subtab-equipment').click();
        await shot(page, `x2-earned-equipment-${tag}`);
        if (w === 393 && kind === 'affordable') {
          await page.getByTestId('wx-buy-case').click();
          await page.waitForTimeout(800);
          const after = delta(await persisted(page));
          const fresh = after.archive.owned.filter(id => !before.archive.owned.includes(id));
          e.bought = fresh; e.ppAfterHalf = after.archive.ppHalf;
          await shot(page, `x2-earned-bought-${tag}`);
          if (fresh[0]) await page.getByTestId('wx-slot-' + fresh[0].split(':')[1]).click();
          await page.waitForTimeout(200);
          const equipButton = page.getByTestId('wx-equip-' + fresh[0]);
          if (await equipButton.count()) { await equipButton.click(); await page.waitForTimeout(400); }
          e.equippedAfterBuy = delta(await persisted(page)).archive.equipped;
          const visible = (delta(await persisted(page)).archive.owned).find(id => ['racket', 'jersey', 'overgrip', 'wristband'].includes(id.split(':')[1]));
          if (visible) {
            await page.getByTestId('wx-slot-' + visible.split(':')[1]).click();
            await page.waitForTimeout(200);
            const b = page.getByTestId('wx-equip-' + visible);
            if (await b.count() && await b.isEnabled()) { await b.click(); await page.waitForTimeout(400); }
            e.courtVisibleEquipped = visible;
          }
          e.equippedFinal = delta(await persisted(page)).archive.equipped;
          await shot(page, `x2-earned-equipped-${tag}`);
          await tab(page, 'home');
          await page.getByTestId('wx-home-play').click();
          await page.waitForFunction(() => document.querySelector('main.live-practice')?.dataset.phase === 'live', null, { timeout: 30_000 });
          await page.waitForTimeout(1200);
          e.courtEquipment = await page.locator('main.live-practice').getAttribute('data-equipment');
          await shot(page, `x2-earned-live-${tag}`);
        }
        e['errors-' + tag] = await page.evaluate(() => window.__errors);
      } finally { await ctx.close(); }
    }
    }
    console.log('earned done', JSON.stringify(report.earned));
  }

  if (only.has('perf')) {
    report.perf = {};
    for (const variant of ['x1', 'x2']) {
      const { ctx, page } = await newPage(browser, { width: 393, height: 852, dpr: 3, reducedMotion: 'no-preference' });
      try {
        const s = await cdp(page, { cpu: 4 });
        const net = await netLog(page, s);
        const t0 = Date.now();
        await page.goto(route(variant, false));
        await ready(page);
        await page.waitForLoadState('networkidle');
        const load = { readyMs: Date.now() - t0, ...summarize(net.since(t0)) };
        const m0 = await metrics(s);
        const tabs = [];
        for (const t of ['athlete', 'matchday', 'career', 'home']) {
          const a = Date.now(); await page.getByTestId('wx-tab-' + t).click({ timeout: 3000 }).catch(() => tabs.push(t + ':missing')); await page.waitForTimeout(400); tabs.push(t + ':' + (Date.now() - a));
        }
        const frames = await page.evaluate(() => new Promise(done => { const ts = []; let n = 0; const f = t => { ts.push(t); if (++n < 240) requestAnimationFrame(f); else done(ts); }; requestAnimationFrame(f); }));
        const gaps = frames.slice(1).map((t, i) => t - frames[i]).sort((a, b) => a - b);
        const m1 = await metrics(s);
        report.perf[variant] = { load, tabs, homeFrames: { n: gaps.length, p50: +gaps[gaps.length >> 1].toFixed(1), p95: +gaps[Math.floor(gaps.length * 0.95)].toFixed(1), max: +gaps.at(-1).toFixed(1) },
          heapMB: +(m1.JSHeapUsedSize / 1048576).toFixed(1), domNodes: m1.Nodes, layoutMs: Math.round((m1.LayoutDuration - m0.LayoutDuration) * 1000),
          canvas: await canvasBytes(page, s), longTasks: await longTasks(page) };
        // Live set frames at 4x CPU throttle (not a phone measurement).
        await page.getByTestId('wx-home-play').click({ timeout: 3000 }).catch(() => {});
        await page.waitForFunction(() => document.querySelector('main.live-practice')?.dataset.phase === 'live', null, { timeout: 30_000 }).catch(() => {});
        if (await page.locator('main.live-practice').count()) {
          const lf = await page.evaluate(() => new Promise(done => { const ts = []; let n = 0; const f = t => { ts.push(t); if (++n < 600) requestAnimationFrame(f); else done(ts); }; requestAnimationFrame(f); }));
          const lg = lf.slice(1).map((t, i) => t - lf[i]).sort((a, b) => a - b);
          const m2 = await metrics(s);
          report.perf[variant].liveFrames = { n: lg.length, p50: +lg[lg.length >> 1].toFixed(1), p95: +lg[Math.floor(lg.length * 0.95)].toFixed(1), max: +lg.at(-1).toFixed(1), over33: lg.filter(g => g > 33.4).length };
          report.perf[variant].liveHeapMB = +(m2.JSHeapUsedSize / 1048576).toFixed(1);
        } else report.perf[variant].liveFrames = 'live court not reached (variant needs a prepare step)';
      } finally { await ctx.close(); }
    }
    console.log('perf done', JSON.stringify(report.perf));
  }
  if (OUT) save('wave-x2-browser.json', report);
} finally {
  await browser.close();
  for (const h of Object.values(hosts)) await new Promise(r => h.server.close(r));
}
