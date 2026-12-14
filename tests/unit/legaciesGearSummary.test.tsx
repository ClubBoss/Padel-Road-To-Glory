import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { LegacyGearSummary } from '../../src/components/LegacyGearSummary';
import { createArchiveCareer } from '../../src/experimental/v10g/sportFirst';

it.each([false, true])('makes current build total and positive equipment split explicit, Russian=%s', ru => {
  const starter = createArchiveCareer(1796800400007, 'sport-stable');
  const state = { ...starter, archive: { ...starter.archive!, equipped: { racket: '1:racket:common' as const } } };
  const html = renderToStaticMarkup(<LegacyGearSummary state={state} ru={ru} showTotals ranks={{power:2}} />);
  const permanent = starter.athlete.axes.power + 2;
  expect(html).toContain(`data-testid="legacies-gear-total-power"><b>${permanent + .9}</b>`);
  expect(html).toContain(ru ? `${permanent} база + 0.9 снар.` : `${permanent} base + 0.9 gear`);
  expect(html).not.toContain('legacies-gear-total-endurance');
});
