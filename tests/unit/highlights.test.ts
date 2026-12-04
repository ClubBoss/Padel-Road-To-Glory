import {describe,it,expect} from 'vitest';
import {createInitialAthleteState} from '../../src/core/engine';
import {simulatePracticeMatch} from '../../src/core/match/practiceMatch';
import {advancePlaybackPoint,highlightPoints,nextPlaybackPoint} from '../../src/core/match/highlights';
describe('Immutable match highlights',()=>{
  it('selects first, final and all game-ending points in chronological order without mutating the match',()=>{
    const s=createInitialAthleteState('cafe_runner',1000);
    for(let n=0;n<50;n++){
      const m=simulatePracticeMatch(s,'highlight-'+n);
      const json=JSON.stringify(m);
      const points=highlightPoints(m.events);
      expect(points[0]).toBe(0);expect(points.at(-1)).toBe(m.events.length-1);
      expect(points).toEqual([...new Set(points)].sort((a,b)=>a-b));
      for(let i=1;i<m.events.length;i++){
        const a=m.events[i-1]!.scoreAfter,b=m.events[i]!.scoreAfter;
        if(a.gamesPlayer!==b.gamesPlayer||a.gamesOpponent!==b.gamesOpponent)expect(points).toContain(i);
      }
      expect(nextPlaybackPoint(m.events.length,m.events.length,points)).toBe(m.events.length);
      expect(JSON.stringify(m)).toBe(json);
    }
  });
});

it('manual highlight stepping reaches exactly the chosen points and terminates',()=>{
  const selected=[0,4,9];
  let shown=0;
  for(const target of selected){shown=advancePlaybackPoint(shown,10,selected);expect(shown).toBe(target+1);}
  expect(advancePlaybackPoint(shown,10,selected)).toBe(10);
  expect(advancePlaybackPoint(3,10,null)).toBe(4);
  expect(advancePlaybackPoint(0,0,[])).toBe(0);
});
