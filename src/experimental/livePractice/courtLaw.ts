import {fixedComparableCourt,type ComparableCourtContext} from '../longTerm/comparableRating';
import { courtLawAxis, ELO_PER_X, LAW_LOW, LAW_PACE, LAW_SPAN, paidFor, ratingOf, strengthOfCourt, TYPES, type PlayerType } from './playerFormula';
import { dressedCourt, mateCourt, rivalKit, type KitLawMark } from './kitLaw';
import { readTogether, rivalRead, talentLean, talentPerk, talentRead, type DepthLawMark } from './depthLaw';
import { PARTNER_TYPE, typeOfPair } from './playerTypes';
import type { ChargeLawMark } from './chargeLaw';
import type { StepLawMark } from './stepLaw';
import { titleEase, type TitleEaseMark } from './titleEase';
import type { GroundMark } from './ground';
import { helpedPerk, rallyHelp, type RallyLawMark } from './rallyLaw';
import type { PlaceLawMark } from './placeLaw';
import type { ShotSkillMark } from './shotSkill';
import type { PrimaryAxes } from '../../core/types';
import type { Team } from './ball';
import type { Build, Builds, Style } from './simulation';

/**
 * Court law 1, Career World TEST only. A set frozen with `courtLawV1: 1` differs from every earlier set in three ways:
 * how earned attributes become court strength, how a plan answers the rival style, and how long the match is.
 * The rally kernel is untouched: the law only decides the builds and the score it is given. The mark is part of the
 * frozen setup and of its digest, so a set without it is replayed exactly as before. A change of any number below
 * needs a new value of the mark.
 *
 * Court law 2 is law 1 for an Arena cup: every player gives up the same Agility and Control, because at Arena levels nobody
 * missed and one point could last for minutes, and the cup is played to three games. Everything else is law 1.
 */
export type CourtLaw = 1 | 2;
export type CourtLawMark = { readonly courtLawV1?: CourtLaw };
export const isCourtLaw = (v: unknown): v is CourtLaw => v === 1 || v === 2;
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
  if (m?.courtLawV1 === 2) return 'games3';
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

export { courtLawAxis, LAW_LOW, LAW_PACE, LAW_SPAN };

/** A partner trains with Alex: half of the lead Alex has over them in an attribute is theirs on court. */
export const PARTNER_SHARE = .5;
/** Levels taken from the rivals of each club, ordinary and title, so that the first ones are beginners too. */
export const RIVAL_EASE: readonly (readonly [ordinary: number, title: number])[] = [[3.5, .5], [0, 1], [0, 1], [0, 0]];

/** Rival styles of the club pairs, from the description each pair already carries. Four pairs of each style, and at least two
 * styles in every club, so no plan is right everywhere. Other rivals keep the style of their profile. */
export const LAW_STYLES: Readonly<Partial<Record<string, Style>>> = {
  'Gala & Ivo':'attacking','Eva & Pablo':'balanced','Lara & Teo':'attacking','Irene & Omar':'defensive',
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

/** The same with the shot table. Measured: `npm run -s players:table -- --check --plans`. */
export const PLAN_EDGE_SKILL: Record<Style, Record<Style, number>> = {
  attacking: { attacking: -2, balanced: -.6, defensive: 5.4 },
  balanced: { attacking: -.8, balanced: 1.9, defensive: 1.7 },
  defensive: { attacking: .9, balanced: -.6, defensive: -.2 },
};

/** Career World TEST: the partner picks their own shots by character while the plan still places the pair. A set without the
 * mark keeps both players on the plan's shots. Measured: docs/partner-manner-1.md. */
export type PartnerMannerMark = { readonly partnerMannerV1?: 1 };
export const hasPartnerMannerMark = (v: unknown): boolean => Boolean(v && typeof v === 'object' && Object.hasOwn(v, 'partnerMannerV1'));
export const PARTNER_MANNER: Readonly<Record<string, Style>> = { partner_mateo: 'attacking', partner_sofia: 'defensive', partner_lucas: 'balanced' };

type LawSetup = ComparableCourtContext & CourtLawMark & KitLawMark & DepthLawMark & PartnerMannerMark & ShotSkillMark & ChargeLawMark & PlaceLawMark & StepLawMark & TitleEaseMark & GroundMark & RallyLawMark & Readonly<{ partnerId?: string; rivalName?: string; frontierIndex: number; champion: boolean; chemistry: number; styles: Readonly<{ near: Style; far: Style }>;
  athletes: readonly Readonly<{ effective: Readonly<PrimaryAxes> }>[] }>;
const AXES = ['power', 'agility', 'control'] as const;
export const rivalEase = (frontier: number, champion: boolean): number => RIVAL_EASE[frontier]?.[champion ? 1 : 0] ?? 0;
export const partnerOnCourt = (partner: Readonly<PrimaryAxes>, hero: Readonly<PrimaryAxes>): PrimaryAxes =>
  Object.fromEntries(AXES.map(a => [a, partner[a] + PARTNER_SHARE * Math.max(0, hero[a] - partner[a])])) as unknown as PrimaryAxes;

/** Kernel units of Agility and Control every player gives up in an Arena cup. Measured: docs/court-law-2.md. */
export const ARENA_PACE = 6;

export function courtLawBuilds(setup: LawSetup): Builds {
  const [hero, partner, a, b] = setup.athletes.map(x => x.effective) as [PrimaryAxes, PrimaryAxes, PrimaryAxes, PrimaryAxes];
  const edge = (setup.shotSkillV1 === 1 ? PLAN_EDGE_SKILL : PLAN_EDGE)[setup.styles.far][setup.styles.near], ease = rivalEase(setup.frontierIndex, setup.champion) + titleEase(setup), pace = setup.courtLawV1 === 2 && setup.shotSkillV1 !== 1 ? ARENA_PACE : 0; // With the shot table points end by themselves.
  // Kit law 1: equipment counts after the growth curve, the partner stands near the athlete, and the rivals' own equipment is weighed against ours.
  const law = setup.kitLawV1, court = (e: PrimaryAxes): PrimaryAxes => ({ power: courtLawAxis(e.power), agility: courtLawAxis(e.agility), control: courtLawAxis(e.control) });
  const alex = law ? dressedCourt(law.bare, law.points) : court(hero), mate = law ? mateCourt(partner, alex, law.mate) : court(partnerOnCourt(partner, hero));
  // Depth law 1: talent points shape the athlete at the same strength, and the rivals grew since their card was written.
  const depth = law ? setup.depthLawV1 : undefined, lean = depth && talentLean(depth.ranks);
  const card = (e: PrimaryAxes): PrimaryAxes => court({ power: e.power - ease, agility: e.agility - ease, control: e.control - ease });
  const fixed=fixedComparableCourt(setup),rise = fixed?0:depth?.rise ?? 0;
  const worn = law ? rivalKit(setup.frontierIndex, setup.champion) : 0;
  const near = (e: PrimaryAxes, sync?: number): Build => ({ power: e.power - worn, agility: e.agility - worn + edge - pace, control: e.control - worn + edge - pace, ...(sync === undefined ? {} : { sync }) });
  const far = (e: PrimaryAxes): Build => { const own = fixed?.court??card(e), read = depth ? rivalRead(ratingOf(strengthOfCourt(own)) + rise * 100 / LAW_SPAN * ELO_PER_X) : 0; return { ...(read ? { read } : {}), power: own.power + rise, agility: own.agility + rise - pace, control: own.control + rise - pace }; };
  const manner = setup.partnerMannerV1 === 1 && setup.partnerId ? PARTNER_MANNER[setup.partnerId] : undefined;
  const skill = setup.shotSkillV1 === 1 ? { shotSkill: 1 as const } : {};
  // One formula for every player: a type's perk is paid for with the stats it is worth (playerFormula.ts).
  const fine = depth ? { fine: 1 as const } : {};
  const typed = (build: Build, type: PlayerType | undefined): Build => {
    if (setup.shotSkillV1 !== 1 || !type) return { ...build, ...skill, ...fine };
    const { perk, read } = TYPES[type];
    return { ...build, ...skill, ...fine, perk, ...(read || build.read ? { read: readTogether(read, build.read) } : {}), ...paidFor(type, build) };
  };
  const foe = typeOfPair(setup.rivalName ?? '', setup.styles.far), type = manner && setup.partnerId ? PARTNER_TYPE[setup.partnerId] : undefined;
  const shaped = lean ? { power: alex.power + lean.power, agility: alex.agility + lean.agility, control: alex.control + lean.control } : alex;
  const builds: Builds = { alex: { ...near(shaped), ...skill, ...(depth ? { perk: talentPerk(depth.ranks), read: talentRead(depth.ranks), ...fine, wide: 1 as const } : {}), ...(setup.chargeLawV1 === 1 ? { charge: 1 as const } : {}), ...(setup.placeLawV1 === 1 ? { place: 1 as const } : {}), ...(setup.stepLawV1 === 1 ? { step: 1 as const } : {}), ...(setup.groundV1 === undefined ? {} : { ground: setup.groundV1 }) }, mateo: { ...typed(near(mate, setup.chemistry), type), ...(manner ? { manner } : {}) }, mia: typed(far(a), foe), leo: typed(far(b), foe) };
  // Rally law 1: the same help for all four, so nobody gains on the others.
  const help = setup.shotSkillV1 === 1 ? rallyHelp(setup) : undefined;
  return help ? Object.fromEntries(Object.entries(builds).map(([id, build]) => [id, { ...build!, perk: helpedPerk(help, build!.perk), wait: help.wait }])) as Builds : builds;
}
