import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { allocate, availableSp, creditSet, creditTraining, freshRpg } from '../../lib/legacies/progression';
import { NoirDevelopment } from '../athleteMastery9/noirDevelopmentContext';
import { createArchiveCareer } from '../v10g/sportFirst';
import { LegacyAthlete } from './LegacyAthlete';
import { pointAllocationPreview, PointAllocationReview } from './PointAllocationReview';

const noOp = () => {};
let earned = freshRpg();
for (let i = 0; i < 4; i++) earned = creditSet(earned, { id: `set-${i}`, won: i < 2 });
const delta = createArchiveCareer(1000, 'sport-stable');
const sheet = (rpg = earned, noir = true) => renderToStaticMarkup(<NoirDevelopment.Provider value={noir}>
  <LegacyAthlete rpg={rpg} delta={delta} disabled={false} ru={false} act={noOp} reviewPermanentAllocation
    matchReturn={{ rival: 'Inez & Dani', mode: 'live', open: noOp }} /></NoirDevelopment.Provider>);

describe('early free development', () => {
  it('speaks of the same number as the athlete tiles, before and after a point', () => {
    const { control } = delta.athlete.axes, after = allocate(earned, 'control');
    expect(sheet()).toContain(`<strong>${control}</strong> <b>Control</b>`);
    expect(sheet()).not.toContain('from a point');
    expect(sheet(after)).toContain(`<strong>${control + 1}</strong> <b>Control</b>`);
    expect(sheet(after)).toContain('+1 from a point');
    const review = renderToStaticMarkup(<PointAllocationReview compact t={(en: string) => en} onInvest={noOp} onKeep={noOp}
      choice={pointAllocationPreview(earned, delta, 'control', true)!} />);
    expect(review).toContain(`Control ${control} → ${control + 1}`);
  });

  it('distinguishes a permanent rank earned by training from allocated points', () => {
    const control = delta.athlete.axes.control;
    const trained = creditTraining(earned, { id: 'mastery-training', axis: 'control', effort: 30 });
    const mixed = allocate(trained, 'control');
    expect(sheet(trained)).toContain(`<strong>${control + 1}</strong> <b>Control</b>`);
    expect(sheet(trained)).toContain('Your athlete stats · gear adds on court');
    expect(sheet(trained)).toContain('+1 from training');
    expect(sheet(trained)).not.toContain('from a point');
    expect(sheet(mixed)).toContain(`<strong>${control + 2}</strong> <b>Control</b>`);
    expect(sheet(mixed)).toContain('+1 point · +1 training');
    expect(sheet(mixed)).not.toContain('+2 from points');
  });

  it('offers no way back before a point is saved and never spends on its own', () => {
    const free = availableSp(earned);
    expect(free).toBeGreaterThan(0);
    expect(sheet()).not.toContain('attributes-back-to-match');
    expect(availableSp(earned)).toBe(free);
  });
});
