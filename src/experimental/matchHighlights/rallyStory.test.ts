import { describe, expect, it } from 'vitest';
import type { PracticeEvent } from '../livePractice/simulation';
import { analyzePointMoment } from './rallyStory';
import carrier from './earned-rally.fixture.json';
import type { LiveMatchRecord } from '../liveSettlement/record';
import { recordedHighlights } from './recordedHighlights';

describe('truthful recorded point moment analysis', () => {
  it('identifies a clean overhead winner with real recorded speed', () => {
    const events = [
      { kind: 'stroke', tick: 10, actor: 'alex', action: 'serve', x: 1, y: 1, z: 7, speed: 15, incoming: 0 },
      { kind: 'stroke', tick: 60, actor: 'mia', action: 'lob', x: -1, y: 1.1, z: -6, speed: 12, incoming: 12 },
      { kind: 'stroke', tick: 120, actor: 'alex', action: 'smash', x: 0.5, y: 2.3, z: 2, speed: 30, incoming: 11 },
    ] as unknown as PracticeEvent[];
    const story = analyzePointMoment(events, 'near', 'second_bounce', { alex: 'Alex', mia: 'Mia' });
    expect(story.tag).toBe('winner');
    expect(story.headline).toContain('Alex · Smash winner');
    expect(story.headline).toContain('108 km/h');
    expect(story.peakKmh).toBe(108);
  });

  it('explains a lost point truthfully when stretched into the net off glass', () => {
    const events = [
      { kind: 'stroke', tick: 10, actor: 'mia', action: 'forehand', x: -1, y: 1, z: -5, speed: 22, incoming: 14 },
      { kind: 'surface', tick: 45, surface: 'glass', wall: 'back', x: 1, y: 1.1, z: 10 },
      { kind: 'stroke', tick: 58, actor: 'alex', action: 'backhand', x: 1.4, y: 0.7, z: 8.5, speed: 14, incoming: 16, stretch: 0.85, offGlass: true },
    ] as unknown as PracticeEvent[];
    const story = analyzePointMoment(events, 'far', 'net', { alex: 'Alex' });
    expect(story.tag).toBe('error');
    expect(story.headline).toContain('Into the net');
    expect(story.detail).toContain('stretched reach');
    expect(story.glassRecoveries).toBe(1);
    expect(story.stretchedFinal).toBe(true);
  });

  it('distinguishes valid winning out/net contacts from a fault, and only counts real glass returns', () => {
    const stroke = { kind: 'stroke', tick: 10, actor: 'alex', action: 'forehand', x: 1, y: 1, z: 7, speed: 24, incoming: 12, offGlass: false, stretch: 0.2 };
    const glass = { kind: 'surface', tick: 11, surface: 'glass', x: 1, y: 1, z: 7 };
    const other = { ...stroke, tick: 15, actor: 'mia' };
    const events = [stroke, glass, other] as unknown as PracticeEvent[];
    for (const reason of ['out', 'net'] as const) {
      expect(analyzePointMoment(events, 'far', reason)).toMatchObject({ tag: 'winner', glassRecoveries: 0 });
      expect(analyzePointMoment(events, 'near', reason)).toMatchObject({ tag: 'error', glassRecoveries: 0 });
    }
    expect(analyzePointMoment(events, 'near', 'direct_wall').tag).toBe('error');
  });

  it('does not label a serve as a forehand winner', () => {
    const events = [{ kind: 'stroke', tick: 20, actor: 'alex', action: 'forehand', speed: 15, incoming: 0 }] as unknown as PracticeEvent[];
    expect(analyzePointMoment(events, 'near', 'second_bounce').headline).toContain('Serve winner');
  });

  it('preserves default recordedHighlights count while offering glass/winner moments when requested', () => {
    const record = carrier as unknown as LiveMatchRecord;
    const base = recordedHighlights(record);
    expect(base.length).toBe(2);
    expect(base[0]!.story).toBeDefined();

    const expanded = recordedHighlights(record, false, true);
    expect(expanded.length).toBeGreaterThanOrEqual(2);
    // No duplicate point indices across selected highlight pills
    const indices = new Set(expanded.map(c => c.index));
    expect(indices.size).toBe(expanded.length);
    expect(expanded.some(c => c.story?.tag === 'winner')).toBe(true);
  });
});
