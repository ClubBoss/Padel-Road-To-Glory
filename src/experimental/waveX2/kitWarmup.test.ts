import { expect, it } from 'vitest';
import { creditSet, freshRpg } from '../../lib/legacies/progression';
import { PracticePoint, RACKET_CONVERGENCE_V1 } from '../livePractice/simulation';
import { CandidateCareer } from '../liveSettlement/candidateCareer';
import { MemoryAuthority } from '../liveSettlement/authority';
import { incExtension } from '../incrementalV02/extension';
import { createKitFitting } from './kitFitting';
import { kitWarmup } from './kitWarmup';
import type { DeltaState } from '../w19/deltaEngine';

const current = '1:racket:common';
const replacement = '1:racket:rare';
const unowned = '1:racket:epic';
const shoes = '1:shoes:common';
const rpg = creditSet(freshRpg(), {id:'model-fixture', won:false});
const fixture = async () => {
  const career = new CandidateCareer(new MemoryAuthority(),true,true,incExtension('phase2-200',2));
  const {save:{delta:base}} = await career.open(1796800400000);
  // Model-only projection: no claim, ownership mint, or earned progress asserted.
  return {...base, cleared:1, matchSeq:1, archive:{...base.archive!,
    owned:[current,replacement,shoes],equipped:{racket:current,shoes}}} satisfies DeltaState;
};

it('projects both exact owned kits into the same real overhead feed without applying either', async () => {
  const state = await fixture();
  const before = structuredClone(state);
  const fitting = createKitFitting(state,{racket:replacement})!;
  const compared = kitWarmup(state,rpg,'Lina & Hugo',fitting)!;
  expect(compared).toBeDefined();
  expect(compared.worn.setup).toEqual(compared.proposed.setup);
  expect(compared.worn.equipment?.rawNative).toMatchObject({racket:current,shoes});
  expect(compared.proposed.equipment?.rawNative).toMatchObject({racket:replacement,shoes});
  expect(compared.worn.builds.mateo).toEqual(compared.proposed.builds.mateo);
  expect(compared.proposed.builds.alex!.power).toBeGreaterThan(compared.worn.builds.alex!.power);
  const touches = [compared.worn,compared.proposed].map(loaded => {
    const point = new PracticePoint('prep_attack', 16, loaded.setup.styles,loaded.builds,'near',undefined,RACKET_CONVERGENCE_V1);
    while (!point.result && point.tick < 900) point.step(null);
    const contact = point.events.find(event => event.kind === 'stroke' && event.actor === 'alex');
    expect(contact).toMatchObject({action:'smash'});
    return contact?.kind === 'stroke' ? contact.speed : 0;
  });
  expect(touches[1]).toBeGreaterThan(touches[0]!);
  expect(state).toEqual(before);
});

it('keeps unavailable equipment, stale preparation and unsupported tuning out of the drill', async () => {
  const state = await fixture();
  const fitting = createKitFitting(state,{racket:replacement})!;
  const tuned = {...state, archive:{...state.archive,racketChoiceV1:{
    version:1 as const, caseIndex:0, seq:1, matchId:'123456789abcde', selected:'1:racket:common:control-v1' as const,
  }}};
  expect(kitWarmup(tuned,rpg,'Lina & Hugo',fitting)).toBeUndefined();
  expect(kitWarmup(state,rpg,'Mia & Leo',fitting)).toBeUndefined();
  expect(kitWarmup({...state,matchSeq:2},rpg,'Lina & Hugo',fitting)).toBeUndefined();
  expect(kitWarmup(state,rpg,'Lina & Hugo',{...fitting,changes:{racket:unowned}})).toBeUndefined();
});
