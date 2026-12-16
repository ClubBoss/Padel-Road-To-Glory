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

it('backs the compact Clubhouse touch legend without making it interactive', () => {
  const compactGuide = css.match(/@media \(max-width: 359px\)\s*\{\s*\.live-practice\[data-playtest\]\[data-ux-direction="clubhouse"\] \.court-zone-guide\s*\{([^}]+)\}/)?.[1];
  expect(compactGuide).toBeDefined();
  expect(compactGuide).toContain('inset-block-end: 0');
  expect(compactGuide).toContain('env(safe-area-inset-bottom)');
  expect(compactGuide).toMatch(/background:\s*#[0-9a-f]{6};/i);
  expect(css).toMatch(/\.playtest-status, \.playtest-guidance\s*\{[^}]*pointer-events: none/);
  expect(compactGuide).not.toMatch(/pointer-events|grid-template-columns/);
});
