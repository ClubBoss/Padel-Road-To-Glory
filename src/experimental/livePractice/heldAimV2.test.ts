import { describe, expect, it } from 'vitest';
import { CourtJoystick, HELD_FAMILY_V2, heldAimV2 } from './joystick';
import { PracticePoint, RACKET_POWER_V1, replayPoint, type Aim } from './simulation';
import { stageSetup } from './careerSetup';
import { PHYSICAL_POWER_V1_SCALE } from './sportingSetup';
import { LiveMatchRecorder, verifyLiveRecord } from '../liveSettlement/record';
import { AutoFinisher } from '../liveSettlement/finishAuto';

const center = { x: 0, z: 0 };
const hold = (dy: number, previous: Aim | null = null, x = 0) => heldAimV2({ x, z: dy }, previous);
const make = () => new PracticePoint('glass', 16, undefined, undefined, 'near', undefined, RACKET_POWER_V1);
const step = (p: PracticePoint, aim: Aim | null) => p.step(null, aim, { held: true });

function pointerRig() {
  const court = Object.assign(new EventTarget(), {
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 320, height: 640 }),
    setPointerCapture() {}, hasPointerCapture: () => false,
  }) as unknown as HTMLElement;
  const props = new Map<string, string>();
  const stick = { style: { setProperty: props.set.bind(props), removeProperty: props.delete.bind(props) } } as unknown as HTMLElement;
  const input = new CourtJoystick(court, stick, () => true, () => true, true, true, HELD_FAMILY_V2);
  const send = (type: string, pointerId: number, y = 0) => court.dispatchEvent(Object.assign(new Event(type),
    { pointerId, clientX: 250, clientY: 300 + y, button: 0 }));
  return {input, send, sample:()=>[input.sample(), input.sampleRacket()] as const};
}

describe('held-family-v2 (pointer interpretation only)', () => {
  it('initial neutrality is not a drive; a first ±9 px vertical drag chooses its own shallow family', () => {
    expect(heldAimV2(center, null)).toBeNull();
    expect(hold(1 / 40)).toEqual({ x: 0, y: 46 / 256 });
    expect(hold(-1 / 40)).toEqual({ x: 0, y: -46 / 256 });
    expect(hold(.01, null, .4)?.y).toBeLessThan(0); // slightly noisy horizontal direction
    expect(hold(.01, hold(1), .4)?.y).toBeGreaterThan(0);
    expect(hold(-.01, hold(1))?.y).toBeGreaterThan(0);
    expect(hold(-.2, hold(1))?.y).toBeLessThan(0);
    expect(hold(.2, hold(-1))?.y).toBeGreaterThan(0);
  });

  for (const y of [-1, 1]) {
    const family = y > 0 ? 'finesse' : 'pressure';
    it(family + ' recenters without side, stale depth, phantom switch or replay drift', () => {
      const p = make();
      const deep = hold(y, null, .5);
      step(p, deep);
      const long = p.aimPreview(true)!;
      const short = heldAimV2(center, deep);
      step(p, short);
      const expected = p.aimPreview(true)!;
      expect(expected.gesture).toBe(family);
      expect(expected.x).toBe(0);
      expect(Math.abs(expected.z)).toBeCloseTo(y > 0 ? 4.8 : 3.4);
      expect(Math.abs(long.z)).toBeGreaterThan(Math.abs(expected.z));
      expect(long.x).toBeGreaterThan(0);
      expect(p.aimCommand).toEqual({ phase: 'holding', aim: short });
      for (let t = 0; t < 350 && p.aimCommand?.phase !== 'committed' && !p.result; t++) step(p, short);
      expect(p.aimCommand).toEqual({ phase: 'committed', aim: short });
      p.step(null, null, { held: false });
      step(p, hold(-y)); // deliberately re-press in the old windup
      expect(p.aimCommand).toEqual({ phase: 'committed', aim: short });
      expect(p.aimPreview(true)?.z).toEqual(expected.z);
      for (let i = 0; i < 5; i++) p.step(null);
      expect(p.events).toContainEqual(expect.objectContaining({
        kind: 'stroke', actor: 'alex', requested: family, target: { x: 0, z: expected.z },
      }));
      expect(JSON.stringify(replayPoint(JSON.parse(JSON.stringify(p.replayData()))).replayData())).toBe(JSON.stringify(p.replayData()));
    });
  }

  it('does not remap legacy zero commands or misrepresent honest neutral as a selected aim', () => {
    for (const aim of [{ x: 0, y: 0 }, null]) {
      const p = make();
      step(p, hold(1));
      for (let t = 0; t < 350 && !p.result; t++) step(p, aim);
      expect(p.inputs[1]?.aim).toEqual(aim);
      const strike = p.events.find(e => e.kind === 'stroke' && e.actor === 'alex');
      expect(strike).toBeDefined();
      expect(strike).not.toHaveProperty('requested');
      expect(JSON.stringify(replayPoint(p.replayData()).replayData())).toBe(JSON.stringify(p.replayData()));
    }
  });

  it('preserves the old tap once, separating a new press before the next sample', () => {
    const court = Object.assign(new EventTarget(), {
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 320, height: 640 }),
      setPointerCapture() {}, hasPointerCapture: () => false,
    }) as unknown as HTMLElement;
    const props = new Map<string, string>();
    const stick = { style: { setProperty: props.set.bind(props), removeProperty: props.delete.bind(props) } } as unknown as HTMLElement;
    const stickInput = new CourtJoystick(court, stick, () => true, () => true, true, true, HELD_FAMILY_V2);
    const send = (type: string, pointerId: number, y = 0) => court.dispatchEvent(Object.assign(new Event(type),
      { pointerId, clientX: 250, clientY: 300 + y, button: 0 }));
    const sample = () => [stickInput.sample(), stickInput.sampleRacket()];
    send('pointerdown', 1);
    expect(props.has('--aim-mark')).toBe(false);
    send('pointerup', 1);
    send('pointerdown', 2);
    send('pointermove', 2, 48);
    expect(props.get('--aim-mark')).toBe('1');
    expect(sample()).toEqual([null, { held: false, swing: null }]);
    expect(sample()).toEqual([{ x: 0, z: 1 }, { held: true }]);
    send('pointercancel', 2);
    expect(props.has('--aim-mark')).toBe(false);
    send('pointerdown', 3);
    send('pointermove', 3, -48);
    expect(props.get('--aim-mark')).toBe('-1');
    expect(sample()).toEqual([null, { held: false }]);
    expect(sample()).toEqual([{ x: 0, z: -1 }, { held: true }]);
    send('lostpointercapture', 3);
    expect(props.has('--aim-mark')).toBe(false);
    expect(sample()).toEqual([null, { held: false }]);
    stickInput.destroy();
  });

  it('does not deliver a neutral shot when a fast hold ends outside the dead zone without a move sample', () => {
    const point=make(), { input, send, sample }=pointerRig();
    while(point.ready) point.step(null);
    for(const [id,endY] of [[1,24],[2,-24]]) {
      send('pointerdown',id);
      send('pointerup',id,endY);
      const [direction,racket]=sample();
      point.step(null,direction && {x:direction.x,y:direction.z},racket);
      expect(direction).toBeNull();
      expect(racket).toEqual({held:false});
    }
    expect(point.inputs.some(entry=>Object.hasOwn(entry.racket??{},'swing'))).toBe(false);
    send('pointerdown',3);
    send('pointerup',3,7);
    expect(sample()).toEqual([null,{held:false,swing:null}]);
    send('pointerdown',4);
    send('pointerup',4,Number.NaN);
    send('pointerdown',5); // The released drag must not consume the previous legitimate tap.
    send('pointerup',5,24);
    expect(sample()).toEqual([null,{held:false,swing:null}]);
    expect(sample()).toEqual([null,{held:false}]);
    input.destroy();
  });

  it('lets a distinct tap choose the next shot after releasing a recovered spent hold before the next sample', () => {
    const point = make(), {input, send, sample} = pointerRig();
    const advance = () => {
      const [direction,racket]=sample();
      point.step(null, direction && {x:direction.x,y:direction.z}, racket);
    };
    send('pointerdown', 1);
    send('pointermove', 1, -48);
    for (let i=0;i<450 && !point.result;i++) {
      if (point.aimCommand?.phase==='release' && !point.athletes[0]?.stroke) break;
      advance();
    }
    expect(point.result).toBeUndefined();
    expect(point.aimCommand?.phase).toBe('release');
    expect(point.athletes[0]?.stroke).toBeNull();
    const oldTick=point.tick;
    send('pointerup', 1, -48);
    send('pointerdown', 2);
    send('pointerup', 2);
    advance(); // allow the old, spent gesture to release on a clean tick
    expect(point.aimCommand?.phase).toBeUndefined();
    expect(point.inputs.at(-1)).toMatchObject({tick:oldTick+1,racket:{held:false}});
    expect(point.inputs.at(-1)?.racket).not.toHaveProperty('swing');
    expect(point.athletes[0]?.stroke?.explicit).not.toBe(true);
    advance(); // deliver only the fresh tap, at its first valid separate tick
    expect(point.inputs.at(-1)).toMatchObject({tick:oldTick+2,racket:{held:false,swing:null}});
    expect(point.athletes[0]?.stroke?.explicit).toBe(true);
    const replay=replayPoint(JSON.parse(JSON.stringify(point.replayData())));
    expect(replay.replayData()).toEqual(point.replayData());
    expect(replay.athletes[0]?.stroke).toEqual(point.athletes[0]?.stroke);
    expect(replay.events).toEqual(point.events);
    advance();
    expect(point.inputs.filter(entry=>Object.hasOwn(entry.racket??{},'swing'))).toHaveLength(1);
    input.destroy();
  });

  it('drops an undelivered tap on pause, reset and destruction, and never recasts a cancelled fresh touch', () => {
    for (const interruption of ['pause','reset','destroy','cancel'] as const) {
      const {input,send,sample}=pointerRig();
      send('pointerdown',1);
      send('pointermove',1,48);
      expect(sample()).toEqual([{x:0,z:1},{held:true}]);
      send('pointerup',1,48);
      send('pointerdown',2);
      if (interruption==='cancel') send('pointercancel',2);
      else {
        send('pointerup',2);
        expect(sample()).toEqual([null,{held:false}]);
        if (interruption==='destroy') input.destroy();
        else input.release(); // Runtime pause and point-begin/end use this same flush.
      }
      expect(sample()).toEqual([null,{held:false}]);
      expect(sample()).toEqual([null,{held:false}]);
      input.destroy();
    }
  });

  it('keeps a sampled swing committed after movement lifts, without changing recorded input', () => {
    const point = make();
    while (point.ready) point.step(null);
    const move = { x: .125, z: 0 };
    point.step(move, null, { held: false });
    expect(point.authority).toBe('manual');
    expect(point.manualCommitment).toBe(true);
    expect(point.racketCommitment).toBe(false);
    point.step(move, null, { held: false, swing: null });
    expect(point.authority).toBe('manual');
    expect(point.racketCommitment).toBe(true);
    point.step(null, null, { held: false });
    expect(point.authority).toBe('auto');
    expect(point.manualCommitment).toBe(true);
    expect(point.racketCommitment).toBe(true);
    expect(replayPoint(point.replayData()).replayData()).toEqual(point.replayData());
  });

  it('Finish preserves legacy zero and canonical shallow inputs without introducing a new kernel', () => {
    const setup = stageSetup('early').setup;
    for (const centerAim of [{ x: 0, y: 0 }, hold(0, hold(1))]) {
      const recorder = new LiveMatchRecorder(setup, PHYSICAL_POWER_V1_SCALE);
      const p = recorder.newPoint();
      step(p, hold(1));
      step(p, centerAim);
      const finish = new AutoFinisher(recorder, p);
      expect(finish.run()).toBe('finished');
      const record = finish.record();
      expect(record.attempts[0]?.inputs[1]?.aim).toEqual(centerAim);
      expect(verifyLiveRecord(JSON.parse(JSON.stringify(record))).ok).toBe(true);
    }
  });
});
