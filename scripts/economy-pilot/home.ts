/**
 * TEST-GO only — counterfactual home cost policy for the offline economy replay.
 * It is not imported by a runtime screen, save, ledger, or reward authority.
 * Integer-cent prices are continuous at the Home 4 boundary; all real trainer
 * and move prerequisites, effort yields, tier caps, and passive clocks remain
 * the existing Phase 2 rules. No free levels, extra stats, or compulsory move.
 */
import {
  globalOrdinal, IncConfig, movePrice, price, tierCap, tierStart, TRACKS, yieldAt,
} from '../../src/experimental/incrementalV02/economy';

export const HOME_PILOT_LABEL = 'Home-accessibility-v1';
const START_PRICE_SHARE = 0.30;
const EARLY_RATIO = 1.018;
const ASPIRATIONAL_RATIO = 1.04;
const ASPIRATIONAL_FROM_TIER = 3; // entry of home 4, g=74 on the present 25-level ladder

function checkOrdinal(config: IncConfig, g: number): void {
  if (!Number.isSafeInteger(g) || g < 0 || g >= config.maxTiers * config.levelsPerTier) {
    throw new RangeError('invalid trainer ordinal');
  }
}

/** Starts at $6 rather than $20 under PHASE2_V2. Early ratio grows gently;
 * the later ratio resumes faster escalation from the same unrounded anchor. */
export function pilotTrainerPrice(config: IncConfig, globalOrdinal: number): number {
  checkOrdinal(config, globalOrdinal);
  const boundary = Math.min(config.maxTiers * config.levelsPerTier - 1, tierStart(config, ASPIRATIONAL_FROM_TIER));
  const early = Math.min(globalOrdinal, boundary);
  const late = Math.max(0, globalOrdinal - boundary);
  const cents = Math.floor(config.c0 * START_PRICE_SHARE * EARLY_RATIO ** early * ASPIRATIONAL_RATIO ** late + 0.5);
  if (!Number.isSafeInteger(cents) || cents < 1) throw new RangeError('invalid challenger trainer price');
  return cents;
}

/** Same existing multiplier and tier-start requirement, new price curve only. */
export function pilotMovePrice(config: IncConfig, tier: number): number | null {
  if (!Number.isSafeInteger(tier) || tier < 0 || tier >= config.maxTiers) throw new RangeError('invalid tier');
  if (tier + 1 >= config.maxTiers) return null;
  return Math.floor(config.moveMult * pilotTrainerPrice(config, tierStart(config, tier + 1)) + 0.5);
}

const trainerPrice = (c: IncConfig, g: number, pilot: boolean) => pilot ? pilotTrainerPrice(c, g) : price(c, g);
const moveCost = (c: IncConfig, tier: number, pilot: boolean) => pilot ? pilotMovePrice(c, tier) : movePrice(c, tier);

export type HomeCost = Readonly<{ home: number; cashCents: number }>;

/** Cumulative *entry* cost, from fresh Home 1, of maxing every required
 * trainer and legally moving through the original tier gates.
 * Excludes final-home trainer purchases, which do not unlock another home. */
export function cumulativeHomeCosts(config: IncConfig, pilot: boolean): HomeCost[] {
  const result: HomeCost[] = [{ home: 1, cashCents: 0 }];
  let spent = 0;
  for (let tier = 0; tier < config.maxTiers - 1; tier += 1) {
    for (let local = 0; local < tierCap(config, tier); local += 1) {
      spent += TRACKS.length * trainerPrice(config, globalOrdinal(config, tier, local), pilot);
    }
    spent += moveCost(config, tier, pilot)!;
    result.push({ home: tier + 2, cashCents: spent });
  }
  return result;
}

export type ProjectedHome = Readonly<{
  home: number;
  purchases: number;
  local: readonly number[];
  totalSpentCents: number;
  remainingCents: number;
}>;

/**
 * Matched home-first *budget* projection only: buy the lowest-priced eligible
 * trainer next (round-robin on ties); a move is bought only after every track
 * is maxed AND the move is affordable. The allocated budget is supplied by
 * the caller from existing earned Cash (or a clearly stated sensitivity).
 * No credit, budget mutation, ledger, stat, or simulated match authority here.
 */
export function projectHomeBudget(config: IncConfig, budgetCents: number, pilot: boolean): ProjectedHome {
  if (!Number.isSafeInteger(budgetCents) || budgetCents < 0) throw new RangeError('invalid home budget');
  let tier = 0;
  let purchases = 0;
  let local = Array<number>(TRACKS.length).fill(0);
  let remaining = budgetCents;
  while (tier < config.maxTiers) {
    const cap = tierCap(config, tier);
    const eligible = local.map((n,i)=>({n,i})).filter(entry=>entry.n<cap).sort((a,b)=>a.n-b.n || a.i-b.i);
    if (eligible.length) {
      const next = eligible[0]!;
      const cents = trainerPrice(config, globalOrdinal(config, tier, next.n), pilot);
      if (remaining < cents) break;
      remaining -= cents;
      purchases += 1;
      local[next.i]! += 1;
      continue;
    }
    const cents = moveCost(config, tier, pilot);
    if (cents === null || remaining < cents) break;
    remaining -= cents;
    tier += 1;
    local = Array<number>(TRACKS.length).fill(0);
  }
  return { home: tier + 1, purchases, local, totalSpentCents: budgetCents - remaining, remainingCents: remaining };
}

/** Affordability alone grants runaway multiplicative trainer yield at early
 * reachable homes. For fresh TEST only, preserve the first milestone exactly,
 * then use the existing +0.1x per ordinal without stacking milestone multipliers.
 * This never exceeds the original yield, never retroactively reinterprets owned
 * trainer levels, and still gives a positive benefit for every purchase. */
export function pilotTrainerYield(config: IncConfig, ordinal: number): number {
  checkOrdinal(config,ordinal);
  const anchor = Math.min(9, config.maxTiers * config.levelsPerTier - 1);
  return ordinal <= anchor ? yieldAt(config,ordinal) : Math.min(yieldAt(config,ordinal),yieldAt(config,anchor)+config.yieldStep*(ordinal-anchor));
}
