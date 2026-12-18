import { expect,it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { CROWN_SERIES_RIVALS, nextCrownSeriesPair, startCrownSeries, playCrownSeriesRound, readCrownSeries, cancelCrownSeries } from './postCrownSeries';

const fresh=createArchiveCareer(1000,'sport-stable');
const crown={...fresh,cleared:4,titles:4,wins:4,matchSeq:10};
const [one,two]=CROWN_SERIES_RIVALS;

it('plays distinct ordinary Quick rounds and only records the actual terminal scores',()=>{
  const book=startCrownSeries(crown,undefined,two,3)!;
  expect(nextCrownSeriesPair(book)).toBe(two);
  expect(playCrownSeriesRound(crown,book,3,one,'balanced')).toBeUndefined();
  const first=playCrownSeriesRound(crown,book,3,two,'balanced')!;
  expect(first.delta.last).toMatchObject({champion:false,match:{opponentName:two}});
  expect(first.delta.matchSeq).toBe(crown.matchSeq+1);
  expect(first.book.latest).toBeUndefined();
  expect(nextCrownSeriesPair(first.book)).toBe(one);
  expect(playCrownSeriesRound(first.delta,first.book,3,two,'balanced')).toBeUndefined();
  const final=playCrownSeriesRound(first.delta,first.book,3,one,'net_pressure')!;
  expect(final.book.active).toBeUndefined();
  expect(final.book.latest?.rounds.some(round=>!round.won)).toBe(true);
  expect(final.book.latest?.rounds.map(round=>round.rival)).toEqual([two,one]);
  expect(readCrownSeries(final.book,final.delta)).toEqual(final.book);
  expect(playCrownSeriesRound(final.delta,final.book,3,one,'balanced')).toBeUndefined();
  expect(final.delta.titles).toBe(crown.titles);
  expect(final.delta.arenaMedals).toBe(crown.arenaMedals);
});

it('fails closed at authority boundaries, never accepts a wrong career or a tampered score/sequence',()=>{
  expect(startCrownSeries(fresh,undefined,one,3)).toBeUndefined();
  const book=startCrownSeries(crown,undefined,one,3)!;
  expect(cancelCrownSeries(crown,book,3)?.active).toBeUndefined();
  expect(cancelCrownSeries(crown,book,9)).toBeUndefined();
  expect(playCrownSeriesRound({...crown,trialPartner:'partner_sofia'},book,3,one,'balanced')).toBeUndefined();
  expect(playCrownSeriesRound({...crown,tour:{active:{}} as NonNullable<typeof crown.tour>},book,3,one,'balanced')).toBeUndefined();
  expect(playCrownSeriesRound({...crown,draft:{} as NonNullable<typeof crown.draft>},book,3,one,'balanced')).toBeUndefined();
  const played=playCrownSeriesRound(crown,book,3,one,'balanced')!;
  expect(readCrownSeries(played.book,{...played.delta,athlete:{...played.delta.athlete,createdAtMs:123}})).toBeUndefined();
  const entry=played.book.active!;
  expect(readCrownSeries({...played.book,active:{...entry,rounds:[{...entry.rounds[0],seq:999}]}},played.delta)).toBeUndefined();
  expect(readCrownSeries({...played.book,active:{...entry,rounds:[{...entry.rounds[0],gamesFor:99}]}},played.delta)).toBeUndefined();
});
