// Keep dedicated-origin cache revision and candidate scope through full document navigation.
export function withPinnedRelease(destination: string, sourceSearch: string): string {
  if (!/^\/(playtest|convergence\/cup)(?:\?|$)/.test(destination)) return destination;
  const source = new URLSearchParams(sourceSearch);
  const pin = source.get('offline') ?? '';
  if (!/^[a-f0-9]{16}$/.test(pin)) return destination;
  const url = new URL(destination, 'https://padel.invalid');
  url.searchParams.set('offline', pin);
  for (const scope of ['finish','beta','living','integrity','legacies','convergence','closure']) {
    if (source.get(scope) === '1') url.searchParams.set(scope, '1');
  }
  return url.pathname + url.search;
}
