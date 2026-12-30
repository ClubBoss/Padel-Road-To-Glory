import { describe, expect, it, vi } from 'vitest';
import { stageSetup } from '../livePractice/careerSetup';
import { PHYSICAL_POWER_V1_SCALE, PHYSICAL_SCALES } from '../livePractice/sportingSetup';
import { checkpointScale, finishCareer } from './finishCareer';
import { restoreCheckpoint } from './isolation';
import { LiveMatchRecorder, verifyLiveRecord, type LiveMatchRecord, type RecorderCheckpoint } from './record';

const setup = stageSetup('early').setup;
const prepare = () => {
  const recorder = new LiveMatchRecorder(setup, PHYSICAL_POWER_V1_SCALE);
  const point = recorder.newPoint();
  while (!point.result) point.step(point.tick < 90 ? { x: 0.6, z: 0.2 } : null);
  recorder.complete(point);
  const active = recorder.newPoint();
  for (let i = 0; i < 65 && !active.result; i++) active.step(null, { x: 0.2, y: -0.6 }, { held: true });
  return { recorder, active };
};

describe('opt-in career Finish transfer', () => {
  it('offers a visible frame before advancing the accepted finisher and writing an attempt', async () => {
    const { recorder, active } = prepare();
    const saved = recorder.checkpoint();
    const tick = active.tick;
    let frame: FrameRequestCallback | undefined;
    const requestFrame = vi.fn((callback: FrameRequestCallback) => { frame = callback; return 1; });
    const write = vi.fn(async () => false);
    vi.stubGlobal('document', { visibilityState: 'visible' });
    vi.stubGlobal('requestAnimationFrame', requestFrame);
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    try {
      const finish = finishCareer(recorder, active, saved, write);
      expect(requestFrame).toHaveBeenCalledTimes(1);
      expect(active.tick).toBe(tick);
      expect(recorder.checkpoint()).toEqual(saved);
      expect(write).not.toHaveBeenCalled();
      frame!(0);
      expect(active.tick).toBe(tick);
      expect(write).not.toHaveBeenCalled();
      expect(await finish).toBe('failed');
      expect(write).toHaveBeenCalledTimes(1);
    } finally { vi.unstubAllGlobals(); }
  });

  it('finishes the accepted request even if the browser stops issuing animation frames', async () => {
    const { recorder, active } = prepare();
    const saved = recorder.checkpoint();
    const tick = active.tick;
    const cancel = vi.fn();
    const write = vi.fn(async () => false);
    vi.useFakeTimers();
    vi.stubGlobal('document', { visibilityState: 'visible' });
    vi.stubGlobal('requestAnimationFrame', vi.fn(() => 9));
    vi.stubGlobal('cancelAnimationFrame', cancel);
    try {
      const finish = finishCareer(recorder, active, saved, write);
      await vi.advanceTimersByTimeAsync(99);
      expect(active.tick).toBe(tick);
      expect(write).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(1);
      expect(await finish).toBe('failed');
      expect(cancel).toHaveBeenCalledWith(9);
      expect(write).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
      vi.unstubAllGlobals();
    }
  });

  it('does not require a frame in an already hidden tab', async () => {
    const { recorder, active } = prepare();
    const saved = recorder.checkpoint();
    const request = vi.fn();
    const write = vi.fn(async () => false);
    vi.stubGlobal('document', { visibilityState: 'hidden' });
    vi.stubGlobal('requestAnimationFrame', request);
    try {
      expect(await finishCareer(recorder, active, saved, write)).toBe('failed');
      expect(request).not.toHaveBeenCalled();
      expect(write).toHaveBeenCalledTimes(1);
    } finally { vi.unstubAllGlobals(); }
  });

  it('preserves a manual prefix and yields each completed attempt to the queue before progressing', async () => {
    const { recorder, active } = prepare();
    expect(active.result).toBeFalsy();
    expect(active.inputs.length).toBeGreaterThan(0);
    const prefix = recorder.checkpoint();
    let saved = prefix;
    let terminal: LiveMatchRecord | undefined;
    const status = await finishCareer(recorder, active, prefix, async (cp, record) => {
      expect(cp.attempts.length).toBe(saved.attempts.length + 1);
      expect(cp.attempts.slice(0, -1)).toEqual(saved.attempts);
      expect(Boolean(record)).toBe(recorder.finished);
      await Promise.resolve();
      expect(recorder.attempts.length).toBe(cp.attempts.length);
      saved = cp;
      terminal = record;
      return true;
    });
    expect(status).toBe('finished');
    const ordinary = prepare();
    let p = ordinary.active;
    while (!ordinary.recorder.finished) {
      while (!p.result) p.step(null, null, { held: false });
      ordinary.recorder.complete(p);
      if (!ordinary.recorder.finished) p = ordinary.recorder.newPoint();
    }
    expect(JSON.stringify(terminal)).toBe(JSON.stringify(ordinary.recorder.build()));
    expect(verifyLiveRecord(terminal).ok).toBe(true);
  });

  it('rejects divergent prefixes or an unrelated point before touching the recorder', async () => {
    const { recorder, active } = prepare();
    const cp = recorder.checkpoint();
    const divergent = { ...cp, attempts: cp.attempts.map(a => ({ ...a, inputs: [] })) };
    const noWrite = async () => { throw new Error('unexpected write'); };
    expect(await finishCareer(recorder, active, divergent, noWrite)).toBe('failed');
    expect(await finishCareer(recorder, active, undefined, noWrite)).toBe('failed');
    expect(await finishCareer(recorder, new LiveMatchRecorder(setup).newPoint(), cp, noWrite)).toBe('failed');
    expect(recorder.checkpoint()).toEqual(cp);
  });

  it('stops immediately on a rejected write; an interrupted set can resume from the prior commit', async () => {
    const { recorder, active } = prepare();
    let saved: RecorderCheckpoint = recorder.checkpoint();
    let writes = 0;
    const status = await finishCareer(recorder, active, saved, async checkpoint => {
      writes++;
      if (writes > 1) return false;
      saved = checkpoint;
      return true;
    });
    expect(status).toBe('failed');
    expect(writes).toBe(2);
    expect(recorder.finished).toBe(false);
    const resume = restoreCheckpoint(saved, setup, checkpointScale(setup, saved))!;
    expect(resume.checkpoint()).toEqual(saved);
    expect(await finishCareer(resume, undefined, saved, async () => true)).toBe('finished');
    expect(verifyLiveRecord(resume.build()).ok).toBe(true);
  });

  it('preserves legacy scale across checkpoint restore, with the explicit current resource policy', () => {
    for (const scale of [...PHYSICAL_SCALES, 'pair-relative' as const]) {
      const prefix = new LiveMatchRecorder(setup, scale, 'live-limits-2').checkpoint();
      expect(checkpointScale(setup, prefix)).toBe(scale);
      expect(restoreCheckpoint(prefix, setup, scale)?.limitsVersion).toBe('live-limits-4');
      expect(checkpointScale(setup, { ...prefix, setupDigest: 'unknown' })).toBeUndefined();
    }
  });

  it('real long rally guard does not publish a terminal record or an unfinished attempt', async () => {
    const base = stageSetup('advanced').setup;
    const rec = new LiveMatchRecorder({
      ...base, seed: base.seed + '#r373', styles: { near: 'attacking', far: 'attacking' },
    }, PHYSICAL_POWER_V1_SCALE, 'live-limits-2');
    let durable = 0;
    const status = await finishCareer(rec, undefined, undefined, async (cp, record) => {
      expect(record).toBeUndefined();
      durable = cp.attempts.length;
      return true;
    });
    expect(status).toBe('resource_limit');
    expect(rec.attempts.length).toBe(durable);
    expect(rec.finished).toBe(false);
  });
});
