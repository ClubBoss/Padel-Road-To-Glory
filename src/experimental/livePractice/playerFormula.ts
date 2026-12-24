import type { PrimaryAxes } from '../../core/types';
import type { Style } from './simulation';
import type { ShotId } from './shotSkill';

/**
 * Career World TEST: one formula between a player's hidden strength X and their stats, in both directions.
 *
 *   X (0..100)  = weighted mean of the three attributes on the court scale. Equal steps of X are equal steps of difficulty.
 *   type        = how the same X is spread over the attributes, which plan they prefer and the one thing they do better (perk).
 *   how often   = judgement grows with X (shotSkill.ts `smashNerve`), how well = the shot table (`missChance`).
 *
 *   rating      = the same X on the Elo scale (below). People who design a league only use the rating.
 *
 * A new player is a name, a rating and a type. Two players of one rating differ in style and are about equally hard to beat.
 * Checked by `npm run -s players:table -- --check`; numbers and rules in docs/player-formula-1.md.
 */
const AXES = ['power', 'agility', 'control'] as const;
/** Earned attribute to the kernel's scale (5 neutral). Early levels weigh most; the last ones still count. */
export const LAW_LOW = -4, LAW_SPAN = 23, LAW_PACE = 12;
export const courtLawAxis = (earned: number): number => LAW_LOW + LAW_SPAN * (1 - Math.exp(-Math.max(0, earned) / LAW_PACE));
/** The inverse: which earned attribute gives this court value. The scale never quite reaches its top. */
export const earnedAxis = (court: number): number => -LAW_PACE * Math.log(1 - Math.min(.985, Math.max(0, (court - LAW_LOW) / LAW_SPAN)));

/** What a unit of each attribute is worth in points won, measured with the shot table. */
export const WEIGHT: Readonly<PrimaryAxes> = { power: .36, agility: .27, control: .37 };
const toX = (court: number) => 100 * (court - LAW_LOW) / LAW_SPAN, toCourt = (x: number) => LAW_LOW + LAW_SPAN * x / 100;
/** X of attributes already on the court scale. */
export const strengthOfCourt = (court: Readonly<PrimaryAxes>): number => toX(AXES.reduce((sum, a) => sum + WEIGHT[a] * court[a], 0));
export const strengthOf = (axes: Readonly<PrimaryAxes>): number => strengthOfCourt({ power: courtLawAxis(axes.power), agility: courtLawAxis(axes.agility), control: courtLawAxis(axes.control) });

export type PlayerType = 'allround' | 'hammer' | 'wall' | 'maestro' | 'hands';
/** `lean`: court units moved between attributes. `perk`: extra skill on some shots. `read`: share of a hard shot's surprise
 * they see coming. `worth`: X the type is worth at X 25 and at X 85, paid from the stats, so that one X is one difficulty. */
export type TypeRow = Readonly<{ name: readonly [string, string]; style: Style; lean: Readonly<PrimaryAxes>; perk: Readonly<Partial<Record<ShotId, number>>>; read?: number; worth: readonly [low: number, high: number] }>;
export const TYPES: Readonly<Record<PlayerType, TypeRow>> = {
  allround: { name: ['All-round', 'Универсал'], style: 'balanced', lean: { power: 0, agility: 0, control: 0 }, perk: {}, worth: [0, 0] },
  hammer: { name: ['Hammer', 'Молот'], style: 'attacking', lean: { power: 3, agility: -1, control: -2 }, perk: { smash: 1.5 }, worth: [0, 13] },
  wall: { name: ['Wall', 'Стена'], style: 'defensive', lean: { power: -3, agility: 3, control: 1 }, perk: { lob: 1, glass_recover_fh: 1.5, glass_recover_bh: 1.5 }, read: .2, worth: [13, 0] },
  maestro: { name: ['Maestro', 'Маэстро'], style: 'balanced', lean: { power: -2, agility: -1, control: 3 }, perk: { bandeja: 3, forehand: 2, backhand: 2 }, worth: [1, 1] },
  hands: { name: ['Quick hands', 'Быстрые руки'], style: 'attacking', lean: { power: 0, agility: 3, control: -2 }, perk: { volley_fh: 4, volley_bh: 4 }, worth: [-2, 5] },
};
/** A lean never changes X: whatever it adds on the measured weights is taken back evenly. */
const level = (lean: Readonly<PrimaryAxes>): PrimaryAxes => { const off = AXES.reduce((s, a) => s + WEIGHT[a] * lean[a], 0); return { power: lean.power - off, agility: lean.agility - off, control: lean.control - off }; };
/** A small personal difference from the name alone, so two players of one type are not twins. */
function touch(name: string): PrimaryAxes {
  let h = 2166136261; for (const c of name) h = Math.imul(h ^ c.codePointAt(0)!, 16777619) >>> 0;
  const part = (shift: number) => ((h >>> shift & 255) / 255 - .5) * 1.6;
  return { power: part(0), agility: part(8), control: part(16) };
}
export type PlayerSeed = Readonly<{ name: string; rating: number; type: PlayerType }>;
export type Player = PlayerSeed & Readonly<{ axes: PrimaryAxes; style: Style; perk: TypeRow['perk'] }>;
export function makePlayer({ name, rating, type }: PlayerSeed): Player {
  const x = xOfRating(rating);
  const row = TYPES[type], own = touch(name), lean = level({ power: row.lean.power + own.power, agility: row.lean.agility + own.agility, control: row.lean.control + own.control });
  const base = toCourt(x), axes = Object.fromEntries(AXES.map(a => [a, Math.round(earnedAxis(base + lean[a]) * 10) / 10])) as unknown as PrimaryAxes;
  return { name, rating, type, axes, style: row.style, perk: row.perk };
}

/** The price of a type in X at this strength. */
export const worthAt = (type: PlayerType, x: number): number => { const [low, high] = TYPES[type].worth; return low + (high - low) * Math.min(1, Math.max(0, (x - 25) / 60)); };

/**
 * Hidden rating on the Elo scale: 100 points more win about 64 sets of 100, 200 points about 76 (three of four), 400 about 91.
 * One X is worth ELO_PER_X points because measured sets follow the same curve; the check compares the two.
 */
export const ELO_BASE = 600, ELO_PER_X = 13.4;
export const ratingOf = (x: number): number => Math.round(ELO_BASE + ELO_PER_X * x);
export const xOfRating = (rating: number): number => Math.min(97, Math.max(3, (rating - ELO_BASE) / ELO_PER_X));
/** Court attributes after paying for the type's perk: what the match really plays with. */
export const paidFor = (type: PlayerType, court: Readonly<PrimaryAxes>): PrimaryAxes => {
  const cost = worthAt(type, strengthOfCourt(court)) * LAW_SPAN / 100;
  return { power: court.power - cost, agility: court.agility - cost, control: court.control - cost };
};

/** Chance to win a set. */
export const winChance = (own: number, rival: number): number => 1 / (1 + 10 ** ((rival - own) / 400));
/** Which rating a rival should have for a wanted chance to win: the league asks this, never the other way round. */
export const rivalFor = (own: number, chance: number): number => Math.round(own - 400 * Math.log10(chance / (1 - chance)));
/** What a stage of the league should feel like. */
export const FEEL = { warmup: .75, even: .6, hard: .5, title: .45 } as const;
