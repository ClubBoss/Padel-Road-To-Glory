import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import {afterEach,expect,it,vi} from 'vitest';
import {careerWorldUrl} from '../../../scripts/career-world-profile.mjs';
import {rarityPoolModels} from '../bplus/rarityPool';
import {integerPoolPointsV7} from '../bplus/integerRarityPoolV7';
import {equipmentAppearance,itemAppearance} from '../integratedMatch/equipmentAppearance';
import {literalGarmentSlots} from '../integratedMatch/literalWardrobeTest';
import {equippedHeadwear} from '../heroLook/headwearTest';
import {MYTHIC_CATALOG_ART} from './mythicCatalogArtTestData';
import {catalogArtTestEntry} from './catalogArtTest';
import {rarityItemArt,ACCEPTED_RARITY_ART,RARITY_ART_ROOT} from './rarityItemArt';
const models=rarityPoolModels.filter(m=>m.rarity==='mythic');
const entries=Object.entries(MYTHIC_CATALOG_ART);
const url=()=>{const u=careerWorldUrl();u.searchParams.set('lowerCatalogArtTest','1');u.searchParams.set('headwearTest','1');return u;};
afterEach(()=>vi.unstubAllGlobals());
it('registers 15 exact Mythic IDs and 12 new reviewed, distinct RGBA derivatives while preserving the three existing dedicated rackets',()=>{
 expect(entries).toHaveLength(15);
 expect(entries.map(([id])=>id).sort()).toEqual(models.filter(m=>m.slot!=='wristband').map(m=>m.id).sort());
 const hashes=new Set<string>();const newNames:string[]=[];
 for(const [id,entry] of entries){
  const m=models.find(m=>m.id===id)!;
  const bytes=readFileSync('public'+entry!.path);
  expect(bytes.toString('ascii',0,4)).toBe('RIFF');expect(bytes.toString('ascii',8,16)).toBe('WEBPVP8X');
  expect(bytes[20]!&0x10).toBe(0x10);expect(bytes.readUIntLE(24,3)+1).toBe(256);expect(bytes.readUIntLE(27,3)+1).toBe(256);
  expect(createHash('sha256').update(bytes).digest('hex')).toBe(entry!.sha256);hashes.add(entry!.sha256);
  if(m.slot==='racket'){expect(entry!.path).toBe(RARITY_ART_ROOT+ACCEPTED_RARITY_ART[m.id]);expect(entry!.origin).toBe('existing-dedicated-racket');}
  else {expect(entry!.origin).toBe('reviewed-mythic-l1-source');expect(entry!.sourceSha256).toMatch(/^[0-9a-f]{64}$/);newNames.push(entry!.path.split('/').at(-1)!);}
 }
 expect(hashes.size).toBe(15);
 expect(readdirSync('public/assets/career-art/mythic-catalog-test').sort()).toEqual(newNames.sort());
});
it('same exact TEST gate, independent mixed slots, existing headwear preserved and no stat or ordinary art change',()=>{
 const before=models.map(m=>({m,art:rarityItemArt(m.id),points:integerPoolPointsV7(m.id,1)}));
 vi.stubGlobal('location',url());
 for(const {m} of before){
  const entry=MYTHIC_CATALOG_ART[m.id];
  expect(catalogArtTestEntry(m.id)).toEqual(entry);
  if(entry){expect(rarityItemArt(m.id)).toBe(entry.path);expect(itemAppearance(m.id,m.slot)).toEqual({id:m.id,art:entry.path,body:entry.body,accent:entry.accent});}
  else expect(equippedHeadwear(m.id)?.art).toBe(rarityItemArt(m.id));
 }
 const rawNative={racket:'r:racket:mythic:drive',jersey:'r:jersey:mythic:focus',shoes:'r:shoes:mythic:tempo',shorts:'r:shorts:mythic:flex',overgrip:'r:overgrip:mythic:hybrid',wristband:'r:wristband:mythic:swift'} as const;
 const mixed=equipmentAppearance({rawNative});
 expect(mixed.jersey?.body).toEqual(MYTHIC_CATALOG_ART[rawNative.jersey]?.body);
 expect(mixed.shoes?.body).toEqual(MYTHIC_CATALOG_ART[rawNative.shoes]?.body);
 expect(mixed.overgrip?.body).toEqual(MYTHIC_CATALOG_ART[rawNative.overgrip]?.body);
 expect(literalGarmentSlots({rawNative})).toEqual({});
 expect(equippedHeadwear(rawNative.wristband)?.kind).toBe('visor');
 vi.unstubAllGlobals();for(const {m,art,points} of before){expect(rarityItemArt(m.id)).toBe(art);expect(integerPoolPointsV7(m.id,1)).toEqual(points);expect(catalogArtTestEntry(m.id)).toBeUndefined();}
});
