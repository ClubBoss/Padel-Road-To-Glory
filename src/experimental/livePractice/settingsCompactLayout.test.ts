import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const css = readFileSync(new URL('./livePractice.css', import.meta.url), 'utf8');
const shell = '.live-practice[data-ux-direction="clubhouse"]';

it('preserves one scroll surface even where wrapping removes the available options row', () => {
  const compact = css.slice(css.indexOf('/* Compact court Settings overflow escape.'));
  expect(compact).toContain('@container court (max-width: 240px)');
  expect(compact).toContain('@media (max-height: 360px)');
  for (const scope of [compact.split('@media (max-height: 360px)')[0]!, compact.split('@media (max-height: 360px)')[1]!]) {
    expect(scope).toContain(`${shell} .live-practice-menu`);
    expect(scope).toContain('grid-template-rows: repeat(3, max-content);');
    expect(scope).toContain('overflow-y: auto;');
    expect(scope).toContain(`${shell} .clubhouse-settings-options`);
    expect(scope).toContain('overflow: visible;');
  }
});
