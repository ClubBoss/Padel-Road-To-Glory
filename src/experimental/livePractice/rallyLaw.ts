import type { ShotId } from './shotSkill';
import { SHOTS } from './shotSkill';

/**
 * Career World TEST, rally law 1: the first clubs play longer rallies that are won and not only lost. Measured, 84 of 100 points of a first set
 * ended with an error, 57 of them in the net, because beginners missed plain shots and went for a smash they could not reach.
 *
 * All four players of a set get the same help, so the odds of a set stay where they were: plain shots and the smash are surer, and an
 * athlete waits for a better ball before smashing. The help fades club by club and is gone at the fourth, and after the Crown.
 * A set without the mark plays as before, and a change of any number needs a new mark. Measured: docs/rally-law-1.md.
 */
export type RallyLawMark = { readonly rallyLawV1?: 1 };
export const hasRallyLawMark = (v: unknown): boolean => Boolean(v && typeof v === 'object' && Object.hasOwn(v, 'rallyLawV1'));

/** `plain`, `smash`: skill added to the shots, in the court's own units. `wait`: share of the usual appetite for a risky smash. */
export type RallyHelp = Readonly<{ plain: number; smash: number; wait: number }>;
export const RALLY_HELP: readonly RallyHelp[] = [{ plain: 6, smash: 8, wait: .6 }, { plain: 4, smash: 6, wait: .7 }, { plain: 2, smash: 3, wait: .85 }];

/** Ground 1 marks every set after the Crown, also one at an earlier club. */
export const rallyHelp = (setup: RallyLawMark & Readonly<{ frontierIndex: number; groundV1?: unknown; arenaEvent?: unknown }>): RallyHelp | undefined =>
  setup.rallyLawV1 === 1 && setup.groundV1 === undefined && !setup.arenaEvent ? RALLY_HELP[setup.frontierIndex] : undefined;

type Perk = Readonly<Partial<Record<ShotId, number>>>;
const FINISH: readonly string[] = ['smash', 'overhead_finish'];
export const helpedPerk = (help: RallyHelp, perk: Perk = {}): Perk =>
  Object.fromEntries((Object.keys(SHOTS) as ShotId[]).map(id => [id, (perk[id] ?? 0) + (FINISH.includes(id) ? help.smash : help.plain)]));
