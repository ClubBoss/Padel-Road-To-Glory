import {writeFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import { careerOptions } from '../../../scripts/economy-pilot/playable';
import { incExtension } from '../incrementalV02/extension';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { preparedLiveSetup } from './deltaAdapter';
import { CONVERGENCE_SCALE,setupBuilds } from '../livePractice/sportingSetup';
import { LiveMatchRecorder,SKILL_WEB_CAREER_KERNEL,verifyLiveRecord } from './record';
import {canPlayChampion} from '../w19/deltaEngine';
import {fileText,readCareerFile} from './careerFile';
import { availableSp } from '../../lib/legacies/progression';
const slots:string[]=[];
const start=Date.UTC(2026,11,28,8);
const make=(a:MemoryAuthority,skillWeb?:1)=>new CandidateCareer(a,true,true,
 incExtension('phase2-200',2,'rpg3',true,true,true,false,true,false,true,false,true,true),true,false,{
 ...careerOptions,economyPilot:true,incremental3:true,upgradeTarget:2,a633Career:2,clubRevisit:true,premiumJourney:3,controlJourney:true,visionLongTerm:7,rankedRosterPolicy:2,partnerGrowthV1:1,
 unifiedPremiumTestV1:1,unifiedCareerWorldV1:1,club4ChangeoverV1:1,racketRolesV1:1,rarityOverlapV1:1,worldDrawV1:1,regionalRotationV1:1,manualServiceCareer:6,clubSeasonV1:1,
 rarityPoolFreshV1:1,taskRewardsFreshV1:1,sportMasteryFreshV1:1,skillWeb});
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
 expect(record.kernelVersion).toBe(SKILL_WEB_CAREER_KERNEL);expect(verifyLiveRecord(record).ok).toBe(true);expect(verifyLiveRecord({...record,kernelVersion:'live-kernel-d23-vision-sporting-choice-1'}).ok).toBe(false);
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
