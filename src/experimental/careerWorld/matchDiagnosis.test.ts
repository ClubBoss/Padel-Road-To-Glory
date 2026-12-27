import { describe, expect, it } from 'vitest';
import type { LivePoint } from '../livePractice/liveObjectives';
import { diagnoseLiveSet } from './matchDiagnosis';

const pt = (events: unknown[], net?: { ours: [number, number]; theirs: [number, number] }) =>
  ({ events, result: { winner: 'far', reason: 'net' }, ...(net ? { net } : {}) }) as unknown as LivePoint;

describe('real match weakness diagnosis', () => {
  it('diagnoses repeated failed glass recoveries and routes to Practice', () => {
    const glassFail = pt([
      { kind: 'surface', tick: 30, surface: 'glass', wall: 'back', x: 1, y: 1, z: 10 },
      { kind: 'stroke', tick: 40, actor: 'alex', action: 'backhand', x: 1, y: 0.8, z: 8, speed: 14, stretch: 0.5, offGlass: true, incoming: 12 },
      { kind: 'point', tick: 55, terminal: { actor: 'alex', kind: 'unforced_error' } },
    ]);
    const diag = diagnoseLiveSet([glassFail, glassFail]);
    expect(diag?.kind).toBe('glass');
    expect(diag?.fact).toContain('2 points off the glass');
    expect(diag?.action).toEqual({ kind: 'practice' });
  });

  it('diagnoses late arrival when >= 35% of strokes are stretched and routes to Agility', () => {
    const strokes = Array.from({ length: 6 }, (_, i) => ({
      kind: 'stroke', tick: 10 + i * 15, actor: 'alex', action: 'forehand', x: 0, y: 1, z: 5, speed: 16, stretch: i < 3 ? 0.85 : 0.2, offGlass: false, incoming: 12,
    }));
    const diag = diagnoseLiveSet([pt(strokes)]);
    expect(diag?.kind).toBe('late');
    expect(diag?.fact).toContain('50%');
    expect(diag?.action).toEqual({ kind: 'drill', axis: 'agility' });
  });

  it('diagnoses net errors when errors outpace winners and routes to Control', () => {
    const netMiss = pt([
      { kind: 'stroke', tick: 20, actor: 'alex', action: 'forehand', x: 0, y: 1, z: 4, speed: 16, stretch: 0.2, offGlass: false, incoming: 12 },
      { kind: 'point', tick: 32, terminal: { actor: 'alex', kind: 'unforced_error' } },
    ]);
    const diag = diagnoseLiveSet([netMiss, netMiss]);
    expect(diag?.kind).toBe('errors');
    expect(diag?.action).toEqual({ kind: 'drill', axis: 'control' });
  });

  it('returns undefined when no real weakness threshold was crossed', () => {
    const clean = pt([
      { kind: 'stroke', tick: 20, actor: 'alex', action: 'volley_fh', x: 0, y: 1.2, z: 2, speed: 20, stretch: 0.1, offGlass: false, incoming: 12 },
      { kind: 'point', tick: 35, terminal: { actor: 'alex', kind: 'winner' } },
    ]);
    expect(diagnoseLiveSet([clean])).toBeUndefined();
  });
});
