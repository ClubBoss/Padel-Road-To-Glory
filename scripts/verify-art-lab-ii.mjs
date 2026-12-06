#!/usr/bin/env node
/**
 * Live Headless Chromium Verification & Screenshot Capture for Padel Art Lab II.
 * Captures all 5 tabs at 1440x900, 393x852, and 430x932, validates zero broken images,
 * zero overflow, mobile sticky chrome < 15%, and zero console/HTTP errors.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const APP_URL = process.env.ART_LAB_URL || 'http://localhost:3000';
const OUT_DIR = path.resolve('docs/evidence/art-lab-ii');
const SESSION = 'art_lab_ii_verify';
fs.mkdirSync(OUT_DIR, { recursive: true });

function pw(args, opts = {}) {
  return execFileSync('playwright-cli', [`-s=${SESSION}`, ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: opts.timeout ?? 90_000,
  });
}

function extractResultJson(output) {
  const resBlock = output.split('### Result')[1]?.split('### Ran Playwright code')[0]?.trim() ?? '';
  const firstPass = JSON.parse(resBlock);
  return typeof firstPass === 'string' ? JSON.parse(firstPass) : firstPass;
}

try {
  pw(['open', '--browser=chromium', APP_URL]);

  const out = pw([
    'run-code',
    `async (page) => {
      page.setDefaultTimeout(20000);
      const errors = [];
      const failedRequests = [];
      page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
      page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
      page.on('response', (res) => { if (res.status() >= 400) failedRequests.push(res.status() + ' ' + res.url()); });

      const audit = async (label) => {
        await page.waitForTimeout(300);
        return await page.evaluate((lbl) => {
          const imgs = Array.from(document.querySelectorAll('img'));
          const broken = imgs.filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.src);
          const header = document.querySelector('header');
          const headerH = header ? header.getBoundingClientRect().height : 0;
          return {
            label: lbl,
            innerW: window.innerWidth,
            scrollW: document.documentElement.scrollWidth,
            overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
            imgCount: imgs.length,
            broken,
            headerHeightPx: Math.round(headerH),
            headerPct: Number(((headerH / window.innerHeight) * 100).toFixed(1)),
          };
        }, label);
      };

      const checks = [];

      // 1. Tab 1: Scale & Court (1440x900) - Exact 160/64/40px bench + 4P court
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(${JSON.stringify(APP_URL)}, { waitUntil: 'networkidle' });
      await page.waitForTimeout(450);
      checks.push(await audit('01-scale-desktop-1440x900'));
      await page.screenshot({ path: '${OUT_DIR}/01-scale-160-64-40-desktop.png', fullPage: true });

      // 2. Tab 1: Scale & Court at 393x852 scrolled to 4-player court
      await page.setViewportSize({ width: 393, height: 852 });
      await page.waitForTimeout(300);
      checks.push(await audit('02-scale-mobile-393x852'));
      await page.getByText('4-Player Actual Court-Scale Differentiation').scrollIntoViewIfNeeded();
      await page.waitForTimeout(250);
      await page.screenshot({ path: '${OUT_DIR}/02-court-4p-match-393x852.png' });
      await page.evaluate(() => window.scrollTo(0, 0));

      // 3. Tab 2: Modular Rig (1440x900) - Club Starter default
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.getByRole('button', { name: 'Modular Rig' }).first().click();
      await page.waitForTimeout(350);
      checks.push(await audit('03-rig-club-desktop'));
      await page.screenshot({ path: '${OUT_DIR}/03-rig-club-desktop.png' });

      // 4. Tab 2: Modular Rig - Championship Pro clean + Show Rig Sockets
      await page.getByRole('button', { name: 'Championship Pro' }).click();
      await page.waitForTimeout(250);
      await page.screenshot({ path: '${OUT_DIR}/04c-rig-pro-clean-desktop.png' });
      await page.getByRole('button', { name: 'Show Rig Sockets' }).click();
      await page.waitForTimeout(250);
      checks.push(await audit('04-rig-pro-pivots-desktop'));
      await page.screenshot({ path: '${OUT_DIR}/04-rig-pro-pivots-desktop.png' });

      // 4b. Tab 2: Base Body Only (close-up inspection of neutral base)
      await page.getByRole('button', { name: 'Hide Rig Sockets' }).click();
      await page.getByRole('button', { name: 'Base Body Only' }).click();
      await page.waitForTimeout(250);
      await page.screenshot({ path: '${OUT_DIR}/04b-rig-blank-desktop.png' });

      // 5. Tab 3: 5 States (1440x900) - Swing active + 5-state filmstrip
      await page.getByRole('button', { name: '5 States' }).first().click();
      await page.waitForTimeout(300);
      await page.getByRole('button', { name: /Swing/i }).first().click();
      await page.waitForTimeout(350);
      checks.push(await audit('05-states-swing-desktop'));
      await page.screenshot({ path: '${OUT_DIR}/05-states-swing-desktop.png', fullPage: true });

      // 6. Tab 4: Environments (430x932) - Home Loft
      await page.setViewportSize({ width: 430, height: 932 });
      await page.getByRole('button', { name: 'Rooms' }).first().click();
      await page.waitForTimeout(350);
      checks.push(await audit('06-env-home-430x932'));
      await page.screenshot({ path: '${OUT_DIR}/06-env-home-430x932.png' });

      // 6b. Tab 4: Environments - Athlete Locker at 1440x900
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.getByRole('button', { name: 'Athlete Locker' }).click();
      await page.waitForTimeout(300);
      checks.push(await audit('06b-env-locker-desktop'));
      await page.screenshot({ path: '${OUT_DIR}/06b-env-locker-desktop.png' });

      // 7. Tab 5: Specs & Audit (1440x900)
      await page.getByRole('button', { name: 'Specs & Audit' }).first().click();
      await page.waitForTimeout(300);
      checks.push(await audit('07-specs-desktop'));
      await page.screenshot({ path: '${OUT_DIR}/07-specs-desktop.png', fullPage: true });

      return JSON.stringify({ checks, errors, failedRequests });
    }`,
  ]);

  const report = extractResultJson(out);
  console.log('Art Lab II Live Browser Verification:', JSON.stringify(report, null, 2));

  for (const c of report.checks) {
    if (c.overflowX) throw new Error(`Horizontal overflow at ${c.label}: ${c.scrollW} > ${c.innerW}`);
    if (c.broken.length > 0) throw new Error(`Broken images at ${c.label}: ${c.broken.join(', ')}`);
    if (c.innerW <= 430 && c.headerPct > 15) {
      throw new Error(`Mobile sticky header exceeds 15%: ${c.headerPct}% at ${c.label}`);
    }
  }
  if (report.errors.length > 0) throw new Error(`Console/page errors: ${report.errors.join(' | ')}`);
  if (report.failedRequests.length > 0) throw new Error(`Failed requests: ${report.failedRequests.join(' | ')}`);

  console.log('ALL ART LAB II LIVE VERIFICATION CHECKS PASSED.');
} finally {
  try {
    pw(['close']);
  } catch {
    // ignore
  }
}
