import {expect,it} from 'vitest';
import {CANDIDATE_SLOT,encodeCandidate} from './candidateSave';
import {MemoryAuthority} from './authority';
import {CandidateCareer} from './candidateCareer';
import {incExtension} from '../incrementalV02/extension';
import {preparedLiveSetup} from './deltaAdapter';
import {LiveMatchRecorder,setupDigestOf,verifyLiveRecord} from './record';
import {CONVERGENCE_SCALE,executionForSetup,validStaminaCareerSetup} from '../livePractice/sportingSetup';
import {restoreCheckpoint} from './isolation';
const make=(a:MemoryAuthority,overlap:boolean)=>new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{
 integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,
 techniqueMastery:true,athleteDevelopment:3,clubRevisit:true,economyPilot:true,incremental3:true,a633Career:2,premiumJourney:3,controlJourney:true,
 visionLongTerm:7,rankedRosterPolicy:2,partnerGrowthV1:1,upgradeTarget:2,regionalRotationV1:1,manualServiceCareer:5,racketRolesV1:1,...(overlap?{rarityOverlapV1:1}:{})});
it('separate Rarity Overlap career: open, prepare, settle once, replay, reload and reject the control',async()=>{
 const a=new MemoryAuthority(),b=new MemoryAuthority(),pilot=make(a,true),control=make(b,false);
 const start=await pilot.open(1796800400000), prior=await control.open(1796800400000);
 expect(start.save.version).toBe(2);expect(prior.save.version).toBe(1);
 const action={type:'prepare' as const,args:[false,'balanced',undefined,false,'Mia & Leo'] as [false,'balanced',undefined,false,string]};
 expect(await pilot.write(start,action)).toBe('applied');expect(await control.write(prior,action)).toBe('applied');
 await expect(make(a,false).open()).rejects.toThrow();await expect(make(b,true).open()).rejects.toThrow();
 const pr=await pilot.open(),cr=await control.open();
 expect(await make(a,false).reset(pr.row.rev)).toBe('rejected');
 const setup=preparedLiveSetup(pr.save.delta,pr.save.rpg!)!,old=preparedLiveSetup(cr.save.delta,cr.save.rpg!)!;
 expect(setup.rarityOverlapV1).toBe(1);expect(old).not.toHaveProperty('rarityOverlapV1');
 expect(setupDigestOf(setup,CONVERGENCE_SCALE)).not.toBe(setupDigestOf(old,CONVERGENCE_SCALE));
 expect(executionForSetup(setup,CONVERGENCE_SCALE)).toBe(executionForSetup(old,CONVERGENCE_SCALE));
 expect(validStaminaCareerSetup({...setup,premiumJourneyV1:2},CONVERGENCE_SCALE)).toBe(false);
 expect(validStaminaCareerSetup({...setup,rarityOverlapV1:0 as 1},CONVERGENCE_SCALE)).toBe(false);
 const rec=new LiveMatchRecorder(setup,CONVERGENCE_SCALE),p=rec.newPoint();
 while(!p.result&&rec.withinBudget(p))p.step(null);
 rec.complete(p);
 const cp=rec.checkpoint();
 expect(restoreCheckpoint(cp,setup,CONVERGENCE_SCALE)?.checkpoint()).toEqual(cp);
 expect(restoreCheckpoint(cp,old,CONVERGENCE_SCALE)).toBeFalsy();
 while(!rec.finished){const q=rec.newPoint();while(!q.result&&rec.withinBudget(q))q.step(null);rec.complete(q);}
 const record=rec.build();
 expect(verifyLiveRecord(record).ok).toBe(true);
 expect(await pilot.write(pr,{type:'checkpoint',checkpoint:rec.checkpoint(),finished:record})).toBe('applied');
 expect((await pilot.settle(record,pr.save.reservation!)).status).toBe('applied');
 expect((await pilot.settle(record,pr.save.reservation!)).status).toBe('duplicate');
 const re=await make(a,true).open();
 expect(re.save.result?.source).toBe('live');
 expect(re.save.rpg?.earnedSets.filter(id=>id===record.matchId)).toHaveLength(1);
 expect((await control.open()).row).toEqual(cr.row);
},120000);

it('cannot silently adopt the independent World Draw control or a relabelled save',async()=>{
 const row=(await make(new MemoryAuthority(),true).open(1796800400000)).save;
 const {rarityOverlapV1:_,...controlArchive}=row.delta.archive!;
 const {rarityOverlapV1:_marker,...controlEnvelope}=row;
 for(const bad of [{...row,version:1 as const},{...row,worldDrawV1:1 as const}, {...row,delta:{...row.delta,archive:controlArchive}},controlEnvelope]){
   const db=new MemoryAuthority();
   await db.adopt(CANDIDATE_SLOT,encodeCandidate(bad));
   for(const profile of [false,true])await expect(make(db,profile).open()).rejects.toThrow();
 }
});
