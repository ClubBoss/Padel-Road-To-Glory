/** Deliberate, single Crown-era TEST rebuild. Derived from the reviewed ccde1494
 * point-reallocation challenger, but returns invested ranks to the existing
 * pool and covers the current five versioned techniques. */
import {TECHNIQUE_ADMITTED_IDS_V1, TECHNIQUE_PROFILE_V1, type TechniqueIdV1} from '../../experimental/athleteMastery9/techniqueRegistryV1';
import {axes,availableSp,techniqueAccessV1,techniqueEquippedV1,techniqueLearnedV1,toggleTechniqueV1,type AxisRanks,type RpgState} from './progression';
import {pointPlanReviewKey} from './pointPlans';
export type RebuildReceipt=Readonly<{seq:number; before:AxisRanks; after:AxisRanks; retained:readonly TechniqueIdV1[]}>;
export const rebuildReviewKey=(rpg:RpgState,createdAtMs:number,seq:number)=>JSON.stringify([pointPlanReviewKey(rpg,createdAtMs,seq),rpg.techniqueOrdinaryMatch,rpg.learnedTechniqueIdsV1,rpg.activeTechniqueIdsV1,rpg.rebuildReceiptV1]);
export function rebuildRanks(rpg:RpgState,after:AxisRanks):RpgState|undefined{
 if(rpg.rebuildReceiptV1||rpg.techniqueProfileV1!==TECHNIQUE_PROFILE_V1||!after||Object.keys(after).length!==axes.length||
 !axes.every(a=>Number.isSafeInteger(after[a])&&after[a]>=0&&after[a]<=rpg.ranks[a])||!axes.some(a=>after[a]<rpg.ranks[a]))return;
 const retained=TECHNIQUE_ADMITTED_IDS_V1.filter(id=>techniqueLearnedV1(rpg,id));
 let next:RpgState={...rpg,ranks:{...after},rebuildReceiptV1:{seq:rpg.sets,before:{...rpg.ranks},after:{...after},retained}};
 for(const id of TECHNIQUE_ADMITTED_IDS_V1)if(techniqueEquippedV1(next,id)&&!techniqueAccessV1(next,id))next=toggleTechniqueV1(next,id);
 return availableSp(next)>availableSp(rpg)?next:undefined;
}
/** A receipt is embedded in the actual RPG progression, not in a match setup.
 * Already learned locked knowledge is allowed only when the prior earned ranks
 * could have learned it; it can never remain active while ineligible. */
export function validRebuildReceipt(rpg:RpgState):boolean{
 const r=rpg.rebuildReceiptV1;
 if(!Object.hasOwn(rpg,'rebuildReceiptV1'))return true;
 if(!r||Object.keys(r).length!==4||!Number.isSafeInteger(r.seq)||r.seq<1||r.seq>rpg.sets||rpg.techniqueProfileV1!==TECHNIQUE_PROFILE_V1||
 !r.before||!r.after||Object.keys(r.before).length!==4||Object.keys(r.after).length!==4||
 !axes.every(a=>Number.isSafeInteger(r.before[a])&&r.before[a]>=0&&Number.isSafeInteger(r.after[a])&&r.after[a]>=0&&r.after[a]<=r.before[a])||
 !axes.some(a=>r.after[a]<r.before[a])||axes.reduce((n,a)=>n+r.before[a],0)>11||!Array.isArray(r.retained)||
 new Set(r.retained).size!==r.retained.length)return false;
 const old={...rpg,ranks:r.before};
 return r.retained.every(id=>TECHNIQUE_ADMITTED_IDS_V1.includes(id)&&techniqueLearnedV1(rpg,id)&&techniqueAccessV1(old,id));
}
export const retainsLearnedTechnique=(rpg:RpgState,id:TechniqueIdV1)=>Boolean(rpg.rebuildReceiptV1?.retained?.includes(id)&&validRebuildReceipt(rpg));
