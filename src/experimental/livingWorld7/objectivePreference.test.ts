import { expect, it, vi } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { initializeFunctionalWorld } from '../v10d/career';
import { resetObjectiveIfCurrent } from './objectivePreference';
import { clubGoalPreference, currentClubGoal, startClubGoalPin, writeClubGoalPin } from './clubGoal';
import { partnershipPreference, partnershipPursuit, startPartnershipPursuit } from './partnershipPursuit';

function store() {
  const data = new Map<string,string>();
  return {
    getItem: vi.fn((k:string)=>data.get(k) ?? null),
    setItem: vi.fn((k:string,value:string)=>{data.set(k,value);}),
    removeItem: vi.fn((k:string)=>{data.delete(k);}),
  };
}
const state = {...initializeFunctionalWorld(createArchiveCareer(1000,'sport-stable')),matchSeq:3};
const pin = startClubGoalPin(state)!;

it('rehydrates a returning partnership from local presentation storage; earning and match timing still come from the actual save', () => {
  const local = store();
  const goal = startPartnershipPursuit(state,'career-a','partner_mateo')!;
  partnershipPreference.write('career-a', goal, local);
  const restored = partnershipPreference.read('career-a', local)!;
  expect(restored).toEqual(goal);
  expect(partnershipPreference.read('career-b',local)).toBeUndefined();
  expect(partnershipPursuit({...state,matchSeq:2},'career-a',restored)).toBeUndefined();
  expect(partnershipPursuit({...state,athlete:{...state.athlete,createdAtMs:7}},'career-a',restored)).toBeUndefined();
  const advanced = {...state,matchSeq:4,cleared:1,athlete:{...state.athlete,story:{...state.athlete.story,
    pairHistory:{partner_mateo:{played:3,wins:1,sessions:0}}}}};
  expect(partnershipPursuit(advanced,'career-a',restored)).toMatchObject({progress:1,complete:true});
  expect(JSON.parse(local.setItem.mock.calls[0]![1])).not.toHaveProperty('progress');
});

it('reads prior session-only sweep without copying it, respects exact club, and removes the fallback on explicit clear', () => {
  const local=store(), legacy=store();
  writeClubGoalPin('career-a',pin,legacy);
  expect(clubGoalPreference.read('career-a',local,legacy)).toEqual(pin);
  expect(local.setItem).not.toHaveBeenCalled();
  clubGoalPreference.write('career-a',pin,local,legacy);
  expect(clubGoalPreference.read('career-a',local,store())).toEqual(pin);
  expect(currentClubGoal({...state,cleared:1},pin,false)).toBeUndefined();
  writeClubGoalPin('career-a',pin,legacy);
  clubGoalPreference.write('career-a',undefined,local,legacy);
  expect(clubGoalPreference.read('career-a',local,legacy)).toBeUndefined();
});

it('future/invalid preference cannot be claimed and compare-before-cleanup preserves a newer owner', () => {
  const local=store(), legacy=store();
  const goal = startPartnershipPursuit(state,'career-a','partner_mateo')!;
  partnershipPreference.write('career-a',{...goal,partner:'made-up'},local);
  expect(partnershipPreference.read('career-a',local)).toBeUndefined();
  partnershipPreference.write('career-a',{...goal,namespace:'different'},local);
  expect(partnershipPreference.read('career-a',local)).toBeUndefined();
  const other = {...pin,career:2040};
  clubGoalPreference.write('career-a',other,local,legacy);
  expect(resetObjectiveIfCurrent(pin,()=>clubGoalPreference.read('career-a',local,legacy),
    ()=>clubGoalPreference.write('career-a',undefined,local,legacy))).toBe(false);
  expect(clubGoalPreference.read('career-a',local,legacy)).toEqual(other);
});
