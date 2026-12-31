import { rarityPoolScale } from './rarityPool';
import { claimedMasteryCopies } from './manualMerge';
import type { PrimaryAxes } from '../../core/types';
import {ARCHIVE_SLOTS,archiveBaseBudget,archiveFamilyId,archiveScale,nextMasteryRarity,projectArchiveBudget,racketRoleOf} from './archive';
import type { ArchiveCase, ArchiveLoadout, ArchiveProgress, ArchiveTier, ModelId } from './archive';

export const EQUIPMENT_MASTERY_DB_SUFFIX = '_equipment_mastery_auto_test_v1';
export const OUTFIT_PACING_DB_SUFFIX = '_outfit_pacing_alpha_v2';
export const OUTFIT_STYLES_DB_SUFFIX = '_outfit_styles_alpha_v1';
export const EQUIPMENT_MASTERY_THRESHOLDS = [0,1,3,6,10] as const;
const RATES = [0,4,7,9,10] as const;
export type ChestReceipt={version:1; bonusPpHalf:number; pricePpHalf:number};
export function equipmentMasteryEnabled(path:string,host:string,query:URLSearchParams) {
  return path==='/playtest' && (host==='127.0.0.1'||host==='localhost'||host==='[::1]') &&
    query.getAll('equipment-mastery').length===1 && query.get('equipment-mastery')==='1';
}
export function outfitStylesEnabled(path:string,host:string,query:URLSearchParams) {
  return equipmentMasteryEnabled(path,host,query) && ['closedAlpha1','world7','career8','outfitStyles1'].every(flag =>
    query.getAll(flag).length===1 && query.get(flag)==='1');
}
export function outfitPacingEnabled(path:string,host:string,query:URLSearchParams) {
  return outfitStylesEnabled(path,host,query) && query.getAll('outfitPacing2').length === 1 && query.get('outfitPacing2') === '1';
}
export function masteryChest(tier:ArchiveTier,earned:boolean,roll:number):ChestReceipt {
  return {version:1,
    bonusPpHalf:2*tier*(earned ? roll<20?0:roll<60?3:7 : roll<10?1:0),
    pricePpHalf:earned?0:24*tier};
}
export const masteryChestCash=(tier:ArchiveTier)=>25*tier;

export function masteryCopies(chests:readonly ArchiveCase[]):Map<ModelId,number> {
  const progress=new Map<ModelId,number>();
  for(const c of chests) if(c.masteryChest){
    for(const draw of c.draws) if(draw.duplicate)progress.set(draw.id,Math.min(10,(progress.get(draw.id)??0)+1));
    if(c.rarityTarget?.reward){const id=c.rarityTarget.id;progress.set(id,Math.min(10,(progress.get(id)??0)+1));}
  }
  return progress;
}
export function masteryLevel(copies:number):1|2|3|4|5 {
  return copies>=10?5:copies>=6?4:copies>=3?3:copies>=1?2:1;
}
export const masteryRate=(copies:number)=>RATES[masteryLevel(copies)-1]!;
// Fraction of the gap to the next model at the SAME tier/slot/role (not extra power on top).
const OVERLAP_FRACTION=[0,.4,.7,.9,1] as const;
export function masteryItemRate(p:Pick<ArchiveProgress,'rarityOverlapV1'>|undefined,id:ModelId,copies:number):number {
  const own=rarityPoolScale(id),target=rarityPoolScale(id,masteryLevel(copies));
  if(own&&target)return (target/own-1)*100;
  const next=p?.rarityOverlapV1===1&&nextMasteryRarity(id);
  return next ? (archiveScale(next)-archiveScale(id))/archiveScale(id)*100*OVERLAP_FRACTION[masteryLevel(copies)-1]! : masteryRate(copies);
}
export function upgradeBonus(base:PrimaryAxes,copies:number):PrimaryAxes {
  const rate=masteryRate(copies);
  // Small items still gain only their existing axes; never round an amount up
  // beyond the strictly capped coefficient in the snapshot itself.
  return {power:base.power*rate/100,agility:base.agility*rate/100,control:base.control*rate/100};
}
const zeroBaseProjection=({bonus,transfer}:ReturnType<typeof archiveBaseBudget>)=>
  projectArchiveBudget({power:0,agility:0,control:0},bonus,transfer);
export function masteryLoadoutBonus(p:ArchiveProgress, kit:ArchiveLoadout | undefined, bonus:(id:ModelId)=>PrimaryAxes, projectedCopies?:ReadonlyMap<ModelId,number>,
  projectBudget:(value:ReturnType<typeof archiveBaseBudget>)=>PrimaryAxes=zeroBaseProjection):PrimaryAxes {
  const sum={power:0,agility:0,control:0};
  if(p.equipmentMastery!==1)return sum;
  const copies=projectedCopies??claimedMasteryCopies(p);
  // Rebuild the lower-grade part of the frozen kit at its effective scale, then subtract
  // its ORIGINAL rounded base. Independent per-item rounding would break V vs next I.
  if(p.rarityOverlapV1===1 && Object.values(kit??{}).some(id=>(copies.get(id)??0)>0&&nextMasteryRarity(id))){
    const base=archiveBaseBudget(kit??{});
    const target={power:0,agility:0,control:0}, legacy={power:0,agility:0,control:0};
    let transfer=0,legacyTransfer=0;
    const interpolate=(a:number,b:number,f:number)=>f===1?b:f===0?a:a+(b-a)*f;
    for(const slot of ARCHIVE_SLOTS){
      const id=kit?.[slot];if(!id)continue;
      const count=copies.get(id)??0, role=racketRoleOf(id), family=role?archiveFamilyId(id):id;
      const from=bonus(family), next=nextMasteryRarity(id);
      const to=next?bonus(role?archiveFamilyId(next):next):from;
      const f=next?OVERLAP_FRACTION[masteryLevel(count)-1]!:0;
      const retained=!next?upgradeBonus(from,count):undefined;
      for(const axis of ['power','agility','control'] as const){
        target[axis]+=interpolate(from[axis],to[axis],f);
        if(retained)legacy[axis]+=retained[axis];
      }
      if(role){
        const shift=bonus(id).power-from.power;
        transfer=Math.round(100*interpolate(shift,next?bonus(next).power-to.power:shift,f));
        if(!next)legacyTransfer=(role==='drive'?1:-1)*Math.round(Math.abs(shift)*masteryRate(count));
      }
    }
    // Actual court preparation rounds the athlete plus kit together. Respect that
    // exact rounding order on half-cent boundaries, not an assumed zero-stat hero.
    const targetAxes=projectBudget({bonus:target,transfer}),baseAxes=projectBudget(base);
    for(const axis of ['power','agility','control'] as const)
      sum[axis]=Math.round(100*targetAxes[axis])-Math.round(100*baseAxes[axis])+Math.round(100*legacy[axis]);
    return {...sum,power:sum.power+legacyTransfer,control:sum.control-legacyTransfer};
  }
  let transferCents=0;
  for(const id of Object.values(kit??{})){
    const count=copies.get(id)??0;
    if(p.rarityPoolV1){
      const own=rarityPoolScale(id),target=rarityPoolScale(id,masteryLevel(count));
      if(own&&target){const b=bonus(id),gain=target/own-1;sum.power+=b.power*gain;sum.agility+=b.agility*gain;sum.control+=b.control*gain;}
      continue;
    }
    // Round a single transfer, not two independently rounded new budgets. Exact-model receipts alone set the rank.
    const role=p.racketRolesV1===1?racketRoleOf(id):undefined;
    const neutral=bonus(role?archiveFamilyId(id):id);
    if(role)transferCents=(role==='drive'?1:-1)*Math.round(Math.abs(bonus(id).power-neutral.power)*masteryRate(count));
    const extra=upgradeBonus(neutral,count);
    sum.power+=extra.power;
    sum.agility+=extra.agility;
    sum.control+=extra.control;
  }
  return {power:Math.round(sum.power*100)+transferCents,agility:Math.round(sum.agility*100),control:Math.round(sum.control*100)-transferCents};
}

/** Exact observed chest boundary; later duplicates must not change historical presentation. */
export function masteryDuplicateOutcome(p:ArchiveProgress|undefined, receipt:ArchiveCase, id:ModelId) {
  if(p?.equipmentMastery!==1 || p.manualMergeV1 || !receipt.masteryChest || !receipt.draws.some(draw=>draw.duplicate&&draw.id===id))return;
  const index=p.cases.indexOf(receipt);
  if(index<0)return;
  const before=masteryCopies(p.cases.slice(0,index)).get(id)??0;
  const copies=Math.min(10,before+1), level=masteryLevel(copies);
  return {kind:before===10?'max':level>masteryLevel(before)?'promoted':'progress', level,copies,
    next:level===5?10:EQUIPMENT_MASTERY_THRESHOLDS[level],rate:masteryItemRate(p,id,copies)} as const;
}
export const MASTERY_ROMAN=['I','II','III','IV','V'] as const;
