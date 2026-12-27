import { describe, expect, it } from 'vitest';
import { PracticePoint, RACKET_A633_LAB_V2 } from './simulation';
import { FlightReading, RangeHandoff, firstLeg, flightReadOptions } from './flightReading';

describe('isolated flight reading', () => {
  it('opts in only in a local career court, rejecting ambiguous controls', () => {
    const opts = (s: string, own = true) => flightReadOptions(new URLSearchParams(s), own);
    expect(opts('flightRead=comet&aimRead=range')).toEqual({ flight: 'comet', range: true });
    expect(opts('flightRead=comet&aimRead=range', false)).toEqual({ flight: 'current', range: false });
    expect(opts('flightRead=comet&flightRead=forecast')).toEqual({ flight: 'current', range: false });
  });
  it('keeps real bounce/glass anchors within a stroke, clears on next contact, end and restart; never mutates the live record', () => {
    const track = new FlightReading(); let strokes = 0, surfaces = 0;
    for (const scenario of ['glass','reach','prep_volley','high'] as const) {
      const p = new PracticePoint(scenario), control = new PracticePoint(scenario);
      while (!p.result && p.tick < 900) {
        p.step(null); control.step(null); track.observe(p);
        const seen = track.history(p);
        const latest = p.events.filter(e=>e.kind==='stroke').at(-1);
        if (!latest || p.result) { expect(seen).toHaveLength(0); continue; }
        if (latest.tick === p.tick) { strokes++; expect(seen.length).toBeLessThanOrEqual(2); }
        const surface = p.events.filter(e => e.kind==='surface').at(-1);
        if (surface && surface.tick > latest.tick && surface.tick === p.tick) {
          surfaces++;
          expect(seen.some(s=>s.x===surface.x && s.z===surface.z)).toBe(true);
          expect(track.prediction(p)).toEqual([]);
        }
        track.prediction(p);
      }
      expect([p.ball,p.athletes,p.events,p.result,p.replayData()]).toEqual([control.ball,control.athletes,control.events,control.result,control.replayData()]);
    }
    expect(strokes).toBeGreaterThan(1); expect(surfaces).toBeGreaterThan(0);
  });
  it('forecasts an observed launch without looking beyond floor, net, wall or first reachable reception', () => {
    const p = new PracticePoint('reach');
    const ball = { ...p.ball, x:0, y:1, z:5, vx:0, vy:0, vz:0, hitter:'near' as const };
    const floor=firstLeg(ball,[]); expect(floor.at(-1)?.y).toBeCloseTo(0.0328);
    const net=firstLeg({...ball,z:.5,vz:-12,y:.4},[]); expect(net.at(-1)?.z).toBe(0);
    const glass=firstLeg({...ball,z:9,vz:8},[]); expect(glass.at(-1)?.z).toBeCloseTo(10-.0328);
    const receiver = {...p.athletes[2]!, x:0,z:-1,team:'far' as const};
    const intercepted=firstLeg({...ball,z:-1,vz:-4},[receiver]); expect(intercepted).toHaveLength(1);
  });
});

it('hands a bounded aim to the observed ball without delay, false fade on cancel, cross-point leakage or motion in calm mode', () => {
  const aim={origin:{x:0,y:1,z:5},target:{x:0,z:-7},gesture:'placed' as const,color:'#fff',apexY:2,spread:{x:.6,z:1.2,chance:.93}};
  const contact={kind:'stroke' as const,tick:52,actor:'alex' as const,requested:'placed' as const};
  const p={tick:51,ready:false,result:null,events:[]} as unknown as PracticePoint;
  const update=(tick:number, events:unknown[])=>Object.assign(p,{tick,events});
  const h=new RangeHandoff();
  expect(h.apply(p,aim,false)?.rangeOnly).toBe(true);
  expect(h.apply(update(52,[contact]),undefined,false)?.rangeOpacity).toBe(.875);
  expect(h.apply(update(57,[contact]),undefined,false)?.rangeOpacity).toBe(.25);
  expect(h.apply(update(60,[contact]),undefined,false)).toBeUndefined();
  for(const stop of ['calm','cancel','other','new point']){
    h.apply(update(51,[]),aim,false);
    expect(h.apply(stop==='new point'?{...p,tick:52,events:[contact]} as unknown as PracticePoint:update(52,stop==='cancel'?[]:stop==='other'?[{...contact,actor:'leo'}]:[contact]),undefined,stop==='calm')).toBeUndefined();
  }
});

it('gives manual holds the identical live inputs, hits, outcomes and RNG state across all three displays', () => {
  let aimedHits=0, manualSteps=0;
  for (const scenario of ['glass','prep_attack'] as const) {
    const create=()=>new PracticePoint(scenario,undefined,undefined,undefined,'near',undefined,RACKET_A633_LAB_V2);
    const baseline=create(), trial=create(), read=new FlightReading();
    for(let i=0;i<900&&!trial.result;i++){
      const held=trial.ball.hitter==='far'&&!trial.ready, aim=held?{x:.4,y:-.5}:null;
      const move=i%40<8?{x:.15,z:-.23}:null;
      baseline.step(move,aim,{held});trial.step(move,aim,{held});
      if(trial.authority==='manual')manualSteps++;
      read.observe(trial);read.history(trial);read.prediction(trial);
    }
    aimedHits+=trial.events.filter(e=>e.kind==='stroke'&&e.actor==='alex'&&e.requested).length;
    expect(trial).toEqual(baseline);
  }
  expect(manualSteps).toBeGreaterThan(0);expect(aimedHits).toBeGreaterThan(0);
});
