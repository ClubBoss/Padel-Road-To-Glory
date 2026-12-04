import { BatteryCharging, Coins, Flame } from 'lucide-react';
import { useGameStore } from '../../application/store/gameStore';
import { formatCashCents } from '../../core/economy/ledger';
import { getReadinessStatus } from '../../core/needs/needs';
import { athleteVisualProgress } from '../../core/progression/visualProgress';
import { NpcPortrait } from './NpcPortrait';

interface TopStatusBarProps {
  onOpenProfile: () => void;
  onOpenCondition: () => void;
}

export function TopStatusBar({ onOpenProfile, onOpenCondition }: TopStatusBarProps) {
  const state = useGameStore((s) => s.state);
  const readinessStatus = getReadinessStatus(state.readiness);

  const statusColor =
    readinessStatus === 'strained'
      ? 'text-[#E37A74]'
      : readinessStatus === 'ready'
        ? 'text-[#62BF94]'
        : 'text-[#E8A449]';

  return (
    <header className="sticky top-0 z-30 padel-chrome border-b px-2.5 sm:px-3 py-2 flex items-center justify-between gap-1.5 sm:gap-2 shrink-0">
      {/* Athlete Profile Trigger */}
      <button
        type="button"
        onClick={onOpenProfile}
        aria-label="Open athlete profile and settings"
        className="min-h-[44px] pr-1.5 rounded-xl flex items-center gap-2 text-left hover:bg-[#1F1C2B] transition-colors min-w-0"
      >
        <NpcPortrait portraitKey="portrait_hero" alt="" size={34} kitStage={athleteVisualProgress(state).kitStage} />
        <div className="min-w-0">
          <div className="text-xs font-bold text-[#F5EFE6] truncate">{state.athleteName}</div>
          <div className="text-[10px] sm:text-[11px] font-mono-nums text-[#B5ABA0] leading-tight whitespace-nowrap">
            Lv {state.careerLevel} · Rep {state.reputation}
          </div>
        </div>
      </button>

      {/* Cash & Readiness Trigger */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <div
          data-testid="hud-cash"
          className="px-2 sm:px-2.5 py-1.5 rounded-lg padel-control flex items-center gap-1.5"
        >
          <Coins className="w-3.5 h-3.5 text-[#E8A449] shrink-0" aria-hidden="true" />
          <span className="text-xs font-mono-nums font-bold text-[#F5EFE6] whitespace-nowrap">
            {formatCashCents(state.economy.cashCents)}
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenCondition}
          data-testid="hud-condition-btn"
          aria-label={`Condition: Energy ${state.readiness.energy}, Fatigue ${state.readiness.fatigue}`}
          className="min-h-[44px] px-2 sm:px-2.5 rounded-lg padel-control hover:brightness-125 flex items-center gap-1.5 sm:gap-2 transition-colors"
        >
          <span className="inline-flex items-center gap-1 text-xs font-mono-nums font-bold text-[#F5EFE6]">
            <BatteryCharging className={`w-3.5 h-3.5 ${statusColor}`} aria-hidden="true" />
            <span>{state.readiness.energy}</span>
          </span>
          <span className="inline-flex items-center gap-0.5 text-[11px] font-mono-nums text-[#B5ABA0]">
            <Flame
              className={`w-3 h-3 ${
                state.readiness.fatigue >= 65 ? 'text-[#E37A74]' : 'text-[#9A9086]'
              }`}
              aria-hidden="true"
            />
            <span>{state.readiness.fatigue}</span>
          </span>
        </button>
      </div>
    </header>
  );
}
