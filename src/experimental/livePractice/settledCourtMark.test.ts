import { describe, expect, it } from 'vitest';
import { courtFeel } from './courtFeel';
import { settledCourtMark } from './settledCourtMark';
import { PointClosure, PracticePoint, replayPoint, RACKET_D23_STAMINA_A633_TECHNIQUES_V2, type PracticeEvent } from './simulation';
import {fullStamina} from './unifiedStamina';
import type { MatchRenderFrame } from '../integratedMatch/PadelMatchRenderer';

const baseFrame={source:'live-practice',visualMode:'premium-v1',isHoldingPoint:true,ball:{visible:true,trail:[]}} as unknown as MatchRenderFrame;
const surface:Extract<PracticeEvent,{kind:'surface'}>={kind:'surface',tick:21,x:-3,y:1.2,z:-9.9672,surface:'glass',team:'far',wall:'rear_far'};
const end:Extract<PracticeEvent,{kind:'point'}>={kind:'point',tick:21,winner:'far',reason:'direct_wall',terminal:{kind:'unforced_error',actor:'alex',team:'near',action:'forehand'}};
const events=[surface,end];
describe('authoritative settled-court impact',()=>{
  it('anchors a visible fault to the real terminal wall instead of the dead-ball closure position',()=>{
    const mark=settledCourtMark({tick:65,events});
    expect(mark).toEqual({x:surface.x,y:surface.y,z:surface.z,outcome:'fault',surface:'glass',age:44});
    expect(settledCourtMark({tick:153,events})).toMatchObject({age:132});
    expect(settledCourtMark({tick:154,events})).toBeUndefined();
    expect(settledCourtMark({tick:20,events})).toBeUndefined();
  });
  it('does not confuse a playable glass rebound with an erroneous wall hit',()=>{
    expect(settledCourtMark({tick:21,events:[surface]})).toBeUndefined();
    expect(settledCourtMark({tick:21,events:[{...surface,tick:20},end]})).toBeUndefined();
    expect(settledCourtMark({tick:21,events:[{...surface,team:'near'},end]})).toBeUndefined();
    expect(settledCourtMark({tick:21,events:[{...surface,surface:'floor'},end]})).toBeUndefined();
    expect(settledCourtMark({tick:21,events:[surface,{...end,terminal:undefined}]})).toBeUndefined();
  });
  it('distinguishes the actual winning second bounce and the first invalid serve surface',()=>{
    const floor={...surface,surface:'floor' as const,y:0};
    const winner={...end,winner:'near' as const,reason:'second_bounce' as const,terminal:{...end.terminal!,kind:'winner' as const}};
    expect(settledCourtMark({tick:21,events:[floor,winner]})).toMatchObject({surface:'floor',outcome:'winner',y:0});
    const service={...end,reason:'service_fault' as const,terminal:{...end.terminal!,kind:'service_fault' as const,action:'serve' as const}};
    expect(settledCourtMark({tick:21,events:[floor,surface,service]})).toMatchObject({surface:'floor',outcome:'fault',y:0});
  });
  it('changes only the enabled settled premium Live surface, including reduced motion',()=>{
    const p={tick:65,events};
    const show=(f:MatchRenderFrame,reduced:boolean,pilot:boolean)=>courtFeel(f,p,'off',reduced,true,true,false,true,true,pilot);
    expect(show(baseFrame,false,false).settledCourtMark).toBeUndefined();
    expect(show({...baseFrame,isHoldingPoint:false},false,true).settledCourtMark).toBeUndefined();
    expect(show({...baseFrame,visualMode:undefined},false,true).settledCourtMark).toBeUndefined();
    expect(show(baseFrame,false,true).settledCourtMark).toEqual(show(baseFrame,true,true).settledCourtMark);
    expect(show(baseFrame,false,true).observedCourtMark).toBeUndefined();
    expect(show(baseFrame,false,true).ball).toEqual(show(baseFrame,false,false).ball);
  });
  it('projects real, replayable served and rally end events through closure without touching point state',()=>{
    const seen=new Set<string>();
    // Bounded real auto simulation, not constructed point results.
    for(let seed=1; seed<=8;seed++){
      const p=new PracticePoint('serve',seed,undefined,{alex:{power:5,agility:5,control:5,progression:{endurance:0,angle:false},techniqueLoadoutV1:{profile:'ordinary-techniques-v1',active:[]}}},'near',{server:seed%2?'alex':'mia',deuce:true,attempt:1},RACKET_D23_STAMINA_A633_TECHNIQUES_V2,undefined,{version:1,far:['all_rounder','defensive_retriever']},fullStamina());
      while(!p.result&&p.tick<3600)p.step(null);
      expect(p.result).toBeDefined();
      expect(replayPoint(p.replayData()).events).toEqual(p.events);
      const saved=JSON.stringify(p.replayData());
      const mark=settledCourtMark(p);
      if(!mark)continue;
      seen.add(p.result!.reason);
      const terminalSurfaces=p.events.filter((e):e is Extract<PracticeEvent,{kind:'surface'}>=>e.kind==='surface'&&e.tick===p.tick);
      const terminalSurface=p.result!.reason==='service_fault'?terminalSurfaces[0]:terminalSurfaces.at(-1);
      expect(terminalSurface).toBeDefined();
      expect(mark).toMatchObject({x:terminalSurface!.x,y:terminalSurface!.y,z:terminalSurface!.z});
      const closure=new PointClosure(p);
      for(let i=0;i<70;i++)closure.step();
      expect(settledCourtMark(closure.view())).toEqual({...mark,age:70});
      expect(JSON.stringify(p.replayData())).toBe(saved);
    }
    expect(seen.has('direct_wall')).toBe(true);
    expect(seen.size).toBeGreaterThan(0);
  });
});
