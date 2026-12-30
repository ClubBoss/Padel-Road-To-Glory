import { formatCashCents } from '../../core/economy/ledger';
import './nextHome.css';
import { useState } from 'react';
import { ArrowLeft, Check, Clock3, Crosshair, Dumbbell, Footprints, HeartPulse, Monitor, type LucideIcon } from 'lucide-react';
import { movePrice, tierCap, TRACKS, type Track } from '../incrementalV02/economy';
import { nextGymStep } from './homeStep';
import { configOf, moveQuote, trackLevel, type IncOp, type IncState } from '../incrementalV02/state';
import type { DeltaState } from '../w19/deltaEngine';
import { homeEvolution } from '../waveX2/HomeEvolution';
import type { Spend } from './view';

const PART: Readonly<Record<Track, readonly [LucideIcon, string]>> = { power: [Dumbbell, 'Power'], agility: [Footprints, 'Agility'], control: [Crosshair, 'Control'], endurance: [HeartPulse, 'Stamina'], computer: [Monitor, 'Clips'] };
const dollars = (cents: number) => `$${Math.ceil(cents / 100).toLocaleString('en-US')}`;

/**
 * The home that comes next: how it looks, what it brings and the one step toward it. The price is the one Invest shows;
 * the steps are the trainers' own purchases and the move itself. English only for now.
 */
export function NextHome({ noir = false, state, inc, spend, act, disabled = false, onBack }: { noir?: boolean; state: DeltaState; inc: IncState; spend: Spend; act?: (op: IncOp) => unknown; disabled?: boolean; onBack: () => void }) {
  const [busy, setBusy] = useState(false), [failed, setFailed] = useState(false);
  const c = configOf(inc), tier = inc.tier + 1, home = homeEvolution(tier, c.maxTiers, false, true), cash = state.athlete.economy.cashCents, cap = tierCap(c, inc.tier);
  const move = moveQuote(inc), plan = move === null ? nextGymStep(inc, cash) : null, shut = disabled || busy || !act || Boolean(state.draft);
  if (!home) return null;
  /** The same level numbers as in the home gym: they go on from home to home. */
  const amount = noir ? formatCashCents : dollars;
  const goal = trackLevel(inc, 'power') - inc.local.power + cap;
  const pay = async (ops: readonly IncOp[], movedFrom?: HTMLDialogElement | null) => {
    setBusy(true); setFailed(false);
    try {
      for (const op of ops) if (!await act!(op)) { setFailed(true); return; }
      if (movedFrom?.open) { onBack(); movedFrom.close(); }
    } catch { setFailed(true); } finally { setBusy(false); }
  };
  const stations = <ul>{TRACKS.map(track => { const [Icon, name] = PART[track], have = inc.local[track], done = have >= cap;
        return <li key={track} data-done={done || undefined} aria-label={`${name}: level ${trackLevel(inc, track)} of ${goal}`}><Icon size={20} aria-hidden="true" /><small>{name}</small>
          <span className="cw-next-bar" aria-hidden="true"><i style={{ width: `${Math.min(100, have / cap * 100)}%` }} /></span><b className="x2-num">{done ? <Check size={15} strokeWidth={3} aria-hidden="true" /> : trackLevel(inc, track)}</b></li>; })}</ul>;
  const training = TRACKS.reduce((sum, t) => sum + Math.min(cap,inc.local[t]),0), total=cap*TRACKS.length;
  const moveCost=movePrice(c,inc.tier), allRemaining=spend.cents, shortfall=Math.max(0,allRemaining-cash);
  const fund=plan&&'cost' in plan?plan:undefined;
  const donePct = Math.min(100, (training / Math.max(1, total)) * 100);
  const stepPct = fund ? Math.min(100 - donePct, (fund.levels / Math.max(1, total)) * 100) : 0;
  const givesCopy = noir && spend.gives[0] === 'Opens the next trainer levels.' ? 'Unlocks higher trainer and clip levels.' : spend.gives[0];
  return <section className="cw-next-home" data-noir={noir || undefined} data-testid="cw-next-home">
    <button type="button" className="cw-next-back" data-testid="cw-next-home-back" autoFocus onClick={onBack}><ArrowLeft size={18} aria-hidden="true" />All investments</button>
    <figure><img src={home.plate.src} alt="" decoding="async" /><figcaption><small>Home {tier + 1} of {c.maxTiers}</small><strong>{home.name}</strong></figcaption></figure>
    <p className="cw-next-gives">{givesCopy}</p>
    <div className="cw-next-need">{noir ? <><div className="cw-next-milestone"><span>{move === null ? `All 5 stations to Lv ${goal}` : 'Home gym ready'}</span><b className="x2-num">{training} of {total} <small>upgrades</small></b></div>
        <div className="cw-next-track" role="progressbar" aria-label="Home gym upgrades toward the move" aria-valuemin={0} aria-valuemax={total} aria-valuenow={training} aria-valuetext={`${training} of ${total} completed${fund ? `; gold shows ${fund.levels} more after funding` : ""}`}>
          <i className="cw-next-track-done" style={{ width: `${donePct}%` }} />
          {stepPct > 0 && <i className="cw-next-track-step" style={{ left: `${donePct}%`, width: `${stepPct}%` }} />}
        </div>
        <p className="cw-next-progress-detail" data-testid="cw-next-summary-budget"><span>{shortfall ? `${amount(shortfall)} still to save to move in` : 'Enough cash to move in'}</span><small className="x2-num">{move === null ? `Total ${amount(allRemaining)}` : `Move ${amount(move)}`}</small></p></> :
      <><h3>{move === null ? `First bring your home gym to level ${goal}` : 'Your home gym is ready'}</h3>{stations}</>}</div>
    {move !== null ? <button type="button" className="x2-cta is-block" data-testid="cw-next-home-move" disabled={shut || move > cash} onClick={e => void pay([{ op: 'move' }], noir ? e.currentTarget.closest('dialog') : null)}>{move > cash ? `Save ${amount(move - cash)} more` : `Move in · ${amount(move)}`}</button>
      : plan && 'cost' in plan ? <button type="button" className="x2-cta is-block" data-testid="cw-next-home-fund" disabled={shut} onClick={() => void pay(plan.ops)}>{busy ? 'Paying…' : `Fund ${plan.levels} gym level${plan.levels===1?'':'s'} · ${amount(plan.cost)}`}</button>
        : <button type="button" className="x2-cta is-block" disabled>{plan && 'short' in plan ? `Save ${amount(plan.short)} more` : 'Gym unavailable'}</button>}
    {noir && fund && <div className="cw-next-receipt" data-testid="cw-next-after">
      <p className="cw-next-after">After this: <b>{training+fund.levels} of {total}</b> upgrades · <b>{amount(cash-fund.cost)}</b> cash left</p>
      <p className="cw-next-choice">Gold previews your purchase. Or save {amount(cash)}.</p>
    </div>}
    {noir && !fund && plan && 'short' in plan && <p className="cw-next-after">Next station level costs {amount(cash+plan.short)} (you have {amount(cash)}).</p>}
    {!noir && <p className="cw-next-left"><Clock3 size={15} aria-hidden="true" /><span>{move === null ? `${amount(spend.cents)} left to pay in all` : `Price ${amount(move)}`}{spend.after && cash < spend.cents ? `, ${spend.after[0].replace(/^A/, 'a')}` : ''}.{!noir && ' Nothing you have bought is lost.'}</span></p>}
    {noir && <details className="cw-next-breakdown"><summary>Gym breakdown · 5 stations</summary>{stations}
      <div className="cw-next-cost-ledger">
        <span>Cash on hand <b>{amount(cash)}</b></span>
        <span>Move cost <b>{amount(moveCost ?? 0)}</b></span>
        {move===null && <span>Remaining upgrades + move <b>{amount(allRemaining)}</b></span>}
      </div>
      {fund && <p className="cw-next-after">This purchase: {fund.ops.flatMap(op=>op.op==='buy' ? [`${PART[op.track][1]} +${op.count}`] : []).join(' · ')}</p>}
      {spend.after && shortfall>0 && <p className="cw-next-after">{spend.after[0]} to fund the rest (estimate).</p>}
    </details>}
    {failed && <p role="status" className="x2-small">Stopped here. What was already paid is kept.</p>}
  </section>;
}
