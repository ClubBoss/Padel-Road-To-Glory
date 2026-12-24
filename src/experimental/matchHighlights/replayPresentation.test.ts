import { expect,it } from 'vitest';
import type { SportingSetup } from '../livePractice/sportingSetup';
import fixture from './earned-rally.fixture.json';
import { authoredRivalPair } from '../livePractice/npcSportingIdentity';
import { recordedCourtVenue, replayCourtContrast, replayHallEnabled } from './replayPresentation';

const base=fixture.setup as unknown as SportingSetup;
// Structural examples only: actual B30 recording playback is verified separately.
const arena={...base,frontierIndex:3,rivalName:'Santi & Clara',champion:false};

it('shows the frozen admitted Arena club rather than the original Municipal backdrop',()=>{
  expect(recordedCourtVenue(true,arena)).toEqual({frontierIndex:3});
});
it('uses the actual visited club rather than the athlete’s current career frontier',()=>{
  expect(recordedCourtVenue(true,{...arena,rivalName:'Lina & Hugo',clubRevisitV1:{version:1,club:1}}))
    .toEqual({frontierIndex:1});
});
it('uses an admitted club title court',()=>{
  // Setup champion and exact opponent both need to agree with the known club.
  expect(recordedCourtVenue(true,{...base,frontierIndex:0,champion:true,
    rivalName:'Inez & Dani'})).toEqual({frontierIndex:0});
});
it('keeps disabled, old unknown, invalid or mismatched venues on the fallback without guessing',()=>{
  expect(recordedCourtVenue(false,arena)).toBeUndefined();
  expect(recordedCourtVenue(true,undefined)).toBeUndefined();
  expect(recordedCourtVenue(true,{...arena,frontierIndex:8})).toBeUndefined();
  expect(recordedCourtVenue(true,{...arena,rivalName:'Unknown old pair'})).toBeUndefined();
  expect(recordedCourtVenue(true,{...arena,champion:true})).toBeUndefined();
  expect(recordedCourtVenue(true,{...arena,worldCourtV1:{} as SportingSetup['worldCourtV1']})).toBeUndefined();
});

it('keeps the local Court Hall profile opt-in and opt-out',()=>{
 const q='manualServiceCareer1=4&collectionMastery1=2&visualPilot1=1&careerReputation1=1';
 const enabled=(s:string,host='127.0.0.1',path='/playtest')=>replayHallEnabled(path,host,new URLSearchParams(s));
 expect(enabled(q)).toBe(true);
 expect(enabled(q+'&courtHall1=1')).toBe(true);
 expect(enabled(q+'&courtHall1=0')).toBe(false);
 expect(enabled(q+'&courtHall1=1&courtHall1=1')).toBe(false);
 expect(enabled(q,'outside.example')).toBe(false);
 expect(enabled(q,'localhost','/practice/live')).toBe(false);
 expect(enabled('courtHall1=1')).toBe(false);
});

it('reuses the admitted regional competition venue and refuses a mismatched event',()=>{
 const rivalName='Lina & Hugo';
 const s:SportingSetup={...arena,rivalName,premiumJourneyV1:3,primeSportV1:3,a633CareerV1:2,
   clubRevisitV1:{version:1,club:1},
   rankedCupEventV1:{format:'cup-regional-v1',ordinal:2,leg:0,rivalId:authoredRivalPair(rivalName)![0].pairId}};
 expect(recordedCourtVenue(true,s)).toEqual({frontierIndex:1,rankedStage:'regional'});
 expect(recordedCourtVenue(true,{...s,rankedCupEventV1:{...s.rankedCupEventV1!,rivalId:'not-the-admitted-pair'}})).toBeUndefined();
 expect(recordedCourtVenue(true,{...arena,unifiedAlphaV1:undefined})).toBeUndefined();
});

it('preserves an ordinary court contrast preference without applying it to competition or historical setups',()=>{
  expect(replayCourtContrast(true,arena)).toBe(true);
  expect(replayCourtContrast(false,arena)).toBe(false);
  for(const setup of [ {...arena,rivalName:'Unknown'}, {...arena,champion:true}, {...arena,unifiedAlphaV1:undefined},
    {...arena,worldCourtV1:undefined},{...arena,rankedEventV1:undefined},{...arena,rankedCupEventV1:undefined},
    {...arena,bo3Leg:{version:'bo3-rpg-v2',ordinal:0,first:'near'} as const} ]) {
    expect(replayCourtContrast(true,setup)).toBe(false);
  }
});
