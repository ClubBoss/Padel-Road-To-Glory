import { describe, expect, it } from 'vitest';
import { playCareer } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import { archivePrice, archivePurchaseAllowed, archiveTier } from '../bplus/archive';
import type { DeltaState } from '../w19/deltaEngine';
import { caseReadiness } from './CaseReadyCard';

describe('Home case-ready card', () => {
  it('appears only when the case shop itself would sell the earned Sport case, with its real price and empty slots', async () => {
    const seen: { n: number; d: DeltaState }[] = [];
    await playCareer(BASE_SEED, 'returning', 'rpg3', 40, 'mixed', (s, n) => { seen.push({ n, d: (s as unknown as { delta: DeltaState }).delta }); },
      Array.from({ length: 40 }, (_, i) => i + 1), .6, 'top', undefined, false, 2, true, true);
    let shown = 0;
    for (const { d } of seen) {
      const p = d.archive!, tier = archiveTier(d.cleared), allowed = !d.draft && archivePurchaseAllowed(d, tier, { kind: 'sport' }, p.revision);
      const r = caseReadiness(d);
      expect(Boolean(r)).toBe(allowed);
      if (!r) continue;
      shown++;
      expect(r.price).toBe(archivePrice(tier, { kind: 'sport' }));
      expect(r.pp).toBe(p.ppHalf / 2);
      expect(r.empty.every(slot => !p.equipped[slot])).toBe(true);
    }
    expect(shown).toBeGreaterThan(0);
  });
});

import { renderToStaticMarkup } from 'react-dom/server';
import { describeAlphaOutfitStyles } from '../bplus/alphaOutfits';
import { CareerAmbitions } from './CareerAmbitions';
import { CollectionMasteryProvider } from './context';

describe('Outfit ambition', () => {
  it('names the closest existing outfit style from owned pieces, with its real bonus', async () => {
    let d: DeltaState | undefined;
    await playCareer(BASE_SEED, 'returning', 'rpg3', 30, 'mixed', (s, n) => { if (n === 30) d = (s as unknown as { delta: DeltaState }).delta; },
      [30], .6, 'top', undefined, false, 2, true, true);
    const best = describeAlphaOutfitStyles(d!.archive).filter(o => !o.fullyWorn).sort((a, b) => b.ownedCount - a.ownedCount || b.tier - a.tier)[0]!;
    const html = renderToStaticMarkup(<CollectionMasteryProvider value={{ variant: 2, record: { cups: { open: 0, regional: 0, national: 0, world: 0 }, finals: 0, played: 0 } }}>
      <CareerAmbitions state={d!} t={(en: string) => en} /></CollectionMasteryProvider>);
    if (d!.archive!.outfitStyles === 1 && best.ownedCount >= 2) {
      expect(html).toContain('data-testid="ambition-outfit"');
      expect(html).toContain(`Tier ${best.tier}`);
      expect(html).toContain(best.collected ? `${best.wornCount}/4 worn` : `${best.ownedCount}/4 found`);
    } else expect(html).not.toContain('ambition-outfit');
  });
});
