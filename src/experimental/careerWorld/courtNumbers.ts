import type { MatchPlan } from '../../core/match/rallyTrace';
import type { PrimaryAxes, PrimaryAxisId } from '../../core/types';
import { permanentRank, type RpgState } from '../../lib/legacies/progression';
import { driveTo, type Ball } from '../livePractice/ball';
import { axis, controlSpread, PRESSURE_ARC, reachOf, speedOf } from '../livePractice/simulation';
import { rivalEase } from '../livePractice/courtLaw';
import { titleEase } from '../livePractice/titleEase';
import { dressedCourt, mateCourt, rivalKit } from '../livePractice/kitLaw';
import { talentLean } from '../livePractice/depthLaw';
import { depthLawOf } from '../liveSettlement/deltaAdapter';
import { earnedAxis, paidFor, type PlayerType } from '../livePractice/playerFormula';
import { CALL_FAR, type CallPairV1 } from '../longTerm/callPair';
import { typeOfPair } from '../livePractice/playerTypes';
import { advanceStamina } from '../livePractice/unifiedStamina';
import { primeProjection } from '../longTerm/athletePrime';
import { AXES } from '../v10c/development';
import { prepareDeltaMatch, type DeltaArenaEvent, type DeltaState } from '../w19/deltaEngine';
import { kitItems, kitPoints } from '../bplus/kitPoints';
import { getPartnerGrowth } from '../../core/progression/partnerGrowth';
import { mateStep } from '../longTerm/partnerVeteranGrowth';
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
const NO_KIT: PrimaryAxes = { power: 0, agility: 0, control: 0 };

/** Projection of court law 1 and kit law 1, used by every set this profile prepares: attributes on the curve, equipment after it. */
const kernel = (axes: PrimaryAxes, form?: Form, gear?: PrimaryAxes) => { const court = dressedCourt(axes, gear ?? NO_KIT); return Object.fromEntries(AXES.map(a => {
  const value = court[a], extra = form?.[a] ?? 0;
  return [a, extra ? Math.min(20, value + .5 * extra) : value];
})) as Record<PrimaryAxisId, number>; };

/** `gear`: points of worn equipment. `extra`: court units on top: equipment of a rival pair, the shape talent points give our athlete. `grown`: what a rival pair gained with the tour. */
export function courtForm(axes: PrimaryAxes, endurance = 0, form?: Form, type?: PlayerType, gear?: PrimaryAxes, extra: number | PrimaryAxes = 0, grown = 0): CourtForm {
  const more = typeof extra === 'number' ? { power: extra, agility: extra, control: extra } : extra, base = kernel(axes, form, gear), earned = { power: base.power + grown, agility: base.agility + grown, control: base.control + grown }, own = type ? paidFor(type, earned) : earned, build = { power: own.power + more.power, agility: own.agility + more.agility, control: own.control + more.control }, ball: Ball = { x: 1.5, y: 1.6, z: 3.5, vx: 0, vy: 0, vz: 0, hitter: 'far', bounced: true, offGlass: false };
  driveTo(ball, -3.5, -8.2, PRESSURE_ARC - .07 * axis(build.power), 'near');
  return { shot: Math.hypot(ball.vx, ball.vy, ball.vz), run: speedOf({ build }), reach: reachOf({ build }),
    spread: PLACED_SCATTER * controlSpread(axis(build.control)) / 2, saved: 1 - (1 - advanceStamina(1, endurance, .1)) / .1 };
}

/** `axes` are the athlete's own; `gear` is the worn kit in points. */
export type CourtAthlete = Readonly<{ axes: PrimaryAxes; gear?: PrimaryAxes; /** Court units talent points move between the attributes (depth law 1). */ lean?: PrimaryAxes; endurance: number; form?: Form }>;
export const formOf = (a: CourtAthlete, plus?: Partial<PrimaryAxes>) =>
  courtForm({ power: a.axes.power + (plus?.power ?? 0), agility: a.axes.agility + (plus?.agility ?? 0), control: a.axes.control + (plus?.control ?? 0) }, a.endurance, a.form, undefined, a.gear, a.lean);

/** The athlete of the next set: base, development and the given kit. Equal to the setup the match freezes. */
export function ordinaryAthlete(d: DeltaState, rpg: RpgState | undefined, kit: ArchiveLoadout | undefined = d.archive?.equipped): CourtAthlete {
  const gear = d.archive && kit ? kitPoints(kitItems(d.archive, kit)) : undefined;
  const axes = Object.fromEntries(AXES.map(a => [a, d.athlete.axes[a] + (rpg ? permanentRank(rpg, a) : 0)])) as unknown as PrimaryAxes;
  const lean = rpg && talentLean({ power: permanentRank(rpg, 'power'), agility: permanentRank(rpg, 'agility'), control: permanentRank(rpg, 'control') });
  return { axes, ...(gear ? { gear } : {}), ...(lean ? { lean } : {}), endurance: rpg ? permanentRank(rpg, 'endurance') : 0, ...(rpg ? { form: primeProjection(rpg, d.athlete.axes).form } : {}) };
}

/** The partner as the court sees them: distance from the athlete in rating points, and the attributes that level corresponds to. */
export function partnerForm(d: DeltaState, rpg: RpgState | undefined, id: string): { step: number; axes: PrimaryAxes } {
  const me = ordinaryAthlete(d, rpg), step = mateStep(d, id), court = mateCourt(getPartnerGrowth(d.athlete, id).effectiveAxes, dressedCourt(me.axes, me.gear ?? NO_KIT), step);
  return { step, axes: Object.fromEntries(AXES.map(a => [a, Math.round(earnedAxis(court[a]))])) as unknown as PrimaryAxes };
}

export type Duel = Readonly<{ me: CourtForm; them: CourtForm; /** Attribute where they lead most, if they lead anywhere. */ gap?: PrimaryAxisId }>;
/** Both sides of the next set, or undefined when it is not played as a Live set by these rules. */
export function courtDuel(d: DeltaState, rpg: RpgState | undefined, set: Readonly<{ rival: string; plan: MatchPlan; title: boolean; /** Earlier club this pair is revisited in. */ club?: number; /** Arena cup this pair is met in. */ cup?: DeltaArenaEvent; /** The pair that came for the Crown. */ call?: CallPairV1; elite?: boolean }>): Duel | undefined {
  if (d.draft) return undefined;
  const draft = prepareDeltaMatch(d, set.title, set.plan, set.cup, set.elite, set.title ? undefined : set.rival, set.club, undefined, undefined, set.call).draft;
  if (!draft || draft.rivalName !== set.rival) return undefined;
  // The kit counts in full in every set; only the late form stays out of title sets.
  const { form, ...bare } = ordinaryAthlete(d, rpg), me = formOf(set.title || !form ? bare : { ...bare, form }), ease = rivalEase(draft.frontierIndex, draft.champion) + titleEase({ titleEaseV1: 1, ...draft }),
    them = courtForm(Object.fromEntries(AXES.map(a => [a, draft.rivalAxes[a] - ease])) as unknown as PrimaryAxes, 0, undefined, typeOfPair(draft.rivalName, draft.callV1 && CALL_FAR[draft.callV1.style]), undefined, rivalKit(draft.frontierIndex, draft.champion), depthLawOf(d, rpg, draft).rise);
  const lead: Record<PrimaryAxisId, number> = { power: them.shot / me.shot - 1, agility: them.run / me.run - 1, control: 1 - them.spread / me.spread };
  const gap = [...AXES].sort((a, b) => lead[b] - lead[a])[0]!;
  return { me, them, ...(lead[gap] > .004 ? { gap } : {}) };
}
