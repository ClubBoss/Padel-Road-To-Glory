import { archiveModel, type ArchiveProgress, type ModelId } from '../bplus/archive';
import { masteryCopies, masteryLevel, masteryRate, EQUIPMENT_MASTERY_THRESHOLDS } from '../bplus/equipmentMastery';

/**
 * Collection Mastery TEST: what an owned item could become through its own item levels, against the item worn in
 * its slot. Every model of a slot shares one direction, so an unworn item matters when its levels lift it past the
 * worn one: that is the honest reason to target it. Read only; uses the existing item level rates (cap at V).
 */
const strength = (id: ModelId, copies: number) => {
  const b = archiveModel(id).bonus;
  return (b.power + b.agility + b.control) * (1 + masteryRate(copies) / 100);
};
export type Outlook = Readonly<{ id: ModelId; worn: boolean; level: number; beatsWornAt?: number; maxShare: number }>;
export function upgradeOutlook(p: ArchiveProgress, id: ModelId): Outlook {
  const copies = masteryCopies(p.cases), mine = copies.get(id) ?? 0, slot = archiveModel(id).slot, worn = p.equipped[slot];
  const level = masteryLevel(mine);
  if (!worn || worn === id) return { id, worn: worn === id, level, maxShare: 1 };
  const bar = strength(worn, copies.get(worn) ?? 0);
  let beatsWornAt: number | undefined;
  for (let lv = level; lv <= 5 && beatsWornAt === undefined; lv++)
    if (strength(id, Math.max(mine, EQUIPMENT_MASTERY_THRESHOLDS[lv - 1]!)) > bar) beatsWornAt = lv;
  return { id, worn: false, level, ...(beatsWornAt ? { beatsWornAt } : {}), maxShare: strength(id, 10) / bar };
}
