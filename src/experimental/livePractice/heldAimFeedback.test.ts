import { describe, expect, it } from 'vitest';
import { clubhouseCourtEnabled, heldAimFeedback as read, heldAimFeedbackEnabled as enabled } from './LivePractice';
import { CourtJoystick, HELD_FAMILY_V2 } from './joystick';
import type { PracticeEvent } from './simulation';

type Witness = Parameters<typeof read>[0];

// Compact semantic extraction of actual int03-a/d16 UI observations, not a simulated point.
// early/samples.ndjson SHA 597c33586..., held/samples.ndjson SHA 3fd9e0b8....
// Actor geometry and target below are from the same actual t241 incoming opportunity.
// Pointer-cancel, malformed event and other branches below are explicit negative unit controls.
const exchange = {
  kind:'stroke', tick:241, actor:'alex', action:'bandeja', x:1.3242410132739912, y:2.288418701011926,
  z:5.986027518654529, offGlass:false, incoming:13.150324203601372,
} as const;
const early = {
  ...exchange, reach:0.8767392028771289, speed:17.297036682766628, stretch:0.8987551118600292,
  target:{x:3.218950080179425,z:-7},preparation:0.4166666666666667,recoveryTicks:22,
} satisfies PracticeEvent;
const held = {
  ...exchange, reach:0.896026604533399, speed:22, stretch:0.918526841898089,requested:'pressure',
  resolved:'pressure', target:{x:0,z:-8.2},preparation:0.8749999999999997,recoveryTicks:22,
} satisfies PracticeEvent;
const coverage = { kind:'coverage',tick:242,chaser:'leo',cover:'mia',target:{x:-3.0074410506740543,z:-3.3} } as const;
const earlyCoverage = { ...coverage, target:{ x:-3.0074126415020634,z:-3.3 } };
const keepingPressure = { activeSample:{x:0,z:-1} } as const;
const accepted: Witness = {tick:244,aimCommand:{phase:'release',aim:null},
  athletes:[{id:'alex',stroke:{impact:241,end:263,madeContact:true,explicit:true}}],events:[held,coverage]};
const earlyReleased: Witness = {tick:243,aimCommand:null,
  athletes:[{id:'alex',stroke:{impact:241,end:263,madeContact:true}}],events:[early,earlyCoverage]};

describe('Held aim acknowledgment', () => {
  it('reports the actual held request after the f0074 Alex contact, never the early f0073 Auto contact', () => {
    expect(read(accepted,'en',keepingPressure)).toBe('Aim applied · Release');
    expect(read(accepted,'ru',keepingPressure)).toBe('Учтено. Отпустите');
    expect(read(earlyReleased,'en',{activeSample:null})).toBeUndefined();
    expect(read(earlyReleased,'en',keepingPressure)).toBeUndefined();
  });

  it('retains the old labels flag-off, accepts no pre-contact aim and describes a pressure request, not a promised drive', () => {
    const aiming: Witness = { tick:221, aimCommand:{phase:'holding',aim:{x:0,y:-1}},
      athletes:[{id:'alex',stroke:null}],events:[] };
    const committed: Witness = { tick:237, aimCommand:{phase:'committed',aim:{x:0,y:-1}},
      athletes:[{id:'alex',stroke:{impact:241,end:256,madeContact:false,explicit:true}}],events:[] };
    expect(read(aiming,'en')).toBe('Aim: drive · deep');
    expect(read(aiming,'en',keepingPressure)).toBe('Aim: pressure · deep');
    expect(read(committed,'en',keepingPressure)).toBe('Swing');
    expect(read(accepted,'en')).toBe('Release');
    expect(read(accepted,'ru')).toBe('Отпустите');
  });

  it('rejects canceled/released samples, a different held family, and the expired current stroke', () => {
    for (const sample of [null,{x:0,z:0},{x:0,z:1},{x:0,z:NaN}]) {
      expect(read(accepted,'en',{activeSample:sample})).toBe('Release');
    }
    expect(read({...accepted,tick:263},'en',keepingPressure)).toBe('Release');
    expect(read({...accepted,tick:240},'en',keepingPressure)).toBe('Release');
  });

  it('does not turn an older or different contact, unsupported resolve, whiff, serve or placed downgrade into a positive', () => {
    for (const event of [
      { ...held, actor:'mateo' }, { ...held, tick:240 }, { ...held, resolved:'placed' }, { ...held, resolved:'auto' },
      { ...held, requested:undefined }, { ...held, target:undefined }, { ...held, incoming:0 },
      { kind:'whiff', actor:'alex', tick:241, reason:'unreachable' },
    ] as const) expect(read({...accepted,events:[event]},'en',keepingPressure)).toBe('Release');
    expect(read({...accepted,events:[held,{...held,actor:'mia',tick:244}]},'en',keepingPressure)).toBe('Release');
    expect(read({...accepted,athletes:[{id:'alex',stroke:{...accepted.athletes[0]!.stroke!,madeContact:false}}]},'en',keepingPressure)).toBe('Release');
  });

  it('uses semantic finesse independent of the actual stroke kind or a claimed predicted result', () => {
    const finesse = { ...held, requested:'finesse', resolved:'finesse', action:'forehand' } as const;
    expect(read({...accepted,events:[finesse]},'en',{activeSample:{x:0,z:1}})).toBe('Aim applied · Release');
  });

  it('the extra held-V2 observation cannot consume input or mistake a canceled/repressed pointer for the old one', () => {
    const court = Object.assign(new EventTarget(), {
      getBoundingClientRect: () => ({ left:0, top:0, width:320, height:640 }),
      setPointerCapture() {}, hasPointerCapture: () => false,
    }) as unknown as HTMLElement;
    const stick = { style:{ setProperty() {}, removeProperty() {} } } as unknown as HTMLElement;
    const input = new CourtJoystick(court,stick,()=>true,()=>true,true,true,HELD_FAMILY_V2);
    const send = (kind:string,pointerId:number,dy=0) => court.dispatchEvent(Object.assign(new Event(kind),
      { pointerId, clientX:250, clientY:300+dy, button:0 }));
    send('pointerdown',1);
    send('pointermove',1,-48);
    expect(input.sampleRacket()).toEqual({held:true});
    expect(read(accepted,'en',{activeSample:input.sample()})).toBe('Aim applied · Release');
    expect(read(accepted,'en',{activeSample:input.sample()})).toBe('Aim applied · Release');
    send('pointercancel',1);
    send('pointerdown',2);
    send('pointermove',2,-48);
    expect(read(accepted,'en',{activeSample:input.sample()})).toBe('Release');
    expect(read(accepted,'en',{activeSample:input.sample()})).toBe('Release');
    expect(input.sampleRacket()).toEqual({held:false});
    expect(input.sample()).toEqual({x:0,z:-1});
    expect(input.sampleRacket()).toEqual({held:true});
    input.destroy();
  });

  it('keeps confirmation off by default and away from unsupported paths', () => {
    const q = new URLSearchParams('finish=1&beta=1&living=1&integrity=1&legacies=1&convergence=1&closure=1&experience=1&quickwins=1&premium2=1&complete=1&grand=1&floors=1&wave1=1&continuous=1&next=1&follow=1&journeys=1&outcomes=1&inc2=1&courtAimAck6=1');
    expect(enabled(q,'/playtest',true)).toBe(true);
    expect(enabled(q,'/playtest',false)).toBe(false);
    expect(enabled(q,'/practice/live',true)).toBe(false);
    q.delete('courtAimAck6');
    expect(enabled(q,'/playtest',true)).toBe(false);
  });
});

describe('Clubhouse Court presentation', () => {
  it('requires a single explicit opt-in and the supported career court', () => {
    expect(clubhouseCourtEnabled(new URLSearchParams('ux6=1'), '/playtest', true)).toBe(true);
    expect(clubhouseCourtEnabled(new URLSearchParams('ux6=1'), '/playtest/', true)).toBe(true);
    expect(clubhouseCourtEnabled(new URLSearchParams('ux6=1'), '/playtest', false)).toBe(false);
    expect(clubhouseCourtEnabled(new URLSearchParams('ux6=1'), '/practice/live', true)).toBe(false);
    for (const raw of ['', 'ux6=0', 'ux6=clubhouse', 'ux6=1&ux6=1', 'ux6=1&ux6=0']) {
      expect(clubhouseCourtEnabled(new URLSearchParams(raw), '/playtest', true)).toBe(false);
    }
  });

  it('names the held request without turning the separate acknowledgment on', () => {
    const holding: Witness = { ...accepted, aimCommand: { phase: 'holding', aim: { x: 0, y: -1 } } };
    expect(read(holding, 'en', undefined, true)).toBe('Aim: pressure · deep');
    expect(read(holding, 'ru', undefined, true)).toBe('Цель: давление · глубоко');
    expect(read(accepted, 'en', undefined, true)).toBe('Release');
    expect(read(earlyReleased, 'en', undefined, true)).toBeUndefined();
  });
});

it('adds the requested lateral lane while holding in the English court readout only', () => {
  const aiming: Witness = {
    tick: 221, aimCommand: { phase: 'holding', aim: { x: -.8, y: -.9 } },
    athletes: [{ id: 'alex', stroke: null }], events: [],
  };
  expect(read(aiming, 'en', undefined, true, true)).toBe('Aim: pressure · deep left');
  expect(read(aiming, 'en', undefined, true)).toBe('Aim: pressure · deep');
  expect(read(aiming, 'ru', undefined, true, true)).toBe(read(aiming, 'ru', undefined, true));
  expect(read({ ...aiming, aimCommand: null }, 'en', undefined, true, true)).toBeUndefined();
});
