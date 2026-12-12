import { Dumbbell, Shirt, Sparkles } from 'lucide-react';
import { formatCashCents } from '../../core/economy/ledger';
import { housingCost, type DeltaState } from '../w19/deltaEngine';

const HOUSING_TITLES = {
  en: ['Borrowed Room', 'Shared Flat', 'Club Studio', 'Loft'],
  ru: ['Снятая комната', 'Общая квартира', 'Клубная студия', 'Лофт'],
} as const;

// Calibrated per housing plate so Alex's feet lock onto the floor/rug plane with natural
// human-to-furniture scale (waist ~ desk height, head ~ window sill / mid-shelf).
const ROOM_ANCHORS = [
  { athlete: { left: 48, bottom: 25, height: 31.5 }, wardrobe: { left: 36, top: 22 }, train: { left: 77, top: 52 } },
  { athlete: { left: 49, bottom: 25, height: 31.5 }, wardrobe: { left: 36, top: 22 }, train: { left: 77, top: 52 } },
  { athlete: { left: 55, bottom: 24, height: 31.5 }, wardrobe: { left: 39, top: 29 }, train: { left: 73, top: 50 } },
  { athlete: { left: 51, bottom: 25, height: 31.5 }, wardrobe: { left: 40, top: 27 }, train: { left: 76, top: 52 } },
] as const;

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
  const anchor = ROOM_ANCHORS[tier] ?? ROOM_ANCHORS[0];
  const lang = ru ? 'ru' : 'en';
  const roomName = HOUSING_TITLES[lang][tier] ?? HOUSING_TITLES[lang][0];
  const nextCost = housingCost(state);
  const canUpgrade = !state.draft && nextCost > 0 && state.athlete.economy.cashCents >= nextCost;
  const equippedCount = Object.values(state.archive?.equipped ?? {}).filter(Boolean).length;

  return (
    <section
      className="wx-room-card"
      data-testid="wx-living-room"
      data-housing={tier}
      aria-label={roomName}
    >
      <div className="wx-room-head">
        <div>
          <span className="wx-eyebrow">{t('Living World', 'Живой мир')} · {t('Tier', 'Ур.')} {tier + 1}/4</span>
          <h2>{roomName}</h2>
        </div>
        {nextCost > 0 && (
          <button
            type="button"
            className="wx-upgrade-pill"
            disabled={disabled || !canUpgrade}
            onClick={onUpgradeHome}
            title={t('Upgrade housing tier', 'Улучшить жильё')}
          >
            <Sparkles size={12} aria-hidden="true" />
            <span>{t('Upgrade', 'Улучшить')} · {formatCashCents(nextCost)}</span>
          </button>
        )}
      </div>

      {/* Independent spatial layers: room backdrop -> grounded shadow -> Alex sprite -> labeled furniture anchors */}
      <div className="wx-room-stage">
        <img
          src={`/assets/unified-career/room-${tier}.webp`}
          alt=""
          className="wx-room-plate"
          data-testid="wx-room-plate"
          width={900}
          height={900}
        />
        <div className="wx-room-vignette" aria-hidden="true" />

        {/* Grounded contact shadow + front-3/4 Alex anchored directly to the rug plane */}
        <div
          className="wx-room-athlete-wrap"
          data-testid="wx-room-athlete"
          style={{
            left: `${anchor.athlete.left}%`,
            bottom: `${anchor.athlete.bottom}%`,
            height: `${anchor.athlete.height}%`,
          }}
        >
          <span className="wx-room-shadow" aria-hidden="true" />
          <img
            src="/assets/unified-career/alex-home.webp"
            alt={t('Alex in his room', 'Алекс в своей комнате')}
            className="wx-room-athlete"
          />
        </div>

        {/* Clean, labeled furniture hit targets — zero mystery unlabeled circles */}
        <button
          type="button"
          className="wx-room-hotspot"
          data-testid="wx-wardrobe-anchor"
          style={{ left: `${anchor.wardrobe.left}%`, top: `${anchor.wardrobe.top}%` }}
          onClick={onOpenWardrobe}
        >
          <Shirt size={13} aria-hidden="true" />
          <span>{t('Wardrobe', 'Гардероб')}</span>
          {equippedCount > 0 && <em className="wx-dot-badge">{equippedCount}/6</em>}
        </button>

        <button
          type="button"
          className="wx-room-hotspot"
          data-testid="wx-train-anchor"
          style={{ left: `${anchor.train.left}%`, top: `${anchor.train.top}%` }}
          onClick={onOpenTraining}
        >
          <Dumbbell size={13} aria-hidden="true" />
          <span>{t('Train', 'Тренировка')}</span>
        </button>
      </div>
    </section>
  );
}
