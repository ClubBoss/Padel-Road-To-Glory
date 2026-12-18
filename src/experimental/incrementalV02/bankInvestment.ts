import type { PrimaryAxisId } from '../../core/types';
import { AXES, DEVELOPMENT_CAP, effortProgress, homeEffort, type EffortCurve } from '../v10c/development';
import type { DeltaState } from '../w19/deltaEngine';
import { trainingBonus } from './economy';
import { collectable, contentBlocked, INC_VERSION_V2, moveQuote, quote, trackLevel, trackYield, type IncState } from './state';

type BankTarget = { kind: 'move' } | {
  kind: 'trainer'; track: PrimaryAxisId; level: number; keep: number; invest: number;
};
export type BankInvestment = BankTarget & {
  career: number; seq: number; tx: number; tier: number; cost: number; cash: number; bank: number;
};

export function planBankInvestment(inc: IncState, state: DeltaState, curve?: EffortCurve): BankInvestment | undefined {
  if (inc.version !== INC_VERSION_V2 || state.matchSeq === 0 || state.tour?.active || inc.content ||
      contentBlocked({ delta:state, inc })) return;
  const cash=state.athlete.economy.cashCents, bank=collectable(inc,state);
  if (bank <= 0 || !Number.isSafeInteger(cash + bank)) return;
  const context = {career:state.athlete.createdAtMs,seq:state.matchSeq,tx:state.txSeq,tier:inc.tier,cash,bank};
  const move=moveQuote(inc);
  if (move !== null && move > cash && move <= cash + bank) return { ...context,kind:'move',cost:move };
  if (!state.development || !curve) return;
  const choices=AXES.flatMap(track => {
    if (state.athlete.axes[track] >= DEVELOPMENT_CAP) return [];
    const one=quote(inc,cash + bank,track,1);
    if (one.count !== 1 || one.cost <= cash) return [];
    const {effort,goal}=effortProgress(state,track,curve);
    const base=homeEffort(state,track);
    const sessions=(yieldPermille:number)=>Math.ceil((goal-effort)/(base+trainingBonus(base,yieldPermille)));
    const keep=sessions(trackYield(inc,track)), invest=sessions(one.afterYield);
    return invest < keep && invest > 0
      ? [{ ...context,kind:'trainer' as const,track,level:trackLevel(inc,track),cost:one.cost,keep,invest }]
      : [];
  });
  return choices.sort((a,b)=>(b.keep-b.invest)-(a.keep-a.invest)||a.cost-b.cost)[0];
}

/** Navigation is admitted after the exact authoritative collect, never from a guess. */
export function confirmedBankReview(plan: BankInvestment, inc: IncState, state: DeltaState): string | undefined {
  const cash=state.athlete.economy.cashCents, receipt=inc.last;
  if (inc.version !== INC_VERSION_V2 || state.athlete.createdAtMs !== plan.career || state.matchSeq !== plan.seq ||
      state.txSeq !== plan.tx+1 || inc.tier !== plan.tier || state.tour?.active || inc.content ||
      contentBlocked({delta:state,inc}) || receipt?.kind !== 'collect' || receipt.cents < plan.bank ||
      cash !== plan.cash + receipt.cents || cash < plan.cost) return;
  if (plan.kind === 'move') return moveQuote(inc) === plan.cost ? 'inc2-move' : undefined;
  const one=quote(inc,cash,plan.track,1);
  return trackLevel(inc,plan.track) === plan.level && one.count === 1 && one.cost === plan.cost &&
    state.athlete.axes[plan.track] < DEVELOPMENT_CAP ? `inc2-buy-${plan.track}` : undefined;
}
