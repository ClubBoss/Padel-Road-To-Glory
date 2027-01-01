import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { afterEach, expect,it,vi } from 'vitest';
import { careerWorldUrl } from '../../../scripts/career-world-profile.mjs';
import { PIZZA_CATALOG_ART } from './pizzaCatalogArtTestData';
import { catalogArtTestEntry,pizzaCatalogArtTestEntry } from './catalogArtTest';
import { rarityItemArt } from './rarityItemArt';
import { rarityPoolModels,rarityPoolModel } from '../bplus/rarityPool';
import { integerPoolPointsV7 } from '../bplus/integerRarityPoolV7';
import { mapNativeArchiveToEquipmentLoadout } from '../integratedMatch/contract';
import { itemAppearance } from '../integratedMatch/equipmentAppearance';
import { pizzaGarmentSlots } from '../integratedMatch/pizzaCostumeTest';
import { equippedHeadwear,headwearHidden,writeHeadwearHidden } from '../heroLook/headwearTest';

const url=()=>{const u=careerWorldUrl();u.searchParams.set('lowerCatalogArtTest','1');u.searchParams.set('headwearTest','1');return u;};
const entries=Object.entries(PIZZA_CATALOG_ART);
afterEach(()=>{writeHeadwearHidden(false);vi.unstubAllGlobals();});

it('keeps the six exact Legendary allround IDs, verified PNG bytes and correct independent slot pairing',()=>{
 expect(entries.map(([id])=>id)).toEqual(['r:racket:legendary:allround','r:shoes:legendary:tempo','r:jersey:legendary:versatile','r:shorts:legendary:stride','r:overgrip:legendary:hybrid','r:wristband:legendary:flex']);
 const seen=new Set<string>();
 for(const [id,e] of entries){
   expect(rarityPoolModel(id)?.rarity).toBe('legendary');
   const bytes=readFileSync('public'+e!.path);
   expect(bytes.readUInt32BE(16)).toBe(256);expect(bytes.readUInt32BE(20)).toBe(256);expect(bytes[25]).toBe(6);
   expect(createHash('sha256').update(bytes).digest('hex')).toBe(e!.sha256);
   seen.add(e!.sha256);
 }
 expect(seen.size).toBe(6);
});

it('dual existing DEV flags only, exact model-specific art, no changed item stats or non-Pizza catalog',()=>{
 const old=rarityPoolModels.map(m=>({m,art:rarityItemArt(m.id),points:integerPoolPointsV7(m.id,1)}));
 const active=url();
 for(const [id] of entries){
   expect(pizzaCatalogArtTestEntry(id,active.href,true)).toBe(PIZZA_CATALOG_ART[id as keyof typeof PIZZA_CATALOG_ART]);
   expect(pizzaCatalogArtTestEntry(id,active.href,false)).toBeUndefined();
   for(const mutate of [(u:URL)=>u.hostname='example.com',(u:URL)=>u.pathname='/',(u:URL)=>u.searchParams.delete('headwearTest'),(u:URL)=>u.searchParams.delete('lowerCatalogArtTest'),(u:URL)=>u.searchParams.append('headwearTest','1')]){
     const u=url();mutate(u);expect(pizzaCatalogArtTestEntry(id,u.href,true)).toBeUndefined();
   }
 }
 vi.stubGlobal('location',active);
 for(const {m,art,points} of old){
   const e=PIZZA_CATALOG_ART[m.id];
   expect(pizzaCatalogArtTestEntry(m.id)).toBe(e);
   if(e)expect(rarityItemArt(m.id)).toBe(e.path);
   else if(!catalogArtTestEntry(m.id)&&m.slot!=='wristband')expect(rarityItemArt(m.id)).toBe(art);
   expect(integerPoolPointsV7(m.id,1)).toEqual(points);
 }
 expect(itemAppearance('r:overgrip:legendary:hybrid','overgrip')?.body).toEqual([222,210,178]);
 expect(itemAppearance('r:overgrip:legendary:hybrid','racket')).toBeUndefined();
 expect(mapNativeArchiveToEquipmentLoadout({overgrip:'r:overgrip:legendary:hybrid'}).overgrip).toBe('cream');
 expect(pizzaGarmentSlots({rawNative:{jersey:'r:jersey:legendary:versatile'}})).toEqual({jersey:true,shorts:false,shoes:false});
 expect(pizzaGarmentSlots({rawNative:{shorts:'r:shorts:legendary:stride'}})).toEqual({jersey:false,shorts:true,shoes:false});
 expect(pizzaGarmentSlots({rawNative:{shoes:'r:shoes:legendary:tempo'}})).toEqual({jersey:false,shorts:false,shoes:true});
 expect(pizzaGarmentSlots({rawNative:{jersey:'r:jersey:legendary:focus',shorts:'r:shorts:epic:stride',shoes:'r:shoes:ultra:tempo'}})).toEqual({jersey:false,shorts:false,shoes:false});
 const id='r:wristband:legendary:flex' as const;
 const kit=mapNativeArchiveToEquipmentLoadout({wristband:id});
 const saveBefore=JSON.stringify(kit),art=rarityItemArt(id);
 expect(equippedHeadwear(id)?.art).toBe(art);
 writeHeadwearHidden(true);expect(headwearHidden()).toBe(true);
 expect(JSON.stringify(mapNativeArchiveToEquipmentLoadout({wristband:id}))).toBe(saveBefore);
 expect(rarityItemArt(id)).toBe(art);
 vi.unstubAllGlobals();
 expect(mapNativeArchiveToEquipmentLoadout({overgrip:'r:overgrip:legendary:hybrid'}).overgrip).toBe('teal');
 for(const {m,art} of old)expect(rarityItemArt(m.id)).toBe(art);
});
