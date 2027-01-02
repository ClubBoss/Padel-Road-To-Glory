import { expect,it } from 'vitest';
import { taskPPReceipt,taskPPAmount,validateTaskPP,emptyTaskPP,taskPPEligibleFact,taskPPHomeAmount } from './taskPPTest';
import { freshWorldBlock,type SetFact,type WorldBlock } from './model';
import {settleDeal,type Deals} from './life';
import { freshReturnStreak,recordReturnDay } from './returnStreak';
import { weekOf,type DailyBlock } from './daily';
const day=20815, initial={...freshWorldBlock(),returnStreakV1:freshReturnStreak()};
const fact=(seq:number,extra:Partial<SetFact>={}):SetFact=>({seq,live:true,rival:'Mia & Leo',won:false,gamesFor:1,gamesAgainst:2,champion:false,ranked:false,veteran:false,...extra});
const id=(seq:number)=>seq.toString(16).padStart(14,'0');
const after=(before:WorldBlock,d:number,count:number,weekly:number,big=false):WorldBlock=>{const seq=before.seq+1;return {...before,seq,returnStreakV1:recordReturnDay(before.returnStreakV1!,d,seq,{rival:'Mia & Leo',won:true}),daily:{v:1,day:d,open:[],done:{sets:weekly},week:{no:weekOf(d),done:weekly,k:'games',n:12,have:big?12:0},bigs:Number(big),last:{seq,done:Array.from({length:count},()=>({k:'sets',n:3,have:3,day:d})),moved:[],...(big?{big:true as const}:{})}} as DailyBlock};};
it('first paid task/day, all crossing weekly markers and big objective exactly once, then new day',()=>{
 let ledger=emptyTaskPP(),w:WorldBlock=initial;
 for(const [d,n,weekly,big,expected] of [[day,3,3,false,1],[day,1,4,false,1],[day,4,8,true,3],[day,1,9,false,0],[day+1,1,10,false,1],[day+1,2,12,false,1]] as const){const next=after(w,d,n,weekly,big);const r=taskPPReceipt(ledger,w,next,fact(next.seq),d,id(next.seq),true);expect(r?taskPPAmount(r):0).toBe(expected);if(r)ledger={v:1,receipts:[...ledger.receipts,r]};w=next;}
 expect(validateTaskPP(ledger,w.seq,'1'.repeat(w.seq))).toBe(true);
 expect(taskPPReceipt(ledger,w,w,fact(w.seq),day+1,id(w.seq),true)).toBeUndefined();
});
it('excludes all nonordinary, practice/irrelevant and zero-game losses; no old task backpay',()=>{
 const w=after(initial,day,3,4,true), f=fact(w.seq);
 for(const extra of [{live:false},{champion:true},{ranked:true},{event:'glass' as const},{veteran:true},{gamesFor:0}])expect(taskPPReceipt(emptyTaskPP(),initial,w,{...f,...extra},day,id(w.seq),true)).toBeUndefined();
 expect(taskPPReceipt(emptyTaskPP(),initial,w,f,day,id(w.seq),false)).toBeUndefined();
 const x=after(w,day,0,4,false);expect(taskPPReceipt(emptyTaskPP(),w,x,fact(x.seq),day,id(x.seq),true)).toBeUndefined();
});
it('streak 3 and 7 once across later streak reset and no bonus on incomplete days',()=>{
 let ledger=emptyTaskPP(), w:WorldBlock=initial;const prizes:number[]=[];
 for(const d of [...Array.from({length:7},(_,i)=>day+i),...Array.from({length:7},(_,i)=>day+14+i)]){const next=after(w,d,0,0);const r=taskPPReceipt(ledger,w,next,fact(next.seq),d,id(next.seq),true);if(r){prizes.push(taskPPAmount(r));ledger={v:1,receipts:[...ledger.receipts,r]};}w=next;}
 expect(prizes).toEqual([2,4]); expect(validateTaskPP(ledger,w.seq,'1'.repeat(w.seq))).toBe(true);
 const bad={v:1 as const,receipts:[...ledger.receipts,{...ledger.receipts[0]!,seq:w.seq+1,matchId:id(w.seq+1)}]};expect(validateTaskPP(bad,w.seq+1,'1'.repeat(w.seq+1))).toBe(false);
});

it('co-crossed weekly markers and big pay once, no replay or old milestone backpay',()=>{
 let ledger=emptyTaskPP();const first=after(initial,day,3,12,true),r=taskPPReceipt(ledger,initial,first,fact(first.seq),day,id(first.seq),true)!;
 expect(r.marks).toBe(7);expect(r.big).toBe(true);expect(taskPPAmount(r)).toBe(6);
 ledger={v:1,receipts:[r]};const later=after(first,day,3,16,true);
 expect(taskPPReceipt(ledger,first,later,fact(later.seq),day,id(later.seq),true)).toBeUndefined();
 expect(validateTaskPP(ledger,first.seq,'1')).toBe(true);
 expect(validateTaskPP(ledger,first.seq,'0')).toBe(false);
});

it('pending completed drill stays in origin day/week and never credits zero games, Quick or duplicate daily',()=>{
 const ledger={v:1 as const,receipts:[],pending:[{day,drill:1,daily:'drills' as const,marks:1}]};
 const next=after(initial,day,1,4);
 expect(taskPPReceipt(ledger,initial,next,fact(next.seq,{gamesFor:0}),day,id(next.seq),true)).toBeUndefined();
 expect(taskPPReceipt(ledger,initial,next,fact(next.seq,{live:false}),day,id(next.seq),true)).toBeUndefined();
 const r=taskPPReceipt(ledger,initial,next,fact(next.seq),day,id(next.seq),true)!;
 expect(r.deferred).toEqual(ledger.pending);expect(r.daily).toBeUndefined();expect(r.marks).toBe(0);expect(taskPPAmount(r)).toBe(2);
 expect(validateTaskPP({v:1,receipts:[r]},next.seq,'1')).toBe(true);
 expect(validateTaskPP({v:1,receipts:[r],pending:ledger.pending},next.seq,'1')).toBe(false);
 const later=after(initial,day+7,1,4),laterReceipt=taskPPReceipt(ledger,initial,later,fact(later.seq),day+7,id(later.seq),true)!;
 expect(taskPPAmount(laterReceipt)).toBe(4);expect(validateTaskPP({v:1,receipts:[laterReceipt]},later.seq,'1')).toBe(true);
});

it('direct fair ledger retains all old task caps across actual task/drill receipts, not archive novelty',()=>{
 let ledger=emptyTaskPP(2),w:WorldBlock=initial;
 for(const [d,n,weekly,big,expected] of [[day,3,3,false,1],[day,1,4,false,1],[day,4,8,true,3],[day,1,9,false,0],[day+1,1,10,false,1],[day+1,2,12,false,1]] as const){
   const next=after(w,d,n,weekly,big),r=taskPPReceipt(ledger,w,next,fact(next.seq),d,id(next.seq),true);
   expect(r?taskPPAmount(r):0).toBe(expected);
   if(r)ledger={...ledger,receipts:[...ledger.receipts,r]};w=next;
 }
 expect(validateTaskPP(ledger,w.seq,'0'.repeat(w.seq),true)).toBe(true);
 expect(validateTaskPP(ledger,w.seq,'0'.repeat(w.seq))).toBe(false);
 for(const extra of [{live:false},{champion:true},{ranked:true},{event:'glass' as const},{veteran:true},{gamesFor:0}])
  expect(taskPPEligibleFact(fact(1,extra))).toBe(false);
 const prize={seq:w.seq,day:day+2,drill:1,daily:'drills' as const,marks:0,caseIndex:0};
 expect(taskPPHomeAmount(prize)).toBe(1);
 expect(validateTaskPP({...ledger,home:[prize]},w.seq,'0'.repeat(w.seq),true)).toBe(true);
 expect(validateTaskPP({...ledger,home:[prize,{...prize,drill:2}]},w.seq,'0'.repeat(w.seq),true)).toBe(false);
 expect(validateTaskPP({...ledger,home:[prize],pending:[prize]},w.seq,'0'.repeat(w.seq),true)).toBe(false);
 const h={...ledger,home:[{...prize,day}]};
 expect(validateTaskPP(h,w.seq,'0'.repeat(w.seq),true)).toBe(false);
});

it('direct fair sporting sponsor counts only admitted sets while total-set deadline remains',()=>{
 const start:Deals={round:0,kept:{},now:{brand:'pista',task:'live',need:2,from:0,by:3,cents:6000,marks:[]}};
 const win=(seq:number)=>fact(seq,{won:true,gamesFor:4});
 const ignored=settleDeal(start,1,win(1),false)!;
 expect(ignored).toEqual(start);
 const first=settleDeal(ignored,2,win(2),true)!;
 expect(first.now?.marks).toEqual(['2']);
 const expired=settleDeal(first,3,win(3),false)!;
 expect(expired.now).toMatchObject({end:'missed',marks:['2'],by:3});
 const kept=settleDeal(settleDeal(start,1,win(1),true),2,win(2),true)!;
 expect(kept.now).toMatchObject({end:'kept',marks:['1','2'],by:3});
 expect(settleDeal(kept,3,win(3),false)).toEqual(kept);
 // Unchanged old sponsor/default API still credits the same genuine fact.
 expect(settleDeal(start,1,win(1))?.now?.marks).toEqual(['1']);
});
