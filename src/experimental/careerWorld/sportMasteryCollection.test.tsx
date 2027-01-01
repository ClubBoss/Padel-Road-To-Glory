import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { freshArchive } from '../bplus/archive';
import { createDelta, type DeltaState } from '../w19/deltaEngine';
import { freshWorldBlock } from './model';
import { advanceSportMastery, type SportMastery } from './sportMastery';
import { isLocalMasteryCollectionUrl, masteryCollection } from './sportMasteryCollection';
import { MasteryTrack } from './SportMasteryView';

// Inert URL parser fixtures, never navigation or requests.
const http = 'http:' + '//', https = 'https:' + '//';
const local = http+'127.0.0.1:3000/?lang=en#courtMasteryCollectionTest=1';
const enrolled = (seq=101) => ({ ...createDelta(1000), matchSeq: seq,
  archive: { ...freshArchive('sport-stable'), sportMasteryEnrolledV1: 1 } } as DeltaState);
const marks: SportMastery = { glass: 10, lob: 49, winner: 101, last: [101, ['winner']] };

describe('Court mastery collection TEST: recognition of existing marked sets only', () => {
  it('opens only at the explicit real loopback URL, not a simulated release hostname or another profile', () => {
    expect(isLocalMasteryCollectionUrl(local)).toBe(true);
    expect(isLocalMasteryCollectionUrl(http+'localhost:3000/?lang=en#courtMasteryCollectionTest=1')).toBe(true);
    expect(isLocalMasteryCollectionUrl(http+'[::1]:3000/?lang=en#courtMasteryCollectionTest=1')).toBe(true);
    for(const href of [undefined,'bogus',https+'example.org/?lang=en#courtMasteryCollectionTest=1',
      https+'localhost.example.org/?lang=en#courtMasteryCollectionTest=1',
      http+'localhost:3000/playtest?lang=en#courtMasteryCollectionTest=1',
      http+'localhost:3000/?lang=en',http+'localhost:3000/?career=living&lang=en#courtMasteryCollectionTest=1',
      http+'localhost:3000/?lang=ru#courtMasteryCollectionTest=1',local+'&other=1']) {
      expect(isLocalMasteryCollectionUrl(href)).toBe(false);
    }
  });
  it('reads exact per-family marked-set totals and stable 10/50/100 tiers without awarding or persisting anything', () => {
    const before = structuredClone(marks);
    expect(masteryCollection(marks)).toEqual([
      { kind:'glass', count:10, earned:[10], next:50 },
      { kind:'lob', count:49, earned:[10], next:50 },
      { kind:'winner', count:101, earned:[10,50,100], next:undefined },
    ]);
    expect(marks).toEqual(before);
    const next=advanceSportMastery(marks,102,['lob'])!;
    expect(masteryCollection(next)[1]).toEqual({ kind:'lob', count:50, earned:[10,50], next:100 });
    expect(advanceSportMastery(next,102,['lob'])).toBe(next);
    expect(masteryCollection(undefined).every(row=>row.count===0&&row.earned.length===0&&row.next===10)).toBe(true);
  });
  it('keeps aggregate UI unchanged by default; shows named tiers only with the local flag and actual enrollment', () => {
    const d=enrolled(), w={...freshWorldBlock(d),sportMasteryV1:marks};
    try {
      vi.stubGlobal('window',{location:{href:https+'production.example/?lang=en#courtMasteryCollectionTest=1',hostname:'localhost'}});
      const ordinary=renderToStaticMarkup(<MasteryTrack state={d} world={w}/>);
      expect(ordinary).toContain('160 marks');expect(ordinary).not.toContain('cw-mastery-collection');
      vi.stubGlobal('window',{location:{href:local}});
      const test=renderToStaticMarkup(<MasteryTrack state={d} world={w}/>);
      expect(test).toContain('160 marks');expect(test).toContain('cw-mastery-collection');
      expect(test).toContain('10 / 50 marked sets');expect(test).toContain('49 / 50 marked sets');
      expect(test).toContain('101 marked sets');expect(test).toContain('5 of 9 earned');
      expect(test).toContain('10 badge earned');expect(test).toContain('100 badge locked');
      expect(test).toContain('Losses count when you win a point');
      expect(renderToStaticMarkup(<MasteryTrack state={{...d,archive:undefined}} world={w}/>)).toBe('');
      const none=renderToStaticMarkup(<MasteryTrack state={enrolled(0)} world={freshWorldBlock(enrolled(0))}/>);
      expect(none).toContain('0 of 9 earned');expect(none).toContain('0 / 10 marked sets');
    } finally { vi.unstubAllGlobals(); }
  });
});
