import type { AthleteState } from '../../core/types';
import { selectedPersonalProject } from '../../core/progression/personalProjects';
import { careerMilestones } from '../../core/progression/careerMilestones';
import { ACTIVITIES_CATALOG } from '../../content/catalogs/gameCatalog';
import { canStartActivity, computeExpectedWorkPayCents } from '../../core/engine';
import { formatCashCents } from '../../core/economy/ledger';
import { useGameStore } from '../../application/store/gameStore';

export function CareerJourney({state, onOpen}: {state: AthleteState; onOpen?: () => void}) {
  const start = useGameStore(s => s.cmdStartActivity);
  const clinic = ACTIVITIES_CATALOG.work_club_clinic!;
  const work = canStartActivity(state, clinic.id);
  const m = careerMilestones(state);
  const project=state.story.personalProject?selectedPersonalProject(state):undefined;
  return <section data-testid="career-journey" className="rounded-xl bg-[#1A2926] border border-[#62BF94]/25 p-3 flex flex-col gap-2">
    <div className="flex items-center justify-between gap-2"><div className="min-w-0"><h3 className="text-sm font-bold">{m.tier}</h3><p className="text-xs text-[#C6BCB0]">Season {m.season} · Rating {m.rating}</p></div>{onOpen && <button type="button" data-testid="home-career-milestone" onClick={onOpen} className="min-h-[44px] px-3 rounded-lg bg-[#315143] text-xs font-bold text-[#F5EFE6] shrink-0">Court</button>}</div>
    <div className="grid grid-cols-3 gap-1" role="progressbar" aria-label="Matches this season" aria-valuemin={0} aria-valuemax={3} aria-valuenow={m.played}>{[0,1,2].map(i=><div key={i} className={"h-2 rounded-sm " + (i < m.played ? "bg-[#62BF94]" : "bg-[#344942]")}/>)}</div>
    <div className="flex justify-between text-xs"><span>{m.played}/3 matches</span><span>{m.wins} career wins</span></div>
    {state.story.cup && <p className="text-xs text-[#E8A449]">Cups: {state.story.cup.titles} titles / {state.story.cup.finals} finals · {state.story.cup.eliteTitles??0} Champions Cup titles</p>}
    {project&&<p data-testid="selected-personal-project" className="text-xs text-[#C6BCB0]">Focus: {project.name} · {project.complete?'Complete':project.completedSteps+'/'+project.steps.length}</p>}
    {onOpen && <div className="border-t border-[#FFE8C8]/10 pt-2 flex flex-wrap items-center justify-between gap-2">
      <div><h4 className="text-xs font-bold">Coach at the club</h4>
        <p className="text-xs text-[#C6BCB0]">{work.allowed
          ? clinic.durationSec + 's · ' + formatCashCents(computeExpectedWorkPayCents(state, clinic.id)) + ' expected pay'
          : work.reason}</p>
      </div>
      {work.allowed && <button type="button" onClick={() => start(clinic.id)}
        className="min-h-[44px] px-3 rounded-lg padel-control text-xs font-bold" data-testid="coach-club-clinic">Lead a clinic</button>}
    </div>}
    {m.preparation && <p className="text-xs font-semibold text-[#E8A449]">New season: complete one training session to enter.</p>}
    {m.promotion && <div className="border-t border-[#FFE8C8]/10 pt-2"><p className="text-xs font-bold text-[#F5EFE6]">Road to {m.promotion.name}</p><div className="grid grid-cols-2 gap-2 mt-1.5">
      {[{label:"Seasons",current:m.promotion.seasons,target:m.promotion.seasonsTarget},{label:"Wins at season end",current:m.promotion.wins,target:m.promotion.winsTarget}].map(x=><div key={x.label} className="min-w-0"><div className="flex justify-between text-[11px] gap-1"><span>{x.label}</span><span>{x.current}/{x.target}</span></div><div className="h-1.5 mt-1 bg-[#344942] rounded-full"><div className="h-full rounded-full bg-[#E8A449]" style={{width:(100*x.current/x.target)+"%"}}/></div></div>)}
    </div></div>}
  </section>;
}
