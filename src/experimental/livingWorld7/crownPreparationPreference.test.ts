import { expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { advanceDevelopment, FOCUSED_HOME_MS, startHomeProgram } from '../v10c/development';
import { cancelCrownSeries, CROWN_SERIES_RIVALS, playCrownSeriesRound, startCrownSeries } from './postCrownSeries';
import * as plan from './postCrownSeries';

function secondRound() {
  const crown = { ...createArchiveCareer(1000, 'sport-stable'), cleared:4, titles:4, wins:4, matchSeq:10 };
  const initial = startCrownSeries(crown, undefined, CROWN_SERIES_RIVALS[1]!, 3)!;
  return { crown, initial, ...playCrownSeriesRound(crown, initial, 3, CROWN_SERIES_RIVALS[1]!, 'balanced')! };
}

it('restores only the explicit plan for a genuine unplayed second round while development is retained', () => {
  const { delta, book } = secondRound();
  expect(plan).toHaveProperty('durableCrownPreparation');
  const saved = plan.durableCrownPreparation(delta, book, 'patient_defense')!;
  expect(saved).toMatchObject({ version:1, career:1000, frontier:4, seq:11, id:3, rival:CROWN_SERIES_RIVALS[0], plan:'patient_defense' });
  const map = new Map<string,string>();
  const storage = { getItem: (k:string) => map.get(k) ?? null, setItem: (k:string,v:string) => { map.set(k,v); }, removeItem: (k:string) => { map.delete(k); } };
  expect(plan.crownPreparationPreference.read('test', storage)).toBeUndefined();
  expect(plan.rememberCrownPreparation('test',saved,storage)).toBe(true);
  expect(plan.crownPreparationPreference.read('different', storage)).toBeUndefined();
  const trained = advanceDevelopment(startHomeProgram(delta,'power',true), FOCUSED_HOME_MS, false);
  expect(trained.athlete.axes.power).toBeGreaterThan(delta.athlete.axes.power);
  const reread = plan.crownPreparationPreference.read('test', storage);
  expect(plan.restoreCrownPreparation(trained,book,reread)).toEqual(saved);
});

it('rejects future versions, foreign identities, wrong exact round, and fabricated provenance', () => {
  const { delta, book } = secondRound();
  expect(plan).toHaveProperty('durableCrownPreparation');
  const saved = plan.durableCrownPreparation(delta,book,'net_pressure')!;
  for (const changed of [{ version:2 }, { career:99 }, { frontier:3 }, { id:999 }, { seq:10 }, { rival:'invented rival' }, { plan:'magic' }]) {
    const storage = {getItem: () => JSON.stringify({ ...saved, ...changed })};
    const read = plan.crownPreparationPreference.read('test', storage);
    expect(plan.restoreCrownPreparation(delta,book,read)).toBeUndefined();
  }
  const forged = { ...book, active:{ ...book.active!, rounds:[{ ...book.active!.rounds[0]!, seq:99 }] } };
  expect(plan.restoreCrownPreparation(delta,forged,saved)).toBeUndefined();
  expect(plan.restoreCrownPreparation({...delta,trialPartner:'partner_sofia'},book,saved)).toBeUndefined();
  expect(plan.restoreCrownPreparation({...delta,sportResearch:'durable-arena'},book,saved)).toBeUndefined();
});

it('expires cancellation, a different series or a consumed round, but not a transient draft or an older or foreign view', () => {
  const { delta, book } = secondRound();
  expect(plan).toHaveProperty('durableCrownPreparation');
  const saved=plan.durableCrownPreparation(delta,book,'patient_defense')!;
  const finished=playCrownSeriesRound(delta,book,3,saved.rival,'balanced')!;
  expect(plan.shouldDiscardCrownPreparation(finished.delta,finished.book,saved)).toBe(true);
  expect(plan.shouldDiscardCrownPreparation(delta,cancelCrownSeries(delta,book,3),saved,saved)).toBe(true);
  expect(plan.shouldDiscardCrownPreparation(delta,cancelCrownSeries(delta,book,3),saved)).toBe(false);
  expect(plan.shouldDiscardCrownPreparation(delta,{ ...book, active:{ ...book.active!, id:4 } },saved)).toBe(true);
  expect(plan.shouldDiscardCrownPreparation({...delta,matchSeq:delta.matchSeq-1},undefined,saved)).toBe(false);
  expect(plan.shouldDiscardCrownPreparation({...delta,athlete:{...delta.athlete,createdAtMs:1}},undefined,saved)).toBe(false);
  expect(plan.shouldDiscardCrownPreparation({...delta,draft:{} as NonNullable<typeof delta.draft>},book,saved)).toBe(false);
});


it('lets players reopen an explicitly remembered, still untouched first round without creating a match', () => {
  // An isolated engine contract fixture, not a played or restored player's save.
  const crown = {...createArchiveCareer(2000,'sport-stable'), cleared:4,titles:4,wins:4,matchSeq:9};
  const first = CROWN_SERIES_RIVALS[0]!;
  const book = startCrownSeries(crown,undefined,first,21)!;
  expect(book.active?.rounds).toEqual([]);
  expect(plan.earnedCrownSeriesContinuation(crown,book)).toBeUndefined();
  expect(plan.canRememberCrownPreparation(crown,book)).toBe(true);
  expect(plan.canRememberCrownPreparation(crown,undefined)).toBe(false);
  expect(plan.durableCrownPreparation(crown,undefined,'net_pressure')).toBeUndefined();
  const stateBefore = JSON.stringify(crown);
  const saved = plan.durableCrownPreparation(crown,book,'net_pressure')!;
  expect(saved).toEqual({version:1,frontier:4,career:2000,id:21,seq:9,rival:first,plan:'net_pressure'});
  const key = new Map<string,string>();
  const storage = {getItem:(k:string) => key.get(k) ?? null, setItem:(k:string,v:string) => {key.set(k,v);}, removeItem:(k:string) => {key.delete(k);}};
  plan.crownPreparationPreference.write('first',saved,storage);
  const restored = plan.crownPreparationPreference.read('first',storage);
  expect(plan.restoreCrownPreparation(crown,book,restored)).toEqual(saved);
  expect(JSON.stringify(crown)).toBe(stateBefore);
  expect(crown.draft).toBeNull();
  expect(book.active?.rounds).toEqual([]);
});

it('requires an exact explicit first-round plan on Home, and keeps the existing earned Round 2 shortcut', () => {
  const { crown, initial, delta, book } = secondRound();
  const saved=plan.durableCrownPreparation(crown,initial,'patient_defense');
  expect(plan.crownSeriesHomeContinuation(crown,initial,undefined)).toBeUndefined();
  expect(plan.crownSeriesHomeContinuation(crown,initial,saved)).toEqual({round:1,rival:CROWN_SERIES_RIVALS[1]});
  expect(plan.crownSeriesHomeContinuation(delta,book,undefined)).toEqual({round:2,rival:CROWN_SERIES_RIVALS[0]});
  expect(plan.restoreCrownPreparation(delta,book,saved)).toBeUndefined();
  expect(plan.crownSeriesHomeContinuation(delta,book,saved)).toEqual({round:2,rival:CROWN_SERIES_RIVALS[0]});
  expect(plan.crownSeriesHomeContinuation(crown,cancelCrownSeries(crown,initial,3),saved)).toBeUndefined();
  expect(plan.crownSeriesHomeContinuation({ ...crown, matchSeq:crown.matchSeq+1 },initial,saved)).toBeUndefined();
  expect(plan.crownSeriesHomeContinuation({...crown,athlete:{...crown.athlete,createdAtMs:123}},initial,saved)).toBeUndefined();
  expect(plan.crownSeriesHomeContinuation({...crown,sportResearch:'durable-arena'},initial,saved)).toBeUndefined();
  expect(plan.crownSeriesHomeContinuation({...crown,draft:{} as NonNullable<typeof crown.draft>},initial,saved)).toBeUndefined();
  expect(plan.crownSeriesHomeContinuation(crown,{...initial,active:{...initial.active!,id:4}},saved)).toBeUndefined();
  expect(plan.crownSeriesHomeContinuation(crown,{...initial,active:{...initial.active!,first:CROWN_SERIES_RIVALS[0]!}},saved)).toBeUndefined();
});

function planStore() {
  const values = new Map<string,string>();
  return {
    getItem:(key:string) => values.get(key) ?? null,
    setItem:(key:string,value:string) => { values.set(key,value); },
    removeItem:(key:string) => { values.delete(key); },
  };
}

it('reads the latest preference before an old first-round tab can replace or clear a remembered second round', () => {
  const { crown,initial,delta,book } = secondRound();
  const stale = plan.durableCrownPreparation(crown,initial,'net_pressure')!;
  const latest = plan.durableCrownPreparation(delta,book,'patient_defense')!;
  const store = planStore();
  plan.crownPreparationPreference.write('career',latest,store);
  const accepted = plan.rememberCrownPreparation('career',stale,store);
  expect(plan.crownPreparationPreference.read('career',store)).toEqual(latest);
  expect(accepted).toBe(false);
  expect(plan.clearCrownPreparation('career',stale,store)).toBe(false);
  expect(plan.crownPreparationPreference.read('career',store)).toEqual(latest);
});

it('also preserves a same-sequence restarted series, while allowing an explicit same-exact-round update', () => {
  const { crown,initial } = secondRound();
  const restarted = startCrownSeries(crown,cancelCrownSeries(crown,initial,3),CROWN_SERIES_RIVALS[0]!,4)!;
  const stale = plan.durableCrownPreparation(crown,initial,'net_pressure')!;
  const latest = plan.durableCrownPreparation(crown,restarted,'patient_defense')!;
  const replacement = plan.durableCrownPreparation(crown,restarted,'balanced')!;
  const store = planStore();
  plan.crownPreparationPreference.write('career',stale,store);
  expect(plan.rememberCrownPreparation('career',latest,store)).toBe(true);
  expect(plan.shouldDiscardCrownPreparation(crown,initial,latest)).toBe(false);
  expect(plan.shouldDiscardCrownPreparation(crown,undefined,latest,stale)).toBe(false);
  expect(plan.shouldDiscardCrownPreparation(crown,undefined,latest)).toBe(false);
  expect(plan.shouldDiscardCrownPreparation(crown,undefined,stale,stale)).toBe(true);
  expect(plan.rememberCrownPreparation('career',stale,store)).toBe(false);
  expect(plan.clearCrownPreparation('career',stale,store)).toBe(false);
  expect(plan.rememberCrownPreparation('career',replacement,store)).toBe(true);
  expect(plan.clearCrownPreparation('career',latest,store)).toBe(false);
  expect(plan.crownPreparationPreference.read('career',store)).toEqual(replacement);
  expect(plan.clearCrownPreparation('career',replacement,store)).toBe(true);
  expect(plan.crownPreparationPreference.read('career',store)).toBeUndefined();
});

it('does not acknowledge memory when the optional browser store declined persistence', () => {
  const { crown,initial } = secondRound();
  const next = plan.durableCrownPreparation(crown,initial,'net_pressure')!;
  const store = { ...planStore(), setItem:() => { throw new Error('unavailable'); } };
  expect(plan.rememberCrownPreparation('career',next,store)).toBe(false);
});

it('protects a newer first round from the old second-round Remember gesture after a same-sequence restart', () => {
  const { delta,book } = secondRound();
  const replacement = startCrownSeries(delta,cancelCrownSeries(delta,book,3),CROWN_SERIES_RIVALS[1]!,4)!;
  const stale = plan.durableCrownPreparation(delta,book,'net_pressure')!;
  const latest = plan.durableCrownPreparation(delta,replacement,'patient_defense')!;
  const store = planStore();
  plan.crownPreparationPreference.write('career',latest,store);
  expect(plan.rememberCrownPreparation('career',stale,store)).toBe(false);
  expect(plan.crownPreparationPreference.read('career',store)).toEqual(latest);
});
