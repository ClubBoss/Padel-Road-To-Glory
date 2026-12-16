import { isPinnedCompletionRoute } from './offlineRoute';
import './completionOfflinePending.css';

function pendingWorker(url: URL, pin: string, registration: ServiceWorkerRegistration) {
  return [registration.installing, registration.waiting].find(worker => {
    if (!worker || (worker.state !== 'installing' && worker.state !== 'installed')) return false;
    const script = new URL(worker.scriptURL);
    return script.origin === url.origin && script.pathname === '/completion-local-cache.js' &&
      script.searchParams.get('rev') === pin;
  }) ?? null;
}

export function observeCompletionPending(
  url: URL, pin: string, registration: ServiceWorkerRegistration,
  hasReadyMarker: () => Promise<boolean>, show: (pending: boolean) => void,
) {
  let current: ServiceWorker | null = null;
  let sequence = 0;
  let stopped = false;
  function update() {
    if (stopped) return;
    const check = ++sequence;
    const next = pendingWorker(url, pin, registration);
    if (current !== next) {
      current?.removeEventListener('statechange', update);
      current = next;
      current?.addEventListener('statechange', update);
      show(false);
    }
    if (!next) return;
    void hasReadyMarker().then(ready => {
      if (!stopped && check === sequence) show(!ready && pendingWorker(url, pin, registration) === next);
    }, () => { if (!stopped && check === sequence) show(false); });
  }
  registration.addEventListener('updatefound', update);
  update();
  return () => {
    stopped = true;
    registration.removeEventListener('updatefound', update);
    current?.removeEventListener('statechange', update);
    show(false);
  };
}

function presentCompletionPending(url: URL, pin: string, registration: ServiceWorkerRegistration) {
  let panel: HTMLElement | undefined;
  function show(pending: boolean) {
    if (!pending || !navigator.onLine) {
      panel?.remove();
      panel = undefined;
    } else if (!panel) {
      const ru = url.searchParams.get('lang') === 'ru';
      panel = document.createElement('aside');
      panel.className = 'completion-cache-pending';
      panel.setAttribute('aria-label', ru ? 'Офлайн-копия' : 'Offline copy');
      const message = document.createElement('p');
      message.setAttribute('role', 'status');
      message.textContent = ru ? 'Офлайн-копия ещё готовится.' : 'Preparing the offline copy.';
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = ru ? 'Продолжить онлайн' : 'Continue online';
      button.addEventListener('click', stop, {once: true});
      panel.append(message, button);
      document.body.append(panel);
    }
  }
  const stopObserving = observeCompletionPending(url, pin, registration, async () =>
    Boolean(await caches.match('/__padel_completion_ready__', {cacheName: 'padel-completion-local:'+pin})), show);
  function stop() {
    stopObserving();
    window.removeEventListener('pagehide', stop);
    window.removeEventListener('offline', stop);
  }
  window.addEventListener('pagehide', stop, {once: true});
  window.addEventListener('offline', stop, {once: true});
}


export async function enableCompletionOffline(url: URL) {
  if (!isPinnedCompletionRoute(url) || !navigator.onLine || !('serviceWorker' in navigator)) return;
  const pin = url.searchParams.get('localoffline')!;
  try {
    const response=await fetch('/completion-offline-manifest.json',{cache:'no-store'});
    if (!response.ok || (await response.json()).revision!==pin) return;
    const registration=await navigator.serviceWorker.getRegistration('/');
    const script=registration?.installing ?? registration?.waiting ?? registration?.active;
    if (script && new URL(script.scriptURL).pathname !== '/completion-local-cache.js') return;
    const cacheName='padel-completion-local:'+pin;
    const complete=await caches.has(cacheName) && await (await caches.open(cacheName)).match('/__padel_completion_ready__');
    const repair = registration?.active && !registration.installing && !registration.waiting && !complete;
    // An active worker can retain its registration even after its CacheStorage was
    // evicted. A distinct script URL triggers install without unregistering it.
    const scriptURL = '/completion-local-cache.js?rev='+pin+
      (repair ? '&repair='+Date.now() : '');
    const activePin = registration?.active && new URL(registration.active.scriptURL).searchParams.get('rev');
    const observed = !complete || activePin!==pin
      ? await navigator.serviceWorker.register(scriptURL,{scope:'/'})
      : registration;
    if (observed) presentCompletionPending(url, pin, observed);
  } catch { /* Online remains available; a failed cache never owns career persistence. */ }
}
