import { Check, Dumbbell, Package, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { archiveModelName } from '../bplus/ArchivePanels';
import {
  archiveModel,
  archivePrice,
  archivePurchaseAllowed,
  archiveTier,
  type ArchiveSlot,
} from '../bplus/archive';
import {
  buildEquipmentCoverageReport,
  mapNativeArchiveToEquipmentLoadout,
} from '../integratedMatch/contract';
import {
  axisCost,
  DELTA_AXES,
  effectiveAxes,
  type DeltaState,
} from '../w19/deltaEngine';
import type { PrimaryAxisId } from '../../core/types';

type ModelId = Parameters<typeof archiveModel>[0];

const LEFT_SLOTS: readonly ArchiveSlot[] = ['racket', 'jersey', 'overgrip'];
const RIGHT_SLOTS: readonly ArchiveSlot[] = ['wristband', 'shorts', 'shoes'];

const SLOT_LABEL = {
  en: { racket: 'Racket', jersey: 'Jersey', overgrip: 'Overgrip', wristband: 'Wristband', shorts: 'Shorts', shoes: 'Shoes' },
  ru: { racket: 'Ракетка', jersey: 'Форма', overgrip: 'Обмотка', wristband: 'Напульсник', shorts: 'Шорты', shoes: 'Обувь' },
} as const;

const AXIS_LABEL = {
  en: { power: 'Power', agility: 'Agility', control: 'Control' },
  ru: { power: 'Сила', agility: 'Ловкость', control: 'Контроль' },
} as const;

const AXIS_SHORT = {
  en: { power: 'PWR', agility: 'AGI', control: 'CTL' },
  ru: { power: 'СИЛ', agility: 'ЛОВ', control: 'КОН' },
} as const;

function slotArtSrc(slot: ArchiveSlot, visualId: string, rawId?: string): string {
  if (slot === 'racket') {
    if (visualId === 'backyard') return '/assets/premium-equipment/backyard-rally-racket-a30-256.png';
    if (visualId === 'graphite_pro') return '/assets/premium-equipment/backyard-pro-racket-a30-256.png';
    return '/assets/premium-equipment/northglass-rally-racket-a30-256.png';
  }
  if (slot === 'jersey') return '/assets/premium-equipment/backyard-rally-jersey-256.png';
  if (slot === 'overgrip') return '/assets/premium-equipment/backyard-rally-overgrip-256.png';
  if (slot === 'wristband') return '/assets/premium-equipment/backyard-rally-wristband-256.png';
  if (slot === 'shorts') return '/assets/premium-equipment/backyard-rally-shorts-256.png';
  void rawId;
  return '/assets/premium-equipment/backyard-rally-shoes-256.png';
}

function gradeOf(rawId?: string): 'starter' | 'common' | 'rare' | 'epic' | 'legendary' {
  if (!rawId || rawId.startsWith('starter:')) return 'starter';
  const g = rawId.split(':')[2];
  if (g === 'common' || g === 'rare' || g === 'epic' || g === 'legendary') return g;
  return 'common';
}

export function WaveXEquipmentView({
  state,
  ru,
  t,
  disabled,
  onEquip,
  onBuyCase,
  onTrainAxis,
  onImproveAxis,
}: {
  state: DeltaState;
  ru: boolean;
  t: (en: string, ru: string) => string;
  disabled: boolean;
  onEquip: (id: ModelId) => void;
  onBuyCase: () => void;
  onTrainAxis: (axis: PrimaryAxisId) => void;
  onImproveAxis: (axis: PrimaryAxisId) => void;
}) {
  const [selectedSlot, setSelectedSlot] = useState<ArchiveSlot>('racket');
  const lang = ru ? 'ru' : 'en';
  const archive = state.archive;
  const loadout = mapNativeArchiveToEquipmentLoadout(archive?.equipped);
  const coverage = buildEquipmentCoverageReport(loadout);
  const coverageBySlot = new Map(coverage.map(c => [c.channel, c]));
  const perm = state.athlete.axes;
  const eff = effectiveAxes(state);
  const tier = archiveTier(state.cleared);
  const casePrice = archivePrice(tier, { kind: 'sport' });
  const canBuyCase = Boolean(archive && !state.draft && archivePurchaseAllowed(state, tier, { kind: 'sport' }, archive.revision));
  const ownedForSlot = (archive?.owned ?? []).filter(id => archiveModel(id).slot === selectedSlot);
  const equippedRaw = archive?.equipped[selectedSlot];
  const selectedCoverage = coverageBySlot.get(selectedSlot);

  const renderSlotTile = (slot: ArchiveSlot) => {
    const rawId = archive?.equipped[slot];
    const cov = coverageBySlot.get(slot);
    const grade = gradeOf(rawId);
    const visualSupported = cov ? cov.renderMode !== 'unsupported' : false;
    return (
      <button
        key={slot}
        type="button"
        className="wx-slot-tile"
        data-slot={slot}
        data-grade={grade}
        data-visual-slot={visualSupported}
        aria-pressed={selectedSlot === slot}
        onClick={() => setSelectedSlot(slot)}
      >
        <img
          src={slotArtSrc(slot, cov?.visualId ?? '', rawId)}
          alt={SLOT_LABEL[lang][slot]}
          className="wx-slot-art"
        />
        <span className="wx-slot-label">{SLOT_LABEL[lang][slot]}</span>
        {!visualSupported && <em className="wx-slot-note">{t('Stats', 'Статы')}</em>}
      </button>
    );
  };

  return (
    <div className="wx-stack" data-testid="wx-equipment-view">
      {/* Broadcast P/A/C Stat Bar */}
      <section className="wx-stat-header" aria-label={t('Athlete attributes', 'Атрибуты атлета')}>
        {DELTA_AXES.map(axis => {
          const bonus = Math.max(0, eff[axis] - perm[axis]);
          const pct = Math.min(100, Math.round((eff[axis] / 20) * 100));
          return (
            <div key={axis} className="wx-stat-col">
              <div className="wx-stat-top">
                <span>{AXIS_SHORT[lang][axis]}</span>
                <strong>
                  {eff[axis].toFixed(1)}
                  {bonus > 0.05 && <small> (+{bonus.toFixed(1)})</small>}
                </strong>
              </div>
              <div className="wx-stat-track" aria-hidden="true">
                <div className="wx-stat-fill" style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </section>

      {/* Paper-Doll Hero Showcase: 3 illustrated slots left | Front-3/4 Alex | 3 illustrated slots right */}
      <section
        className="wx-paperdoll"
        data-testid="wx-paperdoll"
        data-racket={loadout.racket}
        data-jersey={loadout.jersey}
        data-overgrip={loadout.overgrip}
        data-wristband={loadout.wristband}
      >
        <div className="wx-slot-col">{LEFT_SLOTS.map(renderSlotTile)}</div>

        <div className="wx-hero-spotlight">
          <div className="wx-turf-disc" aria-hidden="true" />
          <img
            src="/assets/unified-career/alex-home.webp"
            alt={t('Alex front portrait', 'Алекс')}
            className="wx-hero-figure"
          />
          <span className="wx-hero-kit-tag" data-jersey={loadout.jersey}>
            Alex · {loadout.jersey === 'backyard' ? t('Backyard Kit', 'Форма Backyard') : loadout.jersey === 'club_slate' ? t('Club Slate', 'Клубный шифер') : t('Starter Kit', 'Базовая форма')}
          </span>
        </div>

        <div className="wx-slot-col">{RIGHT_SLOTS.map(renderSlotTile)}</div>
      </section>

      {/* Selected Slot Detail & Owned Items */}
      <section className="wx-panel">
        <div className="wx-panel-head">
          <div>
            <span className="wx-eyebrow">
              {SLOT_LABEL[lang][selectedSlot]} · {selectedCoverage?.renderMode === 'unsupported'
                ? t('Stats only', 'Только статы')
                : t('Visible on court', 'Видно на корте')}
            </span>
            <h3>
              {equippedRaw
                ? archiveModelName(t, equippedRaw, true)
                : t('Starter equipment', 'Базовая экипировка')}
            </h3>
          </div>
          <button
            type="button"
            className="wx-gold-btn"
            data-testid="wx-buy-case"
            disabled={disabled || !canBuyCase}
            onClick={onBuyCase}
          >
            <Package size={14} aria-hidden="true" />
            <span>{t(`Case · ${casePrice} PP`, `Кейс · ${casePrice} PP`)}</span>
          </button>
        </div>

        {state.draft && (
          <p className="wx-muted-note">{t('Finish or cancel the prepared match to swap gear.', 'Завершите или отмените подготовку матча, чтобы сменить экипировку.')}</p>
        )}

        {ownedForSlot.length === 0 ? (
          <p className="wx-muted-note">
            {t('No extra items in this slot yet. Earn PP in sets to open Sport Cases.', 'В этом слоте пока нет дополнительных предметов. Зарабатывайте PP в сетах для кейсов.')}
          </p>
        ) : (
          <div className="wx-owned-grid">
            {ownedForSlot.map(modelId => {
              const item = archiveModel(modelId);
              const isEquipped = equippedRaw === modelId;
              return (
                <button
                  key={modelId}
                  type="button"
                  className="wx-owned-btn"
                  data-owned-model={modelId}
                  data-equipped={isEquipped ? 'true' : undefined}
                  disabled={disabled || isEquipped || Boolean(state.draft)}
                  onClick={() => onEquip(modelId)}
                >
                  <span>{archiveModelName(t, modelId, true)}</span>
                  <span className="wx-owned-bonus">
                    {item.bonus.power > 0 ? `+${item.bonus.power.toFixed(1)}P ` : ''}
                    {item.bonus.agility > 0 ? `+${item.bonus.agility.toFixed(1)}A ` : ''}
                    {item.bonus.control > 0 ? `+${item.bonus.control.toFixed(1)}C` : ''}
                    {isEquipped && <Check size={14} aria-hidden="true" />}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Training & XP Progression Panel */}
      <section className="wx-panel" data-testid="wx-training-panel">
        <div className="wx-panel-head">
          <div>
            <span className="wx-eyebrow">{t('Athlete Development', 'Развитие атлета')}</span>
            <h3>{t('Training & XP', 'Тренировки и XP')}</h3>
          </div>
          <span className="wx-xp-pill"><Sparkles size={12} aria-hidden="true" /> {state.xp} XP</span>
        </div>

        <div className="wx-train-grid">
          {DELTA_AXES.map(axis => {
            const cost = axisCost(state, axis);
            const canImprove = !state.draft && state.xp >= cost;
            const activeDrill = state.development?.home?.axis === axis;
            return (
              <div key={axis} className="wx-train-card">
                <span className="wx-train-title">{AXIS_LABEL[lang][axis]}</span>
                <strong>{perm[axis].toFixed(1)}</strong>
                <button
                  type="button"
                  className="wx-sub-btn"
                  data-testid={`wx-train-${axis}`}
                  disabled={disabled || Boolean(state.draft) || activeDrill}
                  onClick={() => onTrainAxis(axis)}
                >
                  <Dumbbell size={12} aria-hidden="true" />
                  <span>{activeDrill ? t('Active', 'Идёт') : t('Drill', 'Тренир.')}</span>
                </button>
                <button
                  type="button"
                  className="wx-sub-btn wx-sub-xp"
                  data-testid={`wx-improve-${axis}`}
                  disabled={disabled || !canImprove}
                  onClick={() => onImproveAxis(axis)}
                >
                  <span>+1 · {cost} XP</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
