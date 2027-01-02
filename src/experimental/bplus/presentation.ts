import {smoothAdvance,smoothBlockSize,smoothRemainder} from '../economyPilot/comparableEconomy';
import type { DeltaState } from '../w19/deltaEngine';
import { archiveTier } from './archive';

// Read-only projection from the validated eligibility history and earned title receipts.
// At each completed block, recordSets pays whole PP and carries any odd half-unit.
export function archiveSetProgress(state:DeltaState) {
  const p=state.archive;
  if((p?.comparableEconomyV1?.v??0)>=2)return undefined;
  if(p?.comparableEconomyV1&&state.matchSeq>0&&!state.draft){
    const titleSeq=new Set(p.cases.filter(c=>c.kind==='earned'&&c.milestone.startsWith('milestone:title:')).map(c=>c.seq));
    let count=0,carry=0,cleared=0,award=0,blockSize=8;
    for(let i=0;i<p.comparableEconomyV1.receipts.length;i++){
      blockSize=smoothBlockSize(count);
      const next=smoothAdvance(carry,count,p.comparableEconomyV1.receipts[i]!,archiveTier(cleared));
      count=next.count;carry=next.carryQuarter;award=next.awardHalf/2;
      if(titleSeq.has(i+1))cleared++;
    }
    const advanced=p.comparableEconomyV1.receipts.at(-1)?.mark!=='none';
    return {advanced,remainder:smoothRemainder(count),awarded:award,blockSize};
  }

  if(p?.mode!=='sport-stable'||!state.last||!state.matchSeq||p.eligibleSets===undefined||p.eligibility===undefined)return undefined;
  const advanced=p.eligibility[state.matchSeq-1]==='1';
  const remainder=p.eligibleSets%8;
  let awarded=0;
  if(advanced&&remainder===0) {
    const titleSeq=new Set(p.cases.filter(c=>c.kind==='earned'&&c.milestone.startsWith('milestone:title:')).map(c=>c.seq));
    let cleared=0, count=0, halves=0, previous=0;
    for(let seq=1;seq<=state.matchSeq;seq++) {
      if(p.eligibility[seq-1]==='1') {
        halves+=archiveTier(cleared);
        count++;
        if(count===p.eligibleSets-8)previous=Math.floor(halves/2);
      }
      if(titleSeq.has(seq))cleared++;
    }
    awarded=Math.floor(halves/2)-previous;
  }
  return {advanced,remainder,awarded};
}
