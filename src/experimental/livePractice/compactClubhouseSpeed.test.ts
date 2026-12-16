import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const css = readFileSync(new URL('./livePractice.css', import.meta.url), 'utf8');

it('clears the narrow speed offsets when Clubhouse makes the playtest control relative', () => {
  expect(css).toMatch(/\.live-practice-tools \.live-practice-speed\s*\{[^}]*position: absolute; top: 88px; right:/);
  const relativeRule = css.indexOf('.live-practice[data-playtest] .live-practice-top > a { position: relative; }');
  expect(relativeRule).toBeGreaterThan(-1);
  expect(css.slice(relativeRule)).toMatch(
    /@media \(max-width: 359px\)\s*\{\s*\.live-practice\[data-playtest\]\[data-ux-direction="clubhouse"\] \.live-practice-speed\s*\{\s*inset: auto;\s*\}\s*\}/,
  );
});
