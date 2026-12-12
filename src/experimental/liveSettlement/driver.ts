import { type Direction } from '../livePractice/simulation';
import type { SportingSetup, ScaleId } from '../livePractice/sportingSetup';
import { DEFAULT_SCALE, LIMITS, LiveMatchRecorder, type LiveMatchRecord } from './record';

/** Deterministic synthetic player used by tests and measurements (kernel only, no UI). Not a gameplay claim. */
export function playLiveSet(setup: SportingSetup, scale: ScaleId = DEFAULT_SCALE, style: 'idle' | 'wander' | 'assist' = 'wander', salt = 0): LiveMatchRecord {
  const rec = new LiveMatchRecorder(setup, scale);
  let guard = 0;
  while (!rec.finished && guard++ < 500) {
    const point = rec.newPoint();
    let s = (point.seed ^ salt) >>> 0;
    let move: Direction | null = null;
    for (let t = 0; t < LIMITS.maxTicksPerAttempt && !point.result; t += 1) {
      if (style === 'wander' && t % 18 === 0) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; const a = (s >>> 8) % 9; move = a === 8 ? null : { x: Math.cos(a * Math.PI / 4), z: Math.sin(a * Math.PI / 4) }; }
      // 'assist' (physical executions only): hold the racket for 24 ticks out of every 150 and aim a direct shot, otherwise Auto.
      const held = style === 'assist' && point.racketVersion !== undefined && t % 150 >= 60 && t % 150 < 84;
      if (held) point.step(move, { x: 0.25, y: -0.8 }, { held: true });
      else point.step(move, null, style === 'assist' && point.racketVersion !== undefined ? { held: false } : undefined);
    }
    rec.complete(point);
  }
  return rec.build();
}
