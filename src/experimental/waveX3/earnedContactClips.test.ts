import {expect,it,vi} from 'vitest';
import type {PracticeEvent} from '../livePractice/simulation';
import {courtContactClips} from './courtContactClips';

const hit: Extract<PracticeEvent,{kind:'stroke'}>={kind:'stroke',tick:20,actor:'alex',action:'volley_fh',x:1,y:1,z:2,
  reach:0.5,offGlass:false,speed:14,stretch:0.3,incoming:15};
const floor: Extract<PracticeEvent,{kind:'surface'}>={kind:'surface',surface:'floor',team:'far',tick:35,x:2,y:0,z:-3};
const rush={...hit,tendency:'net_attacker' as const};
const angle={...hit,softAngle:{fromDepth:4,toDepth:3}};
const reply={...hit,actor:'leo' as const,tick:42};
const point=(events:PracticeEvent[])=>({events});

it('finds the actual usable Net Rush and Soft Angle movements independently of the most recent generic clips',()=>{
  const sample=vi.fn(()=>new Map());
  const clips=courtContactClips([point([rush,floor,reply]),point([angle,floor,reply]),point([hit,floor,reply])],sample,true);
  expect(clips.map(c=>[c.kind,c.point])).toEqual([['net',3],['rush',1],['angle',2]]);
  const air=clips[1]!,water=clips[2]!;
  expect(air.steps[air.focus]).toEqual(rush);
  expect(water.steps[water.focus]).toEqual(angle);
  expect(air.steps[air.focus+1]).toEqual(floor);
  expect(air.steps[air.focus+2]).toEqual(reply);
  expect(sample).toHaveBeenCalledTimes(3);
});

it('does not call a missed shot or equipment alone an actual technique contact',()=>{
  const miss={...floor,surface:'net' as const};
  const cases=[point([rush,miss,reply]),point([{...angle,actor:'mateo'},floor]),point([hit,floor]),
    point([{...rush,incoming:0},floor]),point([{...angle,incoming:0},floor])];
  expect(courtContactClips(cases,undefined,true).filter(c=>c.kind==='rush'||c.kind==='angle')).toEqual([]);
  expect(courtContactClips([point([rush,floor])]).some(c=>c.kind==='rush')).toBe(false);
});

it('samples a point with several clips once, retaining the actual first opponent interception',()=>{
  const sample=vi.fn(()=>new Map());
  const video=courtContactClips([point([rush,reply])],sample,true);
  expect(video.map(x=>x.kind)).toEqual(['net','rush']);
  expect(video[1]?.steps[video[1].focus+1]).toEqual(reply);
  expect(sample).toHaveBeenCalledTimes(1);
});

import {stageSetup} from '../livePractice/careerSetup';
import type {TechniqueIdV1} from '../athleteMastery9/techniqueRegistryV1';

const versionedSetup=(...ids:TechniqueIdV1[])=>({...stageSetup('intermediate').setup,
  techniqueLoadoutV1:{profile:'ordinary-techniques-v1' as const,active:ids.sort().map(id=>({id,tier:1 as const}))}});
const versioned=(id:TechniqueIdV1)=>({...hit,technique:id});
it.each([
  ['flat_drive','drive'],['glass_counter','counter'],['overhead_finish','finish'],['net_rush','rush'],['soft_angle','angle'],
] as const)('shows actual %s only from the validated frozen loadout', (id,kind)=>{
  const setup=versionedSetup(id);
  const shot=versioned(id);
  const glass={...floor,tick:40,surface:'glass' as const};
  const events=[shot,floor,glass,reply];
  const clips=courtContactClips([point(events)],undefined,true,setup,false);
  expect(clips).toHaveLength(1);
  expect(clips[0]).toMatchObject({kind,technique:id,steps:events,focus:0});
  expect(courtContactClips([point(events)],undefined,true,versionedSetup(),false)).toEqual([]);
  expect(courtContactClips([point(events)],undefined,true,undefined,false)).toEqual([]);
  expect(courtContactClips([point([{...shot,actor:'mateo'},floor])],undefined,true,setup,false)).toEqual([]);
  expect(courtContactClips([point([{...shot,requested:'pressure'},floor])],undefined,true,setup,false)).toEqual([]);
});

it.each([
  ['reset_lob','reset','lob'],['patient_bandeja','patient','bandeja'],
] as const)('keeps a witnessed %s in the admitted second catalogue review', (id,kind,action)=>{
  const setup={...versionedSetup(id),techniqueLoadoutV1:{profile:'ordinary-techniques-v2' as const,active:[{id,tier:1 as const}]}};
  const shot={...versioned(id),action};
  const events=[shot,floor,reply];
  const clips=courtContactClips([point(events)],undefined,true,setup,false);
  expect(clips).toEqual([{kind,technique:id,point:1,steps:events,focus:0,terminal:undefined}]);
  // A historically closed catalogue or unequipped id cannot authorize the cue.
  expect(courtContactClips([point(events)],undefined,true,versionedSetup(id),false)).toEqual([]);
  expect(courtContactClips([point(events)],undefined,true,{...setup,techniqueLoadoutV1:{...setup.techniqueLoadoutV1,active:[]}},false)).toEqual([]);
  expect(courtContactClips([point([{...shot,actor:'mateo'},floor,reply])],undefined,true,setup,false)).toEqual([]);
  expect(courtContactClips([point([{...shot,incoming:0},floor,reply])],undefined,true,setup,false)).toEqual([]);
  expect(courtContactClips([point([shot])],undefined,true,setup,false)).toEqual([]);
});

it('finds the two legacy-emitted contacts in a versioned review without fabricating a generic technique event',()=>{
  const setup={...versionedSetup('net_rush','soft_angle'),
    progression:{endurance:0,angle:true,tendency:'net_attacker' as const}};
  const clips = courtContactClips([point([rush,floor,reply]), point([angle,floor,reply])],undefined,true,setup,false);
  expect(clips.map(c=>c.technique)).toEqual(['net_rush','soft_angle']);
  expect(clips[0]?.steps[0]).toEqual(rush);
  expect(clips[1]?.steps[0]).toEqual(angle);
  expect(courtContactClips([point([{...rush,requested:'pressure'},floor,reply])],undefined,true,setup,false)).toEqual([]);
  expect(courtContactClips([point([rush,floor,reply])],undefined,true,{...setup,...versionedSetup('soft_angle')},false)).toEqual([]);
});

it('retains actual immediate terminal misses for an applied versioned technique, not a later point result',()=>{
  const shot=versioned('flat_drive'),setup=versionedSetup('flat_drive');
  const netHit={...floor,surface:'net' as const,team:'near' as const};
  const terminal:PracticeEvent={kind:'point',tick:36,winner:'far',reason:'net'};
  const miss=courtContactClips([point([shot,netHit,terminal])],undefined,true,setup,false);
  expect(miss[0]).toMatchObject({kind:'drive',steps:[shot,netHit],terminal:{winner:'far',reason:'net'}});
  expect(courtContactClips([point([shot,floor,reply,terminal])],undefined,true,setup,false)[0]?.terminal).toBeUndefined();
  expect(courtContactClips([point([versioned('reset_lob'),floor])],undefined,true,versionedSetup('reset_lob'),false)).toEqual([]);
});

it('samples at most twelve exact ticks once when many authenticated clips share a rally',()=>{
  const setup=versionedSetup('flat_drive','glass_counter','overhead_finish');
  const events:PracticeEvent[]=[];
  for (const [i,id] of (['flat_drive','glass_counter','overhead_finish'] as const).entries()) {
    events.push({...versioned(id),tick:20+i*100},...Array.from({length:5},(_,j)=>({...floor,tick:21+i*100+j})),{...reply,tick:29+i*100});
  }
  const sample=vi.fn(()=>new Map());
  const result=courtContactClips([point(events)],sample,true,setup,false);
  expect(result).toHaveLength(3);
  expect(sample).toHaveBeenCalledTimes(1);
  const ticks=(sample.mock.calls as unknown as [number,number[]][])[0]![1];
  expect(ticks.length).toBeLessThanOrEqual(12);
  expect(ticks).toEqual(expect.arrayContaining([20,120,220,21,121,221]));
});

import {readFileSync} from 'node:fs';
import {reviewLiveRecord,type LiveMatchRecord} from '../liveSettlement/record';
import {contactTechnique} from './courtContactClips';

// The optional QA carrier is the previously played, signed B79→B80 career
// result. Re-verify its recorded inputs, not a newly fabricated event or win.
it.skipIf(!process.env.PADEL_MANUAL_GLASS_OUTPUT_CARRIER)('shows a genuine signed Manual Glass Counter in Result with exact sampled replay poses',()=>{
 const source=JSON.parse(readFileSync(process.env.PADEL_MANUAL_GLASS_OUTPUT_CARRIER!,'utf8'));
 const record=JSON.parse(JSON.parse(source.row.payload).payload).result.record as LiveMatchRecord;
 const review=reviewLiveRecord(record);
 if(!review.ok||!('pairAt' in review))throw new Error('Expected verified signed QA result');
 const clips=courtContactClips(review.points,review.pairAt,true,record.setup,false);
 const counter=clips.find(c=>c.technique==='glass_counter');
 expect(counter).toBeDefined();
 const contact=counter!.steps[counter!.focus]!;
 expect(contact).toMatchObject({kind:'stroke',actor:'alex',tick:855,requested:'pressure',resolved:'pressure',technique:'glass_counter',offGlass:true});
 expect(counter!.pairAt?.get(contact.tick)).toBeDefined();
 expect(review.rallyInput(counter!.point-1)).toBeDefined();
 expect(contactTechnique(contact,record.setup)).toEqual({kind:'counter',id:'glass_counter',versioned:true});
 for(const old of [1,2,3] as const)expect(contactTechnique(contact,{...record.setup,manualServiceCareerV1:old})).toBeUndefined();
 expect(contactTechnique(contact,undefined)).toBeUndefined();
 expect(contactTechnique(contact,{...record.setup,techniqueLoadoutV1:{profile:'ordinary-techniques-v1',active:[]}})).toBeUndefined();
});
