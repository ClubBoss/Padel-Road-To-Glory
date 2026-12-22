import { describe, expect, it } from 'vitest';
import type { PointResult } from '../livePractice/ball';
import type { PracticeEvent, Terminal } from '../livePractice/simulation';
import { isDecisiveGlassReturn, pointFeedback } from './playtestFeedback';

const result: PointResult = { winner:'near', reason:'second_bounce' };
const terminal: Terminal = { kind:'winner', actor:'alex', team:'near', action:'glass_recover_bh' };
const stroke: Extract<PracticeEvent, {kind:'stroke'}> = { kind:'stroke', tick:14, actor:'alex', action:'glass_recover_bh',
  x:1, y:.4, z:8, reach:.7, offGlass:true, speed:14, stretch:.8, incoming:8 };
const en = (s:string) => s;
const ru = (_:string, s:string) => s;

describe('decisive glass return in the existing point detail', () => {
  it('attributes the actual decisive contact without claiming a manual input or changing the winner', () => {
    const glass = isDecisiveGlassReturn(result,terminal,stroke);
    expect(glass).toBe(true);
    const names = {alex:'Alex',mateo:'Mateo'};
    expect(pointFeedback(result,terminal,undefined,names,'Mia & Leo',en,glass)).toEqual({
      title:'Point · Alex & Mateo', detail:'Alex · Glass return · second bounce',
    });
    expect(pointFeedback(result,terminal,undefined,names,'Mia & Leo',ru,glass).detail)
      .toBe('Alex · Возврат от стекла · второй отскок');
    expect(pointFeedback(result,terminal,undefined,names,'Mia & Leo',en).detail).toBe('Alex · Second bounce');
  });

  it('rejects non-decisive contacts, faults, actor or side mismatches, and missing evidence', () => {
    expect(isDecisiveGlassReturn(result,terminal,{ ...stroke, offGlass:false })).toBe(false);
    expect(isDecisiveGlassReturn(result,terminal,{ ...stroke, actor:'mateo' })).toBe(false);
    expect(isDecisiveGlassReturn(result,{ ...terminal, team:'far' },stroke)).toBe(false);
    expect(isDecisiveGlassReturn(result,{ ...terminal, kind:'forced_error' },stroke)).toBe(false);
    expect(isDecisiveGlassReturn({ ...result, reason:'net' },terminal,stroke)).toBe(false);
    expect(isDecisiveGlassReturn(result,undefined,stroke)).toBe(false);
    expect(isDecisiveGlassReturn(result,terminal,undefined)).toBe(false);
    expect(pointFeedback({ ...result, reason:'service_fault' },undefined,'fault',{},'Opponents',en,true).title)
      .toBe('First serve fault');
  });
});

describe('decisive ordinary Live rally feedback',()=>{
  it('attributes a real smash or volley winner, not a previous contact, faulty shot, protected match or serve',async()=>{
    const {decisiveRallyContact}=await import('./playtestFeedback');
    const ctx={ordinary:true,execution:undefined,scale:'pair-relative' as const};
    const smash={...stroke,action:'smash' as const,actor:'mateo' as const,offGlass:false};
    const winner={...terminal,actor:'mateo' as const,action:'smash' as const};
    const cue=decisiveRallyContact(result,winner,smash,ctx);
    expect(cue).toEqual({kind:'smash'});
    expect(pointFeedback(result,winner,undefined,{alex:'Alex',mateo:'Mateo'},'Mia & Leo',en,false,cue).detail).toBe('Mateo · Smash · second bounce');
    expect(pointFeedback(result,winner,undefined,{alex:'Alex',mateo:'Mateo'},'Mia & Leo',ru,false,cue).detail).toBe('Mateo · Смэш · второй отскок');
    const volley={...smash,action:'volley_fh' as const};
    expect(decisiveRallyContact(result,{...winner,action:'volley_fh'},volley,ctx)).toEqual({kind:'volley'});
    expect(decisiveRallyContact(result,winner,{...smash,actor:'alex'},ctx)).toBeUndefined();
    expect(decisiveRallyContact(result,winner,{...smash,incoming:0},ctx)).toBeUndefined();
    expect(decisiveRallyContact(result,{...winner,kind:'forced_error'},smash,ctx)).toBeUndefined();
    expect(decisiveRallyContact({...result,reason:'net'},winner,smash,ctx)).toBeUndefined();
    expect(decisiveRallyContact(result,winner,smash,{...ctx,ordinary:false})).toBeUndefined();
  });
});

it('uses a learned decisive technique only from the exact frozen ordinary setup, not merely an available label',async()=>{
  const {decisiveRallyContact}=await import('./playtestFeedback');
  const {stageSetup}=await import('../livePractice/careerSetup');
  const {INTEGRATED_RPG_V5}=await import('../livePractice/heroMasteryV1');
  const {CONVERGENCE_SCALE}=await import('../livePractice/sportingSetup');
  const {RACKET_D23_STAMINA_TECHNIQUES}=await import('../livePractice/simulation');
  const setup={...stageSetup('early').setup,staminaCareerV1:1 as const,heroMasteryV1:INTEGRATED_RPG_V5,
    opponentPolicyV1:{version:1 as const,far:['all_rounder','all_rounder'] as const},
    progression:{endurance:0,angle:false},
    techniqueLoadoutV1:{profile:'ordinary-techniques-v1' as const,active:[{id:'overhead_finish' as const,tier:1 as const}]}};
  const ctx={ordinary:true,execution:RACKET_D23_STAMINA_TECHNIQUES,scale:CONVERGENCE_SCALE,setup};
  const winner={...terminal,action:'smash' as const};
  const hit={...stroke,action:'smash' as const,offGlass:false,technique:'overhead_finish' as const};
  const cue=decisiveRallyContact(result,winner,hit,ctx);
  expect(cue).toEqual({kind:'technique',id:'overhead_finish'});
  expect(pointFeedback(result,winner,undefined,{alex:'Alex'},'Mia & Leo',en,false,cue).detail).toBe('Alex · Overhead Finish · second bounce');
  expect(decisiveRallyContact(result,winner,hit,{...ctx,setup:{...setup,techniqueLoadoutV1:{...setup.techniqueLoadoutV1,active:[]}}})).toEqual({kind:'smash'});
  expect(decisiveRallyContact(result,winner,{...hit,technique:'patient_bandeja'},ctx)).toEqual({kind:'smash'});
});

it('names actual direct losing-side contacts, never a prior shot or a legal winning bounce',async()=>{
 const {terminalErrorContact}=await import('./playtestFeedback');
 const ctx={ordinary:true,execution:undefined,scale:'pair-relative' as const};
 const losing={...terminal,kind:'unforced_error' as const,action:'smash' as const,team:'near' as const};
 const shot={...stroke,action:'smash' as const,offGlass:false};
 const lost={...result,winner:'far' as const,reason:'direct_wall' as const};
 const contact=terminalErrorContact(lost,losing,shot,ctx);
 expect(contact).toEqual({kind:'smash'});
 expect(pointFeedback(lost,losing,undefined,{alex:'Alex'},'Mia & Leo',en,false,undefined,contact).detail).toBe('Alex · Smash · Wall or fence before bounce');
 expect(pointFeedback(lost,losing,undefined,{alex:'Alex'},'Mia & Leo',ru,false,undefined,contact).detail).toBe('Alex · Смэш · В ограждение до отскока');
 expect(terminalErrorContact({...lost,winner:'near'},losing,shot,ctx)).toBeUndefined();
 expect(terminalErrorContact(lost,losing,{...shot,actor:'mia'},ctx)).toBeUndefined();
 expect(terminalErrorContact(lost,losing,{...shot,action:'forehand'},ctx)).toBeUndefined();
 expect(terminalErrorContact({...lost,reason:'service_fault'},losing,shot,ctx)).toBeUndefined();
 expect(terminalErrorContact(lost,losing,shot,{...ctx,ordinary:false})).toBeUndefined();
});
