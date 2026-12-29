import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createInitialLedger, creditCash } from '../../core/economy/ledger';
import { createArchiveCareer } from '../v10g/sportFirst';
import { startHomeProgram } from '../v10c/development';
import { WaveX2Athlete } from '../waveX2/WaveX2Athlete';
import { AthleteTrainerBudget } from './AthleteTrainerBudget';
import { enableExpandedLedgerOnFreshDelta } from './ledgerMigration';
import { act, configOf, freshInc, incCurve, INC_VERSION_V2, type IncState } from './state';
import type { DeltaState } from '../w19/deltaEngine';

const noop = () => {};
// Explicit fixture matching first-win amounts, not fabricated eligible career evidence.
const starter = enableExpandedLedgerOnFreshDelta(createArchiveCareer(1000, 'sport-stable'));
const first = { ...starter, txSeq: 1, athlete: { ...starter.athlete,
  economy: creditCash(starter.athlete.economy, 2000, 'delta:1:trainer-budget-fixture').ledger },
};
const block = freshInc(first, 'phase2-200', undefined, INC_VERSION_V2);

function render(state: DeltaState = first, inc: IncState | undefined = block, ru = false, disabled = false, optIn = true, earthActive = false) {
  const curve = inc ? incCurve(configOf(inc), inc) : undefined;
  return renderToStaticMarkup(<WaveX2Athlete
    beta playtest convergence disabled={disabled} tab="training" ru={ru} t={(en, local) => ru ? local : en}
    curve={curve} state={state} earthActive={earthActive} trainerBudget={optIn && inc ? { inc, buy: noop } : undefined}
    onTab={noop} onEquip={noop} onBuyCase={noop} onTrainAxis={noop} onToggleHomeProgram={noop}
    onCancelHomeProgram={noop} onStartCoach={noop} onImproveAxis={noop} onSelectSide={noop}
    onInviteTrial={noop} onSwitchPartner={noop} onChoosePerk={noop} />);
}

describe('V2 Athlete trainer budget is adjacent to the unchanged optional free drill', () => {
  it('shows a truthful short-drill comparison, exact current cash, residual cash, and only actual trade-offs', () => {
    const html = render();
    expect(html.indexOf('data-testid="wx-train-power"')).toBeLessThan(html.indexOf('data-testid="trainer-budget-power"'));
    expect(html).toContain('Keep $205');
    expect(html).toContain('Free short drill: +12 effort in 60s');
    expect(html).toContain('Buy trainer Lv 2 for $20');
    expect(html).toContain('$185 left');
    expect(html).toContain('+13 effort in 60s');
    expect(html).toContain('Base rank 4 · 12/30 effort to next rank');
    expect(html).toContain('Base rank 4 · 13/30 effort to next rank');
    expect(html).toContain('At Home: 8 trainer levels for $197.94');
    expect(html).toContain('$7.06 left');
    expect(html).toContain('Agility trainer is affordable now but not after this purchase.');
    expect(html).not.toContain('Upgrade the trainer at Home');
  });
  it('updates the actual native free option after one purchase rather than pretending buying grants a rank', () => {
    const bought = act({ inc: block, delta:first }, { op:'buy', track:'power', count:1 }, INC_VERSION_V2)!;
    expect(bought.delta.athlete.axes).toEqual(first.athlete.axes);
    expect(render(bought.delta,bought.inc)).toContain('Free short drill: +13 effort in 60s');
    expect(render(bought.delta,bought.inc)).toContain('Keep $185');
    const russian = render(first,block,true);
    expect(russian).toContain('Сохранить $205');
    expect(russian).toContain('Останется $185');
  });
  it('never offers purchase using PP, while unaffordable players can still train for free', () => {
    const state = { ...first, athlete: { ...first.athlete, economy:createInitialLedger(1999, 2) },
      archive: { ...first.archive!, ppHalf: 200 } };
    const html = render(state);
    expect(html).toContain('Short by $0.01 Cash');
    expect(html).not.toContain('data-testid="trainer-buy-power-1"');
    expect(html).toMatch(/data-testid="wx-train-power"(?![^>]*disabled)/);
  });
  it('keeps legacy and opt-out unchanged, and offers no purchase while busy or capped', () => {
    expect(render(first,block,false,false,false)).not.toContain('data-testid="trainer-budget-power"');
    expect(render(first,freshInc(first))).not.toContain('data-testid="trainer-budget-power"');
    expect(render(startHomeProgram(first,'power'))).not.toContain('data-testid="trainer-buy-power-1"');
    expect(render(first,block,false,false,true,true)).not.toContain('data-testid="trainer-buy-power-1"');
    const capped = { ...first, athlete: { ...first.athlete, axes:{ ...first.athlete.axes,power:30 } } };
    expect(render(capped)).not.toContain('data-testid="trainer-budget-power"');
    expect(render(first,block,false,true)).toMatch(/data-testid="trainer-buy-power-1" disabled/);
  });
  it('renders Court Noir visual Keep-vs-Buy comparison cards with exact decision copy and aria-describedby while keeping RU untouched', () => {
    const noirHtml = renderToStaticMarkup(<AthleteTrainerBudget noir state={first} axis="power" controls={{ inc: block, buy: noop }}
      disabled={false} ru={false} t={en => en} />);
    expect(noirHtml).toContain('data-noir-trainer-budget="true"');
    expect(noirHtml).toContain('data-testid="trainer-keep-cash"');
    expect(noirHtml).toContain('$205');
    expect(noirHtml).toContain('$185 left');
    expect(noirHtml).toContain('aria-describedby="trainer-buy-power-description"');
    expect(noirHtml).toContain('Buy trainer Lv 2 for $20');
    const ruHtml = renderToStaticMarkup(<AthleteTrainerBudget noir state={first} axis="power" controls={{ inc: block, buy: noop }}
      disabled={false} ru={true} t={(_en, local) => local} />);
    expect(ruHtml).not.toContain('data-noir-trainer-budget');
    expect(ruHtml).toContain('Сохранить $205');
  });
});
