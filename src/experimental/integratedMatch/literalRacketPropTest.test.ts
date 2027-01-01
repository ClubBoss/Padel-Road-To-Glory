import { expect,it } from 'vitest';
import manifest from '../../assets/integrated-match/prebaked/manifest.json';
import { LITERAL_PROP_CONCEPTS, literalPropColor } from './literalRacketPropTest';
import { ROLE_FACE, type RacketShapeRole } from './racketRoleShape';
import { authoredLiteralRacketPrototype, literalRacketPrototypePixels, racketArtPoint } from './modelRacketArt';
import type { ProcessedRacketSet } from './spriteAtlas';

const roles = Object.keys(ROLE_FACE) as RacketShapeRole[];
const alpha = (data:Uint8ClampedArray) => Array.from(data).filter((_v,i)=>i%4===3);
const grip = [202,182,140] as const;

it('uses the existing hand and sweet-spot socket; glass remains translucent and all models are physically grippable',()=>{
  for(const role of roles)for(const kind of LITERAL_PROP_CONCEPTS){
    expect(literalPropColor(kind,role,0,0,grip)).toEqual([...grip,255]);
    expect(literalPropColor(kind,role,0,1,grip)?.[3]).toBeGreaterThan(0);
    expect(literalPropColor(kind,role,0,-.095,grip)).toBeUndefined();
    const extent=Math.max(...ROLE_FACE[role].map(([,q])=>q));
    expect(literalPropColor(kind,role,0,extent+.001,grip)).toBeUndefined();
    const maxWidth=Math.max(...ROLE_FACE[role].map(([u])=>Math.abs(u)));
    expect(literalPropColor(kind,role,maxWidth+.001,1,grip)).toBeUndefined();
  }
  expect(literalPropColor('glass','allround',0,1,grip)?.[3]).toBeLessThan(255);
  expect(literalPropColor('skillet','allround',0,1,grip)?.[3]).toBe(255);
});
it('fits every real Graphite grip and view without clipping; shapes differ, grip tint changes no silhouette',()=>{
  for(const byGrip of Object.values(manifest.layout.rackets.graphite_pro))for(const id of Object.values(byGrip)){
    const a=manifest.frames[id as keyof typeof manifest.frames];
    expect(racketArtPoint(a,[0,0])).toEqual([a.anchorX,a.anchorY]);
    expect(racketArtPoint(a,[0,1])).toEqual([a.anchorX+a.sweetSpotOffsetX,a.anchorY+a.sweetSpotOffsetY]);
    for(const role of roles){
      const masks=LITERAL_PROP_CONCEPTS.map(kind=>{
        const data=literalRacketPrototypePixels(kind,role,a,'cream');
        const mask=alpha(data);
        expect(mask.filter(v=>v>0).length).toBeGreaterThan(330);
        expect(mask.slice(0,48).every(v=>v===0)).toBe(true);
        expect(mask.slice(-48).every(v=>v===0)).toBe(true);
        for(let y=0;y<80;y++) {
          expect(mask[y*48]).toBe(0);expect(mask[y*48+47]).toBe(0);
        }
        const other=literalRacketPrototypePixels(kind,role,a,'teal');
        expect(other).not.toEqual(data);
        expect(alpha(other)).toEqual(mask);
        return mask.map(v=>v>0);
      });
      expect(masks[0]).not.toEqual(masks[1]);
      expect(masks[0]).not.toEqual(masks[2]);
      expect(masks[1]).not.toEqual(masks[2]);
    }
  }
});
it('does not enable any prototype in the ordinary server/test environment',()=>{
  const base={} as ProcessedRacketSet;
  expect(authoredLiteralRacketPrototype(base,'glass','allround','cream')).toBe(base);
});
