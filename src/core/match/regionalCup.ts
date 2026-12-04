import {EQUIPMENT_CATALOG,PARTNERS_CATALOG} from '../../content/catalogs/gameCatalog';
import {recordPairProgress} from '../world/pairHistory';
import {creditCash} from '../economy/ledger';
import {addCareerXp} from '../engine';
import {applyReadinessDelta} from '../needs/needs';
import {syncDiscoveryState} from '../discovery/discovery';
import {simulatePracticeMatch,type PracticeMatch} from './practiceMatch';
import {validRecordedMatch} from './recordedMatchValidation';
import type {MatchPlan} from './rallyTrace';
import type {AthleteState} from '../types';
import {Mulberry32Rng} from '../../adapters/rng/prng';

const SEMI={name:'Jade & Rui',axes:{power:8,agility:7,control:7}};
const FINALISTS=[{name:'Tess & Omar',axes:{power:9,agility:8,control:8}},{name:'Eva & Ben',axes:{power:7,agility:10,control:8}}] as const;
const ELITE_RIVALS=[
 {name:'Sofia & Marcus',axes:{power:10,agility:10,control:9}},
 {name:'Nadia & Tom',axes:{power:11,agility:9,control:11}},
 {name:'Viktor & Anya',axes:{power:9,agility:12,control:10}},
 {name:'Mika & Pablo',axes:{power:12,agility:10,control:11}},
 {name:'Lara & Theo',axes:{power:10,agility:12,control:11}},
 {name:'Ines & Roman',axes:{power:11,agility:10,control:13}},
 {name:'Ari & June',axes:{power:12,agility:12,control:10}},
] as const;
export type CupTier='regional'|'elite';
export function cupName(tier:CupTier='regional'){return tier==='elite'?'Champions Cup':'Regional Cup';}
export function cupRoundCount(tier:CupTier='regional'){return tier==='elite'?3:2;}
export function cupRoundName(tier:CupTier='regional',round:number){return round===cupRoundCount(tier)-1?'Final':tier==='elite'&&round===0?'Quarterfinal':'Semifinal';}
export function cupPrize(tier:CupTier='regional'){return tier==='elite'?16000:9000;}
function eliteDraw(seed:number,season:number):number[]{
 const rng=new Mulberry32Rng(seed+':elite-cup-draw:'+season);
 const semi=rng.nextInt(1,3),otherSemi1=rng.nextInt(3,5),otherSemi2=rng.nextInt(5,7);
 return [0,semi,rng.next()<0.5?otherSemi1:otherSemi2];
}
export interface CupReceipt { season:number; round:0|1|2; tier?:CupTier; match:PracticeMatch; cashCents:number; xp:number; settledAtMs:number; }
export interface CupEdition {season:number; finalist:0|1; tier?:CupTier; partnerId?:string; draw?:number[]; results:CupReceipt[];}
export interface CupProgress {entered:number;titles:number;finals:number;eliteTitles?:number;latest:CupEdition;}
export function cupSeason(s:AthleteState){return Math.floor(s.league.totalPlayed/3);}
export function cupQualified(s:AthleteState){return cupSeason(s)>=2&&s.league.totalWins>=3;}
export function eliteQualified(s:AthleteState){return cupSeason(s)>=4&&s.league.totalWins>=7&&(s.story.cup?.titles??0)-(s.story.cup?.eliteTitles??0)>=1;}
export function cupFinished(e:CupEdition){return e.results.length===cupRoundCount(e.tier)||e.results.some(r=>r.match.winner==='opponent_pair');}
export function cupRival(e:CupEdition,round=e.results.length){return e.tier==='elite'?ELITE_RIVALS[e.draw?.[round]??0]!:round===0?SEMI:FINALISTS[e.finalist];}
export function cupEntryAvailable(s:AthleteState){
 const p=s.story.cup;
 return s.careerStarted&&cupQualified(s)&&(!p||(cupFinished(p.latest)&&p.latest.season<cupSeason(s)))&&!s.activeActivity&&!s.activityQueue.length;
}
export function enterCup(s:AthleteState,tier:CupTier='regional'):{state:AthleteState;error?:string}{
 if(!cupEntryAvailable(s)||!['regional','elite'].includes(tier)||(tier==='elite'&&!eliteQualified(s)))return {state:s,error:'No new cup invitation yet.'};
 const season=cupSeason(s),old=s.story.cup;
 const rng=new Mulberry32Rng(s.createdAtMs+':cup-draw:'+season);
 // Deterministic bracket draw: only the other semifinal winner is generated, no invented score.
 const finalist=(rng.next()<0.5?0:1) as 0|1;
 const cup:CupProgress={entered:(old?.entered??0)+1,titles:old?.titles??0,finals:old?.finals??0,eliteTitles:old?.eliteTitles??0,latest:{season,finalist,tier,partnerId:s.selectedPartnerId,...(tier==='elite'?{draw:eliteDraw(s.createdAtMs,season)}:{}),results:[]}};
 return {state:{...s,story:{...s.story,cup}}};
}
export function cupBlocker(s:AthleteState):string|undefined{
 const e=s.story.cup?.latest;
 if(!s.careerStarted||!e||cupFinished(e))return 'Enter a new cup first.';
 if(e.partnerId&&e.partnerId!==s.selectedPartnerId)return 'Restore your registered cup partner before competing.';
 if(s.activeActivity||s.activityQueue.length)return 'Finish your current activity plan.';
 if(s.readiness.energy<25||s.readiness.nutrition<20||s.readiness.fatigue>70)return 'Recover or eat before competing.';
 return undefined;
}
export function playCup(s:AthleteState,season:number,round:number,nowMs:number,plan:MatchPlan='balanced'):{state:AthleteState;receipt?:CupReceipt;error?:string}{
 const error=cupBlocker(s),p=s.story.cup;
 if(error||!p||p.latest.season!==season||p.latest.results.length!==round)return {state:s,error:error??'This round is no longer current.'};
 const e=p.latest,rival=cupRival(e);
 const match=simulatePracticeMatch(s,s.createdAtMs+(e.tier==='elite'?':elite-cup:':':regional-cup:')+season+':'+round,rival,plan);
 const won=match.winner==='player_pair',champion=won&&round===cupRoundCount(e.tier)-1;
 const receipt:CupReceipt={season,round:round as 0|1|2,tier:e.tier??'regional',match,cashCents:champion?cupPrize(e.tier):0,xp:won?36:20,settledAtMs:nowMs};
 const partner=PARTNERS_CATALOG[s.selectedPartnerId],racket=EQUIPMENT_CATALOG[s.equippedItems.racket]?.racketSpecs;
 const next:AthleteState={...s,...addCareerXp(s.careerLevel,s.careerXp,s.unspentAxisPoints,receipt.xp),
   economy:creditCash(s.economy,receipt.cashCents,(e.tier==='elite'?'elite_cup:':'regional_cup:')+season+':'+round).ledger,
   reputation:s.reputation+(won?2:1),
   partnerChemistry:partner?{...s.partnerChemistry,[partner.id]:Math.min(100,(s.partnerChemistry[partner.id]??partner.baseChemistry)+3)}:s.partnerChemistry,
   readiness:applyReadinessDelta(s.readiness,{energy:-18,nutrition:-12,fatigue:Math.max(8,14+(racket?.fatiguePerMatchMod??0)),morale:won?6:-2}),
   story:{...recordPairProgress(s.story,s.selectedPartnerId,'match',won),cup:{...p,titles:p.titles+Number(champion),finals:p.finals+Number(won&&round===cupRoundCount(e.tier)-2),eliteTitles:(p.eliteTitles??0)+Number(champion&&e.tier==='elite'),latest:{...e,results:[...e.results,receipt]}}}};
 return {state:{...next,discovery:syncDiscoveryState(next)},receipt};
}
export function validCup(raw:unknown,s:AthleteState):raw is CupProgress{
 if(!raw||typeof raw!=='object')return false;
 const p=raw as CupProgress,e=p.latest;
 if(!e||!Number.isSafeInteger(e.season)||e.season<2||e.season>cupSeason(s)||!cupQualified(s)||![0,1].includes(e.finalist)||!Array.isArray(e.results)||e.results.length>cupRoundCount(e.tier))return false;
 if(![p.entered,p.titles,p.finals].every(n=>Number.isSafeInteger(n)&&n>=0)||p.entered<1||p.entered>e.season-1||p.finals>p.entered||p.titles>p.finals)return false;
 if(e.tier!==undefined&&!['regional','elite'].includes(e.tier))return false;
 if(e.partnerId!==undefined&&!PARTNERS_CATALOG[e.partnerId])return false;
 if(p.eliteTitles!==undefined&&(!Number.isSafeInteger(p.eliteTitles)||p.eliteTitles<0||p.eliteTitles>p.titles))return false;
 if(e.tier==='elite'&&(e.season<4||!eliteQualified(s)||JSON.stringify(e.draw)!==JSON.stringify(eliteDraw(s.createdAtMs,e.season))))return false;
 if(e.tier!=='elite'&&e.draw!==undefined)return false;
 if(e.finalist!==Number(new Mulberry32Rng(s.createdAtMs+':cup-draw:'+e.season).next()>=0.5))return false;
 if(e.results.slice(0,-1).some(r=>r?.match?.winner!=='player_pair'))return false;
 for(let i=0;i<e.results.length;i++){
  const r=e.results[i]!,m=r?.match;
  if(!r||r.season!==e.season||r.round!==i||!Number.isFinite(r.settledAtMs)||!m||m.opponentName!==cupRival(e,i).name||m.seed!==s.createdAtMs+(e.tier==='elite'?':elite-cup:':':regional-cup:')+e.season+':'+i||!Array.isArray(m.events)||!m.events.length||m.events.length>=2000)return false;
  if((r.tier??'regional')!==(e.tier??'regional')||(e.partnerId&&m.partnerName!==PARTNERS_CATALOG[e.partnerId]?.name))return false;
  if(!validRecordedMatch(m)||!m.events.every(v=>Boolean(v.rally)))return false;
  const won=m.winner==='player_pair';
  if(r.cashCents!==(won&&i===cupRoundCount(e.tier)-1?cupPrize(e.tier):0)||r.xp!==(won?36:20))return false;
 }
 const reached=e.results[cupRoundCount(e.tier)-2]?.match.winner==='player_pair'?1:0,champion=e.results[cupRoundCount(e.tier)-1]?.match.winner==='player_pair'?1:0;
 if(e.tier==='elite'&&champion>(p.eliteTitles??0))return false;
 return p.finals>=reached&&p.finals-reached<=p.entered-1&&p.titles>=champion&&p.titles-champion<=p.finals-reached;
}
