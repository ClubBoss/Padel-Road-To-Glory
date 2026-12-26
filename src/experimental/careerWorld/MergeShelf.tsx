import { Check } from 'lucide-react';
import { ARCHIVE_GRADES, ARCHIVE_SLOTS, ARCHIVE_TIERS, archiveFamilyId, archiveModel, type ArchiveProgress } from '../bplus/archive';
import { archiveModelName, archiveSeriesName, archiveShortName, displayMasteryRate } from '../bplus/archiveLabels';
import { EQUIPMENT_MASTERY_THRESHOLDS, masteryCopies, masteryItemRate, masteryLevel } from '../bplus/equipmentMastery';
import { CollectionItemArt } from '../waveX2/CollectionItemIdentity';
import type { T } from '../waveX2/waveX2Model';

const LEVEL: readonly string[] = ['I', 'II', 'III', 'IV', 'V'];

/** Every owned item as a picture with its level and the copies still missing. Same facts and law as EquipmentMasteryPanel. */
export function MergeShelf({ archive, t, ru }: { archive: ArchiveProgress; t: T; ru: boolean }) {
  const progress = masteryCopies(archive.cases);
  const items = archive.owned.map(id => {
    const copies = progress.get(id) ?? 0, level = masteryLevel(copies);
    return { id, copies, level, next: level === 5 ? undefined : EQUIPMENT_MASTERY_THRESHOLDS[level], worn: archive.equipped[archiveModel(id).slot] === id };
  }).sort((a, b) => Number(b.worn) - Number(a.worn) || b.level - a.level || b.copies - a.copies);
  const sets = ARCHIVE_TIERS.flatMap(tier => ARCHIVE_GRADES.map(grade => ({ key: `${tier}:${grade}`, name: archiveSeriesName(t, tier), grade,
    count: ARCHIVE_SLOTS.filter(slot => archive.owned.some(id => archiveFamilyId(id) === `${tier}:${slot}:${grade}`)).length }))).filter(set => set.count > 0);
  return <div className="cw-merge" data-testid="equipment-mastery">
    <p>{t('An exact duplicate from a case levels up your item. The bonus works on court while you wear it.', 'Точный дубликат из кейса поднимает уровень вещи. Действует на надетые вещи в Live.')}</p>
    <ul className="cw-merge-items">{items.map(({ id, copies, level, next, worn }) => {
      const [series, kind] = archiveShortName(t, id), rate = level > 1 ? displayMasteryRate(masteryItemRate(archive, id, copies), ru) : undefined;
      const state = next === undefined ? t('top level', 'предел') : t(`${copies} of ${next} copies to ${LEVEL[level]}`, `${copies} из ${next} копий до ${LEVEL[level]}`);
      return <li key={id} data-testid={`equipment-mastery-item-${id}`} data-worn={worn || undefined}>
        <span className="cw-sr">{archiveModelName(t, id, true)}, {t('level', 'уровень')} {LEVEL[level - 1]}{worn ? `, ${t('worn', 'надето')}` : ''}, {state}{rate ? `, +${rate}%` : ''}</span>
        <span className="cw-merge-art" aria-hidden="true"><CollectionItemArt id={id} compact />{worn && <Check size={14} strokeWidth={3} />}</span>
        <span className="cw-merge-copy" aria-hidden="true"><strong>{series}</strong><small>{kind}</small>
          <span className="cw-bar"><i style={{ width: `${next ? Math.min(100, copies / next * 100) : 100}%` }} /></span></span>
        <span className="cw-merge-level x2-num" aria-hidden="true"><b>{LEVEL[level - 1]}</b><small>{rate ? `+${rate}%` : next ? `${copies}/${next}` : ''}</small></span>
      </li>; })}</ul>
    <ul className="cw-merge-sets" aria-label={t('Collections', 'Коллекции')}>{sets.map(set => <li key={set.key} data-grade={set.grade} data-full={set.count === 6 || undefined}><span>{set.name}</span><b className="x2-num">{set.count}/6</b></li>)}</ul>
  </div>;
}
