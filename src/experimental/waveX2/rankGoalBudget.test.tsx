import { describe,expect,it,vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { allocate,availableSp,creditSet,creditTraining,freshRpg,learnAngle, type RpgState } from '../../lib/legacies/progression';
import { athleteHorizon, reachableGoals } from './athleteHorizon';
import { athleteObjective,PostCrownAthleteGoals } from './PostCrownAthleteGoals';
import { createArchiveCareer } from '../v10g/sportFirst';

const base=createArchiveCareer(1797000023000,'sport-stable');
const t=(en:string)=>en;
const setup=(sets:number):RpgState=>{
 let r=freshRpg();
 for(let i=0;i<sets;i++)r=creditSet(r,{id:'quick:'+i,won:false});
 r=learnAngle(allocate(r,'control'));
 // Agility remains a real established strength; its separate Net Rush learn
 // goal must not take precedence in this Control/Endurance witness.
 while(availableSp(r)>1)r=allocate(r,'power');
 return r;
};
const angle=(r:RpgState,element=false)=>athleteHorizon(base,r,{elementTraining:element}).find(goal=>goal.kind==='technique'&&goal.technique==='angle');
describe('reachable next mastery, not merely a nonzero point budget',()=>{
 it('one earned point cannot buy two permanent ranks, so the free Endurance route becomes the next objective',()=>{
   const r=setup(15);
   expect(availableSp(r)).toBe(1);
   expect(angle(r)).toMatchObject({kind:'technique',haveRank:1,needRank:3,blocked:'no-rank',rankGap:{rankNeeded:2,freeNow:1,futurePoints:1}});
   const goals=athleteHorizon(base,r),train=vi.fn(),talents=vi.fn();
   expect(reachableGoals(goals).some(g=>g.kind==='technique')).toBe(false);
   const objective=athleteObjective(goals,{train,talents},t)!;
   expect(objective.id).toBe('athlete:endurance');
   objective.act?.(true);
   expect(train).toHaveBeenCalledWith('endurance',true);expect(talents).not.toHaveBeenCalled();
   const html=renderToStaticMarkup(<ul><PostCrownAthleteGoals goals={goals} routes={{train,talents}} t={t}/></ul>);
   expect(html).toContain('Ranks still needed: 2. Development points free now: 1.');
   expect(html).not.toContain('lw-after-athlete-technique-angle');
   const more=creditSet(r,{id:'next',won:false});
   expect(availableSp(more)).toBe(2);expect(angle(more)).toMatchObject({route:'talents'});
 });
 it('a fully capped standard build names insufficiency; the existing opt-in correctly keeps a free path',()=>{
   const r=setup(16);
   expect(angle(r)).toMatchObject({blocked:'no-rank',rankGap:{rankNeeded:2,freeNow:1,futurePoints:0}});
   const view=renderToStaticMarkup(<ul><PostCrownAthleteGoals goals={athleteHorizon(base,r)} routes={{talents:()=>{}}} t={(_,ru)=>ru}/></ul>);
   expect(view).toContain('Оставшегося развития этой сборки недостаточно');
   expect(angle(r,true)).toMatchObject({route:'element',elementAxis:'control',elementSessions:6});
 });
 it('counts already earned training ranks and does not invent a fallback when every free direction is capped',()=>{
   const r=setup(16);
   const trained=creditTraining(r,{id:'prior-water',axis:'control',effort:30});
   expect(availableSp(trained)).toBe(1);
   expect(angle(trained)).toMatchObject({haveRank:2,needRank:3,route:'talents'});
   const everyBase={...base,athlete:{...base.athlete,axes:{power:30,agility:30,control:30}}};
   const capped=creditTraining(r,{id:'prior-earth',axis:'endurance',effort:90});
   const goals=athleteHorizon(everyBase,capped);
   expect(reachableGoals(goals)).toEqual([]);
   expect(athleteObjective(goals,{train:vi.fn(),talents:vi.fn()},t)).toBeUndefined();
 });

});
