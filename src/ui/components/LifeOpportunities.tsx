import { useGameStore } from '../../application/store/gameStore';
import { formatCashCents } from '../../core/economy/ledger';
import { currentLifeEvent, lifeEventMessage, lifeJournal, lifeOptionPreview } from '../../core/story/lifeEvents';
export function LifeOpportunities() {
  const state=useGameStore(s=>s.state);
  const choose=useGameStore(s=>s.cmdChooseLifeEvent);
  const locked=useGameStore(s=>s.careerMatchSaving||s.futureSchemaLocked||s.multiTabConflict);
  const event=currentLifeEvent(state);
  const journal=lifeJournal(state);
  const idle=!state.activeActivity&&!state.activityQueue.length;
  if(!event&&!journal.length)return null;
  return <div className="mx-3 mb-3 flex flex-col gap-2">
    {event&&idle&&<details data-testid="life-opportunity" className="rounded-xl padel-panel border p-3">
      <summary className="min-h-[44px] cursor-pointer text-sm font-semibold text-[var(--padel-paper)]"><span className="text-[var(--padel-sand)]">Club message</span> · {event.title}</summary>
      <p className="text-xs text-[#C6BCB0] mb-2">{lifeEventMessage(state,event)}</p>
      <div className="flex flex-col gap-1.5">{event.options.map(option=>{
        const p=lifeOptionPreview(state,option);
        return <button key={option.id} type="button" data-testid={'life-choice-'+option.id} disabled={locked||!p.check.allowed}
          onClick={()=>choose(event.id,option.id)} className="min-h-[44px] p-2 rounded-lg padel-control text-left disabled:opacity-50">
          <span className="block font-semibold text-sm">{option.label}</span>
          <span className="block text-xs text-[#C6BCB0]">{p.durationSec}s · {p.expectedPayCents?formatCashCents(p.expectedPayCents)+' expected pay':p.costCents?'Cost '+formatCashCents(p.costCents):'Free'} · {p.description}</span>
          {!p.check.allowed&&<span className="block text-xs text-[#E37A74]">{p.check.reason}</span>}
        </button>;
      })}<button type="button" data-testid="life-choice-pass" disabled={locked} onClick={()=>choose(event.id,'pass')} className="min-h-[44px] text-xs text-[#C6BCB0]">Choose my own plan instead</button></div>
      <p className="text-xs text-[var(--padel-muted)]">Optional. No extra rewards for accepting a message.</p>
    </details>}
    {journal.length>0&&<details data-testid="life-journal" className="rounded-xl padel-inset border px-3 py-2">
      <summary className="min-h-[44px] flex items-center cursor-pointer text-xs font-semibold">Career journal ({journal.length})</summary>
      {journal.map(entry=><div key={entry.id} data-testid={'journal-'+entry.id} className="border-t border-[var(--padel-line)]/25 py-2 text-xs"><strong>{entry.title}</strong><p className="text-[var(--padel-muted)]">{entry.label}</p></div>)}
    </details>}
  </div>;
}
