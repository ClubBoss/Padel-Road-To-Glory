import { advanceBall, driveToCapped, otherTeam, sideOf, type Ball, type Position } from './ball';
import { preferSoftAngleA1 } from './softAngleA1';

export type MasteryOption = 'soft-angle' | 'recovery-reset' | 'net-closer' | 'bandeja-bite';
export type MasteryContact = 'volley' | 'glass-return' | 'overhead' | 'other';
export interface MasteryAim {
  readonly x: number;
  readonly z: number;
  readonly arc: number;
}
export interface ProjectedMasteryFlight {
  readonly ball: Readonly<Ball>;
  readonly bounce: Readonly<Position>;
  readonly flightSeconds: number;
}
export interface MasteryDecision {
  readonly option: MasteryOption;
  readonly aim: MasteryAim;
}
export interface MasteryContext {
  /** Passed only at an actually legal, reachable Alex contact; never from a prediction. */
  readonly contact: MasteryContact;
  readonly manual: boolean;
  /** Exact unassisted target after ordinary safety and selection. */
  readonly ordinary: MasteryAim;
  readonly incoming: Readonly<Ball>;
  readonly paceCap: number;
  readonly option?: MasteryDecision;
  /** Only the authority-approved learned and loaded feature, never gear or a temporary bonus. */
  readonly enabled: boolean;
  /** Higher gives the defending pair an easier return; use the ordinary court probe for both. */
  returnSlack(flight: ProjectedMasteryFlight): number | undefined;
  /** Higher means greater actual pair recovery margin at the first viable opposing contact. */
  resetMargin?(flight: ProjectedMasteryFlight): number | undefined;
}
const expectedContact: Record<MasteryOption, MasteryContact> = {
  'soft-angle': 'volley', 'recovery-reset': 'glass-return', 'net-closer': 'overhead', 'bandeja-bite': 'overhead',
};

/** Evaluate without mutating the live ball or consuming RNG. Legal nominal bounce
 * is a prerequisite, not a guarantee for the ordinary scattered execution. */
export function nominalMasteryFlight(
  incoming: Readonly<Ball>, aim: MasteryAim, paceCap: number,
): ProjectedMasteryFlight | undefined {
  if (![aim.x, aim.z, aim.arc].every(Number.isFinite) || aim.arc <= 0 ||
      !(paceCap > 0) || incoming.z === 0) return;
  const hitter = otherTeam(incoming.hitter);
  if (sideOf(incoming.z) !== hitter || aim.z === 0 || sideOf(aim.z) === hitter) return;
  const ball = { ...incoming };
  if (!driveToCapped(ball, aim.x, aim.z, aim.arc, hitter, paceCap)) return;
  const probe = { ...ball };
  const dt = 1 / 60;
  for (let tick = 1; tick <= 144; tick += 1) {
    let bounce: Position | undefined, illegal = false;
    const ended = advanceBall(probe, dt, c => {
      if (bounce || illegal) return;
      if (c.surface !== 'floor' || c.team !== otherTeam(hitter)) illegal = true;
      else bounce = { x: c.x, y: c.y, z: c.z };
    });
    if (illegal) return;
    if (bounce) return { ball, bounce, flightSeconds: tick * dt };
    if (ended) return;
  }
}

/** Undefined means keep the exact original action and aim. Never invent a new
 * shot family: candidates are alternative legal targets/flights of that contact. */
export function selectD23AthleteMastery(ctx: MasteryContext): MasteryDecision | undefined {
  const candidate = ctx.option;
  if (ctx.manual || !ctx.enabled || !candidate || expectedContact[candidate.option] !== ctx.contact) return;
  if (ctx.contact === 'glass-return' && !ctx.incoming.offGlass) return;
  if (ctx.contact !== 'glass-return' && ctx.incoming.offGlass) return;
  if (candidate.aim.x === ctx.ordinary.x && candidate.aim.z === ctx.ordinary.z && candidate.aim.arc === ctx.ordinary.arc) return;
  if (candidate.option === 'soft-angle' && (candidate.aim.x !== ctx.ordinary.x ||
      Math.abs(candidate.aim.z) >= Math.abs(ctx.ordinary.z))) return;
  const normal = nominalMasteryFlight(ctx.incoming, ctx.ordinary, ctx.paceCap);
  const alternative = nominalMasteryFlight(ctx.incoming, candidate.aim, ctx.paceCap);
  if (!normal || !alternative) return;
  const normalSlack = ctx.returnSlack(normal), alternateSlack = ctx.returnSlack(alternative);
  if (normalSlack === undefined || alternateSlack === undefined ||
      !Number.isFinite(normalSlack) || !Number.isFinite(alternateSlack)) return;
  if (candidate.option !== 'recovery-reset') {
    return preferSoftAngleA1(normalSlack, alternateSlack, false) ? candidate : undefined;
  }
  // A reset is not a stronger attack: it exchanges time/geometry only if our
  // pair can regain cover and the alternate does not hand opponents easier access.
  const normalReset = ctx.resetMargin?.(normal), alternateReset = ctx.resetMargin?.(alternative);
  return normalReset !== undefined && alternateReset !== undefined &&
    alternateSlack <= normalSlack && preferSoftAngleA1(-normalReset, -alternateReset, false)
    ? candidate : undefined;
}
