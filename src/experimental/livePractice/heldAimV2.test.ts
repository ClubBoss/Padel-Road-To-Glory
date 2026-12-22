import { isA633CareerFeedback } from './reachPrepFeedback';
import { fullStamina } from './unifiedStamina';
import { describe, expect, it } from 'vitest';
import { CourtJoystick, HELD_FAMILY_V2, heldAimV2 } from './joystick';
import { PracticePoint, RACKET_D23_STAMINA_A633_TECHNIQUES, RACKET_D23_STAMINA_A633_CAREER, RACKET_D23_STAMINA_CAREER, RACKET_POWER_V1, replayPoint, type Aim } from './simulation';
import { stageSetup } from './careerSetup';
import { PHYSICAL_POWER_V1_SCALE } from './sportingSetup';
import { LiveMatchRecorder, verifyLiveRecord } from '../liveSettlement/record';
import { AutoFinisher } from '../liveSettlement/finishAuto';

const center = { x: 0, z: 0 };
const hold = (dy: number, previous: Aim | null = null, x = 0) => heldAimV2({ x, z: dy }, previous);
const make = () => new PracticePoint('glass', 16, undefined, undefined, 'near', undefined, RACKET_POWER_V1);
const step = (p: PracticePoint, aim: Aim | null) => p.step(null, aim, { held: true });

function pointerRig(cancelToNeutral = false) {
  const court = Object.assign(new EventTarget(), {
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 320, height: 640 }),
    setPointerCapture() {}, hasPointerCapture: () => false,
  }) as unknown as HTMLElement;
  const props = new Map<string, string>();
  const stick = { style: { setProperty: props.set.bind(props), removeProperty: props.delete.bind(props) } } as unknown as HTMLElement;
  const input = new CourtJoystick(court, stick, () => true, () => true, true, true, HELD_FAMILY_V2, cancelToNeutral);
  const send = (type: string, pointerId: number, y = 0) => court.dispatchEvent(Object.assign(new Event(type),
    { pointerId, clientX: 250, clientY: 300 + y, button: 0 }));
  return {input, send, sample:()=>[input.sample(), input.sampleRacket()] as const};
}

describe('held-family-v2 (pointer interpretation only)', () => {
  it('cancels the opt-in aimed hold at center with an existing idle frame, no phantom swing', () => {
    const p = pointerRig(true);
    p.send('pointerdown', 1);
    p.send('pointermove', 1, -42);
    expect(p.sample()).toEqual([{ x: 0, z: -218 / 256 }, { held: true }]);
    p.send('pointermove', 1, -9);
    expect(p.sample()[1]).toEqual({ held: true }); // still outside the cancel center
    p.send('pointermove', 1);
    expect(p.sample()).toEqual([null, { held: false }]);
    p.send('pointerup', 1);
    expect(p.sample()).toEqual([null, { held: false }]);
    p.send('pointerdown', 2);
    p.send('pointerup', 2);
    expect(p.sample()).toEqual([null, { held:false, swing:null }]); // quick tap stays lawful
  });

  it('leaves shallow unarmed aim and default profile recentering unchanged', () => {
    for (const [opt, travel] of [[true, -12], [false, -42]] as const) {
      const p = pointerRig(opt);
      p.send('pointerdown', 1);
      p.send('pointermove', 1, travel);
      expect(p.sample()[1]).toEqual({ held:true });
      p.send('pointermove', 1);
      const [direction,racket]=p.sample();
      expect(direction?.z).toBeLessThan(0);
      expect(racket).toEqual({ held:true });
    }
  });

  it('does not discard an already queued quick tap when cancelling the following drag', () => {
    const p=pointerRig(true);
    p.send('pointerdown',1);p.send('pointerup',1);
    p.send('pointerdown',2);p.send('pointermove',2,-36);p.send('pointermove',2);
    expect(p.sample()).toEqual([null,{held:false,swing:null}]);
    expect(p.sample()).toEqual([null,{held:false}]);
  });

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

it('scopes neutral cancellation to A633 ordinary career and serializes the existing clean release', () => {
  const frozen = {a633CareerV1:1,staminaCareerV1:1,champion:false};
  for (const version of [RACKET_D23_STAMINA_A633_CAREER,RACKET_D23_STAMINA_A633_TECHNIQUES,RACKET_D23_STAMINA_CAREER] as const) {
    const combined=version===RACKET_D23_STAMINA_A633_TECHNIQUES;
    const cancel=isA633CareerFeedback({ordinary:true,execution:version,frozen:combined?{...frozen,unifiedAlphaV1:1}:frozen});
    const rig=pointerRig(cancel);
    const point=new PracticePoint('serve',16,undefined,combined?{alex:{power:5,agility:5,control:5,progression:{endurance:0,angle:false},techniqueLoadoutV1:{profile:'ordinary-techniques-v1',active:[]}}}:undefined,'near',{server:'mia',deuce:true,attempt:1},
      version,undefined,{version:1,far:['all_rounder','defensive_retriever']},fullStamina());
    const advance=()=>{
      const [aim,racket]=rig.sample();
      point.step(null,aim && {x:aim.x,y:aim.z},racket);
    };
    while(point.tick<145) advance();
    rig.send('pointerdown',1); rig.send('pointermove',1,-42);
    advance(); advance();
    expect(point.athletes[0]?.preparation).toBeGreaterThan(0);
    expect(point.athletes[0]?.stroke).toBeNull();
    const before=point.tick;
    rig.send('pointermove',1);
    if(cancel) {
      // A rapid re-press must not swallow the clean release of the old hold.
      rig.send('pointerdown',2); rig.send('pointermove',2,42);
      advance();
      expect(point.inputs.at(-1)).toEqual({tick:before+1,move:null,aim:null,racket:{held:false}});
      expect(point.athletes[0]?.preparation).toBe(0);
      expect(point.athletes[0]?.stroke?.explicit).not.toBe(true);
      rig.send('pointerup',1);
      advance();
      expect(point.inputs.at(-1)?.racket).toEqual({held:true});
      expect(point.inputs.at(-1)?.aim?.y).toBeGreaterThan(0);
    } else {
      advance();
      expect(point.aimCommand?.phase).toBe('holding');
      expect(point.aimCommand?.aim?.y).toBeLessThan(0);
      expect(point.athletes[0]?.preparation).toBeGreaterThan(0);
    }
    expect(point.inputs.some(tick=>tick.racket && Object.hasOwn(tick.racket,'swing'))).toBe(false);
    const resumed=replayPoint(JSON.parse(JSON.stringify(point.replayData())));
    expect(resumed.replayData()).toEqual(point.replayData());
    expect(resumed.events).toEqual(point.events);
    rig.input.destroy();
  }
});

it('keeps an already committed A633 stroke when the player returns the pointer to center', () => {
  const rig=pointerRig(true);
  const point=new PracticePoint('serve',16,undefined,undefined,'near',{server:'mia',deuce:true,attempt:1},
    RACKET_D23_STAMINA_A633_CAREER,undefined,{version:1,far:['all_rounder','defensive_retriever']},fullStamina());
  const advance=()=>{
    const [aim,racket]=rig.sample();
    point.step(null,aim && {x:aim.x,y:aim.z},racket);
  };
  while(point.tick<145) advance();
  rig.send('pointerdown',1); rig.send('pointermove',1,-42);
  while(!point.result && point.tick<560 && !point.athletes[0]?.stroke?.explicit) advance();
  const committed=point.athletes[0]?.stroke;
  expect(committed?.explicit).toBe(true);
  rig.send('pointermove',1);
  advance();
  expect(point.athletes[0]?.stroke).toMatchObject({start:committed?.start,impact:committed?.impact,explicit:true});
  rig.send('pointerup',1);
  while(!point.result && point.tick<=committed!.impact+1) advance();
  expect(point.events.filter(event=>event.kind==='stroke' && event.actor==='alex' && event.tick===committed!.impact)).toHaveLength(1);
  expect(point.inputs.some(tick=>tick.racket && Object.hasOwn(tick.racket,'swing'))).toBe(false);
  expect(replayPoint(point.replayData()).events).toEqual(point.events);
  rig.input.destroy();
});
