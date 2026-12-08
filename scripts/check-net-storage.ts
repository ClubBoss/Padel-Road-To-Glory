import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {createSportFirst} from '../src/experimental/v10g/sportFirst';
import {prepareDeltaMatch,lockDeltaTactic,settleDeltaMatch} from '../src/experimental/w19/deltaEngine';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
import type {SportingEngine} from '../src/core/match/causalRally';
const rows=[];
for(const engine of [undefined,'causal_v2','causal_v3'] as (SportingEngine|undefined)[]){
 for(let i=0;i<64;i++){
  const s=createSportFirst(1796600045000+i,true,true,engine??false);
  const t=performance.now(),draft=lockDeltaTactic(prepareDeltaMatch(s,false,'balanced'),'balanced'),elapsed=performance.now()-t;
  const raw=serializeDelta(draft),v=performance.now(),reloaded=deserializeDelta(raw),validation=performance.now()-v;
  assert.ok(reloaded);assert.deepEqual(reloaded.draft,draft.draft);
  const settled=settleDeltaMatch(reloaded,'balanced'),receipt=serializeDelta(settled);assert.deepEqual(deserializeDelta(receipt),settled);
  rows.push({engine:engine??'baseline',seed:i,prepareMs:elapsed,validateMs:validation,draftBytes:Buffer.byteLength(raw),receiptBytes:Buffer.byteLength(receipt),points:draft.draft!.choices.balanced.events.length});
 }
}
console.log(JSON.stringify(rows));
