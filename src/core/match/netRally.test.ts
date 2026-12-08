import {describe,it,expect} from 'vitest';
import {resolveNetRally,validNetExchange,legalNetActions} from './netRally';
import type {CalibrationInput} from './calibratedRally';
import {oppositePair,type RallyPair,type MatchPlan} from './rallyTrace';
import {validRecordedMatch} from './recordedMatchValidation';
import {simulatePracticeMatch} from './practiceMatch';
import {createSportFirst} from '../../experimental/v10g/sportFirst';
import {careerVariant} from '../../experimental/v8c/variant';
import {prepareDeltaMatch,lockDeltaTactic,settleDeltaMatch,advanceDelta,deltaArenaRival,deltaCupObjective} from '../../experimental/w19/deltaEngine';
import {serializeDelta,deserializeDelta} from '../../experimental/w19/deltaStorage';
const axes={power:12,agility:12,control:12};
const f=():CalibrationInput=>({hero:axes,partner:axes,rival:axes,equipment:{power:0,agility:0,control:0},side:'right',condition:0,fatigue:0,chemistry:45,natural:true,playerPlan:'balanced',rivalPlan:'balanced',effects:{lob:{skill:0,development:0,equipment:0},glass_return:{skill:0,development:0,equipment:0},smash:{skill:0,development:0,equipment:0}}});
const input=(index:number,server:RallyPair='opponent_pair',quality:'deep'|'short'='deep',frozen=f())=>({seed:'mcx-test',index,server,opening:{version:'return_v1' as const,receivingPair:oppositePair(server),quality},requested:'lob' as const,frozen});
describe('MC X positional initiative',()=>{
 it('legal actions depend on possession and incoming ball, not a chosen class',()=>{
  expect(legalNetActions('player_pair',{net:'player_pair',ball:'high'})).toContain('smash');
  expect(legalNetActions('player_pair',{net:'opponent_pair',ball:'high'})).not.toContain('smash');
  expect(legalNetActions('player_pair',{net:'opponent_pair',ball:'deep'})).toEqual(['glass_return','lob']);
  expect(legalNetActions('player_pair',{net:'neutral',ball:'deep_lob'})).toContain('bandeja');
  expect(legalNetActions('player_pair',{net:'player_pair',ball:'low'})).toContain('volley');
  expect(legalNetActions('opponent_pair',{net:'player_pair',ball:'low'})).toContain('lob');
 });
 it('records and consumes actual position, legal decisions, quality and actor order on both sides',()=>{
  const gain=new Set<RallyPair>(),loss=new Set<RallyPair>(),actions=new Set<string>(),qualities=new Set<string>();let closing=0,changed=0;
  for(const server of ['player_pair','opponent_pair'] as const)for(const quality of ['deep','short'] as const)for(let j=0;j<128;j++){
   const plan=(['balanced','net_pressure','patient_defense'] as const)[j%3]!;const i=input(j,server,quality,{...f(),playerPlan:plan,rivalPlan:plan}),a=resolveNetRally(i),r=a.exchange.net!;
   expect(validNetExchange(a.exchange,a.rally,a.winningPair,i.opening,a.exchange.action,i.seed,j)).toBe(true);
   expect(r.steps.length).toBeLessThanOrEqual(3);
   let state=r.initial,actor=server;
   for(const step of [r.setup,...r.steps]){
    expect(step.actor).toBe(actor);expect(step.before).toEqual(state);
    expect(step.legal).toEqual(legalNetActions(actor,state));expect(step.legal).toContain(step.action);
    if(step.action==='smash')expect(state.ball).toBe('high');
    if(step.strokeIndex!==null){expect(a.rally.strokes[step.strokeIndex]?.pair).toBe(actor);expect(a.rally.strokes[step.strokeIndex]?.shot).toBe(step.action);}
    if(step.terminal)expect(step.after).toEqual(step.before);
    else if(state.net!==step.after.net){changed++;if(state.net!=='neutral')loss.add(state.net);if(step.after.net!=='neutral')gain.add(step.after.net);}
    qualities.add(step.quality);actions.add(step.action);state=step.after;actor=oppositePair(actor);
   }
   if(r.closing){expect(r.closing.before).toEqual(state);expect(r.closing.actor).toBe(actor);expect(r.closing.attackPair).toBe(state.net==='neutral'?actor:state.net);expect(r.closing.legal).toEqual(legalNetActions(actor,state));expect(r.closing.legal).toContain(r.closing.action);expect(r.closing.winner).toBe(a.winningPair);closing++;}
   expect(a.rally.strokes.at(-1)?.pair).toBe(a.winningPair);
   expect(a.rally.strokes.length).toBeLessThanOrEqual(8);
  }
  expect(gain.size).toBe(2);expect(loss.size).toBe(2);expect(changed).toBeGreaterThan(100);expect(closing).toBeGreaterThan(0);
  expect(actions).toEqual(new Set(['lob','volley','glass_return','smash','bandeja']));
  expect(qualities).toEqual(new Set(['failed','ordinary','excellent','scramble']));
 });
 it('rejects a forged possession or legal list even when RNG and winner are unchanged',()=>{
  const i=input(17),a=resolveNetRally(i),x=a.exchange,r=x.net!;
  const step=r.steps[0]!;
  const changed={...x,net:{...r,steps:[{...step,after:{...step.after,net:step.after.net==='neutral'?'player_pair' as const:'neutral' as const}},...r.steps.slice(1)]}};
  expect(validNetExchange(changed,a.rally,a.winningPair,i.opening,x.action,i.seed,i.index)).toBe(false);
  expect(validNetExchange({...x,net:{...r,steps:[{...step,legal:[]},...r.steps.slice(1)]}},a.rally,a.winningPair,i.opening,x.action,i.seed,i.index)).toBe(false);
 });
 it('different tactical intent changes actual attempted actions without granting a desired position',()=>{
  let changed=0,defensive=0,attack=0,failed=0;
  for(let j=0;j<256;j++){
   const a=resolveNetRally(input(j,'opponent_pair','short',{...f(),playerPlan:'patient_defense'}));
   const b=resolveNetRally(input(j,'opponent_pair','short',{...f(),playerPlan:'net_pressure'}));
   expect(a.exchange.net!.initial).toEqual(b.exchange.net!.initial);
   expect(a.exchange.net!.setup).toEqual(b.exchange.net!.setup);
   const x=a.exchange.net!.steps[0]!,y=b.exchange.net!.steps[0]!;
   changed+=Number(x.action!==y.action);defensive+=Number(x.action==='glass_return');attack+=Number(y.action==='glass_return');failed+=Number(y.after.net==='opponent_pair');
  }
  expect(changed).toBeGreaterThan(60);expect(defensive).toBeGreaterThan(attack);expect(failed).toBeGreaterThan(0);
 });
 it('freezes all continuations and isolates VII/VIII/IX/X saves; settles exactly once',()=>{
  const keys=[2,3,4,5,6].map(n=>careerVariant('?sportfirst='+n).key);
  expect(new Set(keys).size).toBe(5);
  expect(careerVariant(careerVariant('?sportfirst=6').languageHref(false).split('?')[1]!).key).toBe(keys.at(-1));
  const s=createSportFirst(1796600000800,true,true,'causal_v3');
  const draft=prepareDeltaMatch(s,false,'balanced');
  expect(draft).toEqual(prepareDeltaMatch(s,false,'balanced'));
  for(const m of Object.values(draft.draft!.choices)){expect(m.sportingEngine).toBe('causal_v3');expect(validRecordedMatch(m)).toBe(true);expect(m.events.some(e=>e.causalExchange?.net)).toBe(true);}
  const locked=lockDeltaTactic(draft,'balanced'),restored=deserializeDelta(serializeDelta(advanceDelta(locked,s.clockMs+1234)))!;
  expect(restored.draft).toEqual(locked.draft);
  const settled=settleDeltaMatch(restored,'balanced');
  expect(settleDeltaMatch(settled,'balanced')).toBe(settled);
  expect(deserializeDelta(serializeDelta(settled))).toEqual(settled);
  const m=draft.draft!.choices.balanced,events=m.events.map(e=>e.causalExchange?.net?{...e,causalExchange:{...e.causalExchange,net:{...e.causalExchange.net,initial:{net:'neutral' as const,ball:'high' as const}}}}:e);
  expect(validRecordedMatch({...m,events})).toBe(false);
  expect(deserializeDelta(serializeDelta({...draft,draft:{...draft.draft!,choices:{...draft.draft!.choices,balanced:{...m,events}}}}))).toBeNull();
 });
 it('only records eligible equipped signatures once per point with inherited cooldown',()=>{
  const athlete=createSportFirst(1796600000800,true,true,'causal_v3').athlete,perk='perk_precision_lob';
  const learned={...athlete,axes,loadout:{...athlete.loadout,equippedPerkIds:[perk]},perkMastery:{...athlete.perkMastery,[perk]:{level:1,xp:0}}};
  const off={...learned,loadout:{...learned.loadout,equippedPerkIds:[]}};
  let total=0;
  for(let i=0;i<32;i++){
   const match=(state:typeof learned)=>simulatePracticeMatch(state,'x-perk:'+i,{name:'Mia & Leo',axes:{power:8,agility:8,control:8}},'balanced','balanced',true,undefined,false,'causal_v3');
   const m=match(learned);expect(validRecordedMatch(m)).toBe(true);
   const activated=m.events.filter(e=>e.perkActivation?.perkId===perk);
   for(let j=1;j<activated.length;j++)expect(activated[j]!.eventIndex-activated[j-1]!.eventIndex).toBeGreaterThanOrEqual(4);
   for(const e of m.events){const x=e.causalExchange;if(x?.net){const perks=x.net.steps.filter(q=>q.perk);expect(perks.length).toBeLessThanOrEqual(1);for(const p of perks){expect(p.actor).toBe('player_pair');expect(e.perkActivation?.perkId).toBe(p.perk?.id);total++;}}}
   expect(match(off).events.every(e=>!e.causalExchange?.netPerk&&!e.perkActivation)).toBe(true);
  }
  expect(total).toBeGreaterThan(0);
 });
 it('preserves V3 primary-event objective semantics with additional positional steps',()=>{
  const s=createSportFirst(1796600000800,true,true,'causal_v3').athlete;
  const hero={...s,axes:{power:30,agility:30,control:30}};
  let achieved=0,extra=0;
  for(const elite of [false,true])for(const cup of ['glass','precision','overhead'] as const)for(const plan of ['balanced','net_pressure','patient_defense'] as MatchPlan[])for(let i=0;i<12;i++){
   const m=simulatePracticeMatch(hero,'x-mastery:'+i,deltaArenaRival(cup,elite,'sport-first-v1'),plan,plan,true,undefined,false,'causal_v3');
   const own=m.events.filter(e=>e.winningPair==='player_pair');
   const won=m.winner==='player_pair',err=m.events.filter(e=>e.winningPair==='opponent_pair'&&e.shotType==='unforced_error').length;
   const actual=(a:string)=>own.filter(e=>e.causalExchange?.actor==='player_pair'&&e.causalExchange.action===a&&e.causalExchange.execution.success);
   const primary=cup==='glass'?actual('glass_return').length:cup==='precision'?own.filter(e=>actual('lob').includes(e)||e.shotType==='bandeja').length:own.filter(e=>e.shotType==='smash'||e.shotType==='vibora').length;
   const v3=deltaCupObjective(cup,m,3);expect(v3.value).toBe(primary);expect(v3.achieved).toBe(won&&primary>=(cup==='precision'?4:3)&&(cup!=='precision'||err<=2));
   achieved+=Number(v3.achieved);
   if(cup==='glass'){const all=own.filter(e=>e.causalExchange?.net?.steps.some(z=>z.actor==='player_pair'&&z.action==='glass_return'&&z.roll.success)).length;expect(all).toBeGreaterThanOrEqual(primary);extra+=all-primary;}
  }
  expect(achieved).toBeGreaterThan(0);expect(extra).toBeGreaterThan(0);
 });
});
