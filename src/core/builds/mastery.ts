import { PERKS_CATALOG } from '../../content/catalogs/gameCatalog';
import type { AthleteState } from '../types';
import type { MatchScoreEvent } from '../match/contracts';

export const MASTERY_MAX = 5;
export const MASTERY_THRESHOLD = 12;
export const MASTERY_MATCH_CAP = 3;

/** Invoke only within ordinal/round-guarded competitive settlement, never practice or replay. */
export function settleTechniqueMastery(state: AthleteState, events: readonly MatchScoreEvent[]): AthleteState['perkMastery'] {
  const counts = new Map<string, number>();
  const seen = new Set<number>();
  for (const event of events) {
    const a = event.perkActivation;
    if (!a || a.athleteId !== 'hero' || event.shotType === 'unforced_error'
        || a.eventIndex !== event.eventIndex || seen.has(event.eventIndex)
        || !PERKS_CATALOG[a.perkId] || !state.loadout.equippedPerkIds.includes(a.perkId)) continue;
    seen.add(event.eventIndex);
    counts.set(a.perkId, Math.min(MASTERY_MATCH_CAP, (counts.get(a.perkId) ?? 0) + 1));
  }
  if (!counts.size) return state.perkMastery;
  const next = { ...state.perkMastery };
  for (const [id, earned] of counts) {
    const old = next[id] ?? { level: 1, xp: 0 };
    if (!Number.isSafeInteger(old.level) || old.level < 1 || old.level >= MASTERY_MAX
        || !Number.isSafeInteger(old.xp) || old.xp < 0) continue;
    const xp = old.xp + earned;
    const level = Math.min(MASTERY_MAX, old.level + Math.floor(xp / MASTERY_THRESHOLD));
    next[id] = { level, xp: level === MASTERY_MAX ? 0 : xp % MASTERY_THRESHOLD };
  }
  return next;
}
