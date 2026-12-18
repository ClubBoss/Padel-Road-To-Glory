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
