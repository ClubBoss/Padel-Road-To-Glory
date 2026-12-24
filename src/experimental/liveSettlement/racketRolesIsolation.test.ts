import {describe,expect,it} from 'vitest';
import {initRacketRoles,validArchive} from '../bplus/archive';
import {incExtension} from '../incrementalV02/extension';
import {serializeDelta,deserializeDelta} from '../w19/deltaStorage';
import {MemoryAuthority} from './authority';
import {CandidateCareer} from './candidateCareer';
import {CANDIDATE_SLOT,encodeCandidate} from './candidateSave';

const make=(a:MemoryAuthority,roles:boolean)=>new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{
 integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,
 techniqueMastery:true,athleteDevelopment:3,clubRevisit:true,economyPilot:true,incremental3:true,a633Career:2,premiumJourney:3,controlJourney:true,
 visionLongTerm:7,rankedRosterPolicy:2,partnerGrowthV1:1,upgradeTarget:2,regionalRotationV1:1,manualServiceCareer:5,...(roles?{racketRolesV1:1}:{})});
describe('exact Racket Roles profile isolation',()=>{
 it('starts empty without retro awards, rejects other profile on open/write/reset, preserves ordinary bytes',async()=>{
   const aa=new MemoryAuthority(),bb=new MemoryAuthority(),a=make(aa,true),b=make(bb,false),seed=1796800400000;
   const x=await a.open(seed),y=await b.open(seed);
   expect(x.save.racketRolesV1).toBe(1);expect(x.save.delta.archive?.racketRolesV1).toBe(1);expect(y.save).not.toHaveProperty('racketRolesV1');
   expect(x.save.delta.archive!.owned).toEqual([]);expect(x.save.delta.archive!.cases).toEqual([]);expect(validArchive(x.save.delta)).toBe(true);
   expect(deserializeDelta(serializeDelta(x.save.delta))).toBeNull();
   expect(initRacketRoles({...y.save.delta,matchSeq:1}).archive!.racketRolesV1).toBeUndefined();
   await expect(make(aa,false).open()).rejects.toThrow();await expect(make(bb,true).open()).rejects.toThrow();
   expect(await make(aa,false).reset(x.row.rev)).toBe('rejected'); expect(await make(bb,true).reset(y.row.rev)).toBe('rejected');
   expect(await make(bb,true).write(y,{type:'advance',now:seed+60000})).toBe('rejected');
   expect((await b.open()).row.payload).toBe(y.row.payload);
   expect((await a.open()).row.payload).toBe(x.row.payload);
 });
 it('requires matching archive and envelope markers even on an unopened first case',async()=>{
   const src=new MemoryAuthority(),x=(await make(src,true).open(1796800400000)).save;
   const {racketRolesV1:_outer,...outer}=x;const {racketRolesV1:_inner,...oldArchive}=x.delta.archive!;
   for(const bad of [outer,{...x,delta:{...x.delta,archive:oldArchive}}]){
     const db=new MemoryAuthority();await db.adopt(CANDIDATE_SLOT,encodeCandidate(bad));
     await expect(make(db,true).open()).rejects.toThrow();await expect(make(db,false).open()).rejects.toThrow();
   }
 });
});
