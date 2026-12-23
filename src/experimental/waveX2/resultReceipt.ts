import { archiveModel, equipArchiveModel, type ArchiveCase } from '../bplus/archive';
import type { DeltaState } from '../w19/deltaEngine';
import { compareToEquipped, type GearVerdict } from './gearCompare';
import { earnedCaseForLastSet } from './waveX2Model';

type Draw = ArchiveCase['draws'][number];

export function receiptAction(duplicate: boolean, verdict: GearVerdict, ordinaryVerdict?: GearVerdict) {
  if (duplicate) return 'none';
  if (verdict === 'equipped') return 'worn';
  const baseGain = verdict === 'upgrade' || verdict === 'starter';
  const ordinaryGain = ordinaryVerdict === undefined || ordinaryVerdict === 'upgrade' || ordinaryVerdict === 'starter';
  return baseGain && ordinaryGain ? 'equip' : 'inspect';
}

/** Capture the receipt and displayed comparison, not a future snapshot's revision. */
export function equipFromReceipt(shown: DeltaState, id: Draw['id']) {
  return (current: DeltaState) => {
    const { archive } = current;
    if (!archive || archive.revision !== shown.archive?.revision || current.matchSeq !== shown.matchSeq || current.draft) return current;
    const earned = earnedCaseForLastSet(current);
    if (!earned?.draws.some(d => !d.duplicate && d.id === id)) return current;
    const slot = archiveModel(id).slot;
    if (shown.archive.equipped[slot] !== archive.equipped[slot] ||
        receiptAction(false, compareToEquipped(archive.equipped, id).verdict) !== 'equip') return current;
    return equipArchiveModel(current, id, archive.revision);
  };
}

/** A failed preparation must not acknowledge the previous receipt. */
export async function confirmReceiptPreparation(write: Promise<DeltaState | undefined>, committed: (draft: DeltaState) => void) {
  const prepared = await write;
  if (!prepared?.draft) return false;
  committed(prepared);
  return true;
}
