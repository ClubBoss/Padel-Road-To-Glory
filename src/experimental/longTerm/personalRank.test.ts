import { describe, expect, it } from 'vitest';
import type { ActualRankedCycle } from './actualWorldRanking';
import { around, duoAt, duoLog, DUO_ROWS, personalRanking, rememberDuo, type DuoLog } from './personalRank';

const event = (seq: number, points: number): ActualRankedCycle => ({ format: 'cup', ordinal: seq, seq, placement: 'champion', points });
const name = (id: string) => ({ mateo: 'Mateo', nora: 'Nora' })[id] ?? id;
/** Two simulated pairs around a player whose points are the sum of the events, as the verified list counts them. */
const view = (events: readonly ActualRankedCycle[], top = 90, low = 20) => {
  const you = { id: 'you', name: 'You', points: events.reduce((n, e) => n + e.points, 0) }, ranking = [{ id: 'a', name: 'Ahmed & Marta', points: top }, { id: 'b', name: 'Raul & Zoe', points: low }, you]
    .sort((x, y) => y.points - x.points || Number(x.id === 'you') - Number(y.id === 'you'));
  return { ranking, seasonStandings: ranking, seasonCycle: events.length, seasonRank: 1, bestRank: ranking.indexOf(you) + 1, events };
};
const rows = (events: readonly ActualRankedCycle[], log: DuoLog, mate: string) => personalRanking(view(events), log, 'Alex', mate, name)!.people.map(p => [p.place, p.name, p.points]);

describe('the personal world list', () => {
  it('credits both players of a pair with the full points, so partners share a place: 1, 1, 3, 3, 5, 5', () => {
    expect(rows([event(10, 40)], [[1, 'mateo']], 'mateo')).toEqual([[1, 'Ahmed', 90], [1, 'Marta', 90], [3, 'Alex', 40], [3, 'Mateo', 40], [5, 'Raul', 20], [5, 'Zoe', 20]]);
  });
  it('lets everyone keep their own points after a change of partner', () => {
    const list = rows([event(10, 40), event(20, 16)], [[1, 'mateo'], [15, 'nora']], 'nora');
    expect(list).toEqual([[1, 'Ahmed', 90], [1, 'Marta', 90], [3, 'Alex', 56], [4, 'Mateo', 40], [5, 'Raul', 20], [5, 'Zoe', 20], [7, 'Nora', 16]]);
    // Coming back adds to what was kept.
    expect(rows([event(10, 40), event(20, 16), event(30, 8)], [[1, 'mateo'], [15, 'nora'], [25, 'mateo']], 'mateo')).toContainEqual([4, 'Mateo', 48]);
  });
  it('shows a new partner with nothing earned yet and always keeps them in the neighbourhood', () => {
    const rank = personalRanking(view([event(10, 40)]), [[1, 'mateo']], 'Alex', 'nora', name)!;
    expect(rank.mate).toMatchObject({ name: 'Nora', points: 0, place: 7 }); expect(rank.mate!.gain).toBeUndefined();
    expect(around(rank)).toContain(rank.mate);
    expect(rank.people.filter(p => p.gain === 40).map(p => p.name)).toEqual(['Alex', 'Mateo']);
  });
  it('drops old events for both players at the same time and never credits an unknown partner', () => {
    const many = Array.from({ length: 25 }, (_, i) => event(i + 1, 1)), rank = personalRanking({ ...view(many.slice(-20)), events: many }, [[6, 'mateo']], 'Alex', 'mateo', name)!;
    expect([rank.you.points, rank.mate!.points]).toEqual([20, 20]);
    expect(personalRanking(view([event(10, 40)]), [], 'Alex', 'mateo', name)!.mate!.points).toBe(0);
  });
  it('logs only changes, and proves an older career only when it had one partner', () => {
    expect(duoLog(undefined, { mateo: { played: 9 }, nora: { played: 0 } })).toEqual([[1, 'mateo']]);
    expect(duoLog(undefined, { mateo: { played: 9 }, nora: { played: 2 } })).toEqual([]);
    const log = rememberDuo(rememberDuo(undefined, { mateo: { played: 9 } }, 12, 'mateo'), {}, 14, 'nora');
    expect(log).toEqual([[1, 'mateo'], [14, 'nora']]); expect(rememberDuo(log, {}, 15, 'nora')).toBe(log);
    expect([duoAt(log, 13), duoAt(log, 14), duoAt([], 3)]).toEqual(['mateo', 'nora', undefined]);
    let long: DuoLog = log; for (let i = 20; i < 200; i++) long = rememberDuo(long, {}, i, i % 2 ? 'nora' : 'mateo'); expect(long).toHaveLength(DUO_ROWS);
  });
});
