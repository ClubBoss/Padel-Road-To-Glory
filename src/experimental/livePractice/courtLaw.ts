import type { PrimaryAxes } from '../../core/types';
import type { Team } from './ball';
import type { Build, Builds, Style } from './simulation';

/**
 * Court law 1, Career World TEST only. A set frozen with `courtLawV1: 1` differs from every earlier set in three ways:
 * how earned attributes become court strength, how a plan answers the rival style, and how long the match is.
 * The rally kernel is untouched: the law only decides the builds and the score it is given. The mark is part of the
 * frozen setup and of its digest, so a set without it is replayed exactly as before. A change of any number below
 * needs a new value of the mark.
 */
export type CourtLawMark = { readonly courtLawV1?: 1 };
export const hasCourtLawMark = (v: unknown): boolean => Boolean(v && typeof v === 'object' && Object.hasOwn(v, 'courtLawV1'));

/** `points3`: first to three points. `games1..3`: first to that many games. `set`: the short set with its tie-break. */
export type MatchFormat = 'points3' | 'games1' | 'games2' | 'games3' | 'set';
export type FormatSource = CourtLawMark & Readonly<{ seq: number; frontierIndex: number; champion: boolean; bo3Leg?: unknown;
  clubRevisitV1?: unknown; rankedEventV1?: unknown; rankedCupEventV1?: unknown; worldCourtV1?: unknown; arenaEvent?: unknown }>;
/** Short matches belong to the way up. A career that stays below gets full sets, so they cannot be repeated for experience. */
export const SHORT_MATCHES = 30;
export const FIRST_MATCHES = 3;
const ORDINARY: readonly MatchFormat[] = ['games1', 'games2', 'games3', 'set'];
const TITLE: readonly MatchFormat[] = ['games2', 'games3', 'set', 'set'];

export function matchFormat(m: FormatSource | undefined): MatchFormat {
  if (m?.courtLawV1 !== 1 || m.seq > SHORT_MATCHES || m.bo3Leg || m.clubRevisitV1 || m.rankedEventV1 || m.rankedCupEventV1 || m.worldCourtV1 || m.arenaEvent) return 'set';
  if (m.champion) return TITLE[m.frontierIndex] ?? 'set';
  return m.seq <= FIRST_MATCHES && m.frontierIndex === 0 ? 'points3' : ORDINARY[m.frontierIndex] ?? 'set';
}
/** One-game and three-point matches open on either serve in turn; longer ones share the serve themselves. */
export const firstServer = (m: FormatSource & { bo3Leg?: { first: Team } }): Team =>
  m.bo3Leg?.first ?? (matchFormat(m) === 'games1' && m.seq % 2 === 0 ? 'far' : 'near');

/** Match Cash by length, percent: the average number of points of the format against that of a full set. */
export const PURSE_PERCENT: Readonly<Record<MatchFormat, number>> = { points3: 12, games1: 16, games2: 42, games3: 67, set: 100 };
export const formatPurse = (cents: number, format: MatchFormat): number => Math.ceil(cents * PURSE_PERCENT[format] / 100);

/** Earned attribute to the kernel's scale (5 neutral). Early levels weigh most; the last ones still count. */
export const LAW_LOW = -4, LAW_SPAN = 23, LAW_PACE = 12;
export const courtLawAxis = (earned: number): number => LAW_LOW + LAW_SPAN * (1 - Math.exp(-Math.max(0, earned) / LAW_PACE));

/** A partner trains with Alex: half of the lead Alex has over them in an attribute is theirs on court. */
export const PARTNER_SHARE = .5;
/** Levels taken from the rivals of each club, ordinary and title, so that the first ones are beginners too. */
export const RIVAL_EASE: readonly (readonly [ordinary: number, title: number])[] = [[3.5, .5], [0, 1], [0, 1], [0, 0]];

/** Rival styles of the club pairs, from the description each pair already carries. Four pairs of each style, and at least two
 * styles in every club, so no plan is right everywhere. Other rivals keep the style of their profile. */
export const LAW_STYLES: Readonly<Partial<Record<string, Style>>> = {
  'Mia & Leo': 'balanced', 'Nora & Sam': 'defensive', 'Inez & Dani': 'attacking',
  'Lina & Hugo': 'attacking', 'Rafa & Bea': 'defensive', 'Camila & Diego': 'attacking',
  'Marcos & Elena': 'balanced', 'Nadia & Victor': 'defensive', 'Valeria & Tomas': 'defensive',
  'Bruno & Alba': 'attacking', 'Santi & Clara': 'balanced', 'Helena & Marco': 'balanced',
};

/** How a plan answers a style: the advice the rival profiles already give, now true on court. */
export type PlanFit = 1 | 0 | -1;
const FIT: Record<Style, Record<Style, PlanFit>> = {
  defensive: { attacking: 1, balanced: 0, defensive: -1 },
  attacking: { defensive: 1, balanced: 0, attacking: -1 },
  balanced: { balanced: 1, attacking: 0, defensive: -1 },
};
export const planFit = (near: Style, far: Style): PlanFit => FIT[far][near];
/** Kernel units a plan adds to the pair's Control and Agility, by rival style. Tuned against what the positions alone already
 * do, where Net beat every style and Defend lost to every style. Measured: docs/court-law-1.md. */
export const PLAN_EDGE: Record<Style, Record<Style, number>> = {
  attacking: { attacking: -2, balanced: -.6, defensive: 5.2 },
  balanced: { attacking: -.8, balanced: 1.9, defensive: .5 },
  defensive: { attacking: -1.5, balanced: 0, defensive: .2 },
};

type LawSetup = Readonly<{ frontierIndex: number; champion: boolean; chemistry: number; styles: Readonly<{ near: Style; far: Style }>;
  athletes: readonly Readonly<{ effective: Readonly<PrimaryAxes> }>[] }>;
const AXES = ['power', 'agility', 'control'] as const;
export const rivalEase = (frontier: number, champion: boolean): number => RIVAL_EASE[frontier]?.[champion ? 1 : 0] ?? 0;
export const partnerOnCourt = (partner: Readonly<PrimaryAxes>, hero: Readonly<PrimaryAxes>): PrimaryAxes =>
  Object.fromEntries(AXES.map(a => [a, partner[a] + PARTNER_SHARE * Math.max(0, hero[a] - partner[a])])) as unknown as PrimaryAxes;

export function courtLawBuilds(setup: LawSetup): Builds {
  const [hero, partner, a, b] = setup.athletes.map(x => x.effective) as [PrimaryAxes, PrimaryAxes, PrimaryAxes, PrimaryAxes];
  const edge = PLAN_EDGE[setup.styles.far][setup.styles.near], ease = rivalEase(setup.frontierIndex, setup.champion);
  const near = (e: PrimaryAxes, sync?: number): Build => ({ power: courtLawAxis(e.power), agility: courtLawAxis(e.agility) + edge,
    control: courtLawAxis(e.control) + edge, ...(sync === undefined ? {} : { sync }) });
  const far = (e: PrimaryAxes): Build => ({ power: courtLawAxis(e.power - ease), agility: courtLawAxis(e.agility - ease), control: courtLawAxis(e.control - ease) });
  return { alex: near(hero), mateo: near(partnerOnCourt(partner, hero), setup.chemistry), mia: far(a), leo: far(b) };
}
