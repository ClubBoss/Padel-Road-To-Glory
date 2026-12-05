import { DEVELOPMENT_PROGRAMS } from '../../core/progression/developmentPrograms';
import { DevelopmentPrograms } from '../components/home/DevelopmentPrograms';
import { Bed, CheckCircle2, Clock, DoorOpen, House, MapPin, Monitor, Package, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useGameStore } from '../../application/store/gameStore';
import { ACTIVITIES_CATALOG, COACH_PROFILE, PERKS_CATALOG } from '../../content/catalogs/gameCatalog';
import { LifeOpportunities } from '../components/LifeOpportunities';
import { COASTAL_EXCHANGE, ARENA_EXCHANGE } from '../../core/world/worldJourney';
import { WorldJourney } from '../components/WorldJourney';
import { CareerJourney } from '../components/CareerJourney';
import { isFeatureUnlocked } from '../../core/discovery/discovery';
import { HOMES, homeId } from '../../core/progression/housing';
import { formatCashCents } from '../../core/economy/ledger';
import { ActiveActivityBar } from '../components/ActiveActivityBar';
import { gameBridge } from '../../game/bridge/gameBridge';
import { NpcPortrait } from '../components/NpcPortrait';
import { PhaserCanvasHost } from '../components/PhaserCanvasHost';
import { AllActionsSheet } from '../components/home/AllActionsSheet';
import { FieldNotesSheet } from '../components/home/FieldNotesSheet';
import { GoalsSheet } from '../components/home/GoalsSheet';
import { HomeActionDock } from '../components/home/HomeActionDock';
import { RoomObjectSheet } from '../components/home/RoomObjectSheet';
import { UpgradePreviewSheet } from '../components/home/UpgradePreviewSheet';

const locationNames = {
  home: 'My apartment', cafe: 'Neighborhood cafe', street: 'Old Town',
  gym: 'Club gym', park: 'Seaside promenade', court: 'Municipal Court 2',
};

export function HomeScreen() {
  const state = useGameStore((s) => s.state);
  const roomCameraMode = useGameStore((s) => s.roomCameraMode);
  const selectedRoomHotspot = useGameStore((s) => s.selectedRoomHotspot);
  const setSelectedRoomHotspot = useGameStore((s) => s.setSelectedRoomHotspot);
  const cmdMarkCoachIntroSeen = useGameStore((s) => s.cmdMarkCoachIntroSeen);
  const cmdDismissOfflineSummary = useGameStore((s) => s.cmdDismissOfflineSummary);

  const [actionsOpen, setActionsOpen] = useState(false);
  const [upgradeView, setUpgradeView] = useState<'gear' | 'homes' | null>(null);
  const home = homeId(state);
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
    state.story.completedTrainingSessions === 0 &&
    state.league.totalPlayed === 0 &&
    !state.activeActivity;

  const activeDef = state.activeActivity ? ACTIVITIES_CATALOG[state.activeActivity.activityId] : null;
  const visibleLocation = roomCameraMode === 'follow_athlete' && activeDef ? activeDef.location : 'home';
  const isFollowingAway = visibleLocation !== 'home';
  const place = isFollowingAway ? activeDef?.id===COASTAL_EXCHANGE?'Coastal Academy':activeDef?.id===ARENA_EXCHANGE?'Champions Arena':activeDef?.id==='work_proshop_desk'?'Club pro shop':locationNames[visibleLocation] : HOMES[home].name;

  const receipt = state.lastActivityReceipt;
  const deliveryActive = state.deliveries.some(d => d.status === 'ordered' || d.status === 'in_transit');
  const setActiveTab = useGameStore(s => s.setActiveTab);

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <figure className="home-diorama">
        <PhaserCanvasHost label={place} />
        <figcaption className="home-place" data-testid="home-location" data-location={visibleLocation}>
          <MapPin size={14} aria-hidden="true" />
          {place}
        </figcaption>
        {!isFollowingAway && <>
          <button type="button" data-testid="open-housing" className="home-housing-button" onClick={() => setUpgradeView('homes')}>
            <House size={15} aria-hidden="true"/> Homes
          </button>
          <button type="button" className="room-pin room-pin-racket" onClick={() => setSelectedRoomHotspot('racket_rack')}
            aria-label="Open the racket rack"><span aria-hidden="true">Kit</span></button>
          {deliveryActive && <button type="button" className="room-pin room-pin-parcel" onClick={() => setSelectedRoomHotspot('parcel')}
            aria-label="Check your delivery"><Package size={17} aria-hidden="true"/></button>}
          <button type="button" className="room-pin room-pin-bed" onClick={() => setSelectedRoomHotspot('bed')}
            aria-label="Use the bed"><Bed size={17} aria-hidden="true"/></button>
          <button type="button" className="room-pin room-pin-desk" onClick={() => setSelectedRoomHotspot('desk')}
            aria-label="Open the tactics desk"><Monitor size={17} aria-hidden="true"/></button>
          <button type="button" className="room-pin room-pin-door" onClick={() => setSelectedRoomHotspot('door')}
            aria-label="Open the sports bag"><DoorOpen size={17} aria-hidden="true"/></button>
        </>}
      </figure>
      <ActiveActivityBar embedded />

      {/* Primary Action Dock / Busy Management & Queue */}
      <HomeActionDock
        onOpenActions={() => setActionsOpen(true)}
        onOpenUpgrade={() => setUpgradeView('gear')}
        onOpenGoals={() => setGoalsOpen(true)}
        onOpenFieldNotes={() => setNotesOpen(true)}
      />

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
                {state.offlineSummary.developmentCompleted && (
                <p>{DEVELOPMENT_PROGRAMS[state.offlineSummary.developmentCompleted.id].name} finished · +{state.offlineSummary.developmentCompleted.xp} skill XP</p>
              )}
              {Boolean(state.offlineSummary.sponsorCashCents) && (
                <p>Sponsor installments · +{formatCashCents(state.offlineSummary.sponsorCashCents!)}</p>
              )}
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
        <details className="mx-3 mt-1 coach-message">
          <summary>Message from Coach Elena</summary>
          <div className="flex items-center gap-2 px-2 pb-2">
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
          </div>
        </details>
      )}

      {/* Recent completion (before next choice) (truthful unit & payout record) */}
      {receipt && !state.activeActivity && (
        <div
          role="status"
          data-testid="last-activity-receipt"
          className="activity-receipt mx-3 mt-2 rounded-xl bg-[#181624] border border-[#FFE8C8]/8 px-3 py-2 flex items-center justify-between gap-2 text-[11px] text-[#B5ABA0]"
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
      {!state.activeActivity && receipt && Object.entries(receipt.techniquePracticeGains ?? ((receipt.techniquePracticeEarned??0)>0?{perk_precision_lob:receipt.techniquePracticeEarned!}:{})).map(([id,earned])=><p key={id} role="status" className="mx-3 text-xs text-[#C6BCB0]">{PERKS_CATALOG[id]?.name??id}: +{earned} practice progress. Check Athlete techniques.</p>)}

      {receipt?.activityId==='train_wall_drills' && !state.activeActivity && state.league.totalPlayed===0 && <details data-testid="first-lob-discovery" className="mx-3 rounded-lg padel-panel border px-3 py-1">
        <summary className="min-h-[44px] flex items-center cursor-pointer text-xs font-bold text-[#E8A449]">Court note: your first lob</summary>
        <p className="text-xs text-[#C6BCB0] pb-2">A high, deep lob can push net players back and give your pair time to recover. Your athlete can already use basic shots in matches. Precision Lob is an optional advanced technique you can develop in the Athlete profile.</p>
      </details>}

      <DevelopmentPrograms />
      <LifeOpportunities />
      {state.league.totalPlayed > 0 && isFeatureUnlocked(state, 'court_preview') &&
        <details className="home-career mx-3 mb-2">
          <summary>Career journal</summary>
          <CareerJourney state={state} onOpen={() => setActiveTab('court')}/>
          <WorldJourney journal/>
        </details>}

      {/* Bottom Sheets */}
      <AllActionsSheet open={actionsOpen} onClose={() => setActionsOpen(false)} />
      <UpgradePreviewSheet open={upgradeView !== null} showHousing={upgradeView === 'homes'} onClose={() => setUpgradeView(null)} />
      <GoalsSheet
        open={goalsOpen}
        onClose={() => setGoalsOpen(false)}
        onOpenFieldNotes={() => setNotesOpen(true)}
      />
      <FieldNotesSheet open={notesOpen} onClose={() => setNotesOpen(false)} />
      <RoomObjectSheet
        hotspot={selectedRoomHotspot}
        onClose={() => setSelectedRoomHotspot(null)}
        onOpenUpgrade={() => setUpgradeView('gear')}
      />
    </div>
  );
}
