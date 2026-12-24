import {expect,it} from 'vitest';
import {MemoryAuthority} from './authority';
import {CandidateCareer,canStartRankedCup} from './candidateCareer';
import {CANDIDATE_SLOT,encodeCandidate} from './candidateSave';
import {incExtension} from '../incrementalV02/extension';

const director={integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,
 outfitStyles:true,outfitPacing:true,techniqueMastery:true,athleteDevelopment:3,clubRevisit:true,economyPilot:true,incremental3:true,
 a633Career:2,premiumJourney:3,controlJourney:true,visionLongTerm:7,rankedRosterPolicy:2,partnerGrowthV1:1,upgradeTarget:2,regionalRotationV1:1} as const;
const modes={
 unified:{unifiedPremiumTestV1:1,racketRolesV1:1,rarityOverlapV1:1,worldDrawV1:1,manualServiceCareer:6},
 choice:{racketRolesV1:1,manualServiceCareer:6},
 draw:{racketRolesV1:1,worldDrawV1:1,manualServiceCareer:5},
 overlap:{racketRolesV1:1,rarityOverlapV1:1,manualServiceCareer:5},
 reputation:{manualServiceCareer:4}
} as const;
const open=(db:MemoryAuthority,mode:keyof typeof modes)=>new CandidateCareer(db,true,true,
 incExtension('phase2-200',2,'rpg3',mode==='reputation'||mode==='unified'),true,false,{...director,...modes[mode]});

it('one versioned fresh athlete; independent old readers cannot claim or reset the other save',async()=>{
 const db=new MemoryAuthority(),app=open(db,'unified'),fresh=await app.open(1796800400000);
 expect(fresh.save).toMatchObject({version:3,unifiedPremiumTestV1:1,worldDrawV1:1,racketRolesV1:1,rarityOverlapV1:1,
   regionalRotationV1:1,manualServiceCareerV1:6,inc:{career:{v:1,perks:[],projects:0}},
   delta:{archive:{upgradeTargetV1:2,racketRolesV1:1,rarityOverlapV1:1}}});
 for(const tier of ['open','regional','national','world'] as const)expect(canStartRankedCup(fresh.save,tier,2)).toBe(false);
 for(const mode of ['overlap','draw','choice','reputation'] as const){
   const oldDb=new MemoryAuthority(),old=open(oldDb,mode),oldSave=await old.open(1796800400000);
   await expect(open(db,mode).open()).rejects.toThrow();
   await expect(open(oldDb,'unified').open()).rejects.toThrow();
   expect(await open(db,mode).reset(fresh.row.rev)).toBe('rejected');
   expect(await open(oldDb,'unified').reset(oldSave.row.rev)).toBe('rejected');
   expect((await old.open()).row).toEqual(oldSave.row);
 }
 expect((await app.open()).row).toEqual(fresh.row);
});
it('incomplete or mislabeled combined state fails closed with its original row intact',async()=>{
 const {save}=await open(new MemoryAuthority(),'unified').open(1796800400000);
 const inc=(save as unknown as {inc:{career:unknown}}).inc;
 for(const change of [{version:2},{unifiedPremiumTestV1:2},{worldDrawV1:undefined},{rarityOverlapV1:undefined},
    {unifiedPremiumTestV1:undefined},{manualServiceCareerV1:5},{inc:undefined},{inc:{...inc,career:{v:1,log:[['not-earned',20]],projects:0,perks:[]}}},
    {delta:{...save.delta,archive:{...save.delta.archive!,unifiedPremiumTestV1:1}}}]){
    const db=new MemoryAuthority(),payload=encodeCandidate({...save,...change} as typeof save);
    await db.adopt(CANDIDATE_SLOT,payload);await expect(open(db,'unified').open()).rejects.toThrow();
    expect((await db.read(CANDIDATE_SLOT))?.payload).toBe(payload);
 }
});

it('Club 4 choice is a fresh isolated profile, not an upgrade to the existing Unified save',async()=>{
 const make=(a:MemoryAuthority)=>new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3',true),true,false,{...director,...modes.unified,club4ChangeoverV1:1});
 const db=new MemoryAuthority(),controlDb=new MemoryAuthority();
 const test=make(db),control=open(controlDb,'unified');
 const x=await test.open(1796800400000),y=await control.open(1796800400000);
 expect(x.save).toMatchObject({club4ChangeoverV1:1});
 expect(y.save).not.toHaveProperty('club4ChangeoverV1');expect(x.save.delta).toEqual(y.save.delta);
 await expect(open(db,'unified').open()).rejects.toThrow();await expect(make(controlDb).open()).rejects.toThrow();
 expect(await open(db,'unified').reset(x.row.rev)).toBe('rejected');expect(await make(controlDb).reset(y.row.rev)).toBe('rejected');
 expect((await test.open()).row).toEqual(x.row);expect((await control.open()).row).toEqual(y.row);
});

it('admits Career World in one fresh all-feature single-drill athlete, without crossing old Club 4 or Unified saves',async()=>{
 const opts={...director,...modes.unified,club4ChangeoverV1:1} as const;
 const ext=incExtension('phase2-200',2,'rpg3',true,true,true);
 const world=(db:MemoryAuthority)=>new CandidateCareer(db,true,true,ext,true,false,{...opts,unifiedCareerWorldV1:1});
 const club=(db:MemoryAuthority)=>new CandidateCareer(db,true,true,incExtension('phase2-200',2,'rpg3',true),true,false,opts);
 const db=new MemoryAuthority(),control=new MemoryAuthority(),ordinary=new MemoryAuthority();
 const a=await world(db).open(1796800400000),b=await club(control).open(1796800400000),c=await open(ordinary,'unified').open(1796800400000);
 expect(a.save).toMatchObject({unifiedPremiumTestV1:1,unifiedCareerWorldV1:1,club4ChangeoverV1:1,worldDrawV1:1,
   manualServiceCareerV1:6,rarityOverlapV1:1,racketRolesV1:1,inc:{world:{singleDrillOnly:true},career:{v:1}}});
 expect(a.save.delta).toEqual(b.save.delta);
 await expect(club(db).open()).rejects.toThrow();await expect(world(control).open()).rejects.toThrow();
 await expect(world(ordinary).open()).rejects.toThrow();await expect(open(db,'unified').open()).rejects.toThrow();
 expect(await world(control).reset(b.row.rev)).toBe('rejected');expect(await club(db).reset(a.row.rev)).toBe('rejected');
 expect((await db.read(CANDIDATE_SLOT))?.payload).toBe(a.row.payload);expect((await control.read(CANDIDATE_SLOT))?.payload).toBe(b.row.payload);
 expect((await ordinary.read(CANDIDATE_SLOT))?.payload).toBe(c.row.payload);
 expect(()=>new CandidateCareer(db,true,true,ext,true,false,opts)).toThrow(/World/);
 expect(()=>new CandidateCareer(db,true,true,incExtension('phase2-200',2,'rpg3',true,true),true,false,{...opts,unifiedCareerWorldV1:1})).toThrow(/World/);
});
