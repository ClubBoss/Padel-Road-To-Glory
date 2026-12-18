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
  const { crown, initial, delta, book } = secondRound();
  expect(plan).toHaveProperty('durableCrownPreparation');
  expect(plan.durableCrownPreparation(crown, initial, 'net_pressure')).toBeUndefined();
  const saved = plan.durableCrownPreparation(delta, book, 'patient_defense')!;
  expect(saved).toMatchObject({ version:1, career:1000, frontier:4, seq:11, id:3, rival:CROWN_SERIES_RIVALS[0], plan:'patient_defense' });
  const map = new Map<string,string>();
  const storage = { getItem: (k:string) => map.get(k) ?? null, setItem: (k:string,v:string) => { map.set(k,v); }, removeItem: (k:string) => { map.delete(k); } };
  expect(plan.crownPreparationPreference.read('test', storage)).toBeUndefined();
  plan.crownPreparationPreference.write('test', saved, storage);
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
  expect(plan.shouldDiscardCrownPreparation(delta,cancelCrownSeries(delta,book,3),saved)).toBe(true);
  expect(plan.shouldDiscardCrownPreparation(delta,{ ...book, active:{ ...book.active!, id:4 } },saved)).toBe(true);
  expect(plan.shouldDiscardCrownPreparation({...delta,matchSeq:delta.matchSeq-1},undefined,saved)).toBe(false);
  expect(plan.shouldDiscardCrownPreparation({...delta,athlete:{...delta.athlete,createdAtMs:1}},undefined,saved)).toBe(false);
  expect(plan.shouldDiscardCrownPreparation({...delta,draft:{} as NonNullable<typeof delta.draft>},book,saved)).toBe(false);
});
