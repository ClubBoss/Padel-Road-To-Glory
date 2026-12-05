#!/usr/bin/env node
/**
 * W16.1 Live Chromium Visual Verification & Evidence Capture.
 * Exercises Rival Ladder, Sparring vs Rival, Bench Changeover Rival Hint,
 * Headline Showcase Finale, Post-Defeat Comeback Playbook, and Season Warm-Up
 * across 393x852 and 320x568 mobile viewports.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const APP_URL = 'http://localhost:3000';
const OUT_DIR = path.resolve('docs/evidence/w16_1');
const SESSION = 'prtg_w16_1';
fs.mkdirSync(OUT_DIR, { recursive: true });

function pw(args, timeout = 120_000) {
  return execFileSync('playwright-cli', [`-s=${SESSION}`, ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout,
  });
}

function runCode(fnBody) {
  return pw(['run-code', `async (page) => { ${fnBody} }`]);
}

try {
  pw(['close'], 10_000);
} catch {
  // no previous session
}

try {
  pw(['open', APP_URL]);
  pw(['resize', '393', '852']);

  const report = runCode(`
    const errors = [];
    page.on('pageerror', (e) => errors.push('pageerror:' + e.message));
    page.on('console', (m) => {
      if (m.type() === 'error' && !m.text().includes('WebSocket')) errors.push('console:' + m.text());
    });

    await page.waitForLoadState('networkidle');
    await page.evaluate(() => localStorage.clear());
    await page.reload({ waitUntil: 'networkidle' });

    const startBtn = page.locator('[data-start="true"]');
    if (await startBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await startBtn.click();
      await page.getByTestId('home-action-dock').waitFor({ state: 'visible', timeout: 12000 });
      await page.waitForTimeout(300);
    }

    // 1. Start Wall Drills from Home alternative (sport-first 16s entry)
    await page.getByTestId('home-alternative-train_wall_drills').click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: '${OUT_DIR}/w16_1-01-home-drill-393x852.png' });

    // Wait 17s for natural completion -> unlocks Court + Coach Elena Offline Review
    await page.waitForTimeout(17500);
    await page.screenshot({ path: '${OUT_DIR}/w16_1-02-home-ready-393x852.png', fullPage: true });

    // 2. Navigate to Court via primary CTA -> inspect 3-Rival Circuit Ladder & Sparring
    await page.getByTestId('primary-action-cta').click();
    await page.waitForTimeout(400);
    const hasLadder = await page.getByTestId('rival-ladder').isVisible();
    const overflowCourt393 = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    await page.screenshot({ path: '${OUT_DIR}/w16_1-03-court-rival-ladder-393x852.png', fullPage: true });

    // 3. Test Free Sparring vs Next Rival -> step swiftly to Bench Changeover with Rival Hint
    await page.getByTestId('start-rival-sparring').click();
    await page.waitForTimeout(300);
    const nextPt = page.getByRole('button', { name: 'Next point' });
    for (let k = 0; k < 25; k++) {
      if (await page.getByTestId('tactical-changeover').isVisible().catch(() => false)) break;
      if (await nextPt.isVisible().catch(() => false)) {
        await nextPt.click();
        await page.waitForTimeout(40);
      }
    }
    const hasRivalHint = await page.getByTestId('changeover-rival-hint').isVisible();
    await page.screenshot({ path: '${OUT_DIR}/w16_1-04-changeover-rival-hint-393x852.png', fullPage: true });

    await page.getByTestId('changeover-choice-patient_defense').click();
    await page.waitForTimeout(300);
    const seeRes = page.getByRole('button', { name: 'See result' });
    if (await seeRes.isVisible().catch(() => false)) await seeRes.click();
    await page.waitForTimeout(400);
    await page.getByRole('button', { name: 'Back to Court' }).click();
    await page.waitForTimeout(300);

    // 4. Play Matches 1 & 2 via Quick Auto-Set to reach Match 3 (Club Showcase Headline Finale vs Inez & Dani)
    for (let i = 0; i < 2; i++) {
      await page.getByTestId('start-career-fixture').click();
      await page.waitForTimeout(300);
      await page.getByRole('button', { name: 'See result' }).click();
      await page.waitForTimeout(300);
      await page.getByRole('button', { name: 'Back to Court' }).click();
      await page.waitForTimeout(300);
    }

    const hasHeadlineKicker = await page.getByTestId('headline-match-kicker').isVisible();
    await page.screenshot({ path: '${OUT_DIR}/w16_1-05-court-headline-finale-393x852.png', fullPage: true });

    // 5. Play Match 3 (Club Showcase vs Inez & Dani) to capture Comeback Playbook (or victory)
    await page.getByTestId('start-career-fixture').click();
    await page.waitForTimeout(300);
    await page.getByRole('button', { name: 'See result' }).click();
    await page.waitForTimeout(400);
    const hasComeback = await page.getByTestId('comeback-playbook').isVisible().catch(() => false);
    const hasSparRematch = await page.getByTestId('post-match-spar-rematch').isVisible().catch(() => false);
    await page.screenshot({ path: '${OUT_DIR}/w16_1-06-finale-postmatch-393x852.png', fullPage: true });

    // 6. Back to Court -> verify Season 2 Warm-Up Ritual & small mobile 320x568 overflow check
    await page.getByRole('button', { name: 'Back to Court' }).click();
    await page.waitForTimeout(300);
    const hasSeasonWarmup = await page.getByTestId('season-warmup-cta').isVisible().catch(() => false);
    await page.setViewportSize({ width: 320, height: 568 });
    await page.waitForTimeout(300);
    const overflowCourt320 = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    await page.screenshot({ path: '${OUT_DIR}/w16_1-07-court-season2-320x568.png', fullPage: true });

    return {
      errors,
      hasLadder,
      overflowCourt393,
      overflowCourt320,
      hasRivalHint,
      hasHeadlineKicker,
      hasComeback,
      hasSparRematch,
      hasSeasonWarmup,
    };
  `);

  console.log(report);
} finally {
  try {
    pw(['close'], 10_000);
  } catch {
    // ignore
  }
}
