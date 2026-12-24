import type { SportingSetup } from './sportingSetup';
import type { CriticalBeat } from './criticalPointStakes';
import { criticalBeatLabel } from './criticalPointStakes';

type T=(en:string,ru:string)=>string;
type Location=Readonly<{pathname:string;hostname:string;search:string}>;

/** A BO3 here is a played leg in a separate authenticated Cup road, not a
 * ranked knockout, club title or invitation to enter the series. Readout only. */
export function localCupLegNumber(loc:Location, candidate:boolean, setup?:SportingSetup):number|undefined {
  if(!candidate || loc.pathname!=='/convergence/cup' || !['localhost','127.0.0.1','[::1]'].includes(loc.hostname))return;
  const q=new URLSearchParams(loc.search), leg=setup?.bo3Leg;
  if(q.getAll('cupRoad5').length!==1||q.get('cupRoad5')!=='1'||!setup?.champion||
    !leg||leg.version!=='bo3-rpg-v2'||![0,1,2].includes(leg.ordinal)||
    leg.first!==(leg.ordinal===1?'far':'near')||setup.rankedEventV1||setup.rankedCupEventV1)return;
  return leg.ordinal+1;
}

/** Score/outcome are facts, not forecasts. In particular, a won BO3 leg
 * is only a set; the competition ledger, never the court, awards a trophy. */
export function competitionBeat(beat:CriticalBeat|undefined, gameWinner:'near'|'far'|undefined,
  setWinner:'near'|'far'|undefined, t:T):string|undefined {
  if(setWinner)return; // the visible and spoken set outcome already owns this
  if(beat)return criticalBeatLabel(beat,t);
  if(gameWinner)return gameWinner==='near'?t('Your pair won the game','Ваша пара выиграла гейм'):t('Rivals won the game','Гейм соперников');
}
