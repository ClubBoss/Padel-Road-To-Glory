import { describe, expect, it } from 'vitest';
import { automaticServeOpening, careerManualServiceWindow, practiceFrame } from './practiceFrame';
import { LocomotionTracker, resolveAll } from './locomotion';
import { PracticePoint, type ActorId, RACKET_D23_STAMINA_A633_TECHNIQUES_V2, RACKET_MANUAL_SERVICE_CAREER_V1, type Aim, type RacketVersion } from './simulation';
import { fullStamina } from './unifiedStamina';
import type { PadelSpritePack } from '../integratedMatch/spriteAtlas';

const bank = new Proxy({}, { get: () => ({ frames: [], status:'registered', contactProgress:.46, wristArcRad:.1 }) });
const pack = { ready:true, alexByJersey:{ starter:{ navy:bank } }, mateo:bank, mia:bank, leo:bank } as unknown as PadelSpritePack;
const build = { power:5, agility:5, control:5, progression:{endurance:0,angle:false},
  techniqueLoadoutV1:{profile:'ordinary-techniques-v1',active:[]} } as const;
function make(server:ActorId, version:RacketVersion=RACKET_D23_STAMINA_A633_TECHNIQUES_V2, attempt:1|2=1, deuce=true) {
  return new PracticePoint('serve',16,undefined,{ alex:build },'near',
    {server,deuce,attempt},version,undefined,
    {version:1,far:['all_rounder','all_rounder']},fullStamina());
}
function render(point:PracticePoint,enabled:boolean) {
  const tracker=new LocomotionTracker(true,true,true);
  return practiceFrame(point,0,pack,[],'en',resolveAll(tracker,point),[],'off',undefined,
    'premium-v1',false,false,true,true,true,true,undefined,enabled);
}

describe('Visual Pilot B automatic service presentation',()=>{
  for(const server of ['alex','mia'] as const) {
    it(`hides the unsupported rally target only before ${server}'s genuine scheduled serve`,()=>{
      const point=make(server);
      const aim:Aim={x:.9,y:-1};
      while(point.tick<90) point.step(null,aim,{held:true});
      expect(point.ready).toBe(false);
      expect(point.hits).toBe(0);
      expect(point.aimCommand?.phase).toBe('holding');
      expect(automaticServeOpening(false,point)).toBe(false);
      expect(automaticServeOpening(true,point)).toBe(true);
      const before=JSON.stringify(point.replayData());
      // The legacy rendering contract is kept; only the explicit pilot removes the unsupported target.
      expect(render(point,false).aimPreview).toBeDefined();
      expect(render(point,true).aimPreview).toBeUndefined();
      expect(JSON.stringify(point.replayData())).toBe(before);
      while(point.hits===0 && point.tick<240) point.step(null,aim,{held:true});
      const service=point.events.find(e=>e.kind==='serve');
      expect(service).toMatchObject({kind:'serve',actor:server});
      expect(service?.requested).toBeUndefined();
      expect(automaticServeOpening(true,point)).toBe(false);
      expect(render(point,true).aimPreview).toEqual(render(point,false).aimPreview);
      expect(render(point,true).aimPreview).toBeDefined();
    });
  }

  it('does not change actual serve execution, recorded input, or later rally preview',()=>{
    const pressure=make('alex'), finesse=make('alex'), auto=make('alex');
    while(auto.hits===0 && auto.tick<240) {
      auto.step(null);
      pressure.step(null,{x:.9,y:-1},{held:true});
      finesse.step(null,{x:.9,y:1},{held:true});
      if(!pressure.ready && !pressure.hits) {
        expect(render(pressure,true).aimPreview).toBeUndefined();
        expect(render(finesse,true).aimPreview).toBeUndefined();
      }
    }
    expect(pressure.inputs.length).toBeGreaterThan(0);
    expect(finesse.inputs.length).toBeGreaterThan(0);
    expect(pressure.ball).toEqual(auto.ball);
    expect(finesse.ball).toEqual(auto.ball);
    expect(pressure.events.find(e=>e.kind==='serve')).toEqual(auto.events.find(e=>e.kind==='serve'));
    expect(finesse.events.find(e=>e.kind==='serve')).toEqual(auto.events.find(e=>e.kind==='serve'));
  });
});


describe('Manual Service Career target and windup feedback',()=>{
  for (const attempt of [1,2] as const) for (const deuce of [true,false]) {
    it(`draws the held legal target during ready and actual drop, then clears at touch (${attempt}, ${deuce})`,()=>{
      const p=make('alex',RACKET_MANUAL_SERVICE_CAREER_V1,attempt,deuce);
      const aim={x:.4,y:attempt===2?1:-1};
      while(p.tick<10)p.step(null,aim,{held:true});
      expect(p.ready).toBe(true);
      expect(careerManualServiceWindow(p)).toBe(true);
      const before=JSON.stringify(p.replayData());
      const first=render(p,true).aimPreview;
      expect(first).toMatchObject({targetOnly:true,careerServiceTarget:true,target:{x:p.aimPreview(true)!.x,z:p.aimPreview(true)!.z}});
      expect(first!.target.x*(deuce?-1:1)).toBeGreaterThan(0);
      expect(JSON.stringify(p.replayData())).toBe(before);
      // Drop lasts after the generic ready phase. The player can still steer it.
      while(p.tick<90)p.step(null,aim,{held:true});
      expect(p.ready).toBe(false);expect(p.hits).toBe(0);
      expect(careerManualServiceWindow(p)).toBe(true);
      expect(render(p,true).aimPreview).toMatchObject({targetOnly:true,careerServiceTarget:true});
      p.step(null,null,{held:false});
      expect(render(p,true).aimPreview).toBeUndefined();
      while(!p.hits&&!p.result)p.step(null,aim,{held:true});
      expect(p.events.some(e=>e.kind==='serve')).toBe(true);
      expect(careerManualServiceWindow(p)).toBe(false);
      expect(render(p,true).aimPreview?.careerServiceTarget).toBeUndefined();
    });
  }
  it('never offers an Alex service target for another server or the unmarked ordinary career',()=>{
    for(const server of ['mateo','mia','leo'] as const){
      const p=make(server,RACKET_MANUAL_SERVICE_CAREER_V1);
      while(p.tick<10)p.step(null,{x:.4,y:-1},{held:true});
      expect(careerManualServiceWindow(p)).toBe(false);
      expect(render(p,true).aimPreview).toBeUndefined();
    }
    expect(careerManualServiceWindow(make('alex'))).toBe(false);
  });
});
