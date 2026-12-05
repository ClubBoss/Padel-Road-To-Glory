#!/usr/bin/env node
/**
 * W18 Live Chromium Visual Audit & Verification Script.
 * Captures W18 AFTER screenshots across every surface updated in W18
 * (sport-first minute-0 Home, Racket Tuning Workshop + milestones, Partner Growth ranks,
 * Court Hub appearance purse & 125% text-scale fix, Home Coach Elena 4h Camp & Sponsor strip,
 * Athlete My Kit tuning, and 320x568 narrow viewport) into docs/evidence/w18/after/.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const APP_URL = process.env.W18_URL || 'http://localhost:3000';
const OUT_DIR = path.resolve(process.env.W18_OUT_DIR || 'docs/evidence/w18/after');
const SESSION = 'prtg_w18_after';
fs.mkdirSync(OUT_DIR, { recursive: true });

function pw(args, timeout = 150_000) {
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
  pw(['open', '--browser=chromium', APP_URL]);
  pw(['resize', '393', '852']);

  const output = runCode(`
    page.setDefaultTimeout(20000);
    const errors = [];
    const failedRequests = [];
    page.on('pageerror', (e) => errors.push('pageerror:' + e.message));
    page.on('console', (m) => {
      if (m.type() === 'error' && !m.text().includes('WebSocket')) errors.push('console:' + m.text());
    });
    page.on('response', (res) => {
      if (res.status() >= 400) failedRequests.push(res.status() + ' ' + res.url());
    });

    const checkOverflow = async () =>
      await page.evaluate(() => ({
        overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
        scrollW: document.documentElement.scrollWidth,
        innerW: window.innerWidth,
        scrollH: document.documentElement.scrollHeight,
      }));

    await page.waitForLoadState('networkidle');
    await page.evaluate(() => localStorage.clear());
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(450);

    // Start career
    await page.locator('[data-start="true"]').click();
    await page.getByTestId('home-action-dock').waitFor({ state: 'visible', timeout: 12000 });
    await page.waitForTimeout(1400);

    // 1. Minute-0 Home: verify Sport-First Wall Drills primary CTA (not Cafe Shift)
    const primaryCtaText = await page.getByTestId('primary-action-cta').innerText();
    const homeMin0 = await checkOverflow();
    await page.screenshot({ path: '${OUT_DIR}/01-home-minute0-393x852.png', fullPage: true });

    // Start Wall Drills directly via Primary CTA (16s free sport-first drill)
    await page.getByTestId('primary-action-cta').click();
    await page.waitForTimeout(17500);

    // 2. Home after Wall Drills: Coach Elena 4h Camp + Career Rhythm Strip
    const homeReady = await checkOverflow();
    await page.screenshot({ path: '${OUT_DIR}/02-home-ready-393x852.png', fullPage: true });

    // 3. Court Hub (393x852 100% AND 125% text scale): check Setup button clipping & appearance purse
    await page.getByTestId('primary-action-cta').click();
    await page.waitForTimeout(600);
    const court393 = await checkOverflow();
    await page.screenshot({ path: '${OUT_DIR}/03-court-hub-393x852.png', fullPage: true });

    // Check 125% enlarged text scale on Court Hub (regression check for W17 Setup button clipping)
    await page.evaluate(() => { document.documentElement.style.fontSize = '125%'; });
    await page.waitForTimeout(250);
    const court125 = await checkOverflow();
    const setupBtnClip = await page.evaluate(() => {
      const btn = document.querySelector('[data-testid="toggle-court-prep"]');
      if (!btn) return null;
      return {
        text: btn.textContent?.trim(),
        scrollW: btn.scrollWidth,
        clientW: btn.clientWidth,
        clipped: btn.scrollWidth > btn.clientWidth + 2,
      };
    });
    await page.screenshot({ path: '${OUT_DIR}/04-court-hub-125pct-393x852.png' });
    await page.evaluate(() => { document.documentElement.style.fontSize = ''; });
    await page.waitForTimeout(200);

    // Play 3 league fixtures so athlete earns cash + partner growth + sponsor eligibility
    for (let i = 0; i < 3; i++) {
      const autoBtn = page.getByTestId('start-career-fixture');
      if (await autoBtn.isVisible().catch(() => false)) {
        await autoBtn.click();
      } else {
        await page.getByTestId('match-mode-auto').click();
        await page.getByTestId('start-tactical-fixture').click();
      }
      await page.waitForTimeout(300);
      await page.getByRole('button', { name: /See result/i }).click();
      await page.waitForTimeout(250);
      await page.getByRole('button', { name: /Back to Court/i }).click();
      await page.waitForTimeout(250);
    }

    // Open Match Setup to inspect Partner Growth rank & earned axes
    await page.getByTestId('toggle-court-prep').click();
    await page.waitForTimeout(250);
    await page.screenshot({ path: '${OUT_DIR}/05-court-setup-partner-growth-393x852.png', fullPage: true });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(150);

    // 4. Town -> Shop: order Brisa Feather Control ($55), receive delivery (12s), tune to Lv 3 (Club Tuned!)
    await page.locator('nav[aria-label="Primary navigation"]').getByRole('button', { name: /Town/i }).click();
    await page.waitForTimeout(300);
    await page.getByRole('tab', { name: /Shop/i }).click();
    await page.waitForTimeout(350);
    const orderBrisa = page.getByRole('button', { name: /Order Brisa Feather Control/i });
    let tunedBrisaLevel = 0;
    if (await orderBrisa.isVisible().catch(() => false)) {
      await orderBrisa.click();
      await page.waitForTimeout(13500);
      const tuneBtn = page.getByTestId('tune-racket-racket_light_control');
      for (let t = 0; t < 3; t++) {
        if (await tuneBtn.isVisible().catch(() => false) && await tuneBtn.isEnabled().catch(() => false)) {
          await tuneBtn.click();
          await page.waitForTimeout(280);
          tunedBrisaLevel++;
        }
      }
    }
    const shop393 = await checkOverflow();
    await page.screenshot({ path: '${OUT_DIR}/06-town-proshop-racket-tuning-393x852.png', fullPage: true });

    // 5. Town -> Club (People): inspect Partner Growth Rank badges & effective axes
    await page.getByRole('tab', { name: /Club/i }).click();
    await page.waitForTimeout(350);
    const club393 = await checkOverflow();
    await page.screenshot({ path: '${OUT_DIR}/07-town-club-partners-393x852.png', fullPage: true });

    // 6. Athlete screen -> My Kit: inspect tuned Brisa Club Tuned badge & Tune button
    await page.locator('nav[aria-label="Primary navigation"]').getByRole('button', { name: /Athlete/i }).click();
    await page.waitForTimeout(350);
    await page.getByRole('tab', { name: /My Kit/i }).click();
    await page.waitForTimeout(300);
    const athlete393 = await checkOverflow();
    await page.screenshot({ path: '${OUT_DIR}/08-athlete-kit-tuning-393x852.png', fullPage: true });

    // 7. Home screen after Season 1 matches: scroll to show Coach Elena 4h Camp & Sponsor card
    await page.locator('nav[aria-label="Primary navigation"]').getByRole('button', { name: /Home/i }).click();
    await page.waitForTimeout(450);
    await page.screenshot({ path: '${OUT_DIR}/09-home-rhythm-offline-393x852.png', fullPage: true });
    await page.evaluate(() => {
      const main = document.querySelector('main');
      if (main) main.scrollTop = main.scrollHeight;
      window.scrollTo(0, document.body.scrollHeight);
    });
    await page.waitForTimeout(300);
    await page.screenshot({ path: '${OUT_DIR}/09b-home-offline-programs-393x852.png' });

    // 8. Narrow mobile check (320x568)
    await page.evaluate(() => {
      const main = document.querySelector('main');
      if (main) main.scrollTop = 0;
      window.scrollTo(0, 0);
    });
    await page.setViewportSize({ width: 320, height: 568 });
    await page.waitForTimeout(250);
    const home320 = await checkOverflow();
    await page.screenshot({ path: '${OUT_DIR}/10-home-320x568.png' });

    return JSON.stringify({
      primaryCtaText,
      homeMin0,
      homeReady,
      court393,
      court125,
      setupBtnClip,
      tunedBrisaLevel,
      shop393,
      club393,
      athlete393,
      home320,
      errors,
      failedRequests,
    });
  `);

  console.log(output);
} finally {
  try {
    pw(['close'], 10_000);
  } catch {
    // ignore
  }
}
