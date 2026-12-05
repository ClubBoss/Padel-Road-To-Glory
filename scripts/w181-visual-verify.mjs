#!/usr/bin/env node
/**
 * W18.1 Owner Comparative Playtest Sandbox — Headless Chromium Visual & Save-Isolation Verification.
 * Captures screenshots of Title entry + Variant Alpha + Variant Beta (frontier, live Champion match, 8h return)
 * + Variant Gamma (bounded exhibitions) + Gear Tuning into docs/evidence/w181/after/
 * and asserts zero console/page errors, zero HTTP >= 400 responses, zero horizontal overflow,
 * and ZERO mutation of canonical save storage.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const APP_URL = process.env.SMOKE_URL || 'http://localhost:3000';
const OUT_DIR = path.resolve('docs/evidence/w181/after');
const SESSION = 'prtg_w181';

fs.mkdirSync(OUT_DIR, { recursive: true });

function pw(args, opts = {}) {
  return execFileSync('playwright-cli', [`-s=${SESSION}`, ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: opts.timeout ?? 60_000,
  });
}

function extractResultJson(output) {
  const resBlock = output.split('### Result')[1]?.split('### Ran Playwright code')[0]?.trim() ?? '';
  const firstPass = JSON.parse(resBlock);
  return typeof firstPass === 'string' ? JSON.parse(firstPass) : firstPass;
}

try {
  pw(['open', '--browser=chromium', APP_URL]);
  pw(['resize', '393', '852']);

  const out = pw([
    'run-code',
    `async (page) => {
      page.setDefaultTimeout(20000);
      const errors = [];
      const failedRequests = [];
      page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
      page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
      page.on('response', (res) => { if (res.status() >= 400) failedRequests.push(res.status() + ' ' + res.url()); });

      const outDir = ${JSON.stringify(OUT_DIR)};
      const overflows = {};
      const checkOv = async (key) => {
        const ov = await page.evaluate(() => ({
          overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
          scrollW: document.documentElement.scrollWidth,
          innerW: window.innerWidth,
        }));
        overflows[key] = ov;
      };

      await page.evaluate(async () => {
        localStorage.clear();
        if (indexedDB && indexedDB.databases) {
          const dbs = await indexedDB.databases();
          for (const db of dbs) {
            if (db.name && db.name.includes('padel')) indexedDB.deleteDatabase(db.name);
          }
        }
      });
      await page.reload({ waitUntil: 'networkidle' });
      await page.waitForTimeout(500);

      // 1. Title screen with W18.1 Sandbox entry point
      await checkOv('title');
      await page.screenshot({ path: outDir + '/01-title-sandbox-entry-393x852.png' });

      // Snapshot canonical save state immediately BEFORE opening the W18.1 Sandbox
      const beforeJson = await page.evaluate(() => localStorage.getItem('padel_road_to_glory_save_v1'));
      const beforeState = beforeJson ? JSON.parse(beforeJson).state : null;

      // 2. Open Sandbox -> Variant Alpha
      await page.getByTestId('open-w181-compare-lab').click();
      await page.waitForSelector('[data-testid="w181-comparison-lab"]');
      await page.waitForTimeout(350);
      await checkOv('variant_alpha');
      await page.screenshot({ path: outDir + '/02-variant-alpha-393x852.png' });

      // 3. Variant Beta (Champion-Gated Frontier)
      await page.getByTestId('w181-variant-beta').click();
      await page.waitForTimeout(350);
      await checkOv('variant_beta_frontier');
      await page.screenshot({ path: outDir + '/03-variant-beta-frontier-393x852.png' });

      // 4. Play an ordinary match on Fresh Start, then switch to Strong Rival scenario to launch a live Champion Boss match!
      await page.getByTestId('w181-beta-run-ordinary').click();
      await page.waitForTimeout(300);
      await page.getByTestId('w181-scenario-select').selectOption('strong_rival');
      await page.waitForTimeout(300);
      await page.getByTestId('w181-beta-challenge-champion').click();
      await page.waitForTimeout(700);
      await checkOv('variant_beta_champion_live');
      await page.screenshot({ path: outDir + '/04-variant-beta-champion-live-393x852.png' });

      // Close live match overlay cleanly via UI buttons (no page reload!)
      await page.getByRole('button', { name: /See result/i }).click();
      await page.waitForTimeout(300);
      await page.getByRole('button', { name: /Continue|Done|Back|Close/i }).first().click();
      await page.waitForSelector('[data-testid="w181-comparison-lab"]');

      // 5. Variant Gamma (Minimal Hybrid with Bounded Exhibition Pack)
      await page.getByTestId('w181-scenario-select').selectOption('fresh_start');
      await page.getByTestId('w181-variant-gamma').click();
      await page.waitForTimeout(350);
      await checkOv('variant_gamma');
      await page.screenshot({ path: outDir + '/05-variant-gamma-exhibitions-393x852.png' });

      // 6. Variant Beta Scenario 7 (Simulated 8h Return)
      await page.getByTestId('w181-variant-beta').click();
      await page.getByTestId('w181-scenario-select').selectOption('offline_return_8h');
      await page.waitForTimeout(300);
      await page.getByTestId('w181-simulate-8h').click();
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(350);
      await checkOv('variant_beta_8h_return');
      await page.screenshot({ path: outDir + '/06-variant-beta-8h-return-393x852.png' });

      // 7. Variant Alpha Gear Tuning (Affordable Upgrade Scenario) + actually tune Brisa Feather Control to Lv 3!
      await page.getByTestId('w181-variant-alpha').click();
      await page.getByTestId('w181-scenario-select').selectOption('affordable_upgrade');
      await page.getByTestId('w181-subtab-upgrade').click();
      await page.waitForTimeout(350);
      await checkOv('variant_alpha_tuning');
      await page.screenshot({ path: outDir + '/07-variant-alpha-tuning-393x852.png' });
      await page.getByTestId('w181-tune-active-racket').click();
      await page.waitForTimeout(250);

      // Exit sandbox back to canonical Title screen
      await page.getByTestId('w181-exit-lab').click();
      await page.waitForTimeout(250);

      // Confirm ZERO mutations to canonical career state (cash, matches, tuning, careerStarted, items)!
      const afterJson = await page.evaluate(() => localStorage.getItem('padel_road_to_glory_save_v1'));
      const afterState = afterJson ? JSON.parse(afterJson).state : null;
      const canonicalCareerUntouched =
        Boolean(beforeState) &&
        Boolean(afterState) &&
        beforeState.careerStarted === afterState.careerStarted &&
        beforeState.economy.cashCents === afterState.economy.cashCents &&
        beforeState.economy.lifetimeEarnedCents === afterState.economy.lifetimeEarnedCents &&
        beforeState.economy.lifetimeSpentCents === afterState.economy.lifetimeSpentCents &&
        beforeState.league.totalPlayed === afterState.league.totalPlayed &&
        beforeState.league.totalWins === afterState.league.totalWins &&
        JSON.stringify(beforeState.ownedItemIds) === JSON.stringify(afterState.ownedItemIds) &&
        JSON.stringify(beforeState.racketTuning ?? {}) === JSON.stringify(afterState.racketTuning ?? {});

      return JSON.stringify({
        ok: errors.length === 0 && failedRequests.length === 0 && canonicalCareerUntouched && Object.values(overflows).every((o) => !o.overflowX),
        canonicalCareerUntouched,
        beforeCashCents: beforeState?.economy.cashCents,
        afterCashCents: afterState?.economy.cashCents,
        beforeMatches: beforeState?.league.totalPlayed,
        afterMatches: afterState?.league.totalPlayed,
        overflows,
        errors,
        failedRequests,
      });
    }`,
  ]);

  const report = extractResultJson(out);
  console.log('W18.1 Visual & Isolation Verification:', JSON.stringify(report, null, 2));
  if (!report.ok) {
    throw new Error('W18.1 visual/isolation verification failed!');
  }
} finally {
  try {
    pw(['close']);
  } catch {
    // ignore cleanup error
  }
}
