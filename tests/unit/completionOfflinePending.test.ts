import { describe, expect, it, vi } from 'vitest';
import { observeCompletionPending } from '../../src/experimental/completionOffline';

const pin = 'a0123456789abcde';
const url = new URL('http://127.0.0.1:5051/playtest');
const drain = async () => { await Promise.resolve(); await Promise.resolve(); };
class WorkerFixture extends EventTarget {
  constructor(public scriptURL = url.origin + '/completion-local-cache.js?rev=' + pin, public state = 'installing') { super(); }
  move(state: string) { this.state = state; this.dispatchEvent(new Event('statechange')); }
}
class RegistrationFixture extends EventTarget {
  installing: WorkerFixture | null = new WorkerFixture();
  waiting: WorkerFixture | null = null;
  replace(worker: WorkerFixture | null) {
    this.installing = worker;
    this.dispatchEvent(new Event('updatefound'));
  }
  asRegistration() { return this as unknown as ServiceWorkerRegistration; }
}
describe('dedicated offline pending presentation', () => {
  it('reports only exact worker installation while marker is absent; clears on activation', async () => {
    const reg = new RegistrationFixture();
    const show = vi.fn();
    const stop = observeCompletionPending(url, pin, reg.asRegistration(), async () => false, show);
    await drain();
    expect(show).toHaveBeenLastCalledWith(true);
    reg.installing?.move('activated');
    expect(show).toHaveBeenLastCalledWith(false);
    stop();
  });
  it('does not report ready, foreign, different-pin, no-worker, or inaccessible state as pending', async () => {
    const reg = new RegistrationFixture();
    const show = vi.fn();
    const isComplete = vi.fn(async () => true);
    const stop = observeCompletionPending(url, pin, reg.asRegistration(), isComplete, show);
    await drain();
    reg.replace(new WorkerFixture(url.origin + '/other.js?rev=' + pin));
    reg.replace(new WorkerFixture(url.origin + '/completion-local-cache.js?rev=0123456789abcdef'));
    reg.replace(new WorkerFixture('http://localhost:5051/completion-local-cache.js?rev=' + pin));
    reg.replace(null);
    expect(show.mock.calls.some(([v]) => v)).toBe(false);
    expect(isComplete).toHaveBeenCalledTimes(1);
    reg.replace(new WorkerFixture());
    isComplete.mockRejectedValueOnce(new Error('Storage unavailable'));
    reg.installing?.move('installing');
    await drain();
    expect(show).toHaveBeenLastCalledWith(false);
    stop();
  });
  it('cannot resurrect a stale or ended install after the async marker read', async () => {
    const reg = new RegistrationFixture();
    const show = vi.fn();
    let release!: (ready: boolean) => void;
    const stop = observeCompletionPending(url, pin, reg.asRegistration(), () => new Promise(resolve => { release=resolve; }), show);
    reg.installing?.move('redundant');
    release(false);
    await drain();
    expect(show.mock.calls.some(([v]) => v)).toBe(false);
    stop();
  });
  it('observes an installed waiting worker and drops events after disposal', async () => {
    const reg = new RegistrationFixture();
    reg.installing = null;
    reg.waiting = new WorkerFixture(undefined, 'installed');
    const show = vi.fn();
    const stop = observeCompletionPending(url, pin, reg.asRegistration(), async () => false, show);
    await drain();
    expect(show).toHaveBeenLastCalledWith(true);
    stop();
    expect(show).toHaveBeenLastCalledWith(false);
    show.mockClear();
    reg.replace(new WorkerFixture());
    reg.waiting.move('redundant');
    await drain();
    expect(show).not.toHaveBeenCalled();
  });
});
