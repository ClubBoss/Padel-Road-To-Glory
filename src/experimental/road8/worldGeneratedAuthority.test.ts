import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {MemoryAuthority} from '../liveSettlement/authority';
import {CandidateCareer,canStartRankedCup} from '../liveSettlement/candidateCareer';
import {CANDIDATE_SLOT,encodeCandidate} from '../liveSettlement/candidateSave';
import {incExtension} from '../incrementalV02/extension';
import {preparedLiveSetup,settleWithLiveOutcome} from '../liveSettlement/deltaAdapter';
import {D23_VISION_RANKED_NATIONAL_KERNEL,D23_VISION_RANKED_WORLD_KERNEL,LiveMatchRecorder,verifyLiveRecord} from '../liveSettlement/record';
import {INTEGRATED_RPG_V5} from '../livePractice/heroMasteryV1';
import {CONVERGENCE_SCALE,validStaminaCareerSetup,setupBuilds} from '../livePractice/sportingSetup';
import {generatedWorldRoster,worldCourtPolicy} from '../longTerm/worldCourtProfile';
import {admittedWorldCourtPair} from '../longTerm/worldCourtAdmission';
import {prepareDeltaMatch,lockDeltaTactic,settleDeltaMatch} from '../w19/deltaEngine';
import {deserializeDeltaWithExternalResult,serializeDelta} from '../w19/deltaStorage';

const make=(a:MemoryAuthority,v:6|7=7)=>new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{
 integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,
 techniqueMastery:true,athleteDevelopment:3,clubRevisit:true,economyPilot:true,incremental3:true,a633Career:2,premiumJourney:3,controlJourney:true,visionLongTerm:v});
it('marker7 fresh profile isolated; National and World unavailable without actual earned competition titles',async()=>{
 const a=new MemoryAuthority(),g=make(a),s=await g.open(1796800400000);
 expect(s.save.visionLongTermV1).toBe(7);expect(canStartRankedCup(s.save,'national')).toBe(false);expect(canStartRankedCup(s.save,'world')).toBe(false);
 expect(await g.write(s,{type:'ranked-cup-start',tier:'national'})).toBe('rejected');
 await expect(make(a,6).open()).rejects.toThrow();
});
it.skipIf(!process.env.PADEL_GENERATED_WORLD_CARRIER)('controlled genuine generated National/World court and signed deterministic settlement mechanism, no unearned event entitlement',async()=>{
 const raw=JSON.parse(readFileSync(process.env.PADEL_GENERATED_WORLD_CARRIER!,'utf8')).row.payload;
 const old=new MemoryAuthority();await old.adopt(CANDIDATE_SLOT,raw);
 const prior=await make(old,6).open(),a=new MemoryAuthority();
 await a.adopt(CANDIDATE_SLOT,encodeCandidate({...prior.save,visionLongTermV1:7}));
 const g=make(a),snap=await g.open();
 expect(snap.save.result).toEqual(prior.save.result);
 expect(canStartRankedCup(snap.save,'national')).toBe(false);expect(canStartRankedCup(snap.save,'world')).toBe(false);
 const s=snap.save.delta,rpg=snap.save.rpg!,week=23;
 for(const tier of ['national','world'] as const){
  const profile=generatedWorldRoster(snap.save.identity,week,tier)![0];
  expect(profile.authored).toBe(false);
  expect(await g.write(snap,{type:'prepare',args:[false,'balanced',undefined,false,profile.name,undefined,undefined,profile]} as never)).toBe('rejected');
  const prepared=prepareDeltaMatch(s,false,'balanced',undefined,false,profile.name,undefined,undefined,profile);
  expect(prepared.draft?.rivalName).toBe(profile.name);
  const locked=lockDeltaTactic(prepared,'balanced');
  const format=(tier==='national'?'cup-national-v1':'cup-world-v1') as 'cup-national-v1'|'cup-world-v1';
  const d={...locked,draft:{...locked.draft!,rankedCupEventV1:{format,ordinal:3,leg:0 as const,rivalId:profile.pairId},
    premiumJourneyV1:3 as const,primeSportV1:3 as const,heroMasteryV1:INTEGRATED_RPG_V5,staminaCareerV1:1 as const,a633CareerV1:2 as const,
    opponentPolicyV1:worldCourtPolicy(profile),courtSideV1:'right' as const}};
  // Correct existing integrated hero mark; no synthetic rank or reward.
  const persisted=deserializeDeltaWithExternalResult(serializeDelta({...d,last:null}),()=>true,true);
  expect(persisted).not.toBeNull();
  expect(admittedWorldCourtPair(d.draft,snap.save.identity)).toBe(true);
  expect(settleDeltaMatch(d,'balanced')).toBe(d);
  const setup=preparedLiveSetup(d,rpg)!;expect(setup).toBeTruthy();
  expect(setup.rivalName).toBe(profile.name);expect(setup.athletes.slice(2).map(x=>x.name)).toEqual(profile.name.split(' & '));
  expect(setup.athletes[2]!.permanent).toEqual(profile.axes);expect(setup.athletes[3]!.effective).toEqual(profile.axes);
  expect(setup.opponentPolicyV1).toEqual(worldCourtPolicy(profile));
  expect(validStaminaCareerSetup({...setup,worldCourtV1:{...profile,axes:{...profile.axes,power:profile.axes.power+1}}},CONVERGENCE_SCALE)).toBe(false);
  expect(validStaminaCareerSetup({...setup,rivalName:'Bruno & Alba'},CONVERGENCE_SCALE)).toBe(false);
  expect(validStaminaCareerSetup({...setup,rankedCupEventV1:{...setup.rankedCupEventV1!,format:'cup-v1'}},CONVERGENCE_SCALE)).toBe(false);
  const rec=new LiveMatchRecorder(setup,CONVERGENCE_SCALE),contacts=new Set<string>();
  while(!rec.finished){const p=rec.newPoint();while(!p.result&&rec.withinBudget(p))p.step(null);for(const e of p.events)if(e.kind==='stroke'&&(e.actor==='mia'||e.actor==='leo'))contacts.add(e.actor);rec.complete(p);}
  const record=rec.build();expect(record.kernelVersion).toBe(tier==='national'?D23_VISION_RANKED_NATIONAL_KERNEL:D23_VISION_RANKED_WORLD_KERNEL);
  expect([...contacts].sort()).toEqual(['leo','mia']);expect(verifyLiveRecord(record).ok).toBe(true);
  expect(verifyLiveRecord({...record,kernelVersion:tier==='national'?D23_VISION_RANKED_WORLD_KERNEL:D23_VISION_RANKED_NATIONAL_KERNEL}).ok).toBe(false);
  expect(verifyLiveRecord({...record,setup:{...record.setup,worldCourtV1:{...profile,rating:profile.rating+1}}}).ok).toBe(false);
  // Actual deterministic signed scoring engine mechanism; NOT a ranked result on this unqualified career.
  const after=settleWithLiveOutcome(d,record,record.outcome,rpg)!;expect(after).toBeTruthy();
  expect(after.matchSeq).toBe(s.matchSeq+1);expect(after.titles).toBe(s.titles);expect(after.localWins).toBe(s.localWins);
  expect(after.world?.rivals).toEqual(s.world?.rivals);
  expect(after.archive?.cases).toEqual(s.archive?.cases);
  expect(settleWithLiveOutcome(after,record,record.outcome,rpg)).toBeNull();
  if(record.outcome.winner==='near'){
   const next=lockDeltaTactic(prepareDeltaMatch(after,false,'balanced',undefined,false,profile.name,undefined,undefined,profile),'balanced');
   const repeated={...next,draft:{...next.draft!,rankedCupEventV1:{...d.draft.rankedCupEventV1,ordinal:4},premiumJourneyV1:3 as const,
     primeSportV1:3 as const,heroMasteryV1:INTEGRATED_RPG_V5,staminaCareerV1:1 as const,a633CareerV1:2 as const,
     opponentPolicyV1:worldCourtPolicy(profile),courtSideV1:'right' as const}};
   const repeatSetup=preparedLiveSetup(repeated,rpg)!;expect(repeatSetup).toBeTruthy();
   const repeat=new LiveMatchRecorder(repeatSetup,CONVERGENCE_SCALE);
   while(!repeat.finished){const p=repeat.newPoint();while(!p.result&&repeat.withinBudget(p))p.step(null);repeat.complete(p);}
   const repeatRecord=repeat.build(),settled=settleWithLiveOutcome(repeated,repeatRecord,repeatRecord.outcome,rpg)!;
   expect(verifyLiveRecord(repeatRecord).ok).toBe(true);expect(settled.archive?.cases).toEqual(after.archive?.cases);
   expect(settled.archive?.eligibility?.slice(-1)).toBe('0');
   expect(settled.archive?.ppHalf).toBe(after.archive?.ppHalf);
   expect(settled.titles).toBe(after.titles);expect(settled.localWins).toBe(after.localWins);
   expect(settled.worldCourtHistoryV1?.[profile.pairId]?.played).toBe(2);
  }
  expect(after.worldCourtHistoryV1).toEqual({[profile.pairId]:{played:1,won:Number(record.outcome.winner==='near')}});
  expect(deserializeDeltaWithExternalResult(serializeDelta(after),()=>true,true)).not.toBeNull();
  expect(await g.write(snap,{type:'checkpoint',checkpoint:rec.checkpoint(),finished:record})).toBe('rejected');
  expect((await g.open()).save.delta.matchSeq).toBe(s.matchSeq);
  if(process.env.PADEL_GENERATED_WORLD_EVIDENCE)process.stdout.write('WORLD_COURT_CONTROL '+JSON.stringify({tier,profile,farBuild:setupBuilds(setup,CONVERGENCE_SCALE).mia,record:record.matchId,outcome:record.outcome})+'\n');
 }
},300_000);
