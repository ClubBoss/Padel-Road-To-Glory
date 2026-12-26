import type { PrimaryAxisId } from '../../core/types';
import type { TechniqueIdV1 } from '../athleteMastery9/techniqueRegistryV1';
import { missChance, shotRow } from '../livePractice/shotSkill';
import { STEP, type Build, type OwnLuck, type PracticeEvent } from '../livePractice/simulation';
import { CONVERGENCE_SCALE, setupBuilds, type SportingSetup } from '../livePractice/sportingSetup';

/**
 * Growth seen in one stroke: the ball that came over the net today and, with the same draw, would have been a miss for the athlete
 * of a few sets ago. Nothing is estimated: the kernel's own rule (`missChance`) is asked once more with the older athlete.
 * Reading only. No stroke, record, reward or price depends on it.
 */
const AXES = ['power', 'agility', 'control'] as const;
type Three = readonly [power: number, agility: number, control: number];
/** The athlete a set was played with: attributes with talent points, worn kit in points, talent points. */
export type GrownRow = readonly [seq: number, bare: Three, kit: Three, ranks: Three];
/** Every set of the last twenty and, behind them, every 25th: late in a career one point grows over dozens of sets. */
export const GROWN_ROWS = 20, MARK_EVERY = 25, MARKS = 12;
const three = (x: Readonly<Record<PrimaryAxisId, number>>): Three => [x.power, x.agility, x.control].map(n => Math.round(n * 100) / 100) as unknown as Three;
const named = (x: Three) => ({ power: x[0], agility: x[1], control: x[2] });
export function grownRow(setup: SportingSetup): GrownRow | undefined {
  const law = setup.kitLawV1;
  return law && setup.depthLawV1 && [setup.seq, three(law.bare), three(law.points), three(setup.depthLawV1.ranks)];
}
export const rememberGrown = (rows: readonly GrownRow[] | undefined, setup: SportingSetup): readonly GrownRow[] | undefined => {
  const row = grownRow(setup);
  if (!row) return rows;
  const all = [...(rows ?? []).filter(r => r[0] < row[0]), row], cut = Math.max(0, all.length - GROWN_ROWS);
  return [...all.slice(0, cut).filter(r => r[0] % MARK_EVERY === 0).slice(-MARKS), ...all.slice(cut)];
};
export const validGrown = (raw: unknown, seq: number): raw is readonly GrownRow[] => Array.isArray(raw) && raw.length <= GROWN_ROWS + MARKS && raw.every((r, i) =>
  Array.isArray(r) && r.length === 4 && Number.isSafeInteger(r[0]) && r[0] >= 1 && r[0] <= seq && (i === 0 || r[0] > raw[i - 1][0]) &&
  r.slice(1).every((t: unknown) => Array.isArray(t) && t.length === 3 && t.every(n => Number.isFinite(n) && n >= 0 && n <= 90)));

export type GrowthSource = PrimaryAxisId | 'gear';
export type GrowthShot = Readonly<{ /** How many sets ago the last athlete played who would have missed it. */ ago: number; source: GrowthSource; /** The attribute then and now, when it is the reason. */ from?: number; to?: number; at: OwnLuck }>;

const buildOf = (setup: SportingSetup, bare: Three, kit: Three, ranks: Three): Build => setupBuilds({ ...setup, kitLawV1: { ...setup.kitLawV1!, bare: named(bare), points: named(kit) },
  depthLawV1: { ...setup.depthLawV1!, ranks: named(ranks) } }, CONVERGENCE_SCALE).alex!;
/** Chance to miss for a build. A learned technique is judged by the easier of itself and the plain stroke: the older athlete may not have known it. */
function chance(b: Build, luck: OwnLuck): number {
  const of = (technique?: TechniqueIdV1) => missChance(shotRow(luck.action, technique), b, luck.stretch, b.perk?.[technique ?? luck.action]);
  return luck.technique ? Math.min(of(luck.technique), of()) : of();
}
type Past = Readonly<{ row: GrownRow; was: Build; /** Today's athlete with one thing as it was then. */ single: readonly (readonly [GrowthSource, Build])[] }>;

/** Compares strokes of one set with the athletes of the sets before it, the latest first. */
export class GrowthWatch {
  private constructor(private readonly row: GrownRow, private readonly now: Build, private readonly past: readonly Past[]) {}
  static for(setup: SportingSetup | undefined, rows: readonly GrownRow[] | undefined): GrowthWatch | undefined {
    const row = setup && grownRow(setup), older = row && rows?.filter(r => r[0] < row[0]).reverse();
    if (!row || !older?.length) return undefined;
    const [, bare, kit, ranks] = row, only = (now: Three, old: Three, i: number): Three => now.map((v, k) => k === i ? old[k]! : v) as unknown as Three, seen = new Set([JSON.stringify(row.slice(1))]);
    const past = older.flatMap(then => {
      const key = JSON.stringify(then.slice(1)), [, oldBare, oldKit, oldRanks] = then;
      if (seen.has(key)) return [];
      seen.add(key);
      return [{ row: then, was: buildOf(setup, oldBare, oldKit, oldRanks), single: [...AXES.map((a, i) => [a, buildOf(setup, only(bare, oldBare, i), kit, only(ranks, oldRanks, i))] as const), ['gear', buildOf(setup, bare, oldKit, ranks)] as const] }];
    });
    return past.length ? new GrowthWatch(row, buildOf(setup, bare, kit, ranks), past) : undefined;
  }
  /** The stroke, when today's athlete made it and an older one would have missed it. */
  read(luck: OwnLuck): GrowthShot | undefined {
    if (luck.missed) return undefined;
    // The plan may have changed since the set was frozen, so an older athlete is the build on court moved by the difference.
    const missing = (b: Build) => chance({ ...luck.build, power: luck.build.power + b.power - this.now.power, agility: luck.build.agility + b.agility - this.now.agility, control: luck.build.control + b.control - this.now.control, ...(b.perk ? { perk: b.perk } : {}) }, luck);
    const then = this.past.find(p => luck.draw < missing(p.was));
    if (!then) return undefined;
    const source = [...then.single].sort((a, b) => missing(b[1]) - missing(a[1]))[0]![0], i = AXES.indexOf(source as PrimaryAxisId);
    return { ago: this.row[0] - then.row[0], source, at: luck, ...(i >= 0 && this.row[1][i]! > then.row[1][i]! ? { from: then.row[1][i]!, to: this.row[1][i]! } : {}) };
  }
}

/** Strokes of the set just verified. They are not in the save, so after a reload the result simply has no such line. */
let latest: readonly [matchId: string, strokes: readonly OwnLuck[]] | undefined;
export const rememberLuck = (matchId: string, strokes: readonly OwnLuck[]) => { latest = [matchId, strokes]; };
/** The strokes of that set an earlier athlete would have missed, and the clearest reason. */
export function growthOfSet(record: Readonly<{ matchId: string; setup: SportingSetup }> | undefined, rows: readonly GrownRow[] | undefined): Readonly<{ count: number; ago: number; top: GrowthShot }> | undefined {
  if (!record || latest?.[0] !== record.matchId) return undefined;
  const watch = GrowthWatch.for(record.setup, rows), shots = watch ? latest[1].flatMap(l => watch.read(l) ?? []) : [];
  if (!shots.length) return undefined;
  const many = (s: GrowthShot) => shots.filter(x => x.source === s.source).length, top = [...shots].sort((a, b) => many(b) - many(a) || b.ago - a.ago)[0]!;
  return { count: shots.length, ago: Math.max(...shots.map(s => s.ago)), top };
}

type End = Readonly<{ x: number; y: number; z: number; seconds: number }>;
/** The stroke with the way its ball really went, for the picture after the point. */
export type GrowthTrace = GrowthShot & Readonly<{ end: End }>;
const FLOOR = .03;
export function traceOf(shot: GrowthShot, events: readonly PracticeEvent[]): GrowthTrace | undefined {
  const next = events.find(e => e.tick > shot.at.tick && (e.kind === 'stroke' || e.kind === 'surface'));
  // Straight into the glass or the net is not a ball to be proud of.
  if (!next || next.kind !== 'stroke' && !(next.kind === 'surface' && next.surface === 'floor') || next.z >= 0) return undefined;
  return { ...shot, end: { x: next.x, y: next.kind === 'stroke' ? next.y : FLOOR, z: next.z, seconds: (next.tick - shot.at.tick) * STEP } };
}

let past: readonly GrownRow[] | undefined;
export const bringGrown = (rows: readonly GrownRow[] | undefined) => { past = rows; };
export const courtGrown = () => past;
/** A step of growth is told once, so that the same news is not repeated set after set. */
const told = new Set<string>();
/** One set on court: at most one such stroke is told, after a point that was won. */
export class CourtGrowth {
  private last?: OwnLuck; private shot?: GrowthShot; private done = false;
  private constructor(private readonly watch: GrowthWatch, private readonly career: string, private readonly kit: string) {}
  static for(setup: SportingSetup | undefined): CourtGrowth | undefined {
    const watch = GrowthWatch.for(setup, past);
    return setup && watch ? new CourtGrowth(watch, setup.seed.split(':')[0]!, (grownRow(setup)?.[2] ?? []).join()) : undefined;
  }
  /** Once per tick. The latest such stroke of the point is kept. */
  tick(luck: OwnLuck | undefined): void {
    if (this.done || !luck || luck === this.last) return;
    this.last = luck;
    const shot = this.watch.read(luck);
    if (shot && !told.has(this.key(shot))) this.shot = shot;
  }
  private key(s: GrowthShot): string { return `${this.career}:${s.source}:${s.to ?? this.kit}`; }
  /** After a point. `quiet`: the moment belongs to somebody else, or the point was not won. */
  end(events: readonly PracticeEvent[], quiet: boolean): GrowthTrace | undefined {
    const shot = this.shot, trace = shot && !quiet ? traceOf(shot, events) : undefined;
    this.shot = undefined;
    if (!trace) return undefined;
    told.add(this.key(trace)); this.done = true;
    return trace;
  }
}
