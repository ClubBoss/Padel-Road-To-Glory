import type { CandidateSnapshot } from './candidateCareer';
import { preparedLiveSetup } from './deltaAdapter';
import { canonicalJson } from './digest';

export function samePreparedCourt(expected: CandidateSnapshot, current: CandidateSnapshot | undefined): current is CandidateSnapshot {
  if (!current || current.row.careerId !== expected.row.careerId || current.row.rev < expected.row.rev
      || (current.row.rev === expected.row.rev && current.row.payload !== expected.row.payload)
      || current.save.identity !== expected.save.identity || !expected.save.reservation
      || current.save.reservation !== expected.save.reservation || !expected.save.delta.draft || !current.save.delta.draft
      || expected.save.interrupted?.finished || current.save.interrupted?.finished) return false;
  const setup = preparedLiveSetup(expected.save.delta, expected.save.rpg);
  const currentSetup = preparedLiveSetup(current.save.delta, current.save.rpg);
  // Allow a passive-only revision to advance, but never use a replacement or
  // longer checkpoint to enter a different court than the one selected.
  return Boolean(setup && currentSetup)
    && canonicalJson(setup) === canonicalJson(currentSetup)
    && canonicalJson(expected.save.delta.draft) === canonicalJson(current.save.delta.draft)
    && canonicalJson(expected.save.interrupted) === canonicalJson(current.save.interrupted);
}
