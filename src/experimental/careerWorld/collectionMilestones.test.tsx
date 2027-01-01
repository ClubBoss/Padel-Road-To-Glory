import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { freshArchive, type ArchiveCase, type ArchiveProgress, type ModelId } from '../bplus/archive';
import type { ManualMergeClaim } from '../bplus/manualMerge';
import { rarityPoolModelsFor } from '../bplus/rarityPool';
import { createDelta } from '../w19/deltaEngine';
import { freshInc } from '../incrementalV02/state';
import { freshCareerBlock } from '../careerReputation/model';
import { freshWorldBlock } from './model';
import { achievements, tally } from './achievements';
import { veiled } from './sealedCases';
import { collectionMilestones, isLocalCollectionMilestonesUrl } from './collectionMilestoneModel';
import { CollectionMilestones } from './CollectionMilestones';

// Synthetic readout boundaries; no actual earned career or reward is simulated here.
const initial:ArchiveProgress={...freshArchive('sport-stable'),rarityPoolV1:7,manualMergeV1:{version:1,claims:[]}};
const catalogue=rarityPoolModelsFor(initial);
const [commonA,commonB]=catalogue.filter(m=>m.rarity==='common').map(m=>m.id);
const rare=catalogue.find(m=>m.rarity==='rare')!.id, hidden=catalogue.find(m=>m.rarity==='ultra')!.id;
const awarded=(id:ModelId,duplicate=false)=>( {kind:'earned',seq:1,tier:1,draws:[{id,duplicate}],ppHalf:0,cashCents:25,masteryChest:{version:1,bonusPpHalf:0,pricePpHalf:0}} as ArchiveCase );
const claim=(id:ModelId,levels:readonly (2|3|4|5)[],offset:number):ManualMergeClaim[]=>levels.map((level,i)=>({id,level,caseCount:12,matchSeq:1,revision:offset+i}));
const concealed=awarded(hidden);
const archive:ArchiveProgress={...initial,owned:[commonA!,commonB!,rare,hidden,commonA!],cases:[awarded(commonA!),awarded(commonB!),awarded(rare),...Array.from({length:10},()=>awarded(commonB!,true)),concealed],manualMergeV1:{version:1,claims:[...claim(commonA!,[2,3,4,5],12),...claim(rare,[2,3],16)]}};
const state={...createDelta(1000),archive};
const known=veiled(state,[concealed]).archive!;
const http='http:'+'//',https='https:'+'//';
const local=http+'127.0.0.1:3000/?lang=en#collectionMilestonesTest=1';

describe('collection recognition-only test',()=>{
  it('uses exact catalog identities and six independent rarity tracks; never reveals an unopened new model',()=>{
    const before=structuredClone(archive);
    const read=collectionMilestones(known)!;
    expect(read.total).toBe(108);expect(read.discovered).toBe(3);expect(read.maxed).toBe(1);
    expect(read.rarities.map(r=>r.total)).toEqual([18,18,18,18,18,18]);
    expect(read.rarities[0]!.discovered).toMatchObject({count:2,earned:[1],next:6});
    expect(read.rarities[0]!.maxed).toMatchObject({count:1,earned:[1],next:6});
    expect(read.rarities[1]!.discovered.count).toBe(1);
    expect(read.rarities[5]!.discovered.count).toBe(0);
    expect(collectionMilestones(archive)!.rarities[5]!.discovered.count).toBe(1);
    expect(archive).toEqual(before);
  });
  it('counts at-least-level only from already claimed steps; spare copies never become an award',()=>{
    const data=collectionMilestones(known)!;
    expect(data.upgrades.map(x=>[x.level,x.track.count])).toEqual([[2,2],[3,2],[4,1]]);
    expect(data.maxed).toBe(1); // commonB has 10 unclaimed duplicates and remains level I.
    const earned=collectionMilestones({...initial,owned:catalogue.filter(m=>m.rarity==='common').map(m=>m.id)})!;
    expect(earned.rarities[0]!.discovered).toMatchObject({count:18,earned:[1,6,12,18],next:undefined});
    expect(earned.rarities[1]!.discovered.count).toBe(0);
    expect(collectionMilestones(undefined)).toBeUndefined();
    expect(collectionMilestones({...initial,rarityPoolV1:6})).toBeUndefined();
    expect(collectionMilestones({...initial,manualMergeV1:undefined})).toBeUndefined();
  });
  it('does not change existing deeds, save data, historical dates, or denominator',()=>{
    const inc={...freshInc(state),career:freshCareerBlock(),world:freshWorldBlock(state)};
    const prior=achievements(state,inc,undefined),before=structuredClone(state);
    const read=collectionMilestones(known);expect(read).toBeDefined();
    const after=achievements(state,inc,undefined);
    expect(after).toEqual(prior);expect(tally(after)).toEqual(tally(prior));expect(state).toEqual(before);
    expect(after.find(x=>x.id==='collection')?.earned.some(x=>x.id==='merge-1')).toBe(true);
  });
  it('only exposes the recognition panel on the explicit ordinary local TEST href, not a synthetic host or other profile',()=>{
    expect(isLocalCollectionMilestonesUrl(local)).toBe(true);
    expect(isLocalCollectionMilestonesUrl(http+'[::1]:3000/?lang=en#collectionMilestonesTest=1')).toBe(true);
    for(const href of [undefined,'not a URL',https+'example.org/?lang=en#collectionMilestonesTest=1',http+'localhost.example.com/?lang=en#collectionMilestonesTest=1',http+'localhost:3000/?lang=en',http+'localhost:3000/?career=living&lang=en#collectionMilestonesTest=1',http+'localhost:3000/?equipmentBalanceTest=1&lang=en#collectionMilestonesTest=1',http+'localhost:3000/?skillWebTest=1&lang=en#collectionMilestonesTest=1',http+'localhost:3000/?lang=ru#collectionMilestonesTest=1']) expect(isLocalCollectionMilestonesUrl(href)).toBe(false);
    try{
      vi.stubGlobal('window',{location:{href:https+'example.org/?lang=en#collectionMilestonesTest=1',hostname:'localhost'}});
      expect(renderToStaticMarkup(<CollectionMilestones archive={known}/>)).toBe('');
      vi.stubGlobal('window',{location:{href:local}});
      const h=renderToStaticMarkup(<CollectionMilestones archive={known}/>);
      expect(h).toContain('3 / 108 discovered');expect(h).toContain('2 / 18 found');expect(h).toContain('1 at V');
      expect(h).toContain('0 / 18 found');expect(h).toContain('Level II or higher');expect(h).toContain('Discovery 1 badge earned');
      expect(h).toContain('Level V 1 badge earned');expect(h).toContain('No bonus rewards');
      expect(renderToStaticMarkup(<CollectionMilestones/>)).toBe('');
      expect(renderToStaticMarkup(<CollectionMilestones archive={{...initial,rarityPoolV1:6}}/>)).toBe('');
    }finally{vi.unstubAllGlobals();}
  });
  it('the Unified Alpha TEST shows it without the local hash, and pays nothing more for it',()=>{
    try{
      vi.stubGlobal('window',{location:{href:http+'127.0.0.1:3000/?unifiedAlphaTest=1&lang=en'}});
      for(const [search,shown] of [['?unifiedAlphaTest=1&lang=en',true],['?unifiedAlphaTest=invalid&lang=en',false],['?lang=en',false]] as const){
        vi.stubGlobal('location',{search});
        const html=renderToStaticMarkup(<CollectionMilestones archive={known}/>);
        expect(html.includes('cw-collection-milestones'),search).toBe(shown);
        if(shown)expect(html).toContain('No bonus rewards.');
      }
    }finally{vi.unstubAllGlobals();}
  });
});
