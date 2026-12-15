import { isPinnedCompletionRoute } from './offlineRoute';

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
    if (!complete || activePin!==pin) await navigator.serviceWorker.register(scriptURL,{scope:'/'});
  } catch { /* Online remains available; a failed cache never owns career persistence. */ }
}
