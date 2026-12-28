import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createDelta } from '../w19/deltaEngine';
import { configOf, freshInc, quote } from '../incrementalV02/state';
import { tierCap, TRACKS } from '../incrementalV02/economy';
import { nextGymStep } from './homeStep';
import { NextHome } from './NextHome';
import { trainerPreview } from '../livingHome/trainerPreview';
import { freshLiving } from '../livingHome/rules';
import { returnSnapshot,settleAway } from '../waveX2/returnSummary';
import { spendPlan } from './view';
const d = createDelta(0), inc = freshInc(d), cap = tierCap(configOf(inc), 0);
const local = { power:cap, agility:cap, control:cap, endurance:cap, computer:cap-1 }, last = {...inc,local};
const price = quote(last,Number.MAX_SAFE_INTEGER,'computer',1).cost;
describe('Home budget and truthful Living training preview',()=>{
  it('can pay the one remaining level, but never rounds up cash or overspends',()=>{
    expect(nextGymStep(last,price)).toMatchObject({cost:price, levels:1, ops:[{op:'buy', track:'computer',count:1}]});
    expect(nextGymStep(last,price-1)).toEqual({short:1});
    expect(nextGymStep({...inc,local:{...local,computer:cap}},price)).toBeUndefined();
  });
  it('shows a real one-level option even early; keeps the existing bulk purchase when available',()=>{
    const cheap=Math.min(...TRACKS.map(t=>quote(inc,Number.MAX_SAFE_INTEGER,t,1).cost));
    expect(nextGymStep(inc,cheap)).toMatchObject({cost:cheap,levels:1});
    const bulk=nextGymStep(inc,cheap*5)!;
    expect('levels' in bulk && bulk.levels).toBeGreaterThan(1);
  });
  it('only reports the exercise that was actually running when the player left',()=>{
    const base=returnSnapshot('home',10,d,undefined,inc), now={...base,at:30_000,bank:200};
    const old={awayMs:29_990,seen:{...base,bank:0,training:'rope'},at:30_000,lines:[]};
    const receipt={drill:'rope',line:'Skipping rope, 2 h. Endurance 5 → 7'};
    expect(settleAway(old,30_000,now,receipt).lines[0]?.id).toBe('training');
    expect(settleAway({...old,seen:{...old.seen,training:undefined}},30_000,now,receipt).lines.some(l=>l.id==='training')).toBe(false);
    expect(settleAway(old,30_000,now,{...receipt,drill:'wall'}).lines.some(l=>l.id==='training')).toBe(false);
    expect(settleAway(old,30_000,{...now,training:'rope'},receipt).lines.some(l=>l.id==='training')).toBe(false);
  });
  it('previews the real Living exercise rate and an exercise only in the room that unlocks it',()=>{
    const life = {...d,livingV1:freshLiving()};
    const gains = (s:typeof d,i:typeof inc) => spendPlan(s,i);
    expect(gains(life,inc).find(x=>x.id==='trainer')!.gives[0]).toMatch(/% effort/);
    expect(trainerPreview('agility',1700,1800)).toBe('Footwork: 2.125 → 2.25 effort/min');
    expect(trainerPreview('agility',1700,1800,true)).toBe('Footwork · ~+6% effort');
    expect(gains(d,inc).find(x=>x.id==='trainer')!.gives[0]).not.toMatch(/effort\/min/);
    const artRoom={...inc,tier:1}; const spend=gains(life,artRoom).find(x=>x.id==='home')!;
    expect(spend.gives[0]).toContain('Ladder and ball');
    expect(gains(d,artRoom).find(x=>x.id==='home')!.gives[0]).not.toContain('Ladder');
    const html=renderToStaticMarkup(<NextHome state={life} inc={artRoom} spend={spend} noir onBack={()=>{}}/>);
    expect(html).toContain('Gym breakdown');
    expect(html).toContain('Ladder and ball');
  });
});
