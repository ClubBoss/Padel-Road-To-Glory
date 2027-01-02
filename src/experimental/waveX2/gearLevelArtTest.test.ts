import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {afterEach,expect,it,vi} from 'vitest';
import {careerWorldUrl} from '../../../scripts/career-world-profile.mjs';
import {LEVEL_ART_PROOF,levelArtPath,levelArtTestEnabled,equippedVisualLevel,levelArtFamily,upperQualityArtPath} from './gearLevelArtTest';
import {mapNativeArchiveToEquipmentLoadout} from '../integratedMatch/contract';
import {rarityPoolModel} from '../bplus/rarityPool';
import quality from './gearLevelUpperQualityData.json';
import {rarityItemArt} from './rarityItemArt';
import {integerPoolPointsV7} from '../bplus/integerRarityPoolV7';
import {finishRacketPixels,finishWardrobePixels} from '../integratedMatch/gearLevelFinish';
const url=()=>{const u=careerWorldUrl();u.searchParams.set('lowerCatalogArtTest','1');u.searchParams.set('headwearTest','1');u.searchParams.set('levelArtTest','1');return u;};
afterEach(()=>vi.unstubAllGlobals());
it('contains 108 exact level-I sources and 432 distinct derived level variants; no shift to ordinary art or unknown ID',()=>{
 expect(Object.keys(LEVEL_ART_PROOF)).toHaveLength(108);
 expect(Object.values(LEVEL_ART_PROOF).filter(e=>!e.family)).toHaveLength(12);
 const hash=new Set<string>();
 for(const [id,e] of Object.entries(LEVEL_ART_PROOF)){
  expect(rarityPoolModel(id)).toBeDefined();
  expect(createHash('sha256').update(readFileSync('public'+e.base)).digest('hex')).toBe(e.sha256);
  for(const [level,v] of Object.entries(e.levels)){
   expect(+level).toBeGreaterThan(1);expect(+level).toBeLessThanOrEqual(5);
   const art=readFileSync('public'+v.path);
   if(e.family||v.path.startsWith('/assets/career-art/level-art-quality-test/')){expect(art.subarray(0,4).toString()).toBe('RIFF');expect(art.subarray(8,12).toString()).toBe('WEBP');}
   else expect(art.toString()).toContain('mask="url(#object)"');
   expect(createHash('sha256').update(art).digest('hex')).toBe(v.sha256);hash.add(v.sha256);
  }
 }
 expect(hash.size).toBe(432);expect(levelArtTestEnabled(url().href,false)).toBe(false);
 const id='r:racket:common:drive',before=integerPoolPointsV7(id,5);
 expect(levelArtPath(id,5)).toBeUndefined();vi.stubGlobal('location',url());
 expect(levelArtPath(id,1)).toBeUndefined();expect(levelArtPath(id,5)).toContain('street-racket-l5.svg');
 expect(levelArtPath('r:racket:unregistered:drive',5)).toBeUndefined();expect(levelArtPath(id,6)).toBeUndefined();expect(integerPoolPointsV7(id,5)).toEqual(before);
});
it('court projects only exact equipped IDs from real frozen levels, rejects duplicated or foreign entries without save mutation',()=>{
 const raw={racket:'r:racket:common:drive',jersey:'r:jersey:ultra:motion',shoes:'r:shoes:common:sprint'} as const;
 const frozen=[{id:raw.racket,level:4},{id:raw.jersey,level:3},{id:raw.shoes,level:5},{id:raw.shoes,level:1},{id:'r:shorts:common:flex',level:5}];
 const previous=JSON.stringify([raw,frozen]);expect(mapNativeArchiveToEquipmentLoadout(raw,frozen).visualLevels).toBeUndefined();
 vi.stubGlobal('location',url());const mapped=mapNativeArchiveToEquipmentLoadout(raw,frozen);
 expect(mapped.visualLevels).toEqual({racket:4,jersey:3});expect(equippedVisualLevel(mapped,'racket')).toBe(4);expect(equippedVisualLevel(mapped,'jersey')).toBe(3);expect(equippedVisualLevel(mapped,'shoes')).toBe(1);
 expect(JSON.stringify([raw,frozen])).toBe(previous);
});
it('native finish remains inside original visible alpha and preserves unrelated slot and skin',()=>{
 const w=48,h=80,data=new Uint8ClampedArray(w*h*4);
 for(let y=15;y<60;y++)for(let x=12;x<35;x++)data.set([75,90,100,255],4*(y*w+x));
 const a={width:48,height:80,anchorX:24,anchorY:70,sweetSpotOffsetX:0,sweetSpotOffsetY:-40};
 const f=finishRacketPixels(data,w,h,a,5,5,'r:racket:ultra:drive','r:overgrip:ultra:firm');
 expect(f).not.toEqual(data);for(let i=3;i<data.length;i+=4)expect(f[i]).toBe(data[i]);
 expect(finishRacketPixels(data,w,h,a,1,1,undefined,undefined)).toBe(data);
 const mask=new Uint8ClampedArray(data.length),painted=new Uint8ClampedArray(data);
 for(let y=20;y<40;y++)for(let x=14;x<30;x++)mask.set([255,0,0,255],4*(y*w+x));
 const kit={rawNative:{shorts:'r:shorts:common:flex'}} as const;
 const wardrobe=finishWardrobePixels(painted,data,mask,w,h,kit,{shorts:5});
 expect(wardrobe).not.toEqual(painted);
 for(let i=0;i<painted.length;i+=4){expect(wardrobe[i+3]).toBe(painted[i+3]);if(mask[i]!==255)expect(wardrobe.slice(i,i+4)).toEqual(painted.slice(i,i+4));}
});

it('dedicated compiled root Alpha activates the same exact art but remote, ordinary and legacy routes remain off',()=>{
 const root='http:'+'//127.0.0.1:6306/?unifiedAlphaTest=1&lang=en';
 expect(levelArtTestEnabled(root,false,true)).toBe(true);
 expect(levelArtTestEnabled(root,false,false)).toBe(false);
 expect(levelArtTestEnabled(root,true,false)).toBe(false);
 expect(levelArtTestEnabled('http:'+'//example.com/?unifiedAlphaTest=1',false,true)).toBe(false);
 expect(levelArtTestEnabled('http:'+'//localhost/?unifiedAlphaTest=1&levelArtTest=1',false,true)).toBe(false);
 expect(levelArtTestEnabled(url().href,true,false)).toBe(true);
});

it('four new material families map only exact registered models and retain independent native finish geometry',()=>{
 expect(levelArtFamily('r:racket:rare:drive')).toBeUndefined();vi.stubGlobal('location',url());
 const ids=['r:racket:rare:drive','r:racket:epic:precision','r:racket:mythic:precision','r:racket:legendary:allround'] as const;
 expect(ids.map(levelArtFamily)).toEqual(['metro','protector','glacier','pizza-maestro']);
 expect(levelArtFamily('r:racket:mythic:drive')).toBe('solar');
 for(const id of ids)expect(levelArtPath(id,5)).toMatch(/l5\.webp$/);
 const w=48,h=80,a={width:w,height:h,anchorX:24,anchorY:70,sweetSpotOffsetX:0,sweetSpotOffsetY:-40};
 const data=new Uint8ClampedArray(w*h*4);
 for(let y=15;y<60;y++)for(let x=12;x<35;x++)data.set([75,90,100,255],4*(y*w+x));
 const seen=new Set<string>();
 for(const id of ids){
  const f=finishRacketPixels(data,w,h,a,5,1,id,undefined);
  expect(f).not.toEqual(data);for(let i=3;i<data.length;i+=4)expect(f[i]).toBe(data[i]);seen.add(createHash('sha256').update(f).digest('hex'));
 }
 expect(seen.size).toBe(4);
});

it('the six lower/mid additions select exact independent family finishes, not a rarity-wide substitute',()=>{
 vi.stubGlobal('location',url());
 const ids=['r:racket:common:precision','r:racket:common:allround','r:racket:rare:precision','r:racket:rare:allround','r:racket:epic:drive','r:racket:epic:allround'] as const;
 expect(ids.map(levelArtFamily)).toEqual(['first-serve','rally','harbor','dune','vortex','pulse']);
 const w=48,h=80,a={width:w,height:h,anchorX:24,anchorY:70,sweetSpotOffsetX:0,sweetSpotOffsetY:-40};
 const data=new Uint8ClampedArray(w*h*4);
 for(let y=15;y<60;y++)for(let x=12;x<35;x++)data.set([75,90,100,255],4*(y*w+x));
 const seen=new Set<string>();
 for(const id of ids){
  expect(levelArtPath(id,5)).toMatch(/l5\.webp$/);
  const f=finishRacketPixels(data,w,h,a,5,1,id,undefined);
  expect(f).not.toEqual(data);for(let i=3;i<data.length;i+=4)expect(f[i]).toBe(data[i]);seen.add(createHash('sha256').update(f).digest('hex'));
 }
 expect(seen.size).toBe(6);
});

it('remaining upper six families use exact source identities, independent visual levels and distinct material finishes',()=>{
 vi.stubGlobal('location',url());
 const ids=['r:racket:mythic:drive','r:racket:mythic:allround','r:racket:legendary:drive','r:racket:legendary:precision','r:racket:ultra:precision','r:racket:ultra:allround'] as const;
 expect(ids.map(levelArtFamily)).toEqual(['solar','emerald','street-stop','table-ace','disco-set','court-chord']);
 for(const id of ids)for(const level of [2,3,4,5])expect(levelArtPath(id,level)).toMatch(/\.webp$/);
 expect(levelArtPath('not-a-model',5)).toBeUndefined();
 expect(levelArtPath(ids[0],1)).toBeUndefined();
});

it('thirteen material/card-quality overrides retain exact old source bytes and use only the local art gate',()=>{
 const revised=Object.entries(quality);
 expect(revised).toHaveLength(13);expect(revised.flatMap(([,e])=>Object.keys(e.levels))).toHaveLength(47);
 for(const [id,e] of revised){
  expect(createHash('sha256').update(readFileSync('public'+e.sourceBase)).digest('hex')).toBe(e.sourceSha256);
  expect(levelArtPath(id,1)).toBeUndefined();
 }
 vi.stubGlobal('location',url());
 for(const [id,e] of revised)for(const [level,asset] of Object.entries(e.levels)){
  expect(upperQualityArtPath(id,+level,'http:'+'//127.0.0.1:6306/?unifiedAlphaTest=1',true)).toEqual(asset.path);
  expect(upperQualityArtPath(id,+level,url().href,true)).toBeUndefined();
  expect(levelArtPath(id,+level)).not.toEqual(asset.path);
  expect(createHash('sha256').update(readFileSync('public'+asset.path)).digest('hex')).toBe(asset.sha256);
 }
 expect(rarityItemArt('r:shoes:ultra:sprint')).not.toContain('level-art-quality-test');
 expect(levelArtPath('r:racket:common:drive',1)).toBeUndefined();
 vi.stubGlobal('location',new URL('http:'+'//127.0.0.1:6306/'));
 expect(levelArtPath('r:shoes:ultra:sprint',1)).toBeUndefined();
 expect(rarityItemArt('r:shoes:ultra:sprint')).not.toContain('level-art-quality-test');
});

it('new quality is loopback-only and Iron base material finishes match the revised cards',async()=>{
 const {qualityGripFinish,qualityGarmentFinish,upperQualityApplies}=await import('../integratedMatch/gearLevelUpperQualityFinish');
 const local='http:'+'//127.0.0.1:6306/?unifiedAlphaTest=1';
 expect(upperQualityArtPath('r:shoes:ultra:sprint',1,local,true)).toBe(quality['r:shoes:ultra:sprint'].levels['1'].path);
 expect(upperQualityArtPath('r:shoes:ultra:sprint',1,local,false)).toBeUndefined();
 expect(upperQualityArtPath('r:shoes:ultra:sprint',1,'https:'+'//example.com/?unifiedAlphaTest=1',true)).toBeUndefined();
 expect(upperQualityApplies('r:shoes:ultra:sprint',1)).toBe(true);
 expect(qualityGarmentFinish('r:shoes:ultra:sprint',.5,.72,1)).toBeDefined();
 expect(qualityGarmentFinish('r:shorts:ultra:flex',.85,.42,1)).toBeDefined();
 expect(qualityGripFinish('r:overgrip:ultra:firm',-.08,0,1)).toBeDefined();
 expect(qualityGripFinish('r:overgrip:ultra:hybrid',-.08,0,1)).toBeUndefined();
});


it('Street Stop V card refinement is local-only, preserves old card and does not modify native prop material or levels',async()=>{
 const id='r:racket:legendary:drive';
 const local='http:'+'//127.0.0.1:6306/?unifiedAlphaTest=1';
 const original='/assets/career-art/level-art-test/street-stop-racket-l5.webp';
 const revised=quality[id].levels['5'];
 expect(createHash('sha256').update(readFileSync('public'+original)).digest('hex')).toBe('a21d08d26b4c3cd7259ff9523661bfd53831724c2299446e4f7c5c2590ef60a0');
 expect(revised.path).toBe('/assets/career-art/level-art-quality-test/street-stop-racket-l5-refined.webp');
 expect(createHash('sha256').update(readFileSync('public'+revised.path)).digest('hex')).toBe('b5615f31ec384ce401e5388c7cd74097c632fb9470fd0351af9ddf7e308a104f');
 expect(upperQualityArtPath(id,5,local,true)).toBe(revised.path);
 expect(upperQualityArtPath(id,4,local,true)).toBeUndefined();
 expect(upperQualityArtPath(id,5,local,false)).toBeUndefined();
 expect(upperQualityArtPath(id,5,'https:'+'//example.com/?unifiedAlphaTest=1',true)).toBeUndefined();
 vi.stubGlobal('location',url());
 expect(levelArtPath(id,5)).toBe(original);
 expect(levelArtPath(id,4)).toContain('street-stop-racket-l4.webp');
 expect(levelArtFamily(id)).toBe('street-stop');
 const {upperQualityApplies}=await import('../integratedMatch/gearLevelUpperQualityFinish');
 expect(upperQualityApplies(id,5)).toBe(false);
});


it('Disco III–V card refinements stay exact-model, isolated from old I/II, native prop finishes and public art',async()=>{
 const raw=(await import('./gearLevelArtTestData.json')).default;
 const {upperQualityApplies}=await import('../integratedMatch/gearLevelUpperQualityFinish');
 const urlLocal='http:'+'//127.0.0.1:6306/?unifiedAlphaTest=1';
 for(const id of ['r:wristband:ultra:swift','r:jersey:ultra:focus'] as const){
  const original=raw[id],refined=quality[id];
  expect(Object.keys(refined.levels)).toEqual(['3','4','5']);
  expect(createHash('sha256').update(readFileSync('public'+original.base)).digest('hex')).toBe(original.sha256);
  expect(upperQualityArtPath(id,1,urlLocal,true)).toBeUndefined();
  expect(upperQualityArtPath(id,2,urlLocal,true)).toBeUndefined();
  vi.stubGlobal('location',url());
  for(const level of [2,3,4,5] as const){
   const key=String(level) as keyof typeof original.levels;
   const prev=original.levels[key];
   expect(createHash('sha256').update(readFileSync('public'+prev.path)).digest('hex')).toBe(prev.sha256);
   expect(levelArtPath(id,level)).toBe(prev.path);
   expect(upperQualityApplies(id,level)).toBe(false);
   if(level===2)continue;
   const next=refined.levels[String(level) as keyof typeof refined.levels];
   expect(createHash('sha256').update(readFileSync('public'+next.path)).digest('hex')).toBe(next.sha256);
   expect(upperQualityArtPath(id,level,urlLocal,true)).toBe(next.path);
   expect(upperQualityArtPath(id,level,urlLocal,false)).toBeUndefined();
   expect(upperQualityArtPath(id,level,'https:'+'//example.com/?unifiedAlphaTest=1',true)).toBeUndefined();
  }
 }
});
