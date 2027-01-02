import {expect,it} from 'vitest';
import {worldPairs} from '../longTerm/callPair';
import {worldCourtProfile} from '../longTerm/worldCourtProfile';
import {fixedWorldLadderTarget,fixedWorldLadderRise,validWorldLadderSportMark} from './worldLadderSportV1';
it('fixed profile target and Cup premium depend on authentic card, not player or match age',()=>{
 const identity='1798444800000',p=worldPairs(identity).map(p=>worldCourtProfile(identity,p.id,20)!).sort((a,b)=>a.rating-b.rating);
 expect(p).toHaveLength(81);for(let i=0;i<p.length;i++){expect(fixedWorldLadderRise(p[i]!,false)).toBeGreaterThanOrEqual(0);expect(fixedWorldLadderRise(p[i]!,true)).toBeLessThanOrEqual(20);expect(fixedWorldLadderTarget(p[i]!,true)-fixedWorldLadderTarget(p[i]!,false)).toBe(80);if(i)expect(fixedWorldLadderTarget(p[i]!,false)).toBeGreaterThanOrEqual(fixedWorldLadderTarget(p[i-1]!,false));}
 const low=p[0]!,high=p.at(-1)!;expect(fixedWorldLadderTarget(high,false)-fixedWorldLadderTarget(low,false)).toBeGreaterThan(300);
 const ordinary={worldLadderV1:1 as const,worldLadderSportV1:1 as const,champion:false,worldCourtV1:low,depthLawV1:{v:1 as const,rise:fixedWorldLadderRise(low,false),ranks:{power:0,agility:0,control:0}}};
 expect(validWorldLadderSportMark(ordinary,true)).toBe(true);
 expect(validWorldLadderSportMark({...ordinary,depthLawV1:{...ordinary.depthLawV1,rise:ordinary.depthLawV1.rise+.001}},true)).toBe(false);
 expect(validWorldLadderSportMark({...ordinary,worldCourtV1:high},true)).toBe(false);
 expect(validWorldLadderSportMark({...ordinary,champion:true},true)).toBe(false);
 const uncalibrated={worldLadderV1:1 as const,worldCourtV1:low,champion:false,depthLawV1:{...ordinary.depthLawV1,rise:6}};
 expect(validWorldLadderSportMark(uncalibrated,true)).toBe(true);
 const cup={worldLadderSportV1:1 as const,champion:false,worldCourtV1:high,rankedCupEventV1:{format:'cup-world-v1' as const,ordinal:1,leg:0 as const,rivalId:high.pairId},depthLawV1:{...ordinary.depthLawV1,rise:fixedWorldLadderRise(high,true)}};
 expect(validWorldLadderSportMark(cup,true)).toBe(true);expect(validWorldLadderSportMark({...cup,depthLawV1:{...cup.depthLawV1,rise:fixedWorldLadderRise(high,false)}},true)).toBe(false);
});
