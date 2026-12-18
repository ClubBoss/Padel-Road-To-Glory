import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { switchDeltaPartner, type DeltaState } from '../w19/deltaEngine';
import type { ClaimRow } from './claims';
import type { LiveMatchRecord } from './record';

export type VerifiedTrialPartner = Readonly<{
  career:number; seq:number; frontier:number; tried:string; previous:string;
  rival:string; matchId:string; slot:string; outcomeDigest:string; score:string; won:boolean;
}>;

/** Called only once the current Live result and its frozen preparation pass replay verification. */
export function readTrialPartner(before:DeltaState, after:DeltaState, record:LiveMatchRecord): VerifiedTrialPartner | undefined {
  const { setup, outcome } = record;
  const tried = before.trialPartner;
  const previous = before.athlete.selectedPartnerId;
  if (!tried || tried===previous || !Object.hasOwn(PARTNERS_CATALOG,tried) ||
      before.draft?.partnerId!==tried || setup.partnerId!==tried || setup.champion || setup.bo3Leg ||
      before.cleared<1 || before.cleared>=FRONTIERS.length || before.cleared!==after.cleared || setup.frontierIndex!==before.cleared ||
      before.tour?.active || after.tour?.active || after.matchSeq!==before.matchSeq+1 || setup.seq!==after.matchSeq ||
      setup.seed!==`${before.athlete.createdAtMs}:delta:${setup.seq}`) return;
  const fact:VerifiedTrialPartner = {career:before.athlete.createdAtMs,seq:after.matchSeq,frontier:after.cleared,tried,previous,
    rival:setup.rivalName,matchId:record.matchId,slot:record.slot,outcomeDigest:record.outcomeDigest,
    score:`${outcome.finalScore.gamesPlayer}–${outcome.finalScore.gamesOpponent}`,won:outcome.winner==='near'};
  if (!matchesTrialState(after,fact) ||
      (after.athlete.story.pairHistory?.[tried]?.played ?? 0) !== (before.athlete.story.pairHistory?.[tried]?.played ?? 0)+1) return;
  return Object.freeze(fact);
}

export function matchesTrialState(state:DeltaState, fact:VerifiedTrialPartner) {
  return state.athlete.createdAtMs===fact.career && state.matchSeq===fact.seq && state.cleared===fact.frontier &&
    state.athlete.selectedPartnerId===fact.previous && !state.trialPartner && !state.draft && !state.last &&
    !state.tour?.active && state.archive?.mode==='sport-stable' && Boolean(state.athlete.story.pairHistory?.[fact.tried]?.played);
}
export function appliedTrialClaim(row:ClaimRow | undefined, fact:VerifiedTrialPartner) {
  return row?.state==='applied' && row.slot===fact.slot && row.matchId===fact.matchId && row.outcomeDigest===fact.outcomeDigest;
}
export function signVerifiedTrial(state:DeltaState, fact:VerifiedTrialPartner) {
  return matchesTrialState(state,fact) ? switchDeltaPartner(state,fact.tried) : state;
}
export function trialResultEnabled(path:string, search:string) {
  const q=new URLSearchParams(search);
  return path==='/playtest' && q.getAll('trialSign1').length===1 && q.get('trialSign1')==='1' &&
    !['offline','localoffline','proof','seed','entry','savekey','mode'].some(k=>q.has(k));
}
