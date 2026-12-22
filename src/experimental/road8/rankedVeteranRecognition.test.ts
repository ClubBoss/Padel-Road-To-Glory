import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {MemoryAuthority} from '../liveSettlement/authority';
import {CandidateCareer} from '../liveSettlement/candidateCareer';
import {CANDIDATE_SLOT} from '../liveSettlement/candidateSave';
import {incExtension} from '../incrementalV02/extension';
import {preparedLiveSetup,settleWithLiveOutcome} from '../liveSettlement/deltaAdapter';
import {D23_VISION_PRIME_ENDURANCE_KERNEL,D23_VISION_RANKED_CUP_KERNEL,LiveMatchRecorder,verifyLiveRecord} from '../liveSettlement/record';
import {CONVERGENCE_SCALE,validStaminaCareerSetup} from '../livePractice/sportingSetup';
import {appendClubRevisitWin,eligibleClubRevisitPairs,validClubRevisitWins} from './clubRevisit';
import {authoredRivalPair} from '../livePractice/npcSportingIdentity';

const make=(a:MemoryAuthority)=>new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{
 integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,
 techniqueMastery:true,athleteDevelopment:3,clubRevisit:true,economyPilot:true,incremental3:true,a633Career:2,premiumJourney:3,controlJourney:true,visionLongTerm:6});
const play=(rec:LiveMatchRecorder)=>{while(!rec.finished){const p=rec.newPoint();while(!p.result&&rec.withinBudget(p))p.step(null);rec.complete(p);}return rec.build();};

it.skipIf(!process.env.PADEL_CUP_VETERAN_CARRIER)('actual earned veteran Live recognition, exact signed Cup final mechanism without fabricated tournament',async()=>{
 const raw=JSON.parse(readFileSync(process.env.PADEL_CUP_VETERAN_CARRIER!,'utf8')).row.payload;
 const a=new MemoryAuthority();await a.adopt(CANDIDATE_SLOT,raw);
 const g=make(a),s=await g.open(),p=eligibleClubRevisitPairs(s.save.delta).find(p=>!s.save.clubRevisitWins?.some(w=>w.rival===p.rival))!;
 expect(p).toBeDefined();
 expect(await g.write(s,{type:'prepare',args:[false,'balanced',undefined,false,p.rival],postCrownLive:true,revisitClub:p.club,courtSideV1:'right'})).toBe('applied');
 const reserved=await g.open(),setup=preparedLiveSetup(reserved.save.delta,reserved.save.rpg!)!;
 const rec=new LiveMatchRecorder(setup,CONVERGENCE_SCALE),record=play(rec);
 expect(record.kernelVersion).toBe(D23_VISION_PRIME_ENDURANCE_KERNEL);
 expect(verifyLiveRecord(record).ok).toBe(true);
 const before=reserved.save.delta,after=settleWithLiveOutcome(before,record,record.outcome,reserved.save.rpg)!;
 const recognized=appendClubRevisitWin(s.save.clubRevisitWins,before,after,record,record.outcome.winner);
 // Identical frozen court and natural play, but a separate controlled signed Cup final marker; no standings or claim are awarded.
 const pairId=authoredRivalPair(p.rival)![0].pairId;
 const cupMark={format:'cup-v1' as const,ordinal:1,leg:1 as const,rivalId:pairId};
 const cupDelta={...reserved.save.delta,draft:{...reserved.save.delta.draft!,rankedCupEventV1:cupMark}};
 const cupSetup=preparedLiveSetup(cupDelta,reserved.save.rpg!)!;
 expect(validStaminaCareerSetup(cupSetup,CONVERGENCE_SCALE)).toBe(true);
 const cupRec=new LiveMatchRecorder(cupSetup,CONVERGENCE_SCALE),cup=play(cupRec);
 expect(cup.kernelVersion).toBe(D23_VISION_RANKED_CUP_KERNEL);
 expect(verifyLiveRecord(cup).ok).toBe(true);
 expect(cup.outcome).toEqual(record.outcome);expect(cup.attempts).toEqual(record.attempts);
 expect(await g.write(reserved,{type:'checkpoint',checkpoint:cupRec.checkpoint(),finished:cup})).toBe('rejected');
 const cupAfter=settleWithLiveOutcome(cupDelta,cup,cup.outcome,reserved.save.rpg)!;
 const cupRecognized=appendClubRevisitWin(s.save.clubRevisitWins,cupDelta,cupAfter,cup,cup.outcome.winner);
 if(record.outcome.winner==='near'){
   expect(recognized?.at(-1)).toEqual({club:p.club,rival:p.rival,seq:record.setup.seq,matchId:record.matchId});
   expect(cupRecognized?.at(-1)).toEqual({club:p.club,rival:p.rival,seq:cup.setup.seq,matchId:cup.matchId});
   expect(validClubRevisitWins(cupRecognized,cupAfter,[...reserved.save.rpg!.earnedSets,cup.matchId],cup)).toBe(true);
   expect(appendClubRevisitWin(s.save.clubRevisitWins,cupDelta,cupAfter,{...cup,kernelVersion:'live-kernel-d23-unapproved'},'near')).toEqual(s.save.clubRevisitWins);
 }else{
   expect(recognized).toEqual(s.save.clubRevisitWins);expect(cupRecognized).toEqual(s.save.clubRevisitWins);
 }
 expect(await g.write(reserved,{type:'checkpoint',checkpoint:rec.checkpoint(),finished:record})).toBe('applied');
 const finished=await g.open(),claims=await Promise.all([g.settle(record,finished.save.reservation!),g.settle(record,finished.save.reservation!)]);
 expect(claims.map(c=>c.status).sort()).toEqual(['applied','duplicate']);
 const reloaded=await make(a).open();
 expect(reloaded.save.clubRevisitWins).toEqual(recognized);
 expect(reloaded.save.delta.matchSeq).toBe(s.save.delta.matchSeq+1);
 expect(reloaded.save.rankedCupV1).toEqual(s.save.rankedCupV1);
 if(process.env.PADEL_CUP_VETERAN_EVIDENCE)process.stdout.write('VETERAN_ACTUAL '+JSON.stringify({rival:p.rival,club:p.club,record:record.matchId,outcome:record.outcome,recognized:recognized?.at(-1),cupRecord:cup.matchId,cupRecognition:cupRecognized?.at(-1)})+'\n');
});
