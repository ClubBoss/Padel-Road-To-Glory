/** Read-only attribution check on an already signed, authenticated record.
 * No new played set, no state or sporting changes. */
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {verifyLiveRecord} from '../../src/experimental/liveSettlement/record';
import {executionForSetup} from '../../src/experimental/livePractice/sportingSetup';
import {decisiveRallyContact,terminalErrorContact,pointFeedback} from '../../src/experimental/waveX3/playtestFeedback';
const saved=JSON.parse(fs.readFileSync(process.argv[2]!,'utf8'));
const record=JSON.parse(JSON.parse(saved.row.payload).payload).result.record;
const verified=verifyLiveRecord(record);assert(verified.ok);
const [mia,leo]=record.setup.rivalName.split(' & ');
const names={alex:record.setup.athletes[0].name,mateo:record.setup.athletes[1].name,mia,leo};
const context={ordinary:true,execution:executionForSetup(record.setup,record.scale),setup:record.setup,scale:record.scale};
const en=(a:string)=>a,ru=(_:string,b:string)=>b;
const examples=[];let errors=0,smashWalls=0,winners=0,oldGeneric=0;
for(const point of verified.points){
 const terminal=point.events.find(e=>e.kind==='point')?.terminal;
 const stroke=[...point.events].reverse().find(e=>e.kind==='stroke');
 const err=terminalErrorContact(point.result,terminal,stroke,context);
 const win=decisiveRallyContact(point.result,terminal,stroke,context);
 if(err){
  errors++;
  if(err.kind==='smash'&&point.result.reason==='direct_wall')smashWalls++;
  const prior=pointFeedback(point.result,terminal,undefined,names,record.setup.rivalName,en);
  const next=pointFeedback(point.result,terminal,undefined,names,record.setup.rivalName,en,false,win,err);
  assert.notEqual(prior.detail,next.detail);
  oldGeneric++;
  if(examples.length<5)examples.push({before:prior.detail,after:next.detail,ru:pointFeedback(point.result,terminal,undefined,names,record.setup.rivalName,ru,false,win,err).detail});
 }
 if(win)winners++;
}
console.log(JSON.stringify({matchId:record.matchId,points:verified.points.length,errors,smashWalls,winners,oldGeneric,examples},null,2));
