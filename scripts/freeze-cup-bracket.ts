import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { MemoryAuthority } from '../src/experimental/liveSettlement/authority';
import { CANDIDATE_SLOT } from '../src/experimental/liveSettlement/candidateSave';
import { cupAuthority } from '../src/experimental/convergenceCup/legaciesCup';
import { LiveMatchRecorder } from '../src/experimental/liveSettlement/record';
import { playLiveSet } from '../src/experimental/liveSettlement/driver';
const source = new MemoryAuthority(), db = new MemoryAuthority();
const original = await source.adopt(CANDIDATE_SLOT,readFileSync(process.argv[2]!, 'utf8'));
const cup = await cupAuthority(db,source,true,true);
for(let i=0;i<16;i++){
 let v = await cup.open();
 const pre=v;
 v=await cup.choose(v,'net_pressure');
 await assert.rejects(cup.choose(v,'balanced'), /plan locked/);
 await assert.rejects(cup.choose(pre,'balanced'), /stale/);
 const { season,round } = v.entry;
 while(v.opened instanceof LiveMatchRecorder){
  const rec=playLiveSet(v.opened.setup,v.opened.scale,'idle');
  v=await cup.append(v,{slot:rec.slot,setupDigest:rec.setupDigest,attempts:rec.attempts},rec);
 }
 console.log(season,round,v.opened.sets,v.opened.matchId);
 assert.deepEqual((await Promise.all([cup.settle(v),cup.settle(v)])).map(x=>x.status),['applied','orphaned']);
 const reopened=await (await cupAuthority(db,source,true,true)).open();
 if(reopened.entry.titles) { assert.equal(reopened.entry.titles,1);console.log('offline test memory trophy',reopened.entry.last?.matchId);break;}
}
assert.equal((await cup.open()).entry.titles,1);
assert.deepEqual(await source.read(CANDIDATE_SLOT),original);
