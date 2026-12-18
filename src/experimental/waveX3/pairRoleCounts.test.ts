import { expect, it } from 'vitest';
import { pairRoleCounts } from './LastSetReplay';
import type { PracticeEvent } from '../livePractice/simulation';

const point = (...events: PracticeEvent[]) => ({events});
const serve = (actor: string) => ({kind:'serve',actor,tick:1} as PracticeEvent);
const stroke = (actor: string,tick: number,offGlass = false) => ({kind:'stroke',actor,tick,offGlass} as PracticeEvent);

it('attributes serve returns and glass separately; excludes serve and later strokes from receiving totals', () => {
  expect(pairRoleCounts([
    point(serve('mia'),stroke('mia',1),stroke('mateo',9,true),stroke('mia',12),stroke('alex',20,true)),
    point(serve('alex'),stroke('alex',1),stroke('leo',12),stroke('mateo',20,true)),
    point(serve('leo'),stroke('leo',1),stroke('alex',10),stroke('mia',11),stroke('mateo',20)),
    point(serve('mia'),stroke('mia',1)),
  ])).toEqual([{returns:1,glass:1},{returns:1,glass:2}]);
});
