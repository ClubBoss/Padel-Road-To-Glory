import { expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { advanceCandidate } from '../liveSettlement/candidateCareer';
import { decodeCandidate, encodeCandidate, wrapCandidate } from '../liveSettlement/candidateSave';
import { createArchiveCareer } from '../v10g/sportFirst';
import { startHomeProgram } from '../v10c/development';
import { PHASE2_V2 } from './economy';
import type { IncSave } from './extension';
import { fundedHomeRepeatEnabled, IncHomePanel } from './IncHomePanel';
import { enableExpandedLedgerOnFreshDelta } from './ledgerMigration';
import { act, afterAdvance, incProgression, INC_VERSION_V2, reconcile } from './state';

const T0 = 1_800_000_000_000;
const fresh = () => reconcile(wrapCandidate(enableExpandedLedgerOnFreshDelta(createArchiveCareer(T0, 'sport-stable'))) as IncSave, 'phase2-200', INC_VERSION_V2);
function fundedDrill() {
  const invested = act(fresh(), {op:'buy', track:'agility', count:1}, INC_VERSION_V2)!;
  const started = { ...invested, delta:startHomeProgram(invested.delta,'agility') };
  const done = advanceCandidate(started,T0 + 60_000,incProgression(PHASE2_V2,started.inc)) as IncSave;
  return reconcile(afterAdvance(started, done), 'phase2-200', INC_VERSION_V2);
}
const button = 'data-testid="inc2-funded-repeat"';
function panel(host: IncSave, extra: Partial<Parameters<typeof IncHomePanel>[0]> = {}) {
  const act = vi.fn(), start = vi.fn(async () => true);
  const html = renderToStaticMarkup(<IncHomePanel
    clubhouse prop={{ inc:host.inc!, cashCents:host.delta.athlete.economy.cashCents, act }}
    state={host.delta} t={(en, ru) => extra.ru ? ru : en} ru={false} disabled={false}
    fundedRepeat={{rival:'Nora & Sam',start}}
    {...extra} />);
  expect(act).not.toHaveBeenCalled();
  expect(start).not.toHaveBeenCalled();
  return html;
}

it('offers direct 60s training on the actual funded axis while showing the retained matchup, without doing anything on view', () => {
  const host = fundedDrill();
  expect(host.inc!.last).toEqual({ kind:'drill', track:'agility', base:12, bonus:1 });
  const reloaded = decodeCandidate(encodeCandidate(host)) as IncSave;
  expect(reloaded.inc!.last).toEqual(host.inc!.last);
  const html = panel(reloaded);
  expect(html).toContain(button);
  expect(html).toContain('Start 60s Agility drill');
  expect(html).toContain('Nora &amp; Sam');
  expect(panel(host,{ru:true})).toContain('Начать тренировку ловкости на 60 с');
});

it('does not offer a shortcut without the opt-in or owned and completed training', () => {
  const host = fundedDrill();
  expect(panel(host,{fundedRepeat:undefined})).not.toContain(button);
  expect(panel(host,{clubhouse:false})).not.toContain(button);
  expect(panel(fresh())).not.toContain(button);
  const invested = act(fresh(),{op:'buy',track:'agility',count:1},INC_VERSION_V2)!;
  expect(panel(invested)).not.toContain(button);
});

it('hides it when another operation is in progress or the funded axis is capped', () => {
  const host = fundedDrill();
  expect(panel(host,{disabled:true})).not.toContain(button);
  expect(panel(host,{earthActive:true})).not.toContain(button);
  expect(panel({...host, inc:{...host.inc!,content:{remainingMs:1000}}})).not.toContain(button);
  expect(panel({...host,delta:startHomeProgram(host.delta,'control')})).not.toContain(button);
  expect(panel({...host,delta:{...host.delta,athlete:{...host.delta.athlete,axes:{...host.delta.athlete.axes,agility:30}}}})).not.toContain(button);
});

it('only opts in on the isolated v2 route, not on other routes, v1, or the original v2 build', () => {
  const chain = 'finish=1&beta=1&living=1&integrity=1&legacies=1&convergence=1&closure=1&experience=1&quickwins=1&premium2=1&complete=1&grand=1&floors=1&wave1=1&continuous=1&next=1&follow=1&journeys=1&outcomes=1&inc2=1';
  expect(fundedHomeRepeatEnabled(chain + '&inc2eco=v2&lifeB=1','/playtest')).toBe(true);
  expect(fundedHomeRepeatEnabled(chain + '&inc2eco=v2','/playtest')).toBe(false);
  expect(fundedHomeRepeatEnabled(chain + '&lifeB=1','/playtest')).toBe(false);
  expect(fundedHomeRepeatEnabled(chain + '&inc2eco=v2&lifeB=1','/')).toBe(false);
  expect(fundedHomeRepeatEnabled('lifeB=1&inc2eco=v2','/playtest')).toBe(false);
});

it('offers an optional manual two-drill plan without payment or prior trainer on the opt-in Home', () => {
  const start = vi.fn(async () => true);
  const drillPlan = { namespace: 'career', key: 'Nora', rival: 'Nora & Sam', setup: {career: T0, seq: 0, frontier: 0, rival: 'Nora & Sam', champion: false}, start };
  const active = panel(fresh(), { drillPlan, lifestyleB: true });
  expect(active).toContain('data-testid="inc2-two-drills"');
  expect(active).toContain('Start first drill');
  expect(active).not.toContain('Start second drill');
  expect(panel(fresh(), { drillPlan, lifestyleB: false })).not.toContain('inc2-two-drills');
  expect(panel(fresh(), { drillPlan, lifestyleB: true, earthActive: true })).not.toContain('inc2-two-drills');
  expect(start).not.toHaveBeenCalled();
});
