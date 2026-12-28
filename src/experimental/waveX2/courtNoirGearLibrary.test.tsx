import {renderToStaticMarkup} from 'react-dom/server';
import {afterEach, expect, it, vi} from 'vitest';
import {careerWorldUrl} from '../../../scripts/career-world-profile.mjs';
import {createArchiveCareer} from '../v10g/sportFirst';
import {CollectionPanel, focusCollectionInspection} from './CollectionPanel';
import {UpgradeTargetPanel} from '../collectionMastery/UpgradeTargetPanel';
import {MergeShelf} from '../careerWorld/MergeShelf';
import {KitFittingPanel} from './KitFittingPanel';
import {createKitFitting} from './kitFitting';
import {KitEffect} from '../careerWorld/CourtEffect';
import type {ArchiveCase, ArchiveProgress, ModelId} from '../bplus/archive';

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
  expect(html).toContain('All models');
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
