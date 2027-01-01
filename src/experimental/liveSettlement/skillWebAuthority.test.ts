import {writeFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import { careerOptions } from '../../../scripts/economy-pilot/playable';
import { incExtension, type IncSave } from '../incrementalV02/extension';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { preparedLiveSetup } from './deltaAdapter';
import { CONVERGENCE_SCALE,setupBuilds,validStaminaCareerSetup } from '../livePractice/sportingSetup';
import { LiveMatchRecorder,SKILL_WEB_CAREER_KERNEL,ATHLETE_INTEGRATION_KERNEL,verifyLiveRecord } from './record';
import {canPlayChampion} from '../w19/deltaEngine';
import {fileText,readCareerFile,careerFiles} from './careerFile';
import {opening} from '../careerWorld/opening';
import { availableSp } from '../../lib/legacies/progression';
it('ordinary, skill and equipment TEST profiles remain mutually exclusive in storage, backups and prepared court',async()=>{
 const profiles=[make(new MemoryAuthority()),make(new MemoryAuthority(),1),make(new MemoryAuthority(),undefined,1)],dbs=['normal','normal_skill_web_test_v1','normal_equipment_balance_test_v1'];
 expect(()=>make(new MemoryAuthority(),1,1)).toThrow();
 const snapshots=await Promise.all(profiles.map(c=>c.open(start)));
 const empty=()=>({length:0,key:()=>null,getItem:()=>null,setItem:()=>{},removeItem:()=>{}});
 const files=profiles.map((c,i)=>careerFiles(c,dbs[i]!,'test',()=>{},empty));
 const copies=await Promise.all(files.map(f=>f.save()));
 expect(copies.map(f=>JSON.parse(f.text).kind)).toEqual(['padel-career','padel-skill-web-test-career-v1','padel-equipment-balance-test-career-v1']);
 for(let i=0;i<3;i++)for(let j=0;j<3;j++){
   expect(Boolean(profiles[i]!.readForeign(snapshots[j]!.row.payload))).toBe(i===j);
   expect('problem' in files[i]!.read(copies[j]!.text)).toBe(i!==j);
 }
 for(let i=0;i<3;i++){
  const ready=await profiles[i]!.writeSnapshot(snapshots[i]!,{type:'prepare',args:[false,'balanced',undefined,false]},start);
  expect(ready.status).toBe('applied');if(ready.status!=='applied')throw Error('prepare');
  const setup=preparedLiveSetup(ready.snapshot.save.delta,ready.snapshot.save.rpg)!;
  expect(validStaminaCareerSetup(setup,CONVERGENCE_SCALE)).toBe(true);
  expect(Object.hasOwn(setup,'skillWebV1')).toBe(i===1);expect(Object.hasOwn(setup,'equipmentBalanceV1')).toBe(i===2);
  if(i===1)expect(validStaminaCareerSetup({...setup,equipmentBalanceV1:1},CONVERGENCE_SCALE)).toBe(false);
 }
});
const slots:string[]=[];
const start=Date.UTC(2026,11,28,8);
const make=(a:MemoryAuthority,skillWeb?:1|2,balance?:1)=>new CandidateCareer(a,true,true,
 incExtension('phase2-200',2,'rpg3',true,true,true,false,true,false,true,false,true,true),true,false,{
 ...careerOptions,economyPilot:true,incremental3:true,upgradeTarget:2,a633Career:2,clubRevisit:true,premiumJourney:3,controlJourney:true,visionLongTerm:7,rankedRosterPolicy:2,partnerGrowthV1:1,
 unifiedPremiumTestV1:1,unifiedCareerWorldV1:1,club4ChangeoverV1:1,racketRolesV1:1,rarityOverlapV1:1,worldDrawV1:1,regionalRotationV1:1,manualServiceCareer:6,clubSeasonV1:1,
 ...(balance===1?{rarityPoolV1:7 as const,equipmentBalanceV1:1 as const}:{rarityPoolFreshV1:1 as const}),taskRewardsFreshV1:1,sportMasteryFreshV1:1,skillWeb});
async function play(c:CandidateCareer,at:number){
 const current=await c.open(); const ready=await c.writeSnapshot(current,{type:'prepare',args:[canPlayChampion(current.save.delta),'balanced',undefined,false]},at);
 expect(ready.status).toBe('applied');if(ready.status!=='applied')throw Error('prepare');
 const setup=preparedLiveSetup(ready.snapshot.save.delta,ready.snapshot.save.rpg)!;
 expect(await c.write(ready.snapshot,{type:'skill-web-buy',id:'air_foundation',rank:(ready.snapshot.save.rpg?.skillWebV1?.ranks.air_foundation??0)+1})).toBe('rejected');
 expect((await c.open()).row.payload).toBe(ready.snapshot.row.payload);
 expect(setup.skillWebV1?.ranks).toEqual(current.save.rpg?.skillWebV1?.ranks);
 const recorder=new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
 expect(JSON.stringify(setupBuilds(setup,CONVERGENCE_SCALE))).not.toContain('skillTest');
 const p0=recorder.newPoint();expect(JSON.stringify(p0.replayData())).not.toContain('skillTest');
 while(!recorder.finished){const p=recorder.newPoint();while(!p.result&&recorder.withinBudget(p))p.step(null,null);recorder.complete(p);}
 const record=recorder.build(),reservation=ready.snapshot.save.reservation!;
 expect(record.kernelVersion).toBe(setup.athleteIntegrationV1===1?ATHLETE_INTEGRATION_KERNEL:SKILL_WEB_CAREER_KERNEL);expect(verifyLiveRecord(record).ok).toBe(true);expect(verifyLiveRecord({...record,kernelVersion:'live-kernel-d23-vision-sporting-choice-1'}).ok).toBe(false);
 expect(await c.write(ready.snapshot,{type:'checkpoint',checkpoint:recorder.checkpoint(),finished:record})).toBe('applied');
 expect((await c.settle(record,reservation,at)).status).toBe('applied');
 slots.push(record.slot);
 const after=await c.open();expect((await c.settle(record,reservation,at)).status).not.toBe('applied'); return after;
}
it('fresh isolated V7 earns points, buys rank once, rejects legacy and foreign profile; real signed setup and settlement replay', async()=>{
 const auth=new MemoryAuthority(),c=make(auth,1),old=make(new MemoryAuthority());
 let snap=await c.open(start);expect(snap.save.rpg?.skillWebV1?.ranks).toEqual({});expect(old.readForeign(snap.row.payload)).toBeNull();
 const ordinary=await old.open(start);expect(c.readForeign(ordinary.row.payload)).toBeNull();
 expect((await old.restore(ordinary.row.rev,snap.row.payload)).ok).toBe(false);expect((await c.restore(snap.row.rev,ordinary.row.payload)).ok).toBe(false);
 expect((await old.open()).row.payload).toBe(ordinary.row.payload);expect((await c.open()).row.payload).toBe(snap.row.payload);
 const copy=fileText({career:snap.row.payload,notes:{},savedAt:start,build:'test'},false,0,true);
 expect('problem' in readCareerFile('fresh_skill_web_test_v1',copy,x=>c.readForeign(x))).toBe(false);
 expect('problem' in readCareerFile('ordinary',copy,x=>old.readForeign(x))).toBe(true);
 expect(await c.write(snap,{type:'skill-web-buy',id:'air_foundation',rank:1})).toBe('rejected');
 snap=await play(c,start+3600000);expect(availableSp(snap.save.rpg!)).toBeGreaterThanOrEqual(1);
 const bought=await c.writeSnapshot(snap,{type:'skill-web-buy',id:'air_foundation',rank:1});expect(bought.status).toBe('applied');if(bought.status!=='applied')throw Error('buy');
 snap=bought.snapshot;expect(snap.save.rpg?.skillWebV1?.ranks.air_foundation).toBe(1);
 expect(await c.write(snap,{type:'skill-web-buy',id:'air_foundation',rank:1})).toBe('rejected');
 expect(await c.write(snap,{type:'allocate',axis:'power'})).toBe('rejected');
 expect(await c.write(snap,{type:'skill-web-reset'})).toBe('rejected');
 expect(await c.write(snap,{type:'skill-web-buy',id:'air_net_rush',rank:1})).toBe('rejected');
 snap=await play(c,start+7200000);expect((await make(auth,1).open()).row.payload).toEqual(snap.row.payload);
 expect(snap.save.result?.source==='live'&&snap.save.result.record.setup.skillWebV1?.ranks.air_foundation).toBe(1);
 // Skill rank 1 is unlocked only by level 5, the actual trained body and paid foundation.
 for(let i=2;i<7;i++)snap=await play(c,start+(i+1)*3600000);
 const next=await c.writeSnapshot(snap,{type:'skill-web-buy',id:'air_net_rush',rank:1});expect(next.status).toBe('applied');if(next.status!=='applied')throw Error('skill purchase');
 snap=await play(c,start+8*3600000);
 expect(snap.save.result?.source==='live'&&snap.save.result.record.setup.skillWebV1?.ranks.air_net_rush).toBe(1);
 expect((await make(auth,1).open()).row.payload).toEqual(snap.row.payload);
 if(snap.save.result?.source!=='live')throw Error('missing signed result');
 const verified=verifyLiveRecord(snap.save.result.record);expect(verified.ok).toBe(true);
 if(!verified.ok)throw Error('signed replay');
 const uses=verified.points.flatMap(p=>p.events).filter(e=>e.kind==='stroke'&&e.actor==='alex'&&e.technique==='net_rush');
 const evidence={seq:snap.save.delta.matchSeq,xp:snap.save.rpg?.xp,rank:snap.save.rpg?.skillWebV1?.ranks,uses:uses.length,cleared:snap.save.delta.cleared,claims:await Promise.all(slots.map(slot=>auth.claim(slot))),row:snap.row};
 if(process.env.SKILL_WEB_PROOF_PATH)writeFileSync(process.env.SKILL_WEB_PROOF_PATH,JSON.stringify(evidence));
 expect(uses.length).toBeGreaterThan(0);expect(evidence.claims.every(c=>c?.state==='applied')).toBe(true);


},20_000);

it('combined TEST is a fourth explicit authority, with reciprocal backup and setup rejection and a genuine gear plus perk-set witness',async()=>{
 const auth=new MemoryAuthority(),combined=make(auth,2,1),profiles=[make(new MemoryAuthority()),make(new MemoryAuthority(),1),make(new MemoryAuthority(),undefined,1),combined];
 expect(()=>make(new MemoryAuthority(),2)).toThrow();
 expect(()=>make(new MemoryAuthority(),1,1)).toThrow();
 const snapshots=await Promise.all(profiles.map(c=>c.open(start)));
 const dbs=['normal','normal_skill_web_test_v1','normal_equipment_balance_test_v1','normal_athlete_integration_test_v1_equipment_balance_test_v1'];
 const empty=()=>({length:0,key:()=>null,getItem:()=>null,setItem:()=>{},removeItem:()=>{}});
 const files=profiles.map((c,i)=>careerFiles(c,dbs[i]!,'test',()=>{},empty));
 const copies=await Promise.all(files.map(f=>f.save()));
 expect(JSON.parse(copies[3]!.text).kind).toBe('padel-athlete-integration-test-career-v1');
 for(let i=0;i<4;i++)for(let j=0;j<4;j++){
   expect(Boolean(profiles[i]!.readForeign(snapshots[j]!.row.payload))).toBe(i===j);
   expect('problem' in files[i]!.read(copies[j]!.text)).toBe(i!==j);
 }
 let snap=snapshots[3]!;
 expect(snap.save.delta.archive).toMatchObject({equipmentBalanceV1:1,sportMasteryEnrolledV1:1,rarityPoolV1:7});
 expect(snap.save.rpg?.skillWebV1?.ranks).toEqual({});
 for(let i=0;i<3;i++){
   snap=await play(combined,start+(i+1)*3600000);
   if(snap.save.delta.archive?.owned.length)break;
 }
 const owned=snap.save.delta.archive!.owned[0];expect(owned).toBeDefined();
 const gear=await combined.writeSnapshot(snap,{type:'equip',model:owned!});expect(gear.status).toBe('applied');if(gear.status!=='applied')throw Error('equip');snap=gear.snapshot;
 const bought=await combined.writeSnapshot(snap,{type:'skill-web-buy',id:'air_foundation',rank:1});expect(bought.status).toBe('applied');if(bought.status!=='applied')throw Error('perk');
 snap=await play(combined,start+4*3600000);
 const result=snap.save.result;if(result?.source!=='live')throw Error('signed result');
 expect(result.record.setup).toMatchObject({athleteIntegrationV1:1,equipmentBalanceV1:1,skillWebV1:{ranks:{air_foundation:1}}});
 expect(snap.save.delta.matchSeq).toBeLessThan(4);
 expect(opening(snap.save.delta,(snap.save as IncSave).inc!,snap.save.rpg).has('talents')).toBe(true);
 expect(opening(snap.save.delta,(snap.save as IncSave).inc!,snap.save.rpg).fresh.some(f=>f.id==='talents')).toBe(false);
 expect(result.record.setup.unifiedKitV1?.some(i=>i.id===owned)).toBe(true);
 expect(result.record.kernelVersion).toBe(ATHLETE_INTEGRATION_KERNEL);
 expect(verifyLiveRecord({...result.record,kernelVersion:SKILL_WEB_CAREER_KERNEL}).ok).toBe(false);
 const {athleteIntegrationV1:mark,...without}=result.record.setup;expect(mark).toBe(1);
 expect(validStaminaCareerSetup(without,CONVERGENCE_SCALE)).toBe(false);
 expect((await make(auth,2,1).open()).row.payload).toBe(snap.row.payload);
 for(const c of profiles.slice(0,3))expect(c.readForeign(snap.row.payload)).toBeNull();
 const copy=await files[3]!.save();expect(files[3]!.read(copy.text)).not.toHaveProperty('problem');
 if(process.env.ATHLETE_INTEGRATION_PROOF)writeFileSync(process.env.ATHLETE_INTEGRATION_PROOF,JSON.stringify({row:snap.row,backup:copy.text,claims:await Promise.all(Array.from({length:snap.save.delta.matchSeq},(_,i)=>auth.claim(snap.save.delta.athlete.createdAtMs+':delta:'+(i+1)))),owned,rank:snap.save.rpg?.skillWebV1?.ranks}));
},30_000);
