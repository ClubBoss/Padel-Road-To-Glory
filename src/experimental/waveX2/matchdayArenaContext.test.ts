import { expect, it } from 'vitest';
import { matchdayArenaContext } from './matchdayArenaContext';
import type { ArenaStep } from '../careerWorld/arenaStep';

const step: ArenaStep = {event:'overhead',cup:'Overhead Cup',winsLeft:1,
  tour:{name:'Mastery tour',won:1,of:3},line:'1 win to the Overhead Cup'};

it('labels a called set by actual concurrent tour context without presenting it as the cup',()=>{
  expect(matchdayArenaContext({step,called:true,tourActive:true,cupSelected:false})).toBe('Arena tour also active');
  expect(matchdayArenaContext({called:true,tourActive:true,cupSelected:false})).toBe('Arena tour also active');
});
it('does not present a called set without a tour as an Arena qualifier',()=>{
  expect(matchdayArenaContext({step:{...step,tour:undefined},called:true,tourActive:false,cupSelected:false})).toBeUndefined();
});
it('keeps ordinary cup qualifiers and chosen tour cups unchanged',()=>{
  expect(matchdayArenaContext({step,called:false,tourActive:true,cupSelected:false})).toBe('1 win to the cup');
  expect(matchdayArenaContext({step,called:false,tourActive:true,cupSelected:true})).toBe('Mastery tour 1/3');
  expect(matchdayArenaContext({called:false,tourActive:false,cupSelected:false})).toBeUndefined();
});
