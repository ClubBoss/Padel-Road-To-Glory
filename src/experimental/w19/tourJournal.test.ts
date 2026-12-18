import { expect, it } from 'vitest';
import { createDelta, type DeltaState, type DeltaTourCompletion } from './deltaEngine';
import { deserializeDeltaWithExternalResult, serializeDelta } from './deltaStorage';
import { completedTourJournalEnabled, readTourJournal } from './tourJournal';

// Synthetic codec fixture, not actual progression. Its sole purpose is validation.
const base: DeltaState = {...createDelta(1000),cleared:4,wins:10,titles:10,matchSeq:13,
  arenaMedals:['glass','overhead','precision'],tour:{completed:{styles:1,mastery:0}}};
const receipt: DeltaTourCompletion = {ordinal:1,rounds:[
  {event:'glass',tactic:'balanced',seq:9},
  {event:'overhead',tactic:'patient_defense',seq:11},
  {event:'precision',tactic:'net_pressure',seq:13},
]};
const roundtrip = (state:DeltaState) => deserializeDeltaWithExternalResult(serializeDelta({...state,
  athlete:{...state.athlete,story:{...state.athlete.story,pairHistory:{partner_mateo:{played:state.matchSeq,wins:state.wins,sessions:0}}}}}),
  // This synthetic codec fixture stubs the separate sporting-result verifier.
  ()=>true)!;

it('requires one explicit online Tour journal opt-in for capture and disclosure', () => {
  expect(completedTourJournalEnabled('?tourJournal1=1')).toBe(true);
  for (const query of ['', '?tourJournal1=0', '?tourJournal1=1&tourJournal1=1', '?tourJournal1=1&offline=1', '?tourJournal1=1&localoffline=1'])
    expect(completedTourJournalEnabled(query)).toBe(false);
});

it('preserves legitimate old aggregate formats without guessing their round histories', () => {
  expect(roundtrip(base).tour).toEqual(base.tour);
  expect(readTourJournal(base.tour!,base.matchSeq)).toBeUndefined();
});

it('round-trips the bounded optional completion; malformed records are ignored, never the career', () => {
  const stored = {...base,tour:{...base.tour!,latest:{regular:{styles:receipt}}}};
  expect(roundtrip(stored).tour).toEqual(stored.tour);
  const [first,second,last] = receipt.rounds;
  for (const invalid of [
    {regular:{styles:{...receipt,ordinal:2}}},
    {regular:{styles:{...receipt,rounds:[first,second]}}},
    {regular:{styles:{...receipt,rounds:[first,second,{...last,seq:14}]}}},
    {regular:{styles:{...receipt,rounds:[first,second,{...last,seq:11}]}}},
    {regular:{styles:{...receipt,rounds:[first,second,{...last,event:'glass'}]}}},
    {regular:{styles:{...receipt,rounds:[first,second,{...last,tactic:'balanced'}]}}},
    {regular:{styles:{...receipt,rounds:[{...first,tactic:'patient_defense'},{...second,tactic:'balanced'},last]}}},
    {regular:{styles:receipt},future:{styles:receipt}},
    {elite:{styles:receipt}},
  ]) {
    const result=roundtrip({...base,tour:{...base.tour!,latest:invalid as NonNullable<DeltaState['tour']>['latest']}});
    expect(result.tour).toEqual(base.tour);
    expect(result.wins).toBe(base.wins);
    expect(result.titles).toBe(base.titles);
    expect(result.athlete).toEqual(roundtrip(base).athlete);
  }
});

it('rejects overlapping completed circuit ranges and any overlap with still-active rounds', () => {
  const withTwo={...base,matchSeq:18,wins:13,titles:13,tour:{completed:{styles:1,mastery:1}}};
  const overlap = {...receipt,rounds:[{...receipt.rounds[0]!,seq:10},{...receipt.rounds[1]!,seq:15},{...receipt.rounds[2]!,seq:18}]};
  const latest={regular:{styles:receipt,mastery:overlap}};
  expect(roundtrip({...withTwo,tour:{...withTwo.tour,latest}}).tour).toEqual(withTwo.tour);
  const active = {format:'mastery' as const,rounds:[{event:'glass' as const,tactic:'balanced' as const,seq:11}]};
  const baseTour={...base.tour!,active};
  expect(roundtrip({...base,titles:11,wins:11,tour:{...baseTour,latest:{regular:{styles:receipt}}}}).tour).toEqual(baseTour);
});
