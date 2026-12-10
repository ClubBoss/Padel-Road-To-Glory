#!/usr/bin/env node
/**
 * Padel: Road to Glory (P00) — Reproducible Headless Chromium E2E Smoke, UX & Evidence Capture.
 * Captures screenshots into docs/evidence/p00/ across all required viewports:
 * 393x852, 430x932, 375x667, 350x667, 320x568, 1440x900, and 125% large text scaling.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const APP_URL = new URL('/legacy', process.env.SMOKE_URL || 'http://localhost:3000').href;
const EVIDENCE_DIR = process.env.SMOKE_EVIDENCE_DIR || 'docs/evidence/p00';
const ROUND_PREFIX = process.env.SMOKE_PREFIX || 'r1';
const SESSION = 'prtg_p00';

fs.mkdirSync(path.resolve(EVIDENCE_DIR), { recursive: true });

function pw(args, opts = {}) {
  return execFileSync('playwright-cli', [`-s=${SESSION}`, ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: opts.timeout ?? 45_000,
  });
}

function assert(cond, msg) {
  if (!cond) throw new Error(`SMOKE ASSERT FAILED: ${msg}`);
}

function extractResultJson(output) {
  const resBlock = output.split('### Result')[1]?.split('### Ran Playwright code')[0]?.trim() ?? '';
  const firstPass = JSON.parse(resBlock);
  return typeof firstPass === 'string' ? JSON.parse(firstPass) : firstPass;
}

try {
  pw(['open', '--browser=chromium', APP_URL]);
  pw(['resize', '393', '852']);

  // Seed a foreign Poker Life key BEFORE boot to prove Padel: Road to Glory never loads, migrates, or deletes it!
  pw([
    'run-code',
    `async (page) => {
      await page.evaluate(async () => {
        localStorage.clear();
        localStorage.setItem('poker_life_save_v1', JSON.stringify({ sentinel: 'DO_NOT_TOUCH' }));
        if (indexedDB && indexedDB.databases) {
          const dbs = await indexedDB.databases();
          for (const db of dbs) {
            if (db.name && db.name.includes('padel')) indexedDB.deleteDatabase(db.name);
          }
        }
      });
      await page.reload({ waitUntil: 'networkidle' });
      await page.waitForTimeout(700);
    }`,
  ]);

  const flowOut = pw(
    [
      'run-code',
      `async (page) => {
        page.setDefaultTimeout(20000);
        const errors = [];
        const failedRequests = [];
        page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
        page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
        page.on('response', (res) => { if (res.status() >= 400) failedRequests.push(res.status() + ' ' + res.url()); });

        const checkOverflow = async () =>
          await page.evaluate(() => ({
            overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
            scrollW: document.documentElement.scrollWidth,
            innerW: window.innerWidth,
          }));

        // 1. Title screen across 393x852, 375x667, 350x667, 320x568
        const titleChecks = {};
        for (const [w, h, tag] of [
          [393, 852, '393x852'],
          [375, 667, '375x667'],
          [350, 667, '350x667'],
          [320, 568, '320x568'],
        ]) {
          await page.setViewportSize({ width: w, height: h });
          await page.waitForTimeout(180);
          const ov = await checkOverflow();
          const ctaOk = await page.evaluate(() => {
            const btn = document.querySelector('[data-start="true"]');
            if (!btn) return false;
            const r = btn.getBoundingClientRect();
            return r.bottom <= window.innerHeight + 2 && r.height >= 44;
          });
          titleChecks[tag] = { ...ov, ctaOk };
          if (tag === '393x852' || tag === '320x568') {
            await page.screenshot({ path: '${EVIDENCE_DIR}/${ROUND_PREFIX}-01-title-' + tag + '.png' });
          }
        }

        // 2. Start career from Title (393x852)
        await page.setViewportSize({ width: 393, height: 852 });
        await page.waitForTimeout(150);
        await page.locator('[data-start="true"]').click();
        await page.locator('[data-testid="room-phaser-host"][data-phaser-ready="true"]').waitFor({ timeout: 12000 });
        await page.waitForTimeout(300);

        const playingState = await page.evaluate(() => document.body.dataset.state);
        const canvasOk = await page.evaluate(() => {
          const c = document.querySelector('[data-testid="room-phaser-host"] canvas');
          if (!c) return false;
          const r = c.getBoundingClientRect();
          return r.width > 200 && r.height > 150;
        });
        const bottomNavAtMinute0 = await page.locator('nav[aria-label="Primary navigation"]').count();
        await page.screenshot({ path: '${EVIDENCE_DIR}/${ROUND_PREFIX}-02-home-minute0-393x852.png', animations: 'disabled' });

        // Test tapping the Wall Racket Rack hotspot directly on the Phaser canvas (170/576, 141/448)
        const rackBox = await page.locator('[data-testid="room-phaser-host"] canvas').boundingBox();
        let racketRackTapOk = false;
        if (rackBox) {
          await page.mouse.click(rackBox.x + rackBox.width * (170 / 576), rackBox.y + rackBox.height * (141 / 448));
          await page.waitForTimeout(350);
          racketRackTapOk = await page.getByRole('dialog', { name: /Wall Racket Rack/i }).isVisible();
          if (racketRackTapOk) {
            await page.getByRole('button', { name: /^Close Wall Racket Rack/i }).click();
            await page.waitForTimeout(250);
          }
        }

        // Responsive checks on Home (430x932, 375x667, 350x667, 320x568, 125% text scale)
        const homeResp = {};
        for (const [w, h, tag] of [
          [430, 932, '430x932'],
          [375, 667, '375x667'],
          [350, 667, '350x667'],
          [320, 568, '320x568'],
        ]) {
          await page.setViewportSize({ width: w, height: h });
          await page.waitForTimeout(200);
          homeResp[tag] = await checkOverflow();
          if (tag === '320x568' || tag === '430x932' || tag === '350x667') {
            await page.screenshot({ path: '${EVIDENCE_DIR}/${ROUND_PREFIX}-03-home-' + tag + '.png', animations: 'disabled' });
          }
        }

        await page.setViewportSize({ width: 393, height: 852 });
        await page.evaluate(() => { document.documentElement.style.fontSize = '125%'; });
        await page.waitForTimeout(220);
        const largeTextOv = await checkOverflow();
        await page.screenshot({ path: '${EVIDENCE_DIR}/${ROUND_PREFIX}-04-home-125pct-393x852.png', animations: 'disabled' });
        await page.evaluate(() => { document.documentElement.style.fontSize = ''; });
        await page.waitForTimeout(180);

        // 3. Start primary work shift -> verify ActiveActivityBar + Busy Management + Queue + Follow toggle
        await page.getByTestId('primary-action-cta').click();
        await page.waitForTimeout(500);
        const activeBarVisible = await page.getByTestId('active-activity-bar').isVisible();
        await page.screenshot({ path: '${EVIDENCE_DIR}/${ROUND_PREFIX}-05-home-busy-393x852.png', animations: 'disabled' });

        // Test view-only Follow toggle
        const camBtn = page.getByTestId('camera-mode-toggle');
        if (await camBtn.count()) {
          await camBtn.click();
          await page.waitForTimeout(350);
          await page.screenshot({ path: '${EVIDENCE_DIR}/${ROUND_PREFIX}-06-home-follow-393x852.png', animations: 'disabled' });
          await camBtn.click();
          await page.waitForTimeout(250);
        }

        // Open UpgradePreviewSheet while busy -> order first affordable upgrade
        await page.getByTestId('busy-opt-preview_upgrade').click();
        await page.waitForTimeout(300);
        await page.screenshot({ path: '${EVIDENCE_DIR}/${ROUND_PREFIX}-07-upgrade-preview-393x852.png', animations: 'disabled' });
        await page.getByTestId('order-next-improvement-btn').click();
        await page.waitForTimeout(300);

        // Queue Solo Wall Rally Drills up next via Actions sheet
        await page.getByTestId('open-actions-sheet').click();
        await page.waitForTimeout(300);
        await page.getByRole('button', { name: /^Train$/i }).click();
        await page.waitForTimeout(200);
        await page.getByRole('button', { name: /^Queue$/i }).first().click();
        await page.waitForTimeout(300);

        // Unlock all tabs via Profile -> Progressive Discovery toggle so we can inspect all 4 tabs promptly
        await page.getByRole('button', { name: /Open athlete profile and settings/i }).click();
        await page.waitForTimeout(250);
        await page.getByRole('button', { name: /Progressive Discovery/i }).click();
        await page.waitForTimeout(200);
        await page.getByRole('button', { name: /^Close /i }).click();
        await page.waitForTimeout(250);

        // 4. Inspect Town (Pro & Room Shop with racket trade-offs)
        await page.locator('nav[aria-label="Primary navigation"]').getByRole('button', { name: /Town/i }).click();
        await page.waitForTimeout(350);
        await page.screenshot({ path: '${EVIDENCE_DIR}/${ROUND_PREFIX}-08-town-shop-393x852.png', animations: 'disabled' });

        // 5. Inspect Court (P00 2x2 CourtScene Preview + Partner selector + Side toggle inside Match setup sheet)
        await page.locator('nav[aria-label="Primary navigation"]').getByRole('button', { name: /Court/i }).click();
        await page.locator('[data-testid="court-formation"]').waitFor({ timeout: 12000 });
        await page.waitForTimeout(300);
        const courtNoticeVisible = await page.getByTestId('p00-court-preview-notice').isVisible();
        await page.getByTestId('toggle-court-prep').click();
        await page.waitForTimeout(250);
        await page.getByRole('radio', { name: /Left · Revés/i }).click();
        await page.waitForTimeout(200);
        await page.getByRole('button', { name: /^Close Match setup/i }).click();
        await page.waitForTimeout(300);
        await page.screenshot({ path: '${EVIDENCE_DIR}/${ROUND_PREFIX}-09-court-preview-393x852.png', animations: 'disabled' });

        // 6. Inspect Athlete (Power/Agility/Control + Skills + Perks)
        await page.locator('nav[aria-label="Primary navigation"]').getByRole('button', { name: /Athlete/i }).click();
        await page.waitForTimeout(350);
        await page.screenshot({ path: '${EVIDENCE_DIR}/${ROUND_PREFIX}-10-athlete-stats-393x852.png', animations: 'disabled' });

        // 7. Return Home & verify Desktop 1440x900
        await page.locator('nav[aria-label="Primary navigation"]').getByRole('button', { name: /Home/i }).click();
        await page.waitForTimeout(450);
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.waitForTimeout(300);
        const desktopOv = await checkOverflow();
        await page.screenshot({ path: '${EVIDENCE_DIR}/${ROUND_PREFIX}-11-desktop-1440x900.png', animations: 'disabled' });

        // Verify Poker Life sentinel key was NEVER touched or deleted, and Padel save key exists
        const storageAudit = await page.evaluate(() => ({
          pokerSentinelIntact: localStorage.getItem('poker_life_save_v1') === JSON.stringify({ sentinel: 'DO_NOT_TOUCH' }),
          padelSavePresent: Boolean(localStorage.getItem('padel_road_to_glory_save_v1')),
          padelDiagPresent: Boolean(localStorage.getItem('padel_road_to_glory_diag_v1')),
        }));

        const brokenImgs = await page.evaluate(() =>
          Array.from(document.querySelectorAll('img')).filter(img => !img.complete || img.naturalWidth === 0).map(img => img.src)
        );

        return JSON.stringify({
          titleChecks,
          playingState,
          canvasOk,
          racketRackTapOk,
          bottomNavAtMinute0,
          homeResp,
          largeTextOv,
          activeBarVisible,
          courtNoticeVisible,
          desktopOv,
          storageAudit,
          brokenImgs,
          errors,
          failedRequests,
        });
      }`,
    ],
    { timeout: 120_000 },
  );

  const report = extractResultJson(flowOut);
  console.log('Padel P00 Browser Smoke Report:', JSON.stringify(report, null, 2));

  assert(report.playingState === 'playing', `Expected body[data-state=playing], got ${report.playingState}`);
  assert(report.canvasOk, 'Phaser canvas did not mount with valid dimensions');
  assert(report.racketRackTapOk, 'Tapping Wall Racket Rack hotspot on RoomScene did not open RoomObjectSheet');
  assert(report.bottomNavAtMinute0 === 0, 'BottomNav should be hidden at Minute-0');
  for (const [tag, res] of Object.entries(report.titleChecks)) {
    assert(!res.overflowX && res.ctaOk, `Title failed on ${tag}: ${JSON.stringify(res)}`);
  }
  for (const [tag, res] of Object.entries(report.homeResp)) {
    assert(!res.overflowX, `Home overflow on ${tag}: ${JSON.stringify(res)}`);
  }
  assert(!report.largeTextOv.overflowX, `Home overflow at 125% text: ${JSON.stringify(report.largeTextOv)}`);
  assert(!report.desktopOv.overflowX, `Desktop 1440x900 overflow: ${JSON.stringify(report.desktopOv)}`);
  assert(report.activeBarVisible, 'ActiveActivityBar not visible during shift');
  assert(report.courtNoticeVisible, 'P00 Court Preview notice not visible on Court screen');
  assert(report.storageAudit.pokerSentinelIntact, 'ISOLATION BREACH: foreign poker_life_save_v1 was modified!');
  assert(report.storageAudit.padelSavePresent, 'Padel save key not persisted');
  assert(report.brokenImgs.length === 0, `Broken images: ${report.brokenImgs.join(', ')}`);
  assert(report.errors.length === 0, `Console/page errors: ${report.errors.join(' | ')}`);
  assert(report.failedRequests.length === 0, `Failed HTTP requests: ${report.failedRequests.join(' | ')}`);

  console.log(`ALL P00 BROWSER SMOKE & EVIDENCE CHECKS PASSED (${ROUND_PREFIX} -> ${EVIDENCE_DIR}).`);
} finally {
  try {
    pw(['close']);
  } catch {
    // ignore
  }
}
