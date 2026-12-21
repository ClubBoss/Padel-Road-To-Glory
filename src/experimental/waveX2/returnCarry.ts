import type { MatchPlan } from '../../core/match/rallyTrace';
import type { DeltaState } from '../w19/deltaEngine';
import { readPreparationTarget, type PreparationTarget } from './rematchPreparation';

/**
 * Return carry: the tab-local preparation hints (rival, plan, receiving side and the training links that
 * explain them) survive closing the app. It is a local navigation preference only: never a draft, a
 * sporting input, a save field or a spend. Each restored hint is re-validated by its own existing consumer
 * against the authoritative career; anything that no longer applies is dropped and explained once.
 */
export const CARRIED_SUFFIXES = [
  ':rematch-preparation-v1',
  ':late-earth-review-v1',
  ':late-movement-review-v1',
  ':late-career-journey-v1',
  ':set-preparation-v1',
] as const;

type Session = Pick<Storage, 'getItem' | 'setItem'>;
type Durable = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
type Carry = { version: 1; entries: Record<string, string> };

const durableKey = (namespace: string) => namespace + ':return-carry-v1';

function readCarry(namespace: string, durable: Pick<Storage, 'getItem'>): Carry | undefined {
  try {
    const x: unknown = JSON.parse(durable.getItem(durableKey(namespace)) ?? 'null');
    if (!x || typeof x !== 'object' || (x as Carry).version !== 1) return;
    const entries = (x as Carry).entries;
    if (!entries || typeof entries !== 'object' ||
        Object.entries(entries).some(([k, v]) => !CARRIED_SUFFIXES.includes(k as typeof CARRIED_SUFFIXES[number]) || typeof v !== 'string')) return;
    return { version: 1, entries };
  } catch { return; }
}

const sessionEntries = (namespace: string, session: Pick<Storage, 'getItem'>) => {
  const entries: Record<string, string> = {};
  for (const suffix of CARRIED_SUFFIXES) {
    const raw = session.getItem(namespace + suffix);
    if (raw !== null) entries[suffix] = raw;
  }
  return entries;
};

/** Mirror the current tab-local hints. An empty set removes the carry, so cleared or used hints never return. */
export function mirrorReturnCarry(namespace: string | undefined, session?: Pick<Storage, 'getItem'>, durable?: Durable): void {
  if (!namespace) return;
  try {
    const target = durable ?? window.localStorage;
    const entries = sessionEntries(namespace, session ?? window.sessionStorage);
    const next = Object.keys(entries).length ? JSON.stringify({ version: 1, entries }) : null;
    if (target.getItem(durableKey(namespace)) === next) return;
    if (next === null) target.removeItem(durableKey(namespace));
    else target.setItem(durableKey(namespace), next);
  } catch { /* Unavailable storage never affects play. */ }
}

/**
 * On a fresh session (no tab-local hint yet), copy the carried hints back. Returns the carried
 * preparation so the caller can say whether it still applies. Never overwrites an existing tab-local hint.
 */
const restoredThisLoad = new Map<string, PreparationTarget | undefined>();

export function restoreReturnCarry(namespace: string | undefined, session?: Session, durable?: Pick<Storage, 'getItem'>):
  PreparationTarget | undefined {
  if (!namespace) return;
  // Idempotent within one page load (React may run state initializers twice).
  if (!session && restoredThisLoad.has(namespace)) return restoredThisLoad.get(namespace);
  const result = restoreOnce(namespace, session, durable);
  if (!session) restoredThisLoad.set(namespace, result);
  return result;
}

function restoreOnce(namespace: string, session?: Session, durable?: Pick<Storage, 'getItem'>): PreparationTarget | undefined {
  try {
    const tab = session ?? window.sessionStorage;
    if (Object.keys(sessionEntries(namespace, tab)).length) return;
    const carry = readCarry(namespace, durable ?? window.localStorage);
    if (!carry) return;
    for (const [suffix, raw] of Object.entries(carry.entries)) tab.setItem(namespace + suffix, raw);
    return readPreparationTarget(namespace, tab);
  } catch { return; }
}

export type ReturnNotice = Readonly<{
  status: 'kept' | 'stale';
  rival: string;
  plan?: MatchPlan;
  side?: 'left' | 'right';
  reason?: 'set-played' | 'career-moved' | 'unavailable' | 'other-career';
}>;

/** Explain a carried preparation once: still prepared, or why it no longer applies. */
export function returnNotice(state: DeltaState, carried: PreparationTarget | undefined, stillValid: boolean): ReturnNotice | undefined {
  if (!carried || carried.champion) return;
  const base = { rival: carried.rival, ...(carried.plan ? { plan: carried.plan } : {}), ...(carried.side ? { side: carried.side } : {}) };
  if (stillValid) return { status: 'kept', ...base };
  const reason = carried.career !== state.athlete.createdAtMs ? 'other-career'
    : carried.seq !== state.matchSeq ? 'set-played'
      : carried.frontier !== state.cleared ? 'career-moved' : 'unavailable';
  // A preparation for another career is not this player's plan: say nothing.
  return reason === 'other-career' ? undefined : { status: 'stale', ...base, reason };
}
