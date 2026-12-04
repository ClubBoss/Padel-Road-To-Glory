import {
  AlertCircle,
  BookOpen,
  Compass,
  ListPlus,
  ShoppingBag,
  Sparkles,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import { ROUTINES, routinesUnlocked } from '../../../core/progression/routines';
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
  const cmdStartRoutine = useGameStore(s => s.cmdStartRoutine);
  const cmdRemoveQueuedActivity = useGameStore((s) => s.cmdRemoveQueuedActivity);
  const cmdDismissStoppedQueueNotice = useGameStore((s) => s.cmdDismissStoppedQueueNotice);

  const isBusy = Boolean(state.activeActivity);
  const primary = selectPrimaryRecommendation(state, nowMs);
  const busyOptions = selectBusyManagementRecommendations(state);
  const alternatives = selectIdleAlternatives(state, primary);

  const runCommand = (cmd: RecommendationCommand) => {
    switch (cmd.type) {
      case 'start_activity':
        cmdStartActivity(cmd.activityId);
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
                Queue paused: {state.stoppedQueueNotice.activityName}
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

      {routinesUnlocked(state) && !isBusy && state.activityQueue.length === 0 && (
        <details className="rounded-xl bg-[#1C1929] border border-[#FFE8C8]/12 px-3 py-2" data-testid="earned-routines">
          <summary className="cursor-pointer min-h-[44px] text-sm font-semibold text-[#F5EFE6]">Training routines <span className="text-xs text-[#62BF94]">Unlocked</span></summary>
          <p className="text-xs text-[#B5ABA0] mb-2">One recovery, one free meal and one drill. Stops after three activities or if requirements fail. No automatic spending.</p>
          <div className="grid grid-cols-3 gap-1.5">
            {ROUTINES.map(r => <button type="button" key={r.id} data-testid={'routine-' + r.id} onClick={() => cmdStartRoutine(r.id)}
              className="min-h-[44px] rounded-lg bg-[#29243C] text-xs font-bold text-[#F5EFE6]">{r.id === 'technical' ? 'Technique' : r.id === 'power' ? 'Power' : 'Agility'}</button>)}
          </div>
        </details>
      )}
      {!isBusy ? (
        /* IDLE: Single Clear Primary Recommended Action + Quick Secondary Row */
        <div className="rounded-2xl bg-[#1C1929] border border-[#FFE8C8]/14 p-3 flex flex-col gap-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-[#E8A449] truncate">
                Suggested · {primary.eyebrow}
              </div>
              <h2 className="text-sm font-bold text-[#F5EFE6] leading-snug mt-0.5 truncate">
                {primary.title}
              </h2>
              <p className="text-xs text-[#C6BCB0] leading-snug mt-0.5 line-clamp-2">
                {primary.detail}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="primary-action-cta"
              onClick={() => runCommand(primary.command)}
              className="flex-1 min-h-[46px] px-4 rounded-xl bg-[#E8A449] hover:bg-[#F2B560] active:scale-[0.99] text-[#14131A] text-sm font-bold transition-all"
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

          {alternatives.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <div className="text-[11px] text-[#B5ABA0]">Or choose your own plan</div>
              <div className="grid grid-cols-2 gap-1.5">
                {alternatives.map(option => (
                  <button key={option.id} type="button" data-testid={`home-alternative-${option.id}`}
                    onClick={() => runCommand(option.command)}
                    className="min-h-[44px] rounded-xl px-2.5 py-1.5 border border-[#FFE8C8]/15 bg-[#171521] text-left">
                    <div className="text-xs font-semibold text-[#F5EFE6]">{option.label}</div>
                    <div className="text-[11px] text-[#B5ABA0]">{option.detail}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="grid grid-cols-3 gap-1.5 pt-0.5">
            <button
              type="button"
              data-testid="home-quick-upgrade"
              onClick={onOpenUpgrade}
              className="min-h-[44px] px-2 rounded-xl bg-[#14121D] hover:bg-[#231F33] border border-[#FFE8C8]/10 text-[11px] font-semibold text-[#D4C9BC] inline-flex items-center justify-center gap-1.5"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#E8A449] shrink-0" aria-hidden="true" />
              <span className="truncate">Gear</span>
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
        /* BUSY: Up Next Queue Strip + >= 3 Useful Management Actions While Busy */
        <div className="rounded-2xl bg-[#1C1929] border border-[#FFE8C8]/14 p-3 flex flex-col gap-2.5">
          {/* Up Next Queue Strip */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold uppercase tracking-wider text-[#9A9086]">
                Up Next Queue ({state.activityQueue.length}/2)
              </span>
              <button
                type="button"
                data-testid="open-actions-sheet"
                onClick={onOpenActions}
                className="min-h-[44px] px-2 text-[#E8A449] font-semibold hover:underline"
              >
                {state.activityQueue.length >= 2 ? 'Edit Queue' : '+ Add Next'}
              </button>
            </div>

            {state.activityQueue.length === 0 ? (
              <div className="rounded-xl bg-[#13111B] px-3 py-2 text-xs text-[#A89E94]">
                No follow-up queued — plan your next drill, shift, or recovery while busy.
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                {state.activityQueue.map((q, idx) => {
                  const act = ACTIVITIES_CATALOG[q.activityId];
                  return (
                    <div
                      key={q.queueItemId}
                      className="rounded-xl bg-[#13111B] border border-[#FFE8C8]/10 px-3 py-1.5 flex items-center justify-between gap-2 text-xs"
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
          </div>

          {/* Useful Management Shortcuts While Busy (Guaranteed >= 3 distinct actions) */}
          <div className="grid grid-cols-2 gap-2">
            {busyOptions.map((opt) => {
              const Icon =
                opt.id === 'plan_queue'
                  ? ListPlus
                  : opt.id === 'preview_upgrade'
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
                  className="min-h-[48px] px-3 py-2 rounded-xl bg-[#242034] hover:bg-[#2F2A45] border border-[#FFE8C8]/10 text-left flex items-center gap-2 transition-colors"
                >
                  <Icon className="w-4 h-4 text-[#E8A449] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#F5EFE6] truncate">{opt.label}</div>
                    <div className="text-[11px] text-[#A89E94] truncate">{opt.detail}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
