/** Uses a prefix of an existing signed, authenticated set; never starts a new
 * set or writes player state. Existing replay already supplies the observed
 * contacts needed to restore the truthful first-later-rally readout. */
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {LiveMatchRecorder,type LiveMatchRecord} from '../../src/experimental/liveSettlement/record';
import {restoreCheckpoint} from '../../src/experimental/liveSettlement/isolation';
import {phaseContactEvidence} from '../../src/experimental/livePractice/sportingAgency';
import type {PracticePoint} from '../../src/experimental/livePractice/simulation';
const data=JSON.parse(fs.readFileSync(process.argv[2]!,'utf8'));
const record:LiveMatchRecord=JSON.parse(JSON.parse(data.row.payload).payload).result.record;
assert(record.changeover);
const base=new LiveMatchRecorder(record.setup,record.scale).checkpoint();
const boundary=record.changeover.afterAttempt;
const checkpoint=(n:number)=>({...base,attempts:record.attempts.slice(0,n),changeover:record.changeover});
const changed=checkpoint(boundary),before:PracticePoint[]=[];
assert(restoreCheckpoint(changed,record.setup,record.scale,{observeFirstGamePoint:()=>{},observeFirstChangedContact:p=>before.push(p)}));assert.equal(before.length,0);
const first=checkpoint(boundary+2),later=checkpoint(boundary+4),initial:PracticePoint[]=[],restored:PracticePoint[]=[];
const one=restoreCheckpoint(first,record.setup,record.scale,{observeFirstGamePoint:()=>{},observeFirstChangedContact:p=>initial.push(p)});
const two=restoreCheckpoint(later,record.setup,record.scale,{observeFirstGamePoint:()=>{},observeFirstChangedContact:p=>restored.push(p)});
assert(one&&two&&initial.length===1&&restored.length===1);
assert.deepEqual(initial[0]!.events,restored[0]!.events);
assert.deepEqual(one.checkpoint(),first);assert.deepEqual(two.checkpoint(),later);
const normal=restoreCheckpoint(later,record.setup,record.scale)!;
assert.deepEqual(normal.next(),two.next());
const actual=record.attempts[later.attempts.length]!.spec;assert.deepEqual(two.next().spec,actual);
const evidence=phaseContactEvidence([restored[0]!]);
assert(evidence.contacts>0);
console.log(JSON.stringify({matchId:record.matchId,plan:record.changeover.plan,boundary,firstPrefix:first.attempts.length,laterPrefix:later.attempts.length,evidence,next:two.next().spec,style:two.next().styles,checkpointUnchanged:true,observerIdentical:true},null,2));
