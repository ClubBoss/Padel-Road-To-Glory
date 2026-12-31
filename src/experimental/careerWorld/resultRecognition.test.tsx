import { expect,it } from 'vitest';
import { createDelta } from '../w19/deltaEngine';
import { freshWorldBlock, rememberRival, type SetFact } from './model';
import { firstSetContribution, resultRecognition } from './resultRecognition';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import type { LiveMatchRecord } from '../liveSettlement/record';
import type { TickInput } from '../livePractice/simulation';
import type { DeltaState } from '../w19/deltaEngine';
const fact:SetFact={seq:7,live:true,rival:'Nora & Sam',won:true,gamesFor:3,gamesAgainst:1,champion:false,ranked:false,veteran:false,partner:'partner_mateo',plan:'balanced'};
function fixture(f=fact){
 const d=createDelta(1000),memory=rememberRival(undefined,f);
 const state={...d,matchSeq:f.seq,wins:3,world:{version:1,importedSets:0,series:{won:0,lost:0},rivals:{'Nora & Sam':{played:1,won:1},'Mia & Leo':{played:1,won:1},'Inez & Dani':{played:1,won:1}}}} as DeltaState;
 const world={...freshWorldBlock(state),seq:f.seq,rivals:{[f.rival]:memory}};
 return {state,world};
}
it('a factual current third first win gets one earned recognition without inventing dates or mutating history',()=>{
 const {state,world}=fixture(),before=structuredClone({state,world});
 expect(resultRecognition(state,world,fact)).toEqual({kind:'three-pairs',title:'Three pairs beaten',detail:'Nora & Sam · 3–1'});
 expect({state,world}).toEqual(before);
 for(const f of [{...fact,champion:true},{...fact,ranked:true},{...fact,veteran:true},{...fact,won:false},{...fact,seq:6},{...fact,gamesFor:4}])expect(resultRecognition(state,world,f)).toBeUndefined();
 expect(resultRecognition({...state,matchSeq:8},world,fact)).toBeUndefined();
 expect(resultRecognition({...state,wins:1},world,fact)).toBeUndefined();
 expect(resultRecognition(state,{...world,seq:6},fact)).toBeUndefined();
 expect(resultRecognition(state,world,undefined)).toBeUndefined();
});
it('recognizes a strict new personal-best margin rather than falsely celebrating tied or weaker repeat wins',()=>{
 const {state,world}=fixture(),rival=fact.rival;
 const first=rememberRival(undefined,{...fact,seq:1,gamesFor:3,gamesAgainst:2});
 const improved=rememberRival(first,fact);
 const s={...state,world:{...state.world!,rivals:{[rival]:{played:2,won:2}}}};
 expect(resultRecognition(s,{...world,rivals:{[rival]:improved}},fact)?.kind).toBe('best-score');
 const tied=rememberRival(improved,{...fact,seq:8});
 expect(resultRecognition({...s,matchSeq:8},{...world,seq:8,rivals:{[rival]:tied}},{...fact,seq:8})).toBeUndefined();
 const clean={...fact,gamesAgainst:0};const cleanMemory=rememberRival(first,clean);
 expect(resultRecognition(s,{...world,rivals:{[rival]:cleanMemory}},clean)?.kind).toBe('clean-win');
});
it('acknowledges actual positive diversity and earned turnaround/skill; never asks the player to lose',()=>{
 const {state,world}=fixture(),rival=fact.rival,s={...state,world:{...state.world!,rivals:{[rival]:{played:4,won:2}}}};
 const partnerState={...s,athlete:{...s.athlete,story:{...s.athlete.story,pairHistory:{partner_mateo:{played:1,wins:1,sessions:0},partner_sofia:{played:2,wins:1,sessions:0}}}}};
 expect(resultRecognition(partnerState,world,fact)?.kind).toBe('two-partners');
 const memory={...world.rivals[rival]!,plans:{balanced:[1,0] as const,net_pressure:[1,0] as const,patient_defense:[1,0] as const}};
 expect(resultRecognition(s,{...world,rivals:{[rival]:memory}},fact)?.kind).toBe('three-plans');
 const overturned={...world.rivals[rival]!,broke:[fact.seq,2] as const};
 const memoryWorld={...world,rivals:{[rival]:overturned}};
 expect(resultRecognition(s,memoryWorld,fact)).toEqual({kind:'turnaround',title:'What a turnaround',detail:'Nora & Sam · 3–1'});
 expect(resultRecognition(s,{...world,moments:[['run-5',fact.seq]]},fact)?.kind).toBe('record-run');
 expect(resultRecognition(s,{...world,moments:[['skill-clean',fact.seq]]},fact)?.kind).toBe('clean-play');
});

it('reports only recorded player input in the exact credited first live encounter',()=>{
  // Predicate fixture, not a signed result: native settled records are checked separately.
  const state={...createDelta(1000),matchSeq:1,wins:1};
  const slot=`${state.athlete.createdAtMs}:delta:1`,rival='Mia & Leo',credit='settled-first';
  const record=(inputs:TickInput[])=>({matchId:credit,scale:CONVERGENCE_SCALE,slot,setup:{seq:1,seed:slot,rivalName:rival,frontierIndex:0,champion:false,unifiedAlphaV1:1},attempts:[{inputs}]} as unknown as LiveMatchRecord);
  const show=(inputs:TickInput[])=>firstSetContribution(state,rival,record(inputs),credit);
  expect(show([])).toBeUndefined();
  expect(show([{tick:1,move:null,racket:{held:false}}])).toBeUndefined();
  expect(show([{tick:1,move:{x:0,z:0}}])).toBeUndefined();
  expect(show([{tick:1,move:{x:0.5,z:0}}])).toBe('You took over movement.');
  expect(show([{tick:1,move:null,racket:{held:true}}])).toBe('You tried manual racket control.');
  expect(show([{tick:1,move:null,racket:{held:true},aim:{x:0.5,y:-0.5}}])).toBe('You tried your own aim.');
  expect(firstSetContribution(state,rival,record([{tick:1,move:{x:0.5,z:0}}]),'wrong')).toBeUndefined();
  expect(firstSetContribution({...state,matchSeq:2},rival,record([{tick:1,move:{x:0.5,z:0}}]),credit)).toBeUndefined();
  expect(firstSetContribution(state,'Inez & Dani',record([{tick:1,move:{x:0.5,z:0}}]),credit)).toBeUndefined();
});
