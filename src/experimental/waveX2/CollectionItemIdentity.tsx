import { EQUIPMENT_MASTERY_THRESHOLDS, MASTERY_ROMAN, masteryLevel, masteryRate } from '../bplus/equipmentMastery';
import { archiveIdentityName, archiveSeriesName } from '../bplus/archiveLabels';
import { archiveModel, racketRoleOf, type ArchiveLoadout } from '../bplus/archive';
import { KitIcon } from './PlaytestKit';
import type { T } from './waveX2Model';
import './collectionItemIdentity.css';

const RARITY_PLATE = {
  common: '/assets/unified-career/reward-common.webp',
  rare: '/assets/unified-career/reward-rare.webp',
  epic: '/assets/unified-career/reward-epic.webp',
  legendary: '/assets/unified-career/reward-legendary.webp',
} as const;

type ModelId = NonNullable<ArchiveLoadout[keyof ArchiveLoadout]>;

export function CollectionItemArt({ id, compact = false }: { id: ModelId; compact?: boolean }) {
  const model = archiveModel(id);
  return <span className={`alpha-item-frame${compact ? ' is-compact' : ''}`} aria-hidden="true">
    <img className="alpha-item-plate" src={RARITY_PLATE[model.grade]} alt="" decoding="async" draggable={false} />
    <span className="alpha-item-icon"><KitIcon slot={model.slot} id={model.id} /></span>
  </span>;
}

export function CollectionItemIdentity({ id, t }: { id: ModelId; t: T }) {
  const model = archiveModel(id);
  const role=racketRoleOf(id);
  return <span className="alpha-item-identity" data-testid="alpha-item-identity">
    {role ? <span>{role==='drive' ? t('Diamond · power', 'Ромб · сила') : t('Round · control', 'Круг · контроль')}</span> : <span>{archiveSeriesName(t, model.tier)}</span>}
    <span className={`x2-rarity x2-r-${model.grade}`}>{archiveIdentityName(t, model.grade)}</span>
  </span>;
}

export function CollectionItemMastery({ copies, t }: { copies: number; t: T }) {
  const level = masteryLevel(copies);
  const rate = masteryRate(copies);
  return <div className="alpha-item-mastery x2-small" data-testid="alpha-item-mastery" data-level={level}>
    <strong>{t(`Item level ${MASTERY_ROMAN[level - 1]}`, `Уровень предмета ${MASTERY_ROMAN[level - 1]}`)}</strong>
    {rate > 0 && <span>{t(`+${rate}% to this item's base bonuses in ordinary Live`, `+${rate}% к базовым бонусам предмета в обычном Live`)}</span>}
    {level === 5 ? <span>{t('Maximum level · extra copies add no power', 'Максимальный уровень · лишние копии не усиливают предмет')}</span> : (() => {
      const start = EQUIPMENT_MASTERY_THRESHOLDS[level - 1]!;
      const threshold = EQUIPMENT_MASTERY_THRESHOLDS[level]!;
      const towards = copies - start;
      const required = threshold - start;
      const nextRate = masteryRate(threshold);
      const label = t(`Level ${MASTERY_ROMAN[level]}: ${towards}/${required} copies · +${nextRate}% total`,
        `Уровень ${MASTERY_ROMAN[level]}: копии ${towards}/${required} · всего +${nextRate}%`);
      return <><span>{label}</span><progress aria-label={label} value={towards} max={required} /></>;
    })()}
  </div>;
}
