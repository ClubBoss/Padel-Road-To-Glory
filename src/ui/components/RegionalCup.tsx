import {useGameStore} from '../../application/store/gameStore';
import {cupBlocker,cupEntryAvailable,cupFinished,cupQualified,cupRival,type CupReceipt} from '../../core/match/regionalCup';
import type {MatchPlan} from '../../core/match/rallyTrace';
export function RegionalCup({plan,onReplay}:{plan:MatchPlan;onReplay:(r:CupReceipt)=>void}){
 const s=useGameStore(x=>x.state),enter=useGameStore(x=>x.cmdEnterCup),play=useGameStore(x=>x.cmdPlayCup);
 const locked=useGameStore(x=>x.careerMatchSaving||x.futureSchemaLocked||x.multiTabConflict);
 const p=s.story.cup,e=p?.latest,qualified=cupQualified(s),available=cupEntryAvailable(s);
 if(s.league.totalPlayed<3)return null;
 return <details data-testid="regional-cup" className="rounded-xl border border-[#E8A449]/30 bg-[#211D29] px-3 py-2">
 <summary className="min-h-[44px] flex items-center cursor-pointer font-bold text-sm">Regional Cup {p?' · '+p.titles+' titles':''}</summary>
 {!qualified?<p className="text-xs text-[#C6BCB0]">Qualify with 2 completed league seasons and 3 league wins. {Math.min(2,Math.floor(s.league.totalPlayed/3))}/2 seasons · {Math.min(3,s.league.totalWins)}/3 wins.</p>:<p className="text-xs text-[#C6BCB0]">Four pairs. Two knockout rounds. Free entry, $90 for the champion. One edition per completed league season.</p>}
 {e&&<div data-testid="cup-bracket" className="mt-2 flex flex-col gap-2">
 <p className="text-xs text-[#E8A449]">Edition {e.season} · {cupFinished(e)?e.results.at(-1)?.match.winner==='player_pair'?'Champion':'Eliminated':'In progress'}</p>
 <div className="grid grid-cols-2 gap-2 text-xs"><div className="rounded-lg bg-[#141826] p-2">Semifinal<br/>Your pair vs Jade & Rui<br/>{e.results[0]?e.results[0].match.finalScore.gamesPlayer+'-'+e.results[0].match.finalScore.gamesOpponent:'Pending'}</div><div className="rounded-lg bg-[#141826] p-2">Other semifinal<br/>Tess & Omar vs Eva & Ben<br/>Advances: {e.finalist===0?'Tess & Omar':'Eva & Ben'}</div></div>
 {e.results[0]?.match.winner==='player_pair'&&<div className="rounded-lg bg-[#141826] p-2 text-xs">Final: Your pair vs {e.finalist===0?'Tess & Omar':'Eva & Ben'} · {e.results[1]?e.results[1].match.finalScore.gamesPlayer+'-'+e.results[1].match.finalScore.gamesOpponent:'Pending'}</div>}
 {!cupFinished(e)&&<><p className="text-xs">Next: {cupRival(e).name} · {plan.replaceAll('_',' ')}</p><button type="button" data-testid="play-cup-round" disabled={locked||Boolean(cupBlocker(s))} className="min-h-[44px] rounded-lg bg-[#E8A449] text-[#14131A] font-bold text-sm disabled:opacity-50" onClick={async()=>{const r=await play(e.season,e.results.length,plan);if(r)onReplay(r);}}>Play {e.results.length===0?'semifinal':'final'}</button>{cupBlocker(s)&&<p className="text-xs text-[#E8A449]">{cupBlocker(s)}</p>}</>}
 {e.results.map(r=><button key={r.round} data-testid={'replay-cup-'+r.round} type="button" className="min-h-[44px] rounded-lg bg-[#29243C] text-xs" onClick={()=>onReplay(r)}>Replay {r.round===0?'semifinal':'final'}</button>)}
 </div>}
 {available&&<button data-testid="enter-cup" type="button" disabled={locked} onClick={enter} className="mt-2 w-full min-h-[44px] rounded-lg bg-[#62BF94] font-bold text-[#14131A] text-sm">Enter regional cup</button>}
 </details>;
}
