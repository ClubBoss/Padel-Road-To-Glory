import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {P1_FAMILY,finishP1Racket} from './racketP1Finish';
import {RACKET_P1_ART,racketP1ArtPath} from '../waveX2/racketP1Art';
import {racketArtPixels,type CourtArtModel} from './modelRacketArt';
const sha=(b:Uint8Array|Uint8ClampedArray)=>createHash('sha256').update(b).digest('hex');
const anchor={width:48,height:80,anchorX:24,anchorY:60,sweetSpotOffsetX:0,sweetSpotOffsetY:-32};
describe('six local Alpha racket faces',()=>{
 it('exact six IDs, five original registered face outputs and all bytes match',()=>{
  expect(Object.keys(RACKET_P1_ART)).toEqual(Object.keys(P1_FAMILY));
  for(const [id,item] of Object.entries(RACKET_P1_ART)){
   expect(Object.keys(item.levels)).toEqual(['1','2','3','4','5']);
   expect(sha(readFileSync('public'+item.source))).toBe(item.sourceSha256);
   expect(new Set(Object.values(item.levels).map(v=>v.sha256)).size).toBe(5);
   for(const v of Object.values(item.levels))expect(sha(readFileSync('public'+v.path))).toBe(v.sha256);
   expect(racketP1ArtPath(id,1,['https:', '', 'production.example', '?unifiedAlphaTest=1'].join('/'))).toBeUndefined();
  }
 });
 it('preserves existing silhouette/anchors/shaft, and all five actual face finishes differ',()=>{
  for(const id of Object.keys(P1_FAMILY)){
   const raw=racketArtPixels(id as CourtArtModel,anchor,'teal'),hashes=new Set<string>();
   for(const l of [1,2,3,4,5] as const){
    const out=finishP1Racket(raw,48,80,anchor,id,l);hashes.add(sha(out));
    for(let i=0;i<raw.length;i+=4){
     expect(out[i+3]).toBe(raw[i+3]);
     if(Math.floor(i/4/48)>40)expect(out.subarray(i,i+4)).toEqual(raw.subarray(i,i+4));
    }
   }
   expect(hashes.size).toBe(5);
  }
  const base=racketArtPixels('r:racket:common:drive',anchor,'teal');
  expect(finishP1Racket(base,48,80,anchor,'r:racket:common:drive',5)).toBe(base);
 });
});
