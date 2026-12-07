import {debitCash} from '../../core/economy/ledger';
import {describe,it,expect} from 'vitest';
import {initializeFunctionalWorld,initializeIntegratedWorld,initializeCareerWorld,usesTitleSeries} from '../v10d/career';
import {initializeEquipment,openEquipmentCase,tradeFrame,buyPointCase,availablePool} from '../v10b/rewards';
import {initializeDevelopment,startHomeProgram,cancelHomeProgram,FOCUSED_HOME_MS,EXTENDED_HOME_MS} from '../v10c/development';
import {advanceDelta,canPlayChampion,createDelta,deltaFrontier,deltaRival,prepareDeltaMatch,settleDeltaMatch,improveDeltaAxis,buyHomeTrainingEquipment,deltaChapterCount,type DeltaState} from '../w19/deltaEngine';
import {deserializeDelta,serializeDelta} from '../w19/deltaStorage';
import {careerVariant,PR44_KEY} from '../v8c/variant';
import {functionalChapters,readStoryChapter} from './story';
import {equipmentAccess} from './equipmentAccess';
const now=1796600000005;
const base=(n=now)=>initializeIntegratedWorld(initializeDevelopment(initializeEquipment(createDelta(n))));
const fresh=(n=now)=>initializeFunctionalWorld(base(n));
const copy=(s:DeltaState)=>{const next=deserializeDelta(serializeDelta(s));expect(next).not.toBeNull();return next!;};
function play(s:DeltaState,champion=canPlayChampion(s),rival?:string){return copy(settleDeltaMatch(copy(prepareDeltaMatch(s,champion,'balanced',undefined,false,rival)),'balanced'));}
function train(s:DeltaState){const a=(['power','agility','control'] as const).reduce((x,y)=>s.athlete.axes[x]<=s.athlete.axes[y]?x:y);return improveDeltaAxis(advanceDelta(startHomeProgram(s,a,true),s.clockMs+1800000),a);}
describe('V10.F functional career',()=>{
 it('isolates save, preserves old draft and original receipt, rejects wrong rival and altered frozen axes',()=>{
  const e=base();const imported=copy(initializeFunctionalWorld(prepareDeltaMatch(e,false,'balanced')));
  expect(imported.draft).toEqual(prepareDeltaMatch(e,false,'balanced').draft);
  expect(settleDeltaMatch(imported,'balanced').last).toEqual(play(e,false).last);
  expect(careerVariant('?v10f=1&import=pr44').key).not.toBe(PR44_KEY);
  expect(careerVariant('?v10f=1&import=pr44').languageHref(false)).toContain('v10f=1&import=pr44&lang=ru');
  const f=fresh(),r=deltaFrontier(f).ordinaryRivals[1]!.name;
  const d=copy(prepareDeltaMatch(f,false,'balanced',undefined,false,r));
  expect(d.draft?.rivalName).toBe(r);expect(d.draft?.rivalAxes).toEqual(deltaRival(f,false,'club',undefined,false,r).axes);
  expect(prepareDeltaMatch(f,false,'balanced',undefined,false,'Helena & Marco')).toBe(f);
  expect(prepareDeltaMatch(e,false,'balanced',undefined,false,r)).toBe(e);
  expect(deserializeDelta(serializeDelta({...d,draft:{...d.draft!,rivalAxes:{power:1,agility:1,control:1}}}))).toBeNull();
  const won=copy(settleDeltaMatch(d,'balanced'));expect(won.world!.rivals[r]?.played).toBe(1);
  expect(won.athlete.economy.cashCents-f.athlete.economy.cashCents).toBe(won.last!.cashCents);
  expect(settleDeltaMatch(won,'balanced')).toBe(won);
 });
 it('keeps both ordinary rivals optional, no added gate or repeated qualifying case',()=>{
  let s=fresh();
  const name=deltaFrontier(s).ordinaryRivals[0].name;
  for(let i=0;i<100&&!canPlayChampion(s);i++)s=train(play(s,false,name));
  expect(canPlayChampion(s)).toBe(true);
  expect(Object.keys(s.world!.rivals)).toEqual([name]);
  const before=s.equipment!.cases.length;
  for(let i=0;i<5;i++)s=play(s,false,name);
  expect(s.equipment!.cases.length).toBe(before);
  expect(s.world!.rivals[name]!.won).toBeGreaterThanOrEqual(2);
 });
 it('reads only real unlocked chapters in order, never awards resources or changes match state',()=>{
  let s=fresh();expect(functionalChapters(s)).toHaveLength(1);
  expect(readStoryChapter(s,1)).toBe(s);
  const original=s;s=copy(readStoryChapter(s,0));
  expect(readStoryChapter(s,0)).toBe(s);expect(s.equipment).toEqual(original.equipment);expect(s.athlete).toEqual(original.athlete);
  for(let i=0;i<180&&s.cleared<4;i++){s=train(play(s));while(s.world!.functional!.storyRead<deltaChapterCount(s))s=copy(readStoryChapter(s,s.world!.functional!.storyRead));}
  expect(s.cleared).toBe(4);expect(functionalChapters(s)).toHaveLength(6);expect(s.world!.functional!.storyRead).toBe(6);
  expect(deserializeDelta(serializeDelta({...s,world:{...s.world!,functional:{storyRead:7}}}))).toBeNull();
  expect(usesTitleSeries(s)).toBe(false);
 });
 it('matches five one-minute programs at equal active time and cost, preserves imported thirty-minute program',()=>{
  for(const bought of [false,true]){
   let e=base(),f=fresh();
   if(bought){e=buyHomeTrainingEquipment(e,'power');f=buyHomeTrainingEquipment(f,'power');}
   for(let i=0;i<5;i++)e=advanceDelta(startHomeProgram(e,'power'),e.clockMs+60000);
   f=copy(startHomeProgram(f,'power',true));expect(f.development!.home!.durationMs).toBe(FOCUSED_HOME_MS);
   f=copy(advanceDelta(f,f.clockMs+FOCUSED_HOME_MS));
   expect(f.athlete.axes).toEqual(e.athlete.axes);expect(f.development!.effort).toEqual(e.development!.effort);
   expect(f.athlete.economy).toEqual(e.athlete.economy);expect(f.xp).toBe(e.xp);
  }
  const old=startHomeProgram(base(),'control',true),imported=copy(initializeFunctionalWorld(old));
  expect(imported.development!.home!.durationMs).toBe(EXTENDED_HOME_MS);
  expect(copy(advanceDelta(imported,now+FOCUSED_HOME_MS)).development!.home!.remainingMs).toBe(EXTENDED_HOME_MS-FOCUSED_HOME_MS);
 });
 it('pauses targeted training on saved match, backward time does not duplicate, one completion',()=>{
  let s=startHomeProgram(fresh(),'agility',true);
  s=copy(prepareDeltaMatch(s,false,'balanced'));expect(cancelHomeProgram(s)).toBe(s);
  const p=s.development!.home;s=copy(advanceDelta(s,now+FOCUSED_HOME_MS));expect(s.development!.home).toEqual(p);
  s=copy(settleDeltaMatch(s,'balanced'));s=copy(advanceDelta(s,s.clockMs+FOCUSED_HOME_MS));expect(s.development!.home).toBeNull();
  const before=s;expect(advanceDelta(s,s.clockMs-1000)).toBe(s);s=advanceDelta(s,s.clockMs+FOCUSED_HOME_MS);expect(s.athlete.axes).toEqual(before.athlete.axes);
 });
 it('does not change case odds, PP or trade rules when showing acquisition paths',()=>{
  let s=fresh();expect(equipmentAccess(s,'kingfisher').poolOdds).toBe(0);
  expect(equipmentAccess(s,'sparrow').deterministic).toBe(true);
  for(let i=0;i<80&&!s.wins;i++)s=train(play(s,false));
  expect(s.wins).toBeGreaterThan(0);const c=s.equipment!.cases[0]!;s=copy(openEquipmentCase(s,c.id));
  expect(openEquipmentCase(s,c.id)).toBe(s);expect(tradeFrame(s,s.equipment!.equipped,s.equipment!.revision)).toBe(s);
  expect(buyPointCase(s,s.equipment!.revision,availablePool(s))).toBe(s);
  const before=serializeDelta(s);equipmentAccess(s,c.receipt?.item??'placement');expect(serializeDelta(s)).toBe(before);
 });
 it('has free sporting recovery with zero Cash and XP; story remains skippable',()=>{
  let s=fresh();const debit=debitCash(s.athlete.economy,s.athlete.economy.cashCents,'delta:1:boundary-test');expect(debit.applied).toBe(true);
  s=copy({...s,txSeq:1,xp:0,athlete:{...s.athlete,economy:debit.ledger}});
  const next=play(s,false);expect(next.athlete.economy.cashCents).toBeGreaterThan(0);expect(next.xp).toBeGreaterThan(0);
  expect(next.world!.functional!.storyRead).toBe(0);
  const trained=advanceDelta(startHomeProgram(s,'control',true),s.clockMs+FOCUSED_HOME_MS);expect(trained.athlete.axes.control).toBeGreaterThan(s.athlete.axes.control);
  for(let i=0;i<100&&s.cleared===0;i++)s=train(play(s));
  expect(s.cleared).toBe(1);expect(s.world!.functional!.storyRead).toBe(0);
  const marked=copy(readStoryChapter(s,2));expect(marked.world!.functional!.storyRead).toBe(3);expect(marked.equipment).toEqual(s.equipment);
 });
 it('honors an imported in-flight series until original completion',()=>{
  let s=initializeCareerWorld(initializeDevelopment(initializeEquipment(createDelta(now))));
  for(let i=0;i<100&&!canPlayChampion(s);i++)s=train(play(s,false));
  s=prepareDeltaMatch(s,true,'balanced');const e=initializeIntegratedWorld(s),f=copy(initializeFunctionalWorld(e));
  expect(f.draft).toEqual(e.draft);expect(usesTitleSeries(f)).toBe(true);
  expect(copy(settleDeltaMatch(f,'balanced')).last).toEqual(copy(settleDeltaMatch(e,'balanced')).last);
 });
});
