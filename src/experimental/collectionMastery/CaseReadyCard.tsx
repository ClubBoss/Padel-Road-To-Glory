import { RouteFeedbackButton } from '../waveX2/RouteFeedbackButton';
import { ARCHIVE_SLOTS, archivePrice, archivePurchaseAllowed, archiveTier, upgradeTargetState, type ArchiveSlot } from '../bplus/archive';
import { visualWorldChestArt, type VisualWorldGrade } from '../visualWorld/visualWorldAssets';
import type { DeltaState } from '../w19/deltaEngine';
import { useCollectionMastery } from './context';

type T = (en: string, ru: string) => string;
const SLOT: Record<ArchiveSlot, readonly [string, string]> = {
  racket: ['racket', 'ракетки'], shoes: ['shoes', 'обуви'], jersey: ['jersey', 'футболки'], shorts: ['shorts', 'шорт'], overgrip: ['grip', 'обмотки'], wristband: ['wristband', 'напульсника'],
};

/** What a PP-funded regular Sport case could do for this athlete right now, read from the same rules the case shop uses. */
export function caseReadiness(state: DeltaState) {
  const p = state.archive;
  if (!p || state.draft) return;
  const tier = archiveTier(state.cleared), request = { kind: 'sport' as const };
  if (!archivePurchaseAllowed(state, tier, request, p.revision)) return;
  const empty = ARCHIVE_SLOTS.filter(slot => !p.equipped[slot]);
  return { tier, price: archivePrice(tier, request,p), pp: p.ppHalf / 2, empty, target: upgradeTargetState(p)?.target };
}

/** Collection Mastery TEST: on Home, a regular case currently affordable using earned PP, with its real price and what it can fill. */
export function CaseReadyCard({ state, t, disabled, onOpen, compact = false }: { state: DeltaState; t: T; disabled: boolean; onOpen: (keyboard: boolean) => void; compact?: boolean }) {
  const cm = useCollectionMastery(), r = cm ? caseReadiness(state) : undefined;
  if (!r) return null;
  const pool=state.archive?.rarityPoolV1;
  const grade: VisualWorldGrade = pool?'common':r.tier >= 4 ? 'legendary' : r.tier === 3 ? 'epic' : r.tier === 2 ? 'rare' : 'common';
  const slot = r.empty[0];
  const count = Math.floor(r.pp / r.price);
  if (compact) return <RouteFeedbackButton fastNavigation type="button" className="x2-btn is-quiet pv-home-reward-button"
    data-testid="home-case-ready" data-empty={r.empty.join(',')} disabled={disabled}
    onClick={event => onOpen(event.detail === 0)}>
    <img src={visualWorldChestArt(grade, 'anticipation')} alt="" width={40} height={40} decoding="async" draggable={false} aria-hidden="true" />
    <span><strong>{t('View Sport case', 'Посмотреть спорт-кейс')}</strong>
      <small>{pool?`${r.price} PP · ${count} available`:t(`Tier ${r.tier} · ${r.price} PP · ${count} available`, `Тир ${r.tier} · ${r.price} PP · доступно: ${count}`)}</small></span>
  </RouteFeedbackButton>;
  return <button type="button" className="x2-btn is-quiet" data-testid="home-case-ready" data-empty={r.empty.join(',')} disabled={disabled}
    style={{ minHeight: 56, display: 'grid', gridTemplateColumns: '44px 1fr', gap: 10, alignItems: 'center', textAlign: 'start', whiteSpace: 'normal' }}
    onClick={event => onOpen(event.detail === 0)}>
    <img src={visualWorldChestArt(grade, 'anticipation')} alt="" width={44} height={44} decoding="async" draggable={false} aria-hidden="true" />
    <span><strong>{pool?'Sport case':t(`Tier ${r.tier} regular Sport case`, `Обычный спорт-кейс тира ${r.tier}`)}</strong>
      <small className="x2-small" style={{ display: 'block', textTransform: 'none', letterSpacing: 0, fontWeight: 400 }}>
        {slot ? t(`Your ${SLOT[slot][0]} slot is still empty · `, `Слот ${SLOT[slot][1]} ещё пуст · `) : ''}
        {t(`${r.price} PP each · ${count} affordable now with ${r.pp % 1 ? r.pp.toFixed(1) : r.pp} PP`, `${r.price} PP за кейс · сейчас хватит на ${count} при балансе ${r.pp % 1 ? r.pp.toFixed(1) : r.pp} PP`)}</small>{r.target && <small className="x2-small" style={{display:'block'}}>{t('Targeted upgrades are separate.', 'Целевые улучшения — отдельно.')}</small>}</span>
  </button>;
}
