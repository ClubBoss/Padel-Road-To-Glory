import {describe,it,expect} from 'vitest';
import {careerVariant,INTEGRATED_RPG_KEY,CONSOLIDATED_EXPERIENCE_KEY,REFINED_EXPERIENCE_KEY} from '../v8c/variant';
import {createSportFirst} from '../v10g/sportFirst';
import {prepareDeltaMatch} from '../w19/deltaEngine';
import {recordedLobDepth,rallyFlight} from '../../ui/components/RallyCourt';
describe('Experience consolidation',()=>{
 it('isolates save and keeps RPG comparator flags',()=>{
  const base=careerVariant('?sportfirst=7'),next=careerVariant('?sportfirst=8');
  expect(base.key).toBe(INTEGRATED_RPG_KEY);
  expect(next.key).toBe(CONSOLIDATED_EXPERIENCE_KEY);
  expect(next).toEqual({...base,key:next.key,consolidation:true,languageHref:next.languageHref});
  expect(next.languageHref(false)).toContain('sportfirst=8');
  expect(next.languageHref(true)).toContain('sportfirst=8');
  expect(new Set([1,2,3,4,5,6,7,8].map(i=>careerVariant('?sportfirst='+i).key)).size).toBe(8);
 });
 it('refinement preserves route 8 gameplay flags and has unique save',()=>{
  const base=careerVariant('?sportfirst=8'),next=careerVariant('?sportfirst=9');
  expect(next).toEqual({...base,refinement:true,key:REFINED_EXPERIENCE_KEY,languageHref:next.languageHref});
  expect(next.languageHref(false)).toContain('sportfirst=9');
  expect(new Set(Array.from({length:9},(_,i)=>careerVariant('?sportfirst='+(i+1)).key)).size).toBe(9);
 });
 it('derives both lob trajectories from actual recorded match states only',()=>{
  const found=new Set<string>();
  for(let i=0;i<12;i++){
   const s=createSportFirst(1796700400000+i,true,true,'causal_v4');
   const m=prepareDeltaMatch(s,false,'balanced').draft!.choices.balanced;
   for(const e of m.events){
    const net=e.causalExchange?.net;if(!net||!e.rally)continue;
    for(const z of [net.setup,...net.steps]){
     if(z.strokeIndex===null)continue;
     const stroke=e.rally.strokes[z.strokeIndex],next=e.rally.strokes[z.strokeIndex+1];
     const depth=recordedLobDepth(stroke,z);
     if(!depth||!stroke)continue;
     found.add(depth);
     expect(recordedLobDepth(stroke,undefined)).toBeUndefined();
     expect(recordedLobDepth(stroke,{...z,terminal:z.actor})).toBeUndefined();
     expect(stroke.to.endsWith(depth==='deep'?'back':'net')).toBe(true);
     const g=rallyFlight(stroke,next,depth);
     expect(g.apex).toBe(depth==='deep'?86:46);
    }
   }
  }
  expect([...found].sort()).toEqual(['deep','short']);
 });
});
