// Keep dedicated-origin cache revision and candidate scope through full document navigation.
export function withPinnedRelease(destination: string, sourceSearch: string): string {
  if (!/^\/(playtest|convergence\/cup)(?:\?|$)/.test(destination)) return destination;
  const source = new URLSearchParams(sourceSearch);
  const pin = source.get('offline') ?? '';
  const localPin = source.get('localoffline') ?? '';
  const local = /^[a-f0-9]{16}$/.test(localPin) && source.get('complete') === '1';
  if (!/^[a-f0-9]{16}$/.test(pin) && !local) return destination;
  const split = destination.indexOf('?');
  const path = split < 0 ? destination : destination.slice(0, split);
  const forwarded = new URLSearchParams(split < 0 ? '' : destination.slice(split + 1));
  if (/^[a-f0-9]{16}$/.test(pin)) forwarded.set('offline', pin);
  if (local) forwarded.set('localoffline', localPin);
  for (const scope of ['finish','beta','living','integrity','legacies','convergence','closure','experience','quickwins','premium2','complete']) {
    if (source.get(scope) === '1') forwarded.set(scope, '1');
  }
  return path + '?' + forwarded.toString();
}

const fullScope = ['finish', 'beta', 'living', 'integrity', 'legacies', 'convergence', 'closure', 'experience', 'quickwins', 'premium2', 'complete'];
export const localCompletionRevision = /^[a-f0-9]{16}$/;

export function isPinnedCompletionRoute(url: URL): boolean {
  const pin = url.searchParams.get('localoffline') ?? '';
  return ['127.0.0.1','localhost'].includes(url.hostname) && localCompletionRevision.test(pin) &&
    /^\/(playtest\/?|convergence\/cup)$/.test(url.pathname) &&
    fullScope.every(name=>url.searchParams.get(name)==='1');
}
