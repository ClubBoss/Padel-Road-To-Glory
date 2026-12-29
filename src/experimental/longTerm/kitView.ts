import { claimedMasteryCopies } from '../bplus/manualMerge';
import { ARCHIVE_SLOTS, type ArchiveProgress, type ArchiveSlot, type ModelId } from '../bplus/archive';
import { EQUIPMENT_MASTERY_THRESHOLDS, masteryLevel } from '../bplus/equipmentMastery';

/**
 * Road to 8.0 RPG TEST: late chests mostly bring duplicates, and duplicates raise the item level of a model
 * (existing equipment mastery). This reads where the equipped kit stands and which equipped item is closest to
 * its next level, so the natural upgrade path is visible next to the competition. Read only.
 */
export type KitItem = Readonly<{ slot: ArchiveSlot; id: ModelId; level: number; copies: number; toNext: number }>;
export type KitView = Readonly<{ items: readonly KitItem[]; next?: KitItem; maxed: number; bench: readonly Readonly<{ id: ModelId; level: number }>[] }>;
export function kitView(p: ArchiveProgress | undefined): KitView | undefined {
  if (!p || p.equipmentMastery !== 1) return;
  const copies = claimedMasteryCopies(p);
  const items = ARCHIVE_SLOTS.flatMap(slot => {
    const id = p.equipped[slot];
    if (id === undefined) return [];
    const c = copies.get(id) ?? 0, level = masteryLevel(c);
    return [{ slot, id, level, copies: c, toNext: level >= 5 ? 0 : (EQUIPMENT_MASTERY_THRESHOLDS as readonly number[])[level]! - c }];
  });
  if (!items.length) return;
  const next = items.filter(i => i.toNext > 0).sort((a, b) => a.toNext - b.toNext || b.level - a.level)[0];
  // Duplicates that raised models the athlete does not wear: the upgrade progress is real but sits on the bench.
  const worn = new Set(items.map(i => i.id));
  const bench = [...copies.entries()].filter(([id, c]) => !worn.has(id) && masteryLevel(c) > 1)
    .map(([id, c]) => ({ id, level: masteryLevel(c) })).sort((a, b) => b.level - a.level).slice(0, 3);
  return { items, ...(next ? { next } : {}), maxed: items.filter(i => i.level >= 5).length, bench };
}
