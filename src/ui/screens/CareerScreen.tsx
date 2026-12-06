import { Sponsorship } from '../components/Sponsorship';
import { activityDurationSec, canStartActivity } from '../../core/engine';
import {
  canPlayLocalFixture,
  needsSeasonPreparation,
  leagueSeason,
  LOCAL_FIXTURES,
  nextLocalFixture,
  type CareerMatchReceipt,
} from '../../core/match/localLeague';
import {
  diagnoseMatchDefeat,
  getCircuitRivalLadder,
  getRivalProfile,
} from '../../core/match/rivalProfiles';
import { RegionalCup } from '../components/RegionalCup';
import type { CupReceipt } from '../../core/match/regionalCup';
import { MatchPreparation } from '../components/MatchPreparation';
import { SeasonContracts } from '../components/SeasonContracts';
import { CareerJourney } from '../components/CareerJourney';
import { careerVenue } from '../../core/world/worldJourney';
import { competitionProgress, COMPETITION_TIERS } from '../../core/match/competitionLadder';
import { formatCashCents } from '../../core/economy/ledger';
import { type MatchPlan } from '../../core/match/rallyTrace';
import { useState } from 'react';
import { PracticeMatchView, type PostMatchNextStep } from '../components/PracticeMatchView';
import { simulatePracticeMatch, type PracticeMatch } from '../../core/match/practiceMatch';
import {
  Check,
  Compass,
  HeartPulse,
  Info,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  Tv,
  Users,
} from 'lucide-react';
import { useGameStore } from '../../application/store/gameStore';
import { ACTIVITIES_CATALOG, PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { createCourtPracticePreviewSnapshot } from '../../core/match/contracts';
import type { AthleteState, CourtSide, PrimaryAxes } from '../../core/types';
import { ArchetypeBadge } from '../components/ArchetypeBadge';
import { NpcPortrait } from '../components/NpcPortrait';
import { RivalPairPortrait } from '../components/RivalPairPortrait';
import { athleteVisualProgress } from '../../core/progression/visualProgress';
import { quickRecoveryPlan } from '../../core/progression/preparation';
import { getNextImprovementPreview } from '../../core/progression/effects';
import { getPartnerGrowth } from '../../core/progression/partnerGrowth';
import { BottomSheet } from '../components/BottomSheet';
import { RallyCourt } from '../components/RallyCourt';
import { RacketThumbnail } from '../components/RacketThumbnail';

function describeMatchupEdge(
  state: AthleteState,
  partnerId: string,
  rivalAxes: { power: number; agility: number; control: number },
): string {
  const partnerAxes = getPartnerGrowth(state, partnerId).effectiveAxes;
  const pairPower = (state.axes.power + partnerAxes.power) / 2;
  const pairAgility = (state.axes.agility + partnerAxes.agility) / 2;
  const pairControl = (state.axes.control + partnerAxes.control) / 2;

  const diffs = [
    {
      axis: 'Power',
      delta: pairPower - rivalAxes.power,
      hint: 'net pressure & overheads favor your pair',
    },
    {
      axis: 'Agility',
      delta: pairAgility - rivalAxes.agility,
      hint: 'quick court cover & glass counters favor you',
    },
    {
      axis: 'Control',
      delta: pairControl - rivalAxes.control,
      hint: 'patient rallies & deep lobs favor your pair',
    },
  ].sort((a, b) => b.delta - a.delta);

  const strongest = diffs[0]!;
  const weakest = diffs[diffs.length - 1]!;
  if (strongest.delta >= 1.5) {
    return `Your edge: ${strongest.axis} — ${strongest.hint}.`;
  }
  if (weakest.delta <= -2) {
    return `Watch their ${weakest.axis} — adjust at the bench changeover.`;
  }
  return 'Even matchup — chemistry and your changeover call can swing the set.';
}

/**
 * Court & Matchday Hub Screen (W17 Sport-First Hierarchy).
 * Above the fold on mobile (393x852): Flagship Court, Featured Rival Matchday Card,
 * single dominant Play CTA, and quiet Auto-Watch / Setup utility bar.
 */
export function CareerScreen() {
  const state = useGameStore((s) => s.state);
  const nowMs = useGameStore((s) => s.nowMs);
  const [match, setMatch] = useState<PracticeMatch | null>(null);
  const [sparringTarget, setSparringTarget] = useState<{
    name: string;
    axes: Readonly<PrimaryAxes>;
  } | null>(null);
  const [competitiveDecision, setCompetitiveDecision] = useState<
    ReturnType<typeof nextLocalFixture> | null
  >(null);
  const [tacticalState, setTacticalState] = useState<AthleteState | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [plan, setPlan] = useState<MatchPlan>('balanced');
  const [prepOpen, setPrepOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [cupReceipt, setCupReceipt] = useState<CupReceipt | undefined>();
  const [receipt, setReceipt] = useState<CareerMatchReceipt | undefined>();
  const saving = useGameStore((s) => s.careerMatchSaving);
  const cmdPlay = useGameStore((s) => s.cmdPlayCareerMatch);
  const beginTactical = useGameStore((s) => s.cmdBeginTacticalFixture);
  const startActivity = useGameStore((s) => s.cmdStartActivity);
  const startQuickRecovery = useGameStore((s) => s.cmdStartQuickRecovery);
  const toggleMute = useGameStore((s) => s.cmdToggleMute);
  const dismissCelebration = useGameStore((s) => s.dismissCelebration);
  const navigate = useGameStore((s) => s.setActiveTab);
  const openShopFocused = useGameStore((s) => s.openShopFocused);
  const locked = useGameStore((s) => s.futureSchemaLocked || s.multiTabConflict);
  const fixture = nextLocalFixture(state);
  const rivalLadder = getCircuitRivalLadder(state);
  const rivalProfile = getRivalProfile(fixture.rival, fixture.axes);
  const unavailable = fixture ? canPlayLocalFixture(state, fixture.id) : undefined;
  const quickRecovery = !state.activeActivity ? quickRecoveryPlan(state, nowMs) : undefined;
  const seasonDrillNeeded = needsSeasonPreparation(state);

  const recoveryChoices = [
    ...(state.readiness.energy < 25 ? [{ id: 'rest_bed_recovery', label: 'Rest' }] : []),
    ...(state.readiness.nutrition < 20 ? [{ id: 'eat_pantry_bowl', label: 'Eat' }] : []),
    ...(state.readiness.fatigue > 70 ? [{ id: 'rest_stretch_walk', label: 'Stretch' }] : []),
    ...(seasonDrillNeeded
      ? [
          { id: 'train_wall_drills', label: 'Technique (16s)' },
          { id: 'train_park_run', label: 'Footwork (20s)' },
          { id: 'train_strength_circuit', label: 'Power (22s)' },
        ]
      : []),
  ].filter((a) => canStartActivity(state, a.id).allowed);

  const plans = [
    { id: 'balanced', title: 'Balanced', detail: 'Mix attack, placement and retrieval.' },
    {
      id: 'net_pressure',
      title: 'Net pressure',
      detail: 'More volleys and overheads; tests power and coverage.',
    },
    {
      id: 'patient_defense',
      title: 'Patient defense',
      detail: 'More lobs and glass recovery; tests agility and control.',
    },
  ] as const;

  const season = leagueSeason(state);
  const competition = competitionProgress(state);
  const wins = state.league.totalWins;
  const cmdSetPreferredSide = useGameStore((s) => s.cmdSetPreferredSide);
  const cmdSelectPartner = useGameStore((s) => s.cmdSelectPartner);

  const preview = createCourtPracticePreviewSnapshot(state);
  const partners = Object.values(PARTNERS_CATALOG);
  const matchupScout = describeMatchupEdge(state, state.selectedPartnerId, fixture.axes);

  const kitStage = athleteVisualProgress(state).kitStage;
  const activePlanTitle = plans.find((p) => p.id === plan)?.title ?? 'Balanced';

  const launchRivalSparring = (
    target: { name: string; axes: Readonly<PrimaryAxes> },
    activePlan: MatchPlan,
  ) => {
    dismissCelebration();
    const nextAttempt = attempt + 1;
    setAttempt(nextAttempt);
    setReceipt(undefined);
    setCupReceipt(undefined);
    setCompetitiveDecision(null);
    setSparringTarget(target);
    setTacticalState(state);
    setMatch(
      simulatePracticeMatch(
        state,
        `${state.createdAtMs}:spar:${target.name}:${nextAttempt}`,
        target,
        activePlan,
      ),
    );
  };

  // Build constructive 1-tap next-step CTA for Post-Match Result card
  const buildPostMatchNextStep = (
    activeMatch: PracticeMatch,
    playbook?: ReturnType<typeof diagnoseMatchDefeat>,
  ): PostMatchNextStep | undefined => {
    if (locked) return undefined;
    const closeMatch = () => {
      setMatch(null);
      setSparringTarget(null);
      setCompetitiveDecision(null);
      setTacticalState(null);
      setReceipt(undefined);
      setCupReceipt(undefined);
    };
    const isWin = activeMatch.winner === 'player_pair';
    if (state.unspentAxisPoints > 0) {
      return {
        label: `Spend +${state.unspentAxisPoints} Attribute Pt`,
        detail: 'Boost Power, Agility, or Control right away',
        tone: 'gold',
        onAction: () => {
          closeMatch();
          navigate('athlete');
        },
      };
    }
    const postRecovery = !state.activeActivity ? quickRecoveryPlan(state, nowMs) : undefined;
    if (
      postRecovery &&
      (!isWin || Boolean(canPlayLocalFixture(state, nextLocalFixture(state).id)))
    ) {
      return {
        label: `Freshen Up · ${postRecovery.seconds}s`,
        detail: 'Free 1-tap reset before your next set',
        tone: 'emerald',
        onAction: () => {
          closeMatch();
          startQuickRecovery();
          navigate('home');
        },
      };
    }
    if (!isWin && !state.activeActivity) {
      const drillId = playbook?.recommendedDrillId ?? 'train_wall_drills';
      const drill = ACTIVITIES_CATALOG[drillId];
      if (drill && canStartActivity(state, drill.id).allowed) {
        return {
          label: `Bounce Back: ${drill.shortLabel} (${activityDurationSec(state, drill)}s)`,
          detail:
            drillId === 'train_strength_circuit'
              ? 'Free drill to answer their defense with Power'
              : drillId === 'train_park_run'
                ? 'Free drill to chase down overheads & glass counters'
                : 'Free drill to sharpen Control & cut errors',
          tone: 'amber',
          onAction: () => {
            closeMatch();
            startActivity(drill.id);
            navigate('home');
          },
        };
      }
    }
    const nextGear = getNextImprovementPreview(state);
    if (nextGear?.canOrderNow) {
      return {
        label: `Upgrade Ready: ${nextGear.item.name}`,
        detail: `You can afford it (${formatCashCents(nextGear.priceCents)}) in the Pro Shop`,
        tone: 'gold',
        onAction: () => {
          closeMatch();
          openShopFocused(nextGear.item.id);
        },
      };
    }
    return undefined;
  };

  if (match) {
    const matchedStep = rivalLadder.find((step) => step.rivalName === match.opponentName);
    const activeRivalAxes =
      sparringTarget?.axes ??
      competitiveDecision?.axes ??
      matchedStep?.axes ??
      fixture?.axes;
    const activeRivalProfile = getRivalProfile(match.opponentName, activeRivalAxes);
    const comebackPlaybook =
      match.winner === 'opponent_pair'
        ? diagnoseMatchDefeat(state, match, activeRivalAxes)
        : undefined;
    const rematchTarget =
      sparringTarget ??
      (activeRivalAxes ? { name: match.opponentName, axes: activeRivalAxes } : undefined);

    return (
      <PracticeMatchView
        match={match}
        kitStage={kitStage}
        reducedMotion={
          state.settings.reducedMotion ||
          window.matchMedia('(prefers-reduced-motion: reduce)').matches
        }
        muted={state.settings.muted}
        onToggleMute={toggleMute}
        receipt={receipt}
        competitivePending={Boolean(competitiveDecision)}
        cupReceipt={cupReceipt}
        fixturePreview={
          sparringTarget
            ? `Sparring vs ${sparringTarget.name}`
            : competitiveDecision?.name
        }
        athleteAxes={state.axes}
        rivalAxes={activeRivalAxes}
        rivalProfile={activeRivalProfile}
        comebackPlaybook={comebackPlaybook}
        onSparRematch={
          rematchTarget
            ? () => launchRivalSparring(rematchTarget, comebackPlaybook?.recommendedPlan ?? plan)
            : undefined
        }
        nextStep={buildPostMatchNextStep(match, comebackPlaybook)}
        onTactic={
          competitiveDecision
            ? async (choice) => {
                const settled = await cmdPlay(
                  competitiveDecision.id,
                  competitiveDecision.ordinal,
                  match.plan,
                  { tactic: choice, preview: match },
                );
                setCompetitiveDecision(null);
                if (!settled) {
                  setMatch(null);
                  return false;
                }
                setReceipt(settled);
                setMatch(settled.match);
                return true;
              }
            : tacticalState
              ? (choice) => {
                  setMatch(
                    simulatePracticeMatch(
                      tacticalState,
                      match.seed,
                      sparringTarget ?? undefined,
                      match.plan,
                      choice,
                    ),
                  );
                  setTacticalState(null);
                  return true;
                }
              : undefined
        }
        onClose={() => {
          setMatch(null);
          setSparringTarget(null);
          setCompetitiveDecision(null);
          setTacticalState(null);
          setReceipt(undefined);
          setCupReceipt(undefined);
        }}
      />
    );
  }

  return (
    <div className="flex flex-col flex-1 pb-5">
      {/* Flagship Court Stage (compact on Hub so Primary Play CTA stays above the fold) */}
      <figure className="padel-chrome border-b bg-[#0d161b]">
        <div className="mx-auto max-w-[330px]">
          <RallyCourt
            formation
            compact
            tier={competition.tier.id}
            kitStage={kitStage}
            playerSide={preview.playerSide}
            leftName={preview.playerSide === 'left' ? preview.playerName : preview.partnerName}
            rightName={preview.playerSide === 'right' ? preview.playerName : preview.partnerName}
            rivalNames={fixture.rival.split(' & ')}
            rivalSprites={rivalProfile.visual.courtSprites}
            rivalAccent={rivalProfile.visual.kitPrimary}
            isShowcase={rivalProfile.isHeadline}
          />
        </div>
        <figcaption className="px-3 py-1.5 text-[11px] text-[var(--padel-muted)] text-center bg-[#0c1419] border-t border-[var(--padel-line)]/25">
          {careerVenue(competition.tier.id)} ·{' '}
          {preview.sideFit === 'natural' ? 'Natural pair fit' : 'Adjusted pair fit'} · Chemistry{' '}
          {preview.chemistry}/100
        </figcaption>
      </figure>

      <div className="px-3 pt-2.5 flex flex-col gap-3">
        {/* Primary Matchday Hub Card */}
        <section
          className={`rounded-2xl border p-3 flex flex-col gap-2.5 ${
            rivalProfile.isHeadline
              ? 'bg-[#1f1e19] border-[var(--padel-sand)]/65 shadow-[0_6px_22px_rgba(0,0,0,0.34)]'
              : 'bg-[#162724] border-[#5cc293]/40 shadow-[0_6px_20px_rgba(0,0,0,0.28)]'
          }`}
          data-testid="local-league"
        >
          {/* Compact Circuit & Season Header */}
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-[var(--padel-paper)] truncate">
                {competition.tier.name} · Season {season}
              </h2>
              <p className="text-[11px] text-[#B8DFCE]">
                Match {(state.league.totalPlayed % 3) + 1} of 3 · {wins} career{' '}
                {wins === 1 ? 'win' : 'wins'}
              </p>
            </div>
            <span
              className="text-xs font-bold text-[#62BF94] padel-inset border border-[#62BF94]/35 px-2.5 py-1 rounded-lg shrink-0 font-mono-nums"
              data-testid="league-rating"
            >
              Rating {state.league.rating}
            </span>
          </div>

          {/* Featured Matchday Rival Card */}
          <div
            className={`rounded-xl border p-2.5 flex flex-col gap-1.5 ${
              rivalProfile.isHeadline
                ? 'bg-[#161512] border-[var(--padel-sand)]/45'
                : 'bg-[#0e1a1b] border-[#5cc293]/25'
            }`}
          >
            {rivalProfile.isHeadline && (
              <div
                className="text-[11px] font-bold text-[#F7D496] flex items-center gap-1.5"
                data-testid="headline-match-kicker"
              >
                <Trophy className="w-3.5 h-3.5 text-[#E8A449] shrink-0" aria-hidden="true" />
                <span>Circuit Finale · Showcase Encounter</span>
              </div>
            )}

            <div className="flex items-center gap-2.5">
              <RivalPairPortrait profile={rivalProfile} size="md" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <div className="text-sm font-bold text-[#FFF4E4] truncate">
                    {fixture.rival}
                  </div>
                  <span className="text-xs font-bold text-[#F4C87A] shrink-0 font-mono-nums">
                    {formatCashCents(fixture.prizeCents)}
                  </span>
                </div>
                <div className="text-[11px] text-[#E5DACB] truncate">
                  <span className="font-semibold text-[#F7D496]">{rivalProfile.styleLabel}</span>
                  {' · '}
                  <span className="text-[var(--padel-muted)]">{fixture.name}</span>
                </div>
                <p
                  className="text-[11px] text-[#C8DFD4] flex items-start gap-1 leading-snug mt-0.5"
                  data-testid="matchup-scout"
                >
                  <Compass className="w-3 h-3 text-[#62BF94] shrink-0 mt-0.5" aria-hidden="true" />
                  <span className="line-clamp-2">{matchupScout}</span>
                </p>
              </div>
            </div>
          </div>

          {/* Single Dominant Above-the-Fold Play CTA */}
          <button
            type="button"
            data-testid="start-tactical-fixture"
            disabled={saving || locked || Boolean(unavailable)}
            className={`min-h-[50px] w-full rounded-xl text-sm font-extrabold disabled:opacity-45 transition-all inline-flex items-center justify-center gap-2 ${
              rivalProfile.isHeadline ? 'padel-cta-gold' : 'padel-cta-emerald'
            }`}
            onClick={async () => {
              dismissCelebration();
              const draft = await beginTactical(plan);
              if (!draft) return;
              setReceipt(undefined);
              setSparringTarget(null);
              setCompetitiveDecision(fixture);
              setMatch(draft.choices[draft.plan]);
            }}
          >
            <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {state.tacticalFixture
                ? 'Resume Changeover Match'
                : rivalProfile.isHeadline
                  ? 'Play Showcase Match'
                  : 'Play Match · Live Changeover'}
            </span>
          </button>

          {/* Quiet 2-Button Utility Row: Auto-Watch & Setup */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              data-testid="start-career-fixture"
              disabled={saving || locked || Boolean(unavailable)}
              className="min-h-[44px] rounded-xl padel-control px-2.5 text-xs font-semibold disabled:opacity-45 inline-flex items-center justify-center gap-1.5"
              onClick={async () => {
                dismissCelebration();
                setSparringTarget(null);
                const r = await cmdPlay(fixture.id, fixture.ordinal, plan);
                if (r) {
                  setReceipt(r);
                  setMatch(r.match);
                }
              }}
            >
              <Tv className="w-3.5 h-3.5 text-[#7AB8EC] shrink-0" aria-hidden="true" />
              <span className="truncate">
                {saving
                  ? 'Saving...'
                  : state.tacticalFixture
                    ? 'Finish auto'
                    : 'Auto-Watch'}
              </span>
            </button>

            <button
              type="button"
              data-testid="toggle-court-prep"
              aria-haspopup="dialog"
              onClick={() => setPrepOpen(true)}
              className="min-h-[44px] rounded-xl padel-control px-2.5 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <SlidersHorizontal
                className="w-3.5 h-3.5 text-[var(--padel-sand)] shrink-0"
                aria-hidden="true"
              />
              <span className="truncate">
                Setup · {preview.partnerName.split(' ')[0]}
              </span>
            </button>
          </div>

          <p className="text-[11px] text-[var(--padel-muted)] text-center leading-snug">
            {activePlanTitle} plan · {preview.racketName} · Win {formatCashCents(fixture.prizeCents)} / Appearance {formatCashCents(fixture.appearanceCents)}
          </p>

          {/* 1-Tap Cozy Recovery or Season Warm-Up Ritual when Blocked */}
          {unavailable && (
            <div
              className="rounded-xl padel-inset border border-[var(--padel-sand)]/40 p-3 flex flex-col gap-2"
              data-testid="match-recovery"
            >
              <p className="text-xs text-[#F7D496] leading-snug">
                {seasonDrillNeeded
                  ? `Season ${season} opens with one quick warm-up drill before facing ${fixture.rival}.`
                  : unavailable}
              </p>
              {!state.activeActivity &&
                !locked &&
                seasonDrillNeeded &&
                canStartActivity(state, 'train_wall_drills').allowed && (
                  <button
                    type="button"
                    data-testid="season-warmup-cta"
                    onClick={() => {
                      startActivity('train_wall_drills');
                      navigate('home');
                    }}
                    className="min-h-[44px] w-full rounded-xl bg-[#18352B] hover:bg-[#1F4437] border border-[#62BF94]/55 px-3 py-2 text-xs font-bold text-[#FFF1DD] inline-flex items-center justify-between gap-2"
                  >
                    <span>Season {season} Warm-Up · Wall Drills (16s)</span>
                    <span className="text-[#62BF94]">Free</span>
                  </button>
                )}
              {!state.activeActivity && !locked && quickRecovery && !seasonDrillNeeded && (
                <button
                  type="button"
                  data-testid="court-quick-recovery"
                  onClick={() => {
                    startQuickRecovery();
                    navigate('home');
                  }}
                  className="min-h-[44px] w-full rounded-xl bg-[#18352B] hover:bg-[#1F4437] border border-[#62BF94]/55 px-3 py-2 text-xs font-bold text-[#FFF1DD] inline-flex items-center justify-between gap-2"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <HeartPulse className="w-4 h-4 text-[#62BF94]" aria-hidden="true" />
                    <span>Freshen up in one tap · {quickRecovery.seconds}s</span>
                  </span>
                  <span className="text-[#62BF94]">Free</span>
                </button>
              )}
              {!state.activeActivity &&
                !locked &&
                recoveryChoices.length > 0 &&
                (seasonDrillNeeded || !quickRecovery) && (
                  <div className="flex flex-wrap gap-1.5">
                    {recoveryChoices
                      .filter((a) => !(seasonDrillNeeded && a.id === 'train_wall_drills'))
                      .map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => {
                            startActivity(a.id);
                            navigate('home');
                          }}
                          className="min-h-[44px] rounded-lg padel-control px-3 text-xs font-bold"
                        >
                          {a.label}
                        </button>
                      ))}
                  </div>
                )}
            </div>
          )}

          {/* 3-Rival Season Ladder with Illustrated Rival Duo Portraits */}
          <div
            className="rounded-xl padel-inset border border-[var(--padel-line)]/35 divide-y divide-[var(--padel-line)]/25"
            data-testid="rival-ladder"
          >
            {rivalLadder.map((step) => {
              const statusLabel =
                step.status === 'played'
                  ? step.seasonWon
                    ? 'Won'
                    : 'Played'
                  : step.status === 'next'
                    ? step.profile.isHeadline
                      ? 'Finale · Next'
                      : 'Next up'
                    : step.profile.isHeadline
                      ? 'Showcase'
                      : 'Upcoming';
              const statusColor =
                step.status === 'played'
                  ? step.seasonWon
                    ? 'text-[#62BF94]'
                    : 'text-[var(--padel-muted)]'
                  : step.status === 'next'
                    ? step.profile.isHeadline
                      ? 'text-[#F7D496] font-bold'
                      : 'text-[#62BF94] font-bold'
                    : 'text-[#9A9086]';

              return (
                <div
                  key={step.fixtureId}
                  className={`px-2.5 py-2 flex items-center justify-between gap-2 text-xs ${
                    step.status === 'next'
                      ? step.profile.isHeadline
                        ? 'bg-[#262116]'
                        : 'bg-[#172826]'
                      : ''
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <RivalPairPortrait profile={step.profile} size="sm" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 text-[var(--padel-paper)]">
                        <span className="font-mono-nums text-[11px] text-[#9A9086]">
                          {step.slot + 1}.
                        </span>
                        <span
                          className={
                            step.status === 'next' ? 'font-bold truncate' : 'font-medium truncate'
                          }
                        >
                          {step.rivalName}
                        </span>
                        {step.profile.isHeadline && (
                          <Trophy
                            className="w-3 h-3 text-[#E8A449] shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <div className="text-[11px] text-[var(--padel-muted)] truncate">
                        {step.profile.styleLabel}
                        {step.careerWins + step.careerLosses > 0
                          ? ` · H2H ${step.careerWins}-${step.careerLosses}`
                          : ` · ${step.eventName}`}
                      </div>
                    </div>
                  </div>
                  <span className={`text-[11px] shrink-0 whitespace-nowrap ${statusColor}`}>
                    {statusLabel}
                  </span>
                </div>
              );
            })}
          </div>

          {/* 3-Tier Competition Ladder */}
          <div className="grid grid-cols-3 gap-1" data-testid="competition-ladder">
            {COMPETITION_TIERS.map((t) => (
              <div
                key={t.id}
                className={
                  'rounded-lg px-1.5 py-1.5 text-center text-[10px] border ' +
                  (t.id === competition.tier.id
                    ? 'bg-[#E8A449] border-[#f9dd9e] text-[#111b21] font-bold'
                    : 'padel-inset text-[var(--padel-muted)]')
                }
              >
                {t.name}
              </div>
            ))}
          </div>

          <MatchPreparation urgent={Boolean(unavailable)} />

          <div className="flex flex-col gap-1 pt-0.5">
            <details className="text-xs">
              <summary className="min-h-[44px] flex items-center cursor-pointer text-[var(--padel-sand)] font-semibold">
                Promotion progress
              </summary>
              <CareerJourney state={state} />
            </details>

            {state.league.results.length > 0 && (
              <button
                type="button"
                aria-expanded={historyOpen}
                data-testid="toggle-match-history"
                onClick={() => setHistoryOpen((v) => !v)}
                className="min-h-[44px] rounded-lg padel-control text-xs font-semibold"
              >
                {historyOpen ? 'Hide replays' : `Match history (${state.league.results.length})`}
              </button>
            )}
            {historyOpen &&
              [...state.league.results].reverse().map((r) => (
                <button
                  type="button"
                  key={r.ordinal}
                  data-testid={'replay-' + r.fixtureId + (r.ordinal >= 3 ? '-' + r.ordinal : '')}
                  className="min-h-[44px] rounded-lg px-2.5 padel-inset border text-left text-xs text-[var(--padel-paper)]"
                  onClick={() => {
                    dismissCelebration();
                    setReceipt(r);
                    setMatch(r.match);
                  }}
                >
                  S{Math.floor(r.ordinal / 3) + 1} ·{' '}
                  {r.competitionName ?? LOCAL_FIXTURES.find((f) => f.id === r.fixtureId)?.name}:{' '}
                  {r.match.finalScore.gamesPlayer}-{r.match.finalScore.gamesOpponent} · Replay
                </button>
              ))}
          </div>
        </section>

        <SeasonContracts />
        <Sponsorship />
        <RegionalCup
          plan={plan}
          onReplay={(r) => {
            dismissCelebration();
            setReceipt(undefined);
            setCupReceipt(r);
            setMatch(r.match);
          }}
        />

        {/* Free practice entry; career settlement is intentionally separate. */}
        <section
          data-testid="p00-court-preview-notice"
          className="rounded-xl padel-panel border p-3 flex items-start gap-2.5"
        >
          <Info className="w-4 h-4 text-[#7AB8EC] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold text-[var(--padel-paper)]">Friendly practice set</div>
            <p className="text-[11px] text-[var(--padel-muted)] leading-snug mt-0.5">
              Test a new partner, racket, or game plan anytime with zero energy cost.
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <button
                type="button"
                data-testid="start-rival-sparring"
                className="min-h-[44px] rounded-xl padel-cta-gold px-3.5 py-2 text-xs font-bold"
                onClick={() =>
                  launchRivalSparring({ name: fixture.rival, axes: fixture.axes }, plan)
                }
              >
                Spar vs {fixture.rival}
              </button>
              <button
                type="button"
                data-testid="start-practice-match"
                className="min-h-[44px] rounded-xl padel-control px-3 text-xs font-bold"
                onClick={() => {
                  dismissCelebration();
                  setReceipt(undefined);
                  setSparringTarget(null);
                  setMatch(
                    simulatePracticeMatch(
                      state,
                      String(state.createdAtMs) + ':practice:' + attempt,
                      undefined,
                      plan,
                    ),
                  );
                  setAttempt((n) => n + 1);
                }}
              >
                Play practice set
              </button>
              <button
                type="button"
                data-testid="start-tactical-practice"
                className="min-h-[44px] rounded-xl padel-control px-3 text-xs font-bold"
                onClick={() => {
                  dismissCelebration();
                  setReceipt(undefined);
                  setSparringTarget(null);
                  setTacticalState(state);
                  setMatch(
                    simulatePracticeMatch(
                      state,
                      String(state.createdAtMs) + ':tactical-practice:' + attempt,
                      undefined,
                      plan,
                    ),
                  );
                  setAttempt((n) => n + 1);
                }}
              >
                Tactical practice
              </button>
            </div>
          </div>
        </section>

        <BottomSheet open={prepOpen} title="Match setup" onClose={() => setPrepOpen(false)}>
          <div data-testid="court-preparation" className="flex flex-col gap-3">
            <section className="rounded-xl padel-panel border p-3" data-testid="match-plan">
              <h2 className="text-sm font-bold text-[var(--padel-paper)]">Game plan</h2>
              <p className="text-xs text-[var(--padel-muted)] mb-2">
                Choose how both practice and league matches are played. No guaranteed counter.
              </p>
              {fixture && (
                <p className="text-xs text-[var(--padel-sand)] mb-2 font-mono-nums">
                  Next rivals: PWR {fixture.axes.power} / AGI {fixture.axes.agility} / CTL{' '}
                  {fixture.axes.control}
                </p>
              )}
              <div className="grid grid-cols-1 gap-1.5" role="radiogroup" aria-label="Match plan">
                {plans.map((p) => (
                  <button
                    type="button"
                    role="radio"
                    aria-checked={plan === p.id}
                    key={p.id}
                    className={
                      'rounded-lg border p-2.5 text-left min-h-[44px] transition-colors ' +
                      (plan === p.id
                        ? 'border-[var(--padel-sand)] bg-[#23353d]'
                        : 'padel-inset hover:bg-[#17262d]')
                    }
                    onClick={() => setPlan(p.id)}
                  >
                    <span className="text-xs font-bold block text-[var(--padel-paper)]">
                      {p.title}
                    </span>
                    <span className="text-[11px] text-[var(--padel-muted)]">{p.detail}</span>
                  </button>
                ))}
              </div>
            </section>

            {/* Court Side Selector + Active Pair Summary */}
            <section className="rounded-2xl padel-panel border p-3.5 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-[var(--padel-sand)]" aria-hidden="true" />
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--padel-paper)]">
                    Your Court Side
                  </h2>
                </div>
                <span
                  className={`text-[11px] font-semibold ${
                    preview.sideFit === 'natural' ? 'text-[#62BF94]' : 'text-[var(--padel-sand)]'
                  }`}
                >
                  {preview.sideFit === 'natural' ? 'Natural Pair Split' : 'Adjusted Pair Split'}
                </span>
              </div>

              <div
                className="grid grid-cols-2 gap-2"
                role="radiogroup"
                aria-label="Preferred court side"
              >
                {(
                  [
                    ['left', 'Left · Revés', 'Overhead finish & net pressure'],
                    ['right', 'Right · Drive', 'Defense, lobs & point control'],
                  ] as [CourtSide, string, string][]
                ).map(([side, label, sub]) => {
                  const active = state.preferredSide === side;
                  return (
                    <button
                      key={side}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => cmdSetPreferredSide(side)}
                      className={`min-h-[52px] px-3 py-2 rounded-xl border text-left transition-colors ${
                        active
                          ? 'bg-[#23353d] border-[var(--padel-sand)] text-[var(--padel-paper)]'
                          : 'padel-inset text-[var(--padel-muted)] hover:text-[var(--padel-paper)]'
                      }`}
                    >
                      <div className="text-xs font-bold">{label}</div>
                      <div className="text-[11px] text-[var(--padel-muted)] leading-tight mt-0.5">
                        {sub}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-xl padel-inset border px-3 py-2.5 flex items-center gap-2.5">
                <RacketThumbnail style={preview.racketStyle} size={38} />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-[var(--padel-paper)] truncate">
                    {preview.racketName}
                  </div>
                  <p className="text-[11px] text-[var(--padel-muted)] leading-snug mt-0.5">
                    {preview.synergySummary}
                  </p>
                </div>
              </div>
            </section>

            {/* 3 Candidate Doubles Partners */}
            <section className="flex flex-col gap-2">
              <div className="flex items-center justify-between px-0.5">
                <div className="flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-[var(--padel-sand)]" aria-hidden="true" />
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--padel-paper)]">
                    Doubles Partners (3 Candidates)
                  </h2>
                </div>
                <span className="text-[11px] text-[var(--padel-muted)]">Tap to pair</span>
              </div>

              {partners.map((partner) => {
                const isSelected = state.selectedPartnerId === partner.id;
                const chem = state.partnerChemistry[partner.id] ?? partner.baseChemistry;
                const naturalMatch = partner.preferredSide !== state.preferredSide;

                return (
                  <div
                    key={partner.id}
                    data-testid={`partner-card-${partner.id}`}
                    className={`rounded-2xl p-3 border flex flex-col gap-2 transition-colors ${
                      isSelected
                        ? 'bg-[#21333b] border-[var(--padel-sand)]/70'
                        : 'padel-panel'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <NpcPortrait
                          portraitKey={partner.portraitKey}
                          alt={partner.name}
                          size={46}
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[var(--padel-paper)] truncate">
                            {partner.name}{' '}
                            <span className="text-xs font-normal text-[var(--padel-muted)]">
                              &ldquo;{partner.nickname}&rdquo;
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                            <ArchetypeBadge archetype={partner.archetype} compact />
                            <span className="text-[11px] text-[var(--padel-muted)]">
                              Prefers{' '}
                              {partner.preferredSide === 'left' ? 'Left (Revés)' : 'Right (Drive)'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {isSelected ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#62BF94] shrink-0 pt-1">
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Paired</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => cmdSelectPartner(partner.id)}
                          className="min-h-[44px] px-3 rounded-xl padel-control hover:border-[var(--padel-sand)] text-xs font-bold shrink-0 transition-colors"
                        >
                          Pair Up
                        </button>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-[11px] font-mono-nums padel-inset border rounded-lg px-2.5 py-1.5">
                      {(() => {
                        const growth = getPartnerGrowth(state, partner.id);
                        return (
                          <>
                            <span className="text-[#D4C9BC]">
                              PWR {growth.effectiveAxes.power} · AGI {growth.effectiveAxes.agility} · CTL{' '}
                              {growth.effectiveAxes.control}
                            </span>
                            <span className={naturalMatch ? 'text-[#62BF94]' : 'text-[var(--padel-sand)]'}>
                              {growth.rankLabel} · {chem}/100
                            </span>
                          </>
                        );
                      })()}
                    </div>

                    <p className="text-xs text-[#C6BCB0] leading-snug">{partner.bio}</p>
                    <div className="text-[11px] text-[var(--padel-muted)] leading-snug">
                      <span className="text-[#62BF94] font-semibold">Strengths:</span>{' '}
                      {partner.strengths.join(', ')} ·{' '}
                      <span className="text-[#E37A74] font-semibold">Watch:</span>{' '}
                      {partner.weaknesses[0]}
                    </div>
                  </div>
                );
              })}
            </section>
          </div>
        </BottomSheet>
      </div>
    </div>
  );
}
