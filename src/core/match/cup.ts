import { EQUIPMENT_CATALOG, PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { creditCash } from '../economy/ledger';
import { addCareerXp } from '../engine';
import { applyReadinessDelta } from '../needs/needs';
import { syncDiscoveryState } from '../discovery/discovery';
import type { AthleteState,PrimaryAxes } from '../types';
import { competitionProgress,type CompetitionTier } from './competitionLadder';
import { simulatePracticeMatch,type PracticeMatch } from './practiceMatch';
import { isRecordedMatch } from './recordedMatch';
import type { MatchPlan } from './rallyTrace';

const CUPS = {
  local:{name:'Neighborhood Cup',base:6,prize:4500,runnerUp:1500},
  regional:{name:'Coastal Cup',base:9,prize:7500,runnerUp:2500},
  champion:{name:'Grand Masters Cup',base:13,prize:11000,runnerUp:3500},
} as const;
const RIVALS=[
  {name:'Rosa & Ben',delta:{power:1,agility:-1,control:0}},
  {name:'Eva & Max',delta:{power:-1,agility:1,control:0}},
  {name:'Luca & Zoe',delta:{power:0,agility:-1,control:1}},
] as const;
export type CupStatus='active'|'eliminated'|'runner_up'|'champion'|'withdrawn';
export interface CupReceipt {round:0|1;match:PracticeMatch;cashCents:number;xp:number;settledAtMs:number;}
export interface CupEntry {season:number;tier:CompetitionTier;partnerId:string;otherWinner:1|2;status:CupStatus;results:readonly CupReceipt[];}
export interface CupProgress {entries:number;titles:number;latest:CupEntry;}
export function cupDefinition(tier:CompetitionTier){return CUPS[tier];}
function otherWinner(state:AthleteState,season:number):1|2{return (Math.abs(Math.floor(state.createdAtMs/1000)+season*17)%2+1) as 1|2;}
/** Opponent-only results are compact seeded scores, not player-match point traces. */
export function otherBracketResults(s:AthleteState,e:CupEntry){
  const seed=Math.abs(Math.floor(s.createdAtMs/1000)+e.season*31);
  const loserGames=seed%3;
  const semi=e.otherWinner===1?'4-'+loserGames:loserGames+'-4';
  const finalWinner=(seed%2===0?0:e.otherWinner);
  return {semi,finalWinner:RIVALS[finalWinner]!.name,finalScore:finalWinner===0?'4-'+((seed+1)%3):((seed+1)%3)+'-4'};
}
export function cupRival(entry:CupEntry,round:0|1){
  const rival=RIVALS[round===0?0:entry.otherWinner]!,base=CUPS[entry.tier].base+(round===1?1:0);
  const axes:PrimaryAxes={power:base+rival.delta.power,agility:base+rival.delta.agility,control:base+rival.delta.control};
  return {name:rival.name,axes};
}
export function canEnterCup(s:AthleteState){
  return s.careerStarted&&Math.floor(s.league.totalPlayed/3)>=1&&!s.activeActivity&&!s.activityQueue.length
    &&s.story.cups?.latest.status!=='active'&&Math.floor(s.league.totalPlayed/3)>(s.story.cups?.latest.season??0);
}
export function enterCup(s:AthleteState):{state:AthleteState;error?:string}{
  if(!canEnterCup(s))return {state:s,error:'Complete a new league season before entering another cup.'};
  const season=Math.floor(s.league.totalPlayed/3),previous=s.story.cups;
  const latest:CupEntry={season,tier:competitionProgress(s).tier.id,partnerId:s.selectedPartnerId,otherWinner:otherWinner(s,season),status:'active',results:[]};
  return {state:{...s,story:{...s.story,cups:{entries:(previous?.entries??0)+1,titles:previous?.titles??0,latest}}}};
}
export function withdrawCup(s:AthleteState){
  const p=s.story.cups;
  if(!p||p.latest.status!=='active')return s;
  return {...s,story:{...s.story,cups:{...p,latest:{...p.latest,status:'withdrawn' as const}}}};
}
export function cupPlayBlock(s:AthleteState):string|undefined{
  const p=s.story.cups?.latest;
  if(!p||p.status!=='active')return 'No active cup.';
  if(s.selectedPartnerId!==p.partnerId)return 'Select your registered partner before playing.';
  if(s.activeActivity||s.activityQueue.length)return 'Finish your current activity plan first.';
  if(s.readiness.energy<25||s.readiness.nutrition<20||s.readiness.fatigue>70)return 'Recover or eat before competing.';
  return undefined;
}
export function playCupRound(s:AthleteState,season:number,round:number,nowMs:number,plan:MatchPlan='balanced'):{state:AthleteState;receipt?:CupReceipt;error?:string}{
  const p=s.story.cups,entry=p?.latest;
  const block=cupPlayBlock(s);
  if(block||!p||!entry||entry.season!==season||entry.results.length!==round||round>1||round<0)return {state:s,error:block??'This cup round is no longer current.'};
  const stage=round as 0|1,match=simulatePracticeMatch(s,s.createdAtMs+':cup:'+season+':'+round,cupRival(entry,stage),plan);
  const won=match.winner==='player_pair',status:CupStatus=round===0?(won?'active':'eliminated'):(won?'champion':'runner_up');
  const def=CUPS[entry.tier],cashCents=round===1?(won?def.prize:def.runnerUp):0,xp=won?36:20;
  const receipt:CupReceipt={round:stage,match,cashCents,xp,settledAtMs:nowMs};
  const partner=PARTNERS_CATALOG[entry.partnerId]!;
  const racket=EQUIPMENT_CATALOG[s.equippedItems.racket]?.racketSpecs;
  const next:AthleteState={...s,...addCareerXp(s.careerLevel,s.careerXp,s.unspentAxisPoints,xp),
    economy:creditCash(s.economy,cashCents,'cup:'+season+':'+round).ledger,
    reputation:s.reputation+(won?2:1),
    partnerChemistry:{...s.partnerChemistry,[partner.id]:Math.min(100,(s.partnerChemistry[partner.id]??partner.baseChemistry)+3)},
    readiness:applyReadinessDelta(s.readiness,{energy:-18,nutrition:-12,fatigue:Math.max(8,14+(racket?.fatiguePerMatchMod??0)),morale:won?6:-2}),
    story:{...s.story,cups:{...p,titles:p.titles+Number(status==='champion'),latest:{...entry,status,results:[...entry.results,receipt]}}}};
  return {state:{...next,discovery:syncDiscoveryState(next)},receipt};
}
export function validCupProgress(raw:unknown,s:AthleteState):raw is CupProgress{
  if(!raw||typeof raw!=='object')return false;
  const p=raw as CupProgress,e=p.latest;
  if(!e||!Number.isSafeInteger(p.entries)||p.entries<1||!Number.isSafeInteger(p.titles)||p.titles<0||p.titles>p.entries||
    !Number.isSafeInteger(e.season)||e.season<p.entries||e.season>Math.floor(s.league.totalPlayed/3)||
    !Object.hasOwn(CUPS,e.tier)||!Object.hasOwn(PARTNERS_CATALOG,e.partnerId)||e.otherWinner!==otherWinner(s,e.season)||
    !Array.isArray(e.results)||e.results.length>2)return false;
  for(let i=0;i<e.results.length;i++){
    const r=e.results[i];
    if(!r||r.round!==i||!Number.isFinite(r.settledAtMs)||!isRecordedMatch(r.match)||r.match.seed!==s.createdAtMs+':cup:'+e.season+':'+i||
      r.match.opponentName!==cupRival(e,i as 0|1).name||r.match.partnerName!==PARTNERS_CATALOG[e.partnerId]!.name)return false;
    const won=r.match.winner==='player_pair';
    if(r.xp!==(won?36:20)||r.cashCents!==(i===0?0:won?CUPS[e.tier].prize:CUPS[e.tier].runnerUp))return false;
    if(i===0&&!won&&e.results.length>1)return false;
  }
  const n=e.results.length,won=e.results.at(-1)?.match.winner==='player_pair';
  if(n===0&&e.status!=='active'&&e.status!=='withdrawn')return false;
  if(n===1&&(won?!['active','withdrawn'].includes(e.status):e.status!=='eliminated'))return false;
  if(n===2&&e.status!==(won?'champion':'runner_up'))return false;
  return e.status==='champion'?p.titles>=1:p.titles<p.entries;
}
