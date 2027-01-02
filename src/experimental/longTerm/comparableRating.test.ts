import {freshRoad,roadDraw,ROAD_SIZES} from './preCrownRoad';
import {describe,it,expect} from 'vitest';
import {comparableCatalog,comparableStakes,comparableStep,newcomerLossCap,COMPARABLE_RATING_BUFFER,comparableAuthored} from './comparableRating';
import {strengthOfCourt,ratingOf} from '../livePractice/playerFormula';
describe('comparable rating isolated model',()=>{
 it('equals rounded K16 at every integer gap, zero outside, no novice re-entry',()=>{
   for(let d=-101;d<=101;d++){
     const e=1/(1+10**(d/400)),expected=Math.abs(d)>100?{win:0,loss:0}:{win:Math.min(10,Math.round(16*(1-e))),loss:Math.min(10,Math.round(16*e))};
     expect(comparableStakes(1000,1000+d,1600)).toEqual(expected);
   }
   expect([199,200,400,600,800].map(p=>newcomerLossCap(p))).toEqual([0,2,4,6,10]);
   expect(comparableStep(100,100,99,'lost').change).toBe(0);
   expect(comparableStep(100,100,99,'forfeit').change).toBe(-2);
   expect(comparableStep(100,100,1000,'lost').change).toBe(-8);
   expect(comparableStep(100,201,1000,'forfeit').change).toBe(0);
   expect([499,500,700,900,1100].map(p=>newcomerLossCap(p,500))).toEqual([0,2,4,6,10]);
 });
 it('one fixed seed-bound identity catalog covers every integer rung with at least three distinct eligible cards',()=>{
   for(const identity of ['1798444800000',...Array.from({length:30},(_,i)=>String(1796800400000+i))]){
      const pairs=comparableCatalog(identity);
      expect(new Set(pairs.map(p=>p.id)).size).toBe(pairs.length);
      expect(new Set(pairs.map(p=>p.name)).size).toBe(pairs.length);
      expect(comparableCatalog(identity)).toEqual(pairs);
      expect(pairs.map(p=>p.reference)).toEqual(pairs.map(p=>p.reference).sort((a,b)=>a-b));
      expect(pairs.every(p=>Math.abs(ratingOf(strengthOfCourt(p.court))-p.physicalTarget)<=.501)).toBe(true);
      let min=Infinity;
      for(let r=0;r<=COMPARABLE_RATING_BUFFER;r++)min=Math.min(min,pairs.filter(p=>Math.abs(p.reference-r)<=100).length);
      expect(min).toBeGreaterThanOrEqual(3);
      expect(comparableAuthored()).toHaveLength(16);
      for(let chapter=0;chapter<4;chapter++){
        const career={athlete:{createdAtMs:Number(identity)},cleared:chapter,roadV1:freshRoad('ladder',true),clubRatingV1:{pairs:3 as const}};
        for(const kind of ['title','open'] as const){
          const seats=roadDraw(career,{kind,chapter,edition:1});
          expect(seats).toHaveLength(ROAD_SIZES[chapter]!);
          expect(new Set(seats.map(p=>p.id)).size).toBe(seats.length);
          for(const seat of seats.filter(p=>p.role==='world'))expect(pairs.some(p=>p.id===seat.id&&p.name===seat.name)).toBe(true);
        }
      }
   }
 });
});
