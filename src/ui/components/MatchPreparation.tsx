import {useGameStore} from '../../application/store/gameStore';
import {ACTIVITIES_CATALOG} from '../../content/catalogs/gameCatalog';
import {preparationPlan,type PreparationMode} from '../../core/progression/preparation';
export function MatchPreparation({ urgent = false }: { urgent?: boolean }){
  const state=useGameStore(s=>s.state);
  const start=useGameStore(s=>s.cmdStartPreparation);
  const navigate=useGameStore(s=>s.setActiveTab);
  const locked=useGameStore(s=>s.careerMatchSaving||s.futureSchemaLocked||s.multiTabConflict);
  const quick=preparationPlan(state,'quick'),fresh=preparationPlan(state,'fresh');
  const choices=[quick,fresh].filter(p=>p!==undefined);
  if(!choices.length)return null;
  const distinct=choices.filter((p,i)=>i===0||p.activities.join(',')!==choices[0]!.activities.join(','));
  return <details open={urgent || undefined} data-testid="match-preparation-plans" className="rounded-xl bg-[#181F28] px-3 py-2 border border-[#7AB8EC]/25">
    <summary className="min-h-[44px] flex items-center cursor-pointer text-sm font-bold">Prepare efficiently</summary>
    <p className="text-xs text-[#C6BCB0]">Free, finite plans using your current condition. Edit or stop the queue whenever you want.</p>
    {distinct.map(p=><button key={p.mode} type="button" data-testid={'preparation-'+p.mode} disabled={locked}
      onClick={()=>{start(p.mode as PreparationMode);navigate('home');}} className="w-full mt-2 min-h-[44px] rounded-lg bg-[#29243C] p-2 text-left disabled:opacity-50">
      <span className="block text-sm font-bold">{p.mode==='quick'?'Quick eligibility':'Fresher start'} · {p.seconds}s</span>
      <span className="block text-xs text-[#C6BCB0]">{p.activities.map(id=>ACTIVITIES_CATALOG[id]!.shortLabel).join(' > ')}</span>
      <span className="block text-xs text-[#62BF94]">Projected energy {p.readiness.energy} · fuel {p.readiness.nutrition} · fatigue {p.readiness.fatigue}</span>
    </button>)}
  </details>;
}
