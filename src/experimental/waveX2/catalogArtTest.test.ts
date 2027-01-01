import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { afterEach, expect, it, vi } from 'vitest';
import { careerWorldUrl } from '../../../scripts/career-world-profile.mjs';
import { rarityPoolModels } from '../bplus/rarityPool';
import { itemAppearance } from '../integratedMatch/equipmentAppearance';
import { catalogArtTestEnabled, catalogArtTestEntry } from './catalogArtTest';
import { LOWER_CATALOG_ART } from './catalogArtTestData';
import { MYTHIC_CATALOG_ART } from './mythicCatalogArtTestData';
import { ACCEPTED_RARITY_ART, RARITY_ART_ROOT, rarityItemArt } from './rarityItemArt';

const models = rarityPoolModels.filter(m => ['common', 'rare', 'epic'].includes(m.rarity));
const validUrl = () => {const u=careerWorldUrl();u.searchParams.set('lowerCatalogArtTest','1');return u;};
const root = 'public/assets/career-art/lower-catalog-test/';
afterEach(()=>vi.unstubAllGlobals());

it('only activates the existing combined DEV loopback career with exactly one explicit opt-in',()=>{
 const u=validUrl();
 expect(catalogArtTestEnabled(u.href,true)).toBe(true);
 expect(catalogArtTestEnabled(u.href,false)).toBe(false);
 for(const change of [(v:URL)=>v.hostname='example.com',(v:URL)=>v.pathname='/',(v:URL)=>v.searchParams.delete('unifiedPremiumTestV1'),(v:URL)=>v.searchParams.delete('careerWorld1'),(v:URL)=>v.searchParams.delete('lowerCatalogArtTest'),(v:URL)=>v.searchParams.set('lowerCatalogArtTest','0'),(v:URL)=>v.searchParams.append('lowerCatalogArtTest','1')]){
  const v=validUrl();change(v);expect(catalogArtTestEnabled(v.href,true)).toBe(false);
 }
 expect(catalogArtTestEnabled(undefined,true)).toBe(false);
});

it('maps only the exact provisional lower-rarity originals; existing rackets remain byte-identical',()=>{
 const entries=Object.entries(LOWER_CATALOG_ART);
 expect(entries).toHaveLength(54);
 expect(entries.map(([id])=>id).sort()).toEqual(models.map(m=>m.id).sort());
 const hashes=new Set<string>();
 for(const [id,entry] of entries){
  const m=models.find(m=>m.id===id)!;
  expect(m).toBeDefined();expect(entry).toBeDefined();
  const { path, body, accent, family, sha256 }=entry!;
  expect(family).toMatch(/ Set$/);expect(body).toHaveLength(3);expect(accent).toHaveLength(3);
  for(const c of [...body,...accent])expect(Number.isInteger(c)&&c>=0&&c<=255).toBe(true);
  if(m.slot==='racket')expect(path).toBe(RARITY_ART_ROOT+ACCEPTED_RARITY_ART[m.id]);
  else expect(path).toBe('/assets/career-art/lower-catalog-test/'+id.replaceAll(':','-')+'.webp');
  const bytes=readFileSync('public'+path);
  expect(bytes.toString('ascii',0,4)).toBe('RIFF');expect(bytes.toString('ascii',8,16)).toBe('WEBPVP8X');
  expect(bytes[20]!&0x10).toBe(0x10);expect(bytes.readUIntLE(24,3)+1).toBe(256);expect(bytes.readUIntLE(27,3)+1).toBe(256);
  expect(createHash('sha256').update(bytes).digest('hex')).toBe(sha256);hashes.add(sha256);
 }
 expect(hashes.size).toBe(54);
 expect(readdirSync(root).sort()).toEqual(entries.filter(([id])=>!id.startsWith('r:racket:')).map(([,entry])=>entry!.path.split('/').at(-1)).sort());
 const families=new Set(entries.map(([,entry])=>entry!.family));
 expect(families.size).toBe(9);
 for(const family of families){
  const slots=entries.filter(([,entry])=>entry!.family===family).map(([id])=>models.find(m=>m.id===id)!.slot).sort();
  expect(slots).toEqual(['jersey','overgrip','racket','shoes','shorts','wristband']);
 }
});

it('shares one exact entry between cards and court; all other models and flag-off stay unchanged',()=>{
 const before=rarityPoolModels.map(m=>({m,art:rarityItemArt(m.id),item:itemAppearance(m.id,m.slot)}));
 vi.stubGlobal('location',{href:validUrl().href});
 for(const {m,art,item} of before){
  const entry=LOWER_CATALOG_ART[m.id]??MYTHIC_CATALOG_ART[m.id];
  expect(catalogArtTestEntry(m.id)).toEqual(entry);
  expect(rarityItemArt(m.id)).toBe(entry?.path??art);
  expect(itemAppearance(m.id,m.slot)).toEqual(entry?{id:m.id,art:entry.path,body:entry.body,accent:entry.accent}:item);
  expect(itemAppearance(m.id,m.slot==='racket'?'shoes':'racket')).toBeUndefined();
 }
 expect(catalogArtTestEntry('r:shoes:common:invented')).toBeUndefined();
 vi.unstubAllGlobals();
 for(const {m,art,item} of before){expect(rarityItemArt(m.id)).toBe(art);expect(itemAppearance(m.id,m.slot)).toEqual(item);}
});
