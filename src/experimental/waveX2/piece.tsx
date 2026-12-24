import { lazy, useEffect, useState, type ComponentProps, type ComponentType, type LazyExoticComponent } from 'react';

type Loaded<P> = { default: ComponentType<P> };
/** Ask the page's own server before reloading: a reload without a connection would lose the working page. */
export async function reachable(url: string, get: typeof fetch = fetch): Promise<boolean> {
  try { return (await get(url, { method: 'HEAD', cache: 'no-store' })).ok; } catch { return false; }
}
/**
 * A part of the page that is downloaded when it is first opened. When the download fails, the rest of the page keeps
 * working and this place says so; the part comes back by itself with the connection.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function piece<C extends ComponentType<any>>(load: () => Promise<{ default: C }>): LazyExoticComponent<C> {
  return lazy(() => load().catch(() => ({ default: missing<ComponentProps<C>>(load as () => Promise<Loaded<ComponentProps<C>>>) as unknown as C })));
}
function missing<P extends object>(load: () => Promise<Loaded<P>>): ComponentType<P> {
  return function MissingPiece(props: P) {
    const [Found, setFound] = useState<ComponentType<P>>(), [busy, setBusy] = useState(false);
    const ru = typeof document !== 'undefined' && document.documentElement.lang === 'ru';
    const again = async (asked: boolean) => {
      setBusy(true);
      const found = await load().catch(() => undefined);
      // Some browsers remember a failed download for the life of the page; everything is saved, so a reload is safe.
      if (!found && asked && await reachable(window.location.href)) { window.location.reload(); return; }
      if (found) setFound(() => found.default);
      setBusy(false);
    };
    useEffect(() => { const back = () => void again(false); window.addEventListener('online', back); return () => window.removeEventListener('online', back); }, []);
    if (Found) return <Found {...props} />;
    return <section className="x2-card" role="alert" data-testid="piece-missing">
      <strong>{ru ? 'Нет связи' : 'No connection'}</strong>
      <p>{ru ? 'Эта часть ещё не загружена. Карьера сохранена.' : 'This part has not been downloaded yet. Your career is saved.'}</p>
      <button type="button" className="x2-btn" style={{ minHeight: 44 }} disabled={busy} onClick={() => void again(true)}>{ru ? 'Попробовать снова' : 'Try again'}</button>
    </section>;
  };
}
/** Fetches small parts while the page is idle, so that they open at once and without a connection later. */
export function fetchPieces(loads: readonly (() => Promise<unknown>)[], delay = 1500): () => void {
  let stopped = false;
  const timer = setTimeout(async () => { for (const load of loads) { if (stopped) return; await load().catch(() => undefined); } }, delay);
  return () => { stopped = true; clearTimeout(timer); };
}
