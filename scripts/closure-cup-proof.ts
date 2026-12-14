import { strict as assert } from 'node:assert';
import { createArchiveCareer } from '../src/experimental/v10g/sportFirst';
import { startHomeProgram } from '../src/experimental/v10c/development';
import { canPlayChampion, advanceDelta, improveDeltaAxis, lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch } from '../src/experimental/w19/deltaEngine';
import { archiveModel, equipArchiveModel } from '../src/experimental/bplus/archive';
import { CandidateCareer } from '../src/experimental/liveSettlement/candidateCareer';
import { CANDIDATE_SLOT, encodeCandidate, wrapCandidate } from '../src/experimental/liveSettlement/candidateSave';
import { MemoryAuthority } from '../src/experimental/liveSettlement/authority';
import { preparedLiveSetup } from '../src/experimental/liveSettlement/deltaAdapter';
import { LiveMatchRecorder } from '../src/experimental/liveSettlement/record';
import { CONVERGENCE_SCALE } from '../src/experimental/livePractice/sportingSetup';
import { playLiveSet } from '../src/experimental/liveSettlement/driver';
import { allocate, creditSet, freshRpg } from '../src/lib/legacies/progression';
import { cupAuthority, eligibleForCup } from '../src/experimental/convergenceCup/legaciesCup';
import { writeFileSync } from 'node:fs';
const source = new MemoryAuthority(), athlete = new CandidateCareer(source, true);
const seed = Number(process.argv[3] ?? 1796700008719);
let delta = createArchiveCareer(seed,'sport-stable'), rpg = freshRpg();
const axes = ['power','agility','control'] as const;
const total=(id: Parameters<typeof archiveModel>[0])=>Object.values(archiveModel(id).bonus).reduce((a,b)=>a+b,0);
for(let i=0;i<180&&!(delta.cleared===3&&canPlayChampion(delta));i++){
 const before=delta;
 const axis=[...axes].sort((a,b)=>delta.athlete.axes[a]-delta.athlete.axes[b])[0]!;
 delta=improveDeltaAxis(advanceDelta(startHomeProgram(delta,axis,true),delta.clockMs+300000),axis);
 delta=settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(delta,delta.cleared<3&&canPlayChampion(delta),'balanced'),'balanced'),'balanced');
 rpg=creditSet(rpg,{id:'quick:'+delta.matchSeq,won:delta.wins>before.wins});
 for(const id of delta.archive!.owned){
  const current=delta.archive!.equipped[archiveModel(id).slot];
  if(!current||total(id)>total(current))delta=equipArchiveModel(delta,id,delta.archive!.revision);
 }
}
assert.equal(delta.cleared,3);
for(let i=0;i<180;i++){
 const axis=[...axes].sort((a,b)=>delta.athlete.axes[a]-delta.athlete.axes[b])[0]!;
 delta=improveDeltaAxis(advanceDelta(startHomeProgram(delta,axis,true),delta.clockMs+300000),axis);
}
for(const axis of ['control','power','agility','endurance','control','power','agility','control'] as const)rpg=allocate(rpg,axis);
await source.adopt(CANDIDATE_SLOT,encodeCandidate({...wrapCandidate(delta),rpg}));
assert.equal(eligibleForCup((await athlete.open()).save,true),false);
let pre='';
for(let i=0;i<24;i++){
 const snap=await athlete.open();
 if (snap.save.delta.cleared===4)break;
 pre=snap.row.payload;
 const action=await athlete.writeSnapshot(snap,{type:'prepare',args:[canPlayChampion(snap.save.delta),'balanced']});
 if(action.status!=='applied')throw Error(action.status);
 const match=playLiveSet(preparedLiveSetup(action.snapshot.save.delta,snap.save.rpg)!,CONVERGENCE_SCALE,'idle');
 console.log('Live qualifying try',match.outcome.winner,delta.matchSeq+i,match.matchId);
 const settled=await athlete.settle(match,action.snapshot.save.reservation!);
 assert.equal(settled.status,'applied');
}
const applied=await athlete.open();
assert.equal(applied.save.delta.cleared,4);
assert.equal(eligibleForCup(applied.save,true),true);
if(process.argv[2])writeFileSync(process.argv[2],pre);
const db=new MemoryAuthority(), cup=await cupAuthority(db,source,true);
for(let i=0;i<12;i++){
 let v=await cup.open();
 while(v.opened instanceof LiveMatchRecorder){const rec=playLiveSet(v.opened.setup,v.opened.scale,'idle');v=await cup.append(v,{slot:rec.slot,setupDigest:rec.setupDigest,attempts:rec.attempts},rec);}
 console.log('Actual series',v.entry.season,v.entry.round,v.opened.sets);
 const race=await Promise.all([cup.settle(v),cup.settle(v)]);
 assert.deepEqual(race.map(r=>r.status),['applied','orphaned']);
 if((await cup.open()).entry.titles){if(process.argv[2])writeFileSync(process.argv[2],pre); break;}
}
assert.equal((await cup.open()).entry.titles,1);
