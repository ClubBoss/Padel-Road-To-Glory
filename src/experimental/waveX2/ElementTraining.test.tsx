import {renderToStaticMarkup} from 'react-dom/server';
import {expect,it} from 'vitest';
import {freshRpg,type RpgState} from '../../lib/legacies/progression';
import {createArchiveCareer} from '../v10g/sportFirst';
import {elementTrainingEnabled,ELEMENT_TRAINING_DB_SUFFIX} from '../talentV03/elementTrainingFlag';
import {ElementTraining} from './ElementTraining';
import {athleteHorizon} from './athleteHorizon';

const state=createArchiveCareer(1000,'sport-stable');
const high:RpgState={...freshRpg(),xp:160,sets:16,ranks:{power:0,agility:0,control:8,endurance:0},learnedAngle:true};
const render=(rpg=high,ru=false,runningId?:string)=>renderToStaticMarkup(<ElementTraining rpg={rpg} state={state}
  remaining={runningId?25000:undefined} runningId={runningId} disabled={false} act={()=>{}} t={(en,rus)=>ru?rus:en} />);

it('offers real free Fire/Air/Water at cap, independently of Crown titles, and preserves both languages',()=>{
  expect(render({...high,xp:159})).toBe('');
  expect(state.cleared).toBe(0);
  expect(render()).toContain('opens Net Rush to learn');
  for(const axis of ['power','agility','control']) expect(render()).toContain(`wx-element-${axis}-train`);
  expect(render(high,true)).toContain('Ловкость: 60 с · бесплатно');
  expect(render()).toContain('min-height:44px');
  expect(render({...high,effort:{...high.effort,agility:90}})).not.toContain('wx-element-agility-train');
  expect(render(high,false,'1000:earth:4:agility')).toContain('wx-element-stop');
  expect(render(high,false,'1000:earth:4')).not.toContain('wx-element-stop');
});

it('routes an actually attainable cap goal without claiming impossible next mastery or affecting the default horizon',()=>{
  const goal=(enabled:boolean,rpg=high)=>athleteHorizon(state,rpg,{integrated:true,elementTraining:enabled})
    .find(g=>g.kind==='learn'&&g.technique==='rush');
  expect(goal(false)).toMatchObject({blocked:'points-invested'});
  expect(goal(true)).toMatchObject({route:'element'});
  const one={...high,learnedNetRush:true,ranks:{...high.ranks,control:7,agility:1}} as const;
  const next=athleteHorizon(state,one,{integrated:true,elementTraining:true}).find(g=>g.kind==='technique'&&g.technique==='rush');
  expect(next).toMatchObject({route:'element',needRank:3});
  const two={...one,ranks:{...one.ranks,control:5,agility:3}};
  const beyond=athleteHorizon(state,two,{integrated:true,elementTraining:true}).find(g=>g.kind==='technique'&&g.technique==='rush');
  expect(beyond).toMatchObject({route:'element',needRank:5});
  const exhausted={...one,ranks:{...one.ranks,control:8,agility:0},effort:{...one.effort,agility:90}};
  const blocked=athleteHorizon(state,exhausted,{integrated:true,elementTraining:true})
    .find(g=>g.kind==='technique'&&g.technique==='rush');
  // Air training is already exhausted and no free point can supply the missing rank.
  expect(blocked).toMatchObject({blocked:'rank-unreachable',haveRank:2,needRank:3});
  expect(blocked).not.toHaveProperty('route');
});

it('isolates the element flag from default, A633, old external challengers and nonloopback',()=>{
  const use=(suffix:string,host='127.0.0.1')=>elementTrainingEnabled('/playtest',host,new URLSearchParams('rpgLive1=1&rpgDepth1=1&staminaCareer1=1&careerMastery1=1'+suffix));
  expect(use('&elementTraining1=1')).toBe(true);
  expect(use('')).toBe(false);
  for(const key of ['a633Career1','respec1','titleCase1','offline','elementTraining1']) expect(use(`&elementTraining1=1&${key}=1`)).toBe(false);
  expect(use('&elementTraining1=1','example.com')).toBe(false);
  expect(ELEMENT_TRAINING_DB_SUFFIX).toBe('_element_training_v1');
});

it('describes real technique mastery under Living body gates, rather than claiming the earned rank is a playable tier', async () => {
  const {elementCourtConsequence} = await import('./ElementTraining');
  const {freshRpg, creditSet, learnTechniqueV1} = await import('../../lib/legacies/progression');
  const rpg = creditSet({...freshRpg(),xp:160,techniqueProfileV1:'ordinary-techniques-v1',
    techniqueOrdinaryMatch:'ordinary-1',ranks:{power:2,agility:0,control:2,endurance:0}}, {id:'ordinary-1',won:true});
  const learned = learnTechniqueV1(rpg,'soft_angle');
  expect(typeof elementCourtConsequence).toBe('function');
  expect(elementCourtConsequence(learned,'control', true, {level:()=>5})).toContain('Control 15 for Soft Angle tier II');
  expect(elementCourtConsequence(learned,'control', true, {level:()=>30})).toContain('Soft Angle tier I → II');
  expect(elementCourtConsequence({...learned, techniqueOrdinaryMatch:undefined},'control',true)).not.toContain('Soft Angle');
});
