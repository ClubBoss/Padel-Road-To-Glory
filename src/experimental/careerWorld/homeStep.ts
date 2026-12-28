import { TRACKS } from '../incrementalV02/economy';
import { evenHomeFunding } from '../incrementalV02/homeFunding';
import { quote, type IncOp, type IncState } from '../incrementalV02/state';

type Step = Readonly<{ cost:number; levels:number; ops:readonly IncOp[] } | { short:number }>;
/** The existing bundle is for two or more levels. One unfinished station is
 * still a real buy; don't tell a player with enough cash to keep saving. */
export function nextGymStep(inc: IncState, cash: number): Step | undefined {
  const bulk = evenHomeFunding(inc,cash);
  if (bulk) return { cost:bulk.cost, levels:bulk.levels, ops:TRACKS.flatMap((track): IncOp[] => {
    const count=bulk.counts[track]; return count ? [{op:'buy',track,count}] : [];
  }) };
  const cheapest = TRACKS.map(track=>({track, q:quote(inc,Number.MAX_SAFE_INTEGER,track,1)}))
    .filter(({q})=>q.count===1).sort((a,b)=>a.q.cost-b.q.cost)[0];
  if (!cheapest) return;
  const {track,q}=cheapest;
  return cash >= q.cost ? {cost:q.cost,levels:1,ops:[{op:'buy',track,count:1}]} : {short:q.cost-cash};
}
