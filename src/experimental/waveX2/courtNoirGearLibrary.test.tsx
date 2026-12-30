import {renderToStaticMarkup} from 'react-dom/server';
import {afterEach, expect, it, vi} from 'vitest';
import {careerWorldUrl} from '../../../scripts/career-world-profile.mjs';
import {createArchiveCareer} from '../v10g/sportFirst';
import {CollectionPanel, focusCollectionInspection} from './CollectionPanel';
import {UpgradeTargetPanel, selectUpgradeTargetModel} from '../collectionMastery/UpgradeTargetPanel';
import {MergeShelf} from '../careerWorld/MergeShelf';
import {KitFittingPanel} from './KitFittingPanel';
import {createKitFitting} from './kitFitting';
import {KitCourtReadout} from './KitCourtReadout';
import {KitEffect} from '../careerWorld/CourtEffect';
import {CollectionItemMastery} from './CollectionItemIdentity';
import {ReceiptDraws} from './GearDecision';
import type {ArchiveCase, ArchiveLoadout, ArchiveProgress, ModelId} from '../bplus/archive';

const base=createArchiveCareer(1000,'sport-stable');
const jersey:ModelId='1:jersey:common', spare:ModelId='1:jersey:rare';
const archive:ArchiveProgress={...base.archive!,owned:[jersey,spare],equipped:{jersey},equipmentMastery:1,upgradeTargetV1:2,ppHalf:0};
const state={...base,archive};
afterEach(()=>vi.unstubAllGlobals());
function screen(picked?:ModelId,noir=true,view:'slot'|'set'='slot'){
  vi.stubGlobal('window',{location:careerWorldUrl()});
  return renderToStaticMarkup(<CollectionPanel initialOpen living courtNoir={noir} initialPicked={picked} initialView={view} state={state} t={en=>en} ru={false} disabled={false} onEquip={()=>{}}/>);
}
it('opens the current shelf on an actual owned slot, with a reachable route to every slot and ownership filter',()=>{
  const html=screen();expect(html).toContain('data-testid="cn-catalog-slot"');expect(html).toMatch(/<button[^>]*aria-pressed="true"[^>]*data-testid="wx-col-slot-jersey"|<button[^>]*data-testid="wx-col-slot-jersey"[^>]*aria-pressed="true"/);
  expect(html).toContain('data-testid="cn-catalog-filter"');expect(html).toContain('data-testid="wx-col-model-1:jersey:common"');
  for(const slot of ['racket','jersey','overgrip','wristband','shorts','shoes']) expect(html).toContain('data-testid="wx-col-slot-'+slot+'"');
  for(const filter of ['all','owned','missing']) expect(html).toContain('data-testid="wx-col-filter-'+filter+'"');
  expect(screen(undefined,false)).toContain('data-testid="wx-col-slot-racket"');
});
it('opens one model detail with an explicit way back; no other models compete with it and unowned gear cannot be worn',()=>{
  const html=screen('1:racket:epic');expect(html).toContain('data-testid="cn-back-models"');expect(html).toContain('data-model="1:racket:epic"');expect(html).not.toContain('data-testid="wx-col-model-');expect(html).not.toContain('data-testid="wx-col-equip"');expect(screen(spare)).toContain('data-testid="wx-col-equip"');
});
it('shows the six-slot set before optional odds and outfit information',()=>{
  const html=screen(undefined,true,'set');
  expect(html.indexOf('data-testid="wx-col-set"')).toBeLessThan(html.indexOf('data-testid="cn-series-details"'));
  expect(html).toContain('data-testid="cn-rarity-choice"');
});
it('keeps the paid target separate from collecting earned copies, with an actual selected item and no purchase when short',()=>{
  vi.stubGlobal('window',{location:careerWorldUrl()});
  const html=renderToStaticMarkup(<UpgradeTargetPanel courtNoir state={state} t={en=>en} disabled={false} buy={()=>{}}/>);
  expect(html).toContain('data-testid="cn-target-identity"');expect(html).toContain('data-testid="cn-change-target"');expect(html).toContain('data-testid="cn-change-target-1:jersey:common"');expect(html).toContain('data-testid="cn-change-target-1:jersey:rare"');expect(html).toContain('not guaranteed');
  expect(html).toMatch(/<button[^>]*data-testid="upgrade-target-buy"[^>]*disabled/);
});
it('keeps the actually recorded level for the selected model and offers all other owned items on demand',()=>{
  const html=renderToStaticMarkup(<MergeShelf courtNoir selected={spare} archive={archive} ru={false} t={en=>en}/>);
  expect(html).toContain('data-testid="cn-merge-feature" data-model="1:jersey:rare"');
  expect(html).toContain('data-testid="equipment-mastery-item-1:jersey:common"');
  expect(html).not.toContain('data-testid="equipment-mastery-item-1:jersey:rare"');
  expect(html).toContain('data-testid="cn-merge-copy-meter"');
  expect(html).toContain('data-testid="cn-merge-copy-meter-1:jersey:common"');
});

it('aligns a model inspection at the back control (including keyboard/receipt handoffs), not after it',()=>{
  const inspection={scrollIntoView:vi.fn(),focus:vi.fn()},back={scrollIntoView:vi.fn(),focus:vi.fn()};
  focusCollectionInspection(inspection as unknown as HTMLElement,back as unknown as HTMLButtonElement,true);
  expect(back.scrollIntoView).toHaveBeenCalledWith({block:'start',behavior:'instant'});
  expect(back.focus).toHaveBeenCalledWith({preventScroll:true});
  expect(inspection.scrollIntoView).not.toHaveBeenCalled();
  focusCollectionInspection(inspection as unknown as HTMLElement,null,false);
  expect(inspection.scrollIntoView).toHaveBeenCalledWith({block:'start',behavior:'instant'});
  expect(inspection.focus).not.toHaveBeenCalled();
});

it('opens the copy search with the real price and keeps detailed upgrade maths behind its rules, not next to the price',()=>{
  vi.stubGlobal('window',{location:careerWorldUrl()});
  const html=renderToStaticMarkup(<UpgradeTargetPanel courtNoir state={state} t={en=>en} disabled={false} buy={()=>{}}/>);
  expect(html).toContain('Targeted case');
  expect(html.indexOf('data-testid="upgrade-target-rules"')).toBeLessThan(html.indexOf('data-testid="upgrade-target-gain"'));
  expect(html).toMatch(/Copy not guaranteed|copy is not guaranteed/i);
});

it('shows each available fitting slot and worn/owned model directly as choices, never applies them on render',()=>{
  vi.stubGlobal('window',{location:careerWorldUrl()});
  const sh:ModelId='1:shorts:common',shSpare:ModelId='1:shorts:rare';
  const fixture={...state,archive:{...archive,owned:[jersey,spare,sh,shSpare],equipped:{jersey,shorts:sh}}};
  const confirm=vi.fn(async()=>true);
  const html=renderToStaticMarkup(<KitFittingPanel state={fixture} courtNoir embedded disabled={false} ru={false} t={en=>en} confirm={confirm}/>);
  expect(html).toContain('data-testid="cn-fit-slot-jersey"');expect(html).toContain('data-testid="cn-fit-slot-shorts"');
  expect(html).toContain('data-status="Worn"');expect(html).toContain('data-status="Owned"');
  expect(confirm).not.toHaveBeenCalled();
  const proposed=createKitFitting(fixture,{jersey:spare})!;
  const withPreview=renderToStaticMarkup(<KitFittingPanel state={fixture} courtNoir embedded disabled={false} ru={false} t={en=>en} confirm={confirm} initialFitting={proposed} presetNamespace="fixture"/>);
  expect(withPreview.indexOf('data-testid="wx-kit-fit-confirm"')).toBeLessThan(withPreview.indexOf('data-testid="wx-owned-kit-presets"'));
  expect(confirm).not.toHaveBeenCalled();
});

it('defaults the English shelf to six collected slots, preserves separate racket models and offers one missing step',()=>{
  vi.stubGlobal('window',{location:careerWorldUrl()});
  const drive:ModelId='1:racket:common:drive', control:ModelId='1:racket:common:precision';
  const receipt:ArchiveCase={kind:'sport',seq:1,tier:1,draws:[{id:drive,duplicate:true}],ppHalf:0,cashCents:25,masteryChest:{version:1,pricePpHalf:24,bonusPpHalf:0}};
  const fixture={...state,archive:{...archive,racketRolesV1:1 as const,owned:[drive,control,jersey],equipped:{racket:drive,jersey},cases:[receipt]}};
  const render=(initialView?:'slot'|'set')=>renderToStaticMarkup(<CollectionPanel courtNoir initialOpen living initialView={initialView} state={fixture} ru={false} t={en=>en} disabled={false} onEquip={()=>{}}/>);
  const html=render();
  expect(html).toContain('data-testid="cn-earned-set"');
  expect(html.match(/data-testid="cn-basic-slot-/g)).toHaveLength(6);
  expect(html).toContain('2/6 collected');
  expect(html).toContain('Either racket shape');
  expect(html).toContain('data-testid="cn-next-missing"');
  expect(html).toContain('Catalogue');
  expect(html).toMatch(/<details[^>]*data-testid="cn-rarity-details"[^>]*>/);
  expect(html).not.toMatch(/<details[^>]*data-testid="cn-rarity-details"[^>]*open/);
  const models=render('slot');
  expect(models).toContain('data-testid="wx-col-model-1:racket:common:drive"');
  expect(models).toContain('data-testid="wx-col-model-1:racket:common:precision"');
  expect(models).toMatch(/data-testid="cn-col-copy-1:racket:common:drive"[^>]*>[\s\S]*?1\/3/);
  expect(models).toMatch(/data-testid="cn-col-copy-1:racket:common:precision"[^>]*>[\s\S]*?0\/1/);
});
it('offers a direct upgrade slot picker and only exact models from the selected slot, without buying',()=>{
  vi.stubGlobal('window',{location:careerWorldUrl()});
  const sh:ModelId='1:shorts:common';const fixture={...state,archive:{...archive,owned:[jersey,spare,sh]}};
  const buy=vi.fn();
  const html=renderToStaticMarkup(<UpgradeTargetPanel courtNoir state={fixture} picked={jersey} onPick={()=>{}} t={en=>en} disabled={false} buy={buy}/>);
  expect(html).toContain('data-testid="cn-upgrade-slot-jersey"');expect(html).toContain('data-testid="cn-upgrade-slot-shorts"');
  expect(html).toContain('data-testid="cn-change-target-1:jersey:common"');expect(html).toContain('data-testid="cn-change-target-1:jersey:rare"');
  expect(html).not.toContain('data-testid="cn-change-target-1:shorts:common"');expect(buy).not.toHaveBeenCalled();
});
it('keeps exact court physics on demand beneath a truthful compact fitting decision',()=>{
  vi.stubGlobal('window',{location:careerWorldUrl()});
  const html=renderToStaticMarkup(<KitEffect state={state} kit={{jersey:spare}} ru={false} t={en=>en} compactDecision/>);
  expect(html).toContain('data-testid="cn-fit-tradeoff"');
  expect(html).toMatch(/<details[^>]*data-testid="cn-fit-court-details"[^>]*>/);
  expect(html).not.toMatch(/<details[^>]*data-testid="cn-fit-court-details"[^>]*open/);
  expect(html).toContain('Before and after');
});

it('puts the exact chosen model progress before alternative controls and free review before a paid target',()=>{
  vi.stubGlobal('window',{location:careerWorldUrl()});
  const buy=vi.fn(),review=vi.fn(),fixture={...state,archive:{...archive,ppHalf:58}};
  const html=renderToStaticMarkup(<UpgradeTargetPanel courtNoir state={fixture} picked={spare} onPick={()=>{}} t={en=>en} disabled={false} buy={buy} reviewFit={review}/>);
  const progress=html.indexOf('data-testid="upgrade-target-progress"'),selector=html.indexOf('data-testid="cn-owned-targets"'),paid=html.indexOf('data-testid="upgrade-target-buy"'),fit=html.indexOf('data-testid="upgrade-target-fit"');
  expect(progress).toBeGreaterThan(-1);expect(progress).toBeLessThan(selector);
  expect(fit).toBeGreaterThan(-1);expect(fit).toBeLessThan(paid);
  expect(html).toContain('0/1 exact copies');expect(html).toContain('copy not guaranteed');
  expect(html).toContain('data-testid="cn-target-fit-details"');
  expect(buy).not.toHaveBeenCalled();expect(review).not.toHaveBeenCalled();
});

it('offers a direct existing Find copies action for the exact featured owned model only when eligible',()=>{
  const find=vi.fn();
  const show=(eligible:boolean)=>renderToStaticMarkup(<MergeShelf courtNoir selected={spare} archive={archive} ru={false} t={en=>en}
    canFindCopies={id=>eligible&&id===spare} onFindCopies={find}/>);
  expect(show(true)).toContain('data-testid="cn-merge-find-copies" data-model="1:jersey:rare"');
  expect(show(false)).not.toContain('data-testid="cn-merge-find-copies"');
  expect(show(true)).toContain('Rare · Tier 1');
  expect(find).not.toHaveBeenCalled();
});

it('uses the same total copy progress on the Court Noir exact model page as the gear and copy shelves',()=>{
  const html=renderToStaticMarkup(<CollectionItemMastery archive={archive} id={jersey} copies={1} compact t={en=>en}/>);
  expect(html).toContain('1/3 exact copies');expect(html).toContain('Level 2');
  expect(html).toContain('data-testid="cn-model-mastery-details"');
  const legacy=renderToStaticMarkup(<CollectionItemMastery archive={archive} id={jersey} copies={1} t={en=>en}/>);
  expect(legacy).toContain('0/2 copies');expect(legacy).not.toContain('1/3 exact copies');
});

it('shows the real worn court reference glance and shows at once what the kit alone adds',()=>{
  const html=renderToStaticMarkup(<KitEffect state={state} ru={false} t={en=>en} compactStats/>);
  expect(html).toContain('data-testid="cn-kit-glance"');
  expect(html.match(/cn-kit-glance-bar/g)).toHaveLength(3);
  expect(html).toContain('from gear');
  expect(html).not.toContain('<details');
  expect(html).toContain('Drive');expect(html).toContain('Running');expect(html).toContain('Accuracy');
});

it('puts Apply and Keep before optional exact court numbers while retaining the same preview and no automatic save',()=>{
  vi.stubGlobal('window',{location:careerWorldUrl()});
  const sh:ModelId='1:shorts:common',ss:ModelId='1:shorts:rare';
  const fixture={...state,archive:{...archive,owned:[jersey,spare,sh,ss],equipped:{jersey,shorts:sh}}};
  const confirm=vi.fn(async()=>true),proposed=createKitFitting(fixture,{jersey:spare})!;
  const effect=(kit:ArchiveLoadout)=><KitEffect state={fixture} kit={kit} ru={false} t={en=>en} compactDecision decisionPart="glance"/>;
  const effectDetails=(kit:ArchiveLoadout)=><KitEffect state={fixture} kit={kit} ru={false} t={en=>en} compactDecision decisionPart="details"/>;
  const html=renderToStaticMarkup(<KitFittingPanel courtNoir embedded state={fixture} ru={false} t={en=>en} disabled={false} confirm={confirm}
    initialFitting={proposed} effect={effect} effectDetails={effectDetails}/>);
  const exact=html.indexOf('data-testid="cn-fit-court-details"');
  expect(exact).toBeGreaterThan(html.indexOf('data-testid="wx-kit-fit-confirm"'));
  expect(exact).toBeGreaterThan(html.indexOf('data-testid="cw-fit-clear"'));
  expect(html.match(/data-testid="cn-fit-court-details"/g)).toHaveLength(1);
  expect(confirm).not.toHaveBeenCalled();
});

it('does not mislabel an authored Court Noir shoes/shorts receipt as a slot icon',()=>{
  vi.stubGlobal('window',{location:careerWorldUrl()});
  const sh:ModelId='1:shorts:rare';
  const receipt:ArchiveCase={kind:'sport',seq:1,tier:1,draws:[{id:sh,duplicate:false}],ppHalf:-24,cashCents:25,masteryChest:{version:1,pricePpHalf:24,bonusPpHalf:0}};
  const fixture={...archive,owned:[sh],cases:[receipt]};
  const html=renderToStaticMarkup(<ReceiptDraws receipt={receipt} archive={fixture} equipped={{}} ru={false} t={en=>en} compact casualReceipt/>);
  expect(html).toContain('data-art="career"');expect(html).not.toContain('Slot icon');
  expect(renderToStaticMarkup(<ReceiptDraws receipt={receipt} archive={fixture} equipped={{}} ru={false} t={en=>en} compact/>)).toContain('Slot icon');
});

it('returns from an exact model selection to the newly selected target and its action, without selecting another model',()=>{
  const select=vi.fn(),scrollIntoView=vi.fn(),focus=vi.fn();
  const anchor=()=>({scrollIntoView,focus}) as unknown as HTMLElement;
  let frame:FrameRequestCallback|undefined;
  vi.stubGlobal('requestAnimationFrame',(cb:FrameRequestCallback)=>{frame=cb;return 1;});
  selectUpgradeTargetModel(spare,select,anchor);
  expect(select).toHaveBeenCalledExactlyOnceWith(spare);
  expect(scrollIntoView).not.toHaveBeenCalled();
  expect(frame).toBeDefined();
  frame!(0);
  expect(scrollIntoView).toHaveBeenCalledWith({block:'center',behavior:'instant'});
  expect(focus).toHaveBeenCalledWith({preventScroll:true});
  selectUpgradeTargetModel(jersey,select);
  expect(select).toHaveBeenLastCalledWith(jersey);
});

it('renders player-first full-width detail card, rarity pills, plain-English stats, and truthful verdict cues without altering rules',()=>{
  vi.stubGlobal('window',{location:careerWorldUrl()});
  const detail=screen('1:racket:epic');
  expect(detail).toContain('cn-inspect-card');
  expect(detail).toContain('data-grade="epic"');
  expect(detail).toContain('cn-rarity-pill');
  expect(detail).toContain('Tier 1');
  expect(detail).toContain('Power');
  expect(detail).not.toContain('PWR');

  const weakerSpare:ModelId='1:jersey:common', wornRare:ModelId='1:jersey:rare';
  const weakFixture={...state,archive:{...archive,owned:[weakerSpare,wornRare],equipped:{jersey:wornRare},ppHalf:48}};
  const targetHtml=renderToStaticMarkup(<UpgradeTargetPanel courtNoir state={weakFixture} picked={weakerSpare} onPick={()=>{}} t={en=>en} disabled={false} buy={()=>{}} reviewFit={()=>{}}/>);
  expect(targetHtml).toContain('Weaker than worn · compare before fitting');
  expect(targetHtml).toContain('Copies level up automatically. Targeted case · copy not guaranteed.');
});

it('keeps the model grid in view by putting the optional ownership filters behind one labelled control',()=>{
  const html=screen();
  expect(html).toMatch(/<details[^>]*data-testid="cn-catalog-filter-drawer"[^>]*>/);
  expect(html).not.toMatch(/<details[^>]*data-testid="cn-catalog-filter-drawer"[^>]*\bopen(?:=|>| )/);
  expect(html).toContain('data-testid="wx-col-filter-owned"');
  expect(html).toContain('data-testid="wx-col-model-1:jersey:common"');
});

it('shows the six collection slots first in stable equipment order; the missing action remains available',()=>{
  const html=screen(undefined,true,'set');
  const rack=html.indexOf('data-testid="cn-basic-slot-racket"');
  const shoes=html.indexOf('data-testid="cn-basic-slot-shoes"');
  const jersey=html.indexOf('data-testid="cn-basic-slot-jersey"');
  const next=html.indexOf('data-testid="cn-next-missing"');
  expect(rack).toBeGreaterThan(-1);
  expect(rack).toBeLessThan(shoes);
  expect(shoes).toBeLessThan(jersey);
  expect(jersey).toBeLessThan(next);
});

it('renders S30 collectible cards with real copy progress without changing prior compact fit',()=>{
  vi.stubGlobal('window',{location:careerWorldUrl()});
  const receipt:ArchiveCase={kind:'sport',seq:1,tier:1,draws:[{id:jersey,duplicate:true}],ppHalf:0,cashCents:25,masteryChest:{version:1,pricePpHalf:24,bonusPpHalf:0}};
  const sh:ModelId='1:shorts:common', shSpare:ModelId='1:shorts:rare';
  const fixture={...state,archive:{...archive,owned:[jersey,spare,sh,shSpare],equipped:{jersey,shorts:sh},cases:[receipt]}};
  const catHtml=renderToStaticMarkup(<CollectionPanel courtNoir initialOpen living initialView="slot" state={fixture} ru={false} t={en=>en} disabled={false} onEquip={()=>{}}/>);
  expect(catHtml).toContain('cn-col-card');
  expect(catHtml).toContain('cn-col-status-pill is-equipped');
  // Owned spares have an explicit badge; missing pieces show their actual art and source, not an ownership badge.
  const spareCard = catHtml.match(/data-testid="wx-col-model-1:jersey:rare"[^>]*>[\s\S]*?<\/button>/)?.[0];
  const missingCard = catHtml.match(/data-testid="wx-col-model-1:jersey:epic"[^>]*>[\s\S]*?<\/button>/)?.[0];
  expect(spareCard).toContain('cn-col-status-pill is-owned');
  expect(missingCard).toContain('In T1 cases');
  expect(missingCard).toContain('alpha-item-frame');
  expect(missingCard).not.toMatch(/cn-col-status-pill is-(?:owned|equipped|missing)/);
  expect(catHtml).not.toContain('In current cases');
  expect(catHtml).toMatch(/data-testid="cn-col-copy-1:jersey:common"[^>]*>[\s\S]*?Lv 2[\s\S]*?1\/3/);

  const legacyHtml=renderToStaticMarkup(<CollectionPanel courtNoir initialOpen living initialView="slot" state={{...fixture, archive:{...fixture.archive,equipmentMastery:undefined}}} ru={false} t={en=>en} disabled={false} onEquip={()=>{}}/>);
  // A worn legacy item with mastery disabled is still owned, not merely available in a case.
  const legacyCard=legacyHtml.match(/data-testid="wx-col-model-1:jersey:common"[^>]*>[\s\S]*?<\/button>/)?.[0];
  expect(legacyCard).toBeDefined();
  expect(legacyCard).not.toContain('In current cases');
  const confirm=vi.fn(async()=>true);
  const initialFit=renderToStaticMarkup(<KitFittingPanel courtNoir embedded state={fixture} ru={false} t={en=>en} disabled={false} confirm={confirm}/>);
  expect(initialFit).not.toContain('cn-grid-picks');
  expect(initialFit).toContain('Preview gear. Apply to equip.');
  expect(confirm).not.toHaveBeenCalled();
});

it('uses a single opponent heading, attributed actual court values and retains gear contribution on demand',()=>{
  const html=renderToStaticMarkup(<KitCourtReadout state={state} mode="versus"/>);
  expect(html).toContain('Court reference comparison');expect(html).toContain('Rivals');
  expect(html.match(/data-side="you"/g)).toHaveLength(3);
  expect(html.match(/data-side="them"/g)).toHaveLength(3);
  expect(html).toContain('Gear contribution &amp; stat guide');expect(html).toContain('Without gear');
  expect(html).not.toContain('Behind ');
});
it('shows starter as worn only when the selected slot actually has no recorded equipped item',()=>{
  vi.stubGlobal('window',{location:careerWorldUrl()});
  const a:ModelId='1:racket:common', b:ModelId='1:shorts:common';
  const fixture={...state,archive:{...archive,owned:[a,b],equipped:{}}};
  const confirm=vi.fn(async()=>true);
  const html=renderToStaticMarkup(<KitFittingPanel state={fixture} courtNoir embedded disabled={false} ru={false} t={en=>en} confirm={confirm}/>);
  expect(html).toContain('cn-fit-starter-worn');expect(html).toContain('Starter racket');
  expect(html).toContain('data-status="Owned"');expect(confirm).not.toHaveBeenCalled();
});
