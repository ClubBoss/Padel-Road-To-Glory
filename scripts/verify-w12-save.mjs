import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const require = createRequire(resolve(process.env.PADEL_BROWSER_ROOT ?? '.', 'package.json'));
const { chromium } = require('playwright');
const evidence = process.env.SMOKE_EVIDENCE_DIR ?? 'artifacts/practice';
const current = process.env.SMOKE_URL ?? 'http://127.0.0.1:4173';
const baseline = process.env.SMOKE_BASELINE_URL ?? 'http://127.0.0.1:4174';
const key = 'padel_road_to_glory_save_v1';
await mkdir(evidence, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader'] });
const options = { viewport: { width: 393, height: 852 } };
const old = await browser.newPage(options);
const live = await browser.newPage(options);
const shot = (page, name) => page.screenshot({ path: evidence + '/w13-migration-' + name + '.png' });
const stored = page => page.evaluate(key => localStorage.getItem(key), key);
try {
  await old.clock.install();
  await old.goto(baseline, { waitUntil: 'networkidle' });
  await old.locator('[data-start="true"]').click();
  await old.locator('[data-phaser-ready="true"]').waitFor();
  await shot(old, 'w12-room');
  await old.getByTestId('home-alternative-train_wall_drills').click();
  await old.locator('canvas[data-venue="court"]').waitFor();
  await shot(old, 'w12-drill');
  await old.clock.fastForward(20000);
  await old.getByRole('button', { name: 'Explore court', exact: true }).click();
  await old.getByTestId('court-formation').waitFor();
  await shot(old, 'w12-formation');
  await old.getByTestId('start-career-fixture').click();
  await old.getByTestId('rally-court').waitFor();
  await old.getByRole('button', { name: 'See result', exact: true }).click();
  const receipt = await old.getByTestId('career-receipt').innerText();
  const raw = await stored(old);
  const saved = JSON.parse(raw).state;
  assert.equal(saved.league.totalPlayed, 1);
  assert.equal(saved.league.results.length, 1);

  await live.addInitScript(({ saveKey, raw }) => {
    if (localStorage.getItem(saveKey) === null) localStorage.setItem(saveKey, raw);
  }, { saveKey: key, raw });
  await live.goto(current, { waitUntil: 'networkidle' });
  await live.locator('[data-phaser-ready="true"]').waitFor();
  assert.equal(await live.locator('[data-start="true"]').count(), 0);
  await shot(live, 'w13-room');
  const nav = live.getByRole('navigation', { name: 'Primary navigation' });
  await nav.getByRole('button', { name: /Court/ }).click();
  await live.getByTestId('court-formation').waitFor();
  await shot(live, 'w13-formation');
  await live.getByTestId('toggle-match-history').click();
  await live.getByTestId('replay-court_opening').click();
  await live.getByRole('button', { name: 'See result', exact: true }).click();
  assert.equal(await live.getByTestId('career-receipt').innerText(), receipt);
  const postReplay = JSON.parse(await stored(live)).state;
  assert.deepEqual(postReplay.league, saved.league);
  assert.deepEqual(postReplay.equippedItems, saved.equippedItems);
  assert.equal(postReplay.economy.cashCents, saved.economy.cashCents);
  await writeFile(evidence + '/w13-migration.json', JSON.stringify({
    oldSchema: saved.schemaVersion, newSchema: postReplay.schemaVersion,
    leagueFixtures: postReplay.league.totalPlayed, savedReceipt: receipt,
    replayRecordEqual: true, gearEqual: true, cashEqual: true,
  }, null, 2));
  console.log('W12 save opened in production W13. Replay, ledger and kit matched.');
} finally {
  await browser.close();
}
