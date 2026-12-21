import { archiveIdentityName, archiveSeriesName } from '../bplus/ArchivePanels';
import { archiveModel, type ArchiveLoadout } from '../bplus/archive';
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
  return <span className="alpha-item-identity" data-testid="alpha-item-identity">
    <span>{archiveSeriesName(t, model.tier)}</span>
    <span className={`x2-rarity x2-r-${model.grade}`}>{archiveIdentityName(t, model.grade)}</span>
  </span>;
}
