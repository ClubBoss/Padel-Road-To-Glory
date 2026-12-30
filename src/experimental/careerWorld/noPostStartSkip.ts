import type { CandidateSave } from '../liveSettlement/candidateSave';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import type { DeltaState } from '../w19/deltaEngine';

export const NO_POST_START_SKIP_FLAG = 'noPostStartSkipTest';
export const NO_POST_START_SKIP_DB_SUFFIX = '_no_post_start_skip_test_v1';

export function noPostStartSkipTest(url: URL, release: boolean, unifiedCareerWorld: boolean): boolean {
  const q = url.searchParams;
  return !release && unifiedCareerWorld && url.hostname === '127.0.0.1' &&
    (url.pathname === '/playtest' || url.pathname === '/playtest/') &&
    q.getAll(NO_POST_START_SKIP_FLAG).length === 1 && q.get(NO_POST_START_SKIP_FLAG) === '1' &&
    !q.has('livingHomeV1') && !q.has('returnStreakTest') && !q.has('rivalIdentityTest') && !q.has('localoffline');
}

/** UnifiedCareer supplies the TEST policy only to its reserved competitive court. */
export function allowPlayerFinish(options: {
  hasHandler: boolean; blocked?: boolean; changeover?: boolean; arenaCourt: boolean;
}): boolean {
  return options.hasHandler && !options.blocked && !options.changeover && !options.arenaCourt;
}

/** The exact preparation returned to the initiating Quick click is an in-memory
 * permission to finish that one reservation. A reopened draft cannot acquire it. */
export function allowCareerQuick(test: boolean, save: CandidateSave, quickPreparation?: DeltaState): boolean {
  if (!test) return true;
  if (quickPreparation && (quickPreparation !== save.delta || !save.reservation)) return false;
  const draft = save.delta.draft;
  if (!draft || save.interrupted) return false;
  // These entries already require the court. A Quick permit cannot open them.
  if (draft.rankedEventV1 || draft.rankedCupEventV1 || (draft.arenaEvent && draft.lateLiveV1 === 1)) return false;
  if (!preparedLiveSetup(save.delta, save.rpg)) return true; // Existing classic formats have no live set.
  return quickPreparation === save.delta;
}
