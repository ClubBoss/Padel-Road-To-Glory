import type { PracticePoint } from '../livePractice/simulation';
import type { CandidateCareer } from './candidateCareer';
import { LiveMatchRecorder, type LiveMatchRecord } from './record';
import type { SettleStatus } from './settle';

/**
 * P0.2 Finish Automatically: ONE sporting engine.
 *
 * The finisher plays the remaining points of a set through the same recorder and kernel Live uses (`LiveMatchRecorder.newPoint` +
 * `PracticePoint.step(null, null)`), i.e. exactly what ordinary Auto continuation does. It owns no sporting rule: seeds, builds,
 * serve order, styles, resource limits and scoring all come from the recorder, and the produced record is a normal live record
 * that `verifyLiveRecord` replays. It never picks a winner, never re-seeds and never edits a completed attempt.
 *
 * Active rally: if the caller still holds the in-flight kernel point handed out by this recorder, that very point is continued
 * from its exact current state under Auto (its manual input prefix stays in the record). If the point is not available (reload,
 * another tab) or not owned by this recorder, it is DISCARDED and the serve is replayed fresh from the same derived seed, the
 * same rule interrupted-match recovery already applies; the score only ever contains completed points.
 */
export type FinishStatus = 'running' | 'finished' | 'resource_limit';
export type ActiveRally = 'none' | 'continued' | 'discarded';

export class AutoFinisher {
  private point: PracticePoint | undefined;
  private chunked: Promise<FinishStatus> | undefined;
  status: FinishStatus = 'running';
  readonly activeRally: ActiveRally;
  /** Kernel ticks this finisher advanced (the in-flight point's ticks before adoption are not counted). */
  ticksRun = 0;
  pointsCompleted = 0;
  readonly startAttempts: number;

  constructor(readonly rec: LiveMatchRecorder, active?: PracticePoint) {
    this.startAttempts = rec.attempts.length;
    if (active && !rec.finished && !active.result && rec.owns(active)) { this.point = active; this.activeRally = 'continued'; }
    else { this.activeRally = active ? 'discarded' : 'none'; }
    if (rec.finished) this.status = 'finished';
  }

  /** Advance at most `tickBudget` kernel ticks (a bounded processing chunk). Safe to call again until it stops reporting 'running'. */
  run(tickBudget = Infinity, yieldAfterAttempt = false): FinishStatus {
    if (this.status !== 'running') return this.status;
    let budget = tickBudget;
    while (!this.rec.finished && budget > 0) {
      const point = this.point ??= this.rec.newPoint();
      while (!point.result && budget > 0) {
        // Same bounded contract as play: the guard is checked before the next tick mutates anything and never edits the point.
        if (!this.rec.withinBudget(point)) return this.status = 'resource_limit';
        point.step(null, null, undefined);
        this.ticksRun += 1; budget -= 1;
      }
      if (!point.result) break; // budget spent mid-rally: resume later from this same point
      if (!this.rec.withinBudget(point)) return this.status = 'resource_limit';
      this.rec.complete(point);
      this.pointsCompleted += 1;
      this.point = undefined;
      // A career must durably checkpoint this attempt before starting the next one.
      if (yieldAfterAttempt) break;
    }
    return this.status = this.rec.finished ? 'finished' : 'running';
  }

  /** True while a rally is partly played in memory (lost on reload: see class doc). */
  get midRally(): boolean { return this.point !== undefined && !this.point.result && this.point.tick > 0; }

  /**
   * Time-sliced finish for a browser main thread: runs `sliceTicks` at a time and yields between slices. Repeated calls (double click)
   * share one run, so the work and the resulting record can only exist once.
   */
  finish(sliceTicks = 3000, yieldFn: () => Promise<void> = () => new Promise(r => setTimeout(r, 0))): Promise<FinishStatus> {
    return this.chunked ??= (async () => {
      while (this.run(sliceTicks) === 'running') await yieldFn();
      return this.status;
    })();
  }

  record(): LiveMatchRecord {
    if (this.status !== 'finished') throw new Error('finish not complete: ' + this.status);
    return this.rec.build();
  }
}

export type FinishSettlement =
  | { finish: 'finished'; settle: SettleStatus; matchId: string; record: LiveMatchRecord }
  | { finish: 'resource_limit' | 'running'; settle?: undefined };

/**
 * Finish, then settle through the existing exactly-once authority (`CandidateCareer.settle` -> `settleLiveAtomic`). Nothing is
 * claimed or rewarded unless the set finished and its record verifies; a resource failure leaves the career untouched.
 */
export async function finishAndSettle(finisher: AutoFinisher, career: CandidateCareer, reservation: number, now?: number, sliceTicks?: number, yieldFn?: () => Promise<void>): Promise<FinishSettlement> {
  const status = await finisher.finish(sliceTicks, yieldFn);
  if (status !== 'finished') return { finish: status };
  const record = finisher.record();
  return { finish: 'finished', settle: await career.settle(record, reservation, now), matchId: record.matchId, record };
}
