// Historical schedules are append-only. A missing version is a W13 receipt.
export const CURRENT_PAYOUT_VERSION = 2;

export type PayoutCompetitionTier = 'local' | 'regional' | 'champion';

export interface PayoutScheduleDef {
  readonly leaguePrize: Readonly<{ court_opening: number; glass_challenge: number; club_final: number }>;
  readonly leagueCurve: Readonly<{ maxSteps: number; stepCents: number }>;
  readonly leagueTierMult?: Readonly<Record<PayoutCompetitionTier, number>>;
  readonly leagueLossShare?: number;
  readonly leagueXp?: Readonly<Record<PayoutCompetitionTier, Readonly<{ win: number; loss: number }>>>;
  readonly cupPrize: Readonly<{ regional: number; elite: number }>;
  readonly seasonContract: Readonly<{ club_ambassador: number; performance: number; development: number }>;
  readonly sponsorship: Readonly<{
    minimumFans: number;
    installmentCents: number;
    installments: number;
    intervalMs: number;
    tierInstallmentCents?: Readonly<Record<PayoutCompetitionTier, number>>;
  }>;
}

const PAYOUT_SCHEDULES: Readonly<Record<1 | 2, PayoutScheduleDef>> = {
  1: {
    leaguePrize: { court_opening: 1800, glass_challenge: 2400, club_final: 3200 },
    leagueCurve: { maxSteps: 6, stepCents: 400 },
    cupPrize: { regional: 9000, elite: 16000 },
    seasonContract: { club_ambassador: 1800, performance: 6500, development: 4200 },
    sponsorship: { minimumFans: 35, installmentCents: 1200, installments: 3, intervalMs: 6 * 3600_000 },
  },
  2: {
    leaguePrize: { court_opening: 2000, glass_challenge: 2800, club_final: 3800 },
    leagueCurve: { maxSteps: 6, stepCents: 400 },
    leagueTierMult: { local: 1.0, regional: 1.45, champion: 1.85 },
    leagueLossShare: 0.3,
    leagueXp: {
      local: { win: 36, loss: 20 },
      regional: { win: 52, loss: 28 },
      champion: { win: 72, loss: 38 },
    },
    cupPrize: { regional: 14000, elite: 26000 },
    seasonContract: { club_ambassador: 3200, performance: 10500, development: 6800 },
    sponsorship: {
      minimumFans: 20,
      installmentCents: 2200,
      installments: 4,
      intervalMs: 2 * 3600_000,
      tierInstallmentCents: { local: 2200, regional: 4200, champion: 7200 },
    },
  },
} as const;

export function payoutSchedule(version: unknown): PayoutScheduleDef | undefined {
  const id = version === undefined ? 1 : version;
  return typeof id === 'number' && Object.hasOwn(PAYOUT_SCHEDULES, id)
    ? PAYOUT_SCHEDULES[id as keyof typeof PAYOUT_SCHEDULES]
    : undefined;
}

export function leagueMatchPayoutCents(
  schedule: PayoutScheduleDef,
  fixtureId: 'court_opening' | 'glass_challenge' | 'club_final',
  ordinal: number,
  tier: PayoutCompetitionTier,
  won: boolean,
): number {
  const seasonSteps = Math.min(schedule.leagueCurve.maxSteps, Math.floor(ordinal / 3));
  const baseWin = schedule.leaguePrize[fixtureId] + seasonSteps * schedule.leagueCurve.stepCents;
  const mult = schedule.leagueTierMult?.[tier] ?? 1;
  const winCents = mult === 1 ? baseWin : Math.round((baseWin * mult) / 100) * 100;
  if (won) return winCents;
  const lossShare = schedule.leagueLossShare ?? 0;
  return lossShare > 0 ? Math.round((winCents * lossShare) / 100) * 100 : 0;
}

export function leagueMatchXp(
  schedule: PayoutScheduleDef,
  tier: PayoutCompetitionTier,
  won: boolean,
): number {
  const tierXp = schedule.leagueXp?.[tier];
  if (tierXp) return won ? tierXp.win : tierXp.loss;
  return won ? 36 : 20;
}

export function sponsorshipInstallmentCents(
  schedule: PayoutScheduleDef,
  tier: PayoutCompetitionTier = 'local',
): number {
  return schedule.sponsorship.tierInstallmentCents?.[tier] ?? schedule.sponsorship.installmentCents;
}

/** Centralized versioned integer-cents economy (W18 Hybrid B+D balance). */
export const ECONOMY = {
  startingCashCents: {
    cafe_runner: 18500,
    club_intern: 15500,
    weekend_recreational: 16500,
  },
  costCents: {
    train_bandeja_clinic: 1200,
    train_explosive_gym: 1400,
    train_agility_ladder: 800,
    eat_recovery_meal: 1100,
  },
  basePayCents: {
    work_cafe_shift: 3000,
    work_courier_run: 2200,
    work_proshop_desk: 4600,
    work_club_clinic: 5400,
  },
  priceCents: {
    racket_light_control: 5500,
    racket_balanced_hybrid: 6500,
    racket_heavy_power: 7200,
    bed_recovery_daybed: 4800,
    gear_mobility_kit: 4200,
    desk_tactics_board: 5800,
    desk_film_station: 3600,
    decor_thrift_lamp: 1800,
    decor_calm_aquarium: 6800,
  },
  housing: { studio: 14500, loft: 34000, studioTradeIn: 11500 },
  ...PAYOUT_SCHEDULES[CURRENT_PAYOUT_VERSION],
} as const;
