import {EQUIPMENT_CATALOG,PARTNERS_CATALOG} from '../../content/catalogs/gameCatalog';
import {creditCash} from '../economy/ledger';
import {addCareerXp} from '../engine';
import {applyReadinessDelta} from '../needs/needs';
import {syncDiscoveryState} from '../discovery/discovery';
import {simulatePracticeMatch,type PracticeMatch} from './practiceMatch';
import {validShortSet} from './scoreValidation';
import type {MatchPlan} from './rallyTrace';
import type {AthleteState} from '../types';
import {Mulberry32Rng} from '../../adapters/rng/prng';

const SEMI={name:'Jade & Rui',axes:{power:8,agility:7,control:7}};
const FINALISTS=[{name:'Tess & Omar',axes:{power:9,agility:8,control:8}},{name:'Eva & Ben',axes:{power:7,agility:10,control:8}}] as const;
export interface CupReceipt { season:number; round:0|1; match:PracticeMatch; cashCents:number; xp:number; settledAtMs:number; }
export interface CupEdition {season:number; finalist:0|1; results:CupReceipt[];}
export interface CupProgress {entered:number;titles:number;finals:number;latest:CupEdition;}
export function cupSeason(s:AthleteState){return Math.floor(s.league.totalPlayed/3);}
export function cupQualified(s:AthleteState){return cupSeason(s)>=2&&s.league.totalWins>=3;}
export function cupFinished(e:CupEdition){return e.results.length===2||e.results.some(r=>r.match.winner==='opponent_pair');}
export function cupRival(e:CupEdition){return e.results.length===0?SEMI:FINALISTS[e.finalist];}
export function cupEntryAvailable(s:AthleteState){
 const p=s.story.cup;
 return s.careerStarted&&cupQualified(s)&&(!p||(cupFinished(p.latest)&&p.latest.season<cupSeason(s)))&&!s.activeActivity&&!s.activityQueue.length;
}
export function enterCup(s:AthleteState):{state:AthleteState;error?:string}{
 if(!cupEntryAvailable(s))return {state:s,error:'No new cup invitation yet.'};
 const season=cupSeason(s),old=s.story.cup;
 const rng=new Mulberry32Rng(s.createdAtMs+':cup-draw:'+season);
 // Deterministic bracket draw: only the other semifinal winner is generated, no invented score.
 const finalist=(rng.next()<0.5?0:1) as 0|1;
 const cup:CupProgress={entered:(old?.entered??0)+1,titles:old?.titles??0,finals:old?.finals??0,latest:{season,finalist,results:[]}};
 return {state:{...s,story:{...s.story,cup}}};
}
export function cupBlocker(s:AthleteState):string|undefined{
 const e=s.story.cup?.latest;
 if(!s.careerStarted||!e||cupFinished(e))return 'Enter a new cup first.';
 if(s.activeActivity||s.activityQueue.length)return 'Finish your current activity plan.';
 if(s.readiness.energy<25||s.readiness.nutrition<20||s.readiness.fatigue>70)return 'Recover or eat before competing.';
 return undefined;
}
export function playCup(s:AthleteState,season:number,round:number,nowMs:number,plan:MatchPlan='balanced'):{state:AthleteState;receipt?:CupReceipt;error?:string}{
 const error=cupBlocker(s),p=s.story.cup;
 if(error||!p||p.latest.season!==season||p.latest.results.length!==round)return {state:s,error:error??'This round is no longer current.'};
 const e=p.latest,rival=cupRival(e);
 const match=simulatePracticeMatch(s,s.createdAtMs+':regional-cup:'+season+':'+round,rival,plan);
 const won=match.winner==='player_pair',champion=won&&round===1;
 const receipt:CupReceipt={season,round:round as 0|1,match,cashCents:champion?9000:0,xp:won?36:20,settledAtMs:nowMs};
 const partner=PARTNERS_CATALOG[s.selectedPartnerId],racket=EQUIPMENT_CATALOG[s.equippedItems.racket]?.racketSpecs;
 const next:AthleteState={...s,...addCareerXp(s.careerLevel,s.careerXp,s.unspentAxisPoints,receipt.xp),
   economy:creditCash(s.economy,receipt.cashCents,'regional_cup:'+season+':'+round).ledger,
   reputation:s.reputation+(won?2:1),
   partnerChemistry:partner?{...s.partnerChemistry,[partner.id]:Math.min(100,(s.partnerChemistry[partner.id]??partner.baseChemistry)+3)}:s.partnerChemistry,
   readiness:applyReadinessDelta(s.readiness,{energy:-18,nutrition:-12,fatigue:Math.max(8,14+(racket?.fatiguePerMatchMod??0)),morale:won?6:-2}),
   story:{...s.story,cup:{...p,titles:p.titles+Number(champion),finals:p.finals+Number(won&&round===0),latest:{...e,results:[...e.results,receipt]}}}};
 return {state:{...next,discovery:syncDiscoveryState(next)},receipt};
}
export function validCup(raw:unknown,s:AthleteState):raw is CupProgress{
 if(!raw||typeof raw!=='object')return false;
 const p=raw as CupProgress,e=p.latest;
 if(!e||!Number.isSafeInteger(e.season)||e.season<2||e.season>cupSeason(s)||!cupQualified(s)||![0,1].includes(e.finalist)||!Array.isArray(e.results)||e.results.length>2)return false;
 if(![p.entered,p.titles,p.finals].every(n=>Number.isSafeInteger(n)&&n>=0)||p.entered<1||p.entered>e.season-1||p.finals>p.entered||p.titles>p.finals)return false;
 if(e.results.length===2&&e.results[0]?.match?.winner!=='player_pair')return false;
 for(let i=0;i<e.results.length;i++){
  const r=e.results[i]!,m=r?.match;
  if(!r||r.season!==e.season||r.round!==i||!Number.isFinite(r.settledAtMs)||!m||m.opponentName!==(i===0?SEMI:FINALISTS[e.finalist]).name||m.seed!==s.createdAtMs+':regional-cup:'+e.season+':'+i||!Array.isArray(m.events)||!m.events.length||m.events.length>=2000)return false;
  if(!['player_pair','opponent_pair'].includes(m.winner)||!['left','right'].includes(m.playerSide)||typeof m.playerName!=='string'||typeof m.partnerName!=='string'||!m.finalScore)return false;
  if(!m.events.every((v,j)=>v&&v.eventIndex===j&&v.pointNumber===j+1&&['player_pair','opponent_pair'].includes(v.winningPair)&&typeof v.commentary==='string'&&v.scoreAfter))return false;
  if(!validShortSet(m.events)||m.events.at(-1)?.winningPair!==m.winner||JSON.stringify(m.events.at(-1)?.scoreAfter)!==JSON.stringify(m.finalScore))return false;
  const won=m.winner==='player_pair';
  if(r.cashCents!==(won&&i===1?9000:0)||r.xp!==(won?36:20))return false;
 }
 const reached=e.results[0]?.match.winner==='player_pair'?1:0,champion=e.results[1]?.match.winner==='player_pair'?1:0;
 return p.finals>=reached&&p.finals-reached<=p.entered-1&&p.titles>=champion&&p.titles-champion<=p.finals-reached;
}
