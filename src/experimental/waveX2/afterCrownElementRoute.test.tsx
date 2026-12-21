import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { freshRpg } from '../../lib/legacies/progression';
import type { DeltaState } from '../w19/deltaEngine';
import { athleteHorizon } from './athleteHorizon';
import { athleteObjective, PostCrownAthleteGoals } from './PostCrownAthleteGoals';

const state={ athlete: { axes:{power:4,agility:6,control:5} } } as DeltaState;
const cap={ ...freshRpg(),xp:180,sets:15,ranks:{power:0,agility:3,control:3,endurance:0},
  learnedAngle:true,learnedNetRush:true as const,activeNetRush:true as const };
const goal=(rpg=cap,eligible=true)=>athleteHorizon(state,rpg,{integrated:true,elementTraining:eligible})
  .find(g=>g.kind==='technique' && g.technique==='rush');
const t=(en:string)=>en;

it('takes a post-Crown tier upgrade to the exact free element path instead of offering an insufficient free point',()=>{
  const next=goal()!;
  expect(next).toMatchObject({route:'element',elementAxis:'agility',needRank:5,elementSessions:6});
  const element=vi.fn(), talents=vi.fn();
  const offer=athleteObjective([next],{element,talents},t);
  expect(offer?.detail).toContain('6 free sessions');
  offer?.act?.(true);
  expect(element).toHaveBeenCalledWith('agility',true);
  expect(talents).not.toHaveBeenCalled();
  expect(renderToStaticMarkup(<ul><PostCrownAthleteGoals goals={[next]} routes={{element,talents}} t={t}/></ul>)).toContain('Review free Air training');
});

it('recomputes the successor after earned effort and names the exact point shortage for opt-out careers',()=>{
  expect(goal({...cap,effort:{...cap.effort,agility:75}})).toMatchObject({elementSessions:1,haveRank:4});
  expect(goal({...cap,effort:{...cap.effort,agility:90}})).toBeUndefined();
  expect(goal(cap,false)).toMatchObject({haveRank:3,needRank:5,blocked:'no-rank',rankGap:{rankNeeded:2,freeNow:1,futurePoints:0}});
});

it('does not promise a tier when neither offered route can reach it, or a rank before opt-in eligibility',()=>{
  const short={...cap,ranks:{...cap.ranks,power:4,agility:0},effort:{...cap.effort,agility:90}};
  const next=goal(short)!;
  expect(next).toMatchObject({blocked:'rank-unreachable'});
  const element=vi.fn(), talents=vi.fn();
  expect(athleteObjective([next],{element,talents},t)).toBeUndefined();
  const preCap={...cap,xp:125};
  expect(goal(preCap)).not.toMatchObject({route:'element'});
  expect(element).not.toHaveBeenCalled();
});

it('keeps distinct paths for Water and Air and routes the remaining goal after the previous tier is earned',()=>{
  const atCap=athleteHorizon(state,cap,{integrated:true,elementTraining:true});
  expect(atCap.filter(g=>g.kind==='technique')).toMatchObject([
    {technique:'angle',elementAxis:'control',elementSessions:6},
    {technique:'rush',elementAxis:'agility',elementSessions:6},
  ]);
  const next=athleteHorizon(state,{...cap,effort:{...cap.effort,control:90}},{integrated:true,elementTraining:true});
  const element=vi.fn();
  const offer=athleteObjective(next,{element},t);
  expect(offer?.id).toBe('athlete:technique:rush');
  offer?.act?.(false);
  expect(element).toHaveBeenCalledWith('agility',false);
});
