import { FRONTIERS } from '../w181/idleBattlerEngine';
import { DELTA_ARENA_EVENTS, deltaChapterCount, deltaTourUnlocked, type DeltaArenaEvent, type DeltaState } from '../w19/deltaEngine';

export function isLivingV05(playtest: boolean, outcomes: boolean, query: URLSearchParams): boolean {
  return playtest && outcomes && query.get('living5') === '1';
}

// Duet adee1dc: exact identities already present in the earned journal, not affinity or unlock rules.
const rivalChapters = new Map([
  ['Mia & Leo', 1], ['Inez & Dani', 1], ['Marcos & Elena', 3], ['Helena & Marco', 4],
]);
const partnerChapters = new Map([
  ['partner_sofia', 2], ['partner_lucas', 3], ['partner_mateo', 6],
]);
const unlocked = (state: DeltaState, chapter: number | undefined) =>
  chapter !== undefined && chapter < deltaChapterCount(state) ? chapter : undefined;

export const rivalChapter = (state: DeltaState, name: string) => unlocked(state, rivalChapters.get(name));
export const partnerChapter = (state: DeltaState, id: string) => unlocked(state, partnerChapters.get(id));
export const titleChapter = (state: DeltaState, index: number) =>
  Number.isInteger(index) && index >= 0 && index < Math.min(state.cleared, FRONTIERS.length)
    ? unlocked(state, index + 2) : undefined;

/** A single link for the complete career medal collection, not a link per medal. */
export const arenaEpilogueChapter = (state: DeltaState) =>
  deltaTourUnlocked(state) ? unlocked(state, 6) : undefined;

type Honor = { kind: 'club'; index: number; name: string } | { kind: 'arena'; event: DeltaArenaEvent };
export function earnedHonors(state: DeltaState): Honor[] {
  if (!Number.isSafeInteger(state.cleared) || state.cleared < 0 || state.cleared > FRONTIERS.length) return [];
  const titles: Honor[] = FRONTIERS.slice(0, state.cleared)
    .map(({ name }, index) => ({ kind: 'club', index, name }));
  const medals: Honor[] = DELTA_ARENA_EVENTS.filter(event => state.arenaMedals?.includes(event))
    .map(event => ({ kind: 'arena', event }));
  // No inferred repeat count: total titles and distinct Arena medals are not an event log.
  // This career projection must never read or stand in for the isolated BO3 Cup titles.
  return [...titles, ...medals];
}
