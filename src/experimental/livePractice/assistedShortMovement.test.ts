import {describe,expect,it,vi} from 'vitest';
import {CourtJoystick} from './joystick';
import {AssistedManualTransition} from './assistedManualTransition';
import {MatchPlayback} from './playbackSpeed';
import {PracticePoint,replayPoint,RACKET_D23_STAMINA_A633_TECHNIQUES_V2} from './simulation';
import {fullStamina} from './unifiedStamina';

function rig(preserve:boolean) {
 const court=Object.assign(new EventTarget(),{
  getBoundingClientRect:()=>({left:0,top:0,width:320,height:640}),
  setPointerCapture:vi.fn(),hasPointerCapture:()=>false,
 }) as unknown as HTMLElement;
 const stick={hidden:true,dataset:{},style:{setProperty:vi.fn(),removeProperty:vi.fn()}} as unknown as HTMLElement;
 const joystick=new CourtJoystick(court,stick,()=>true,()=>true,false,false,undefined,false,undefined,undefined,undefined,preserve);
 const send=(type:string,x=100,z=300)=>court.dispatchEvent(Object.assign(new Event(type),{pointerId:1,clientX:x,clientY:z,button:0}));
 return {joystick,send,drag:()=>{send('pointerdown');send('pointermove',148);send('pointerup',148);}};
}
describe('deliberate short movement during assisted fixed-step handoff',()=>{
 it('retains a drag that finishes before the first slowed tick, once, and records the same actual fixed-tick input as a held correction',()=>{
  const buffered=rig(true),legacy=rig(false),held=rig(false);
  const scheduler=new MatchPlayback(),assist=new AssistedManualTransition(true);
  assist.start(0,true);
  const make=()=>new PracticePoint('serve',16,undefined,{alex:{power:5,agility:5,control:5,progression:{endurance:0,angle:false},techniqueLoadoutV1:{profile:'ordinary-techniques-v1',active:[]}}},'near',{server:'mia',deuce:true,attempt:1},RACKET_D23_STAMINA_A633_TECHNIQUES_V2,undefined,{version:1,far:['all_rounder','defensive_retriever']},fullStamina());
  const actual=make(),baseline=make(),reference=make();
  for(const point of [actual,baseline,reference])while(point.tick<145)point.step(null);
  buffered.drag();legacy.drag();held.send('pointerdown');held.send('pointermove',148);
  expect(buffered.joystick.engaged()).toBe(true);
  expect(scheduler.run(assist.elapsed(16,.016),1,()=>true,()=>{throw Error('premature tick');})).toBe(0);
  let ticks=0;
  for(let t=32;t<=240;t+=16)scheduler.run(assist.elapsed(t,.016),1,()=>true,()=>{
   const direction=held.joystick.sample();reference.step(direction);
   if(ticks++===0)held.send('pointerup',148);
   actual.step(buffered.joystick.sample());baseline.step(legacy.joystick.sample());return true;
  });
  expect(ticks).toBeGreaterThan(1);
  expect(actual.inputs).toEqual(reference.inputs);expect(actual.inputs).not.toEqual(baseline.inputs);
  expect(actual.athletes).toEqual(reference.athletes);expect(actual.events).toEqual(reference.events);
  while(!actual.result&&actual.tick<7200){actual.step(null);reference.step(null);}
  expect(actual.result).toBeTruthy();expect(actual.result).toEqual(reference.result);
  expect(actual.events).toEqual(reference.events);
  expect(replayPoint(actual.replayData()).events).toEqual(actual.events);
  expect(buffered.joystick.engaged()).toBe(false);
 });
 it.each(['pointercancel','lostpointercapture'])('never buffers %s',end=>{
  const c=rig(true);c.send('pointerdown');c.send('pointermove',148);c.send(end,148);
  expect(c.joystick.engaged()).toBe(false);expect(c.joystick.sample()).toBeNull();
 });
 it('does not turn a tap or centered release into motion; clears pending corrections on explicit lifecycle release',()=>{
  const c=rig(true);c.send('pointerdown');c.send('pointerup');expect(c.joystick.sample()).toBeNull();
  c.send('pointerdown');c.send('pointermove',148);c.send('pointermove',100);c.send('pointerup');expect(c.joystick.sample()).toBeNull();
  c.drag();c.joystick.release();expect(c.joystick.sample()).toBeNull();
 });
 it('records the final intentional correction if pointer-up is newer than the last move sample',()=>{
  const c=rig(true);
  c.send('pointerdown');c.send('pointermove',148);c.send('pointerup',52);
  expect(c.joystick.sample()).toEqual({x:-1,z:0});
  expect(c.joystick.sample()).toBeNull();
  c.send('pointerdown');c.send('pointermove',148);c.send('pointerup',100);
  expect(c.joystick.sample()).toBeNull();
  c.send('pointerdown');c.send('pointerup',148);
  expect(c.joystick.sample()).toBeNull();
 });
 it('does not queue an already sampled drag, stack corrections, or resurrect a superseded direction',()=>{
  const c=rig(true);c.send('pointerdown');c.send('pointermove',148);expect(c.joystick.sample()).toEqual({x:1,z:0});
  c.send('pointerup',148);expect(c.joystick.sample()).toBeNull();expect(c.joystick.sample()).toBeNull();
  c.drag();c.send('pointerdown');c.send('pointermove',52);c.send('pointerup',52);
  expect(c.joystick.sample()).toEqual({x:-1,z:0});expect(c.joystick.sample()).toBeNull();
 });
});
