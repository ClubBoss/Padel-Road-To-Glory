import { writeFileSync } from 'node:fs';
import { expect,it } from 'vitest';
import { careerOptions } from '../../../scripts/economy-pilot/playable';
import { incExtension } from '../incrementalV02/extension';
import { CONVERGENCE_SCALE,setupBuilds } from '../livePractice/sportingSetup';
import { canPlayChampion } from '../w19/deltaEngine';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { careerFiles } from './careerFile';
import { preparedLiveSetup } from './deltaAdapter';
import { LiveMatchRecorder } from './record';
import { validArchive,freshArchive,type ArchiveCase } from '../bplus/archive';
import { rarityPoolModel,rarityPoolModels,RARITY_POOL_ORDER } from '../bplus/rarityPool';
import { integerPoolEndurancePoints } from '../bplus/integerRarityPoolV5';
import { kitPoints,kitItems } from '../bplus/kitPoints';
import { manualMergeProgress } from '../bplus/manualMerge';
import { balanceBag,balanceBagOdds,BALANCE_BUDGET,balanceThresholds } from '../bplus/equipmentBalance';
import { integerPoolPointsV7 } from '../bplus/integerRarityPoolV7';
const make=(a:MemoryAuthority,pool:boolean|2|3|4|5|6|7|8)=>new CandidateCareer(a,true,true,
 incExtension('phase2-200',2,'rpg3',true,true,true,false,true,false,true,false,true,true),true,false,{
 ...careerOptions,economyPilot:true,incremental3:true,upgradeTarget:2,a633Career:2,clubRevisit:true,premiumJourney:3,controlJourney:true,visionLongTerm:7,rankedRosterPolicy:2,partnerGrowthV1:1,
 unifiedPremiumTestV1:1,unifiedCareerWorldV1:1,club4ChangeoverV1:1,racketRolesV1:1,rarityOverlapV1:1,worldDrawV1:1,regionalRotationV1:1,manualServiceCareer:6,clubSeasonV1:1,
 ...(pool===8?{equipmentBalanceV1:1 as const,taskRewardsFreshV1:1 as const,sportMasteryFreshV1:1 as const}:{}),...(pool?{rarityPoolV1:pool===8||pool===7?7 as const:pool===6?6 as const:pool===5?5 as const:pool===4?4 as const:pool===3?3 as const:pool===2?2 as const:1 as const}:{})
 });
const start=new Date(2026,11,28,12).getTime();
const empty=()=>({length:0,key:()=>null,getItem:()=>null,setItem:()=>{},removeItem:()=>{}});
async function play(c:CandidateCareer,at:number,ordinaryOnly=false){
 const current=await c.open();
 const ready=await c.writeSnapshot(current,{type:'prepare',args:[!ordinaryOnly&&current.save.delta.cleared<4&&canPlayChampion(current.save.delta),'balanced',undefined,false]},at);
 expect(ready.status).toBe('applied');if(ready.status!=='applied')throw Error('prepare');
 const setup=preparedLiveSetup(ready.snapshot.save.delta,ready.snapshot.save.rpg)!;
 const a=ready.snapshot.save.delta.archive;if(a?.rarityPoolV1===7){expect(setup.highCourtV1).toBe(1);expect(Object.values(setupBuilds(setup,CONVERGENCE_SCALE)).every(b=>b?.highAxesV1)).toBe(true);const kit=kitItems(a,ready.snapshot.save.delta.draft?.archiveLoadout);expect(setup.kitLawV1?.points).toEqual(kitPoints(kit));expect(setup.gearEnduranceV2).toBe(integerPoolEndurancePoints(kit));}
 const recorder=new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
 while(!recorder.finished){const p=recorder.newPoint();while(!p.result&&recorder.withinBudget(p))p.step(null,null);recorder.complete(p);}
 const record=recorder.build(),reservation=ready.snapshot.save.reservation!;
 expect(await c.write(ready.snapshot,{type:'checkpoint',checkpoint:recorder.checkpoint(),finished:record})).toBe('applied');
 expect((await c.settle(record,reservation,at)).status).toBe('applied');
 const settled=await c.open();
 expect((await c.settle(record,reservation,at)).status).not.toBe('applied');
 expect((await c.open()).save).toEqual(settled.save);
 return settled;
}

it('balance budgets cover 108 models and 540 levels, earned bags deterministic with exact ordered duplicate classification',()=>{
 const archive={...freshArchive('sport-stable'),rarityPoolV1:7 as const,equipmentBalanceV1:1 as const};
 for(const m of rarityPoolModels)expect(balanceThresholds(m.id)).toEqual([0,1,3,6,11]);
 for(const m of rarityPoolModels)for(let level=1;level<=5;level++)expect(Object.values(integerPoolPointsV7(m.id,level,true)!).reduce((a,b)=>a+b,0)).toBe(BALANCE_BUDGET[RARITY_POOL_ORDER.indexOf(m.rarity)]![level-1]);
 const kinds=new Set<string>();for(let seed=1;seed<=300;seed++){const bag=balanceBag(archive,seed);expect(balanceBag(archive,seed)).toEqual(bag);kinds.add(bag.bagClass);expect(bag.draws).toHaveLength(bag.bagClass==='club'?1:bag.bagClass==='pro'?2:3);const owned=new Set();for(const [i,d] of bag.draws.entries()){expect(d.duplicate).toBe(owned.has(d.id));owned.add(d.id);if(i>0)expect(['common','rare']).toContain(rarityPoolModel(d.id)?.rarity);}}
 expect(kinds.size).toBe(3);for(const kind of ['club','pro','champion'] as const)expect(balanceBagOdds(archive,kind).reduce((a,b)=>a+b,0)).toBeCloseTo(100);
});
it('fresh balance has distinct strict backups and genuine settled receipt with exact replay',async()=>{
 const c=make(new MemoryAuthority(),8),old=make(new MemoryAuthority(),7);let snap=await c.open(start);const prior=await old.open(start);
 expect(snap.save.delta.archive?.equipmentBalanceV1).toBe(1);expect(snap.save.delta.archive?.taskPPV1).toBeDefined();expect(c.readForeign(prior.row.payload)).toBeNull();expect(old.readForeign(snap.row.payload)).toBeNull();
 for(let i=0;i<12;i++){snap=await play(c,start+i*3_600_000,true);const a=snap.save.delta.archive!;expect(validArchive(snap.save.delta)).toBe(true);if(a.owned.length&&!Object.keys(a.equipped).length){const r=await c.writeSnapshot(snap,{type:'equip',model:a.owned[0]!});if(r.status==='applied')snap=r.snapshot;}if(a.cases.length>=2&&a.owned.some(id=>manualMergeProgress(a,id).ready))break;}
 const a=snap.save.delta.archive!;expect(a.cases.length).toBeGreaterThan(0);expect(a.cases.every(x=>x.kind==='sport'||!!x.bagClassV1)).toBe(true);expect(c.readForeign(snap.row.payload)).not.toBeNull();
 const first=a.cases[0]!;expect(validArchive({...snap.save.delta,archive:{...a,cases:[{...first,bagClassV1:first.bagClassV1==='club'?'pro':'club'},...a.cases.slice(1)]}})).toBe(false);
 const f=careerFiles(c,'normal_equipment_balance_test_v1','test',()=>{},empty),file=await f.save();expect(JSON.parse(file.text).kind).toBe('padel-equipment-balance-test-career-v1');expect(f.read(file.text)).not.toHaveProperty('problem');expect(careerFiles(old,'normal_six_rarity_test_v7','test',()=>{},empty).read(file.text)).toHaveProperty('problem');
 const ready=a.owned.find(id=>manualMergeProgress(a,id).ready);if(ready){const r=await c.writeSnapshot(snap,{type:'manual-merge-upgrade',id:ready,level:1,revision:a.revision});expect(r.status).toBe('applied');if(r.status==='applied'){expect(manualMergeProgress(r.snapshot.save.delta.archive!,ready).level).toBe(2);expect((await c.open()).save).toEqual(r.snapshot.save);expect((await c.writeSnapshot(snap,{type:'manual-merge-upgrade',id:ready,level:1,revision:a.revision})).status).not.toBe('applied');}}
 console.info('actual witness',a.cases.map(x=>[x.bagClassV1,x.draws.length]),'upgrade',ready??'not attained');
 if(process.env.EQUIPMENT_BALANCE_PROOF)writeFileSync(process.env.EQUIPMENT_BALANCE_PROOF,file.text);
});
it('genuine first earned Champion bag has three authenticated draws, with separately opened presentation note',async()=>{
 const base={...freshArchive('sport-stable'),rarityPoolV1:7 as const,equipmentBalanceV1:1 as const};
 let seed=start;while(balanceBag(base,seed).bagClass!=='champion')seed++;
 const c=make(new MemoryAuthority(),8);let snap=await c.open(seed);
 for(let i=0;i<3&&!snap.save.delta.archive!.cases.length;i++)snap=await play(c,seed+i*60_000,true);
 const a=snap.save.delta.archive!,first=a.cases[0]!;expect(first?.bagClassV1).toBe('champion');expect(first.draws).toHaveLength(3);expect(validArchive(snap.save.delta)).toBe(true);
 const f=careerFiles(c,'normal_equipment_balance_test_v1','test',()=>{},empty),file=await f.save();const body=JSON.parse(file.text);body.notes={'padel_rtg_career_world_sealed_cases_v1_equipment_balance_test_v1':JSON.stringify({id:String(snap.save.delta.athlete.createdAtMs),from:0,opened:[]})};
 if(process.env.EQUIPMENT_BALANCE_MULTI_PROOF)writeFileSync(process.env.EQUIPMENT_BALANCE_MULTI_PROOF,JSON.stringify(body));
});

it('uniform level V requires eleven exact copies, not ten; old V7 stays at ten',()=>{
 const id=rarityPoolModels[0]!.id,claims=([2,3,4] as const).map((level,i)=>({id,level,caseCount:i+1,matchSeq:i+1,revision:i+1}));
 const copies:ArchiveCase[]=Array.from({length:10},(_,i)=>({kind:'daily',day:1,tier:1,seq:i+1,draws:[{id,duplicate:true}],ppHalf:0,cashCents:0,masteryChest:{version:1,bonusPpHalf:0,pricePpHalf:0}}));
 const a={...freshArchive('sport-stable'),rarityPoolV1:7 as const,equipmentBalanceV1:1 as const,owned:[id],cases:copies,manualMergeV1:{version:1 as const,claims}};
 expect(manualMergeProgress(a,id)).toMatchObject({level:4,claimed:6,target:11,next:5,copies:4,ready:false});
 expect(manualMergeProgress({...a,cases:[...copies,copies[0]!]},id)).toMatchObject({level:4,copies:5,ready:true});
 const {equipmentBalanceV1:ignored,...old}=a;void ignored;expect(manualMergeProgress(old,id)).toMatchObject({target:10,ready:true});
});
