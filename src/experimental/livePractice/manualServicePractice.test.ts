import {describe,it,expect} from 'vitest';
import {manualServicePracticeEnabled} from './manualServicePractice';
import {PracticePoint,RACKET_MANUAL_SERVICE_LAB_V1,RACKET_UNIFIED_STAMINA_V2,replayPoint,type Aim,type ActorId} from './simulation';
import {fullStamina} from './unifiedStamina';
import {LiveSet} from './liveSet';
import {practiceFrame} from './practiceFrame';
import {LocomotionTracker,resolveAll} from './locomotion';
import type {PadelSpritePack} from '../integratedMatch/spriteAtlas';
const bank=new Proxy({}, {get:()=>({frames:[],status:'registered',contactProgress:.46,wristArcRad:.1})});
const pack={ready:true,alexByJersey:{starter:{navy:bank}},mateo:bank,mia:bank,leo:bank} as unknown as PadelSpritePack;

function make(seed=16,server:ActorId='alex',deuce=true,attempt:1|2=1,pilot=true){
 return new PracticePoint('serve',seed,undefined,undefined,'near',{server,attempt,deuce},pilot?RACKET_MANUAL_SERVICE_LAB_V1:RACKET_UNIFIED_STAMINA_V2,undefined,undefined,fullStamina());
}
function serve(point:PracticePoint,aim:Aim|null=null){
 while(!point.hits && !point.result && point.tick<240) point.step(null,aim,{held:!!aim});
 return point.events.find(e=>e.kind==='serve')!;
}
describe('isolated manual service TEST',()=>{
 it('admits only dedicated loopback practice and rejects career/dupe/foreign flags',()=>{
  const good=new URL('http:'+'//127.0.0.1:6118/practice/live?manualServiceTest=1&proof=1&lang=ru');
  expect(manualServicePracticeEnabled(good)).toBe(true);
  for(const bad of ['https:'+'//site.example/practice/live?manualServiceTest=1','http:'+'//localhost/playtest?manualServiceTest=1','http:'+'//localhost/practice/live?manualServiceTest=1&entry=career','http:'+'//localhost/practice/live?manualServiceTest=1&manualServiceTest=1','http:'+'//localhost/practice/live?manualServiceTest=1&unifiedStamina2=0']) expect(manualServicePracticeEnabled(new URL(bad))).toBe(false);
  expect(()=>new PracticePoint('reach',16,undefined,undefined,'near',undefined,RACKET_MANUAL_SERVICE_LAB_V1,undefined,undefined,fullStamina())).toThrow();
 });
 it('Auto and other serving athletes remain byte-identical to the practice control',()=>{
  for(const server of ['alex','mateo','mia','leo'] as const){
   const a=make(16,server),b=make(16,server,true,1,false);
   const aim=server==='alex'?null:{x:.9,y:-1};
   expect(serve(a,aim)).toEqual(serve(b,aim)); expect(a.ball).toEqual(b.ball);
  }
 });
 it('aims physically inside each diagonal, distinguishes T/wide and safer/faster, commits once, and replays exactly',()=>{
  for(const deuce of [true,false]){
   const a=make(16,'alex',deuce),b=make(16,'alex',deuce),c=make(16,'alex',deuce);
   while(a.tick<90) a.step(null,{x:-.9,y:-1},{held:true});
   const preview=a.aimPreview(true)!;
   expect(preview.x*(deuce?-1:1)).toBeGreaterThan(0);
   expect(Math.abs(preview.z)).toBeLessThan(7);
   const frame=practiceFrame(a,0,pack,[],'en',resolveAll(new LocomotionTracker(true,true,true),a),[],'off',undefined,'premium-v1',true);
   expect(frame.aimPreview).toMatchObject({targetOnly:true,target:{x:preview.x,z:preview.z}});
   const left=serve(a,{x:-.9,y:-1}),right=serve(b,{x:.9,y:-1}),soft=serve(c,{x:-.9,y:1});
   expect(left.requested).toBe('pressure');expect(right.requested).toBe('pressure');expect(soft.requested).toBe('finesse');
   expect(a.ball.vx).toBeLessThan(b.ball.vx);expect(left.speed).toBeGreaterThan(soft.speed);
   expect(a.aimCommand?.phase).toBe('release');
   expect(replayPoint(a.replayData()).replayData()).toEqual(a.replayData());
  }
 });

 it('keeps a complete Auto set identical to Unified Stamina v2, including all rally events, faults and replay state',()=>{
  const a=new LiveSet(),b=new LiveSet();
  let seq=0;
  while(!a.winner&&seq<100){
   const spec=a.next();expect(b.next()).toEqual(spec);
   const p=make(16+seq*7,spec.server,spec.deuce,spec.attempt),q=make(16+seq*7,spec.server,spec.deuce,spec.attempt,false);
   while(!p.result&&!q.result&&p.tick<6000){p.step(null);q.step(null);}
   expect(p.result).toBeDefined();expect(p.result).toEqual(q.result);expect(p.events).toEqual(q.events);
   expect(p.ball).toEqual(q.ball);expect(p.athletes).toEqual(q.athletes);
   expect(a.record(p.result!,p.hits)).toEqual(b.record(q.result!,q.hits));seq++;
  }
  expect(a.winner).toBeDefined();expect(b.scoreAfter()).toEqual(a.scoreAfter());
 });
 it('neutral hold does not secretly select manual service and a regrip cannot deliver another service',()=>{
  const p=make(16),q=make(16);
  expect(serve(p,{x:0,y:0})).toEqual(serve(q));
  const r=make(16);
  serve(r,{x:-.8,y:-1});
  for(let tick=0;tick<15&&!r.result;tick++){r.step(null,null,{held:false});r.step(null,{x:.8,y:1},{held:true});}
  expect(r.events.filter(e=>e.kind==='serve')).toHaveLength(1);
  expect(replayPoint(r.replayData()).replayData()).toEqual(r.replayData());
 });
 it('released hold falls back to same Auto, and actual faults use first/second attempt without extra scoring',()=>{
  const cancelled=make(16),control=make(16);
  while(cancelled.tick<90) cancelled.step(null,{x:.9,y:-1},{held:true});
  expect(serve(cancelled)).toEqual(serve(control));expect(cancelled.ball).toEqual(control.ball);
  let faultSeed=0;
  for(let seed=1;seed<150&&!faultSeed;seed++){
   const p=make(seed); while(!p.result&&p.tick<420){p.step(null,{x:-1,y:-1},{held:true}); if(p.hits>1)break;}
   if(p.result?.reason==='service_fault')faultSeed=seed;
  }
  expect(faultSeed).toBeGreaterThan(0);
  const set=new LiveSet();
  const p=make(faultSeed); while(!p.result&&p.tick<420) p.step(null,{x:-1,y:-1},{held:true});
  expect(p.result?.reason).toBe('service_fault');expect(set.record(p.result!,p.hits)).toBeUndefined(); expect(set.next().attempt).toBe(2);expect(set.history).toHaveLength(0);
  const q=make(faultSeed,'alex',true,2);serve(q,{x:0,y:1});expect(q.events.find(e=>e.kind==='serve')).toMatchObject({attempt:2,requested:'finesse'});
  while(!q.result&&q.tick<6000)q.step(null);
  const landing=q.events.find(e=>e.kind==='surface');
  expect(landing).toMatchObject({surface:'floor',team:'far'});
  expect(landing?.x).toBeLessThan(0);expect(Math.abs(landing!.z)).toBeLessThanOrEqual(6.99);
  const earned=set.record(q.result!,q.hits);expect(earned).toBeDefined();expect(earned?.faults).toBe(1);expect(set.history).toHaveLength(1);
  // Pressure remains risky on second serve: no clipping to guarantee success.
  let doubleSeed=0;
  for(let seed=1;seed<300&&!doubleSeed;seed++){
   const a=make(seed,'alex',true,2);
   while(!a.result&&a.tick<420){a.step(null,{x:-1,y:-1},{held:true});if(a.hits>1)break;}
   if(a.result?.reason==='service_fault')doubleSeed=seed;
  }
  expect(doubleSeed).toBeGreaterThan(0);
  const retry=new LiveSet();retry.record(p.result!,p.hits);
  const again=make(doubleSeed,'alex',true,2);
  while(!again.result&&again.tick<420)again.step(null,{x:-1,y:-1},{held:true});
  expect(again.result?.reason).toBe('service_fault');expect(retry.record(again.result!,again.hits)).toMatchObject({doubleFault:true,faults:2,winner:'far'});expect(retry.history).toHaveLength(1);expect(retry.next().attempt).toBe(1);
 });
});
