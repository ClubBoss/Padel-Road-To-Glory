import { expect, it } from 'vitest';
import { allocate, availableSp, creditSet, freshRpg, learnNetRush } from '../../lib/legacies/progression';
import { incExtension } from '../incrementalV02/extension';
import type { CrownDisciplineProof } from '../livingWorld7/crownDisciplines';
import { wrapCandidate } from '../liveSettlement/candidateSave';
import { createArchiveCareer } from '../v10g/sportFirst';
import { readMatchRecipes, saveMatchRecipe } from './careerBuild';
import { buildCrownAirComparison, saveNewCrownAirComparison } from './crownAirComparison';

const initial=incExtension('phase2-200',2).prepareInitial!(wrapCandidate(createArchiveCareer(1796800400000,'sport-stable'))).delta;
const state={...initial,cleared:4,matchSeq:15};
const matchId='0eacf15adb5a32';
let rpg=freshRpg();
for(let i=1;i<=15;i++) rpg=creditSet(rpg,{id:i===15?matchId:'prior:'+i,won:true});
for(let i=0;i<3;i++) rpg=allocate(rpg,'agility');
rpg=learnNetRush(rpg);
const proof:CrownDisciplineProof={technique:'rush',rival:'Santi & Clara',matchId,seq:15,plan:'net_pressure',side:'left',point:20,tier:2};
const owned={...state.archive!.equipped};
const compare=()=>buildCrownAirComparison(state,rpg,proof,true)!;
function store() {
  const values=new Map<string,string>();
  return {getItem:(key:string)=>values.get(key)??null,setItem:(key:string,data:string)=>{values.set(key,data);},
    removeItem:(key:string)=>{values.delete(key);}};
}

it('uses the verified Air proof to prepare two genuinely matched otherwise identical choices',()=>{
  const choice=compare();
  expect(choice.rival).toBe(proof.rival);
  expect(choice.a).toMatchObject({plan:'net_pressure',side:'left',kit:owned,technique:'rush'});
  expect(choice.b).toEqual({...choice.a,technique:'none'});
  expect(choice.points).toEqual([availableSp(rpg)-1,availableSp(rpg)]);
  expect(buildCrownAirComparison(state,rpg,{...proof,matchId:'wrong'},true)).toBeUndefined();
  expect(buildCrownAirComparison(state,rpg,{...proof,tier:3},true)).toBeUndefined();
  expect(buildCrownAirComparison(state,rpg,proof,false)).toBeUndefined();
  expect(buildCrownAirComparison({...state,sportResearch:'durable-arena'},rpg,proof,true)).toBeUndefined();
  expect(rpg.activeNetRush).toBeUndefined();
});

it('writes both new slots together without changing an occupied slot or creating a half-pair',()=>{
  const local=store();
  const {a,b}=compare();
  const career=state.athlete.createdAtMs;
  expect(saveNewCrownAirComparison('candidate',career,{...compare(),b:{...b,side:'right'}},local)).toBe(false);
  expect(readMatchRecipes('candidate',career,local)).toEqual({});
  expect(saveMatchRecipe('candidate',career,'A',b,local)).toBe(true);
  expect(saveNewCrownAirComparison('candidate',career,compare(),local)).toBe(false);
  expect(readMatchRecipes('candidate',career,local)).toEqual({A:b});
  let writes=0;
  const empty=store();
  expect(saveNewCrownAirComparison('candidate',career,compare(),{...empty,setItem:(key,value)=>{writes++;empty.setItem(key,value);}})).toBe(true);
  expect(writes).toBe(1);
  expect(readMatchRecipes('candidate',career,empty)).toEqual({A:a,B:b});
  expect(readMatchRecipes('m5',career,empty)).toEqual({});
});
