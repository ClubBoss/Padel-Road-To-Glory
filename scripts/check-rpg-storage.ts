import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {readFileSync} from 'node:fs';
import {createSportFirst} from '../src/experimental/v10g/sportFirst';
import {prepareDeltaMatch,lockDeltaTactic,settleDeltaMatch} from '../src/experimental/w19/deltaEngine';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
const rows=[];
const active=deserializeDelta(readFileSync(process.env.RPG_PREPARED_SAVE??'/tmp/mcxi-prepared-save.json','utf8'));assert.ok(active?.rpg?.active.length&&active.equipped);
for(const engine of ['causal_v3','causal_v4','active-fixture'] as const){
 for(let i=0;i<64;i++){
  const s=engine==='active-fixture'?active:createSportFirst(1796600045000+i,true,true,engine);
  const t=performance.now(),draft=lockDeltaTactic(prepareDeltaMatch(s,engine==='active-fixture','balanced'),'balanced'),elapsed=performance.now()-t;
  const raw=serializeDelta(draft),v=performance.now(),reloaded=deserializeDelta(raw),validation=performance.now()-v;
  assert.ok(reloaded);assert.deepEqual(reloaded.draft,draft.draft);
  const settled=settleDeltaMatch(reloaded,'balanced'),receipt=serializeDelta(settled);assert.equal(serializeDelta(deserializeDelta(receipt)!),receipt);
  rows.push({engine,seed:i,prepareMs:elapsed,validateMs:validation,draftBytes:Buffer.byteLength(raw),receiptBytes:Buffer.byteLength(receipt),points:draft.draft!.choices.balanced.events.length});
 }
}
console.log(JSON.stringify(rows));
