import {renderToStaticMarkup} from 'react-dom/server';
import {expect,it} from 'vitest';
import {describeAlphaOutfitStyles} from '../bplus/alphaOutfits';
import type {ArchiveProgress} from '../bplus/archive';
import {createArchiveCareer} from '../v10g/sportFirst';
import {applyKitFitting,kitFittingCommitted} from './kitFitting';
import {AlphaOutfitStyles,OutfitInsigniaShelf,styleFitting} from './AlphaOutfitStyles';
import {NextSetLedger,nextSetLedger} from './NextSetLedger';

const fresh=createArchiveCareer(1796800400000,'sport-stable');
const owned:ArchiveProgress['owned']=['1:jersey:common','1:jersey:rare','1:shorts:common','1:shorts:rare',
 '1:shoes:common','1:shoes:rare','1:wristband:common','1:wristband:rare','1:racket:rare','1:overgrip:common'];
const test={...fresh,archive:{...fresh.archive!,equipmentMastery:1 as const,outfitStyles:1 as const,owned,
 equipped:{shoes:'1:shoes:rare' as const,wristband:'1:wristband:rare' as const,racket:'1:racket:rare' as const,overgrip:'1:overgrip:common' as const}}};
const en=(s:string)=>s,ru=(_:string,s:string)=>s;
it('shows two earned badges while wearing mixed gear and cannot claim again',()=>{
 const h=renderToStaticMarkup(<OutfitInsigniaShelf state={test} t={en}/>);
 expect(h).toContain('Movement');expect(h).toContain('Precision');
 expect(h.match(/<li>/g)).toHaveLength(2);
 const excluded={...test,archive:{...test.archive,outfitStyles:undefined}};
 expect(renderToStaticMarkup(<OutfitInsigniaShelf state={excluded} t={en}/>)).toBe('');
 const shown=renderToStaticMarkup(<AlphaOutfitStyles state={test} tier={1} t={ru} ru disabled={false} confirm={async()=>true}/>);
 expect(shown).toContain('Смешанный комплект сохраняет бонусы вещей');
 expect(shown).toContain('data-testid="alpha-style-review-movement"');
 expect(shown).toContain('data-testid="alpha-style-review-precision"');
 expect(nextSetLedger(test,undefined,'balanced',undefined,undefined,undefined,true).outfitStyle).toBeUndefined();
});
it('matches the worn ordinary Live ledger only after the exact style fits; racket/grip and payout history stay unchanged',()=>{
 const style=describeAlphaOutfitStyles(test.archive).find(s=>s.id==='precision')!;
 const req=styleFitting(test,style)!;const worn=applyKitFitting(test,req);
 expect(kitFittingCommitted(worn,req)).toBe(true);
 expect(worn.archive?.equipped).toMatchObject({racket:'1:racket:rare',overgrip:'1:overgrip:common'});
 expect(worn.archive?.cases).toEqual(test.archive.cases);expect(worn.archive?.ppHalf).toBe(test.archive.ppHalf);
 const intact=nextSetLedger(worn,undefined,'balanced',undefined,undefined,undefined,true);
 expect(intact.outfitStyle).toEqual({agility:0,control:.1});
 expect(renderToStaticMarkup(<NextSetLedger rows={intact} t={en} ru={false}/>)).toContain('Control +0.1');
 expect(nextSetLedger(worn,undefined,'balanced').outfitStyle).toBeUndefined();
});
