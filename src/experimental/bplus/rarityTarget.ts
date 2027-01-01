// Fresh v3 TEST only. Target progress is replayed from signed actual case receipts;
 // natural rarity, PP, cash and pity remain separate and unchanged.
import type { ArchiveCase, ArchiveProgress, ModelId } from './archive';
import type { DeltaState } from '../w19/deltaEngine';
import { rarityPoolModel, type PoolRarity } from './rarityPool';
import { manualMergeProgress } from './manualMerge';

export const RARITY_TARGET_THRESHOLDS:Readonly<Record<PoolRarity,number>>={common:6,rare:10,epic:16,mythic:24,legendary:36,ultra:60};
export type RarityTargetChange=Readonly<{id:ModelId|null;caseCount:number;matchSeq:number;revision:number}>;
export type RarityTargetState=Readonly<{target:ModelId|null;changes:readonly RarityTargetChange[]}>;
export type RarityTargetReceipt=Readonly<{id:ModelId;steps:0|1|2;progress:number;reward:boolean}>;
export const freshRarityTarget=():RarityTargetState=>({target:null,changes:[]});

function progressOf(cases:readonly ArchiveCase[],id:ModelId):number{
 let progress=0;
 for(const c of cases){
  if(c.draws.some(d=>d.duplicate&&d.id===id))progress=0;
  if(c.rarityTarget?.id===id)progress=c.rarityTarget.progress;
 }
 return progress;
}
export function rarityTargetInfo(p:ArchiveProgress,id:ModelId|null=p.rarityTargetV1?.target??null,visibleCases:readonly ArchiveCase[]=p.cases){
 if((p.rarityPoolV1!==3&&p.rarityPoolV1!==4&&p.rarityPoolV1!==5&&(p.rarityPoolV1!==6&&p.rarityPoolV1!==7))||!id||!p.owned.includes(id))return;
 const model=rarityPoolModel(id);if(!model)return;
 const m=manualMergeProgress(p,id,visibleCases),maxed=m.level===5;
 return {id,progress:progressOf(visibleCases,id),required:RARITY_TARGET_THRESHOLDS[model.rarity],active:p.rarityTargetV1?.target===id&&!maxed, maxed,ready:m.ready};
}
/** Selection is a signed explicit action, never a case purchase. Existing
 * sealed receipts keep their original target and cannot be retroactively retargeted. */
export function selectRarityTarget(s:DeltaState,id:ModelId|null,revision:number):DeltaState{
 const p=s.archive;
 if((p?.rarityPoolV1!==3&&p?.rarityPoolV1!==4&&p?.rarityPoolV1!==5&&(p?.rarityPoolV1!==6&&p?.rarityPoolV1!==7))||!p.rarityTargetV1||s.draft||s.tour?.active||s.trialPartner||s.sportResearch||revision!==p.revision||!Number.isSafeInteger(revision)||id===p.rarityTargetV1.target)return s;
 if(id!==null&&(!p.owned.includes(id)||!rarityPoolModel(id)||manualMergeProgress(p,id).level===5))return s;
 const change:RarityTargetChange={id,caseCount:p.cases.length,matchSeq:s.matchSeq,revision:revision+1};
 return {...s,archive:{...p,revision:revision+1,rarityTargetV1:{target:id,changes:[...p.rarityTargetV1.changes,change]}}};
}
/** An extra copy is a distinct receipt, not a second draw: it cannot reset Legendary pity.
 * Maxed means actually manually claimed level V before this case, not hidden stock. */
export function rarityTargetReceipt(p:ArchiveProgress,draw:ArchiveCase['draws'][number],draws:ArchiveCase['draws']=[draw]):RarityTargetReceipt|undefined{
 if((p.rarityPoolV1!==3&&p.rarityPoolV1!==4&&p.rarityPoolV1!==5&&(p.rarityPoolV1!==6&&p.rarityPoolV1!==7)))return;
 const id=p.rarityTargetV1?.target,info=id?rarityTargetInfo(p,id):undefined;
 if(!id||!info||info.maxed)return;
 if((p.equipmentBalanceV1===1?draws:[draw]).some(d=>d.id===id&&d.duplicate))return {id,steps:0,progress:0,reward:false};
 const steps=draw.duplicate&&manualMergeProgress(p,draw.id).level===5?2:1;
 const total=info.progress+steps,reward=total>=info.required;
 return {id,steps,progress:reward?0:total,reward};
}
/** Attach only state at the exact case prefix. Manual claims after this case
 * cannot retrospectively classify a natural duplicate as maxed. */
export function rarityTargetAtCase(replay:ArchiveProgress,actual:ArchiveProgress,caseCount:number):ArchiveProgress{
 const changes=actual.rarityTargetV1?.changes.filter(c=>c.caseCount<=caseCount)??[];
 return {...replay,rarityTargetV1:{target:changes.at(-1)?.id??null,changes},
  manualMergeV1:{version:1,claims:actual.manualMergeV1!.claims.filter(c=>c.caseCount<=caseCount)}};
}
export function validRarityTargetHistory(s:DeltaState):boolean{
 const p=s.archive;if(!p)return true;
 if((p.rarityPoolV1!==3&&p.rarityPoolV1!==4&&p.rarityPoolV1!==5&&(p.rarityPoolV1!==6&&p.rarityPoolV1!==7)))return !Object.hasOwn(p,'rarityTargetV1')&&!p.cases.some(c=>c&&Object.hasOwn(c,'rarityTarget'));
 const state=p.rarityTargetV1;if(!state||Object.keys(state).length!==2||!Array.isArray(state.changes)||!p.manualMergeV1)return false;
 let prevCases=0,prevMatch=0,prevRev=0,prevId:ModelId|null=null;
 const claimRevisions=new Set(p.manualMergeV1.claims.map(c=>c.revision));
 for(const c of state.changes){
  if(!c||Object.keys(c).length!==4||!Object.hasOwn(c,'id')||c.id===prevId||!Number.isSafeInteger(c.caseCount)||c.caseCount<prevCases||c.caseCount>p.cases.length||
   !Number.isSafeInteger(c.matchSeq)||c.matchSeq<prevMatch||c.matchSeq>s.matchSeq||!Number.isSafeInteger(c.revision)||c.revision<=prevRev||c.revision>p.revision||claimRevisions.has(c.revision))return false;
  const prefix=p.cases.slice(0,c.caseCount),claims=p.manualMergeV1.claims.filter(x=>x.revision<c.revision);
  if(prefix.some(x=>x.seq>c.matchSeq)||p.cases[c.caseCount]&&p.cases[c.caseCount]!.seq<c.matchSeq||
    claims.some(x=>x.caseCount>c.caseCount||x.matchSeq>c.matchSeq)||c.revision<c.matchSeq+prefix.filter(x=>x.kind==='sport'||x.kind==='focus'||x.kind==='commission').length+claims.length+state.changes.filter(x=>x.revision<=c.revision).length)return false;
  if(c.id!==null&&(!rarityPoolModel(c.id)||!prefix.some(x=>x.draws.some(d=>d.id===c.id))||claims.some(x=>x.id===c.id&&x.level===5)))return false;
  prevCases=c.caseCount;prevMatch=c.matchSeq;prevRev=c.revision;prevId=c.id;
 }
 return state.target===prevId&&p.revision>=s.matchSeq+p.cases.filter(c=>c.kind!=='daily'&&c.kind!=='earned').length+p.manualMergeV1.claims.length+state.changes.length;
}
