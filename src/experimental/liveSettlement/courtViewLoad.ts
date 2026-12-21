/** Carry an interruption across the wait before the ordinary court can mount.
 * This is presentation only: no timer, setup, reservation or recorder is started here. */
export async function loadCourtView<T>(load: () => Promise<T>, win: EventTarget, doc: EventTarget & {readonly hidden: boolean}, orientation?: EventTarget, signal?: AbortSignal) {
  if (signal?.aborted) return;
  const listeners = new AbortController();
  let interrupted = doc.hidden;
  const mark = () => { interrupted = true; };
  const options = { signal: listeners.signal };
  signal?.addEventListener('abort', () => listeners.abort(), { ...options, once:true });
  win.addEventListener('blur', mark, options);
  win.addEventListener('pagehide', mark, options);
  win.addEventListener('orientationchange', mark, options);
  orientation?.addEventListener('change', mark, options);
  doc.addEventListener('visibilitychange', () => { if (doc.hidden) mark(); }, options);
  try {
    const view = await load();
    return signal?.aborted ? undefined : { view, interrupted };
  } catch (error) {
    if (!signal?.aborted) throw error;
  } finally {
    listeners.abort();
  }
}
