import {
  AlertTriangle,
  BatteryCharging,
  Flame,
  HeartPulse,
  Moon,
  Smile,
  Utensils,
} from 'lucide-react';
import { useGameStore } from '../../../application/store/gameStore';
import { ACTIVITIES_CATALOG } from '../../../content/catalogs/gameCatalog';
import { t } from '../../../content/locales/en';
import { formatCashCents, getDiscretionaryCashCents } from '../../../core/economy/ledger';
import { activityDurationSec, canStartActivity } from '../../../core/engine';
import { quickRecoveryPlan } from '../../../core/progression/preparation';
import type { ReadinessId } from '../../../core/types';
import { BottomSheet } from '../BottomSheet';

const READINESS_DETAILS: {
  id: ReadinessId;
  labelKey: string;
  color: string;
  Icon: typeof BatteryCharging;
  help: string;
  inverted?: boolean;
}[] = [
  {
    id: 'energy',
    labelKey: 'readiness.energy',
    color: '#E8A449',
    Icon: BatteryCharging,
    help: 'Spent on matches, shifts, and drills. Rest anytime for $0.',
  },
  {
    id: 'nutrition',
    labelKey: 'readiness.nutrition',
    color: '#4EA87E',
    Icon: Utensils,
    help: 'Keeps stamina steady. Home Pasta Bowl is always free.',
  },
  {
    id: 'morale',
    labelKey: 'readiness.morale',
    color: '#7AB8EC',
    Icon: Smile,
    help: 'High morale boosts training efficiency and court composure.',
  },
  {
    id: 'fatigue',
    labelKey: 'readiness.fatigue',
    color: '#D95F59',
    Icon: Flame,
    help: 'Lower is better. Clear soreness with a free Stretch & Walk or Rest.',
    inverted: true,
  },
];

function stateWord(val: number, inverted?: boolean): string {
  if (inverted) {
    if (val >= 65) return 'Sore';
    if (val >= 35) return 'Warm';
    return 'Loose';
  }
  if (val < 25) return 'Low';
  if (val >= 70) return 'Strong';
  return 'Steady';
}

export function ConditionSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const state = useGameStore((s) => s.state);
  const nowMs = useGameStore((s) => s.nowMs);
  const cmdStartActivity = useGameStore((s) => s.cmdStartActivity);
  const cmdQueueActivity = useGameStore((s) => s.cmdQueueActivity);
  const cmdStartQuickRecovery = useGameStore((s) => s.cmdStartQuickRecovery);

  const isBusy = Boolean(state.activeActivity);
  const recoveryBundle = !isBusy ? quickRecoveryPlan(state, nowMs) : undefined;
  const quickIds = ['rest_bed_recovery', 'eat_pantry_bowl', 'rest_stretch_walk'];
  if (getDiscretionaryCashCents(state.economy) >= 1100) {
    quickIds.push('eat_recovery_meal');
  }

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Athlete Form & Recovery"
      subtitle="Your Power, Agility & Control never decay · Recovery is always free"
    >
      {/* 1-Tap Cozy Freshen Up Bundle */}
      {recoveryBundle && (
        <button
          type="button"
          data-testid="condition-quick-recovery"
          onClick={() => {
            cmdStartQuickRecovery();
            onClose();
          }}
          className="w-full min-h-[54px] rounded-xl bg-[#183028] hover:bg-[#1F3D33] border border-[#62BF94]/60 px-3.5 py-2.5 text-left flex items-center justify-between gap-2.5 transition-colors"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#62BF94]/20 border border-[#62BF94]/45 flex items-center justify-center text-[#62BF94] shrink-0">
              <HeartPulse className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#FFF1DD]">
                Freshen up in one tap · {recoveryBundle.seconds}s
              </div>
              <div className="text-[11px] text-[#B8DFCE] truncate">
                {recoveryBundle.activities
                  .map((id) => ACTIVITIES_CATALOG[id]?.shortLabel ?? id)
                  .join(' → ')}{' '}
                · $0 Free
              </div>
            </div>
          </div>
          <span className="text-xs font-bold text-[#62BF94] shrink-0">Start</span>
        </button>
      )}

      <div className="flex flex-col divide-y divide-[#FFE8C8]/8">
        {READINESS_DETAILS.map(({ id, labelKey, color, Icon, help, inverted }) => {
          const val = state.readiness[id];
          const strained = inverted ? val >= 65 : val < 25;
          return (
            <div key={id} className="py-2.5 first:pt-0 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-[#F5EFE6]">
                  <Icon className="w-3.5 h-3.5 shrink-0" style={{ color }} aria-hidden="true" />
                  <span>{t(labelKey)}</span>
                  {strained && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#E37A74] font-medium">
                      <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                      <span>Needs care</span>
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-semibold text-[#D4C9BC]">
                  {stateWord(val, inverted)}{' '}
                  <span className="font-mono-nums text-[#9A9086]">({val})</span>
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#262333] overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${val}%`, backgroundColor: color }}
                />
              </div>
              <p className="text-[11px] text-[#A89E94] leading-snug">{help}</p>
            </div>
          );
        })}
      </div>

      <div className="pt-2 border-t border-[#FFE8C8]/10 flex flex-col gap-2">
        <div className="text-xs font-semibold text-[#F5EFE6]">
          {recoveryBundle ? 'Or pick a single break' : 'Quick breaks'}
        </div>
        <div className="grid grid-cols-1 gap-2">
          {quickIds.map((id) => {
            const act = ACTIVITIES_CATALOG[id];
            if (!act) return null;
            const check = canStartActivity(state, id, isBusy);
            const Icon = act.category === 'rest' ? Moon : Utensils;
            return (
              <button
                key={id}
                type="button"
                disabled={!isBusy && !check.allowed}
                onClick={() => {
                  if (isBusy) cmdQueueActivity(id);
                  else cmdStartActivity(id);
                  onClose();
                }}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#232032] hover:bg-[#2C283E] disabled:opacity-45 text-left flex items-center justify-between gap-2 transition-colors"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Icon className="w-4 h-4 text-[#62BF94] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#F5EFE6] truncate">
                      {isBusy ? `Queue ${act.name}` : act.name}
                    </div>
                    <div className="text-[11px] text-[#A89E94] font-mono-nums">
                      {activityDurationSec(state, act)}s ·{' '}
                      {act.costCents > 0 ? formatCashCents(act.costCents) : '$0 Free'}
                    </div>
                  </div>
                </div>
                <span className="text-xs font-semibold text-[#E8A449] shrink-0">
                  {isBusy ? 'Queue' : 'Start'}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </BottomSheet>
  );
}
