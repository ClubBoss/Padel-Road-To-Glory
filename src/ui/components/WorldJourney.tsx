import { MapPin, Lock, BookOpen, Check } from 'lucide-react';
import { useGameStore } from '../../application/store/gameStore';
import { worldJourney, COASTAL_EXCHANGE, ARENA_EXCHANGE, partnershipMemories, maraAdvice, rafiAdvice } from '../../core/world/worldJourney';
import { ACTIVITIES_CATALOG } from '../../content/catalogs/gameCatalog';
import { canStartActivity, activityDurationSec } from '../../core/engine';

export function WorldJourney({journal=false}:{journal?:boolean}) {
  const state=useGameStore(s=>s.state);
  const start=useGameStore(s=>s.cmdStartActivity);
  const nav=useGameStore(s=>s.setActiveTab);
  const locked=useGameStore(s=>s.futureSchemaLocked||s.multiTabConflict||s.careerMatchSaving);
  const j=worldJourney(state);
  if(!j.visible)return null;
  const check=canStartActivity(state,COASTAL_EXCHANGE);
  const act=ACTIVITIES_CATALOG[COASTAL_EXCHANGE]!;
  const arenaCheck=canStartActivity(state,ARENA_EXCHANGE);
  const arenaAct=ACTIVITIES_CATALOG[ARENA_EXCHANGE]!;
  return <section data-testid={journal?'world-story-journal':'world-journey'} className="padel-panel rounded-xl border p-3 flex flex-col gap-2">
    {!journal&&<><h3 className="text-sm font-bold text-[#F5EFE6]">Beyond the neighborhood</h3>
      <div className="flex flex-col gap-1 border-l-2 border-[#62BF94]/40 ml-2 pl-3">
        <div className="flex items-center gap-2 text-xs"><MapPin size={16} aria-hidden="true"/><strong>Municipal Club</strong><span className="ml-auto text-[#C6BCB0]">Home base</span></div>
        <div className="flex items-center gap-2 text-xs"><span>{j.visited?<Check size={16} aria-hidden="true"/>:j.open?<MapPin size={16} aria-hidden="true"/>:<Lock size={16} aria-hidden="true"/>}</span><strong>Coastal Academy</strong><span className="ml-auto text-[#C6BCB0]">{j.visited?'Visited':j.open?'Invited':'Ahead'}</span></div>
        <div className="flex items-center gap-2 text-xs"><span>{j.champion?<MapPin size={16} aria-hidden="true"/>:<Lock size={16} aria-hidden="true"/>}</span><strong>Champions Arena</strong><span className="ml-auto text-[#C6BCB0]">{j.arenaVisited?'Visited':j.champion?'Invited':'Ahead'}</span></div>
      </div>
      {j.open&&!j.champion&&<p className="text-xs text-[#C6BCB0]">Champions invitation: {j.championSeasons}/4 seasons, {j.championWins}/7 wins in completed seasons.</p>}
      {!j.open&&<p className="text-xs text-[#C6BCB0]">Regional invitation: {j.seasons}/2 seasons, {j.wins}/3 wins in completed seasons.</p>}
      {j.open&&<div data-testid="coastal-academy" className="padel-inset border rounded-lg p-2 flex flex-col gap-1.5">
        <img src="/assets/w13/coastal-training.png" width="576" height="448" alt="Coastal Academy: open-air court by the sea" className="w-full aspect-[16/9] object-cover rounded-md [image-rendering:pixelated]" />
        <div className="flex items-center gap-2"><img src="/assets/w08/mara-portrait.png" width="48" height="48" alt="" className="w-12 h-12 rounded-md pixelated"/><div><h4 className="text-xs font-bold">Mara's academy exchange</h4><p className="text-xs text-[#C6BCB0]">Placement mentor</p></div></div>
        <details data-testid="mara-dialogue"><summary className="min-h-[44px] flex items-center cursor-pointer text-xs font-bold text-[#E8A449]">Talk to Mara</summary><p className="pb-2 text-xs text-[#C6BCB0]">{maraAdvice(state)}</p></details>
        <p className="text-xs text-[#C6BCB0]">Free invited visit · {activityDurationSec(state,act)}s · placement and team coverage. No separate travel timer.</p>
        {!check.allowed&&<p className="text-xs text-[#E3A19A]">{check.reason}</p>}
        <button type="button" data-testid="start-coastal-exchange" disabled={locked||!check.allowed} onClick={()=>{start(COASTAL_EXCHANGE);nav('home');}} className="padel-control rounded-lg min-h-[44px] text-xs font-bold disabled:opacity-50">{j.visited?'Train at the academy':'Visit & train'}</button>
      </div>}
      {j.champion&&<div data-testid="champions-arena" className="padel-inset border rounded-lg p-2 flex flex-col gap-1.5">
        <img src="/assets/w13/arena-training.png" width="576" height="448" alt="Champions Arena: illuminated indoor court with stands" className="w-full aspect-[16/9] object-cover rounded-md [image-rendering:pixelated]" />
        <div className="flex items-center gap-2"><img src="/assets/w08/rafi-portrait.png" width="48" height="48" alt="" className="w-12 h-12 rounded-md pixelated"/><div><h4 className="text-xs font-bold">Rafi's arena exchange</h4><p className="text-xs text-[#C6BCB0]">Veteran doubles mentor</p></div></div>
        <details data-testid="rafi-dialogue"><summary className="min-h-[44px] flex items-center cursor-pointer text-xs font-bold text-[#E8A449]">Talk to Rafi</summary><p className="pb-2 text-xs text-[#C6BCB0]">{rafiAdvice(state)}</p></details>
        <p className="text-xs text-[#C6BCB0]">Free invited visit · {activityDurationSec(state,arenaAct)}s · attacking setup and teamwork.</p>
        {j.titleWon&&<p data-testid="champion-legacy" className="text-xs text-[#E8A449]">Champions Cup title earned. Your career continues.</p>}
        {!arenaCheck.allowed&&<p className="text-xs text-[#E3A19A]">{arenaCheck.reason}</p>}
        <button type="button" data-testid="start-arena-exchange" disabled={locked||!arenaCheck.allowed} onClick={()=>{start(ARENA_EXCHANGE);nav('home');}} className="padel-control rounded-lg min-h-[44px] text-xs font-bold disabled:opacity-50">{j.arenaVisited?'Train at the arena':'Visit & train at arena'}</button>
      </div>}
    </>}
    <details data-testid="last-partnership-story">
      <summary className="min-h-[44px] cursor-pointer flex items-center gap-2 text-xs font-bold text-[#E8A449]"><BookOpen size={16} aria-hidden="true"/>The Last Partnership</summary>
      <h4 className="text-sm font-bold text-[#F5EFE6]">{j.chapter}</h4>
      <p className="mt-1 text-xs text-[#C6BCB0] leading-relaxed">{j.message}</p>
      <p data-testid="world-story-next" className="mt-2 text-xs text-[#E8A449]">{j.next}</p>
      {journal&&<div data-testid="partnership-memories" className="mt-3 flex flex-col gap-2">{partnershipMemories(state).map(memory=><div key={memory.id} className="border-l-2 border-[#62BF94]/40 pl-2"><h5 className="text-xs font-bold">{memory.title}</h5><p className="text-xs text-[#C6BCB0]">{memory.text}</p></div>)}</div>}
      {journal&&<button type="button" onClick={()=>nav('town')} className="padel-control rounded-lg min-h-[44px] px-3 mt-2 text-xs font-bold">Explore town</button>}
    </details>
  </section>;
}
