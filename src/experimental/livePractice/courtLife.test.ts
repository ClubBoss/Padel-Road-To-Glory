import { expect, it } from 'vitest';
import { aimNameplateClip, courtRivalHabit, replayFinish, seenRivalHabit, umpireCall } from './courtLife';
import { liveSetStatus } from './goldenPoint';
import { LiveSet } from './liveSet';
import type { PracticeEvent } from './simulation';

it('calls the score in service order and distinguishes faults, deciding points, and a completed game', () => {
  const set = new LiveSet('far', 'games2');
  const point = { winner: 'far', reason: 'second_bounce' } as const;
  const score = () => liveSetStatus(set);
  const start = score();
  set.record({ winner: 'near', reason: 'service_fault' });
  expect(umpireCall(liveSetStatus(set, 'fault'), start, 'far')).toMatchObject({ text: 'Fault · second serve', speech: 'Fault' });
  set.record({ winner: 'near', reason: 'service_fault' });
  expect(umpireCall(liveSetStatus(set, 'double'), start, 'far')).toMatchObject({ text: 'Double fault · 0–15', speech: 'Double fault. love, 15' });
  expect(umpireCall(score(), start, 'near').speech).toBe('15, love');
  for (let i = 0; i < 3; i++) set.record(point);
  for (let i = 0; i < 2; i++) set.record({ ...point, winner: 'near' });
  expect(umpireCall(score(), start, 'far').text).toBe('40 all · deciding point');
  const tied = score();
  set.record(point);
  expect(umpireCall(score(), tied, 'far').text).toBe('Game · 1–0');
});

const glass: Extract<PracticeEvent, { kind: 'stroke' }> = {
  kind: 'stroke', tick: 13, actor: 'alex', action: 'glass_recover_fh', x: 0, y: 1.2, z: 7,
  reach: 1, offGlass: true, speed: 18, stretch: .4, incoming: 14,
};

it('credits a winning shot only when its hitter wins with an unanswered ball', () => {
  const end = { kind: 'point', tick: 24, winner: 'near', reason: 'second_bounce' } as const;
  expect(replayFinish([glass, end])).toBe('Winning shot · Glass return');
  const missed = { ...glass, actor: 'leo', action: 'smash', offGlass: false } as const;
  expect(replayFinish([glass, missed, { ...end, reason: 'out' }])).toBe('Last shot · Smash');
});

it('describes recorded rival contacts and leaves the player’s own shot out of the scouting line', () => {
  expect(courtRivalHabit('Rafa & Bea', 'defensive').label).toBe('Deep lobbers');
  expect(courtRivalHabit('Generated pair', 'attacking').label).toBe('Net rushers');
  expect(courtRivalHabit('Rafa & Bea', 'attacking', true)).toEqual({ type: 'attacking', label: 'Net rushers' });
  expect(seenRivalHabit(glass, 'balanced')).toBeUndefined();
  expect(seenRivalHabit({ ...glass, actor: 'mia', z: -2, offGlass: false, action: 'volley_fh' }, 'attacking')).toBe('At the net · Volley');
  expect(seenRivalHabit({ ...glass, actor: 'mia', z: -6, offGlass: false, action: 'lob' }, 'defensive')).toBe('Lob from the rivals');
});

it('cuts the aim dial only where it can cover the translated hero tag', () => {
  const plate = { left: 210, right: 288, top: 450, bottom: 465 };
  expect(aimNameplateClip(plate, { zoom: 1, x: 0, y: 0 }, 270, 455)).toContain('polygon(evenodd');
  expect(aimNameplateClip(plate, { zoom: 1, x: 0, y: 0 }, 150, 455)).toBe('');
});
