import { ARCHIVE_SLOTS, archiveModel, type ArchiveLoadout } from '../bplus/archive';
import { DELTA_AXES, type DeltaState } from '../w19/deltaEngine';
import { gearValue, ordinaryKitBonus } from './gearCompare';
import { createKitFitting, kitFittingPreview, kitFittingSlots, type KitFitting } from './kitFitting';

export type KitAxis = typeof DELTA_AXES[number];
type Bonus = Record<KitAxis, number>;
type Id = Parameters<typeof archiveModel>[0];

/** Where a worn kit's real numeric bonus sits. Derived only from the existing archive bonuses. */
export function kitLean(kit: Readonly<ArchiveLoadout>): { lean: KitAxis | 'balanced' | 'empty'; shares: Bonus } {
  const total: Bonus = { power: 0, agility: 0, control: 0 };
  for (const slot of ARCHIVE_SLOTS) {
    const id = kit[slot];
    if (id) for (const axis of DELTA_AXES) total[axis] += archiveModel(id).bonus[axis];
  }
  const sum = DELTA_AXES.reduce((s, a) => s + total[a], 0);
  if (sum <= 0) return { lean: 'empty', shares: { power: 0, agility: 0, control: 0 } };
  const shares = Object.fromEntries(DELTA_AXES.map(a => [a, gearValue(total[a] / sum)])) as Bonus;
  const [top, second] = [...DELTA_AXES].sort((a, b) => total[b] - total[a]);
  // A clear lean needs a visible margin; otherwise say so rather than invent a label.
  return { lean: total[top!] - total[second!] >= 0.15 * sum ? top! : 'balanced', shares };
}

/**
 * One owned-only fitting that raises a single chosen axis: in each slot that actually carries the axis,
 * take the owned alternative with the largest strictly higher bonus on it. Slots that do not feed the
 * axis are left untouched. When continuing an exact preview, even a better alternative cannot
 * replace an already selected item. Review/apply stays with the existing fitting authority.
 */
export function focusKitFitting(state: DeltaState, axis: KitAxis, selected?: KitFitting): KitFitting | undefined {
  const archive = state.archive;
  if (!archive || (selected && !kitFittingPreview(state,selected))) return;
  const changes: ArchiveLoadout = { ...selected?.changes };
  let added = false;
  const currentKit = () => ({...archive.equipped,...changes});
  for (const { slot, models } of kitFittingSlots(state)) {
    if (changes[slot]) continue;
    const worn = archive.equipped[slot];
    const base = archive.equipmentMastery === 1 ? ordinaryKitBonus(archive,currentKit())[axis] : worn ? archiveModel(worn).bonus[axis] : 0;
    let best: Id | undefined, bestValue = base;
    for (const id of models) {
      const value = archive.equipmentMastery === 1 ? ordinaryKitBonus(archive,{...currentKit(),[slot]:id})[axis] : archiveModel(id).bonus[axis];
      if (value > bestValue + 1e-9) { best = id as Id; bestValue = value; }
    }
    if (best) { changes[slot] = best; added = true; }
  }
  return added ? createKitFitting(state, changes, selected?.scope) : undefined;
}

/** Axes that have an available owned upgrade, in display order. */
export const focusableAxes = (state: DeltaState, selected?: KitFitting): KitAxis[] =>
  DELTA_AXES.filter(axis => focusKitFitting(state, axis, selected));
