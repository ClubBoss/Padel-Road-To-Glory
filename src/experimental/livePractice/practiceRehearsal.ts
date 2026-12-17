import type { LoadedSetup } from './careerSetup';
import type { ScenarioId } from './simulation';

const PRACTICE_PATH = '/practice/live';
const VOLLEY_SETUP = { wave3: 'physical-v1', setup: 'intermediate', capability: '2', mode: 'scenario', rehearsal: 'volley' };
export const VOLLEY_REHEARSAL_FEED = 'prep_volley' satisfies ScenarioId;
type SetupSource = LoadedSetup['source'] | undefined;

export function canOfferVolleyRehearsal(path: string, query: URLSearchParams, careerEntry: boolean, source: SetupSource): boolean {
  return (path === PRACTICE_PATH || path === PRACTICE_PATH + '/') && !careerEntry && source !== 'career'
    && !query.has('entry') && !query.has('savekey') && !query.has('softAngleA1');
}

export function volleyRehearsalHref(locale: 'en' | 'ru'): string {
  return PRACTICE_PATH + '?' + new URLSearchParams({ ...VOLLEY_SETUP, lang: locale }).toString();
}

/** Opt in only with a fixed, non-saving, same-physics fixture. No mode, build or career overrides. */
export function practiceVolleyRehearsal(path: string, query: URLSearchParams, careerEntry: boolean, source: SetupSource): boolean {
  if (!canOfferVolleyRehearsal(path, query, careerEntry, source) || source !== 'intermediate') return false;
  if (Object.entries(VOLLEY_SETUP).some(([key, value]) => query.getAll(key).length !== 1 || query.get(key) !== value)) return false;
  for (const key of query.keys()) {
    if (Object.hasOwn(VOLLEY_SETUP, key)) continue;
    if (query.getAll(key).length !== 1) return false;
    if (key === 'lang' && ['en', 'ru'].includes(query.get(key)!)) continue;
    if (key === 'proof' && query.get(key) === '1') continue;
    return false;
  }
  return true;
}
