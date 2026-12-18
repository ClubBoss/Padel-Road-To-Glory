import { useState } from 'react';
import { ARCHIVE_SLOTS, type ArchiveLoadout } from '../bplus/archive';
import { archiveModelName } from '../bplus/ArchivePanels';
import type { DeltaState } from '../w19/deltaEngine';
import { SLOT } from './gearCompare';
import type { KitFitting } from './kitFitting';
import { readKitPresets, reviewKitPreset, saveKitPreset, type PresetSlot } from './ownedKitPresets';
import type { T } from './waveX2Model';

export function OwnedKitPresets({namespace,state,preview,disabled,ru,t,review}: {
  namespace: string;
  state: DeltaState;
  preview?: ArchiveLoadout;
  disabled: boolean;
  ru: boolean;
  t: T;
  review: (fitting: KitFitting) => void;
}) {
  const [stored, setStored] = useState(() => readKitPresets(namespace, state));
  const [notice, setNotice] = useState('');
  const candidate = preview ?? state.archive?.equipped;
  const canSave = candidate && reviewKitPreset(state, candidate);
  const save = (slot: PresetSlot) => {
    if (disabled || !candidate || !canSave) return;
    const success = saveKitPreset(namespace,state,slot,candidate);
    setStored(readKitPresets(namespace,state));
    setNotice(success ? (t('Saved kit ', 'Сохранён комплект ') + slot)
      : t('Kit not saved. Choose a different owned kit or check browser storage.', 'Комплект не сохранён. Выберите другой комплект или проверьте хранилище браузера.'));
  };
  return <details data-testid="wx-owned-kit-presets">
    <summary style={{minHeight:44}}>{t('Saved match kits', 'Сохранённые комплекты')}</summary>
    <p className="x2-small">{t('Keep two owned kits on this device. Saving does not equip anything.',
      'Сохраните два своих комплекта на этом устройстве. Сохранение не меняет экипировку.')}</p>
    <div className="x2-list">
      {(['A','B'] as const).map(slot => {
        const kit = stored[slot];
        const live = kit && reviewKitPreset(state,kit);
        return <div key={slot} className="x2-row" data-testid={`wx-owned-kit-${slot}`}>
          <strong>{t('Kit ', 'Комплект ') + slot}{live?.kind === 'current' ? t(' · Equipped',' · Надет') : ''}</strong>
          {kit && live && <ul className="x2-small" data-testid={`wx-owned-kit-items-${slot}`}>
            {ARCHIVE_SLOTS.flatMap(itemSlot => {
              const model = kit[itemSlot];
              return model ? [<li key={itemSlot}>{SLOT[ru ? 'ru' : 'en'][itemSlot]}: {archiveModelName(t,model,true)}</li>] : [];
            })}
          </ul>}
          {live?.kind === 'review' && <button type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}}
            disabled={disabled} data-testid={`wx-owned-kit-review-${slot}`} onClick={() => review(live.fitting)}>
            {t('Review kit ', 'Сравнить комплект ') + slot}
          </button>}
          {canSave && <button type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}}
            disabled={disabled} data-testid={`wx-owned-kit-save-${slot}`} onClick={() => save(slot)}>
            {(preview ? t('Save fitted as ', 'Сохранить примерку в ') : t('Save worn as ', 'Сохранить надетое в ')) + slot}
          </button>}
        </div>;
      })}
    </div>
    {notice && <p role="status">{notice}</p>}
  </details>;
}
