import type { AthleteState } from '../../core/types';
import { CareerHonors } from './CareerHonors';
import { athleteVisualProgress } from '../../core/progression/visualProgress';
export function AthleteProgressPortrait({ state }: { state: AthleteState }) {
  const progress = athleteVisualProgress(state);
  return <><div data-testid="athlete-progress-portrait" className="rounded-xl border padel-panel roster-portrait p-3 flex items-center gap-3">
    <svg viewBox="0 0 72 84" className="w-[72px] h-[84px] shrink-0" role="img" aria-label={'Athlete kit stage ' + progress.kitStage} shapeRendering="crispEdges">
      <rect width="72" height="84" rx="8" fill="#23363a"/>
      <path d="M8 33V10H26V33ZM46 33V10H64V33Z" fill="#735142"/>
      <path d="M10 31V12H24V31ZM48 31V12H62V31Z" fill="#ce935e"/>
      <path d="M16 12H18V31H16ZM54 12H56V31H54ZM10 20H24V22H10ZM48 20H62V22H48Z" fill="#65433d"/>
      <path d="M0 63H72V79H0Z" fill="#2e4a4c"/><path d="M0 67H72M0 72H72" stroke="#59877e" opacity=".65"/>
      <rect x="10" y="75" width="52" height="4" fill="#172b34"/>
      <path d="M26 13H46V17H50V35H22V17H26Z" fill="#493B42"/>
      <path d="M26 20H44V22H48V31H45V37H27V34H24V25H26Z" fill="#dfa07b"/>
      <path d="M26 23H39V28H35V34H28V31H26Z" fill="#f1bb91"/>
      <path d="M24 23V17H27V13H45V16H49V24H43V21H34V19H29V23Z" fill="#382c33"/>
      <path d="M28 15H42V17H30V19H26V17H28Z" fill="#64413d"/><rect x="29" y="26" width="3" height="3" fill="#253139"/><rect x="40" y="26" width="3" height="3" fill="#253139"/>
      <rect x="31" y="37" width="10" height="5" fill="#DAA47F"/>
      <path d="M27 41H45V43H53V50H50V63H22V50H19V44H27Z" fill={progress.shirt}/>
      <path d="M24 59H47V48H51V63H22V48H24Z" fill="#172833" opacity=".46"/>
      <path d="M29 41H43L40 46H32Z" fill="#273839"/>
      <rect x="15" y="43" width="6" height="16" fill="#F2C59F"/><rect x="51" y="43" width="6" height="16" fill="#F2C59F"/>
      <rect x="22" y="63" width="28" height="7" fill="#2E3748"/><rect x="24" y="70" width="8" height="5" fill="#D6E2E6"/><rect x="40" y="70" width="8" height="5" fill="#D6E2E6"/>
      {progress.kitStage >= 2 && <><rect x="22" y="44" width="28" height="3" fill="#E9E2D1"/><rect x="31" y="51" width="10" height="2" fill="#E9E2D1"/></>}
      {progress.kitStage >= 3 && <><rect x="24" y="15" width="24" height="4" fill="#E9E2D1"/><rect x="33" y="54" width="6" height="6" fill="#F7D96A"/></>}
      <rect x="57" y="50" width="4" height="15" fill="#8A6249"/><rect x="53" y="39" width="12" height="14" fill="#E8A449"/><rect x="55" y="41" width="8" height="10" fill="#40515A"/>
    </svg>
    <div className="min-w-0 flex-1"><div className="text-sm font-bold truncate">{state.athleteName}</div><p className="text-xs text-[var(--padel-muted)]">Level {progress.level} · {progress.dominant} focus</p><p className="text-xs text-[#62BF94] mt-1">{progress.wins} wins · {progress.completedSeasons} seasons</p><p className="text-[11px] text-[#B5ABA0]">Kit stage {progress.kitStage}/3</p></div>
  </div>{state.league.totalPlayed>0&&<CareerHonors state={state}/>}</>;
}
