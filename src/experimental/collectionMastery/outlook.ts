import { claimedMasteryCopies } from '../bplus/manualMerge';
import { ordinaryKitBonus } from '../waveX2/gearCompare';
import { archiveModel, type ArchiveProgress, type ModelId } from '../bplus/archive';
import { masteryLevel, masteryItemRate, EQUIPMENT_MASTERY_THRESHOLDS } from '../bplus/equipmentMastery';

/**
 * Collection Mastery TEST: what an owned item could become through its own item levels, against the item worn in
 * its slot. The pilot compares every axis with the current outfit; an alternate racket shape is not
 * universally stronger merely because its total is higher. No changes to the worn kit.
 */
const strength = (p: ArchiveProgress, id: ModelId, copies: number) => {
  const b = archiveModel(id).bonus;
  return (b.power + b.agility + b.control) * (1 + masteryItemRate(p,id,copies) / 100);
};
export type Outlook = Readonly<{ id: ModelId; worn: boolean; level: number; beatsWornAt?: number; maxShare: number }>;
export function upgradeOutlook(p: ArchiveProgress, id: ModelId): Outlook {
  const copies = claimedMasteryCopies(p), mine = copies.get(id) ?? 0, slot = archiveModel(id).slot, worn = p.equipped[slot];
  const level = masteryLevel(mine);
  if (!worn || worn === id) return { id, worn: worn === id, level, maxShare: 1 };
  if(p.rarityOverlapV1===1){
    const before=ordinaryKitBonus(p,p.equipped,copies), kit={...p.equipped,[slot]:id};
    let beatsWornAt:number|undefined;
    const axes=['power','agility','control'] as const;
    for(let lv=level as number;lv<=5;lv++){
      const projected=ordinaryKitBonus(p,kit,new Map(copies).set(id,EQUIPMENT_MASTERY_THRESHOLDS[lv-1]!));
      if(axes.every(a=>projected[a]>=before[a]) && axes.some(a=>projected[a]>before[a])){beatsWornAt=lv;break;}
    }
    const max=ordinaryKitBonus(p,kit,new Map(copies).set(id,10));
    const total=(x:typeof before)=>axes.reduce((sum,axis)=>sum+x[axis],0);
    return {id,worn:false,level,...(beatsWornAt?{beatsWornAt}:{}),maxShare:total(max)/total(before)};
  }
  const bar = strength(p,worn, copies.get(worn) ?? 0);
  let beatsWornAt: number | undefined;
  for (let lv = level; lv <= 5 && beatsWornAt === undefined; lv++)
    if (strength(p,id, Math.max(mine, EQUIPMENT_MASTERY_THRESHOLDS[lv - 1]!)) > bar) beatsWornAt = lv;
  return { id, worn: false, level, ...(beatsWornAt ? { beatsWornAt } : {}), maxShare: strength(p,id, 10) / bar };
}
