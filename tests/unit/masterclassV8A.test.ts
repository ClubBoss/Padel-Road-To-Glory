import { describe, expect, it } from 'vitest';
import { createDelta, improveDeltaAxis, improveDeltaHome, respecDeltaAxes, startDeltaStudy, advanceDelta, DELTA_CAP_MS } from '../../src/experimental/w19/deltaEngine';
import { serializeDelta, deserializeDelta, DELTA_SAVE_KEY } from '../../src/experimental/w19/deltaStorage';
import { applyGuided, guidedQuote, homeQuote, parseFocus, V8A_SAVE_KEY } from '../../src/experimental/v8a/progression';

describe('V8A guided development',()=>{
  const start=()=>createDelta(1765100000000);
  it('isolates the save and validates preferences',()=>{
    expect(V8A_SAVE_KEY).not.toBe(DELTA_SAVE_KEY);
    expect(parseFocus('wrong')).toBe('balanced');
    expect(parseFocus('agility')).toBe('agility');
  });
  it.each(['power','agility','control','balanced'] as const)('matches a deliberate V7 allocation: %s',focus=>{
    const s={...start(),xp:1000};
    const q=guidedQuote(s,focus)!;
    expect(q.available).toBe(true);
    const a=applyGuided(s,focus);
    expect(a).toEqual(improveDeltaAxis(s,q.axis));
    expect(a.athlete.economy).toEqual(s.athlete.economy);
    expect(respecDeltaAxes(a).xp).toBe(s.xp);
    expect(deserializeDelta(serializeDelta(a))).toEqual(a);
  });
  it('does not spend when unaffordable or at cap',()=>{
    const s={...start(),xp:0};
    expect(applyGuided(s,'power')).toBe(s);
    const capped={...s,athlete:{...s.athlete,axes:{power:30,agility:30,control:30}}};
    expect(guidedQuote(capped,'balanced')).toBeNull();
    expect(applyGuided(capped,'power')).toBe(capped);
  });
  it('uses existing home economics, freezes an in-progress review and settles once',()=>{
    const s=start();
    const q=homeQuote(s);
    expect(q.cost).toBe(2500);
    expect(q.next-q.current).toBe(4);
    const reviewing=startDeltaStudy(s);
    const upgraded=improveDeltaHome(reviewing);
    expect(q.available).toBe(true);
    expect(upgraded.housing).toBe(s.housing+1);
    expect(upgraded.athlete.economy.cashCents).toBe(s.athlete.economy.cashCents-q.cost);
    expect(upgraded.study).toEqual(reviewing.study);
    expect(homeQuote(upgraded).current).toBe(q.next);
    const done=advanceDelta(upgraded,s.clockMs+DELTA_CAP_MS);
    expect(done.xp-upgraded.xp).toBe(q.current);
    expect(advanceDelta(done,done.clockMs)).toBe(done);
  });
});
