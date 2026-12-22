/**
 * V0.2 incremental economy, pure and configurable (Atlas §47.367–370, Phase 2 model).
 * Every money value is integer cents, every yield is integer permille (1000 = x1.0).
 * Ported 1:1 from padel-economy-model/model.py (eq_price, eq_yield, tier_start,
 * tier_cap, move_price, effort_req, xp_need, audience_base, accrue, content gain).
 */
import {
  accrueExactCents,
  MAX_TECHNICAL_LEDGER_CENTS,
  safeAddCents,
  safeMulCents,
} from '../../core/economy/ledger';

export const TRACKS = ['power', 'agility', 'control', 'endurance', 'computer'] as const;
export type Track = typeof TRACKS[number];
export const TRAINING_TRACKS = ['power', 'agility', 'control', 'endurance'] as const;

export type FanCurveId = 'linear-v1' | 'f1-fame-reach';

export interface IncConfig {
  c0: number; r: number; levelsPerTier: number; maxTiers: number;
  yieldStep: number; milestones: ReadonlyArray<readonly [level: number, permille: number]>;
  moveMult: number;
  effortBase: number; effortStep: number; effortGrowth: number; effortGrowthFrom: number; effortCap: number;
  xpBase: number; xpGrowth: number;
  fanWin: number; fanLoss: number; fanTitle: number; contentFans: number; contentMs: number;
  famePerTitle: number; audienceCentsPerKFanH: number; audienceExp: number; capHours: number;
  /** Repeat titles (defences of a title already won) pay this share of the title fans and never raise fame. */
  repeatTitlePermille: number;
  /** Optional sustainable audience curve (absent on v1 = legacy linear clip gain). */
  fanCurve?: FanCurveId;
  /** Sublinear scaling exponent on Computer trainer yield for clip fan pull (F1 default 0.60). */
  computerFanExp?: number;
  /** Base market reach scale K0 in fans before sporting fame & Computer multipliers (F1 default 350). */
  reachBase?: number;
  /** Sporting fame exponent in market reach K (F1 default 1.35). */
  reachFameExp?: number;
  /** Computer quality exponent in market reach K (F1 default 0.45). */
  reachPcExp?: number;
  /** A separately pinned fresh-only home policy. Absent on every legacy config. */
  homePilotV1?: Readonly<{
    initialPermille: 300; earlyRatio: 1.018; lateRatio: 1.04; lateFromTier: 3; yieldAnchor: 9;
  }>;
  /** Challenger only: the per-level trainer gain after the anchor halves every `everyTiers` homes from `fromTier`. */
  yieldTaperV1?: Readonly<{ fromTier: 2; everyTiers: 2 }>;
  /** 3.0 TEST only: Home drills after the stat cap feed Peak Mastery; each home raises the reachable tier. */
  peakMasteryV1?: true;
}

/** Phase 2 baseline: 8 homes x 25 levels = 200 levels, r = 1.06 (manager §47.369: r1.06 first). */
export const PHASE2: IncConfig = Object.freeze({
  c0: 2000, r: 1.06, levelsPerTier: 25, maxTiers: 8,
  yieldStep: 100, milestones: [[10, 1500], [25, 1500], [50, 1500], [75, 1500], [100, 1500], [125, 1500], [150, 1500], [175, 1500], [200, 1500]] as const,
  moveMult: 5,
  effortBase: 10, effortStep: 5, effortGrowth: 1.6, effortGrowthFrom: 12, effortCap: 30,
  xpBase: 10, xpGrowth: 1.10,
  fanWin: 6, fanLoss: 2, fanTitle: 60, contentFans: 20, contentMs: 60_000,
  famePerTitle: 1000, audienceCentsPerKFanH: 3000, audienceExp: 0.85, capHours: 8,
  repeatTitlePermille: 250,
});
/** Same ladder squeezed to 8 x 20 = 160 levels; the Phase 2 control ladder used r = 1.0756. */
export const CONTROL_160: IncConfig = Object.freeze({ ...PHASE2, levelsPerTier: 20, r: 1.0756,
  milestones: [[10, 1500], [20, 1500], [40, 1500], [60, 1500], [80, 1500], [100, 1500], [120, 1500], [140, 1500], [160, 1500]] as const });

/**
 * Experimental v2 sustainable audience configurations (Atlas §47.380 GO-2A / GO-3A).
 * Preserves exact PHASE2 / CONTROL_160 infrastructure prices (r = 1.06 / 1.0756), yields, tiers,
 * audienceExp = 0.85, and existing 8h free offline comparator; adds F1_fame_reach diminishing returns.
 */
export const PHASE2_V2: IncConfig = Object.freeze({
  ...PHASE2,
  fanCurve: 'f1-fame-reach' as const,
  contentFans: 20,
  computerFanExp: 0.60,
  reachBase: 350,
  reachFameExp: 1.35,
  reachPcExp: 0.45,
  audienceExp: 0.85,
  r: 1.06,
  capHours: 8,
});
export const CONTROL_160_V2: IncConfig = Object.freeze({
  ...CONTROL_160,
  fanCurve: 'f1-fame-reach' as const,
  contentFans: 20,
  computerFanExp: 0.60,
  reachBase: 350,
  reachFameExp: 1.35,
  reachPcExp: 0.45,
  audienceExp: 0.85,
  capHours: 8,
});

/** Immutable Economy Pilot configuration. Price and trainer yields only;
 * no existing curve, gate, threshold, income cap, or other parameter changes. */
export const PHASE2_ECONOMY_PILOT_V1: IncConfig = Object.freeze({
  ...PHASE2_V2,
  homePilotV1: Object.freeze({
    initialPermille: 300, earlyRatio: 1.018, lateRatio: 1.04, lateFromTier: 3, yieldAnchor: 9,
  } as const),
});

/** Conservative challenger: the same guarded Home prices, with bounded trainer effectiveness.
 * Homes 1–2 keep +0.1x per level after the first milestone; Homes 3–4 add half that, 5–6 a quarter, 7–8 an eighth,
 * so every Home still improves trainers but drill effort converges instead of growing linearly to the last level. */
export const PHASE2_ECONOMY_CHALLENGER_V1: IncConfig = Object.freeze({
  ...PHASE2_ECONOMY_PILOT_V1,
  yieldTaperV1: Object.freeze({ fromTier: 2, everyTiers: 2 } as const),
});

/** RPG & Incremental 3.0 TEST only: optional one-time Legacy Wings at the completed final home. Each wing raises
 * the Peak Mastery ceiling by one tier (IX, then X); no stat, PP, Cash or item. Prices in cents. */
export const LEGACY_WING_CENTS = [7_500_000, 15_000_000] as const;
export const wingCents = (wings: number) => LEGACY_WING_CENTS.slice(0, wings).reduce((n: number, x) => n + x, 0);

/** RPG & Incremental 3.0 TEST: the challenger's Home prices and taper, plus Peak Mastery. */
export const PHASE2_RPG_INCREMENTAL3_V1: IncConfig = Object.freeze({
  ...PHASE2_ECONOMY_CHALLENGER_V1,
  peakMasteryV1: true as const,
});

/** Validates typed configuration parameters (Atlas §47.374 / §47.380 fail-closed guardrail). */
export function validIncConfig(c: IncConfig): boolean {
  const pos = (v: number) => Number.isFinite(v) && v > 0;
  const nonNeg = (v: number) => Number.isFinite(v) && v >= 0;
  if (
    !Number.isSafeInteger(c.c0) || c.c0 < 1 ||
    !pos(c.r) || c.r <= 1 ||
    !Number.isSafeInteger(c.levelsPerTier) || c.levelsPerTier < 2 ||
    !Number.isSafeInteger(c.maxTiers) || c.maxTiers < 1 ||
    !Number.isSafeInteger(c.capHours) || c.capHours < 1 || c.capHours > 24 ||
    !pos(c.audienceExp) || c.audienceExp > 1 ||
    !Number.isSafeInteger(c.contentFans) || c.contentFans < 1
  ) {
    return false;
  }
  if (c.homePilotV1 !== undefined) {
    const p = c.homePilotV1;
    if (p.initialPermille !== 300 || p.earlyRatio !== 1.018 || p.lateRatio !== 1.04 ||
        p.lateFromTier !== 3 || p.yieldAnchor !== 9 || c.levelsPerTier !== 25 || c.maxTiers !== 8) return false;
  }
  if (c.peakMasteryV1 !== undefined && (c.peakMasteryV1 !== true || c.yieldTaperV1 === undefined)) return false;
  if (c.yieldTaperV1 !== undefined && (c.homePilotV1 === undefined || c.yieldTaperV1.fromTier !== 2 || c.yieldTaperV1.everyTiers !== 2)) return false;
  if (c.fanCurve !== undefined && c.fanCurve !== 'linear-v1' && c.fanCurve !== 'f1-fame-reach') {
    return false;
  }
  if (c.fanCurve === 'f1-fame-reach') {
    if (
      !pos(c.computerFanExp ?? -1) || (c.computerFanExp ?? 0) > 1 ||
      !Number.isSafeInteger(c.reachBase ?? -1) || (c.reachBase ?? 0) < 1 ||
      !nonNeg(c.reachFameExp ?? -1) ||
      !nonNeg(c.reachPcExp ?? -1)
    ) {
      return false;
    }
  }
  return true;
}

export const totalLevels = (c: IncConfig) => c.levelsPerTier * c.maxTiers;

/** Price of the purchase at global ordinal g (g levels already bought; level L = g + 1). */
export function price(c: IncConfig, g: number): number {
  const p = c.homePilotV1;
  if (p) {
    const boundary = Math.min(totalLevels(c) - 1, tierStart(c, p.lateFromTier));
    const early = Math.min(g, boundary), late = Math.max(0, g - boundary);
    return Math.floor(c.c0 * (p.initialPermille / 1000) * p.earlyRatio ** early * p.lateRatio ** late + 0.5);
  }
  return Math.floor(c.c0 * c.r ** g + 0.5);
}
/** Yield permille at global ordinal g. Level 1 (nothing bought) = 1000. */
export function yieldAt(c: IncConfig, g: number): number {
  const L = g + 1;
  let y = 1000 + c.yieldStep * (L - 1);
  for (const [lvl, mult] of c.milestones) if (L >= lvl) y = Math.floor(y * mult / 1000);
  const p = c.homePilotV1;
  if (p && g > p.yieldAnchor) {
    // Preserve the existing first milestone then add the same per-level linear
    // benefit, without faster affordable compounding of later multipliers.
    const anchor = yieldAt(c, p.yieldAnchor);
    if (c.yieldTaperV1) {
      const { fromTier, everyTiers } = c.yieldTaperV1;
      let gain = 0;
      for (let o = p.yieldAnchor + 1; o <= g; o++) {
        const tier = Math.min(c.maxTiers - 1, Math.floor((o + 1) / c.levelsPerTier));
        const halvings = tier < fromTier ? 0 : Math.floor((tier - fromTier) / everyTiers) + 1;
        gain += Math.floor(c.yieldStep / 2 ** halvings);
      }
      return Math.min(y, anchor + gain);
    }
    return Math.min(y, anchor + c.yieldStep * (g - p.yieldAnchor));
  }
  return y;
}
export const isMilestone = (c: IncConfig, level: number) => c.milestones.some(([l]) => l === level);
export function nextMilestone(c: IncConfig, level: number): number | null {
  const m = c.milestones.find(([l]) => l > level);
  return m ? m[0] : null;
}
/** Global ordinal where tier t starts. Tier 0 covers levels 1..K; the last level of tier t is the first of tier t + 1. */
export const tierStart = (c: IncConfig, t: number) => (t === 0 ? 0 : c.levelsPerTier * t - 1);
/** Purchases available inside tier t (K - 1 in tier 0, K afterwards). */
export const tierCap = (c: IncConfig, t: number) => tierStart(c, t + 1) - tierStart(c, t);
export const globalOrdinal = (c: IncConfig, tier: number, local: number) => tierStart(c, tier) + local;
export const levelOf = (c: IncConfig, tier: number, local: number) => globalOrdinal(c, tier, local) + 1;

export interface BulkQuote { count: number; cost: number; nextPrice: number | null }
/** Cost of buying up to `want` next levels inside the current tier with `cash` cents (Buy 1 = want 1, Buy Max = Infinity). */
export function bulkQuote(c: IncConfig, tier: number, local: number, cash: number, want = Infinity): BulkQuote {
  const room = tierCap(c, tier) - local;
  let count = 0, cost = 0;
  while (count < room && count < want) {
    const p = price(c, globalOrdinal(c, tier, local + count));
    const nextCost = safeAddCents(cost, p, Number.MAX_SAFE_INTEGER);
    if (nextCost === null || nextCost > cash) break;
    cost = nextCost; count++;
  }
  const nextPrice = local + count < tierCap(c, tier) ? price(c, globalOrdinal(c, tier, local + count)) : null;
  return { count, cost, nextPrice };
}
/** Price of moving from tier t to t + 1; null when no further tier exists. The all-tracks-at-max gate is in state.ts. */
export function movePrice(c: IncConfig, tier: number): number | null {
  if (tier + 1 >= c.maxTiers) return null;
  return Math.floor(c.moveMult * price(c, tierStart(c, tier + 1)) + 0.5);
}

/** Effort to go from attribute level to level + 1: 10 + 5L up to L12 (development.ts), x1.6 per level above. */
export function effortRequirement(c: IncConfig, level: number): number | null {
  if (level >= c.effortCap) return null;
  let v = c.effortBase + c.effortStep * level;
  if (level > c.effortGrowthFrom) v *= c.effortGrowth ** (level - c.effortGrowthFrom);
  return Math.ceil(v - 1e-9);
}
/** Cumulative character XP to reach `level` (1-based); kept separate from attributes. */
export function xpForLevel(c: IncConfig, level: number): number {
  let total = 0;
  for (let L = 1; L <= level; L++) total += Math.floor(c.xpBase * c.xpGrowth ** (L - 1) + 0.5);
  return total;
}

/** Bonus effort a completed drill earns from its trainer: base effort x (yield - 1), floored. */
export const trainingBonus = (baseEffort: number, yieldPermille: number) =>
  Math.max(0, Math.floor(baseEffort * (yieldPermille - 1000) / 1000));

/** Fans from one settled match. `frontier` is the 0-based frontier the match was played at. */
export function matchFans(c: IncConfig, won: boolean, titleWon: boolean, frontier: number): number {
  return (won ? c.fanWin * (frontier + 1) : c.fanLoss) + (titleWon ? c.fanTitle * (frontier + 1) : 0);
}
/** Fame multiplier permille: +1.0x per unique sporting milestone (first title at a frontier, first medal
 * in an arena event). Repeat titles never raise it, so permanent reach is bounded by real milestones. */
export const famePermille = (c: IncConfig, milestones: number) => 1000 + c.famePerTitle * Math.max(0, milestones);
/**
 * Fans from one optional content action. The computer raises fan gain only, never income directly.
 * - Legacy v1 (`fanCurve` absent or `'linear-v1'`): floor(floor(contentFans * yield) * fame).
 * - Sustainable v2 (`fanCurve === 'f1-fame-reach'`): hyperbolic fame-anchored reach saturation:
 *     base  = contentFans * Y^computerFanExp * M
 *     reach = reachBase * M^reachFameExp * Y^reachPcExp
 *     gain  = max(1, floor(base / (1 + currentFans / reach)))
 *   Nondecreasing in computerYield & milestones (under integer floor), nonincreasing in currentFans,
 *   floor 1 (no hard fan cap, no decay). Preview and actual credit call this exact function at the same fan count.
 */
export function contentFans(c: IncConfig, computerYield: number, milestones: number, currentFans = 0): number {
  if (c.fanCurve !== 'f1-fame-reach') {
    return Math.floor(Math.floor(c.contentFans * computerYield / 1000) * famePermille(c, milestones) / 1000);
  }
  const Y = Math.max(1, computerYield / 1000);
  const M = famePermille(c, milestones) / 1000;
  const alpha = c.computerFanExp ?? 0.60;
  const k0 = c.reachBase ?? 350;
  const beta = c.reachFameExp ?? 1.35;
  const delta = c.reachPcExp ?? 0.45;
  const base = c.contentFans * (Y ** alpha) * M;
  const reach = k0 * (M ** beta) * (Y ** delta);
  const fans = Math.max(0, Number.isFinite(currentFans) ? currentFans : 0);
  const raw = reach > 0 ? base / (1 + fans / reach) : 1;
  if (!Number.isFinite(raw) || raw <= 1) return 1;
  return Math.min(Number.MAX_SAFE_INTEGER, Math.max(1, Math.floor(raw)));
}
/** Title fans: a first title at a frontier pays in full; a repeat title pays `repeatTitlePermille`. */
export const titleFans = (c: IncConfig, frontier: number, repeat: boolean) =>
  Math.floor(c.fanTitle * (frontier + 1) * (repeat ? c.repeatTitlePermille : 1000) / 1000);

/** Legacy character thresholds (lib/legacies/progression.ts): levels 1-8 and their skill points stay exactly as they are (D19). */
export const LEGACY_XP_THRESHOLDS = [10, 20, 35, 50, 70, 95, 125, 160] as const;
/**
 * Cumulative XP to reach character `level` with the wired curve: the legacy thresholds through level 8,
 * then each further level costs the last legacy step (35) grown by xpGrowth per level (exponential, +10%).
 * No level ever needs less XP than before, so no existing save loses a level.
 */
export function careerXpThreshold(c: IncConfig, level: number): number {
  if (level <= 0) return 0;
  const n = LEGACY_XP_THRESHOLDS.length;
  if (level <= n) return LEGACY_XP_THRESHOLDS[level - 1];
  let total: number = LEGACY_XP_THRESHOLDS[n - 1];
  for (let L = n + 1; L <= level; L++) total += Math.floor(35 * c.xpGrowth ** (L - n) + 0.5);
  return total;
}
export function careerLevel(c: IncConfig, xp: number): number {
  let level = 0;
  while (careerXpThreshold(c, level + 1) <= xp) level++;
  return level;
}
/** Normalized audience income in cents per hour: 1,000 fans = $30/h at coef 3000, soft-capped by exp 0.85. */
export function audienceRate(c: IncConfig, fans: number): number {
  return fans <= 0 ? 0 : Math.floor(c.audienceCentsPerKFanH * (fans / 1000) ** c.audienceExp);
}
export interface Accrual { gained: number; remainder: number }
/** Exact integer accrual of `rateCentsH` over `ms`, carrying sub-cent remainder via BigInt intermediate. */
export function accrue(rateCentsH: number, ms: number, remainder: number, maxGained = MAX_TECHNICAL_LEDGER_CENTS): Accrual {
  if (rateCentsH <= 0 || ms <= 0) return { gained: 0, remainder };
  return accrueExactCents(rateCentsH, ms, remainder, maxGained);
}
/** One bounded bank: capacity = cap hours x combined passive rate (preflight overflow-safe). */
export const bankCapacity = (c: IncConfig, combinedRateCentsH: number) =>
  safeMulCents(combinedRateCentsH, c.capHours, MAX_TECHNICAL_LEDGER_CENTS) ?? MAX_TECHNICAL_LEDGER_CENTS;
