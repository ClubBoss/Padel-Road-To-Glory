import {useGameStore} from '../../application/store/gameStore';
import {personalProjects} from '../../core/progression/personalProjects';
export function PersonalProjects(){
 const s=useGameStore(x=>x.state),select=useGameStore(x=>x.cmdSelectPersonalProject),locked=useGameStore(x=>x.careerMatchSaving||x.futureSchemaLocked||x.multiTabConflict);
 if(s.league.totalPlayed<3)return null;
 return <details data-testid="personal-projects" className="rounded-xl bg-[#1C1929] px-3 py-2 border border-[#E8A449]/25">
  <summary className="min-h-[44px] flex items-center cursor-pointer text-sm font-bold">Personal projects</summary>
  <p className="text-xs text-[#C6BCB0]">Choose what matters to you. No deadline, extra payout or penalty. Change your focus whenever you like.</p>
  <div className="flex flex-col gap-2 mt-2">{personalProjects(s).map(p=><div key={p.id} className="rounded-lg bg-[#141826] p-2">
  <div className="flex justify-between gap-2 text-sm font-semibold"><span>{p.name}</span><span className="text-xs text-[#62BF94]">{p.complete?'Complete':p.completedSteps+'/'+p.steps.length}</span></div>
  <p className="text-xs text-[#B5ABA0]">{p.description}</p>
  {p.steps.map(x=><div key={x.label} className="mt-1 flex items-center justify-between gap-2 text-xs"><span>{x.label}</span><span>{x.current}/{x.target}</span></div>)}
  <button type="button" data-testid={'project-'+p.id} disabled={locked} aria-pressed={s.story.personalProject===p.id} onClick={()=>select(s.story.personalProject===p.id?null:p.id)} className="w-full mt-1 min-h-[44px] rounded-lg bg-[#29243C] text-xs font-bold disabled:opacity-50">{s.story.personalProject===p.id?'Clear focus':'Choose focus'}</button>
  </div>)}</div>
 </details>;
}
