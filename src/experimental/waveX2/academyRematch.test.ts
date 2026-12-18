import { expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { sameAcademyRematch } from './academyRematch';
import { developmentPreparationTarget } from './rematchPreparation';
import { matchIntent } from './waveX2Model';

it('binds the observation to the exact ordinary opponent, settled career and unchanged admission authority',()=>{
  const state={...createArchiveCareer(1000,'sport-stable'),matchSeq:3};
  const intent=matchIntent(state,{kind:'ordinary',name:'Nora & Sam'})!;
  const target=developmentPreparationTarget(state,intent,'live','net_pressure','left');
  const fact={seq:3,matchId:'verified',rival:'Nora & Sam',career:1000,frontier:0};
  expect(sameAcademyRematch(state,fact,target,intent)).toBe(true);
  expect(sameAcademyRematch(state,undefined,target,intent)).toBe(false);
  expect(sameAcademyRematch(state,{...fact,career:7000},target,intent)).toBe(false);
  expect(sameAcademyRematch({...state,matchSeq:4},fact,target,intent)).toBe(false);
  expect(sameAcademyRematch({...state,cleared:1},fact,target,intent)).toBe(false);
  expect(sameAcademyRematch(state,fact,target,{...intent,champion:true})).toBe(false);
  expect(sameAcademyRematch(state,fact,target,{...intent,arenaEvent:'glass'})).toBe(false);
  expect(sameAcademyRematch(state,fact,target,{...intent,rivalName:'Mia & Leo'})).toBe(false);
  expect(sameAcademyRematch({...state,draft:{} as NonNullable<typeof state.draft>},fact,target,intent)).toBe(false);
  expect(sameAcademyRematch({...state,tour:{active:{}} as NonNullable<typeof state.tour>},fact,target,intent)).toBe(false);
  expect(sameAcademyRematch({...state,training:{axis:'control',remainingMs:1000}},fact,target,intent)).toBe(false);
});
