import { expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createInitialLedger } from '../../core/economy/ledger';
import { wrapCandidate } from '../liveSettlement/candidateSave';
import { createArchiveCareer } from '../v10g/sportFirst';
import { advanceDevelopment, HOME_MS, startHomeProgram } from '../v10c/development';
import { moveQuote, act, homeRankProject, configOf, investedCents, INC_VERSION_V2, incCurve, reconcile } from './state';
import type { IncSave } from './extension';
import { TRACKS, tierCap } from './economy';
import { IncHomePanel } from './IncHomePanel';
import { confirmedBankReview, planBankInvestment, recentCollectedRankProject } from './bankInvestment';
import { fundedBankReviewSection, openFundedBankReview } from './fundedBankReview';

const date=1_800_000_000_000;
const v2Ledger=(cents: number)=>({...createInitialLedger(cents,2),incAuthority:{spentCents:0,refundedCents:0}} as const);
function prepared(cashCents=1900, bankCents=200, power=3) {
  const career=createArchiveCareer(date,'sport-stable');
  const delta={...career,matchSeq:2,athlete:{...career.athlete,axes:{power,agility:0,control:0},
    economy:v2Ledger(cashCents)}};
  const host = reconcile(wrapCandidate(delta) as IncSave,'phase2-200',INC_VERSION_V2);
  return {...host,inc:{...host.inc!,bankCents}};
}
function panel(h: NonNullable<ReturnType<typeof prepared>>, extra: Partial<Parameters<typeof IncHomePanel>[0]> = {}) {
  const act=vi.fn();
  const html=renderToStaticMarkup(<IncHomePanel prop={{inc:h.inc,cashCents:h.delta.athlete.economy.cashCents,act,
    curve:incCurve(configOf(h.inc),h.inc)}} state={h.delta} clubhouse lifestyleB ru={false} disabled={false} t={(en,ru)=>extra.ru?ru:en} {...extra}/>);
  expect(act).not.toHaveBeenCalled();
  return html;
}
const bankPlan='data-testid="inc2-bank-investment"';

it('links money already in the bank to a genuinely shorter Power training plan for an otherwise unaffordable trainer',()=>{
  const host=prepared();
  const html=panel(host);
  expect(html).toContain(bankPlan);
  expect(html).toContain('Power trainer · $20');
  expect(html).toContain('3 → 2 short drills to next rank');
  expect(html).toContain('Collect only. Buying is separate.');
  expect(panel(host,{ru:true})).toContain('Покупка отдельно.');
  expect(html.split('data-testid="inc2-collect"').length).toBe(2);
  expect(html).toMatch(/data-testid="inc2-buy-power" disabled/);
});

it('gives a genuinely funded Move-ready home precedence over trainers, without weakening the cash price',()=>{
  const h=prepared(), cfg=configOf(h.inc), cap=tierCap(cfg,h.inc.tier);
  const local={power:cap,agility:cap,control:cap,endurance:cap,computer:cap};
  const price=moveQuote({...h.inc,local})!;
  expect(price).toBeGreaterThan(2000);
  const ready=TRACKS.reduce((state,track)=>act(state,{op:'buy',track,count:'max'},INC_VERSION_V2)!,
    prepared(investedCents(cfg,h.inc.tier,local)+price-100));
  expect(panel(ready)).toContain(bankPlan);
  expect(panel(ready)).toContain('Shared Flat');
  expect(panel(ready)).toMatch(/data-testid="inc2-move" disabled/);
  expect(panel(ready)).toContain('Trainer and Computer yields stay the same');
  const plan=planBankInvestment(ready.inc,ready.delta,incCurve(configOf(ready.inc),ready.inc))!;
  expect(plan.kind).toBe('move');
  const collected=act(ready,{op:'collect'},INC_VERSION_V2)!;
  expect(fundedBankReviewSection(plan,collected.inc,collected.delta)).toBe('inc2-move-row');
  expect(collected.inc.tier).toBe(ready.inc.tier);
  expect(collected.delta.athlete.economy.cashCents).toBe(price+100);
});

it('keeps conventional actions when not opted in, already affordable, still short, tied or busy',()=>{
  const h=prepared();
  for(const html of [
    panel(h,{lifestyleB:false}), panel(h,{clubhouse:false}),panel(h,{disabled:true}),
    panel(h,{earthActive:true}),panel(prepared(2000)),panel(prepared(1700)),panel(prepared(1900,200,0)),
    panel({...h,delta:startHomeProgram(h.delta,'control')}),
  ]) expect(html).not.toContain(bankPlan);
});

it('preserves existing economic action ordering: Collect credits only; later Buy debits exactly once',()=>{
  const h=prepared();
  const offer=planBankInvestment(h.inc,h.delta,incCurve(configOf(h.inc),h.inc))!;
  expect(confirmedBankReview(offer,h.inc,h.delta)).toBeUndefined();
  expect(act(h,{op:'buy',track:'power',count:1},INC_VERSION_V2)).toBeNull();
  const collected=act(h,{op:'collect'},INC_VERSION_V2)!;
  expect(collected?.delta.athlete.economy.cashCents).toBe(2100);
  expect(collected.inc.local.power).toBe(0);
  expect(collected.inc.last).toEqual({kind:'collect',cents:200});
  expect(collected.delta.development!.home).toBeNull();
  expect(confirmedBankReview(offer,collected.inc,collected.delta)).toBe('inc2-buy-power');
  expect(confirmedBankReview(offer,collected.inc,{...collected.delta,matchSeq:3})).toBeUndefined();
  expect(confirmedBankReview(offer,collected.inc,{...collected.delta,txSeq:collected.delta.txSeq+1})).toBeUndefined();
  const bought=act(collected,{op:'buy',track:'power',count:1},INC_VERSION_V2)!;
  expect(bought.delta.athlete.economy.cashCents).toBe(100);
  expect(bought.inc.local.power).toBe(1);
  expect(bought.delta.development).toEqual(h.delta.development);
  expect(confirmedBankReview(offer,bought.inc,bought.delta)).toBeUndefined();
});

it('composes an existing one-level trainer purchase with two real short drills versus three on the reserve branch',()=>{
  // Synthetic matched wallet/rank fixture, not a played or earned-career witness.
  const h=prepared(2100,0);
  const plan=homeRankProject(h.delta,h.inc,'power')!;
  expect(plan).toMatchObject({rank:3,remaining:25,cash:2100,cost:2000,keep:3,invest:2});
  const review={rival:'Nora & Sam',open:vi.fn()};
  const html=panel(h,{rankProjectReview:review});
  expect(html).toContain('Keep Cash · 3 drills');
  expect(html).toContain('2 drills');
  expect(panel(h)).not.toContain('inc2-rank-project');
  expect(panel(h,{rankProjectReview:review,disabled:true})).not.toContain('inc2-rank-project');
  expect(review.open).not.toHaveBeenCalled();

  const op={op:'buy',track:'power',count:1,rankProject:plan} as const;
  const bought=act(h,op,INC_VERSION_V2)!;
  expect(bought.delta.athlete.economy.cashCents).toBe(100);
  expect(bought.delta.txSeq).toBe(h.delta.txSeq+1);
  expect(act(bought,op,INC_VERSION_V2)).toBeNull();
  expect(act({...h,delta:{...h.delta,matchSeq:3}},op,INC_VERSION_V2)).toBeNull();
  expect(act(h,{...op,count:2},INC_VERSION_V2)).toBeNull();
  expect(homeRankProject(prepared(1999,0).delta,h.inc,'power')).toBeUndefined();
  const runs=(host:typeof h,count:number)=>{
    let delta=host.delta;
    const progression=incCurve(configOf(host.inc),host.inc);
    for(let index=0;index<count;index++){
      expect(delta.athlete.axes.power).toBe(3);
      const active = startHomeProgram(delta,'power');
      expect(active.development?.home?.remainingMs).toBe(HOME_MS);
      delta=advanceDevelopment(active,HOME_MS,false,progression);
    }
    expect(delta.athlete.axes.power).toBe(4);
    expect(delta.development?.home).toBeNull();
    expect(delta.draft).toBeNull();
    expect(delta.matchSeq).toBe(h.delta.matchSeq);
    return delta;
  };
  expect(runs(h,3).athlete.economy.cashCents).toBe(2100);
  expect(runs(bought,2).athlete.economy.cashCents).toBe(100);
});

it('offers a specific spend or reserve choice only from the last saved collect transaction', () => {
  const before=prepared();
  const collected=act(before,{op:'collect'},INC_VERSION_V2)!;
  const funded=recentCollectedRankProject(collected.inc,collected.delta)!;
  expect(funded.cents).toBe(200);
  expect(funded.project).toMatchObject({cash:2100,cost:2000,track:'power',keep:3,invest:2});
  const op={op:'buy',track:funded.project.track,count:1,rankProject:funded.project} as const;
  expect(recentCollectedRankProject(before.inc,before.delta)).toBeUndefined();
  expect(recentCollectedRankProject(collected.inc,{...collected.delta,txSeq:collected.delta.txSeq+1})).toBeUndefined();
  expect(recentCollectedRankProject({...collected.inc,last:{kind:'match',fans:4}},collected.delta)).toBeUndefined();
  expect(recentCollectedRankProject(collected.inc,startHomeProgram(collected.delta,'control'))).toBeUndefined();
  const purchase=act(collected,op,INC_VERSION_V2)!;
  expect(purchase.delta.athlete.economy.cashCents).toBe(100);
  expect(purchase.inc.local.power).toBe(1);
  expect(recentCollectedRankProject(purchase.inc,purchase.delta)).toBeUndefined();
  expect(act(purchase,op,INC_VERSION_V2)).toBeNull();

  const current = {...collected, inc:{...collected.inc,last:{kind:'collect' as const,cents:50}}};
  expect(recentCollectedRankProject(current.inc,current.delta)).toBeUndefined(); // it was affordable before
});

it('shows one combined rank choice on the challenger and never shows spending before collection', () => {
  vi.stubGlobal('location',{pathname:'/playtest',hostname:'127.0.0.1',search:'?rpgLive1=1&rpgDepth1=1&staminaCareer1=1&careerMastery1=1'});
  try {
    const before=prepared();
    const collected=act(before,{op:'collect'},INC_VERSION_V2)!;
    const proof='data-testid="inc2-collected-rank-project"';
    const review={rival:'Nora & Sam',open:vi.fn()};
    expect(panel(before)).not.toContain(proof);
    expect(panel(collected,{earthActive:true})).not.toContain(proof);
    expect(panel(collected,{lifestyleB:false})).not.toContain(proof);
    expect(panel(collected,{ru:true})).toContain('Покупки ещё не было.');
    const html=panel(collected,{rankProjectReview:review});
    expect(html.match(/data-testid="inc2-rank-project"/g)).toHaveLength(1);
    expect(html).toContain(proof);
    expect(html).toContain('Keep Cash · 3 drills');
    expect(html).toContain('Buy one level for $20 · 2 drills');
    expect(html).toContain('After buying: $1 Cash left');
    expect(panel(collected)).toContain('You can play without training or buying.');
    expect(review.open).not.toHaveBeenCalled();
  } finally { vi.unstubAllGlobals(); }
});


it('only opens a non-spending section for the exact collected receipt and expires it on a different action', () => {
  const h=prepared();
  const offer=planBankInvestment(h.inc,h.delta,incCurve(configOf(h.inc),h.inc))!;
  expect(fundedBankReviewSection(offer,h.inc,h.delta)).toBeUndefined();
  const collected=act(h,{op:'collect'},INC_VERSION_V2)!;
  const review=fundedBankReviewSection(offer,collected.inc,collected.delta);
  expect(review).toBe('inc2-track-power');
  expect(fundedBankReviewSection({...offer, exactRankReview:true} as typeof offer,collected.inc,collected.delta)).toBeUndefined();
  const bought=act(collected,{op:'buy',track:'power',count:1},INC_VERSION_V2)!;
  expect(fundedBankReviewSection(offer,bought.inc,bought.delta)).toBeUndefined();
  expect(fundedBankReviewSection(offer,collected.inc,{...collected.delta,matchSeq:3})).toBeUndefined();

  const details={open:false};
  const scrollIntoView=vi.fn(),focus=vi.fn(),purchase=vi.fn();
  const region={closest:vi.fn(()=>details),scrollIntoView,focus};
  const querySelector=vi.fn((selector:string)=>selector.includes('inc2-buy') ? {click:purchase} : region);
  openFundedBankReview({querySelector} as unknown as HTMLElement,review!,true);
  expect(querySelector).toHaveBeenCalledExactlyOnceWith('[data-testid="inc2-track-power"]');
  expect(details.open).toBe(true);
  expect(scrollIntoView).toHaveBeenCalledOnce();
  expect(focus).toHaveBeenCalledWith({preventScroll:true});
  expect(purchase).not.toHaveBeenCalled();
});

it('provides keyboard landmarks without putting trainer/move containers in the regular tab sequence',()=>{
  const html=panel(prepared());
  expect(html).toMatch(/<li[^>]*data-testid="inc2-track-power"[^>]*tabindex="-1"/i);
  expect(html).toMatch(/data-testid="inc2-move-row"[^>]*tabindex="-1"/i);
  expect(html).not.toContain('inc2-funded-bank-review');
});
