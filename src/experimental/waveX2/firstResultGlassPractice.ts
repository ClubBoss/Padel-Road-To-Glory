import type { VerifiedFirstGlassLesson } from '../liveSettlement/candidateSave';
import type { LiveMatchRecord } from '../liveSettlement/record';
import type { DeltaState } from '../w19/deltaEngine';
import { preparationChoice, sameOrdinaryLivePreparation, type PreparationTarget } from './rematchPreparation';

/** The drill can return only to an already legal, compatible ordinary Live setup. */
export function firstResultGlassPreparation(state:DeltaState,fact:VerifiedFirstGlassLesson|undefined,record:LiveMatchRecord|undefined,
  target:PreparationTarget|undefined,current?:PreparationTarget,remembered?:PreparationTarget){
  if (!fact || !record || !target || state.matchSeq!==1 || state.cleared!==0 || state.trialPartner || state.tour?.active ||
      state.last || state.draft || fact.career!==state.athlete.createdAtMs ||
      record.matchId!==fact.matchId || record.setup.rivalName!==fact.rival || record.setup.champion || record.setup.bo3Leg ||
      record.slot!==`${fact.career}:delta:1` || record.setup.seq!==1 || record.setup.frontierIndex!==0 ||
      target.champion || target.development!=='live' || !preparationChoice(state,target,true)) return;
  const held= [current,remembered].filter((prep):prep is PreparationTarget=>Boolean(prep && preparationChoice(state,prep,true)));
  if (held.some(prep=>prep.champion || prep.development!=='live' || prep.rival!==target.rival) ||
      (held.length===2 && !sameOrdinaryLivePreparation(held[0]!,held[1]))) return;
  return held[0] ?? target;
}
