import { Coins, HeartPulse } from 'lucide-react';
import { useGameStore } from '../../application/store/gameStore';
import { formatCashCents } from '../../core/economy/ledger';
import { getHumanReadinessSummary } from '../../core/progression/careerPresentation';
import { athleteVisualProgress } from '../../core/progression/visualProgress';
import { NpcPortrait } from './NpcPortrait';

interface TopStatusBarProps {
  onOpenProfile: () => void;
  onOpenCondition: () => void;
}

export function TopStatusBar({ onOpenProfile, onOpenCondition }: TopStatusBarProps) {
  const state = useGameStore((s) => s.state);
  const readiness = getHumanReadinessSummary(state.readiness);

  const statusColor =
    readiness.tone === 'coral'
      ? 'text-[#E37A74]'
      : readiness.tone === 'emerald'
        ? 'text-[#62BF94]'
        : 'text-[#E8A449]';

  return (
    <header className="sticky top-0 z-30 padel-chrome border-b px-2.5 sm:px-3 py-1.5 flex items-center justify-between gap-1.5 sm:gap-2 shrink-0">
      {/* Athlete Profile Trigger */}
      <button
        type="button"
        onClick={onOpenProfile}
        aria-label="Open athlete profile and settings"
        className="min-h-[44px] pr-1.5 rounded-xl flex items-center gap-2 text-left hover:bg-[var(--padel-panel)] transition-colors min-w-0"
      >
        <NpcPortrait
          portraitKey="portrait_hero"
          alt=""
          size={34}
          kitStage={athleteVisualProgress(state).kitStage}
        />
        <div className="min-w-0">
          <div className="text-xs font-bold text-[var(--padel-paper)] truncate">
            {state.athleteName}
          </div>
          <div className="text-[10px] sm:text-[11px] font-mono-nums text-[var(--padel-muted)] leading-tight whitespace-nowrap">
            Lv {state.careerLevel} · Rep {state.reputation}
          </div>
        </div>
      </button>

      {/* Cash & Calm Form Trigger */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <div
          data-testid="hud-cash"
          className="px-2 sm:px-2.5 py-1.5 rounded-lg padel-inset border flex items-center gap-1.5"
        >
          <Coins className="w-3.5 h-3.5 text-[#E8A449] shrink-0" aria-hidden="true" />
          <span className="text-xs font-mono-nums font-bold text-[var(--padel-paper)] whitespace-nowrap">
            {formatCashCents(state.economy.cashCents)}
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenCondition}
          data-testid="hud-condition-btn"
          aria-label={`Condition: ${readiness.level}`}
          className={`min-h-[44px] px-2.5 rounded-lg padel-control flex items-center gap-1.5 ${
            readiness.needsMatchRecovery ? 'border-[#E37A74]/70' : ''
          }`}
        >
          <HeartPulse className={`w-3.5 h-3.5 ${statusColor} shrink-0`} aria-hidden="true" />
          <span className={`text-xs font-bold whitespace-nowrap ${statusColor}`}>
            {readiness.shortLabel}
          </span>
        </button>
      </div>
    </header>
  );
}
