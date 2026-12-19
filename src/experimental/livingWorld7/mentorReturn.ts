import { FRONTIERS } from '../w181/idleBattlerEngine';
import type { DeltaState } from '../w19/deltaEngine';
import { canPlayClubExhibition } from './clubExhibition';
import { recordedSets } from './worldModel';

const TIDE = { school: 'tide', lesson: 'patient_defense', compare: 'balanced' } as const;

/** No new admissions: recognizes an earned, already-passed title and applies
 * the exact existing rules for a detached exhibition. Records only choose
 * relevant practice; nothing here advances the official head-to-head.
 * Only Tide's past rivals currently have supported exhibition identities. */
export function mentorReturn(state: DeltaState, clubIndex: number) {
  if (clubIndex !== 0 || !Number.isSafeInteger(state.titles) || state.titles <= clubIndex) return;
  const rivals = FRONTIERS[clubIndex]?.ordinaryRivals.flatMap(pair => {
    if (!canPlayClubExhibition(state, clubIndex, pair.name)) return [];
    const record = recordedSets(state, pair.name);
    return record ? [{ name: pair.name, won: record.won, lost: record.lost }] : [];
  }).sort((a, b) => (b.lost - b.won) - (a.lost - a.won));
  if (!rivals?.length) return;
  return { ...TIDE, rivals };
}
