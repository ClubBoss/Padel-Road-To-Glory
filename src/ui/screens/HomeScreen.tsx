import { CheckCircle2, Clock, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useGameStore } from '../../application/store/gameStore';
import { ACTIVITIES_CATALOG, COACH_PROFILE } from '../../content/catalogs/gameCatalog';
import { competitionProgress } from '../../core/match/competitionLadder';
import { formatCashCents } from '../../core/economy/ledger';
import { gameBridge } from '../../game/bridge/gameBridge';
import { NpcPortrait } from '../components/NpcPortrait';
import { PhaserCanvasHost } from '../components/PhaserCanvasHost';
import { AllActionsSheet } from '../components/home/AllActionsSheet';
import { FieldNotesSheet } from '../components/home/FieldNotesSheet';
import { GoalsSheet } from '../components/home/GoalsSheet';
import { HomeActionDock } from '../components/home/HomeActionDock';
import { RoomObjectSheet } from '../components/home/RoomObjectSheet';
import { UpgradePreviewSheet } from '../components/home/UpgradePreviewSheet';

export function HomeScreen() {
  const state = useGameStore((s) => s.state);
  const roomCameraMode = useGameStore((s) => s.roomCameraMode);
  const selectedRoomHotspot = useGameStore((s) => s.selectedRoomHotspot);
  const setSelectedRoomHotspot = useGameStore((s) => s.setSelectedRoomHotspot);
  const cmdMarkCoachIntroSeen = useGameStore((s) => s.cmdMarkCoachIntroSeen);
  const cmdDismissOfflineSummary = useGameStore((s) => s.cmdDismissOfflineSummary);

  const [actionsOpen, setActionsOpen] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [goalsOpen, setGoalsOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);

  useEffect(() => {
    return gameBridge.subscribeRoomHotspotTap((hotspot) => {
      setSelectedRoomHotspot(hotspot);
    });
  }, [setSelectedRoomHotspot]);

  const showCoachIntro =
    !state.story.coachIntroSeen &&
    !state.discovery.guidanceSkipped &&
    state.story.completedWorkShifts === 0 &&
    !state.activeActivity;

  const activeDef = state.activeActivity ? ACTIVITIES_CATALOG[state.activeActivity.activityId] : null;
  const isFollowingAway = Boolean(
    activeDef && activeDef.location !== 'home' && roomCameraMode === 'follow_athlete',
  );

  const receipt = state.lastActivityReceipt;
  const completedSeasons = Math.floor(state.league.totalPlayed / 3);
  const setActiveTab = useGameStore(s => s.setActiveTab);

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Living Pixel-Art Athlete Home Diorama */}
      <div className="relative w-full bg-[#161420] border-b border-[#FFE8C8]/10">
        <PhaserCanvasHost mode="room" />
        {!isFollowingAway && (
          <div className="pointer-events-none absolute bottom-2 right-2.5 px-2 py-0.5 rounded-md bg-[#14131A]/85 text-[10px] font-medium text-[#C6BCB0]">
            Tap racket rack, bed, desk, or bag
          </div>
        )}
      </div>

      {state.league.totalPlayed > 0 && <button type="button" data-testid="home-career-milestone" onClick={() => setActiveTab('court')}
        className="mx-3 mt-2 rounded-xl bg-[#1A2422] border border-[#62BF94]/25 px-3 py-2 min-h-[44px] flex items-center justify-between gap-2 text-left">
        <span><span className="block text-xs font-bold text-[#F5EFE6]">{competitionProgress(state).tier.name} · S{completedSeasons + 1} · {state.league.totalPlayed % 3}/3 matches</span><span className="text-[11px] text-[#B5ABA0]">{state.league.totalWins} career wins · Rating {state.league.rating}</span></span><span className="text-xs text-[#62BF94] font-semibold">Court</span>
      </button>}
      {/* Bounded Offline Welcome-Back Summary */}
      {state.offlineSummary && (
        <section
          aria-label="Offline summary"
          className="mx-3 mt-2.5 rounded-xl bg-[#1A2422] border border-[#4EA87E]/35 px-3 py-2.5 flex items-start justify-between gap-2 text-xs"
        >
          <div className="flex items-start gap-2 min-w-0">
            <Clock className="w-4 h-4 text-[#62BF94] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="min-w-0">
              <div className="font-bold text-[#F5EFE6]">
                Welcome back{state.offlineSummary.wasCapped ? ' (capped at 8h)' : ''}
              </div>
              <div className="text-[11px] text-[#C6BCB0] mt-0.5">
                {state.offlineSummary.activitiesCompleted.length > 0
                  ? `Finished: ${state.offlineSummary.activitiesCompleted.join(', ')}. `
                  : ''}
                {state.offlineSummary.deliveriesInstalled.length > 0
                  ? `Delivered: ${state.offlineSummary.deliveriesInstalled.join(', ')}. `
                  : ''}
                {state.offlineSummary.cashDeltaCents !== 0
                  ? `Cash ${state.offlineSummary.cashDeltaCents > 0 ? '+' : ''}${formatCashCents(state.offlineSummary.cashDeltaCents)}.`
                  : ''}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={cmdDismissOfflineSummary}
            aria-label="Dismiss welcome back summary"
            className="min-w-[34px] min-h-[34px] rounded-lg flex items-center justify-center text-[#B5ABA0] hover:text-[#F5EFE6]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </section>
      )}

      {/* Compact Coach Elena Minute-0 Orientation Whisper */}
      {showCoachIntro && (
        <section
          aria-label="Coach note"
          className="mx-3 mt-2.5 rounded-xl bg-[#1C1929] border border-[#E8A449]/25 px-3 py-2 flex items-center gap-2.5"
        >
          <NpcPortrait portraitKey={COACH_PROFILE.portraitKey} alt={COACH_PROFILE.name} size={36} />
          <p className="text-[11px] text-[#D4C9BC] leading-snug flex-1">
            <strong className="text-[#F5EFE6]">Coach Elena:</strong> {COACH_PROFILE.greeting}
          </p>
          <button
            type="button"
            onClick={cmdMarkCoachIntroSeen}
            aria-label="Dismiss coach note"
            className="min-w-[32px] min-h-[32px] rounded-lg flex items-center justify-center text-[#9A9086] hover:text-[#F5EFE6] shrink-0"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </section>
      )}

      {/* Primary Action Dock / Busy Management & Queue */}
      <HomeActionDock
        onOpenActions={() => setActionsOpen(true)}
        onOpenUpgrade={() => setUpgradeOpen(true)}
        onOpenGoals={() => setGoalsOpen(true)}
        onOpenFieldNotes={() => setNotesOpen(true)}
      />

      {/* Quiet Last Completion Receipt (truthful unit & payout record) */}
      {receipt && !state.activeActivity && (
        <div
          data-testid="last-activity-receipt"
          className="mx-3 mb-3 rounded-xl bg-[#181624] border border-[#FFE8C8]/8 px-3 py-2 flex items-center justify-between gap-2 text-[11px] text-[#B5ABA0]"
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#62BF94] shrink-0" aria-hidden="true" />
            <span className="truncate">
              Last: <strong className="text-[#F5EFE6]">{receipt.activityName}</strong> ({receipt.completedUnits}/{receipt.totalUnits})
            </span>
          </div>
          <span className="font-mono-nums text-[#62BF94] shrink-0">
            {receipt.cashEarnedCents > 0 ? `+${formatCashCents(receipt.cashEarnedCents)} · ` : ''}
            +{receipt.careerXpEarned} XP
          </span>
        </div>
      )}

      {/* Bottom Sheets */}
      <AllActionsSheet open={actionsOpen} onClose={() => setActionsOpen(false)} />
      <UpgradePreviewSheet open={upgradeOpen} onClose={() => setUpgradeOpen(false)} />
      <GoalsSheet
        open={goalsOpen}
        onClose={() => setGoalsOpen(false)}
        onOpenFieldNotes={() => setNotesOpen(true)}
      />
      <FieldNotesSheet open={notesOpen} onClose={() => setNotesOpen(false)} />
      <RoomObjectSheet
        hotspot={selectedRoomHotspot}
        onClose={() => setSelectedRoomHotspot(null)}
        onOpenUpgrade={() => setUpgradeOpen(true)}
      />
    </div>
  );
}
