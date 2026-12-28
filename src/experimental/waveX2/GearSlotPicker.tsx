import type { ArchiveSlot } from '../bplus/archive';
import { SLOT } from './gearCompare';
import { KitIcon } from './PlaytestKit';

/** English Court Noir glance picker. All legal slots remain selectable in one tap. */
export function GearSlotPicker({ slots, picked, onPick, testId, itemPrefix, previewed, disabled = false }: {
  slots: readonly ArchiveSlot[]; picked: ArchiveSlot; onPick:(slot:ArchiveSlot)=>void;
  testId: string; itemPrefix: string; previewed?: (slot:ArchiveSlot)=>boolean; disabled?:boolean;
}) {
  return <div className="cn-slot-picker" data-testid={testId} role="group" aria-label="Equipment slot">
    {slots.map(slot=> <button type="button" key={slot} data-testid={`${itemPrefix}-${slot}`} aria-pressed={slot===picked}
      aria-label={`${SLOT.en[slot]}${previewed?.(slot)?', previewed':''}`} disabled={disabled}
      onClick={()=>onPick(slot)} data-previewed={previewed?.(slot)||undefined}>
      <span className="cn-slot-icon" aria-hidden="true"><KitIcon slot={slot}/></span><span>{slot==='wristband'?'Band':SLOT.en[slot]}</span>
    </button>)}
  </div>;
}
