// Wave V.A shared harness: paired Auto sets with per-point metrics, build-unit lifts via exact inverse of physical-v1, paired statistics.
import { stageSetup, STAGE_IDS, type StageId } from '../../src/experimental/livePractice/careerSetup';
import { PHYSICAL_COORDINATION_SCALE, type SportingSetup, type ScaleId } from '../../src/experimental/livePractice/sportingSetup';
import { LIMITS, LiveMatchRecorder } from '../../src/experimental/liveSettlement/record';
import type { Direction, PracticePoint } from '../../src/experimental/livePractice/simulation';
import { physicalAxisV1 } from '../../src/experimental/livePractice/physicalV1';
export { stageSetup, STAGE_IDS, physicalAxisV1 };
export type { StageId, SportingSetup };
export type Axes = { power: number; agility: number; control: number };
export const AX = ['power', 'agility', 'control'] as const;
/** Exact inverse of physical-v1: earned value that A maps to build b (b<10). */
export const invA = (b: number) => -12 * Math.log(1 - (Math.min(9.999, Math.max(1, b)) - 1) / 9);
export interface SetMetrics { win: number; gameMargin: number; scoredPointMargin: number; scoredPointShare: number; pts: number; ptsTotal: number; strokes: number; whiffs: number; speed: number; stretch: number; recovery: number; rally: number }
export function playSet(setup: SportingSetup, scale: ScaleId, _salt: number, style: 'idle' | 'assist' = 'idle', observe?: (point: PracticePoint) => void): SetMetrics | null {
  const rec = new LiveMatchRecorder(setup, scale);
  let guard = 0, pts = 0, total = 0, strokes = 0, whiffs = 0, sp = 0, st = 0, rc = 0, ticks = 0;
  while (!rec.finished && guard++ < 500) {
    const point = rec.newPoint();
    let move: Direction | null = null;
    for (let t = 0; t < LIMITS.maxTicksPerAttempt && !point.result; t++) {
      const held = style === 'assist' && point.racketVersion !== undefined && t % 150 >= 60 && t % 150 < 84;
      if (held) point.step(move, { x: 0.25, y: -0.8 }, { held: true });
      else point.step(move, null, style === 'assist' && point.racketVersion !== undefined ? { held: false } : undefined);
    }
    if (!point.result) return null; // 120 s tick budget exhausted without a result (stalemate): the seed is dropped from every paired comparison and counted
    total++; if (point.result.winner === 'near') pts++;
    ticks += point.tick;
    for (const e of point.events) {
      if (e.kind === 'stroke' && e.actor === 'alex' && e.reach > 0) { strokes++; sp += e.speed; st += e.stretch; rc += e.recoveryTicks ?? 0; }
      if (e.kind === 'whiff' && e.actor === 'alex') whiffs++;
    }
    observe?.(point);
    rec.complete(point);
  }
  const r = rec.build();
  const scoredNear = rec.set.history.filter(point => point.winner === 'near').length;
  const scoredTotal = rec.set.history.length;
  return { scoredPointMargin: 2 * scoredNear - scoredTotal, scoredPointShare: scoredNear / scoredTotal, win: +(r.outcome.winner === 'near'), gameMargin: r.outcome.finalScore.gamesPlayer - r.outcome.finalScore.gamesOpponent, pts, ptsTotal: total, strokes, whiffs, speed: strokes ? sp / strokes : 0, stretch: strokes ? st / strokes : 0, recovery: strokes ? rc / strokes : 0, rally: ticks / total };
}
export function withHero(base: SportingSetup, effective: Axes, seedTag: string): SportingSetup {
  const [h, ...rest] = base.athletes;
  return { ...base, seed: base.seed + seedTag, athletes: [{ ...h!, effective }, ...rest] } as SportingSetup;
}
export const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
export const sd = (a: number[]) => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, a.length - 1)); };
export const seOf = (a: number[]) => sd(a) / Math.sqrt(a.length);
export interface Paired { n: number; dMean: number; se: number; lo: number; hi: number }
export function paired(a: number[], b: number[]): Paired { const d = a.map((x, i) => x - b[i]!).filter(Number.isFinite); const m = mean(d), s = seOf(d); return { n: d.length, dMean: +m.toFixed(4), se: +s.toFixed(4), lo: +(m - 1.96 * s).toFixed(4), hi: +(m + 1.96 * s).toFixed(4) }; }
export const ptShare = (m: SetMetrics) => m.pts / m.ptsTotal;
export { PHYSICAL_COORDINATION_SCALE };
