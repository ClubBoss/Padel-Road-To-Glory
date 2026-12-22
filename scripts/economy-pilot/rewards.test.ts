import { expect, it } from 'vitest';
import { createDelta, DELTA_ARENA_EVENTS, type DeltaState } from '../../src/experimental/w19/deltaEngine';
import { freshArchive, type ArchiveCase } from '../../src/experimental/bplus/archive';
import { LONG_ATHLETE_THRESHOLDS } from '../../src/lib/legacies/progression';
import { FRONTIERS } from '../../src/experimental/w181/idleBattlerEngine';
import {
  pilotDistinctAchievements, pilotSponsorBonusCentsH, pilotOriginalEliteCases,
  pilotEliteEntitledPP, pilotLateEntitledPP, pilotEliteRewardPP, pilotLateMilestonePP,
} from './rewards';

const base = createDelta(1796800400000);
const crown = (): DeltaState => ({...base, cleared: FRONTIERS.length,
  arenaMedals: [...DELTA_ARENA_EVENTS], arenaMastery: [...DELTA_ARENA_EVENTS],
  tour: {completed:{styles:1,mastery:1},eliteCompleted:{styles:5,mastery:4}},
  archive: {...freshArchive('sport-stable'), eligibleSets:60},
});
const eliteCases: ArchiveCase[] = Array.from({length:9}, (_,i) => ({
  kind:'earned', milestone:`milestone:elite:styles:${i+1}`, seq:i+1, tier:4, draws:[], ppHalf:0, cashCents:0,
}));
const withElite = (styles: number, mastery: number): DeltaState => {
  const c=crown();
  return {...c,tour:{...c.tour!,eliteCompleted:{styles,mastery}},archive:{...c.archive!,cases:eliteCases}};
};
const at = (l:number) => LONG_ATHLETE_THRESHOLDS[l-1]!;

it('caps unique sponsor growth and rejects pre-Crown, duplicate medals and tour repeats', () => {
  expect(pilotSponsorBonusCentsH(base)).toBe(0);
  const c=crown();
  expect(pilotDistinctAchievements(c)).toBe(10);
  expect(pilotSponsorBonusCentsH(c)).toBe(12_000);
  expect(pilotSponsorBonusCentsH({...c,arenaMedals:[...DELTA_ARENA_EVENTS,...DELTA_ARENA_EVENTS],
    arenaMastery:[...DELTA_ARENA_EVENTS,...DELTA_ARENA_EVENTS],tour:{completed:{styles:100,mastery:100},eliteCompleted:{styles:100,mastery:100}}})).toBe(12_000);
  expect(pilotSponsorBonusCentsH({...c,cleared:3})).toBe(0);
});

it('requires original nine earned case keys and growing balanced elite completion, not one-format farming', () => {
  expect(pilotEliteEntitledPP(crown())).toBe(0);
  expect(pilotOriginalEliteCases(withElite(24,0))).toBe(9);
  expect(pilotEliteEntitledPP(withElite(24,0))).toBe(0);
  expect(pilotEliteEntitledPP(withElite(10,2))).toBe(24);
  expect(pilotEliteEntitledPP(withElite(13,3))).toBe(48);
  expect(pilotEliteEntitledPP(withElite(16,4))).toBe(72);
  expect(pilotEliteEntitledPP(withElite(100,100))).toBe(96);
  const c=withElite(100,100);
  expect(pilotEliteEntitledPP({...c,archive:{...c.archive!,cases:[...eliteCases.slice(0,8),eliteCases[0]!]}})).toBe(0);
});

it('only gives a counted elite increment on the next matching completed tour settlement', () => {
  const b=withElite(9,2), a=withElite(10,2);
  b.tour={...b.tour!,active:{format:'styles',elite:true,rounds:[]}};
  b.matchSeq=40; a.matchSeq=41;
  expect(pilotEliteRewardPP(b,a)).toBe(24);
  expect(pilotEliteRewardPP(a,a)).toBe(0);
  expect(pilotEliteRewardPP(b,{...a,matchSeq:42})).toBe(0);
  expect(pilotEliteRewardPP({...b,tour:{...b.tour!,active:undefined}},a)).toBe(0);
});

it('late collection PP requires XP plus qualifying sets and distinct post-Crown achievements; no SP change', () => {
  expect(pilotLateEntitledPP(base,at(100))).toBe(0);
  const c=crown();
  expect(pilotLateEntitledPP(c,at(54))).toBe(0);
  expect(pilotLateEntitledPP(c,at(55))).toBe(0);
  expect(pilotLateEntitledPP(c,at(100))).toBe(0);
  expect(pilotLateEntitledPP({...c,archive:{...c.archive!,eligibleSets:100}},at(55),at(55))).toBe(24);
  expect(pilotLateEntitledPP({...c,archive:{...c.archive!,eligibleSets:200}},at(100))).toBe(72);
  expect(pilotLateEntitledPP({...c,archive:{...c.archive!,eligibleSets:300}},at(100))).toBe(120);
  expect(pilotLateEntitledPP({...c,arenaMedals:[],arenaMastery:[],tour:undefined,archive:{...c.archive!,eligibleSets:200}},at(100))).toBe(0);
  expect(pilotLateEntitledPP({...c,archive:{...c.archive!,eligibleSets:200}},Number.NaN)).toBe(0);
});

it('no-op, foreign, weak repeat or replayed identical states cannot trigger a late transition', () => {
  const c=crown(), b={...c,archive:{...c.archive!,eligibleSets:108}}, a={...b,matchSeq:b.matchSeq+1,archive:{...b.archive!,eligibleSets:109}};
  expect(pilotLateMilestonePP(b,a,at(55)-1,at(55))).toBe(24);
  expect(pilotLateMilestonePP(b,{...a,archive:b.archive},at(55)-1,at(55))).toBe(0);
  expect(pilotLateMilestonePP(b,b,at(55)-1,at(55))).toBe(0);
  expect(pilotLateMilestonePP(a,a,at(55),at(55))).toBe(0);
});
