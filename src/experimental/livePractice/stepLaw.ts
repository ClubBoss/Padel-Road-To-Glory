/**
 * Step law 1 (Career World TEST): while the thumb leads the player, only the thumb does. The player walks before the serve too, unless
 * they serve, stops and turns harder than they start, and gathers speed again right after the racket has met the ball. Without a thumb nothing changes: Auto, the partner and
 * the rivals move as before. A set without the mark replays as before. Measured: docs/step-law-1.md.
 */
export type StepLawMark = { readonly stepLawV1?: 1 };
export const hasStepLawMark = (v: unknown): boolean => Boolean(v && typeof v === 'object' && Object.hasOwn(v, 'stepLawV1'));

/** How much harder the player brakes than they gather speed. */
const BRAKE = 1.7;
/** `along`: how much the thumb still wants the way the player runs now. Nothing or the other way means brake; a mere change of pace or a swing does not. */
export const brakeGrip = (along: number): number => along <= 0 ? BRAKE : 1;

/** Share of the speed left during a stroke. */
export const STROKE_MOBILITY = .47;
/** After the hit the share grows evenly back to all of it by the end of the follow-through. */
export const followMobility = (sinceHit: number, followThrough: number): number =>
  STROKE_MOBILITY + (1 - STROKE_MOBILITY) * Math.max(0, Math.min(1, sinceHit / followThrough));
