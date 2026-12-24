import {archiveModel} from '../bplus/archive';
import {flatDriveContact,glassCounterContact,playAuthoredContact} from '../livePractice/ordinaryTechniqueContactFixture';
import {expect,it} from 'vitest';
import {MemoryAuthority} from './authority';
import {CandidateCareer} from './candidateCareer';
import {incExtension} from '../incrementalV02/extension';
import {preparedLiveSetup} from './deltaAdapter';
import {LiveMatchRecorder,setupDigestOf,verifyLiveRecord} from './record';
import {CONVERGENCE_SCALE,executionForSetup,setupBuilds,validStaminaCareerSetup} from '../livePractice/sportingSetup';
import {restoreCheckpoint} from './isolation';

const make=(a:MemoryAuthority,roles:boolean)=>new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{
 integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,
 techniqueMastery:true,athleteDevelopment:3,clubRevisit:true,economyPilot:true,incremental3:true,a633Career:2,premiumJourney:3,controlJourney:true,
 visionLongTerm:7,rankedRosterPolicy:2,partnerGrowthV1:1,upgradeTarget:2,regionalRotationV1:1,manualServiceCareer:5,...(roles?{racketRolesV1:1 as const}:{})});

it('binds role-catalogue preparation and checkpoint to its own profile while retaining the actual historical sporting law',async()=>{
 const a=new MemoryAuthority(),b=new MemoryAuthority(),pilot=make(a,true),control=make(b,false);
 const start=await pilot.open(1796800400000), prior=await control.open(1796800400000);
 const action={type:'prepare' as const,args:[false,'balanced',undefined,false,'Mia & Leo'] as [false,'balanced',undefined,false,string]};
 expect(await pilot.write(start,action)).toBe('applied');expect(await control.write(prior,action)).toBe('applied');
 const pr=await pilot.open(),cr=await control.open();
 const setup=preparedLiveSetup(pr.save.delta,pr.save.rpg!)!,old=preparedLiveSetup(cr.save.delta,cr.save.rpg!)!;
 expect(setup.racketRolesV1).toBe(1);expect(old).not.toHaveProperty('racketRolesV1');
 expect(setupDigestOf(setup,CONVERGENCE_SCALE)).not.toBe(setupDigestOf(old,CONVERGENCE_SCALE));
 expect(executionForSetup(setup,CONVERGENCE_SCALE)).toBe(executionForSetup(old,CONVERGENCE_SCALE));
 expect(validStaminaCareerSetup({...setup,premiumJourneyV1:2},CONVERGENCE_SCALE)).toBe(false);
 expect(validStaminaCareerSetup({...setup,racketRolesV1:0 as 1},CONVERGENCE_SCALE)).toBe(false);
 // A legal role ID from the new catalogue cannot be attached to an old replay profile.
 expect(validStaminaCareerSetup({...old,unifiedKitV1:[{id:'1:racket:common:drive',level:1}]},CONVERGENCE_SCALE)).toBe(false);
 expect(validStaminaCareerSetup({...setup,unifiedKitV1:[{id:'1:racket:common',level:1}]},CONVERGENCE_SCALE)).toBe(false);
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

it('reuses the catalogue weights on matched legal Auto forehand and Manual glass contacts, not a role-specific shot law',async()=>{
 // Isolated matched-contact fixture: this is NOT a claim that either item has dropped.
 const c=make(new MemoryAuthority(),false),start=await c.open(1796800400000);
 expect(await c.write(start,{type:'prepare',args:[false,'balanced',undefined,false,'Mia & Leo']})).toBe('applied');
 const pr=await c.open(),base=preparedLiveSetup(pr.save.delta,pr.save.rpg!)!;
 const [hero,...others]=base.athletes;
 const buildFor=(role:'drive'|'precision')=>{
   const b=archiveModel(`1:racket:common:${role}`).bonus;
   const axis=(k:keyof typeof b)=>hero.effective[k]+b[k];
   return setupBuilds({...base,athletes:[{...hero,effective:{power:axis('power'),control:axis('control'),agility:axis('agility')}},...others]},CONVERGENCE_SCALE);
 };
 const contact=(role:'drive'|'precision',manual:boolean,glass=manual)=>{
   const {power,control,agility,progression,techniqueLoadoutV1}=buildFor(role).alex!;
   return playAuthoredContact({...(glass?glassCounterContact:flatDriveContact),power,control,agility},executionForSetup(base,CONVERGENCE_SCALE)!,
     {progression,techniqueLoadoutV1},manual?{explicit:true,aim:{x:1,y:.7}}:undefined);
 };
 const drive=contact('drive',false),precision=contact('precision',false);
 const dg=contact('drive',true),pg=contact('precision',true);
 const mf=contact('drive',true,false),mp=contact('precision',true,false);
 if(process.env.PADEL_PILOT_READOUT)console.info('fixed contacts', {auto: [drive.own.speed,precision.own.speed],manual:[mf.own.speed,mp.own.speed],glass:[dg.own.speed,pg.own.speed],loss:[dg.risk?.lateralHalfSpan,pg.risk?.lateralHalfSpan]});
 expect(drive.own).toMatchObject({action:'forehand',tick:precision.own.tick,x:precision.own.x,z:precision.own.z});
 expect(precision.own.action).toBe('forehand');expect(mf.own.speed).toBeGreaterThan(mp.own.speed);
 expect(dg.own).toMatchObject({action:'glass_recover_bh',tick:pg.own.tick,x:pg.own.x,z:pg.own.z});
 expect(pg.own.action).toBe(dg.own.action);expect(pg.risk?.aim).toEqual(dg.risk?.aim);
 expect(pg.risk!.lateralHalfSpan).toBeLessThan(dg.risk!.lateralHalfSpan);

});
