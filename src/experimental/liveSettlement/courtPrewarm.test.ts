import { describe, expect, it, vi } from 'vitest';
import { scheduleCourtPrewarm, canPrewarmCourt, type CourtPrewarmHost } from './courtPrewarm';

describe('planning-screen court prewarm', () => {
  function host(withIdle=true) {
    let task: (()=>void) | undefined;
    const value: CourtPrewarmHost = {
      document:{hidden:false},
      navigator:{},
      setTimeout:vi.fn(cb=>{task=cb;return 1;}),
      clearTimeout:vi.fn(()=>{task=undefined;}),
      ...(withIdle ? {requestIdleCallback:vi.fn(cb=>{task=cb;return 2;}),cancelIdleCallback:vi.fn(()=>{task=undefined;})} : {}),
    };
    return {value, fire:()=>task?.()};
  }

  it('does not start synchronously; idle-only work can be cancelled', () => {
    const {value,fire}=host();
    const load=vi.fn(async()=>{});
    const stop=scheduleCourtPrewarm(value,load);
    expect(load).not.toHaveBeenCalled();
    stop(); fire();
    expect(load).not.toHaveBeenCalled();
  });

  it('runs once when visible and idle; a failed warmup stays non-blocking', async () => {
    const {value,fire}=host();
    const load=vi.fn(async()=>{throw new Error('offline');});
    scheduleCourtPrewarm(value,load);
    fire(); fire(); await Promise.resolve();
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('skips hidden, data-saver and slow network; rechecks after scheduling', () => {
    expect(canPrewarmCourt(false,{saveData:true})).toBe(false);
    expect(canPrewarmCourt(false,{effectiveType:'2g'})).toBe(false);
    expect(canPrewarmCourt(false,{effectiveType:'slow-2g'})).toBe(false);
    expect(canPrewarmCourt(true)).toBe(false);
    const {value,fire}=host();
    const load=vi.fn(async()=>{});
    scheduleCourtPrewarm(value,load);
    value.document.hidden=true;
    fire();
    expect(load).not.toHaveBeenCalled();
  });

  it('uses a deferred and cancellable fallback without idle callbacks', () => {
    const {value,fire}=host(false);
    const load=vi.fn(async()=>{});
    const stop=scheduleCourtPrewarm(value,load);
    expect(value.setTimeout).toHaveBeenCalledWith(expect.any(Function),350);
    stop(); fire();
    expect(load).not.toHaveBeenCalled();
  });
});
