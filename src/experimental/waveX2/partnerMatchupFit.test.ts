import { describe, expect, it } from 'vitest';
import { partnerMatchupFit } from './partnerMatchupFit';

const en = (e: string) => e;
const ru = (_e: string, r: string) => r;

describe('D4 partnerMatchupFit contextual doubles synergy read', () => {
  const mateo = { power: 8, agility: 5, control: 5 };
  const sofia = { power: 5, agility: 6, control: 9 };
  const lucas = { power: 5, agility: 9, control: 6 };

  it('produces distinct partner-vs-rival tactical reads in EN and RU across archetypes', () => {
    const mateoVsNora = partnerMatchupFit('Mateo Vega', mateo, 'Nora & Sam', en)!;
    const sofiaVsNora = partnerMatchupFit('Sofia Chen', sofia, 'Nora & Sam', en)!;
    const lucasVsNora = partnerMatchupFit('Lucas Silva', lucas, 'Nora & Sam', en)!;
    expect(mateoVsNora).toContain('Mateo');
    expect(mateoVsNora).toContain('short lobs');
    expect(sofiaVsNora).toContain('Sofia');
    expect(sofiaVsNora).toContain('low');
    expect(lucasVsNora).toContain('Lucas');
    expect(lucasVsNora).toContain('deep lobs');

    const sofiaVsLina = partnerMatchupFit('Sofia Chen', sofia, 'Lina & Hugo', en)!;
    const lucasVsLina = partnerMatchupFit('Lucas Silva', lucas, 'Lina & Hugo', en)!;
    expect(sofiaVsLina).toContain('net pressure');
    expect(lucasVsLina).toContain('front-corner volleys');

    const mateoVsSanti = partnerMatchupFit('Mateo Vega', mateo, 'Santi & Clara', en)!;
    expect(mateoVsSanti).toContain('net pressure');

    const mateoVsNoraRu = partnerMatchupFit('Mateo Vega', mateo, 'Nora & Sam', ru)!;
    expect(mateoVsNoraRu).toContain('свечи');
    expect(partnerMatchupFit('Sofia Chen', sofia, 'Lina & Hugo', ru)).toContain('сетки');
  });

  it('returns undefined for neutral Mia & Leo, unknown rivals, or tied partner axes', () => {
    expect(partnerMatchupFit('Mateo Vega', mateo, 'Mia & Leo', en)).toBeUndefined();
    expect(partnerMatchupFit('Mateo Vega', mateo, 'Unknown Pair', en)).toBeUndefined();
    expect(partnerMatchupFit('Mateo Vega', mateo, undefined, en)).toBeUndefined();
    expect(partnerMatchupFit('Mateo Vega', { power: 6, agility: 6, control: 6 }, 'Nora & Sam', en)).toBeUndefined();
  });
});
