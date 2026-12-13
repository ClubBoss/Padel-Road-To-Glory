import { Dumbbell, Shirt, Sparkles } from 'lucide-react';
import { formatCashCents } from '../../core/economy/ledger';
import { housingCost, type DeltaState } from '../w19/deltaEngine';
import { WaveXAthleteHero } from './WaveXAthleteHero';
import { resolveLivingRoomPlate } from './waveXAssets';

const HOUSING_TITLES = {
  en: ['Borrowed Room', 'Shared Flat', 'Club Studio', 'Court Loft'],
  ru: ['Снятая комната', 'Комната с соседом', 'Клубная студия', 'Лофт у корта'],
} as const;

export function WaveXLivingRoom({
  state,
  ru,
  t,
  disabled,
  onOpenWardrobe,
  onOpenTraining,
  onUpgradeHome,
}: {
  state: DeltaState;
  ru: boolean;
  t: (en: string, ru: string) => string;
  disabled: boolean;
  onOpenWardrobe: () => void;
  onOpenTraining: () => void;
  onUpgradeHome: () => void;
}) {
  const tier = Math.max(0, Math.min(3, state.housing));
  const plate = resolveLivingRoomPlate(tier);
  const lang = ru ? 'ru' : 'en';
  const roomName = HOUSING_TITLES[lang][tier] ?? HOUSING_TITLES[lang][0];
  const nextCost = housingCost(state);
  const canUpgrade = nextCost !== null && state.athlete.economy.cashCents >= nextCost && !state.draft;
  const activeProgram = state.development?.home ?? state.development?.coach;

  return (
    <section
      className="wx-room-stage"
      data-testid="wx-living-room"
      data-housing-tier={tier}
      aria-label={roomName}
    >
      <div className="wx-room-bar">
        <div className="wx-room-meta">
          <span className="wx-eyebrow">{t(`Living World · Tier ${tier + 1}/4`, `Живой мир · Ур. ${tier + 1}/4`)}</span>
          <h2 className="wx-room-title">{roomName}</h2>
        </div>
        {nextCost !== null ? (
          <button
            type="button"
            className="wx-upgrade-pill"
            data-testid="wx-upgrade-home"
            disabled={disabled || !canUpgrade}
            onClick={onUpgradeHome}
          >
            <Sparkles size={13} aria-hidden="true" />
            <span>{t('Upgrade', 'Улучшить')} · {formatCashCents(nextCost)}</span>
          </button>
        ) : (
          <span className="wx-tier-chip">{t('Max Tier', 'Макс. уровень')}</span>
        )}
      </div>

      <div className="wx-room-canvas">
        <img
          src={plate.src}
          alt={roomName}
          className="wx-room-plate"
          data-testid="wx-room-plate"
          draggable={false}
        />

        {/* Grounded contact shadow locked to Alex's feet on the rug plane */}
        <div
          className="wx-floor-shadow"
          style={{ left: `${plate.athlete.left}%`, bottom: `${plate.athlete.bottom - 1}%` }}
          aria-hidden="true"
        />

        {/* Independently rendered front-3/4 Alex reflecting real equipped jersey & wristband */}
        <div
          className="wx-room-athlete-wrap"
          style={{
            left: `${plate.athlete.left}%`,
            bottom: `${plate.athlete.bottom}%`,
            height: `${plate.athlete.height}%`,
          }}
        >
          <WaveXAthleteHero
            equipped={state.archive?.equipped}
            showRacket={false}
            className="wx-room-athlete-canvas"
            testId="wx-room-athlete"
          />
        </div>

        {/* Recognizable wooden wardrobe anchor */}
        <button
          type="button"
          className="wx-anchor"
          data-testid="wx-wardrobe-anchor"
          style={{ left: `${plate.wardrobe.left}%`, top: `${plate.wardrobe.top}%` }}
          onClick={onOpenWardrobe}
        >
          <Shirt size={14} aria-hidden="true" />
          <span>{t('Wardrobe', 'Гардероб')}</span>
        </button>

        {/* Training mat & dumbbells corner anchor */}
        <button
          type="button"
          className="wx-anchor"
          data-testid="wx-train-anchor"
          style={{ left: `${plate.train.left}%`, top: `${plate.train.top}%` }}
          onClick={onOpenTraining}
        >
          <Dumbbell size={14} aria-hidden="true" />
          <span>{activeProgram ? t('Training…', 'Идёт…') : t('Train', 'Тренировка')}</span>
        </button>
      </div>
    </section>
  );
}
