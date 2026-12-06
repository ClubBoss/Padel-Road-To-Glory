import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const require = createRequire(resolve(process.env.PADEL_BROWSER_ROOT ?? '.', 'package.json'));
const { chromium } = require('playwright');
const evidence = process.env.SMOKE_EVIDENCE_DIR ?? 'artifacts/w13-session';
const url = process.env.SMOKE_URL ?? 'http://127.0.0.1:4173';
const targetMs = Number(process.env.PADEL_SESSION_MINUTES ?? 15) * 60_000;
const startKey = 'padel_road_to_glory_save_v1';
await mkdir(evidence, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 393, height: 852 } });
const started = Date.now();
const interactions = [];
const activities = new Map();
const matches = [];
const errors = [];
page.on('pageerror', error => errors.push(error.message));
const click = async (locator, label) => {
  await locator.click();
  interactions.push({ label, atMs: Date.now() - started });
};
const by = id => page.getByTestId(id);
const button = name => page.getByRole('button', { name, exact: typeof name === 'string' });
const navigate = name => click(page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('button', { name }), name.source);
const state = () => page.evaluate(key => JSON.parse(localStorage.getItem(key))?.state, startKey);
const active = by('active-activity-bar');
const capture = name => page.screenshot({ path: evidence + '/' + name + '.png' });
try {
  await page.goto(url, { waitUntil: 'networkidle' });
  assert.equal(await state(), undefined, 'Browser context starts without any career save');
  await click(page.locator('[data-start="true"]'), 'Begin career');
  await by('room-phaser-host').locator('canvas').waitFor();
  await capture('01-borrowed-room');

  async function activity(id, action, screenshot) {
    await click(action, 'Start ' + id);
    await active.waitFor();
    await page.waitForFunction(({ key, id }) => JSON.parse(localStorage.getItem(key))?.state?.activeActivity?.activityId === id,
      { key: startKey, id });
    const snapshot = (await state()).activeActivity;
    activities.set(snapshot.instanceId, { activityId: snapshot.activityId, durationMs: snapshot.durationMs });
    if (screenshot) await capture(screenshot);
    await active.waitFor({ state: 'hidden', timeout: snapshot.durationMs + 10000 });
    await page.waitForFunction(({ key, id }) => {
      const saved = JSON.parse(localStorage.getItem(key))?.state;
      return !saved?.activeActivity && saved?.lastActivityReceipt?.activityId === id;
    }, { key: startKey, id });
  }

  async function catalog(id, screenshot) {
    await click(by('open-actions-sheet'), 'Open activities');
    await activity(id, by('action-' + id).getByRole('button', { name: 'Start', exact: true }), screenshot);
  }

  await activity('work_cafe_shift', by('primary-action-cta'), '02-cafe');
  await catalog('train_wall_drills', '03-training');
  await click(button('Open the racket rack'), 'Open the racket rack');
  await click(button('Compare Specialized Rackets'), 'Go to racket comparison');
  const item = by('shop-item-racket_light_control');
  await click(by('compare-racket_light_control').locator('summary'), 'Compare Brisa vs the loaner');
  await capture('04-racket-comparison');
  await click(item.getByRole('button', { name: /^Order Brisa Feather Control/ }), 'Order Brisa');
  await navigate(/Home/);
  await click(button('Use the bed'), 'Open recovery bed');
  await activity('rest_bed_recovery', button(/Rest on Bed/), '05-recovery');
  await click(button('Open the racket rack'), 'Return to racket rack');
  const racketDialog = page.getByRole('dialog', { name: 'Wall Racket Rack' });
  if ((await state()).equippedItems.racket !== 'racket_light_control') {
    const brisa = racketDialog.getByText('Brisa Feather Control', { exact: true }).locator('../..');
    await click(brisa.getByRole('button', { name: 'Equip', exact: true }), 'Equip Brisa');
  }
  await click(button('Close Wall Racket Rack'), 'Close racket rack');
  await page.waitForFunction(key => JSON.parse(localStorage.getItem(key))?.state.equippedItems.racket === 'racket_light_control', startKey);
  await capture('06-equipped-racket');
  await navigate(/Court/);
  await click(by('toggle-court-prep'), 'Open game plan');
  await click(page.getByRole('radio', { name: /Patient defense/ }), 'Choose patient defense');
  await click(button('Close Match setup'), 'Close match setup');
  await capture('07-formation');

  async function play(kind, skip = false) {
    const matchStarted = Date.now();
    await click(by(kind === 'league' ? 'start-career-fixture' : 'start-practice-match'), 'Start ' + kind + ' set');
    await by('rally-court').waitFor();
    await capture('08-live-' + (matches.length + 1));
    if (skip) await click(button('See result'), 'See automatic result');
    else {
      await page.getByRole('combobox', { name: 'Playback speed', exact: true }).selectOption('1');
      interactions.push({ label: 'Select normal playback speed', atMs: Date.now() - started });
    }
    await by('match-insights').waitFor({ timeout: 245000 });
    const receipt = kind === 'league' ? await by('career-receipt').innerText() : null;
    matches.push({ kind, receipt, watchMs: Date.now() - matchStarted, trackedFullSet: !skip });
    await capture('09-result-' + matches.length);
    await click(button('Back to Court'), 'Return to court formation');
  }

  for (let i = 0; i < 3; i++) {
    if (await by('start-career-fixture').isDisabled()) {
      await navigate(/Home/);
      await catalog('rest_bed_recovery');
      await catalog('eat_pantry_bowl');
      await navigate(/Court/);
    }
    assert.equal(await by('start-career-fixture').isEnabled(), true, await by('local-league').innerText());
    await play('league', i === 1);
  }

  await navigate(/Home/);
  await click(by('home-quick-goals'), 'Check career goals');
  await click(by('personal-projects').locator('summary'), 'Open personal projects');
  await click(by('project-doubles'), 'Choose a pair worth trusting');
  await capture('10-personal-goal');
  await click(button('Close Career goals'), 'Return to the room');
  await catalog('train_partner_session', '11-partner-drill');
  await navigate(/Court/);

  // Run real 1x sets with different plans while comparing the new racket.
  const plans = [/Balanced/, /Net pressure/, /Patient defense/];
  for (let i = 0; Date.now() - started < targetMs; i++) {
    await click(by('toggle-court-prep'), 'Open game plan');
    await click(page.getByRole('radio', { name: plans[i % plans.length] }), 'Try ' + plans[i % plans.length].source);
    await click(button('Close Match setup'), 'Close match setup');
    await play('practice');
  }
  await navigate(/Home/);
  await capture('12-return-home');
  const saved = await state();
  assert.equal(saved.league.totalPlayed, 3, 'Practice must leave career settlement intact');
  assert.equal(saved.story.personalProject, 'doubles');
  assert.ok(Date.now() - started < 30 * 60_000);
  assert.deepEqual(errors, []);
} finally {
  await capture('last-state').catch(() => {});
  await writeFile(evidence + '/session.json', JSON.stringify({
    realElapsedMs: Date.now() - started, requestedMinimumMs: targetMs,
    acceleratedActivityMs: 0, engineActivityStarts: activities.size,
    scheduledEngineActivityMs: [...activities.values()].reduce((total, a) => total + a.durationMs, 0),
    interfaceInteractions: interactions.length, interactions, activities: [...activities.values()], matches, errors,
  }, null, 2));
  const finalSave = await state().catch(() => null);
  if (finalSave) await writeFile(evidence + '/save-summary.json', JSON.stringify({
    schemaVersion: finalSave.schemaVersion, played: finalSave.league.totalPlayed, project: finalSave.story.personalProject,
    racket: finalSave.equippedItems.racket, cashCents: finalSave.economy.cashCents,
  }, null, 2));
  await browser.close();
}
