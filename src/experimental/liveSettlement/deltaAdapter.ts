import { sportingSetupFromCareer } from '../livePractice/sportingSetup';
import { settleDeltaSportingScore, type DeltaState } from '../w19/deltaEngine';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { rewardInput, setupDigestOf, type LiveMatchRecord, type LiveOutcome } from './record';

export function preparedLiveSetup(s: DeltaState) {
  const draft = s.draft;
  if (!draft?.selected || !s.development || s.archive?.mode !== 'sport-stable' ||
      s.cleared >= FRONTIERS.length || draft.arenaEvent || s.tour?.active) return null;
  return sportingSetupFromCareer(s);
}

/** Only call with the outcome produced by verifyLiveRecord. Bind it to the current frozen, locked preparation. */
export function settleWithLiveOutcome(s: DeltaState, record: LiveMatchRecord, verified: LiveOutcome): DeltaState | null {
  const setup = preparedLiveSetup(s);
  if (record.scale === 'pair-contextual-v1' || !setup || setup.seq !== s.matchSeq + 1 || setup.seq !== record.setup.seq ||
      setup.seed !== record.slot || setupDigestOf(setup, record.scale) !== record.setupDigest) return null;
  const next = settleDeltaSportingScore(s, rewardInput(verified));
  return next.matchSeq === setup.seq ? next : null;
}
