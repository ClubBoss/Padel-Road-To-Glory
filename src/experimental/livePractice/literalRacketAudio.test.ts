import { createHash } from 'node:crypto';
import { careerWorldUrl } from '../../../scripts/career-world-profile.mjs';
import { describe, expect, it } from 'vitest';
import { LITERAL_RACKET_SAMPLES, decodeLiteralRacketSample } from '../../adapters/audio/literalRacketSamples';
import { courtImpact, spatialCourtImpact } from './sportingFeedback';
import { literalRacketAudioForSetup, isLiteralHeroRacketContact } from './literalRacketAudio';
import { literalCatalogArtTestEntry } from '../waveX2/catalogArtTest';
import type { SportingSetup } from './sportingSetup';
import type { PracticeEvent } from './simulation';

const familyIds = [
 ['r:racket:legendary:drive','Street Stop','05_stop_sign.wav'],
 ['r:racket:legendary:precision','Table Ace','02_table_tennis.wav'],
 ['r:racket:legendary:allround','Pizza Maestro','04_pizza_peel.wav'],
 ['r:racket:ultra:drive','Iron Survivor','01_cast_iron_pan.wav'],
 ['r:racket:ultra:precision','Disco Set','03_acrylic_glass.wav'],
 ['r:racket:ultra:allround','Court Chord','06_ukulele.wav']
] as const;
// Explicit presentation fixtures, not fabricated owned or settled careers.
const frozen=(...ids:string[]):Pick<SportingSetup,'unifiedKitV1'> => ({
 unifiedKitV1:ids.map(id=>({id,level:1})) as SportingSetup['unifiedKitV1']
});
const event: Extract<PracticeEvent,{kind:'stroke'}> = {
 kind:'stroke',tick:20,actor:'alex',action:'forehand',x:0,y:1,z:5,reach:1,offGlass:false,speed:19,stretch:.1,incoming:12
};

describe('Literal racket TEST audio',()=>{
 it('has six distinct exact source WAV hashes and decoded 24k PCM samples',()=>{
  expect(Object.keys(LITERAL_RACKET_SAMPLES)).toEqual(familyIds.map(x=>x[0]));
  const hashes=new Set<string>();
  for(const [id,family,file] of familyIds){
   const raw=LITERAL_RACKET_SAMPLES[id]!;
   expect(raw).toMatchObject({family,file});
   const bytes=Buffer.from(raw.wav,'base64');
   expect(createHash('sha256').update(bytes).digest('hex')).toBe(raw.sha256);
   hashes.add(raw.sha256);
   const pcm=decodeLiteralRacketSample(raw)!;
   expect(pcm.length).toBe(raw.frames);expect(pcm.length/24000).toBeGreaterThanOrEqual(.07);
   expect(pcm.length/24000).toBeLessThanOrEqual(.22);
   expect(pcm[0]).toBe(0);expect(pcm.at(-1)).toBe(0);
   expect(Math.max(...pcm.map(Math.abs))).toBeLessThan(.85);
   expect(pcm[100]).toBe(bytes.readInt16LE(44+200)/32768);
   expect(literalRacketAudioForSetup(frozen(id),id,()=>({family}))).toEqual(pcm);
  }
  expect(hashes.size).toBe(6);
 });
 it('requires exact raw and unique frozen racket, approved gated family, rather than rarity or current wardrobe',()=>{
  const [id,family]=familyIds[0]!,other=familyIds[1]![0],gate=()=>({family});
  expect(literalRacketAudioForSetup(frozen(id),'r:racket:epic:drive',gate)).toBeUndefined();
  expect(literalRacketAudioForSetup(frozen(id),other,()=>({family:'Table Ace'}))).toBeUndefined();
  expect(literalRacketAudioForSetup(frozen(other,id),id,gate)).toBeUndefined();
  expect(literalRacketAudioForSetup(frozen('r:shoes:legendary:sprint'),id,gate)).toBeUndefined();
  expect(literalRacketAudioForSetup(undefined,id,gate)).toBeUndefined();
  expect(literalRacketAudioForSetup(frozen(id),id,()=>({family:'Table Ace'}))).toBeUndefined();
  expect(literalRacketAudioForSetup(frozen(id),id,()=>undefined)).toBeUndefined();
  const url=careerWorldUrl();url.searchParams.set('lowerCatalogArtTest','1');url.searchParams.set('headwearTest','1');
  expect(literalRacketAudioForSetup(frozen(id),id,model=>literalCatalogArtTestEntry(model,url.href,true))).toBeDefined();
  expect(literalRacketAudioForSetup(frozen(id),id,model=>literalCatalogArtTestEntry(model,url.href,false))).toBeUndefined();
  url.hostname='example.com';
  expect(literalRacketAudioForSetup(frozen(id),id,model=>literalCatalogArtTestEntry(model,url.href,true))).toBeUndefined();
 });
 it('only the authentic hero stroke selects a replacement voice, not serve marker, whiff, other player, or surface',()=>{
  const serve={kind:'serve',tick:20,actor:'alex',attempt:1,deuce:false,x:0,y:1,z:5,speed:19} as const;
  const pair={...event,incoming:0};
  expect(isLiteralHeroRacketContact(serve,courtImpact(serve))).toBe(false);
  expect(isLiteralHeroRacketContact(pair,spatialCourtImpact(pair,serve))).toBe(true);
  expect(isLiteralHeroRacketContact(event,courtImpact(event))).toBe(true);
  for(const actor of ['mateo','mia','leo'] as const){
   const e={...event,actor};expect(isLiteralHeroRacketContact(e,courtImpact(e))).toBe(false);
  }
  expect(isLiteralHeroRacketContact({kind:'whiff',actor:'alex',tick:20,reason:'unreachable'},undefined)).toBe(false);
  expect(isLiteralHeroRacketContact(event,undefined)).toBe(false);
  expect(isLiteralHeroRacketContact(event,{kind:'glass',strength:.75})).toBe(false);
  expect(isLiteralHeroRacketContact({kind:'surface',surface:'glass'} as PracticeEvent,{kind:'glass',strength:.75})).toBe(false);
 });
 it('rejects malformed PCM rather than changing stock impact',()=>{
  const s=LITERAL_RACKET_SAMPLES[familyIds[0]![0]]!;
  expect(decodeLiteralRacketSample({...s,wav:'INVALID'})).toBeUndefined();
  expect(decodeLiteralRacketSample({...s,frames:1})).toBeUndefined();
 });
});
