import { Check, Dumbbell, Package, Pause, Play, Shield, Sparkles, UserCheck, Users, X } from 'lucide-react';
import { useState } from 'react';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { formatCashCents } from '../../core/economy/ledger';
import type { CourtSide, PrimaryAxisId } from '../../core/types';
import { archiveModelName } from '../bplus/archiveLabels';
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
  COACH_CAP,
  effortGoal,
  HOME_EQUIPMENT_COST,
  homeEffort,
} from '../v10c/development';
import {
  axisCost,
  DELTA_AXES,
  deltaTechniqueRank,
  effectiveAxes,
  PERK_NAMES,
  type DeltaState,
} from '../w19/deltaEngine';
import { WaveXAthleteHero } from './WaveXAthleteHero';
import { resolveEquipmentSlotArt, resolvePartnerPortrait, WAVE_X_BACKDROPS } from './waveXAssets';

type ModelId = Parameters<typeof archiveModel>[0];
export type AthleteSubTab = 'equipment' | 'training' | 'partner';

const LEFT_SLOTS: readonly ArchiveSlot[] = ['racket', 'jersey', 'overgrip'];
const RIGHT_SLOTS: readonly ArchiveSlot[] = ['wristband', 'shorts', 'shoes'];

const SLOT_NAME: Record<'en' | 'ru', Record<ArchiveSlot, string>> = {
  en: { racket: 'Racket', jersey: 'Jersey', overgrip: 'Overgrip', wristband: 'Wristband', shorts: 'Shorts', shoes: 'Shoes' },
  ru: { racket: 'Ракетка', jersey: 'Форма', overgrip: 'Обмотка', wristband: 'Напульсник', shorts: 'Шорты', shoes: 'Обувь' },
};

const GRADE_LABEL: Record<'en' | 'ru', Record<string, string>> = {
  en: { common: 'Common', rare: 'Rare', epic: 'Epic', legendary: 'Legendary' },
  ru: { common: 'Обычный', rare: 'Редкий', epic: 'Эпический', legendary: 'Легендарный' },
};

const AXIS_LABEL: Record<'en' | 'ru', Record<PrimaryAxisId, string>> = {
  en: { power: 'Power', agility: 'Agility', control: 'Control' },
  ru: { power: 'Сила', agility: 'Ловкость', control: 'Контроль' },
};

const PERK_LABEL_RU: Record<PrimaryAxisId, string> = {
  power: 'Перехват у сетки',
  agility: 'Спасение от стекла',
  control: 'Точная свеча',
};

export function WaveXEquipmentView({
  state,
  ru,
  t,
  disabled,
  initialSubTab = 'equipment',
  onEquip,
  onBuyCase,
  onTrainAxis,
  onToggleHomeProgram,
  onCancelHomeProgram,
  onBuyHomeEquipment,
  onStartCoach,
  onImproveAxis,
  onSelectSide,
  onInviteTrial,
  onSwitchPartner,
  onChoosePerk,
}: {
  state: DeltaState;
  ru: boolean;
  t: (en: string, ru: string) => string;
  disabled: boolean;
  initialSubTab?: AthleteSubTab;
  onEquip: (id: ModelId) => void;
  onBuyCase: (request: { kind: 'sport' } | { kind: 'focus'; slot: ArchiveSlot }) => void;
  onTrainAxis: (axis: PrimaryAxisId, extended?: boolean) => void;
  onToggleHomeProgram: () => void;
  onCancelHomeProgram: () => void;
  onBuyHomeEquipment: (axis: PrimaryAxisId) => void;
  onStartCoach: (axis: PrimaryAxisId) => void;
  onImproveAxis: (axis: PrimaryAxisId) => void;
  onSelectSide: (side: CourtSide) => void;
  onInviteTrial: (id: string) => void;
  onSwitchPartner: (id: string) => void;
  onChoosePerk: (axis: PrimaryAxisId) => void;
}) {
  const [subTab, setSubTab] = useState<AthleteSubTab>(initialSubTab);
  const [selectedSlot, setSelectedSlot] = useState<ArchiveSlot>('racket');
  const lang = ru ? 'ru' : 'en';
  const archive = state.archive;
  const equipped = archive?.equipped ?? {};
  const owned = archive?.owned ?? [];
  const tier = archiveTier(state.cleared);

  const sportReq = { kind: 'sport' as const };
  const targetReq = { kind: 'focus' as const, slot: selectedSlot };
  const sportCost = archivePrice(tier, sportReq);
  const targetCost = archivePrice(tier, targetReq);
  const canBuySport = Boolean(archive && archivePurchaseAllowed(state, tier, sportReq, archive.revision));
  const canBuyTarget = Boolean(archive && archivePurchaseAllowed(state, tier, targetReq, archive.revision));

  const perm = state.athlete.axes;
  const eff = effectiveAxes(state);
  const loadout = mapNativeArchiveToEquipmentLoadout(equipped);
  const coverage = buildEquipmentCoverageReport(loadout);

  const slotOwned = owned
    .map(id => archiveModel(id))
    .filter(m => m.slot === selectedSlot)
    .sort((a, b) => b.tier - a.tier || (b.bonus.power + b.bonus.agility + b.bonus.control) - (a.bonus.power + a.bonus.agility + a.bonus.control));

  const equippedId = equipped[selectedSlot];
  const equippedModel = equippedId ? archiveModel(equippedId) : undefined;
  const selectedCoverage = coverage.find(s => s.channel === selectedSlot);

  const renderSlotTile = (slot: ArchiveSlot) => {
    const id = equipped[slot];
    const model = id ? archiveModel(id) : undefined;
    const isSelected = selectedSlot === slot;
    const cov = coverage.find(s => s.channel === slot);
    const grade = model?.grade ?? 'starter';
    return (
      <button
        key={slot}
        type="button"
        className={`wx-slot-tile wx-grade-${grade} ${isSelected ? 'is-selected' : ''}`}
        data-testid={`wx-slot-${slot}`}
        data-equipped-model={id ?? 'starter'}
        onClick={() => setSelectedSlot(slot)}
      >
        <img src={resolveEquipmentSlotArt(slot, id)} alt="" className="wx-slot-art" aria-hidden="true" />
        <span className="wx-slot-name">{SLOT_NAME[lang][slot]}</span>
        {model && (
          <span className={`wx-slot-grade wx-badge-${model.grade}`}>
            {GRADE_LABEL[lang][model.grade]}
          </span>
        )}
        {cov && cov.renderMode === 'unsupported' && (
          <span className="wx-slot-stat-flag">{t('Stats', 'Статы')}</span>
        )}
      </button>
    );
  };

  return (
    <div className="wx-stack" data-testid="wx-equipment-view">
      {/* Sub-navigation restoring 100% of PR98 Athlete / Training / Partner capabilities */}
      <div className="wx-subtabs" role="tablist" aria-label={t('Athlete sections', 'Разделы атлета')}>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'equipment'}
          data-testid="wx-subtab-equipment"
          className={subTab === 'equipment' ? 'is-active' : ''}
          onClick={() => setSubTab('equipment')}
        >
          <Package size={13} aria-hidden="true" />
          <span>{t('Equipment', 'Снаряжение')}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'training'}
          data-testid="wx-subtab-training"
          className={subTab === 'training' ? 'is-active' : ''}
          onClick={() => setSubTab('training')}
        >
          <Dumbbell size={13} aria-hidden="true" />
          <span>{t('Train & Coach', 'Тренировки')}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'partner'}
          data-testid="wx-subtab-partner"
          className={subTab === 'partner' ? 'is-active' : ''}
          onClick={() => setSubTab('partner')}
        >
          <Users size={13} aria-hidden="true" />
          <span>{t('Partner & Perks', 'Напарник')}</span>
        </button>
      </div>

      {/* Permanent + Equipment Bonus Stat Ribbon */}
      <div className="wx-stat-ribbon" data-testid="wx-stat-ribbon">
        {DELTA_AXES.map(axis => {
          const bonus = Number((eff[axis] - perm[axis]).toFixed(1));
          const pct = Math.min(100, Math.round((eff[axis] / 24) * 100));
          return (
            <div key={axis} className="wx-stat-cell">
              <div className="wx-stat-top">
                <span className="wx-stat-abbr">{AXIS_LABEL[lang][axis].slice(0, 3).toUpperCase()}</span>
                <strong className="wx-stat-val">
                  {perm[axis].toFixed(1)}
                  {bonus > 0 && <em className="wx-stat-delta">+{bonus.toFixed(1)}</em>}
                </strong>
              </div>
              <div className="wx-stat-bar">
                <span style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      {subTab === 'equipment' && (
        <>
          {/* Direction B Full-Bleed Court Spotlight Paper-Doll Stage */}
          <section
            className="wx-paperdoll-stage"
            data-testid="wx-paperdoll"
            style={{ backgroundImage: `url(${WAVE_X_BACKDROPS.equipment})` }}
          >
            <div className="wx-paperdoll-scrim" aria-hidden="true" />
            <div className="wx-paperdoll-grid">
              <div className="wx-slot-col">{LEFT_SLOTS.map(renderSlotTile)}</div>

              <div className="wx-hero-col">
                <WaveXAthleteHero
                  equipped={equipped}
                  showRacket
                  className="wx-hero-figure"
                  testId="wx-hero-athlete"
                />
                <span className="wx-hero-caption">
                  {state.athlete.athleteName} · {equippedModel ? archiveModelName(t, equippedModel.id) : t('Starter Kit', 'Базовая форма')}
                </span>
              </div>

              <div className="wx-slot-col">{RIGHT_SLOTS.map(renderSlotTile)}</div>
            </div>
          </section>

          {/* Selected Slot Detail, Owned Items & Real Sport/Targeted Cases */}
          <section className="wx-panel" data-testid="wx-slot-detail">
            <div className="wx-panel-head">
              <div>
                <span className="wx-eyebrow">
                  {SLOT_NAME[lang][selectedSlot]} ·{' '}
                  {selectedCoverage && selectedCoverage.renderMode !== 'unsupported'
                    ? t('Visible on court', 'Видно на корте')
                    : t('Stats only (not rendered on court)', 'Только характеристики')}
                </span>
                <h3>{equippedModel ? archiveModelName(t, equippedModel.id) : t('Starter equipment', 'Базовая экипировка')}</h3>
              </div>
            </div>

            {slotOwned.length === 0 ? (
              <p className="wx-muted">
                {t('No earned items in this slot yet. Win sets for PP and open Sport or Targeted Cases.', 'В этом слоте пока нет предметов. Зарабатывайте PP в сетах и открывайте кейсы.')}
              </p>
            ) : (
              <div className="wx-item-list">
                {slotOwned.map(model => {
                  const active = equippedId === model.id;
                  const bonusText = DELTA_AXES.filter(a => model.bonus[a] > 0)
                    .map(a => `+${model.bonus[a].toFixed(1)} ${AXIS_LABEL[lang][a].slice(0, 3).toUpperCase()}`)
                    .join(' · ');
                  return (
                    <button
                      key={model.id}
                      type="button"
                      className={`wx-item-row wx-grade-${model.grade} ${active ? 'is-equipped' : ''}`}
                      data-testid={`wx-equip-${model.id}`}
                      disabled={disabled || active || Boolean(state.draft)}
                      onClick={() => onEquip(model.id)}
                    >
                      <img src={resolveEquipmentSlotArt(model.slot, model.id)} alt="" className="wx-item-thumb" aria-hidden="true" />
                      <div className="wx-item-meta">
                        <strong>{archiveModelName(t, model.id)}</strong>
                        <span>{GRADE_LABEL[lang][model.grade]} · {bonusText || t('Base', 'База')}</span>
                      </div>
                      <span className="wx-item-action">
                        {active ? <><Check size={14} aria-hidden="true" /> {t('Equipped', 'Надето')}</> : t('Equip', 'Надеть')}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="wx-case-row">
              <button
                type="button"
                className="wx-case-btn"
                data-testid="wx-buy-case"
                disabled={disabled || !canBuySport}
                onClick={() => onBuyCase(sportReq)}
              >
                <Package size={14} aria-hidden="true" />
                <span>{t('Sport Case', 'Спорт-кейс')} · {sportCost} PP</span>
              </button>
              <button
                type="button"
                className="wx-sub-btn wx-sub-xp"
                data-testid="wx-buy-targeted-case"
                disabled={disabled || !canBuyTarget}
                onClick={() => onBuyCase(targetReq)}
              >
                <Sparkles size={13} aria-hidden="true" />
                <span>{SLOT_NAME[lang][selectedSlot]} · {targetCost} PP</span>
              </button>
            </div>
          </section>
        </>
      )}

      {subTab === 'training' && (
        <section className="wx-panel" data-testid="wx-training-panel">
          <div className="wx-panel-head">
            <div>
              <span className="wx-eyebrow">{t('Permanent Progression', 'Постоянное развитие')}</span>
              <h3>{t('Home Drills, Coach & XP', 'Тренировки, тренер и XP')}</h3>
            </div>
            <span className="wx-xp-pill"><Sparkles size={12} aria-hidden="true" /> {state.xp} XP</span>
          </div>

          {state.development?.home && (
            <div className="wx-active-prog" data-testid="wx-active-home-program">
              <div>
                <strong>
                  {t('Active Home Drill:', 'Идёт тренировка:')} {AXIS_LABEL[lang][state.development.home.axis]}
                </strong>
                <span>
                  {state.development.home.paused ? t('Paused', 'Пауза') : `${Math.ceil(state.development.home.remainingMs / 1000)}s`} · +{state.development.home.effort}
                </span>
              </div>
              <div className="wx-btn-pair">
                <button type="button" className="wx-sub-btn" data-testid="wx-home-toggle" disabled={disabled} onClick={onToggleHomeProgram}>
                  {state.development.home.paused ? <Play size={12} aria-hidden="true" /> : <Pause size={12} aria-hidden="true" />}
                </button>
                <button type="button" className="wx-sub-btn" data-testid="wx-home-cancel" disabled={disabled} onClick={onCancelHomeProgram}>
                  <X size={12} aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          <div className="wx-train-grid">
            {DELTA_AXES.map(axis => {
              const cost = axisCost(state, axis);
              const canImprove = !state.draft && state.xp >= cost;
              const effort = state.development?.effort[axis] ?? 0;
              const goal = effortGoal(state, axis);
              const hasHomeGear = Boolean(state.development?.equipment.includes(axis));
              const busyHome = Boolean(state.development?.home || state.development?.coach || state.draft);
              const canCoach = Boolean(state.development && state.development.appointments > 0 && !busyHome);
              const canBuyGear = Boolean(state.development && !hasHomeGear && !state.draft && state.athlete.economy.cashCents >= HOME_EQUIPMENT_COST);
              return (
                <div key={axis} className="wx-train-card">
                  <span className="wx-train-title">{AXIS_LABEL[lang][axis]}</span>
                  <strong>{perm[axis].toFixed(1)}</strong>
                  <span className="wx-effort-meta">{effort}/{goal}</span>
                  <button
                    type="button"
                    className="wx-sub-btn"
                    data-testid={`wx-train-${axis}`}
                    disabled={disabled || busyHome}
                    onClick={() => onTrainAxis(axis, false)}
                  >
                    <Dumbbell size={12} aria-hidden="true" />
                    <span>{t(`Drill +${homeEffort(state, axis)}`, `Сет +${homeEffort(state, axis)}`)}</span>
                  </button>
                  <button
                    type="button"
                    className="wx-sub-btn"
                    data-testid={`wx-train-ext-${axis}`}
                    disabled={disabled || busyHome}
                    onClick={() => onTrainAxis(axis, true)}
                  >
                    <span>{t('5m Focus', '5м фокус')}</span>
                  </button>
                  <button
                    type="button"
                    className="wx-sub-btn"
                    data-testid={`wx-coach-${axis}`}
                    disabled={disabled || !canCoach}
                    onClick={() => onStartCoach(axis)}
                  >
                    <span>{t(`Coach (${state.development?.appointments ?? 0}/${COACH_CAP})`, `Тренер (${state.development?.appointments ?? 0}/${COACH_CAP})`)}</span>
                  </button>
                  <button
                    type="button"
                    className="wx-sub-btn wx-sub-xp"
                    data-testid={`wx-improve-${axis}`}
                    disabled={disabled || !canImprove}
                    onClick={() => onImproveAxis(axis)}
                  >
                    +1 · {cost} XP
                  </button>
                  {!hasHomeGear && (
                    <button
                      type="button"
                      className="wx-sub-btn"
                      data-testid={`wx-home-gear-${axis}`}
                      disabled={disabled || !canBuyGear}
                      onClick={() => onBuyHomeEquipment(axis)}
                    >
                      <span>{t('Gear', 'Инв.')} · {formatCashCents(HOME_EQUIPMENT_COST)}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {subTab === 'partner' && (
        <>
          {/* Court Side & Partner Selection */}
          <section className="wx-panel" data-testid="wx-partner-panel">
            <div className="wx-panel-head">
              <div>
                <span className="wx-eyebrow">{t('Doubles Chemistry', 'Парная химия')}</span>
                <h3>{t('Partner & Court Side', 'Напарник и сторона корта')}</h3>
              </div>
              <div className="wx-side-toggle" data-testid="wx-side-choice">
                {(['left', 'right'] as const).map(side => (
                  <button
                    key={side}
                    type="button"
                    data-testid={`wx-side-${side}`}
                    className={state.athlete.preferredSide === side ? 'is-active' : ''}
                    disabled={disabled || !state.cleared || Boolean(state.draft)}
                    onClick={() => onSelectSide(side)}
                  >
                    {side === 'left' ? t('Left', 'Лево') : t('Right', 'Право')}
                  </button>
                ))}
              </div>
            </div>

            <div className="wx-partner-list">
              {Object.values(PARTNERS_CATALOG).map(p => {
                const selected = state.athlete.selectedPartnerId === p.id;
                const trial = state.trialPartner === p.id;
                const played = Boolean(state.athlete.story.pairHistory?.[p.id]?.played);
                const chem = state.athlete.partnerChemistry[p.id] ?? p.baseChemistry;
                return (
                  <div key={p.id} className={`wx-partner-card ${selected ? 'is-selected' : ''}`} data-testid={`wx-partner-${p.id}`}>
                    <img src={resolvePartnerPortrait(p.id)} alt={p.name} className="wx-partner-avatar" />
                    <div className="wx-partner-meta">
                      <strong>{p.name}</strong>
                      <span>
                        {t('Chem', 'Сыгр.')} {chem} · P{p.axes.power} A{p.axes.agility} C{p.axes.control}
                      </span>
                    </div>
                    {selected ? (
                      <span className="wx-tier-chip"><UserCheck size={12} aria-hidden="true" /> {t('Active', 'В паре')}</span>
                    ) : played ? (
                      <button
                        type="button"
                        className="wx-sub-btn wx-sub-xp"
                        data-testid={`wx-switch-${p.id}`}
                        disabled={disabled || !state.cleared || Boolean(state.draft)}
                        onClick={() => onSwitchPartner(p.id)}
                      >
                        {t('Pair', 'Выбрать')}
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="wx-sub-btn"
                        data-testid={`wx-trial-${p.id}`}
                        disabled={disabled || !state.cleared || Boolean(state.draft)}
                        onClick={() => onInviteTrial(p.id)}
                      >
                        {trial ? t('Cancel Trial', 'Отмена') : t('Trial Set', 'Пробный')}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Signature Perks */}
          <section className="wx-panel" data-testid="wx-perks-panel">
            <div className="wx-panel-head">
              <div>
                <span className="wx-eyebrow">{t('Signature Mastery', 'Фирменный приём')}</span>
                <h3>{t('Active Technique', 'Активный приём')}</h3>
              </div>
              <span className="wx-tier-chip"><Shield size={12} aria-hidden="true" /> 1 {t('slot', 'слот')}</span>
            </div>
            <div className="wx-perk-list">
              {DELTA_AXES.map(axis => {
                const rank = deltaTechniqueRank(state, axis);
                const learned = state.learned.includes(axis);
                const equippedPerk = state.equipped === axis;
                const reqLevel = axis === 'control' ? 6 : 5;
                const canPick = Boolean(state.cleared && !state.draft && (learned || (perm[axis] >= reqLevel && state.xp >= 30)));
                return (
                  <div key={axis} className={`wx-perk-row ${equippedPerk ? 'is-equipped' : ''}`} data-testid={`wx-perk-${axis}`}>
                    <div>
                      <strong>{ru ? PERK_LABEL_RU[axis] : PERK_NAMES[axis]}</strong>
                      <span>
                        {learned ? `${t('Rank', 'Ранг')} ${rank.level}` : `${t('Requires', 'Нужно')} ${AXIS_LABEL[lang][axis]} ${reqLevel} · 30 XP`}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="wx-sub-btn"
                      data-testid={`wx-equip-perk-${axis}`}
                      disabled={disabled || equippedPerk || !canPick}
                      onClick={() => onChoosePerk(axis)}
                    >
                      {equippedPerk ? t('Active', 'Активен') : learned ? t('Equip', 'Взять') : t('Learn', 'Изучить')}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
