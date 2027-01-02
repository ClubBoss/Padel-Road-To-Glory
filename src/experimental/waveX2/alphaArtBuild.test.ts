import {expect,it,vi,afterEach} from 'vitest';
import {existsSync} from 'node:fs';
import {careerWorldUrl} from '../../../scripts/career-world-profile.mjs';
import {localAlphaArtRoute,ALPHA_ART_LOCAL_BUILD} from './alphaArtBuild';
import {catalogArtTestEnabled,catalogArtTestEntry,literalCatalogArtTestEntry} from './catalogArtTest';
import {headwearTestEnabled,equippedHeadwear} from '../heroLook/headwearTest';
import {rarityPoolModels} from '../bplus/rarityPool';
import {rarityItemArt} from './rarityItemArt';
import {LOWER_CATALOG_ART} from './catalogArtTestData';
import {MYTHIC_CATALOG_ART} from './mythicCatalogArtTestData';
import {PIZZA_CATALOG_ART} from './pizzaCatalogArtTestData';
import {LITERAL_FAMILY_ART} from './literalFamilyArtTestData';
import {HEADWEAR_ART_L1_TEST} from '../heroLook/headwearArtTestData';
afterEach(()=>vi.unstubAllGlobals());
it('dedicated compilation is necessary and exact real root alpha loopback URL is the only additional art gate',()=>{
 const url='http:'+'//127.0.0.1:6306/?unifiedAlphaTest=1&lang=en';
 expect(ALPHA_ART_LOCAL_BUILD).toBe(false);expect(localAlphaArtRoute(url,false)).toBe(false);
 expect(localAlphaArtRoute(url,true)).toBe(true);
 expect(localAlphaArtRoute(url+'&worldComparableRatingTest=3',true)).toBe(true);
 expect(localAlphaArtRoute(url+'&worldComparableRatingTest=4',true)).toBe(true);
 expect(localAlphaArtRoute(url+'&worldComparableRatingTest=5',true)).toBe(false);
 expect(localAlphaArtRoute(url+'&worldComparableRatingTest=3&worldRatingTest=1',true)).toBe(false);
 expect(catalogArtTestEnabled(url,false,true)).toBe(true);expect(headwearTestEnabled(url,false,true)).toBe(true);
 expect(catalogArtTestEnabled(url,true,false)).toBe(false);expect(headwearTestEnabled(url,true,false)).toBe(false);
 for(const u of ['http:'+'//example.com/?unifiedAlphaTest=1','file://localhost/?unifiedAlphaTest=1','http:'+'//localhost/playtest?unifiedAlphaTest=1','http:'+'//localhost/?unifiedAlphaTest=0','http:'+'//localhost/?unifiedAlphaTest=1&unifiedAlphaTest=1','http:'+'//localhost/?unifiedAlphaTest=1&career=living','http:'+'//localhost/?unifiedAlphaTest=1&ratingTest=1','http:'+'//localhost/?unifiedAlphaTest=1&levelArtTest=1','http:'+'//localhost/?unifiedAlphaTest=1&lang=en&lang=ru','http:'+'//localhost/?lang=en','http:'+'//localhost/?athleteIntegrationTest=1']){
   expect(localAlphaArtRoute(u,true)).toBe(false);expect(catalogArtTestEnabled(u,false,true)).toBe(false);expect(headwearTestEnabled(u,false,true)).toBe(false);
 }
 const legacy=careerWorldUrl();legacy.searchParams.set('lowerCatalogArtTest','1');legacy.searchParams.set('headwearTest','1');
 expect(catalogArtTestEnabled(legacy.href,true,false)).toBe(true);expect(headwearTestEnabled(legacy.href,true,false)).toBe(true);
 expect(catalogArtTestEnabled(legacy.href,false,true)).toBe(false);
});
it('all 108 exact owned-or-unowned presentation IDs use reviewed L1 assets, no fallback or extra slot under combined existing registry',()=>{
 const legacy=careerWorldUrl();legacy.searchParams.set('lowerCatalogArtTest','1');legacy.searchParams.set('headwearTest','1');vi.stubGlobal('location',legacy);
 expect(rarityPoolModels).toHaveLength(108);
 const paths=new Set<string>();
 for(const m of rarityPoolModels){
  const literal=PIZZA_CATALOG_ART[m.id]??LITERAL_FAMILY_ART[m.id],head=m.slot==='wristband'?HEADWEAR_ART_L1_TEST[m.id]:undefined;
  const entry=literal??LOWER_CATALOG_ART[m.id]??MYTHIC_CATALOG_ART[m.id];
  const expected=m.slot==='wristband'?(literal?.path??head?.art):entry?.path;
  expect(expected,m.id).toBeTruthy();expect(rarityItemArt(m.id),m.id).toBe(expected);
  expect(existsSync('public'+expected)).toBe(true);paths.add(expected!);
  if(m.slot==='wristband')expect(equippedHeadwear(m.id)?.id).toBe(m.id);
  else expect(catalogArtTestEntry(m.id)?.path).toBe(expected);
  if(literal)expect(literalCatalogArtTestEntry(m.id)?.path).toBe(literal.path);
 }
 expect(paths.size).toBe(108);
 vi.unstubAllGlobals();
 expect(catalogArtTestEntry('r:racket:ultra:precision')).toBeUndefined();
 expect(equippedHeadwear('r:wristband:common:steady')).toBeUndefined();
});
