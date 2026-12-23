import {describe,expect,it} from 'vitest';
import { summarizeLivePoints } from './liveMatchReadout';
import type { PracticeEvent } from './simulation';
import { breakTacticalAdvice, breakTacticalAdviceCopy, atOptionalBreak, opponentResponse, phaseContactEvidence, summarizeAgencyChange } from './sportingAgency';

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
 const shot=(kind:'deep'|'short'|'glass'|'lob',actor:'mia'|'leo'|'alex'='mia')=>({
   ...hit(6,actor==='leo'?'mia':actor,kind==='glass'),actor,
   ...(kind==='lob'?{action:'lob' as const,rivalDecision:'deep_corner' as const}:kind==='deep'?{rivalDecision:'deep_corner' as const}:
    kind==='short'?{rivalDecision:'front_corner' as const}:{}),
 });
 it('rejects one long exchange and glass-only reads; counts overlapping deep/lob contacts once',()=>{
   expect(breakTacticalAdvice([{events:[shot('lob'),shot('lob'),shot('deep')]}],'balanced')).toBeUndefined();
   expect(breakTacticalAdvice([{events:[shot('glass'),shot('glass')]},{events:[shot('glass')]}],'balanced')).toBeUndefined();
   expect(breakTacticalAdvice([{events:[shot('lob'),shot('deep')]},{events:[shot('deep','leo'),shot('deep','alex')]}],'balanced'))
     .toEqual({plan:'patient_defense',evidence:{contacts:3,rallies:2}});
 });
 it('uses the same evidence and plan for the clue, and stays quiet if that plan is already active',()=>{
   const short=[{events:[shot('short'),shot('short')]},{events:[shot('short','leo')]}];
   const advice=breakTacticalAdvice(short,'defensive');
   expect(advice?.plan).toBe('net_pressure');
   expect(breakTacticalAdviceCopy(advice,en=>en)).toContain('3 short corners across 2 rallies');
   expect(breakTacticalAdviceCopy(advice,(_en,ru)=>ru)).toContain('Короткие углы: 3');
   expect(breakTacticalAdvice(short,'attacking')).toBeUndefined();
   const mixed=[...short,{events:[shot('lob'),shot('deep')]},{events:[shot('deep','leo')]}];
   expect(breakTacticalAdvice(mixed,'attacking')?.plan).toBe('balanced');
   expect(breakTacticalAdvice(mixed,'balanced')).toBeUndefined();
 });
});
