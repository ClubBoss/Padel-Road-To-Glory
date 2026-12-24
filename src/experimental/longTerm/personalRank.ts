import type { ActualRankedCycle, ActualStanding } from './actualWorldRanking';
import { RANK_WEEKS } from './worldAscent';

/**
 * The personal world list, as on the real padel tour: a pair plays the event, and both players are credited with its
 * full points. The points belong to the person. After a change of partner each keeps what they earned, so partners share
 * a place only while they have the same points. Simulated pairs never split, so theirs stay side by side (1, 1, 3, 3).
 * The verified events and the simulated circuit are the only sources.
 */
/** Who stood beside the player from this set on: `[first set, partner id]`, oldest first. */
export type DuoLog = readonly (readonly [seq: number, partner: string])[];
export const DUO_ROWS = 60;
/** Undefined when the save never recorded it. */
export const duoAt = (log: DuoLog, seq: number): string | undefined => log.filter(([from]) => from <= seq).at(-1)?.[1];
/** Older saves have no log. One single partner in the whole career is the only case that can still be proved. */
export function onlyPartner(history: Readonly<Record<string, { played: number }>> | undefined): string | undefined {
  const met = Object.entries(history ?? {}).filter(([, row]) => row.played > 0);
  return met.length === 1 ? met[0]![0] : undefined;
}
export function duoLog(saved: DuoLog | undefined, history: Readonly<Record<string, { played: number }>> | undefined): DuoLog {
  if (saved?.length) return saved;
  const only = onlyPartner(history);
  return only ? [[1, only]] : [];
}
/** Adds the pair of a settled ranked set. Unchanged pairs add nothing. */
export function rememberDuo(saved: DuoLog | undefined, history: Readonly<Record<string, { played: number }>> | undefined, seq: number, partner: string): DuoLog {
  const log = duoLog(saved, history);
  return log.at(-1)?.[1] === partner ? log : [...log, [seq, partner] as const].slice(-DUO_ROWS);
}

type Row = Readonly<Pick<ActualStanding, 'id' | 'name' | 'points'>>;
type View = Readonly<{ ranking: readonly Row[]; seasonStandings: readonly Row[]; seasonCycle: number; seasonRank: number | null; bestRank: number | null; events?: readonly ActualRankedCycle[] }>;
export type RankedPerson = Readonly<{ key: string; name: string; place: number; points: number; pair: string; side: 0 | 1; you?: true; /** Someone who earned points beside the player. */ partner?: string; /** Points of the last event, when it is this person's. */ gain?: number }>;
export type PersonalRanking = Readonly<{ people: readonly RankedPerson[]; season?: readonly RankedPerson[]; you: RankedPerson; mate?: RankedPerson; bestPlace: number | null }>;

const PLAYER = 'you';
function people(rows: readonly Row[], events: readonly ActualRankedCycle[], log: DuoLog, you: string, mate: string | undefined, nameOf: (id: string) => string, last?: ActualRankedCycle): RankedPerson[] {
  const own = new Map<string, number>(mate ? [[mate, 0]] : []);
  for (const e of events) { const id = duoAt(log, e.seq); if (id) own.set(id, (own.get(id) ?? 0) + e.points); }
  const lastWith = last && duoAt(log, last.seq), out: Omit<RankedPerson, 'place'>[] = [];
  // Those who still have to be placed, the current partner first among equals.
  const waiting = [...own].sort((a, b) => b[1] - a[1] || Number(b[0] === mate) - Number(a[0] === mate));
  const place = (upTo: number) => { while (waiting.length && waiting[0]![1] > upTo) { const [id, points] = waiting.shift()!; out.push({ key: `mate-${id}`, name: nameOf(id), points, pair: '', side: 1, partner: id, ...(last && lastWith === id ? { gain: last.points } : {}) }); } };
  for (const row of rows) {
    if (row.id === PLAYER) { out.push({ key: PLAYER, name: you, points: row.points, pair: '', side: 0, you: true, ...(last ? { gain: last.points } : {}) }); place(row.points - 1); continue; }
    place(row.points); // Equal points: the simulated pair stays ahead, the same rule the verified list uses for the player.
    row.name.split(' & ').slice(0, 2).forEach((name, side) => out.push({ key: `${row.id}-${side}`, name, points: row.points, pair: row.name, side: side as 0 | 1 }));
  }
  place(-1);
  const mine = (p: Omit<RankedPerson, 'place'>) => p.you || p.partner !== undefined;
  const ranked: RankedPerson[] = [];
  out.forEach((p, i) => { const prev = ranked[i - 1], shared = prev && prev.points === p.points && (mine(prev) && mine(p) || (!mine(p) && prev.pair === p.pair && p.side === 1)); ranked.push({ ...p, place: shared ? prev.place : i + 1 }); });
  return ranked;
}

export function personalRanking(view: View | undefined, log: DuoLog, you: string, mate: string | undefined, nameOf: (id: string) => string): PersonalRanking | undefined {
  if (!view?.events?.length) return undefined;
  const list = people(view.ranking, view.events.slice(-RANK_WEEKS), log, you, mate, nameOf, view.events.at(-1)), own = list.find(p => p.you);
  if (!own) return undefined;
  const with_ = list.find(p => p.partner === mate && mate !== undefined);
  return { people: list, you: own, ...(with_ ? { mate: with_ } : {}),
    // No partner can have more points than the player beside them, so only simulated pairs were ever ahead: two people each.
    bestPlace: view.bestRank === null ? null : 2 * view.bestRank - 1,
    ...(view.seasonRank !== null && view.seasonCycle > 0 ? { season: people(view.seasonStandings, view.events.slice(-view.seasonCycle), log, you, mate, nameOf) } : {}) };
}
/** The player's neighbourhood: the pair above, the player, whoever comes next, and always the current partner. */
export function around(rank: PersonalRanking): readonly RankedPerson[] {
  const at = rank.people.indexOf(rank.you), near = rank.people.slice(Math.max(0, at - 2), at + (rank.mate && rank.mate.place === rank.you.place ? 4 : 3));
  return rank.mate && !near.includes(rank.mate) ? [...near, rank.mate] : near;
}
