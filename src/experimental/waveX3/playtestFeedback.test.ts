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
