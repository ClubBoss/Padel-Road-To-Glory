import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const BROWSERS = ['chromium', 'firefox', 'webkit'];
export const FAST_STEPS = ['entry-route', 'home-visible', 'play-match-ready', 'result-and-save',
  'earned-result-and-development', 'reload-keeps-save', 'language-switch-keeps-mode-and-save', 'no-page-errors'];
export const DEEP_STEPS = [
  'fresh-win-premium', 'fresh-win-comparison', 'matched-bplus-invariants',
  'progressed-loss-replay', 'case-prize', 'case-duplicate', 'prepare-equipment-training-tactic',
  'offline-housing-collection-story', 'legacy-separate-save', 'permanent-talent-eligibility',
  'reset-save-isolation', 'live-exhibition-auto-and-assist',
  ...[320, 390, 393, 430].flatMap(width => ['en', 'ru'].flatMap(locale => [1, 1.25, 1.5].map(zoom => `layout-${width}-${locale}-${zoom}`))),
  ...[320, 390, 430].flatMap(width => ['en', 'ru'].map(locale => `progressed-mobile-${width}-${locale}`)),
];
const COUNTERS = ['notExactlyOneSettlement', 'liveToldAppliedButLost', 'otherMutationsLost', 'mirrorMismatchAfterSync', 'pageErrors'];
const PROBES = ['reconnected', 'resetFencesStale', 'conflictingMirror', 'versionChange', 'blockedUpgrade'];

function exactIds(rows, ids, label) {
  assert(Array.isArray(rows) && rows.length > 0, `${label}: empty or malformed report`);
  assert.deepEqual(rows.map(row => row.id).sort(), [...ids].sort(), `${label}: incomplete or unexpected coverage`);
  for (const row of rows) assert.equal(row.status, 'pass', `${label}:${row.id} ${row.error ?? row.status}`);
}

export function verdict(dir, sha) {
  assert(/^[a-f0-9]{40}$/.test(sha ?? ''), 'Require a full candidate SHA');
  const errors = [];
  for (const browser of BROWSERS) for (const suite of ['fast', 'deep', 'authority']) {
    const filename = `${suite}-${browser}.json`;
    try {
      const report = JSON.parse(readFileSync(resolve(dir, filename), 'utf8'));
      assert.equal(report.sha, sha, 'candidate SHA mismatch');
      assert.equal(report.browser, browser, 'browser mismatch');
      if (suite === 'fast') {
        assert.equal(report.entry, '/', 'FAST must open root');
        assert.equal(report.ok, true, 'smoke did not pass');
        exactIds(report.steps, FAST_STEPS, filename);
      } else if (suite === 'deep') {
        exactIds(report.results, DEEP_STEPS, filename);
      } else {
        const race = report.report;
        assert(Array.isArray(race), 'malformed race report');
        const probes = race.find(row => row.scenario === 'authority-recovery-probes');
        for (const field of PROBES) assert.equal(probes?.[field], true, field);
        assert.equal(probes.pageErrors, 0, 'probe page errors');
        for (const id of ['authority-all-adopt', 'authority-with-rogue']) {
          const rows = race.filter(row => row.scenario === id);
          assert.equal(rows.length, 1, `expected one ${id}`);
          assert.equal(rows[0].rounds, 30, `${id} wrong round count`);
          for (const field of COUNTERS) assert.equal(rows[0][field], 0, `${id} ${field}`);
        }
      }
    } catch (error) {
      errors.push(`${filename} ${error.message}`);
    }
  }
  return { ok: errors.length === 0, sha, browsers: BROWSERS, checksPerBrowser: FAST_STEPS.length + DEEP_STEPS.length + PROBES.length + 2, errors };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = verdict(process.argv[2], process.argv[3]);
  console.log(JSON.stringify(result, null, 2));
  process.exitCode = result.ok ? 0 : 1;
}
