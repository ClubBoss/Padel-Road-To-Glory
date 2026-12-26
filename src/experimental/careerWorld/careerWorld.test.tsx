import { homeSpot, HomeRoom, onLedge } from './HomeRoom';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, describe, expect, it } from 'vitest';
import { newGame, playCareer } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import { localCareerUrl } from '../../../scripts/local-career-profile.mjs';
import { incExtension, isIncOp, type IncSave } from '../incrementalV02/extension';
import { validInc } from '../incrementalV02/state';
import type { LivePoint } from '../livePractice/liveObjectives';
import { MemoryAuthority } from '../liveSettlement/authority';
import { advanceCandidate } from '../liveSettlement/candidateCareer';
import { createDelta, type DeltaState } from '../w19/deltaEngine';
import { CANDIDATE_SLOT, encodeCandidate } from '../liveSettlement/candidateSave';
import { cancelHomeProgram, startHomeProgram, toggleHomeProgram } from '../v10c/development';
import { awayLines, returnSnapshot, settleAway } from '../waveX2/returnSummary';
import { Chronicle, DrillQueueCard, MentorBoard, ResultWorld, SpendCard, TitleLog } from './CareerWorld';
import { careerWorldFlag } from './flag';
import { LESSONS, lessonById, lessonLock, nextLessons, type LessonInput } from './lessons';
import { bestPlan, cashPerSet, chooseLesson, freshWorldBlock, pathGames, readSetForm, rememberRival, setDay, settleWorld, trainingTransfer, validWorld, type FormRow, type RivalMemory, type SetFact, type WorldBlock } from './model';
import { queueSlots } from './queue';
import { chronicle, rivalStory, ruCount, spendPlan, tourPlan, withLesson } from './view';

const ext = incExtension('phase2-200', 2, 'rpg3', true, true), reputationOnly = incExtension('phase2-200', 2, 'rpg3', true);
const HOUR = 3_600_000, MIN = 60_000, t = (en: string) => en, tr = (_: string, ru: string) => ru;
const saves = new Map<string, IncSave>();
beforeAll(async () => {
  for (const world of [true, false]) await playCareer(BASE_SEED, 'returning', 'rpg3', 200, 'mixed', (s, n) => { if ([1, 60, 200].includes(n)) saves.set(`${world}-${n}`, s); },
    [1, 60, 200], .6, 'top', undefined, false, 2, true, false, { reputation: true, projects: true, clips: true, world });
}, 60_000);
const at = (n: number, world = true) => saves.get(`${world}-${n}`)!;
const withWorld = (s: IncSave, patch: Partial<WorldBlock>): IncSave => ({ ...s, inc: { ...s.inc!, world: { ...s.inc!.world!, ...patch } } });
const wait = (s: IncSave, ms: number) => { const next = advanceCandidate(s, s.delta.clockMs + ms, ext.progression!(s)); return ext.reconcile(ext.advanced(s, next)) as IncSave; };
const fact = (patch: Partial<SetFact> = {}): SetFact => ({ seq: 9, live: true, rival: 'Mia & Leo', won: true, gamesFor: 6, gamesAgainst: 3, champion: false, ranked: false, veteran: false, plan: 'balanced', partner: 'partner_mateo', side: 'left', ...patch });
const input = (patch: Partial<LessonInput> = {}): LessonInput => ({ fact: fact(), before: undefined, drilled: [], form: { strokes: 50, stretched: 1, errors: 1, winners: 5, speedSum: 9000 }, marks: [], ...patch });

describe('Career World isolation', () => {
  it('opens only on the exact isolated Unified Career World TEST; the queue-capable donor cannot start here', () => {
    const base = 'manualServiceCareer1=4&collectionMastery1=2&visualPilot1=1';
    expect(careerWorldFlag(base)).toBe('off');
    expect(careerWorldFlag(`${base}&careerReputation1=1&careerWorld1=1`)).toBe('invalid');
    const combined = new URLSearchParams('manualServiceCareer1=6&collectionMastery1=2&visualPilot1=1&unifiedPremiumTestV1=1&careerReputation1=1&authoredKitMotion1=1&racketRolesV1=1&rarityOverlapV1=1&regionalRotation1=1&worldDraw1=1&careerWorld1=1&unifiedCareerWorldV1=1&club4ChangeoverV1=1');
    expect(careerWorldFlag(combined)).toBe('on');
    for(const key of ['unifiedCareerWorldV1','careerWorld1','unifiedPremiumTestV1','club4ChangeoverV1','manualServiceCareer1','racketRolesV1','careerReputation1']) {
      const missing=new URLSearchParams(combined); missing.delete(key); expect(careerWorldFlag(missing)).toBe('invalid');
      const dup=new URLSearchParams(combined); dup.append(key,dup.get(key)!); expect(careerWorldFlag(dup)).toBe('invalid');
    }
    for (const q of [`${base}&careerWorld1=1`, `${base}&careerReputation1=1&careerWorld1=2`, `${base}&careerReputation1=1&careerWorld1=1&careerWorld1=1`]) expect(careerWorldFlag(q)).toBe('invalid');
    expect(() => localCareerUrl({ careerWorld: true })).toThrow();
  });
  it('never opens a save of the neighbouring profile and never changes one', () => {
    expect(ext.incompatible!(at(60, false))).toBe(true);
    expect(reputationOnly.incompatible!(at(60))).toBe(true);
    expect(ext.incompatible!(at(60))).toBe(false);
    expect(at(60, false).inc!.world).toBeUndefined();
  });
  it('changes nothing in the career it remembers', () => {
    for (const n of [60, 200]) {
      const { world: _w, ...inc } = at(n).inc!, plain = at(n, false);
      expect(inc).toEqual(plain.inc);
      expect(at(n).delta).toEqual(plain.delta);
      expect(at(n).rpg).toEqual(plain.rpg);
    }
  });
  it('survives a save and reload, and settles each set once', async () => {
    const s = at(200), authority = new MemoryAuthority(), raw = encodeCandidate(s);
    await authority.adopt(CANDIDATE_SLOT, raw);
    const restored = await newGame(authority, 'rpg3', false, false, 2, true, true, true).open(BASE_SEED);
    expect(restored.row.payload).toBe(raw);
    expect(ext.reconcile(s)).toEqual(s);
    expect(JSON.stringify(s.inc!.world).length).toBeLessThan(9_000);
  });
  it('keeps old trophies undated after recovery, a real Quick settlement and reload', async () => {
    const s = at(200), authority = new MemoryAuthority();
    expect(s.delta.cleared).toBe(4);
    const repaired = ext.reconcile(withWorld(s, { seq: 999 })) as IncSave;
    await authority.adopt(CANDIDATE_SLOT, encodeCandidate(repaired));
    const game = newGame(authority, 'rpg3', false, false, 2, true, true, true);
    const start = await game.open(BASE_SEED);
    const prepare = await game.writeSnapshot(start, { type: 'prepare', args: [false, 'balanced'] });
    expect(prepare.status).toBe('applied'); if (prepare.status !== 'applied') throw Error(prepare.status);
    const result = await game.writeSnapshot(prepare.snapshot, { type: 'canonical' });
    expect(result.status).toBe('applied'); if (result.status !== 'applied') throw Error(result.status);
    const save = result.snapshot.save as IncSave;
    expect(save.delta.matchSeq).toBe(201);
    expect(save.delta.last?.match.winner).toBe('player_pair');
    expect(save.inc!.world!.rivals[save.delta.last!.match.opponentName]!.last[0]).toBe(201);
    expect(save.inc!.world!.titles).toEqual([]);
    expect(save.inc!.world!.form).toEqual([]);
    expect(save.delta.cleared).toBe(4);
    expect((await game.writeSnapshot(prepare.snapshot, { type: 'canonical' })).status).not.toBe('applied');
    expect((await game.open(BASE_SEED)).row.payload).toBe(result.snapshot.row.payload);
  });
  it('restarts a damaged memory without touching the rest', () => {
    const s = at(200), fixed = ext.reconcile(withWorld(s, { seq: 999 })) as IncSave;
    expect(fixed.inc!.world).toEqual(freshWorldBlock(s.delta));
    expect(fixed.inc!.career).toEqual(s.inc!.career);
    expect(fixed.inc!.tier).toBe(s.inc!.tier);
    expect(fixed.delta.athlete.economy).toEqual(s.delta.athlete.economy);
  });
});

describe('Career memory', () => {
  it('matches the saved record of every pair and dates every title', () => {
    const { delta, inc } = at(200), world = inc!.world!;
    for (const [name, m] of Object.entries(world.rivals)) {
      const row = delta.world!.rivals[name]!, plans = Object.values(m.plans);
      expect(plans.reduce((n, [w]) => n + w, 0)).toBeLessThanOrEqual(row.won);
      expect(plans.reduce((n, [w, l]) => n + w + l, 0)).toBeLessThanOrEqual(row.played);
      expect(m.last[0]).toBeGreaterThanOrEqual(m.first[0]);
    }
    expect(world.titles.filter(x => x[0].startsWith('club-')).map(x => x[0])).toEqual(['club-0', 'club-1', 'club-2', 'club-3']);
    for (const [, seq, , a, b] of world.titles) { expect(a).toBeGreaterThan(b); expect(setDay(world, seq)).toBeInstanceOf(Date); }
    expect(cashPerSet(world)).toBeGreaterThan(0);
  });
  it('keeps streaks, extremes and the win that broke a run', () => {
    let m: RivalMemory | undefined;
    const play = (seq: number, won: boolean, a: number, b: number) => { m = rememberRival(m, fact({ seq, won, gamesFor: a, gamesAgainst: b })); };
    play(1, false, 1, 6); play(2, false, 4, 6); play(3, false, 5, 7); play(4, true, 7, 5); play(5, true, 6, 0);
    expect(m).toMatchObject({ run: 2, broke: [4, 3], best: [5, 1, 6, 0], worst: [1, 0, 1, 6], first: [1, 0, 1, 6], plans: { balanced: [2, 3] } });
    expect(rivalStory('Mia & Leo', m, 5)!.tone).toBe('broke');
    expect(rivalStory('Mia & Leo', m, 2)).toBeUndefined();
  });
  it('names a working plan only on real evidence', () => {
    const m = (plans: RivalMemory['plans']): RivalMemory => ({ first: [1, 1, 6, 1], last: [1, 1, 6, 1], run: 1, plans });
    expect(bestPlan(m({ balanced: [1, 3], net_pressure: [4, 1] }))).toEqual({ plan: 'net_pressure', won: 4, lost: 1 });
    expect(bestPlan(m({ net_pressure: [4, 0] }))).toBeUndefined();
    expect(bestPlan(m({ balanced: [1, 0], net_pressure: [1, 1] }))).toBeUndefined();
  });
  it('counts only the athlete’s own actions in a Live set', () => {
    const points = [{ events: [{ kind: 'stroke', actor: 'alex', speed: 20, stretch: .8 }, { kind: 'stroke', actor: 'mateo', speed: 90, stretch: .9 }, { kind: 'whiff', actor: 'alex', reason: 'illegal_contact' },
      { kind: 'point', terminal: { actor: 'alex', kind: 'unforced_error' } }, { kind: 'point', terminal: { actor: 'mateo', kind: 'winner' } }, { kind: 'point', terminal: { actor: 'alex', kind: 'service_fault' } }] }] as unknown as LivePoint[];
    expect(readSetForm(points)).toEqual({ strokes: 1, stretched: 1, errors: 1, winners: 0, speedSum: 200 });
  });
  it('shows training on court only with Live sets on both sides', () => {
    const row = (seq: number, power: number, speed: number): FormRow => [seq, 10, 0, 1, speed * 100, power, 5, 5], w = freshWorldBlock();
    const form = [row(1, 5, 18), row(2, 5, 18), row(3, 6, 20), row(4, 6, 20)];
    expect(trainingTransfer({ ...w, form })).toMatchObject({ axis: 'power', from: 5, to: 6, setsBefore: 2, setsAfter: 2 });
    expect(trainingTransfer({ ...w, form: form.slice(0, 3) })).toBeUndefined();
  });
  it('rejects malformed memories', () => {
    const good = at(200).inc!.world!, seq = at(200).delta.matchSeq;
    expect(validWorld(good, seq)).toBe(true);
    for (const bad of [{ ...good, v: 2 }, { ...good, queue: [['power', 2]] }, { ...good, lessons: [['tide-9', 1]] }, { ...good, titles: [...good.titles, good.titles[0]] }, { ...good, drills: {} }, { ...good, active: { id: 'tide-1', marks: ['1'] } }, null, []])
      expect(validWorld(bad, seq)).toBe(false);
  });
});

describe('Mentor lessons', () => {
  it('has six different lessons per mentor and full copy in both languages', () => {
    expect(new Set(LESSONS.map(l => l.id)).size).toBe(24);
    for (const m of [0, 1, 2, 3]) expect(LESSONS.filter(l => l.mentor === m).map(l => l.step)).toEqual([1, 2, 3, 4, 5, 6]);
    for (const l of LESSONS) for (const p of [l.title, l.task, l.done]) expect(p.every(x => x.length > 3)).toBe(true);
    expect(new Set(LESSONS.map(l => l.task[0])).size).toBe(24);
  });
  it('checks the way a set was played, not that it was played', () => {
    const mark = (id: string, x: LessonInput) => lessonById(id)!.mark(x).length;
    const lost = fact({ won: false, gamesFor: 3, gamesAgainst: 6 }), prior = (run: number): RivalMemory => ({ first: [1, 0, 2, 6], last: [2, run > 0 ? 1 : 0, run > 0 ? 6 : 2, run > 0 ? 2 : 6], run, plans: {} });
    expect(LESSONS.filter(l => l.mark(input({ fact: lost, before: prior(-3) })).length > 0)).toEqual([]);
    expect(mark('tide-1', input())).toBe(0); expect(mark('tide-1', input({ fact: fact({ plan: 'patient_defense' }) }))).toBe(1);
    expect(mark('tide-2', input({ before: prior(-1) }))).toBe(1); expect(mark('tide-2', input({ before: prior(1) }))).toBe(0);
    expect(mark('tide-4', input())).toBe(1); expect(mark('tide-4', input({ form: undefined }))).toBe(0);
    expect(mark('slipstream-4', input())).toBe(1); expect(mark('slipstream-4', input({ form: { ...input().form!, stretched: 40 } }))).toBe(0);
    expect(mark('kiln-3', input({ drilled: ['power'], fact: fact({ plan: 'net_pressure' }) }))).toBe(1);
    expect(mark('bedrock-1', input({ fact: fact({ gamesFor: 7, gamesAgainst: 6 }) }))).toBe(1);
    expect(mark('bedrock-3', input())).toBe(0); expect(mark('bedrock-3', input({ fact: fact({ ranked: true }) }))).toBe(1);
    expect(mark('bedrock-4', input({ before: prior(-2) }))).toBe(1); expect(mark('bedrock-4', input({ before: prior(-1) }))).toBe(0);
  });
  it('counts different partners once and lets only the lesson’s own sets break a run', () => {
    const partners = lessonById('slipstream-1')!, run = lessonById('tide-5')!;
    const one = partners.mark(input());
    expect(partners.mark(input({ marks: one }))).toBe(one);
    expect(partners.mark(input({ marks: one, fact: fact({ partner: 'partner_sofia' }) }))).toHaveLength(2);
    const lost = { won: false, gamesFor: 2, gamesAgainst: 6 };
    expect(run.mark(input({ marks: ['1', '2'], fact: fact(lost) }))).toEqual(['1', '2']);
    expect(run.mark(input({ marks: ['1', '2'], fact: fact({ ...lost, plan: 'patient_defense' }) }))).toEqual([]);
  });
  it('opens step by step: club, Crown, reputation', () => {
    const d = at(60).delta, w = freshWorldBlock(d), all = { ...w, lessons: (['tide-1', 'tide-2', 'tide-3', 'tide-4'] as const).map((id, i) => [id, i + 1] as const) };
    expect(lessonLock(lessonById('tide-2')!, d, w, 9)).toBe('previous');
    expect(lessonLock(lessonById('bedrock-1')!, { ...d, cleared: 1 }, w, 9)).toBe('club');
    expect(lessonLock(lessonById('tide-3')!, { ...d, cleared: 2 }, { lessons: all.lessons.slice(0, 2) }, 9)).toBe('crown');
    expect(lessonLock(lessonById('tide-5')!, { ...d, cleared: 4 }, all, 2)).toBe('renown');
    expect(lessonLock(lessonById('tide-5')!, { ...d, cleared: 4 }, all, 3)).toBeUndefined();
  });
  it('takes, switches and leaves a lesson through the saved command, and pays nothing', () => {
    const s = at(60), took = ext.act(s, { op: 'world-lesson', id: 'tide-1' }) as IncSave;
    expect(took.inc!.world!.active).toEqual({ id: 'tide-1', marks: [] });
    expect(took.delta).toBe(s.delta);
    expect(ext.act(took, { op: 'world-lesson', id: 'tide-1' })).toBeNull();
    expect(ext.act(s, { op: 'world-lesson', id: 'tide-6' })).toBeNull();
    expect(ext.act(s, { op: 'world-lesson', id: null })).toBeNull();
    expect((ext.act(took, { op: 'world-lesson', id: null }) as IncSave).inc!.world!.active).toBeUndefined();
    expect(isIncOp({ op: 'world-lesson' })).toBe(false);
  });
  it('finishes a lesson on the settled set and only once', () => {
    const s = at(60), d = s.delta, last = d.last!, won = last.match.winner === 'player_pair';
    const before: WorldBlock = { ...s.inc!.world!, seq: d.matchSeq - 1, active: { id: 'bedrock-1', marks: [] }, lessons: [], days: [], titles: [], rivals: {}, form: [] };
    const close = { ...last, match: { ...last.match, winner: 'player_pair' as const, finalScore: { ...last.match.finalScore, gamesPlayer: 7, gamesOpponent: 6 } } };
    const after = settleWorld({ delta: { ...d, cleared: 4, last: close } }, before, 0);
    expect(after.lessons).toEqual([['bedrock-1', d.matchSeq]]);
    expect(after.active).toBeUndefined();
    expect(settleWorld({ delta: { ...d, cleared: 4, last: close } }, after, 0)).toBe(after);
    expect(won).toBeTypeOf('boolean');
    expect(chooseLesson({ ...d, cleared: 4 }, after, 'bedrock-1', 9)).toBeNull();
  });
});

describe('Drill queue', () => {
  const idle = (n: number, tier: number) => { const s = at(n), d = { ...s.delta, development: { ...s.delta.development!, home: null, coach: null } }; return { ...s, earth: undefined, delta: d, inc: { ...s.inc!, tier, world: { ...s.inc!.world!, queue: [] } } } as IncSave; };
  const real = () => idle(200, at(200).inc!.tier);
  it('earns places with the home', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7].map(queueSlots)).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
    const s = real(), slots = queueSlots(s.inc!.tier);
    expect(slots).toBeGreaterThan(0);
    const long = Array.from({ length: slots + 2 }, () => ['power', 0] as const);
    expect(ext.act(s, { op: 'world-queue', queue: long })).toBeNull();
    const ok = ext.act(s, { op: 'world-queue', queue: long.slice(1) }) as IncSave;
    expect(ok.delta.development!.home!.axis).toBe('power');
    expect(ok.inc!.world!.queue).toHaveLength(slots);
    expect(validInc(ok.inc, ok.delta, 2)).toBe(true);
  });
  it('credits exactly what the same drills credit one by one', () => {
    const s = real(), queued = wait(ext.act(s, { op: 'world-queue', queue: [['power', 1], ['agility', 0]] }) as IncSave, 6 * MIN + 30_000);
    let single = { ...s, delta: startHomeProgram(s.delta, 'power', true) }; single = wait(single, 5 * MIN);
    single = { ...single, delta: startHomeProgram(single.delta, 'agility') }; single = wait(single, MIN); single = wait(single, 30_000);
    expect(queued.delta.athlete.axes).toEqual(single.delta.athlete.axes);
    expect(queued.delta.development!.effort).toEqual(single.delta.development!.effort);
    expect(queued.delta.development!.appointments).toBe(single.delta.development!.appointments);
    expect(queued.delta.development!.rechargeMs).toBe(single.delta.development!.rechargeMs);
    expect(queued.inc!.bonusEffort).toEqual(single.inc!.bonusEffort);
    expect(queued.inc!.world!.drills).toEqual(single.inc!.world!.drills);
    expect(queued.inc!.world!.lastDrill).toEqual(['agility', 0]);
    expect(queued.inc!.world!.drilled).toEqual(expect.arrayContaining(['power', 'agility']));
  });
  it('stops half way when the time runs out and goes on later', () => {
    const s = wait(ext.act(real(), { op: 'world-queue', queue: [['power', 0], ['control', 1]] }) as IncSave, 3 * MIN);
    expect(s.delta.development!.home).toMatchObject({ axis: 'control', remainingMs: 3 * MIN });
    expect(wait(s, HOUR).delta.development!.home).toBeNull();
  });
  it('waits while paused and ends when the player stops the drill', () => {
    const s = ext.act(real(), { op: 'world-queue', queue: [['power', 0], ['control', 0]] }) as IncSave;
    const paused = wait({ ...s, delta: toggleHomeProgram(s.delta) }, HOUR);
    expect(paused.delta.development!.home!.remainingMs).toBe(MIN);
    expect(paused.inc!.world!.queue).toHaveLength(1);
    const halted = ext.act(s, { op: 'world-stop' }) as IncSave;
    expect(halted.delta.development!.home).toBeNull(); expect(halted.inc!.world!.queue).toEqual([]);
    expect(ext.act(halted, { op: 'world-stop' })).toBeNull();
    const stopped = ext.reconcile({ ...s, delta: cancelHomeProgram(s.delta) }) as IncSave;
    expect(stopped.inc!.world!.queue).toEqual([]);
  });
  it('refuses unknown drills', () => {
    expect(isIncOp({ op: 'world-queue', queue: [['endurance', 0]] })).toBe(false);
    expect(isIncOp({ op: 'world-queue', queue: 'power' })).toBe(false);
    expect(ext.act(real(), { op: 'world-queue', queue: [] })).toBeNull();
  });
});

describe('Career World views', () => {
  it('tells one chronicle, newest first, without telling a club title twice', () => {
    const { inc } = at(200), rows = chronicle(inc!.world!, [[['Title', 'Титул'], inc!.world!.titles[0]![1], true], [['Deed', 'Дело'], 5, false]]);
    expect(rows.every((r, i) => i === 0 || r.seq <= rows[i - 1]!.seq)).toBe(true);
    expect(rows.filter(r => r.kind === 'deed')).toHaveLength(1);
    expect(new Set(rows.map(r => r.id)).size).toBe(rows.length);
  });
  it('prices spending as the home does and says what it delays', () => {
    const { delta, inc } = at(60), rows = spendPlan(delta, inc!);
    expect(rows.map(r => r.id)).toEqual(expect.arrayContaining(['home']));
    expect(rows.filter(r => r.best).length).toBeLessThanOrEqual(1);
    for (const r of rows) if (r.best) expect(r.cents).toBeLessThanOrEqual(delta.athlete.economy.cashCents);
  });
  it('puts the chosen lesson beside the road and leads with it after the Crown', () => {
    const s = withWorld(at(60), { active: { id: 'tide-1', marks: [] } }), g = { id: 'x', term: 'season', route: 'match', have: 0, need: 1, title: ['a', 'b'] } as const;
    expect(withLesson([g], { ...s.delta, cleared: 2 }, s.inc)[1]!.id).toBe('lesson-tide-1');
    expect(withLesson([g], { ...s.delta, cleared: 4 }, s.inc)[0]!.id).toBe('lesson-tide-1');
    expect(withLesson([g], s.delta, at(60, false).inc)).toEqual([g]);
  });
  it('plans the tour from the ranking', () => {
    const row = (id: string, points: number) => ({ id, name: id, points, npcSimulated: id !== 'you' });
    const plan = tourPlan({ rank: 2, points: 30, bestRank: 2, cyclesAtOne: 0, cycles: 18, ranking: [row('a', 44), row('you', 30), row('b', 30)], seasonRank: 1, seasonStandings: [], season: 1, seasonCycle: 18, test: true });
    expect(plan.above).toEqual({ name: 'a', gap: 14 }); expect(plan.below).toEqual({ name: 'b', gap: 0 });
    expect(plan.major).toEqual({ name: 'Finals Major', events: 2 }); expect(plan.seasonLeft).toBe(2);
    expect(tourPlan(undefined)).toMatchObject({ major: { name: 'Indoor Major', events: 5 }, seasonLeft: 20 });
  });
  it('reports income and drills of the absence only', () => {
    const s = at(60), a = returnSnapshot('x', 0, s.delta, s.rpg, s.inc), later = withWorld({ ...s, inc: { ...s.inc!, bankCents: s.inc!.bankCents + 5_000 } }, { drills: { power: 99, agility: 0, control: 0 } });
    expect(awayLines(a, returnSnapshot('x', 1, later.delta, later.rpg, later.inc)).map(l => l.id)).toEqual(['income', 'drills']);
    expect(awayLines(a, a)).toEqual([]);
    const open = { awayMs: HOUR, lines: [], seen: a, at: HOUR }, now = returnSnapshot('x', 1, later.delta, later.rpg, later.inc);
    expect(settleAway(open, 0, now)).toBe(open); // The saved career has not caught up yet.
    expect(settleAway(open, HOUR, now)).toEqual({ awayMs: HOUR, earned: 5000, lines: awayLines(a, now) });
    expect(returnSnapshot('x', 0, s.delta, s.rpg, at(60, false).inc).bank).toBeUndefined();
  });
  it('renders in both languages and stays silent without the block', () => {
    const { delta: state, inc } = at(200), off = at(200, false).inc;
    for (const [tt, ru] of [[t, false], [tr, true]] as const) {
      const html = renderToStaticMarkup(<><MentorBoard state={state} inc={inc} act={() => {}} disabled={false} t={tt} ru={ru} /><Chronicle inc={inc} t={tt} ru={ru} /><DrillQueueCard state={state} inc={inc} act={() => {}} disabled={false} t={tt} ru={ru} /><SpendCard state={state} inc={inc} t={tt} ru={ru} routes={{}} /><TitleLog inc={inc} t={tt} ru={ru} /></>);
      for (const id of ['cw-mentors', 'cw-chronicle', 'cw-drills', 'cw-spend', 'cw-titles', 'cw-lesson']) expect(html).toContain(`data-testid="${id}"`);
      expect(html).not.toMatch(/undefined|NaN/);
      expect(/[А-Яа-я]/.test(html)).toBe(ru);
    }
    expect(renderToStaticMarkup(<><MentorBoard state={state} inc={off} disabled={false} t={t} ru={false} /><Chronicle inc={off} t={t} ru={false} /><DrillQueueCard state={state} inc={off} disabled={false} t={t} ru={false} /><ResultWorld state={state} inc={off} ru={false} /></>)).toBe('');
    expect(nextLessons(state, inc!.world!, 0).length).toBe(4);
    expect([1, 2, 5, 11, 21].map(n => ruCount(n, 'сет', 'сета', 'сетов'))).toEqual(['1 сет', '2 сета', '5 сетов', '11 сетов', '21 сет']);
  });

  it('draws a set only from points that add up to its score', () => {
    const bad = (path: unknown) => validWorld({ ...freshWorldBlock(), seq: 3, path });
    expect(bad([3, 'aabaa/bbbb/'])).toBe(true);
    for (const path of [[4, 'a/'], [3, 'a'], [3, 'x/'], [3, ''], [3, 'a/', 1], 'a/']) expect(bad(path)).toBe(false);
    expect(pathGames('aabaa/bbbb/')).toEqual(['aabaa', 'bbbb']);
    const e = (winningPair: string, gamesPlayer: number, gamesOpponent: number) => ({ winningPair, scoreAfter: { gamesPlayer, gamesOpponent } });
    const host = (events: unknown[]) => { const d = createDelta(5); const seed = `${d.athlete.createdAtMs}:delta:1`;
      return { delta: { ...d, matchSeq: 1, last: { champion: false, match: { seed, events, opponentName: 'A & B', partnerName: 'Mateo', winner: 'player_pair', finalScore: { gamesPlayer: 2, gamesOpponent: 1 } } } } as unknown as DeltaState }; };
    const events = [e('player_pair', 0, 0), e('player_pair', 1, 0), e('opponent_pair', 1, 1), e('player_pair', 2, 1)];
    expect(settleWorld(host(events), freshWorldBlock(), 1).path).toEqual([1, 'aa/b/a/']);
    expect(settleWorld(host(events.slice(0, 3)), freshWorldBlock(), 1).path).toBeUndefined();
  });
});

describe('the home room', () => {
  it('stands the proudest trophies on the ledge, in the order they were won', () => {
    const titles = ['club-0', 'club-1', 'club-2', 'club-3', 'medal-glass', 'cup-open', 'cup-regional'];
    expect(onLedge(titles, 3)).toEqual(['club-2', 'club-3', 'cup-regional']);
    expect(onLedge(['club-0'], 5)).toEqual(['club-0']);
  });
  it('gives every home one object for gear, training and clips, and a person no taller than a door', () => {
    for (let tier = 0; tier < 8; tier++) {
      const html = renderToStaticMarkup(<HomeRoom tier={tier} plate={<img alt="" />} hero={<i />} disabled={false} onGear={() => {}} onTrain={() => {}} t={(en: string) => en}
        life={{ titles: ['club-0', 'cup-open'], bankCents: 500, onCollect: () => {}, drill: { axis: 'power', part: .5, leftMs: 30_000 } }} />);
      for (const id of ['cw-room-gear', 'cw-room-train', 'cw-room-clips', 'cw-room-trophies', 'cw-room-drill', 'cw-room-bank']) expect(html.split(`data-testid="${id}"`)).toHaveLength(2);
      expect(homeSpot(tier).tall).toBeLessThanOrEqual(27);
    }
  });
  it('shows no trophy, drill or money that the career does not have', () => {
    const html = renderToStaticMarkup(<HomeRoom tier={0} plate={null} hero={null} disabled={false} onGear={() => {}} onTrain={() => {}} t={(en: string) => en} life={{ titles: [], bankCents: 0 }} />);
    expect(html).not.toMatch(/cw-room-trophies|cw-room-drill|cw-room-bank|cw-on-ledge/);
  });
});
