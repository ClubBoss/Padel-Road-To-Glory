import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { RARITY_POOL_ORDER, rarityPoolModel, rarityPoolModels } from '../bplus/rarityPool';
import { ARCHIVE_SLOTS, type ModelId } from '../bplus/archive';
import { ACCEPTED_RARITY_ART, RARITY_ART_ROOT, rarityItemArt } from './rarityItemArt';
import { CollectionItemArt } from './CollectionItemIdentity';

it('maps exactly the 37 verified RGBA 256px original WebPs to canonical models',()=>{
 const entries=Object.entries(ACCEPTED_RARITY_ART),root=join('public',RARITY_ART_ROOT);
 const files=readdirSync(root,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>join(f.parentPath,f.name).slice(root.length).replace(/^\//,'')).sort();
 expect(entries).toHaveLength(37);
 expect(files).toEqual(entries.map(([,path])=>path).sort());
 const hashes=new Set<string>();
 for(const [id,path] of entries){
  const m=rarityPoolModel(id);expect(m).toBeDefined();expect(path).toBe(`${m!.rarity}/${m!.slot}-${m!.role}.webp`);
  const bytes=readFileSync(join(root,path!));expect(bytes.toString('ascii',0,4)).toBe('RIFF');expect(bytes.toString('ascii',8,16)).toBe('WEBPVP8X');
  expect(bytes[20]! & 0x10).toBe(0x10);expect(bytes.readUIntLE(24,3)+1).toBe(256);expect(bytes.readUIntLE(27,3)+1).toBe(256);
  hashes.add(createHash('sha256').update(bytes).digest('hex'));
  expect(rarityItemArt(id as ModelId)).toBe(RARITY_ART_ROOT+path);
 }
 expect(hashes.size).toBe(37);
 expect(entries.filter(([id])=>id.includes(':ultra:'))).toHaveLength(18);
 expect(entries.filter(([id])=>id.includes(':legendary:'))).toHaveLength(7);
 expect(entries.filter(([id])=>id.startsWith('r:racket:'))).toHaveLength(18);
 for(const rarity of RARITY_POOL_ORDER)expect(entries.filter(([id])=>id.startsWith(`r:racket:${rarity}:`))).toHaveLength(3);
});

it('preserves every other numbered model and empty slot fallback without a speculative art request',()=>{
 const fallback=rarityPoolModels.filter(m=>!ACCEPTED_RARITY_ART[m.id]);expect(fallback).toHaveLength(71);
 for(const m of fallback){const url=rarityItemArt(m.id);expect(url).toMatch(/^\/assets\/career-art\/gear\//);expect(existsSync(join('public',url))).toBe(true);}
 for(const slot of ARCHIVE_SLOTS){const url=rarityItemArt(undefined,slot);expect(existsSync(join('public',url))).toBe(true);}
 expect(rarityItemArt('r:racket:legendary:allround')).toBe('/assets/career-art/rarity-gear/legendary/racket-allround.webp');
 expect(rarityItemArt('r:shorts:legendary:balance')).toBe('/assets/career-art/gear/3-shorts.webp');
 expect(rarityItemArt('r:jersey:common:focus')).toBe('/assets/career-art/gear/2-jersey.webp');
});

it('uses the exact same original picture and programmatic rarity frame in item/reward art',()=>{
 for(const id of ['r:racket:ultra:drive','r:shoes:legendary:stability','r:shoes:legendary:tempo'] as const){
  const html=renderToStaticMarkup(<CollectionItemArt id={id}/>);
  expect(html).toContain(`src="${rarityItemArt(id)}"`);expect(html).toContain(`data-rarity="${rarityPoolModel(id)!.rarity}"`);
 }
});

it('binds the shared rarity surface to each of the six actual model grades, not the picture',()=>{
 for(const rarity of RARITY_POOL_ORDER){
  const id=`r:racket:${rarity}:precision` as const;
  const html=renderToStaticMarkup(<CollectionItemArt id={id}/>);
  expect(html).toContain('rk-receipt-art');expect(html).toContain(`data-rarity="${rarity}"`);
  expect(html).toContain(`src="${rarityItemArt(id)}"`);
 }
});
