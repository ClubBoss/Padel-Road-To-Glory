import {overlappingHomeActivities,trainingBlocksContent} from '../livingHome/activity';
/**
 * V0.2 incremental career state: a versioned block `inc` carried inside the disposable
 * CandidateSave. Old code (flag off) never reads it and decodeCandidate keeps unknown
 * fields, so the block survives a rollback round trip untouched.
 *
 * Authority rules:
 * - Fans come only from settled matches (counter deltas, repeat-proof) and finished content actions.
 * - One passive bank: legacy sponsor accrual is drained into `inc.bankCents`, audience income
 *   accrues there too, and the bank is capped at capHours x (sponsor + audience) rate.
 * - Cash moves only through the existing ledger (unique `delta:<seq>:v02-*` transaction ids).
 * - Effort has one authority: development.ts creditEffort(). Under the flag the career passes the
 *   V0.2 progression policy (nonlinear effort curve, trainer bonus in the same credit step, no manager
 *   auto-collect) to the authoritative advance. This module only records what was credited.
 * - Permanent fame grows only from unique sporting milestones (frontiers cleared, first arena medals).
 *   Repeat titles pay reduced fans and are counted as reputation for a future season system.
 * - A damaged block is salvaged field by field, never silently reset: valid infrastructure is kept,
 *   unreadable infrastructure is refunded through the ledger, and the raw block is quarantined.
 * - A block written by a newer version is held untouched.
 */
import type { RankedCupV1 } from '../longTerm/rankedCup';
import {
  creditCash,
  debitCash,
  isExpandedLedger,
  ledgerCreditHeadroom,
  MAX_TECHNICAL_LEDGER_CENTS,
  MS_PER_HOUR,
  provableIncRefundableCents,
  recordIncSpend,
  refundIncCash,
  safeAddCents,
  validIncRefundAuthority,
} from '../../core/economy/ledger';
import { elementSessionAxis,type RpgState } from '../../lib/legacies/progression';
import {
  careerEffects, choosePerk, cupTitles, freshCareerBlock, nextProject, settleCareer, showcaseCrowd, validCareer, withPercent, type CareerBlock, rankFor, renown,
} from '../careerReputation/model';
import { rememberPeaks, type Peaks } from '../careerWorld/moments';
import { peakMastery } from '../peakMastery/peakMastery';
import { closeDeal, placeThing, signDeal } from '../careerWorld/life';
import { chooseAmbition, rememberGuide, type GuideNote, chooseLesson, freshWorldBlock, settleWorld, validWorld, type DrillChoice, type SettledResult, type WorldBlock } from '../careerWorld/model';
import { livingAct, livingDrill, type LivingOp } from '../livingHome/hook';
import { followDrills, setQueue } from '../careerWorld/queue';
import { dailyContext, dailyDay, swapDaily, type DailyKind } from '../careerWorld/daily';
import { digestOf } from '../liveSettlement/digest';
import type { CandidateProgression } from '../liveSettlement/candidateCareer';
import type { PrimaryAxisId } from '../../core/types';
import { AXES, cancelHomeProgram, DEVELOPMENT_CAP, effortProgress, homeEffort, startHomeProgram, type EffortCurve } from '../v10c/development';
import { incomeRate, type DeltaState } from '../w19/deltaEngine';
import { pilotSponsorBonusCentsH } from '../economyPilot/rewards';
import { archiveEconomyProfile, ECONOMY_CHALLENGER_CONFIG_ID, INCREMENTAL3_CONFIG_ID, type EconomyProfile } from '../economyPilot/profileMarker';
import {
  accrue, audienceRate, bankCapacity, bulkQuote, contentFans, CONTROL_160, CONTROL_160_V2, effortRequirement,
  globalOrdinal, matchFans, movePrice, PHASE2, PHASE2_V2, PHASE2_ECONOMY_PILOT_V1, PHASE2_ECONOMY_CHALLENGER_V1, PHASE2_RPG_INCREMENTAL3_V1, LEGACY_WING_CENTS, wingCents, price, tierCap, titleFans, trainingBonus, TRACKS, yieldAt,
  type IncConfig, type Track,
} from './economy';

export const INC_VERSION = 1 as const;
export const INC_VERSION_V2 = 2 as const;
export type IncVersion = typeof INC_VERSION | typeof INC_VERSION_V2;
export type IncLadder = 'phase2-200' | 'control-160';
export const INC_ECONOMY_PILOT_CONFIG_ID = 'phase2-200-economy-pilot-v1' as const;
/** Freeze the actual serialized policy; changing parameters requires a new config ID. */
export const INC_ECONOMY_PILOT_PIN = '084731e29ee13d' as const;
export const INC_ECONOMY_CHALLENGER_CONFIG_ID = ECONOMY_CHALLENGER_CONFIG_ID;
/** Pinned serialized challenger policy; changing any parameter requires a new config ID. */
export const INC_ECONOMY_CHALLENGER_PIN = '116c1744c9b4c5' as const;
export const INC_INCREMENTAL3_CONFIG_ID = INCREMENTAL3_CONFIG_ID;
/** Pinned serialized 3.0 TEST policy; changing any parameter requires a new config ID. */
export const INC_INCREMENTAL3_PIN = '1a9f38b548f270' as const;
export type IncConfigId = 'phase2-200' | 'control-160' | 'phase2-200-v2' | 'control-160-v2' | typeof INC_ECONOMY_PILOT_CONFIG_ID | typeof INC_ECONOMY_CHALLENGER_CONFIG_ID | typeof INC_INCREMENTAL3_CONFIG_ID;
/** The isolated economy profile a career's archive binds: ordinary, pilot or conservative challenger. */
export const economyProfileOf = (d: DeltaState): EconomyProfile => archiveEconomyProfile(d.archive);
const hasEconomyPilot = (d: DeltaState) => economyProfileOf(d) !== false;
const incProfile = (s: Partial<IncState>): EconomyProfile =>
  s.configId === INC_INCREMENTAL3_CONFIG_ID ? 'rpg3' : s.configId === INC_ECONOMY_CHALLENGER_CONFIG_ID ? 'challenger' : s.configId === INC_ECONOMY_PILOT_CONFIG_ID;
const isPilotRate = (rate: unknown) => typeof rate === 'number' && Number.isSafeInteger(rate) &&
  rate >= 0 && rate <= 12000 && rate % 1200 === 0;


/** Immutable versioned configuration registry (Atlas §47.374 / §47.380). Old v1 configs stay frozen verbatim. */
export const CONFIG_REGISTRY: Readonly<Record<IncConfigId, IncConfig>> = Object.freeze({
  'phase2-200': PHASE2,
  'control-160': CONTROL_160,
  'phase2-200-v2': PHASE2_V2,
  'control-160-v2': CONTROL_160_V2,
  [INC_ECONOMY_PILOT_CONFIG_ID]: PHASE2_ECONOMY_PILOT_V1,
  [INC_ECONOMY_CHALLENGER_CONFIG_ID]: PHASE2_ECONOMY_CHALLENGER_V1,
  [INC_INCREMENTAL3_CONFIG_ID]: PHASE2_RPG_INCREMENTAL3_V1,
});

export function configIdFor(l: IncLadder, version: IncVersion = INC_VERSION, economyPilot: EconomyProfile = false): IncConfigId {
  if (economyPilot) {
    if (l !== 'phase2-200' || version !== INC_VERSION_V2) throw new Error('Economy Pilot needs the dedicated 200-level v2 configuration');
    return economyPilot === 'rpg3' ? INC_INCREMENTAL3_CONFIG_ID : economyPilot === 'challenger' ? INC_ECONOMY_CHALLENGER_CONFIG_ID : INC_ECONOMY_PILOT_CONFIG_ID;
  }
  return version === INC_VERSION_V2 ? (l === 'control-160' ? 'control-160-v2' : 'phase2-200-v2') : l;
}

export const ladderConfig = (l: IncLadder, version: IncVersion = INC_VERSION, economyPilot: EconomyProfile = false): IncConfig =>
  CONFIG_REGISTRY[configIdFor(l, version, economyPilot)];

// Pre-integration Duet saves carry only version + ladder. These pins identify those
// exact v1 definitions. Never silently reinterpret their prices or already-earned effort.
export const V1_PINS: Readonly<Record<IncLadder, string>> = Object.freeze({
  'phase2-200': '0b00f26ad3e53e',
  'control-160': '0db127d9a4ee1b',
});
export const CURRENT_PINS: Readonly<Record<IncConfigId, string>> = Object.freeze({
  'phase2-200': digestOf(PHASE2),
  'control-160': digestOf(CONTROL_160),
  'phase2-200-v2': digestOf(PHASE2_V2),
  'control-160-v2': digestOf(CONTROL_160_V2),
  [INC_ECONOMY_PILOT_CONFIG_ID]: INC_ECONOMY_PILOT_PIN,
  [INC_ECONOMY_CHALLENGER_CONFIG_ID]: INC_ECONOMY_CHALLENGER_PIN,
  [INC_INCREMENTAL3_CONFIG_ID]: INC_INCREMENTAL3_PIN,
});

export function incompatibleInc(raw: unknown, supportedVersion: IncVersion = INC_VERSION, economyPilot: EconomyProfile = false): boolean {
  if (isFutureInc(raw, supportedVersion)) return true;
  const x = raw as Partial<IncState> | null;
  if (!x || typeof x !== 'object') return false;
  if (supportedVersion === INC_VERSION_V2) {
    // v2 requires explicit migration from v1 (never silently auto-migrates real/v1 profiles)
    if (x.version === INC_VERSION) return true;
    if (x.version !== INC_VERSION_V2) return false;
    if (x.ladder !== 'phase2-200' && x.ladder !== 'control-160') return true;
    if (economyPilot && x.ladder !== 'phase2-200') return true;
    const expectedId = configIdFor(x.ladder, INC_VERSION_V2, economyPilot);
    if (x.configId !== expectedId) return true;
    return x.configPin !== CURRENT_PINS[expectedId];
  }
  if (economyPilot) return true;
  if (x.version !== INC_VERSION) return false;
  if (x.ladder !== 'phase2-200' && x.ladder !== 'control-160') return true;
  if (x.configId !== undefined && x.configId !== x.ladder) return true;
  return (x.configPin ?? V1_PINS[x.ladder]) !== CURRENT_PINS[x.ladder];
}

export type IncGain =
  | { kind: 'drill'; track: Track; base: number; bonus: number }
  | { kind: 'content'; fans: number }
  | { kind: 'match'; fans: number }
  | { kind: 'buy'; track: Track; count: number; cost: number; level: number }
  | { kind: 'move'; tier: number; cost: number }
  | { kind: 'wing'; wing: number; cost: number }
  | { kind: 'collect'; cents: number }
  | { kind: 'recovered'; refundCents: number; levelsKept: boolean };

export interface IncState {
  version: IncVersion;
  ladder: IncLadder;
  /** Immutable config registry key (required on v2; absent on v1). */
  configId?: IncConfigId;
  configPin?: string;
  tier: number;
  local: Record<Track, number>;
  fans: number;
  fansFrom: { matches: number; content: number };
  bankCents: number;
  remainder: number;
  seen: { matchSeq: number; wins: number; titles: number; cleared: number; clockMs: number; medals?: number; blocked?: boolean; sponsorBonusCentsH?: number };
  /** Repeat titles: counted for a future seasonal reputation, no permanent reach. */
  reputation?: { repeatTitles: number };
  content: { remainingMs: number } | null;
  contentDone: number;
  spentCents: number;
  bonusEffort: Record<'power' | 'agility' | 'control' | 'endurance', number>;
  last: IncGain | null;
  recovered?: number;
  /** 3.0 TEST only: Legacy Wings built at the completed final home (1 or 2). */
  legacyWings?: number;
  /** Career Reputation TEST only: athlete history, chosen habits and funded club projects. */
  career?: CareerBlock;
  /** Career World TEST only: rivals, titles, lessons, court form and the drill queue. Never a source of rewards. */
  world?: WorldBlock;
}

/** A damaged block kept beside the save for diagnosis; the newest three are kept (plus refund digest provenance). */
export interface IncQuarantine { clockMs: number; block: unknown; blockDigest?: string; refundedCents?: number }
/** Minimal save shape this module needs; CandidateSave satisfies it structurally. */
export interface IncHost {
  delta: DeltaState; rpg?: RpgState; earth?: { remaining: number; id: string }; inc?: IncState; incQuarantine?: IncQuarantine[];
  /** Exact, isolated profile that can recover its narrative journal independently. */ unifiedCareerWorldV1?: 1;
  /** Read only, for Career Reputation deeds. */ rankedCupV1?: RankedCupV1;
  /** Read only, for the Career World memory of the set just settled. */ result?: SettledResult | null;
}
export const medalCount = (d: DeltaState) => d.arenaMedals?.length ?? 0;
/** Unique sporting milestones that carry permanent fame. */
export const uniqueMilestones = (d: DeltaState) => d.cleared + medalCount(d);

const zeroTracks = (): Record<Track, number> => ({ power: 0, agility: 0, control: 0, endurance: 0, computer: 0 });

export function freshInc(
  delta: DeltaState,
  ladder: IncLadder = 'phase2-200',
  recovered?: number,
  version: IncVersion = INC_VERSION,
  economyPilot: EconomyProfile = false,
): IncState {
  const cid = configIdFor(ladder, version, economyPilot);
  return {
    version,
    ladder,
    ...(version === INC_VERSION_V2 ? { configId: cid } : {}),
    configPin: CURRENT_PINS[cid],
    tier: 0, local: zeroTracks(), fans: 0, fansFrom: { matches: 0, content: 0 },
    bankCents: 0, remainder: 0,
    seen: { matchSeq: delta.matchSeq, wins: delta.wins, titles: delta.titles, cleared: delta.cleared, clockMs: delta.clockMs, medals: medalCount(delta), ...(economyPilot ? { sponsorBonusCentsH: pilotSponsorBonusCentsH(delta) } : {}) },
    content: null, contentDone: 0, spentCents: 0, bonusEffort: { power: 0, agility: 0, control: 0, endurance: 0 }, last: null,
    ...(recovered ? { recovered } : {}),
  };
}

const int = (v: unknown, min = 0, max = Number.MAX_SAFE_INTEGER) => typeof v === 'number' && Number.isSafeInteger(v) && v >= min && v <= max;
/** A missing/invalid tier can be refunded from v2 authority. A plausible but
 * differently priced tier cannot be trusted or silently discarded. */
function pricedLevels(x: IncState, c: IncConfig): number | null {
  if (!int(x.tier, 0, c.maxTiers - 1) || !x.local ||
      !TRACKS.every(t => int(x.local[t], 0, tierCap(c, x.tier)))) return null;
  if (!validWings(c, x.tier, x.local, x.legacyWings)) return null;
  return investedCents(c, x.tier, x.local) + wingCents(x.legacyWings ?? 0);
}
/** Legacy Wings exist only in the 3.0 config, only at the final home with every trainer complete. */
export function validWings(c: IncConfig, tier: number, local: Record<Track, number>, wings: unknown): boolean {
  if (wings === undefined) return true;
  return c.peakMasteryV1 === true && int(wings, 1, LEGACY_WING_CENTS.length) && tier === c.maxTiers - 1 &&
    TRACKS.every(t => local[t] === tierCap(c, tier));
}

export function incompatibleIncHost(h: IncHost, version: IncVersion, economyPilot: EconomyProfile = false): boolean {
  const eco = h.delta.athlete.economy;
  if (overlappingHomeActivities(h)) return true;
  if (economyProfileOf(h.delta) !== economyPilot || (economyPilot && version !== INC_VERSION_V2) ||
      (eco.ledgerVersion ?? 1) !== version || incompatibleInc(h.inc, version, economyPilot)) return true;
  if (version === INC_VERSION) return false;
  if (!validIncRefundAuthority(eco)) return true;
  const net = provableIncRefundableCents(eco);
  if (net === null) return true;
  if (h.inc === undefined) return net !== 0;
  if (h.inc?.version !== INC_VERSION_V2) return true;
  const principal = pricedLevels(h.inc, configOf(h.inc));
  return principal !== null && (principal !== net || h.inc.spentCents !== net);
}

export function validInc(s: unknown, delta?: DeltaState, supportedVersion?: IncVersion, economyPilot?: EconomyProfile): s is IncState {
  const x = s as IncState;
  if (!x || typeof x !== 'object') return false;
  const ver: IncVersion | null = x.version === INC_VERSION ? INC_VERSION : x.version === INC_VERSION_V2 ? INC_VERSION_V2 : null;
  if (ver === null) return false;
  if (supportedVersion !== undefined && ver !== supportedVersion) return false;
  const pilot = economyPilot ?? (delta ? economyProfileOf(delta) : incProfile(x));
  if ((delta && economyProfileOf(delta) !== pilot) || incompatibleInc(x, ver, pilot) ||
      (x.ladder !== 'phase2-200' && x.ladder !== 'control-160')) return false;
  const c = ladderConfig(x.ladder, ver, pilot);
  if (!int(x.tier, 0, c.maxTiers - 1) || !x.local || !TRACKS.every(t => int(x.local[t], 0, tierCap(c, x.tier)))) return false;
  if (delta && (delta.athlete.economy.ledgerVersion ?? 1) !== ver) return false;
  if (ver === INC_VERSION_V2) {
    if (!validWings(c, x.tier, x.local, x.legacyWings) || x.spentCents !== investedCents(c, x.tier, x.local) + wingCents(x.legacyWings ?? 0)) return false;
    if (delta && (!validIncRefundAuthority(delta.athlete.economy) ||
        x.spentCents !== provableIncRefundableCents(delta.athlete.economy))) return false;
  }
  if (!int(x.fans) || !x.fansFrom || !int(x.fansFrom.matches) || !int(x.fansFrom.content) || x.fans !== x.fansFrom.matches + x.fansFrom.content) return false;
  if (!int(x.bankCents) || !int(x.remainder, 0, 3_599_999) || !int(x.contentDone) || !int(x.spentCents)) return false;
  if (!x.seen || !int(x.seen.matchSeq) || !int(x.seen.wins) || !int(x.seen.titles) || !int(x.seen.cleared) || !int(x.seen.clockMs)) return false;
  if (x.content !== null && (!x.content || !int(x.content.remainingMs, 1, c.contentMs))) return false;
  if (!x.bonusEffort || !(['power', 'agility', 'control', 'endurance'] as const).every(k => int(x.bonusEffort[k]))) return false;
  if (x.seen.medals !== undefined && !int(x.seen.medals)) return false;
  if (pilot ? !isPilotRate(x.seen.sponsorBonusCentsH) ||
      (delta && x.seen.sponsorBonusCentsH! > pilotSponsorBonusCentsH(delta)) : x.seen.sponsorBonusCentsH !== undefined) return false;
  if (x.seen.blocked !== undefined && typeof x.seen.blocked !== 'boolean') return false;
  if (x.reputation !== undefined && (!x.reputation || !int(x.reputation.repeatTitles))) return false;
  if (x.recovered !== undefined && !int(x.recovered)) return false;
  if (x.career !== undefined && !validCareer(x.career, delta?.matchSeq)) return false;
  if (x.world !== undefined && (x.career === undefined || !validWorld(x.world, delta?.matchSeq))) return false;
  if (delta && (x.seen.matchSeq > delta.matchSeq || x.seen.clockMs > delta.clockMs)) return false;
  return true;
}
/** A block written by a newer V0.2 build: this build must not rewrite or reset it. */
export const isFutureInc = (s: unknown, maxSupportedVersion: IncVersion = INC_VERSION) =>
  Boolean(s && typeof s === 'object' && typeof (s as { version?: unknown }).version === 'number' &&
    (s as { version: number }).version > maxSupportedVersion);

/** Cash that buying exactly this infrastructure costs (all purchases and moves are deterministic). */
export function investedCents(c: IncConfig, tier: number, local: Record<Track, number>): number {
  let total = 0;
  for (let t = 0; t <= tier; t++) {
    for (const k of TRACKS) {
      const n = t < tier ? tierCap(c, t) : local[k];
      for (let i = 0; i < n; i++) {
        total = safeAddCents(total, price(c, globalOrdinal(c, t, i)), MAX_TECHNICAL_LEDGER_CENTS) ?? MAX_TECHNICAL_LEDGER_CENTS;
      }
    }
    if (t < tier) {
      total = safeAddCents(total, movePrice(c, t) ?? 0, MAX_TECHNICAL_LEDGER_CENTS) ?? MAX_TECHNICAL_LEDGER_CENTS;
    }
  }
  return total;
}

export const configOf = (s: IncState) => ladderConfig(s.ladder, s.version, incProfile(s));
/** Career Reputation TEST: habits and homes 5–8 add to the drill yield of every training track. Zero elsewhere. */
const drillYield = (s: IncState, t: Track) => (t === 'computer' ? 0 : careerEffects(s).drill);
export const trackYield = (s: IncState, t: Track) => yieldAt(configOf(s), globalOrdinal(configOf(s), s.tier, s.local[t])) + drillYield(s, t);
export const trackLevel = (s: IncState, t: Track) => globalOrdinal(configOf(s), s.tier, s.local[t]) + 1;
export const atTierMax = (s: IncState, t: Track) => s.local[t] >= tierCap(configOf(s), s.tier);
export const allAtTierMax = (s: IncState) => TRACKS.every(t => atTierMax(s, t));
export const audienceCentsH = (s: IncState) => withPercent(audienceRate(configOf(s), s.fans), careerEffects(s).audience);
/** Fans a finished clip adds for this home, including Career Reputation effects. */
export const clipFans = (s: IncState, computerYield: number, milestones: number, currentFans = s.fans) =>
  withPercent(contentFans(configOf(s), computerYield, milestones, currentFans), careerEffects(s).clips);
/** Hours one bank fill can hold: the config cap plus any Career Reputation hours. */
export const bankHours = (s: IncState) => configOf(s).capHours + careerEffects(s).hours;
const bankConfig = (s: IncState): IncConfig => { const c = configOf(s), hours = bankHours(s); return hours === c.capHours ? c : { ...c, capHours: hours }; };
export const sponsorCentsH = (d: DeltaState) => incomeRate(d) + (hasEconomyPilot(d) ? pilotSponsorBonusCentsH(d) : 0);
/** What the career earns by itself in an hour. */
export const hourCents = (s: IncState, d: DeltaState) => sponsorCentsH(d) + audienceCentsH(s);
export const passiveCapacity = (s: IncState, d: DeltaState) => bankCapacity(bankConfig(s), sponsorCentsH(d) + audienceCentsH(s));
/** Content progresses only while no physical program or match runs, so it never doubles as free time. */
export const contentBlocked = (h: IncHost) => Boolean(h.delta.draft || h.delta.development?.home || h.delta.development?.coach || h.delta.training || h.earth || trainingBlocksContent(h));

/** Cash the ledger can still credit (legacy $9.99M cap on v1; $90T technical envelope on v2). */
export const ledgerHeadroom = (d: DeltaState) => ledgerCreditHeadroom(d.athlete.economy);
/** What Collect pays now: the bank, limited by the ledger headroom (the rest stays in the bank). */
export const collectable = (s: IncState, d: DeltaState) => Math.min(s.bankCents, ledgerHeadroom(d));

function ledgerMove(
  d: DeltaState,
  amount: number,
  reason: string,
  mode: 'debit' | 'credit' | 'inc-debit' | 'inc-refund',
): DeltaState {
  const seq = d.txSeq + 1;
  const id = 'delta:' + seq + ':' + reason;
  if (mode === 'inc-refund') {
    const r = refundIncCash(d.athlete.economy, amount, id);
    return r.applied ? { ...d, txSeq: seq, athlete: { ...d.athlete, economy: r.ledger } } : d;
  }
  if (mode === 'debit' || mode === 'inc-debit') {
    const r = debitCash(d.athlete.economy, amount, id);
    if (!r.applied) return d;
    let nextEco = r.ledger;
    if (mode === 'inc-debit' && isExpandedLedger(nextEco)) {
      const tracked = recordIncSpend(nextEco, amount);
      if (!tracked) return d;
      nextEco = tracked;
    }
    return { ...d, txSeq: seq, athlete: { ...d.athlete, economy: nextEco } };
  }
  const r = creditCash(d.athlete.economy, amount, id);
  return r.applied ? { ...d, txSeq: seq, athlete: { ...d.athlete, economy: r.ledger } } : d;
}

/** The V0.2 effort curve on top of the authoritative development rule (identical to 10 + 5L through level 12). */
export function incCurve(c: IncConfig, inc?: IncState): EffortCurve {
  const live = inc && validInc(inc) ? inc : undefined;
  return {
    requirement: level => effortRequirement(c, level),
    bonus: (p, kind) => (kind === 'home' && live ? trainingBonus(p.effort, trackYield(live, p.axis)) : 0),
  };
}
/** Policy handed to the authoritative advance while the flag is on. */
export function incProgression(c: IncConfig, inc?: IncState): CandidateProgression {
  const live = inc && validInc(inc) ? inc : undefined;
  return {
    advance: { curve: incCurve(c, live), autoCollect: false },
    enduranceBonus: base => (live ? trainingBonus(base, trackYield(live, 'endurance')) : 0),
  };
}

/** The trainer's share of the home drill that finished between two states, as the authority credited it. */
function drillBonus(before: IncHost, after: IncHost, inc: IncState): IncState {
  const b = before.delta.development?.home;
  if (!b || b.paused || before.delta.draft || after.delta.development?.home !== null) return inc;
  const bonus = trainingBonus(b.effort, trackYield(inc, b.axis));
  return bonus > 0 ? { ...inc, bonusEffort: { ...inc.bonusEffort, [b.axis]: inc.bonusEffort[b.axis] + bonus }, last: { kind: 'drill', track: b.axis, base: b.effort, bonus } } : inc;
}
/**
 * Called after the authority advanced time. Records the trainer bonus that the authority already
 * credited in the same step (Home drill, Endurance session). It never credits effort itself.
 */
export function afterAdvance<H extends IncHost>(before: H, after: H, enduranceBase = 15): H {
  const inc = after.inc;
  if (!inc || !validInc(inc)) return after;
  let cur = drillBonus(before, after, inc);
  const earth = before.earth;
  if (earth && !elementSessionAxis(earth.id) && !after.earth && after.rpg?.claimedTraining.includes(earth.id) && !before.rpg?.claimedTraining.includes(earth.id)) {
    const bonus = trainingBonus(enduranceBase, trackYield(cur, 'endurance'));
    if (bonus > 0) cur = { ...cur, bonusEffort: { ...cur.bonusEffort, endurance: cur.bonusEffort.endurance + bonus }, last: { kind: 'drill', track: 'endurance', base: enduranceBase, bonus } };
  }
  const done = cur === inc ? after : { ...after, inc: cur };
  return cur.world ? followDrills(before, done, h => incCurve(configOf(h.inc!), h.inc), (from, to) => ({ ...to, inc: drillBonus(from, to, to.inc!) })) : done;
}

function boundedCopy(raw: unknown): unknown {
  try {
    const text = JSON.stringify(raw);
    if (text === undefined) return null;
    return text.length > 16_000 ? { truncated: true, bytes: text.length } : JSON.parse(text);
  } catch { return { unreadable: true }; }
}

interface Salvage { inc: IncState; refundCents: number; levelsKept: boolean; failClosed?: boolean }
/** The optional chronicle is not authority over money. Only isolate this repair when every
 * non-world field validates, including the ledger, the separately pinned profile and its bank cap. */
function recoverJournalOnly(h: IncHost, version: IncVersion, pilot: EconomyProfile): Salvage | undefined {
  const x = h.inc, w = x?.world;
  if (h.unifiedCareerWorldV1 !== 1 || version !== INC_VERSION_V2 || pilot !== 'rpg3' ||
      !x || w?.singleDrillOnly !== true || !Array.isArray(w.queue) || w.queue.length !== 0 ||
      validWorld(w, h.delta.matchSeq)) return;
  const repaired: IncState = { ...x, world: { ...freshWorldBlock(h.delta), singleDrillOnly: true } };
  if (validInc(repaired, h.delta, version, pilot) && repaired.bankCents <= passiveCapacity(repaired, h.delta))
    return { inc: repaired, refundCents: 0, levelsKept: true };
}
/** Keeps every field that still reads correctly; never charges or credits fans retroactively. */
function salvage(raw: unknown, delta: DeltaState, ladder: IncLadder, version: IncVersion = INC_VERSION, economyPilot: EconomyProfile = false): Salvage {
  const x = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown> & Partial<IncState>;
  const lad: IncLadder = x.ladder === 'phase2-200' || x.ladder === 'control-160' ? x.ladder : ladder;
  const c = ladderConfig(lad, version, economyPilot);
  let inc = freshInc(delta, lad, (int(x.recovered) ? x.recovered as number : 0) + 1, version, economyPilot);
  const loc = x.local as Record<string, unknown> | undefined;
  const levelsKept = int(x.tier, 0, c.maxTiers - 1) && Boolean(loc && typeof loc === 'object') &&
    TRACKS.every(t => int(loc![t], 0, tierCap(c, x.tier as number)));
  const useV2Authority = version === INC_VERSION_V2 || isExpandedLedger(delta.athlete.economy);
  let refundCents = 0;
  if (levelsKept) {
    const local = { ...zeroTracks() };
    for (const t of TRACKS) local[t] = loc![t] as number;
    const provable = useV2Authority ? provableIncRefundableCents(delta.athlete.economy) : null;
    const wings = validWings(c, x.tier as number, local, x.legacyWings) && int(x.legacyWings, 1, LEGACY_WING_CENTS.length) ? x.legacyWings as number : 0;
    const cost = investedCents(c, x.tier as number, local) + wingCents(wings);
    if (useV2Authority && provable !== cost) {
      return { inc, refundCents: 0, levelsKept: false, failClosed: true };
    }
    const legacySpend = int(x.spentCents) && x.spentCents! <= delta.athlete.economy.lifetimeSpentCents ? x.spentCents! : cost;
    inc = { ...inc, tier: x.tier as number, local, spentCents: useV2Authority ? cost : legacySpend, ...(wings ? { legacyWings: wings } : {}) };
  } else if (useV2Authority) {
    // Durable v2 recovery authority (Atlas §47.381): NEVER trust raw corrupt spentCents or global lifetimeSpentCents.
    // Refund strictly the provable unrefunded V0.2 principal; fail closed if authoritative evidence is absent.
    const provable = provableIncRefundableCents(delta.athlete.economy);
    if (provable === null) {
      return { inc, refundCents: 0, levelsKept: false, failClosed: true };
    }
    refundCents = provable;
  } else if (int(x.spentCents)) {
    const provable = Math.min(x.spentCents as number, delta.athlete.economy.lifetimeSpentCents);
    refundCents = Math.min(provable, ledgerHeadroom(delta));
  }
  const ff = x.fansFrom;
  if (ff && typeof ff === 'object' && int(ff.matches) && int(ff.content)) inc = { ...inc, fans: ff.matches + ff.content, fansFrom: { matches: ff.matches, content: ff.content } };
  else if (int(x.fans)) inc = { ...inc, fans: x.fans as number, fansFrom: { matches: x.fans as number, content: 0 } };
  if (int(x.bankCents)) inc = { ...inc, bankCents: Math.min(x.bankCents as number, bankCapacity(c, sponsorCentsH(delta) + audienceRate(c, inc.fans))) };
  if (int(x.remainder, 0, 3_599_999)) inc = { ...inc, remainder: x.remainder as number };
  if (int(x.contentDone)) inc = { ...inc, contentDone: x.contentDone as number };
  const ct = x.content as { remainingMs?: unknown } | null | undefined;
  if (ct && typeof ct === 'object' && int(ct.remainingMs, 1, c.contentMs)) inc = { ...inc, content: { remainingMs: ct.remainingMs as number } };
  const be = x.bonusEffort as Record<string, unknown> | undefined;
  if (be && typeof be === 'object' && (['power', 'agility', 'control', 'endurance'] as const).every(k => int(be[k])))
    inc = { ...inc, bonusEffort: { power: be.power as number, agility: be.agility as number, control: be.control as number, endurance: be.endurance as number } };
  const rp = x.reputation as { repeatTitles?: unknown } | undefined;
  if (rp && typeof rp === 'object' && int(rp.repeatTitles)) inc = { ...inc, reputation: { repeatTitles: rp.repeatTitles as number } };
  const sn = x.seen as Record<string, unknown> | undefined;
  if (sn && typeof sn === 'object' && ['matchSeq', 'wins', 'titles', 'cleared', 'clockMs'].every(k => int(sn[k])) &&
      (sn.matchSeq as number) <= delta.matchSeq && (sn.clockMs as number) <= delta.clockMs && (sn.wins as number) <= delta.wins &&
      (sn.titles as number) <= delta.titles && (sn.cleared as number) <= delta.cleared &&
      (!economyPilot || (isPilotRate(sn.sponsorBonusCentsH) && (sn.sponsorBonusCentsH as number) <= pilotSponsorBonusCentsH(delta))))
    inc = { ...inc, seen: { matchSeq: sn.matchSeq as number, wins: sn.wins as number, titles: sn.titles as number, cleared: sn.cleared as number,
      clockMs: sn.clockMs as number, blocked: typeof sn.blocked === 'boolean' ? sn.blocked : undefined, medals: int(sn.medals) && (sn.medals as number) <= medalCount(delta) ? sn.medals as number : medalCount(delta),
      ...(economyPilot ? { sponsorBonusCentsH: sn.sponsorBonusCentsH as number } : {}) } };
  // An isolated career keeps its history and choices; a damaged block restarts from the same persisted records.
  if (x.career !== undefined) inc = { ...inc, career: validCareer(x.career, delta.matchSeq) ? x.career : freshCareerBlock() };
  const singleDrillOnly = x.world?.singleDrillOnly === true;
  if (x.world !== undefined) inc = { ...inc, career: inc.career ?? freshCareerBlock(), world: validWorld(x.world, delta.matchSeq) ? x.world : { ...freshWorldBlock(delta), ...(singleDrillOnly ? { singleDrillOnly: true as const } : {}) } };
  return { inc: { ...inc, last: { kind: 'recovered', refundCents, levelsKept } }, refundCents, levelsKept };
}

/**
 * Idempotent settlement of everything the V0.2 block derives from the authority:
 * fans from newly settled matches, finished content, audience accrual and the single bank.
 * Running it twice on the same save changes nothing the second time.
 */
export function reconcile<H extends IncHost>(
  h: H,
  ladder: IncLadder = 'phase2-200',
  supportedVersion: IncVersion = INC_VERSION,
  economyPilot: EconomyProfile = false,
): H {
  const raw = h.inc as unknown;
  if (incompatibleIncHost(h, supportedVersion, economyPilot)) return h;
  let delta = h.delta;
  let inc: IncState;
  let quarantine = h.incQuarantine;
  if (raw === undefined) inc = freshInc(delta, ladder, undefined, supportedVersion, economyPilot);
  else if (validInc(raw, delta, supportedVersion, economyPilot)) inc = raw;
  else {
    const s = recoverJournalOnly(h, supportedVersion, economyPilot) ?? salvage(raw, delta, ladder, supportedVersion, economyPilot);
    // Insufficient durable evidence on v2: preserve the damaged state untouched and fail closed (never fabricate Cash).
    if (s.failClosed) return h;
    inc = s.inc;
    const rawCopy = boundedCopy(raw);
    const blockDigest = digestOf(rawCopy);
    const priorQuarantine = Array.isArray(h.incQuarantine) ? h.incQuarantine : [];
    const useV2Authority = supportedVersion === INC_VERSION_V2 || isExpandedLedger(delta.athlete.economy);
    let actualRefund = 0;
    if (s.refundCents > 0) {
      const paid = ledgerMove(
        delta,
        s.refundCents,
        'v02-recover-' + (inc.recovered ?? 1),
        useV2Authority ? 'inc-refund' : 'credit',
      );
      if (paid === delta) {
        // On v2, if a provable refund cannot be applied atomically (e.g. balance ceiling), fail closed without erasing damaged state.
        if (useV2Authority) return h;
      } else {
        delta = paid;
        actualRefund = s.refundCents;
      }
    }
    if (actualRefund !== s.refundCents) {
      inc = { ...inc, last: { kind: 'recovered', refundCents: actualRefund, levelsKept: s.levelsKept } };
    }
    // Diagnostic-only rolling quarantine (newest 3). Never used as refund deduplication authority on v2.
    quarantine = [...priorQuarantine, { clockMs: delta.clockMs, block: rawCopy, blockDigest, refundedCents: actualRefund }].slice(-3);
  }
  const c = configOf(inc);
  let fansMatch = 0, repeat = 0, unique = 0;
  const priorSetCounters = inc.seen;
  const medals = medalCount(delta);
  const seenMedals = inc.seen.medals ?? medals;
  if (delta.matchSeq > inc.seen.matchSeq) {
    const matches = delta.matchSeq - inc.seen.matchSeq;
    const wins = Math.min(matches, Math.max(0, delta.wins - inc.seen.wins));
    const titles = Math.min(wins, Math.max(0, delta.titles - inc.seen.titles));
    unique = Math.min(titles, Math.max(0, delta.cleared - inc.seen.cleared) + Math.max(0, medals - seenMedals));
    repeat = titles - unique;
    const f = inc.seen.cleared;
    fansMatch = wins * matchFans(c, true, false, f) + (matches - wins) * matchFans(c, false, false, f) +
      unique * titleFans(c, f, false) + repeat * titleFans(c, f, true);
    if (inc.career) fansMatch = withPercent(fansMatch, careerEffects(inc).crowd + showcaseCrowd(inc, delta.archive?.owned));
  }
  const elapsed = Math.max(0, delta.clockMs - inc.seen.clockMs);
  const blockedNow = contentBlocked(h);
  const wasBlocked = inc.seen.blocked ?? blockedNow;
  let content = inc.content, fansContent = 0, contentDone = inc.contentDone;
  if (content && elapsed > 0 && !blockedNow && !wasBlocked) {
    const remainingMs = content.remainingMs - elapsed;
    if (remainingMs > 0) content = { remainingMs };
    else {
      content = null;
      contentDone++;
      // Defined completion order: match deltas settle first, then clip gain evaluates at `inc.fans + fansMatch`.
      fansContent = clipFans(inc, trackYield(inc, 'computer'), uniqueMilestones(delta), inc.fans + fansMatch);
    }
  }
  // Bound elapsed independently for passive money accrual only (training & content timers use full `elapsed`).
  const moneyElapsed = Math.min(elapsed, bankHours(inc) * MS_PER_HOUR);
  // The authority stops its own sponsor accrual at the config cap. Career Reputation hours continue it here, at the
  // rate in force before any set settled in this step.
  const lateMs = inc.career ? Math.max(0, moneyElapsed - c.capHours * MS_PER_HOUR) : 0;
  const late = lateMs > 0 ? accrue(incomeRate({ ...delta, wins: inc.seen.wins, cleared: inc.seen.cleared }), lateMs, 0).gained : 0;
  // The base sponsor is already accrued by advanceDelta at its prior rate.
  // Add only the pilot supplement, also at the prior seen rate, to this same
  // bank (using the audience remainder). A new achievement never retroactively
  // changes elapsed income; repeat/reload only sees elapsed once.
  const priorExtra = economyPilot ? inc.seen.sponsorBonusCentsH! : 0;
  const aud = accrue(audienceCentsH(inc) + priorExtra, moneyElapsed, inc.remainder);
  const sponsor = delta.bankCents;
  if (sponsor > 0) delta = { ...delta, bankCents: 0 };
  const fans = inc.fans + fansMatch + fansContent;
  const capacity = passiveCapacity({ ...inc, fans }, delta);
  const room = Math.max(0, capacity - inc.bankCents);
  const add = safeAddCents(aud.gained, sponsor + late, MAX_TECHNICAL_LEDGER_CENTS) ?? MAX_TECHNICAL_LEDGER_CENTS;
  const bankCents = inc.bankCents + Math.min(room, add);
  const last: IncGain | null = fansMatch > 0 ? { kind: 'match', fans: fansMatch } : fansContent > 0 ? { kind: 'content', fans: fansContent } : inc.last;
  inc = { ...inc, fans, fansFrom: { matches: inc.fansFrom.matches + fansMatch, content: inc.fansFrom.content + fansContent },
    bankCents, remainder: add >= room ? 0 : aud.remainder, content, contentDone, last,
    ...(repeat > 0 || inc.reputation ? { reputation: { repeatTitles: (inc.reputation?.repeatTitles ?? 0) + repeat } } : {}),
    seen: { matchSeq: delta.matchSeq, wins: delta.wins, titles: delta.titles, cleared: delta.cleared, clockMs: delta.clockMs, medals, blocked: blockedNow, ...(economyPilot ? { sponsorBonusCentsH: pilotSponsorBonusCentsH(delta) } : {}) } };
  const career = settleCareer(delta, inc, cupTitles(h.rankedCupV1));
  if (career !== inc.career) inc = { ...inc, career };
  if (inc.world) {
    let world = settleWorld({ ...h, delta }, inc.world, career ? rankFor(renown(career)) : 0, priorSetCounters);
    const peak = peakMastery(delta, inc);
    if (peak && world.seq > inc.world.seq) world = rememberPeaks(world, Object.fromEntries(peak.axes.map(a => [a.axis, a.tier])) as Peaks);
    // A stopped drill ends the queue behind it; nothing starts by itself later.
    if (world.queue.length && !delta.development?.home) world = { ...world, queue: [] };
    if (world !== inc.world) inc = { ...inc, world };
  }
  return { ...h, delta, inc, ...(quarantine ? { incQuarantine: quarantine } : {}) };
}

export type IncOp =
  | { op: 'buy'; track: Track; count: number | 'max'; rankProject?: HomeRankProject }
  | { op: 'move' }
  | { op: 'wing' }
  | { op: 'content' }
  | { op: 'cancel-content' }
  | { op: 'collect' }
  /** Career Reputation TEST only. */
  | { op: 'career-perk'; id: string }
  | { op: 'career-project'; number: number }
  /** Career World TEST only. */
  | { op: 'world-lesson'; id: string | null }
  | { op: 'world-ambition'; id: string | null }
  | { op: 'world-guide'; note: GuideNote }
  /** Today's tasks: change one for another of the same kind, once a day. */
  | { op: 'world-daily-swap'; k: DailyKind }
  | { op: 'world-drill'; drill: DrillChoice }
  | { op: 'world-queue'; queue: readonly DrillChoice[] }
  | { op: 'world-stop' }
  /** Sponsor contracts: sign one of the offers, close the one that has ended or is not wanted, or take the money of a kept one. */
  | { op: 'world-deal'; brand: string | null }
  /** Things for the home: buy one, or put an owned one out or away. */
  | { op: 'world-thing'; id: string }
  /** Living Home TEST only, see livingHome/hook.ts. */
  | LivingOp;

export interface Quote { count: number; cost: number; nextPrice: number | null; afterYield: number; afterLevel: number }
export function quote(s: IncState, cash: number, t: Track, count: number | 'max'): Quote {
  const c = configOf(s);
  const q = bulkQuote(c, s.tier, s.local[t], cash, count === 'max' ? Infinity : count);
  const g = globalOrdinal(c, s.tier, s.local[t] + q.count);
  return { ...q, afterYield: yieldAt(c, g) + drillYield(s, t), afterLevel: g + 1 };
}
export type HomeRankProject = Readonly<{
  career: number; seq: number; tx: number; tier: number; track: PrimaryAxisId; trainer: number;
  rank: number; effort: number; remaining: number; cash: number; cost: number; keep: number; invest: number;
}>;

/** Existing economic choices only: a single level must remove exactly one full Short. */
export function homeRankProject(state: DeltaState, inc: IncState, track: PrimaryAxisId): HomeRankProject | undefined {
  if (inc.version !== INC_VERSION_V2 || !AXES.includes(track) || !state.development || !state.matchSeq ||
      state.trialPartner || state.tour?.active || inc.content || contentBlocked({delta:state,inc})) return;
  const rank = state.athlete.axes[track];
  if (rank >= DEVELOPMENT_CAP) return;
  const cash = state.athlete.economy.cashCents;
  const one = quote(inc, cash, track, 1);
  if (one.count !== 1 || one.cost <= 0) return;
  const { effort, goal } = effortProgress(state, track, incCurve(configOf(inc), inc));
  const remaining = goal - effort;
  if (remaining <= 0) return;
  const base = homeEffort(state, track);
  const steps = (yieldAtLevel: number) => Math.ceil(remaining / (base + trainingBonus(base, yieldAtLevel)));
  const keep = steps(trackYield(inc, track)), invest = steps(one.afterYield);
  if (keep > 3 || invest < 1 || keep !== invest + 1) return;
  return {career:state.athlete.createdAtMs, seq:state.matchSeq, tx:state.txSeq, tier:inc.tier, track,
    trainer:trackLevel(inc, track), rank, effort, remaining, cash, cost:one.cost, keep, invest};
}

/** 3.0 TEST: the next Legacy Wing's price, or null when none can be built here. */
export function wingQuote(s: IncState): number | null {
  const c = configOf(s), next = s.legacyWings ?? 0;
  return c.peakMasteryV1 && s.tier === c.maxTiers - 1 && allAtTierMax(s) && next < LEGACY_WING_CENTS.length ? LEGACY_WING_CENTS[next]! : null;
}
export function moveQuote(s: IncState): number | null {
  return allAtTierMax(s) ? movePrice(configOf(s), s.tier) : null;
}

/** Player actions. Returns null when the action is not allowed (nothing is written). */
export function act<H extends IncHost>(h: H, o: IncOp, supportedVersion?: IncVersion, economyPilot?: EconomyProfile): H | null {
  const inc = h.inc;
  if (!inc || !validInc(inc, h.delta, supportedVersion, economyPilot)) return null;
  const d = h.delta;
  switch (o.op) {
    case 'home-train': case 'home-stop': return livingAct(h, o);
    case 'buy': {
      if (d.draft || !TRACKS.includes(o.track) || (o.count !== 'max' && (!Number.isSafeInteger(o.count) || o.count < 1))) return null;
      if (o.rankProject) {
        if (o.count !== 1 || h.earth || o.track !== o.rankProject.track) return null;
        const actual = homeRankProject(d, inc, o.rankProject.track);
        if (!actual || !(Object.keys(actual) as Array<keyof HomeRankProject>).every(key => actual[key] === o.rankProject?.[key])) return null;
      }
      const q = quote(inc, d.athlete.economy.cashCents, o.track, o.count);
      if (q.count < 1 || (o.count !== 'max' && q.count !== o.count)) return null;
      const paid = ledgerMove(d, q.cost, 'v02-' + o.track + '-' + q.count, 'inc-debit');
      if (paid === d) return null;
      return { ...h, delta: paid, inc: { ...inc, local: { ...inc.local, [o.track]: inc.local[o.track] + q.count }, spentCents: inc.spentCents + q.cost,
        last: { kind: 'buy', track: o.track, count: q.count, cost: q.cost, level: q.afterLevel } } };
    }
    case 'move': {
      const cost = moveQuote(inc);
      if (d.draft || cost === null || cost > d.athlete.economy.cashCents) return null;
      const paid = ledgerMove(d, cost, 'v02-move-' + (inc.tier + 1), 'inc-debit');
      if (paid === d) return null;
      return { ...h, delta: paid, inc: { ...inc, tier: inc.tier + 1,
        local: { power: 0, agility: 0, control: 0, endurance: 0, computer: 0 }, spentCents: inc.spentCents + cost, last: { kind: 'move', tier: inc.tier + 1, cost } } };
    }
    case 'wing': {
      const cost = wingQuote(inc);
      if (d.draft || cost === null || cost > d.athlete.economy.cashCents) return null;
      const wing = (inc.legacyWings ?? 0) + 1;
      const paid = ledgerMove(d, cost, 'v02-wing-' + wing, 'inc-debit');
      if (paid === d) return null;
      return { ...h, delta: paid, inc: { ...inc, legacyWings: wing, spentCents: inc.spentCents + cost, last: { kind: 'wing', wing, cost } } };
    }
    case 'content':
      return inc.content || contentBlocked(h) ? null : { ...h, inc: { ...inc, content: { remainingMs: configOf(inc).contentMs } } };
    case 'cancel-content':
      return inc.content ? { ...h, inc: { ...inc, content: null } } : null;
    case 'career-perk': {
      const career = d.draft || !inc.career ? null : choosePerk(inc.career, o.id);
      return career ? { ...h, inc: { ...inc, career } } : null;
    }
    case 'career-project': {
      const project = nextProject(d, inc.career);
      if (d.draft || !inc.career || !project?.open || project.number !== o.number || project.cents > d.athlete.economy.cashCents) return null;
      // A gift to a club, not home infrastructure: an ordinary debit, outside the refundable home principal.
      const paid = ledgerMove(d, project.cents, 'career-project-' + project.number, 'debit');
      return paid === d ? null : { ...h, delta: paid, inc: { ...inc, career: { ...inc.career, projects: project.number } } };
    }
    case 'world-lesson': {
      const world = d.draft || !inc.world || !inc.career ? null : chooseLesson(d, inc.world, o.id, rankFor(renown(inc.career)));
      return world ? { ...h, inc: { ...inc, world } } : null;
    }
    case 'world-ambition': {
      const world = inc.world ? chooseAmbition(inc.world, o.id) : null;
      return world ? { ...h, inc: { ...inc, world } } : null;
    }
    case 'world-guide': {
      const world = inc.world ? rememberGuide(inc.world, o.note) : null;
      return world ? { ...h, inc: { ...inc, world } } : null;
    }
    case 'world-daily-swap': {
      const world = inc.world, daily = world ? swapDaily(world.daily, dailyContext(d, world.rivals), dailyDay(d.clockMs), o.k) : null;
      return world && daily ? { ...h, inc: { ...inc, world: { ...world, daily } } } : null;
    }
    case 'world-drill': {
      if (!inc.world?.singleDrillOnly || h.earth) return null;
      if (d.livingV1) return livingDrill(h, o.drill[0]);
      const next = startHomeProgram(d, o.drill[0], o.drill[1] === 1);
      return next === d ? null : { ...h, delta: next };
    }
    case 'world-queue': {
      const next = setQueue({ ...h, inc }, o.queue);
      return next ? { ...h, delta: next.delta, inc: { ...inc, world: next.world } } : null;
    }
    case 'world-stop': {
      const stopped = inc.world ? cancelHomeProgram(d) : d;
      return stopped === d ? null : { ...h, delta: stopped, inc: { ...inc, world: { ...inc.world!, queue: [] } } };
    }
    case 'world-deal': {
      const world = inc.world, now = world?.deals?.now;
      if (d.draft || !world) return null;
      if (o.brand !== null) {
        const deals = signDeal(d, world.deals, hourCents(inc, d), o.brand);
        return deals ? { ...h, inc: { ...inc, world: { ...world, deals } } } : null;
      }
      // A contract is given a set before it can be dropped, so the offers cannot be turned over like cards.
      if (!now || (!now.end && d.matchSeq <= now.from)) return null;
      // Paid once, together with closing the contract: a second tap finds nothing to close.
      const paid = now.end === 'kept' ? ledgerMove(d, now.cents, 'world-deal-' + (world.deals!.round + 1), 'credit') : d;
      if (now.end === 'kept' && paid === d) return null;
      return { ...h, delta: paid, inc: { ...inc, world: { ...world, deals: closeDeal(world.deals!) } } };
    }
    case 'world-thing': {
      const world = inc.world, next = world && !d.draft ? placeThing(d, world.things, world.deals, o.id) : null;
      if (!world || !next || next.cents > d.athlete.economy.cashCents) return null;
      // An ordinary purchase outside the refundable home principal, like a gift to a club.
      const paid = next.cents ? ledgerMove(d, next.cents, 'world-thing-' + o.id, 'debit') : d;
      if (next.cents && paid === d) return null;
      return { ...h, delta: paid, inc: { ...inc, world: { ...world, things: next.things } } };
    }
    case 'collect': {
      const cents = collectable(inc, d);
      if (cents < 1) return null;
      const paid = ledgerMove(d, cents, 'v02-collect', 'credit');
      if (paid === d) return null;
      return { ...h, delta: paid, inc: { ...inc, bankCents: inc.bankCents - cents, last: { kind: 'collect', cents } } };
    }
  }
}
