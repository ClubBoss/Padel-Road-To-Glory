import { Award, Check } from 'lucide-react';
import { archiveIdentityName, archiveSeriesName } from '../bplus/archiveLabels';
import type { AlphaOutfitSeries, AlphaOutfitStyle, AlphaRarityOutfit } from '../bplus/alphaOutfits';
import { CollectionItemArt } from '../waveX2/CollectionItemIdentity';
import { KitIcon } from '../waveX2/PlaytestKit';
import { SLOT } from '../waveX2/gearCompare';
import type { T } from '../waveX2/waveX2Model';

export type AuthoritativeRarityOutfit = AlphaRarityOutfit;

/**
 * Visual 4-slot clothing strip for `AlphaOutfitFitting`.
 * Shows real item artwork for owned/worn slots and clean slot silhouettes for missing pieces,
 * keeping Racket and Grip visibly separate.
 */
export function OutfitSlotsVisualRow({
  outfit,
  ru,
}: {
  outfit: AlphaOutfitSeries;
  ru: boolean;
}) {
  const lang = ru ? 'ru' : 'en';
  return (
    <div className="rx-outfit-strip" data-testid="rx-outfit-slots-strip">
      <div className="rx-outfit-pips" aria-hidden="true">
        {outfit.slots.map(piece => (
          <span
            key={piece.slot}
            className={`rx-outfit-pip${piece.wornId ? ' is-worn' : piece.ownedIds.length ? ' is-owned' : ''}`}
          />
        ))}
      </div>
      <div className="rx-outfit-tiles">
        {outfit.slots.map(piece => {
          const displayId = piece.wornId ?? piece.ownedIds.at(-1);
          const status = piece.wornId ? 'worn' : piece.ownedIds.length > 0 ? 'owned' : 'missing';
          return (
            <div
              key={piece.slot}
              className={`rx-outfit-tile is-${status}`}
              data-testid={`rx-outfit-slot-${piece.slot}`}
              data-status={status}
            >
              <span className="rx-outfit-tile-art" aria-hidden="true">
                {displayId ? <CollectionItemArt id={displayId} compact /> : <KitIcon slot={piece.slot} />}
              </span>
              <span className="rx-outfit-tile-name">{SLOT[lang][piece.slot]}</span>
              <span className="rx-outfit-tile-dot" aria-hidden="true">
                {status === 'worn' ? <Check size={10} /> : status === 'owned' ? '•' : ''}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Visual 4-piece recipe strip for curated Outfit Styles (`Movement` / `Precision`).
 * Replaces opaque text-only recipe lists with at-a-glance pixel-art piece cards.
 */
export function OutfitStyleVisualRow({
  style,
  ru,
  t,
}: {
  style: AlphaOutfitStyle;
  ru: boolean;
  t: T;
}) {
  const lang = ru ? 'ru' : 'en';
  return (
    <div className="rx-style-visual" data-testid={`rx-style-visual-${style.id}`}>
      <div className="rx-style-pieces">
        {style.pieces.map(piece => {
          const status = piece.worn ? 'worn' : piece.owned ? 'owned' : 'missing';
          return (
            <div
              key={piece.slot}
              className={`rx-outfit-tile is-${status}`}
              data-status={status}
              title={`${SLOT[lang][piece.slot]} · ${status}`}
            >
              <span className="rx-outfit-tile-art" aria-hidden="true">
                <CollectionItemArt id={piece.id} compact />
              </span>
              <span className="rx-outfit-tile-name">{SLOT[lang][piece.slot]}</span>
              <span className="rx-outfit-tile-state">
                {status === 'worn'
                  ? t('On', 'Над.')
                  : status === 'owned'
                    ? t('Own', 'Есть')
                    : t('—', '—')}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Data-driven visual card list for SigmaDot's evolving same-rarity 4-piece collection pilot.
 * Renders dynamically from authoritative `AuthoritativeRarityOutfit[]` rows without any
 * hardcoded rarity assumptions, drop rules, or set-bonus claims.
 */
export function RarityOutfitStrip({
  outfits,
  ru,
  t,
  onReview,
  canReview,
}: {
  outfits: readonly AuthoritativeRarityOutfit[];
  ru: boolean;
  t: T;
  onReview?: (outfit: AuthoritativeRarityOutfit) => void;
  canReview?: (outfit: AuthoritativeRarityOutfit) => boolean;
}) {
  if (!outfits.length) return null;
  const lang = ru ? 'ru' : 'en';
  return (
    <div className="rx-rarity-outfits" data-testid="rx-rarity-outfits">
      {outfits.map(outfit => (
        <article
          key={outfit.id}
          className={`rx-rarity-outfit-card x2-r-${outfit.rarity}${outfit.collected ? ' is-collected' : ''}${outfit.fullyWorn ? ' is-worn' : ''}`}
          data-testid={`rx-rarity-outfit-${outfit.id}`}
          data-rarity={outfit.rarity}
        >
          <header className="rx-rarity-outfit-head">
            <div>
              <strong className="x2-rarity">
                {archiveSeriesName(t, outfit.tier)} · {archiveIdentityName(t, outfit.rarity)}
              </strong>
              <span className="x2-small x2-num">
                {t(`Collected ${outfit.ownedCount}/4 · Worn ${outfit.wornCount}/4`, `Собрано ${outfit.ownedCount}/4 · Надето ${outfit.wornCount}/4`)}
              </span>
            </div>
            {outfit.fullyWorn ? (
              <span className="rx-style-status-pill is-active">
                <Check size={11} aria-hidden="true" />
                {t('Worn', 'Надето')}
              </span>
            ) : outfit.collected ? (
              <span className="rx-style-status-pill is-earned">
                <Award size={11} aria-hidden="true" />
                {t('Complete', 'Собрано')}
              </span>
            ) : null}
          </header>
          <div className="rx-style-pieces">
            {outfit.pieces.map(piece => {
              const status = piece.worn ? 'worn' : piece.owned ? 'owned' : 'missing';
              return (
                <div key={piece.slot} className={`rx-outfit-tile is-${status}`} data-status={status}>
                  <span className="rx-outfit-tile-art" aria-hidden="true">
                    <CollectionItemArt id={piece.id} compact />
                  </span>
                  <span className="rx-outfit-tile-name">{SLOT[lang][piece.slot]}</span>
                </div>
              );
            })}
          </div>
          {onReview && outfit.collected && !outfit.fullyWorn && (canReview?.(outfit) ?? true) && (
            <button
              type="button"
              className="x2-btn is-small"
              data-testid={`alpha-rarity-fit-${outfit.rarity}`}
              style={{ minHeight: 44 }}
              onClick={() => onReview(outfit)}
            >
              {t('Review clothing only', 'Примерить только одежду')}
            </button>
          )}
        </article>
      ))}
    </div>
  );
}
