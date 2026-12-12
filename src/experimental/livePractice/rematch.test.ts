import { describe, expect, it } from 'vitest';
import { LiveMatchRecorder, verifyLiveRecord } from '../liveSettlement/record';
import { digestOf } from '../liveSettlement/digest';
import { playLiveSet } from '../liveSettlement/driver';
import { stageSetup } from './careerSetup';
import { pointSeed, rematchSetup } from './careerSetup';
import { LiveSet } from './liveSet';
import { BUILD_PRESETS, PracticePoint } from './simulation';

const styles = { near: 'balanced', far: 'balanced' } as const;

/** Mirrors LivePractice.begin() for an unsettled set under Auto (no input). */
function autoSet(rematch: number) {
  const set = new LiveSet('near');
  const trace: string[] = [];
  for (let i = 0; !set.winner && i < 400; i++) {
    const spec = set.next();
    const p = new PracticePoint('serve', pointSeed(i, rematch), styles, { alex: BUILD_PRESETS.balanced }, 'near', { server: spec.server, attempt: spec.attempt, deuce: spec.deuce });
    for (let n = 0; !p.result && n < 20000; n++) p.step(null, null);
    set.record(p.result!, p.hits);
    trace.push(`${p.seed}:${p.result!.winner}:${p.result!.reason}:${p.hits}`);
  }
  return trace;
}

describe('rematch versus replay', () => {
  it('first run keeps the historical seeds and a rematch does not replay the same Auto outcomes', () => {
    expect(pointSeed(0)).toBe(16);
    expect(pointSeed(3)).toBe(37);
    const first = autoSet(0);
    expect(autoSet(0)).toEqual(first); // replay of the same run is identical by design
    const again = autoSet(1);
    expect(again).not.toEqual(first);
    expect(new Set([...first, ...again].map(s => s.split(':')[0])).size).toBe(first.length + again.length);
  });

  it('a career rematch is a new, verifiable slot; replaying the same slot is identical', () => {
    const { setup } = stageSetup('intermediate');
    const a = playLiveSet(setup);
    expect(digestOf(playLiveSet(setup))).toBe(digestOf(a));
    const re = rematchSetup(setup, 1);
    expect(re.seed).not.toBe(setup.seed);
    expect(rematchSetup(setup, 0)).toBe(setup);
    const b = playLiveSet(re);
    expect(b.slot).toBe(re.seed);
    expect(digestOf(b.attempts)).not.toBe(digestOf(a.attempts));
    expect(verifyLiveRecord(b).ok).toBe(true);
    const r = new LiveMatchRecorder(re);
    expect(r.slot).toBe(re.seed);
  });
});
