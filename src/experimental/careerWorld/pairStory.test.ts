import { expect, it } from 'vitest';
import type { DeltaState } from '../w19/deltaEngine';
import { albumPage, pairPage } from './albumPage';
import { freshWorldBlock, rememberPair, validWorld, type SetFact } from './model';

const fact = (seq: number, won: boolean, a: number, b: number): SetFact => ({ seq, live: true, rival: 'Rossi / Vale', won, gamesFor: a, gamesAgainst: b, champion: false, ranked: false, veteran: false, partner: 'partner_sofia' });
const state = (played: number, wins: number) => ({ athlete: { story: { pairHistory: { partner_sofia: { played, wins, sessions: 0 } } } } }) as unknown as DeltaState;

it('remembers the first set together and the closest win', () => {
  let pairs = rememberPair(undefined, fact(1, false, 3, 6), true);
  pairs = rememberPair(pairs, fact(2, true, 6, 1), false);
  pairs = rememberPair(pairs, fact(3, true, 7, 6), false);
  pairs = rememberPair(pairs, fact(4, true, 6, 5), false); // an equal margin keeps the earlier set
  const world = { ...freshWorldBlock(), seq: 4, pairs, titles: [['club-0', 3, 'Rossi / Vale', 7, 6] as const], mates: { 'club-0': 'partner_sofia' } };
  expect(validWorld(world)).toBe(true);
  expect(pairPage('partner_sofia', { state: state(4, 3), world })).toMatchObject({ tally: [3, 1], titles: ['club-0'], sets: [{ score: '3:6', won: false }, { score: '7:6', won: true }] });
});
it('never calls a later set the first one, and refuses damaged rows', () => {
  const pairs = rememberPair(undefined, fact(9, false, 2, 6), false), world = { ...freshWorldBlock(), seq: 9 };
  expect(pairs.partner_sofia).toEqual({});
  expect(pairPage('partner_sofia', { state: state(12, 7), world: { ...world, pairs } })?.sets).toEqual([]);
  expect(pairPage('partner_lucas', { state: state(12, 7), world })).toBeUndefined();
  expect(validWorld({ ...world, pairs: { stranger: {} } })).toBe(false);
  expect(validWorld({ ...world, pairs: { partner_sofia: { close: [9, 'Rossi / Vale', 0, 2, 6] } } })).toBe(false);
});

it('shows the latest title actually won with this partner, preserving dates and coalescing a title with its recorded closest win', () => {
  const pairs = rememberPair(rememberPair(undefined, fact(1,false,2,3),true), fact(7,true,3,2), false);
  const world = {...freshWorldBlock(),seq:12,pairs,titles:[['club-0',4,'Nora & Sam',3,1] as const,['club-1',7,'Rossi / Vale',3,2] as const,['club-2',11,'Nadia & Victor',3,1] as const],mates:{'club-0':'partner_sofia','club-1':'partner_sofia','club-2':'partner_mateo'}};
  const page=pairPage('partner_sofia',{state:state(10,6),world})!;
  expect(page.titles).toEqual(['club-0','club-1']);
  expect(page.sets.map(s=>s.moment!.when)).toEqual(['Set 1','Set 7']);
  expect(page.sets[1]).toMatchObject({score:'3:2',won:true,moment:{caption: expect.stringContaining('Closest win · Regional Clay Circuit title')}});
  const newest={...world,titles:[...world.titles,['club-3',12,'Helena & Marco',4,0] as const],mates:{...world.mates,'club-3':'partner_sofia'}};
  expect(pairPage('partner_sofia',{state:state(10,6),world:newest})!.sets).toHaveLength(3);
  expect(pairPage('partner_sofia',{state:state(10,6),world:newest,ru:true})!.sets).toHaveLength(2);
  const unknown={...world,mates:undefined};
  expect(pairPage('partner_sofia',{state:state(10,6),world:unknown})!.sets.map(s=>s.moment!.caption)).toEqual(['First set together','Closest win']);
});
it('recalls a mentor’s actual earned response only for the matching saved completion',()=>{
 const row={id:'lesson-tide-1',seq:4,kind:'lesson' as const,title:['Patience first','Сначала терпение'] as const};
 const world={...freshWorldBlock(),seq:4,lessons:[['tide-1',4] as const]};
 const src={state:state(10,6),world};
 expect(albumPage(row,src).lessonQuote).toContain('You let them miss.');
 expect(albumPage({...row,seq:3},src).lessonQuote).toBeUndefined();
 expect(albumPage(row,{...src,ru:true}).lessonQuote).toBeUndefined();
});
