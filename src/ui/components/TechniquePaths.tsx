import { useState } from 'react';
import { Compass, Flame, Wind } from 'lucide-react';
import { useGameStore } from '../../application/store/gameStore';
import { getAllPerksByArchetype, getLoadoutCapacityUsed, getTechniqueBranches, isPerkUnlocked } from '../../core/builds/builds';
import { MASTERY_MAX, MASTERY_THRESHOLD } from '../../core/builds/mastery';
import type { ArchetypeId, PerkDef } from '../../core/types';
import { RECOVERY_RESET, recoveryResetEquipped } from '../../core/builds/techniqueEffects';
import { techniqueLearningTarget, techniquePracticeProgress, techniqueTrainingOptions } from '../../core/builds/techniquePractice';
import { PERKS_CATALOG } from '../../content/catalogs/gameCatalog';
import { activityDurationSec, canStartActivity } from '../../core/engine';
import { formatCashCents } from '../../core/economy/ledger';

const PATHS = [
  { id: 'power_attacker', axis: 'power', name: 'Power', color: '#E37A74', Icon: Flame },
  { id: 'mobile_defender', axis: 'agility', name: 'Agility', color: '#62BF94', Icon: Wind },
  { id: 'technical_controller', axis: 'control', name: 'Control', color: '#7AB8EC', Icon: Compass },
] as const;

export function TechniquePaths() {
  const state = useGameStore(s => s.state);
  const learn = useGameStore(s => s.cmdLearnPerk);
  const equip = useGameStore(s => s.cmdEquipPerk);
  const unequip = useGameStore(s => s.cmdUnequipPerk);
  const locked = useGameStore(s => s.futureSchemaLocked || s.multiTabConflict || s.careerMatchSaving);
  const startActivity = useGameStore(s => s.cmdStartActivity);
  const queueActivity = useGameStore(s => s.cmdQueueActivity);
  const setActiveTab = useGameStore(s => s.setActiveTab);
  const used = getLoadoutCapacityUsed(state);
  const grouped = getAllPerksByArchetype();
  const [path, setPath] = useState<ArchetypeId>('power_attacker');
  const current = PATHS.find(p => p.id === path)!;
  const [selectedId, setSelectedId] = useState<string>('perk_net_poach');
  const selected = grouped[path].find(p=>p.id===selectedId) ?? grouped[path][0]!;
  const branches = getTechniqueBranches(path);
  const node = (perk: PerkDef) => {
    const equipped = state.loadout.equippedPerkIds.includes(perk.id);
    const learned = (state.perkMastery[perk.id]?.level??0)>=1;
    const available = isPerkUnlocked(state,perk.id).unlocked;
    const studying = techniquePracticeProgress(state,perk.id)>0 && !learned;
    return <button key={perk.id} type="button" data-testid={'technique-node-'+perk.id} aria-pressed={selected.id===perk.id} onClick={()=>setSelectedId(perk.id)} className="padel-control rounded-lg min-h-[72px] p-2 flex flex-col items-start justify-center gap-1 text-left w-full" style={{borderColor:selected.id===perk.id?current.color:undefined}}>
      <span className="text-xs font-bold break-words text-[#F5EFE6]">{perk.name}</span>
      <span className="text-xs" style={{color:equipped||learned?'#62BF94':available?'#E8A449':'#C6BCB0'}}>{equipped?'Equipped':learned?'Learned':available?'Ready':studying?'Practicing':'Locked'}</span>
      {learned&&<span className="text-xs text-[#C6BCB0]">Mastery {state.perkMastery[perk.id]?.level}</span>}
    </button>;
  };
  return <section data-testid="technique-paths" className="flex flex-col gap-3">
    <div className="padel-panel rounded-xl border p-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-[#F5EFE6]">Match techniques</h2>
        <span className="text-xs font-bold text-[#E8A449]">{used}/{state.loadout.maxCapacity} capacity</span>
      </div>
      <p className="mt-1 text-xs text-[#C6BCB0]">Learn any style. Pick a few techniques for your match. They improve with practice and use.</p>
      <div className="grid grid-cols-3 gap-1.5 mt-3" aria-label="Technique paths">
        {PATHS.map(({id,axis,name,color,Icon}) => <button key={id} type="button" aria-pressed={id===path} onClick={()=>setPath(id)} className="padel-control rounded-lg min-h-[68px] flex flex-col items-center justify-center gap-1 p-1 text-xs font-bold">
          <Icon aria-hidden="true" className="w-5 h-5" style={{color}}/>
          <span>{name} {state.axes[axis]}</span>
          <span className="text-[#C6BCB0]">{grouped[id].filter(p=>(state.perkMastery[p.id]?.level??0)>=1).length}/{grouped[id].length} learned</span>
        </button>)}
      </div>
    </div>
    <section className="padel-panel rounded-xl border p-3" data-testid={'technique-path-'+current.axis}>
      <h3 className="text-sm font-bold mb-2" style={{color:current.color}}>{current.name} techniques</h3>
      <div data-testid="technique-map" className="grid grid-cols-2 gap-2 mb-3 items-start">
        {branches.map(({root,children})=><div key={root.id} className="flex flex-col gap-1 min-w-0">
          {node(root)}
          {children.map(child=><div key={child.id} className="ml-2 pl-2 border-l-2 flex flex-col gap-1" style={{borderColor:current.color}}>
            <span className="text-[11px] text-[#C6BCB0]">Requires mastery {child.prerequisitePerk?.level}</span>
            {node(child)}
          </div>)}
        </div>)}
      </div>
      <div className="flex flex-col gap-2">
        {[selected].map(perk=>{
          const progress=state.perkMastery[perk.id];
          const learned=(progress?.level??0)>=1;
          const equipped=state.loadout.equippedPerkIds.includes(perk.id);
          const available=isPerkUnlocked(state,perk.id);
          const full=used+perk.capacityCost>state.loadout.maxCapacity;
          const maxed=(progress?.level??0)>=MASTERY_MAX;
          const target=techniqueLearningTarget(perk.id);
          const effort=techniquePracticeProgress(state,perk.id);
          const routes=techniqueTrainingOptions(state,perk.id);
          return <div key={perk.id} data-testid={'technique-'+perk.id} className="padel-inset rounded-lg border p-3 flex flex-col gap-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0"><h4 className="text-xs font-bold text-[#F5EFE6]">{perk.name}</h4><p className="text-xs text-[#C6BCB0]">{equipped?'Equipped':learned?'Learned':available.unlocked?'Ready to learn':'Locked'} / {perk.capacityCost} capacity</p></div>
              <button type="button" disabled={locked||(!equipped&&(!available.unlocked||(learned&&full)))} onClick={()=>equipped?unequip(perk.id):learned?equip(perk.id):learn(perk.id)} className="padel-control rounded-lg min-h-[44px] px-2.5 text-xs font-bold shrink-0 disabled:opacity-50">
                {equipped?'Unequip':learned?'Equip':'Learn'}
              </button>
            </div>
            <p data-testid="technique-benefit" className="text-xs text-[#F5EFE6] leading-snug">{perk.effectSummary}</p>
            {perk.prerequisitePerk&&<p data-testid="technique-dependency" className="text-xs text-[#C6BCB0]">From {PERKS_CATALOG[perk.prerequisitePerk.id]?.name} mastery {state.perkMastery[perk.prerequisitePerk.id]?.level??0}/{perk.prerequisitePerk.level}</p>}
            {!learned&&target>0&&<div className="rounded-lg border border-[#FFE8C8]/15 p-2 flex flex-col gap-2">
              {perk.prerequisiteAxis&&<p className="text-xs text-[#C6BCB0]">{current.name} {state.axes[perk.prerequisiteAxis.axis]}/{perk.prerequisiteAxis.value}</p>}
              <p className="text-xs text-[#C6BCB0]">Practice {effort}/{target} units</p>
              <div role="meter" aria-label={perk.name+' learning effort'} aria-valuemin={0} aria-valuemax={target} aria-valuenow={effort} className="h-2 rounded-full bg-[#0e171c] overflow-hidden"><div className="h-full bg-[#7AB8EC]" style={{width:effort/target*100+'%'}}/></div>
            </div>}
            {routes.length>0&&<details data-testid={'technique-training-'+perk.id}>
              <summary className="min-h-[44px] cursor-pointer flex items-center text-xs font-bold text-[#E8A449]">Practice options ({routes.length}){routes.some(r=>r.activity.costCents===0)?' - free route available':''}</summary>
              <div className="flex flex-col gap-2">
                {routes.map(({activity,earned,note})=>{
                  const busy=Boolean(state.activeActivity);
                  const check=canStartActivity(state,activity.id);
                  const allowed=busy?state.activityQueue.length<2:check.allowed;
                  return <div key={activity.id} data-testid={(perk.id==='perk_precision_lob'?'lob-route-':'technique-route-')+activity.id} className="rounded-lg border border-[#FFE8C8]/15 p-2 flex flex-col gap-1.5">
                    <div className="flex items-center justify-between flex-wrap gap-1 text-xs"><strong className="text-[#F5EFE6]">{activity.shortLabel}</strong><span className="text-[#62BF94] font-bold">+{earned} {learned?'mastery':'effort'}</span></div>
                    <p className="text-xs text-[#C6BCB0]">{formatCashCents(activity.costCents)} / {activityDurationSec(state,activity)}s / {Math.abs(activity.readinessDelta.energy??0)} energy / {Math.abs(activity.readinessDelta.fatigue??0)} fatigue</p>
                    <p className="text-xs text-[#C6BCB0]">{note}</p>
                    {!busy&&!check.allowed&&<p className="text-xs text-[#E3A19A]">{check.reason}</p>}
                    <button type="button" disabled={locked||!allowed} onClick={()=>{if(busy)queueActivity(activity.id);else startActivity(activity.id);setActiveTab('home');}} className="padel-control rounded-lg min-h-[44px] p-2 text-xs font-semibold disabled:opacity-50">{busy?'Queue ':'Train '}{activity.shortLabel}</button>
                  </div>;
                })}
              </div>
              <p className="mt-1 text-xs text-[#C6BCB0]">Full-session estimate at current progress. Queued sessions recheck availability and remaining progress.</p>
            </details>}
            {!available.unlocked&&<p className="text-xs text-[#E3A19A]">{available.reason}</p>}
            {learned&&!equipped&&full&&<p className="text-xs text-[#C6BCB0]">Free capacity by unequipping another technique.</p>}
            {learned&&progress&&<div className="text-xs text-[#C6BCB0]">Mastery Lv {progress.level}{maxed?' / Max':' / '+progress.xp+'/'+MASTERY_THRESHOLD}
              <div className="mt-1 h-1.5 rounded-full bg-[#0e171c] overflow-hidden" aria-hidden="true"><div className="h-full" style={{background:current.color,width:(maxed?100:Math.min(100,progress.xp/MASTERY_THRESHOLD*100))+'%'}}/></div>
            </div>}
            <details><summary className="min-h-[44px] cursor-pointer flex items-center text-xs font-bold text-[#E8A449]">Technique details</summary>
              {(['perk_precision_lob','perk_overhead_placement','perk_low_ball_counter','perk_return_placement'].includes(perk.id))&&<p className="text-xs text-[#C6BCB0] mt-1">{perk.counterplay}</p>}
              <p className="text-xs text-[#C6BCB0] mt-1">Works in matching point situations. Can activate again after {perk.cooldownPoints} points. Only one technique bonus per point. The match currently models point chances, not individual stroke physics.</p>
            </details>
          </div>;
        })}
      </div>
    </section>
    <section data-testid="technique-loadout" className="padel-panel rounded-xl border p-3 flex flex-col gap-2">
      <h3 className="text-sm font-bold text-[#F5EFE6]">Active match loadout</h3>
      <div className="flex flex-wrap gap-2">
        {state.loadout.equippedPerkIds.map(id=><span key={id} className="padel-inset rounded-lg border p-2 text-xs text-[#F5EFE6]">{PERKS_CATALOG[id]?.name??id}</span>)}
        {!state.loadout.equippedPerkIds.length&&<p className="text-xs text-[#C6BCB0]">No equipped techniques. Basic shots remain available.</p>}
      </div>
      <details data-testid="recovery-reset-synergy">
        <summary className="min-h-[44px] flex items-center gap-2 cursor-pointer text-xs font-bold text-[#E8A449]">Recovery &amp; Reset <span className="text-[#C6BCB0]">{recoveryResetEquipped(state)?'Ready':'Not equipped'}</span></summary>
        <p className="text-xs text-[#C6BCB0]">{RECOVERY_RESET.description}</p>
        <div className="flex flex-col gap-1 mt-2">
          {RECOVERY_RESET.perks.map(id=><button key={id} type="button" onClick={()=>{setPath(PERKS_CATALOG[id]!.archetype);setSelectedId(id);}} className="padel-control rounded-lg min-h-[44px] p-2 text-left text-xs font-bold">{PERKS_CATALOG[id]?.name} - {state.loadout.equippedPerkIds.includes(id)?'Equipped':'View technique'}</button>)}
        </div>
        <p className="mt-1 text-xs text-[#C6BCB0]">Uses all four starter capacity slots. Only activates in a coordinated lob context, not every point.</p>
      </details>
    </section>
  </section>;
}
