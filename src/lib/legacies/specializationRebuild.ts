/** Deliberate, single Crown-era TEST rebuild. Derived from the reviewed ccde1494
 * point-reallocation challenger, but returns invested ranks to the existing
 * pool and covers the current five versioned techniques. */
import {techniqueCatalogue, TECHNIQUE_PROFILE_V1, type TechniqueIdV1} from '../../experimental/athleteMastery9/techniqueRegistryV1';
import {allocate,axes,availableSp,techniqueAccessV1,techniqueEquippedV1,techniqueLearnedV1,toggleTechniqueV1,type AxisRanks,type RpgState} from './progression';
import {pointPlanReviewKey} from './pointPlans';
export type RebuildReceipt=Readonly<{seq:number; before:AxisRanks; after:AxisRanks; retained:readonly TechniqueIdV1[];
 /** Long-Term RPG TEST only: earned Cash paid to skip the rest of the cooldown. */
 paidCents?:number;
 /** Vision LongTerm only: bounded earlier earned-rank witness for a technique already dormant before this rebuild.
  * No extra power or unlock; retained proof allows learned knowledge to persist, not an inactive technique to equip. */
 retainedProofs?: Readonly<Partial<Record<TechniqueIdV1,AxisRanks>>>}>;
/** Long-Term RPG TEST: the rebuild can be repeated, free, once this many sets have passed since the last one. */
export const RESPEC_COOLDOWN_SETS=25;
/** Optional acceleration, in earned Cash per remaining cooldown set. */
export const RESPEC_CENTS_PER_SET=4_000;
export const respecSetsLeft=(rpg:RpgState)=>rpg.rebuildReceiptV1?Math.max(0,RESPEC_COOLDOWN_SETS-(rpg.sets-rpg.rebuildReceiptV1.seq)):0;
export const respecPriceCents=(rpg:RpgState)=>respecSetsLeft(rpg)*RESPEC_CENTS_PER_SET;
export const rebuildReviewKey=(rpg:RpgState,createdAtMs:number,seq:number)=>JSON.stringify([pointPlanReviewKey(rpg,createdAtMs,seq),rpg.techniqueOrdinaryMatch,rpg.learnedTechniqueIdsV1,rpg.activeTechniqueIdsV1,rpg.rebuildReceiptV1]);
export function rebuildRanks(rpg:RpgState,after:AxisRanks):RpgState|undefined{
 if(rpg.rebuildReceiptV1)return;
 return rebuild(rpg,after);
}
/** Vision LongTerm TEST: repeat the rebuild after cooldown or exact earned Cash skip.
 * Already learned techniques remain learned through any number of rebuilds, but rank access is still authoritative. */
export function respecRanks(rpg:RpgState,after:AxisRanks,paidCents=0):RpgState|undefined{
 if(!Number.isSafeInteger(paidCents)||paidCents<0||paidCents!==(paidCents?respecPriceCents(rpg):0)||(!paidCents&&respecSetsLeft(rpg)>0))return;
 if(rpg.rebuildReceiptV1&&rpg.rebuildReceiptV1.seq===rpg.sets||!validRebuildReceipt(rpg,true))return;
 const next=rebuild(rpg,after,true);
 if(!next)return;
 return paidCents?{...next,rebuildReceiptV1:{...next.rebuildReceiptV1!,paidCents}}:next;
}
/** Early isolated daily TEST: preview only the invested permanent-point budget, retaining learned knowledge. */
export function previewDailyRespec(rpg:RpgState,want:AxisRanks):{after:AxisRanks;next:RpgState;moved:number}|undefined{
 if(!want||Object.keys(want).length!==axes.length||!axes.every(a=>Number.isSafeInteger(want[a])&&want[a]>=0)||
   axes.reduce((n,a)=>n+want[a],0)>axes.reduce((n,a)=>n+rpg.ranks[a],0)||!validRebuildReceipt(rpg,true))return;
 const after=Object.fromEntries(axes.map(a=>[a,Math.min(rpg.ranks[a],want[a])])) as unknown as AxisRanks;
 const returned=rebuild(rpg,after,true);
 let next=returned&&placeRanks(returned,want);
 if(!next)return;
 // Temporary preview removal must not deactivate a technique that remains eligible in the final build.
 for(const id of techniqueCatalogue(rpg))if(techniqueEquippedV1(rpg,id)&&!techniqueEquippedV1(next,id)&&techniqueAccessV1(next,id))next=toggleTechniqueV1(next,id);
 return {after,next,moved:axes.reduce((n,a)=>n+rpg.ranks[a]-after[a],0)};
}
export function freeDailyRespec(rpg:RpgState,want:AxisRanks):RpgState|undefined{
 const preview=previewDailyRespec(rpg,want);
 return preview&&axes.reduce((n,a)=>n+want[a],0)===axes.reduce((n,a)=>n+rpg.ranks[a],0)?preview.next:undefined;
}

/** Returned points put back in the same step, one ordinary allocation each. `place` holds the final ranks. */
export function placeRanks(rpg:RpgState,place:AxisRanks):RpgState|undefined{
 if(!place||Object.keys(place).length!==axes.length||!axes.every(a=>Number.isSafeInteger(place[a])&&place[a]>=rpg.ranks[a]&&place[a]<=11))return;
 let next=rpg;
 for(const a of axes)while(next.ranks[a]<place[a]){const grown=allocate(next,a);if(grown===next)return;next=grown;}
 return next;
}
function rebuild(rpg:RpgState,after:AxisRanks,retainDormant=false):RpgState|undefined{
 if(rpg.techniqueProfileV1!==TECHNIQUE_PROFILE_V1||!after||Object.keys(after).length!==axes.length||
 !axes.every(a=>Number.isSafeInteger(after[a])&&after[a]>=0&&after[a]<=rpg.ranks[a])||!axes.some(a=>after[a]<rpg.ranks[a]))return;
 const retained=techniqueCatalogue(rpg).filter(id=>techniqueLearnedV1(rpg,id));
 const proofs:Partial<Record<TechniqueIdV1,AxisRanks>>={};
 if(retainDormant)for(const id of retained){
   if(techniqueAccessV1(rpg,id))continue;
   const prior=rpg.rebuildReceiptV1;
   if(!prior?.retained.includes(id))return;
   const earlier=prior.retainedProofs?.[id]??prior.before;
   if(!validProofRanks(earlier)||!techniqueAccessV1({...rpg,ranks:earlier},id))return;
   proofs[id]={...earlier};
 }
 let next:RpgState={...rpg,ranks:{...after},rebuildReceiptV1:{seq:rpg.sets,before:{...rpg.ranks},after:{...after},retained,
   ...(Object.keys(proofs).length?{retainedProofs:proofs}:{})}};
 for(const id of techniqueCatalogue(rpg))if(techniqueEquippedV1(next,id)&&!techniqueAccessV1(next,id))next=toggleTechniqueV1(next,id);
 return availableSp(next)>availableSp(rpg)?next:undefined;
}
/** A receipt is embedded in the actual RPG progression, not in a match setup.
 * Already learned locked knowledge is allowed only when the prior earned ranks
 * could have learned it; it can never remain active while ineligible. */
function validProofRanks(ranks:unknown):ranks is AxisRanks{
 if(!ranks||typeof ranks!=="object"||Array.isArray(ranks)||Object.keys(ranks).length!==axes.length)return false;
 const r=ranks as AxisRanks;
 return axes.every(a=>Object.hasOwn(r,a)&&Number.isSafeInteger(r[a])&&r[a]>=0)&&axes.reduce((sum,a)=>sum+r[a],0)<=11;
}
export function validRebuildReceipt(rpg:RpgState,allowPaid=false):boolean{
 const r=rpg.rebuildReceiptV1;
 if(!Object.hasOwn(rpg,'rebuildReceiptV1'))return true;
 if(!r||!['seq','before','after','retained'].every(k=>Object.hasOwn(r,k))||Object.keys(r).length!==4+Number(Object.hasOwn(r,'paidCents'))+Number(Object.hasOwn(r,'retainedProofs'))||Object.hasOwn(r,'paidCents')&&(!allowPaid||!Number.isSafeInteger(r.paidCents)||r.paidCents!<1||r.paidCents!>RESPEC_COOLDOWN_SETS*RESPEC_CENTS_PER_SET||r.paidCents!%RESPEC_CENTS_PER_SET!==0)||!Number.isSafeInteger(r.seq)||r.seq<1||r.seq>rpg.sets||rpg.techniqueProfileV1!==TECHNIQUE_PROFILE_V1||
 !r.before||!r.after||Object.keys(r.before).length!==4||Object.keys(r.after).length!==4||
 !axes.every(a=>Number.isSafeInteger(r.before[a])&&r.before[a]>=0&&Number.isSafeInteger(r.after[a])&&r.after[a]>=0&&r.after[a]<=r.before[a])||
 !axes.some(a=>r.after[a]<r.before[a])||axes.reduce((n,a)=>n+r.before[a],0)>11||!Array.isArray(r.retained)||
 new Set(r.retained).size!==r.retained.length)return false;
 const old={...rpg,ranks:r.before};
 const proofs=r.retainedProofs;
 if(Object.hasOwn(r,'retainedProofs')){
   if(!allowPaid||!proofs||typeof proofs!=="object"||Array.isArray(proofs)||!Object.keys(proofs).length)return false;
   // Only retained, admitted techniques may carry a bounded valid witness. Training is monotonic;
   // a witness that later becomes redundant due to increased effort must remain decodable.
   if(Object.keys(proofs).some(key=>{
     const id=key as TechniqueIdV1, prior=proofs[id];
     return !r.retained.includes(id)||!validProofRanks(prior)||!techniqueAccessV1({...rpg,ranks:prior},id);
   }))return false;
 }
 return (r.retained as readonly TechniqueIdV1[]).every(id=>techniqueCatalogue(rpg).includes(id)&&techniqueLearnedV1(rpg,id)&&
   (techniqueAccessV1(old,id)||Boolean(allowPaid&&proofs&&Object.hasOwn(proofs,id)&&validProofRanks(proofs[id])&&
       techniqueAccessV1({...rpg,ranks:proofs[id]!},id))));
}
export const retainsLearnedTechnique=(rpg:RpgState,id:TechniqueIdV1,allowPaid=false)=>Boolean(rpg.rebuildReceiptV1?.retained?.includes(id)&&validRebuildReceipt(rpg,allowPaid));
