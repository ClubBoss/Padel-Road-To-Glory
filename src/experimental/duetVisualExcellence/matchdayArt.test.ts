import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { duetMatchdayBackdrop } from './matchdayArt';

describe('Clubhouse Municipal venue study', () => {
  it('changes only the flagged first venue; unknown indices retain fallback', () => {
    expect(duetMatchdayBackdrop(0)).toBeNull();
    expect(duetMatchdayBackdrop(-1, true)).toBeNull();
    expect(duetMatchdayBackdrop(4, true)).toBeNull();
    for (const [index, name] of [[1, 'regional-clay-circuit'], [2, 'coastal-masters'], [3, 'champions-arena']] as const) {
      for (const clubhouse of [true, false]) {
        expect(duetMatchdayBackdrop(index, clubhouse)).toBe('/assets/duet-visual-excellence/matchday/matchday-' + name + '.webp');
      }
    }
  });
  it('ships the reviewed bounded static venue illustration', () => {
    const url = duetMatchdayBackdrop(0, true);
    expect(url).toBe('/assets/duet-visual-excellence/matchday/municipal-club-original-study.svg');
    const svg = readFileSync(new URL('../../../public' + url, import.meta.url));
    expect(svg.length).toBeLessThan(30_000);
    expect(createHash('sha256').update(svg).digest('hex')).toBe('387b4af727003a90076ec6b93bf4518296b34946852cad0e6912ed0b076b3bbe');
    expect(svg.toString()).not.toMatch(/<(?:script|foreignObject|image|animate|style|text)\b|\bhref\s*=/i);
  });
});
