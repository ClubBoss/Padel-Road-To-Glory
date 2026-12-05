import { describe, expect, it } from 'vitest';
import {
  formatShotBadge,
  rallyFlight,
  sampleRallyBall,
  strokeDurationMs,
} from '../../src/ui/components/RallyCourt';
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

  it('samples visible mid-flight ball positions across the court with readable radius and depth', () => {
    const lob: RallyStroke = { pair: 'player_pair', shot: 'lob', from: 'left_back', to: 'right_back' };
    const smash: RallyStroke = { pair: 'player_pair', shot: 'smash', from: 'left_net', to: 'right_back' };
    const lobFlight = rallyFlight(lob);
    const smashFlight = rallyFlight(smash);

    const lobStart = sampleRallyBall(lobFlight, lob, 0.1);
    const lobMid = sampleRallyBall(lobFlight, lob, 0.6);
    const lobEnd = sampleRallyBall(lobFlight, lob, 1.0);
    const smashMid = sampleRallyBall(smashFlight, smash, 0.6);

    expect(lobStart.inFlight).toBe(false);
    expect(lobMid.inFlight).toBe(true);
    expect(lobMid.y).toBeLessThan(lobStart.y);
    expect(lobMid.elevation).toBeGreaterThan(smashMid.elevation);
    expect(lobMid.radius).toBeGreaterThanOrEqual(4.9);
    expect(lobEnd.x).toBeCloseTo(lobFlight.to.x, 1);
    expect(lobEnd.y).toBeCloseTo(lobFlight.to.y, 1);

    const glassFlight = rallyFlight(approach, returnOffGlass);
    expect(sampleRallyBall(glassFlight, approach, 0.5).hitGlass).toBe(false);
    expect(sampleRallyBall(glassFlight, approach, 0.9).hitGlass).toBe(true);
    expect(strokeDurationMs(lob, undefined, 1)).toBeGreaterThan(strokeDurationMs(smash, undefined, 1));
    expect(formatShotBadge(lob)).toBe('HIGH LOB');
    expect(formatShotBadge(returnOffGlass)).toBe('OFF GLASS');
  });
});
