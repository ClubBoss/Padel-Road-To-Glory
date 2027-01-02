/** Fresh ordinary V7 careers. Rewards are append-only receipts, independent of case ordinals. */
import type { SetFact, WorldBlock } from './model';
import { dailyDay, weekOf, WEEK_MARKS, DAILY_KINDS, type DailyKind } from './daily';
import type { DeltaState } from '../w19/deltaEngine';
import type { IncSave } from '../incrementalV02/extension';
export const FREE_RESPEC_MS=86_400_000;
export type TaskPPDeferred=Readonly<{day:number;drill:number;daily?:'drills';marks:number}>;
export type TaskPPReceipt=Readonly<{seq:number;day:number;matchId:string;daily?:DailyKind;marks:number;big:boolean;streaks:number;deferred?:readonly TaskPPDeferred[]}>;
export type TaskPPHome=TaskPPDeferred & Readonly<{seq:number;caseIndex:number}>;
export type TaskPPLedger=Readonly<{v:1|2;receipts:readonly TaskPPReceipt[];pending?:readonly TaskPPDeferred[];home?:readonly TaskPPHome[]}>;
export const emptyTaskPP=(v:1|2=1):TaskPPLedger=>({v,receipts:[],...(v===2?{home:[]}:{})});
/** The existing promised task scope, not opponent novelty or rating. */
export const taskPPEligibleFact=(fact:SetFact|undefined):fact is SetFact=>
  Boolean(fact?.live&&!fact.champion&&!fact.ranked&&!fact.event&&!fact.veteran&&fact.gamesFor>0);
const int=(n:unknown,min=0,max=Number.MAX_SAFE_INTEGER):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=min&&n<=max;
const countBits=(n:number)=>Number(Boolean(n&1))+Number(Boolean(n&2))+Number(Boolean(n&4));
export const taskPPHomeAmount=(r:TaskPPDeferred)=>Number(Boolean(r.daily))+countBits(r.marks);
export const taskPPAmount=(r:TaskPPReceipt)=>(r.deferred??[]).reduce((sum,d)=>sum+taskPPHomeAmount(d),0)+Number(Boolean(r.daily))+countBits(r.marks)+2*Number(r.big)+2*Number(Boolean(r.streaks&1))+4*Number(Boolean(r.streaks&2));
export const taskPPForSet=(d:DeltaState,seq:number)=>{const r=d.archive?.taskPPV1?.receipts.at(-1);return r?.seq===seq?taskPPAmount(r):0;};
const flags=(ledger:TaskPPLedger,day:number)=>{
  const week=weekOf(day); let daily=false,marks=0,big=false,streaks=0,pendingDaily=false;
  const count=(r:Pick<TaskPPReceipt,'day'|'daily'|'marks'>)=>{if(r.day===day&&r.daily)daily=true;if(weekOf(r.day)===week)marks|=r.marks;};
  for(const r of ledger.receipts){count(r);for(const d of r.deferred??[])count(d);if(weekOf(r.day)===week)big||=r.big;streaks|=r.streaks;}
  for(const r of ledger.pending??[]){count(r);if(r.day===day&&r.daily)pendingDaily=true;}
  for(const r of ledger.home??[])count(r);
  return {daily,marks,big,streaks,pendingDaily,pendingPP:(ledger.pending??[]).reduce((n,r)=>n+taskPPHomeAmount(r),0)};
};
export const taskPPStatus=(d:DeltaState,day:number):(ReturnType<typeof flags>&{direct?:true})|undefined=>d.archive?.taskPPV1?{...flags(d.archive.taskPPV1,day),...(d.archive.taskPPV1.v===2?{direct:true as const}:{})}:undefined;
/** Shape, provenance and earned-origin daily/weekly caps are checked before any wallet replay. */
export function validateTaskPP(raw:unknown,seq:number,eligibility:string|undefined,direct=false):raw is TaskPPLedger {
  const ledger=raw as TaskPPLedger;
  if(!ledger||typeof ledger!=='object'||ledger.v!==(direct?2:1)||Object.keys(ledger).some(k=>!(direct?['v','receipts','home']:['v','receipts','pending']).includes(k))||!Array.isArray(ledger.receipts)||ledger.receipts.length>seq||
     ledger.pending!==undefined&&(!Array.isArray(ledger.pending)||!ledger.pending.length)||direct&&!Array.isArray(ledger.home))return false;
  let prev=0,day=-1,streaks=0,drill=0;const ids=new Set<string>(),daily=new Set<number>(),marks=new Map<number,number>(),bigs=new Set<number>();
  const origin=(r:Pick<TaskPPReceipt,'day'|'daily'|'marks'>)=>{
    const w=weekOf(r.day),m=marks.get(w)??0;
    if(r.daily&&daily.has(r.day)||m&r.marks)return false;
    if(r.daily)daily.add(r.day);marks.set(w,m|r.marks);return true;
  };
  const deferred=(list:readonly TaskPPDeferred[]|undefined,max:number)=>{
    if(list===undefined)return true;if(!Array.isArray(list)||!list.length)return false;
    let prevDay=day;
    for(const r of list){if(!r||Object.keys(r).some(k=>!['day','drill','daily','marks'].includes(k))||!int(r.day,prevDay,max)||!int(r.drill,drill+1)||r.daily!==undefined&&r.daily!=='drills'||!int(r.marks,0,7)||!taskPPHomeAmount(r)||!origin(r))return false;prevDay=r.day;drill=r.drill;}
    return true;
  };
  for(const r of ledger.receipts){
    if(!r||typeof r!=='object'||Object.keys(r).some(k=>!['seq','day','matchId','daily','marks','big','streaks','deferred'].includes(k))||
       !int(r.seq,prev+1,seq)||!int(r.day,day)||!direct&&eligibility?.[r.seq-1]!=='1'||typeof r.matchId!=='string'||!/^[0-9a-f]{14}$/.test(r.matchId)||ids.has(r.matchId)||
       (r.daily!==undefined&&!DAILY_KINDS.includes(r.daily))||!int(r.marks,0,7)||typeof r.big!=='boolean'||!int(r.streaks,0,3)||
       (direct?Object.hasOwn(r,'deferred'):!deferred(r.deferred,r.day))||taskPPAmount(r)<=0||!origin(r)||r.big&&bigs.has(weekOf(r.day))||streaks&r.streaks)return false;
    if(r.big)bigs.add(weekOf(r.day));streaks|=r.streaks;prev=r.seq;day=r.day;ids.add(r.matchId);
  }
  if(direct){
    let homeSeq=0,caseIndex=0,homeDay=0,drillOrdinal=0;
    for(const h of ledger.home!){
      if(!h||Object.keys(h).some(k=>!['seq','caseIndex','day','drill','daily','marks'].includes(k))||
         !int(h.seq,homeSeq,seq)||!int(h.caseIndex,caseIndex)||!int(h.day,homeDay)||!int(h.drill,drillOrdinal+1)||
         h.daily!==undefined&&h.daily!=='drills'||!int(h.marks,0,7)||!taskPPHomeAmount(h)||!origin(h))return false;
      homeSeq=h.seq;caseIndex=h.caseIndex;homeDay=h.day;drillOrdinal=h.drill;
    }
    return true;
  }
  return deferred(ledger.pending,Number.MAX_SAFE_INTEGER);
}
/** Only authoritative time advancement calls this. A completed home drill can earn a task and
 * crossing weekly marks. Legacy profiles defer PP; fair v4 credits it atomically on completion. */
export function deferHomeTaskPP(before:IncSave,after:IncSave):IncSave {
  const a=after.delta.archive,ledger=a?.taskPPV1,old=before.inc?.world?.daily,w=after.inc?.world?.daily;
  if(!ledger||!a||!w||(w.done.drills??0)<=(old?.done.drills??0)||before.delta.matchSeq!==after.delta.matchSeq||before.delta.draft||after.delta.draft)return after;
  const paid=flags(ledger,w.day),daily=paid.daily?undefined:'drills' as const;
  let marks=0;const count=old?.week.no===w.week.no?old.week.done:0;
  WEEK_MARKS.forEach((m,i)=>{if(count<m&&w.week.done>=m&&!(paid.marks&(1<<i)))marks|=1<<i;});
  if(!daily&&!marks)return after;
  const occurrence={day:w.day,drill:w.done.drills!,...(daily?{daily}:{}),marks};
  if(ledger.v===2){
    // A real completed home task credits the wallet in the same clock transaction.
    // caseIndex freezes this credit's order relative to purchases at the same set.
    if(ledger.home?.some(h=>h.drill>=occurrence.drill))return after;
    const ppHalf=a.ppHalf+2*taskPPHomeAmount(occurrence);if(!Number.isSafeInteger(ppHalf))return after;
    const home=[...(ledger.home??[]),{...occurrence,seq:after.delta.matchSeq,caseIndex:a.cases.length}];
    return {...after,delta:{...after.delta,archive:{...a,ppHalf,taskPPV1:{v:2,receipts:ledger.receipts,home}}}};
  }
  const pending=[...(ledger.pending??[]),occurrence];
  return {...after,delta:{...after.delta,archive:{...a,taskPPV1:{...ledger,pending}}}};
}
/** Only the verified ordinary settlement calls this with the authoritative world BEFORE and AFTER the set.
 * Legacy completed home drills defer until this verified settlement; fair v4 has no pending balance. */
export function taskPPReceipt(ledger:TaskPPLedger,before:WorldBlock,after:WorldBlock,fact:SetFact,day:number,matchId:string,eligible:boolean):TaskPPReceipt|undefined {
  if(!eligible||!taskPPEligibleFact(fact)||fact.seq!==before.seq+1||after.seq!==fact.seq||
     fact.seq<=(ledger.receipts.at(-1)?.seq??0)||day<(ledger.receipts.at(-1)?.day??0))return;
  const paid=flags(ledger,day), done=after.daily?.day===day&&after.daily.last?.seq===fact.seq?after.daily.last:undefined, week=weekOf(day);
  const daily=!paid.daily?done?.done[0]?.k:undefined;
  let marks=0;
  if(done&&after.daily?.week.no===week){const old=before.daily?.week.no===week?before.daily.week.done:0;WEEK_MARKS.forEach((m,i)=>{if(old<m&&after.daily!.week.done>=m&&!(paid.marks&(1<<i)))marks|=1<<i;});}
  const big=Boolean(done?.big&&!paid.big&&after.daily?.week.no===week);
  const best=after.returnStreakV1?.best??0,streaks=(best>=3&&!(paid.streaks&1)?1:0)|(best>=7&&!(paid.streaks&2)?2:0);
  const r:TaskPPReceipt={seq:fact.seq,day,matchId,...(daily?{daily}:{}),marks,big,streaks,...(ledger.pending?.length?{deferred:ledger.pending}:{})};return taskPPAmount(r)>0?r:undefined;
}
/** Verified Live callback only. No case entry, price change, reroll, Cash or XP mutation. */
export function creditTaskPP(before:WorldBlock,ready:IncSave,fact:SetFact):IncSave {
  const world=ready.inc?.world,a=ready.delta.archive,r=ready.result;
  if(!world||!a?.taskPPV1||r?.source!=='live')return ready;
  const bonus=taskPPReceipt(a.taskPPV1,before,world,fact,dailyDay(ready.delta.clockMs),r.record.matchId,a.taskPPV1.v===2||a.eligibility?.at(-1)==='1');
  if(!bonus)return ready;
  const ppHalf=a.ppHalf+2*taskPPAmount(bonus);if(!Number.isSafeInteger(ppHalf))return ready;
  return {...ready,delta:{...ready.delta,archive:{...a,ppHalf,taskPPV1:{v:a.taskPPV1.v,receipts:[...a.taskPPV1.receipts,bonus],...(a.taskPPV1.v===2?{home:a.taskPPV1.home??[]}:{})}}}};
}
/** Exact saved RPG match IDs and known task/streak totals corroborate the historical receipt list. Latest append
 * must also match the replay-verified record in candidateSave.ts. Never accept another profile by accident. */
export function taskPPWorldValid(save:IncSave):boolean {
  const ledger=save.delta.archive?.taskPPV1,w=save.inc?.world;
  if(!ledger||!w||!save.rpg)return false;
  if(!save.delta.livingEnrolledV1||!save.delta.rivalIdentityEnrolledV1||!w.returnStreakEnrolledV1||!w.weeklyActivityV1||!save.delta.archive?.dailyWinsV1)return false;
  const counts:Record<string,number>={},weeks=new Map<number,number>();let bigs=0,streaks=0;
  const recordOrigin=(r:Pick<TaskPPReceipt,'day'|'daily'|'marks'>)=>{
    if(r.day<Math.floor(save.delta.athlete.createdAtMs/86_400_000)-1||r.day>Math.floor(save.delta.clockMs/86_400_000)+1)return false;
    if(r.daily)counts[r.daily]=(counts[r.daily]??0)+1;
    weeks.set(weekOf(r.day),(weeks.get(weekOf(r.day))??0)|r.marks);return true;
  };
  let dayIndex=0; // world.days is append-only; the last date can cover several sets.
  for(const r of ledger.receipts){
    if(save.rpg.earnedSets[r.seq-1]!==r.matchId||r.day>Math.floor(save.delta.clockMs/86_400_000)+1)return false;
    if(ledger.v===2){
      const proof=save.delta.archive?.comparableEconomyV1?.receipts[r.seq-1];
      const entry=save.ratingV1?.log.find(x=>x.t==='match'&&x.seq===r.seq);
      if(!proof||proof.matchId!==r.matchId||proof.gamesFor===0||proof.mark==='protected'||!entry||entry.t!=='match'||entry.kind!=='club'&&entry.kind!=='world')return false;
    }
    while(w.days[dayIndex+1]&&w.days[dayIndex+1]![0]<=r.seq)dayIndex++;
    const played=w.days[dayIndex];if(!played||played[0]>r.seq||Math.abs(played[1]-r.day)>1)return false;
    if(!recordOrigin(r)||(r.deferred??[]).some(d=>d.drill>(w.daily?.done.drills??0)||!recordOrigin(d)))return false;
    bigs+=Number(r.big);streaks|=r.streaks;
  }
  if((ledger.pending??[]).some(d=>d.drill>(w.daily?.done.drills??0)||!recordOrigin(d)))return false;
  if((ledger.home??[]).some(d=>d.drill>(w.daily?.done.drills??0)||!recordOrigin(d)))return false;
  const current=ledger.receipts.at(-1);
  if(current?.seq===save.delta.matchSeq){const last=w.daily?.last;
    if(current.daily&&!(last?.seq===current.seq&&last.done.some(row=>row.k===current.daily))||current.big&&!(last?.seq===current.seq&&last.big)||
       current.marks&&!(last?.seq===current.seq&&last.mark!==undefined&&last.mark>=(current.marks&4?12:current.marks&2?8:4)))return false;
  }
  if(Object.entries(counts).some(([k,n])=>Number(w.daily?.done[k as DailyKind]??0)<n)||bigs>(w.daily?.bigs??0)||streaks&1&&(w.returnStreakV1?.best??0)<3||streaks&2&&(w.returnStreakV1?.best??0)<7)return false;
  const total=Object.values(w.daily?.done??{}).reduce((n,c)=>n+(c??0),0),sumMarks=[...weeks.values()].reduce((n,mask)=>n+(mask&4?12:mask&2?8:mask&1?4:0),0);
  if(sumMarks>total)return false;
  if(w.daily){const mask=weeks.get(w.daily.week.no)??0;if((mask&4?12:mask&2?8:mask&1?4:0)>w.daily.week.done)return false;}
  return true;
}
