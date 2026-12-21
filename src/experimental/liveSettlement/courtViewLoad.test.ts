import { expect, it, vi } from 'vitest';
import { loadCourtView } from './courtViewLoad';

it('turns an interruption during court download into a paused first frame even if focus returned', async () => {
  const win = new EventTarget();
  const doc = Object.assign(new EventTarget(),{hidden:false});
  let resolve!: (view: string) => void;
  const opening = loadCourtView(() => new Promise<string>(ready => { resolve = ready; }), win, doc);
  doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'));
  doc.hidden=false;doc.dispatchEvent(new Event('visibilitychange'));
  resolve('ready');
  expect(await opening).toEqual({view:'ready',interrupted:true});
});

it('allocates no court view after import failure and permits an explicit fresh attempt', async () => {
  const win = new EventTarget();
  const doc = Object.assign(new EventTarget(),{hidden:false});
  const load = vi.fn<() => Promise<string>>().mockRejectedValueOnce(Error('module unavailable')).mockResolvedValueOnce('ready');
  await expect(loadCourtView(load, win, doc)).rejects.toThrow('module unavailable');
  expect(load).toHaveBeenCalledTimes(1);
  await expect(loadCourtView(load, win, doc)).resolves.toEqual({view:'ready',interrupted:false});
  expect(load).toHaveBeenCalledTimes(2);
});

it('holds launch after a modern-only orientation change, without starting playback', async () => {
  const win = new EventTarget();
  const orientation = new EventTarget();
  const doc = Object.assign(new EventTarget(),{hidden:false});
  const loaded = loadCourtView(async () => {
    orientation.dispatchEvent(new Event('change'));
    return 'ready';
  }, win, doc, orientation);
  await expect(loaded).resolves.toEqual({view:'ready',interrupted:true});
});
