import {describe,it,expect} from 'vitest';
import {createSportFirst} from '../v10g/sportFirst';
import {capacity,usedCapacity,toggleMinor,clearSignature,rpgMatchInput,validRpg} from './rpg';
import {chooseDeltaPerk,prepareDeltaMatch,settleDeltaMatch,lockDeltaTactic,advanceDelta,improveDeltaAxis} from '../w19/deltaEngine';
import {serializeDelta,deserializeDelta} from '../w19/deltaStorage';
import {validRecordedMatch} from '../../core/match/recordedMatchValidation';
import {validRpgMatchInput,minorEffect,talentBit} from '../../core/match/rpgEffects';
import {careerVariant} from '../v8c/variant';
import {equipFrame,openEquipmentCase} from '../v10b/rewards';
import {startHomeProgram} from '../v10c/development';
import {simulatePracticeMatch} from '../../core/match/practiceMatch';
const fresh=()=>createSportFirst(1796600000800,true,true,'causal_v4');
// Deliberately synthetic unlocked model for pure reducer/eligibility tests.
// The integrated career and browser tests earn actual title and XP.
const fixture=()=>{const s=fresh();return {...s,cleared:1,xp:200,athlete:{...s.athlete,axes:{power:8,agility:8,control:8}}};};
describe('Integrated RPG bounded prototype',()=>{
 it('fresh route and old comparators are isolated',()=>{
  expect(new Set([2,3,4,5,6,7].map(i=>careerVariant('?sportfirst='+i).key)).size).toBe(6);
  expect(careerVariant('?sportfirst=7').languageHref(false)).toContain('sportfirst=7');
  expect(validRpg(fresh())).toBe(true);expect(deserializeDelta(serializeDelta(fresh()))).toEqual(fresh());
  const x=createSportFirst(1796600000800,true,true,'causal_v3');
  expect(x.rpg).toBeUndefined();expect(deserializeDelta(serializeDelta(x))).toEqual(x);
 });
 it('permanent prerequisites, one-time XP spend, retained knowledge, shared capacity',()=>{
  const s=fresh();expect(toggleMinor(s,'agility')).toBe(s);expect(chooseDeltaPerk(s,'agility')).toBe(s);
  let x=fixture();x=toggleMinor(x,'power');expect(x.xp).toBe(185);expect(x.rpg?.learned).toEqual(['power']);expect(usedCapacity(x)).toBe(1);
  x=chooseDeltaPerk(x,'control');expect(x.xp).toBe(155);expect(usedCapacity(x)).toBe(capacity);expect(toggleMinor(x,'agility')).toBe(x);
  x=toggleMinor(x,'power');expect(x.rpg?.learned).toEqual(['power']);expect(x.xp).toBe(155);
  x=toggleMinor(x,'power');expect(x.xp).toBe(155);
  x=clearSignature(x);expect(x.learned).toContain('control');expect(x.equipped).toBeNull();
  x=toggleMinor(x,'control');x=toggleMinor(x,'agility');expect(usedCapacity(x)).toBe(3);expect(chooseDeltaPerk(x,'control')).toBe(x);
  x=toggleMinor(x,'agility');x=toggleMinor(x,'control');x=chooseDeltaPerk(x,'control');expect(x.equipped).toBe('control');expect(x.xp).toBe(125);
  expect(validRpg(x)).toBe(true);
  expect(validRpg({...x,rpg:{...x.rpg!,active:['power','control']}})).toBe(false);
  expect(validRpg({...x,rpg:{...x.rpg!,active:['power','power']}})).toBe(false);
  const weak={...fixture(),athlete:{...fixture().athlete,axes:{power:4,agility:8,control:5}}};
  expect(toggleMinor(weak,'power')).toBe(weak);expect(chooseDeltaPerk(weak,'control')).toBe(weak);
 });
 it('active input is compact, permanent and prepared competence are distinct',()=>{
  const x=toggleMinor(fixture(),'agility'),p=rpgMatchInput({...x,preparedAxis:'power'})!;
  expect(p.permanent.power).toBe(8);expect(p.competence.power).toBe(8.8);expect(p.activeMask).toBe(talentBit('agility'));expect(validRpgMatchInput(p)).toBe(true);
  expect(validRpgMatchInput({...p,signature:'power',activeMask:7})).toBe(false);
  expect(validRpgMatchInput({...p,allocation:'T0'})).toBe(false);
  expect(validRpgMatchInput({...p,competence:{...p.competence,control:9}})).toBe(false);
  const before={net:'opponent_pair' as const,ball:'deep' as const};
  expect(minorEffect(p,'glass_return',before,'opponent_pair')).toBeUndefined();
  expect(minorEffect(p,'lob',before,'player_pair')).toBeUndefined();
  expect(minorEffect(p,'glass_return',before,'player_pair')?.axis).toBe('agility');
 });
 it('actual minor and signature execution records are deterministic, legal, no repeated signature within rally',()=>{
  const x=chooseDeltaPerk(toggleMinor(fixture(),'agility'),'control'),rpg=rpgMatchInput(x)!;
  const athlete={...x.athlete,loadout:{...x.athlete.loadout,equippedPerkIds:['perk_precision_lob']},perkMastery:{...x.athlete.perkMastery,perk_precision_lob:{level:1,xp:0}}};
  let minor=0,perk=0;
  for(let k=0;k<32;k++){
   const run=()=>simulatePracticeMatch(athlete,'xi-test:'+k,{name:'Mia & Leo',axes:{power:8,agility:8,control:8}},'balanced','balanced',true,{perkId:'perk_precision_lob',baseAxis:8},false,'causal_v4',undefined,rpg);
   const m=run();expect(m).toEqual(run());expect(validRecordedMatch(m)).toBe(true);
   for(const e of m.events){const z=e.causalExchange?.net?.steps??[];expect(z.filter(a=>a.perk).length).toBeLessThanOrEqual(1);for(const a of z){if(a.minor){expect(a.actor).toBe('player_pair');expect(a.action).toBe('glass_return');expect(a.minor.bonus).toBeGreaterThan(0);minor++;}if(a.perk){expect(a.actor).toBe('player_pair');expect(a.perk.id).toBe('perk_precision_lob');perk++;}}}
   const i=m.events.findIndex(e=>e.causalExchange?.net?.steps.some(z=>z.minor));
   if(i>=0){const e=m.events[i]!,x=e.causalExchange!,net=x.net!;const events=[...m.events];events[i]={...e,causalExchange:{...x,net:{...net,steps:net.steps.map(z=>z.minor?{...z,minor:{...z.minor,advantage:2}}:z)}}};expect(validRecordedMatch({...m,events})).toBe(false);}
  }
  expect(minor).toBeGreaterThan(0);expect(perk).toBeGreaterThan(0);
 });
 it('legal career earns title, learns talent, freezes match and preserves rewards and knowledge',()=>{
  let s=fresh();
  for(let i=0;i<80&&!s.cleared;i++){
   if(i%3===0){s=startHomeProgram(s,'agility',true);s=advanceDelta(s,s.clockMs+300000);}
   s=improveDeltaAxis(s,'agility');
   const champ=s.localWins>=2;
   s=settleDeltaMatch(prepareDeltaMatch(s,champ,'balanced'),'balanced');
   for(const c of s.equipment!.cases.filter(c=>!c.receipt))s=openEquipmentCase(s,c.id);
  }
  expect(s.cleared).toBeGreaterThan(0);
  if(s.xp<45){for(let i=0;i<5&&s.xp<45;i++)s=settleDeltaMatch(prepareDeltaMatch(s,false,'balanced'),'balanced');}
  const last=JSON.stringify(s.last),cash=s.athlete.economy.cashCents,pp=s.equipment!.points;
  s=toggleMinor(s,'agility');s=chooseDeltaPerk(s,'agility');expect(usedCapacity(s)).toBe(3);
  expect(s.athlete.economy.cashCents).toBe(cash);expect(s.equipment!.points).toBe(pp);expect(JSON.stringify(s.last)).toBe(last);
  expect(deserializeDelta(serializeDelta(s))).toEqual(s);
  const d=lockDeltaTactic(prepareDeltaMatch(s,false,'balanced'),'balanced');
  expect(toggleMinor(d,'agility')).toBe(d);expect(clearSignature(d)).toBe(d);expect(improveDeltaAxis(d,'agility')).toBe(d);
  expect(equipFrame(d,'borrowed')).toBe(d);expect(deserializeDelta(serializeDelta(d))).toEqual(d);
  for(const m of Object.values(d.draft!.choices))for(const e of m.events){const f=e.causalExchange?.calibration?.input;if(f){expect(f.equipment).toEqual({power:0,agility:0,control:0});expect(f.hero).toEqual(d.draft!.athleteAxes);expect(f.effects.smash.equipment).toBe(0);}}
  const forged={...d,rpg:{...d.rpg!,active:[]}};expect(deserializeDelta(serializeDelta(forged))).toBeNull();
  const settled=settleDeltaMatch(d,'balanced');expect(settleDeltaMatch(settled,'balanced')).toBe(settled);expect(settled.athlete.economy.cashCents).toBe(cash+settled.last!.cashCents);
  const off=clearSignature(toggleMinor(settled,'agility'));expect(off.rpg?.learned).toContain('agility');expect(off.learned).toContain('agility');expect(deserializeDelta(serializeDelta(off))).toEqual(off);
 });
});
