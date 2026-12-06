/**
 * W18.1 Isolated Owner Comparative Playtest Sandbox.
 *
 * Lets the owner directly play and compare three neutral-labeled variants across
 * 7 equivalent normalized scenarios without EVER reading or mutating canonical saves:
 * - Variant Alpha: Canonical W18 Hybrid B+D (isolated sandbox copy)
 * - Variant Beta:  Champion-Gated Sports Idle Battler (bounded auto-ordinary + deliberate boss)
 * - Variant Gamma: Minimal Hybrid (canonical contracts + optional 3/season bounded exhibitions)
 */

import {
  ArrowLeft,
  Clock,
  Crown,
  Pause,
  Play,
  RefreshCw,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Wrench,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { EQUIPMENT_CATALOG, PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { formatCashCents } from '../../core/economy/ledger';
import { allocateAxisPoint, processClockTick, selectPartner, setPreferredSide } from '../../core/engine';
import { competitionProgress } from '../../core/match/competitionLadder';
import { leagueSeason, nextLocalFixture, playLocalFixture, type CareerMatchReceipt } from '../../core/match/localLeague';
import type { PracticeMatch } from '../../core/match/practiceMatch';
import type { MatchPlan } from '../../core/match/rallyTrace';
import { diagnoseMatchDefeat, getRivalProfile } from '../../core/match/rivalProfiles';
import { startDevelopment } from '../../core/progression/developmentPrograms';
import { getPartnerGrowth } from '../../core/progression/partnerGrowth';
import {
  canTuneRacket,
  getRacketClassInfo,
  getRacketTuningLevel,
  nextTuningCostCents,
  racketMaxTuningLevel,
  tuneRacket,
} from '../../core/progression/racketTuning';
import { canSignSponsorship, signSponsorship } from '../../core/progression/sponsorship';
import type { AthleteState, PrimaryAxisId } from '../../core/types';
import { PracticeMatchView } from '../../ui/components/PracticeMatchView';
import { RacketThumbnail } from '../../ui/components/RacketThumbnail';
import { RivalPairPortrait } from '../../ui/components/RivalPairPortrait';
import {
  buyAndEquipSandboxRacket,
  canChallengeFrontierChampion,
  changeSandboxPartner,
  changeSandboxSide,
  currentFrontier,
  FRONTIERS,
  MAX_AUTO_ORDINARY_BLOCK,
  nextOrdinaryRival,
  runFrontierChampionEncounter,
  runOrdinaryFrontierEncounter,
  runQuickPrepSession,
  simulateBetaOfflineReturn,
  spendSandboxAxisPoint,
  startBoundedAutoBlock,
  stopAutoBlock,
  tuneSandboxRacket,
  type BattlerEncounterLog,
  type IdleBattlerState,
  type IncomeCalibration,
} from './idleBattlerEngine';
import {
  MAX_EXHIBITIONS_PER_SEASON,
  playBoundedExhibition,
  remainingExhibitions,
  type MinimalHybridState,
} from './minimalHybridEngine';
import { buildScenarioBundle, W181_SCENARIOS, type ScenarioId } from './scenarios';
import { DeltaExperiencePanel } from '../w19/DeltaExperiencePanel';
import { buildDeltaScenario, W19_SCENARIOS, type DeltaScenarioId } from '../w19/deltaScenarios';
import type { DeltaState } from '../w19/deltaEngine';

type VariantId = 'alpha' | 'beta' | 'gamma' | 'delta';

const SPECIALIZED_RACKETS = [
  'racket_light_control',
  'racket_balanced_hybrid',
  'racket_heavy_power',
] as const;

const PLANS: readonly { id: MatchPlan; label: string }[] = [
  { id: 'balanced', label: 'Balanced' },
  { id: 'net_pressure', label: 'Net Press' },
  { id: 'patient_defense', label: 'Deep Defend' },
];

export function ComparisonLabView({ onExit }: { onExit: () => void }) {
  const [variant, setVariant] = useState<VariantId>('delta');
  const [scenarioId, setScenarioId] = useState<ScenarioId>('fresh_start');
  const [deltaScenarioId, setDeltaScenarioId] = useState<DeltaScenarioId>('fresh_start');
  const [plan, setPlan] = useState<MatchPlan>('balanced');
  const [activeTab, setActiveTab] = useState<'play' | 'upgrade' | 'pair'>('play');

  const [alpha, setAlpha] = useState<AthleteState>(() => buildScenarioBundle('fresh_start').alpha);
  const [beta, setBeta] = useState<IdleBattlerState>(() => buildScenarioBundle('fresh_start').beta);
  const [gamma, setGamma] = useState<MinimalHybridState>(() => buildScenarioBundle('fresh_start').gamma);
  const [delta, setDelta] = useState<DeltaState>(() => buildDeltaScenario('fresh_start'));
  const [alphaOfflineNote, setAlphaOfflineNote] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  // Live animated PracticeMatchView overlay for any match across Alpha / Beta / Gamma / Delta
  const [liveMatch, setLiveMatch] = useState<{
    match: PracticeMatch;
    receipt?: CareerMatchReceipt;
    rivalAxes: { power: number; agility: number; control: number };
    athleteAxes: { power: number; agility: number; control: number };
    athleteForPlaybook?: AthleteState;
    title: string;
    isChampion?: boolean;
    onRematch?: () => void;
  } | null>(null);

  const loadScenario = (nextId: ScenarioId) => {
    const bundle = buildScenarioBundle(nextId);
    setScenarioId(nextId);
    setAlpha(bundle.alpha);
    setBeta(bundle.beta);
    setGamma(bundle.gamma);
    setLiveMatch(null);
    setStatusNote(null);
    if (bundle.alphaOfflineApplied) {
      setAlphaOfflineNote(
        `Simulated 8h return: +${formatCashCents(bundle.alphaOfflineApplied.cashCents)} sponsor · +${bundle.alphaOfflineApplied.skillXp} Skill XP · +${bundle.alphaOfflineApplied.careerXp} Career XP`,
      );
    } else {
      setAlphaOfflineNote(null);
    }
  };

  const loadDeltaScenario = (nextId: DeltaScenarioId) => {
    const meta = W19_SCENARIOS.find((s) => s.id === nextId) ?? W19_SCENARIOS[0]!;
    setDeltaScenarioId(nextId);
    setDelta(buildDeltaScenario(nextId));
    const bundle = buildScenarioBundle(meta.mappedW181Scenario);
    setScenarioId(meta.mappedW181Scenario);
    setAlpha(bundle.alpha);
    setBeta(bundle.beta);
    setGamma(bundle.gamma);
    setLiveMatch(null);
    setStatusNote(null);
    setAlphaOfflineNote(null);
  };

  // Bounded automatic ordinary encounter ticker strictly for Variant Beta (never touches champions!)
  useEffect(() => {
    if (variant !== 'beta' || beta.autoBlockRemaining <= 0 || liveMatch) return;
    const timer = window.setTimeout(() => {
      setBeta((prev) => {
        if (prev.autoBlockRemaining <= 0) return prev;
        const { state, entry } = runOrdinaryFrontierEncounter(prev, plan, true);
        setStatusNote(
          `Auto set vs ${entry.rivalName}: ${entry.won ? 'Won' : 'Lost'} ${entry.scoreLine} · +${formatCashCents(entry.cashCents)} · +${entry.xp} XP`,
        );
        return state;
      });
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [variant, beta.autoBlockRemaining, beta.encounterSeq, liveMatch, plan]);

  const activeAthlete: AthleteState =
    variant === 'alpha' ? alpha : variant === 'beta' ? beta.athlete : gamma.athlete;

  const activeRacketId = activeAthlete.equippedItems.racket;
  const activeRacket = EQUIPMENT_CATALOG[activeRacketId];
  const tuningLv = getRacketTuningLevel(activeAthlete, activeRacketId);
  const tuningMax = racketMaxTuningLevel(activeRacketId);
  const tuningClass = getRacketClassInfo(activeRacketId, tuningLv);
  const tuningNextCost = nextTuningCostCents(activeAthlete, activeRacketId);
  const canTuneActive = canTuneRacket(activeAthlete, activeRacketId);
  const partnerGrowth = getPartnerGrowth(activeAthlete, activeAthlete.selectedPartnerId);
  const partnerDef = PARTNERS_CATALOG[activeAthlete.selectedPartnerId] ?? PARTNERS_CATALOG.partner_mateo!;
  const scenarioDef = W181_SCENARIOS.find((s) => s.id === scenarioId) ?? W181_SCENARIOS[0]!;

  // Shared sandbox reinvestment actions (operate strictly on isolated state)
  const handleSpendAxis = (axis: PrimaryAxisId) => {
    if (variant === 'alpha') {
      const r = allocateAxisPoint(alpha, axis);
      if (!r.error) setAlpha(r.state);
    } else if (variant === 'beta') {
      setBeta((prev) => spendSandboxAxisPoint(prev, axis));
    } else {
      const r = allocateAxisPoint(gamma.athlete, axis);
      if (!r.error) setGamma((prev) => ({ ...prev, athlete: r.state }));
    }
  };

  const handleTune = (racketId: string) => {
    if (variant === 'alpha') {
      const r = tuneRacket(alpha, racketId);
      if (r.error) {
        setStatusNote(r.error);
      } else {
        setAlpha(r.state);
        setStatusNote(
          r.milestoneUnlocked
            ? `Milestone unlocked! ${EQUIPMENT_CATALOG[racketId]?.name} reached ${getRacketClassInfo(racketId, r.newLevel!).label} (Lv ${r.newLevel}).`
            : `Tuned ${EQUIPMENT_CATALOG[racketId]?.name} to Lv ${r.newLevel} (-${formatCashCents(r.costCents!)}).`,
        );
      }
    } else if (variant === 'beta') {
      const r = tuneSandboxRacket(beta, racketId);
      if (r.error) setStatusNote(r.error);
      else {
        setBeta(r.state);
        const lv = getRacketTuningLevel(r.state.athlete, racketId);
        setStatusNote(
          r.milestone
            ? `Milestone unlocked! ${EQUIPMENT_CATALOG[racketId]?.name} reached ${getRacketClassInfo(racketId, lv).label} (Lv ${lv}).`
            : `Tuned ${EQUIPMENT_CATALOG[racketId]?.name} to Lv ${lv}.`,
        );
      }
    } else {
      const r = tuneRacket(gamma.athlete, racketId);
      if (r.error) setStatusNote(r.error);
      else {
        setGamma((prev) => ({ ...prev, athlete: r.state }));
        setStatusNote(
          r.milestoneUnlocked
            ? `Milestone unlocked! ${EQUIPMENT_CATALOG[racketId]?.name} reached ${getRacketClassInfo(racketId, r.newLevel!).label} (Lv ${r.newLevel}).`
            : `Tuned ${EQUIPMENT_CATALOG[racketId]?.name} to Lv ${r.newLevel}.`,
        );
      }
    }
  };

  const handleBuyOrEquipRacket = (
    racketId: 'racket_light_control' | 'racket_balanced_hybrid' | 'racket_heavy_power',
  ) => {
    if (variant === 'beta') {
      const r = buyAndEquipSandboxRacket(beta, racketId);
      if (r.error) setStatusNote(r.error);
      else {
        setBeta(r.state);
        setStatusNote(`Equipped ${EQUIPMENT_CATALOG[racketId]?.name}.`);
      }
      return;
    }
    const target = variant === 'alpha' ? alpha : gamma.athlete;
    const item = EQUIPMENT_CATALOG[racketId]!;
    let nextState = target;
    if (target.ownedItemIds.includes(racketId)) {
      nextState = { ...target, equippedItems: { ...target.equippedItems, racket: racketId } };
    } else {
      if (target.economy.cashCents < item.priceCents) {
        setStatusNote(`Need ${formatCashCents(item.priceCents)} to buy ${item.name}.`);
        return;
      }
      nextState = {
        ...target,
        economy: {
          ...target.economy,
          cashCents: target.economy.cashCents - item.priceCents,
          lifetimeSpentCents: target.economy.lifetimeSpentCents + item.priceCents,
        },
        ownedItemIds: [...target.ownedItemIds, racketId],
        equippedItems: { ...target.equippedItems, racket: racketId },
      };
    }
    if (variant === 'alpha') setAlpha(nextState);
    else setGamma((prev) => ({ ...prev, athlete: nextState }));
    setStatusNote(`Equipped ${item.name}.`);
  };

  const handleSelectPartner = (partnerId: string) => {
    if (variant === 'alpha') {
      const r = selectPartner(alpha, partnerId);
      if (!r.error) setAlpha(r.state);
    } else if (variant === 'beta') {
      setBeta((prev) => changeSandboxPartner(prev, partnerId));
    } else {
      const r = selectPartner(gamma.athlete, partnerId);
      if (!r.error) setGamma((prev) => ({ ...prev, athlete: r.state }));
    }
  };

  const handleSideToggle = (side: 'left' | 'right') => {
    if (variant === 'alpha') setAlpha((prev) => setPreferredSide(prev, side));
    else if (variant === 'beta') setBeta((prev) => changeSandboxSide(prev, side));
    else setGamma((prev) => ({ ...prev, athlete: setPreferredSide(prev.athlete, side) }));
  };

  const handleFreeRefresh = () => {
    if (variant === 'beta') {
      setBeta((prev) => runQuickPrepSession(prev));
      setStatusNote('Completed quick prep session: refreshed condition, +18 XP, +3 chemistry.');
      return;
    }
    const refresh = (s: AthleteState): AthleteState => ({
      ...s,
      readiness: { energy: 100, nutrition: 95, morale: Math.min(100, s.readiness.morale + 10), fatigue: 0 },
      story: { ...s.story, completedTrainingSessions: s.story.completedTrainingSessions + 1 },
    });
    if (variant === 'alpha') setAlpha(refresh);
    else setGamma((prev) => ({ ...prev, athlete: refresh(prev.athlete) }));
    setStatusNote('Free recovery & warm-up drill complete — ready for matchday.');
  };

  const handleSimulate8hReturn = () => {
    if (variant === 'beta') {
      const res = simulateBetaOfflineReturn(beta, 8, plan);
      setBeta(res.state);
      setStatusNote(
        `Simulated 8h away (${res.summary.frontierName}): ${res.summary.encountersSimulated} bounded ordinary sets (${res.summary.wins}W-${res.summary.losses}L) · +${formatCashCents(res.summary.cashCents)} · +${res.summary.xp} XP. Champion untouched.`,
      );
      return;
    }
    const run8h = (s: AthleteState): { next: AthleteState; note: string } => {
      let prepared = s;
      if (!prepared.sponsorship && canSignSponsorship(prepared)) {
        prepared = signSponsorship(prepared, prepared.lastTickAtMs);
      }
      if (!prepared.developmentRun) {
        prepared = startDevelopment(
          { ...prepared, story: { ...prepared.story, completedTrainingSessions: Math.max(1, prepared.story.completedTrainingSessions) } },
          'camp',
          prepared.lastTickAtMs,
        );
      }
      const next = processClockTick(prepared, prepared.lastTickAtMs + 8 * 3600_000, {
        recordOfflineSummaryIfSignificant: true,
      });
      const sponsor = next.offlineSummary?.sponsorCashCents ?? 0;
      const skillXp = next.offlineSummary?.developmentCompleted?.xp ?? 0;
      const careerXp = next.offlineSummary?.careerXpDelta ?? 0;
      return {
        next,
        note: `Simulated 8h return: +${formatCashCents(sponsor)} sponsor · +${skillXp} Skill XP · +${careerXp} Career XP.`,
      };
    };
    if (variant === 'alpha') {
      const { next, note } = run8h(alpha);
      setAlpha(next);
      setAlphaOfflineNote(note);
      setStatusNote(note);
    } else {
      const { next, note } = run8h(gamma.athlete);
      setGamma((prev) => ({ ...prev, athlete: next }));
      setStatusNote(note);
    }
  };

  // Match launchers
  const launchAlphaOrGammaLeague = (isGamma: boolean) => {
    const target = isGamma ? gamma.athlete : alpha;
    const fixture = nextLocalFixture(target);
    const res = playLocalFixture(
      target,
      fixture.id,
      target.lastTickAtMs + 60_000,
      fixture.ordinal,
      plan,
    );
    if (res.error || !res.receipt) {
      setStatusNote(res.error ?? 'Tap Free Warm-Up / Refresh before playing.');
      return;
    }
    const nextWithTick = { ...res.state, lastTickAtMs: target.lastTickAtMs + 60_000 };
    if (isGamma) setGamma((prev) => ({ ...prev, athlete: nextWithTick }));
    else setAlpha(nextWithTick);
    setLiveMatch({
      match: res.receipt.match,
      receipt: res.receipt,
      rivalAxes: { ...fixture.axes },
      athleteAxes: { ...target.axes },
      title: `${fixture.name} · vs ${fixture.rival}`,
    });
  };

  const launchGammaExhibition = () => {
    const res = playBoundedExhibition(gamma, plan);
    if (res.error || !res.receipt) {
      setStatusNote(res.error ?? 'Cannot start exhibition.');
      return;
    }
    setGamma(res.state);
    setLiveMatch({
      match: res.receipt.match,
      rivalAxes: { power: 6, agility: 6, control: 6 },
      athleteAxes: { ...gamma.athlete.axes },
      title: `Bounded Exhibition · vs ${res.receipt.rivalName}`,
    });
    setStatusNote(
      `Exhibition vs ${res.receipt.rivalName}: ${res.receipt.won ? 'Won' : 'Lost'} ${res.receipt.scoreLine} · +${formatCashCents(res.receipt.cashCents)} · +${res.receipt.xp} XP`,
    );
  };

  const launchBetaOrdinary = (watchLive: boolean) => {
    const rival = nextOrdinaryRival(beta);
    const { state, entry } = runOrdinaryFrontierEncounter(beta, plan, false);
    setBeta(state);
    setStatusNote(
      `Ordinary set vs ${entry.rivalName}: ${entry.won ? 'Won' : 'Lost'} ${entry.scoreLine} · +${formatCashCents(entry.cashCents)} · +${entry.xp} XP`,
    );
    if (watchLive) {
      setLiveMatch({
        match: entry.match,
        rivalAxes: { ...rival.axes },
        athleteAxes: { ...beta.athlete.axes },
        title: `${currentFrontier(beta).name} · vs ${entry.rivalName}`,
      });
    }
  };

  const launchBetaChampion = () => {
    const f = currentFrontier(beta);
    const res = runFrontierChampionEncounter(beta, plan);
    if (res.error || !res.entry) {
      setStatusNote(res.error ?? 'Not eligible for champion challenge yet.');
      return;
    }
    setBeta(res.state);
    const entry = res.entry;
    setStatusNote(
      entry.won
        ? entry.frontierAdvanced
          ? `CHAMPION DEFEATED! Beat ${entry.rivalName} ${entry.scoreLine} (+${formatCashCents(entry.cashCents)}) — Advanced to ${currentFrontier(res.state).name}!`
          : `ARENA CHAMPION! Beat ${entry.rivalName} ${entry.scoreLine} (+${formatCashCents(entry.cashCents)})!`
        : `Defeated by ${entry.rivalName} (${entry.scoreLine}). Earned ${formatCashCents(entry.cashCents)} appearance purse — tune gear, allocate attributes, or adjust partner & rematch!`,
    );
    setLiveMatch({
      match: entry.match,
      rivalAxes: { ...f.champion.axes },
      athleteAxes: { ...beta.athlete.axes },
      title: `Frontier Champion · vs ${f.champion.name}`,
      isChampion: true,
    });
  };

  // Full animated PracticeMatchView overlay using original Padel court presentation
  if (liveMatch) {
    const rivalProf = getRivalProfile(liveMatch.match.opponentName, liveMatch.rivalAxes);
    const playbook =
      liveMatch.match.winner !== 'player_pair'
        ? diagnoseMatchDefeat(
            liveMatch.athleteForPlaybook ?? activeAthlete,
            liveMatch.match,
            liveMatch.rivalAxes,
          )
        : undefined;
    return (
      <div className="min-h-[100dvh] w-full bg-[var(--padel-backdrop)] text-[var(--padel-paper)] flex justify-center">
        <div className="w-full max-w-[460px] min-h-[100dvh] bg-[var(--padel-ink)] flex flex-col p-3 gap-2 shadow-[0_0_60px_rgba(0,0,0,0.65)]">
          <div className="flex items-center justify-between text-xs text-[var(--padel-muted)] border-b border-[var(--padel-line-soft)] pb-2">
            <span className="font-semibold text-[#F7D496] truncate">{liveMatch.title}</span>
            <span>Sandbox · No Save Write</span>
          </div>
          <PracticeMatchView
            match={liveMatch.match}
            kitStage={Math.min(3, Math.floor(activeAthlete.careerLevel / 3))}
            reducedMotion={false}
            receipt={liveMatch.receipt}
            athleteAxes={liveMatch.athleteAxes}
            rivalAxes={liveMatch.rivalAxes}
            rivalProfile={rivalProf}
            comebackPlaybook={playbook}
            onClose={() => setLiveMatch(null)}
          />
        </div>
      </div>
    );
  }

  const frontier = currentFrontier(beta);
  const nextOrd = nextOrdinaryRival(beta);
  const champEligibility = canChallengeFrontierChampion(beta);
  const alphaFixture = nextLocalFixture(alpha);
  const gammaFixture = nextLocalFixture(gamma.athlete);
  const gammaExhLeft = remainingExhibitions(gamma);

  return (
    <div
      className="min-h-[100dvh] w-full bg-[var(--padel-backdrop)] text-[var(--padel-paper)] flex justify-center"
      data-testid="w181-comparison-lab"
    >
      <div className="w-full max-w-[460px] min-h-[100dvh] bg-[var(--padel-ink)] flex flex-col shadow-[0_0_60px_rgba(0,0,0,0.65)]">
        {/* Clean 3-Zone Top Bar */}
        <header className="px-3.5 py-2.5 border-b border-[var(--padel-line-soft)] flex items-center justify-between gap-2 bg-[#14171D]">
          <button
            type="button"
            data-testid="w181-exit-lab"
            onClick={onExit}
            className="min-h-[40px] px-2.5 rounded-lg padel-control text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back</span>
          </button>
          <div className="text-center min-w-0">
            <div className="text-xs font-extrabold text-[var(--padel-paper)] truncate">
              W19 Variant Comparison
            </div>
            <div className="text-[11px] text-[#62BF94] truncate">
              Isolated Sandbox · Save Untouched
            </div>
          </div>
          <button
            type="button"
            onClick={() => (variant === 'delta' ? loadDeltaScenario(deltaScenarioId) : loadScenario(scenarioId))}
            aria-label="Reset current scenario"
            className="min-h-[40px] px-2.5 rounded-lg padel-control text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </header>

        <main className="flex-1 px-3.5 py-3 flex flex-col gap-3 overflow-y-auto">
          {/* Neutral 4-Variant Switcher */}
          <section className="flex flex-col gap-2">
            <div
              role="tablist"
              aria-label="Gameplay comparison variants"
              className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#101318] border border-[var(--padel-line-soft)]"
            >
              {(
                [
                  ['alpha', 'Alpha', 'w181-variant-alpha'],
                  ['beta', 'Beta', 'w181-variant-beta'],
                  ['gamma', 'Gamma', 'w181-variant-gamma'],
                  ['delta', 'Delta', 'w19-variant-delta'],
                ] as const
              ).map(([id, label, testId]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  data-testid={testId}
                  aria-selected={variant === id}
                  onClick={() => {
                    setBeta((prev) => stopAutoBlock(prev));
                    setVariant(id);
                    setStatusNote(null);
                  }}
                  className={`min-h-[40px] px-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                    variant === id
                      ? 'bg-[#E8A449] text-[#14131A]'
                      : 'text-[var(--padel-muted)] hover:text-[var(--padel-paper)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Equivalent Scenario Selector */}
            {variant === 'delta' ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="w19-delta-scenario-select" className="text-xs font-semibold text-[var(--padel-muted)] shrink-0">
                    Scenario
                  </label>
                  <select
                    id="w19-delta-scenario-select"
                    data-testid="w19-delta-scenario-select"
                    value={deltaScenarioId}
                    onChange={(e) => loadDeltaScenario(e.target.value as DeltaScenarioId)}
                    className="flex-1 min-h-[40px] px-2.5 rounded-lg padel-control text-xs font-semibold text-[var(--padel-paper)] bg-[#171B22]"
                  >
                    {W19_SCENARIOS.map((sc) => (
                      <option key={sc.id} value={sc.id}>
                        {sc.label}
                      </option>
                    ))}
                  </select>
                </div>
                <p className="text-[11px] text-[var(--padel-muted)] leading-snug">
                  {(W19_SCENARIOS.find((s) => s.id === deltaScenarioId) ?? W19_SCENARIOS[0]!).shortHint}
                </p>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="w181-scenario-select" className="text-xs font-semibold text-[var(--padel-muted)] shrink-0">
                    Scenario
                  </label>
                  <select
                    id="w181-scenario-select"
                    data-testid="w181-scenario-select"
                    value={scenarioId}
                    onChange={(e) => loadScenario(e.target.value as ScenarioId)}
                    className="flex-1 min-h-[40px] px-2.5 rounded-lg padel-control text-xs font-semibold text-[var(--padel-paper)] bg-[#171B22]"
                  >
                    {W181_SCENARIOS.map((sc) => (
                      <option key={sc.id} value={sc.id}>
                        {sc.label}
                      </option>
                    ))}
                  </select>
                </div>
                <p className="text-[11px] text-[var(--padel-muted)] leading-snug">
                  {scenarioDef.summary}
                </p>
              </>
            )}
          </section>

          {variant === 'delta' ? (
            <DeltaExperiencePanel
              state={delta}
              onChange={setDelta}
              plan={plan}
              onPlanChange={setPlan}
              onLaunchLiveMatch={(payload) => {
                setLiveMatch({
                  match: payload.receipt.match,
                  rivalAxes: payload.rivalAxes,
                  athleteAxes: payload.athleteAxes,
                  athleteForPlaybook: payload.athleteAdapter,
                  title: payload.title,
                  isChampion: payload.receipt.isChampion,
                });
              }}
            />
          ) : (
            <>
              {/* Compact Athlete Telemetry Bar (Unboxed Metadata, Tabular Numerals) */}
              <section className="rounded-xl padel-panel border px-3 py-2.5 flex flex-col gap-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <div className="text-sm font-bold text-[var(--padel-paper)] truncate">
                    {activeAthlete.athleteName} · Lv {activeAthlete.careerLevel}
                  </div>
                  <div className="text-sm font-bold font-mono tabular-nums text-[#F4C87A] shrink-0" data-testid="w181-cash">
                    {formatCashCents(activeAthlete.economy.cashCents)}
                  </div>
                </div>
                <div className="text-[11px] font-mono tabular-nums text-[var(--padel-muted)] flex flex-wrap gap-x-2 gap-y-0.5">
                  <span>PWR {activeAthlete.axes.power}</span>
                  <span>·</span>
                  <span>AGI {activeAthlete.axes.agility}</span>
                  <span>·</span>
                  <span>CTL {activeAthlete.axes.control}</span>
                  {activeAthlete.unspentAxisPoints > 0 && (
                    <span className="text-[#62BF94] font-semibold">
                      (+{activeAthlete.unspentAxisPoints} pt ready)
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-[var(--padel-muted)] truncate">
                  {activeRacket?.name} · {tuningClass.label} Lv {tuningLv}/{tuningMax} · {partnerDef.name.split(' ')[0]} ({partnerGrowth.rankLabel})
                </div>
              </section>

              {/* Status Feedback Line */}
              {statusNote && (
                <div
                  role="status"
                  data-testid="w181-status-note"
                  className="rounded-xl bg-[#18221E] border border-[#62BF94]/40 px-3 py-2 text-xs text-[#E8F4EE] leading-snug"
                >
                  {statusNote}
                </div>
              )}

              {/* Action Sub-Tabs */}
              <div className="grid grid-cols-3 gap-1 border-b border-[var(--padel-line-soft)] pb-2">
                {(
                  [
                    ['play', 'Court Loop'],
                    ['upgrade', 'Gear & Stats'],
                    ['pair', 'Pair & Prep'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    data-testid={`w181-subtab-${id}`}
                    onClick={() => setActiveTab(id)}
                    className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
                      activeTab === id
                        ? 'bg-[#222833] text-[#F7D496] border border-[#E8A449]/45'
                        : 'text-[var(--padel-muted)] hover:text-[var(--padel-paper)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

          {/* COURT LOOP PANEL */}
          {activeTab === 'play' && variant === 'beta' && (
            <section className="flex flex-col gap-3" data-testid="w181-beta-panel">
              {/* Frontier Ladder Progress */}
              <div className="rounded-xl padel-panel border p-3 flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-[#F7D496]">{frontier.name}</div>
                    <div className="text-[11px] text-[var(--padel-muted)]">{frontier.subtitle}</div>
                  </div>
                  <span className="text-[11px] font-mono tabular-nums text-[#62BF94] shrink-0">
                    {beta.frontierIndex + 1}/{FRONTIERS.length}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5 pt-0.5">
                  {FRONTIERS.map((f) => {
                    const cleared = f.index <= beta.highestClearedFrontier;
                    const active = f.index === beta.frontierIndex;
                    return (
                      <div
                        key={f.id}
                        className={`h-1.5 rounded-full ${
                          cleared ? 'bg-[#62BF94]' : active ? 'bg-[#E8A449]' : 'bg-[#252B36]'
                        }`}
                        title={f.name}
                      />
                    );
                  })}
                </div>
                <div className="flex items-center justify-between text-[11px] text-[var(--padel-muted)] pt-1">
                  <span>Income calibration</span>
                  <div className="flex items-center gap-1">
                    {([0.35, 0.85, 1.0, 1.25] as IncomeCalibration[]).map((cal) => (
                      <button
                        key={cal}
                        type="button"
                        onClick={() => setBeta((prev) => ({ ...prev, incomeCalibration: cal }))}
                        className={`px-1.5 py-0.5 rounded text-[11px] font-mono tabular-nums ${
                          beta.incomeCalibration === cal
                            ? 'bg-[#E8A449] text-[#14131A] font-bold'
                            : 'bg-[#1D222B] text-[var(--padel-muted)]'
                        }`}
                      >
                        {cal === 0.35 ? '0.35× Eq-Time' : cal === 1.0 ? '1.0×' : `${cal}×`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Ordinary Frontier Encounters (Bounded Auto or Manual) */}
              <div className="rounded-xl padel-panel border p-3 flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-[var(--padel-paper)]">
                      Ordinary Frontier Sets · Next: {nextOrd.name}
                    </div>
                    <div className="text-[11px] text-[var(--padel-muted)] font-mono tabular-nums">
                      {nextOrd.style} · PWR {nextOrd.axes.power} / AGI {nextOrd.axes.agility} / CTL {nextOrd.axes.control}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    data-testid="w181-beta-run-ordinary"
                    onClick={() => launchBetaOrdinary(false)}
                    className="min-h-[44px] rounded-xl padel-control px-3 text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <Swords className="w-3.5 h-3.5 text-[#7AB8EC]" aria-hidden="true" />
                    <span>Play 1 Set</span>
                  </button>
                  <button
                    type="button"
                    data-testid="w181-beta-toggle-auto"
                    onClick={() =>
                      setBeta((prev) =>
                        prev.autoBlockRemaining > 0
                          ? stopAutoBlock(prev)
                          : startBoundedAutoBlock(prev, MAX_AUTO_ORDINARY_BLOCK),
                      )
                    }
                    className={`min-h-[44px] rounded-xl px-3 text-xs font-bold inline-flex items-center justify-center gap-1.5 ${
                      beta.autoBlockRemaining > 0 ? 'padel-cta-gold' : 'padel-control'
                    }`}
                  >
                    {beta.autoBlockRemaining > 0 ? (
                      <>
                        <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Stop Auto ({beta.autoBlockRemaining})</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 text-[#62BF94]" aria-hidden="true" />
                        <span>Auto 6 Sets</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-[11px] text-[var(--padel-muted)] leading-snug">
                  Real match engine every set · Bounded auto stops at 6 sets and never challenges the Champion automatically.
                </p>
              </div>

              {/* Deliberate Frontier Champion Boss Card */}
              <div className="rounded-xl padel-panel border border-[#E8A449]/40 p-3 flex flex-col gap-2.5">
                <div className="flex items-center gap-2.5">
                  <RivalPairPortrait
                    profile={getRivalProfile(frontier.champion.name, frontier.champion.axes)}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-bold text-[#FFF4E4] truncate">
                        {frontier.champion.name}
                      </span>
                      <span className="text-xs font-mono tabular-nums font-bold text-[#F4C87A] shrink-0">
                        {formatCashCents(Math.round((frontier.championWinCents * beta.incomeCalibration) / 100) * 100)}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#E5DACB] truncate">{frontier.champion.style}</div>
                    <div className="text-[11px] font-mono tabular-nums text-[var(--padel-muted)]">
                      PWR {frontier.champion.axes.power} / AGI {frontier.champion.axes.agility} / CTL {frontier.champion.axes.control} · Wins at frontier: {beta.ordinaryWinsAtFrontier}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  data-testid="w181-beta-challenge-champion"
                  disabled={!champEligibility.allowed}
                  onClick={launchBetaChampion}
                  className="w-full min-h-[48px] rounded-xl padel-cta-gold text-sm font-extrabold disabled:opacity-45 inline-flex items-center justify-center gap-2"
                >
                  <Crown className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {beta.championAttemptsAtFrontier > 0
                      ? `Rematch ${frontier.champion.name}`
                      : `Challenge ${frontier.champion.name}`}
                  </span>
                </button>
                {!champEligibility.allowed && (
                  <p className="text-[11px] text-[#F7D496]">{champEligibility.reason}</p>
                )}
              </div>

              {/* Simulated 8h Return */}
              <button
                type="button"
                data-testid="w181-simulate-8h"
                onClick={handleSimulate8hReturn}
                className="min-h-[44px] rounded-xl padel-control px-3 text-xs font-semibold inline-flex items-center justify-center gap-2"
              >
                <Clock className="w-3.5 h-3.5 text-[#7AB8EC]" aria-hidden="true" />
                <span>Simulate 8h Passive Return (Instant · Max 8 Ordinary Sets)</span>
              </button>

              {beta.lastOfflineReturn && (
                <div className="rounded-xl padel-inset border p-2.5 text-[11px] text-[#D8E5DF] leading-snug">
                  Last 8h return ({beta.lastOfflineReturn.frontierName}): {beta.lastOfflineReturn.wins}W-{beta.lastOfflineReturn.losses}L · +{formatCashCents(beta.lastOfflineReturn.cashCents)} · +{beta.lastOfflineReturn.xp} XP
                </div>
              )}

              {/* Recent Settled Encounter Feed */}
              {beta.lastLog.length > 0 && (
                <div className="flex flex-col gap-1 pt-1">
                  <div className="text-[11px] font-semibold text-[var(--padel-muted)]">
                    Recent Settled Encounters
                  </div>
                  {beta.lastLog.slice(0, 4).map((e: BattlerEncounterLog) => (
                    <div
                      key={e.id}
                      className="flex items-center justify-between text-[11px] font-mono tabular-nums py-1 border-b border-[var(--padel-line-soft)]/50"
                    >
                      <span className="truncate pr-2">
                        {e.kind === 'champion' ? '[Boss] ' : e.kind === 'offline_ordinary' ? '[8h] ' : ''}
                        {e.rivalName} ({e.won ? 'W' : 'L'} {e.scoreLine})
                      </span>
                      <span className="text-[#F4C87A] shrink-0">
                        +{formatCashCents(e.cashCents)} · +{e.xp}xp
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* VARIANT ALPHA & GAMMA COURT LOOP */}
          {activeTab === 'play' && (variant === 'alpha' || variant === 'gamma') && (
            <section className="flex flex-col gap-3" data-testid={`w181-${variant}-panel`}>
              {(() => {
                const target = variant === 'alpha' ? alpha : gamma.athlete;
                const fix = variant === 'alpha' ? alphaFixture : gammaFixture;
                const comp = competitionProgress(target);
                const prof = getRivalProfile(fix.rival, fix.axes);
                return (
                  <>
                    <div className="rounded-xl padel-panel border p-3 flex flex-col gap-2.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold text-[#62BF94]">
                            {comp.tier.name} · Season {leagueSeason(target)}
                          </div>
                          <div className="text-[11px] text-[var(--padel-muted)] font-mono tabular-nums">
                            {target.league.totalWins}W / {target.league.totalPlayed} played · Rating {target.league.rating}
                          </div>
                        </div>
                        <span className="text-xs font-mono tabular-nums font-bold text-[#F4C87A]">
                          Win {formatCashCents(fix.prizeCents)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <RivalPairPortrait profile={prof} size="md" />
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-bold text-[#FFF4E4] truncate">{fix.rival}</div>
                          <div className="text-[11px] text-[#E5DACB] truncate">
                            {prof.styleLabel} · {fix.name}
                          </div>
                          <div className="text-[11px] font-mono tabular-nums text-[var(--padel-muted)]">
                            PWR {fix.axes.power} / AGI {fix.axes.agility} / CTL {fix.axes.control} · Appearance {formatCashCents(fix.appearanceCents)}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        data-testid={`w181-${variant}-play-league`}
                        onClick={() => launchAlphaOrGammaLeague(variant === 'gamma')}
                        className="w-full min-h-[48px] rounded-xl padel-cta-emerald text-sm font-extrabold inline-flex items-center justify-center gap-2"
                      >
                        <Sparkles className="w-4 h-4" aria-hidden="true" />
                        <span>Play League Match · Live Court</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleFreeRefresh}
                        className="min-h-[40px] rounded-xl padel-control text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                      >
                        <Shield className="w-3.5 h-3.5 text-[#62BF94]" aria-hidden="true" />
                        <span>Free Warm-Up &amp; Refresh ({target.readiness.energy}% Energy)</span>
                      </button>
                    </div>

                    {/* Variant Gamma Optional Bounded Exhibition Pack */}
                    {variant === 'gamma' && (
                      <div className="rounded-xl padel-panel border border-[#7AB8EC]/35 p-3 flex flex-col gap-2">
                        <div className="flex items-baseline justify-between gap-2">
                          <div className="text-xs font-bold text-[#7AB8EC]">
                            Bounded Exhibition Pack
                          </div>
                          <span className="text-[11px] font-mono tabular-nums text-[var(--padel-muted)]">
                            {gammaExhLeft}/{MAX_EXHIBITIONS_PER_SEASON} left this season
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--padel-muted)] leading-snug">
                          Optional relaxed exhibition sets paying 65% tier purse &amp; XP. Never advances league standings automatically.
                        </p>
                        <button
                          type="button"
                          data-testid="w181-gamma-play-exhibition"
                          disabled={gammaExhLeft <= 0}
                          onClick={launchGammaExhibition}
                          className="w-full min-h-[44px] rounded-xl padel-cta-gold text-xs font-extrabold disabled:opacity-45"
                        >
                          Play Bounded Exhibition ({gammaExhLeft} remaining)
                        </button>
                      </div>
                    )}

                    {/* Instant Simulated 8h Return */}
                    <button
                      type="button"
                      data-testid="w181-simulate-8h"
                      onClick={handleSimulate8hReturn}
                      className="min-h-[44px] rounded-xl padel-control px-3 text-xs font-semibold inline-flex items-center justify-center gap-2"
                    >
                      <Clock className="w-3.5 h-3.5 text-[#E8A449]" aria-hidden="true" />
                      <span>Simulate 8h Return (Sponsor + 4h Coach Camp)</span>
                    </button>

                    {alphaOfflineNote && variant === 'alpha' && (
                      <div className="rounded-xl padel-inset border p-2.5 text-[11px] text-[#D8E5DF] leading-snug">
                        {alphaOfflineNote}
                      </div>
                    )}
                  </>
                );
              })()}
            </section>
          )}

          {/* GEAR & STATS PANEL */}
          {activeTab === 'upgrade' && (
            <section className="flex flex-col gap-3" data-testid="w181-upgrade-panel">
              {/* Active Racket Tuning Workshop */}
              <div className="rounded-xl padel-panel border p-3 flex flex-col gap-2.5">
                <div className="flex items-center gap-2.5">
                  <RacketThumbnail style={activeRacket?.racketSpecs?.visualStyle ?? 'starter'} size={44} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-[var(--padel-paper)] truncate">
                      {activeRacket?.name}
                    </div>
                    <div className="text-[11px] text-[#F7D496] font-mono tabular-nums">
                      {tuningClass.label} · Lv {tuningLv}/{tuningMax}
                      {tuningClass.nextMilestoneLabel ? ` · Next: ${tuningClass.nextMilestoneLabel} (Lv ${tuningClass.nextMilestoneLevel})` : ' · Maxed'}
                    </div>
                  </div>
                </div>
                <p className="text-[11px] text-[var(--padel-muted)] leading-snug">
                  {tuningClass.traitSummary}
                </p>
                <button
                  type="button"
                  data-testid="w181-tune-active-racket"
                  disabled={!canTuneActive.allowed}
                  onClick={() => handleTune(activeRacketId)}
                  className="w-full min-h-[44px] rounded-xl padel-cta-gold text-xs font-extrabold disabled:opacity-45 inline-flex items-center justify-center gap-1.5"
                >
                  <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {tuningNextCost !== null
                      ? `Tune to Lv ${tuningLv + 1} · ${formatCashCents(tuningNextCost)}`
                      : 'Maximum Tuning Reached'}
                  </span>
                </button>
              </div>

              {/* Specialized Racket Families */}
              <div className="flex flex-col gap-1.5">
                <div className="text-[11px] font-semibold text-[var(--padel-muted)]">
                  Specialized Racket Families (Workshop Mastery 25% Catch-Up Discount)
                </div>
                {SPECIALIZED_RACKETS.map((rid) => {
                  const item = EQUIPMENT_CATALOG[rid]!;
                  const owned = activeAthlete.ownedItemIds.includes(rid);
                  const equipped = activeRacketId === rid;
                  const lv = getRacketTuningLevel(activeAthlete, rid);
                  return (
                    <div
                      key={rid}
                      className="rounded-xl padel-panel border px-3 py-2 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <RacketThumbnail style={item.racketSpecs?.visualStyle ?? 'starter'} size={32} />
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">{item.name}</div>
                          <div className="text-[11px] text-[var(--padel-muted)] font-mono tabular-nums">
                            {owned ? `${getRacketClassInfo(rid, lv).label} · Lv ${lv}/10` : formatCashCents(item.priceCents)}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={equipped}
                        onClick={() => handleBuyOrEquipRacket(rid)}
                        className="min-h-[38px] px-3 rounded-lg padel-control text-xs font-bold shrink-0 disabled:opacity-50"
                      >
                        {equipped ? 'Equipped' : owned ? 'Equip' : `Buy ${formatCashCents(item.priceCents)}`}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Attribute Allocation */}
              <div className="rounded-xl padel-panel border p-3 flex flex-col gap-2">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-bold">Athlete Attributes</span>
                  <span className="text-xs font-mono tabular-nums text-[#62BF94]">
                    {activeAthlete.unspentAxisPoints} pt available
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(['power', 'agility', 'control'] as PrimaryAxisId[]).map((axis) => (
                    <button
                      key={axis}
                      type="button"
                      disabled={activeAthlete.unspentAxisPoints <= 0}
                      onClick={() => handleSpendAxis(axis)}
                      className="min-h-[44px] rounded-xl padel-control px-2 py-1.5 text-xs font-bold disabled:opacity-45 flex flex-col items-center justify-center"
                    >
                      <span className="capitalize">{axis}</span>
                      <span className="font-mono tabular-nums text-[#F7D496]">
                        {activeAthlete.axes[axis]} {activeAthlete.unspentAxisPoints > 0 ? '→ +1' : ''}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* PAIR & GAME PLAN PANEL */}
          {activeTab === 'pair' && (
            <section className="flex flex-col gap-3" data-testid="w181-pair-panel">
              <div className="rounded-xl padel-panel border p-3 flex flex-col gap-2">
                <div className="text-xs font-bold inline-flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#E8A449]" aria-hidden="true" />
                  <span>Game Plan &amp; Court Side</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {PLANS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPlan(p.id)}
                      className={`min-h-[40px] rounded-lg text-xs font-bold ${
                        plan === p.id ? 'bg-[#E8A449] text-[#14131A]' : 'padel-control'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  {(['left', 'right'] as const).map((side) => (
                    <button
                      key={side}
                      type="button"
                      onClick={() => handleSideToggle(side)}
                      className={`min-h-[40px] rounded-lg text-xs font-bold ${
                        activeAthlete.preferredSide === side
                          ? 'bg-[#62BF94] text-[#14131A]'
                          : 'padel-control'
                      }`}
                    >
                      {side === 'left' ? 'Left · Revés' : 'Right · Drive'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <div className="text-[11px] font-semibold text-[var(--padel-muted)]">
                  Doubles Partners (Earned Synergy Growth)
                </div>
                {Object.values(PARTNERS_CATALOG).map((p) => {
                  const g = getPartnerGrowth(activeAthlete, p.id);
                  const selected = activeAthlete.selectedPartnerId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelectPartner(p.id)}
                      className={`rounded-xl padel-panel border p-3 text-left flex items-center justify-between gap-2 ${
                        selected ? 'border-[#62BF94]/70' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">
                          {p.name} · {g.rankLabel} (Rank {g.rank}/4)
                        </div>
                        <div className="text-[11px] font-mono tabular-nums text-[var(--padel-muted)]">
                          PWR {g.effectiveAxes.power} · AGI {g.effectiveAxes.agility} · CTL {g.effectiveAxes.control} · Chem {g.chemistry}/100
                        </div>
                      </div>
                      <span className="text-xs font-bold text-[#62BF94] shrink-0">
                        {selected ? 'Paired' : 'Select'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
