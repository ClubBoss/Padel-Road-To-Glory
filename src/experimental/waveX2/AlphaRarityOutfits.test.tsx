import {renderToStaticMarkup} from 'react-dom/server';
import {expect,it} from 'vitest';
import type {ArchiveProgress} from '../bplus/archive';
import {createArchiveCareer} from '../v10g/sportFirst';
import {AlphaRarityOutfits,rarityOutfitFitting} from './AlphaRarityOutfits';
import {OutfitInsigniaShelf} from './AlphaOutfitStyles';
import {applyKitFitting,kitFittingCommitted} from './kitFitting';

const fresh=createArchiveCareer(1796800400000,'sport-stable');
const owned:ArchiveProgress['owned']=['1:jersey:common','1:shorts:common','1:shoes:common','1:wristband:common',
 '1:shoes:rare','1:racket:rare','1:overgrip:common'];
const state={...fresh,archive:{...fresh.archive!,equipmentMastery:1 as const,outfitStyles:1 as const,
 outfitPacing:2 as const,owned,equipped:{shoes:'1:shoes:rare' as const,racket:'1:racket:rare' as const,overgrip:'1:overgrip:common' as const}}};
const t=(en:string)=>en;
it('shows a permanent 4/4 Common insignia without implying an extra sporting bonus',()=>{
 const html=renderToStaticMarkup(<AlphaRarityOutfits state={state} tier={1} t={t} ru={false} disabled={false} confirm={async()=>true}/>);
 expect(html).toContain('data-testid="alpha-rarity-badge-common"');
 expect(html).not.toContain('data-testid="alpha-rarity-badge-rare"');
 expect(html).not.toContain('data-testid="alpha-rarity-legendary"');
 expect(html).toContain('Merge level does not matter');
 expect(html).toContain('Collection recognition only');
 const badge=renderToStaticMarkup(<OutfitInsigniaShelf state={state} t={t}/>);
 expect(badge).toContain('alpha-earned-rarity-1:common');
});
it('makes no purchase or reward and preserves independent racket/grip during a complete common fit',()=>{
 const fit=rarityOutfitFitting(state,'1:common')!;
 expect(Object.keys(fit.changes).sort()).toEqual(['jersey','shoes','shorts','wristband']);
 expect(rarityOutfitFitting(state,'1:rare')).toBeUndefined();
 const updated=applyKitFitting(state,fit);
 expect(kitFittingCommitted(updated,fit)).toBe(true);
 expect(updated.archive?.equipped).toMatchObject({racket:'1:racket:rare',overgrip:'1:overgrip:common',shoes:'1:shoes:common'});
 expect(updated.archive?.cases).toEqual(state.archive.cases);
 expect(updated.archive?.ppHalf).toBe(state.archive.ppHalf);
 expect(updated.athlete.economy).toEqual(state.athlete.economy);
 const control={...state,archive:{...state.archive,outfitPacing:undefined}};
 expect(rarityOutfitFitting(control,'1:common')).toBeUndefined();
 expect(renderToStaticMarkup(<AlphaRarityOutfits state={control} tier={1} t={t} ru={false} disabled={false}/>)).toBe('');
});

it('paints the exact rarity row instead of treating the worn rare shoe as a worn Common piece',()=>{
 const html=renderToStaticMarkup(<AlphaRarityOutfits state={state} tier={1} t={t} ru={false} disabled={false} confirm={async()=>true}/>);
 const common=html.split('data-testid="rx-rarity-outfit-1:common"')[1]?.split('</article>')[0]??'';
 const rare=html.split('data-testid="rx-rarity-outfit-1:rare"')[1]?.split('</article>')[0]??'';
 expect(common).toContain('Collected 4/4 · Worn 0/4');
 expect(common.match(/data-status="owned"/g)).toHaveLength(4);
 expect(common).toContain('alpha-rarity-fit-common');
 expect(rare).toContain('Collected 1/4 · Worn 1/4');
 expect(rare.match(/data-status="worn"/g)).toHaveLength(1);
 expect(rare).not.toContain('alpha-rarity-fit-rare');
 const rarityOnly={...state,archive:{...state.archive,outfitStyles:undefined}};
 expect(renderToStaticMarkup(<OutfitInsigniaShelf state={rarityOnly} t={t}/>)).toContain('alpha-earned-rarity-1:common');
});
