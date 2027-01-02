import {smoothQualified,SMOOTH_EARLY_COUNT} from './comparableEconomy';
import { originalPassiveIncome } from './profileMarker';
/** Versioned local economy challenger only. Reward terms match the offline TEST.
 * No runtime route is enabled by this module. */
import type { DeltaArenaEvent, DeltaState, DeltaTourFormat } from '../w19/deltaEngine';
import { DELTA_ARENA_EVENTS, DELTA_TOUR_FORMATS } from '../w19/deltaEngine';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { ELITE_CASE_CAP } from '../v10d/career';
import { LONG_ATHLETE_THRESHOLDS } from '../../lib/legacies/progression';

export const PILOT_SPONSOR_STEP_CENTS_H = 1200;
export const PILOT_PP_PER_MILESTONE = 24;
export const ELITE_PILOT_MILESTONES = [{total:12,both:2},{total:16,both:3},{total:20,both:4},{total:24,both:5}] as const;
export const LATE_PILOT_MILESTONES = [
  {level:55,eligible:60,distinct:3},{level:65,eligible:80,distinct:4},{level:75,eligible:100,distinct:5},
  {level:85,eligible:120,distinct:6},{level:95,eligible:140,distinct:7},
] as const;

const n = (v:number|undefined) => Number.isSafeInteger(v) && v!>=0 ? v!:0;
export function pilotDistinctAchievements(s:DeltaState):number {
  if (s.cleared!==FRONTIERS.length) return 0;
  return DELTA_ARENA_EVENTS.filter(e=>s.arenaMedals?.includes(e)).length +
    DELTA_ARENA_EVENTS.filter(e=>s.arenaMedals?.includes(e)&&s.arenaMastery?.includes(e)).length +
    DELTA_TOUR_FORMATS.filter(f=>n(s.tour?.completed[f])>0).length +
    DELTA_TOUR_FORMATS.filter(f=>n(s.tour?.eliteCompleted?.[f])>0).length;
}
export function pilotSponsorBonusCentsH(s:DeltaState):number {
  // The conservative challenger keeps the original passive-income policy: no achievement supplement.
  return s.archive?.economyPilotV1===1 && !originalPassiveIncome(s.archive) ? PILOT_SPONSOR_STEP_CENTS_H*pilotDistinctAchievements(s):0;
}

export type PilotTourReceipt = {tier:'regular'|'elite';format:DeltaTourFormat;prior:readonly [number,number]};
export type PilotSportReceipt = {seq:number;mastery?:DeltaArenaEvent;tour?:PilotTourReceipt};
/** Append-only outcome evidence, not a writable points balance. Each winning
 * bit is corroborated by the canonical career total and latest recorded result;
 * rare achievement occurrences reconcile with extant medals and tour journal.
 * No historical sports result is re-minted. */
export type EconomyPilotHistory = {wins:string;sport:readonly PilotSportReceipt[]};
export const freshEconomyPilotHistory = ():EconomyPilotHistory => ({wins:'',sport:[]});

export function appendPilotHistory(before:DeltaState,after:DeltaState):EconomyPilotHistory|undefined {
  const p=before.archive?.economyPilotHistory;
  if (!p || p.wins.length!==before.matchSeq || after.matchSeq!==before.matchSeq+1 ||
      before.athlete.createdAtMs!==after.athlete.createdAtMs ||
      ![0,1].includes(after.wins-before.wins)) return;
  const mastery=after.arenaMastery?.find(e=>!before.arenaMastery?.includes(e));
  const active=before.tour?.active;
  let tour:PilotTourReceipt|undefined;
  if (active && !after.tour?.active && active.rounds.length===2){
    const tier=active.elite?'elite':'regular',format=active.format;
    const old=tier==='elite'?before.tour?.eliteCompleted?.[format]:before.tour?.completed[format];
    const count=tier==='elite'?after.tour?.eliteCompleted?.[format]:after.tour?.completed[format];
    if (n(count)===n(old)+1) tour={tier,format,prior:[active.rounds[0]!.seq,active.rounds[1]!.seq]};
  }
  const event=mastery||tour?{seq:after.matchSeq,...(mastery?{mastery}:{}),...(tour?{tour}:{})}:undefined;
  return {wins:p.wins+(after.wins>before.wins?'1':'0'),sport:event?[...p.sport,event]:p.sport};
}
interface PilotProgress {
  cleared:number; medals:number; mastery:number; regular:{styles:number;mastery:number}; elite:{styles:number;mastery:number};
  eligible:number; qualifiedXp:number; originalEliteCases:number;
}
function distinct(p:PilotProgress){
  return p.medals+p.mastery+DELTA_TOUR_FORMATS.filter(f=>p.regular[f]>0).length+DELTA_TOUR_FORMATS.filter(f=>p.elite[f]>0).length;
}
export type PilotPP={elitePP:number;latePP:number};
const totalPP=(p:PilotPP)=>p.elitePP+p.latePP;
export function pilotPpEntitlements(p:PilotProgress,explicitOnly=false):PilotPP {
  if(p.cleared!==FRONTIERS.length)return {elitePP:0,latePP:0};
  const elite=p.originalEliteCases===ELITE_CASE_CAP?ELITE_PILOT_MILESTONES.filter(m=>
    p.elite.styles+p.elite.mastery>=m.total&&Math.min(p.elite.styles,p.elite.mastery)>=m.both).length:0;
  const late=explicitOnly?0:LATE_PILOT_MILESTONES.filter(m=>p.qualifiedXp>=LONG_ATHLETE_THRESHOLDS[m.level-1]!&&
    p.eligible>=m.eligible&&distinct(p)>=m.distinct).length;
  return {elitePP:PILOT_PP_PER_MILESTONE*elite,latePP:PILOT_PP_PER_MILESTONE*late};
}
function currentProgress(s:DeltaState):PilotProgress{
  const eligibility=s.archive!.eligibility!,wins=s.archive!.economyPilotHistory!.wins;
  const smooth=s.archive!.comparableEconomyV1?smoothQualified(s.archive!.comparableEconomyV1.receipts,wins,s.archive!.comparableEconomyV1.v):undefined;
  let qualifiedXp=smooth?.xp??0;
  if(!smooth)for(let i=0;i<eligibility.length;i++) if(eligibility[i]==='1') qualifiedXp+=wins[i]==='1'?12:10;
  return {cleared:s.cleared,medals:s.arenaMedals?.length??0,mastery:s.arenaMastery?.length??0,
    regular:s.tour?.completed??{styles:0,mastery:0},elite:s.tour?.eliteCompleted??{styles:0,mastery:0},
    eligible:smooth?.count??s.archive!.eligibleSets!,qualifiedXp,
    originalEliteCases:s.archive!.cases.filter(c=>c.kind==='earned'&&/^milestone:elite:/.test(c.milestone)).length};
}
/** Display and settlement use exactly the same validated, cumulative terms. */
export function pilotEarnedPP(s:DeltaState):number{
  if(s.archive?.economyPilotV1!==1||!s.archive.economyPilotHistory)return 0;
  return totalPP(pilotPpEntitlements(currentProgress(s),(s.archive.comparableEconomyV1?.v??0)>=2));
}
export function pilotEliteEntitledPP(s:DeltaState):number{
  return s.archive?.economyPilotV1===1&&s.archive.economyPilotHistory?pilotPpEntitlements(currentProgress(s),(s.archive.comparableEconomyV1?.v??0)>=2).elitePP:0;
}
export function pilotLateEntitledPP(s:DeltaState):number{
  return s.archive?.economyPilotV1===1&&s.archive.economyPilotHistory?pilotPpEntitlements(currentProgress(s),(s.archive.comparableEconomyV1?.v??0)>=2).latePP:0;
}
export function pilotOriginalEliteCases(s:DeltaState):number{
  return s.archive?.cases.filter(c=>c.kind==='earned'&&/^milestone:elite:/.test(c.milestone)).length??0;
}
export function pilotRewardForSet(s:DeltaState,seq:number):PilotPP{
  return readEconomyPilotCredits(s)?.get(seq)??{latePP:0,elitePP:0};
}
export function pilotQualifiedXp(s:DeltaState):number {
  return s.archive?.economyPilotV1===1&&s.archive.economyPilotHistory?currentProgress(s).qualifiedXp:0;
}
const safeSeq=(v:unknown):v is number=>Number.isSafeInteger(v)&&Number(v)>0;
const exactKeys=(x:object,keys:readonly string[])=>Object.keys(x).every(k=>keys.includes(k));
/**
 * Chronological, fail-closed archive replay inputs. Credits are a derived map
 * of sequence -> new PP from earned sports milestones, usable *only after*
 * their precise set; no mutable granted-total or PP authority in the save.
 * Baseline historical archive draw/reward replay remains independent.
 */
export const independentComparableLocalMilestone=(s:DeltaState,seq:number,id:string):boolean=>
  s.roadV1?.comparableV1===1&&s.archive?.economyPilotHistory?.wins[seq-1]==='1'&&(id==='milestone:first-win'||/^win:[0-3]:[12]$/.test(id));
export function readEconomyPilotCredits(s:DeltaState):Map<number,PilotPP>|undefined {
  const p=s.archive,history=p?.economyPilotHistory;
  if(p?.economyPilotV1!==1||!history||!exactKeys(history,['wins','sport'])||
    typeof history.wins!=='string'||history.wins.length!==s.matchSeq||/[^01]/.test(history.wins)||
    (history.wins.match(/1/g)??[]).length!==s.wins||!Array.isArray(history.sport)||
    typeof p.eligibility!=='string'||p.eligibility.length!==history.wins.length)return;
  const eligible=p.eligibility, wins=history.wins;
  if(s.last&&(wins.at(-1)==='1')!==(s.last.match.winner==='player_pair'))return;
  const events=new Map<number,PilotSportReceipt>();
  let prev=0;
  for(const e of history.sport){
    if(!e||typeof e!=='object'||!exactKeys(e,['seq','mastery','tour'])||!safeSeq(e.seq)||
      e.seq<=prev||e.seq>s.matchSeq||eligible[e.seq-1]!=='1'||wins[e.seq-1]!=='1'||
      (!e.mastery&&!e.tour)||(e.mastery&&!DELTA_ARENA_EVENTS.includes(e.mastery)))return;
    if(e.tour){
      const t=e.tour;
      if(!exactKeys(t,['tier','format','prior'])||!['regular','elite'].includes(t.tier)||
        !DELTA_TOUR_FORMATS.includes(t.format)||!Array.isArray(t.prior)||t.prior.length!==2||
        !t.prior.every(safeSeq)||t.prior[0]>=t.prior[1]||t.prior[1]>=e.seq)return;
    }
    events.set(e.seq,e);prev=e.seq;
  }
  if(s.last && (events.get(s.matchSeq)?.mastery??undefined)!==(s.last.arenaMastered?s.last.arenaEvent:undefined))return;
  const earned=new Map<number,string>();
  for(const c of p.cases){
    if(c.kind!=='earned')continue;
    // New comparable career independently pays the two existing local achievement
    // cases for real wins, even when archive PP eligibility remains zero. The
    // exact native milestone list/order is separately checked in validArchive.
    // Do not add eligible credit, qualified XP, or exempt title/tour/cup cases.
    const localMilestone=independentComparableLocalMilestone(s,c.seq,c.milestone);
    if(earned.has(c.seq)||!safeSeq(c.seq)||c.seq>s.matchSeq||wins[c.seq-1]!=='1'||eligible[c.seq-1]!=='1'&&!localMilestone)return;
    earned.set(c.seq,c.milestone);
  }
  const medals=new Set<DeltaArenaEvent>(),mastery=new Set<DeltaArenaEvent>();
  const a:PilotProgress={cleared:0,medals:0,mastery:0,regular:{styles:0,mastery:0},elite:{styles:0,mastery:0},eligible:0,qualifiedXp:0,originalEliteCases:0};
  const credits=new Map<number,PilotPP>(),latest=new Map<string,readonly [number,number,number]>();
  let pp={elitePP:0,latePP:0},allMedalsSeq=0,lastTourSeq=0;
  for(let seq=1;seq<=s.matchSeq;seq++){
    if(p.comparableEconomyV1?p.comparableEconomyV1.receipts[seq-1]?.mark!=='none':eligible[seq-1]==='1'){
      if((p.comparableEconomyV1?.v??0)<2)a.qualifiedXp+=p.comparableEconomyV1&&a.eligible>=SMOOTH_EARLY_COUNT?(wins[seq-1]==='1'?6:5):(wins[seq-1]==='1'?12:10);a.eligible++;
    }
    const id=earned.get(seq),e=events.get(seq);
    if(id===`milestone:title:${a.cleared+1}`)a.cleared++;
    if(id?.startsWith('milestone:cup:')){
      const cup=id.slice('milestone:cup:'.length) as DeltaArenaEvent;
      if(a.cleared!==4||!DELTA_ARENA_EVENTS.includes(cup)||medals.has(cup))return;
      medals.add(cup);a.medals=medals.size;if(a.medals===3)allMedalsSeq=seq;
    }
    if(e?.mastery){
      if(!medals.has(e.mastery)||mastery.has(e.mastery)||id===`milestone:cup:${e.mastery}`)return;
      mastery.add(e.mastery);a.mastery=mastery.size;
    }
    if(e?.tour){
      const t=e.tour,[first,second]=t.prior;
      if(a.medals!==3||first<=Math.max(allMedalsSeq,lastTourSeq)||
        ![first,second].every(i=>eligible[i-1]==='1'&&wins[i-1]==='1')||
        (t.tier==='elite'&&a.regular.styles+a.regular.mastery===0))return;
      // Every original elite case must be backed by the exact corresponding
      // completed tour. Nothing is awarded for a replayed ordinal.
      const ordinal=++a[t.tier][t.format];
      if(t.tier==='elite'&&a.originalEliteCases<ELITE_CASE_CAP){
        if(id!==`milestone:elite:${t.format}:${ordinal}`)return;
        a.originalEliteCases++;
      }else if(id?.startsWith('milestone:elite:'))return;
      latest.set(`${t.tier}:${t.format}`,[first,second,seq]);lastTourSeq=seq;
    }else if(id?.startsWith('milestone:elite:'))return;
    const total=pilotPpEntitlements(a,(p.comparableEconomyV1?.v??0)>=2);
    if(total.elitePP<pp.elitePP||total.latePP<pp.latePP||(totalPP(total)>totalPP(pp)&&(p.comparableEconomyV1?p.comparableEconomyV1.receipts[seq-1]?.mark==='none':eligible[seq-1]!=='1')))return;
    if(totalPP(total)>totalPP(pp)){credits.set(seq,{elitePP:total.elitePP-pp.elitePP,latePP:total.latePP-pp.latePP});pp=total;}
  }
  if(a.cleared!==s.cleared||medals.size!==(s.arenaMedals?.length??0)||
    mastery.size!==(s.arenaMastery?.length??0)||s.arenaMedals?.some(x=>!medals.has(x))||
    s.arenaMastery?.some(x=>!mastery.has(x))||a.eligible!==(p.comparableEconomyV1?smoothQualified(p.comparableEconomyV1.receipts,wins,p.comparableEconomyV1.v).count:p.eligibleSets)||
    !DELTA_TOUR_FORMATS.every(f=>a.regular[f]===n(s.tour?.completed[f])&&a.elite[f]===n(s.tour?.eliteCompleted?.[f])))return;
  for(const tier of ['regular','elite'] as const)for(const f of DELTA_TOUR_FORMATS){
    const j=s.tour?.latest?.[tier]?.[f];
    // Optional legacy journal may be stale; when current, require exact
    // sequences from the actual captured canonical completed tour.
    if(j&&j.ordinal===a[tier][f]&&JSON.stringify(j.rounds.map(r=>r.seq))!==JSON.stringify(latest.get(`${tier}:${f}`)))return;
  }
  if(totalPP(pp)!==pilotEarnedPP(s)||totalPP(pp)>216)return;
  return credits;
}
