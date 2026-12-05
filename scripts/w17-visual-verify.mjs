#!/usr/bin/env node
/**
 * W17 Live Chromium Visual Audit & Verification Script.
 * Supports MODE=before (captures baseline screenshots into docs/evidence/w17/before)
 * and MODE=after (captures full post-W17 screenshots & multi-viewport checks into docs/evidence/w17/after).
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const APP_URL = process.env.W17_URL || 'http://localhost:3000';
const MODE = process.env.W17_MODE || 'after';
const OUT_DIR = path.resolve(process.env.W17_OUT_DIR || `docs/evidence/w17/${MODE}`);
const SESSION = `prtg_w17_${MODE}`;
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

    // 1. Title screen (393x852)
    const titleMetrics = await checkOverflow();
    await page.screenshot({ path: '${OUT_DIR}/01-title-393x852.png' });

    // Start career
    await page.locator('[data-start="true"]').click();
    await page.getByTestId('home-action-dock').waitFor({ state: 'visible', timeout: 12000 });
    await page.waitForTimeout(450);

    // 2. Starting Home / Bedroom
    const homeStartMetrics = await checkOverflow();
    await page.screenshot({ path: '${OUT_DIR}/02-home-start-393x852.png', fullPage: true });

    // 3. First training active (Wall Drills - 16s)
    await page.getByTestId('home-alternative-train_wall_drills').click();
    await page.waitForTimeout(450);
    await page.screenshot({ path: '${OUT_DIR}/03-home-training-393x852.png' });

    // Wait 17.5s for drill completion -> unlocks Court, Town, Athlete & Coach Elena offline review
    await page.waitForTimeout(17500);
    await page.screenshot({ path: '${OUT_DIR}/04-home-ready-393x852.png', fullPage: true });

    // 4. Condition / Recovery Sheet
    await page.getByTestId('hud-condition-btn').click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: '${OUT_DIR}/05-condition-sheet-393x852.png' });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(250);

    // 5. Court Matchday Hub & Rival Ladder
    await page.getByTestId('primary-action-cta').click();
    await page.waitForTimeout(450);
    const court393 = await checkOverflow();
    const playCtaFold393 = await page.evaluate(() => {
      const btn = document.querySelector('[data-testid="start-tactical-fixture"], [data-testid="play-primary-match"]');
      if (!btn) return null;
      const r = btn.getBoundingClientRect();
      return { top: Math.round(r.top), bottom: Math.round(r.bottom), aboveFold: r.bottom <= window.innerHeight };
    });
    await page.screenshot({ path: '${OUT_DIR}/06-court-matchday-abovefold-393x852.png' });
    await page.screenshot({ path: '${OUT_DIR}/06b-court-matchday-full-393x852.png', fullPage: true });

    // 6. Live Match & Bench Changeover via Sparring vs Mia & Leo
    await page.getByTestId('start-rival-sparring').click();
    await page.waitForTimeout(450);
    await page.screenshot({ path: '${OUT_DIR}/07-live-match-393x852.png' });

    const nextPt = page.getByRole('button', { name: /^Next(\s|$)|Next point|Next highlight/i });
    for (let k = 0; k < 28; k++) {
      if (await page.getByTestId('tactical-changeover').isVisible().catch(() => false)) break;
      if (await nextPt.isVisible().catch(() => false)) {
        await nextPt.click();
        await page.waitForTimeout(40);
      }
    }
    const changeoverVisible = await page.getByTestId('tactical-changeover').isVisible().catch(() => false);
    await page.screenshot({ path: '${OUT_DIR}/08-bench-changeover-393x852.png', fullPage: true });

    if (changeoverVisible) {
      await page.getByTestId('changeover-choice-patient_defense').click();
      await page.waitForTimeout(300);
    }
    const seeRes = page.getByRole('button', { name: /See result/i });
    if (await seeRes.isVisible().catch(() => false)) await seeRes.click();
    await page.waitForTimeout(350);
    await page.getByRole('button', { name: /Back to Court/i }).click();
    await page.waitForTimeout(350);

    // 7. Play Matches 1 & 2 to reach Circuit Finale Showcase vs Inez & Dani
    for (let i = 0; i < 2; i++) {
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
    await page.screenshot({ path: '${OUT_DIR}/09-court-showcase-finale-393x852.png', fullPage: true });

    // Play Match 3 (Showcase Finale) -> capture post-match result / Comeback Playbook
    const autoBtn3 = page.getByTestId('start-career-fixture');
    if (await autoBtn3.isVisible().catch(() => false)) {
      await autoBtn3.click();
    } else {
      await page.getByTestId('match-mode-auto').click();
      await page.getByTestId('start-tactical-fixture').click();
    }
    await page.waitForTimeout(300);
    await page.getByRole('button', { name: /See result/i }).click();
    await page.waitForTimeout(350);
    await page.screenshot({ path: '${OUT_DIR}/10-post-match-393x852.png', fullPage: true });
    await page.getByRole('button', { name: /Back to Court/i }).click();
    await page.waitForTimeout(300);

    // 8. Town / Pro Shop
    await page.locator('nav[aria-label="Primary navigation"]').getByRole('button', { name: /Town/i }).click();
    await page.waitForTimeout(300);
    await page.getByRole('tab', { name: /Shop/i }).click();
    await page.waitForTimeout(350);
    const shop393 = await checkOverflow();
    await page.screenshot({ path: '${OUT_DIR}/11-town-shop-393x852.png', fullPage: true });

    // 9. Athlete screen
    await page.locator('nav[aria-label="Primary navigation"]').getByRole('button', { name: /Athlete/i }).click();
    await page.waitForTimeout(350);
    const athlete393 = await checkOverflow();
    await page.screenshot({ path: '${OUT_DIR}/12-athlete-393x852.png', fullPage: true });

    // 10. Multi-viewport checks on Court (430x932, 375x667, 350x667, 320x568, 125% text scale)
    await page.locator('nav[aria-label="Primary navigation"]').getByRole('button', { name: /Court/i }).click();
    await page.waitForTimeout(300);
    const responsive = {};
    for (const [w, h, tag] of [
      [430, 932, '430x932'],
      [375, 667, '375x667'],
      [350, 667, '350x667'],
      [320, 568, '320x568'],
    ]) {
      await page.setViewportSize({ width: w, height: h });
      await page.waitForTimeout(220);
      responsive[tag] = await checkOverflow();
      if (tag === '430x932' || tag === '320x568') {
        await page.screenshot({ path: '${OUT_DIR}/13-court-' + tag + '.png' });
      }
    }

    // 125% text scale on 393x852
    await page.setViewportSize({ width: 393, height: 852 });
    await page.evaluate(() => { document.documentElement.style.fontSize = '125%'; });
    await page.waitForTimeout(220);
    const largeText125 = await checkOverflow();
    await page.screenshot({ path: '${OUT_DIR}/14-court-125pct-393x852.png' });
    await page.evaluate(() => { document.documentElement.style.fontSize = ''; });

    // Return Home to check career progression banner/room after 1 completed season
    await page.locator('nav[aria-label="Primary navigation"]').getByRole('button', { name: /Home/i }).click();
    await page.waitForTimeout(350);
    await page.screenshot({ path: '${OUT_DIR}/15-home-season2-393x852.png', fullPage: true });

    return JSON.stringify({
      mode: '${MODE}',
      titleMetrics,
      homeStartMetrics,
      court393,
      playCtaFold393,
      changeoverVisible,
      shop393,
      athlete393,
      responsive,
      largeText125,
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
