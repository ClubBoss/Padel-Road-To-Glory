import {describe,expect,it} from 'vitest';
import { summarizeLivePoints } from './liveMatchReadout';
import type { PracticeEvent } from './simulation';
import { observeRivalResponses, breakTacticalAdvice, breakTacticalAdviceCopy, atOptionalBreak, opponentResponse, phaseContactEvidence, summarizeAgencyChange } from './sportingAgency';

const lobs = summarizeLivePoints([{events:Array.from({length:4},()=>({kind:'stroke',incoming:1,actor:'mia',action:'lob'} as PracticeEvent))}]);
const hit=(z:number,actor:'alex'|'mateo'|'mia'='alex',offGlass=false):PracticeEvent=>({kind:'stroke',tick:1,incoming:1,actor,action:'forehand',x:0,y:1,z,offGlass,reach:1,speed:1,stretch:0});

describe('optional ordinary tactical decision',()=>{
  it('does not stop Unified Auto unless explicitly requested and keeps existing other profiles',()=>{
    expect(atOptionalBreak(true,true,true,false)).toBe(false);
    expect(atOptionalBreak(true,true,true,true)).toBe(true);
    expect(atOptionalBreak(true,false,true,false)).toBe(true);
    expect(atOptionalBreak(false,true,true,true)).toBe(false);
    expect(atOptionalBreak(true,true,false,true)).toBe(false);
  });
  it('requires real observed activity and suggests an option, not a win or an automatic switch',()=>{
    expect(opponentResponse(lobs,'balanced')).toMatchObject({plan:'patient_defense',kind:'lobs',count:4});
    expect(opponentResponse(lobs,'defensive')).toBeUndefined();
    expect(opponentResponse(summarizeLivePoints([]),'balanced')).toBeUndefined();
  });
  it('responds differently to short corners, lobs and alternating depth',()=>{
    const base=summarizeLivePoints([]), withFar=(signals:Partial<typeof base.far>)=>({...base,far:{...base.far,...signals}});
    expect(opponentResponse(withFar({frontCorners:4}),'defensive')).toMatchObject({plan:'net_pressure',kind:'short'});
    expect(opponentResponse(withFar({lobs:4,frontCorners:4}),'attacking')).toMatchObject({plan:'balanced',kind:'mixed'});
    expect(opponentResponse(withFar({lobs:4,frontCorners:4}),'balanced')).toBeUndefined();
    expect(opponentResponse(withFar({lobs:4,frontCorners:1,glassReturns:7}),'balanced')).toMatchObject({plan:'patient_defense',kind:'lobs'});
    expect(opponentResponse(withFar({deepCorners:8}),'balanced')).toBeUndefined();
  });
  it('compares equal scored-point windows and uses actual near contacts, not score or opponent shots',()=>{
    const point=(gamesPlayer:number,gamesOpponent:number,events:PracticeEvent[])=>({scoreAfter:{gamesPlayer,gamesOpponent},events});
    const before=[point(0,0,[hit(6),hit(8,'mateo',true)]),point(1,0,[hit(5)])];
    const after=[point(1,0,[hit(3),hit(4,'mateo')]),point(1,1,[hit(2,'mia'),hit(2.5)]),point(2,1,[hit(9)])];
    expect(phaseContactEvidence(after.slice(0,2))).toEqual({rallies:2,contacts:3,netContacts:2,glassReturns:0,manual:0});
    expect(summarizeAgencyChange([...before,...after])).toEqual({
      before:{rallies:2,contacts:3,netContacts:0,glassReturns:1,manual:0},
      after:{rallies:2,contacts:3,netContacts:2,glassReturns:0,manual:0},
    });
    expect(summarizeAgencyChange(before)).toBeUndefined();
  });
});

import {scoutPressure, scoutPressureCopy, pairContribution, pairContributionCopy, observedTacticalOption, precedingContactRally} from './sportingAgency';
describe('observational scouting on the actual court',()=>{
  const deep=(actor:'mia'|'leo')=>({...hit(6,'mia'),actor,rivalDecision:'deep_corner' as const});
  it('does not invent a repeated rival tendency from a single long rally',()=>{
    expect(scoutPressure([{events:[deep('leo'),deep('leo'),deep('leo')]}])).toBeUndefined();
    expect(scoutPressure([{events:[deep('leo'),deep('leo')]},{events:[deep('leo')]}])).toEqual({actor:'leo',kind:'deep',contacts:3,rallies:2});
  });
  it('offers an existing defensive option for repeated deep corners, never changes the plan',()=>{
    const rallies=[{events:[deep('leo'),deep('leo')]},{events:[deep('leo')]}];
    const signal=scoutPressure(rallies);
    expect(observedTacticalOption(summarizeLivePoints(rallies),'attacking',signal)).toBe('patient_defense');
    expect(observedTacticalOption(summarizeLivePoints(rallies),'defensive',signal)).toBeUndefined();
    expect(scoutPressureCopy(signal,a=>a==='leo'?'Sam':a,(en)=>en)).toContain('Sam: 3 deep corners across 2 rallies');
  });
  it('does not select an earlier favorable rally when the last one had no contacts',()=>{
    expect(precedingContactRally([{events:[hit(2)]},{events:[hit(3,'mia')]}])).toBeUndefined();
    expect(precedingContactRally([{events:[hit(8)]},{events:[hit(2,'mateo'),hit(7)]}])).toMatchObject({contacts:2,netContacts:1});
  });
  it('names the real partner and does not attribute Alex or rival contacts to them',()=>{
    const facts=pairContribution([{events:[hit(5),hit(7,'mateo',true),hit(3,'mia'),hit(2,'mateo')]}]);
    expect(facts).toMatchObject({alex:1,mateo:2,partnerGlass:1});
    expect(pairContributionCopy(facts,a=>a==='mateo'?'Mateo':a,en=>en)).toContain('Mateo: 2 returns, 1 off glass');
  });
});

describe('scored-rally break advice',()=>{
 const shot=(kind:'deep'|'short'|'glass'|'lob'):PracticeEvent=>({
   ...hit(-6,'mia',kind==='glass'),
   ...(kind==='lob'?{action:'lob' as const,rivalDecision:'deep_corner' as const}:kind==='deep'?{rivalDecision:'deep_corner' as const}:
    kind==='short'?{rivalDecision:'front_corner' as const}:{}),
 } as PracticeEvent);
 const floor=(z:number):PracticeEvent=>({kind:'surface',tick:1,surface:'floor',x:1,z,y:0,team:'near'});
 const reply=(z:number,stretched=false,overhead=false,offGlass=false):PracticeEvent=>({
   ...hit(z,'alex',offGlass),stretch:stretched?0.8:0.3,action:overhead?'smash':'forehand'
 } as PracticeEvent);
 const end:PracticeEvent={kind:'point',tick:1,winner:'near',reason:'second_bounce'};
 const rally=(...events:PracticeEvent[])=>({events:[...events,end]});
 const lob=()=>[shot('lob'),reply(4,true,true)];
 const short=()=>[shot('short'),floor(3),reply(3,true)];
 it('does not turn many comfortable intercepts into a direction recommendation',()=>{
   const points=[rally(shot('lob'),reply(3,false,true),shot('lob'),reply(3,false,true)),rally(shot('lob'),reply(4,false,true))];
   expect(observeRivalResponses(points).deep).toMatchObject({attempts:3,intercepted:3,comfortable:3,pressure:0});
   expect(breakTacticalAdvice(points,'balanced')).toBeUndefined();
 });
 it('counts a repeated difficult overhead reply, not the attempted lob alone',()=>{
   const points=[rally(...lob(),...lob()),rally(...lob())];
   expect(observeRivalResponses(points).deep).toMatchObject({attempts:3,intercepted:3,stretched:3,pressure:3,pressureRallies:2,bouncedDeep:0});
   expect(breakTacticalAdvice(points,'balanced')).toMatchObject({plan:'patient_defense',evidence:{pressure:3,pressureRallies:2}});
   expect(breakTacticalAdvice(points,'defensive')).toBeUndefined();
   expect(breakTacticalAdvice([rally(...lob(),...lob(),...lob())],'balanced')).toBeUndefined();
 });
 it('counts actual landing depth, not the intended short shot if it landed deep',()=>{
   const points=[rally(shot('short'),floor(8),reply(8,true),shot('short'),floor(7),reply(7,true)),rally(shot('short'),floor(9),reply(9,true))];
   expect(observeRivalResponses(points).short).toMatchObject({attempts:3,bouncedDeep:3,pressure:0});
   expect(breakTacticalAdvice(points,'defensive')).toBeUndefined();
 });
 it('uses the same evidence and plan for the clue, and stays quiet if that plan is already active',()=>{
   const points=[rally(...short(),...short()),rally(...short())];
   const advice=breakTacticalAdvice(points,'defensive');
   expect(advice?.plan).toBe('net_pressure');
   expect(breakTacticalAdviceCopy(advice,en=>en)).toContain('3 of 3');
   expect(breakTacticalAdviceCopy(advice,(_en,ru)=>ru)).toContain('3 из 3');
   expect(breakTacticalAdvice(points,'attacking')).toBeUndefined();
   const mixed=[...points,rally(...lob(),...lob()),rally(...lob())];
   expect(breakTacticalAdvice(mixed,'attacking')?.plan).toBe('balanced');
   expect(breakTacticalAdvice(mixed,'balanced')).toBeUndefined();
 });
 it('requires a meaningful share of difficult replies; incomplete rallies and rival glass alone do not establish pressure',()=>{
   const points=[rally(...lob(),...lob(),shot('lob'),reply(3,false,true),shot('lob'),reply(3,false,true)),
     rally(...lob(),shot('lob'),reply(3,false,true),shot('lob'),reply(3,false,true),shot('lob'),reply(3,false,true))];
   expect(observeRivalResponses(points).deep).toMatchObject({attempts:8,pressure:3});
   expect(breakTacticalAdvice(points,'balanced')).toBeUndefined();
   expect(breakTacticalAdvice([{events:[shot('lob'),shot('lob')]},rally(shot('lob'))],'balanced')).toBeUndefined();
   expect(breakTacticalAdvice([rally(shot('glass'),shot('glass')),rally(shot('glass'))],'balanced')).toBeUndefined();
 });
 it('distinguishes a legal bounce and glass return from a terminal unreturned ball or reply error',()=>{
   const glass:PracticeEvent={kind:'surface',tick:1,surface:'glass',wall:'rear_near',x:1,z:10,y:1,team:'near'};
   const miss:PracticeEvent={kind:'point',tick:1,winner:'far',reason:'second_bounce',terminal:{kind:'winner',actor:'mia',team:'far',action:'lob'}};
   const err:PracticeEvent={kind:'point',tick:1,winner:'far',reason:'net',terminal:{kind:'forced_error',actor:'alex',team:'near',action:'forehand'}};
   expect(observeRivalResponses([rally(shot('lob'),floor(8),glass,reply(8,false,false,true)),
    {events:[shot('lob'),floor(8),glass,floor(7),miss]},
    {events:[shot('deep'),floor(7),reply(7,false),err]}]).deep)
    .toMatchObject({attempts:3,bouncedDeep:3,glassReturns:1,unreturned:1,returnErrors:1,pressure:2,comfortable:1});
 });
});

it('describes a real first reply, not a serve or a predicted tactic effect',async()=>{
  const {firstPlayedPairReply,pairReplyCopy}=await import('./sportingAgency');
  const events:PracticeEvent[]=[{...hit(3,'alex'),incoming:0} as PracticeEvent,hit(3,'mia'),{...hit(7,'mateo'),action:'lob'} as PracticeEvent,hit(6,'alex')];
  const reply=firstPlayedPairReply(events);
  expect(reply).toEqual({actor:'mateo',action:'lob'});
  expect(firstPlayedPairReply(events.slice(0,2))).toBeUndefined();
  expect(pairReplyCopy(reply!,a=>a,e=>e)).toBe('First reply: mateo · lob');
});
