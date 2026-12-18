import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { creditSet, freshRpg } from '../../lib/legacies/progression';
import { createArchiveCareer } from '../v10g/sportFirst';
import { prepareDeltaMatch } from '../w19/deltaEngine';
import { LegacyAthlete } from './LegacyAthlete';

const delta = createArchiveCareer(1796800400000, 'sport-stable');
const one = creditSet(freshRpg(), { id:'first', won:false });
const rpg = creditSet(one, {id:'second',won:false});
function view(props: Partial<Parameters<typeof LegacyAthlete>[0]> = {}) {
  return renderToStaticMarkup(<LegacyAthlete rpg={rpg} delta={delta} ru={false} disabled={false}
    act={() => { throw new Error('preview must not write'); }} reviewPermanentAllocation {...props} />);
}

describe('mobile earned Live build review', () => {
  it('offers three visible trade-offs with no preselected or immediately executable spend', () => {
    const en = view({comparePointPlans:true});
    expect(en).toContain('Compare two-point plans');
    expect(en).toContain('Power focus · Power 2 · Agility 0');
    expect(en).toContain('Power &amp; movement · Power 1 · Agility 1');
    expect(en).toContain('Movement focus · Power 0 · Agility 2');
    expect(en.match(/<input[^>]+type="radio"[^>]+checked/g)).toBeNull();
    expect(en).not.toContain('athlete-point-plan-apply');
    expect(view({comparePointPlans:true,ru:true})).toContain('Сила и движение · Сила 1 · Ловкость 1');
  });
  it('does not override the independent original single-point path, flag, budget, busy or draft', () => {
    for (const props of [{}, {comparePointPlans:true, rpg:one}, {comparePointPlans:true, disabled:true},
      {comparePointPlans:true, delta:prepareDeltaMatch(delta,false,'balanced')}]) {
      const html = view(props);
      expect(html).not.toContain('athlete-point-plans');
      expect(html).toContain('convergence-allocate-power');
    }
  });
});

it('shows the specialized qualifying option only with a real named target and a distinct reserve', () => {
  const controlPlan = { key:'same exact target', rival:'Nora & Sam', open:() => {} };
  const earned = creditSet(creditSet(creditSet(freshRpg(), {id:'a',won:true}),{id:'b',won:true}),{id:'c',won:true});
  const enabled = view({comparePointPlans:true, controlPlan, rpg:earned});
  expect(enabled).toContain('Control &amp; movement');
  expect(enabled).toContain('Opens free learning for Soft Angle; equipping still uses a reserved point.');
  expect(enabled).not.toContain('point-plan-review-soft-angle');
  expect(view({comparePointPlans:true, controlPlan})).not.toContain('Control &amp; movement');
  expect(view({comparePointPlans:true, rpg:earned})).not.toContain('Control &amp; movement');
  expect(view({comparePointPlans:true, disabled:true, controlPlan, rpg:earned})).not.toContain('Control &amp; movement');
});
