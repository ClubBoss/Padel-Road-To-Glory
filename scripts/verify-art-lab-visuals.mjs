#!/usr/bin/env node
/**
 * Live Headless Chromium Verification & Screenshot Capture for Padel Art Lab.
 * Tests 393x852, 430x932, and 1440x900 viewports, checks zero broken images,
 * zero overflow, zero console/HTTP errors, ZIP download availability, and captures screenshots.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const APP_URL = process.env.ART_LAB_URL || 'http://localhost:3000';
const OUT_DIR = path.resolve('docs/evidence/art-lab');
const SESSION = 'art_lab_verify';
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
        await page.waitForTimeout(250);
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

      // 1. Desktop 1440x900 Compare All 4
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(${JSON.stringify(APP_URL)}, { waitUntil: 'networkidle' });
      await page.waitForTimeout(400);
      checks.push(await audit('desktop-compare-1440x900'));
      await page.screenshot({ path: '${OUT_DIR}/01-compare-desktop-1440x900.png' });

      // 2. Mobile 393x852 Compare
      await page.setViewportSize({ width: 393, height: 852 });
      checks.push(await audit('mobile-compare-393x852'));
      await page.screenshot({ path: '${OUT_DIR}/02-compare-mobile-393x852.png' });

      // 3. Scenes: 4P Match Scale Split A vs B at 393x852
      await page.getByRole('button', { name: 'Scenes' }).first().click();
      await page.waitForTimeout(250);
      await page.getByRole('button', { name: 'Split A vs B' }).click();
      checks.push(await audit('mobile-4p-split-393x852'));
      await page.screenshot({ path: '${OUT_DIR}/03-scenes-4p-split-393x852.png' });

      // 4. Scenes: Home Loft Finalist B at 430x932
      await page.setViewportSize({ width: 430, height: 932 });
      await page.getByRole('button', { name: 'Home' }).click();
      await page.getByRole('button', { name: 'B · Stylized 2D' }).click();
      checks.push(await audit('mobile-home-b-430x932'));
      await page.screenshot({ path: '${OUT_DIR}/04-scenes-home-b-430x932.png' });

      // 5. Scenes: Victory / Defeat Finalist B at 393x852
      await page.setViewportSize({ width: 393, height: 852 });
      await page.getByRole('button', { name: 'Victory / Defeat' }).click();
      checks.push(await audit('mobile-poses-b-393x852'));
      await page.screenshot({ path: '${OUT_DIR}/05-scenes-poses-b-393x852.png' });

      // 6. Equipment & Modular Layers at 1440x900 + 393x852
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.getByRole('button', { name: 'Equipment' }).first().click();
      await page.waitForTimeout(300);
      checks.push(await audit('desktop-equipment-1440x900'));
      await page.screenshot({ path: '${OUT_DIR}/06-equipment-desktop-1440x900.png' });

      await page.setViewportSize({ width: 393, height: 852 });
      checks.push(await audit('mobile-equipment-393x852'));
      await page.screenshot({ path: '${OUT_DIR}/07-equipment-mobile-393x852.png' });

      // 7. Evaluation & Architecture at 1440x900
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.getByRole('button', { name: 'Evaluation' }).first().click();
      await page.waitForTimeout(300);
      checks.push(await audit('desktop-evaluation-1440x900'));
      await page.screenshot({ path: '${OUT_DIR}/08-evaluation-desktop-1440x900.png' });

      // Verify ZIP export endpoint responds HTTP 200
      const zipStatus = await page.evaluate(async () => {
        const res = await fetch('/assets/art-lab/padel-art-lab-bundle.zip', { method: 'HEAD' });
        return { ok: res.ok, status: res.status, len: res.headers.get('content-length') };
      });

      return JSON.stringify({ checks, zipStatus, errors, failedRequests });
    }`,
  ]);

  const report = extractResultJson(out);
  console.log('Art Lab Live Browser Verification:', JSON.stringify(report, null, 2));

  for (const c of report.checks) {
    if (c.overflowX) throw new Error(`Horizontal overflow at ${c.label}: ${c.scrollW} > ${c.innerW}`);
    if (c.broken.length > 0) throw new Error(`Broken images at ${c.label}: ${c.broken.join(', ')}`);
    if (c.innerW <= 430 && c.headerPct > 15) {
      throw new Error(`Mobile sticky header exceeds 15%: ${c.headerPct}% at ${c.label}`);
    }
  }
  if (!report.zipStatus.ok) throw new Error(`ZIP bundle missing: ${JSON.stringify(report.zipStatus)}`);
  if (report.errors.length > 0) throw new Error(`Console/page errors: ${report.errors.join(' | ')}`);
  if (report.failedRequests.length > 0) throw new Error(`Failed requests: ${report.failedRequests.join(' | ')}`);

  console.log('ALL ART LAB VISUAL & FUNCTIONAL CHECKS PASSED.');
} finally {
  try {
    pw(['close']);
  } catch {
    // ignore
  }
}
