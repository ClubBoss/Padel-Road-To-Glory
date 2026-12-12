import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { BROWSERS, DEEP_STEPS, FAST_STEPS, verdict } from './deep-verdict.mjs';

const sha = 'a'.repeat(40);
const rows = ids => ids.map(id => ({ id, status: 'pass' }));
const counters = { rounds: 30, notExactlyOneSettlement: 0, liveToldAppliedButLost: 0, otherMutationsLost: 0, mirrorMismatchAfterSync: 0, pageErrors: 0 };
const probes = { scenario: 'authority-recovery-probes', reconnected: true, resetFencesStale: true, conflictingMirror: true, versionChange: true, blockedUpgrade: true, pageErrors: 0 };
for (const [description, edit, expected] of [
  ['valid', () => {}, true],
  ['missing report', (dir) => rmSync(join(dir, 'fast-webkit.json')), false],
  ['empty report', (_, report) => { report.results = []; }, false],
  ['malformed report', (dir) => writeFileSync(join(dir, 'fast-webkit.json'), '{'), false],
  ['missing required coverage', (_, report) => { report.results.pop(); }, false],
  ['duplicate scenario', (_, report) => { report.results[0] = report.results[1]; }, false],
  ['unexpected skip', (_, report) => { report.results[0].status = 'skip'; }, false],
  ['control missing or assertion failed', (_, report) => { report.results[0].status = 'fail'; report.results[0].error = 'required control not found'; }, false],
  ['step never executed', (_, report) => { delete report.results[0].status; }, false],
  ['SHA mismatch', (_, report) => { report.sha = 'b'.repeat(40); }, false],
]) test(description, () => {
  const directory = mkdtempSync(join(tmpdir(), 'padel-verdict-'));
  const write = (file, data) => writeFileSync(join(directory, file + '.json'), JSON.stringify(data));
  try {
    for (const browser of BROWSERS) {
      const deep = { sha, browser, results: rows(DEEP_STEPS) };
      write('fast-' + browser, { sha, browser, entry: '/', ok: true, steps: rows(FAST_STEPS) });
      write('authority-' + browser, { sha, browser, report: [probes, { ...counters, scenario: 'authority-all-adopt' }, { ...counters, scenario: 'authority-with-rogue' }] });
      if (browser === 'webkit') edit(directory, deep);
      write('deep-' + browser, deep);
    }
    assert.equal(verdict(directory, sha).ok, expected);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
