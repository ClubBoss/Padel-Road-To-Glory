import type {AthleteState} from '../../core/types';
import {careerHonors} from '../../core/progression/careerHonors';
export function CareerHonors({state}:{state:AthleteState}){
  const honors=careerHonors(state);
  return <details data-testid="career-honors" className="rounded-xl bg-[#181624] px-3 py-2">
    <summary className="min-h-[44px] cursor-pointer flex items-center justify-between text-sm font-bold">Career honors <span className="text-xs text-[#E8A449]">{honors.filter(h=>h.achieved).length}/{honors.length}</span></summary>
    <div className="grid grid-cols-2 gap-2">{honors.map(h=><div key={h.id} className={'rounded-lg p-2 text-xs '+(h.achieved?'bg-[#23352E]':'bg-[#29243C]')}><strong>{h.name}</strong><p className={h.achieved?'text-[#62BF94]':'text-[#C6BCB0]'}>{h.achieved?'Earned':Math.min(h.value,h.target)+'/'+h.target}</p></div>)}</div>
    <p className="text-xs text-[#B5ABA0] mt-2">Career milestones, not additional cash rewards.</p>
  </details>;
}
