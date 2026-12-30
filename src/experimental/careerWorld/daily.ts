import { dayOfClock } from '../bplus/archive';
import type { LivePoint } from '../livePractice/liveObjectives';
import { WORLD_PLAN } from './planNames';
import type { RivalMemory, SetFact, SetForm } from './model';
import type { DeltaState } from '../w19/deltaEngine';
import type { MatchPlan } from '../../core/match/rallyTrace';

/**
 * Daily and weekly tasks (docs/daily-tasks.md). Three new tasks a day: one that adds up over sets, one feat inside a single set and
 * one that asks for another choice. Almost all of them move on a lost set too. An unfinished task stays, up to six wait, and no streak
 * can be broken. A week counts the finished tasks and has one larger task of its own.
 *
 * Nothing here pays, unlocks or changes play: prizes are a later decision. The deal is a pure function of the career, the day and
 * what the career had then, so a screen can show today's tasks before anything is saved. Counted only from the settled set
 * (and the drills at home), never from a tap. `inc.world.daily` is optional: a career of any age starts with it on its next set.
 */
export type DailyGroup = 'build' | 'feat' | 'choice';
export type DailyKind = 'sets' | 'strokes' | 'points' | 'games' | 'smash' | 'glass' | 'lob'
  | 'streak' | 'rally' | 'winners' | 'clean' | 'comeback'
  | 'plan' | 'partners' | 'courts' | 'revenge' | 'newpair' | 'drills';
/** What the athlete's pair did on court in one set. Alex's own shots, winners and errors come with the set form. */
export type CourtFacts = Readonly<{ points: number; streak: number; rally: number; smash: number; glass: number; lob: number }>;
export type DailyRow = Readonly<{ k: DailyKind; n: number; have: number; day: number; /** The plan asked for, or the errors allowed. */ p?: string; /** Partners or courts already counted. */ seen?: readonly string[] }>;
export type BigKind = 'games' | 'points' | 'strokes' | 'smash';
export type DailyWeek = Readonly<{ no: number; done: number; k: BigKind; n: number; have: number }>;
export type DailyBlock = Readonly<{
  v: 1; /** The last day that was dealt. */ day: number; open: readonly DailyRow[];
  /** How often each task was ever finished. */ done: Readonly<Partial<Record<DailyKind, number>>>; week: DailyWeek; /** Week tasks ever finished. */ bigs: number;
  swapped?: number; /** What the last set did. */ last?: Readonly<{ seq: number; done: readonly DailyRow[]; moved: readonly DailyKind[]; mark?: number; big?: true }>;
}>;
/** What a deal depends on: the career as it stood before the set. */
export type DailyContext = Readonly<{ identity: string; seq: number; cleared: number; rivals: Readonly<Record<string, RivalMemory>> }>;

export const DAILY_MAX = 6, DAILY_FROM = 7, WEEK_MARKS = [4, 8, 12] as const, RANKS = [1, 5, 15, 30, 60, 100] as const;
const GROUPS: readonly DailyGroup[] = ['build', 'feat', 'choice'];
const PLANS: readonly MatchPlan[] = ['balanced', 'net_pressure', 'patient_defense'];
/** The first sets are one or two games long, the first thirty of a career are short, later ones are full (courtLaw.ts). */
export const dailyStage = (x: Pick<DailyContext, 'seq' | 'cleared'>): 0 | 1 | 2 => x.seq >= 30 ? 2 : x.cleared >= 2 ? 1 : 0;
export const dailyContext = (d: DeltaState, rivals: DailyContext['rivals']): DailyContext => ({ identity: String(d.athlete.createdAtMs), seq: d.matchSeq, cleared: d.cleared, rivals });
export const dailyOpen = (x: Pick<DailyContext, 'seq' | 'cleared'>): boolean => x.seq >= DAILY_FROM || x.cleared > 0;
const CROWN = 4;

type Rule = Readonly<{ group: DailyGroup; /** Needed at each stage; 0 is not offered there. */ n: readonly [number, number, number]; can?: (x: DailyContext) => boolean; say: (n: number, p: string | undefined) => string }>;
const many = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
export const DAILY: Readonly<Record<DailyKind, Rule>> = {
  sets: { group: 'build', n: [3, 3, 3], say: n => `Play ${n} sets` },
  strokes: { group: 'build', n: [90, 200, 300], say: n => `Hit ${n} shots` },
  points: { group: 'build', n: [20, 40, 40], say: n => `Win ${n} points` },
  games: { group: 'build', n: [3, 6, 8], say: n => `Take ${n} games` },
  smash: { group: 'build', n: [6, 12, 20], say: n => `Win ${n} points with a smash` },
  glass: { group: 'build', n: [4, 8, 15], say: n => `Win ${n} points off the glass` },
  lob: { group: 'build', n: [6, 10, 20], say: n => `Win ${n} points with a lob` },
  streak: { group: 'feat', n: [3, 4, 5], say: n => `Win ${n} points in a row` },
  rally: { group: 'feat', n: [20, 30, 50], say: n => `Win a rally of ${n} shots` },
  winners: { group: 'feat', n: [1, 2, 3], say: n => `Hit ${many(n, 'winner')} yourself in one set` },
  clean: { group: 'feat', n: [1, 1, 1], say: (_, p) => `A set with no more than ${many(Number(p), 'error')} of your own` },
  comeback: { group: 'feat', n: [0, 0, 1], say: () => 'Take a game from 0:2 down' },
  plan: { group: 'choice', n: [1, 2, 2], say: (n, p) => `Take ${many(n, 'game')} on ${WORLD_PLAN[p as MatchPlan][0]}` },
  // The other partners come with the first title; club courts and a list of new pairs with the Crown.
  partners: { group: 'choice', n: [2, 2, 2], can: x => x.cleared > 0, say: n => `Play with ${n} different partners` },
  courts: { group: 'choice', n: [2, 2, 2], can: x => x.cleared >= CROWN, say: n => `Play on ${n} different club courts` },
  revenge: { group: 'choice', n: [1, 1, 1], can: x => Object.values(x.rivals).some(r => r.run < 0), say: () => 'Do better against a pair that beat you' },
  newpair: { group: 'choice', n: [1, 1, 1], can: x => x.cleared >= CROWN, say: () => 'Beat a pair for the first time' },
  drills: { group: 'choice', n: [2, 2, 2], say: n => `Do ${n} drills at home` },
};
export const DAILY_KINDS = Object.keys(DAILY) as readonly DailyKind[];
export const dailyName = (row: DailyRow): string => DAILY[row.k].say(row.n, row.p);
export const rankOfTask = (times: number): number => RANKS.filter(n => times >= n).length;

/** The week's own task, sized like about three days of daily ones. */
const BIG: Readonly<Record<BigKind, Readonly<{ n: readonly [number, number, number]; say: (n: number) => string }>>> = {
  games: { n: [15, 25, 40], say: n => `Take ${n} games` }, points: { n: [70, 120, 200], say: n => `Win ${n} points` },
  strokes: { n: [400, 800, 1500], say: n => `Hit ${n} shots` }, smash: { n: [20, 45, 80], say: n => `Win ${n} points with a smash` },
};
const BIG_KINDS = Object.keys(BIG) as readonly BigKind[];
export const weekName = (week: DailyWeek): string => BIG[week.k].say(week.n);
/** Monday to Sunday; day 0 of the calendar was a Thursday. */
export const weekOf = (day: number): number => Math.floor((day + 3) / 7);

/** A small stable hash (FNV-1a), so the same career meets the same tasks on the same day, on every device. */
const hash = (text: string): number => { let h = 2166136261; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); return h >>> 0; };
// Already-issued comeback rows and their historical receipts remain valid and settle normally.
// Only future deals and voluntary swaps exclude the deficit-based task.
const eligible = (x: DailyContext, group: DailyGroup, taken: readonly DailyRow[]) => DAILY_KINDS.filter(k => k !== 'comeback' && DAILY[k].group === group && DAILY[k].n[dailyStage(x)] > 0 && (DAILY[k].can?.(x) ?? true) && !taken.some(r => r.k === k));
function dealt(x: DailyContext, k: DailyKind, day: number): DailyRow {
  const stage = dailyStage(x), p = k === 'plan' ? PLANS[hash(`${x.identity}:${day}:plan-of-the-day`) % PLANS.length]! : k === 'clean' ? String(stage ? 2 : 1) : undefined;
  return { k, n: DAILY[k].n[stage], have: 0, day, ...(p === undefined ? {} : { p }) };
}
function newWeek(x: DailyContext, day: number): DailyWeek {
  const no = weekOf(day), k = BIG_KINDS[hash(`${x.identity}:${no}:week`) % BIG_KINDS.length]!;
  return { no, done: 0, k, n: BIG[k].n[dailyStage(x)], have: 0 };
}

/** The tasks as they stand on `day`: what was saved, plus what the calendar has brought since. After an absence yesterday's three wait as well. */
export function rollDaily(block: DailyBlock | undefined, x: DailyContext, day: number): DailyBlock {
  let next: DailyBlock = block ?? { v: 1, day: day - 1, open: [], done: {}, week: newWeek(x, day), bigs: 0 };
  // A clock moved back changes nothing until the calendar catches up.
  if (day > next.day) {
    const open = [...next.open];
    for (let at = block ? Math.max(next.day + 1, day - 1) : day; at <= day; at++) for (const group of GROUPS) {
      const kinds = open.length < DAILY_MAX ? eligible(x, group, open) : [];
      if (kinds.length) open.push(dealt(x, kinds[hash(`${x.identity}:${at}:${group}`) % kinds.length]!, at));
    }
    next = { ...next, day, open };
  }
  return weekOf(day) > next.week.no ? { ...next, week: newWeek(x, day) } : next;
}

export function readCourtFacts(points: readonly LivePoint[]): CourtFacts {
  const ours = (actor: string) => actor === 'alex' || actor === 'mateo';
  let won = 0, run = 0, streak = 0, rally = 0, smash = 0, glass = 0, lob = 0;
  for (const point of points) {
    if (point.result.winner !== 'near') { run = 0; continue; }
    won++; run++; streak = Math.max(streak, run);
    let shots = 0, offGlass = false, lobbed = false, smashed = false;
    for (const e of point.events) {
      if (e.kind === 'stroke') { shots++; if (ours(e.actor)) { offGlass ||= e.offGlass; lobbed ||= e.action === 'lob'; } }
      else if (e.kind === 'point') smashed = e.terminal?.kind === 'winner' && ours(e.terminal.actor) && e.terminal.action === 'smash';
    }
    rally = Math.max(rally, shots); smash += Number(smashed); glass += Number(offGlass); lob += Number(lobbed);
  }
  return { points: won, streak, rally, smash, glass, lob };
}

/** One settled set, with what was seen on court when it was played there. */
export type DailySet = Readonly<{ fact: SetFact; court?: CourtFacts; form?: SetForm; /** The set's games in order (model.ts). */ path?: string }>;
const fromDown = (path: string | undefined): boolean => {
  let ours = 0, theirs = 0;
  for (const game of (path ?? '').split('/').filter(Boolean)) {
    if (game.at(-1) !== 'a') theirs++;
    else if (ours === 0 && theirs >= 2) return true;
    else ours++;
  }
  return false;
};
const counted = (row: DailyRow, x: DailyContext, { fact, court, form, path }: DailySet): DailyRow => {
  const add = (more: number | undefined) => more ? { ...row, have: Math.min(row.n, row.have + more) } : row;
  const best = (now: number | undefined) => now !== undefined && now > row.have ? { ...row, have: Math.min(row.n, now) } : row;
  const another = (one: string | undefined) => one === undefined || row.seen?.includes(one) ? row : { ...row, seen: [...(row.seen ?? []), one], have: Math.min(row.n, row.have + 1) };
  switch (row.k) {
    case 'sets': return add(1);
    case 'strokes': return add(form?.strokes);
    case 'points': return add(court?.points);
    case 'games': return add(fact.gamesFor);
    case 'smash': return add(court?.smash);
    case 'glass': return add(court?.glass);
    case 'lob': return add(court?.lob);
    case 'streak': return best(court?.streak);
    case 'rally': return best(court?.rally);
    case 'winners': return best(form?.winners);
    case 'clean': return add(form && form.errors <= Number(row.p) ? 1 : 0);
    case 'comeback': return add(fromDown(path) ? 1 : 0);
    case 'plan': return fact.plan === row.p ? best(fact.gamesFor) : row;
    case 'partners': return another(fact.partner);
    case 'courts': return another(fact.ground === undefined ? undefined : String(fact.ground));
    case 'revenge': { const before = Object.hasOwn(x.rivals, fact.rival) ? x.rivals[fact.rival] : undefined;
      return add(before && before.run < 0 && (fact.won || fact.gamesFor > (before.near?.[2] ?? 0)) ? 1 : 0); }
    case 'newpair': return add(fact.won && !(Object.hasOwn(x.rivals, fact.rival) && x.rivals[fact.rival]!.best) ? 1 : 0);
    case 'drills': return row;
  }
};
const bigGain = (k: BigKind, { fact, court, form }: DailySet) => k === 'games' ? fact.gamesFor : k === 'points' ? court?.points ?? 0 : k === 'strokes' ? form?.strokes ?? 0 : court?.smash ?? 0;
/** Takes the finished rows off the board and counts them, for the day and for the week. */
function collect(block: DailyBlock, rows: readonly DailyRow[]) {
  const finished = rows.filter(r => r.have >= r.n), done = { ...block.done };
  for (const { k } of finished) done[k] = (done[k] ?? 0) + 1;
  const total = block.week.done + finished.length, mark = [...WEEK_MARKS].reverse().find(m => block.week.done < m && total >= m);
  return { finished, mark, block: { ...block, open: rows.filter(r => r.have < r.n), done, week: { ...block.week, done: total } } };
}
export function settleDaily(saved: DailyBlock | undefined, x: DailyContext, day: number, set: DailySet): DailyBlock {
  const board = rollDaily(saved, x, day), rows = board.open.map(row => counted(row, x, set));
  const moved = rows.filter((row, i) => row.have > board.open[i]!.have && row.have < row.n).map(r => r.k);
  const { finished, mark, block } = collect(board, rows), week = block.week, have = Math.min(week.n, week.have + bigGain(week.k, set)), big = week.have < week.n && have >= week.n;
  return { ...block, week: { ...week, have }, bigs: block.bigs + Number(big), last: { seq: set.fact.seq, done: finished, moved, ...(mark ? { mark } : {}), ...(big ? { big: true as const } : {}) } };
}
/** A drill at home has finished. */
export function drillDaily(saved: DailyBlock | undefined, x: DailyContext, day: number): DailyBlock | undefined {
  if (!dailyOpen(x)) return saved;
  const board = rollDaily(saved, x, day);
  return board.open.some(r => r.k === 'drills') ? collect(board, board.open.map(r => r.k === 'drills' ? { ...r, have: Math.min(r.n, r.have + 1) } : r)).block : saved;
}
/** Once a day a task can be changed for another of the same kind. Null when there is nothing to change it for. */
export function swapDaily(saved: DailyBlock | undefined, x: DailyContext, day: number, kind: DailyKind): DailyBlock | null {
  if (!dailyOpen(x)) return null;
  const board = rollDaily(saved, x, day), at = board.open.findIndex(r => r.k === kind);
  if (at < 0 || board.swapped !== undefined && board.swapped >= day) return null;
  const kinds = eligible(x, DAILY[kind].group, board.open);
  if (!kinds.length) return null;
  return { ...board, swapped: day, open: board.open.map((r, i) => i === at ? dealt(x, kinds[hash(`${x.identity}:${day}:swap:${kind}`) % kinds.length]!, day) : r) };
}
/** Today by the player's own calendar, as the daily cases count it. */
export const dailyDay = (clockMs: number): number => dayOfClock(clockMs);

const int = (n: unknown, lo = 0, hi = Number.MAX_SAFE_INTEGER): n is number => Number.isSafeInteger(n) && Number(n) >= lo && Number(n) <= hi;
const obj = (x: unknown): x is Record<string, unknown> => Boolean(x) && typeof x === 'object' && !Array.isArray(x);
const isKind = (k: unknown): k is DailyKind => typeof k === 'string' && Object.hasOwn(DAILY, k);
export function validDaily(raw: unknown, matchSeq: number): raw is DailyBlock {
  if (!obj(raw) || raw.v !== 1 || !int(raw.day) || !int(raw.bigs) || (raw.swapped !== undefined && !int(raw.swapped))) return false;
  const b = raw as unknown as DailyBlock, w = b.week;
  if (!Array.isArray(b.open) || b.open.length > DAILY_MAX || new Set(b.open.map(r => r?.k)).size !== b.open.length) return false;
  const row = (r: DailyRow) => obj(r) && isKind(r.k) && int(r.n, 1, 100_000) && int(r.have, 0, r.n) && int(r.day, 0, b.day) &&
    (r.k === 'plan' ? PLANS.includes(r.p as MatchPlan) : r.k === 'clean' ? r.p === '1' || r.p === '2' : r.p === undefined) &&
    (r.seen === undefined || Array.isArray(r.seen) && r.seen.length <= 4 && r.seen.every(s => typeof s === 'string' && s.length <= 40));
  if (!b.open.every(row)) return false;
  if (!obj(b.done) || !Object.entries(b.done).every(([k, n]) => isKind(k) && int(n, 1))) return false;
  if (!obj(w) || !int(w.no) || !int(w.done) || !BIG_KINDS.includes(w.k) || !int(w.n, 1, 100_000) || !int(w.have, 0, w.n)) return false;
  const last = b.last;
  return last === undefined || obj(last) && int(last.seq, 1, matchSeq) && Array.isArray(last.done) && last.done.length <= DAILY_MAX && last.done.every(row) &&
    Array.isArray(last.moved) && last.moved.length <= DAILY_MAX && last.moved.every(isKind) &&
    (last.mark === undefined || (WEEK_MARKS as readonly number[]).includes(last.mark)) && (last.big === undefined || last.big === true);
}

/** Weekly activity. Credit only verified Live settlements, in the ordinary career.
 * A new local day may count once; missed days are never backfilled or subtracted. */
export type WeeklyReturn = Readonly<{ v: 1; lastSeq: number; days: readonly number[]; best: number }>;
export const freshWeeklyReturn = (): WeeklyReturn => ({ v: 1, lastSeq: 0, days: [], best: 0 });
export function recordWeeklyDay(saved: WeeklyReturn, day: number, seq: number): WeeklyReturn {
  if (!int(seq, 1) || seq <= saved.lastSeq || !int(day)) return saved;
  const last = saved.days.at(-1);
  if (last !== undefined && day <= last) return { ...saved, lastSeq: seq };
  const days = last !== undefined && weekOf(day) === weekOf(last) ? [...saved.days, day] : [day];
  return { v: 1, lastSeq: seq, days, best: Math.max(saved.best, days.length) };
}
export function weeklyDays(saved: WeeklyReturn, day: number): number {
  const last = saved.days.at(-1);
  return last === undefined || weekOf(day) > weekOf(last) ? 0 : saved.days.length;
}
export function validWeeklyReturn(raw: unknown, seq: number): raw is WeeklyReturn {
  if (!obj(raw) || raw.v !== 1 || !int(raw.lastSeq, 0, seq) || !int(raw.best, 0, 7) || !Array.isArray(raw.days)) return false;
  const { days, lastSeq, best } = raw as unknown as WeeklyReturn;
  return days.length <= 7 && days.length <= lastSeq && best >= days.length &&
    (lastSeq === 0 ? !days.length && best === 0 : days.length > 0 && best > 0) &&
    days.every((d, i) => int(d) && weekOf(d) === weekOf(days[0]!) && (i === 0 || d > days[i - 1]!));
}
/** Preview is conditional on the current board/career staying as it is. Uses its actual legal roll,
 * not the number of new tasks ordinarily dealt. No changes are persisted merely by looking. */
export function tomorrowPreview(board: DailyBlock, ctx: DailyContext, day: number) {
  const next = rollDaily(board, ctx, day + 1);
  return { newTasks: next.open.filter(row => !board.open.some(old => old.k === row.k)).length,
    waiting: next.open.length, newWeek: next.week.no > board.week.no };
}
