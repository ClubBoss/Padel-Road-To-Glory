import type { CupTitles } from '../careerReputation/model';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import type { DeltaState } from '../w19/deltaEngine';
import type { TitleMemory } from './model';

/** The cabinet reflects ownership; the diary supplies dates only where a verified match was recorded. */
export function cabinetTitleIds(state: DeltaState, cups: CupTitles | undefined, recorded: readonly TitleMemory[]): string[] {
  const held = new Set([...FRONTIERS.slice(0,state.cleared).map((_,i)=>`club-${i}`),
    ...(state.arenaMedals ?? []).map(m=>`medal-${m}`),
    ...(['open','regional','national','world'] as const).filter(tier=>(cups?.[tier] ?? 0)>0).map(tier=>`cup-${tier}`),
    // A division of the World League is won over many events, so the diary is where it is kept.
    ...recorded.map(row=>row[0]).filter(id=>id.startsWith('league-'))]);
  return [...new Set([...recorded.map(row=>row[0]).filter(id=>held.has(id)),...held])];
}
