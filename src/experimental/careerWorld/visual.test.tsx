import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Bracket, Chips, chipsOf, Versus } from './Visual';

const values = (text: string) => chipsOf(text).map(c => c.value);
describe('pictures instead of sentences', () => {
  it('turns a real reward line into icons with its own numbers and keeps the sentence for a screen reader', () => {
    expect(values('спонсор $24/ч → $42/ч · известность ×3 → ×4, клипы шире · открывает Арену')).toEqual(['$24/ч → $42/ч', '×3 → ×4']);
    expect(values('+3 renown · +5% fans per set')).toEqual(['+3', '+5%']);
    expect(values('+1,250 effort')).toEqual(['+1,250']);
    expect(renderToStaticMarkup(<Chips ru={false} text={['+5% fans per set', '']} />)).toContain('aria-label="+5% fans per set"');
  });
  it('stays silent about anything without a number', () => {
    expect(values('home drills · then Peak Mastery')).toEqual([]);
    expect(renderToStaticMarkup(<Chips ru={false} text={['a mastery star on your shelf', '']} />)).toBe('');
  });
  it('draws the score split and the bracket from the recorded sets only', () => {
    expect(renderToStaticMarkup(<Versus won={1} lost={3} label="1–3" />)).toContain('--part:25%');
    const lost = renderToStaticMarkup(<Bracket ru={false} art={null} legs={[{ rival: 'Mia & Leo', score: '2:4', won: false }]} />);
    expect(lost).toContain('Semi-final, Mia &amp; Leo 2:4'); expect(lost).not.toContain('Final,'); expect(lost).not.toContain('data-cup');
  });
});
