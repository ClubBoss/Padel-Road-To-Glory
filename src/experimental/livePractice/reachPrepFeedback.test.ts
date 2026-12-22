import { describe, expect, it } from 'vitest';
import { a633CareerRiskVisible, a633HoldingSlowsMovement, heldPreparationAim, isA633CareerFeedback, heldPreparationVisible, preparationTenth, preparedOverheadContact, reachPrepCue, reachPrepFeedbackEnabled, visibleReachPrepCue } from './reachPrepFeedback';
import { practiceRehearsal, practiceRehearsalHref } from './practiceRehearsal';
import { fullStamina } from './unifiedStamina';
import { PracticePoint, RACKET_CONVERGENCE_V1, RACKET_D23_STAMINA_A633_CAREER, replayPoint } from './simulation';

describe('local reach and swing feedback', () => {
  it('requires one exact loopback opt-in on playtest and rejects incompatible flags', () => {
    const yes = 'http:' + '//127.0.0.1:4310/playtest?a633=1';
    expect(reachPrepFeedbackEnabled(new URL(yes+'&ownWarmup1=1'))).toBe(true);
    for (const url of [yes.replace('127.0.0.1','invalid.test'),yes.replace('playtest','practice/live'),
      yes.replace('=1','=0'),yes+'&a633=1',yes+'&proof=1',yes+'&reachPrep1=1',yes+'&courtBallGap3=1',yes+'&courtBallOnset1=1',yes.split('?')[0]!]) {
      expect(reachPrepFeedbackEnabled(new URL(url))).toBe(false);
    }
  });

  it('allows only the unchanged fixed glass rehearsal, never a different feed, override or debug route', () => {
    const origin = 'http:' + '//127.0.0.1:4310';
    const allowed = new URL(practiceRehearsalHref('glass','en')+'&a633=1',origin);
    expect(reachPrepFeedbackEnabled(allowed)).toBe(true);
    allowed.searchParams.delete('a633');
    expect(practiceRehearsal(allowed.pathname,allowed.searchParams,false,'intermediate')).toBe('glass');
    for(const tail of ['&proof=1','&seed=16','&a633=1','&setup=intermediate','&specialize=power'])
      expect(reachPrepFeedbackEnabled(new URL(allowed.href+'&a633=1'+tail))).toBe(false);
    expect(reachPrepFeedbackEnabled(new URL(practiceRehearsalHref('overhead','en')+'&a633=1',origin))).toBe(true);
    expect(reachPrepFeedbackEnabled(new URL(practiceRehearsalHref('volley','en')+'&a633=1',origin))).toBe(false);
  });

  it('distinguishes real own automatic windup and authoritative contact without modifying a point', () => {
    const point = new PracticePoint('glass', 16, undefined, undefined, 'near', undefined, RACKET_CONVERGENCE_V1);
    let first, last;
    let foundPreparation=false, foundContact=false;
    for(let i=0;i<550&&!point.result;i++){
      point.step(null);
      const stroke=point.athletes[0]!.stroke;
      if(!stroke)continue;
      const snapshot={tick:point.tick,stroke,events:point.events,visibleAfter:-1};
      const before=JSON.stringify(point.replayData());
      const cue=reachPrepCue(snapshot);
      expect(JSON.stringify(point.replayData())).toBe(before);
      if(cue==='preparing'){foundPreparation=true;first=snapshot;}
      if(cue==='contact'){foundContact=true;last=snapshot;break;}
    }
    expect(foundPreparation&&foundContact).toBe(true);
    expect(reachPrepCue({...first!,stroke:{...first!.stroke!,explicit:true}})).toBe('committed');
    expect(reachPrepCue({...last!,visibleAfter:last!.tick})).toBeUndefined();
    expect(reachPrepCue({...last!,events:[]})).toBeUndefined();
    const contact=last!.events.at(-1)!;
    expect(contact.kind).toBe('stroke');
    if(contact.kind!=='stroke')throw new Error('Expected an authoritative contact');
    expect(reachPrepCue({...last!,events:[{...contact,incoming:0}]})).toBeUndefined();
    expect(reachPrepCue({...last!,events:[contact,{...contact,actor:'mateo'}]})).toBeUndefined();
    expect(reachPrepCue({...last!,stroke:{...last!.stroke!,madeContact:false}})).toBeUndefined();
  });

  it('marks actual held non-consumed preparation, not elapsed time, fake force or a cancelled pointer', () => {
    const point = new PracticePoint('glass', 16, undefined, undefined, 'near', undefined, RACKET_CONVERGENCE_V1);
    while(point.ready) point.step(null);
    const state = (hasCurrentAim:boolean) => ({phase:point.aimCommand?.phase,hasCurrentAim,preparation:point.athletes[0]?.preparation});
    expect(heldPreparationVisible(state(false))).toBe(false);
    point.step(null,{x:0,y:.9},{held:true});
    expect(heldPreparationVisible(state(true))).toBe(true);
    expect(heldPreparationAim(point.aimCommand?.aim?.y)).toBe('lob');
    expect(heldPreparationAim(-.2)).toBe('pressure');
    expect(preparationTenth(0)).toBe(0);
    expect(preparationTenth(.65)).toBe(7);
    expect(preparationTenth(1)).toBe(10);
    for(const prep of [undefined,-.05,1.1,NaN,Infinity])expect(preparationTenth(prep)).toBeUndefined();
    for(const y of [undefined,0,NaN,Infinity])expect(heldPreparationAim(y)).toBeUndefined();
    expect(heldPreparationVisible(state(false))).toBe(false); // pointer lifted before the next tick
    expect(heldPreparationVisible({...state(true),preparation:0})).toBe(false);
    expect(heldPreparationVisible({...state(true),preparation:Infinity})).toBe(false);
    expect(heldPreparationVisible({...state(true),phase:'committed'})).toBe(false);
    point.step(null,null,{held:false});
    expect(heldPreparationVisible(state(false))).toBe(false);
  });

  it('reports prepared overhead only from the first authoritative own rally contact', () => {
    const strike = {kind:'stroke',tick:10,actor:'alex',action:'smash',x:0,y:2,z:3,
      reach:.5,offGlass:false,speed:23,incoming:12,stretch:.5,preparation:.7} as const;
    expect(preparedOverheadContact([strike])).toBe('smash');
    expect(preparedOverheadContact([{...strike,action:'bandeja'}])).toBe('bandeja');
    expect(preparedOverheadContact([{...strike,actor:'mia'},strike])).toBe('smash');
    for(const pre of [{...strike,action:'forehand' as const},{...strike,preparation:0},{...strike,preparation:NaN}])
      expect(preparedOverheadContact([pre,strike])).toBeUndefined();
    expect(preparedOverheadContact([{...strike,incoming:0}])).toBeUndefined();
    expect(preparedOverheadContact([])).toBeUndefined();
  });

  it('always gives existing controls and cues the line; it never shows paused, after a result or at fast speed', () => {
    const state={phase:'live',pace:1,cue:'contact' as const,hold:false,release:false,fastTouch:false,rallyCounter:false,changeover:false,menu:false};
    expect(visibleReachPrepCue(state)).toBe('contact');
    for (const change of [{phase:'ready'},{phase:'paused'},{phase:'ended'},{pace:2},
      {priority:'aim'},{priority:'cue'},{hold:true},{release:true},{fastTouch:true},
      {rallyCounter:true},{changeover:true},{menu:true}]) expect(visibleReachPrepCue({...state,...change})).toBeUndefined();
  });
});

describe('frozen ordinary A633 career feedback only', () => {
  const input = {ordinary:true,execution:'racket-d23-rpg-stamina-a633-1',
    frozen:{a633CareerV1:1,staminaCareerV1:1,champion:false}};
  it('requires the actual exact mapped execution and current ordinary frozen markers', () => {
    expect(isA633CareerFeedback(input)).toBe(true);
    const combined={...input,execution:'racket-d23-rpg-stamina-a633-techniques-1',frozen:{...input.frozen,unifiedAlphaV1:1}};
    expect(isA633CareerFeedback(combined)).toBe(true);
    expect(isA633CareerFeedback({...combined,frozen:input.frozen})).toBe(false);
    expect(isA633CareerFeedback({...combined,execution:input.execution})).toBe(false);
    for (const bad of [{ordinary:false},{execution:'racket-d23-rpg-stamina-1'},
      {execution:'racket-a633-preparation-risk-v1'},
      {frozen:{...input.frozen,a633CareerV1:0}},{frozen:{...input.frozen,staminaCareerV1:0}},
      {frozen:{...input.frozen,champion:true}},{frozen:{...input.frozen,bo3Leg:{ordinal:2}}}])
      expect(isA633CareerFeedback({...input,...bad})).toBe(false);
  });

  it('shows measured contact scatter only in the completed quiet 1x point', () => {
    const race={active:true,phase:'ended',pace:1,menu:false,priority:false,hasRisk:true};
    expect(a633CareerRiskVisible(race)).toBe(true);
    for (const denied of [{active:false},{phase:'ready'},{phase:'live'},{phase:'paused'},
      {pace:2},{menu:true},{priority:true},{hasRisk:false}])
      expect(a633CareerRiskVisible({...race,...denied})).toBe(false);
  });
});

it('reports the engine mobility penalty only during an admitted A633 Manual hold', () => {
  const snapshot = {career:true, held:true, preparationMobility:0.85};
  expect(a633HoldingSlowsMovement(snapshot)).toBe(true);
  for (const invalid of [{career:false},{held:false},{preparationMobility:undefined},
    {preparationMobility:NaN},{preparationMobility:1},{preparationMobility:0},
    {preparationMobility:-1}]) {
    expect(a633HoldingSlowsMovement({...snapshot,...invalid})).toBe(false);
  }
});

it('observes held slowdown and cancellation in a served Unified Stamina point without altering its replay', () => {
  const p = new PracticePoint('serve',16,undefined,undefined,'near',
    {server:'mia',deuce:true,attempt:1},RACKET_D23_STAMINA_A633_CAREER,undefined,
    {version:1,far:['all_rounder','defensive_retriever']},fullStamina());
  const mobilityCue = () => a633HoldingSlowsMovement({
    career:true,held:p.aimCommand?.phase==='holding',preparationMobility:p.athletes[0]?.preparationMobility,
  });
  while (!p.result && p.tick < 560 && !mobilityCue()) {
    const held = p.tick > 145;
    p.step(null,held?{x:-0.35,y:-0.7}:null,{held});
  }
  expect(mobilityCue()).toBe(true);
  expect(p.athletes[0]?.stroke).toBeNull();
  p.step({x:0.2,z:0},null,{held:false});
  expect(mobilityCue()).toBe(false);
  expect(p.authority).toBe('manual');
  expect(p.athletes[0]?.preparationMobility).toBe(1);
  while (!p.result && p.tick < 1800) p.step(null,null,{held:false});
  expect(p.result).toBeDefined();
  expect(replayPoint(p.replayData()).events).toEqual(p.events);
});
