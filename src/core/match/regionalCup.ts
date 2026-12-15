import { CURRENT_PAYOUT_VERSION, ECONOMY, payoutSchedule } from '../../content/catalogs/economyConfig';
import {EQUIPMENT_CATALOG,PARTNERS_CATALOG} from '../../content/catalogs/gameCatalog';
import {settleTechniqueMastery} from '../builds/mastery';
import {getRacketTuningLevel,racketTuningMatchModifiers} from '../progression/racketTuning';
import {recordPairProgress} from '../world/pairHistory';
import {creditCash, isExpandedLedger} from '../economy/ledger';
import {addCareerXp,addSkillXp} from '../engine';
import {matchSkillExperience,validMatchSkillXp,type MatchSkillXp} from './matchExperience';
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
export function cupPrize(tier:CupTier='regional'){return ECONOMY.cupPrize[tier];}
function eliteDrawDetails(seed:number,season:number){
 const rng=new Mulberry32Rng(seed+':elite-cup-draw:'+season);
 const semi=rng.nextInt(1,3),otherSemi1=rng.nextInt(3,5),otherSemi2=rng.nextInt(5,7);
 return {semi,otherSemi1,otherSemi2,final:rng.next()<0.5?otherSemi1:otherSemi2};
}
function eliteDraw(seed:number,season:number):number[]{const d=eliteDrawDetails(seed,season);return [0,d.semi,d.final];}
export interface CupReceipt { season:number; round:0|1|2; tier?:CupTier; match:PracticeMatch; payoutVersion?:number; cashCents:number; xp:number; settledAtMs:number; skillXp?:MatchSkillXp; }
export interface CupEdition {season:number; finalist:0|1; tier?:CupTier; partnerId?:string; draw?:number[]; withdrawn?:true; results:CupReceipt[];}
export interface CupProgress {entered:number;titles:number;finals:number;eliteTitles?:number;latest:CupEdition;}
export function cupSeason(s:AthleteState){return Math.floor(s.league.totalPlayed/3);}
export function cupQualified(s:AthleteState){return cupSeason(s)>=2&&s.league.totalWins>=3;}
export function eliteQualified(s:AthleteState){return cupSeason(s)>=4&&s.league.totalWins>=7&&(s.story.cup?.titles??0)-(s.story.cup?.eliteTitles??0)>=1;}
export function cupFinished(e:CupEdition){return e.withdrawn===true||e.results.length===cupRoundCount(e.tier)||e.results.some(r=>r.match.winner==='opponent_pair');}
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
export function withdrawCup(s:AthleteState):AthleteState{
 const p=s.story.cup;
 if(!p||cupFinished(p.latest))return s;
 return {...s,story:{...s.story,cup:{...p,latest:{...p.latest,withdrawn:true}}}};
}
export interface BracketMatch {label:string;left:string;right:string;advance?:string;score?:string;}
export function cupBracket(s:AthleteState,e:CupEdition):{round:string;matches:BracketMatch[]}[]{
 const your=(round:number,right:string):BracketMatch=>{
  const result=e.results[round],lost=e.results.slice(0,round).some(r=>r.match.winner==='opponent_pair');
  return {label:'Your path',left:lost?'Not reached':'Your pair',right,
   ...(result?{advance:result.match.winner==='player_pair'?'Your pair':right,score:result.match.finalScore.gamesPlayer+'-'+result.match.finalScore.gamesOpponent}:{})};
 };
 if(e.tier!=='elite'){
  return [{round:'Semifinals',matches:[your(0,SEMI.name),{label:'Other pairs',left:FINALISTS[0].name,right:FINALISTS[1].name,...(e.results.length?{advance:FINALISTS[e.finalist].name}:{})}]},
   {round:'Final',matches:[your(1,e.results.length?FINALISTS[e.finalist].name:'Other semifinal winner')]}];
 }
 const d=eliteDrawDetails(s.createdAtMs,e.season),name=(i:number)=>ELITE_RIVALS[i]!.name;
 const other=(label:string,a:number,b:number,w:number,visible:boolean):BracketMatch=>({label,left:name(a),right:name(b),...(visible?{advance:name(w)}:{})});
 return [{round:'Quarterfinals',matches:[your(0,name(0)),other('Other pairs',1,2,d.semi,e.results.length>=1),other('Other pairs',3,4,d.otherSemi1,e.results.length>=1),other('Other pairs',5,6,d.otherSemi2,e.results.length>=1)]},
  {round:'Semifinals',matches:[your(1,e.results.length?name(d.semi):'Quarterfinal winner'),{label:'Other pairs',left:e.results.length?name(d.otherSemi1):'Quarterfinal winner',right:e.results.length?name(d.otherSemi2):'Quarterfinal winner',...(e.results.length>=2?{advance:name(d.final)}:{})}]},
  {round:'Final',matches:[your(2,e.results.length>=2?name(d.final):'Other semifinal winner')]}];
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
 const skillXp=matchSkillExperience(match.events);
 const receipt:CupReceipt={skillXp,season,round:round as 0|1|2,tier:e.tier??'regional',match,payoutVersion:CURRENT_PAYOUT_VERSION,cashCents:champion?cupPrize(e.tier):0,xp:won?36:20,settledAtMs:nowMs};
 const partner=PARTNERS_CATALOG[s.selectedPartnerId],racket=EQUIPMENT_CATALOG[s.equippedItems.racket]?.racketSpecs;
 const tuneMods=racketTuningMatchModifiers(s.equippedItems.racket,getRacketTuningLevel(s,s.equippedItems.racket));
 const credit=creditCash(s.economy,receipt.cashCents,(e.tier==='elite'?'elite_cup:':'regional_cup:')+season+':'+round);
 if(isExpandedLedger(s.economy)&&receipt.cashCents>0&&!credit.applied)return {state:s,error:'Reward exceeds technical ledger headroom.'};
 const next:AthleteState={...s,...addCareerXp(s.careerLevel,s.careerXp,s.unspentAxisPoints,receipt.xp),
   economy:credit.ledger,
   reputation:s.reputation+(won?2:1),
   perkMastery:settleTechniqueMastery(s,match.events),
   skills:addSkillXp(s.skills,skillXp),
   partnerChemistry:partner?{...s.partnerChemistry,[partner.id]:Math.min(100,(s.partnerChemistry[partner.id]??partner.baseChemistry)+3)}:s.partnerChemistry,
   readiness:applyReadinessDelta(s.readiness,{energy:-18,nutrition:-12,fatigue:Math.max(8,14+(racket?.fatiguePerMatchMod??0)+tuneMods.fatigueMod),morale:won?6:-2}),
   story:{...recordPairProgress(s.story,s.selectedPartnerId,'match',won),cup:{...p,titles:p.titles+Number(champion),finals:p.finals+Number(won&&round===cupRoundCount(e.tier)-2),eliteTitles:(p.eliteTitles??0)+Number(champion&&e.tier==='elite'),latest:{...e,results:[...e.results,receipt]}}}};
 return {state:{...next,discovery:syncDiscoveryState(next)},receipt};
}
export function validCup(raw:unknown,s:AthleteState):raw is CupProgress{
 if(!raw||typeof raw!=='object')return false;
 const p=raw as CupProgress,e=p.latest;
 if(!e||!Number.isSafeInteger(e.season)||e.season<2||e.season>cupSeason(s)||!cupQualified(s)||![0,1].includes(e.finalist)||!Array.isArray(e.results)||e.results.length>cupRoundCount(e.tier))return false;
 if(![p.entered,p.titles,p.finals].every(n=>Number.isSafeInteger(n)&&n>=0)||p.entered<1||p.entered>e.season-1||p.finals>p.entered||p.titles>p.finals)return false;
 if(e.withdrawn!==undefined&&(e.withdrawn!==true||e.results.length===cupRoundCount(e.tier)||e.results.some(r=>r?.match?.winner==='opponent_pair')))return false;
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
  if(!validRecordedMatch(m)||!validMatchSkillXp(r.skillXp,m.events)||!m.events.every(v=>Boolean(v.rally)))return false;
  const won=m.winner==='player_pair';
  const schedule = payoutSchedule(r.payoutVersion);
  if(!schedule || r.cashCents!==(won&&i===cupRoundCount(e.tier)-1?schedule.cupPrize[e.tier ?? 'regional']:0)||r.xp!==(won?36:20))return false;
 }
 const reached=e.results[cupRoundCount(e.tier)-2]?.match.winner==='player_pair'?1:0,champion=e.results[cupRoundCount(e.tier)-1]?.match.winner==='player_pair'?1:0;
 if(e.tier==='elite'&&champion>(p.eliteTitles??0))return false;
 return p.finals>=reached&&p.finals-reached<=p.entered-1&&p.titles>=champion&&p.titles-champion<=p.finals-reached;
}
