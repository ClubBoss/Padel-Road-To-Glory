import { hasLiveRacketVariantV1 } from '../bplus/racketChoiceV1';
import { isCombinedRpgMark, matchesHeroMasteryMark, hasHeroMasteryMark } from '../livePractice/heroMasteryV1';
import { hasOpponentPolicyMark, matchesOpponentPolicyMark } from '../livePractice/opponentPolicyV1';
import type { PracticePoint } from '../livePractice/simulation';
import { CONVERGENCE_SCALE, PHYSICAL_SCALES, validLiveRacketVariantSetup, validOpponentPolicySetup, type SportingSetup } from '../livePractice/sportingSetup';
import { canonicalJson } from './digest';
import { AutoFinisher } from './finishAuto';
import { setupForHistoricalDigest } from './setupCompatibility';
import { type LiveMatchRecorder, type LiveMatchRecord, type RecorderCheckpoint } from './record';

export type FinishResult = 'finished' | 'resource_limit' | 'failed';
type SaveAttempt = (checkpoint: RecorderCheckpoint, finished?: LiveMatchRecord) => Promise<boolean>;

// Finish's caller has already accepted exclusive ownership. Give its running
// status one render opportunity before starting the CPU-heavy first rally.
// Hidden tabs may never receive animation frames, so the bounded fallback
// still completes the accepted request rather than waiting indefinitely.
function allowFinishPaint(): Promise<void> {
  if (typeof document === 'undefined' || document.visibilityState !== 'visible' ||
      typeof requestAnimationFrame !== 'function') return Promise.resolve();
  return new Promise(resolve => {
    let task: ReturnType<typeof setTimeout> | undefined;
    let frame: number | undefined;
    const complete = () => {
      clearTimeout(fallback);
      if (task !== undefined) clearTimeout(task);
      if (frame !== undefined) cancelAnimationFrame(frame);
      resolve();
    };
    const fallback = setTimeout(complete, 100);
    frame = requestAnimationFrame(() => {
      frame = undefined;
      task = setTimeout(complete, 0);
    });
  });
}

/** A saved serve list carries its original scale in its setup digest, not an explicit field.
 * Keep that scale on resume. The checkpoint resource policy, unlike the kernel, upgrades to v3. */
export function checkpointScale(setup: SportingSetup, checkpoint: RecorderCheckpoint) {
  if (!checkpoint || !matchesOpponentPolicyMark(setup,checkpoint) || !matchesHeroMasteryMark(setup,checkpoint) ||
      (hasOpponentPolicyMark(setup) && (!validOpponentPolicySetup(setup,CONVERGENCE_SCALE) || (!isCombinedRpgMark(setup.heroMasteryV1) && Object.hasOwn(checkpoint,'changeover')))) ||
      (hasLiveRacketVariantV1(setup) && (!validLiveRacketVariantSetup(setup,CONVERGENCE_SCALE) || (!isCombinedRpgMark(setup.heroMasteryV1) && Object.hasOwn(checkpoint,'changeover'))))) return;
  return [...PHYSICAL_SCALES, CONVERGENCE_SCALE, 'pair-relative' as const].find(scale =>
    ((!setup.courtSideV1 && !hasHeroMasteryMark(setup) && !hasOpponentPolicyMark(setup) && !hasLiveRacketVariantV1(setup)) || scale === CONVERGENCE_SCALE) && Boolean(setupForHistoricalDigest(setup,scale,checkpoint.setupDigest)));
}

/** The caller must first stop playback and drain every queued write. This checks the
 * entire prefix, not just its length. Subsequent writes still require the original CAS. */
export async function finishCareer(
  recorder: LiveMatchRecorder, active: PracticePoint | undefined, committed: RecorderCheckpoint | undefined,
  saveAttempt: SaveAttempt,
): Promise<FinishResult> {
  if (recorder.finished || (committed
    ? canonicalJson(recorder.checkpoint()) !== canonicalJson(committed)
    : recorder.attempts.length !== 0)) return 'failed';
  const finisher = new AutoFinisher(recorder, active);
  if (finisher.activeRally === 'discarded') return 'failed';

  await allowFinishPaint();
  performance.mark('finish-sim-start');
  while (true) {
    const count = recorder.attempts.length;
    const start = performance.now();
    const status = finisher.run(2000, true);
    performance.measure('finish-kernel', { start, end: performance.now() });
    if (status !== 'running') performance.mark('finish-sim-end');
    if (status === 'resource_limit') return status;
    if (recorder.attempts.length !== count) {
      // Includes the final record in the last checkpoint. No direct settle path:
      // saveAttempt is the same fenced queue as normal play, including verification.
      if (!await saveAttempt(recorder.checkpoint(), status === 'finished' ? finisher.record() : undefined)) return 'failed';
    } else {
      // A long rally has no transaction to yield to yet.
      await new Promise(resolve => setTimeout(resolve, 0));
    }
    if (status === 'finished') return status;
  }
}
