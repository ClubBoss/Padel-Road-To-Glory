import { contentFans, globalOrdinal, price, tierCap, TRACKS } from "./economy";
import { formatCashCents } from "../../core/economy/ledger";

import { createInitialLedger, creditCash } from '../../core/economy/ledger';
import { AthleteTrainerBudget } from './AthleteTrainerBudget';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { IncHomePanel } from './IncHomePanel';
import { enableExpandedLedgerOnFreshDelta } from './ledgerMigration';
import { act, INC_VERSION_V2, freshInc, incCurve, configOf, investedCents, moveQuote, trackYield, quote, uniqueMilestones, type IncState } from './state';
import { HomeDrill } from '../waveX2/HomeDrill';
import { initializeDevelopment, startHomeProgram } from '../v10c/development';
import { WaveX2Athlete } from '../waveX2/WaveX2Athlete';

const delta = createArchiveCareer(1000, 'sport-stable');
const inc = freshInc(delta);
const t = (en: string) => en;
const noop = () => {};
const panel = (cashCents: number, block: IncState = inc, earthActive = false) =>
  renderToStaticMarkup(<IncHomePanel prop={{ inc:block, cashCents, act:noop }} state={delta} t={t} ru={false} disabled={false} earthActive={earthActive} />);
it('names the competing investment only when it is affordable now but not after buying', () => {
  expect(panel(2000)).toContain('Postpones: Agility trainer');
  expect(panel(4000)).not.toContain('Postpones');
  expect(panel(20500)).toMatch(/aria-describedby="[^"]*inc2-max-tradeoff-power[^"]*"/);
  expect(panel(20500)).toContain('Max postpones: Agility trainer');
  expect(panel(20500)).toContain('$197.94');
  expect(panel(1999)).toContain('Short by $0.01');
  expect(panel(5000)).toContain('$41.20');
});
it('discloses clip cancellation and blocks new clips during Earth', () => {
  expect(panel(2000, inc, true)).toMatch(/data-testid="inc2-clip" disabled/);
  expect(panel(2000, {...inc,content:{remainingMs:12000}},true)).toContain('Paused · Cancel · no fans');
});
it('shows the credited home effort during a drill, including exact extended rounding', () => {
  const next = act({inc,delta},{op:'buy',track:'power',count:1})!;
  const curve = incCurve(configOf(next.inc),next.inc);
  for (const extended of [false,true]) {
    const state = startHomeProgram(next.delta,'power',extended);
    const html = renderToStaticMarkup(<HomeDrill open state={state} curve={curve} disabled={false} ru={false} t={t}
      onCoach={noop} onClose={noop} onOptions={noop} onStop={noop} onToggle={noop} onTrain={noop} />);
    expect(html).toContain(extended ? '+66 effort on completion' : '+13 effort on completion');
  }
});
it('explains the random draw and duplicate compensation before the purchase in both languages', () => {
  for (const ru of [false,true]) {
    const html = renderToStaticMarkup(<WaveX2Athlete truthUi playtest state={delta} disabled={false} ru={ru} tab="equipment"
      curve={incCurve(configOf(inc),inc)} t={(en, local) => ru ? local : en}
      onTab={noop} onEquip={noop} onBuyCase={noop} onTrainAxis={noop} onToggleHomeProgram={noop} onCancelHomeProgram={noop}
      onStartCoach={noop} onImproveAxis={noop} onSelectSide={noop} onInviteTrial={noop} onSwitchPartner={noop} onChoosePerk={noop}/>);
    expect(html.split('data-testid="wx-buy-case"')[0]).toContain(ru ? 'один случайный предмет. За дубликат получите Cash' : 'one random item. A duplicate pays Cash');
  }
});
it('names the paused set, not the price, when that is what blocks an affordable case', () => {
  const render = (pp: number, draft: boolean) => renderToStaticMarkup(<WaveX2Athlete truthUi gearTiles playtest disabled={false} ru={false} tab="equipment"
    state={{ ...delta, archive: { ...delta.archive!, ppHalf: pp * 2 }, draft: draft ? { rivalName: 'Mia & Leo' } as never : null }}
    curve={incCurve(configOf(inc),inc)} t={t}
    onTab={noop} onEquip={noop} onBuyCase={noop} onTrainAxis={noop} onToggleHomeProgram={noop} onCancelHomeProgram={noop}
    onStartCoach={noop} onImproveAxis={noop} onSelectSide={noop} onInviteTrial={noop} onSwitchPartner={noop} onChoosePerk={noop}/>);
  expect(render(500, true)).toContain('Finish the saved set first');
  expect(render(500, false)).not.toContain('Finish the saved set first');
  expect(render(0, true)).toMatch(/Sport case · \d+ PP/);
});
it('shows actual trainer increments and the resulting rank or remaining effort, never a legacy upgrade quote', () => {
  const bought = act({ inc, delta }, { op: 'buy', track: 'power', count: 1 })!;
  const curve = incCurve(configOf(bought.inc), bought.inc);
  const render = (ru: boolean, level: number, active = false, legacy = false) => {
    const base = { ...bought.delta, athlete: { ...bought.delta.athlete, axes: { ...bought.delta.athlete.axes, power: level } } };
    return renderToStaticMarkup(<WaveX2Athlete playtest beta convergence state={active ? startHomeProgram(base,'power',true) : base}
      disabled={false} ru={ru} tab="training" curve={legacy ? undefined : curve} onBuyHomeEquipment={legacy ? noop : undefined} t={(en, local) => ru ? local : en}
      onTab={noop} onEquip={noop} onBuyCase={noop} onTrainAxis={noop} onToggleHomeProgram={noop} onCancelHomeProgram={noop}
      onStartCoach={noop} onImproveAxis={noop} onSelectSide={noop} onInviteTrial={noop} onSwitchPartner={noop} onChoosePerk={noop}/>);
  };
  expect(render(false, 1)).not.toContain('13 → 18');
  expect(render(false, 1)).toContain('Short +1 · Focus +6');
  expect(render(false, 1)).toContain('Short session: 2 effort left');
  expect(render(true, 0)).toContain('Короткое занятие: ранг 1 · усилия к следующему рангу: 3/15');
  expect(render(false, 1, true)).toContain('On completion: rank 4 · 6/30');
  expect(render(false, 1, false, true)).toContain('12 → 18');
  expect(render(false, 30)).not.toContain('Short +1');
});

it('associates Buy 1 with its actual opportunity cost or exact shortage in EN/RU', () => {
  const buy = (html: string, track: string) => html.match(new RegExp('<button[^>]*data-testid="inc2-buy-' + track + '"[^>]*>'))?.[0];
  for (const ru of [false, true]) {
    const localized = (cashCents: number) =>
      renderToStaticMarkup(<IncHomePanel prop={{ inc, cashCents, act: noop }} state={delta}
        t={(en, local) => ru ? local : en} ru={ru} disabled={false} />);
    const held = localized(2000);
    expect(buy(held, 'power')).toContain('aria-describedby="inc2-buy-note-power"');
    expect(held).toContain(ru ? 'id="inc2-buy-note-power">Отложится: Тренажёр ловкости' : 'id="inc2-buy-note-power">Postpones: Agility trainer');
    const short = localized(706);
    expect(buy(short, 'agility')).toContain('aria-describedby="inc2-buy-note-agility"');
    expect(short).toMatch(/id="inc2-buy-note-agility"><span title="\$12\.94">/);
    expect(buy(localized(4000), 'power')).not.toContain('aria-describedby');
  }
});

it('compares completed short drills to the same next rank before spending Cash on training', () => {
  const show = (axis: 'power' | 'agility' | 'control', rank: number, ru: boolean, funded = true, priorEffort = 0) => {
    const initialized = initializeDevelopment(delta);
    const development = initialized.development!;
    const state = { ...initialized, development: { ...development, effort: { ...development.effort, [axis]: priorEffort } }, athlete: { ...delta.athlete, axes: { ...delta.athlete.axes, [axis]: rank },
      economy: { ...createInitialLedger(funded ? 2000 : 0, 2), incAuthority: { spentCents: 0, refundedCents: 0 } } } };
    return renderToStaticMarkup(<AthleteTrainerBudget state={state} axis={axis} controls={{ inc: freshInc(state, 'phase2-200', undefined, INC_VERSION_V2), buy: noop }}
      disabled={false} ru={ru} t={(en, local) => ru ? local : en} />);
  };
  for (const axis of ['power', 'agility', 'control'] as const) {
    expect(show(axis, 0, false)).toContain('Next rank: 1 completed drill either way at these rates.');
    expect(show(axis, 3, false)).toContain('Next rank: 3 completed drills if you keep Cash, 2 if you buy.');
    expect(show(axis, 3, true)).toContain('Занятий до следующего ранга: без покупки 3, с покупкой 2.');
    expect(show(axis, 3, false, true, 1)).toContain('Next rank: 2 completed drills either way at these rates.');
    expect(show(axis, 3, false, false)).not.toContain('if you buy');
    expect(show(axis, 30, false)).toBe('');
  }
});

it('shows real keep/buy/max time-to-rank choices on the existing Home row', () => {
  const state = initializeDevelopment(delta);
  const v2 = freshInc(state, 'phase2-200', undefined, INC_VERSION_V2);
  const curve = incCurve(configOf(v2), v2);
  const render = (cashCents: number, ru = false, active = false, clubhouse = true, disabled = false) =>
    renderToStaticMarkup(<IncHomePanel state={active ? startHomeProgram(state,'power') : state} clubhouse={clubhouse} disabled={disabled} ru={ru}
      t={(en, local) => ru ? local : en} prop={{inc:v2,cashCents,act:noop,curve}} />);
  const funded = render(5000);
  expect(funded).toContain('60s drills to next rank: keep 3 · buy 1: 3 · Max: 3');
  expect(funded).toContain('Max saves no extra drill for this rank.');
  expect(funded).toMatch(/data-testid="inc2-max-power"[^>]*aria-describedby="[^"]*inc2-rank-plan-power[^"]*"/);
  expect(render(5000,true)).toContain('Занятий по 60 с до ранга: без покупки 3 · купить 1: 3 · макс.: 3');
  for (const html of [render(2000), render(5000,false,true), render(5000,false,false,false), render(5000,false,false,true,true)]) {
    expect(html).not.toContain('data-testid="inc2-rank-plan-power"');
  }
});

it('names the largest competing Max package that would shrink without claiming its trainer is locked', () => {
  const state = initializeDevelopment(delta);
  const v2 = freshInc(state,'phase2-200',undefined,INC_VERSION_V2);
  const render = (cashCents: number, ru = false, disabled = false, clubhouse = true) =>
    renderToStaticMarkup(<IncHomePanel state={state} clubhouse={clubhouse} disabled={disabled} ru={ru}
      t={(en,local)=>ru?local:en} prop={{inc:v2,cashCents,act:noop}} />);
  expect(render(50960)).toContain('After Max: Agility trainer · 15 → 2 affordable levels');
  expect(render(128660,true)).toContain('После «Макс.»: Тренажёр ловкости · доступно уровней: 24 → 10');
  expect(render(50960)).toMatch(/data-testid="inc2-max-power"[^>]*aria-describedby="[^"]*inc2-max-tradeoff-power[^"]*"/);
  expect(render(20500)).not.toContain('After Max: Agility trainer');
  expect(render(20500)).toContain('Max postpones: Agility trainer');
  expect(render(50960,false,true)).not.toContain('After Max: Agility trainer');
  expect(render(50960,false,false,false)).not.toContain('After Max: Agility trainer');
});

it('compares fans and retained cash for computer options at the same reach, not during an active clip', () => {
  const state = initializeDevelopment(delta);
  const v2 = {...freshInc(state,'phase2-200',undefined,INC_VERSION_V2), fans:350};
  const cashCents = 50960;
  const one = quote(v2, cashCents, 'computer', 1);
  const max = quote(v2, cashCents, 'computer', 'max');
  const fans = (rate: number) => contentFans(configOf(v2),rate,uniqueMilestones(state),v2.fans);
  const render = (inc = v2, ru = false, disabled = false) => renderToStaticMarkup(<IncHomePanel clubhouse
    state={state} disabled={disabled} ru={ru} t={(en,local)=>ru?local:en} prop={{inc,cashCents,act:noop}} />);
  const html = render();
  expect(html).toContain(`At 350 fans: keep +${fans(trackYield(v2,'computer'))} per clip`);
  expect(html).toContain(`Buy 1 +${fans(one.afterYield)} · ${formatCashCents(cashCents-one.cost)} left`);
  expect(html).toContain(`Max +${fans(max.afterYield)} · ${formatCashCents(cashCents-max.cost)} left`);
  expect(html).toMatch(/data-testid="inc2-max-computer"[^>]*aria-describedby="[^"]*inc2-computer-budget"/);
  expect(render(v2,true)).toContain('При 350 фанатах');
  expect(render({...v2,content:{remainingMs:10000}})).not.toContain('data-testid="inc2-computer-budget"');
  expect(render(v2,false,true)).not.toContain('data-testid="inc2-computer-budget"');
});

it('distinguishes the last home prerequisite, shortfall and exact retained budget before an available move', () => {
  const v2 = freshInc(delta,'phase2-200',undefined,INC_VERSION_V2);
  const cap = tierCap(configOf(v2),v2.tier);
  // Intentional configuration fixture, not an earned or completed relocation.
  const ready = {...v2, local:{power:cap,agility:cap,control:cap,endurance:cap,computer:cap}};
  const price = moveQuote(ready)!;
  const render = (inc: IncState, cashCents: number, frozen = false, ru = false) => renderToStaticMarkup(<IncHomePanel
    clubhouse state={frozen ? {...delta,draft:{rivalName:'Mia & Leo'}} as typeof delta : delta}
    prop={{inc,cashCents,act:noop}} ru={ru} disabled={false} t={(en, local)=>ru?local:en} />);
  const blocked = render({...ready,local:{...ready.local,computer:cap-1}},price);
  expect(blocked).toContain('Still needed: Computer (1 level)');
  expect(blocked).not.toContain('data-testid="inc2-move"');
  expect(render(ready,price-1)).toContain('Short by $0.01 Cash');
  expect(render(ready,price-1)).toMatch(/data-testid="inc2-move" disabled=""[^>]*aria-describedby="inc2-move-decision"/);
  expect(render(ready,price+123)).toContain('Move · $1.23 Cash left');
  expect(render(ready,price+123)).toContain('Trainer and Computer yields stay the same');
  const tier = configOf(ready).maxTiers - 1;
  const end = tierCap(configOf(ready),tier);
  const final = render({...ready,tier,local:{power:end,agility:end,control:end,endurance:end,computer:end-1}},price);
  expect(final).toContain('Final home');
  expect(final).not.toContain('inc2-move-last-track');
  expect(render(ready,price+123,true)).toContain('Finish or cancel the prepared set to move.');
  expect(render(ready,price+123,false,true)).toContain('После переезда · останется $1.23');
});

it('explains when a capped trainer purchase is for relocation, not another athlete rank', () => {
  const initial = initializeDevelopment(delta);
  const state = {...initial,athlete:{...initial.athlete,axes:{...initial.athlete.axes,power:30}}};
  const v2 = freshInc(state,'phase2-200',undefined,INC_VERSION_V2);
  const cap = tierCap(configOf(v2),v2.tier);
  const cashCents = 30_000_00;
  const allButPower = {...v2,local:{power:cap-2,agility:cap,control:cap,endurance:cap,computer:cap}};
  const render = (inc = allButPower, ru = false) => renderToStaticMarkup(<IncHomePanel clubhouse state={state}
    disabled={false} ru={ru} t={(en,local)=>ru?local:en} prop={{inc,cashCents,act:noop}} />);
  const max = render();
  expect(max).toContain('Max finishes this home’s last upgrade. Moving still costs Cash.');
  expect(max).toContain('Buy 1: 1 level still needed for this home.');
  expect(max).toMatch(/data-testid="inc2-max-power"[^>]*aria-describedby="[^"]*inc2-home-only-power[^"]*"/);
  expect(render(allButPower,true)).toContain('Переезд оплачивается отдельно.');
  const tier = configOf(v2).maxTiers-1;
  const end = tierCap(configOf(v2),tier);
  expect(render({...allButPower,tier,local:{...allButPower.local,power:end-2}})).not.toContain('inc2-home-only-power');
});

it('shows exact Cash left on feasible trainer options without replacing their opportunity cost', () => {
  const state = initializeDevelopment(delta);
  const inc = freshInc(state,'phase2-200',undefined,INC_VERSION_V2);
  const render = (cashCents: number, ru = false, clubhouse = true, disabled = false) =>
    renderToStaticMarkup(<IncHomePanel state={state} clubhouse={clubhouse} disabled={disabled} ru={ru}
      t={(en,local)=>ru?local:en} prop={{inc,cashCents,act:noop}} />);
  const cash = 50960;
  const one = formatCashCents(cash - quote(inc,cash,'power',1).cost);
  const max = formatCashCents(cash - quote(inc,cash,'power','max').cost);
  const en = render(cash);
  expect(en).toContain(`id="inc2-buy-reserve-power">${one} left`);
  expect(en).toContain(`id="inc2-max-reserve-power">${max} left`);
  expect(en).toMatch(/data-testid="inc2-max-power"[^>]*aria-describedby="[^"]*inc2-max-tradeoff-power[^"]*inc2-max-reserve-power"/);
  expect(en).not.toContain('id="inc2-buy-reserve-computer"');
  expect(render(cash,true)).toContain(`id="inc2-buy-reserve-power">останется ${one}`);
  expect(render(1)).not.toContain('id="inc2-buy-reserve-power"');
  expect(render(cash,false,false)).not.toContain('id="inc2-buy-reserve-power"');
  expect(render(cash,false,true,true)).not.toContain('id="inc2-buy-reserve-power"');
});

it('warns before Cash spending at the final home when a trainer cannot improve the capped athlete', () => {
  // Deliberately funded configuration fixture. All upgrade and move debits
  // use real authority; this is not evidence of naturally reaching Home 8.
  const start = enableExpandedLedgerOnFreshDelta(initializeDevelopment(createArchiveCareer(1000, 'sport-stable')));
  const base = {...start, athlete:{...start.athlete, axes:{...start.athlete.axes,power:30}}};
  const inc = freshInc(base, 'phase2-200', undefined, INC_VERSION_V2);
  const c = configOf(inc), final = c.maxTiers - 1;
  const firstPrice = price(c, globalOrdinal(c,final,0));
  const cash = investedCents(c,final,inc.local) + firstPrice + 123;
  const funded = creditCash(base.athlete.economy,cash-base.athlete.economy.cashCents,'delta:1:final-home-tech-fixture');
  expect(funded.applied).toBe(true);
  let host = {inc,delta:{...base,txSeq:1,athlete:{...base.athlete,economy:funded.ledger}}};
  for (let tier=0; tier<final; tier++) {
    for (const track of TRACKS) host=act(host,{op:'buy',track,count:tierCap(c,tier)},INC_VERSION_V2)!;
    host=act(host,{op:'move'},INC_VERSION_V2)!;
  }
  expect(host.inc.tier).toBe(final);
  expect(host.delta.athlete.economy.cashCents).toBe(firstPrice+123);
  expect(moveQuote(host.inc)).toBeNull();
  const render = (ru: boolean, level: number) => renderToStaticMarkup(<IncHomePanel clubhouse ru={ru}
    t={(en,local)=>ru?local:en} disabled={false}
    state={{...host.delta,athlete:{...host.delta.athlete,axes:{...host.delta.athlete.axes,power:level}}}}
    prop={{inc:host.inc,cashCents:firstPrice+123,act:noop}} />);
  const en=render(false,30);
  expect(en).toContain('Buying cannot improve this capped attribute or unlock another home.');
  expect(en).not.toContain('Training maxed · counts toward moving only');
  expect(en).toMatch(/data-testid="inc2-buy-power" aria-describedby="[^"]*inc2-home-final-power[^"]*inc2-buy-reserve-power"/);
  expect(en).toContain('$1.23 left');
  expect(render(true,30)).toContain('Покупка не повысит характеристику и не откроет новый дом.');
  expect(render(false,29)).not.toContain('inc2-home-final-power');
  const bought=act(host,{op:'buy',track:'power',count:1},INC_VERSION_V2);
  expect(bought?.delta.athlete.economy.cashCents).toBe(123);
  expect(bought?.delta.athlete.axes.power).toBe(30);
  expect(bought?.inc.tier).toBe(final);
});
