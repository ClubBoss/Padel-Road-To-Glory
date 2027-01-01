import {expect,it} from 'vitest';
import {rarityPoolModels} from '../bplus/rarityPool';
import {mapNativeArchiveToEquipmentLoadout} from './contract';
import {equipmentAppearance,itemAppearance,recolorAppearanceLayer} from './equipmentAppearance';
import {courtRole} from './racketRoleShape';
import {ownedCourtArtModel,racketArtOutline,racketArtPixels,racketArtPoint} from './modelRacketArt';
import {applyWornPixels} from './wornEquipment';
import {resolveHomeLayerUrls} from '../waveX3/WaveX3AthleteHero';
import manifest from '../../assets/integrated-match/prebaked/manifest.json';

it('resolves only exact existing rarity models, not a fabricated or wrong-slot palette',()=>{
 for(const m of rarityPoolModels){
  const appearance=itemAppearance(m.id,m.slot)!;
  expect(appearance.id).toBe(m.id);expect(appearance.art).toMatch(/^\/assets\/career-art\//);
  expect(itemAppearance(m.id,m.slot==='racket'?'shoes':'racket')).toBeUndefined();
 }
 expect(itemAppearance('r:racket:ultra:fake','racket')).toBeUndefined();
 expect(equipmentAppearance(mapNativeArchiveToEquipmentLoadout({racket:'4:racket:common'}))).toEqual({});
 const kit={jersey:'r:jersey:common:motion',shorts:'r:shorts:epic:flex',shoes:'r:shoes:mythic:stability',wristband:'r:wristband:common:swift',overgrip:'r:overgrip:common:touch',racket:'r:racket:rare:allround'} as const;
 const appearance=equipmentAppearance(mapNativeArchiveToEquipmentLoadout(kit));
 expect(Object.keys(appearance)).toHaveLength(6);
 expect(resolveHomeLayerUrls(kit,true).appearance).toEqual(appearance);
 expect(appearance.jersey?.body).not.toEqual(appearance.shorts?.body);
});
it('all 18 actual racket roles fit both registered original frames and preserve hand and sweet spot',()=>{
 for(const key of ['upright','angled'] as const){
  const a=manifest.frames[manifest.layout.rackets.graphite_pro.cream[key] as keyof typeof manifest.frames];
  const roles=new Map<string,Uint8ClampedArray>();
  for(const m of rarityPoolModels.filter(m=>m.slot==='racket')){
   const id=m.id as Parameters<typeof racketArtOutline>[0];
   expect(courtRole(id)).toBe(m.role);
   expect(ownedCourtArtModel(mapNativeArchiveToEquipmentLoadout({racket:m.id}),false)).toBe(id);
   expect(racketArtPoint(a,[0,0])).toEqual([a.anchorX,a.anchorY]);
   expect(racketArtPoint(a,[0,1])).toEqual([a.anchorX+a.sweetSpotOffsetX,a.anchorY+a.sweetSpotOffsetY]);
   for(const pt of racketArtOutline(id)){const [x,y]=racketArtPoint(a,pt);expect(x).toBeGreaterThan(0);expect(x).toBeLessThan(a.width);expect(y).toBeGreaterThan(0);expect(y).toBeLessThan(a.height);}
   const pix=racketArtPixels(id,a,'cream');
   expect(pix.filter((_,i)=>i%4===3&&pix[i]===255).length).toBeGreaterThan(400);
   if(m.rarity==='common')roles.set(m.role,pix.filter((_,i)=>i%4===3));
  }
  expect(roles.get('allround')).not.toEqual(roles.get('drive'));
  expect(roles.get('allround')).not.toEqual(roles.get('precision'));
 }
});
it('appearance palette preserves alpha and pixels outside the known mask',()=>{
 const item=itemAppearance('r:shorts:epic:flex','shorts')!;
 const pixels=new Uint8ClampedArray([80,100,80,255,90,91,92,255,7,8,9,0]);
 const mask=new Uint8ClampedArray([255,0,0,255,0,0,0,255,0,0,0,0]);
 const copy=pixels.slice();applyWornPixels(copy,mask,{shorts:'t1'},{shorts:item});
 expect(copy.slice(0,3)).not.toEqual(pixels.slice(0,3));expect(copy.slice(3)).toEqual(pixels.slice(3));
 const layer=pixels.slice();recolorAppearanceLayer(layer,item);expect(layer.slice(8)).toEqual(pixels.slice(8));
 expect(layer.filter((_,i)=>i%4===3)).toEqual(pixels.filter((_,i)=>i%4===3));
});

it('uses the actual historically recorded V7 item IDs for replay, with unchanged certified rally terminal facts',async()=>{
 const {readFileSync}=await import('node:fs'),{gunzipSync}=await import('node:zlib'),{createHash}=await import('node:crypto');
 const {recordedKit}=await import('../matchHighlights/paintRally');
 const {recordedHighlights}=await import('../matchHighlights/recordedHighlights');
 const {observeRecordedRally}=await import('../liveSettlement/record');
 const dir='scripts/qa/fixtures/v7-signed-careers',manifest=JSON.parse(readFileSync(dir+'/manifest.json','utf8'));
 for(const file of ['0-12.json','1-90.json']){
  const raw=gunzipSync(readFileSync(dir+'/'+file+'.gz'));
  expect(createHash('sha256').update(raw).digest('hex')).toBe(manifest.fixtures.find((f:{file:string})=>f.file===file).sha256);
  const row=JSON.parse(raw.toString()),history=JSON.parse(JSON.parse(row.payload).payload);
  const record=history.result.record as import('../liveSettlement/record').LiveMatchRecord;
  const before=JSON.stringify(record),kit=recordedKit(record),recipes=equipmentAppearance(kit);
  expect(Object.values(recipes).map(a=>a!.id).sort()).toEqual(record.setup.unifiedKitV1!.map(x=>x.id).sort());
  const clip=recordedHighlights(record)[0]!;expect(clip).toBeDefined();
  const terminal=observeRecordedRally(record.kernelVersion,clip.input,()=>{});
  expect(terminal?.tick).toBe(clip.end);expect(terminal?.result?.winner).toBe(clip.winner);
  expect(JSON.stringify(record)).toBe(before);
 }
});
