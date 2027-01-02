import type { CareerGoals } from '../careerWorld/ambition';
import { collectionMilestones, type CollectionTrack } from '../careerWorld/collectionMilestoneModel';
import type { DeltaState } from '../w19/deltaEngine';
import type { HorizonGoal } from './careerHorizonPlan';

const roman = ['','I','II','III','IV','V'] as const;
const name = (rarity: string) => rarity[0]!.toUpperCase() + rarity.slice(1);

/** An optional recognition goal, using the same known-item/claimed-level reader as the collection board.
 * Never treats a sealed draw or spare copy as a discovered item or earned upgrade. */
export function alphaCollectionGoal(state: DeltaState): HorizonGoal | undefined {
  if (!state.roadV1?.field) return;
  const data = collectionMilestones(state.archive);
  if (!data?.discovered) return;
  const options: HorizonGoal[] = [];
  const add = (id: string, track: CollectionTrack, text: (n: number) => string) => {
    if (track.count === 0 || track.next === undefined) return;
    const title = `${text(track.next)} (${track.count}/${track.next})`;
    options.push({ id, term:'career', route:'gear', have:track.count, need:track.next,
      title:[title,title], brings:['Collection recognition','Collection recognition'] });
  };
  for (const row of data.rarities)
    add(`collection-badge-${row.rarity}`,row.discovered,n=>`Discover ${n} ${name(row.rarity)} items`);
  for (const row of data.upgrades)
    add(`collection-badge-level-${row.level}`,row.track,n=>`Upgrade ${n} items to ${roman[row.level]} or higher`);
  for (const row of data.rarities)
    add(`collection-badge-${row.rarity}-v`,row.maxed,n=>`Reach level V on ${n} ${name(row.rarity)} items`);
  // Closest actual badge, then existing stable order (discovery first on ties).
  return options.sort((a,b)=>(a.need-a.have)-(b.need-b.have))[0];
}

/** The Alpha's Home ticket already owns sporting progress. The optional activities panel should not
 * duplicate it with a legacy local-wins gate or a second route to a match. Keep chosen development first. */
export function alphaHomeGoals(state: DeltaState, career: CareerGoals): CareerGoals {
  if (!state.roadV1?.field) return career;
  const goals=career.goals.filter(g=>!g.choice&&!g.arena&&!g.veteran&&['gear','athlete','home','partner'].includes(g.route));
  const collection=alphaCollectionGoal(state);
  if(collection) goals.splice(goals[0]?.mine?1:0,0,collection);
  return {...career,goals};
}

/** Return sheet offers an already-earned unopened case before a development goal.
 * This is a navigation/presentation handoff only; the existing action opens the real receipt. */
export function alphaReturnGoal(state: DeltaState, career: CareerGoals, waitingCases: number): HorizonGoal | undefined {
  if (!state.roadV1?.field) return career.goals[0];
  if(waitingCases>0) {
    const title=waitingCases===1?'Open your earned case':`Open an earned case · ${waitingCases} waiting`;
    return {id:'alpha-return-case',term:'season',route:'gear',earnedCase:true,have:0,need:1,title:[title,title]};
  }
  return alphaHomeGoals(state,career).goals[0];
}
