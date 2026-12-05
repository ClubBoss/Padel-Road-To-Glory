import {
  AlertCircle,
  BookOpen,
  Compass,
  HeartPulse,
  ListPlus,
  ShoppingBag,
  Sparkles,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import { availableRoutines } from '../../../core/progression/routines';
import { quickRecoveryPlan } from '../../../core/progression/preparation';
import { getNextImprovementPreview } from '../../../core/progression/effects';
import { useGameStore } from '../../../application/store/gameStore';
import { ACTIVITIES_CATALOG } from '../../../content/catalogs/gameCatalog';
import {
  selectBusyManagementRecommendations,
  selectIdleAlternatives,
  selectPrimaryRecommendation,
  type RecommendationCommand,
} from '../../../core/discovery/recommendation';

interface HomeActionDockProps {
  onOpenActions: () => void;
  onOpenUpgrade: () => void;
  onOpenGoals: () => void;
  onOpenFieldNotes: () => void;
}

function busyActivityVerb(category?: string): string {
  if (category === 'training') return 'training';
  if (category === 'work') return 'working';
  if (category === 'rest' || category === 'food') return 'recharging';
  return 'on the go';
}

export function HomeActionDock({
  onOpenActions,
  onOpenUpgrade,
  onOpenGoals,
  onOpenFieldNotes,
}: HomeActionDockProps) {
  const state = useGameStore((s) => s.state);
  const nowMs = useGameStore((s) => s.nowMs);
  const setActiveTab = useGameStore((s) => s.setActiveTab);
  const cmdStartActivity = useGameStore((s) => s.cmdStartActivity);
  const cmdStartRoutine = useGameStore((s) => s.cmdStartRoutine);
  const cmdStartPreparation = useGameStore((s) => s.cmdStartPreparation);
  const cmdStartQuickRecovery = useGameStore((s) => s.cmdStartQuickRecovery);
  const cmdRemoveQueuedActivity = useGameStore((s) => s.cmdRemoveQueuedActivity);
  const cmdDismissStoppedQueueNotice = useGameStore((s) => s.cmdDismissStoppedQueueNotice);

  const isBusy = Boolean(state.activeActivity);
  const activeDef = state.activeActivity
    ? ACTIVITIES_CATALOG[state.activeActivity.activityId]
    : null;
  const primary = selectPrimaryRecommendation(state, nowMs);
  const busyOptions = selectBusyManagementRecommendations(state).filter(
    (option) => option.id !== 'plan_queue',
  );
  const alternatives = selectIdleAlternatives(state, primary);
  const routines = availableRoutines(state);
  const quickRecovery = !isBusy ? quickRecoveryPlan(state, nowMs) : undefined;
  const showQuickRecovery =
    Boolean(quickRecovery && quickRecovery.activities.length >= 2) &&
    ['recover_energy', 'flush_fatigue', 'refuel_home', 'legal_recovery_fallback'].includes(
      primary.id,
    ) &&
    !alternatives.some((a) => a.id === 'fresh_preparation');
  const nextGear = !isBusy ? getNextImprovementPreview(state) : null;

  const runCommand = (cmd: RecommendationCommand) => {
    switch (cmd.type) {
      case 'start_activity':
        cmdStartActivity(cmd.activityId);
        break;
      case 'start_preparation':
        cmdStartPreparation(cmd.mode);
        break;
      case 'open_upgrade_sheet':
        onOpenUpgrade();
        break;
      case 'open_goals_sheet':
        onOpenGoals();
        break;
      case 'open_actions_sheet':
        onOpenActions();
        break;
      case 'open_field_notes':
        onOpenFieldNotes();
        break;
      case 'navigate':
        setActiveTab(cmd.tab);
        break;
    }
  };

  return (
    <section
      data-testid="home-action-dock"
      aria-label="Home actions"
      className="px-3 pt-2.5 pb-3 flex flex-col gap-2"
    >
      {/* Truthful Stopped Queue Notice (if a queued item failed revalidation) */}
      {state.stoppedQueueNotice && (
        <div
          role="status"
          className="rounded-xl bg-[#2A1F24] border border-[#E37A74]/35 px-3 py-2 flex items-start justify-between gap-2 text-xs"
        >
          <div className="flex items-start gap-2 min-w-0">
            <AlertCircle className="w-4 h-4 text-[#E37A74] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="min-w-0">
              <div className="font-semibold text-[#F5EFE6]">
                Plan paused: {state.stoppedQueueNotice.activityName}
              </div>
              <div className="text-[11px] text-[#C6BCB0] leading-snug">
                {state.stoppedQueueNotice.reason}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={cmdDismissStoppedQueueNotice}
            aria-label="Dismiss queue notice"
            className="min-w-[44px] min-h-[44px] rounded-lg flex items-center justify-center text-[#B5ABA0] hover:text-[#F5EFE6]"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {!isBusy ? (
        /* IDLE: Clear Cozy Opportunity + Expressive Alternatives */
        <div className="rounded-xl padel-panel border p-3 flex flex-col gap-2.5">
          <div className="home-next-title">
            <h2>{primary.title}</h2>
            <span>{primary.eyebrow}</span>
          </div>
          <p className="text-xs text-[#D8C1AC] leading-snug -mt-1">{primary.detail}</p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="primary-action-cta"
              onClick={() => runCommand(primary.command)}
              className={`flex-1 min-h-[46px] px-4 rounded-xl active:scale-[0.99] text-[#14131A] text-sm font-bold transition-all ${
                primary.id === 'first_league_opportunity' || primary.id === 'league_fixture'
                  ? 'bg-[#62BF94] hover:bg-[#73CFA3]'
                  : 'bg-[#E8A449] hover:bg-[#F2B560]'
              }`}
            >
              {primary.ctaLabel}
            </button>
            <button
              type="button"
              data-testid="open-actions-sheet"
              onClick={onOpenActions}
              aria-label="All athlete actions"
              className="min-h-[46px] px-3.5 rounded-xl bg-[#262238] hover:bg-[#312C47] border border-[#FFE8C8]/12 text-xs font-semibold text-[#F5EFE6] inline-flex items-center gap-1.5 shrink-0 transition-colors"
            >
              <ListPlus className="w-4 h-4 text-[#E8A449]" aria-hidden="true" />
              <span>Actions</span>
            </button>
          </div>

          {/* 1-Tap Cozy Recovery whenever 2+ free recovery steps are needed */}
          {showQuickRecovery && quickRecovery && (
            <button
              type="button"
              data-testid="home-quick-recovery"
              onClick={cmdStartQuickRecovery}
              className="min-h-[44px] w-full rounded-xl bg-[#182B25] hover:bg-[#1F3830] border border-[#62BF94]/45 px-3 py-2 text-left flex items-center justify-between gap-2 transition-colors"
            >
              <span className="flex items-center gap-2 min-w-0">
                <HeartPulse className="w-4 h-4 text-[#62BF94] shrink-0" aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block text-xs font-bold text-[#F5EFE6]">
                    Freshen up in one tap · {quickRecovery.seconds}s
                  </span>
                  <span className="block text-[11px] text-[#B8DFCE] truncate">
                    {quickRecovery.activities
                      .map((id) => ACTIVITIES_CATALOG[id]?.shortLabel ?? id)
                      .join(' → ')}{' '}
                    · Free
                  </span>
                </span>
              </span>
              <span className="text-xs font-bold text-[#62BF94] shrink-0">Go</span>
            </button>
          )}

          {alternatives.length > 0 && (
            <div className="grid grid-cols-2 gap-1.5">
              {alternatives.map((option) => {
                const isCourtHighlight =
                  option.id === 'train_wall_drills' && state.league.totalPlayed === 0;
                return (
                  <button
                    key={option.id}
                    type="button"
                    data-testid={`home-alternative-${option.id}`}
                    onClick={() => runCommand(option.command)}
                    className={`min-h-[44px] rounded-xl px-2.5 py-1.5 border text-left transition-colors ${
                      isCourtHighlight
                        ? 'border-[#62BF94]/50 bg-[#152520] hover:border-[#62BF94]'
                        : 'border-[#FFE8C8]/15 bg-[#171521] hover:border-[#E8A449]/45'
                    }`}
                  >
                    <div
                      className={`text-xs font-semibold ${
                        isCourtHighlight ? 'text-[#8EE0B7]' : 'text-[#F5EFE6]'
                      }`}
                    >
                      {option.label}
                    </div>
                    <div className="text-[11px] text-[#B5ABA0]">{option.detail}</div>
                  </button>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-3 gap-1.5 pt-0.5">
            <button
              type="button"
              data-testid="home-quick-upgrade"
              onClick={onOpenUpgrade}
              className={`min-h-[44px] px-2 rounded-xl border text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                nextGear?.canOrderNow
                  ? 'bg-[#211E17] hover:bg-[#2C271E] border-[#E8A449]/45 text-[#F7D496]'
                  : 'bg-[#14121D] hover:bg-[#231F33] border-[#FFE8C8]/10 text-[#D4C9BC]'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#E8A449] shrink-0" aria-hidden="true" />
              <span className="truncate">{nextGear?.canOrderNow ? 'Gear!' : 'Gear'}</span>
            </button>
            <button
              type="button"
              data-testid="home-quick-goals"
              onClick={onOpenGoals}
              className="min-h-[44px] px-2 rounded-xl bg-[#14121D] hover:bg-[#231F33] border border-[#FFE8C8]/10 text-[11px] font-semibold text-[#D4C9BC] inline-flex items-center justify-center gap-1.5"
            >
              <Target className="w-3.5 h-3.5 text-[#62BF94] shrink-0" aria-hidden="true" />
              <span className="truncate">Goals</span>
            </button>
            <button
              type="button"
              data-testid="home-quick-notes"
              onClick={onOpenFieldNotes}
              className="min-h-[44px] px-2 rounded-xl bg-[#14121D] hover:bg-[#231F33] border border-[#FFE8C8]/10 text-[11px] font-semibold text-[#D4C9BC] inline-flex items-center justify-center gap-1.5"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#7AB8EC] shrink-0" aria-hidden="true" />
              <span className="truncate">Guide</span>
            </button>
          </div>
        </div>
      ) : (
        /* BUSY: Relaxed Career Exploration First; Optional Queue Tucked Quietly */
        <div className="rounded-xl padel-panel border p-3 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#E6DDD2] truncate">
              {state.activityQueue.length > 0
                ? `Up next (${state.activityQueue.length}/2)`
                : `While ${state.athleteName} is ${busyActivityVerb(activeDef?.category)}...`}
            </span>
            <button
              type="button"
              data-testid="open-actions-sheet"
              onClick={onOpenActions}
              className="min-h-[44px] px-2 text-[11px] text-[#E8A449] font-semibold hover:underline shrink-0"
            >
              {state.activityQueue.length >= 2
                ? 'Edit plan'
                : state.activityQueue.length > 0
                  ? '+ Add another'
                  : 'Plan next'}
            </button>
          </div>

          {state.activityQueue.length > 0 && (
            <div className="flex flex-col gap-1.5 -mt-1">
              {state.activityQueue.map((q, idx) => {
                const act = ACTIVITIES_CATALOG[q.activityId];
                return (
                  <div
                    key={q.queueItemId}
                    className="rounded-xl bg-[#13111B] border border-[#FFE8C8]/10 px-3 py-1 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="text-[#F5EFE6] truncate">
                      <span className="font-mono-nums text-[#E8A449] mr-1.5">{idx + 1}.</span>
                      {act?.name ?? q.activityId}
                    </span>
                    <button
                      type="button"
                      onClick={() => cmdRemoveQueuedActivity(q.queueItemId)}
                      aria-label={`Remove ${act?.name ?? q.activityId} from queue`}
                      className="min-w-[44px] min-h-[44px] rounded-lg flex items-center justify-center text-[#9A9086] hover:text-[#E37A74]"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Enjoyable career moments while your athlete works/trains */}
          <div className="grid grid-cols-2 gap-2">
            {busyOptions.map((opt) => {
              const Icon =
                opt.id === 'preview_upgrade'
                  ? ShoppingBag
                  : opt.id === 'goals_check'
                    ? Target
                    : opt.id === 'athlete_axes'
                      ? Sparkles
                      : Compass;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`busy-opt-${opt.id}`}
                  onClick={() => runCommand(opt.command)}
                  className="min-h-[52px] px-2.5 py-2 rounded-xl padel-control text-left flex items-center gap-2 transition-colors hover:border-[#E8A449]/60"
                >
                  <Icon className="w-4 h-4 text-[#E8A449] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#F5EFE6] truncate">{opt.label}</div>
                    <div className="text-[10px] text-[#C6BCB0] truncate mt-0.5">{opt.detail}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {routines.length > 0 && !isBusy && state.activityQueue.length === 0 && (
        <details className="rounded-xl padel-panel border px-3 py-2" data-testid="earned-routines">
          <summary className="cursor-pointer min-h-[44px] flex items-center justify-between text-sm font-semibold text-[#F5EFE6]">
            <span>Saved routines</span>
            <span className="text-xs text-[#62BF94]">1-tap combos</span>
          </summary>
          <p className="text-xs text-[#B5ABA0] mb-2">
            Rest, eat, and train or work in one tap. Always free and stops cleanly after 3 steps.
          </p>
          <div className="grid grid-cols-3 gap-1.5">
            {routines.map((r) => (
              <button
                type="button"
                key={r.id}
                data-testid={'routine-' + r.id}
                onClick={() => cmdStartRoutine(r.id)}
                className="min-h-[44px] rounded-lg padel-control text-xs font-bold text-[#F5EFE6]"
              >
                {r.id === 'technical'
                  ? 'Technique'
                  : r.id === 'power'
                    ? 'Power'
                    : r.id === 'workday'
                      ? 'Workday'
                      : 'Agility'}
              </button>
            ))}
          </div>
        </details>
      )}
    </section>
  );
}
