import {useGameStore} from '../../application/store/gameStore';
import {PARTNERS_CATALOG} from '../../content/catalogs/gameCatalog';
import {formatCashCents} from '../../core/economy/ledger';
import {cupBlocker,cupEntryAvailable,cupFinished,cupQualified,cupRival,cupName,cupPrize,cupRoundCount,cupRoundName,eliteQualified,type CupReceipt} from '../../core/match/regionalCup';
import type {MatchPlan} from '../../core/match/rallyTrace';
export function RegionalCup({plan,onReplay}:{plan:MatchPlan;onReplay:(r:CupReceipt)=>void}){
 const s=useGameStore(x=>x.state),enter=useGameStore(x=>x.cmdEnterCup),play=useGameStore(x=>x.cmdPlayCup),selectPartner=useGameStore(x=>x.cmdSelectPartner);
 const locked=useGameStore(x=>x.careerMatchSaving||x.futureSchemaLocked||x.multiTabConflict);
 const p=s.story.cup,e=p?.latest,qualified=cupQualified(s),available=cupEntryAvailable(s);
 if(s.league.totalPlayed<3)return null;
 const elite=eliteQualified(s),regionalTitles=(p?.titles??0)-(p?.eliteTitles??0);
 return <details data-testid="regional-cup" className="rounded-xl border border-[#E8A449]/30 bg-[#211D29] px-3 py-2">
 <summary className="min-h-[44px] flex items-center cursor-pointer font-bold text-sm">Knockout cups {p?' · '+p.titles+' titles':''}</summary>
 {!qualified?<p className="text-xs text-[#C6BCB0]">Regional Cup: 2 completed league seasons and 3 league wins. {Math.min(2,Math.floor(s.league.totalPlayed/3))}/2 seasons · {Math.min(3,s.league.totalWins)}/3 wins.</p>:<p className="text-xs text-[#C6BCB0]">Free entry. One cup per completed league season. Register a partner, then win every round to claim the title.</p>}
 {qualified&&<p className="mt-1 text-xs text-[#E8A449]">Champions Cup: {Math.min(4,Math.floor(s.league.totalPlayed/3))}/4 seasons · {Math.min(7,s.league.totalWins)}/7 wins · {Math.min(1,regionalTitles)}/1 regional title.</p>}
 {e&&<div data-testid="cup-bracket" className="mt-2 flex flex-col gap-2">
 <p className="text-xs text-[#E8A449]">{cupName(e.tier)} · Edition {e.season} · {cupFinished(e)?e.results.at(-1)?.match.winner==='player_pair'?'Champion':'Eliminated':'In progress'}</p>
 {e.partnerId&&<p className="text-xs">Registered partner: {PARTNERS_CATALOG[e.partnerId]?.name}</p>}
 <div className="grid grid-cols-1 gap-1.5 text-xs">{Array.from({length:cupRoundCount(e.tier)},(_,i)=>{
 const result=e.results[i],reached=i<=e.results.length&&!e.results.slice(0,i).some(r=>r.match.winner==='opponent_pair');
 return <div key={i} className="rounded-lg bg-[#141826] p-2"><strong>{cupRoundName(e.tier,i)}</strong><span className="block">{reached||result?'Your pair vs '+cupRival(e,i).name:'Not reached'}</span>{result?<span>{result.match.finalScore.gamesPlayer}-{result.match.finalScore.gamesOpponent} · {result.match.winner==='player_pair'?'Won':'Lost'}</span>:reached?<span className="text-[#B5ABA0]">Pending</span>:null}</div>;
 })}</div>
 <p className="text-xs text-[#B5ABA0]">Other-pair advances are determined by the seeded draw. Your rounds use the match engine.</p>
 {!cupFinished(e)&&<><p className="text-xs">Next: {cupRival(e).name} · {plan.replaceAll('_',' ')}</p><button type="button" data-testid="play-cup-round" disabled={locked||Boolean(cupBlocker(s))} className="min-h-[44px] rounded-lg bg-[#E8A449] text-[#14131A] font-bold text-sm disabled:opacity-50" onClick={async()=>{const r=await play(e.season,e.results.length,plan);if(r)onReplay(r);}}>Play {cupRoundName(e.tier,e.results.length).toLowerCase()}</button>{cupBlocker(s)&&<p className="text-xs text-[#E8A449]">{cupBlocker(s)}</p>}
 {e.partnerId&&e.partnerId!==s.selectedPartnerId&&<button type="button" data-testid="restore-cup-partner" disabled={locked} className="min-h-[44px] rounded-lg bg-[#29243C] text-xs" onClick={()=>selectPartner(e.partnerId!)}>Restore cup partner</button>}</>}
 {e.results.map(r=><button key={r.round} data-testid={'replay-cup-'+r.round} type="button" className="min-h-[44px] rounded-lg bg-[#29243C] text-xs" onClick={()=>onReplay(r)}>Replay {cupRoundName(e.tier,r.round).toLowerCase()}</button>)}
 </div>}
 {available&&<div className="mt-2 flex flex-col gap-2"><button data-testid="enter-cup" type="button" disabled={locked} onClick={()=>enter('regional')} className="w-full min-h-[44px] rounded-lg bg-[#62BF94] font-bold text-[#14131A] text-sm">Regional Cup · 4 pairs · {formatCashCents(cupPrize())}</button>
 {elite&&<button data-testid="enter-elite-cup" type="button" disabled={locked} onClick={()=>enter('elite')} className="w-full min-h-[44px] rounded-lg bg-[#E8A449] font-bold text-[#14131A] text-sm">Champions Cup · 8 pairs · {formatCashCents(cupPrize('elite'))}</button>}</div>}
 </details>;
}
