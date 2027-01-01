import {markedThirdPair} from '../liveSettlement/threePairRoster';
import { admittedRoadFoe, roadFoeOf } from '../longTerm/preCrownRoad';
import type { MatchPlan } from '../../core/match/rallyTrace';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import type { DeltaState } from '../w19/deltaEngine';
import type { PrimaryAxes } from '../../core/types';
import { admittedCallPair, hasCallMark } from '../longTerm/callPair';

export type ClubRevisitV1 = Readonly<{version:1;club:number}>;
export const CLUB_REVISIT_FLAG='clubRevisit1';
export const CLUB_REVISIT_DB_SUFFIX='_club_revisit_test_v1';
const final=FRONTIERS.length-1;
const axes=['power','agility','control'] as const;
export function hasPremiumJourneyMark(value:unknown):boolean {return Boolean(value&&typeof value==='object'&&Object.hasOwn(value,'premiumJourneyV1'));}
export function hasClubRevisitMark(value:unknown):boolean {
  return Boolean(value && typeof value==='object' && Object.hasOwn(value,'clubRevisitV1'));
}
export function readClubRevisitMark(value:unknown):ClubRevisitV1|undefined {
  if(!value||typeof value!=='object'||Array.isArray(value))return;
  const m=value as ClubRevisitV1;
  if(Object.keys(m).length!==2||m.version!==1||!Number.isSafeInteger(m.club)||m.club<0||m.club>=final)return;
  return {version:1,club:m.club};
}
/** Same identity and relative style tilt as the earlier pair, never weaker on
 * any axis than either Arena peer. No dependence on a mutable progression level. */
export function veteranRevisitRival(club:number,rival:string){
  const m=readClubRevisitMark({version:1,club});
  const pair=m&&FRONTIERS[m.club]?.ordinaryRivals.find(p=>p.name===rival);
  if(!pair)return;
  const shift=Math.max(...axes.map(a=>Math.max(...FRONTIERS[final]!.ordinaryRivals.map(r=>r.axes[a]))-pair.axes[a]));
  return {...pair,axes:Object.fromEntries(axes.map(a=>[a,pair.axes[a]+shift])) as unknown as PrimaryAxes};
}
export function eligibleClubRevisitPairs(s:DeltaState) {
  if(s.cleared!==FRONTIERS.length||s.titles<FRONTIERS.length||!s.world?.functional||
    s.archive?.mode!=='sport-stable'||!s.development||s.athlete.economy.ledgerVersion!==2||
    s.draft||s.tour?.active||s.trialPartner||s.sportResearch)return [];
  return previouslyMetVeterans(s);
}
/** Permanent post-Crown veteran pool. All post-Crown revisits (ranked or ordinary)
 * require an already-recorded meeting; playing them never unlocks a new veteran.
 * Pure membership is available while a draft is reserved, unlike entry eligibility. */
export function previouslyMetVeterans(s:DeltaState){
  if (!s.world?.functional) return [];
  return FRONTIERS.slice(0,final).flatMap(club=>club.ordinaryRivals.flatMap(pair=>{
    const history=s.world!.rivals[pair.name];
    return history&&history.played>0&&history.played<=s.matchSeq-s.world!.importedSets?
      [{club:club.index,venue:club.name,rival:pair.name}]:[];
  }));
}
export function canPrepareClubRevisit(s:DeltaState,club:number,rival:string|undefined) {
  return eligibleClubRevisitPairs(s).some(p=>p.club===club&&p.rival===rival);
}
/** Transient presentation target. Equipment/technique revisions may change,
 * but a new athlete, played set, reserved match or illegal rival invalidates it. */
export type VeteranPreparationPick = Readonly<{club:number;rival:string;career:number;seq:number;plan:MatchPlan;side?:'left'|'right'}>;
export function validVeteranPreparation(s:DeltaState,pick:VeteranPreparationPick|undefined) {
  return pick && pick.career===s.athlete.createdAtMs && pick.seq===s.matchSeq &&
    canPrepareClubRevisit(s,pick.club,pick.rival) ? pick : undefined;
}
/** Never broadens the legacy identity helper. A separate frozen marker is mandatory. */
export function admittedClubOrdinaryPair(value:{frontierIndex:number;rivalName:string;clubRevisitV1?:ClubRevisitV1;champion?:boolean;bo3Leg?:unknown;thirdPairV1?:1}) {
  if(roadFoeOf(value))return admittedRoadFoe(value);
  if(Object.hasOwn(value,'thirdPairV1'))return markedThirdPair(value)&&!hasCallMark(value)&&!hasClubRevisitMark(value);
  if(hasCallMark(value))return admittedCallPair(value);
  if(!hasClubRevisitMark(value))return Number.isInteger(value.frontierIndex)&&
    Boolean(FRONTIERS[value.frontierIndex]?.ordinaryRivals.some(p=>p.name===value.rivalName));
  const mark=readClubRevisitMark(value.clubRevisitV1);
  return Boolean(mark&&value.frontierIndex===final&&value.champion===false&&value.bo3Leg===undefined&&
    veteranRevisitRival(mark.club,value.rivalName));
}
export function validClubRevisitAxes(value:{frontierIndex:number;rivalName:string;clubRevisitV1?:ClubRevisitV1;champion?:boolean;bo3Leg?:unknown},a:PrimaryAxes) {
  if(!hasClubRevisitMark(value))return true;
  const m=readClubRevisitMark(value.clubRevisitV1);
  const expected=m&&veteranRevisitRival(m.club,value.rivalName);
  return Boolean(admittedClubOrdinaryPair(value)&&expected&&axes.every(key=>a[key]===expected.axes[key]));
}

/** Cosmetic, monotone recognition from signed marked Live wins only. This is
 * independent of reward relevance: a prior ordinary win is not a veteran win. */
export type ClubRevisitWin=Readonly<{club:number;rival:string;seq:number;matchId:string}>;
export function clubRevisitProgress(s:DeltaState,wins:readonly ClubRevisitWin[]|undefined) {
  const pairs=eligibleClubRevisitPairs(s).map(p=>({...p,completed:Boolean(wins?.some(w=>w.club===p.club&&w.rival===p.rival))}));
  return {completed:pairs.filter(p=>p.completed).length,total:pairs.length,pairs};
}
export type ClubRevisitProgress = ReturnType<typeof clubRevisitProgress>;
export function nextClubRevisit(progress: ClubRevisitProgress | undefined) {
  return progress?.pairs.find(pair => !pair.completed);
}
/** Latest verified signed veteran result only, not an ordinary/stale rivalry record. */
export function clubRevisitResultProgress(s:DeltaState,wins:readonly ClubRevisitWin[]|undefined,
  record:import('../liveSettlement/record').LiveMatchRecord|undefined,earnedId:string|undefined,
  reward:{source:string;rival:string;won:boolean}|undefined):ClubRevisitProgress|undefined {
  if(!record?.setup.clubRevisitV1 || !admittedClubOrdinaryPair(record.setup) ||
    record.setup.seq!==s.matchSeq || record.matchId!==earnedId ||
    reward?.source!=='live' || reward.rival!==record.setup.rivalName ||
    reward.won!==(record.outcome.winner==='near'))return;
  return clubRevisitProgress(s,wins);
}
/** The court rules of a career that serves by hand carry their own name, one per version. */
const SERVICE_KERNEL:Readonly<Record<number,string>>={1:'live-kernel-d23-vision-manual-service-career-1',2:'live-kernel-d23-vision-service-fence-career-2',
  3:'live-kernel-d23-vision-service-rules-career-3',4:'live-kernel-d23-vision-manual-glass-1',5:'live-kernel-d23-vision-manual-catalogue-1',6:'live-kernel-d23-vision-sporting-choice-1'};
const servedByHand=({setup,kernelVersion}:Pick<import('../liveSettlement/record').LiveMatchRecord,'setup'|'kernelVersion'>)=>
  setup.primeSportV1===3&&setup.manualServiceCareerV1!==undefined&&(setup.skillWebV1?setup.manualServiceCareerV1===6&&kernelVersion===(setup.athleteIntegrationV1===1?'live-kernel-athlete-integration-v1':'live-kernel-skill-web-context-v1'):SERVICE_KERNEL[setup.manualServiceCareerV1]===kernelVersion);
export function validClubRevisitWins(raw:unknown,s:DeltaState,earnedSets:readonly string[]|undefined,latest?:import('../liveSettlement/record').LiveMatchRecord):boolean {
  // Careers that serve by hand did not write these wins down at first. Such a save is whole and must open; its next win is written down.
  const unwritten=Boolean(latest&&servedByHand(latest));
  if(raw===undefined)return !(latest?.setup.clubRevisitV1&&latest.outcome.winner==='near')||unwritten;
  if(!Array.isArray(raw)||raw.length<1||raw.length>final*2||s.cleared!==FRONTIERS.length||!s.world?.functional||!earnedSets)return false;
  const unique=new Set<string>();
  let last=s.world.importedSets;
  for(const unknown of raw) {
    if(!unknown||typeof unknown!=='object'||Array.isArray(unknown)||Object.keys(unknown).length!==4)return false;
    const w=unknown as ClubRevisitWin;
    const history=s.world.rivals[w.rival];
    if(!veteranRevisitRival(w.club,w.rival)||unique.has(w.rival)||!Number.isSafeInteger(w.seq)||w.seq<=last||
      w.seq>s.matchSeq||w.seq<=(s.world.lastSeries?.seq??0)||typeof w.matchId!=='string'||!/^[0-9a-f]{14}$/.test(w.matchId)||
      earnedSets[w.seq-1]!==w.matchId||!history||history.won<1||history.played<2)return false;
    // Latest evidence can still be independently bound to the actual signed record.
    if(w.seq===s.matchSeq&&(!latest||latest.matchId!==w.matchId||latest.setup.clubRevisitV1?.club!==w.club||
      latest.setup.rivalName!==w.rival||latest.outcome.winner!=='near'))return false;
    unique.add(w.rival);last=w.seq;
  }
  // No silent omission on the latest authentic marked victory, even on reload.
  return !(latest?.setup.clubRevisitV1&&latest.outcome.winner==='near'&&!unique.has(latest.setup.rivalName))||unwritten;
}
export function appendClubRevisitWin(
  wins:readonly ClubRevisitWin[]|undefined,before:DeltaState,after:DeltaState,
  record:import('../liveSettlement/record').LiveMatchRecord,
  winner:'near'|'far',
):readonly ClubRevisitWin[]|undefined {
  const {setup,matchId}=record;
  const m=readClubRevisitMark(setup.clubRevisitV1);
  // New local Prime TESTs retain the exact veteran admission law; a Cup final may legitimately be a
  // marked earlier-club veteran. Do not admit arbitrary future kernels or a mini-league veteran.
  const primeShape=setup.premiumJourneyV1===3&&setup.a633CareerV1===2&&setup.unifiedAlphaV1===1&&setup.staminaCareerV1===1;
  const plainPrime=primeShape&&!Object.hasOwn(setup,'rankedEventV1')&&!Object.hasOwn(setup,'rankedCupEventV1')&&
    (record.kernelVersion==='live-kernel-d23-vision-prime-xp-1'&&setup.primeSportV1===1||
     record.kernelVersion==='live-kernel-d23-vision-prime-physical-1'&&setup.primeSportV1===2||
     record.kernelVersion==='live-kernel-d23-vision-prime-endurance-1'&&setup.primeSportV1===3||servedByHand(record));
  const cup=setup.rankedCupEventV1;
  const cupFinal=primeShape&&setup.primeSportV1===3&&!!m&&!!cup&&Object.keys(cup).length===4&&
    ((record.kernelVersion==='live-kernel-d23-vision-ranked-cup-1'||servedByHand(record))&&cup.format==='cup-v1'&&cup.leg===1||
     (record.kernelVersion==='live-kernel-d23-vision-ranked-regional-1'||servedByHand(record))&&cup.format==='cup-regional-v1'&&(cup.leg===0||cup.leg===1))&&Number.isSafeInteger(cup.ordinal)&&cup.ordinal>0&&
    cup.rivalId==='club:'+FRONTIERS[m.club]!.id+':pair:'+setup.rivalName.toLowerCase().replace(' & ','-')&&!Object.hasOwn(setup,'rankedEventV1');
  if(!m||!(record.kernelVersion==='live-kernel-d23-club-revisit-1'||record.kernelVersion==='live-kernel-d23-premium-journey-revisit-1'||record.kernelVersion==='live-kernel-d23-premium-sporting-journey-1'||record.kernelVersion==='live-kernel-d23-premium-mastery-journey-1'||record.kernelVersion==='live-kernel-d23-vision-journey-1'||plainPrime||cupFinal)||record.outcome.winner!==winner||winner!=='near'||setup.seq!==before.matchSeq+1||after.matchSeq!==setup.seq||
    wins?.some(w=>w.rival===setup.rivalName)||!admittedClubOrdinaryPair(setup))return wins;
  const prior=before.world?.rivals[setup.rivalName],next=after.world?.rivals[setup.rivalName];
  if(!prior||prior.played<1||!next||next.played!==prior.played+1||next.won!==prior.won+1)return wins;
  return [...(wins??[]),{club:m.club,rival:setup.rivalName,seq:setup.seq,matchId}];
}
