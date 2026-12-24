import {describe,expect,it} from 'vitest';
import {incExtension} from '../incrementalV02/extension';
import {MemoryAuthority} from './authority';
import {CandidateCareer,canStartRankedCup} from './candidateCareer';
import {CANDIDATE_SLOT,encodeCandidate} from './candidateSave';

const outcomes={
 integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,
 techniqueMastery:true,athleteDevelopment:3,clubRevisit:true,economyPilot:true,incremental3:true,a633Career:2,premiumJourney:3,controlJourney:true,
 visionLongTerm:7,rankedRosterPolicy:2,partnerGrowthV1:1,upgradeTarget:2,regionalRotationV1:1,manualServiceCareer:5,racketRolesV1:1
} as const;
const make=(a:MemoryAuthority,draw:boolean)=>new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,
 {...outcomes,...(draw?{worldDrawV1:1}:{})});
const seed=1796800400000;
describe('World fixed draw TEST isolated save authority',()=>{
 it('uses a distinct envelope, not another item model/ruleset or earned eligibility',async()=>{
   const aa=new MemoryAuthority(),bb=new MemoryAuthority(),a=make(aa,true),b=make(bb,false);
   const x=await a.open(seed),y=await b.open(seed);
   expect(x.save.worldDrawV1).toBe(1);
   expect(y.save).not.toHaveProperty('worldDrawV1');
   expect(x.save.delta).toEqual(y.save.delta);
   for(const tier of ['open','regional','national','world'] as const){
     expect(canStartRankedCup(x.save,tier,2)).toBe(false);
     expect(await a.write(x,{type:'ranked-cup-start',tier})).toBe('rejected');
   }
   await expect(make(aa,false).open()).rejects.toThrow();
   await expect(make(bb,true).open()).rejects.toThrow();
   expect(await make(aa,false).reset(x.row.rev)).toBe('rejected');
   expect(await make(bb,true).reset(y.row.rev)).toBe('rejected');
   expect((await a.open()).row.payload).toBe(x.row.payload);
   expect((await b.open()).row.payload).toBe(y.row.payload);
 });
 it('fails closed on malformed markers including a marker moved into the archive',async()=>{
   const initial=(await make(new MemoryAuthority(),true).open(seed)).save;
   const {worldDrawV1:_marker,...without}=initial;
   const variants=[without,{...initial,worldDrawV1:2},{...initial,delta:{...initial.delta,archive:{...initial.delta.archive!,worldDrawV1:1}}}];
   for(const bad of variants){
     const db=new MemoryAuthority();await db.adopt(CANDIDATE_SLOT,encodeCandidate(bad as typeof initial));
     await expect(make(db,true).open()).rejects.toThrow();
   }
 });
 it('constructor refuses the new test without all three integrated prerequisite carriers',()=>{
   for(const missing of [{racketRolesV1:undefined},{regionalRotationV1:undefined},{manualServiceCareer:4 as const}]){
     expect(()=>new CandidateCareer(new MemoryAuthority(),true,true,incExtension('phase2-200',2,'rpg3'),true,false,
       {...outcomes,...missing,worldDrawV1:1})).toThrow(/World draw requires/);
   }
 });
});
