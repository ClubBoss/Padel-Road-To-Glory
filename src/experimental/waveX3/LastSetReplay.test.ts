import { describe, expect, it } from 'vitest';
import { stageSetup } from '../livePractice/careerSetup';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { playLiveSet } from '../liveSettlement/driver';
import { verifyLiveRecord } from '../liveSettlement/record';
import { recordedPointFrames } from './LastSetReplay';

describe('completed ordinary Live point review', () => {
  const setup = {...stageSetup('early').setup, champion:false};
  const fixture = playLiveSet(setup, CONVERGENCE_SCALE, 'idle');
  const t = (en: string) => en;

  it('projects one labelled frame per real scored point, not every serve attempt', () => {
    const replay = verifyLiveRecord(fixture);
    if (!replay.ok) throw Error('Invalid test record');
    const frames = recordedPointFrames(fixture, undefined, t, true);
    expect(frames.map(frame=>frame.score)).toEqual(replay.points.map(point=>point.scoreAfter));
    expect(frames.some(frame=>frame.feedback?.detail)).toBe(true);
    expect(frames.filter(f=>f.feedback?.detail.includes('Double fault'))).toHaveLength(
      replay.points.filter(point=>point.result.reason === 'service_fault').length,
    );
  });

  it('does not label flag-off, title or nonverified results', () => {
    const title = playLiveSet({...setup, champion:true}, CONVERGENCE_SCALE, 'idle');
    expect(recordedPointFrames(fixture, undefined, t, false).every(f=>!f.feedback)).toBe(true);
    expect(recordedPointFrames(title, undefined, t, true).every(f=>!f.feedback)).toBe(true);
    expect(recordedPointFrames({...fixture, outcomeDigest:'corrupt'}, undefined, t, true)).toEqual([]);
  });
});
