import type { VerifiedRearGlassSetback } from '../liveSettlement/candidateSave';
import type { DeltaState } from '../w19/deltaEngine';
import { preparationChoice, type PreparationTarget } from './rematchPreparation';
import type { NextMatch } from './waveX2Model';

export function sameAcademyRematch(state: DeltaState, fact: VerifiedRearGlassSetback | undefined,
    target: PreparationTarget | undefined, intent?: NextMatch | null) {
  return Boolean(fact && target && intent?.live && !intent.champion && !intent.arenaEvent && !intent.elite &&
    intent.rivalName === fact.rival && intent.ordinaryName === fact.rival && target.rival === fact.rival &&
    target.development === 'live' && !target.champion && target.seq === fact.seq && target.career === fact.career &&
    target.frontier === fact.frontier && !state.draft && !state.tour?.active && !state.training &&
    !state.development?.home && !state.development?.coach && preparationChoice(state,target,true));
}
