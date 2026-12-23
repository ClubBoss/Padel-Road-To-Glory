// Deliberate one-pass witness on a retained, earned, exact Collection B career.
// No synthetic player outcomes, no eligibility migration, no opponent rerolls.
import {expect,it} from 'vitest';
import {readFileSync,writeFileSync} from 'node:fs';
import {MemoryAuthority} from '../liveSettlement/authority';
import {CandidateCareer,canStartRankedCup,canStartRankedWorld,type CandidateAction} from '../liveSettlement/candidateCareer';
import {CANDIDATE_SLOT} from '../liveSettlement/candidateSave';
import {incExtension} from '../incrementalV02/extension';
import {preparedLiveSetup,settleWithLiveOutcome} from '../liveSettlement/deltaAdapter';
import {LiveMatchRecorder,verifyLiveRecord} from '../liveSettlement/record';
import {CONVERGENCE_SCALE} from '../livePractice/sportingSetup';
import {rankedEventBinding,rankedWorldView} from './rankedWorld';
import {rankedCupBinding} from './rankedCup';

it.skipIf(!process.env.PADEL_RANKED_COLLECTION_B_CARRIER)('preserves the genuine earned B75 career through one league and one admitted next-tier attempt',async()=>{
 const input=JSON.parse(readFileSync(process.env.PADEL_RANKED_COLLECTION_B_CARRIER!,'utf8'));
 const a=new MemoryAuthority();await a.adopt(CANDIDATE_SLOT,input.row.payload);
 const make=()=>new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{
 integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,
 techniqueMastery:true,athleteDevelopment:3,clubRevisit:true,economyPilot:true,incremental3:true,a633Career:2,premiumJourney:3,controlJourney:true,
 visionLongTerm:7,rankedRosterPolicy:2,partnerGrowthV1:1,upgradeTarget:2});
 const g=make(),initial=await g.open();let s=initial;
 const claims=[...input.claims],legs:unknown[]=[];
 const act=async(action:CandidateAction)=>{expect(await g.write(s,action),action.type).toBe('applied');s=await g.open();};
 expect(initial.save.delta.matchSeq).toBe(75);
 expect(initial.save.delta.archive?.upgradeTargetV1).toBe(2);
 expect(initial.save.rankedWorldV1).toBeUndefined();
 expect(canStartRankedWorld(s.save)).toBe(true);
 expect(canStartRankedCup(s.save,'open',2)).toBe(false);
 const output=process.env.PADEL_RANKED_COLLECTION_B_OUTPUT;
 const emit=()=>{if(output)writeFileSync(output,JSON.stringify({row:s.row,claims}));};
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
   claims.push(await a.claim(record.slot));s=await make().open();emit();
   expect(s.save.delta.athlete.economy.cashCents).toBe(normal.athlete.economy.cashCents);
   expect(s.save.delta.archive?.cases).toEqual(normal.archive?.cases);
   legs.push({kernel:record.kernelVersion,rival:setup.rivalName,outcome:record.outcome,seq:s.save.delta.matchSeq,matchId:record.matchId});
 };
 await act({type:'ranked-world-start'});
 // Once committed, no wardrobe change may pass through the actual authority.
 expect(await g.write(s,{type:'equip',model:'1:racket:common'})).toBe('rejected');
 for(let leg=0;leg<2;leg++){
   const b=rankedEventBinding(s.save.rankedWorldV1)!;
   expect(b.leg).toBe(leg);
   await play({type:'prepare-ranked-world',ordinal:b.ordinal,leg:b.leg,plan:'balanced',courtSideV1:'right'});
 }
 expect(s.save.rankedWorldV1?.completed).toHaveLength(1);
 const league=rankedWorldView(s.save.rankedWorldV1,s.save.identity);
 const qualified=canStartRankedCup(s.save,'open',2);
 if(qualified){
   await act({type:'ranked-cup-start',tier:'open'});
   do{
     const b=rankedCupBinding(s.save.rankedCupV1)!;
     await play({type:'prepare-ranked-cup',ordinal:b.ordinal,leg:b.leg,plan:'balanced',courtSideV1:'right'});
   }while(s.save.rankedCupV1?.active);
 }
 expect(s.save.delta.matchSeq-initial.save.delta.matchSeq).toBe(claims.length-input.claims.length);
 expect(s.save.delta.titles).toBe(initial.save.delta.titles);
 const report={before:{seq:initial.save.delta.matchSeq,claims:input.claims.length},legs,league:league?.last,qualified,after:{seq:s.save.delta.matchSeq,claims:claims.length,open:canStartRankedCup(s.save,'open',2),regional:canStartRankedCup(s.save,'regional',2),national:canStartRankedCup(s.save,'national',2)}};
 if(process.env.PADEL_RANKED_COLLECTION_B_EVIDENCE)writeFileSync(process.env.PADEL_RANKED_COLLECTION_B_EVIDENCE,JSON.stringify(report,null,2));
 emit();console.log('RANKED_COLLECTION_B_ACTUAL',JSON.stringify(report));
},120_000);
