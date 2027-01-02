/**
 * Road to the Crown, isolated TEST (docs/pre-crown-road-test.md).
 *
 * Before the Crown, each club holds bracket events: Open tournaments and one Championship. The player advances only by
 * winning a set on court. The other games of a bracket are decided here, from the pairs' own strength and a seed that is
 * fixed by the career, the club and the number of the event, so a draw cannot be rolled again. The career stores only
 * which event is open and which of the player's sets won its rounds; the bracket itself is derived.
 */
import type { PrimaryAxes } from '../../core/types';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { ordinaryRoster } from '../liveSettlement/threePairRoster';
import { hash, npcPopulation, type NpcStyle } from './npcWorld';
import { comparableCatalog,COMPARABLE_TITLE_GATES } from './comparableRating';
import { isRoadField, roadPoints, type RoadFieldId, type RoadRole } from './roadFields';

export const ROAD_MARK = 'preCrownTest';
/** It carries the rating suffix for rated behavior, with a separate Road backup kind and note keys. */
export const ROAD_DB_SUFFIX = '_pre_crown_road_v2_unified_rating_test_v1';

/** Entrants per club, the player and the club champion included. */
export const ROAD_SIZES = [4, 8, 8, 16] as const;
/** Player rating that opens each club's Championship. A TEST hypothesis, not an owner-approved threshold. */
export const ROAD_TITLE_AT = [50, 150, 290, 420] as const;
/** What the champion has on top of their card in each club's Championship, per attribute. An Open has the plain card. */
export const ROAD_TITLE_EDGE = [0, 0, 0, 4] as const;
export function roadChampionAxes(kind: RoadKind, chapter: number): Readonly<PrimaryAxes> {
  const card = FRONTIERS[chapter]!.champion.axes, edge = kind === 'title' ? ROAD_TITLE_EDGE[chapter]! : 0;
  return { power: card.power + edge, agility: card.agility + edge, control: card.control + edge };
}
export const roadRounds = (chapter: number): number => Math.log2(ROAD_SIZES[chapter]!);

export type RoadKind = 'open' | 'title';
export type RoadFoe = Readonly<{ id: string; name: string; style: NpcStyle; axes: Readonly<PrimaryAxes> }>;
/** Frozen on a prepared set that belongs to a bracket. `foe` is absent for a club regular and for the Championship final. */
export type RoadMark = Readonly<{ v: 1; kind: RoadKind; chapter: number; edition: number; round: number; foe?: RoadFoe }>;
export type RoadRun = Readonly<{ kind: RoadKind; chapter: number; edition: number; /** Set numbers that won the rounds so far. */ wins: readonly number[];
  /** The event number whose bracket this one plays again after a forfeit. */ draw?: number }>;
export type RoadEnd = 'won' | 'lost' | 'forfeit';
type Held = Readonly<{ chapter: number; draw: number }>;
export type RoadV1 = Readonly<{ v: 1; comparableV1?:1; /** How strong the clubs are. Only a Unified Alpha career has it, from its first day. */ field?: RoadFieldId; entered: number; /** Open tournaments won. */ opens: number; active?: RoadRun; /** The event that ended last, and the set number that ended it. */ last?: RoadRun & Readonly<{ end: RoadEnd; at: number }>;
  /** Brackets left by a forfeit, waiting to be played out on court. */ held?: Readonly<Partial<Record<RoadKind, Held>>> }>;

export const freshRoad = (field?: RoadFieldId,comparable=false): RoadV1 => ({ v: 1, ...(field ? { field } : {}),...(comparable?{comparableV1:1 as const}:{}), entered: 0, opens: 0 });

/** What the road needs to know about a career. */
export type RoadCareer = Readonly<{ athlete: { createdAtMs: number }; cleared: number; roadV1?: RoadV1; clubRatingV1?: { pairs?: 3 } }>;

export type RoadSeat = Readonly<{ id: string; name: string; style: NpcStyle; axes: Readonly<PrimaryAxes>; role: 'player' | 'champion' | 'regular' | 'world' }>;

const sum = (a: Readonly<PrimaryAxes>) => a.power + a.agility + a.control;
const STYLES: readonly NpcStyle[] = ['power', 'agility', 'control'];
const styleOf = (axes: Readonly<PrimaryAxes>): NpcStyle => STYLES.reduce((best, a) => axes[a] > axes[best] ? a : best, 'power' as NpcStyle);
/** A pair's total strength split by its style. */
function axesOf(total: number, style: NpcStyle): PrimaryAxes {
  const lead = Math.round(total * 0.38), rest = total - lead, first = Math.ceil(rest / 2);
  const [a, b] = STYLES.filter(s => s !== style) as [NpcStyle, NpcStyle];
  return { power: 0, agility: 0, control: 0, [style]: lead, [a]: first, [b]: rest - first };
}

/** Slices of the generated world, weakest first, one per club. The strongest pairs are left for after the Crown. */
export const ROAD_POOLS: readonly (readonly [number, number])[] = [[0, 20], [20, 40], [40, 58], [58, 76]];
const clubNames = new Set(FRONTIERS.flatMap((f, i) => [f.champion.name, ...ordinaryRoster(i, true).map(r => r.name)]));

const pools = new Map<string, readonly (readonly RoadSeat[])[]>();
/** The world pairs each club can draw: strength runs from the club's weakest regular to just under its champion. */
export function roadPools(identity: string): readonly (readonly RoadSeat[])[] {
  let found = pools.get(identity);
  if (!found) {
    const world = npcPopulation(identity).filter(p => !p.authored && !clubNames.has(p.name))
      .slice().sort((a, b) => a.start - b.start || (a.id < b.id ? -1 : 1));
    found = FRONTIERS.map((f, chapter) => {
      const [from, to] = ROAD_POOLS[chapter]!, slice = world.slice(from, to);
      const low = Math.min(...f.ordinaryRivals.map(r => sum(r.axes))), high = sum(f.champion.axes) - 2;
      return slice.map((p, i) => ({ id: p.id, name: p.name, style: p.style, role: 'world' as const,
        axes: axesOf(Math.round(low + (high - low) * i / Math.max(1, slice.length - 1)), p.style) }));
    });
    if (pools.size > 7) pools.clear();
    pools.set(identity, found);
  }
  return found;
}

type Event = Readonly<{ kind: RoadKind; chapter: number; edition: number; draw?: number }>;
/** What fixes a bracket apart from the career, the club and the kind of event. */
const seedOf = (event: Event): number => event.draw ?? event.edition;

/**
 * The seats of one bracket. The player holds the first seat and the champion the first seat of the other half, so the two
 * can only meet in the final. One club regular is always drawn; the rest come from the club's regulars and world slice.
 */
export function roadDraw(career: RoadCareer, event: Event): readonly RoadSeat[] {
  const identity = String(career.athlete.createdAtMs), f = FRONTIERS[event.chapter]!, size = ROAD_SIZES[event.chapter]!;
  const order = (p: { id: string; name: string }, salt: string) => hash('road', salt, identity, event.kind, event.chapter, seedOf(event), p.id, p.name);
  const pick = (list: readonly RoadSeat[], salt: string) => [...list].sort((a, b) => order(a, salt) - order(b, salt));
  const regulars: RoadSeat[] = ordinaryRoster(event.chapter, career.clubRatingV1?.pairs === 3)
    .map(r => ({ id: 'club:' + r.name, name: r.name, style: styleOf(r.axes), axes: r.axes, role: 'regular' }));
  const known = pick(regulars, 'regular').slice(0, 1);
  const comparable=career.roadV1?.comparableV1===1;
  const pool=comparable?comparableCatalog(identity).filter(p=>p.reference<=COMPARABLE_TITLE_GATES[event.chapter]!&&p.reference>=Math.max(0,(COMPARABLE_TITLE_GATES[event.chapter-1]??0)-200)).map(p=>({id:p.id,name:p.name,style:p.style,role:'world' as const,axes:axesOf(Math.round(Math.max(10,(p.physicalTarget-600)/25)),p.style)})):roadPools(identity)[event.chapter]!;
  const others = pick([...regulars.filter(r => r !== known[0]), ...pool], 'field').slice(0, size - 3);
  const rest = pick([...known, ...others], 'seat');
  const champion: RoadSeat = { id: 'champion', name: f.champion.name, style: styleOf(f.champion.axes), axes: roadChampionAxes(event.kind, event.chapter), role: 'champion' };
  const player: RoadSeat = { id: 'player', name: 'You', style: 'control', axes: { power: 0, agility: 0, control: 0 }, role: 'player' };
  return [player, ...rest.slice(0, size / 2 - 1), champion, ...rest.slice(size / 2 - 1)];
}

/** What a pair of a bracket counts: its card and what its club has gained. */
const seatStrength = (career: RoadCareer, event: Event, seat: RoadSeat): number =>
  sum(seat.axes) + roadPoints(career.roadV1?.field, event.chapter, seat.role === 'champion' ? event.kind === 'title' ? 'final' : 'champion' : 'pair');

/** How much a strength edge decides a game between two other pairs. Smaller brackets need a softer curve. */
export const ROAD_SCALE: Readonly<Record<number, number>> = { 4: 4, 8: 2, 16: 1.6 };

/**
 * The pair that comes out of the seats [from, from+length) of the other games. In an Open the champion plays the bracket
 * like anyone else and can be beaten early. In a Championship the champion's way to the final is set by the story; no
 * score is made for any of these games.
 */
export function roadSurvivor(career: RoadCareer, event: Event, seats: readonly RoadSeat[], from: number, length: number): RoadSeat {
  if (length === 1) return seats[from]!;
  const half = length / 2;
  const a = roadSurvivor(career, event, seats, from, half), b = roadSurvivor(career, event, seats, from + half, half);
  if (event.kind === 'title') { if (a.role === 'champion') return a; if (b.role === 'champion') return b; }
  const p = 1 / (1 + Math.exp(-(seatStrength(career, event, a) - seatStrength(career, event, b)) / ROAD_SCALE[seats.length]!));
  return hash('road-game', String(career.athlete.createdAtMs), event.kind, event.chapter, seedOf(event), from, length) / 2 ** 32 < p ? a : b;
}

/** The pair the player meets in a round: the survivor of the block next to theirs. */
export function roadOpponent(career: RoadCareer, event: Event, round: number): RoadSeat {
  const seats = roadDraw(career, event);
  return roadSurvivor(career, event, seats, 2 ** round, 2 ** round);
}

/**
 * The champion's way through a Championship: whom they meet in each round before the final, in step with the player's own
 * rounds. The champion wins each of these by the story; there is no score.
 */
export function roadChampionPath(career: RoadCareer, event: Event): readonly RoadSeat[] {
  const seats = roadDraw(career, event), half = seats.length / 2;
  return Array.from({ length: roadRounds(event.chapter) - 1 }, (_, round) => roadSurvivor(career, event, seats, half + 2 ** round, 2 ** round));
}

/** The next set of the open event, as it is frozen on the prepared match. */
export function roadNext(career: RoadCareer): { mark: RoadMark; champion: boolean; name: string } | undefined {
  const run = career.roadV1?.active;
  if (!run || run.chapter !== career.cleared || run.wins.length >= roadRounds(run.chapter)) return;
  const round = run.wins.length, rival = roadOpponent(career, run, round);
  const champion = run.kind === 'title' && round === roadRounds(run.chapter) - 1;
  const foe = champion || rival.role === 'regular' ? undefined
    : { id: rival.id, name: rival.name, style: rival.style, axes: { ...rival.axes } };
  return { mark: { v: 1, kind: run.kind, chapter: run.chapter, edition: run.edition, round, ...(foe ? { foe } : {}) }, champion, name: rival.name };
}
/** Only the Championship final is a title set. */
export const roadFinalDue = (career: RoadCareer): boolean => roadNext(career)?.champion === true;

/** Why an event cannot be entered now, if it cannot. */
export function roadEntryBlock(career: RoadCareer, kind: RoadKind, rating: number, gates:readonly number[]=ROAD_TITLE_AT): 'no-road' | 'crown' | 'open-event' | 'rating' | undefined {
  if (!career.roadV1) return 'no-road';
  if (career.cleared >= FRONTIERS.length) return 'crown';
  if (career.roadV1.active) return 'open-event';
  if (kind === 'title' && rating < gates[career.cleared]!) return 'rating';
  return undefined;
}
export function roadEnter(road: RoadV1, kind: RoadKind, chapter: number): RoadV1 {
  const held = road.held?.[kind], draw = held?.chapter === chapter ? held.draw : undefined;
  return { ...road, entered: road.entered + 1, active: { kind, chapter, edition: road.entered + 1, wins: [], ...(draw === undefined ? {} : { draw }) } };
}

function close(road: RoadV1, run: RoadRun, end: RoadEnd, at: number): RoadV1 {
  const { active: _active, held: before, ...rest } = road;
  // A forfeit does not buy a new draw: it holds the bracket until a result on court, won or lost, lets it go.
  const held: Partial<Record<RoadKind, Held>> = { ...before };
  if (end === 'forfeit') held[run.kind] = { chapter: run.chapter, draw: seedOf(run) };
  else delete held[run.kind];
  return { ...rest, opens: road.opens + Number(end === 'won' && run.kind === 'open'), last: { ...run, end, at }, ...(Object.keys(held).length ? { held } : {}) };
}
const marked = (road: RoadV1, mark: RoadMark): RoadRun | undefined => {
  const run = road.active;
  return run && run.kind === mark.kind && run.chapter === mark.chapter && run.edition === mark.edition && run.wins.length === mark.round ? run : undefined;
};
/** The one way a round is won or lost: the settled set that carries the mark. Undefined: the mark is not the open round. */
export function roadSettle(road: RoadV1, mark: RoadMark, seq: number, won: boolean): RoadV1 | undefined {
  const run = marked(road, mark);
  if (!run) return;
  if (!won) return close(road, run, 'lost', seq);
  const next = { ...run, wins: [...run.wins, seq] };
  return next.wins.length === roadRounds(run.chapter) ? close(road, next, 'won', seq) : { ...road, active: next };
}
/** A confirmed forfeit of a bracket set ends the event. */
export function roadForfeit(road: RoadV1, mark: RoadMark, seq: number): RoadV1 | undefined {
  const run = marked(road, mark);
  return run && close(road, run, 'forfeit', seq);
}

const count = (n: unknown): n is number => Number.isSafeInteger(n) && (n as number) >= 0;
const keys = (x: object, expected: readonly string[]) => Object.keys(x).sort().join() === [...expected].sort().join();
function validRun(raw: unknown, road: RoadV1, matchSeq: number, extra: readonly string[]): raw is RoadRun {
  if (!raw || typeof raw !== 'object' || !keys(raw, ['kind', 'chapter', 'edition', 'wins', ...extra, ...(Object.hasOwn(raw, 'draw') ? ['draw'] : [])])) return false;
  const run = raw as RoadRun;
  if (Object.hasOwn(run, 'draw') && !(count(run.draw) && run.draw >= 1 && run.draw < run.edition)) return false;
  return (run.kind === 'open' || run.kind === 'title') && count(run.chapter) && run.chapter < FRONTIERS.length &&
    count(run.edition) && run.edition >= 1 && run.edition <= road.entered && Array.isArray(run.wins) &&
    run.wins.length <= roadRounds(run.chapter) && run.wins.every((seq, i) => count(seq) && seq > (run.wins[i - 1] ?? 0) && seq <= matchSeq);
}
/** The shape of the stored road. Whether its wins really happened is checked against the rating ledger. */
export function validRoad(raw: unknown, career: Readonly<{ cleared: number; matchSeq: number }>): raw is RoadV1 {
  if (!raw || typeof raw !== 'object' || !keys(raw, ['v', 'entered', 'opens', ...['field', 'active', 'last', 'held','comparableV1'].filter(k => Object.hasOwn(raw, k))])) return false;
  const road = raw as RoadV1;
  if (road.v !== 1 || !count(road.entered) || !count(road.opens) || road.opens > road.entered) return false;
  if(Object.hasOwn(road,'comparableV1')&&road.comparableV1!==1)return false;
  if (Object.hasOwn(road, 'field') && !isRoadField(road.field)) return false;
  if (Object.hasOwn(road, 'held') && !(road.held && typeof road.held === 'object' && Object.keys(road.held).length > 0 &&
      Object.entries(road.held).every(([kind, h]) => (kind === 'open' || kind === 'title') && h && keys(h, ['chapter', 'draw']) && count(h.chapter) && h.chapter < FRONTIERS.length && count(h.draw) && h.draw >= 1 && h.draw <= road.entered))) return false;
  if (road.active !== undefined && (!validRun(road.active, road, career.matchSeq, []) || road.active.chapter !== career.cleared ||
      road.active.edition !== road.entered || road.active.wins.length >= roadRounds(road.active.chapter))) return false;
  return road.last === undefined || validRun(road.last, road, career.matchSeq, ['end', 'at']) && ['won', 'lost', 'forfeit'].includes(road.last.end) && count(road.last.at) && road.last.at <= career.matchSeq + 1 &&
    (road.last.end === 'won') === (road.last.wins.length === roadRounds(road.last.chapter));
}

type LedgerEntry = Readonly<{ t: 'match' | 'forfeit'; seq: number; kind: string; rival: string; won?: boolean }>;
/**
 * Every round the road says was won has its set in the rating ledger, won against the pair the draw gave, and every club
 * cleared has its won title set there. A changed or invented result does not pass.
 */
export function roadHolds(career: RoadCareer & Readonly<{ matchSeq: number }>, log: readonly LedgerEntry[]): boolean {
  const road = career.roadV1;
  if (!validRoad(road, career)) return false;
  const titles = log.filter(e => e.t === 'match' && e.kind === 'title' && e.won === true).length;
  if (titles !== Math.min(career.cleared, FRONTIERS.length)) return false;
  return [road.active, road.last].every(run => !run || run.wins.every((seq, round) => {
    const title = run.kind === 'title' && round === roadRounds(run.chapter) - 1;
    const rival = roadOpponent(career, run, round).name;
    return log.some(e => e.t === 'match' && e.seq === seq && e.won === true && e.rival === rival && e.kind === (title ? 'title' : 'club'));
  }));
}

/** Who the pair of a prepared road set is in its club. */
export const roadRole = (set: Readonly<{ champion?: boolean; roadGameV1?: RoadMark }>): RoadRole =>
  set.champion ? 'final' : set.roadGameV1?.foe?.id === 'champion' ? 'champion' : 'pair';

type MarkedPair = Readonly<{ roadGameV1?: RoadMark; roadFoeV1?: RoadFoe }>;
/** The pair of the world, or the champion in an Open, that a prepared set or its court setup is against. */
export const roadFoeOf = (value: object): RoadFoe | undefined => (value as MarkedPair).roadFoeV1 ?? (value as MarkedPair).roadGameV1?.foe;

type AdmittedShape = Readonly<{ frontierIndex: number; rivalName: string; champion?: boolean; bo3Leg?: unknown; rivalAxes?: PrimaryAxes;
  athletes?: readonly Readonly<{ name: string; permanent: PrimaryAxes; effective: PrimaryAxes }>[] }>;
const RIDERS = ['thirdPairV1', 'callV1', 'clubRevisitV1', 'worldCourtV1', 'rankedEventV1', 'rankedCupEventV1', 'arenaEvent', 'arenaElite', 'primeQuickV1'] as const;
const sameAxes = (a: Readonly<PrimaryAxes>, b: Readonly<PrimaryAxes>) => a.power === b.power && a.agility === b.agility && a.control === b.control;
/** A set against exactly the pair the mark names, with its strength. The career's own draw is what proves the pair. */
export function admittedRoadFoe(value: AdmittedShape): boolean {
  const foe = roadFoeOf(value);
  if (!foe || !keys(foe, ['id', 'name', 'style', 'axes']) || !STYLES.includes(foe.style) || !/^[A-Z][a-z]+ & [A-Z][a-z]+$/.test(foe.name) ||
      value.rivalName !== foe.name || value.champion !== false || value.bo3Leg !== undefined || RIDERS.some(k => Object.hasOwn(value, k)) ||
      !Number.isInteger(value.frontierIndex) || !FRONTIERS[value.frontierIndex]) return false;
  const champion = FRONTIERS[value.frontierIndex]!.champion, names = foe.name.split(' & ');
  if (foe.id === 'champion' ? foe.name !== champion.name || !sameAxes(foe.axes, champion.axes) : !/^n\d{1,3}$/.test(foe.id) || clubNames.has(foe.name)) return false;
  return (!value.rivalAxes || sameAxes(value.rivalAxes, foe.axes)) &&
    (!value.athletes || value.athletes.slice(2).length === 2 && value.athletes.slice(2).every((a, i) => a.name === names[i] && sameAxes(a.permanent, foe.axes) && sameAxes(a.effective, foe.axes)));
}
/** World pairs have no drawn actors of their own: the court gives them the cast of their game. The champion keeps its own. */
export const roadFoeCast = (setup: object): { generatedCast?: Readonly<{ style: NpcStyle }> } => {
  const foe = roadFoeOf(setup);
  return foe && foe.id !== 'champion' ? { generatedCast: { style: foe.style } } : {};
};
