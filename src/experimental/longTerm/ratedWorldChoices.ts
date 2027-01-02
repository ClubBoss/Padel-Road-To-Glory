import {comparableCatalog} from './comparableRating';
import {earnedRatingPeak} from '../liveSettlement/ratingLedger';
/** Fresh long-rating TEST, fixed generated roster. Never derives sporting attributes from the athlete's rating. */
import type {CandidateSave} from '../liveSettlement/candidateSave';
import {LONG_WORLD_RATING_GATE,ratingStep,type WorldRatingTier} from '../liveSettlement/ratingLaws';
import {worldPairs} from './callPair';
import {worldCourtProfile,type WorldCourtProfileV1} from './worldCourtProfile';
import {worldEvidence} from './worldLedger';
import {FRONTIERS} from '../w181/idleBattlerEngine';
import {postCrownOrdinaryLivePair} from '../w19/deltaEngine';
export const LONG_WORLD_COHORT_WEEK=20;
export const WORLD_COHORTS=['open','regional','national','world'] as const;
const BANDS={open:[58,82],regional:[82,96],national:[96,108],world:[108,122]} as const;
export function worldCohort(p:WorldCourtProfileV1):WorldRatingTier{return p.rating<82?'open':p.rating<96?'regional':p.rating<108?'national':'world';}
export function worldCohortReference(p:WorldCourtProfileV1):number{
  const tier=worldCohort(p),[low,high]=BANDS[tier],span=(high-low)*10,within=Math.max(0,Math.min(span,Math.round(p.rating*10)-low*10));
  return LONG_WORLD_RATING_GATE[tier]-250+Math.floor((within*350+span/2)/span);
}
/** Prior title must actually finish before the ordinary match's sequence. Never reads a future title. */
export function worldLadderStage(save:CandidateSave, beforeSeq=save.delta.matchSeq+1):WorldRatingTier{
  for(const tier of WORLD_COHORTS){if(!save.rankedCupV1?.completed.some(e=>(e.tier??'open')===tier&&e.legs.length===2&&e.legs.every(l=>l.won)&&e.legs[1]!.seq<beforeSeq))return tier;}
  return 'world';
}
const rosterCache=new Map<string,readonly WorldCourtProfileV1[]>();
const cohortProfiles=(identity:string)=>{let roster=rosterCache.get(identity);if(!roster){if(rosterCache.size>7)rosterCache.clear();roster=worldPairs(identity).flatMap(p=>{const profile=worldCourtProfile(identity,p.id,LONG_WORLD_COHORT_WEEK);return profile?[profile]:[];});rosterCache.set(identity,roster);}return roster;};
export const worldLadderProfileForName=(identity:string,name:string)=>cohortProfiles(identity).find(p=>p.name===name);
export function admittedWorldLadderProfile(save:CandidateSave,p:WorldCourtProfileV1,beforeSeq=save.delta.matchSeq+1):boolean{
  return save.ratingV1?.law==='world-long-ladder'&&save.delta.cleared===FRONTIERS.length&&p.identity===save.identity&&p.week===LONG_WORLD_COHORT_WEEK&&WORLD_COHORTS.indexOf(worldCohort(p))<=WORLD_COHORTS.indexOf(worldLadderStage(save,beforeSeq));
}
export function ratedWorldChoices(save:CandidateSave){
  if(save.ratingV1?.law==='world-comparable-elo'){
    const s=save.delta,ledger=save.ratingV1,local=s.cleared<FRONTIERS.length;
    const stage=local?'local' as const:worldLadderStage(save),available=Boolean(save.visionLongTermV1===7&&save.rpg&&s.roadV1?.comparableV1===1&&s.world?.functional&&s.development&&s.archive?.mode==='sport-stable'&&!s.draft&&save.reservation===null&&!save.interrupted&&!ledger.open&&!save.rankedCupV1?.active&&!save.rankedWorldV1?.active&&!s.roadV1?.active&&!s.tour?.active&&!s.trialPartner&&!s.sportResearch&&!save.crownSeries?.active&&!save.earth&&!s.training&&!s.development?.home&&!s.development?.coach&&(local||worldEvidence(save)&&postCrownOrdinaryLivePair(s,FRONTIERS.at(-1)!.ordinaryRivals[0]!.name)));
    const peak=earnedRatingPeak(ledger.log);
    const pairs=available?comparableCatalog(save.identity).map(p=>{const profile=worldCourtProfile(save.identity,p.id,LONG_WORLD_COHORT_WEEK)!;return {id:p.id,name:p.name,style:p.style,reference:p.reference,cardAxes:profile.axes,cohort:worldCohort(profile),comparable:Math.abs(p.reference-ledger.rating)<=100,stakes:{win:ratingStep('world-comparable-elo',ledger.rating,'won',p.reference,ledger.field!,!local,true,peak).change,loss:ratingStep('world-comparable-elo',ledger.rating,'lost',p.reference,ledger.field!,!local,true,peak).change}};}).sort((a,b)=>Number(b.comparable)-Number(a.comparable)||(s.worldCourtHistoryV1?.[a.id]?.played??0)-(s.worldCourtHistoryV1?.[b.id]?.played??0)||Math.abs(a.reference-ledger.rating)-Math.abs(b.reference-ledger.rating)||a.id.localeCompare(b.id)):[];
    return {law:'world-comparable-elo' as const,stage,...(local?{clubIndex:s.cleared}:{}),available:available&&pairs.length>0,pairs,recommendedId:pairs.find(p=>p.comparable)?.id};
  }
  if(save.ratingV1?.law!=='world-long-ladder')return;
  const stage=worldLadderStage(save),s=save.delta;
  const available=Boolean(save.visionLongTermV1===7&&save.rpg&&s.cleared===FRONTIERS.length&&worldEvidence(save)&&!s.draft&&save.reservation===null&&!save.interrupted&&!save.ratingV1.open&&!save.rankedCupV1?.active&&!save.rankedWorldV1?.active&&!s.tour?.active&&!s.trialPartner&&!s.sportResearch&&!save.crownSeries?.active&&!save.earth&&!s.training&&!s.development?.home&&!s.development?.coach&&postCrownOrdinaryLivePair(s,FRONTIERS.at(-1)!.ordinaryRivals[0]!.name));
  const profiles=available?cohortProfiles(save.identity).filter(p=>admittedWorldLadderProfile(save,p)):[];
  const pairs=profiles.map(p=>{const reference=worldCohortReference(p),ledger=save.ratingV1!;return {id:p.pairId,name:p.name,style:p.style,reference,cardAxes:p.axes,cohort:worldCohort(p),stakes:{win:ratingStep('world-long-ladder',ledger.rating,'won',reference,ledger.field!,true,true).change,loss:ratingStep('world-long-ladder',ledger.rating,'lost',reference,ledger.field!,true,true).change}};}).sort((a,b)=>Number(b.cohort===stage)-Number(a.cohort===stage)||
    Number(b.reference>save.ratingV1!.rating)-Number(a.reference>save.ratingV1!.rating)||
    (s.worldCourtHistoryV1?.[a.id]?.played??0)-(s.worldCourtHistoryV1?.[b.id]?.played??0)||b.reference-a.reference||a.id.localeCompare(b.id));
  return {stage,available:available&&pairs.length>0,pairs,recommendedId:pairs[0]?.id};
}
