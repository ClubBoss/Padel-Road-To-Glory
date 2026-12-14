import type { WaveXRewardInfo } from '../waveX/WaveXCareerView';
import type { DeltaState } from '../w19/deltaEngine';

export type RecentHomeSet = Pick<WaveXRewardInfo, 'rival' | 'scoreLabel' | 'won'>;

/** Read only the authoritative athlete and room state; don't infer a win from a badge or a pending reward. */
export function livingHomeState(state: DeltaState, receipt?: RecentHomeSet) {
  const equipped = Object.values(state.archive?.equipped ?? {}).filter(id => id && state.archive?.owned.includes(id)).length;
  const recentSet = state.matchSeq > 0 && !state.draft ? receipt : undefined;
  const program = state.training ?? state.development?.coach ?? state.development?.home;
  const training = !program ? undefined : (state.draft || ('paused' in program && program.paused)) ? 'paused' : 'active';
  return { equipped, recentSet, training, titles: state.titles };
}
