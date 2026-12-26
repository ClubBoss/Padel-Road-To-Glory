import './itemPick.css';
import type { ReactNode } from 'react';
import type { ModelId } from '../bplus/archive';
import { archiveModelName, archiveShortName } from '../bplus/archiveLabels';
import { CollectionItemArt } from '../waveX2/CollectionItemIdentity';
import type { T } from '../waveX2/waveX2Model';

export type PickItem = Readonly<{ id: ModelId; /** One short word under the name. */ note?: string }>;
/** Own things as a row of pictures instead of a list of long names. The caller decides what a tap means. */
export function ItemPick({ label, items, picked, disabled, onPick, testId, first, t }: {
  label: string; items: readonly PickItem[]; picked: ModelId | undefined; disabled: boolean; onPick: (id: ModelId) => void; testId: string; /** A choice that is not an owned thing. */ first?: ReactNode; t: T;
}) {
  return <div className="cw-pick" role="group" aria-label={label} data-testid={testId}>{first}{items.map(({ id, note }) => { const [series, kind] = archiveShortName(t, id);
    return <button key={id} type="button" className="cw-pick-item" data-testid={`${testId}-${id}`} aria-pressed={picked === id} aria-label={`${archiveModelName(t, id, true)}${note ? `, ${note}` : ''}`} disabled={disabled} onClick={() => onPick(id)}>
      <CollectionItemArt id={id} compact /><strong>{series}</strong><small>{note ?? kind}</small></button>; })}</div>;
}
