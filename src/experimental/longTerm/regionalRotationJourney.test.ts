// One-pass draw witness from an earned Collection B Open champion, using disposable memory only.
// No synthetic player outcomes, no eligibility migration, no opponent rerolls.
import {expect,it} from 'vitest';
import {readFileSync,writeFileSync} from 'node:fs';
import {MemoryAuthority} from '../liveSettlement/authority';
import {CandidateCareer,type CandidateAction} from '../liveSettlement/candidateCareer';
import {CANDIDATE_SLOT,encodeCandidate} from '../liveSettlement/candidateSave';
import {incExtension} from '../incrementalV02/extension';
import {preparedLiveSetup,settleWithLiveOutcome} from '../liveSettlement/deltaAdapter';
import {LiveMatchRecorder,verifyLiveRecord} from '../liveSettlement/record';
import {CONVERGENCE_SCALE} from '../livePractice/sportingSetup';
import {rankedRegionalCupAccess,rankedCupBinding} from './rankedCup';
import {rankedEntryOpponent} from './rankedEntryPreparation';
import {actualRankedCycles} from './actualWorldRanking';

const make=(a:MemoryAuthority,rotate:boolean,service?:3|4)=>new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{
 integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,
 techniqueMastery:true,athleteDevelopment:3,clubRevisit:true,economyPilot:true,incremental3:true,a633Career:2,premiumJourney:3,controlJourney:true,
 visionLongTerm:7,rankedRosterPolicy:2,partnerGrowthV1:1,upgradeTarget:2,regionalRotationV1:rotate?1:undefined,manualServiceCareer:service});

it('isolates Regional rotation in both directions independently of service version',async()=>{
 for(const v of [undefined,3,4] as const){
  const a=new MemoryAuthority(),b=new MemoryAuthority(),x=await make(a,true,v).open(1796800400000),y=await make(b,false,v).open(1796800400000);
  expect(x.save.regionalRotationV1).toBe(1);expect(y.save.regionalRotationV1).toBeUndefined();
  expect(x.save.manualServiceCareerV1).toBe(v);
  await expect(make(a,false,v).open()).rejects.toThrow();await expect(make(b,true,v).open()).rejects.toThrow();
  expect(await make(a,false,v).reset(x.row.rev)).toBe('rejected');expect(await make(b,true,v).reset(y.row.rev)).toBe('rejected');
 }
});
it.skipIf(!process.env.PADEL_REGIONAL_ROTATION_B79)('rotates after one actually played edition, persists actual next opponent without a new claim or withdrawal reroll',async()=>{
 const input=JSON.parse(readFileSync(process.env.PADEL_REGIONAL_ROTATION_B79!,'utf8'));
 const a=new MemoryAuthority(),control=new MemoryAuthority();await control.adopt(CANDIDATE_SLOT,input.row.payload);
 const original=await make(control,false).open();expect(original.save.delta.matchSeq).toBe(79);
 expect(original.save.rankedCupV1!.completed.at(-1)!.legs.every(l=>l.won)).toBe(true);
 // Authenticated earned career cloned to disposable memory ONLY; no runtime migration.
 await a.adopt(CANDIDATE_SLOT,encodeCandidate({...original.save,regionalRotationV1:1}));
 const g=make(a,true),initial=await g.open();let s=initial;
 const claims=[...input.claims],legs:unknown[]=[];
 const act=async(action:CandidateAction)=>{expect(await g.write(s,action),action.type).toBe('applied');s=await make(a,true).open();};
 const access=(rotation?:1)=>rankedRegionalCupAccess(s.save.delta,s.save.rankedWorldV1,s.save.rankedCupV1,rotation);
 const first=access(1),baseline=access();if(!first.ready||!baseline.ready)throw Error('expected lawful Open champion');expect(first.roster).toEqual(baseline.roster);
 const play=async(action:CandidateAction)=>{
   await act(action);
   const setup=preparedLiveSetup(s.save.delta,s.save.rpg!)!;
   const rec=new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
   while(!rec.finished){const p=rec.newPoint();while(!p.result&&rec.withinBudget(p))p.step(null);rec.complete(p);}
   const record=rec.build();expect(verifyLiveRecord(record).ok).toBe(true);
   await act({type:'checkpoint',checkpoint:rec.checkpoint(),finished:record});
   const before=s.save.delta,normal=settleWithLiveOutcome(before,record,record.outcome,s.save.rpg)!;
   const reservation=s.save.reservation!;
   expect((await g.settle(record,reservation)).status).toBe('applied');
   expect((await g.settle(record,reservation)).status).toBe('duplicate');
   claims.push(await a.claim(record.slot));s=await make(a,true).open();
   expect(s.save.delta.athlete.economy.cashCents).toBe(normal.athlete.economy.cashCents);
   expect(s.save.delta.archive?.cases).toEqual(normal.archive?.cases);
   legs.push({kernel:record.kernelVersion,rival:setup.rivalName,outcome:record.outcome,seq:s.save.delta.matchSeq,matchId:record.matchId});
 };
 await act({type:'ranked-cup-start',tier:'regional'});
 expect(s.save.rankedCupV1!.active!.roster).toEqual(first.roster);
 do{const b=rankedCupBinding(s.save.rankedCupV1)!;
   await play({type:'prepare-ranked-cup',ordinal:b.ordinal,leg:b.leg,plan:'balanced',courtSideV1:'right'});
 }while(s.save.rankedCupV1?.active);
 const after=access(1);if(!after.ready)throw Error('expected second edition');
 const next=rankedEntryOpponent('regional',undefined,{regional:after});
 expect(next).not.toBe(first.roster[0].name);
 const finished=s.save.rankedCupV1!.completed, cycles=actualRankedCycles(s.save.rankedWorldV1,s.save.rankedCupV1,s.save.identity);
 if(process.env.PADEL_REGIONAL_ROTATION_OUTPUT)writeFileSync(process.env.PADEL_REGIONAL_ROTATION_OUTPUT,JSON.stringify({row:s.row,claims,qaOnly:'QA-only memory clone, genuinely completed Regional; no user migration.'}));
 await act({type:'ranked-cup-start',tier:'regional'});expect(s.save.rankedCupV1!.active!.roster).toEqual(after.roster);
 await act({type:'ranked-cup-cancel',ordinal:s.save.rankedCupV1!.active!.ordinal});expect(access(1)).toEqual(after);
 await act({type:'ranked-cup-start',tier:'regional'});
 const b=rankedCupBinding(s.save.rankedCupV1)!;await act({type:'prepare-ranked-cup',ordinal:b.ordinal,leg:b.leg,plan:'balanced',courtSideV1:'right'});
 const frozen=preparedLiveSetup(s.save.delta,s.save.rpg!)!;
 expect(frozen.rivalName).toBe(next);expect(frozen.rankedCupEventV1!.rivalId).toBe(after.roster[0].id);
 expect(s.save.rankedCupV1!.completed).toEqual(finished);expect(actualRankedCycles(s.save.rankedWorldV1,s.save.rankedCupV1,s.save.identity)).toEqual(cycles);
 expect((await make(control,false).open()).row.payload).toBe(input.row.payload);
 expect(s.save.delta.matchSeq-79).toBe(legs.length);expect(legs.length).toBe(claims.length-input.claims.length);
 if(process.env.PADEL_REGIONAL_ROTATION_EVIDENCE)writeFileSync(process.env.PADEL_REGIONAL_ROTATION_EVIDENCE,JSON.stringify({first:first.roster.map(p=>p.name),legs,second:after.roster.map(p=>p.name),reloaded:frozen.rivalName,marker:frozen.rankedCupEventV1,seq:s.save.delta.matchSeq,claimsAdded:legs.length,withdrawalReroll:false,extraRankingCredit:false,sourceUnchanged:true},null,2));
},120000);
