import {renderToStaticMarkup} from 'react-dom/server';
import {describe,expect,it} from 'vitest';
import {describeAlphaOutfits} from '../bplus/alphaOutfits';
import type {ArchiveLoadout,ArchiveProgress} from '../bplus/archive';
import {createArchiveCareer} from '../v10g/sportFirst';
import {prepareDeltaMatch} from '../w19/deltaEngine';
import {applyKitFitting,kitFittingCommitted,kitFittingPreview} from './kitFitting';
import {AlphaOutfitFitting,outfitReview} from './AlphaOutfitFitting';
import {CollectionPanel} from './CollectionPanel';

const raw=createArchiveCareer(1796800400000,'sport-stable');
const kit:ArchiveLoadout={racket:'1:racket:rare',overgrip:'1:overgrip:epic'};
const clothes:ArchiveProgress['owned']=['1:jersey:common','1:shorts:rare','1:shoes:epic','1:wristband:rare'];
const pilot={...raw,archive:{...raw.archive!,equipmentMastery:1 as const,owned:[...Object.values(kit),...clothes],equipped:kit}};
const t=(en:string,ru:string)=>en||ru;
const ownedOutfit=(s:typeof raw)=>describeAlphaOutfits(s.archive)[0]!;
describe('wearing four owned clothes through the settled-career kit transaction',()=>{
 it('applies precisely four slots atomically, preserves racket/grip and the entire reward ledger',()=>{
  const request=outfitReview(pilot,ownedOutfit(pilot))!;
  expect(Object.keys(request.changes).sort()).toEqual(['jersey','shoes','shorts','wristband']);
  expect(kitFittingPreview(pilot,request)?.after).toMatchObject(kit);
  const committed=applyKitFitting(pilot,request);
  expect(kitFittingCommitted(committed,request)).toBe(true);
  expect(ownedOutfit(committed)).toMatchObject({ownedCount:4,wornCount:4,collected:true,fullyWorn:true});
  expect(applyKitFitting(committed,request)).toBe(committed);
  expect(committed.archive?.cases).toEqual(pilot.archive.cases);
  expect(committed.archive?.ppHalf).toBe(pilot.archive.ppHalf);
  expect(committed.athlete.economy).toEqual(pilot.athlete.economy);
  expect(committed.matchSeq).toBe(pilot.matchSeq);
 });
 it('does not offer an incomplete, stale, drafted, or active trial kit',()=>{
  const incomplete={...pilot,archive:{...pilot.archive,owned:pilot.archive.owned.filter(id=>id!=='1:shorts:rare')}};
  expect(outfitReview(incomplete,ownedOutfit(incomplete))).toBeUndefined();
  const draft=prepareDeltaMatch(pilot,false,'balanced');
  expect(draft.draft).toBeTruthy();
  expect(outfitReview(draft,ownedOutfit(draft))).toBeUndefined();
  const request=outfitReview(pilot,ownedOutfit(pilot))!;
  const stale={...pilot,archive:{...pilot.archive,revision:pilot.archive.revision+1}};
  expect(applyKitFitting(stale,request)).toBe(stale);
 });
 it('reports an earned non-currency badge and keeps the normal shelf untouched',()=>{
  const view=(state:typeof raw)=>renderToStaticMarkup(<CollectionPanel living initialOpen initialView="set"
    state={state} disabled={false} ru={false} t={t} onEquip={()=>{}} onFitCollection={async()=>true}/>);
  expect(view(pilot)).toContain('data-testid="alpha-outfit-badge"');
  expect(view(pilot)).toContain('data-testid="alpha-outfit-review"');
  expect(view({...pilot,archive:{...pilot.archive,equipmentMastery:undefined}})).not.toContain('data-testid="alpha-outfit"');
  const ru=renderToStaticMarkup(<AlphaOutfitFitting state={pilot} tier={1} ru={true}
    t={(_,ru)=>ru} disabled confirm={async()=>true}/>);
  expect(ru).toContain('Собрано 4/4 · Надето 0/4');
  expect(ru).toContain('без валюты');
  expect(ru).not.toContain('data-testid="alpha-outfit-review"');
 });
});
