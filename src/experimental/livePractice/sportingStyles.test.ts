import { expect, it } from 'vitest';
import { allocate, availableSp, creditSet, freshRpg, type Axis } from '../../lib/legacies/progression';
import { physicalBuildV1 } from './physicalV1';
import { PracticePoint, RACKET_D23_STAMINA_A633_TECHNIQUES, replayPoint, type Aim, type Build, type PracticeEvent } from './simulation';
import { fullStamina } from './unifiedStamina';
import { sportingWarmupSummary } from './sportingWarmup';

const baseline = ['first','second','third','fourth'].reduce((state,id)=> creditSet(state,{id,won:false}),freshRpg());
const allocations = {
  power:['power','power','power'],
  agility:['agility','agility','agility'],
  control:['control','control','control'],
  hybrid:['power','agility','control'],
} as const satisfies Record<string, readonly Axis[]>;
type Style = keyof typeof allocations;
type Feed = 'reach'|'glass'|'prep_attack';

function build(style:Style):Build {
  // An illustrative equal-budget neutral fixture, not an issued reward or real career.
  const ranks=allocations[style].reduce((state,axis)=>allocate(state,axis),baseline);
  expect(availableSp(baseline)).toBe(3);
  expect(availableSp(ranks)).toBe(0);
  return {...physicalBuildV1({power:5+ranks.ranks.power,agility:5+ranks.ranks.agility,control:5+ranks.ranks.control}),
    progression:{endurance:0,angle:false},
    techniqueLoadoutV1:{profile:'ordinary-techniques-v1',active:[]}};
}
function play(feed:Feed,style:Style,manual:boolean) {
  const p=new PracticePoint(feed,16,undefined,{alex:build(style)},'near',undefined,RACKET_D23_STAMINA_A633_TECHNIQUES,
    undefined,{version:1,far:['all_rounder','defensive_retriever']},fullStamina());
  while(!p.result && p.tick<450 && !p.events.some(e=>e.kind==='stroke'&&e.actor==='alex')){
    const t=p.tick+1;
    const held=manual&&(feed==='glass'?t>=84&&t<=124:feed==='prep_attack'?(t>=84&&t<99)||(t>=103&&t<=124):false);
    const move=manual&&feed==='reach'&&t>=72&&t<=96?{x:-1,z:0}:manual&&feed==='glass'&&t>=96&&t<=110?{x:-.45,z:.3}:null;
    const aim:Aim|null=held?(feed==='glass'?{x:1,y:.7}:{x:-.35,y:-.7}):null;
    p.step(move,aim,{held});
  }
  const own=p.events.find((e):e is Extract<PracticeEvent,{kind:'stroke'}>=>e.kind==='stroke'&&e.actor==='alex');
  if(!own) throw Error('No actual Alex contact on fixed feed');
  const risk=p.lastRehearsalAimRisk();
  const travel=p.athletes[0]!.travel;
  const index=p.events.indexOf(own);
  while(!p.result && p.tick<2400)p.step(null);
  const continuation=p.events.slice(index+1).find(e=>e.kind==='point'||e.kind==='stroke'||e.kind==='surface'&&e.surface==='floor');
  expect(continuation?.kind==='stroke'&&(continuation.actor==='mia'||continuation.actor==='leo') || continuation?.kind==='surface'&&continuation.team==='far').toBe(true);
  expect(p.result).toBeDefined();
  expect(replayPoint(p.replayData()).events).toEqual(p.events);
  expect(sportingWarmupSummary(p.events).firstContact?.stretch).toBe(own.stretch);
  return {own,risk,travel};
}

it('separates equal-budget Power, Agility, Control and hybrid through actual committed contacts',()=>{
  const results=Object.fromEntries((Object.keys(allocations) as Style[]).map(style=>[style,{
    chase:play('reach',style,true), glass:play('glass',style,true), high:play('prep_attack',style,true),
  }])) as Record<Style, {chase:ReturnType<typeof play>;glass:ReturnType<typeof play>;high:ReturnType<typeof play>}>;
  const {power,agility,control,hybrid}=results;
  // Faster arrival under identical steering, not a hidden success roll; at this
  // representative budget both builds may reach it, but the contact has more slack.
  expect(agility.chase.travel).toBeGreaterThan(hybrid.chase.travel);
  expect(hybrid.chase.travel).toBeGreaterThan(power.chase.travel);
  expect(agility.chase.own.stretch).toBeLessThan(hybrid.chase.own.stretch);
  expect(hybrid.chase.own.stretch).toBeLessThan(power.chase.own.stretch);
  // Power timing and launch advantage on a high ball; hybrid is between specialists.
  expect(power.high.own.preparation!).toBeGreaterThan(hybrid.high.own.preparation!);
  expect(power.high.own.speed).toBeGreaterThan(hybrid.high.own.speed);
  expect(hybrid.high.own.speed).toBeGreaterThan(control.high.own.speed);
  // Same target and glass contact, but narrower actual lateral uncertainty for Control.
  expect(control.glass.risk!.aim).toEqual(power.glass.risk!.aim);
  expect(control.glass.own.offGlass).toBe(true);
  expect(control.glass.risk!.lateralHalfSpan).toBeLessThan(hybrid.glass.risk!.lateralHalfSpan);
  expect(hybrid.glass.risk!.lateralHalfSpan).toBeLessThan(power.glass.risk!.lateralHalfSpan);
});

it('allows the same competitive style differences in Auto without a Manual-only boost',()=>{
  const power=play('prep_attack','power',false),hybrid=play('prep_attack','hybrid',false),control=play('prep_attack','control',false);
  expect(power.own.speed).toBeGreaterThan(hybrid.own.speed);
  expect(hybrid.own.speed).toBeGreaterThan(control.own.speed);
  expect(play('reach','agility',false).own.stretch).toBeLessThan(play('reach','power',false).own.stretch);
});
