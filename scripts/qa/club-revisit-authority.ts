/** Read only authenticated QA reducer fixture, bind an explicit isolated copy to
 * a fresh in-memory authority. No file/saved career mutation or migration. */
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {incExtension} from '../../src/experimental/incrementalV02/extension';
import {MemoryAuthority} from '../../src/experimental/liveSettlement/authority';
import {CandidateCareer,type CandidateAction} from '../../src/experimental/liveSettlement/candidateCareer';
import {CANDIDATE_SLOT,decodeCandidate,encodeCandidate} from '../../src/experimental/liveSettlement/candidateSave';
import {preparedLiveSetup} from '../../src/experimental/liveSettlement/deltaAdapter';
import {LiveMatchRecorder,D23_CLUB_REVISIT_KERNEL,D23_UNIFIED_ALPHA_KERNEL,verifyLiveRecord} from '../../src/experimental/liveSettlement/record';
import {CONVERGENCE_SCALE} from '../../src/experimental/livePractice/sportingSetup';
import {eligibleClubRevisitPairs,veteranRevisitRival,clubRevisitProgress,appendClubRevisitWin} from '../../src/experimental/road8/clubRevisit';
import {lockDeltaTactic,prepareDeltaMatch,settleDeltaSportingScore} from '../../src/experimental/w19/deltaEngine';
import {d23RivalPolicyForOrdinaryLive} from '../../src/experimental/livePractice/d23RivalAdapter';
import {INTEGRATED_RPG_V5} from '../../src/experimental/livePractice/heroMasteryV1';
import {FRONTIERS} from '../../src/experimental/w181/idleBattlerEngine';
const path=process.argv[2];
if(!path)throw Error('Usage: node --import tsx scripts/qa/club-revisit-authority.ts <authenticated QA reducer fixture>');
const fixture=JSON.parse(readFileSync(path,'utf8')),raw=fixture.row.payload;
const original=decodeCandidate(raw,true,true,false,true,true,true,true,false,true,3);
assert(original&&original.delta.matchSeq===100&&original.delta.cleared===4&&fixture.claims.length===0);
const now=original.delta.clockMs;
const make=(a:MemoryAuthority,revisit:boolean)=>new CandidateCareer(a,true,true,incExtension('phase2-200',2),true,false,{
 integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,
 techniqueMastery:true,athleteDevelopment:3,clubRevisit:revisit,crownSeries:true,
});
const ordinaryStore=new MemoryAuthority();
await ordinaryStore.adopt(CANDIDATE_SLOT,raw);
await assert.rejects(make(ordinaryStore,true).open(now));
const a=new MemoryAuthority();
await a.adopt(CANDIDATE_SLOT,encodeCandidate({...original,clubRevisitV1:1}));
const g=make(a,true),s=await g.open(now);
await assert.rejects(make(a,false).open(now));
const options=eligibleClubRevisitPairs(s.save.delta);
const rival=options.find(x=>x.rival==='Lina & Hugo')!;
assert(rival&&s.save.delta.world?.rivals[rival.rival]?.played===1&&s.save.delta.world?.rivals[rival.rival]?.won===0);
const axis=veteranRevisitRival(rival.club,rival.rival)!.axes;
for(const p of FRONTIERS.at(-1)!.ordinaryRivals)for(const k of ['power','agility','control'] as const)assert(axis[k]>=p.axes[k]);
const prepare:CandidateAction={type:'prepare',args:[false,'balanced',undefined,false,rival.rival],postCrownLive:true,revisitClub:rival.club,courtSideV1:'left'};
assert.equal(await g.write(s,{...prepare,postCrownLive:undefined}),'rejected');
assert.equal(await g.write(s,{...prepare,revisitClub:99}),'rejected');
assert.equal(await g.write(s,{...prepare,args:[false,'balanced',undefined,false,'fake']}),'rejected');
assert.equal(await g.write(s,prepare),'applied');
const reserved=await g.open(now);
assert.equal(await g.write(reserved,{type:'canonical'}),'rejected');
const setup=preparedLiveSetup(reserved.save.delta,reserved.save.rpg!)!;
assert(setup?.clubRevisitV1&&setup.frontierIndex===FRONTIERS.length-1&&setup.rivalName===rival.rival);
const recorder=new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
while(!recorder.finished) {
 const p=recorder.newPoint();while(!p.result&&recorder.withinBudget(p))p.step(null);recorder.complete(p);
}
const record=recorder.build();
assert.equal(record.kernelVersion,D23_CLUB_REVISIT_KERNEL);
assert(verifyLiveRecord(record).ok);
assert.equal(verifyLiveRecord({...record,kernelVersion:D23_UNIFIED_ALPHA_KERNEL}).ok,false);
assert.equal(await g.write(reserved,{type:'checkpoint',checkpoint:recorder.checkpoint(),finished:record}),'applied');
const claims=await Promise.all([g.settle(record,reserved.save.reservation!),g.settle(record,reserved.save.reservation!)]);
assert.deepEqual(claims.map(c=>c.status).sort(),['applied','duplicate']);
const paid=await make(a,true).open(now),before=s.save.delta,after=paid.save.delta;
assert.deepEqual(paid.save.clubRevisitWins,[{club:rival.club,rival:rival.rival,seq:101,matchId:record.matchId}]);
assert.equal(clubRevisitProgress(after,paid.save.clubRevisitWins).completed,1);
assert.equal(clubRevisitProgress(before,s.save.clubRevisitWins).completed,0);
assert.equal(appendClubRevisitWin(paid.save.clubRevisitWins,before,after,record,'near'),paid.save.clubRevisitWins);
for(const bad of [[],[{...paid.save.clubRevisitWins![0],rival:'Mia & Leo'}],[...paid.save.clubRevisitWins!,...paid.save.clubRevisitWins!]]){
 assert.equal(decodeCandidate(encodeCandidate({...paid.save,clubRevisitWins:bad}),true,true,false,true,true,true,true,false,true,3,false,false,false,true),null);
}
assert.equal(decodeCandidate(encodeCandidate({...paid.save,clubRevisitWins:undefined}),true,true,false,true,true,true,true,false,true,3,false,false,false,true),null);
if(process.argv[3]){
 // Explicit path argument: save only disposable QA copy for controlled UI verification.
 writeFileSync(process.argv[3]+'.reserved.json',JSON.stringify({row:reserved.row,claims:[]}));
 const claim=await a.claim(record.slot);assert(claim?.state==='applied');
 writeFileSync(process.argv[3]+'.settled.json',JSON.stringify({row:paid.row,claims:[claim]}));
}
assert.equal(after.matchSeq,before.matchSeq+1);assert.equal(after.localWins,before.localWins);assert.equal(after.cleared,before.cleared);assert.equal(after.titles,before.titles);
assert.equal(after.world!.rivals[rival.rival]!.played,before.world!.rivals[rival.rival]!.played+1);
assert.deepEqual(after.arenaMedals,before.arenaMedals);assert.deepEqual(after.tour,before.tour);
assert.equal(paid.save.rpg?.earnedSets.filter(id=>id===record.matchId).length,1);
await assert.rejects(make(a,false).open(now));
assert.equal((await ordinaryStore.read(CANDIDATE_SLOT))!.payload,raw);
// Contract-only score projections on disposable reducer inputs; NOT played or
// claimed matches. Use the existing exact Arena consolation/eligibility law.
const loss=settleDeltaSportingScore(reserved.save.delta,{winner:'opponent_pair',finalScore:{...record.outcome.finalScore,setsWonPlayer:0,setsWonOpponent:1,gamesPlayer:2,gamesOpponent:4}});
assert.equal(loss.matchSeq,before.matchSeq+1);
assert.equal(loss.localWins,before.localWins);
assert.equal(loss.xp-before.xp,12);
assert.equal(loss.archive!.eligibility!.at(-1),'1');
const p=lockDeltaTactic(prepareDeltaMatch(after,false,'balanced',undefined,false,rival.rival,rival.club),'balanced');
assert(p.draft);
const rematch={...p,draft:{...p.draft,heroMasteryV1:INTEGRATED_RPG_V5,staminaCareerV1:1 as const,opponentPolicyV1:d23RivalPolicyForOrdinaryLive(p.draft,true)}};
const repeat=settleDeltaSportingScore(rematch,{winner:'player_pair',finalScore:record.outcome.finalScore});
assert.equal(repeat.matchSeq,after.matchSeq+1);
assert.equal(repeat.localWins,after.localWins);
assert.equal(repeat.archive!.eligibility!.at(-1),'0');
assert(repeat.xp-after.xp<24);
assert(repeat.athlete.economy.cashCents-after.athlete.economy.cashCents<after.athlete.economy.cashCents-before.athlete.economy.cashCents);
console.log(JSON.stringify({controlledRewardOnly:{contestedLoss:{cash:loss.athlete.economy.cashCents-before.athlete.economy.cashCents,xp:loss.xp-before.xp,eligible:loss.archive!.eligibility!.at(-1)},repeatWin:{cash:repeat.athlete.economy.cashCents-after.athlete.economy.cashCents,xp:repeat.xp-after.xp,eligible:repeat.archive!.eligibility!.at(-1)}}}));
console.log(JSON.stringify({fixture:before.matchSeq,rival,axis,matchId:record.matchId,outcome:record.outcome,
  cash:after.athlete.economy.cashCents-before.athlete.economy.cashCents,xp:after.xp-before.xp,ppHalf:after.archive!.ppHalf-before.archive!.ppHalf,
  localWins:[before.localWins,after.localWins],eligibility:[before.archive!.eligibility,after.archive!.eligibility],claims:claims.map(c=>c.status)},null,2));
