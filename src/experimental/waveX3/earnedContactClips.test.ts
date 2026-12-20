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
