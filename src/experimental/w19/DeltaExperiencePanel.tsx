/**
 * W19.B / W19.D — Playable Variant Delta Mobile-First Vertical Slice UI.
 *
 * Reuses original Padel: Road to Glory pixel-art rooms, court, NPC portraits,
 * rival portraits, racket artwork, and live PracticeMatchView without ever
 * writing to canonical saves.
 */

import {
  Award,
  Check,
  Clock,
  Coins,
  Crown,
  Flame,
  Home,
  Lock,
  RotateCcw,
  Sparkles,
  Swords,
  Users,
  Wrench,
  Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { formatCashCents } from '../../core/economy/ledger';
import type { MatchPlan } from '../../core/match/rallyTrace';
import { getRivalProfile } from '../../core/match/rivalProfiles';
import type { PrimaryAxisId } from '../../core/types';
import { NpcPortrait } from '../../ui/components/NpcPortrait';
import { RacketThumbnail } from '../../ui/components/RacketThumbnail';
import { RivalPairPortrait } from '../../ui/components/RivalPairPortrait';
import {
  advanceDeltaClock,
  buildMatchAthleteAdapter,
  canLearnDeltaPerk,
  collectDeltaStipend,
  countDeltaRemainingGoals,
  DELTA_CONTRACTS,
  DELTA_HOME_TIERS,
  DELTA_NARRATIVE_BEATS,
  DELTA_PERKS,
  DELTA_RIVALS,
  DELTA_ROOM_UPGRADES,
  dismissDeltaNarrativeBeat,
  getActiveContract,
  getBaseStatUpgradeXpCost,
  getEffectiveAxes,
  getGearClassInfo,
  getGearEffectiveBonus,
  getGearMaxLevel,
  getTrainingXpPerHour,
  getVaultCapCents,
  getVaultCapHours,
  learnDeltaPerk,
  MICRO_STEPS_PER_LEVEL,
  playDeltaRivalMatch,
  previewGearPurchase,
  promoteGearToTier2,
  purchaseGearSteps,
  respecDeltaPerks,
  setDeltaTrainingFocus,
  signDeltaPartner,
  startHomeMove,
  startRoomUpgrade,
  switchRacketFamily,
  toggleEquipDeltaPerk,
  trainBaseAxisWithXp,
  type DeltaBuyMode,
  type DeltaGearSlot,
  type DeltaMatchReceipt,
  type DeltaRacketFamily,
  type DeltaState,
} from './deltaEngine';

const BUY_MODES: readonly { id: DeltaBuyMode; label: string }[] = [
  { id: '1x', label: '1×' },
  { id: '10x', label: '10×' },
  { id: 'next', label: 'Next' },
  { id: 'max', label: 'Max' },
];

const PLANS: readonly { id: MatchPlan; label: string }[] = [
  { id: 'balanced', label: 'Balanced' },
  { id: 'net_pressure', label: 'Net Press' },
  { id: 'patient_defense', label: 'Deep Defend' },
];

const RACKET_FAMILIES: readonly { id: DeltaRacketFamily; label: string; trait: string }[] = [
  { id: 'light_control', label: 'Control Frame', trait: '+Control & Agility' },
  { id: 'balanced_hybrid', label: 'Hybrid Frame', trait: 'All-Court Balance' },
  { id: 'heavy_power', label: 'Power Frame', trait: '+Power & Smash' },
];

export interface DeltaLaunchMatchPayload {
  readonly receipt: DeltaMatchReceipt;
  readonly rivalAxes: { power: number; agility: number; control: number };
  readonly athleteAxes: { power: number; agility: number; control: number };
  readonly athleteAdapter: ReturnType<typeof buildMatchAthleteAdapter>;
  readonly title: string;
}

export function DeltaExperiencePanel({
  state,
  onChange,
  onLaunchLiveMatch,
  plan,
  onPlanChange,
}: {
  state: DeltaState;
  onChange: (next: DeltaState) => void;
  onLaunchLiveMatch: (payload: DeltaLaunchMatchPayload) => void;
  plan: MatchPlan;
  onPlanChange: (next: MatchPlan) => void;
}) {
  const [subTab, setSubTab] = useState<'court' | 'gear' | 'athlete' | 'home'>('court');
  const [buyMode, setBuyMode] = useState<DeltaBuyMode>('1x');
  const [selectedRivalIdx, setSelectedRivalIdx] = useState<number>(state.unlockedRivalIndex);
  const [toast, setToast] = useState<string | null>(null);

  // Sync selected rival to highest unlocked when scenario resets or rival unlocks
  useEffect(() => {
    setSelectedRivalIdx(state.unlockedRivalIndex);
  }, [state.unlockedRivalIndex, state.createdAtMs]);

  // Real-time 1-second parallel ticker for Continuing Income, Parallel Training XP, and Non-Blocking Timers
  useEffect(() => {
    const id = window.setInterval(() => {
      onChange(advanceDeltaClock(state, 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [state, onChange]);

  const contract = getActiveContract(state);
  const vaultCapCents = getVaultCapCents(state);
  const vaultHours = getVaultCapHours(state);
  const vaultPct = Math.min(100, Math.round((state.vaultedCashCents / Math.max(1, vaultCapCents)) * 100));
  const effAxes = getEffectiveAxes(state);
  const gearBonus = getGearEffectiveBonus(state.baseAxes, state.gear.racket, state.gear.shoes);
  const activeBeat = state.activeBeatId
    ? DELTA_NARRATIVE_BEATS.find((b) => b.id === state.activeBeatId) ?? null
    : null;
  const targetRival = DELTA_RIVALS[Math.min(selectedRivalIdx, state.unlockedRivalIndex)] ?? DELTA_RIVALS[0]!;
  const rivalProfile = getRivalProfile(targetRival.name, targetRival.axes);
  const homeDef = DELTA_HOME_TIERS.find((h) => h.id === state.home) ?? DELTA_HOME_TIERS[0]!;
  const remainingGoals = countDeltaRemainingGoals(state);
  const trainingXpHr = getTrainingXpPerHour(state);

  const flash = (msg: string) => setToast(msg);

  const handleCollectStipend = () => {
    const res = collectDeltaStipend(state);
    onChange(res.state);
    if (res.collectedCents > 0) {
      flash(`Collected ${formatCashCents(res.collectedCents)} from ${contract.title}!`);
    }
  };

  const handleSimulateAbsence = (hours: number) => {
    const next = advanceDeltaClock(state, hours * 3600);
    const addedVault = next.vaultedCashCents - state.vaultedCashCents;
    const addedXp = next.unifiedXp - state.unifiedXp;
    onChange(next);
    flash(
      `Simulated ${hours}h away (cap ${vaultHours}h): +${formatCashCents(addedVault)} in vault${addedXp > 0 ? ` · +${addedXp} parallel Training XP` : ''}.`,
    );
  };

  const handlePlayMatch = () => {
    const adapter = buildMatchAthleteAdapter(state);
    const res = playDeltaRivalMatch(state, targetRival.id, plan);
    if (res.error) {
      flash(res.error);
      return;
    }
    onChange(res.state);
    if (res.receipt.unlockedContractTitle) {
      flash(`Victory! Promoted to ${res.receipt.unlockedContractTitle}!`);
    } else if (res.receipt.won) {
      flash(`Defeated ${targetRival.name} (${res.receipt.scoreLine}) · +${formatCashCents(res.receipt.cashCents)} · +${res.receipt.xpEarned} XP`);
    } else {
      flash(`Lost to ${targetRival.name} (${res.receipt.scoreLine}) · +${formatCashCents(res.receipt.cashCents)} · +${res.receipt.xpEarned} XP — upgrade & rematch!`);
    }
    onLaunchLiveMatch({
      receipt: res.receipt,
      rivalAxes: { ...targetRival.axes },
      athleteAxes: { ...effAxes },
      athleteAdapter: adapter,
      title: `${targetRival.isChampion ? 'Title Match' : targetRival.circuit} · vs ${targetRival.name}`,
    });
  };

  const handleGearBuy = (slot: DeltaGearSlot) => {
    const res = purchaseGearSteps(state, slot, buyMode);
    if (res.error) {
      flash(res.error);
      return;
    }
    onChange(res.state);
    flash(`Invested ${formatCashCents(res.spentCents)} (+${res.stepsBought} steps) in ${slot === 'racket' ? 'Racket' : 'Court Shoes'}.`);
  };

  const handleTrainStat = (axis: PrimaryAxisId) => {
    const res = trainBaseAxisWithXp(state, axis);
    if (res.error) {
      flash(res.error);
      return;
    }
    onChange(res.state);
    flash(`Base ${axis.toUpperCase()} raised to ${res.state.baseAxes[axis]} (-${res.costXp} XP).`);
  };

  const renderGearCard = (slot: DeltaGearSlot) => {
    const track = state.gear[slot];
    const locked = slot === 'shoes' && !state.discovery.shoesUnlocked;
    const classInfo = getGearClassInfo(track);
    const maxLv = getGearMaxLevel(track);
    const preview = previewGearPurchase(state, slot, buyMode);
    const pending = track.pendingClassPromotion;
    const pendingSecLeft = pending ? Math.max(0, Math.ceil((pending.endsAtMs - state.nowMs) / 1000)) : 0;

    if (locked) {
      return (
        <div
          key={slot}
          className="rounded-xl padel-panel border border-dashed border-[var(--padel-line-soft)] p-3 flex items-center gap-3 opacity-80"
        >
          <div className="w-11 h-11 rounded-xl bg-[#1C2830] border border-[var(--padel-line-soft)] flex items-center justify-center shrink-0">
            <Lock className="w-4 h-4 text-[var(--padel-muted)]" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-[var(--padel-paper)]">Court Shoes · Locked Discovery</div>
            <p className="text-[11px] text-[var(--padel-muted)] leading-snug">
              Defeat Nora &amp; Sam to unlock Footwork Shoes (+bounded % Agility amplification).
            </p>
          </div>
        </div>
      );
    }

    return (
      <div
        key={slot}
        data-testid={`w19-delta-gear-${slot}`}
        className="rounded-xl padel-panel border p-3 flex flex-col gap-2.5"
      >
        <div className="flex items-center gap-2.5">
          {slot === 'racket' ? (
            <RacketThumbnail style={track.family} size={46} />
          ) : (
            <div className="w-11 h-11 rounded-xl bg-[#1D353C] border border-[#56C8D8]/35 flex items-center justify-center shrink-0">
              <Zap className="w-5 h-5 text-[#56C8D8]" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-[var(--padel-paper)] truncate">
                {slot === 'racket' ? 'Match Racket' : 'Court Shoes'} · {classInfo.label}
              </span>
              <span className="text-[11px] font-mono font-bold text-[#F4C87A] shrink-0">
                Lv {track.level}/{maxLv}
              </span>
            </div>
            <div className="text-[11px] text-[var(--padel-muted)]">
              {classInfo.tierLabel} ·{' '}
              <span className="text-[#7DE0B3] font-mono">
                {slot === 'racket' ? `+${gearBonus.racketPct}% Frame Amp` : `+${gearBonus.shoesPct}% Agility Amp`}
              </span>
            </div>
          </div>
        </div>

        {/* 5 Micro-investment pips inside current level */}
        <div className="flex items-center gap-1.5">
          {Array.from({ length: MICRO_STEPS_PER_LEVEL }).map((_, idx) => (
            <div
              key={idx}
              className={`h-2 flex-1 rounded-full transition-colors ${
                idx < track.microStep ? 'bg-[#5CD69C]' : 'bg-[#22303A]'
              }`}
            />
          ))}
          <span className="text-[10px] font-mono text-[var(--padel-muted)] ml-1 shrink-0">
            {track.microStep}/{MICRO_STEPS_PER_LEVEL}
          </span>
        </div>

        {/* Non-blocking Workshop Timer Banner (gear remains 100% usable!) */}
        {pending ? (
          <div
            data-testid={`w19-delta-workshop-${slot}`}
            className="rounded-lg bg-[#272017] border border-[#F4C87A]/40 px-2.5 py-2 flex items-center justify-between gap-2 text-xs"
          >
            <div className="min-w-0">
              <div className="font-bold text-[#F4C87A]">
                Promoting to {pending.targetClassLabel} Class ({pendingSecLeft}s)
              </div>
              <div className="text-[10px] text-[var(--padel-muted)]">
                Non-blocking — current gear stays playable in matches!
              </div>
            </div>
            <Clock className="w-4 h-4 text-[#F4C87A] shrink-0 animate-pulse" />
          </div>
        ) : (
          <button
            type="button"
            data-testid={`w19-delta-buy-${slot}`}
            disabled={preview.steps === 0}
            onClick={() => handleGearBuy(slot)}
            className="w-full min-h-[44px] rounded-xl padel-cta-gold text-xs font-extrabold disabled:opacity-45 inline-flex items-center justify-center gap-1.5"
          >
            <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {preview.steps > 0
                ? preview.triggersMilestone && preview.targetClassLabel
                  ? `Promote to ${preview.targetClassLabel} (Lv ${preview.targetLevel}) · ${formatCashCents(preview.totalCostCents)}${preview.workshopSec > 0 ? ` · ${preview.workshopSec}s` : ''}`
                  : `Tune +${preview.steps} step${preview.steps > 1 ? 's' : ''} (${buyMode.toUpperCase()}) · ${formatCashCents(preview.totalCostCents)}`
                : track.level >= maxLv
                  ? 'Max Tier Level Reached'
                  : 'Collect Stipend or Win a Match to Tune'}
            </span>
          </button>
        )}

        {/* Racket frame family switcher (preserves earned level!) */}
        {slot === 'racket' && (
          <div className="grid grid-cols-3 gap-1.5 pt-0.5">
            {RACKET_FAMILIES.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => onChange(switchRacketFamily(state, f.id))}
                className={`rounded-lg px-2 py-1.5 text-[10px] font-bold border transition-colors ${
                  track.family === f.id
                    ? 'bg-[#213B33] border-[#5CD69C]/60 text-[#7DE0B3]'
                    : 'bg-[#131C22] border-[var(--padel-line-soft)] text-[var(--padel-muted)]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}

        {/* Renewable Tier II Carbon Promotion (Zero prestige reset!) */}
        {state.discovery.tier2GearUnlocked && track.tier === 1 && (
          <button
            type="button"
            disabled={track.level < 10}
            onClick={() => {
              const res = promoteGearToTier2(state, slot);
              if (res.error) flash(res.error);
              else {
                onChange(res.state);
                flash(`Entered Tier II Carbon ${slot === 'racket' ? 'Racket' : 'Shoes'}! All stats & achievements kept.`);
              }
            }}
            className="w-full min-h-[38px] rounded-lg bg-[#1A2D38] border border-[#56C8D8]/45 text-[11px] font-bold text-[#95E4F0] disabled:opacity-45"
          >
            Advance to Tier II Carbon Pro (No Reset · Req Lv 10)
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-3" data-testid="w19-delta-root">
      {/* Compact Athlete & Simple 3-Resource Strip (Cash · Unified XP · Active Stipend) */}
      <div className="rounded-xl padel-panel border px-3 py-2.5 flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <NpcPortrait portraitKey="athlete" alt={state.athleteName} size={36} />
            <div className="min-w-0">
              <div className="text-sm font-bold text-[var(--padel-paper)] truncate">
                {state.athleteName} · {contract.title}
              </div>
              <div className="text-[11px] text-[var(--padel-muted)] font-mono tabular-nums">
                PWR {effAxes.power} · AGI {effAxes.agility} · CTL {effAxes.control} ·{' '}
                <span className="text-[#7DE0B3]">Form: {state.matchForm}</span>
              </div>
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-sm font-bold font-mono tabular-nums text-[#F4C87A]" data-testid="w19-delta-cash">
              {formatCashCents(state.ledger.cashCents)}
            </div>
            <div className="text-[11px] font-mono tabular-nums text-[#7DE0B3]" data-testid="w19-delta-xp">
              {state.unifiedXp} XP
            </div>
          </div>
        </div>
        {/* Equipped perk visual signature badges */}
        {state.equippedPerkIds.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {state.equippedPerkIds.map((pid) => {
              const p = DELTA_PERKS.find((x) => x.id === pid)!;
              return (
                <span
                  key={pid}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold bg-[#142028] border"
                  style={{ borderColor: `${p.signatureColor}66`, color: p.signatureColor }}
                >
                  <Flame className="w-3 h-3" />
                  {p.name}
                </span>
              );
            })}
          </div>
        )}
      </div>

      {/* Transient Feedback Banner */}
      {toast && (
        <div
          data-testid="w19-delta-toast"
          className="rounded-xl bg-[#1A2A24] border border-[#5CD69C]/35 px-3 py-2 text-xs text-[#C6F2DC] leading-snug"
        >
          {toast}
        </div>
      )}

      {/* Lightweight Skippable Narrative Chapter Beat */}
      {activeBeat && (
        <div
          data-testid="w19-delta-narrative-beat"
          className="rounded-xl bg-[#1E1B2A] border border-[#F4C87A]/45 p-3 flex flex-col gap-2"
        >
          <div className="flex items-start gap-2.5">
            <NpcPortrait portraitKey={activeBeat.portraitKey} alt={activeBeat.speaker} size={44} />
            <div className="min-w-0 flex-1">
              <div className="text-[10px] uppercase tracking-wider font-bold text-[#F4C87A]">
                Chapter {activeBeat.chapter} · {activeBeat.speaker}
              </div>
              <div className="text-sm font-bold text-[var(--padel-paper)] leading-tight">
                {activeBeat.title}
              </div>
              <p className="text-xs text-[var(--padel-paper)]/85 leading-snug mt-1">
                {activeBeat.body}
              </p>
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
            <span className="text-[11px] font-semibold text-[#7DE0B3] truncate">{activeBeat.rewardNote}</span>
            <button
              type="button"
              data-testid="w19-delta-dismiss-beat"
              onClick={() => onChange(dismissDeltaNarrativeBeat(state))}
              className="min-h-[34px] px-3 rounded-lg bg-[#F4C87A] text-[#171C20] text-xs font-extrabold shrink-0"
            >
              Got it
            </button>
          </div>
        </div>
      )}

      {/* 4 Clean Sub-Tabs */}
      <div className="grid grid-cols-4 gap-1 rounded-xl bg-[#0F171C] p-1 border border-[var(--padel-line-soft)]">
        {(
          [
            { id: 'court', label: 'Court', icon: Swords },
            { id: 'gear', label: 'Gear', icon: Wrench },
            { id: 'athlete', label: 'Athlete', icon: Sparkles },
            { id: 'home', label: 'Home & Pair', icon: Home },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            data-testid={`w19-delta-tab-${id}`}
            onClick={() => setSubTab(id)}
            className={`min-h-[38px] rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition-colors ${
              subTab === id
                ? 'bg-[#21303A] text-[#F7D496] border border-[#F7D496]/35'
                : 'text-[var(--padel-muted)]'
            }`}
          >
            <Icon className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="truncate">{label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: COURT — Continuing Income Vault + Named Rival Matches */}
      {subTab === 'court' && (
        <section className="flex flex-col gap-3" data-testid="w19-delta-court-panel">
          {/* Earned Continuing Sporting Income Vault */}
          <div className="rounded-xl padel-panel border p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-[#7DE0B3] uppercase tracking-wide">
                  {contract.sponsorName} · {formatCashCents(contract.centsPerHour)}/hr
                </div>
                <div className="text-xs text-[var(--padel-muted)]">
                  Vault Cap: {vaultHours}h ({formatCashCents(vaultCapCents)})
                  {state.hasClubAgent ? ' · Agent Elena Active' : ' · Beat Local Champ for 8h Agent'}
                </div>
              </div>
              <Coins className="w-5 h-5 text-[#F4C87A] shrink-0" />
            </div>

            <div className="h-2.5 w-full rounded-full bg-[#132028] overflow-hidden border border-white/10">
              <div
                className="h-full bg-gradient-to-r from-[#5CD69C] to-[#F4C87A] transition-all duration-300"
                style={{ width: `${Math.max(vaultPct, state.vaultedCashCents > 0 ? 4 : 0)}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="w19-delta-collect-stipend"
                disabled={state.vaultedCashCents <= 0}
                onClick={handleCollectStipend}
                className="min-h-[42px] rounded-xl padel-cta-gold text-xs font-extrabold disabled:opacity-45"
              >
                Collect {formatCashCents(state.vaultedCashCents)}
              </button>
              <button
                type="button"
                data-testid="w19-delta-sim-away"
                onClick={() => handleSimulateAbsence(vaultHours)}
                className="min-h-[42px] rounded-xl padel-control text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                <Clock className="w-3.5 h-3.5 text-[#F4C87A]" />
                <span>Simulate {vaultHours}h Away</span>
              </button>
            </div>
          </div>

          {/* Deliberate Named Rival Challenge Card with Pixel-Art Court Header */}
          <div className="rounded-xl padel-panel border overflow-hidden flex flex-col">
            <div className="relative h-24 w-full overflow-hidden">
              <img
                src="/assets/w07/court.webp"
                alt="Padel club court"
                className="w-full h-full object-cover [image-rendering:pixelated] brightness-75"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#11191F] via-[#11191F]/40 to-transparent" />
              <div className="absolute bottom-2 left-3 right-3 flex items-end justify-between gap-2">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#F4C87A]">
                    {targetRival.circuit} {targetRival.isChampion ? '· Title Match' : ''}
                  </div>
                  <div className="text-base font-extrabold text-white leading-tight">
                    vs {targetRival.name}
                  </div>
                </div>
                <span className="text-xs font-mono font-bold text-[#7DE0B3] bg-[#0D171C]/85 px-2 py-0.5 rounded-md border border-[#5CD69C]/35">
                  Win {formatCashCents(targetRival.winPurseCents)} · +{targetRival.winXp} XP
                </span>
              </div>
            </div>

            <div className="p-3 flex flex-col gap-2.5">
              <div className="flex items-center gap-2.5">
                <RivalPairPortrait visual={rivalProfile.visual} size={46} />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-[var(--padel-paper)]">
                    {targetRival.title} · PWR {targetRival.axes.power} / AGI {targetRival.axes.agility} / CTL {targetRival.axes.control}
                  </div>
                  <p className="text-[11px] text-[var(--padel-muted)] leading-snug">
                    {targetRival.styleNote}
                  </p>
                </div>
              </div>

              {/* Tactical Match Plan */}
              <div className="grid grid-cols-3 gap-1.5">
                {PLANS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onPlanChange(p.id)}
                    className={`min-h-[34px] rounded-lg text-[11px] font-bold border ${
                      plan === p.id
                        ? 'bg-[#1D352D] border-[#5CD69C]/60 text-[#86EAC0]'
                        : 'bg-[#131C22] border-[var(--padel-line-soft)] text-[var(--padel-muted)]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                data-testid="w19-delta-play-match"
                onClick={handlePlayMatch}
                className="w-full min-h-[48px] rounded-xl padel-cta-green text-sm font-extrabold inline-flex items-center justify-center gap-2"
              >
                {targetRival.isChampion ? <Crown className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
                <span>
                  {targetRival.isChampion
                    ? `Challenge ${targetRival.name} · Live Court`
                    : `Play ${targetRival.name} · Live Court`}
                </span>
              </button>

              <div className="flex items-center justify-between text-[11px] text-[var(--padel-muted)]">
                <span>No stamina gate · Training auto-pauses &amp; resumes</span>
                <span className="font-mono">{remainingGoals} goals ahead</span>
              </div>
            </div>
          </div>

          {/* Compact Rival Circuit Ladder Selector */}
          <div className="rounded-xl padel-panel border p-2.5 flex flex-col gap-1.5">
            <div className="text-[11px] font-bold text-[var(--padel-muted)]">
              Rival Ladder ({state.defeatedRivalIds.length}/{DELTA_RIVALS.length} defeated)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {DELTA_RIVALS.map((r) => {
                const unlocked = r.index <= state.unlockedRivalIndex;
                const defeated = state.defeatedRivalIds.includes(r.id);
                const selected = r.index === targetRival.index;
                return (
                  <button
                    key={r.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => setSelectedRivalIdx(r.index)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1 disabled:opacity-35 ${
                      selected
                        ? 'bg-[#28333D] border-[#F4C87A]/70 text-[#F4C87A]'
                        : defeated
                          ? 'bg-[#172822] border-[#5CD69C]/35 text-[#8AE4BD]'
                          : 'bg-[#121A20] border-[var(--padel-line-soft)] text-[var(--padel-muted)]'
                    }`}
                  >
                    {defeated && <Check className="w-3 h-3" />}
                    {r.isChampion && !defeated && <Crown className="w-3 h-3 text-[#F4C87A]" />}
                    <span>{r.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* TAB 2: GEAR — Micro-Investments, Bulk Buy, Bounded % Modifiers & Rare Milestone Timers */}
      {subTab === 'gear' && (
        <section className="flex flex-col gap-3" data-testid="w19-delta-gear-panel">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[var(--padel-muted)]">Bulk Investment</span>
            <div className="grid grid-cols-4 gap-1 bg-[#0F171C] p-1 rounded-lg border border-[var(--padel-line-soft)]">
              {BUY_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  data-testid={`w19-delta-buymode-${m.id}`}
                  onClick={() => setBuyMode(m.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-extrabold ${
                    buyMode === m.id
                      ? 'bg-[#F4C87A] text-[#141A1F]'
                      : 'text-[var(--padel-muted)]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {renderGearCard('racket')}
          {renderGearCard('shoes')}
        </section>
      )}

      {/* TAB 3: ATHLETE — Fable-Inspired Unified XP, Parallel Training & Perk Forge */}
      {subTab === 'athlete' && (
        <section className="flex flex-col gap-3" data-testid="w19-delta-athlete-panel">
          {/* Spend Unified Athlete XP on Base Stats */}
          <div className="rounded-xl padel-panel border p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-[var(--padel-paper)]">Unified Athlete XP</div>
                <div className="text-[11px] text-[var(--padel-muted)]">
                  Base stats unlock Perks &amp; scale your gear % bonus
                </div>
              </div>
              <span className="text-sm font-mono font-extrabold text-[#7DE0B3]">{state.unifiedXp} XP</span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(['power', 'agility', 'control'] as const).map((axis) => {
                const baseVal = state.baseAxes[axis];
                const cost = getBaseStatUpgradeXpCost(baseVal);
                return (
                  <button
                    key={axis}
                    type="button"
                    data-testid={`w19-delta-stat-${axis}`}
                    disabled={state.unifiedXp < cost}
                    onClick={() => handleTrainStat(axis)}
                    className="rounded-xl bg-[#142028] border border-[var(--padel-line-soft)] p-2.5 flex flex-col items-center gap-0.5 disabled:opacity-45 hover:border-[#7DE0B3]/50"
                  >
                    <span className="text-[10px] uppercase tracking-wider font-bold text-[var(--padel-muted)]">
                      {axis}
                    </span>
                    <span className="text-lg font-mono font-extrabold text-[var(--padel-paper)]">
                      {baseVal}
                    </span>
                    <span className="text-[10px] font-mono font-bold text-[#7DE0B3]">
                      +1 · {cost} XP
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Parallel Training Focus (runs online/offline; pauses automatically during matches) */}
          <div className="rounded-xl padel-panel border p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-[var(--padel-paper)]">Parallel Training Focus</div>
              <span className="text-[11px] font-mono text-[#7DE0B3]">
                {state.discovery.trainingUnlocked ? `+${trainingXpHr} XP/hr` : 'Beat Mia & Leo'}
              </span>
            </div>
            {state.discovery.trainingUnlocked ? (
              <div className="grid grid-cols-3 gap-1.5">
                {(['power', 'agility', 'control'] as const).map((focus) => (
                  <button
                    key={focus}
                    type="button"
                    onClick={() => onChange(setDeltaTrainingFocus(state, focus))}
                    className={`min-h-[36px] rounded-lg text-[11px] font-bold border capitalize ${
                      state.trainingFocus === focus
                        ? 'bg-[#1D352D] border-[#5CD69C]/60 text-[#86EAC0]'
                        : 'bg-[#121A20] border-[var(--padel-line-soft)] text-[var(--padel-muted)]'
                    }`}
                  >
                    {focus}
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-[var(--padel-muted)]">
                Defeat Mia &amp; Leo to unlock passive background Training Focus (auto-pauses during matches).
              </p>
            )}
          </div>

          {/* Fable-Style Specialization Perk Forge + Free Respec */}
          <div className="rounded-xl padel-panel border p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold text-[var(--padel-paper)]">
                Perk Forge ({state.equippedPerkIds.length}/2 active)
              </div>
              {state.spentPerkIds.length > 0 && (
                <button
                  type="button"
                  data-testid="w19-delta-respec"
                  onClick={() => {
                    const res = respecDeltaPerks(state);
                    onChange(res.state);
                    flash(`Free respec complete! +${res.refundedXp} XP refunded.`);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[#1A252D] border border-white/15 text-[10px] font-bold text-[#F4C87A] inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  Free Respec
                </button>
              )}
            </div>

            {!state.discovery.perkForgeUnlocked ? (
              <p className="text-[11px] text-[var(--padel-muted)]">
                Defeat Nora &amp; Sam to unlock Specialization Perks with base-stat prerequisites &amp; visual rally signatures.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {DELTA_PERKS.map((perk) => {
                  const learned = state.spentPerkIds.includes(perk.id);
                  const equipped = state.equippedPerkIds.includes(perk.id);
                  const check = canLearnDeltaPerk(state, perk.id);
                  const reqText = Object.entries(perk.minBaseAxes)
                    .map(([k, v]) => `${k.slice(0, 3).toUpperCase()} ${v}`)
                    .join(' · ');
                  return (
                    <div
                      key={perk.id}
                      className="rounded-lg bg-[#111920] border border-[var(--padel-line-soft)] p-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-[var(--padel-paper)]">{perk.name}</span>
                          <span
                            className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-black/30"
                            style={{ color: perk.signatureColor }}
                          >
                            {perk.signatureLabel}
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--padel-muted)] leading-snug mt-0.5">
                          {perk.tagline}
                        </p>
                        <div className="text-[10px] font-mono text-[var(--padel-muted)] mt-0.5">
                          Req: {reqText} · Cost: {perk.xpCost} XP
                        </div>
                      </div>
                      {learned ? (
                        <button
                          type="button"
                          onClick={() => onChange(toggleEquipDeltaPerk(state, perk.id))}
                          className={`min-h-[36px] px-3 rounded-lg text-[11px] font-bold shrink-0 ${
                            equipped
                              ? 'bg-[#1D3B30] text-[#7DE0B3] border border-[#5CD69C]/50'
                              : 'padel-control'
                          }`}
                        >
                          {equipped ? 'Active' : 'Equip'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          data-testid={`w19-delta-learn-${perk.id}`}
                          disabled={!check.allowed}
                          onClick={() => {
                            const res = learnDeltaPerk(state, perk.id);
                            if (res.error) flash(res.error);
                            else {
                              onChange(res.state);
                              flash(`Learned ${perk.name}!`);
                            }
                          }}
                          className="min-h-[36px] px-3 rounded-lg padel-cta-gold text-[11px] font-extrabold shrink-0 disabled:opacity-40"
                        >
                          Learn
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB 4: HOME & PAIR — Visual Pixel-Art Residence + Parallel Projects + Partner Discovery */}
      {subTab === 'home' && (
        <section className="flex flex-col gap-3" data-testid="w19-delta-home-panel">
          {/* Visual Pixel-Art Room Header */}
          <div className="rounded-xl padel-panel border overflow-hidden">
            <div className="relative h-28 w-full overflow-hidden">
              <img
                src={homeDef.assetUrl}
                alt={homeDef.name}
                className="w-full h-full object-cover [image-rendering:pixelated]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#10181E] via-transparent to-transparent" />
              <div className="absolute bottom-2 left-3 right-3 flex items-end justify-between gap-2">
                <div>
                  <div className="text-sm font-extrabold text-white drop-shadow">{homeDef.name}</div>
                  <div className="text-[11px] text-[#D7E3EA] drop-shadow">{homeDef.subtitle}</div>
                </div>
                <span className="text-[11px] font-mono font-bold bg-[#0F181F]/85 text-[#7DE0B3] px-2 py-0.5 rounded border border-[#5CD69C]/35">
                  +{trainingXpHr} XP/hr
                </span>
              </div>
            </div>

            <div className="p-3 flex flex-col gap-2">
              {state.activeProject && (
                <div className="rounded-lg bg-[#1A2932] border border-[#56C8D8]/40 px-2.5 py-2 text-xs flex items-center justify-between">
                  <span className="text-[#95E4F0] font-bold">
                    Installing {state.activeProject.label} (in parallel)
                  </span>
                  <span className="font-mono text-[#F4C87A]">
                    {Math.max(0, Math.ceil((state.activeProject.endsAtMs - state.nowMs) / 1000))}s
                  </span>
                </div>
              )}

              {/* Room Upgrades */}
              <div className="flex flex-col gap-1.5">
                {DELTA_ROOM_UPGRADES.filter((u) => {
                  const rank = { spare_room: 0, rental: 1, loft: 2 };
                  return rank[u.homeRequired] <= rank[state.home];
                }).map((u) => {
                  const owned = state.ownedRoomUpgradeIds.includes(u.id);
                  const building = state.activeProject?.targetId === u.id;
                  return (
                    <div
                      key={u.id}
                      className="rounded-lg bg-[#111A20] border border-[var(--padel-line-soft)] px-2.5 py-2 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[var(--padel-paper)] truncate">{u.name}</div>
                        <div className="text-[10px] text-[var(--padel-muted)]">
                          {u.visualTag} · +{u.trainingXpBonusPct}% parallel training XP
                        </div>
                      </div>
                      {owned ? (
                        <span className="text-[11px] font-bold text-[#7DE0B3] inline-flex items-center gap-1 shrink-0">
                          <Check className="w-3.5 h-3.5" /> Owned
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={building || Boolean(state.activeProject) || state.ledger.cashCents < u.costCents}
                          onClick={() => {
                            const res = startRoomUpgrade(state, u.id);
                            if (res.error) flash(res.error);
                            else {
                              onChange(res.state);
                              flash(`Started ${u.name}!`);
                            }
                          }}
                          className="min-h-[34px] px-2.5 rounded-lg padel-cta-gold text-[11px] font-extrabold shrink-0 disabled:opacity-40"
                        >
                          {building ? 'Building...' : formatCashCents(u.costCents)}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Next Residence Move-Up */}
              {DELTA_HOME_TIERS.filter((h) => h.id !== state.home && h.costCents > 0).map((h) => {
                const rank = { spare_room: 0, rental: 1, loft: 2 };
                if (rank[h.id] <= rank[state.home]) return null;
                const reqOk = !h.requiredRivalId || state.defeatedRivalIds.includes(h.requiredRivalId);
                return (
                  <button
                    key={h.id}
                    type="button"
                    disabled={!reqOk || state.ledger.cashCents < h.costCents}
                    onClick={() => {
                      const res = startHomeMove(state, h.id);
                      if (res.error) flash(res.error);
                      else {
                        onChange(res.state);
                        flash(`Moved into ${h.name}!`);
                      }
                    }}
                    className="w-full min-h-[40px] rounded-xl padel-control text-xs font-bold disabled:opacity-45 flex items-center justify-between px-3"
                  >
                    <span>Move to {h.name} (+{h.trainingBonusPct}% XP)</span>
                    <span className="font-mono text-[#F4C87A]">{formatCashCents(h.costCents)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Partner Discovery Board (Single-Athlete Start -> Earned Doubles Partner) */}
          <div className="rounded-xl padel-panel border p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-[var(--padel-paper)] inline-flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#7DE0B3]" />
                <span>Doubles Partner</span>
              </div>
              <span className="text-[11px] text-[var(--padel-muted)]">
                {state.partnerMode === 'signed' && state.signedPartnerId
                  ? `${PARTNERS_CATALOG[state.signedPartnerId]?.name} · ${state.partnerChemistry[state.signedPartnerId] ?? 45} Chem`
                  : 'Club Pickup (Rafi)'}
              </span>
            </div>

            {!state.discovery.partnerBoardUnlocked ? (
              <p className="text-[11px] text-[var(--padel-muted)]">
                Early matches pair you automatically with a club pickup partner. Defeat Mia &amp; Leo to open the Partner Corkboard!
              </p>
            ) : (
              <div className="flex flex-col gap-1.5">
                {(['partner_mateo', 'partner_sofia', 'partner_lucas'] as const).map((pid) => {
                  const p = PARTNERS_CATALOG[pid]!;
                  const isSigned = state.signedPartnerId === pid;
                  const chem = state.partnerChemistry[pid] ?? 45;
                  return (
                    <div
                      key={pid}
                      className="rounded-lg bg-[#111A20] border border-[var(--padel-line-soft)] px-2.5 py-2 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <NpcPortrait portraitKey={pid} alt={p.name} size={34} />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[var(--padel-paper)] truncate">{p.name}</div>
                          <div className="text-[10px] text-[var(--padel-muted)] truncate">
                            {p.archetype.replaceAll('_', ' ')} · Chemistry {chem}/100
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        data-testid={`w19-delta-sign-${pid}`}
                        disabled={isSigned}
                        onClick={() => {
                          const res = signDeltaPartner(state, pid);
                          if (res.error) flash(res.error);
                          else {
                            onChange(res.state);
                            flash(`Paired with ${p.name}!`);
                          }
                        }}
                        className="min-h-[34px] px-3 rounded-lg padel-control text-[11px] font-bold shrink-0 disabled:opacity-50"
                      >
                        {isSigned ? 'Partner' : 'Sign'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Upcoming Contract Ladder Preview */}
          <div className="rounded-xl padel-panel border p-3 flex flex-col gap-1.5">
            <div className="text-xs font-bold text-[var(--padel-paper)] inline-flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-[#F4C87A]" />
              <span>Sporting Contracts Roadmap</span>
            </div>
            <div className="flex flex-col gap-1">
              {DELTA_CONTRACTS.slice(0, 6).map((c) => {
                const earned = c.index <= state.contractIndex;
                return (
                  <div
                    key={c.id}
                    className={`text-[11px] flex items-center justify-between px-2 py-1 rounded ${
                      earned ? 'bg-[#172822] text-[#86EAC0]' : 'text-[var(--padel-muted)]'
                    }`}
                  >
                    <span className="truncate">{c.title}</span>
                    <span className="font-mono font-bold shrink-0">{formatCashCents(c.centsPerHour)}/hr</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
