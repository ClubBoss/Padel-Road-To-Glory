import { Briefcase, Dumbbell, Footprints, Moon, Target, Utensils } from 'lucide-react';
import { useState } from 'react';
import { useGameStore } from '../../../application/store/gameStore';
import { ACTIVITIES_CATALOG } from '../../../content/catalogs/gameCatalog';
import { formatCashCents } from '../../../core/economy/ledger';
import { activityDurationSec, canStartActivity, computeExpectedWorkPayCents } from '../../../core/engine';
import { MAX_ACTIVITY_QUEUE_LENGTH, type ActivityDef } from '../../../core/types';
import { worldActivityBlocker } from '../../../core/world/worldJourney';
import { partnerActivityBlocker } from '../../../core/world/pairHistory';
import { BottomSheet } from '../BottomSheet';

type FilterTab = 'all' | 'work' | 'training' | 'recovery';

export function AllActionsSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const state = useGameStore((s) => s.state);
  const cmdStartActivity = useGameStore((s) => s.cmdStartActivity);
  const cmdQueueActivity = useGameStore((s) => s.cmdQueueActivity);
  const cmdReplaceQueuedActivity = useGameStore((s) => s.cmdReplaceQueuedActivity);

  const [filter, setFilter] = useState<FilterTab>('all');
  const [replacePendingId, setReplacePendingId] = useState<string | null>(null);
  const [showNumbers, setShowNumbers] = useState(false);

  const isBusy = Boolean(state.activeActivity);
  const queueFull = state.activityQueue.length >= MAX_ACTIVITY_QUEUE_LENGTH;

  const allActivities = Object.values(ACTIVITIES_CATALOG).filter(
    (a) => !partnerActivityBlocker(state, a.id) && !worldActivityBlocker(state, a.id),
  );
  const filtered = allActivities.filter((a) => {
    if (filter === 'work') return a.category === 'work';
    if (filter === 'training') return a.category === 'training';
    if (filter === 'recovery') return a.category === 'rest' || a.category === 'food';
    return true;
  });

  const handleActionClick = (act: ActivityDef) => {
    if (!isBusy) {
      cmdStartActivity(act.id);
      onClose();
      return;
    }
    if (queueFull) {
      setReplacePendingId(act.id);
      return;
    }
    cmdQueueActivity(act.id);
    onClose();
  };

  return (
    <BottomSheet
      open={open}
      onClose={() => {
        setReplacePendingId(null);
        onClose();
      }}
      title={isBusy ? 'Plan Next Activity' : 'Choose Activity'}
      subtitle={
        isBusy
          ? `Optional follow-up (${state.activityQueue.length}/${MAX_ACTIVITY_QUEUE_LENGTH}) · Free drills & rest always open`
          : 'Train your game, earn gear cash, or take a relaxing break'
      }
    >
      {/* Category Filter Row */}
      <div className="grid grid-cols-4 gap-1.5">
        {(
          [
            ['all', 'All'],
            ['training', 'Train'],
            ['work', 'Work'],
            ['recovery', 'Recover'],
          ] as [FilterTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setFilter(id)}
            className={`min-h-[44px] rounded-xl text-xs font-semibold transition-colors ${
              filter === id
                ? 'bg-[#E8A449] text-[#14131A]'
                : 'bg-[#232032] text-[#C6BCB0] hover:text-[#F5EFE6]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Explicit Slot Replacement Prompt when Queue is 2/2 */}
      {replacePendingId && (
        <div className="rounded-xl bg-[#272136] border border-[#E8A449]/40 p-3 flex flex-col gap-2">
          <div className="text-xs font-bold text-[#F5EFE6]">
            Plan Full — Replace a step with {ACTIVITIES_CATALOG[replacePendingId]?.shortLabel}?
          </div>
          <div className="grid grid-cols-2 gap-2">
            {state.activityQueue.map((q, idx) => (
              <button
                key={q.queueItemId}
                type="button"
                onClick={() => {
                  cmdReplaceQueuedActivity(idx, replacePendingId);
                  setReplacePendingId(null);
                  onClose();
                }}
                className="min-h-[44px] px-2.5 rounded-lg bg-[#E8A449] text-[#14131A] text-xs font-bold truncate"
              >
                Replace #{idx + 1}: {ACTIVITIES_CATALOG[q.activityId]?.shortLabel}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Activity List */}
      <div className="flex flex-col gap-2">
        {filtered.map((act) => {
          const check = canStartActivity(state, act.id, isBusy);
          const expectedPay =
            act.category === 'work' ? computeExpectedWorkPayCents(state, act.id) : 0;
          const durSec = activityDurationSec(state, act);

          const Icon =
            act.category === 'work'
              ? Briefcase
              : act.category === 'rest'
                ? Moon
                : act.category === 'food'
                  ? Utensils
                  : act.trainingFocus === 'footwork'
                    ? Footprints
                    : act.trainingFocus === 'technical'
                      ? Target
                      : Dumbbell;

          const humanOutcome =
            act.trainingFocus === 'technical'
              ? 'Builds Control & touch'
              : act.trainingFocus === 'strength'
                ? 'Builds Power & smashes'
                : act.trainingFocus === 'footwork'
                  ? 'Builds Agility & speed'
                  : act.category === 'work'
                    ? `Earn ${formatCashCents(expectedPay)}`
                    : act.category === 'food'
                      ? 'Refuels stamina'
                      : 'Restores form';

          return (
            <div
              key={act.id}
              data-testid={'action-' + act.id}
              className="rounded-xl bg-[#13111B] border border-[#FFE8C8]/10 p-3 flex items-center justify-between gap-3"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <Icon className="w-3.5 h-3.5 text-[#E8A449] shrink-0" aria-hidden="true" />
                  <span className="text-xs font-bold text-[#F5EFE6] truncate">{act.name}</span>
                </div>
                <p className="text-[11px] text-[#A89E94] leading-snug mt-0.5">{act.description}</p>
                <div className="text-[11px] text-[#C6BCB0] mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className={expectedPay > 0 || act.costCents === 0 ? 'text-[#62BF94] font-semibold' : 'text-[#E8A449] font-semibold'}>
                    {humanOutcome}
                  </span>
                  <span>·</span>
                  <span className="font-mono-nums">{durSec}s</span>
                  {act.costCents > 0 ? (
                    <>
                      <span>·</span>
                      <span className="text-[#E8A449] font-mono-nums">
                        {formatCashCents(act.costCents)}
                      </span>
                    </>
                  ) : expectedPay === 0 ? (
                    <>
                      <span>·</span>
                      <span className="text-[#62BF94]">Free</span>
                    </>
                  ) : null}
                </div>

                {showNumbers && (
                  <div className="text-[10px] font-mono-nums text-[#9A9086] mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    {act.careerXp > 0 && <span>+{act.careerXp} base XP</span>}
                    {expectedPay > 0 && (
                      <span>
                        {formatCashCents(Math.round((expectedPay / durSec) * 60))}/min
                      </span>
                    )}
                    {act.readinessDelta.energy !== undefined && act.readinessDelta.energy !== 0 && (
                      <span>
                        Energy {act.readinessDelta.energy > 0 ? '+' : ''}
                        {act.readinessDelta.energy}
                      </span>
                    )}
                    {act.readinessDelta.fatigue !== undefined && act.readinessDelta.fatigue !== 0 && (
                      <span>
                        Fatigue {act.readinessDelta.fatigue > 0 ? '+' : ''}
                        {act.readinessDelta.fatigue}
                      </span>
                    )}
                  </div>
                )}

                {!check.allowed && check.reason && (
                  <div className="text-[11px] text-[#E37A74] mt-1">{check.reason}</div>
                )}
              </div>

              <button
                type="button"
                disabled={!isBusy && !check.allowed}
                onClick={() => handleActionClick(act)}
                className="min-h-[44px] px-3.5 rounded-xl bg-[#262238] hover:bg-[#E8A449] hover:text-[#14131A] disabled:opacity-45 text-xs font-bold text-[#F5EFE6] shrink-0 transition-colors"
              >
                {!isBusy ? 'Start' : queueFull ? 'Swap' : 'Queue'}
              </button>
            </div>
          );
        })}
      </div>

      {/* Progressive Disclosure for Exact Numbers */}
      <button
        type="button"
        data-testid="toggle-action-numbers"
        onClick={() => setShowNumbers((v) => !v)}
        className="min-h-[40px] w-full rounded-xl border border-[#FFE8C8]/10 bg-[#171522] text-[11px] font-semibold text-[#B5ABA0] hover:text-[#F5EFE6]"
      >
        {showNumbers ? 'Hide exact stat numbers' : 'Show exact stat numbers'}
      </button>
    </BottomSheet>
  );
}
