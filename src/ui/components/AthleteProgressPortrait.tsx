import type { AthleteState } from '../../core/types';
import { CareerHonors } from './CareerHonors';
import { athleteVisualProgress } from '../../core/progression/visualProgress';
export function AthleteProgressPortrait({ state }: { state: AthleteState }) {
  const progress = athleteVisualProgress(state);
  return <><div data-testid="athlete-progress-portrait" className="rounded-2xl bg-[#1C302B] border border-[#62BF94]/25 p-3 flex items-center gap-3">
    <svg viewBox="0 0 72 84" className="w-[72px] h-[84px] shrink-0" role="img" aria-label={'Athlete kit stage ' + progress.kitStage} shapeRendering="crispEdges">
      <rect width="72" height="84" rx="8" fill="#253E40"/><rect x="10" y="73" width="52" height="5" fill="#192A31"/>
      <path d="M26 13H46V17H50V35H22V17H26Z" fill="#493B42"/>
      <path d="M26 21H46V37H26Z" fill="#F2C59F"/><rect x="29" y="26" width="3" height="3" fill="#253139"/><rect x="40" y="26" width="3" height="3" fill="#253139"/>
      <rect x="31" y="37" width="10" height="5" fill="#DAA47F"/>
      <path d="M21 42H51V63H21Z" fill={progress.shirt}/>
      <rect x="15" y="43" width="6" height="16" fill="#F2C59F"/><rect x="51" y="43" width="6" height="16" fill="#F2C59F"/>
      <rect x="22" y="63" width="28" height="7" fill="#2E3748"/><rect x="24" y="70" width="8" height="5" fill="#D6E2E6"/><rect x="40" y="70" width="8" height="5" fill="#D6E2E6"/>
      {progress.kitStage >= 2 && <><rect x="22" y="44" width="28" height="3" fill="#E9E2D1"/><rect x="31" y="51" width="10" height="2" fill="#E9E2D1"/></>}
      {progress.kitStage >= 3 && <><rect x="24" y="15" width="24" height="4" fill="#E9E2D1"/><rect x="33" y="54" width="6" height="6" fill="#F7D96A"/></>}
      <rect x="57" y="50" width="4" height="15" fill="#8A6249"/><rect x="53" y="39" width="12" height="14" fill="#E8A449"/><rect x="55" y="41" width="8" height="10" fill="#40515A"/>
    </svg>
    <div className="min-w-0 flex-1"><div className="text-sm font-bold truncate">{state.athleteName}</div><p className="text-xs text-[#B5ABA0]">Level {progress.level} · {progress.dominant} focus</p><p className="text-xs text-[#62BF94] mt-1">{progress.wins} wins · {progress.completedSeasons} seasons</p><p className="text-[11px] text-[#B5ABA0]">Kit stage {progress.kitStage}/3</p></div>
  </div>{state.league.totalPlayed>0&&<CareerHonors state={state}/>}</>;
}
