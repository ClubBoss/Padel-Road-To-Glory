import { describe, expect, it } from 'vitest';
import type { MatchScoreEvent } from '../../core/match/contracts';
import { validShortSet } from '../../core/match/scoreValidation';
import { LiveSet } from './liveSet';
import { PracticePoint, replayPoint, type ServeSpec } from './simulation';

function playServe(spec: ServeSpec, seed: number) {
  const point = new PracticePoint('serve', seed, undefined, undefined, 'near', spec);
  for (let i = 0; i < 4000 && !point.result; i += 1) point.step(null);
  return point;
}

/** Plays a whole set with real simulated points and returns the core-contract events. */
function playSet(seed: number, first: 'near' | 'far' = 'near') {
  const set = new LiveSet(first);
  const events: MatchScoreEvent[] = [];
  let n = 0;
  while (!set.winner && n < 400) {
    const spec = set.next();
    const point = playServe(spec, seed * 1000 + n++);
    const result = point.result ?? { winner: spec.team === 'near' ? 'far' : 'near', reason: 'second_bounce' as const };
    const entry = set.record(result, point.hits);
    if (!entry) continue;
    const pair = spec.team === 'near' ? 'player_pair' : 'opponent_pair';
    events.push({ eventIndex: events.length, pointNumber: events.length + 1, rallyLength: 1,
      rally: { strokes: [{ pair, from: 'left_back', to: 'right_back', shot: 'serve' }], finish: 'winner' },
      winningPair: entry.winner === 'near' ? 'player_pair' : 'opponent_pair', shotType: 'volley',
      scoreAfter: set.scoreAfter(), commentary: '' });
  }
  return { set, events };
}

describe('live padel serve', () => {
  it('serves from behind the service line, diagonally, and is replayable', () => {
    const spec: ServeSpec = { server: 'alex', attempt: 1, deuce: true };
    const point = playServe(spec, 3);
    const serve = point.events.find(e => e.kind === 'serve');
    expect(serve && serve.kind === 'serve' && serve.z).toBeGreaterThan(6.95);
    expect(serve && serve.kind === 'serve' && serve.y).toBeLessThanOrEqual(0.9);
    const replay = replayPoint(point.replayData());
    expect(replay.events).toEqual(point.events);
    expect(replay.result).toEqual(point.result);
  });

  it('judges a serve that misses the diagonal box as a fault and never lets the receiver play it first', () => {
    let faults = 0;
    for (let seed = 1; seed <= 120; seed += 1) {
      for (const deuce of [true, false]) {
        const point = playServe({ server: 'mia', attempt: 1, deuce }, seed);
        const firstSurface = point.events.find(e => e.kind === 'surface');
        const strokes = point.events.filter(e => e.kind === 'stroke');
        if (point.result?.reason === 'service_fault') {
          faults += 1;
          expect(point.result.winner).toBe('near');
          expect(strokes).toHaveLength(1);
        } else if (strokes.length > 1 && firstSurface?.kind === 'surface') {
          // A legal serve lands in the box on the diagonal before anyone returns it.
          expect(firstSurface.surface).toBe('floor');
          expect(Math.abs(firstSurface.z)).toBeLessThanOrEqual(6.99);
          expect(firstSurface.x * (deuce ? 1 : -1)).toBeLessThan(0.05);
        }
      }
    }
    expect(faults).toBeGreaterThan(10);
    expect(faults).toBeLessThan(120);
  });
});

describe('live set scoring on the core short-set contract', () => {
  it('plays complete sets that the core validator accepts', () => {
    for (let seed = 1; seed <= 6; seed += 1) {
      // The core validator assumes the player pair serves first; a far-first set is checked for completion only.
      const { set, events } = playSet(seed, 'near');
      expect(set.winner).toBeDefined();
      expect(validShortSet(events)).toBe(true);
      expect(playSet(seed, 'far').set.winner).toBeDefined();
    }
  });

  it('applies first and second serve, double faults and server rotation', () => {
    const set = new LiveSet('near');
    expect(set.next()).toMatchObject({ server: 'alex', attempt: 1, deuce: true });
    expect(set.record({ winner: 'far', reason: 'service_fault' })).toBeUndefined();
    expect(set.next()).toMatchObject({ server: 'alex', attempt: 2, deuce: true });
    set.record({ winner: 'far', reason: 'service_fault' });
    expect(set.points).toEqual({ near: 0, far: 1 });
    expect(set.next()).toMatchObject({ attempt: 1, deuce: false });
    for (let i = 0; i < 3; i += 1) set.record({ winner: 'near', reason: 'second_bounce' });
    expect(set.games).toEqual({ near: 0, far: 0 });
    set.record({ winner: 'near', reason: 'second_bounce' });
    expect(set.games.near).toBe(1);
    expect(set.next()).toMatchObject({ server: 'mia', attempt: 1, team: 'far' });
  });

  it('goes to a seven-point tie-break at four games all', () => {
    const set = new LiveSet('near');
    const game = (winner: 'near' | 'far') => { for (let i = 0; i < 4; i += 1) set.record({ winner, reason: 'second_bounce' }); };
    game('near'); game('far'); game('near'); game('far'); game('far'); game('near'); game('far'); game('near');
    expect(set.games).toEqual({ near: 4, far: 4 });
    expect(set.tieBreak).toBe(true);
    for (let i = 0; i < 6; i += 1) set.record({ winner: 'near', reason: 'second_bounce' });
    expect(set.winner).toBeUndefined();
    set.record({ winner: 'near', reason: 'second_bounce' });
    expect(set.winner).toBe('near');
    expect(set.games).toEqual({ near: 5, far: 4 });
  });
});
