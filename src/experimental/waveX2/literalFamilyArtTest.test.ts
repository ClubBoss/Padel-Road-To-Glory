import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { afterEach, expect,it,vi } from 'vitest';
import { careerWorldUrl } from '../../../scripts/career-world-profile.mjs';
import { LITERAL_FAMILY_ART } from './literalFamilyArtTestData';
import { literalCatalogArtTestEntry } from './catalogArtTest';
import { rarityItemArt } from './rarityItemArt';
import { rarityPoolModel } from '../bplus/rarityPool';
import { integerPoolPointsV7 } from '../bplus/integerRarityPoolV7';
import { itemAppearance } from '../integratedMatch/equipmentAppearance';
import { literalGarmentSlots } from '../integratedMatch/literalWardrobeTest';
import { equippedHeadwear,headwearHidden,writeHeadwearHidden } from '../heroLook/headwearTest';
import { resolveRacketSet,type PadelSpritePack,type ProcessedSprite } from '../integratedMatch/spriteAtlas';
const url=()=>{const u=careerWorldUrl();u.searchParams.set('lowerCatalogArtTest','1');u.searchParams.set('headwearTest','1');return u;};
const entries=Object.entries(LITERAL_FAMILY_ART);
afterEach(()=>{writeHeadwearHidden(false);vi.unstubAllGlobals();});

it('maps the Atlas exact 30 IDs, unique reviewed RGBA bytes, including the exact Disco Set group',()=>{
 expect(entries).toHaveLength(30);
 const expected:Record<string,string[]>={'Street Stop':['legendary','drive','sprint','motion','flex','firm','steady'],'Table Ace':['legendary','precision','stability','focus','balance','touch','swift'],'Iron Survivor':['ultra','drive','sprint','motion','flex','firm','steady'],'Court Chord':['ultra','allround','tempo','versatile','stride','hybrid','flex'],'Disco Set':['ultra','precision','stability','focus','balance','touch','swift']};
 const slots=['racket','shoes','jersey','shorts','overgrip','wristband'];
 const hashes=new Set<string>();
 for(const [family,[rarity,...roles]] of Object.entries(expected)){
   const group=entries.filter(([,e])=>e?.family===family);
   expect(group.map(([id])=>id)).toEqual(slots.map((slot,i)=>'r:'+slot+':'+rarity+':'+roles[i]));
   for(const [id,e] of group){
     const m=rarityPoolModel(id);expect(m?.rarity).toBe(rarity);
     const bytes=readFileSync('public'+e!.path);
     if(e!.path.endsWith('.png')){expect(bytes.readUInt32BE(16)).toBe(256);expect(bytes.readUInt32BE(20)).toBe(256);expect(bytes[25]).toBe(6);}
     else{expect(bytes.toString('ascii',0,4)).toBe('RIFF');expect(bytes[20]!&0x10).toBe(0x10);expect(bytes.readUIntLE(24,3)+1).toBe(256);expect(bytes.readUIntLE(27,3)+1).toBe(256);}
     expect(createHash('sha256').update(bytes).digest('hex')).toBe(e!.sha256);hashes.add(e!.sha256);
   }
 }
 expect(hashes.size).toBe(30);
 expect(entries.some(([id])=>id==='r:racket:ultra:precision')).toBe(true);
});
it('same explicit dual gate, exact independent colors and headwear, no stat or ordinary image changes',()=>{
 const before=entries.map(([id])=>({id,art:rarityItemArt(id as never),points:integerPoolPointsV7(id,1)}));
 const active=url();
 for(const [id] of entries){
  expect(literalCatalogArtTestEntry(id,active.href,true)).toBe(LITERAL_FAMILY_ART[id as keyof typeof LITERAL_FAMILY_ART]);
  expect(literalCatalogArtTestEntry(id,active.href,false)).toBeUndefined();
  const off=url();off.searchParams.delete('headwearTest');expect(literalCatalogArtTestEntry(id,off.href,true)).toBeUndefined();
  const duplicate=url();duplicate.searchParams.append('headwearTest','1');expect(literalCatalogArtTestEntry(id,duplicate.href,true)).toBeUndefined();
 }
 vi.stubGlobal('location',active);
 for(const [id,e] of entries){const m=rarityPoolModel(id)!;expect(rarityItemArt(m.id)).toBe(e!.path);if(m.slot!=='wristband')expect(itemAppearance(id,m.slot)?.body).toEqual(e!.body);}
 expect(equippedHeadwear('r:wristband:legendary:steady')?.kind).toBe('hardhat');
 expect(equippedHeadwear('r:wristband:legendary:swift')).toMatchObject({kind:'band',detail:'retro-band'});
 expect(equippedHeadwear('r:wristband:ultra:steady')?.kind).toBe('outdoor-helmet');
 expect(equippedHeadwear('r:wristband:ultra:flex')?.kind).toBe('trilby');
 const mixed={rawNative:{jersey:'r:jersey:legendary:motion',shorts:'r:shorts:ultra:stride',shoes:'r:shoes:legendary:stability'}} as const;
 expect(literalGarmentSlots(mixed)).toEqual({jersey:'Street Stop',shorts:'Court Chord',shoes:'Table Ace'});
 expect(literalGarmentSlots({rawNative:{jersey:'r:jersey:ultra:focus'}})).toEqual({jersey:'Disco Set'});
 expect(equippedHeadwear('r:wristband:ultra:swift')?.kind).toBe('mirrorball');
 expect(literalGarmentSlots({rawNative:{jersey:'r:shoes:legendary:sprint' as never}})).toEqual({});
 const id='r:wristband:legendary:steady';const art=rarityItemArt(id);
 writeHeadwearHidden(true);expect(headwearHidden()).toBe(true);expect(rarityItemArt(id)).toBe(art);
 expect(literalCatalogArtTestEntry('r:racket:ultra:precision')?.family).toBe('Disco Set');
 vi.unstubAllGlobals();for(const {id,art,points} of before){expect(rarityItemArt(id as never)).toBe(art);expect(integerPoolPointsV7(id,1)).toEqual(points);}
});
it('literal grip override is resolved only for the exact hero wrap and base pair, never generic shared grip',()=>{
 const base={upright:{canvas:'base'} as unknown as ProcessedSprite,angled:{canvas:'angled'} as unknown as ProcessedSprite};
 const custom={upright:{canvas:'literal'} as unknown as ProcessedSprite,angled:{canvas:'literal-angle'} as unknown as ProcessedSprite};
 const pack={rackets:{northglass:{teal:base}},literalGripArt:{id:'r:overgrip:ultra:firm',racket:'northglass',grip:'teal',set:custom}} as unknown as PadelSpritePack;
 expect(resolveRacketSet(pack,'northglass','teal',undefined,'r:overgrip:ultra:firm')).toBe(custom);
 expect(resolveRacketSet(pack,'northglass','teal')).toBe(base);
 expect(resolveRacketSet(pack,'northglass','teal',undefined,'r:overgrip:legendary:firm')).toBe(base);
});
