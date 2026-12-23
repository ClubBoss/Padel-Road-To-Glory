export function livingUniverseEnabled(path: string, query: URLSearchParams, available: boolean) {
  return available && path === '/playtest' && query.getAll('universe4').length === 1 && query.get('universe4') === '1';
}
