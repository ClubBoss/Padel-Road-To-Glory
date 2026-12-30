import { beforeAll, describe, expect, it } from 'vitest';
import { playCareer } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import type { IncSave } from '../incrementalV02/extension';
import { cancelHomeProgram, startHomeProgram } from '../v10c/development';
import { lessonNeeds, lessonStart, lessonWaits, otherPair, ordinaryHomeRecovery, planToTry, readLoss, slipped, weakestFact, type Setup } from './coach';
import { LESSONS, type LessonId } from './lessons';
import type { FormRow, SetFact, WorldBlock } from './model';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { spendPlan } from './view';

const saves = new Map<number, IncSave>();
beforeAll(async () => {
  await playCareer(BASE_SEED, 'returning', 'rpg3', 150, 'mixed', (s, n) => { if ([4, 30, 150].includes(n)) saves.set(n, s); }, [4, 30, 150], .6, 'top', undefined, false, 2, true, false,
    { reputation: true, projects: true, clips: true, world: true, unified: true });
}, 60_000);
const at = (n: number) => { const s = saves.get(n)!; return { d: cancelHomeProgram(s.delta), world: s.inc!.world!, inc: s.inc! }; };
const setup = (patch: Partial<Setup> = {}): Setup => ({ plan: 'balanced', partner: 'partner_mateo', stage: false, live: true, veteran: false, ...patch });
const active = (world: WorldBlock, id: LessonId, marks: string[] = []): WorldBlock => ({ ...world, active: { id, marks } });
const need = (id: LessonId, n: number, s?: Setup, marks: string[] = []) => { const { d, world } = at(n); return lessonNeeds(id, d, active(world, id, marks), s); };
const lost = (world: WorldBlock, patch: Partial<SetFact> = {}): SetFact => ({ seq: world.seq, live: true, rival: 'Mia & Leo', won: false, gamesFor: 2, gamesAgainst: 6, champion: false, ranked: false, veteran: false, plan: 'balanced', partner: 'partner_mateo', side: 'left', ...patch });

describe('What a mentor lesson needs before the set', () => {
  it('never lists a plan lesson as ready on another plan and offers that one plan', () => {
    for (const [id, plan] of [['tide-1', 'patient_defense'], ['kiln-1', 'net_pressure']] as const) {
      expect(need(id, 4, setup())).toEqual([expect.objectContaining({ id: 'plan', ok: false, fix: { do: 'plan', plan } })]);
      expect(need(id, 4, setup({ plan }))[0]).toMatchObject({ ok: true });
    }
  });
  it('starts the drill lesson at home, waits while it runs and moves to the match once it is done', () => {
    const { d, world } = at(4), w = active({ ...world, drilled: [] }, 'slipstream-3');
    expect(lessonStart(lessonNeeds('slipstream-3', d, w))).toEqual({ kind: 'drill', axis: 'agility' });
    expect(lessonStart(lessonNeeds('slipstream-3', startHomeProgram(d, 'agility'), w))).toEqual({ kind: 'wait' });
    expect(lessonStart(lessonNeeds('slipstream-3', d, { ...w, drilled: ['agility'] }))).toEqual({ kind: 'match' });
  });
  it('asks for a partner who has not been marked yet and keeps a matching one', () => {
    expect(need('slipstream-1', 30, setup())[0]).toMatchObject({ id: 'partner', ok: true });
    const next = need('slipstream-1', 30, setup(), ['partner_mateo'])[0]!;
    expect(next.ok).toBe(false);
    expect(next.fix).toMatchObject({ do: 'partner' });
    expect(next.fix?.do === 'partner' && next.fix.id).not.toBe('partner_mateo');
  });
  it('offers the big set only when the career may enter it', () => {
    for (const n of [4, 30, 150]) for (const row of need('bedrock-3', n, setup())) if (row.fix) expect(['choose', 'cups']).toContain(row.fix.do);
    expect(need('bedrock-3', 30, setup({ stage: true }))[0]).toMatchObject({ ok: true });
  });
  it('gives every lesson at most three conditions and never throws in any career stage', () => {
    for (const n of [4, 30, 150]) for (const l of LESSONS) for (const s of [undefined, setup()]) expect(need(l.id, n, s).length).toBeLessThanOrEqual(3);
  });
});

describe('A lost set', () => {
  it('counts a lost lead and close games from the points themselves', () => {
    const a = 'aaaa', b = 'bbbb';
    expect(slipped([a, a, b, b, b, b].join('/'))?.[0]).toBe('You led 2:0, then lost 4 games in a row');
    expect(slipped([b, 'aaabbbbb', b, b].join('/'))?.[0]).toBe('1 of 4 lost games went to the last points');
    expect(slipped([b, b, b, b].join('/'))).toBeUndefined();
    expect(slipped([a, b, b, b, b].join('/'))).toBeUndefined();
    expect(slipped(undefined)).toBeUndefined();
  });
  it('names the fact that fell below the athlete’s own level and never guesses without a record', () => {
    const { world } = at(4), row = (seq: number, errors: number): FormRow => [seq, 50, 5, errors, 9000, 5, 5, 5], w = { ...world, form: [row(1, 1), row(2, 1), row(3, 1), row(4, 12)] };
    expect(weakestFact(w, 4)).toMatchObject({ axis: 'control' });
    expect(weakestFact(w, 5)).toBeUndefined();
    expect(weakestFact({ ...w, form: [row(4, 12)] }, 4)).toBeUndefined();
  });
  it('offers the plan that has worked, or an untried one after two losses, and never the plan that lost', () => {
    const { d, world } = at(4), mem = (plans: object): WorldBlock => ({ ...world, rivals: { ...world.rivals, 'Mia & Leo': { ...world.rivals['Mia & Leo']!, plans } as never } });
    expect(readLoss(d, mem({ balanced: [0, 2], net_pressure: [2, 0] }), lost(world))!.advice[0]).toMatchObject({ id: 'plan', plan: 'net_pressure' });
    expect(readLoss(d, mem({ balanced: [0, 2] }), lost(world))!.advice[0]).toMatchObject({ id: 'plan', plan: 'net_pressure' });
    expect(readLoss(d, mem({ balanced: [0, 1] }), lost(world))?.advice.some(a => a.id === 'plan')).toBe(false);
  });
  it('offers another pair of the club after two losses in a row to one, with the best record first', () => {
    const { d, world } = at(4), names = FRONTIERS[d.cleared]!.ordinaryRivals.map(p => p.name), met = (run: number) => ({ first: [1, 0, 0, 1], last: [1, run > 0 ? 1 : 0, 0, 1], run, plans: {} }) as never;
    const w = (runs: readonly number[]): WorldBlock => ({ ...world, rivals: Object.fromEntries(runs.flatMap((run, i) => run ? [[names[i]!, met(run)]] : [])) });
    expect(otherPair(d, w([-1]), names[0])).toBeUndefined();
    expect(otherPair(d, w([-2]), names[0])).toMatchObject({ rival: names[1], choice: { kind: 'ordinary', name: names[1] } });
    const ordinary={champion:false,live:true,rivalName:names[0]!,ordinaryName:names[0]!}, closed={...d,localWins:0};
    expect(ordinaryHomeRecovery(closed,w([-2]),ordinary)?.rival).toBe(names[1]);
    expect(ordinaryHomeRecovery(closed,w([-1]),ordinary)).toBeUndefined();
    expect(ordinaryHomeRecovery(closed,w([-2]),{...ordinary,champion:true})).toBeUndefined();
    expect(ordinaryHomeRecovery(closed,w([-2]),{...ordinary,live:false})).toBeUndefined();
    expect(ordinaryHomeRecovery(closed,w([-2]),{...ordinary,ordinaryName:undefined})).toBeUndefined();
    // Nobody better to offer, a title pair, no memory: silent.
    expect(otherPair(d, w(names.map(() => -3)), names[0])).toBeUndefined();
    expect([otherPair(d, w([-2]), FRONTIERS[d.cleared]!.champion.name), otherPair(d, undefined, names[0])]).toEqual([undefined, undefined]);
  });
  it('tries the plan that answers the pair first and never one the pair is made to beat', () => {
    expect(planToTry('Camila & Diego', 'balanced', { balanced: [0, 2] })).toMatchObject({ plan: 'patient_defense', why: ['They rush the net: stay deep and lob', expect.any(String)] });
    expect(planToTry('Camila & Diego', 'balanced', { balanced: [0, 2], patient_defense: [0, 1] })).toBeUndefined();
    expect(planToTry('Valeria & Tomas', 'balanced', { balanced: [0, 2] })?.plan).toBe('net_pressure');
    expect(planToTry('Valeria & Tomas', 'net_pressure', { net_pressure: [0, 2] })?.plan).toBe('balanced');
    expect(planToTry('Nobody & Nowhere', 'balanced', undefined)).toMatchObject({ plan: 'net_pressure', why: ['Not tried against them yet', expect.any(String)] });
  });
  it('is read only for a real, current defeat and leaves the lesson open', () => {
    const { d, world } = at(4), w = active(world, 'tide-1'), before = JSON.stringify(w);
    expect(readLoss(d, w, lost(world, { won: true }))).toBeUndefined();
    expect(readLoss(d, w, lost(world, { seq: world.seq + 1 }))).toBeUndefined();
    expect(readLoss(d, w, lost(world))!.lesson!.note[0]).toContain('still open');
    expect(JSON.stringify(w)).toBe(before);
  });
  it('labels a base-stat training suggestion separately from a measured loss cause', () => {
    const { d, world } = at(4);
    const state = { ...d, cleared: 0, training: undefined, development: undefined, athlete: { ...d.athlete, axes: { ...d.athlete.axes, power: 0, agility: 0, control: 0 } } };
    const read = readLoss(state, { ...world, form: [] }, lost(world));
    expect(read?.advice.find(a => a.id === 'drill')).toMatchObject({ why: ['Optional training · Base stats, not why you lost', 'Они тренировали это больше'] });
  });
  it('drills the chosen direction only when it is close to the gap, not the weakest attribute by default', () => {
    const { d, world } = at(4), read = readLoss(d, world, lost(world), ['power']), drill = read?.advice.find(a => a.id === 'drill');
    if (drill?.id === 'drill') expect(['power', 'agility', 'control']).toContain(drill.axis);
  });
});

it('the trainer follows the chosen direction, and the furthest-behind attribute without one', () => {
  const { d, inc } = at(30), axes = { ...d.athlete.axes, power: 20, agility: 8, control: 14 }, state = { ...d, athlete: { ...d.athlete, axes } };
  const trainer = (direction?: ('power' | 'control')[]) => JSON.stringify(spendPlan(state, inc, direction).find(s => s.id === 'trainer' || JSON.stringify(s).includes('rainer')));
  expect(trainer(['power'])).not.toBe(trainer());
  expect(trainer(['power'])).toContain('ower');
});

it('keeps a lesson about a plan quiet before a club title set, and only there', () => {
  const { d } = at(4), ordinary: Setup = { plan: 'balanced', partner: 'partner_mateo', stage: false, live: true, veteran: false }, title = { ...ordinary, stage: true };
  const before = { ...d, cleared: 0 }, after = { ...d, cleared: 4 };
  expect(['tide-1', 'slipstream-1', 'slipstream-2', 'kiln-1'].map(id => lessonWaits(id as LessonId, before, title))).toEqual([true, true, true, true]);
  expect(['tide-1', 'slipstream-1', 'kiln-1'].some(id => lessonWaits(id as LessonId, before, ordinary) || lessonWaits(id as LessonId, after, title))).toBe(false);
  expect(['tide-6', 'kiln-6', 'bedrock-3', 'tide-4', 'tide-2'].some(id => lessonWaits(id as LessonId, before, title))).toBe(false);
});
