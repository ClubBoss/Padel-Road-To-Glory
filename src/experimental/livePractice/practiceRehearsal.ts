import type { LoadedSetup } from './careerSetup';
import type { SportingSetup } from './sportingSetup';
import type { PracticeEvent, ScenarioId } from './simulation';

const PRACTICE_PATH = '/practice/live';
const FIXED_SETUP = { wave3: 'physical-v1', setup: 'intermediate', capability: '2', mode: 'scenario' };
export const PRACTICE_FEEDS = { volley: 'prep_volley', glass: 'glass', overhead: 'prep_attack' } as const satisfies Record<string, ScenarioId>;
export type Rehearsal = keyof typeof PRACTICE_FEEDS;
export const PRACTICE_BUDGET = 6;
export type PracticeBuildChoice = 'power' | 'agility';
type SetupSource = LoadedSetup['source'] | undefined;

export function canOfferPracticeRehearsal(path: string, query: URLSearchParams, careerEntry: boolean, source: SetupSource): boolean {
  return (path === PRACTICE_PATH || path === PRACTICE_PATH + '/') && !careerEntry && source !== 'career'
    && !query.has('entry') && !query.has('savekey') && !query.has('softAngleA1');
}

export function practiceRehearsalHref(rehearsal: Rehearsal, locale: 'en' | 'ru', choice?: PracticeBuildChoice): string {
  return PRACTICE_PATH + '?' + new URLSearchParams({ ...FIXED_SETUP, ...(choice ? { setup: 'early', specialize: choice } : {}), rehearsal, lang: locale }).toString();
}

/** Opt in only with a fixed, non-saving, same-physics fixture. No arbitrary mode, build or career overrides. */
export function practiceRehearsal(path: string, query: URLSearchParams, careerEntry: boolean, source: SetupSource): Rehearsal | undefined {
  const specialize = query.get('specialize');
  if (!canOfferPracticeRehearsal(path, query, careerEntry, source)
    || (specialize === null ? source !== 'intermediate'
      : (specialize !== 'power' && specialize !== 'agility') || source !== 'early')) return;
  const rehearsal = query.get('rehearsal');
  if (!rehearsal || !Object.hasOwn(PRACTICE_FEEDS, rehearsal) || query.getAll('rehearsal').length !== 1) return;
  if (Object.entries(FIXED_SETUP).some(([key, value]) => query.getAll(key).length !== 1 || query.get(key) !== (key === 'setup' && specialize ? 'early' : value))) return;
  for (const key of query.keys()) {
    if (Object.hasOwn(FIXED_SETUP, key) || key === 'rehearsal') continue;
    if (query.getAll(key).length !== 1) return;
    if (key === 'specialize') continue;
    if (key === 'lang' && ['en', 'ru'].includes(query.get(key)!)) continue;
    if (key === 'proof' && query.get(key) === '1') continue;
    return;
  }
  return rehearsal as Rehearsal;
}

export function practiceBuildChoice(path: string, query: URLSearchParams, careerEntry: boolean, source: SetupSource): PracticeBuildChoice | undefined {
  if (!practiceRehearsal(path, query, careerEntry, source)) return;
  const value = query.get('specialize');
  if (value === 'power' || value === 'agility') return value;
}

/** Same fixed early fixture, with six hypothetical practice points allocated to one axis only. */
export function buildRehearsalSetup(base: SportingSetup, choice: PracticeBuildChoice): SportingSetup {
  const [alex, partner, rivalA, rivalB] = base.athletes;
  return { ...base, athletes: [{ ...alex,
    permanent: { ...alex.permanent, [choice]: alex.permanent[choice] + PRACTICE_BUDGET },
    effective: { ...alex.effective, [choice]: alex.effective[choice] + PRACTICE_BUDGET },
  }, partner, rivalA, rivalB] };
}

export type RehearsalContact = 'contact' | 'aimed' | 'missed' | 'no-contact';

export function rehearsalContact(rehearsal: Rehearsal, events: readonly PracticeEvent[]): RehearsalContact {
  // Judge only Alex's first return attempt that made real contact; later rally strokes
  // must not silently turn a missed drill objective into a success.
  const stroke = events.find(event => event.kind === 'stroke' && event.actor === 'alex');
  if (!stroke || stroke.kind !== 'stroke') return 'no-contact';
  const matched = rehearsal === 'volley' ? stroke.action === 'volley_fh' || stroke.action === 'volley_bh'
    : rehearsal === 'glass' ? stroke.offGlass : stroke.action === 'smash' || stroke.action === 'bandeja';
  return !matched ? 'missed' : stroke.requested && stroke.requested === stroke.resolved ? 'aimed' : 'contact';
}
