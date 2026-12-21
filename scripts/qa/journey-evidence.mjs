// Read-only companion to the candidate seal. Does not execute public, device or browser tests.
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { localCareerUrl } from '../local-career-profile.mjs';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const hash = x => typeof x === 'string' && /^[a-f0-9]{64}$/.test(x);
const sourceId = x => typeof x === 'string' && /^[a-f0-9]{40}$/.test(x);
const identityOf = x => sourceId(x?.commit) && sourceId(x?.tree);
const sameSource = (a, b) => identityOf(a) && identityOf(b) && a.commit === b.commit && a.tree === b.tree;
const equal = (x, n) => Number.isSafeInteger(x) && x === n;
const base = ['isolated', 'ordinary', 'noPageErrors'];
const fields = {
  'fresh-to-match': [...base, 'enteredOrdinaryLive'],
  'resume-one-payout': [...base, 'resumedSameSetup', 'retainedAttemptPrefix', 'exactReceipt', 'priorClaimsUnchanged'],
  'late-next-step': [...base, 'reachedLateCareer', 'nextLegalActionReady', 'careerUnchanged'],
};
const isCase = x => typeof x === 'string' && Object.hasOwn(fields, x);

function routeProfile(value) {
  try {
    const url = new URL(value);
    if (url.hostname !== '127.0.0.1' || url.protocol !== 'http:' || url.username || url.password || url.hash) return;
    const a633Career = url.searchParams.has('a633Career1');
    const expected = localCareerUrl({ port: Number(url.port), lang: url.searchParams.get('lang'),
      profile: 'full', staminaCareer: true, careerMastery: true, a633Career });
    url.searchParams.sort();
    expected.searchParams.sort();
    if (url.href === expected.href) return { profile: a633Career ? 'a633' : 'career-mastery', href: expected.href };
  } catch { /* No full supported local profile. */ }
}

function evidencePath(root, path, limit, existing = true) {
  if (typeof path !== 'string' || !path.split('/').every(v => /^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(v))) throw Error('bad reference');
  const full = resolve(root, path);
  if (!full.startsWith(root+sep)) throw Error('outside evidence root');
  if (!existing) {
    if (realpathSync(resolve(full, '..')) !== resolve(full, '..')) throw Error('alias directory');
  } else {
    const s = lstatSync(full);
    if (!s.isFile() || s.size > limit || realpathSync(full) !== full) throw Error('nonlocal or oversized reference');
  }
  return full;
}

function bytesFrom(root, ref, limit) {
  if (!hash(ref?.sha256)) throw Error('unpinned evidence');
  return readFileSync(evidencePath(root, ref.path, limit));
}

function validFacts(id, f) {
  if (!f || !fields[id].every(k => f[k] === true) || !Number.isSafeInteger(f.startSeq) || f.startSeq < 0) return false;
  if (id === 'fresh-to-match') return f.startSeq === 0 && f.endSeq === 0 && equal(f.startedNewSets, 1) && equal(f.claimDelta, 0);
  if (id === 'resume-one-payout') return equal(f.endSeq, f.startSeq+1) && equal(f.startedNewSets, 0) && equal(f.claimDelta, 1);
  return equal(f.endSeq, f.startSeq) && equal(f.startedNewSets, 0) && equal(f.claimDelta, 0);
}

export function assessJourneys(dir, manifest, identity, {htmlHash, entryHash}) {
  const meta = { scope: 'local evidence only', ...(identityOf(identity)
    ? {candidate:{commit:identity.commit,tree:identity.tree}} : {}) };
  if (!identityOf(identity) || !hash(htmlHash) || !hash(entryHash) || !sameSource(manifest?.candidate, identity))
    return { ...meta, ok: false, reason: 'candidate-manifest-mismatch' };
  const profile = manifest?.profile;
  if (manifest?.version !== 1 || !['career-mastery','a633'].includes(profile) || !manifest.cases ||
      Array.isArray(manifest.cases) || typeof manifest.cases !== 'object' || Object.keys(manifest.cases).some(id => !isCase(id)))
    return { ...meta, ok: false, reason: 'invalid-manifest' };
  const root = realpathSync(dir);
  const check = (id, entry) => {
    if (!entry) return 'case-missing';
    let report;
    try {
      const bytes = bytesFrom(root, entry.report, 3*1024*1024);
      if (digest(bytes) !== entry.report.sha256) return 'report-mismatch';
      report = JSON.parse(bytes);
    } catch { return 'report-unavailable'; }
    if (report?.kind === 'controlled-fixture') return 'controlled-only';
    if (report?.version !== 1 || !isCase(report?.case)) return 'legacy-observation';
    if (report.case !== id) return 'case-mismatch';
    if (!sameSource(report.candidate, identity) || report.htmlHash !== htmlHash || report.entryHash !== entryHash)
      return 'candidate-mismatch';
    if (routeProfile(report.route)?.profile !== profile) return 'profile-mismatch';
    if (id === 'fresh-to-match') {
      if (report.kind !== 'fresh-browser' || entry.fixture !== undefined || report.fixtureSha256 !== undefined)
        return 'fixture-mismatch';
    } else {
      if (report.kind !== 'authenticated-archive' || !hash(report.fixtureSha256) || report.fixtureSha256 !== entry.fixture?.sha256)
        return 'fixture-mismatch';
      try {
        if (digest(bytesFrom(root, entry.fixture, 32*1024*1024)) !== entry.fixture.sha256) return 'fixture-mismatch';
      } catch { return 'fixture-unavailable'; }
    }
    if (report.pass !== true || !validFacts(id, report.facts)) return 'criteria-not-met';
  };
  const cases = Object.keys(fields).map(id => {
    const reason = check(id, manifest.cases[id]);
    return reason ? { id, status: 'BLOCKED', reason } : { id, status: 'REUSABLE' };
  });
  return { ...meta, profile, ok: cases.every(row => row.status === 'REUSABLE'), cases };
}

/** Existing executors call this after their assertions, using observed route/hashes.
 * Filter the summary to the fixed contract; never serialize fixtures, logs, receipts or player data.
 * This is technical evidence reuse, not attestation of facts detached from the executor. */
export function writeJourneyReport(dir, path, run) {
  const {case: id, candidate, htmlHash, entryHash, kind, pass, facts, fixtureSha256} = run;
  const seen = routeProfile(run.route);
  const expectedKind = id === 'fresh-to-match' ? 'fresh-browser' : 'authenticated-archive';
  if (!isCase(id) || !identityOf(candidate) || !hash(htmlHash) || !hash(entryHash) || !seen ||
      ![expectedKind, 'controlled-fixture'].includes(kind) ||
      (id === 'fresh-to-match' ? fixtureSha256 !== undefined : !hash(fixtureSha256))) throw Error('Invalid journey observation');
  const safeFacts = Object.fromEntries([
    ...fields[id].map(k => [k, facts?.[k] === true]),
    ...['startSeq','endSeq','startedNewSets','claimDelta'].flatMap(k => Number.isSafeInteger(facts?.[k]) ? [[k, facts[k]]] : []),
  ]);
  const report = { version: 1, case: id, candidate: {commit:candidate.commit,tree:candidate.tree},
    htmlHash, entryHash, route: seen.href, kind, pass: pass === true, facts: safeFacts,
    ...(fixtureSha256 ? {fixtureSha256} : {}) };
  const bytes = JSON.stringify(report, null, 2)+'\n';
  writeFileSync(evidencePath(realpathSync(dir), path, 0, false), bytes, {flag:'wx',mode:0o600});
  return {path, sha256:digest(bytes)};
}
