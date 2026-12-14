// Keep dedicated-origin cache revision and candidate scope through full document navigation.
export function withPinnedRelease(destination: string, sourceSearch: string): string {
  if (!/^\/(playtest|convergence\/cup)(?:\?|$)/.test(destination)) return destination;
  const source = new URLSearchParams(sourceSearch);
  const pin = source.get('offline') ?? '';
  if (!/^[a-f0-9]{16}$/.test(pin)) return destination;
  const split = destination.indexOf('?');
  const path = split < 0 ? destination : destination.slice(0, split);
  const forwarded = new URLSearchParams(split < 0 ? '' : destination.slice(split + 1));
  forwarded.set('offline', pin);
  for (const scope of ['finish','beta','living','integrity','legacies','convergence','closure','experience']) {
    if (source.get(scope) === '1') forwarded.set(scope, '1');
  }
  return path + '?' + forwarded.toString();
}
