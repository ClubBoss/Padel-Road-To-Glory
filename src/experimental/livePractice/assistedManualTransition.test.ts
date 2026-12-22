import {describe,expect,it} from 'vitest';
import {AssistedManualTransition,ASSIST_DURATION_MS} from './assistedManualTransition';
import {MatchPlayback} from './playbackSpeed';
import {PracticePoint,replayPoint} from './simulation';
import {localCareerUrl} from '../../../scripts/local-career-profile.mjs';
import {assistedManualTransitionEnabled,unifiedAlphaEnabled,ASSISTED_MANUAL_FLAG,ASSISTED_MANUAL_DB_SUFFIX} from '../athleteMastery9/techniqueMasteryFlag';

describe('isolated handoff assist scheduler',()=>{
  it('is exactly inactive until deliberate admission, then grants bounded wall time and returns smoothly',()=>{
    const a=new AssistedManualTransition();
    expect(a.elapsed(100,.1)).toBe(.1);
    expect(a.start(100,false)).toBe(false);
    expect(a.start(100,true)).toBe(true);
    expect(ASSIST_DURATION_MS).toBe(240);
    const samples=[140,180,220,260,300,340].map(t=>a.elapsed(t,.04));
    expect(samples[0]).toBeGreaterThanOrEqual(.012);
    expect(samples[0]).toBeLessThan(.014);
    for(let i=1;i<samples.length;i++)expect(samples[i]).toBeGreaterThan(samples[i-1]!);
    expect(samples.reduce((x,y)=>x+y,0)).toBeCloseTo(.156,8);
    expect(a.elapsed(380,.04)).toBe(.04);
    expect(a.start(400,true)).toBe(false);
    a.resetRally();
    expect(a.start(500,true)).toBe(true);
  });
  it('does not pay time debt on a mid-frame cancel, nor retrigger on re-grip',()=>{
    const a=new AssistedManualTransition();
    a.start(100,true);a.cancel(120);
    const elapsed=a.elapsed(140,.04);
    expect(elapsed).toBeGreaterThan(.026);expect(elapsed).toBeLessThan(.028);
    expect(a.elapsed(180,.04)).toBe(.04);
    expect(a.start(180,true)).toBe(false);
  });
  it.each([1,3] as const)('preserves exact tick inputs/replay and simply extends reaction time from Auto %sx',speed=>{
    const playback=new MatchPlayback(),direct=new MatchPlayback();
    const idle={input:false,commitment:false};
    playback.select(speed,idle);direct.select(1,idle);
    playback.takeover({input:true,commitment:false});
    expect(playback.speed).toBe(1);
    const a=new AssistedManualTransition();a.start(0,true);
    const actual=new PracticePoint('reach',16),control=new PracticePoint('reach',16);
    const input={x:.4,z:0};
    let directTicks=0,assistedTicks=0;
    for(let i=1;i<=15;i++){
      directTicks+=direct.run(.016,1,()=>!control.result,()=>{control.step(input);return true;});
      assistedTicks+=playback.run(a.elapsed(i*16,.016),1,()=>!actual.result,()=>{actual.step(input);return true;});
    }
    expect(assistedTicks).toBeLessThan(directTicks);
    expect(actual.inputs).toEqual(control.inputs);
    while(actual.tick<control.tick&&!actual.result)actual.step(input);
    expect(actual.athletes).toEqual(control.athletes);
    expect(actual.events).toEqual(control.events);
    expect(replayPoint(actual.replayData()).events).toEqual(actual.events);
  });
});
describe('repeat accelerated orientation TEST',()=>{
  it('rearms only after stable new accelerated Auto play, never a regrip or speed-button jitter',()=>{
    const a=new AssistedManualTransition(true);
    expect(a.start(0,true,false)).toBe(true);
    a.cancel(100);a.elapsed(120,.02);
    expect(a.start(120,true,false)).toBe(false);
    for(let i=0;i<4;i++)a.observeAcceleratedAuto(.1,true);
    expect(a.start(520,true,true)).toBe(false); // too short; consumes dwell, not again
    for(let i=0;i<6;i++)a.observeAcceleratedAuto(.1,true);
    expect(a.start(1120,true,false)).toBe(false); // no actual takeover
    for(let i=0;i<6;i++)a.observeAcceleratedAuto(.1,true);
    expect(a.start(1720,true,true)).toBe(true);
    a.cancel(1740);a.elapsed(1760,.04);
    expect(a.start(1760,true,false)).toBe(false);
    for(let i=0;i<6;i++)a.observeAcceleratedAuto(.1,true);
    a.interruptAutoDwell();
    expect(a.start(2400,true,true)).toBe(false);
    for(let i=0;i<6;i++)a.observeAcceleratedAuto(.1,true);
    a.observeAcceleratedAuto(.016,false);
    expect(a.start(3100,true,true)).toBe(false);
    a.resetRally();expect(a.start(3200,true,false)).toBe(true);
  });
  it('keeps existing control first-per-rally even with accelerated dwell',()=>{
    const a=new AssistedManualTransition();
    expect(a.start(0,true,false)).toBe(true);a.cancel(100);a.elapsed(120,.02);
    for(let i=0;i<10;i++)a.observeAcceleratedAuto(.1,true);
    expect(a.start(1500,true,true)).toBe(false);
  });
});
describe('dedicated local profile fence',()=>{
  it('admits only exact local Unified ordinary assist and has a separate save namespace',()=>{
    const url=localCareerUrl({profile:'full',unifiedAlpha:true,assistedManual:true});
    expect(ASSISTED_MANUAL_DB_SUFFIX).toBe('_assisted_manual_test_v1');
    expect(url.searchParams.get(ASSISTED_MANUAL_FLAG)).toBe('1');
    expect(assistedManualTransitionEnabled(url.pathname,url.hostname,url.searchParams)).toBe(true);
    expect(assistedManualTransitionEnabled(url.pathname,'example.com',url.searchParams)).toBe(false);
    const base=localCareerUrl({profile:'full',unifiedAlpha:true});
    expect(assistedManualTransitionEnabled(base.pathname,base.hostname,base.searchParams)).toBe(false);
    expect(unifiedAlphaEnabled(base.pathname,base.hostname,base.searchParams)).toBe(true);
    for(const mix of ['unifiedA6331','a633Career1','dualStamina1','premiumEconomyTest1','premiumEconomyChallenger1','rpgIncremental3']){
      const q=new URLSearchParams(url.search);q.set(mix,'1');
      expect(unifiedAlphaEnabled(url.pathname,url.hostname,q)).toBe(false);
      expect(assistedManualTransitionEnabled(url.pathname,url.hostname,q)).toBe(false);
    }
    const malformed=new URLSearchParams(url.search);malformed.append(ASSISTED_MANUAL_FLAG,'1');
    expect(unifiedAlphaEnabled(url.pathname,url.hostname,malformed)).toBe(false);
    expect(()=>localCareerUrl({profile:'full',assistedManual:true})).toThrow();
    expect(()=>localCareerUrl({profile:'full',unifiedAlpha:true,unifiedA633:true,assistedManual:true})).toThrow();
    expect(()=>localCareerUrl({profile:'full',unifiedAlpha:true,economyPilot:true,assistedManual:true})).toThrow();
    const rpg3=localCareerUrl({profile:'full',unifiedAlpha:true,economyPilot:true,incremental3:true});
    expect(unifiedAlphaEnabled(rpg3.pathname,rpg3.hostname,rpg3.searchParams)).toBe(true);
    expect(assistedManualTransitionEnabled(rpg3.pathname,rpg3.hostname,rpg3.searchParams)).toBe(false);
    rpg3.searchParams.set(ASSISTED_MANUAL_FLAG,'1');
    expect(unifiedAlphaEnabled(rpg3.pathname,rpg3.hostname,rpg3.searchParams)).toBe(false);
    expect(()=>localCareerUrl({profile:'full',unifiedAlpha:true,economyPilot:true,incremental3:true,assistedManual:true})).toThrow();
  });
});
