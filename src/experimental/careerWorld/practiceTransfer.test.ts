import { expect,it } from 'vitest';
import { observePracticeUse,reviewPracticeTransfer } from './practiceTransfer';
import { shotDrillSetup } from '../livePractice/shotDrillSetup';
import { PracticePoint,RACKET_COORDINATION_V1 } from '../livePractice/simulation';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CandidateCareer } from '../liveSettlement/candidateCareer';
import { incExtension } from '../incrementalV02/extension';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { LiveMatchRecorder } from '../liveSettlement/record';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import type { LivePoint } from '../livePractice/liveObjectives';

function drill(manual:boolean):LivePoint {
  const {setup,builds}=shotDrillSetup(),p=new PracticePoint('reach',undefined,setup.styles,builds,'near',undefined,RACKET_COORDINATION_V1);
  while(!p.result&&p.tick<1800){if(manual&&p.tick<240)p.step(null,{x:0,y:.7},{held:true});else p.step(null);}
  expect(p.result).toBeDefined();return {events:p.events,result:p.result!};
}
it('reads an actual manual legal return, but not Auto, partner, interrupted flight, or another unpracticed shot',()=>{
  const own=drill(true),auto=drill(false);
  const evidence=observePracticeUse([own],['lob']);
  expect(evidence).toMatchObject([{drill:'lob',flight:'reply',pointWon:false}]);
  expect(evidence[0]!.kph).toBeGreaterThan(0);
  expect(observePracticeUse([auto],['lob'])).toEqual([]);
  expect(observePracticeUse([own],['smash'])).toEqual([]);
  const strike=own.events.findIndex(e=>e.kind==='stroke'&&e.actor==='alex'&&e.action==='lob');
  for(const patch of [{actor:'mateo' as const},{requested:undefined},{resolved:'auto' as const}]){
    const events=own.events.map((e,i)=>i===strike&&e.kind==='stroke'?{...e,...patch}:e);
    expect(observePracticeUse([{...own,events}],['lob'])).toEqual([]);
  }
  expect(observePracticeUse([{...own,events:[...own.events.slice(0,strike+1),own.events.at(-1)!]}],['lob'])).toEqual([]);
});
it('requires exact credited later ordinary Live evidence; retains prior lesson chronology without changing any saved byte',async()=>{
  const authority=new MemoryAuthority(),career=new CandidateCareer(authority,true,true,incExtension('phase2-200',2),true,false,{integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,techniqueMastery:true,athleteDevelopment:3});
  const fresh=await career.open(1796800400000);
  expect(await career.write(fresh,{type:'prepare',args:[false,'balanced',undefined,false,'Mia & Leo']})).toBe('applied');
  const prepared=await career.open(),rec=new LiveMatchRecorder(preparedLiveSetup(prepared.save.delta,prepared.save.rpg!)!,CONVERGENCE_SCALE);
  while(!rec.finished){
    const point=rec.newPoint();
    while(!point.result&&rec.withinBudget(point))point.step(null,{x:0,y:.7},{held:true});
    rec.complete(point);
  }
  const record=rec.build();
  expect(await career.write(prepared,{type:'checkpoint',checkpoint:rec.checkpoint(),finished:record})).toBe('applied');
  expect(await career.settle(record,prepared.save.reservation!)).toMatchObject({status:'applied'});
  const saved=await career.open(),state=saved.save.delta,credit=saved.save.rpg!.earnedSets.at(-1);
  const after=reviewPracticeTransfer(state,['glass','lob'],{glass:0,lob:0},record,credit);
  expect(after).toBeDefined();expect(after?.uses.length).toBeGreaterThan(0);
  expect(after?.uses.every(e=>e.afterPractice)).toBe(true);
  const older=reviewPracticeTransfer(state,['glass','lob'],{},record,credit);
  expect(older?.uses.every(e=>!e.afterPractice)).toBe(true);
  expect(reviewPracticeTransfer(state,['glass','lob'],{},record,'unknown')).toBeUndefined();
  expect(reviewPracticeTransfer({...state,matchSeq:state.matchSeq+1},['glass'],{},record,credit)).toBeUndefined();
  expect(reviewPracticeTransfer(state,['glass'],{}, {...record,attempts:[]},credit)).toBeUndefined();
  expect((await career.open()).row.payload).toBe(saved.row.payload);
},30000);
