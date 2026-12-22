import { expect,it } from 'vitest';
import manifest from '../../assets/integrated-match/prebaked/manifest.json';
import { localCareerUrl } from '../../../scripts/local-career-profile.mjs';
import { modelRacketArtEnabled, ownedCourtArtModel, racketArtOutline, racketArtPoint, racketArtPixels, type CourtArtModel } from './modelRacketArt';
import { mapNativeArchiveToEquipmentLoadout } from './contract';
import { resolveRacketSet, type PadelSpritePack, type ProcessedSprite } from './spriteAtlas';

const common='4:racket:common' as const, epic='4:racket:epic' as const;

it('opts into exact equipped model identities only, not all Graphite or legacy profiles',()=>{
  const url=localCareerUrl({profile:'full',unifiedAlpha:true});
  expect(modelRacketArtEnabled(url.pathname,url.hostname,url.searchParams)).toBe(false);
  url.searchParams.set('realModelRacketArt1','1');
  expect(modelRacketArtEnabled(url.pathname,url.hostname,url.searchParams)).toBe(true);
  expect(modelRacketArtEnabled(url.pathname,'example.com',url.searchParams)).toBe(false);
  url.searchParams.append('realModelRacketArt1','1');
  expect(modelRacketArtEnabled(url.pathname,url.hostname,url.searchParams)).toBe(false);
  for(const model of [common,epic]) {
    const kit=mapNativeArchiveToEquipmentLoadout({racket:model});
    expect(kit.racket).toBe('graphite_pro');
    expect(ownedCourtArtModel(kit,false)).toBeUndefined();
    expect(ownedCourtArtModel(kit,true)).toBe(model);
  }
  expect(ownedCourtArtModel(mapNativeArchiveToEquipmentLoadout({racket:'4:racket:rare'}),true)).toBeUndefined();
  expect(ownedCourtArtModel({racket:'graphite_pro'},true)).toBeUndefined();
  expect(ownedCourtArtModel({racket:'backyard',rawNative:{racket:epic}},true)).toBeUndefined();
});

it('authors distinct solid perforated silhouettes, keeps both hand and sweet spot anchors inside each original registered frame',()=>{
  for(const key of ['upright','angled'] as const){
    const frameId=manifest.layout.rackets.graphite_pro.cream[key] as keyof typeof manifest.frames;
    const a=manifest.frames[frameId];
    for(const model of [common,epic] as CourtArtModel[]){
      expect(racketArtPoint(a,[0,0])).toEqual([a.anchorX,a.anchorY]);
      expect(racketArtPoint(a,[0,1])).toEqual([a.anchorX+a.sweetSpotOffsetX,a.anchorY+a.sweetSpotOffsetY]);
      for(const pt of racketArtOutline(model)){
        const [x,y]=racketArtPoint(a,pt);
        expect(x,model+' '+key).toBeGreaterThan(0);
        expect(x,model+' '+key).toBeLessThan(a.width);
        expect(y,model+' '+key).toBeGreaterThan(0);
        expect(y,model+' '+key).toBeLessThan(a.height);
      }
    }
    const one=racketArtPixels(common,a,'cream'),two=racketArtPixels(epic,a,'cream');
    const alpha=(v:Uint8ClampedArray)=>v.filter((_b,i)=>i%4===3);
    expect(alpha(one)).not.toEqual(alpha(two)); // geometry, not mere recolor
    expect(alpha(one).filter(b=>b===255).length).toBeGreaterThan(500);
    expect(alpha(two).filter(b=>b===255).length).toBeGreaterThan(alpha(one).filter(b=>b===255).length);
    const alternative=racketArtPixels(common,a,'teal');
    expect(alternative).not.toEqual(one);
    expect(alpha(alternative)).toEqual(alpha(one)); // grip independent of shape
  }
});

it('resolves the authored prop only for the matching actual hero model and grip, never another actor sharing Graphite',()=>{
  const base={upright:{canvas:'base'} as unknown as ProcessedSprite,angled:{canvas:'base-angle'} as unknown as ProcessedSprite};
  const model={upright:{canvas:'model'} as unknown as ProcessedSprite,angled:{canvas:'model-angle'} as unknown as ProcessedSprite};
  const pack={rackets:{graphite_pro:{cream:base,teal:base}},modelRacketArt:{model:epic,grip:'cream',set:model}} as unknown as PadelSpritePack;
  expect(resolveRacketSet(pack,'graphite_pro','cream',epic)).toBe(model);
  expect(resolveRacketSet(pack,'graphite_pro','cream',common)).toBe(base);
  expect(resolveRacketSet(pack,'graphite_pro','cream')).toBe(base);
  expect(resolveRacketSet(pack,'graphite_pro','teal',epic)).toBe(base);
});
