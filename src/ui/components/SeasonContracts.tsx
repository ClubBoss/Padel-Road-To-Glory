import {useGameStore} from '../../application/store/gameStore';
import {formatCashCents} from '../../core/economy/ledger';
import {contractOfferAvailable,contractStatus,SEASON_CONTRACTS} from '../../core/progression/seasonContracts';
export function SeasonContracts(){
  const state=useGameStore(s=>s.state);
  const sign=useGameStore(s=>s.cmdSignSeasonContract);
  const locked=useGameStore(s=>s.careerMatchSaving||s.futureSchemaLocked||s.multiTabConflict);
  const offer=contractOfferAvailable(state),status=contractStatus(state),last=state.story.contracts?.last;
  if(!offer&&!status&&!last)return null;
  return <details data-testid="season-contracts" className="rounded-xl bg-[#1C1929] border border-[#E8A449]/25 px-3 py-2">
    <summary className="min-h-[44px] flex items-center gap-2 text-sm font-bold cursor-pointer">{status?'Active season contract':offer?'Season invitations':'Previous contract'}{offer&&<span className="text-xs text-[#E8A449]">Optional</span>}</summary>
    {status&&<div data-testid="active-contract" className="text-xs flex flex-col gap-1"><strong className="text-sm">{status.definition.name}</strong><p>{status.definition.description}</p><p>{status.played}/3 fixtures · {status.wins} wins · {status.training} training sessions</p><p className="text-[#62BF94]">{formatCashCents(status.definition.cashCents)} if completed</p></div>}
    {offer&&<div className="flex flex-col gap-2"><p className="text-xs text-[#C6BCB0]">Pick one optional deal before your first fixture. No entry cost or failure penalty. You can play without signing.</p>{SEASON_CONTRACTS.map(c=><button key={c.id} data-testid={'contract-'+c.id} type="button" disabled={locked} onClick={()=>sign(c.id)} className="min-h-[44px] p-2 text-left rounded-lg bg-[#29243C] disabled:opacity-50"><span className="flex justify-between gap-2 text-sm font-bold">{c.name}<span className="text-[#62BF94]">{formatCashCents(c.cashCents)}</span></span><span className="text-xs text-[#C6BCB0]">{c.description}</span></button>)}</div>}
    {last&&<p data-testid="last-contract" className="text-xs mt-2 text-[#B5ABA0]">Season {last.season}: {last.cashCents?'Paid '+formatCashCents(last.cashCents):'Target not met. No penalty.'}</p>}
  </details>;
}
