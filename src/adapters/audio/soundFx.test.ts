import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); vi.resetModules(); });

it('backs off denied automatic tones, then recovers without requiring an explicit gesture', async () => {
  vi.useFakeTimers();
  const attempts = vi.fn();
  let allowed = false;
  class Context {
    state = 'running';
    constructor() {
      attempts();
      if (!allowed) throw new Error('denied');
    }
  }
  vi.stubGlobal('window', { AudioContext: Context });
  const { soundFx } = await import('./soundFx');
  expect(() => soundFx.playTone('racket')).not.toThrow();
  soundFx.playTone('glass');
  expect(attempts).toHaveBeenCalledTimes(1);
  allowed = true;
  vi.advanceTimersByTime(1200);
  expect(() => soundFx.playTone('glass')).not.toThrow();
  expect(attempts).toHaveBeenCalledTimes(2);
});

it('keeps synchronous and asynchronous resume denial out of gameplay, without blocking explicit retry', async () => {
  const resume = vi.fn()
    .mockImplementationOnce(() => { throw new Error('denied'); })
    .mockRejectedValueOnce(new Error('denied'));
  class Context { state = 'suspended'; resume = resume; }
  vi.stubGlobal('window', { AudioContext: Context });
  const { soundFx } = await import('./soundFx');
  expect(soundFx.activate()).toBeNull();
  expect(soundFx.activate()).toBeInstanceOf(Context);
  await Promise.resolve();
  expect(resume).toHaveBeenCalledTimes(2);
});
