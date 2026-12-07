import {describe,expect,it} from 'vitest';
import {contextualPair,resolveCalibratedRally,validCalibratedExchange,type CalibrationInput} from './calibratedRally';
import {validRecordedMatch} from './recordedMatchValidation';
import {createSportFirst} from '../../experimental/v10g/sportFirst';
import {careerVariant} from '../../experimental/v8c/variant';
import {prepareDeltaMatch,settleDeltaMatch,lockDeltaTactic,deltaCupObjective,deltaArenaRival,advanceDelta,playDeltaMatch} from '../../experimental/w19/deltaEngine';
import {serializeDelta,deserializeDelta} from '../../experimental/w19/deltaStorage';
import {simulatePracticeMatch} from './practiceMatch';
import type {CausalAction} from './causalRally';
import type {MatchPlan,RallyPair} from './rallyTrace';
import type {ReturnSetup} from './returnSetup';
const axes={power:12,agility:12,control:12};
const base=():CalibrationInput=>({hero:axes,equipment:{power:0,agility:0,control:0},partner:axes,rival:axes,side:'right',condition:0,fatigue:0,chemistry:45,natural:true,playerPlan:'balanced',rivalPlan:'balanced',effects:{lob:{skill:0,development:0,equipment:0},glass_return:{skill:0,development:0,equipment:0},smash:{skill:0,development:0,equipment:0}}});
const sample=(index:number,requested:CausalAction,frozen=base(),server:RallyPair='opponent_pair',quality:ReturnSetup['quality']=requested==='smash'?'deep':'short')=>{
 const opening={version:'return_v1' as const,receivingPair:server==='player_pair'?'opponent_pair' as const:'player_pair' as const,quality};
 const result=resolveCalibratedRally({seed:'ix-test',index,server,opening,requested,frozen});
 expect(validCalibratedExchange(result.exchange,result.rally,result.winningPair,opening,result.exchange.action,'ix-test',index)).toBe(true);
 return result;
};
describe('MC IX calibrated causal sport',()=>{
 it('uses context-dependent hero share, not a generic pair average',()=>{
  const f={...base(),hero:{power:24,agility:24,control:24},partner:{power:6,agility:6,control:6}};
  expect(contextualPair(f,'lob').control).toBeCloseTo(18.6);
  expect(contextualPair(f,'smash').power).toBeCloseTo(15);
  expect(contextualPair({...f,side:'left'},'smash').power).toBeCloseTo(18.6);
  expect(contextualPair({...f,side:'left'},'glass_return').agility).toBeCloseTo(15);
 });
 it('preserves clean recovery, scramble, forced failure, and quality-dependent initiative on fixed inputs',()=>{
  const results=Array.from({length:256},(_,i)=>sample(i,'glass_return'));
  for(const r of results){const x=r.exchange,c=x.calibration!;
   if(c.quality==='failed'){expect(x.finish).toBe('retrieval_failed');expect(x.closing).toBeUndefined();}
   if(c.quality==='scramble'){expect(x.execution.success).toBe(false);expect(x.closing).toBeDefined();expect(c.initiative).toBe('opponent_pair');}
   if(c.quality==='ordinary'){expect(x.execution.success).toBe(true);expect(c.initiative).toBe('neutral');}
   if(c.quality==='excellent'){expect(x.execution.success).toBe(true);expect(c.initiative).toBe('player_pair');}
  }
  for(const q of ['failed','scramble','ordinary','excellent'])expect(results.some(r=>r.exchange.calibration!.quality===q)).toBe(true);
  const excellent=results.find(r=>r.exchange.calibration!.quality==='excellent')!,ordinary=results.find(r=>r.exchange.calibration!.quality==='ordinary')!;
  expect(excellent.exchange.closing!.probability).toBeLessThan(ordinary.exchange.closing!.probability);
  expect(results.some(r=>r.exchange.execution.success&&r.winningPair==='opponent_pair')).toBe(true);
 });
 it('requires an evaluated short lob for receiver smash; receiver power cannot create it',()=>{
  let opportunities=0,conversion=0;
  const p={...base(),hero:{...axes,power:16}};
  for(let i=0;i<128;i++){
   const a=sample(i,'smash'),b=sample(i,'smash',p);
   expect(a.exchange.openingLob).toEqual(b.exchange.openingLob);
   expect(sample(i,'smash',base(),'opponent_pair','short').exchange.action).not.toBe('smash');
   if(a.exchange.action==='smash'){opportunities++;expect(a.exchange.calibration?.opportunity).toBe(true);expect(b.exchange.execution.probability).toBeGreaterThan(a.exchange.execution.probability);conversion+=Number(a.exchange.execution.success);}
  }
  expect(opportunities).toBeGreaterThan(0);expect(conversion).toBeGreaterThan(0);
 });
 it('opponent selects intent independently of player request; both sides execute',()=>{
  let changed=0;
  for(let i=0;i<128;i++){
   const a=sample(i,'lob',base(),'player_pair','deep'),b=sample(i,'smash',base(),'player_pair','deep');
   expect(a.exchange.actor).toBe('opponent_pair');expect(a.exchange.action).toBe(b.exchange.action);expect(a.rally).toEqual(b.rally);
   const c=sample(i,'lob',{...base(),rivalPlan:'net_pressure'},'player_pair','deep');
   changed+=Number(a.exchange.calibration!.selectedIntent!==c.exchange.calibration!.selectedIntent);
  }
  expect(changed).toBeGreaterThan(0);
 });
 it('uses development, equipment and learned equipped cooldown-gated technique only in actual contexts',()=>{
  const athlete=createSportFirst(1796600000800,true,true,'causal_v2').athlete;
  const perk='perk_precision_lob';
  const none={...athlete,loadout:{...athlete.loadout,equippedPerkIds:[]}};
  const learned={...athlete,loadout:{...athlete.loadout,equippedPerkIds:[perk]},perkMastery:{...athlete.perkMastery,[perk]:{level:1,xp:0}}};
  const inactive={...learned,loadout:{...learned.loadout,equippedPerkIds:[]}};
  let count=0;
  for(let i=0;i<32;i++){
   const simulate=(state:typeof athlete)=>simulatePracticeMatch(state,'ix-perk:'+i,{name:'Mia & Leo',axes:{power:6,agility:6,control:6}},'balanced','balanced',true,undefined,false,'causal_v2');
   const m=simulate(learned),off=simulate(inactive);
   expect(simulate(none)).toEqual(off);
   const events=m.events.filter(e=>e.causalExchange?.version==='causal_v2'&&e.causalExchange.calibration?.input.effects.lob.perk&&e.causalExchange.actor==='player_pair'&&e.causalExchange.action==='lob');
   for(const e of events){expect(e.perkActivation?.perkId).toBe(perk);count++;}
   const applied=m.events.filter(e=>e.perkActivation?.perkId===perk);
   for(let j=1;j<applied.length;j++)expect(applied[j]!.eventIndex-applied[j-1]!.eventIndex).toBeGreaterThanOrEqual(4);
   expect(off.events.every(e=>!e.causalExchange?.calibration?.input.effects.lob.perk)).toBe(true);
  }
  expect(count).toBeGreaterThan(0);
 });
 it('isolates save route, re-evaluates frozen draft inputs, rejects altered receipt, and settles once',()=>{
  const variants=[2,3,4,5].map(n=>careerVariant('?sportfirst='+n));
  expect(new Set(variants.map(v=>v.key)).size).toBe(4);
  expect(careerVariant(variants[3]!.languageHref(false).split('?')[1]!).key).toBe(variants[3]!.key);
  const s=createSportFirst(1796600000800,true,true,'causal_v2');
  const d=prepareDeltaMatch(s,false,'balanced');
  const m=d.draft!.choices.balanced;
  expect(m.events.some(e=>e.causalExchange?.version==='causal_v2')).toBe(true);
  expect(Object.values(d.draft!.choices).every(validRecordedMatch)).toBe(true);
  expect(prepareDeltaMatch(s,false,'balanced')).toEqual(d);
  const selected=lockDeltaTactic(d,'balanced');
  const restored=deserializeDelta(serializeDelta(advanceDelta(selected,s.clockMs+1234)));
  expect(restored?.draft).toEqual(selected.draft);
  const events=m.events.map(e=>e.causalExchange?{...e,causalExchange:{...e.causalExchange,execution:{...e.causalExchange.execution,probability:.123}}}:e);
  expect(validRecordedMatch({...m,events})).toBe(false);
  const forged={...d,draft:{...d.draft!,choices:{...d.draft!.choices,balanced:{...m,events}}}};
  expect(deserializeDelta(serializeDelta(forged))).toBeNull();
  const settled=settleDeltaMatch(selected,'balanced');
  expect(settled).toEqual(playDeltaMatch(s,false,'balanced','balanced'));
  expect(settleDeltaMatch(settled,'balanced')).toBe(settled);
  expect(deserializeDelta(serializeDelta(settled))).toEqual(settled);
  expect(deserializeDelta(serializeDelta({...settled,last:{...settled.last!,athleteAxes:{...settled.last!.athleteAxes,power:settled.last!.athleteAxes.power+1}}}))).toBeNull();
 });
 it('independently checks V1/V2/V3 objectives on actual normal and Elite sets for all plans',()=>{
  const s=createSportFirst(1796600000800,true,true,'causal_v2');
  const athlete={...s.athlete,axes:{power:30,agility:30,control:30},readiness:{energy:80,nutrition:80,morale:80,fatigue:0}};
  let successful=0,failed=0;
  for(const elite of [false,true])for(const cup of ['glass','overhead','precision'] as const)for(const plan of ['balanced','net_pressure','patient_defense'] as MatchPlan[])for(let i=0;i<16;i++){
   const m=simulatePracticeMatch(athlete,'ix-objective:'+i,deltaArenaRival(cup,elite,'sport-first-v1'),plan,plan,true,undefined,false,'causal_v2');
   const won=m.winner==='player_pair',own=m.events.filter(e=>e.winningPair==='player_pair');
   const errors=m.events.filter(e=>e.shotType==='unforced_error'&&e.winningPair==='opponent_pair').length;
   const actual=(action:CausalAction)=>own.filter(e=>e.causalExchange?.actor==='player_pair'&&e.causalExchange.action===action&&e.causalExchange.execution.success);
   const overhead=own.filter(e=>e.shotType==='smash'||e.shotType==='vibora').length;
   const v1=cup==='glass'?own.filter(e=>e.rallyLength>=6).length:cup==='overhead'?overhead:errors;
   const v2=cup==='glass'?own.filter(e=>e.shotType==='glass_return').length:cup==='overhead'?overhead:own.filter(e=>e.shotType==='lob'||e.shotType==='bandeja').length;
   const v3=cup==='glass'?actual('glass_return').length:cup==='overhead'?overhead:new Set([...actual('lob'),...own.filter(e=>e.shotType==='bandeja')]).size;
   const a=deltaCupObjective(cup,m,1),b=deltaCupObjective(cup,m,2),c=deltaCupObjective(cup,m,3);
   expect(a.value).toBe(v1);expect(a.achieved).toBe(won&&(cup==='precision'?errors<=2:v1>=3));
   expect(b.value).toBe(v2);expect(b.achieved).toBe(won&&(cup==='precision'?v2>=4&&errors<=2:v2>=3));
   expect(c.value).toBe(v3);expect(c.achieved).toBe(won&&(cup==='precision'?v3>=4&&errors<=2:v3>=3));
   successful+=Number(c.achieved);failed+=Number(!c.achieved);
  }
  expect(successful).toBeGreaterThan(0);expect(failed).toBeGreaterThan(0);
 });
});
