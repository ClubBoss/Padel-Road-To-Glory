import type { MatchPlan } from '../../core/match/rallyTrace';
import type { PrimaryAxes, PrimaryAxisId } from '../../core/types';
import { permanentRank, type RpgState } from '../../lib/legacies/progression';
import { driveTo, type Ball } from '../livePractice/ball';
import { axis, controlSpread, PRESSURE_ARC, reachOf, speedOf } from '../livePractice/simulation';
import { courtLawAxis, rivalEase } from '../livePractice/courtLaw';
import { paidFor, type PlayerType } from '../livePractice/playerFormula';
import { typeOfPair } from '../livePractice/playerTypes';
import { advanceStamina } from '../livePractice/unifiedStamina';
import { primeProjection } from '../longTerm/athletePrime';
import { AXES } from '../v10c/development';
import { prepareDeltaMatch, type DeltaState } from '../w19/deltaEngine';
import { ordinaryKitBonus } from '../waveX2/gearCompare';
import type { ArchiveLoadout } from '../bplus/archive';

/**
 * What attributes do on court, in the units of the match itself. Every number comes from the kernel's own functions
 * (`driveTo`, `speedOf`, `reachOf`, `controlSpread`, `advanceStamina`), so a change of the match law changes these too.
 * Read-only: nothing here enters a set, a save or a price. It is one reference situation, not a promise about a rally:
 * a fresh athlete, a comfortable ball inside the court, no stretch.
 */
export type CourtForm = Readonly<{ /** Reference attacking drive, m/s. */ shot: number; /** Top running speed, m/s. */ run: number; /** Arm reach, m. */ reach: number;
  /** Sideways scatter of a comfortable placed shot, metres each way. */ spread: number; /** Share of effort saved by Endurance, 0-0.38. */ saved: number }>;
type Form = Partial<Record<PrimaryAxisId, number>>;
/** The comfortable placed-shot scatter of the kernel before Control: 0.8 m wide. */
const PLACED_SCATTER = .8;

/** Projection of court law 1, used by every set this profile prepares: earned axes, gear included, onto the kernel scale. */
const kernel = (axes: PrimaryAxes, form?: Form) => Object.fromEntries(AXES.map(a => {
  const value = courtLawAxis(axes[a]), extra = form?.[a] ?? 0;
  return [a, extra ? Math.min(20, value + .5 * extra) : value];
})) as Record<PrimaryAxisId, number>;

export function courtForm(axes: PrimaryAxes, endurance = 0, form?: Form, type?: PlayerType): CourtForm {
  const earned = kernel(axes, form), build = type ? paidFor(type, earned) : earned, ball: Ball = { x: 1.5, y: 1.6, z: 3.5, vx: 0, vy: 0, vz: 0, hitter: 'far', bounced: true, offGlass: false };
  driveTo(ball, -3.5, -8.2, PRESSURE_ARC - .07 * axis(build.power), 'near');
  return { shot: Math.hypot(ball.vx, ball.vy, ball.vz), run: speedOf({ build }), reach: reachOf({ build }),
    spread: PLACED_SCATTER * controlSpread(axis(build.control)) / 2, saved: 1 - (1 - advanceStamina(1, endurance, .1)) / .1 };
}

export type CourtAthlete = Readonly<{ axes: PrimaryAxes; endurance: number; form?: Form }>;
export const formOf = (a: CourtAthlete, plus?: Partial<PrimaryAxes>) =>
  courtForm({ power: a.axes.power + (plus?.power ?? 0), agility: a.axes.agility + (plus?.agility ?? 0), control: a.axes.control + (plus?.control ?? 0) }, a.endurance, a.form);

/** The athlete of the next ordinary Live set: base, development and the given kit. Equal to the setup the match freezes. */
export function ordinaryAthlete(d: DeltaState, rpg: RpgState | undefined, kit: ArchiveLoadout | undefined = d.archive?.equipped): CourtAthlete {
  const gear = d.archive && kit ? ordinaryKitBonus(d.archive, kit) : undefined;
  const axes = Object.fromEntries(AXES.map(a => [a, d.athlete.axes[a] + (rpg ? permanentRank(rpg, a) : 0) + (gear?.[a] ?? 0)])) as unknown as PrimaryAxes;
  return { axes, endurance: rpg ? permanentRank(rpg, 'endurance') : 0, ...(rpg ? { form: primeProjection(rpg, d.athlete.axes).form } : {}) };
}

export type Duel = Readonly<{ me: CourtForm; them: CourtForm; /** Attribute where they lead most, if they lead anywhere. */ gap?: PrimaryAxisId }>;
/** Both sides of the next set, or undefined when it is not played as a Live set by these rules. */
export function courtDuel(d: DeltaState, rpg: RpgState | undefined, set: Readonly<{ rival: string; plan: MatchPlan; title: boolean; /** Earlier club this pair is revisited in. */ club?: number }>): Duel | undefined {
  if (d.draft) return undefined;
  const draft = prepareDeltaMatch(d, set.title, set.plan, undefined, undefined, set.title ? undefined : set.rival, set.club).draft;
  if (!draft || draft.rivalName !== set.rival) return undefined;
  const ordinary = ordinaryAthlete(d, rpg);
  // Title sets keep their own rule: worn gear counts without its Merge and outfit part, and the late form does not enter.
  const mine: CourtAthlete = set.title ? { endurance: ordinary.endurance,
    axes: Object.fromEntries(AXES.map(a => [a, draft.athleteAxes[a] + (rpg ? permanentRank(rpg, a) : 0)])) as unknown as PrimaryAxes } : ordinary;
  const me = formOf(mine), ease = rivalEase(draft.frontierIndex, draft.champion),
    them = courtForm(Object.fromEntries(AXES.map(a => [a, draft.rivalAxes[a] - ease])) as unknown as PrimaryAxes, 0, undefined, typeOfPair(draft.rivalName));
  const lead: Record<PrimaryAxisId, number> = { power: them.shot / me.shot - 1, agility: them.run / me.run - 1, control: 1 - them.spread / me.spread };
  const gap = [...AXES].sort((a, b) => lead[b] - lead[a])[0]!;
  return { me, them, ...(lead[gap] > .004 ? { gap } : {}) };
}
