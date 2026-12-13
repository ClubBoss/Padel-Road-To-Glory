// Wave X.3 English-first browser proof & matched PR100 comparator harness.
// Env: DIST (Wave X.3 candidate), PR100_DIST (exact adcc7af PR100 build), OUT, PADEL_BROWSER_ROOT,
//      CANDIDATE_SHA, STEPS (shots,journey,earned,perf), FIXTURE (earned-visual JSON), FIXTURE_ALT (optional).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { canvasBytes, cdp, chromium, longTasks, metrics, netLog, newPage, OUT, save, serve, summarize } from './browser-helpers.mjs';

const require = createRequire(join(process.env.PADEL_BROWSER_ROOT ?? process.cwd(), 'package.json'));
let axe = null;
try { axe = require('axe-core'); } catch { /* optional */ }

const only = new Set((process.env.STEPS ?? 'shots,earned,journey,perf').split(','));
const hosts = { x3: await serve(process.env.DIST) };
hosts.pr100 = process.env.PR100_DIST ? await serve(process.env.PR100_DIST) : hosts.x3;

const browser = await chromium.launch();
const fixedTime = 1796800400007;
const DB = 'padel_wave9_unified_career_v1';
const report = {
  sha: process.env.CANDIDATE_SHA,
  pr100BaselineSha: 'adcc7af1bdb35f75353fc0eee9253dd544580fce',
  browser: browser.version(),
  fixedTime,
  steps: [...only],
};

const route = variant => {
  if (variant === 'x3') return `${hosts.x3.url}/career/live?proof=1&fx=0&ux=wave-x3`;
  if (variant === 'pr100') return `${hosts.pr100.url}/career/live?proof=1&fx=0&ux=wave-x2`;
  if (variant === 'x1') return `${hosts.pr100.url}/career/live?proof=1&fx=0&ux=wave-x`;
  return `${hosts.pr100.url}/career/live?proof=1&fx=0`;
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

async function inject(page, row) {
  await page.evaluate(([name, row]) => new Promise((resolve, reject) => {
    const request = indexedDB.open(name);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction(['career', 'claims'], 'readwrite');
      tx.objectStore('career').clear();
      tx.objectStore('claims').clear();
      tx.objectStore('career').put(row);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => reject(tx.error);
    };
  }), [DB, row]);
}

async function shot(page, name) {
  if (OUT) await page.screenshot({ path: join(OUT, `${name}.png`) });
}

async function fit(page) {
  return page.evaluate(() => {
    const w = document.documentElement.clientWidth;
    const small = [...document.querySelectorAll('button, a, [role=radio], summary, input')].filter(el => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && (r.height < 40 || r.width < 40);
    }).map(el => `${el.dataset.testid || el.textContent.trim().slice(0, 20)}:${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`);
    return {
      width: w,
      scrollWidth: document.documentElement.scrollWidth,
      overflow: document.documentElement.scrollWidth > w,
      smallTargets: small.slice(0, 12),
    };
  });
}

async function audit(page) {
  if (!axe) return null;
  await page.addScriptTag({ content: axe.source });
  return page.evaluate(async () => (await window.axe.run(document, {
    runOnly: ['button-name', 'link-name', 'aria-valid-attr-value', 'color-contrast', 'image-alt'],
  })).violations.map(v => `${v.id}:${v.nodes.length}:${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join('|')}`));
}

const ready = page => page.getByTestId('unified-career').waitFor({ timeout: 20_000 });
const inView = (page, id) => page.getByTestId(id).evaluate(el => {
  const r = el.getBoundingClientRect();
  const dock = document.querySelector('.x2-dock, nav[class*=dock]')?.getBoundingClientRect();
  const limit = dock && dock.top > 0 ? Math.min(innerHeight, dock.top) : innerHeight;
  return r.top >= 0 && r.bottom <= limit + 0.5 && r.width > 0;
});
async function tab(page, id) {
  await page.getByTestId(`wx-tab-${id}`).click();
  await page.waitForTimeout(180);
}

const median = nums => {
  const s = [...nums].sort((a, b) => a - b);
  return s[s.length >> 1];
};

try {
  if (only.has('shots')) {
    report.shots = [];
    for (const [w, h] of [[393, 852], [320, 568]]) {
      const tag = `${w}-en`;
      for (const variant of ['x3', 'pr100', 'x1']) {
        const { ctx, page, log } = await newPage(browser, { width: w, height: h, dpr: 2, reducedMotion: 'reduce' });
        try {
          await page.clock.setFixedTime(fixedTime);
          await page.goto(route(variant));
          await ready(page);
          await page.waitForTimeout(650);
          await shot(page, `${variant}-home-${tag}`);
          const entry = { variant, tag, home: await fit(page) };

          if (variant === 'x3' || variant === 'pr100') {
            entry.playAboveFold = await inView(page, 'wx-home-play');
            if (variant === 'x3') entry.axeHome = await audit(page);
            for (const [t, sub] of [['athlete', 'equipment'], ['athlete', 'training'], ['athlete', 'partner'], ['matchday'], ['career']]) {
              await tab(page, t);
              if (sub) {
                await page.getByTestId(`wx-subtab-${sub}`).click();
                await page.waitForTimeout(180);
              }
              await page.evaluate(() => window.scrollTo(0, 0));
              await page.waitForTimeout(220);
              await shot(page, `${variant}-${sub ?? t}-${tag}`);
              entry[sub ?? t] = await fit(page);
              if (t === 'matchday') {
                entry.matchdayPlayInView = await inView(page, 'wx-play-now');
                if (variant === 'x3') {
                  entry['axe-matchday'] = await audit(page);
                  // Also verify neutral crest fallback when selecting Nora & Sam (unauthored rival pair)
                  const noraBtn = page.getByTestId('wx-rival-Nora & Sam');
                  if (await noraBtn.count()) {
                    await noraBtn.click();
                    await page.waitForTimeout(150);
                    entry.noraCrestKind = await page.getByTestId('wx-rival-art').getAttribute('data-art');
                    await shot(page, `x3-matchday-crest-fallback-${tag}`);
                    await page.getByTestId('wx-rival-Mia & Leo').click();
                    await page.waitForTimeout(120);
                  }
                }
              } else if (variant === 'x3') {
                entry[`axe-${sub ?? t}`] = await audit(page);
              }
            }
            await tab(page, 'home');
          } else if (variant === 'x1') {
            // Capture strongest X.1 Equipment and Matchday comparators
            await page.getByTestId('wx-tab-athlete').click();
            await page.waitForTimeout(300);
            await shot(page, `x1-equipment-${tag}`);
            await page.getByTestId('wx-tab-matchday').click();
            await page.waitForTimeout(300);
            await shot(page, `x1-matchday-${tag}`);
          }

          entry.errors = await page.evaluate(() => window.__errors);
          entry.console = log.console.slice(0, 5);
          report.shots.push(entry);
        } finally {
          await ctx.close();
        }
      }
    }
    console.log('shots done');
  }

  if (only.has('earned') && process.env.FIXTURE) {
    const row = JSON.parse(readFileSync(process.env.FIXTURE, 'utf8'));
    report.earned = {};
    for (const variant of ['x3', 'pr100']) {
      for (const [w, h] of [[393, 852], [320, 568]]) {
        if (variant === 'pr100' && w === 320) continue; // 393 EN comparator for PR100 earned state
        const tag = `${w}-en`;
        const { ctx, page } = await newPage(browser, { width: w, height: h, dpr: 2, reducedMotion: 'reduce' });
        const key = `${variant}-${tag}`;
        const e = (report.earned[key] = {});
        try {
          await page.clock.setFixedTime(Date.now());
          await page.goto(route(variant));
          await ready(page);
          await inject(page, row);
          await page.reload();
          await ready(page);
          await page.waitForTimeout(500);

          const before = delta(await persisted(page));
          e.before = {
            matchSeq: before.matchSeq,
            cleared: before.cleared,
            ppHalf: before.archive.ppHalf,
            owned: before.archive.owned,
            equipped: before.archive.equipped,
            cashCents: before.athlete.economy.cashCents,
          };

          // Open Equipment, buy earned Sport Case if affordable, and equip all earned visual items
          await tab(page, 'athlete');
          await page.getByTestId('wx-subtab-equipment').click();
          await page.waitForTimeout(300);
          await shot(page, `${variant}-earned-before-equip-${tag}`);

          const buyBtn = page.getByTestId('wx-buy-case');
          if (await buyBtn.isEnabled()) {
            await buyBtn.click();
            await page.waitForTimeout(500);
          }

          const mid = delta(await persisted(page));
          for (const targetSlot of ['racket', 'jersey', 'overgrip', 'wristband']) {
            const candidate = mid.archive.owned.find(id => id.split(':')[1] === targetSlot);
            if (!candidate) continue;
            await page.getByTestId(`wx-slot-${targetSlot}`).click();
            await page.waitForTimeout(160);
            const eqBtn = page.getByTestId(`wx-equip-${candidate}`);
            if (await eqBtn.count() && await eqBtn.isEnabled()) {
              await eqBtn.click();
              await page.waitForTimeout(240);
            }
          }
          // Focus racket slot for clear comparison screenshot, then jersey slot
          await page.getByTestId('wx-slot-racket').click();
          await page.waitForTimeout(300);
          await page.evaluate(() => window.scrollTo(0, 0));
          await shot(page, `${variant}-earned-equipment-racket-${tag}`);

          await page.getByTestId('wx-slot-jersey').click();
          await page.waitForTimeout(250);
          await page.evaluate(() => window.scrollTo(0, 0));
          await shot(page, `${variant}-earned-equipment-jersey-${tag}`);

          // Verify stats-only honesty on shorts slot
          await page.getByTestId('wx-slot-shorts').click();
          await page.waitForTimeout(150);
          e.shortsHonestyText = await page.getByTestId('wx-slot-honesty').textContent();

          const after = delta(await persisted(page));
          e.equippedAfter = after.archive.equipped;
          e.heroAttrs = await page.getByTestId('wx-hero-athlete').evaluate(el => ({
            racket: el.dataset.racket,
            jersey: el.dataset.jersey,
            overgrip: el.dataset.overgrip,
            wristband: el.dataset.wristband,
            canvasW: el.width,
            canvasH: el.height,
          }));

          // Return to Spatial Home and capture earned gear on independent Home Alex
          await tab(page, 'home');
          await page.waitForTimeout(400);
          await shot(page, `${variant}-earned-home-${tag}`);
          e.homeHeroAttrs = await page.getByTestId('wx-room-athlete').evaluate(el => ({
            racket: el.dataset.racket,
            jersey: el.dataset.jersey,
            overgrip: el.dataset.overgrip,
            wristband: el.dataset.wristband,
          }));

          // On x3 393 EN, verify all 4 housing tiers with earned cash & capture live court with earned gear!
          if (variant === 'x3' && w === 393) {
            e.housingTiersVerified = [0];
            for (let nextTier = 1; nextTier <= 3; nextTier++) {
              const upBtn = page.getByTestId('wx-upgrade-home');
              if (await upBtn.count() && await upBtn.isEnabled()) {
                await upBtn.click();
                await page.waitForTimeout(350);
                const actualTier = Number(await page.getByTestId('wx-living-room').getAttribute('data-housing-tier'));
                e.housingTiersVerified.push(actualTier);
                await shot(page, `x3-earned-home-tier-${actualTier}-393-en`);
              }
            }

            // Launch live court directly via 1-tap Play Set on Home to prove earned equipment on court!
            await page.getByTestId('wx-home-play').click();
            await page.waitForFunction(() => document.querySelector('main.live-practice')?.dataset.phase === 'live', null, { timeout: 30_000 });
            await page.waitForTimeout(1200);
            e.courtEquipment = await page.locator('main.live-practice').getAttribute('data-equipment');
            await shot(page, 'x3-earned-live-court-393-en');
          }
          e.errors = await page.evaluate(() => window.__errors);
        } finally {
          await ctx.close();
        }
      }
    }
    console.log('earned done', JSON.stringify(report.earned));
  }

  if (only.has('journey')) {
    const { ctx, page, log } = await newPage(browser, { width: 393, height: 852, dpr: 2, reducedMotion: 'reduce' });
    page.setDefaultTimeout(20_000);
    const live = page.locator('main.live-practice');
    const j = (report.journey = {});
    try {
      await page.clock.setFixedTime(fixedTime);
      await page.goto(route('x3'));
      await ready(page);

      let taps = 0;
      await page.getByTestId('wx-home-play').click();
      taps++;
      await page.waitForFunction(() => ['ready', 'live'].includes(document.querySelector('main.live-practice')?.dataset.phase ?? ''), null, { timeout: 20_000 });
      j.tapsHomeToLiveCourt = taps;
      const prepared = delta(await persisted(page));
      j.preparedRival = prepared.draft?.rivalName;

      await page.waitForFunction(() => document.querySelector('main.live-practice')?.dataset.phase === 'live', null, { timeout: 30_000 });
      await page.waitForTimeout(1200);
      await shot(page, 'x3-starter-live-court-393-en');
      j.starterEquipmentOnCourt = await live.getAttribute('data-equipment');

      // Interrupted-match checkpoint reload recovery at 320px EN
      await page.waitForTimeout(4000);
      let interrupted;
      for (let i = 0; i < 80; i++) {
        interrupted = envelope(await persisted(page)).interrupted;
        if (interrupted?.checkpoint?.attempts?.length) break;
        await page.waitForTimeout(250);
      }
      j.attemptsBeforeReload = interrupted?.checkpoint?.attempts?.length ?? 0;

      await page.setViewportSize({ width: 320, height: 568 });
      await page.goto(route('x3'));
      await ready(page);
      await page.waitForTimeout(500);
      await shot(page, 'x3-resume-matchday-320-en');
      j.resumeFit320 = await fit(page);
      j.resumeButtonInView320 = await inView(page, 'wx-play-live');

      await page.getByTestId('wx-play-live').click();
      await page.waitForFunction(() => document.querySelector('main.live-practice')?.dataset.phase === 'live', null, { timeout: 30_000 });
      const resumed = envelope(await persisted(page)).interrupted;
      j.resumedKeepsAttempts =
        JSON.stringify(resumed.checkpoint.attempts.slice(0, j.attemptsBeforeReload)) ===
        JSON.stringify(interrupted.checkpoint.attempts);

      const speed = page.getByTestId('match-speed');
      for (let i = 0; i < 3 && (await live.getAttribute('data-speed')) !== '3'; i++) await speed.click();
      await page.getByTestId('live-set-result').waitFor({ timeout: 420_000 });
      await live.getByRole('button', { name: 'View reward' }).click({ timeout: 25_000 });
      await page.getByTestId('unified-result').waitFor();
      await page.waitForTimeout(600);
      await shot(page, 'x3-reward-live-320-en');
      j.rewardFit320 = await fit(page);

      await page.setViewportSize({ width: 393, height: 852 });
      await page.waitForTimeout(250);
      await shot(page, 'x3-reward-live-393-en');

      const settled = await persisted(page);
      const d = delta(settled);
      j.outcome = await page.getByTestId('unified-result').getAttribute('data-outcome');
      j.claims = settled.claims.map(c => c.state);
      j.matchSeq = d.matchSeq;
      j.owned = d.archive?.owned;
      j.rewardIconSrc = await page.locator('[data-testid="wx-reward-item"] img').first().getAttribute('src');
      j.hasEquip = await page.getByTestId('wx-reward-equip').count();
      if (j.hasEquip) {
        await page.getByTestId('wx-reward-equip').click();
        await page.waitForTimeout(450);
        await shot(page, 'x3-equipped-after-reward-393-en');
        j.equippedAfterReward = delta(await persisted(page)).archive.equipped;
      }

      await page.reload();
      await ready(page);
      const again = await persisted(page);
      j.reloadSameSeq = delta(again).matchSeq === d.matchSeq;
      j.reloadClaims = again.claims.map(c => c.state);
      j.errors = await page.evaluate(() => window.__errors);
      j.console = log.console.slice(0, 8);
      assert.equal(j.errors.length, 0);
    } finally {
      await ctx.close();
    }
    console.log('journey done', JSON.stringify(report.journey));
  }

  if (only.has('perf')) {
    // 3 interleaved back-to-back matched trials: exact PR100 HEAD vs Wave X.3
    const trials = { pr100: [], x3: [] };
    for (let run = 0; run < 3; run++) {
      for (const variant of run % 2 === 0 ? ['pr100', 'x3'] : ['x3', 'pr100']) {
        const { ctx, page } = await newPage(browser, { width: 393, height: 852, dpr: 3, reducedMotion: 'no-preference' });
        try {
          const s = await cdp(page, { cpu: 4 });
          const net = await netLog(page, s);
          const t0 = Date.now();
          await page.goto(route(variant));
          await ready(page);
          await page.waitForLoadState('networkidle');
          const load = { readyMs: Date.now() - t0, ...summarize(net.since(t0)) };

          // Measure Matchday open extra wire & decoded image bytes
          const tMatch = Date.now();
          await page.getByTestId('wx-tab-matchday').click();
          await page.waitForLoadState('networkidle');
          await page.waitForTimeout(250);
          const matchdayNet = summarize(net.since(tMatch));
          const matchdayDecodedBytes = await page.evaluate(() =>
            [...document.querySelectorAll('.x2-faceoff img')].reduce(
              (sum, img) => sum + (img.naturalWidth || 0) * (img.naturalHeight || 0) * 4,
              0,
            ),
          );

          await page.getByTestId('wx-tab-home').click();
          await page.waitForTimeout(200);

          const m0 = await metrics(s);
          const tabs = {};
          for (const t of ['athlete', 'matchday', 'career', 'home']) {
            const a = Date.now();
            await page.getByTestId(`wx-tab-${t}`).click({ timeout: 3000 });
            await page.waitForTimeout(400);
            tabs[t] = Date.now() - a;
          }

          const trialEntry = {
            run: run + 1,
            load,
            matchdayOpen: {
              requests: matchdayNet.requests,
              wireKB: matchdayNet.wireKB,
              decodedFaceoffMB: +(matchdayDecodedBytes / 1048576).toFixed(2),
            },
            tabs,
          };

          // On final trial of each variant, also record 240 Home frames + 600 Live Court frames & live court wire
          if (run === 2) {
            const frames = await page.evaluate(() => new Promise(done => {
              const ts = [];
              let n = 0;
              const f = t => { ts.push(t); if (++n < 240) requestAnimationFrame(f); else done(ts); };
              requestAnimationFrame(f);
            }));
            const gaps = frames.slice(1).map((t, i) => t - frames[i]).sort((a, b) => a - b);
            const m1 = await metrics(s);
            trialEntry.homeFrames = {
              n: gaps.length,
              p50: +gaps[gaps.length >> 1].toFixed(1),
              p95: +gaps[Math.floor(gaps.length * 0.95)].toFixed(1),
              max: +gaps.at(-1).toFixed(1),
            };
            trialEntry.heapMB = +(m1.JSHeapUsedSize / 1048576).toFixed(1);
            trialEntry.domNodes = m1.Nodes;
            trialEntry.layoutMs = Math.round((m1.LayoutDuration - m0.LayoutDuration) * 1000);
            trialEntry.canvas = await canvasBytes(page, s);
            trialEntry.longTasks = await longTasks(page);

            const tCourt = Date.now();
            await page.getByTestId('wx-home-play').click({ timeout: 3000 });
            await page.waitForFunction(() => document.querySelector('main.live-practice')?.dataset.phase === 'live', null, { timeout: 30_000 });
            const courtNet = summarize(net.since(tCourt));
            const lf = await page.evaluate(() => new Promise(done => {
              const ts = [];
              let n = 0;
              const f = t => { ts.push(t); if (++n < 600) requestAnimationFrame(f); else done(ts); };
              requestAnimationFrame(f);
            }));
            const lg = lf.slice(1).map((t, i) => t - lf[i]).sort((a, b) => a - b);
            const m2 = await metrics(s);
            trialEntry.liveCourt = {
              wireKB: courtNet.wireKB,
              jpgKB: courtNet.jpgKB,
              jpgCount: courtNet.jpgCount,
              requests: courtNet.requests,
              frames: {
                n: lg.length,
                p50: +lg[lg.length >> 1].toFixed(1),
                p95: +lg[Math.floor(lg.length * 0.95)].toFixed(1),
                max: +lg.at(-1).toFixed(1),
                over33: lg.filter(g => g > 33.4).length,
              },
              liveHeapMB: +(m2.JSHeapUsedSize / 1048576).toFixed(1),
            };
          }
          trials[variant].push(trialEntry);
        } finally {
          await ctx.close();
        }
      }
    }

    const summarizeVariant = list => ({
      medianReadyMs: median(list.map(x => x.load.readyMs)),
      readyMsRuns: list.map(x => x.load.readyMs),
      homeRequests: list[0].load.requests,
      homeWireKB: list[0].load.wireKB,
      homeJsKB: list[0].load.jsKB,
      matchdayExtraRequests: list[0].matchdayOpen.requests,
      matchdayExtraWireKB: list[0].matchdayOpen.wireKB,
      matchdayDecodedFaceoffMB: list[0].matchdayOpen.decodedFaceoffMB,
      medianTabsMs: {
        athlete: median(list.map(x => x.tabs.athlete)),
        matchday: median(list.map(x => x.tabs.matchday)),
        career: median(list.map(x => x.tabs.career)),
        home: median(list.map(x => x.tabs.home)),
      },
      detailRun3: list[2],
    });

    report.perf = {
      pr100: summarizeVariant(trials.pr100),
      x3: summarizeVariant(trials.x3),
    };
    console.log('perf done', JSON.stringify({
      pr100: { ...report.perf.pr100, detailRun3: undefined, liveCourt: report.perf.pr100.detailRun3.liveCourt },
      x3: { ...report.perf.x3, detailRun3: undefined, liveCourt: report.perf.x3.detailRun3.liveCourt },
    }));
  }

  if (OUT) save('wave-x3-browser.json', report);
} finally {
  await browser.close();
  const seen = new Set();
  for (const h of Object.values(hosts)) {
    if (!seen.has(h.server)) {
      seen.add(h.server);
      await new Promise(r => h.server.close(r));
    }
  }
}
