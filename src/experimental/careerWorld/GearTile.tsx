import { ArrowDown, ArrowUp, Crosshair, Dumbbell, Equal, Footprints } from 'lucide-react';
import type { archiveModel } from '../bplus/archive';
import { archiveShortName } from '../bplus/archiveLabels';
import { AXES } from '../v10c/development';
import { CollectionItemArt } from '../waveX2/CollectionItemIdentity';
import { gearDeltaText, gearVerdictShort, type GearComparison } from '../waveX2/gearCompare';
import type { T } from '../waveX2/waveX2Model';

const AXIS_ICON = { power: Dumbbell, agility: Footprints, control: Crosshair } as const;

/** The slot is already chosen on this screen, so a tile names the series and what is special about the item. */
function GearName({ id, t }: { id: Parameters<typeof archiveModel>[0]; t: T }) {
  const [series, kind] = archiveShortName(t, id);
  return <><strong>{series}</strong><small>{kind}</small></>;
}
/** One owned item: its picture and which attributes go up or down against the worn one. Exact numbers open on tap. */
export function GearTile({ id, grade, name, level, comparison, open, minimalOpen = false, onToggle, t, ru }: {
  id: Parameters<typeof archiveModel>[0]; grade: string; name: string; level?: string; comparison: GearComparison; open: boolean; minimalOpen?: boolean; onToggle: () => void; t: T; ru: boolean;
}) {
  // Compact Court Noir already shows direction arrows and the addressed slot.
  // A separate Better badge would cover the third (delta) grid row.
  const isBetter = !ru && !minimalOpen && (comparison.verdict === 'upgrade' || comparison.verdict === 'starter');
  if (open && minimalOpen) {
    return <button type="button" className="cw-gear-tile is-minimal-open" data-testid={`wx-compare-${id}`} data-grade={grade} data-verdict={comparison.verdict} aria-expanded={open} onClick={onToggle}
      aria-label={`${t('Close comparison', 'Закрыть сравнение')}: ${name}. ${gearVerdictShort(comparison, t)}, ${gearDeltaText(comparison, ru)}`}>
      <span className="cn-compare-bar-title">Compare</span>
      {level && <b aria-hidden="true">Merge {level}</b>}
    </button>;
  }
  return <button type="button" className="cw-gear-tile" data-testid={`wx-compare-${id}`} data-grade={grade} data-verdict={comparison.verdict} aria-expanded={open} onClick={onToggle}
    aria-label={`${t('Compare', 'Сравнить')}: ${name}. ${gearVerdictShort(comparison, t)}, ${gearDeltaText(comparison, ru)}`}>
    <span aria-hidden="true"><CollectionItemArt id={id} compact /></span>
    {isBetter && <em className="cw-tile-badge" data-testid="cw-tile-upgrade" aria-hidden="true">Better</em>}
    <GearName id={id} t={t} />{level && <b>{level}</b>}
    <span className="cw-moves" aria-hidden="true">{AXES.map(axis => { const Icon = AXIS_ICON[axis], d = comparison.deltas[axis], Arrow = d > 0 ? ArrowUp : d < 0 ? ArrowDown : Equal;
      return <span key={axis} data-dir={d > 0 ? 'up' : d < 0 ? 'down' : 'same'}><Icon size={14} /><Arrow size={18} strokeWidth={2.6} /></span>; })}</span>
  </button>;
}
