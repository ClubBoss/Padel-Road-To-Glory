import { renderToStaticMarkup as markup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { playCareer } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import type { IncSave } from '../incrementalV02/extension';
import { validInc } from '../incrementalV02/state';
import type { LivePoint } from '../livePractice/liveObjectives';
import { createDelta, type DeltaState } from '../w19/deltaEngine';
import type { LiveMatchRecord } from '../liveSettlement/record';
import { DAILY, DAILY_KINDS, DAILY_MAX, dailyOpen, dailyStage, drillDaily, readCourtFacts, rollDaily, settleDaily, swapDaily, tomorrowPreview, validDaily, weekOf, type DailyBlock, type DailyContext, type DailyRow, type DailySet } from './daily';
import { DailyList, ResultTasks, TaskChip } from './TaskViews';
import { freshWorldBlock, rememberSetForm, settleWorld, validWorld, type SetFact, type WorldBlock } from './model';
import { opening } from './opening';

const DAY = 20_000, at = (seq: number, cleared = 0, rivals: DailyContext['rivals'] = {}, identity = 'me'): DailyContext => ({ identity, seq, cleared, rivals });
const groups = (rows: readonly DailyRow[]) => rows.map(r => DAILY[r.k].group);
const fact = (patch: Partial<SetFact> = {}): SetFact => ({ seq: 40, live: true, rival: 'Mia & Leo', won: false, gamesFor: 2, gamesAgainst: 4, champion: false, ranked: false, veteran: false, plan: 'balanced', partner: 'mateo', ...patch });
const busy: DailySet = { fact: fact(), court: { points: 60, streak: 9, rally: 80, smash: 30, glass: 30, lob: 30 }, form: { strokes: 400, stretched: 3, errors: 0, winners: 5 } as DailySet['form'], path: 'ab/bb/aaa/' };
const row = (k: DailyRow['k'], n: number, patch: Partial<DailyRow> = {}): DailyRow => ({ k, n, have: 0, day: DAY, ...patch });
const board = (open: DailyRow[], patch: Partial<DailyBlock> = {}): DailyBlock => ({ v: 1, day: DAY, open, done: {}, bigs: 0, week: { no: weekOf(DAY), done: 0, k: 'games', n: 40, have: 0 }, ...patch });

describe('the calendar deals the tasks', () => {
  it('opens after seven sets or with the first title, and asks more of a longer career', () => {
    expect([dailyOpen(at(6)), dailyOpen(at(7)), dailyOpen(at(3, 1))]).toEqual([false, true, true]);
    expect([dailyStage(at(10)), dailyStage(at(10, 2)), dailyStage(at(30)), dailyStage(at(400, 4))]).toEqual([0, 1, 2, 2]);
  });
  it('gives one of each kind a day, keeps the unfinished, never more than six and never the same task twice', () => {
    const first = rollDaily(undefined, at(8), DAY);
    expect(groups(first.open)).toEqual(['build', 'feat', 'choice']);
    expect(rollDaily(first, at(8), DAY)).toEqual(first);
    expect(rollDaily(undefined, at(8), DAY)).toEqual(first);
    const second = rollDaily(first, at(9), DAY + 1);
    expect(second.open).toHaveLength(DAILY_MAX);
    expect(second.open.slice(0, 3)).toEqual(first.open);
    expect(new Set(second.open.map(r => r.k)).size).toBe(DAILY_MAX);
    expect(rollDaily(second, at(9), DAY + 9).open).toEqual(second.open);
    // A clock moved back changes nothing.
    expect(rollDaily(second, at(9), DAY - 5)).toEqual(second);
  });
  it('after an absence yesterday waits as well, and nothing older', () => {
    const cleared = { ...rollDaily(undefined, at(8), DAY), open: [] };
    const back = rollDaily(cleared, at(8), DAY + 30);
    expect(back.open.map(r => r.day)).toEqual([DAY + 29, DAY + 29, DAY + 29, DAY + 30, DAY + 30, DAY + 30]);
  });
  it('asks only for what the career has', () => {
    for (let day = DAY; day < DAY + 80; day++) {
      const young = rollDaily(undefined, at(8), day).open.map(r => r.k);
      expect(young).not.toEqual(expect.arrayContaining(['comeback']));
      for (const k of ['comeback', 'partners', 'courts', 'revenge', 'newpair'] as const) expect(young).not.toContain(k);
    }
    const seen = new Set(Array.from({ length: 300 }, (_, i) => rollDaily(undefined, at(200, 4, { x: { run: -2 } as never }, `career-${i}`), DAY).open.map(r => r.k)).flat());
    expect([...seen].sort()).toEqual(DAILY_KINDS.filter(k => k !== 'comeback').sort());
  });
  it('never deals or swaps in a new comeback, with all three groups and truthful tomorrow preview', () => {
    for (const [seq, cleared] of [[8, 0], [10, 2], [40, 2], [200, 4]] as const) {
      for (let i = 0; i < 80; i++) {
        const ctx = at(seq, cleared, { x: { run: -2 } as never }, `career-${i}`), day = DAY + i;
        const dealt = rollDaily(undefined, ctx, day);
        expect(groups(dealt.open)).toEqual(['build', 'feat', 'choice']);
        expect(dealt.open.some(r => r.k === 'comeback')).toBe(false);
        expect(rollDaily(undefined, ctx, day)).toEqual(dealt);
        const next = rollDaily(dealt, ctx, day + 1);
        expect(next.open).toHaveLength(DAILY_MAX);
        expect(next.open.some(r => r.k === 'comeback')).toBe(false);
        expect(tomorrowPreview(dealt, ctx, day)).toEqual({ newTasks: 3, waiting: 6, newWeek: weekOf(day + 1) > weekOf(day) });
        for (const r of dealt.open) {
          const swapped = swapDaily(dealt, ctx, day, r.k)!;
          expect(swapped.open).toHaveLength(3);
          expect(swapped.open.some(x => x.k === 'comeback')).toBe(false);
          expect(DAILY[swapped.open.find(x => !dealt.open.some(y => y.k === x.k))!.k].group).toBe(DAILY[r.k].group);
        }
      }
    }
  });
  it('preserves historical comeback rows, receipts and count, settles an issued one and permits voluntary swap', () => {
    const issued = row('comeback', 1), historical = { ...issued, have: 1 };
    const saved = board([issued], { done: { comeback: 3 }, week: { no: weekOf(DAY), done: 3, k: 'games', n: 40, have: 5 },
      last: { seq: 38, done: [historical], moved: [] } });
    const ctx = at(39, 4);
    expect(validDaily(saved, 39)).toBe(true);
    expect(rollDaily(saved, ctx, DAY)).toEqual(saved);
    const tomorrow = rollDaily(saved, ctx, DAY + 1);
    expect(tomorrow.open.find(r => r.k === 'comeback')).toEqual(issued);
    expect(tomorrow.done).toEqual(saved.done);
    expect(tomorrow.last).toEqual(saved.last);
    expect(tomorrow.open.filter(r => r.k === 'comeback')).toHaveLength(1);
    const noComeback = settleDaily(saved, ctx, DAY, { ...busy, path: 'aa/bb/bb/' });
    expect(noComeback.open).toContainEqual(issued);
    const done = settleDaily(saved, ctx, DAY, busy);
    expect(done.open).toEqual([]);
    expect(done.done.comeback).toBe(4);
    expect(done.week.done).toBe(4);
    expect(done.last?.done).toEqual([historical]);
    expect(validDaily(done, 40)).toBe(true);
    const swapped = swapDaily(saved, ctx, DAY, 'comeback')!;
    expect(swapped.open[0]!.k).not.toBe('comeback');
    expect(DAILY[swapped.open[0]!.k].group).toBe('feat');
    expect(swapped.done).toEqual(saved.done);
    expect(swapped.last).toEqual(saved.last);
  });
  it('a new week starts on Monday and forgets the old count', () => {
    const monday = 20_003; expect(new Date(monday * 86_400_000).getUTCDay()).toBe(1);
    expect(weekOf(monday)).toBe(weekOf(monday - 1) + 1);
    expect(weekOf(monday + 6)).toBe(weekOf(monday));
    const sunday = board([], { day: monday - 1, week: { no: weekOf(monday - 1), done: 11, k: 'games', n: 40, have: 30 } });
    expect(rollDaily(sunday, at(40), monday).week).toMatchObject({ done: 0, have: 0, no: weekOf(monday) });
  });
});

describe('a set counts for the tasks', () => {
  it('moves them on a lost set, counts the finished ones and remembers what happened', () => {
    const saved = board([row('sets', 3), row('points', 40), row('streak', 5), row('plan', 2, { p: 'balanced' }), row('comeback', 1), row('clean', 1, { p: '2' })]);
    const next = settleDaily(saved, at(39, 4), DAY, busy);
    expect(next.open.map(r => [r.k, r.have])).toEqual([['sets', 1]]);
    expect(next.done).toEqual({ points: 1, streak: 1, plan: 1, comeback: 1, clean: 1 });
    expect(next.week).toMatchObject({ done: 5, have: 2 });
    expect(next.last).toEqual({ seq: 40, moved: ['sets'], mark: 4, done: expect.arrayContaining([expect.objectContaining({ k: 'points', have: 40 })]) });
    expect(validDaily(next, 40)).toBe(true);
  });
  it('a feat keeps the best set, and a set without a court still counts the score', () => {
    const saved = board([row('rally', 50), row('games', 8), row('smash', 20), row('winners', 3)]);
    const one = settleDaily(saved, at(39, 4), DAY, { fact: fact(), court: { ...busy.court!, rally: 31, smash: 4 }, form: { ...busy.form!, winners: 2 } });
    expect(one.open.map(r => r.have)).toEqual([31, 2, 4, 2]);
    const two = settleDaily(one, at(40, 4), DAY, { fact: fact({ seq: 41, live: false, gamesFor: 3 }) });
    expect(two.open.map(r => r.have)).toEqual([31, 5, 4, 2]);
  });
  it('counts different partners and courts once each, a better result against a pair and a first win', () => {
    const before = { 'Mia & Leo': { run: -2, near: [1, 0, 2, 4], best: undefined } } as never;
    const saved = board([row('partners', 2), row('courts', 2), row('revenge', 1), row('newpair', 1)]);
    const one = settleDaily(saved, at(39, 4, before), DAY, { fact: fact({ ground: 1, gamesFor: 2 }) });
    expect(one.open.map(r => r.have)).toEqual([1, 1, 0, 0]);
    const same = settleDaily(one, at(40, 4, before), DAY, { fact: fact({ seq: 41, ground: 1, gamesFor: 2 }) });
    expect(same.open.map(r => r.have)).toEqual([1, 1, 0, 0]);
    const better = settleDaily(same, at(41, 4, before), DAY, { fact: fact({ seq: 42, ground: 2, partner: 'sofia', gamesFor: 4, gamesAgainst: 2, won: true }) });
    expect(better.open).toEqual([]);
  });
  it('the week has a task of its own, finished once', () => {
    const saved = board([], { week: { no: weekOf(DAY), done: 0, k: 'games', n: 15, have: 14 } });
    const next = settleDaily(saved, at(39, 4), DAY, busy);
    expect([next.week.have, next.bigs, next.last?.big]).toEqual([15, 1, true]);
    expect(settleDaily(next, at(40, 4), DAY, { ...busy, fact: fact({ seq: 41 }) })).toMatchObject({ bigs: 1, week: { have: 15 } });
  });
  it('a drill at home counts, and only for the drills task', () => {
    const saved = board([row('drills', 2), row('sets', 3)]);
    const one = drillDaily(saved, at(40, 4), DAY)!;
    expect(one.open.map(r => r.have)).toEqual([1, 0]);
    const two = drillDaily(one, at(40, 4), DAY)!;
    expect([two.open.map(r => r.k), two.done.drills, two.week.done]).toEqual([['sets'], 1, 1]);
    expect(drillDaily(undefined, at(2), DAY)).toBeUndefined();
  });
  it('a task can be changed once a day for another of its kind', () => {
    const saved = rollDaily(undefined, at(200, 4), DAY), kind = saved.open[0]!.k;
    const next = swapDaily(saved, at(200, 4), DAY, kind)!;
    expect(next.open[0]!.k).not.toBe(kind);
    expect(DAILY[next.open[0]!.k].group).toBe(DAILY[kind].group);
    expect(next.open.slice(1)).toEqual(saved.open.slice(1));
    expect(swapDaily(next, at(200, 4), DAY, next.open[1]!.k)).toBeNull();
    expect(swapDaily(next, at(200, 4), DAY + 1, next.open[1]!.k)).not.toBeNull();
    expect(validDaily(next, 200)).toBe(true);
  });
  it('reads the court: own glass and lob points, smash winners, the longest rally won and the run of points', () => {
    const stroke = (actor: string, action = 'drive', offGlass = false) => ({ kind: 'stroke', actor, action, offGlass });
    const point = (winner: string, events: object[], terminal?: object) => ({ result: { winner }, events: [...events, ...(terminal ? [{ kind: 'point', terminal }] : [])] }) as unknown as LivePoint;
    expect(readCourtFacts([
      point('near', [stroke('alex', 'lob', true), stroke('mia'), stroke('mateo', 'smash')], { kind: 'winner', actor: 'mateo', action: 'smash' }),
      point('near', [stroke('mia', 'lob', true), stroke('alex')], { kind: 'unforced_error', actor: 'mia', action: 'smash' }),
      point('far', [stroke('alex', 'lob', true)]),
      point('near', [stroke('alex')]),
    ])).toEqual({ points: 3, streak: 2, rally: 3, smash: 1, glass: 1, lob: 1 });
  });
});

describe('the career keeps them', () => {
  const settle = (world: WorldBlock, d: DeltaState, seq: number, cleared: number) => {
    const seed = `${d.athlete.createdAtMs}:delta:${seq}`, won = seq % 3 === 0;
    const record = { matchId: `m${seq}`, setupDigest: 'x', setup: { seq, seed, rivalName: `Pair ${seq % 7}`, styles: { near: 'balanced' }, champion: false, partnerId: seq % 2 ? 'partner_mateo' : 'partner_sofia' }, outcome: { winner: won ? 'near' : 'far', finalScore: won ? { gamesPlayer: 3, gamesOpponent: 1 } : { gamesPlayer: 1, gamesOpponent: 3 } } } as unknown as LiveMatchRecord;
    const stroke = (actor: string, action: string) => ({ kind: 'stroke', actor, action, offGlass: seq % 2 === 0, speed: 20, stretch: 0 });
    rememberSetForm(record, Array.from({ length: 12 }, (_, i) => ({ result: { winner: i % 4 ? 'near' : 'far' },
      events: [...Array.from({ length: 6 * (i + 1) }, (_, n) => stroke(n % 2 ? 'mia' : 'alex', n % 6 ? 'drive' : 'lob')), { kind: 'point', terminal: { kind: 'winner', actor: 'alex', team: 'near', action: i % 3 ? 'drive' : 'smash' } }] })) as unknown as LivePoint[]);
    return settleWorld({ delta: { ...d, matchSeq: seq, cleared }, result: { source: 'live', record } }, world, 0, { matchSeq: seq - 1, cleared, medals: 0 });
  };
  it('from the seventh set on, over many days, and the block stays valid', () => {
    let world = freshWorldBlock(); const base = createDelta(1950);
    for (let seq = 1; seq <= 140; seq++) {
      world = settle(world, { ...base, clockMs: (DAY + Math.floor(seq / 3)) * 86_400_000 + 43_200_000 }, seq, seq > 90 ? 4 : seq > 40 ? 2 : 0);
      expect(validWorld(JSON.parse(JSON.stringify(world)), seq), `set ${seq}`).toBe(true);
      expect(Boolean(world.daily), `set ${seq}`).toBe(seq >= 7);
    }
    expect(Object.values(world.daily!.done).reduce((a, b) => a + b, 0)).toBeGreaterThan(10);
  });
  it('a damaged block of tasks is refused', () => {
    const good = board([row('sets', 3)]);
    expect(validDaily(good, 9)).toBe(true);
    for (const bad of [{ ...good, v: 2 }, { ...good, open: [row('sets', 3), row('sets', 3)] }, { ...good, open: [{ ...row('sets', 3), have: 4 }] }, { ...good, open: [{ ...row('sets', 3), k: 'nothing' }] }, { ...good, week: undefined }, { ...good, last: { seq: 10, done: [], moved: [] } }])
      expect(validDaily(bad, 9)).toBe(false);
  });
  it('a real career stays readable after every set, with tasks from the seventh', async () => {
    const saves: IncSave[] = [];
    await playCareer(BASE_SEED, 'returning', 'rpg3', 40, 'mixed', s => { saves.push(s); }, Array.from({ length: 40 }, (_, i) => i + 1), .6, 'top', undefined, false, 2, true, false,
      { reputation: true, projects: true, world: true, unified: true, season: 4, court: true });
    expect(saves).toHaveLength(40);
    for (const save of saves) expect(validInc(save.inc, save.delta), `set ${save.delta.matchSeq}`).toBe(true);
    for (const { delta, inc } of saves) expect(Boolean(inc!.world!.daily), `set ${delta.matchSeq}`).toBe(dailyOpen({ seq: delta.matchSeq, cleared: delta.cleared }));
    const last = saves.at(-1)!.inc!.world!.daily!;
    expect(Object.values(last.done).reduce((a, b) => a + b, 0)).toBeGreaterThan(3);
  }, 90_000);
  it('the section is announced with the others', () => {
    const d = createDelta(1950), inc = { world: freshWorldBlock(), tier: 0, spentCents: 0, contentDone: 0 } as never;
    expect(opening({ ...d, matchSeq: 6 }, inc).has('tasks')).toBe(false);
    expect(opening({ ...d, matchSeq: 7 }, inc).has('tasks')).toBe(true);
  });
});

describe('what the player sees', () => {
  const text = (html: string) => html.replace(/<[^>]+>/g, '');
  it('lists the tasks with their progress, the week, and offers a change only where it is allowed', () => {
    const html = markup(<DailyList board={board([row('points', 40, { have: 12 }), row('comeback', 1)], { done: { points: 6 }, week: { no: weekOf(DAY), done: 5, k: 'strokes', n: 400, have: 120 } })} canSwap={k => k === 'points'} onSwap={() => {}} />);
    for (const words of ['Win 40 pointsRank II12/40', 'Take a game from 0:2 downNot yet', 'Hit 400 shotsWeek task120/400']) expect(text(html)).toContain(words);
    expect(html).toContain('5 tasks done this week');
    expect(html.match(/data-testid="cw-task-swap"/g)).toHaveLength(1);
  });
  it('says under a result what the set finished, or else what it moved', () => {
    const world = (last: DailyBlock['last']) => ({ ...freshWorldBlock(), daily: board([row('points', 40, { have: 12 })], { last }) });
    const said = (last: DailyBlock['last'], seq = 9) => text(markup(<ResultTasks world={world(last)} seq={seq} />));
    expect(said({ seq: 9, done: [row('sets', 3, { have: 3 })], moved: ['points'], mark: 4 })).toBe('Play 3 setsTask done4 tasks this week');
    expect(said({ seq: 9, done: [], moved: ['points'] })).toBe('Win 40 points12/40');
    expect(said({ seq: 8, done: [], moved: ['points'] })).toBe('');
    const chip = (last: DailyBlock['last']) => text(markup(<TaskChip world={world(last)} seq={9} />));
    expect(chip({ seq: 9, done: [row('sets', 3, { have: 3 })], moved: [] })).toBe('Task done: Play 3 sets');
    expect(chip({ seq: 9, done: [row('sets', 3, { have: 3 }), row('rally', 20, { have: 20 })], moved: [], mark: 4 })).toBe('2 tasks done');
    expect(chip({ seq: 9, done: [], moved: ['points'] })).toBe('Win 40 points · 12/40');
    expect(chip({ seq: 9, done: [], moved: [] })).toBe('');
  });
});
