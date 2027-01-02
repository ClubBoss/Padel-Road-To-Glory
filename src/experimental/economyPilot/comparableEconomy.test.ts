import {describe,it,expect} from 'vitest';
import {freshSmoothEconomy,smoothAdvance,smoothCount,smoothQualified,smoothReceiptMark,validSmoothEconomy,SMOOTH_RATED_PURSE,type SmoothReceipt} from './comparableEconomy';

import {pilotPpEntitlements} from './rewards';
import {ELITE_CASE_CAP} from '../v10d/career';
import {LONG_ATHLETE_THRESHOLDS} from '../../lib/legacies/progression';

const receipt=(n:number,mark:SmoothReceipt['mark']='rated'):SmoothReceipt=>({matchId:n.toString(16).padStart(14,'0'),mark,gamesFor:2,format:'set'});
describe('fresh smooth comparable economy TEST, no simulated career claims',()=>{
  it('uses approved cash table and preserves the two early 8-set blocks, then 16',()=>{
    expect(SMOOTH_RATED_PURSE).toEqual([[1600,500],[2400,700],[3200,1000],[4000,1200]]);
    let count=0,carry=0;const grants:number[]=[];
    for(let n=1;n<=48;n++){
      const step=smoothAdvance(carry,count,receipt(n),1);count=step.count;carry=step.carryQuarter;
      if(step.awardHalf)grants.push(n);
      expect(step.awardHalf).toBe([8,16,32,48].includes(n)?8:0);
    }
    expect(grants).toEqual([8,16,32,48]);expect(carry).toBe(0);
  });
  it('keeps protected event eligibility, excludes full-set shutout/out-of-band and admits honest short format',()=>{
    expect(smoothReceiptMark(true,true,false,0,'set',false)).toBe('none');
    expect(smoothReceiptMark(true,true,false,0,'games1',true)).toBe('rated');
    expect(smoothReceiptMark(true,true,false,1,'set',false)).toBe('rated');
    expect(smoothReceiptMark(true,false,true,4,'set',true)).toBe('none');
    expect(smoothReceiptMark(false,false,true,4,'set',true)).toBe('protected');
    expect(smoothReceiptMark(false,false,true,4,'set',false)).toBe('none');
  });
  it('does not advance for nonrated, retains fractional mixed-tier carry and normalizes only later qualified XP',()=>{
    let count=0,carry=0,half=0;const rows:SmoothReceipt[]=[];
    for(let n=1;n<=35;n++){
      const r=receipt(n,n===5||n===12||n===20?'none':'rated');rows.push(r);
      const next=smoothAdvance(carry,count,r,n%4+1);if(r.mark==='none')expect(next).toEqual({carryQuarter:carry,count,awardHalf:0});
      count=next.count;carry=next.carryQuarter;half+=next.awardHalf;
    }
    const quarters=rows.reduce((sum,r,i)=>r.mark==='none'?sum:sum+((smoothCount(rows.slice(0,i))<16?2:1)*((i+1)%4+1)),0);
    expect(2*half+carry).toBe(quarters);
    expect(smoothQualified(rows,'1'.repeat(rows.length))).toEqual({count:32,xp:16*12+16*6});
    expect(validSmoothEconomy({...freshSmoothEconomy(),receipts:rows,carryQuarter:carry},35)).toBe(true);
    expect(validSmoothEconomy({...freshSmoothEconomy(),receipts:[...rows.slice(0,-1),rows[0]]},35)).toBe(false);
  });
});

it('explicit PP has no set awards at 8, 16, 32, 48 or protected sets, nor late qualified XP; explicit elite prizes remain',()=>{
 let count=0,carry=0;const rows:SmoothReceipt[]=[];
 for(let n=1;n<=64;n++){
   const r=receipt(n,n===21?'none':n%7===0?'protected':'rated');rows.push(r);
   const next=smoothAdvance(carry,count,r,n%4+1,2);
   expect(next.awardHalf).toBe(0);expect(next.carryQuarter).toBe(0);
   count=next.count;carry=next.carryQuarter;
 }
 expect(count).toBe(63);
 expect(smoothQualified(rows,'1'.repeat(rows.length),2)).toEqual({count:63,xp:0});
 expect(validSmoothEconomy({...freshSmoothEconomy(2),receipts:rows},64)).toBe(true);
 expect(validSmoothEconomy({...freshSmoothEconomy(2),receipts:rows,carryQuarter:1},64)).toBe(false);
 const progress={cleared:4,medals:3,mastery:3,regular:{styles:1,mastery:1},elite:{styles:12,mastery:12},
   eligible:140,qualifiedXp:LONG_ATHLETE_THRESHOLDS[94]!,originalEliteCases:ELITE_CASE_CAP};
 const previous=pilotPpEntitlements(progress);
 expect(previous.latePP).toBe(120);expect(previous.elitePP).toBeGreaterThan(0);
 expect(pilotPpEntitlements(progress,true)).toEqual({elitePP:previous.elitePP,latePP:0});
 for(const [level,eligible] of [[55,60],[65,80],[75,100],[85,120],[95,140]] as const)
  expect(pilotPpEntitlements({...progress,eligible,qualifiedXp:LONG_ATHLETE_THRESHOLDS[level-1]!},true).latePP).toBe(0);
});
