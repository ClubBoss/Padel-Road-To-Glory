import {describe,it,expect} from 'vitest';
import {createInitialAthleteState,startActivity,processClockTick} from '../../src/core/engine';
import {learnPerk,equipPerk,getLoadoutCapacityUsed} from '../../src/core/builds/builds';
import {COUNTER_PERK_ID,RETURN_PERK_ID,GLASS_TRANSITION_DRILL,RETURN_PATTERN_DRILL,techniquePracticeProgress} from '../../src/core/builds/techniquePractice';
import {selectTechniqueActivation} from '../../src/core/builds/activationChoice';
import {techniqueAdvantage} from '../../src/core/builds/techniqueEffects';
import {simulatePracticeMatch} from '../../src/core/match/practiceMatch';
import {PERKS_CATALOG} from '../../src/content/catalogs/gameCatalog';
import type {AthleteState} from '../../src/core/types';
import type {MatchPlan} from '../../src/core/match/rallyTrace';
const ready=(s:AthleteState)=>({...s,readiness:{energy:100,nutrition:100,morale:100,fatigue:0}});
const initial=()=>ready({...createInitialAthleteState('cafe_runner',1000),careerStarted:true,axes:{power:8,agility:8,control:8}});
function complete(s:AthleteState,id:string){
 const started=startActivity(ready(s),id,s.lastTickAtMs).state;
 expect(started.activeActivity?.activityId).toBe(id);
 return processClockTick(started,started.activeActivity!.endsAtMs);
}
function loadout(s:AthleteState,ids:string[]){
 return {...s,loadout:{...s.loadout,equippedPerkIds:ids},perkMastery:{...s.perkMastery,...Object.fromEntries(ids.map(id=>[id,{level:3,xp:0}]))}};
}
describe('W10 specialization paths',()=>{
 it('learns Agility through free court work and the real parent mastery gate',()=>{
  let s=learnPerk(initial(),'perk_glass_retriever').state;
  s=complete(s,'train_park_run');
  expect(techniquePracticeProgress(s,COUNTER_PERK_ID)).toBe(4);
  s=complete(s,GLASS_TRANSITION_DRILL);
  expect(techniquePracticeProgress(s,COUNTER_PERK_ID)).toBe(8);
  expect(learnPerk(s,COUNTER_PERK_ID).error).toMatch(/Double-Glass/);
  s=complete(complete(s,GLASS_TRANSITION_DRILL),GLASS_TRANSITION_DRILL);
  expect(s.perkMastery.perk_glass_retriever?.level).toBe(2);
  expect(learnPerk(s,COUNTER_PERK_ID).state.perkMastery[COUNTER_PERK_ID]?.level).toBe(1);
 });
 it('learns Control through free lob mastery and return practice, without equipping the parent',()=>{
  let s=complete(complete(initial(),'train_wall_drills'),'train_wall_drills');
  s=learnPerk(s,'perk_precision_lob').state;
  for(let i=0;i<3;i++)s=complete(s,'train_wall_drills');
  expect(s.perkMastery.perk_precision_lob?.level).toBe(2);
  s=complete(complete(s,RETURN_PATTERN_DRILL),RETURN_PATTERN_DRILL);
  expect(techniquePracticeProgress(s,RETURN_PERK_ID)).toBe(8);
  expect(learnPerk(s,RETURN_PERK_ID).state.perkMastery[RETURN_PERK_ID]?.level).toBe(1);
  expect(equipPerk(s,RETURN_PERK_ID).state.loadout.equippedPerkIds).toContain(RETURN_PERK_ID);
 });
 it('never suppresses a ready overlapping perk, respects learning and receiving context',()=>{
  const rivals={power:8,agility:8,control:8};
  const glass=loadout(initial(),['perk_glass_retriever','perk_split_step_burst']);
  expect(selectTechniqueActivation(glass,'glass_return','player_pair',5,new Map([['perk_glass_retriever',4]]),rivals,0)?.id).toBe('perk_split_step_burst');
  expect(selectTechniqueActivation(glass,'glass_return','player_pair',5,new Map([['perk_glass_retriever',4],['perk_split_step_burst',4]]),rivals,0)).toBeUndefined();
  const returns=loadout(initial(),[RETURN_PERK_ID]);
  expect(selectTechniqueActivation(returns,'serve','player_pair',5,new Map(),rivals,0)).toBeUndefined();
  expect(selectTechniqueActivation(returns,'serve','opponent_pair',5,new Map(),rivals,0)?.id).toBe(RETURN_PERK_ID);
  expect(selectTechniqueActivation({...returns,perkMastery:{...returns.perkMastery,[RETURN_PERK_ID]:{level:0,xp:8}}},'serve','opponent_pair',5,new Map(),rivals,0)).toBeUndefined();
  expect(techniqueAdvantage(COUNTER_PERK_ID,3,{...rivals,control:12},2)).toBeLessThan(techniqueAdvantage(COUNTER_PERK_ID,3,rivals,0));
  expect(techniqueAdvantage(RETURN_PERK_ID,3,{...rivals,power:12},0)).toBeLessThan(techniqueAdvantage(RETURN_PERK_ID,3,rivals,0));
 });
 it('compares equal capacity and rank across five builds, three plans and three rival styles',()=>{
  const builds=[
   ['Power',['perk_net_poach','perk_overhead_placement']],
   ['Agility',['perk_glass_retriever',COUNTER_PERK_ID]],
   ['Control',['perk_precision_lob',RETURN_PERK_ID]],
   ['Recovery hybrid',['perk_glass_retriever','perk_precision_lob']],
   ['Attack hybrid',['perk_overhead_placement','perk_precision_lob']],
  ] as const;
  const plans:MatchPlan[]=['balanced','net_pressure','patient_defense'];
  const rivals=[{name:'Power rivals',axes:{power:10,agility:7,control:7}},{name:'Agility rivals',axes:{power:7,agility:10,control:7}},{name:'Control rivals',axes:{power:7,agility:7,control:10}}];
  const report:Record<string,number[]>={};
  for(const [name,ids] of builds){
   const s=loadout(initial(),[...ids]);expect(getLoadoutCapacityUsed(s)).toBe(4);
   const triggered=new Set<string>();report[name]=[];
   for(const plan of plans)for(const rival of rivals){
    let wins=0;
    for(let i=0;i<80;i++){
     const m=simulatePracticeMatch(s,'equal:'+i,rival,plan);
     wins+=Number(m.winner==='player_pair');
     const last=new Map<string,number>();
     for(const event of m.events){
      const a=event.perkActivation;if(!a)continue;
      expect(ids).toContain(a.perkId);expect(event.shotType).not.toBe('unforced_error');
      expect(event.eventIndex-(last.get(a.perkId)??-100)).toBeGreaterThanOrEqual(PERKS_CATALOG[a.perkId]!.cooldownPoints);
      last.set(a.perkId,event.eventIndex);triggered.add(a.perkId);
     }
    }
    expect(wins).toBeGreaterThan(0);expect(wins).toBeLessThan(80);
    report[name]!.push(wins);
   }
   expect([...triggered].sort()).toEqual([...ids].sort());
  }
  // Broad regression guard, not proof of equilibrium. All other state held constant.
  for(let i=0;i<9;i++){const rates=Object.values(report).map(r=>r[i]!);expect(Math.max(...rates)-Math.min(...rates)).toBeLessThanOrEqual(24);}
  console.log('W10_EQUAL_CAPACITY_MATRIX',JSON.stringify(report));
 });
});
