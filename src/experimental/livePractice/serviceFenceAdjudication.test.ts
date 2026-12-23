import {describe,expect,it} from 'vitest';
import {advanceBall,type Ball,type Contact,type Team} from './ball';
import {PracticePoint,RACKET_MANUAL_SERVICE_LAB_V1,RACKET_SERVICE_FENCE_LAB_V2,RACKET_SERVICE_RULES_LAB_V3,replayPoint,type ActorId,type RacketVersion} from './simulation';
import {fullStamina} from './unifiedStamina';
import {pointFeedback} from '../waveX3/playtestFeedback';
import {LiveSet} from './liveSet';
import {manualServicePracticeVersion} from './manualServicePractice';

const make=(v:RacketVersion,seed=3548399220,server:ActorId='alex',attempt:1|2=2)=>
  new PracticePoint('serve',seed,undefined,undefined,'near',{server,deuce:false,attempt},v,undefined,undefined,fullStamina());
const run=(p:PracticePoint)=>{while(!p.result&&p.tick<3000)p.step(null);return p;};
const contacts=(p:PracticePoint)=>p.events.flatMap(e=>e.kind==='surface'?[e.surface]:[]);

describe('local Rule 7(e) service TEST',()=>{
  it('a naturally played second serve: valid box then rear glass stays live until the side fence; old replay still awards the old point',()=>{
    const old=run(make(RACKET_MANUAL_SERVICE_LAB_V1)),p=run(make(RACKET_SERVICE_FENCE_LAB_V2));
    expect(contacts(old)).toEqual(['floor','glass','mesh','floor']);
    expect(old.result).toEqual({winner:'near',reason:'second_bounce'});
    expect(p.result).toEqual({winner:'far',reason:'service_fault',serviceFence:true});
    expect(contacts(p)).toEqual(['floor','glass','mesh']);
    expect(p.tick).toBe(212);
    expect(p.events.slice(0,-1)).toEqual(old.events.filter(e=>e.tick<=212));
    expect(p.events.at(-1)).toMatchObject({kind:'point',terminal:{kind:'service_fault',actor:'alex'}});
    expect(replayPoint(p.replayData()).replayData()).toEqual(p.replayData());
    expect(replayPoint(old.replayData()).replayData()).toEqual(old.replayData());
  });
  for(const team of ['near','far'] as const){
    it('stops at actual metal contact for '+team+'; legal rally rebound and service glass remain live',()=>{
      const z=team==='near'?-1:1,returner:Team=team==='near'?'far':'near';
      const incoming:Ball={x:4.95,y:.65,z:z*4.5,vx:4,vy:0,vz:z*.6,hitter:team,bounced:true,offGlass:false};
      const surfaces:Contact[]=[];
      expect(advanceBall({...incoming},1/60,e=>surfaces.push(e),returner)).toEqual({winner:returner,reason:'service_fault',serviceFence:true});
      expect(surfaces.map(e=>e.surface)).toEqual(['mesh']);
      expect(advanceBall({...incoming},1/60)).toBeUndefined();
      expect(advanceBall({...incoming,z:z*8},1/60,undefined,returner)).toBeUndefined();
      expect(advanceBall({...incoming,bounced:false},1/60,undefined,returner)).toEqual({winner:returner,reason:'direct_wall'});
    });
    it.each([RACKET_SERVICE_FENCE_LAB_V2,RACKET_SERVICE_RULES_LAB_V3] as const)('the same first/second service-fence fault uses the existing scorer, without scoring a first fault (%s)',(version)=>{
      const set=new LiveSet(team),returner:Team=team==='near'?'far':'near';
      for(const attempt of [1,2] as const){
        const spec=set.next(),p=make(version,16,spec.server,attempt);
        while(!p.events.some(e=>e.kind==='surface'&&e.surface==='floor')&&!p.result)p.step(null);
        expect(p.result).toBeUndefined();
        // Controlled already-legal serve, not a purported natural seed.
        Object.assign(p.ball,{x:4.95,z:(team==='near'?-1:1)*4.5,y:.65,vx:4,vy:0,vz:0});
        p.step(null);
        expect(p.result).toEqual({reason:'service_fault',winner:returner,serviceFence:true});
        const detail=pointFeedback(p.result!,undefined,attempt===1?'fault':'double',{},'Opponents',(_,ru)=>ru).detail;
        expect(detail).toContain('ограду после отскока');
        expect(detail).toContain(attempt===1?'Вторая подача':'Двойная ошибка');
        const entry=set.record(p.result!,p.hits);
        if(attempt===1){expect(entry).toBeUndefined();expect(set.points).toEqual({near:0,far:0});expect(set.next().attempt).toBe(2);}
        else {expect(entry).toMatchObject({faults:2,doubleFault:true,winner:returner});expect(set.points[returner]).toBe(1);}
      }
    });
  }
  it('belongs only to the explicitly versioned loopback practice, never the default or a career URL',()=>{
    const url=(s:string)=>new URL('http:'+'//127.0.0.1'+s);
    expect(manualServicePracticeVersion(url('/practice/live?manualServiceTest=1'))).toBe(1);
    expect(manualServicePracticeVersion(url('/practice/live?manualServiceTest=2'))).toBe(2);
    expect(manualServicePracticeVersion(url('/practice/live?manualServiceTest=3'))).toBe(3);
    for(const s of ['/practice/live?manualServiceTest=3&manualServiceTest=2','/playtest?manualServiceTest=3','/playtest?manualServiceTest=2','/practice/live','/practice/live?manualServiceTest=2&manualServiceTest=1','/practice/live?manualServiceTest=2&entry=career'])
      expect(manualServicePracticeVersion(url(s))).toBeUndefined();
    expect(manualServicePracticeVersion(new URL('https:'+'//example.com/practice/live?manualServiceTest=2'))).toBeUndefined();
    expect(()=>new PracticePoint('glass',16,undefined,undefined,'near',undefined,RACKET_SERVICE_FENCE_LAB_V2)).toThrow();
  });
});
