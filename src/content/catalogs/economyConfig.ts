/** Provisional integer-cents economy. W15 owns numerical balance. */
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
  leaguePrize: { court_opening: 1800, glass_challenge: 2400, club_final: 3200 },
  sponsorship: { minimumFans: 35, installmentCents: 1200, installments: 3, intervalMs: 6 * 3600_000 },
} as const;
