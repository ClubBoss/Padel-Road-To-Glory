import {
  AlertTriangle,
  BatteryCharging,
  ChevronDown,
  Flame,
  HeartPulse,
  Moon,
  Smile,
  Utensils,
} from 'lucide-react';
import { useState } from 'react';
import { useGameStore } from '../../../application/store/gameStore';
import { ACTIVITIES_CATALOG } from '../../../content/catalogs/gameCatalog';
import { t } from '../../../content/locales/en';
import { formatCashCents, getDiscretionaryCashCents } from '../../../core/economy/ledger';
import { activityDurationSec, canStartActivity } from '../../../core/engine';
import { getHumanReadinessSummary } from '../../../core/progression/careerPresentation';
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
    color: '#57C492',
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
    color: '#E37A74',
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

  const [showNumbers, setShowNumbers] = useState(false);

  const isBusy = Boolean(state.activeActivity);
  const summary = getHumanReadinessSummary(state.readiness);
  const recoveryBundle = !isBusy ? quickRecoveryPlan(state, nowMs) : undefined;
  const quickIds = ['rest_bed_recovery', 'eat_pantry_bowl', 'rest_stretch_walk'];
  if (getDiscretionaryCashCents(state.economy) >= 1100) {
    quickIds.push('eat_recovery_meal');
  }

  const toneBorder =
    summary.tone === 'coral'
      ? 'border-[#E37A74]/50 bg-[#251A1D]'
      : summary.tone === 'emerald'
        ? 'border-[#57C492]/50 bg-[#142723]'
        : 'border-[#E8A449]/45 bg-[#221F18]';

  const toneText =
    summary.tone === 'coral'
      ? 'text-[#E37A74]'
      : summary.tone === 'emerald'
        ? 'text-[#62BF94]'
        : 'text-[#F4C87A]';

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Athlete Form & Recovery"
      subtitle="Permanent stats never decay · Free recovery is always open"
    >
      {/* Calm Human-Readable Headline State */}
      <div className={`rounded-xl border p-3.5 flex flex-col gap-1.5 ${toneBorder}`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HeartPulse className={`w-4 h-4 shrink-0 ${toneText}`} aria-hidden="true" />
            <span className={`text-sm font-extrabold ${toneText}`} data-testid="condition-state-label">
              {summary.level}
            </span>
          </div>
          <span className="text-[11px] text-[var(--padel-muted)]">
            {summary.needsMatchRecovery ? 'Break needed for league' : 'Match-eligible'}
          </span>
        </div>
        <p className="text-xs font-semibold text-[var(--padel-paper)]">{summary.headline}</p>
        <p className="text-[11px] text-[var(--padel-muted)] leading-snug">{summary.detail}</p>
      </div>

      {/* 1-Tap Cozy Freshen Up Bundle */}
      {recoveryBundle && (
        <button
          type="button"
          data-testid="condition-quick-recovery"
          onClick={() => {
            cmdStartQuickRecovery();
            onClose();
          }}
          className="w-full min-h-[54px] rounded-xl padel-cta-emerald px-3.5 py-2.5 text-left flex items-center justify-between gap-2.5 transition-all active:translate-y-[1px]"
        >
          <div className="min-w-0">
            <div className="text-xs font-extrabold">
              Freshen up in one tap · {recoveryBundle.seconds}s
            </div>
            <div className="text-[11px] opacity-85 truncate">
              {recoveryBundle.activities
                .map((id) => ACTIVITIES_CATALOG[id]?.shortLabel ?? id)
                .join(' → ')}{' '}
              · $0 Free
            </div>
          </div>
          <span className="text-xs font-extrabold shrink-0">Go</span>
        </button>
      )}

      {/* Calm Quick Breaks */}
      <div className="flex flex-col gap-2">
        <div className="text-xs font-bold text-[var(--padel-paper)]">
          {recoveryBundle ? 'Or pick a single break' : 'Quick breaks'}
        </div>
        <div className="grid grid-cols-1 gap-1.5">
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
                className="min-h-[44px] px-3 py-2 rounded-xl padel-control disabled:opacity-45 text-left flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Icon className="w-4 h-4 text-[#62BF94] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--padel-paper)] truncate">
                      {isBusy ? `Queue ${act.name}` : act.name}
                    </div>
                    <div className="text-[11px] text-[var(--padel-muted)] font-mono-nums">
                      {activityDurationSec(state, act)}s ·{' '}
                      {act.costCents > 0 ? formatCashCents(act.costCents) : '$0 Free'}
                    </div>
                  </div>
                </div>
                <span className="text-xs font-bold text-[var(--padel-sand)] shrink-0">
                  {isBusy ? 'Queue' : 'Start'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Expandable Detailed Meters for Players Who Want Exact Numbers */}
      <div className="pt-1 border-t border-[var(--padel-line-soft)]">
        <button
          type="button"
          data-testid="toggle-condition-details"
          aria-expanded={showNumbers}
          onClick={() => setShowNumbers((v) => !v)}
          className="w-full min-h-[44px] px-2.5 rounded-lg padel-inset border text-xs font-semibold text-[var(--padel-muted)] hover:text-[var(--padel-paper)] flex items-center justify-between gap-2"
        >
          <span>{showNumbers ? 'Hide detailed breakdown' : 'View detailed breakdown'}</span>
          <ChevronDown
            className={`w-4 h-4 transition-transform ${showNumbers ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>

        {showNumbers && (
          <div className="mt-2.5 flex flex-col divide-y divide-[var(--padel-line-soft)] rounded-xl padel-inset border px-3 py-1">
            {READINESS_DETAILS.map(({ id, labelKey, color, Icon, help, inverted }) => {
              const val = state.readiness[id];
              const strained = inverted ? val >= 65 : val < 25;
              return (
                <div key={id} className="py-2.5 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1.5 font-semibold text-[var(--padel-paper)]">
                      <Icon className="w-3.5 h-3.5 shrink-0" style={{ color }} aria-hidden="true" />
                      <span>{t(labelKey)}</span>
                      {strained && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#E37A74] font-medium">
                          <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                          <span>Low</span>
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-semibold text-[var(--padel-paper)]">
                      {stateWord(val, inverted)}{' '}
                      <span className="font-mono-nums text-[var(--padel-muted)]">({val})</span>
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#1C2A32] overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${val}%`, backgroundColor: color }}
                    />
                  </div>
                  <p className="text-[11px] text-[var(--padel-muted)] leading-snug">{help}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
