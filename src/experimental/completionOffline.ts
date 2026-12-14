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
    await navigator.serviceWorker.register('/completion-local-cache.js?rev='+pin,{scope:'/'});
  } catch { /* Online remains available; a failed cache never owns career persistence. */ }
}
