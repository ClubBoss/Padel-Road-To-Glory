import { BASE_RACKET_V1, isLiveRacketVariantV1, racketVariantDelta } from '../bplus/racketChoiceV1';
import { applyRpg, type RpgState } from '../../lib/legacies/progression';
import { hasHeroMasteryMark, INTEGRATED_RPG_V5, isMasteredRpgMark, isNamedOrdinaryPair } from '../livePractice/heroMasteryV1';
import { hasOpponentPolicyMark } from '../livePractice/opponentPolicyV1';
import { CONVERGENCE_SCALE, isIntegratedRpgSetup, sportingSetupFromCareer, validHeroMasterySetup, validStaminaCareerSetup, validOpponentPolicySetup, type SportingSetup } from '../livePractice/sportingSetup';
import { isPostCrownOrdinaryLiveDraft, settleDeltaSportingScore, type DeltaState } from '../w19/deltaEngine';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { rewardInput, setupDigestOf, type LiveMatchRecord, type LiveOutcome } from './record';

export function preparedLiveSetup(s: DeltaState, rpg?: RpgState):SportingSetup|null {
  const draft = s.draft;
  if (!draft?.selected || !s.development || s.archive?.mode !== 'sport-stable' ||
      (s.cleared >= FRONTIERS.length && !isPostCrownOrdinaryLiveDraft(s)) || draft.arenaEvent || s.tour?.active) return null;
  const setup = sportingSetupFromCareer(s);
  const integrated = isIntegratedRpgSetup(draft);
  const projected = setup && rpg ? applyRpg(setup, rpg, integrated, isMasteredRpgMark(draft.heroMasteryV1)) : setup;
  if (projected && hasHeroMasteryMark(draft) && (!rpg || !validHeroMasterySetup(projected,CONVERGENCE_SCALE))) return null;
  if (projected && hasOpponentPolicyMark(draft) && (!rpg || !validOpponentPolicySetup(projected,CONVERGENCE_SCALE) ||
      s.trialPartner || draft.partnerId !== s.athlete.selectedPartnerId)) return null;
  if (projected && !validStaminaCareerSetup(projected,CONVERGENCE_SCALE)) return null;
  const choice = s.archive.racketChoiceV1;
  const model = choice?.selected;
  // The new IDs are only an input to the next ordinary V5 match, never to a past record.
  const allowRacketV2 = choice?.version === 2 && draft.heroMasteryV1 === INTEGRATED_RPG_V5;
  if (!projected || !rpg || s.athlete.economy.ledgerVersion !== 2 || !isLiveRacketVariantV1(model, integrated, allowRacketV2) ||
      rpg.earnedSets[choice!.seq-1] !== choice!.matchId || draft.archiveLoadout?.racket !== BASE_RACKET_V1 || draft.champion ||
      s.trialPartner || draft.partnerId !== s.athlete.selectedPartnerId ||
      (!integrated && (hasHeroMasteryMark(draft) || hasOpponentPolicyMark(draft))) ||
      !isNamedOrdinaryPair(draft.frontierIndex,draft.rivalName)) return projected;
  // This exact effective vector and the distinct equipment ID are part of the
  // setup digest. Quick/archive still use the original owned base family's stats.
  const [hero, ...others] = projected.athletes;
  const offset = racketVariantDelta(model);
  const axis = (key:keyof typeof offset) => (Math.round(hero.effective[key]*100)+offset[key])/100;
  return {...projected,racketVariantV1:model,
    athletes:[{...hero,effective:{power:axis('power'),agility:axis('agility'),control:axis('control')}}, ...others]};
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
