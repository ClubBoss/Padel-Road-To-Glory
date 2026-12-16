import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PremiumScore } from './PremiumScore';

describe('premium court score hierarchy', () => {
  it('prints authoritative games before point score without adding another focus target', () => {
    const markup = renderToStaticMarkup(<PremiumScore own="Вы" games={[2, 3]} points={{ values: ['40','15'], label: 'Очки' }}/>);
    expect(markup.indexOf('2–3')).toBeGreaterThan(0);
    expect(markup.indexOf('40–15')).toBeGreaterThan(markup.indexOf('2–3'));
    expect(markup).toContain('Очки');
    expect(markup).not.toMatch(/tabindex|button|role="status"/i);
  });
  it('distinguishes tie-break and does not manufacture points before a set exists', () => {
    const tie = renderToStaticMarkup(<PremiumScore own="You" games={[4,4]} points={{ values: ['12','10'], label: 'TB' }}/>);
    expect(tie).toContain('TB');
    expect(tie).toContain('12–10');
    const loading = renderToStaticMarkup(<PremiumScore own="You" games={[0,0]}/>);
    expect(loading).not.toContain('premium-score-points');
    expect(loading.match(/0–0/g)?.length).toBe(1);
  });
});
