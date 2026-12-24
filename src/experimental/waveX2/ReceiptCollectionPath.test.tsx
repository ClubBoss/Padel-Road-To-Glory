import { CollectionMasteryProvider, earnedRecord } from '../collectionMastery/context';
import { expect,it,vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { archiveModel, type ArchiveCase } from '../bplus/archive';
import { masteryChest } from '../bplus/equipmentMastery';
import { createArchiveCareer } from '../v10g/sportFirst';
import { receiptCollectionPath,ReceiptCollectionPath,ReceiptOutfitFitting } from './ReceiptCollectionPath';
import { applyPastSeriesCase,pastSeriesCaseQuote,readPastSeriesReceipt } from './pastSeriesCase';

const initial=createArchiveCareer(1000,'sport-stable');
const owned=['1:jersey:common','1:shorts:common','1:shoes:common'] as const;
const chest:ArchiveCase={tier:1,seq:1,kind:'sport',draws:[{id:owned[2],duplicate:true}],cashCents:25,ppHalf:-24,masteryChest:masteryChest(1,false,99)};
const state={...initial,cleared:1,archive:{...initial.archive!,owned:[...owned],equipped:{shoes:owned[2]},cases:[chest],equipmentMastery:1 as const,outfitStyles:1 as const,outfitPacing:2 as const,ppHalf:96}};
it('routes a committed duplicate to its exact worn item and the actual missing clothing item, never grants a reward',()=>{
 const raw=JSON.stringify(state);
 const path=receiptCollectionPath(state,chest)!;
 expect(path.items).toEqual([owned[2]]);
 expect(path.goal).toMatchObject({kind:'rarity',tier:1,rarity:'common',ownedCount:3});
 expect(path.missing).toBe('1:wristband:common');
 const markup=renderToStaticMarkup(<ReceiptCollectionPath state={state} receipt={chest} t={en=>en} inspect={()=>{}}/>);
 expect(markup).toContain('wx-receipt-inspect-exact');
 expect(markup).toContain('1:shoes:common');
 expect(markup).toContain('wx-receipt-next-collection');
 expect(markup).toContain('1:wristband:common');
 expect(markup).toContain('A case does not guarantee this item.');
 expect(JSON.stringify(state)).toBe(raw);
 expect(receiptCollectionPath(state,{...chest})).toBeUndefined();
 expect(receiptCollectionPath({...state,archive:{...state.archive,owned:[]}},chest)).toBeUndefined();
});
it('accepts the actual committed past-series purchase receipt only after the existing transaction',()=>{
 const quote=pastSeriesCaseQuote(state,1)!;
 expect(quote).toBeDefined();
 const next=applyPastSeriesCase(state,quote);
 expect(next).not.toBe(state);
 const receipt=readPastSeriesReceipt(next,quote)!;
 expect(receipt).toBeDefined();
 const path=receiptCollectionPath(next,receipt)!;
 expect(path.items).toEqual(receipt.draws.map(d=>d.id));
 expect(path.items.every(id=>next.archive!.owned.includes(id))).toBe(true);
 if(path.missing) expect(next.archive!.owned.includes(path.missing)).toBe(false);
 expect(path.items.every(id=>archiveModel(id).tier===1)).toBe(true);
 expect(receiptCollectionPath(state,receipt)).toBeUndefined();
});

it('keeps exact collection links with a compact, localized progress strip in the visual pilot',()=>{
 vi.stubGlobal('window',{location:{pathname:'/playtest',hostname:'127.0.0.1',search:'?visualPilot1=1'}});
 try {
   for(const ru of [false,true]){
     const html=renderToStaticMarkup(<CollectionMasteryProvider value={{variant:2,record:earnedRecord('fixture',undefined)}}>
       <ReceiptCollectionPath state={state} receipt={chest} t={(en,loc)=>ru?loc:en} inspect={()=>{}}/>
     </CollectionMasteryProvider>);
     expect(html).toContain('value="3" max="4"');
     expect(html).toContain(ru?'Не хватает:':'Missing:');
     expect(html).toContain('data-model="1:wristband:common"');
     expect(html).toContain('data-model="1:shoes:common"');
   }
 } finally { vi.unstubAllGlobals(); }
});

it('celebrates the receipt that introduced the fourth exact clothing item, not any subsequent duplicate',()=>{
 const shorts: ArchiveCase={...chest,kind:'earned',seq:5,milestone:'milestone:first-win',draws:[{id:'1:shorts:common',duplicate:false}]};
 const shirt: ArchiveCase={...chest,kind:'earned',seq:9,milestone:'win:0:2',draws:[{id:'1:jersey:common',duplicate:false}]};
 const band: ArchiveCase={...chest,kind:'sport',seq:9,draws:[{id:'1:wristband:common',duplicate:false}]};
 const shoes: ArchiveCase={...chest,kind:'earned',seq:13,milestone:'milestone:title:1',draws:[{id:'1:shoes:common',duplicate:false}]};
 // Unit fixture mirrors the genuine B13 chronology, not a sporting or acquisition simulation.
 const final={...state,matchSeq:30,archive:{...state.archive,cases:[shorts,shirt,band,shoes,chest],owned:['1:shorts:common','1:jersey:common','1:wristband:common','1:shoes:common'] as typeof state.archive.owned}};
 const unchanged=JSON.stringify(final);
 expect(receiptCollectionPath(final,band)?.completed).toEqual([]);
 expect(receiptCollectionPath(final,shoes)?.completed.map(row=>[row.kind,row.id])).toEqual([['rarity','1:common']]);
 expect(receiptCollectionPath(final,chest)?.completed).toEqual([]);
 expect(receiptCollectionPath(final,{...shoes})).toBeUndefined();
 const incomplete={...final,archive:{...final.archive,owned: final.archive.owned.filter(id=>id!=='1:jersey:common')}};
 expect(receiptCollectionPath(incomplete,shoes)?.completed).toEqual([]);
 for(const ru of [false,true]){
   const html=renderToStaticMarkup(<ReceiptCollectionPath state={final} receipt={shoes} ru={ru} t={(en,loc)=>ru?loc:en} inspect={()=>{}} confirm={async()=>false}/>);
   expect(html).toContain('wx-receipt-outfit-complete');
   expect(html).toContain(ru?'Комплект собран':'Outfit completed');
   expect(html).not.toContain('wx-receipt-next-collection');
   expect(html).toContain('wx-receipt-review-outfit');
   const handoff=renderToStaticMarkup(<ReceiptOutfitFitting state={final} receipt={shoes} t={(en,loc)=>ru?loc:en} ru={ru}
     disabled={false} reviewInGear={()=>{}}/>);
   expect(handoff).toContain('wx-receipt-outfit-complete');
   expect(handoff).toContain('wx-receipt-outfit-gear');
   expect(handoff).not.toContain('wx-receipt-review-outfit');
 }
 expect(JSON.stringify(final)).toBe(unchanged);
});
