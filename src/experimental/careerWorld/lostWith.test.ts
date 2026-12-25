import { expect, it } from 'vitest';
import type { LiveMatchRecord } from '../liveSettlement/record';
import type { DeltaState } from '../w19/deltaEngine';
import { lostWith } from './lostWith';

const state = { athlete: { createdAtMs: 7 }, matchSeq: 3, draft: null } as unknown as DeltaState;
const record = (over: object = {}) => ({ setup: { seed: '7:delta:3', styles: { near: 'attacking', far: 'balanced' }, courtSideV1: 'left' }, outcome: { winner: 'far' }, ...over }) as unknown as LiveMatchRecord;

it('gives a rematch the plan the player last chose in the set just lost', () => {
  expect(lostWith(state, record())).toEqual({ plan: 'net_pressure', side: 'left' });
  expect(lostWith(state, record({ changeover: { plan: 'patient_defense' } }))).toEqual({ plan: 'patient_defense', side: 'left' });
});
it('carries nothing after a win, from an older set or over a prepared one', () => {
  expect(lostWith(state, record({ outcome: { winner: 'near' } }))).toBeUndefined();
  expect(lostWith({ ...state, matchSeq: 4 } as DeltaState, record())).toBeUndefined();
  expect(lostWith({ ...state, draft: {} } as DeltaState, record())).toBeUndefined();
  expect(lostWith(state, undefined)).toBeUndefined();
});
