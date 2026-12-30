import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import type { DeltaState } from '../w19/deltaEngine';
import type { PrimaryAxisId } from '../../core/types';
import { PEAK_ROMAN } from '../peakMastery/peakMastery';
import type { Pair } from './lessons';
import type { SetFact, SetForm, WorldBlock } from './model';
import { rivalShown } from './rivalIdentity';

/**
 * Sporting moments that no title or deed tells: a record winning run, the lead taken in a rivalry, the biggest gap
 * turned around in one set. Each is written once with the set it happened in. They pay and unlock nothing.
 */
export type MomentRow = readonly [id: string, seq: number];
/** The winning run up to the last set and the longest one so far, counted from the first set with this field. */
export type Streak = readonly [now: number, best: number];
export const AXIS_NAME: Readonly<Record<PrimaryAxisId, Pair>> = { power: ['Power', 'Сила'], agility: ['Agility', 'Ловкость'], control: ['Control', 'Контроль'] };
const AXES = ['power', 'agility', 'control'] as const;
export const RUN_FROM = 5, GAP_FROM = 3, LEAD_LOSSES = 3, CENTURY = 100, WON_FROM = 3, LONG_SET = 150, CLEAN_FROM = 20;
const ID = /^(run-[1-9]\d{0,3}|gap-\d|peak-(power|agility|control)-([1-9]|10)|lead:.{1,60}|wins-[1-9]\d{0,3}:.{1,60}|skill-(clean|long)|pair-[1-9]\d{0,3}:[a-z_]{1,40})$/;
type Kept = Pick<WorldBlock, 'moments' | 'streak'>;
/** Peak tiers already told, by attribute. The first reading of an older career only sets this mark: its past has no known date. */
export type Peaks = Readonly<Record<PrimaryAxisId, number>>;

/** The biggest gap in games the player's pair closed on the way to a won set. */
export function closedGap(path: string): number {
  let diff = 0, gap = 0;
  for (const game of path.split('/').filter(Boolean)) { diff += game.at(-1) === 'a' ? 1 : -1; gap = Math.max(gap, -diff); }
  return gap;
}
/** A run is told when it ends or keeps growing past its record, so only its longest number stays. */
export function rememberMoments(old: Kept, fact: SetFact, d: DeltaState, path: string | undefined, form?: SetForm): Kept {
  const [now, best] = old.streak ?? [0, 0], run = fact.won ? now + 1 : 0, rows: MomentRow[] = [...(old.moments ?? [])];
  if (run > best && run >= RUN_FROM) {
    const last = rows.findIndex(r => r[0] === `run-${run - 1}` && r[1] === fact.seq - 1);
    if (last >= 0) rows.splice(last, 1); // The same run, one set longer.
    rows.push([`run-${run}`, fact.seq]);
  }
  const sets = d.world?.rivals && Object.hasOwn(d.world.rivals, fact.rival) ? d.world.rivals[fact.rival] : undefined, lead = `lead:${fact.rival}`;
  if (fact.won && sets && sets.played - sets.won >= LEAD_LOSSES && sets.won * 2 === sets.played + 1 && !rows.some(r => r[0] === lead)) rows.push([lead, fact.seq]);
  // Round numbers of a real rivalry and a real pair. They are written in the set that reaches them, never afterwards.
  const beaten = fact.won && sets ? sets.won : 0, beat = `wins-${beaten}:${fact.rival}`;
  if ((beaten === 5 || beaten > 0 && beaten % 10 === 0) && !rows.some(r => r[0] === beat)) rows.push([beat, fact.seq]);
  const together = fact.partner ? d.athlete.story.pairHistory?.[fact.partner]?.played ?? 0 : 0, pair = `pair-${together}:${fact.partner}`;
  if ((together === 10 || together > 0 && together % 25 === 0) && !rows.some(r => r[0] === pair)) rows.push([pair, fact.seq]);
  const gap = fact.won && path ? closedGap(path) : 0;
  if (gap >= GAP_FROM && !rows.some(r => r[0].startsWith('gap-') && Number(r[0].slice(4)) >= gap)) rows.push([`gap-${gap}`, fact.seq]);
  // What the player's own hands did in a won Live set. Each is written once, the first time.
  if (fact.won && fact.live && form) for (const [id, hit] of [['skill-clean', form.errors === 0 && form.strokes >= CLEAN_FROM], ['skill-long', form.strokes >= LONG_SET]] as const)
    if (hit && !rows.some(r => r[0] === id)) rows.push([id, fact.seq]);
  return { streak: [run, Math.max(best, run)], ...(rows.length ? { moments: rows } : {}) };
}
/** Peak Mastery tiers reached since the last set, dated by the set they were first seen after. */
export function rememberPeaks(world: WorldBlock, tiers: Peaks | undefined): WorldBlock {
  if (!tiers) return world;
  const known = world.peaks, fresh = known ? AXES.filter(a => tiers[a] > known[a]) : [];
  if (known && !fresh.length) return world;
  const top = Object.fromEntries(AXES.map(a => [a, Math.max(tiers[a], known?.[a] ?? 0)])) as Peaks;
  return { ...world, peaks: top, ...(fresh.length ? { moments: [...(world.moments ?? []), ...fresh.map((a): MomentRow => [`peak-${a}-${tiers[a]}`, world.seq])] } : {}) };
}
export function validMoments({ moments, streak, peaks, seq }: Pick<WorldBlock, 'moments' | 'streak' | 'peaks' | 'seq'>): boolean {
  const int = (n: unknown, lo: number, hi: number) => Number.isSafeInteger(n) && Number(n) >= lo && Number(n) <= hi;
  if (streak !== undefined && !(Array.isArray(streak) && streak.length === 2 && int(streak[1], 0, seq) && int(streak[0], 0, streak[1]))) return false;
  if (peaks !== undefined && !(typeof peaks === 'object' && peaks !== null && Object.keys(peaks).length === 3 && AXES.every(a => int(peaks[a], 0, 10)))) return false;
  return moments === undefined || Array.isArray(moments) && moments.every((r, i) => Array.isArray(r) && r.length === 2 && typeof r[0] === 'string' && ID.test(r[0]) && int(r[1], i ? moments[i - 1]![1] : 1, seq)) &&
    new Set(moments.map(r => r[0])).size === moments.length;
}
export type Moment = Readonly<{ id: string; seq: number; kind: 'run' | 'lead' | 'gap' | 'peak' | 'century' | 'wins' | 'pair' | 'skill'; count: number; rival?: string; partner?: string; axis?: PrimaryAxisId; title: Pair }>;
export function momentOf([id, seq]: MomentRow): Moment {
  if (id.startsWith('lead:')) { const rival = rivalShown(id.slice(5)); return { id, seq, kind: 'lead', count: 0, rival, title: [`Ahead of ${rival} on sets`, `Впереди по сетам: ${rival}`] }; }
  if (id.startsWith('wins-') || id.startsWith('pair-')) {
    const at = id.indexOf(':'), count = Number(id.slice(5, at)), who = id.slice(at + 1);
    if (id[0] === 'w') { const rival = rivalShown(who); return { id, seq, kind: 'wins', count, rival, title: [`${count} wins over ${rival}`, `Побед над парой ${rival}: ${count}`] }; }
    const name = PARTNERS_CATALOG[who]?.name ?? '';
    return { id, seq, kind: 'pair', count, partner: who, title: [`${count} sets with ${name}`, `${name}: сетов вместе ${count}`] };
  }
  if (id.startsWith('peak-')) { const [, axis, tier] = id.split('-') as [string, PrimaryAxisId, string], n = Number(tier), name = AXIS_NAME[axis]; return { id, seq, kind: 'peak', count: n, axis, title: [`${name[0]}: Peak ${PEAK_ROMAN[n - 1]}`, `${name[1]}: пик ${PEAK_ROMAN[n - 1]}`] }; }
  if (id.startsWith('skill-')) return { id, seq, kind: 'skill', count: id === 'skill-long' ? LONG_SET : 0, title: id === 'skill-long' ? [`A set of ${LONG_SET} shots`, `Сет на ${LONG_SET} ударов`] : ['A set without an error', 'Сет без своих ошибок'] };
  const kind = id.startsWith('run') ? 'run' as const : 'gap' as const, count = Number(id.slice(4));
  return { id, seq, kind, count, title: kind === 'run' ? [`Record run: ${count} wins`, `Рекорд: побед подряд ${count}`] : [`Won from ${count} games down`, `Победа: отыграно геймов ${count}`] };
}
/** Everything worth a place in the story. Every hundredth set needs no record: its number is its date. */
export const momentsOf = (world: Pick<WorldBlock, 'moments' | 'seq'>): readonly Moment[] => [...(world.moments ?? []).map(momentOf),
  ...Array.from({ length: Math.floor(world.seq / CENTURY) }, (_, i): Moment => { const n = (i + 1) * CENTURY; return { id: `century-${n}`, seq: n, kind: 'century', count: n, title: [`Set number ${n}`, `Сет номер ${n}`] }; })];
