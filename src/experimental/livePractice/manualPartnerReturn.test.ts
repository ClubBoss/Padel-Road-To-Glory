import { describe, expect, it } from 'vitest';
import { partnerReturnedAfterMiss } from './manualPartnerReturn';
import type { PracticeEvent } from './simulation';

describe('manual miss -> partner return readout', () => {
  const miss = { kind:'whiff', actor:'alex', reason:'unreachable', tick:10 } as const;
  const mate = {kind:'stroke',actor:'mateo',action:'forehand',tick:17,x:0,y:1,z:4,reach:.6,offGlass:false,speed:13,stretch:.7,incoming:9} as const;
  const floor = {kind:'surface',surface:'floor',team:'far',tick:35,x:0,y:0,z:-4} as const;
  const draw = (events: PracticeEvent[]) => partnerReturnedAfterMiss(events, events.length - 1);
  it('uses the actual far-side landing of the partner’s next contact', () => {
    expect(draw([miss,mate,floor])).toBe(true);
    expect(draw([miss,{ ...floor, team:'near', z:4, tick:15 },mate,floor])).toBe(true);
  });
  it('rejects illegal swings, interrupted sequences, stale events and invalid first surfaces', () => {
    for (const sequence of [
      [mate,floor], [miss,mate], [miss,{...mate,actor:'alex'},floor],
      [{...miss,reason:'illegal_contact'},mate,floor],
      [miss,{...mate,actor:'mia',tick:14},mate,floor],
      [{...miss,tick:-40},mate,floor],
      [miss,mate,{...floor,team:'near',z:4}],
      [miss,mate,{...floor,surface:'glass',wall:'rear_far',tick:34},floor],
      [miss,mate,floor,{...floor,tick:36}],
    ] satisfies PracticeEvent[][]) expect(draw(sequence)).toBe(false);
  });
});
