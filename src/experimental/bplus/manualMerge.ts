import { balanceThresholds } from './equipmentBalance';
import type { ArchiveCase, ArchiveProgress, ModelId } from './archive';
import type { DeltaState } from '../w19/deltaEngine';
import { EQUIPMENT_MASTERY_THRESHOLDS, masteryCopies } from './equipmentMastery';

export type ManualMergeClaim = Readonly<{id:ModelId; level:2|3|4|5; caseCount:number; matchSeq:number; revision:number}>;
export type ManualMergeState = Readonly<{version:1; claims:readonly ManualMergeClaim[]}>;

/** Every exact duplicate receipt remains in the original archive. Unlike auto
 * Merge, do not cap the stock counter: excess copies survive every claim. */
export function earnedManualCopies(cases:readonly ArchiveCase[]):Map<ModelId,number> {
  const all=new Map<ModelId,number>();
  for(const c of cases)if(c.masteryChest){
    for(const d of c.draws)if(d.duplicate)all.set(d.id,(all.get(d.id)??0)+1);
    if(c.rarityTarget?.reward){const id=c.rarityTarget.id;all.set(id,(all.get(id)??0)+1);}
  }
  return all;
}
export function claimedMasteryCopies(p:ArchiveProgress):Map<ModelId,number> {
  if(!p.manualMergeV1)return masteryCopies(p.cases);
  const result=new Map<ModelId,number>();
  // A screen may hide cases that are still closed; a level already taken is never hidden with them.
  for(const c of p.manualMergeV1.claims)
    result.set(c.id,EQUIPMENT_MASTERY_THRESHOLDS[c.level-1]!);
  return result;
}
export function manualMergeProgress(p:ArchiveProgress,id:ModelId,visibleCases:readonly ArchiveCase[]=p.cases){
  const earned=earnedManualCopies(visibleCases).get(id)??0;
  const encoded=claimedMasteryCopies(p).get(id)??0;
  const level=(EQUIPMENT_MASTERY_THRESHOLDS.indexOf(encoded as 0|1|3|6|10)+1) as 1|2|3|4|5;
  const thresholds=p.equipmentBalanceV1===1?balanceThresholds(id):EQUIPMENT_MASTERY_THRESHOLDS;
  const claimed=thresholds[level-1]!,target=thresholds[Math.min(4,level)]!;
  const next=target-claimed, copies=Math.max(0,earned-claimed), surplus=Math.max(0,earned-target);
  return {level,copies,earned,claimed,target,next,surplus,ready:Boolean(p.manualMergeV1&&p.owned.includes(id)&&level<5&&earned>=target)};
}
/** Presentation count: pass the already revealed receipts and known inventory. */
export function visibleManualMergeCount(p:ArchiveProgress | undefined,visibleCases?:readonly ArchiveCase[]):number {
  return p?.manualMergeV1 ? p.owned.filter(id=>manualMergeProgress(p,id,visibleCases).ready).length : 0;
}
/** Construction only: a new career starts with it, no older one ever gains it. */
export function initManualMerge(s:DeltaState):DeltaState {
  const p=s.archive;
  if(!p||p.rarityOverlapV1!==1||p.racketRolesV1!==1||p.equipmentMastery!==1||p.upgradeTargetV1!==2||
    p.owned.length||p.cases.length||p.revision!==0||s.matchSeq||s.txSeq||s.draft||s.last||Object.hasOwn(p,'manualMergeV1'))return s;
  return {...s,archive:{...p,manualMergeV1:{version:1,claims:[]}}};
}
/** Exact one-level increment; actual CAS occurs in CandidateCareer. Only
 * already settled receipts qualify; the UI further restricts to revealed copies. */
export function claimManualMerge(s:DeltaState,id:ModelId,level:number,revision:number):DeltaState {
  const p=s.archive;
  if(!p?.manualMergeV1||s.draft||s.tour?.active||s.trialPartner||s.sportResearch||revision!==p.revision||!Number.isSafeInteger(revision))return s;
  const m=manualMergeProgress(p,id);
  if(!m.ready||m.level!==level)return s;
  const claim:ManualMergeClaim={id,level:(level+1) as 2|3|4|5,caseCount:p.cases.length,matchSeq:s.matchSeq,revision:revision+1};
  return {...s,archive:{...p,revision:revision+1,manualMergeV1:{version:1,claims:[...p.manualMergeV1.claims,claim]}}};
}

/** Replay a bounded, chronological claim ledger against the signed actual
 * archive prefix at that moment. A claim can never borrow a later receipt. */
export function validManualMerge(s:DeltaState):boolean {
  const p=s.archive;
  if(!p||!Object.hasOwn(p,'manualMergeV1'))return true;
  const m=p.manualMergeV1;
  if(p.rarityOverlapV1!==1||p.racketRolesV1!==1||p.equipmentMastery!==1||p.upgradeTargetV1!==2||
     !m||m.version!==1||Object.keys(m).length!==2||!Array.isArray(m.claims)||m.claims.length>p.owned.length*4)return false;
  const levels=new Map<ModelId,number>();
  let prevCases=0,prevMatch=0,prevRevision=0,claimedCount=0;
  for(const c of m.claims){
    if(!c||Object.keys(c).length!==5||!p.owned.includes(c.id)||
      !Number.isSafeInteger(c.level)||c.level!==(levels.get(c.id)??1)+1||c.level>5||
      !Number.isSafeInteger(c.caseCount)||c.caseCount<prevCases||c.caseCount>p.cases.length||
      !Number.isSafeInteger(c.matchSeq)||c.matchSeq<prevMatch||c.matchSeq>s.matchSeq||
      !Number.isSafeInteger(c.revision)||c.revision<=prevRevision||c.revision>p.revision)return false;
    const before=p.cases.slice(0,c.caseCount);
    if(before.some(entry=>entry.seq>c.matchSeq)||c.revision<c.matchSeq+before.filter(e=>e.kind!=='earned'&&e.kind!=='daily').length+(++claimedCount)||
       (earnedManualCopies(before).get(c.id)??0)<(p.equipmentBalanceV1===1?balanceThresholds(c.id):EQUIPMENT_MASTERY_THRESHOLDS)[c.level-1]!)return false;
    levels.set(c.id,c.level);prevCases=c.caseCount;prevMatch=c.matchSeq;prevRevision=c.revision;
  }
  return p.revision>=s.matchSeq+p.cases.filter(c=>c.kind!=='earned'&&c.kind!=='daily').length+m.claims.length;
}
