import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { browsers, newPage, OUT, serve, save } from './browser-helpers.mjs';

const name = process.env.BROWSER ?? 'chromium';
const fixture = JSON.parse(readFileSync(process.env.FIXTURES, 'utf8'));
const candidate = process.env.CANDIDATE_SHA;
if (!candidate || !OUT) throw new Error('Set CANDIDATE_SHA and OUT before running DEEP');
const { server, url } = await serve(process.env.DIST);
const browser = await browsers[name].launch();
const require = createRequire(resolve(process.env.PADEL_BROWSER_ROOT, 'package.json'));
const { AxeBuilder } = require('@axe-core/playwright');
const key = 'padel_road_to_glory_experiment_bplus_hybrid_art_v1';
const results = [];
const original = field => JSON.parse(JSON.parse(field.raw).payload);
const immutable = ({ clockMs, incomeRemainder, ...rest }) => rest;
const stage = page => page.locator('[data-testid="integrated-match-stage"][data-pack-ready="true"]');
const state = page => page.evaluate(k => JSON.parse(JSON.parse(localStorage.getItem(k)).payload), key);

async function waitSave(page, expression, value) {
  await page.waitForFunction(({ key, expression, value }) => {
    const raw = localStorage.getItem(key);
    if (!raw) return false;
    const state = JSON.parse(JSON.parse(raw).payload);
    const found = expression.reduce((at, part) => at?.[part], state);
    return JSON.stringify(found) === JSON.stringify(value);
  }, { key, expression, value }, { timeout: 10_000 });
}

async function test(id, options, fn) {
  if (process.env.SCENARIO && !id.startsWith(process.env.SCENARIO)) return;
  const { ctx, page } = await newPage(browser, options);
  page.setDefaultTimeout(12_000);
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  try {
    if (options?.fixture) {
      const at = original(options.fixture).clockMs + (options.offline ?? 0);
      await page.clock.setFixedTime(at);
      await ctx.addInitScript(({ key, raw }) => {
        if (!sessionStorage.getItem('test-fixture-installed')) {
          localStorage.setItem(key, raw);
          sessionStorage.setItem('test-fixture-installed', '1');
        }
      }, { key, raw: options.fixture.raw });
    }
    const details = await fn(page);
    assert.deepEqual(errors, [], 'fatal browser errors');
    results.push({ id, status: 'pass', details });
    console.log('PASS', name, id);
  } catch (error) {
    results.push({ id, status: 'fail', error: String(error).slice(0, 1000), pageErrors: errors });
    await page.screenshot({ path: resolve(OUT, `${name}-${id}-failure.png`) }).catch(() => {});
    console.error('FAIL', name, id, String(error).split('\n')[0]);
  } finally {
    await ctx.close();
  }
}

const open = async (page, route = '/') => {
  await page.goto(url + route);
  await page.getByTestId('v10e-home-play').waitFor();
};
const settle = async (page, seq, russian = false) => {
  await stage(page).waitFor();
  await page.getByRole('button', { name: russian ? 'Итог' : 'Result', exact: true }).first().click();
  await waitSave(page, ['matchSeq'], seq);
  await page.getByTestId('delta-result-scene').waitFor();
};

try {
  for (const mode of ['premium', 'comparison']) {
    await test(`fresh-win-${mode}`, { fixture: fixture.fresh }, async page => {
      await open(page, mode === 'comparison' ? '/?premium=0' : '/');
      const before = await state(page);
      await page.getByTestId('v10e-home-play').click();
      await settle(page, 1);
      const after = await state(page);
      assert.equal(after.last.match.winner, 'player_pair');
      assert.equal(after.wins, before.wins + 1);
      assert(after.xp > before.xp);
      assert.equal(after.archive.cases.length, before.archive.cases.length + 1);
      const receipt = after.archive.cases.at(-1);
      assert.equal(receipt.kind, 'earned');
      assert.equal(receipt.milestone, 'milestone:first-win');
      const reveal = mode === 'premium'
        ? page.getByRole('status', { name: 'Reward received', exact: true })
        : page.getByTestId('archive-item-reveal');
      await reveal.waitFor();
      const portrait = reveal.locator('[data-testid="art-item-portrait"]:visible');
      await portrait.waitFor();
      assert.equal(await portrait.getAttribute('data-model-id'), receipt.draws[0].id);
      await page.getByRole('heading', { name: 'Set won!', exact: true }).waitFor();
      if (mode === 'premium') {
        assert.match(await page.getByTestId('post-match-next-step').innerText(), /Qualify for Backyard Shield/);
      }
      await page.getByTestId('slice-develop').click();
      await page.getByTestId('athlete-overview').waitFor();
      await page.getByTestId('slice-upgrade-control').click();
      await waitSave(page, ['athlete', 'axes', 'control'], before.athlete.axes.control + 1);
      await page.getByTestId('slice-nav-home').click();
      await page.getByTestId('v10e-home-play').waitFor();
      const summary = immutable(await state(page));
      await page.reload();
      await page.getByTestId('v10e-home-play').waitFor();
      assert.deepEqual(immutable(await state(page)), summary);
      return { match: after.last.match.finalScore, receipt, economy: { archive: summary.archive, axes: summary.athlete.axes, xp: summary.xp, cash: summary.athlete.economy.cashCents } };
    });
  }

  await test('progressed-loss-replay', { fixture: fixture.loss }, async page => {
    await open(page);
    await page.getByTestId('v10e-home-play').click();
    await settle(page, fixture.loss.seq + 1);
    const lost = await state(page);
    assert.equal(lost.last.match.winner, 'opponent_pair');
    assert.equal(lost.wins, fixture.loss.wins);
    await page.getByRole('button', { name: 'Back to Court', exact: true }).click();
    await page.getByRole('button', { name: 'Replay last defeat', exact: true }).click();
    await stage(page).waitFor();
    await page.getByRole('button', { name: 'Result', exact: true }).first().click();
    await page.getByTestId('delta-result-scene').waitFor();
    assert.deepEqual(immutable(await state(page)), immutable(lost));
      await page.getByTestId('v9a-already-earned').waitFor();
      assert.equal(await page.getByTestId('premium-reward').count(), 0);
    return { score: lost.last.match.finalScore, seq: lost.matchSeq };
  });

  for (const expected of ['prize', 'duplicate']) {
    const s = fixture[expected];
    await test(`case-${expected}`, { fixture: s, width: 430 }, async page => {
      await open(page);
      await page.getByTestId('slice-shop').click();
      const tier = page.getByTestId('archive-shop').locator('details').filter({
        has: page.locator('summary').filter({ hasText: new RegExp('^Tier ' + s.tier + '$') }),
      });
      if (!await tier.evaluate(n => n.open)) await tier.locator('summary').click();
      await tier.getByRole('button', { name: 'Buy & open Sport', exact: true }).click();
      await waitSave(page, ['archive', 'cases', s.cases, 'id'], s.receipt.id);
      const after = await state(page);
      assert.deepEqual(after.archive.cases.at(-1), s.receipt);
      assert.equal(after.archive.ppHalf, s.ppHalf - 24 * s.tier);
      assert.equal(after.athlete.economy.cashCents, s.cash + s.receipt.cashCents);
      if (expected === 'duplicate') {
        assert.deepEqual(after.archive.owned, original(s).archive.owned);
        assert.equal(await page.getByTestId('premium-reward').getAttribute('data-tone'), 'duplicate');
      } else {
        await page.getByRole('button', { name: 'Keep current', exact: true }).click();
        assert.deepEqual((await state(page)).archive.equipped, original(s).archive.equipped);
        await page.reload();
        await page.getByTestId('slice-shop').click();
        await page.getByTestId('archive-direct-equip').first().click();
        const item = s.receipt.draws[0].id;
        await waitSave(page, ['archive', 'equipped', item.split(':')[1]], item);
      }
      return { receipt: s.receipt, ppHalf: after.archive.ppHalf };
    });
  }

  await test('prepare-equipment-training-tactic', { fixture: fixture.prize }, async page => {
    await open(page);
    await page.getByTestId('v10c-train-anchor').click();
    await page.getByTestId('v10c-start-home').click();
    await page.getByTestId('v10c-active-program').waitFor();
    assert((await state(page)).development.home);
    const owned = (await state(page)).archive.owned;
    assert(owned.length > 0);
    const item = owned[0];
    await page.getByTestId('living-home-kit-anchor').click();
    const model = page.locator(`[data-model="${item}"]`).first();
    if (!await model.isVisible()) {
      const slot = ['racket', 'shoes', 'jersey', 'shorts', 'overgrip', 'wristband'].indexOf(item.split(':')[1]);
      await page.getByTestId('archive-slot-list').getByRole('button').nth(slot).click();
    }
    await model.getByRole('button', { name: 'Equip', exact: true }).click();
    await waitSave(page, ['archive', 'equipped', item.split(':')[1]], item);
    await page.getByTestId('slice-nav-court').click();
    await page.locator('summary').filter({ hasText: /Game plan/ }).click();
    await page.locator('#delta-plan').selectOption('net_pressure');
    const expected = await page.getByTestId('delta-play').innerText();
    await page.getByTestId('delta-play').click();
    await stage(page).waitFor();
    const draft = (await state(page)).draft;
    assert.equal(draft.plan, 'net_pressure');
    assert.deepEqual(draft.archiveLoadout, (await state(page)).archive.equipped);
    assert(expected.includes(draft.rivalName));
    await settle(page, fixture.prize.seq + 1);
    return { item, plan: draft.plan, rival: draft.rivalName, trained: true };
  });

  await test('offline-housing-collection-story', { fixture: fixture.prize, offline: 9 * 3_600_000 }, async page => {
    await open(page);
    const returned = await state(page);
    assert.equal(returned.matchSeq, fixture.prize.seq);
    assert.deepEqual(returned.archive, original(fixture.prize).archive);
    assert(returned.bankCents > 0 || returned.athlete.economy.cashCents > fixture.prize.cash);
    await page.getByTestId('v10f-story').locator('details > summary').first().click();
    await page.getByTestId('v10f-chapter-0').locator('summary').click();
    await page.getByTestId('v10f-read').first().click();
    await waitSave(page, ['world', 'functional', 'storyRead'], 1);
    await page.getByTestId('living-home-desk-anchor').click();
    const housing = page.getByTestId('delta-improve-home').or(page.getByRole('button', { name: /Improve home|Upgrade home/i })).first();
    await housing.click();
    await waitSave(page, ['housing'], 1);
    await page.locator('[data-housing="1"]').waitFor();
    await page.getByTestId('living-home-kit-anchor').click();
    await page.getByTestId('archive-locker').waitFor();
    assert.deepEqual((await state(page)).archive.owned, returned.archive.owned);
    return { housing: 1, bankCents: returned.bankCents, storyRead: 1 };
  });

  await test('legacy-separate-save', { fixture: fixture.prize }, async page => {
    await open(page);
    const current = immutable(await state(page));
    await page.goto(url + '/delta');
    await page.getByTestId('w19-delta').waitFor();
    assert.equal(await page.getByTestId('premium-header').count(), 0);
    assert.deepEqual(immutable(await state(page)), current);
    await open(page);
    assert.deepEqual(immutable(await state(page)), current);
    return { isolated: true, retainedSeq: current.matchSeq };
  });

  await test('permanent-talent-eligibility', { fixture: fixture.endgame }, async page => {
    await open(page);
    const before = await state(page);
    assert.equal(before.cleared, 4);
    assert.equal(before.housing, 0);
    const room = page.getByTestId('living-world-room');
    assert.equal(await room.getAttribute('data-housing'), '0');
    await room.getByRole('heading', { name: 'Borrowed room', exact: true }).waitFor();
    await page.getByTestId('slice-nav-athlete').click();
    await page.getByTestId('athlete-view-talents').click();
    const panel = page.getByTestId('rpg-talents');
    await panel.waitFor();
    if (!await panel.evaluate(element => element.open)) await panel.locator('summary').first().click();
    const axis = ['power', 'agility', 'control'].find(a => before.athlete.axes[a] >= 6);
    assert(axis, 'fixture needs a permanent talent threshold');
    assert(before.xp >= 30);
    await page.getByTestId('rpg-branch-' + axis).click();
    await page.getByTestId('rpg-signature').click();
    await waitSave(page, ['equipped'], axis);
    const after = await state(page);
    assert.deepEqual(after.athlete.axes, before.athlete.axes);
    assert.deepEqual(after.archive.equipped, before.archive.equipped);
    return { axis, permanent: before.athlete.axes[axis], xpCost: before.xp - after.xp };
  });

  await test('reset-save-isolation', { fixture: fixture.prize }, async page => {
    const legacy = 'padel_road_to_glory_experiment_delta_v1';
    await open(page);
    await page.evaluate(([k, raw]) => localStorage.setItem(k, raw), [legacy, fixture.legacy]);
    await page.goto(url + '/delta');
    await page.getByTestId('w19-delta').waitFor();
    const legacyRaw = await page.evaluate(k => localStorage.getItem(k), legacy);
    assert(legacyRaw, 'legacy carrier save must exist');
    await page.evaluate(k => localStorage.setItem(k, 'deliberately corrupted synthetic save'), key);
    await open(page);
    await page.getByRole('button', { name: 'Discard save and restart', exact: true }).click();
    await page.getByRole('button', { name: 'Confirm discard', exact: true }).click();
    await page.getByRole('alert').filter({ hasText: 'Career data could not' }).waitFor({ state: 'hidden' });
    // A fresh career is written on its first action. Confirm through the native journal.
    await page.getByTestId('v10f-story').locator('summary').first().click();
    await page.getByTestId('v10f-chapter-0').locator('summary').click();
    await page.getByTestId('v10f-read').first().click();
    await waitSave(page, ['matchSeq'], 0);
    assert.equal(await page.evaluate(k => localStorage.getItem(k), legacy), legacyRaw);
    assert.equal((await state(page)).archive.cases.length, 0);
    return { legacyPreserved: true, fresh: true };
  });

  await test('live-exhibition-auto-and-assist', { fixture: fixture.fresh, reducedMotion: 'reduce' }, async page => {
    await open(page);
    const initial = immutable(await state(page));
    // Run the same fixed-step kernel with faster animation callbacks in the test only.
    await page.context().addInitScript(() => {
      if (!location.pathname.startsWith('/practice/live')) return;
      let tick = performance.now();
      window.requestAnimationFrame = cb => setTimeout(() => cb(tick += window.__qaFastFrames ? 96 : 0), window.__qaFastFrames ? 0 : 16);
      window.cancelAnimationFrame = clearTimeout;
    });
    await page.getByTestId('slice-nav-court').click();
    await page.getByTestId('career-live-entry').click();
    const court = page.getByTestId('live-practice-court');
    await court.waitFor();
    await page.locator('.live-practice[data-exhibition="true"]:is([data-phase="ready"],[data-phase="live"])').waitFor();
    assert.match(await page.locator('.live-practice-exhibition').textContent(), /no career rewards/i);
    const bounds = await court.boundingBox();
    await page.mouse.move(bounds.x + bounds.width * .27, bounds.y + bounds.height * .65);
    await page.mouse.down();
    await page.locator('.live-practice-stick:not([hidden])').first().waitFor();
    await page.mouse.move(bounds.x + bounds.width * .37, bounds.y + bounds.height * .68, { steps: 5 });
    await page.mouse.up();
    await page.locator('.live-practice-stick:not([hidden])').first().waitFor({ state: 'hidden' });
    await page.evaluate(() => { window.__qaFastFrames = true; });
    const result = page.getByTestId('live-set-result');
    await result.waitFor({ timeout: 90_000 });
    assert.match(await result.textContent(), /^Set (won|lost) · \d–\d$/);
    const outcome = await result.textContent();
    await page.getByRole('link', { name: 'Back to club' }).click();
    await page.getByTestId('v10e-home-play').waitFor();
    assert.deepEqual(immutable(await state(page)), initial);
    return { outcome, careerUnchanged: true, pointerReleased: true };
  });

  for (const width of [320, 390, 393, 430]) for (const lang of ['en', 'ru']) for (const zoom of [1, 1.25, 1.5]) {
    await test(`layout-${width}-${lang}-${zoom}`, { fixture: fixture.fresh, width, reducedMotion: 'reduce', locale: lang }, async page => {
      await open(page, lang === 'ru' ? '/?lang=ru' : '/');
      await page.addStyleTag({ content: `html { font-size: ${zoom * 100}% !important; }` });
      if (lang === 'ru') assert.match(await page.locator('.pc-rival-style').first().textContent(), /[А-Яа-я]/);
      const anchors = ['living-home-kit-anchor', 'v10c-train-anchor', 'living-home-desk-anchor'];
      for (const id of anchors) {
        const target = page.getByTestId(id);
        const box = await target.boundingBox();
        assert(box && box.width >= 44 && box.height >= 44, `${id} target: ${JSON.stringify(box)}`);
        await target.click({ trial: true, timeout: 2500 });
      }
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
      if (width === 320 && zoom === 1.5) {
        const violations = (await new AxeBuilder({ page }).withRules(['aria-prohibited-attr']).analyze()).violations;
        assert.deepEqual(violations.map(x => x.id), []);
      }
      const play = page.getByTestId('v10e-home-play');
      await play.focus();
      await play.press('Enter');
      const court = stage(page);
      await court.waitFor();
      const identity = await court.getByRole('img').getAttribute('aria-label');
      assert.match(identity, lang === 'ru' ? /Alex \(вы\).*Вы играете справа/ : /Alex \(you\).*You play on the right/);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
      const result = page.getByRole('button', { name: lang === 'ru' ? 'Итог' : 'Result', exact: true }).first();
      await result.click({ trial: true, timeout: 3500 });
      return { width, lang, zoom, reducedMotion: true };
    });
  }

  for (const width of [320, 390, 430]) for (const lang of ['en', 'ru']) {
    await test(`progressed-mobile-${width}-${lang}`, { fixture: fixture.endgame, width, reducedMotion: 'reduce', locale: lang }, async page => {
      const russian = lang === 'ru';
      await open(page, russian ? '/?lang=ru' : '/');
      const noOverflow = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
      const room = page.getByTestId('living-world-room');
      await room.getByRole('heading', { name: russian ? 'Съёмная комната' : 'Borrowed room', exact: true }).waitFor();
      assert.equal(await room.getAttribute('data-housing'), '0');
      assert.equal(await room.getAttribute('data-titles'), '4');
      assert(await noOverflow());
      await page.getByTestId('slice-nav-athlete').click();
      await page.getByTestId('athlete-view-partner').click();
      const side = page.getByTestId('delta-side-choice');
      await side.getByRole('button', { name: russian ? /^Слева/ : /^Left/ }).click();
      await waitSave(page, ['athlete', 'preferredSide'], 'left');
      await page.getByTestId('slice-nav-home').click();
      await page.getByTestId('v10e-home-play').click();
      await stage(page).waitFor();
      const identity = await stage(page).getByRole('img').getAttribute('aria-label');
      assert.match(identity, russian ? /Alex \(вы\).*Вы играете слева/ : /Alex \(you\).*You play on the left/);
      assert(await noOverflow());
      await settle(page, fixture.endgame.seq + 1, russian);
      const next = page.getByTestId('post-match-next-step');
      await next.getByText(russian ? 'Выбрать испытание Арены' : 'Choose an Arena challenge', { exact: true }).waitFor();
      await next.getByText(russian ? 'Завоюйте три кубка Арены' : 'Win all three Arena cups', { exact: true }).waitFor();
      assert(await noOverflow());
      await next.click();
      await page.getByTestId('delta-arena-cups').locator('summary').waitFor();
      assert.equal((await state(page)).draft, null);
      assert(await noOverflow());
      return { width, lang, housing: 0, titles: 4, side: 'left', next: 'arena-invitations' };
    });
  }
  const matched = results.filter(r => r.id.startsWith('fresh-win-') && r.status === 'pass');
  if (matched.length === 2) {
    try {
      assert.deepEqual(matched[0].details, matched[1].details);
      results.push({ id: 'matched-bplus-invariants', status: 'pass' });
    } catch (error) {
      results.push({ id: 'matched-bplus-invariants', status: 'fail', error: String(error).slice(0, 500) });
    }
  }
} finally {
  save(`deep-${name}.json`, { sha: candidate, browser: name, version: browser.version(), results });
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
if (results.length === 0 || results.some(r => r.status !== 'pass')) process.exitCode = 1;
