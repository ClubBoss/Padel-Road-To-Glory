import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('adds a subtle dark sheen only over existing Clubhouse court, matchday and result backgrounds', () => {
  for (const [file, selector, backdrop] of [
    ['../livePractice/livePractice.css', '.live-practice[data-ux-direction="clubhouse"] .live-practice-score', 'linear-gradient(165deg, var(--court-wood), var(--court-deep) 70%)'],
    ['./clubhouse.css', '.x2[data-ux-direction="clubhouse"] [data-testid="wx-matchday-view"]', 'linear-gradient(171deg, #301f16bd, #182827a6 31%, #172323ee 65%, #152122)'],
    ['./clubhouseOutcome.css', '.x2[data-ux-direction="clubhouse"] .living-result[data-club-result] .living-result-board', 'radial-gradient(ellipse at 50% 0, #31564c, #142827 78%)'],
  ]) {
    const css = readFileSync(new URL(file, import.meta.url), 'utf8');
    const rule = css.split(selector + ' {')[1]?.split('}')[0] ?? '';
    expect(rule).toMatch(/background:\s*linear-gradient\(112deg, transparent 0 \d+%, #0000000[6-9a-c]/i);
    expect(rule).toContain(backdrop);
  }
});
