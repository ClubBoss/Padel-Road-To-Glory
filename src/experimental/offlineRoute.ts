const fullScope = ['finish', 'beta', 'living', 'integrity', 'legacies', 'convergence', 'closure', 'experience', 'quickwins', 'premium2', 'complete'];
// Keep dedicated-origin cache revision and candidate scope through full document navigation.
export function withPinnedRelease(destination: string, sourceSearch: string, scope: 'source' | 'destination' = 'source'): string {
  if (!/^\/(playtest|convergence\/cup)(?:\?|$)/.test(destination)) return destination;
  const source = new URLSearchParams(sourceSearch);
  const pin = source.get('offline') ?? '';
  const localPin = source.get('localoffline') ?? '';
  const sourceLocal = /^[a-f0-9]{16}$/.test(localPin) && source.get('complete') === '1';
  if (!/^[a-f0-9]{16}$/.test(pin) && !sourceLocal) return destination;
  const split = destination.indexOf('?');
  const path = split < 0 ? destination : destination.slice(0, split);
  const forwarded = new URLSearchParams(split < 0 ? '' : destination.slice(split + 1));
  const local = sourceLocal && (scope === 'source' || fullScope.every(name => forwarded.get(name) === '1'));
  if (!/^[a-f0-9]{16}$/.test(pin) && !local) return destination;
  if (/^[a-f0-9]{16}$/.test(pin)) forwarded.set('offline', pin);
  if (local) forwarded.set('localoffline', localPin);
  if (scope === 'source') for (const flag of fullScope) {
    if (source.get(flag) === '1') forwarded.set(flag, '1');
  }
  return path + '?' + forwarded.toString();
}

export const localCompletionRevision = /^[a-f0-9]{16}$/;

export function isPinnedCompletionRoute(url: URL): boolean {
  const pin = url.searchParams.get('localoffline') ?? '';
  return ['127.0.0.1','localhost'].includes(url.hostname) && localCompletionRevision.test(pin) &&
    /^\/(playtest\/?|convergence\/cup)$/.test(url.pathname) &&
    fullScope.every(name=>url.searchParams.get(name)==='1');
}
