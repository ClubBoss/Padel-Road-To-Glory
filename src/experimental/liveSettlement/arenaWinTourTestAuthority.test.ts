import { expect,it } from 'vitest';
import { careerOptions } from '../../../scripts/economy-pilot/playable';
import { incExtension } from '../incrementalV02/extension';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { careerFiles, type FoundCareer } from './careerFile';
import { ARENA_WIN_TOUR_TEST_DB_SUFFIX,ARENA_WIN_TOUR_TEST_BACKUP_KIND,arenaWinTourTestRoute,mantelSeenKey } from '../careerWorld/arenaWinTourTest';
import { careerNoteKey } from '../careerWorld/careerChoice';
import { returnSnapshotKey } from '../waveX2/returnSummary';
import { preparedLiveSetup } from './deltaAdapter';
import { LiveMatchRecorder } from './record';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { writeFileSync,readFileSync } from 'node:fs';
const make=(a:MemoryAuthority,pool:false|7|8,trial=false,streak=false,rival=false,rewards=false,law=false)=>new CandidateCareer(a,true,true,
 incExtension('phase2-200',2,'rpg3',true,true,true,trial,!trial,streak,!trial&&!streak,rival,!trial&&!streak&&!rival,!trial&&!streak&&!rival),true,false,{
 ...careerOptions,economyPilot:true,incremental3:true,upgradeTarget:2,a633Career:2,clubRevisit:true,premiumJourney:3,controlJourney:true,visionLongTerm:7,rankedRosterPolicy:2,partnerGrowthV1:1,
 unifiedPremiumTestV1:1,unifiedCareerWorldV1:1,club4ChangeoverV1:1,racketRolesV1:1,rarityOverlapV1:1,worldDrawV1:1,regionalRotationV1:1,manualServiceCareer:6,...(!trial?{clubSeasonV1:1 as const}:{}),
 ...(pool===8?{rarityPoolFreshV1:1 as const,...(rewards?{taskRewardsFreshV1:1 as const,sportMasteryFreshV1:1 as const,...(law?{arenaWinTourTestV1:1 as const}:{})}:{})}:pool===7?{rarityPoolV1:7 as const}:{})
 });
const start=Date.UTC(2026,11,28,8);
const box=()=>{const map=new Map<string,string>();return {map,get length(){return map.size;},key:(i:number)=>[...map.keys()][i]??null,getItem:(k:string)=>map.get(k)??null,setItem:(k:string,v:string)=>{map.set(k,v);},removeItem:(k:string)=>{map.delete(k);}};};
async function phone(test:boolean,born=start,pool:false|7|8=8){
 const auth=new MemoryAuthority(),career=make(auth,pool,false,false,false,true,test),store=box();
 const s=await career.open(born);
 const files=careerFiles(career,'ordinary'+(test?ARENA_WIN_TOUR_TEST_DB_SUFFIX:''),'arena-win-tour-proof',(_known,apply)=>apply(),()=>store);
 return {auth,career,store,s,files};
}
it('only newly created isolated V7 has mark; own reader accepts, opposite and special readers reject',async()=>{
 const normal=await phone(false),test=await phone(true),legacy=await phone(false,start,false),other=await phone(false,start,7);
 expect(test.s.save.delta.archive?.arenaWinTourTestV1).toBe(1);
 const {arenaWinTourTestV1,...testArchive}=test.s.save.delta.archive!;
 expect(testArchive).toEqual(normal.s.save.delta.archive);
 expect(arenaWinTourTestV1).toBe(1);
 expect(normal.career.readForeign(normal.s.row.payload)).not.toBeNull();
 expect(test.career.readForeign(test.s.row.payload)).not.toBeNull();
 for(const old of [normal,legacy,other]) {
  expect(old.career.readForeign(test.s.row.payload)).toBeNull();
  expect(test.career.readForeign(old.s.row.payload)).toBeNull();
  expect((await old.career.restore(old.s.row.rev,test.s.row.payload)).ok).toBe(false);
  expect((await test.career.restore(test.s.row.rev,old.s.row.payload)).ok).toBe(false);
  expect((await old.career.readStored())?.payload).toBe(old.s.row.payload);
 }
 expect((await test.career.readStored())?.payload).toBe(test.s.row.payload);
});
it('backup identity, header forgery, restore and presentation notes are reciprocally isolated',async()=>{
 const normal=await phone(false),test=await phone(true),other=await phone(true,start+1000);
 const key='padel_rtg_career_world_side_v1';
 normal.store.setItem(careerNoteKey(key,false,0,false,false),JSON.stringify({id:start,side:'left'}));
 test.store.setItem(careerNoteKey(key,false,0,false,true),JSON.stringify({id:start,side:'right'}));
 test.store.setItem(mantelSeenKey(start,true),'test-mantel');
 test.store.setItem(mantelSeenKey(start,false),'ordinary-mantel');
 const mainFile=await normal.files.save(),testFile=await test.files.save();
 expect(testFile.name).toMatch(/^padel-arena-win-tour-test-v1-/);
 expect(JSON.parse(testFile.text).kind).toBe(ARENA_WIN_TOUR_TEST_BACKUP_KIND);
 expect(JSON.parse(testFile.text).notes).toEqual({[careerNoteKey(key,false,0,false,true)]:JSON.stringify({id:start,side:'right'}),[mantelSeenKey(start,true)]:'test-mantel'});
 expect(normal.files.read(testFile.text)).toEqual({problem:'foreign'});
 expect(test.files.read(mainFile.text)).toEqual({problem:'foreign'});
 expect(normal.files.read(JSON.stringify({...JSON.parse(testFile.text),kind:'padel-career'}))).toEqual({problem:'version'});
 expect(test.files.read(JSON.stringify({...JSON.parse(mainFile.text),kind:ARENA_WIN_TOUR_TEST_BACKUP_KIND}))).toEqual({problem:'version'});
 expect(await normal.files.restore(test.files.read(testFile.text) as FoundCareer)).toBe(false);
 expect(await test.files.restore(normal.files.read(mainFile.text) as FoundCareer)).toBe(false);
 expect(await other.files.restore(other.files.read(testFile.text) as FoundCareer)).toBe(true);
 expect((await other.career.readStored())?.payload).toBe(test.s.row.payload);
 expect((await normal.career.readStored())?.payload).toBe(normal.s.row.payload);
 expect((await test.career.readStored())?.payload).toBe(test.s.row.payload);
 expect(returnSnapshotKey(String(start),'seen',true)).not.toBe(returnSnapshotKey(String(start),'seen',false));
 expect(arenaWinTourTestRoute(new URLSearchParams('arenaWinTourTest=1'),['https:','','game.example'].join('/'))).toBe(false);
 expect(arenaWinTourTestRoute(new URLSearchParams('arenaWinTourTest=1'),['http:','','127.0.0.1'].join('/'))).toBe(true);
});
it('genuinely settled isolated signed set remains isolated after reload/duplicate; exact archived witness stays ordinary',async()=>{
 const test=await phone(true),normal=await phone(false);
 const ready=await test.career.writeSnapshot(test.s,{type:'prepare',args:[false,'balanced',undefined,false]},start);
 expect(ready.status).toBe('applied');if(ready.status!=='applied')throw Error('prepare');
 const setup=preparedLiveSetup(ready.snapshot.save.delta,ready.snapshot.save.rpg)!;
 const r=new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
 while(!r.finished){const p=r.newPoint();while(!p.result&&r.withinBudget(p))p.step(null,null);r.complete(p);}
 const record=r.build(),reservation=ready.snapshot.save.reservation!;
 expect(await test.career.write(ready.snapshot,{type:'checkpoint',checkpoint:r.checkpoint(),finished:record})).toBe('applied');
 expect((await test.career.settle(record,reservation,start)).status).toBe('applied');
 const settled=await test.career.open();
 expect(settled.save.delta.archive?.arenaWinTourTestV1).toBe(1);
 expect(test.career.readForeign(settled.row.payload)).not.toBeNull();
 expect(normal.career.readForeign(settled.row.payload)).toBeNull();
 expect((await test.career.settle(record,reservation,start)).status).not.toBe('applied');
 expect((await test.career.open()).row.payload).toBe(settled.row.payload);
 if(process.env.PADEL_W56_ORDINARY_WITNESS){
  const raw=JSON.parse(readFileSync(process.env.PADEL_W56_ORDINARY_WITNESS,'utf8')).row.payload as string;
  expect(normal.career.readForeign(raw)).not.toBeNull();
  expect(test.career.readForeign(raw)).toBeNull();
 }
 const claim=await test.auth.claim(record.slot);expect(claim?.state).toBe('applied');
 if(process.env.PADEL_W61_WIN_PROOF)writeFileSync(process.env.PADEL_W61_WIN_PROOF,JSON.stringify({row:settled.row,claims:[claim],backup:(await test.files.save()).text}));
},30000);

import { canPlayChampion, deltaTourAllowedPlans, startDeltaTour, settleDeltaSportingScore, lockDeltaTactic, prepareDeltaMatch, type DeltaState, type DeltaArenaEvent } from '../w19/deltaEngine';
import { clubReadiness, stageReady } from '../livingHome/demands';
import { deserializeDeltaWithExternalResult,serializeDelta } from '../w19/deltaStorage';
import { settledHistory } from './settledHistory';
import { settleWithLiveOutcome } from './deltaAdapter';

it('rating gate still required; only TEST removes body and equipment admission',async()=>{
 const a=(await phone(false)).s.save.delta,b=(await phone(true)).s.save.delta;
 expect(clubReadiness(a)?.ready).toBe(false);
 const qualify=(d:DeltaState)=>({...d,localWins:2,clubRatingV1:{...d.clubRatingV1!,points:8,open:true}});
 expect(canPlayChampion(qualify(a))).toBe(false);
 expect(canPlayChampion(qualify(b))).toBe(true);
 expect(canPlayChampion({...b,localWins:2})).toBe(false);
 expect(canPlayChampion({...qualify(b),localWins:1})).toBe(false);
 expect(stageReady(a,'open')).toBe(false);
 expect(stageReady(b,'open')).toBe(true);
});
/** Controlled transition matrix: no fabricated career carrier, result, claim or retention inference. */
it('winning counts with any tactic in both formats, actual tournament loss drops run and resets qualification',async()=>{
 const fresh=(await phone(true)).s.save.delta;
 const crown:DeltaState={...fresh,cleared:4,titles:7,localWins:2,arenaMedals:['glass','overhead','precision']};
 const score=(s:DeltaState,event:DeltaArenaEvent,won:boolean,mastered=false)=>{
  const d=lockDeltaTactic(prepareDeltaMatch(s,true,'balanced',event,Boolean(s.tour?.active?.elite)),'balanced');
  expect(d.draft?.arenaEvent).toBe(event);
  const draft:DeltaState={...d,draft:{...d.draft!,lateLiveV1:1}};
  return settleDeltaSportingScore(draft,{winner:won?'player_pair':'opponent_pair',finalScore:{...draft.draft!.choices.balanced.finalScore,gamesPlayer:won?3:1,gamesOpponent:won?1:3}},mastered);
 };
 for(const format of ['styles','mastery'] as const){
  const started=startDeltaTour(crown,format);
  expect(started.tour?.active?.rounds).toEqual([]);
  const one=score(started,'glass',true);
  expect(one.tour?.active?.rounds).toHaveLength(1);
  expect(one.localWins).toBe(0);
  expect(canPlayChampion(one)).toBe(false);
  expect(deltaTourAllowedPlans(one.tour!,'overhead',true)).toEqual(['balanced','net_pressure','patient_defense']);
  const qualified={...one,localWins:2};
  const lost=score(qualified,'overhead',false);
  expect(lost.tour?.active).toBeUndefined();
  expect(lost.tour?.completed).toEqual({styles:0,mastery:0});
  expect(lost.localWins).toBe(0);
  expect(canPlayChampion(lost)).toBe(false);
  const enterAgain=startDeltaTour(lost,format);
  expect(enterAgain.tour?.active?.rounds).toEqual([]);
  const two=score(qualified,'overhead',true);
  expect(two.tour?.active?.rounds).toHaveLength(2);
  const three=score({...two,localWins:2},'precision',true);
  expect(three.tour?.active).toBeUndefined();
  expect(three.tour?.completed[format]).toBe(1);
  expect(three.tour?.latest?.regular?.[format]?.rounds.map(r=>r.tactic)).toEqual(['balanced','balanced','balanced']);
  expect(three.arenaMastery).toBeUndefined();
 }
},30000);
const recordedDir=process.env.PADEL_W61_RECORDED_PAIR;
it.runIf(Boolean(recordedDir))('replays genuine archived ordinary set55 loss and set100 uncredited win against controlled TEST transition only; no new carrier',async()=>{
 const game=await phone(false),test=await phone(true);
 for(const seq of [55,100]){
  const source=JSON.parse(readFileSync(recordedDir+'/ordinary'+seq+'.json','utf8'));
  const old=game.career.readForeign(source.row.payload);
  expect(old).not.toBeNull();expect(test.career.readForeign(source.row.payload)).toBeNull();
  const result=old!.result;
  if(result?.source!=='live')throw Error('not a live receipt');
  const before=deserializeDeltaWithExternalResult(result.preparation,d=>Boolean(preparedLiveSetup(d,result.preparationRpg)),true)!;
  const replay=settledHistory(result.record);
  expect(replay.ok).toBe(true);if(!replay.ok)throw Error('record replay');
  const observed=settleWithLiveOutcome(before,result.record,replay.outcome,result.preparationRpg,replay.objectives)!;
  expect(observed.tour).toEqual(old!.delta.tour);
  const projected:DeltaState={...before,archive:{...before.archive!,arenaWinTourTestV1:1,sportMasteryEnrolledV1:1}};
  const next=settleWithLiveOutcome(projected,result.record,replay.outcome,result.preparationRpg,replay.objectives)!;
  expect(next.matchSeq).toBe(seq);
  expect(next.xp).toBe(observed.xp);expect(next.athlete.economy.cashCents).toBe(observed.athlete.economy.cashCents);
  if(seq===55){expect(next.tour?.active).toBeUndefined();expect(next.localWins).toBe(0);expect(next.archive!.cases).toEqual(observed.archive!.cases);}
  else{expect(next.tour?.active?.rounds.length).toBe(before.tour!.active!.rounds.length+1);expect(next.tour?.active?.rounds.at(-1)?.event).toBe('overhead');expect(next.localWins).toBe(0);}
  const roundTrip=deserializeDeltaWithExternalResult(serializeDelta(next),()=>true,true);
  expect(roundTrip?.tour).toEqual(next.tour);
 }
},30000);
