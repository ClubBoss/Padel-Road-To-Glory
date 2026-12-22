/** Deliberate, single Crown-era TEST rebuild. Derived from the reviewed ccde1494
 * point-reallocation challenger, but returns invested ranks to the existing
 * pool and covers the current five versioned techniques. */
import {TECHNIQUE_ADMITTED_IDS_V1, TECHNIQUE_PROFILE_V1, type TechniqueIdV1} from '../../experimental/athleteMastery9/techniqueRegistryV1';
import {axes,availableSp,techniqueAccessV1,techniqueEquippedV1,techniqueLearnedV1,toggleTechniqueV1,type AxisRanks,type RpgState} from './progression';
import {pointPlanReviewKey} from './pointPlans';
export type RebuildReceipt=Readonly<{seq:number; before:AxisRanks; after:AxisRanks; retained:readonly TechniqueIdV1[];
 /** Long-Term RPG TEST only: earned Cash paid to skip the rest of the cooldown. */
 paidCents?:number}>;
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
/** Long-Term RPG TEST: repeat the rebuild once the cooldown has passed, or pay `paidCents` (exactly the quoted price)
 * to skip what is left of it. A technique learned earlier stays learned only if the current ranks still reach it;
 * anything else is forgotten and can be learned again for free once the ranks return. */
export function respecRanks(rpg:RpgState,after:AxisRanks,paidCents=0):RpgState|undefined{
 if(!Number.isSafeInteger(paidCents)||paidCents<0||paidCents!==(paidCents?respecPriceCents(rpg):0)||(!paidCents&&respecSetsLeft(rpg)>0))return;
 if(rpg.rebuildReceiptV1&&rpg.rebuildReceiptV1.seq===rpg.sets)return;
 let base:RpgState=rpg;
 for(const id of TECHNIQUE_ADMITTED_IDS_V1)if(techniqueLearnedV1(base,id)&&!techniqueAccessV1(base,id))base=forget(base,id);
 const next=rebuild(base,after);
 if(!next)return;
 return paidCents?{...next,rebuildReceiptV1:{...next.rebuildReceiptV1!,paidCents}}:next;
}
function forget(s:RpgState,id:TechniqueIdV1):RpgState{
 if(techniqueEquippedV1(s,id))s=toggleTechniqueV1(s,id);
 if(id==='soft_angle')return {...s,learnedAngle:false,activeAngle:false};
 if(id==='net_rush'){const {learnedNetRush:_l,activeNetRush:_a,...rest}=s;return rest;}
 const {learnedTechniqueIdsV1,...rest}=s;const left=(learnedTechniqueIdsV1??[]).filter(x=>x!==id);
 return left.length?{...rest,learnedTechniqueIdsV1:left}:rest;
}
function rebuild(rpg:RpgState,after:AxisRanks):RpgState|undefined{
 if(rpg.techniqueProfileV1!==TECHNIQUE_PROFILE_V1||!after||Object.keys(after).length!==axes.length||
 !axes.every(a=>Number.isSafeInteger(after[a])&&after[a]>=0&&after[a]<=rpg.ranks[a])||!axes.some(a=>after[a]<rpg.ranks[a]))return;
 const retained=TECHNIQUE_ADMITTED_IDS_V1.filter(id=>techniqueLearnedV1(rpg,id));
 let next:RpgState={...rpg,ranks:{...after},rebuildReceiptV1:{seq:rpg.sets,before:{...rpg.ranks},after:{...after},retained}};
 for(const id of TECHNIQUE_ADMITTED_IDS_V1)if(techniqueEquippedV1(next,id)&&!techniqueAccessV1(next,id))next=toggleTechniqueV1(next,id);
 return availableSp(next)>availableSp(rpg)?next:undefined;
}
/** A receipt is embedded in the actual RPG progression, not in a match setup.
 * Already learned locked knowledge is allowed only when the prior earned ranks
 * could have learned it; it can never remain active while ineligible. */
export function validRebuildReceipt(rpg:RpgState,allowPaid=false):boolean{
 const r=rpg.rebuildReceiptV1;
 if(!Object.hasOwn(rpg,'rebuildReceiptV1'))return true;
 if(!r||Object.keys(r).length!==(Object.hasOwn(r,'paidCents')?5:4)||Object.hasOwn(r,'paidCents')&&(!allowPaid||!Number.isSafeInteger(r.paidCents)||r.paidCents!<1||r.paidCents!>RESPEC_COOLDOWN_SETS*RESPEC_CENTS_PER_SET||r.paidCents!%RESPEC_CENTS_PER_SET!==0)||!Number.isSafeInteger(r.seq)||r.seq<1||r.seq>rpg.sets||rpg.techniqueProfileV1!==TECHNIQUE_PROFILE_V1||
 !r.before||!r.after||Object.keys(r.before).length!==4||Object.keys(r.after).length!==4||
 !axes.every(a=>Number.isSafeInteger(r.before[a])&&r.before[a]>=0&&Number.isSafeInteger(r.after[a])&&r.after[a]>=0&&r.after[a]<=r.before[a])||
 !axes.some(a=>r.after[a]<r.before[a])||axes.reduce((n,a)=>n+r.before[a],0)>11||!Array.isArray(r.retained)||
 new Set(r.retained).size!==r.retained.length)return false;
 const old={...rpg,ranks:r.before};
 return r.retained.every(id=>TECHNIQUE_ADMITTED_IDS_V1.includes(id)&&techniqueLearnedV1(rpg,id)&&techniqueAccessV1(old,id));
}
export const retainsLearnedTechnique=(rpg:RpgState,id:TechniqueIdV1,allowPaid=false)=>Boolean(rpg.rebuildReceiptV1?.retained?.includes(id)&&validRebuildReceipt(rpg,allowPaid));
