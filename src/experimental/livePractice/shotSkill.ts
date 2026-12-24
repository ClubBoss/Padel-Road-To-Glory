import type { AthleteActionKind } from '../integratedMatch/contract';
import type { TechniqueIdV1 } from '../athleteMastery9/techniqueRegistryV1';

/**
 * Career World TEST: one rule for how often any shot succeeds. A new stroke or technique is one row here and nothing else:
 * the match kernel, Auto's choice, the readout and the measuring table (docs/shot-skill-1.md) all read the same row.
 *
 * `ask` is the skill the shot needs, in the court's own units (a beginner stands near -3, a finished athlete near 17).
 * `mix` says which attributes answer it; the shares add up to one.
 */
export type ShotRow = Readonly<{ ask: number; mix: Readonly<{ power: number; agility: number; control: number }>;
  /** How late a landed shot leaves the other pair, in match ticks: the reward for its risk. */ bite: number }>;
export type ShotId = AthleteActionKind | TechniqueIdV1;
const row = (ask: number, bite: number, power: number, agility: number, control: number): ShotRow => ({ ask, bite, mix: { power, agility, control } });
const DRIVE = row(-9, 0, .4, .4, .2), VOLLEY = row(-7, 3, .3, .6, .1), GLASS = row(-6, 0, .2, .8, 0);
export const SHOTS: Readonly<Partial<Record<ShotId, ShotRow>>> = {
  lob: row(-10, 0, .1, .6, .3), forehand: DRIVE, backhand: DRIVE, volley_fh: VOLLEY, volley_bh: VOLLEY, glass_recover_fh: GLASS, glass_recover_bh: GLASS,
  bandeja: row(-7, 0, .3, .5, .2), smash: row(6, 26, .6, .3, .1),
  // Learned techniques. Each is harder than the plain shot it replaces, except the two safe ones.
  reset_lob: row(-12, 0, .1, .6, .3), patient_bandeja: row(-11, 0, .2, .5, .3),
  net_rush: row(-3, 9, .3, .6, .1), flat_drive: row(-2, 9, .6, .2, .2), soft_angle: row(-2, 9, .1, .3, .6), glass_counter: row(-1, 10, .3, .5, .2), overhead_finish: row(6, 30, .6, .3, .1),
};
/** Nobody is perfect and nobody is hopeless. */
export const MISS_FLOOR = .01, MISS_CEILING = .55;
/** How many units of skill turn a shaky shot into a reliable one. */
const SLOPE = 4;
/** A fully stretched contact makes any shot this much harder. */
const STRETCH_ASK = 7;

export type ShotBuild = Readonly<{ power: number; agility: number; control: number }>;
export const shotRow = (action: AthleteActionKind, technique?: TechniqueIdV1): ShotRow | undefined => (technique && SHOTS[technique]) ?? SHOTS[action];
/** Chance to miss, from the shot, the athlete and how well they reached the ball (0 comfortable, 1 fully stretched). */
export function missChance(shot: ShotRow | undefined, build: ShotBuild, stretch: number, perk = 0): number {
  if (!shot) return 0;
  const skill = shot.mix.power * build.power + shot.mix.agility * build.agility + shot.mix.control * build.control;
  const over = skill + perk - shot.ask - STRETCH_ASK * stretch * stretch;
  return MISS_FLOOR + (MISS_CEILING - MISS_FLOOR) / (1 + Math.exp(over / SLOPE));
}
/** Judgement: the extra chance to miss an athlete accepts for a smash over a bandeja. A beginner tries it at the wrong moment and
 * loses the ball; a strong athlete waits for a ball they will put away. Character only shifts it a little. */
export const NERVE_NOVICE = .42, NERVE_MASTER = .1, NERVE_SKILL = 16, NERVE_STYLE = { attacking: 1.25, balanced: 1, defensive: .7 } as const;
export const smashNerve = (b: ShotBuild, style: keyof typeof NERVE_STYLE): number =>
  NERVE_STYLE[style] * (NERVE_NOVICE + (NERVE_MASTER - NERVE_NOVICE) * Math.min(1, Math.max(0, (b.power + b.agility + b.control) / 3 / NERVE_SKILL)));

export type ShotSkillMark = { readonly shotSkillV1?: 1 };
export const hasShotSkillMark = (v: unknown): boolean => Boolean(v && typeof v === 'object' && Object.hasOwn(v, 'shotSkillV1'));
