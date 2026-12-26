import type { PrimaryAxes } from '../../core/types';
import { ELO_PER_X, LAW_SPAN, ratingOf, strengthOf, WEIGHT, type TypeRow } from './playerFormula';
import type { ShotId } from './shotSkill';

/**
 * Career World TEST, depth law 1: a build that is felt, techniques that are seen, rivals who do not stand still after the Crown.
 * A set without the mark plays as before. A change of any number here needs a new mark. Measured: docs/depth-law-1.md.
 *
 * Build. After the growth curve a talent point was worth almost nothing, and every finished athlete was the same 30/30/30. Talent
 * points now also shape the athlete: they move strength between the attributes after the curve and add a touch on the shots of
 * the chosen element. The hidden rating stays the same, so this is a choice of character and not more power.
 *
 * Rivals. The tour keeps developing with the number of sets of a career, never with the athlete's own strength: whoever trains,
 * dresses and merges well gets ahead of it, whoever does not falls behind. Each kind of event keeps its own distance.
 */
export type DepthLawV1 = Readonly<{ v: 1; /** Court units the rivals gained since their card was written. */ rise: number; /** Permanent talent ranks. */ ranks: Readonly<PrimaryAxes> }>;
export type DepthLawMark = { readonly depthLawV1?: DepthLawV1 };
export const hasDepthLawMark = (v: unknown): boolean => Boolean(v && typeof v === 'object' && Object.hasOwn(v, 'depthLawV1'));

const AXES = ['power', 'agility', 'control'] as const;
/** Court units one talent point moves towards its attribute. */
export const LEAN_GAIN: Readonly<PrimaryAxes> = { power: .15, agility: .3, control: .1 };
/** Moves strength between the attributes and keeps their weighted sum, like the lean of a player type. */
export function talentLean(ranks: Readonly<PrimaryAxes>): PrimaryAxes {
  const own = { power: LEAN_GAIN.power * ranks.power, agility: LEAN_GAIN.agility * ranks.agility, control: LEAN_GAIN.control * ranks.control };
  const mean = AXES.reduce((s, a) => s + WEIGHT[a] * own[a], 0);
  return { power: own.power - mean, agility: own.agility - mean, control: own.control - mean };
}
/** Skill on the shots of an element for each talent point in it above the average of the three. */
const TOUCH: Readonly<PrimaryAxes> = { power: 0, agility: 1, control: .2 };
const SHOTS: Readonly<Record<keyof PrimaryAxes, readonly ShotId[]>> = { power: [], agility: ['volley_fh', 'volley_bh', 'glass_recover_fh', 'glass_recover_bh'], control: ['forehand', 'backhand', 'bandeja', 'lob', 'smash', 'volley_fh', 'volley_bh'] };
export function talentPerk(ranks: Readonly<PrimaryAxes>): TypeRow['perk'] {
  const mean = (ranks.power + ranks.agility + ranks.control) / 3, perk: Partial<Record<ShotId, number>> = {};
  for (const a of AXES) { const touch = Math.round(TOUCH[a] * (ranks[a] - mean) * 100) / 100; if (touch > 0) for (const shot of SHOTS[a]) perk[shot] = Math.max(perk[shot] ?? 0, touch); }
  return perk;
}

/** Agility also reads a hard ball sooner: the share of its surprise that is gone, as for the Wall type. */
const READ = .028, READ_MOST = .3;
export const talentRead = (ranks: Readonly<PrimaryAxes>): number => Math.round(Math.max(0, Math.min(READ_MOST, READ * (ranks.agility - (ranks.power + ranks.agility + ranks.control) / 3))) * 1000) / 1000;

/** Rating of the tour after so many sets: the mean of 8 simulated careers, athlete and partner together. */
export const tourRating = (sets: number): number => 2180 - 831 * Math.exp(-Math.max(0, sets) / 128);
/** How far from the tour each kind of set after the Crown stands. */
export type TourKind = 'regular' | 'veteran' | 'league' | 'cup' | 'arena' | 'elite' | 'world' | 'league3' | 'league2' | 'league1';
export const TOUR_GAP: Readonly<Record<TourKind, number>> = { regular: 0, veteran: 0, league: 0, cup: 60, arena: 110, elite: 200, world: 100, /** The divisions of the World League, see docs/world-road.md. */ league3: 60, league2: 110, league1: 140 };
/** Corrects two styles a rating does not describe: strikers win more than their rating says, defenders less. Bruno & Alba stay the hard evening. */
export const PAIR_GAP: Readonly<Partial<Record<string, number>>> = { 'Bruno & Alba': -90, 'Santi & Clara': 50 };
/** The same for the pairs of the world by what they do best, so that a call is as hard as an evening with the two regulars. */
export const CALL_GAP: Readonly<PrimaryAxes> = { power: -150, agility: -70, control: 260 };
const UNIT = 100 / LAW_SPAN * ELO_PER_X;
/** Court units a rival with this card gained by this set of the career. Never negative: nobody forgets how to play. */
export function rivalRise(kind: TourKind, name: string, card: Readonly<PrimaryAxes>, sets: number, /** Of a pair that came for the Crown. */ call?: keyof PrimaryAxes): number {
  const wanted = tourRating(sets) + TOUR_GAP[kind] + (call ? CALL_GAP[call] : PAIR_GAP[name] ?? 0);
  return Math.round(Math.max(0, wanted - ratingOf(strengthOf(card))) / UNIT * 1000) / 1000;
}
/** Above this strength better strokes no longer show in a rally, so what a rival gained beyond it goes into reading the game. */
const STROKES_TOP = 1950, RIVAL_READ = .02, RIVAL_READ_MOST = .1;
export const rivalRead = (rating: number): number => Math.round(Math.max(0, Math.min(RIVAL_READ_MOST, RIVAL_READ * (rating - STROKES_TOP) / UNIT)) * 1000) / 1000;

/** A type that already reads the game (the Wall) gains only a part of it: one more step there and every smash would come back. */
export const readTogether = (type = 0, grown = 0): number => type + grown * (type ? .25 : 1);

export function validDepthLaw(raw: unknown): raw is DepthLawV1 {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || Object.keys(raw).length !== 3) return false;
  const { v, rise, ranks } = raw as Partial<DepthLawV1>;
  return v === 1 && typeof rise === 'number' && Number.isFinite(rise) && rise >= 0 && rise <= 20 && Boolean(ranks && typeof ranks === 'object' && Object.keys(ranks).length === 3 &&
    AXES.every(a => Number.isSafeInteger(ranks[a]) && ranks[a] >= 0 && ranks[a] <= 30));
}
