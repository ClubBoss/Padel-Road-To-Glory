import { ChevronDown, ChevronUp, Flame, Play, RotateCcw, Shield, Trophy, X } from 'lucide-react';
import { useState } from 'react';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import type { MatchPlan } from '../../core/match/rallyTrace';
import type { LiveMatchRecord, RecorderCheckpoint } from '../liveSettlement/record';
import {
  canPlayChampion,
  DELTA_ARENA_EVENTS,
  DELTA_ARENA_RIVALS,
  DELTA_PLANS,
  DELTA_TOUR_FORMATS,
  deltaEliteUnlocked,
  deltaFrontier,
  deltaRival,
  deltaTourUnlocked,
  type DeltaArenaEvent,
  type DeltaState,
  type DeltaTourFormat,
} from '../w19/deltaEngine';
import { ALEX_PORTRAIT, resolvePartnerPortrait, resolveRivalPortrait, WAVE_X_BACKDROPS } from './waveXAssets';

const PLAN_LABELS: Record<'en' | 'ru', Record<MatchPlan, string>> = {
  en: { balanced: 'Balanced', net_pressure: 'Net Pressure', patient_defense: 'Defense' },
  ru: { balanced: 'Баланс', net_pressure: 'У сетки', patient_defense: 'Защита' },
};

const ARENA_TITLES: Record<'en' | 'ru', Record<DeltaArenaEvent, string>> = {
  en: { glass: 'Glass Cup', overhead: 'Overhead Cup', precision: 'Precision Cup' },
  ru: { glass: 'Кубок стекла', overhead: 'Кубок смэша', precision: 'Кубок точности' },
};

export function WaveXMatchdayView({
  state,
  plan,
  ru,
  t,
  disabled,
  canPlayLive,
  checkpoint,
  finished,
  onSelectPlan,
  onPrepare,
  onStartLive,
  onCanonical,
  onDiscard,
  onRecover,
  onStartTour,
  onCancelTour,
}: {
  state: DeltaState;
  plan: MatchPlan;
  ru: boolean;
  t: (en: string, ru: string) => string;
  disabled: boolean;
  canPlayLive: boolean;
  checkpoint?: RecorderCheckpoint;
  finished?: LiveMatchRecord;
  onSelectPlan: (p: MatchPlan) => void;
  onPrepare: (champion: boolean, p: MatchPlan, arenaEvent?: DeltaArenaEvent, elite?: boolean, ordinaryName?: string) => void;
  onStartLive: () => void;
  onCanonical: () => void;
  onDiscard: () => void;
  onRecover: () => void;
  onStartTour: (format: DeltaTourFormat, elite: boolean) => void;
  onCancelTour: () => void;
}) {
  const lang = ru ? 'ru' : 'en';
  const frontier = deltaFrontier(state);
  const ordinaryRivals = frontier.ordinaryRivals;
  const championReady = canPlayChampion(state);
  const eliteUnlocked = deltaEliteUnlocked(state);
  const tourUnlocked = deltaTourUnlocked(state);

  const [selectedRivalName, setSelectedRivalName] = useState<string>(ordinaryRivals[0]?.name ?? '');
  const [mode, setMode] = useState<'ordinary' | 'champion' | DeltaArenaEvent>('ordinary');
  const [eliteMode, setEliteMode] = useState(false);
  const [showArenaDrawer, setShowArenaDrawer] = useState(false);

  const activeOrdinaryName = ordinaryRivals.some(r => r.name === selectedRivalName)
    ? selectedRivalName
    : (ordinaryRivals[0]?.name ?? '');

  // Resolve truthful partner & opponent from committed draft (when active) or current selection.
  const basePartner = PARTNERS_CATALOG[state.athlete.selectedPartnerId] ?? PARTNERS_CATALOG.partner_mateo!;
  const effectivePartner = state.draft
    ? (PARTNERS_CATALOG[state.draft.partnerId] ?? basePartner)
    : (!championReady && state.trialPartner ? (PARTNERS_CATALOG[state.trialPartner] ?? basePartner) : basePartner);

  const isArenaMode = mode === 'glass' || mode === 'overhead' || mode === 'precision';
  const resolvedRival = state.draft
    ? {
        name: state.draft.rivalName,
        champion: state.draft.champion,
        arenaEvent: state.draft.arenaEvent,
        slotIndex: ordinaryRivals.findIndex(r => r.name === state.draft?.rivalName),
      }
    : isArenaMode
      ? {
          name: DELTA_ARENA_RIVALS[mode].name,
          champion: true,
          arenaEvent: mode,
          slotIndex: 0,
        }
      : mode === 'champion' && championReady
        ? {
            name: deltaRival(state, true, 'club', undefined, eliteMode).name,
            champion: true,
            arenaEvent: undefined,
            slotIndex: 0,
          }
        : {
            name: deltaRival(state, false, 'club', undefined, false, activeOrdinaryName).name,
            champion: false,
            arenaEvent: undefined,
            slotIndex: Math.max(0, ordinaryRivals.findIndex(r => r.name === activeOrdinaryName)),
          };

  const rivalArt = resolveRivalPortrait({
    champion: resolvedRival.champion,
    arenaEvent: resolvedRival.arenaEvent,
    rivalName: resolvedRival.name,
    slotIndex: resolvedRival.slotIndex,
  });

  const handlePrepare = () => {
    if (isArenaMode) {
      onPrepare(true, plan, mode, eliteMode);
    } else if (mode === 'champion' && championReady) {
      onPrepare(true, plan, undefined, eliteMode);
    } else {
      onPrepare(false, plan, undefined, false, activeOrdinaryName);
    }
  };

  return (
    <div className="wx-matchday-full" data-testid="wx-matchday-view">
      <section
        className="wx-arena-stage"
        style={{ backgroundImage: `url(${WAVE_X_BACKDROPS.matchday})` }}
      >
        <div className="wx-arena-scrim" aria-hidden="true" />

        {/* Broadcast Header */}
        <div className="wx-arena-header">
          <div>
            <span className="wx-eyebrow">
              {t('Matchday', 'Матч дня')} · {frontier.name}
            </span>
            <h2 className="wx-match-title">
              {resolvedRival.arenaEvent
                ? ARENA_TITLES[lang][resolvedRival.arenaEvent]
                : resolvedRival.champion
                  ? t('Title Championship', 'Титульный финал')
                  : t('Club Doubles', 'Клубные пары')}
            </h2>
          </div>
          <span className="wx-record-chip">
            <Trophy size={12} aria-hidden="true" />
            {state.wins}W–{Math.max(0, state.matchSeq - state.wins)}L
          </span>
        </div>

        {/* Direction B Expressive Split VS Banners */}
        <div className="wx-vs-stage" data-testid="wx-vs-stage" data-rival-theme={rivalArt.theme} data-partner-id={effectivePartner.id}>
          <div className="wx-banner wx-banner-ally">
            <div className="wx-banner-portraits">
              <img src={ALEX_PORTRAIT} alt={state.athlete.athleteName} className="wx-portrait-half" />
              <img src={resolvePartnerPortrait(effectivePartner.id)} alt={effectivePartner.name} className="wx-portrait-half" />
            </div>
            <div className="wx-banner-label">
              <strong>{state.athlete.athleteName} & {effectivePartner.name.split(' ')[0]}</strong>
            </div>
          </div>

          <div className="wx-vs-medallion" aria-hidden="true">VS</div>

          <div className={`wx-banner wx-banner-rival wx-theme-${rivalArt.theme}`}>
            <div className="wx-banner-portraits">
              <img src={rivalArt.src} alt={resolvedRival.name} className="wx-portrait-pair" />
            </div>
            <div className="wx-banner-label">
              <strong data-testid="wx-selected-rival-name">{resolvedRival.name}</strong>
            </div>
          </div>
        </div>

        {/* Truthful Opponent & Cup Selector (hidden while a draft is locked) */}
        {!state.draft && (
          <div className="wx-encounter-bar" data-testid="wx-opponent-selector">
            {ordinaryRivals.map(r => {
              const active = mode === 'ordinary' && activeOrdinaryName === r.name;
              return (
                <button
                  key={r.name}
                  type="button"
                  data-testid={`wx-rival-${r.name}`}
                  className={`wx-encounter-pill ${active ? 'is-active' : ''}`}
                  onClick={() => { setMode('ordinary'); setSelectedRivalName(r.name); }}
                >
                  {r.name}
                </button>
              );
            })}
            {championReady && (
              <button
                type="button"
                data-testid="wx-rival-champion"
                className={`wx-encounter-pill is-gold ${mode === 'champion' ? 'is-active' : ''}`}
                onClick={() => setMode('champion')}
              >
                <Trophy size={12} aria-hidden="true" />
                <span>{t('Title Set', 'Титул')}</span>
              </button>
            )}
            <button
              type="button"
              data-testid="wx-arena-toggle"
              className={`wx-encounter-pill ${showArenaDrawer || isArenaMode ? 'is-active' : ''}`}
              onClick={() => setShowArenaDrawer(v => !v)}
            >
              <Flame size={12} aria-hidden="true" />
              <span>{t('Arena & Tours', 'Арена и туры')}</span>
              {showArenaDrawer ? <ChevronUp size={12} aria-hidden="true" /> : <ChevronDown size={12} aria-hidden="true" />}
            </button>
          </div>
        )}

        {/* Contextual Arena Events & Tours Drawer */}
        {!state.draft && showArenaDrawer && (
          <div className="wx-arena-drawer" data-testid="wx-arena-drawer">
            <div className="wx-arena-events">
              {DELTA_ARENA_EVENTS.map(ev => (
                <button
                  key={ev}
                  type="button"
                  data-testid={`wx-arena-${ev}`}
                  className={`wx-sub-btn ${mode === ev ? 'wx-sub-xp' : ''}`}
                  disabled={disabled || !championReady}
                  onClick={() => setMode(ev)}
                >
                  {ARENA_TITLES[lang][ev]}
                </button>
              ))}
            </div>
            {eliteUnlocked && (
              <label className="wx-elite-toggle">
                <input type="checkbox" checked={eliteMode} onChange={e => setEliteMode(e.target.checked)} />
                <span>{t('Elite Challenge difficulty', 'Элитная сложность')}</span>
              </label>
            )}
            <div className="wx-tour-row">
              {state.tour ? (
                <button type="button" className="wx-sub-btn" data-testid="wx-tour-cancel" disabled={disabled} onClick={onCancelTour}>
                  {t('Cancel active tour', 'Отменить активный тур')}
                </button>
              ) : (
                DELTA_TOUR_FORMATS.map(fmt => (
                  <button
                    key={fmt}
                    type="button"
                    className="wx-sub-btn"
                    data-testid={`wx-tour-${fmt}`}
                    disabled={disabled || !tourUnlocked}
                    onClick={() => onStartTour(fmt, eliteMode)}
                  >
                    {fmt === 'styles' ? t('Styles Tour', 'Тур стилей') : t('Mastery Tour', 'Тур мастерства')}
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        {/* Broadcast Tactic & Dominant Match CTA Dock */}
        <div className="wx-control-dock">
          <div className="wx-tactic-bar" role="radiogroup" aria-label={t('Match Tactic', 'Тактика матча')}>
            {DELTA_PLANS.map(p => (
              <button
                key={p}
                type="button"
                role="radio"
                aria-checked={plan === p}
                data-testid={`wx-plan-${p}`}
                className={`wx-tactic-btn ${plan === p ? 'is-active' : ''}`}
                disabled={Boolean(state.draft)}
                onClick={() => onSelectPlan(p)}
              >
                <Shield size={12} aria-hidden="true" />
                <span>{PLAN_LABELS[lang][p]}</span>
              </button>
            ))}
          </div>

          {!state.draft ? (
            <button
              type="button"
              className="wx-primary-btn"
              data-testid="wx-prepare-set"
              disabled={disabled}
              onClick={handlePrepare}
            >
              <Play size={18} aria-hidden="true" />
              <span>
                {resolvedRival.arenaEvent
                  ? t('Prepare Arena Cup', 'Подготовить кубок арены')
                  : resolvedRival.champion
                    ? t('Prepare Title Set', 'Подготовить титульный сет')
                    : t('Prepare Club Set', 'Подготовить клубный сет')}
              </span>
            </button>
          ) : (
            <div className="wx-draft-actions" data-testid="wx-draft-actions">
              {canPlayLive && !finished && (
                <button
                  type="button"
                  className="wx-primary-btn"
                  data-testid="wx-play-live"
                  disabled={disabled}
                  onClick={onStartLive}
                >
                  <Play size={18} aria-hidden="true" />
                  <span>
                    {checkpoint
                      ? t('Resume Live Set', 'Продолжить живой сет')
                      : t('Play Live Set', 'Играть живой сет')}
                  </span>
                </button>
              )}

              {finished ? (
                <button
                  type="button"
                  className="wx-primary-btn"
                  data-testid="wx-recover-live"
                  disabled={disabled}
                  onClick={onRecover}
                >
                  <RotateCcw size={17} aria-hidden="true" />
                  <span>{t('Recover Live Result', 'Восстановить результат')}</span>
                </button>
              ) : (
                <div className="wx-secondary-row">
                  <button
                    type="button"
                    className="wx-sub-btn"
                    data-testid="wx-canonical-result"
                    disabled={disabled}
                    onClick={onCanonical}
                  >
                    {t('Canonical Result', 'Обычный расчёт')}
                  </button>
                  <button
                    type="button"
                    className="wx-sub-btn"
                    data-testid="wx-cancel-prep"
                    disabled={disabled}
                    onClick={onDiscard}
                  >
                    <X size={14} aria-hidden="true" />
                    <span>{t('Cancel', 'Отмена')}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
