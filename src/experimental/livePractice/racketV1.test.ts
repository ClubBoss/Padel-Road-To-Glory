import { describe, expect, it } from 'vitest';
import { PracticePoint, RACKET_V1, RACKET_HELD_V1, replayPoint } from './simulation';

const make = () => new PracticePoint('reach', 16, undefined, undefined, 'near', undefined, RACKET_V1);

describe('disposable racket release v1', () => {
  it('no right input preserves Auto strokes in the candidate', () => {
    const a = make(), b = make();
    for (let i = 0; i < 500 && !a.result; i += 1) {
      const move = i > 100 && i < 115 ? { x: 0.5, z: 0 } : null;
      a.step(move, null, { held: false }); b.step(move);
    }
    expect(a.events).toEqual(b.events);
    expect(a.events.some(e => e.kind === 'stroke' && e.actor === 'alex')).toBe(true);
    expect(a.ball).toEqual(b.ball);
    expect(a.athletes).toEqual(b.athletes);
  });

  it('a premature swing has windup, whiff and recovery; repeated taps cannot replace it', () => {
    const p = make();
    while (p.tick < 72) p.step(null);
    p.step(null, null, { held: false, swing: null });
    const a = p.athletes[0]!;
    const stroke = a.stroke!;
    expect(stroke.explicit).toBe(true);
    expect(stroke.impact).toBeGreaterThan(p.tick);
    for (let i = 0; i < 5; i += 1) {
      p.step(null, null, { held: false, swing: null });
      expect(a.stroke).toBe(stroke);
    }
    expect(p.events.some(e => e.kind === 'whiff' && e.actor === 'alex')).toBe(true);
    expect(stroke.madeContact).toBe(false);
    expect(p.events.some(e => e.kind === 'stroke' && e.actor === 'alex')).toBe(false);
    expect(stroke.end).toBeGreaterThan(p.tick);
    while (p.tick < stroke.end && !p.result) p.step(null);
    expect(a.stroke).not.toBe(stroke);
    const replay = replayPoint(JSON.parse(JSON.stringify(p.replayData())));
    expect(replay.replayData()).toEqual(p.replayData());
  });

  it('matches automatic execution at the same real contact and seed', () => {
    const auto = make();
    while (!auto.result && auto.tick < 300 && !auto.athletes[0]!.stroke) auto.step(null);
    const start = auto.athletes[0]!.stroke!.start;
    const explicit = make();
    while (explicit.tick < start - 1) explicit.step(null);
    explicit.step(null, null, { held: false, swing: null });
    expect(explicit.athletes[0]!.stroke?.explicit).toBe(true);
    const impact = auto.athletes[0]!.stroke!.impact;
    while (auto.tick < impact && !auto.result) auto.step(null);
    while (explicit.tick < impact && !explicit.result) explicit.step(null);
    const contact = auto.events.find(e => e.kind === 'stroke' && e.actor === 'alex');
    expect(contact).toBeDefined();
    expect(explicit.events.find(e => e.kind === 'stroke' && e.actor === 'alex')).toEqual(contact);
    expect(explicit.ball).toEqual(auto.ball);
  });

  it('held-at-contact consumes once and release cannot schedule a second stroke', () => {
    const p = new PracticePoint('reach', 16, undefined, undefined, 'near', undefined, RACKET_HELD_V1);
    while (!p.result && p.tick < 300 && !p.athletes[0]!.stroke?.explicit) p.step(null, { x: 0.25, y: 0.75 }, { held: true });
    const stroke = p.athletes[0]!.stroke!;
    expect(stroke.explicit).toBe(true);
    while (p.tick < stroke.end && !p.result) p.step(null, { x: 0.25, y: 0.75 }, { held: true });
    p.step(null, null, { held: false, swing: { x: 0.25, y: 0.75 } });
    expect(p.athletes[0]!.stroke?.explicit).not.toBe(true);
    expect(replayPoint(p.replayData()).replayData()).toEqual(p.replayData());
  });

  it('held aim alone does not execute a manual stroke and cancellation does not commit', () => {
    const p = make();
    while (p.tick < 72) p.step(null);
    p.step(null, { x: 0.7, y: 0.9 }, { held: true });
    expect(p.aimPreview()).not.toBeNull();
    p.step(null, null, { held: false });
    expect(p.aimPreview()).toBeNull();
    expect(p.athletes[0]!.stroke?.explicit).not.toBe(true);
    expect(replayPoint(p.replayData()).events).toEqual(p.events);
  });
});
