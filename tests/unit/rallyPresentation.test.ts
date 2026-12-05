import { describe, expect, it } from 'vitest';
import { rallyFlight } from '../../src/ui/components/RallyCourt';
import type { RallyStroke } from '../../src/core/match/rallyTrace';

const approach: RallyStroke = {
  pair: 'opponent_pair', shot: 'volley', from: 'right_net', to: 'left_back',
};
const returnOffGlass: RallyStroke = {
  pair: 'player_pair', shot: 'glass_return', from: 'left_back', to: 'right_net',
};

describe('rally presentation', () => {
  it('draws a back-wall contact on the recorded approach to a valid glass return', () => {
    const direct = rallyFlight(approach);
    const rebound = rallyFlight(approach, returnOffGlass);
    expect(rebound.glass?.y).toBeGreaterThan(rebound.to.y);
    expect(rebound.d.match(/Q/g)).toHaveLength(2);
    expect(rebound.to).toEqual(direct.to);
    expect(rebound.from).toEqual(direct.from);
  });

  it('omits the rebound if the saved next stroke is absent or does not connect', () => {
    expect(rallyFlight(approach).glass).toBeUndefined();
    expect(rallyFlight(approach, { ...returnOffGlass, from: 'right_back' }).glass).toBeUndefined();
    expect(rallyFlight(approach, { ...returnOffGlass, pair: 'opponent_pair' }).glass).toBeUndefined();
  });
});
