import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {describe,it,expect} from 'vitest';
import {decodeCandidate} from '../liveSettlement/candidateSave';
import {rankedCupView,rankedCupAccess,rankedRegionalCupAccess,rankedNationalCupAccess,rankedWorldCupAccess} from './rankedCup';
import {canStartRankedCup} from '../liveSettlement/candidateCareer';
import {rankedCupFollowup} from './rankedCupFollowup';

const root=process.env.PADEL_RESULT_NATIVE_ROOT;
function actual(name:string,sha:string,marker:6|7,partner=false) {
 const bytes=fs.readFileSync(path.join(root!,'critical-path/sporting-marathon-convergence-c46743e9',name));
 expect(createHash('sha256').update(bytes).digest('hex')).toBe(sha);
 const {row,claims}=JSON.parse(bytes.toString());
 const save=decodeCandidate(row.payload,true,true,2,true,true,true,true,false,true,3,'rpg3',false,false,true,3,false,false,false,true,marker,partner)!;
 if(save?.result?.source!=='live')throw new Error('Actual settled Live receipt required');
 const record=save.result.record;
 expect(claims.some((c:{matchId:string;state:string})=>c.matchId===record.matchId&&c.state==='applied')).toBe(true);
 const view=rankedCupView(save.rankedCupV1,save.identity),s=save.delta,mini=save.rankedWorldV1,cup=save.rankedCupV1;
 const accesses={open:rankedCupAccess(s,mini),regional:rankedRegionalCupAccess(s,mini,cup),national:rankedNationalCupAccess(s,mini,cup,2),world:rankedWorldCupAccess(s,mini,cup,2)};
 return {last:view.last,blocked:Boolean(view.active),record,credit:save.rpg?.earnedSets.at(-1),career:s.athlete.createdAtMs,seq:s.matchSeq,accesses,
  available:(tier:Parameters<typeof canStartRankedCup>[1])=>canStartRankedCup(save,tier,2)};
}

describe.skipIf(!root)('exact earned cup follow-up is preparation, not another leg of the completed event',()=>{
 it('a real Regional final loss prepares the first eligible semifinal opponent, not the defeated final or locked National',()=>{
  const input=actual('premium4-partner-journey-carrier.json','b94fc6065d3840237402ecbe64143d2e199245e1da50e32e89dc9a51bdc5517f',7,true);
  expect(input.last?.placement).toBe('runner-up');
  expect(input.record.setup.rivalName).toBe('Nora & Sam');
  expect(input.record.outcome.finalScore.gamesPlayer).toBe(3);
  expect(input.record.outcome.finalScore.gamesOpponent).toBe(5);
  expect(rankedCupFollowup(input)).toEqual({tier:'regional',rival:'Mia & Leo'});
  expect(rankedCupFollowup({...input,blocked:true})).toBeUndefined();
  expect(rankedCupFollowup({...input,credit:'wrong'})).toBeUndefined();
  expect(rankedCupFollowup({...input,seq:input.seq+1})).toBeUndefined();
  expect(rankedCupFollowup({...input,career:input.career+1})).toBeUndefined();
  expect(rankedCupFollowup({...input,available:()=>false})).toBeUndefined();
  expect(rankedCupFollowup({...input,last:{...input.last!,ordinal:input.last!.ordinal+1}})).toBeUndefined();
 });
 it('actual Open champion advances to earned Regional only, never to National',()=>{
  const input=actual('ranked-cup-complete.json','2845f8942e1837e6b79a1854d53a77e077272df0e792eb2ed7cb8652d67ec61e',6);
  expect(input.last?.placement).toBe('champion');
  expect(rankedCupFollowup(input)).toEqual({tier:'regional',rival:'Mia & Leo'});
  expect(rankedCupFollowup({...input,available:()=>false})).toBeUndefined();
 });
});
