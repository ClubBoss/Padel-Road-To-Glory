import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { ComponentProps } from 'react';
import { LongTermProvider } from '../longTerm/context';
import { RankGain } from './CareerWorld';

type Gain = ComponentProps<typeof RankGain>;
const event = (seq: number, points: number) => ({ format: 'cup' as const, ordinal: seq, seq, placement: 'champion' as const, points });
const html = (seq: number, events = [event(10, 40), event(20, 16)]) => {
  const ranking = [{ id: 'a', name: 'Ahmed & Marta', points: 90 }, { id: 'you', name: 'You', points: 56 }];
  const actualRank = { ranking, seasonStandings: ranking, seasonCycle: 2, seasonRank: 2, bestRank: 2, events, last: events.at(-1) };
  const state = { matchSeq: seq, athlete: { selectedPartnerId: 'sofia', story: { pairHistory: {} } } } as unknown as Gain['state'];
  const inc = { world: { duos: [[1, 'mateo'], [15, 'sofia']] } } as unknown as Gain['inc'];
  return renderToStaticMarkup(<LongTermProvider value={{ active: true, rating: 70, crowned: true, weekSets: 0, actualRank } as unknown as ComponentProps<typeof LongTermProvider>['value']}><RankGain state={state} inc={inc} ru /></LongTermProvider>);
};
describe('ranking points on the Result', () => {
  it('adds the same points to both players of the winning pair, each to their own total', () => {
    const out = html(20);
    expect(out.match(/\+16/g)).toHaveLength(2);
    expect(out).toContain('#3 · 56'); expect(out).toContain('#5 · 16'); // Mateo keeps 40 on place 4 and is not on this Result.
    expect(out).not.toContain('Mateo');
  });
  it('stays silent when the last set did not finish a ranked event', () => { expect(html(21)).toBe(''); });
});
