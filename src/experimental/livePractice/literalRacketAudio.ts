import { LITERAL_RACKET_SAMPLES, decodeLiteralRacketSample } from '../../adapters/audio/literalRacketSamples';
import type { CourtImpact } from '../../adapters/audio/courtImpacts';
import { rarityPoolModel } from '../bplus/rarityPool';
import { literalCatalogArtTestEntry } from '../waveX2/catalogArtTest';
import type { SportingSetup } from './sportingSetup';
import type { PracticeEvent } from './simulation';

/** Match presentation only. The actual signed set already has a unique frozen
 * kit. Never derive a sound from an unfrozen/current kit or from rarity. */
export function literalRacketAudioForSetup(setup: Pick<SportingSetup,'unifiedKitV1'> | undefined, rawRacket: string | undefined,
  artEntry: (id:string)=>{readonly family:string}|undefined = literalCatalogArtTestEntry): Float32Array<ArrayBuffer> | undefined {
  if(!rawRacket||!Array.isArray(setup?.unifiedKitV1)||!Object.hasOwn(LITERAL_RACKET_SAMPLES,rawRacket))return;
  const rackets=setup.unifiedKitV1.filter(item=>item&&typeof item.id==='string'&&rarityPoolModel(item.id)?.slot==='racket');
  if(rackets.length!==1||rackets[0]?.id!==rawRacket)return;
  const sample=LITERAL_RACKET_SAMPLES[rawRacket]!;
  if(artEntry(rawRacket)?.family!==sample.family)return;
  return decodeLiteralRacketSample(sample);
}

/** Existing event drain calls this once per actual event. A serve marker,
 * whiff, wall, rival or partner contact can never request the hero sample. */
export function isLiteralHeroRacketContact(event: PracticeEvent, impact: CourtImpact | undefined): boolean {
  return event.kind==='stroke'&&event.actor==='alex'&&Boolean(impact&&
    (impact.kind==='racket'||impact.kind==='hard_racket'||impact.kind==='soft_racket'||impact.kind==='smash'));
}
