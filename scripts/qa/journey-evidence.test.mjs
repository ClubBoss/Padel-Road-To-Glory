import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, it } from 'vitest';
import { localCareerUrl } from '../local-career-profile.mjs';

const d = x => createHash('sha256').update(x).digest('hex');
const temp = [];
afterEach(() => { for (const dir of temp.splice(0)) rmSync(dir, { recursive: true, force: true }); });
const identity = { commit: 'a'.repeat(40), tree: 'b'.repeat(40) };
const hashes = { htmlHash: 'c'.repeat(64), entryHash: 'd'.repeat(64) };
const profile = 'career-mastery';
const cases = {
  'fresh-to-match': { startSeq: 0, endSeq: 0, enteredOrdinaryLive: true, startedNewSets: 1, claimDelta: 0 },
  'resume-one-payout': { startSeq: 15, endSeq: 16, resumedSameSetup: true, retainedAttemptPrefix: true,
    exactReceipt: true, priorClaimsUnchanged: true, startedNewSets: 0, claimDelta: 1 },
  'late-next-step': { startSeq: 15, endSeq: 15, reachedLateCareer: true, nextLegalActionReady: true,
    careerUnchanged: true, startedNewSets: 0, claimDelta: 0 },
};
function arrange() {
  const dir = mkdtempSync(join(tmpdir(), 'padel-journeys-'));
  temp.push(dir);
  mkdirSync(join(dir, 'proof'));
  const manifest = { version: 1, candidate: identity, profile, cases: {} };
  const set = (id, patch = {}) => {
    const name = 'proof/'+id+'.json';
    const fixture = id === 'fresh-to-match' ? undefined : { path: 'proof/'+id+'.archive', sha256: d(id+'-bytes') };
    if (fixture) writeFileSync(join(dir, fixture.path), id+'-bytes');
    const report = { version: 1, case: id, candidate: identity, ...hashes,
      route: localCareerUrl({ profile: 'full', staminaCareer: true, careerMastery: true }).href,
      kind: id === 'fresh-to-match' ? 'fresh-browser' : 'authenticated-archive',
      pass: true, facts: { isolated: true, ordinary: true, noPageErrors: true, ...cases[id] },
      ...(fixture ? { fixtureSha256: fixture.sha256 } : {}), ...patch };
    const bytes = JSON.stringify(report);
    writeFileSync(join(dir, name), bytes);
    manifest.cases[id] = { report: { path: name, sha256: d(bytes) }, ...(fixture ? { fixture } : {}) };
  };
  for (const id of Object.keys(cases)) set(id);
  return { dir, manifest, set };
}

it('checks all three existing journey slots against one sealed build without running anything', async () => {
  const { assessJourneys } = await import('./journey-evidence.mjs');
  const { dir, manifest } = arrange();
  const result = assessJourneys(dir, manifest, identity, hashes);
  expect(result.ok).toBe(true);
  expect(result.cases.map(r => [r.id, r.status])).toEqual(Object.keys(cases).map(id => [id,'REUSABLE']));
  expect(result).toHaveProperty('scope', 'local evidence only');
});

it('does not credit partial, controlled, legacy, wrong-profile, or wrong candidate observations', async () => {
  const { assessJourneys } = await import('./journey-evidence.mjs');
  const { dir, manifest, set } = arrange();
  set('fresh-to-match', { kind: 'controlled-fixture' });
  set('resume-one-payout', { route: localCareerUrl({ profile: 'full', staminaCareer: true, careerMastery: true, a633Career: true }).href });
  set('late-next-step', { HEAD: identity.commit, version: undefined, case: undefined, raw: 'NOT FOR OUTPUT' });
  let result = assessJourneys(dir, manifest, identity, hashes);
  expect(result.ok).toBe(false);
  expect(result.cases.map(r => r.reason)).toEqual(['controlled-only','profile-mismatch','legacy-observation']);
  expect(JSON.stringify(result)).not.toContain('NOT FOR OUTPUT');
  set('fresh-to-match', { candidate: { ...identity, tree: 'x'.repeat(40) } });
  delete manifest.cases['resume-one-payout'];
  set('late-next-step', { facts: { ...cases['late-next-step'], claimDelta: 1 } });
  result = assessJourneys(dir, manifest, identity, hashes);
  expect(result.cases.map(r => r.reason)).toEqual(['candidate-mismatch','case-missing','criteria-not-met']);
});

it('rejects swapped archive bytes, stale reports, read-outside, and malformed exact package binding', async () => {
  const { assessJourneys } = await import('./journey-evidence.mjs');
  const { dir, manifest } = arrange();
  writeFileSync(join(dir, manifest.cases['resume-one-payout'].fixture.path), 'different archive bytes');
  writeFileSync(join(dir, manifest.cases['fresh-to-match'].report.path), 'post-hoc overwritten result');
  symlinkSync(join(dir, manifest.cases['late-next-step'].report.path), join(dir, 'proof/path-alias.json'));
  manifest.cases['late-next-step'].report.path = 'proof/path-alias.json';
  expect(assessJourneys(dir, manifest, identity, hashes).cases.map(c => c.reason))
    .toEqual(['report-mismatch', 'fixture-mismatch', 'report-unavailable']);
  expect(assessJourneys(dir, { ...manifest, candidate: {...identity, tree:'f'.repeat(40)} }, identity, hashes))
    .toMatchObject({ ok:false, reason:'candidate-manifest-mismatch' });
});

it('emits only whitelisted assertions from an existing runner and pins the result without overwrites', async () => {
  const { assessJourneys, writeJourneyReport } = await import('./journey-evidence.mjs');
  const { dir, manifest } = arrange();
  const fixture = manifest.cases['resume-one-payout'].fixture;
  const route = localCareerUrl({ profile: 'full', staminaCareer: true, careerMastery: true }).href;
  const run = {case:'resume-one-payout', candidate:{...identity,debug:'do not serialize'}, ...hashes,
    route, kind:'authenticated-archive', fixtureSha256:fixture.sha256, pass:true,
    facts:{...cases['resume-one-payout'], isolated:true, ordinary:true, noPageErrors:true, playerName:'private'},
    record:'private'};
  manifest.cases['resume-one-payout'].report = writeJourneyReport(dir, 'proof/resume-stamp.json', run);
  const serialized = readFileSync(join(dir,'proof/resume-stamp.json'),'utf8');
  expect(manifest.cases['resume-one-payout'].report.sha256).toBe(d(serialized));
  expect(serialized).not.toMatch(/private|playerName|debug|record/);
  expect(() => writeJourneyReport(dir, 'proof/resume-stamp.json', run)).toThrow();
  expect(() => writeJourneyReport(dir, 'proof/nonlocal.json', {...run,route:'http://localhost'})).toThrow();
  expect(assessJourneys(dir, manifest, identity, hashes).ok).toBe(true);
});
