import {expect,it} from 'vitest';
import {LONG_ROAD_TITLE_AT,LONG_WORLD_RATING_GATE,longFoeReference,longRatingStakes,ratingStep,titleGates,worldGates} from './ratingLaws';
import {worldPairs} from '../longTerm/callPair';
import {worldCourtProfile,worldCourtPolicy} from '../longTerm/worldCourtProfile';
import {worldCohort,worldCohortReference,LONG_WORLD_COHORT_WEEK} from '../longTerm/ratedWorldChoices';
import {admittedWorldCourtPair} from '../longTerm/worldCourtAdmission';
it('new thousands ladder ranks, bounded integer stakes, newcomer protection and zero far weaker',()=>{
 expect(titleGates('world-long-ladder')).toEqual(LONG_ROAD_TITLE_AT);expect(worldGates('world-long-ladder')).toEqual(LONG_WORLD_RATING_GATE);
 expect(longRatingStakes(0,200,false).loss).toBe(0);
 expect(longRatingStakes(2000,2000,false)).toEqual({win:28,loss:8});
 expect(longRatingStakes(3500,3500,true)).toEqual({win:22,loss:10});
 expect(longRatingStakes(3999,3500,true).win).toBe(2);expect(longRatingStakes(4000,3500,true).win).toBe(0);
 expect(longRatingStakes(3500,3900,true)).toEqual({win:30,loss:2});
 expect(ratingStep('world-long-ladder',3500,'won',3900,'ladder',true,true).change).toBe(30);
 expect(longFoeReference(49,'ladder',true)).toBe(2700);
 for(const r of [0,199,200,349,350,1200,2000,2600,6500,9000])for(const f of [0,500,2000,3500,6500,7800])for(const post of [false,true]){
   const s=longRatingStakes(r,f,post);expect(Number.isInteger(s.win)&&s.win>=0&&s.win<=(post?34:40)).toBe(true);expect(Number.isInteger(s.loss)&&s.loss>=0&&s.loss<=(post?22:20)).toBe(true);
 }
});
it('existing fixed generated world pool has real varied identities, cards and attainable reference per cohort; rejects false mark',()=>{
 for(const identity of ['1798444800000','1796800400000','1796800400001','1796800400002','1796800400003','1796800400004']){
  const profiles=worldPairs(identity).map(p=>worldCourtProfile(identity,p.id,LONG_WORLD_COHORT_WEEK)!);expect(profiles).toHaveLength(81);
  for(const tier of ['open','regional','national','world'] as const){const p=profiles.filter(p=>worldCohort(p)===tier);expect(p.length).toBeGreaterThan(0);for(const x of p){const ref=worldCohortReference(x);expect(ref+499).toBeGreaterThanOrEqual(LONG_WORLD_RATING_GATE[tier]);expect(ref<=LONG_WORLD_RATING_GATE[tier]+100).toBe(true);}}
  const p=profiles[0]!,shape={worldLadderV1:1 as const,worldCourtV1:p,frontierIndex:3,rivalName:p.name,champion:false,premiumJourneyV1:3,a633CareerV1:2,staminaCareerV1:1,opponentPolicyV1:worldCourtPolicy(p),seq:114,seed:identity+':delta:114',rivalAxes:p.axes};
  expect(admittedWorldCourtPair(shape,identity)).toBe(true);expect(admittedWorldCourtPair({...shape,worldLadderV1:2},identity)).toBe(false);expect(admittedWorldCourtPair({...shape,worldCourtV1:{...p,rating:p.rating+1}},identity)).toBe(false);expect(admittedWorldCourtPair({...shape,rankedCupEventV1:{format:'cup-national-v1',ordinal:1,leg:0,rivalId:p.pairId}},identity)).toBe(false);
 }
});
