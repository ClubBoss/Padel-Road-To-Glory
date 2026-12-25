import { expect, it } from 'vitest';
import type { LiveMatchRecord } from '../liveSettlement/record';
import type { DeltaState } from '../w19/deltaEngine';
import { lastSetup } from './lastSetup';

const state = { athlete: { createdAtMs: 7 }, matchSeq: 3, draft: null } as unknown as DeltaState;
const record = (over: object = {}) => ({ setup: { seed: '7:delta:3', styles: { near: 'attacking', far: 'balanced' }, courtSideV1: 'left' }, outcome: { winner: 'far' }, ...over }) as unknown as LiveMatchRecord;

it('gives the next set the plan the player last chose, won or lost', () => {
  expect(lastSetup(state, record())).toEqual({ plan: 'net_pressure', side: 'left' });
  expect(lastSetup(state, record({ outcome: { winner: 'near' } }))).toEqual({ plan: 'net_pressure', side: 'left' });
  expect(lastSetup(state, record({ changeover: { plan: 'patient_defense' } }))).toEqual({ plan: 'patient_defense', side: 'left' });
});
it('carries nothing from an older set or over a prepared one', () => {
  expect(lastSetup({ ...state, matchSeq: 4 } as DeltaState, record())).toBeUndefined();
  expect(lastSetup({ ...state, draft: {} } as DeltaState, record())).toBeUndefined();
  expect(lastSetup(state, undefined)).toBeUndefined();
});
