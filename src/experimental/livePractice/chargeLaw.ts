/**
 * Charge law 1 (Career World TEST): a stroke the player holds fills slowly. The fuller it is, the faster the ball and the slower
 * the player, evenly from the first moment. Auto keeps the short preparation of the earlier law. Measured: docs/charge-law-1.md.
 */
export type ChargeLawMark = { readonly chargeLawV1?: 1 };
export const hasChargeLawMark = (v: unknown): boolean => Boolean(v && typeof v === 'object' && Object.hasOwn(v, 'chargeLawV1'));

/** Ticks of holding to a full charge: 0.8 s. The earlier preparation took 24. */
export const CHARGE_TICKS = 48;
/** Share of speed and acceleration a full charge costs. */
const CHARGE_WEIGHT = .34;
export const chargeMobility = (charge: number): number => 1 - CHARGE_WEIGHT * Math.max(0, Math.min(1, charge));

/** Flight time of a held drive, on top of the ordinary preparation: longer below the even charge, shorter above it. */
const EVEN_CHARGE = .6, CHARGE_PACE = .5;
export const chargePace = (charge: number, comfort: number): number => 1 + CHARGE_PACE * (EVEN_CHARGE - charge) * (.35 + .65 * comfort);
