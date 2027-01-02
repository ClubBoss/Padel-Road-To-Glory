import { describe, expect, it } from 'vitest';
import type { LivePoint } from '../livePractice/liveObjectives';
import type { PracticeEvent } from '../livePractice/simulation';
import { advanceQA, initialCursor, readChallenge, tallyPoints, type Settlement } from './achievementPracticeQA';

// Synthetic verified-callback fixtures. These are not real matches or proof of sporting balance.
type Stroke = Extract<PracticeEvent, { kind: 'stroke' }>;
type Point = Extract<PracticeEvent, { kind: 'point' }>;
const stroke = (props: Partial<Stroke> = {}): Stroke => ({
  kind: 'stroke', tick: 10, actor: 'alex', action: 'forehand', x: 0, y: 1, z: 2,
  reach: 1, offGlass: false, speed: 12, stretch: 0.2, incoming: 10, ...props,
});
const serve = (actor: Stroke['actor']): PracticeEvent => ({
  kind: 'serve', tick: 0, actor, attempt: 1, deuce: true, x: 0, y: 1, z: 2, speed: 12,
});
function point(strokes: readonly PracticeEvent[], winner: 'near' | 'far' = 'near', terminal?: Point['terminal']): LivePoint {
  return { result: { winner, reason: 'second_bounce' },
    events: [...strokes, { kind: 'point', tick: 100, winner, reason: 'second_bounce', terminal }] };
}
const winner = (action: Stroke['action'], actor: Stroke['actor'] = 'alex'): NonNullable<Point['terminal']> =>
  ({ kind: 'winner', actor, action, team: actor === 'alex' || actor === 'mateo' ? 'near' : 'far' });
const error = { kind: 'unforced_error', actor: 'alex', team: 'near', action: 'forehand' } as const;
const glass = point([stroke({ offGlass: true }), stroke({ offGlass: true, action: 'lob' })]);
const callback = (seq: number, matchId: string, points: readonly LivePoint[], won = false): Settlement => ({
  kind: 'verified-competitive', seq, matchId, proof: {
    ok: true, points, outcome: { scoredPoints: points.length, winner: won ? 'near' : 'far' },
  },
});

describe('achievement practice QA: positive actual events', () => {
  it('counts unique own won points even when the completed set was lost', () => {
    const result = advanceQA(initialCursor(), callback(1, 'lost-set', [glass, glass]));
    expect(result.accepted).toBe(true);
    expect(result.state.counters.glass).toBe(2);
    expect(result.state.counters.lob).toBe(2);
    expect(result.state.counters.cleanWin).toBe(0);
  });
  it('excludes partner-only, lost points and own terminal errors', () => {
    const counts = tallyPoints([point([stroke({ actor: 'mateo', offGlass: true, action: 'lob' })]),
      point([stroke({ offGlass: true })], 'far', error), point([stroke({ offGlass: true })], 'near', error)], false);
    expect(counts.glass).toBe(0);
    expect(counts.lob).toBe(0);
    expect(counts.rallyWinner).toBe(0);
  });
  it('requires a matching own rally contact for winners, not partner or service pseudo-stroke', () => {
    const counts = tallyPoints([point([serve('alex'), stroke({ incoming: 0 })], 'near', winner('forehand')),
      point([stroke({ action: 'smash' })], 'near', winner('smash')),
      point([stroke({ action: 'volley_fh' })], 'near', winner('volley_fh')),
      point([stroke({ actor: 'mateo' })], 'near', winner('forehand', 'mateo')),
      point([stroke({ action: 'backhand' })], 'near', winner('forehand'))], false);
    expect(counts.servePoint).toBe(1);
    expect(counts.rallyWinner).toBe(2);
    expect(counts.forehandWinner).toBe(0);
    expect(counts.backhandWinner).toBe(0);
    expect(counts.smashWinner).toBe(1);
    expect(counts.volley).toBe(1);
  });
  it('counts real first returns, not a later Alex stroke after Mateo received; excludes serve from rally length', () => {
    const counts = tallyPoints([
      point([serve('mia'), stroke({ actor: 'mia', incoming: 0 }), stroke({ action: 'bandeja' })]),
      point([serve('mia'), stroke({ actor: 'mateo' }), stroke()]),
      point([stroke({ incoming: 0 }), ...Array.from({ length: 13 }, () => stroke())]),
      point(Array.from({ length: 14 }, () => stroke())),
    ], false);
    expect(counts.returnPoint).toBe(1);
    expect(counts.bandeja).toBe(1);
    expect(counts.longRally).toBe(1);
  });
  it('counts an actually executed technique, not an equipped or partner technique', () => {
    const played = point([stroke({ technique: 'reset_lob', action: 'lob' }), stroke({ technique: 'flat_drive' })]);
    const partner = point([stroke({ actor: 'mateo', technique: 'flat_drive' })]);
    expect(tallyPoints([played, partner, point([stroke()])], false).techniquePoint).toBe(1);
  });
  it('keeps clean-win feat literal (at least three own rally contacts and zero rally errors)', () => {
    expect(tallyPoints([glass], true).cleanWin).toBe(0);
    expect(tallyPoints([glass, glass], true).cleanWin).toBe(1);
    expect(tallyPoints([glass, glass, point([stroke()], 'far', error)], true).cleanWin).toBe(0);
    expect(tallyPoints([glass, glass], false).cleanWin).toBe(0);
  });
  it('emits each crossed milestone once even after lost sets, caps the tally, rejects repeat ID, stale sequence and gap', () => {
    const first = advanceQA(initialCursor(), callback(1, 'a', Array.from({ length: 10 }, () => glass)));
    expect(first.milestones).toEqual([{ family: 'glass', threshold: 10 }, { family: 'lob', threshold: 10 }]);
    expect(advanceQA(first.state, callback(1, 'a', [glass])).accepted).toBe(false);
    expect(advanceQA(first.state, callback(2, 'a', [glass])).accepted).toBe(false);
    expect(advanceQA(first.state, callback(3, 'b', [glass])).accepted).toBe(false);
    const second = advanceQA(first.state, callback(2, 'b', Array.from({ length: 300 }, () => glass)));
    expect(second.state.counters.glass).toBe(250);
    expect(second.milestones.filter(m => m.family === 'glass').map(m => m.threshold)).toEqual([50, 100, 250]);
    expect(advanceQA(second.state, callback(3, 'c', [glass])).milestones).toEqual([]);
  });
  it('advances over excluded/forfeit settlements without granting positive event credit; rejects empty proof or mismatched count', () => {
    const first = advanceQA(initialCursor(), { seq: 1, matchId: 'f', kind: 'forfeit' });
    const second = advanceQA(first.state, { seq: 2, matchId: 'p', kind: 'excluded' });
    expect(second.state.seq).toBe(2);
    expect(second.state.counters.glass).toBe(0);
    expect(second.milestones).toEqual([]);
    expect(advanceQA(second.state, callback(3, 'empty', [])).accepted).toBe(false);
    expect(advanceQA(second.state, { kind: 'verified-competitive', seq: 3, matchId: 'bad',
      proof: { ok: true, points: [glass], outcome: { winner: 'near', scoredPoints: 2 } } }).accepted).toBe(false);
  });
});

describe('advanced Practice: exercise result instead of set win', () => {
  it('passes a genuine completed glass/high-ball objective on a losing point with a valid earlier contact', () => {
    const lost = point([stroke({ offGlass: true, action: 'lob' }), stroke({ actor: 'mia' })], 'far', winner('forehand', 'mia'));
    expect(readChallenge('glass', [lost], 1)).toEqual({ status: 'pass', achieved: 1 });
    expect(readChallenge('highBall', [lost], 2)).toEqual({ status: 'not-yet', achieved: 1 });
  });
  it('aimed volley requires actual requested-resolved first real contact, no partner or later-hit rescue', () => {
    const good = stroke({ action: 'volley_bh', requested: 'placed', resolved: 'placed' });
    expect(readChallenge('volleyAim', [point([good], 'far')], 1).status).toBe('pass');
    expect(readChallenge('volleyAim', [point([stroke(), good]), point([stroke({ ...good, actor: 'mateo' })]),
      point([stroke({ ...good, resolved: 'auto' })])], 1).achieved).toBe(0);
  });
  it('ignores unfinished and terminal errored contacts, refuses unsupported claims, reads sustained rally', () => {
    expect(readChallenge('glass', [point([stroke({ offGlass: true })], 'far', error),
      { events: [stroke({ offGlass: true })], result: { winner: 'near', reason: 'second_bounce' } }], 1).achieved).toBe(0);
    expect(readChallenge('placement', [glass], 1).status).toBe('unavailable');
    expect(readChallenge('vibora', [glass], 1).status).toBe('unavailable');
    expect(readChallenge('longRally', [point(Array.from({ length: 14 }, () => stroke()), 'far')], 1).status).toBe('pass');
  });
});
