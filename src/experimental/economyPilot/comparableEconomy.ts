import type { MatchFormat } from '../livePractice/courtLaw';
import { digestOf } from '../liveSettlement/digest';

/** Fresh comparable Elo economy TEST only. Never retroactively converts legacy eligibility or credits. */
export const SMOOTH_RATED_PURSE = [[1600,500],[2400,700],[3200,1000],[4000,1200]] as const;
export const SMOOTH_EARLY_COUNT = 16;
export type SmoothMark = 'rated' | 'protected' | 'none';
export type SmoothReceipt = Readonly<{ matchId: string; mark: SmoothMark; gamesFor: number; format: MatchFormat }>;
export type SmoothEconomy = Readonly<{ v: 1|2|3; receipts: readonly SmoothReceipt[]; carryQuarter: number }>;
export const freshSmoothEconomy = (v:SmoothEconomy['v']=1): SmoothEconomy => ({ v, receipts: [], carryQuarter: 0 });
export const smoothCount = (receipts: readonly SmoothReceipt[]) => receipts.reduce((n,r)=>n+Number(r.mark!=='none'),0);
export const smoothProof = (r: SmoothReceipt) => digestOf(r);
/** Current lawful outcome, not a rating change or a new opponent. Protected event
 * eligibility remains under its original rules; ordinary out-of-band sets never count. */
export const smoothReceiptMark=(ordinary:boolean,ranked:boolean,won:boolean,gamesFor:number,format:MatchFormat,legacyEligible:boolean):SmoothMark=>
  ordinary?(ranked&&(won||gamesFor>0||format!=='set')?'rated':'none'):(legacyEligible?'protected':'none');

export const smoothBlockSize = (count: number) => count < SMOOTH_EARLY_COUNT ? 8 : 16;
export const smoothRemainder = (count: number) => count < SMOOTH_EARLY_COUNT ? count % 8 : (count-SMOOTH_EARLY_COUNT)%16;
/** After two earned N8 blocks, the existing 4PP × average tier award takes 16
 * genuinely eligible sets. Exact quarter-PP remainder is internal carry, not currency. */
export function smoothAdvance(carryQuarter:number,count:number,r:SmoothReceipt,tier:number,version:SmoothEconomy['v']=1) {
  // Explicit-prize TEST: signed eligible sets remain evidence, never a PP balance or carry.
  if(version>=2)return {count:count+Number(r.mark!=='none'),carryQuarter:0,awardHalf:0};
  if(r.mark==='none')return {count,carryQuarter,awardHalf:0};
  const early=count<SMOOTH_EARLY_COUNT, next=count+1;
  const carry=carryQuarter+tier*(early?2:1);
  const boundary=early?next%8===0:(next-SMOOTH_EARLY_COUNT)%16===0;
  const whole=boundary?Math.floor(carry/4):0;
  return {count:next,carryQuarter:carry-4*whole,awardHalf:2*whole};
}
export function smoothQualified(receipts:readonly SmoothReceipt[], wins:string,version:SmoothEconomy['v']=1) {
  if(version>=2)return {count:smoothCount(receipts),xp:0};
  let count=0,xp=0;
  receipts.forEach((r,i)=>{if(r.mark==='none')return;xp+=count<SMOOTH_EARLY_COUNT?(wins[i]==='1'?12:10):(wins[i]==='1'?6:5);count++;});
  return {count,xp};
}
export const validSmoothReceipt=(r:unknown):r is SmoothReceipt=>{
  if(!r||typeof r!=='object')return false;
  const x=r as SmoothReceipt;
  return Object.keys(x).sort().join()==='format,gamesFor,mark,matchId'&&typeof x.matchId==='string'&&/^[0-9a-f]{8,64}$/.test(x.matchId)&&
    (x.mark==='rated'||x.mark==='protected'||x.mark==='none')&&Number.isSafeInteger(x.gamesFor)&&x.gamesFor>=0&&x.gamesFor<=5&&
    ['points3','games1','games2','games3','set'].includes(x.format);
};
export function validSmoothEconomy(raw:unknown,seq:number):raw is SmoothEconomy{
  const x=raw as SmoothEconomy;
  return Boolean(x&&typeof x==='object'&&Object.keys(x).sort().join()==='carryQuarter,receipts,v'&&(x.v===1||(x.v===2||x.v===3)&&x.carryQuarter===0)&&Number.isSafeInteger(x.carryQuarter)&&x.carryQuarter>=0&&x.carryQuarter<65&&Array.isArray(x.receipts)&&x.receipts.length===seq&&x.receipts.every(validSmoothReceipt)&&new Set(x.receipts.map(r=>r.matchId)).size===seq);
}
