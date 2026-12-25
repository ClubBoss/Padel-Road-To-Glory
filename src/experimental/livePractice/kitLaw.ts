import type { PrimaryAxes } from '../../core/types';
import { courtLawAxis, ELO_PER_X, LAW_SPAN, strengthOfCourt } from './playerFormula';

/**
 * Career World TEST, kit law 1: what worn equipment and the partner are worth on court. A set without the mark plays as before.
 *
 * Kit. Before, an item was added to the attributes, and the growth curve swallowed it: a full kit was worth about 100 rating
 * points early and 30 at set 300, so nobody had a reason to open a case. Now it is added after the curve and keeps its worth
 * for the whole career, in every kind of set, item levels included. Rivals dress too, so a dressed athlete meets the same difficulty.
 *
 * Partner. They stand near the athlete's own level: a new partner a little below, an old friend a little above, never far away.
 * Numbers and measurements: docs/kit-law-1.md. A change of any number here needs a new mark.
 */
/** Frozen in the prepared set. `bare`: attributes without equipment. `points`: the worn kit (kitPoints.ts). `mate`: rating points
 * between the partner and the athlete. */
export type KitLawV1 = Readonly<{ v: 1; bare: Readonly<PrimaryAxes>; points: Readonly<PrimaryAxes>; mate: number }>;
export type KitLawMark = { readonly kitLawV1?: KitLawV1 };
export const hasKitLawMark = (v: unknown): boolean => Boolean(v && typeof v === 'object' && Object.hasOwn(v, 'kitLawV1'));

const AXES = ['power', 'agility', 'control'] as const;
/** Court units for one point of equipment. */
export const KIT_GAIN = .9;
/** Attributes and equipment together on the court scale. */
export const dressedCourt = (bare: Readonly<PrimaryAxes>, points: Readonly<PrimaryAxes>): PrimaryAxes =>
  Object.fromEntries(AXES.map(a => [a, courtLawAxis(bare[a]) + KIT_GAIN * points[a]])) as unknown as PrimaryAxes;

/**
 * Court units of equipment the rivals of each club already wear: ordinary, title. The fourth club also stands for cups and ranked
 * events. It is taken from Alex and the partner instead of being given to the rivals. The result is the same, and the rivals keep
 * the court level for which the shot table was measured, so rallies keep their character and nobody reaches the top of the scale.
 */
export const RIVAL_KIT: readonly (readonly [ordinary: number, title: number])[] = [[0, .5], [1, 1.6], [2, 2.6], [2.5, 2.7]];
export const rivalKit = (frontier: number, champion: boolean): number => RIVAL_KIT[Math.min(frontier, RIVAL_KIT.length - 1)]![champion ? 1 : 0];

/** Rating points between a partner and the athlete, by the rank of the pair (partnerGrowth.ts). */
export const MATE_STEP = [-60, -30, 0, 20, 40] as const;
/** What the long friendship after the Crown adds on top (partnerVeteranGrowth.ts). */
export const MATE_VETERAN = 20;
/** The partner keeps their own profile and moves as a whole to the wanted distance from the athlete. */
export function mateCourt(own: Readonly<PrimaryAxes>, hero: Readonly<PrimaryAxes>, step: number): PrimaryAxes {
  const court = { power: courtLawAxis(own.power), agility: courtLawAxis(own.agility), control: courtLawAxis(own.control) };
  const move = (strengthOfCourt(hero) + step / ELO_PER_X - strengthOfCourt(court)) * LAW_SPAN / 100;
  return { power: court.power + move, agility: court.agility + move, control: court.control + move };
}

const triple = (x: Partial<PrimaryAxes> | undefined, top: number): boolean => Boolean(x && typeof x === 'object' && Object.keys(x).length === 3 && AXES.every(a => Number.isFinite(x[a]) && x[a]! >= 0 && x[a]! <= top));
export function validKitLaw(raw: unknown): raw is KitLawV1 {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || Object.keys(raw).length !== 4) return false;
  const { v, bare, points, mate } = raw as Partial<KitLawV1>;
  return v === 1 && triple(bare, 60) && triple(points, 20) && Number.isSafeInteger(mate) && mate! >= MATE_STEP[0] && mate! <= MATE_STEP[4] + MATE_VETERAN;
}
