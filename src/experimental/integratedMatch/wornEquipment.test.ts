import {expect,it} from 'vitest';
import {applyJerseyPixels,applyWornPixels,wornBaseFrame,wornEquipmentTier,wornLayerUrls,wornMaskRect,wornTiers} from './wornEquipment';
import {buildEquipmentCoverageReport,mapNativeArchiveToEquipmentLoadout} from './contract';
import {resolveHomeLayerUrls,resolveShowcaseLayerUrls} from '../waveX3/WaveX3AthleteHero';
import masks from '../../assets/integrated-match/worn-equipment/manifest.json';
import sprites from '../../assets/integrated-match/prebaked/manifest.json';

it('maps only exact known slot IDs and keeps starter and older profiles unchanged',()=>{
  const equipped={shorts:'1:shorts:common',shoes:'3:shoes:legendary',jersey:'2:jersey:rare',wristband:'1:wristband:rare'} as const;
  const kit=mapNativeArchiveToEquipmentLoadout(equipped);
  expect(wornTiers(kit,false)).toEqual({});
  expect(wornTiers(kit,true)).toEqual({shorts:'t1',shoes:'t3'});
  expect(wornEquipmentTier('1:shoes:common','shorts')).toBeUndefined();
  expect(wornEquipmentTier('1:shorts:legendary','shorts')).toBeUndefined();
  expect(wornEquipmentTier('starter:shorts','shorts')).toBeUndefined();
  expect(wornLayerUrls('home',wornTiers(kit,true))).toEqual(['/assets/worn-equipment/alex-home-shorts-t1.webp','/assets/worn-equipment/alex-home-shoes-t3.webp']);
  for(const resolve of [resolveHomeLayerUrls,resolveShowcaseLayerUrls]){
    const original=resolve(equipped,false),active=resolve(equipped,true);
    expect(active.urls.filter(url=>!url.includes('/worn-equipment/'))).toEqual(original.urls);
    expect(active.urls.filter(url=>url.includes('/worn-equipment/'))).toHaveLength(2);
    expect(active.worn).toEqual({shorts:'t1',shoes:'t3'});
  }
  const report=buildEquipmentCoverageReport(kit,wornTiers(kit,true));
  expect(report.filter(x=>x.channel==='shorts'||x.channel==='shoes').map(x=>[x.visualId,x.renderMode])).toEqual([['t1','palette_layer'],['t3','palette_layer']]);
});

it('masks all 170 actual Alex bank members with unchanged frame dimensions and anchors; other athletes do not match',()=>{
  const f=sprites.frames as Record<string,{tw:number;th:number;anchorX:number;anchorY:number}>;
  let count=0;
  for(const byBand of Object.values(sprites.layout.alexByJersey))for(const bank of Object.values(byBand)){
    for(const id of new Set(Object.values(bank).flatMap(seq=>seq.frames))){
      ++count;
      const rect=wornMaskRect(id)!;
      expect(rect.slice(2)).toEqual([f[id]!.tw,f[id]!.th]);
      const base=(masks.frameToMask as Record<string,string>)[id]!;
      expect([f[id]!.anchorX.toFixed(2),f[id]!.anchorY.toFixed(2)]).toEqual([f[base]!.anchorX.toFixed(2),f[base]!.anchorY.toFixed(2)]);
    }
  }
  expect(count).toBe(169);
  expect(wornMaskRect(sprites.layout.alexFrontHero)).toBeDefined();
  expect(Object.keys(masks.frameToMask)).toHaveLength(170);
  expect(wornMaskRect(sprites.layout.mateo.ready.frames[0]!)).toBeUndefined();
});
it('recolors only selected authored channels while preserving all alpha, peripheral and unselected pixels',()=>{
  const source=new Uint8ClampedArray([40,45,60,255, 190,205,210,255, 45,100,110,255, 210,150,105,255, 80,82,90,120]);
  const mask=new Uint8ClampedArray([255,0,0,255,0,255,0,255,0,0,255,255,0,0,0,0,255,0,0,255]);
  const both=source.slice();applyWornPixels(both,mask,{shorts:'t3',shoes:'t1'});
  expect([...both.slice(0,12)]).not.toEqual([...source.slice(0,12)]);
  expect([...both.slice(12)]).toEqual([...source.slice(12)]);
  expect([3,7,11,15,19].map(i=>both[i])).toEqual([255,255,255,255,120]);
  const shorts=source.slice();applyWornPixels(shorts,mask,{shorts:'t3'});
  expect([...shorts.slice(4)]).toEqual([...source.slice(4)]);
  expect(()=>applyWornPixels(source,new Uint8ClampedArray(0),{})).toThrow();
});
it('gives a shirt its series colour in Career World only, and paints cloth alone',()=>{
  const kit=mapNativeArchiveToEquipmentLoadout({jersey:'4:jersey:epic'});
  expect(wornTiers(kit,true)).not.toHaveProperty('jersey');
  // One column, ten rows: hair, two rows of teal cloth, skin, dark outline, a see-through edge, shorts and legs below the shirt.
  const teal=new Uint8ClampedArray([[140,70,40,255],[140,70,40,255],[40,120,120,255],[30,90,92,255],[210,150,105,255],[20,30,34,255],[40,120,120,90],[40,120,120,255],[40,120,120,255],[40,120,120,255]].flat());
  const worn=teal.slice();applyJerseyPixels(worn,teal,10,'t4');
  const changed=Array.from({length:10},(_,i)=>i).filter(i=>[0,1,2].some(c=>worn[i*4+c]!==teal[i*4+c]));
  expect(changed).toEqual([2,3]);
  expect(worn[8]!).toBeGreaterThan(worn[10]!);
  expect([...teal.filter((_,i)=>i%4===3)]).toEqual([...worn.filter((_,i)=>i%4===3)]);
});
it('every frame a shirt can be worn on has an untinted twin of the same size',()=>{
  const f=sprites.frames as Record<string,{atlas:string;tw:number;th:number}>;
  for(const id of Object.keys(masks.frameToMask)){
    const base=f[wornBaseFrame(id)!]!;
    expect([base.atlas,base.tw,base.th]).toEqual(['core',f[id]!.tw,f[id]!.th]);
  }
});
