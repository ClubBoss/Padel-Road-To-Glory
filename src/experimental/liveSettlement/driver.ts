import { PracticePoint, type Direction } from '../livePractice/simulation';
import type { SportingSetup, ScaleId } from '../livePractice/sportingSetup';
import { LiveMatchRecorder, type LiveMatchRecord } from './record';

/** Deterministic synthetic player used by tests and measurements (kernel only, no UI). Not a gameplay claim. */
export function playLiveSet(setup: SportingSetup, scale: ScaleId = 'field-relative', style: 'idle' | 'wander' = 'wander', salt = 0): LiveMatchRecord {
  const rec = new LiveMatchRecorder(setup, scale);
  let guard = 0;
  while (!rec.finished && guard++ < 500) {
    const n = rec.next();
    const point = new PracticePoint('serve', n.seed, n.styles, n.builds, n.receiver, n.spec);
    let s = (n.seed ^ salt) >>> 0;
    let move: Direction | null = null;
    for (let t = 0; t < 6000 && !point.result; t += 1) {
      if (style === 'wander' && t % 18 === 0) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; const a = (s >>> 8) % 9; move = a === 8 ? null : { x: Math.cos(a * Math.PI / 4), z: Math.sin(a * Math.PI / 4) }; }
      point.step(move, null);
    }
    rec.complete(point);
  }
  return rec.build();
}
