const fullScope = ['finish', 'beta', 'living', 'integrity', 'legacies', 'convergence', 'closure', 'experience', 'quickwins', 'premium2', 'complete'];
export const localCompletionRevision = /^[a-f0-9]{16}$/;

export async function enableCompletionOffline(url: URL) {
  const pin = url.searchParams.get('localoffline') ?? '';
  if (!['127.0.0.1','localhost'].includes(url.hostname) || !localCompletionRevision.test(pin) ||
      !/^\/(playtest\/?|convergence\/cup)$/.test(url.pathname) ||
      !fullScope.every(name=>url.searchParams.get(name)==='1') || !navigator.onLine ||
      !('serviceWorker' in navigator)) return;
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
