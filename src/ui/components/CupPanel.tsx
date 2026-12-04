import { useGameStore } from '../../application/store/gameStore';
import { canEnterCup,cupDefinition,cupPlayBlock,cupRival,otherBracketResults,type CupReceipt } from '../../core/match/cup';
import { competitionProgress } from '../../core/match/competitionLadder';
import { canStartActivity } from '../../core/engine';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { formatCashCents } from '../../core/economy/ledger';
import type { MatchPlan } from '../../core/match/rallyTrace';
export function CupPanel({plan,onReplay}:{plan:MatchPlan;onReplay:(receipt:CupReceipt)=>void}){
  const s=useGameStore(x=>x.state),enter=useGameStore(x=>x.cmdEnterCup),play=useGameStore(x=>x.cmdPlayCup),withdraw=useGameStore(x=>x.cmdWithdrawCup),select=useGameStore(x=>x.cmdSelectPartner);
  const start=useGameStore(x=>x.cmdStartActivity),navigate=useGameStore(x=>x.setActiveTab);
  const locked=useGameStore(x=>x.careerMatchSaving||x.futureSchemaLocked||x.multiTabConflict);
  const p=s.story.cups,e=p?.latest,offer=canEnterCup(s),active=e?.status==='active';
  if(!e&&!offer)return null;
  const def=cupDefinition(active?e!.tier:competitionProgress(s).tier.id);
  const block=cupPlayBlock(s);
  const first=e?.results[0],second=e?.results[1];
  const other=e?otherBracketResults(s,e):undefined;
  const bracketDef=e?cupDefinition(e.tier):def;
  return <details data-testid="cup-panel" className="rounded-xl bg-[#1C1929] border border-[#E8A449]/30 px-3 py-2">
    <summary className="min-h-[44px] flex items-center gap-2 text-sm font-bold cursor-pointer">{active?bracketDef.name:'Cup tournaments'}<span className="ml-auto text-xs text-[#E8A449]">{p?.titles??0} titles</span></summary>
    {offer&&<div className="rounded-lg bg-[#141826] p-2 text-xs flex flex-col gap-2"><strong className="text-sm">{def.name}</strong><p>Four pairs, two knockout rounds. Free entry once per completed league season. Champion {formatCashCents(def.prize)}, runner-up {formatCashCents(def.runnerUp)}. Your current partner is registered.</p><button type="button" data-testid="enter-cup" disabled={locked} onClick={enter} className="min-h-[44px] bg-[#E8A449] rounded-lg text-[#14131A] font-bold disabled:opacity-50">Enter cup</button></div>}
    {e&&<div className="mt-2 flex flex-col gap-2" data-testid="cup-bracket">
      <p className="text-xs text-[#C6BCB0]">{bracketDef.name} · Season {e.season} · {PARTNERS_CATALOG[e.partnerId]?.name}</p>
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="bg-[#13111B] rounded-lg p-2"><strong>Semifinal A</strong><p>Your pair</p><p>{cupRival(e,0).name}</p><p className="text-[#62BF94]">{first?(first.match.finalScore.gamesPlayer+'-'+first.match.finalScore.gamesOpponent):'Awaiting match'}</p></div>
        <div className="bg-[#13111B] rounded-lg p-2"><strong>Semifinal B</strong><p>Eva &amp; Max</p><p>Luca &amp; Zoe</p><p className="text-[#62BF94]">{first?other!.semi+' · '+cupRival(e,1).name+' advances':'Awaiting result'}</p></div>
      </div>
      <div className="rounded-lg bg-[#23352E] p-2 text-xs"><strong>Final</strong><p>{first?((first.match.winner==='player_pair'?'Your pair':cupRival(e,0).name)+' vs '+cupRival(e,1).name):'Semifinal winners'}</p><p>{second?second.match.finalScore.gamesPlayer+'-'+second.match.finalScore.gamesOpponent:e.status==='eliminated'?other!.finalScore+' · '+other!.finalWinner+' wins':'Pending'}</p></div>
      <p data-testid="cup-status" className="text-xs font-bold text-[#E8A449]">{e.status.replaceAll('_',' ')}</p>
      {active&&<><button type="button" data-testid="play-cup-round" disabled={locked||Boolean(block)} onClick={async()=>{const r=await play(e.season,e.results.length,plan);if(r)onReplay(r);}} className="min-h-[44px] bg-[#62BF94] text-[#14131A] font-bold rounded-lg disabled:opacity-50">{e.results.length===0?'Play semifinal':'Play final'}</button>{block&&<p className="text-xs text-[#E8A449]">{block}</p>}{block&&!s.activeActivity&&<div className="flex flex-wrap gap-1">{[{id:'rest_bed_recovery',label:'Rest',needed:s.readiness.energy<25},{id:'eat_pantry_bowl',label:'Eat',needed:s.readiness.nutrition<20},{id:'rest_stretch_walk',label:'Stretch',needed:s.readiness.fatigue>70}].filter(a=>a.needed&&canStartActivity(s,a.id).allowed).map(a=><button key={a.id} type="button" disabled={locked} onClick={()=>{start(a.id);navigate('home');}} className="min-h-[44px] rounded-lg px-3 bg-[#29243C] text-xs">{a.label}</button>)}</div>}{s.selectedPartnerId!==e.partnerId&&<button type="button" disabled={locked} onClick={()=>select(e.partnerId)} className="min-h-[44px] bg-[#29243C] rounded-lg text-xs">Restore registered partner</button>}<button type="button" disabled={locked} onClick={withdraw} className="min-h-[44px] text-xs text-[#C6BCB0]">Withdraw (entry used, no prize)</button></>}
      {e.results.map(r=><button key={r.round} type="button" data-testid={'cup-replay-'+r.round} onClick={()=>onReplay(r)} className="min-h-[44px] rounded-lg bg-[#29243C] text-xs">Replay {r.round===0?'semifinal':'final'}</button>)}
      <p className="text-xs text-[#B5ABA0]">Cup results do not change league rating or season contracts. Other pairs use compact seeded results.</p>
    </div>}
  </details>;
}
