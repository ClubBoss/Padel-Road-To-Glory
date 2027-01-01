import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { isMirroredBody, mirrored } from '../integratedMatch/strokePoses';
import { HEADWEAR_ART_L1_TEST } from './headwearArtTestData';
import atlas from '../../assets/integrated-match/prebaked/manifest.json';
import { expect, it, vi, afterEach } from 'vitest';
import { careerWorldUrl } from '../../../scripts/career-world-profile.mjs';
import { rarityPoolModels } from '../bplus/rarityPool';
import { integerPoolPointsV7 } from '../bplus/integerRarityPoolV7';
import { buildEquipmentCoverageReport, mapNativeArchiveToEquipmentLoadout } from '../integratedMatch/contract';
import { itemAppearance } from '../integratedMatch/equipmentAppearance';
import { rarityItemArt } from '../waveX2/rarityItemArt';
import { equippedHeadwear, headwearHidden, headwearRecipe, headwearTestEnabled, writeHeadwearHidden } from './headwearTest';
import { courtHeadBounds, courtHeadFacing, drawCourtHeadwear, headBounds, headwearTop } from './headwearDraw';
import type { ProcessedSprite } from '../integratedMatch/spriteAtlas';

const testUrl=()=>{const u=careerWorldUrl();u.searchParams.set('lowerCatalogArtTest','1');u.searchParams.set('headwearTest','1');return u;};
afterEach(()=>{writeHeadwearHidden(false);vi.unstubAllGlobals();});

it('requires both exact explicit DEV flags, loopback and the existing combined career',()=>{
 const u=testUrl();expect(headwearTestEnabled(u.href,true)).toBe(true);expect(headwearTestEnabled(u.href,false)).toBe(false);
 for(const mutate of [(v:URL)=>v.searchParams.delete('headwearTest'),(v:URL)=>v.searchParams.delete('lowerCatalogArtTest'),(v:URL)=>v.searchParams.append('headwearTest','1'),(v:URL)=>v.searchParams.delete('unifiedCareerWorldV1'),(v:URL)=>v.hostname='example.com',(v:URL)=>v.pathname='/']){
  const v=testUrl();mutate(v);expect(headwearTestEnabled(v.href,true)).toBe(false);
 }
});

it('maps 12 reviewed sport headwear images and six upper prototype IDs without changing the original sixth slot',()=>{
 const slots=rarityPoolModels.filter(m=>m.slot==='wristband');expect(slots).toHaveLength(18);
 const kinds=slots.map(m=>headwearRecipe(m.id)!);
 expect(kinds.filter(r=>r.kind==='band')).toHaveLength(7);
 expect(kinds.filter(r=>r.kind==='visor')).toHaveLength(3);
 expect(kinds.filter(r=>r.kind==='cap')).toHaveLength(2);
 expect(kinds.filter(r=>r.kind==='toque')).toHaveLength(3);
 expect(kinds.filter(r=>r.kind==='helmet')).toHaveLength(3);
 expect(kinds.map(r=>r.id)).toEqual(slots.map(m=>m.id));
 expect(headwearRecipe('r:wristband:ultra:made-up')).toBeUndefined();expect(headwearRecipe('r:racket:common:drive')).toBeUndefined();
 expect(equippedHeadwear(slots[0]!.id)).toBeUndefined();
});

it('changes only visual mapping; hiding leaves the exact equipped ID, rarity, level stats and card intact',()=>{
 const id='r:wristband:common:steady' as const;
 const kit={wristband:id};
 const before=mapNativeArchiveToEquipmentLoadout(kit);
 const points=[1,2,3,4,5].map(level=>integerPoolPointsV7(id,level));
 const oldArt=rarityItemArt(id),oldAppearance=itemAppearance(id,'wristband');
 expect(oldAppearance).toBeDefined();
 const store=new Map<string,string>();vi.stubGlobal('localStorage',{getItem:(k:string)=>store.get(k)??null,setItem:(k:string,v:string)=>store.set(k,v)});
 vi.stubGlobal('location',{href:testUrl().href});
 const active=mapNativeArchiveToEquipmentLoadout(kit);
 expect(active.rawNative).toEqual(before.rawNative);expect(active.wristband).toBe('navy');
 expect({...active,wristband:before.wristband}).toEqual(before);
 expect(itemAppearance(id,'wristband')).toBeUndefined();
 expect(buildEquipmentCoverageReport(active).find(x=>x.channel==='wristband')).toMatchObject({equippedId:id,visualId:'headwear:band',renderMode:'authored_geometry',honestNote:expect.stringContaining('legacy previews not verified')});
 expect(rarityItemArt(id)).toBe('/assets/career-art/headwear-test/r-wristband-common-steady.webp');
 writeHeadwearHidden(true);expect(headwearHidden()).toBe(true);
 expect(mapNativeArchiveToEquipmentLoadout(kit)).toEqual(active);
 expect(buildEquipmentCoverageReport(active).find(x=>x.channel==='wristband')).toMatchObject({equippedId:id,visualId:'headwear:band',renderMode:'fallback_base',honestNote:expect.stringContaining('bonuses unchanged')});
 expect(rarityItemArt(id)).toBe('/assets/career-art/headwear-test/r-wristband-common-steady.webp');
 expect([1,2,3,4,5].map(level=>integerPoolPointsV7(id,level))).toEqual(points);
 expect(store.size).toBe(1);expect([...store.values()]).toEqual(['1']);
 vi.unstubAllGlobals();expect(buildEquipmentCoverageReport(before).find(x=>x.channel==='wristband')?.honestNote).toContain('Right-wrist accessory');expect(rarityItemArt(id)).toBe(oldArt);expect(itemAppearance(id,'wristband')).toEqual(oldAppearance);
});

it('finds cached normalized hair bounds and draws independently without moving original foot/hand/frame metadata',()=>{
 expect(headBounds(new Uint8Array(3),2,2)).toBeUndefined();
 const width=40,height=100,data=new Uint8ClampedArray(width*height*4);
 for(let y=5;y<18;y++)for(let x=13;x<27;x++)data.set([99,55,40,255],(y*width+x)*4);
 const ctx={getImageData:vi.fn(()=>({data})),save:vi.fn(),restore:vi.fn(),translate:vi.fn(),scale:vi.fn(),beginPath:vi.fn(),moveTo:vi.fn(),lineTo:vi.fn(),quadraticCurveTo:vi.fn(),bezierCurveTo:vi.fn(),closePath:vi.fn(),fill:vi.fn(),stroke:vi.fn()};
 const sprite={canvas:{width,height,getContext:()=>ctx},width,height,anchorX:21,anchorY:99,handX:29,handY:46,racketAngle:1,drawGripOverlay:true,heightScale:1,sweetSpotOffsetX:0,sweetSpotOffsetY:0,racketOrientation:'upright',racketBehind:false} as unknown as ProcessedSprite;
 const anchor=courtHeadBounds(sprite)!;expect(anchor).toEqual({x:13/40,y:5/100,w:14/40,h:13/100});
 for(const id of ['r:wristband:common:steady','r:wristband:rare:flex','r:wristband:mythic:steady','r:wristband:legendary:steady','r:wristband:ultra:steady']){
  const recipe=headwearRecipe(id)!;expect(drawCourtHeadwear(ctx as unknown as CanvasRenderingContext2D,recipe,sprite,0,0,width,height)).toBe(true);
  expect(Number.isFinite(headwearTop(recipe,anchor,width,height))).toBe(true);
 }
 expect(ctx.getImageData).toHaveBeenCalledTimes(1);expect(ctx.save).toHaveBeenCalledTimes(5);expect(ctx.restore).toHaveBeenCalledTimes(5);
 expect(sprite).toMatchObject({width,height,anchorX:21,anchorY:99,handX:29,handY:46,racketAngle:1});
});

it('keeps 12 exact unique 256px RGBA reviewed derivative bytes and six upper temporary recipes',()=>{
 const entries=Object.entries(HEADWEAR_ART_L1_TEST);
 expect(entries).toHaveLength(12);
 const hashes=new Set<string>();
 for(const [id,entry] of entries){
  const m=rarityPoolModels.find(m=>m.id===id)!;expect(m.slot).toBe('wristband');expect(['common','rare','epic','mythic']).toContain(m.rarity);
  expect(entry?.art).toBe('/assets/career-art/headwear-test/'+id.replaceAll(':','-')+'.webp');
  expect(headwearRecipe(id)).toMatchObject(entry!);
  const bytes=readFileSync('public'+entry!.art),sha=createHash('sha256').update(bytes).digest('hex');
  expect(sha).toBe(entry!.sha256);expect(entry!.sourceSha256).toMatch(/^[a-f0-9]{64}$/);
  expect(bytes.toString('ascii',0,4)).toBe('RIFF');expect(bytes.toString('ascii',8,16)).toBe('WEBPVP8X');expect(bytes[20]!&0x10).toBe(0x10);expect(bytes.readUIntLE(24,3)+1).toBe(256);expect(bytes.readUIntLE(27,3)+1).toBe(256);
  hashes.add(sha);
 }
 expect(hashes.size).toBe(12);
 expect(readdirSync('public/assets/career-art/headwear-test').filter(f=>f.endsWith('.webp')).sort()).toEqual(entries.map(([,entry])=>entry!.art.split('/').at(-1)).sort());
 const upper=rarityPoolModels.filter(m=>m.slot==='wristband'&&['legendary','ultra'].includes(m.rarity));
 expect(upper).toHaveLength(6);for(const m of upper)expect(headwearRecipe(m.id)?.art).toMatch(/(toque|helmet)\.svg$/);
});

it('uses registered court view and reverses side brim on actual mirrored canvas without changing original geometry',()=>{
 const frames=atlas.frames;
 const fakeCtx={translate:vi.fn(),scale:vi.fn(),drawImage:vi.fn()};
 vi.stubGlobal('document',{createElement:()=>({width:0,height:0,getContext:()=>fakeCtx})});
 const make=(id:keyof typeof frames)=>({...frames[id],canvas:{width:frames[id].tw,height:frames[id].th}} as unknown as ProcessedSprite);
 const right=make('s7'),left=make('s21'),rear=make('s1'),front=make('s25');
 expect(courtHeadFacing(right)).toBe('right');expect(courtHeadFacing(left)).toBe('left');expect(courtHeadFacing(rear)).toBe('rear');expect(courtHeadFacing(front)).toBe('front');
 const mirror=mirrored(right);expect(isMirroredBody(mirror)).toBe(true);expect(courtHeadFacing(mirror)).toBe('left');expect(mirror.handX).toBe(right.width-right.handX);expect(mirror.anchorY).toBe(right.anchorY);
 expect(courtHeadFacing(mirrored(mirror))).toBe('right');expect(isMirroredBody(right)).toBe(false);expect(courtHeadFacing(right)).toBe('right');
 expect(courtHeadFacing({...right,width:12345})).toBe('rear');
 const ids=new Set<string>([atlas.layout.alexFrontHero]);
 for(const wrist of Object.values(atlas.layout.alexByJersey))for(const bank of Object.values(wrist))for(const seq of Object.values(bank))for(const id of seq.frames)ids.add(id);
 expect(ids.size).toBe(170);const sizes=new Set([...ids].map(id=>{const f=frames[id as keyof typeof frames];return f.width+'x'+f.height;}));expect(sizes.size).toBe(26);
});
