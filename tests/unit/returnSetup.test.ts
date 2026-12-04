import {describe,it,expect} from 'vitest';
import {createInitialAthleteState} from '../../src/core/engine';
import {evaluateReturnSetup,returnSetupAdvantage,validReturnSetup,openingTransition,validOpeningTransition} from '../../src/core/match/returnSetup';
import {simulatePracticeMatch} from '../../src/core/match/practiceMatch';
import {validRecordedMatch} from '../../src/core/match/recordedMatchValidation';
import {playLocalFixture} from '../../src/core/match/localLeague';
import {parseAndVerifyEnvelope,serializeEnvelope} from '../../src/adapters/storage/saveStorage';

describe('Evaluated opening return',()=>{
 it('uses receiver control, agility, rival serve strength and condition before the outcome',()=>{
  const equal={power:8,agility:8,control:8};
  const weak={power:8,agility:4,control:4};
  const good=evaluateReturnSetup('opponent_pair',equal,equal,0,0,0.4);
  const poor=evaluateReturnSetup('opponent_pair',weak,equal,0,0,0.4);
  expect(good.quality).toBe('deep');expect(poor.quality).toBe('short');
  expect(returnSetupAdvantage(good)).toBeGreaterThan(returnSetupAdvantage(poor));
  expect(evaluateReturnSetup('opponent_pair',equal,{...equal,power:16},0,0,0.4).quality).toBe('short');
  expect(evaluateReturnSetup('opponent_pair',equal,equal,-3,2,0.4).quality).toBe('short');
  expect(returnSetupAdvantage({...good,receivingPair:'opponent_pair'})).toBe(-returnSetupAdvantage(good));
 });
 it('records a real opening exchange consistent with the trace and excludes serve and error contexts',()=>{
  const s=createInitialAthleteState('cafe_runner',1000);
  const before=JSON.stringify(s);let deep=0,short=0;
  for(let i=0;i<100;i++){
   const m=simulatePracticeMatch(s,'opening:'+i);
   expect(validRecordedMatch(m)).toBe(true);
   expect(simulatePracticeMatch(s,'opening:'+i)).toEqual(m);
   for(const e of m.events){
    if(e.shotType==='unforced_error'||e.learningContext==='serve'){expect(e.returnSetup).toBeUndefined();continue;}
    const setup=e.returnSetup!;
    expect(validReturnSetup(setup,e.rally)).toBe(true);
    expect(validOpeningTransition(setup,e.rally,e.learningContext)).toBe(true);
    expect(setup.transition?.contest).toBe(e.learningContext);
    expect(e.rally!.strokes[2]!.shot).toBe(setup.transition?.response);
    const badTrace={...e.rally!,strokes:e.rally!.strokes.map((stroke,j)=>j===1?{...stroke,to:null}:stroke)};
    expect(validReturnSetup(setup,badTrace as unknown as NonNullable<typeof e.rally>)).toBe(false);
    expect(e.rally!.strokes[1]!.pair).toBe(setup.receivingPair);
    if(setup.quality==='deep')deep++;else short++;
   }
   const legacy={...m,events:m.events.map(({returnSetup:_,...rest})=>rest)};
   expect(validRecordedMatch(legacy)).toBe(true);
   const at=m.events.findIndex(e=>e.returnSetup);
   if(at>=0){
    const e=m.events[at]!,setup=e.returnSetup!;
    const altered={...m,events:m.events.map((x,j)=>j===at?{...e,returnSetup:{...setup,quality:setup.quality==='deep'?'short' as const:'deep' as const}}:x)};
    expect(validRecordedMatch(altered)).toBe(false);
   }
  }
  expect(deep).toBeGreaterThan(0);expect(short).toBeGreaterThan(0);
  expect(JSON.stringify(s)).toBe(before);
 });
 it('improving control and agility raises deep return rate without guaranteeing wins',()=>{
  const s=createInitialAthleteState('cafe_runner',1000);
  const strong={...s,axes:{...s.axes,control:15,agility:15}};
  const rate=(m:ReturnType<typeof simulatePracticeMatch>)=>{
   const returns=m.events.filter(e=>e.returnSetup?.receivingPair==='player_pair');
   return returns.filter(e=>e.returnSetup?.quality==='deep').length/Math.max(1,returns.length);
  };
  let base=0,better=0;
  for(let i=0;i<120;i++){base+=rate(simulatePracticeMatch(s,'receive:'+i));better+=rate(simulatePracticeMatch(strong,'receive:'+i));}
  expect(better).toBeGreaterThan(base+10);
 });
 it('links return quality to a real next contest while retaining tactical intent',()=>{
  const deep={version:'return_v1',receivingPair:'player_pair',quality:'deep'} as const;
  const short={...deep,quality:'short'} as const;
  expect(openingTransition(deep,'bandeja',0)).toEqual({response:'lob',contest:'volley'});
  expect(openingTransition(short,'bandeja',0)).toEqual({response:'volley',contest:'lob'});
  expect(openingTransition(deep,'glass_return',0.8).contest).toBe('glass_return');
  expect(openingTransition({...deep,receivingPair:'opponent_pair'},'smash',0).contest).toBe('lob');
  const s=createInitialAthleteState('cafe_runner',1000);
  const m=simulatePracticeMatch(s,'transition-validation');
  const event=m.events.find(e=>e.returnSetup?.transition)!;
  const setup=event.returnSetup!;
  expect(validOpeningTransition({...setup,transition:undefined},event.rally,event.learningContext)).toBe(true);
  expect(validOpeningTransition({...setup,transition:{...setup.transition!,response:setup.transition!.response==='lob'?'volley':'lob'}},event.rally,event.learningContext)).toBe(false);
  const altered={...m,events:m.events.map(e=>e===event?{...e,returnSetup:{...setup,transition:{...setup.transition!,contest:setup.transition!.contest==='lob'?'volley' as const:'lob' as const}}}:e)};
  expect(validRecordedMatch(altered)).toBe(false);
 });
 it('keeps the immutable career opening through save/reload',()=>{
  const s={...createInitialAthleteState('cafe_runner',1000),careerStarted:true};
  const r=playLocalFixture(s,'court_opening',2000,0);
  expect(r.receipt?.match.events.some(e=>e.returnSetup)).toBe(true);
  const restored=parseAndVerifyEnvelope(serializeEnvelope(r.state,3000)).state!;
  expect(restored.league.results[0]?.match).toEqual(r.receipt!.match);
  expect(playLocalFixture(restored,'court_opening',4000,0).state).toBe(restored);
 });
});
