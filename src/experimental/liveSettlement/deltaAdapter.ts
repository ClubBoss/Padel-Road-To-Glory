import { applyRpg, type RpgState } from '../../lib/legacies/progression';
import { hasHeroMasteryMark } from '../livePractice/heroMasteryV1';
import { hasOpponentPolicyMark } from '../livePractice/opponentPolicyV1';
import { CONVERGENCE_SCALE, sportingSetupFromCareer, validHeroMasterySetup, validOpponentPolicySetup } from '../livePractice/sportingSetup';
import { settleDeltaSportingScore, type DeltaState } from '../w19/deltaEngine';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { rewardInput, setupDigestOf, type LiveMatchRecord, type LiveOutcome } from './record';

export function preparedLiveSetup(s: DeltaState, rpg?: RpgState) {
  const draft = s.draft;
  if (!draft?.selected || !s.development || s.archive?.mode !== 'sport-stable' ||
      s.cleared >= FRONTIERS.length || draft.arenaEvent || s.tour?.active) return null;
  const setup = sportingSetupFromCareer(s);
  const projected = setup && rpg ? applyRpg(setup, rpg) : setup;
  if (projected && hasHeroMasteryMark(draft) && (!rpg || !validHeroMasterySetup(projected,CONVERGENCE_SCALE))) return null;
  if (projected && hasOpponentPolicyMark(draft) && (!rpg || !validOpponentPolicySetup(projected,CONVERGENCE_SCALE) ||
      s.trialPartner || draft.partnerId !== s.athlete.selectedPartnerId)) return null;
  return projected;
}

export function boundLiveSetup(s: DeltaState, record: LiveMatchRecord, rpg?: RpgState) {
  const setup = preparedLiveSetup(s, rpg);
  if (Boolean(rpg) !== (record.scale === CONVERGENCE_SCALE) || record.scale === 'pair-contextual-v1' || !setup || setup.seq !== s.matchSeq + 1 || setup.seq !== record.setup.seq ||
      setup.seed !== record.slot || setupDigestOf(setup, record.scale) !== record.setupDigest) return null;
  return setup;
}

/** Only call with the outcome produced by verifyLiveRecord. Bind it to the current frozen, locked preparation. */
export function settleWithLiveOutcome(s: DeltaState, record: LiveMatchRecord, verified: LiveOutcome, rpg?: RpgState): DeltaState | null {
  const setup = boundLiveSetup(s, record, rpg);
  if (!setup) return null;
  const next = settleDeltaSportingScore(s, rewardInput(verified));
  return next.matchSeq === setup.seq ? next : null;
}
