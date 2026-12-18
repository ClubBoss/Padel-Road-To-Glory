import type { LoadedSetup } from './careerSetup';
import { styleForPlan, type SportingSetup } from './sportingSetup';
import type { PracticeEvent, ScenarioId } from './simulation';

const PRACTICE_PATH = '/practice/live';
const FIXED_SETUP = { wave3: 'physical-v1', setup: 'intermediate', capability: '2', mode: 'scenario' };
export const PRACTICE_FEEDS = { volley: 'prep_volley', glass: 'glass', overhead: 'prep_attack', pair: 'coverage' } as const satisfies Record<string, ScenarioId>;
export type Rehearsal = keyof typeof PRACTICE_FEEDS;
export const PRACTICE_BUDGET = 6;
export type PairRehearsalPlan = 'net_pressure' | 'patient_defense';
export type ShotRehearsal = Exclude<Rehearsal, 'pair'>;
export type PracticeBuildChoice = 'power' | 'agility';
type SetupSource = LoadedSetup['source'] | undefined;

export function canOfferPracticeRehearsal(path: string, query: URLSearchParams, careerEntry: boolean, source: SetupSource): boolean {
  return (path === PRACTICE_PATH || path === PRACTICE_PATH + '/') && !careerEntry && source !== 'career'
    && !query.has('entry') && !query.has('savekey') && !query.has('softAngleA1');
}

export function practiceRehearsalHref(rehearsal: ShotRehearsal, locale: 'en' | 'ru', choice?: PracticeBuildChoice): string {
  return PRACTICE_PATH + '?' + new URLSearchParams({ ...FIXED_SETUP, ...(choice ? { setup: 'early', specialize: choice } : {}), rehearsal, lang: locale }).toString();
}

export function pairRehearsalHref(locale: 'en' | 'ru', plan: PairRehearsalPlan): string {
  return PRACTICE_PATH + '?' + new URLSearchParams({
    ...FIXED_SETUP, setup: 'early', rehearsal: 'pair', pairplan: plan, lang: locale,
  }).toString();
}

/** Opt in only with a fixed, non-saving, same-physics fixture. No arbitrary mode, build or career overrides. */
export function practiceRehearsal(path: string, query: URLSearchParams, careerEntry: boolean, source: SetupSource): Rehearsal | undefined {
  const specialize = query.get('specialize');
  const plan = query.get('pairplan');
  const rehearsal = query.get('rehearsal');
  if (!canOfferPracticeRehearsal(path, query, careerEntry, source)) return;
  if (!rehearsal || !Object.hasOwn(PRACTICE_FEEDS, rehearsal) || query.getAll('rehearsal').length !== 1) return;
  if (rehearsal === 'pair') {
    if (specialize !== null || (plan !== 'net_pressure' && plan !== 'patient_defense')) return;
  } else if (plan !== null || (specialize !== null && specialize !== 'power' && specialize !== 'agility')) return;
  const setup = specialize || plan ? 'early' : FIXED_SETUP.setup;
  if (source !== setup || Object.entries(FIXED_SETUP).some(([key, value]) =>
    query.getAll(key).length !== 1 || query.get(key) !== (key === 'setup' ? setup : value))) return;
  for (const key of query.keys()) {
    if (Object.hasOwn(FIXED_SETUP, key) || key === 'rehearsal') continue;
    if (query.getAll(key).length !== 1) return;
    if (key === 'specialize' || key === 'pairplan') continue;
    if (key === 'lang' && ['en', 'ru'].includes(query.get(key)!)) continue;
    if (key === 'proof' && query.get(key) === '1') continue;
    return;
  }
  return rehearsal as Rehearsal;
}

export function practicePairPlan(path: string, query: URLSearchParams, careerEntry: boolean, source: SetupSource): PairRehearsalPlan | undefined {
  if (practiceRehearsal(path, query, careerEntry, source) !== 'pair') return;
  const plan = query.get('pairplan');
  return plan === 'net_pressure' || plan === 'patient_defense' ? plan : undefined;
}

export function pairRehearsalSetup(base: SportingSetup, plan: PairRehearsalPlan): SportingSetup {
  return { ...base, styles: { ...base.styles, near: styleForPlan(plan) } };
}

/** Capture only a real first rival reply after our pair returned the feed. No assumed positions. */
export function firstPairReply(events: readonly PracticeEvent[], newFrom: number, partnerZ: number): { partnerDepth: number } | undefined {
  const near = (event: PracticeEvent) => event.kind === 'stroke' && (event.actor === 'alex' || event.actor === 'mateo');
  const far = (event: PracticeEvent) => event.kind === 'stroke' && (event.actor === 'mia' || event.actor === 'leo');
  const reply = events.findIndex((event, i) => i >= newFrom && far(event));
  if (reply < 0 || !events.slice(0, reply).some(near) || events.slice(0, newFrom).some(far)) return;
  return { partnerDepth: Math.abs(partnerZ) };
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

export function rehearsalContact(rehearsal: ShotRehearsal, events: readonly PracticeEvent[]): RehearsalContact {
  // Judge only Alex's first return attempt that made real contact; later rally strokes
  // must not silently turn a missed drill objective into a success.
  const stroke = events.find(event => event.kind === 'stroke' && event.actor === 'alex');
  if (!stroke || stroke.kind !== 'stroke') return 'no-contact';
  const matched = rehearsal === 'volley' ? stroke.action === 'volley_fh' || stroke.action === 'volley_bh'
    : rehearsal === 'glass' ? stroke.offGlass : stroke.action === 'smash' || stroke.action === 'bandeja';
  return !matched ? 'missed' : stroke.requested && stroke.requested === stroke.resolved ? 'aimed' : 'contact';
}
