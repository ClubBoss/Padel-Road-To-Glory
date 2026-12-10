import {describe,it,expect} from 'vitest';
import {spectacleMode,spectacleSpec,spectacleEvent} from './spectacle';
import {careerVariant} from '../v8c/variant';
import type {RallyStroke} from '../../core/match/rallyTrace';
import type {NetStep} from '../../core/match/netRally';
const shot:RallyStroke={shot:'smash',pair:'player_pair',from:'left_net',to:'right_back'};
const volley:RallyStroke={...shot,shot:'volley'};
const activation:NetStep={actor:'player_pair',before:{net:'player_pair',ball:'low'},after:{net:'opponent_pair',ball:'deep'},intent:'volley',action:'volley',legal:['volley'],quality:'failed',strokeIndex:4,roll:{probability:.5,roll:.7,success:false},perk:{id:'perk_net_poach',bonus:.025}};
describe('formative spectacle - presentation only',()=>{
 it('isolates route and save without changing PR63 career flags',()=>{
  const {key:oldKey,languageHref:oldLang,...control}=careerVariant('?sportfirst=bplus-sport-motion-rig');
  const {key,languageHref,...candidate}=careerVariant('?sportfirst=bplus-sport-formative-vfx&vfx=D');
  expect(candidate).toEqual(control);expect(key).not.toBe(oldKey);expect(languageHref(false)).toContain('vfx=D');expect(oldLang(false)).toContain('sportfirst=bplus-sport-motion-rig');
  expect(spectacleMode('?sportfirst=bplus-sport-motion-rig&vfx=D')).toBeUndefined();expect(spectacleMode('?sportfirst=bplus-sport-formative-vfx&vfx=bogus')).toBe('A');
 });
 it('isolates living-world art without changing PR67 functional flags or spectacle',()=>{
  const {key:controlKey,languageHref:controlHref,...control}=careerVariant('?sportfirst=bplus-sport-art-acceptance');
  const {key,languageHref,...candidate}=careerVariant('?sportfirst=bplus-sport-living-world');
  expect(candidate).toEqual(control);expect(key).not.toBe(controlKey);
  expect(languageHref(true)).toContain('sportfirst=bplus-sport-living-world');
  expect(controlHref(true)).toContain('sportfirst=bplus-sport-art-acceptance');
  expect(spectacleMode('?sportfirst=bplus-sport-living-world&vfx=D')).toBe('H');
 });
 it('preserves PR68 flags and isolates premium diorama save and H',()=>{
  const {key:controlKey,languageHref:controlHref,...control}=careerVariant('?sportfirst=bplus-sport-living-world');
  const {key,languageHref,...candidate}=careerVariant('?sportfirst=bplus-sport-premium-diorama&room=large');
  expect(candidate).toEqual(control);expect(key).not.toBe(controlKey);
  expect(languageHref(true)).toContain('room=large');
  expect(languageHref(true)).toContain('sportfirst=bplus-sport-premium-diorama');
  expect(controlHref(true)).toContain('sportfirst=bplus-sport-living-world');
  expect(spectacleMode('?sportfirst=bplus-sport-premium-diorama&vfx=D')).toBe('H');
 });
 it('isolates canonical Home while preserving PR69 career flags and H',()=>{
  const {key:controlKey,languageHref:controlHref,...control}=careerVariant('?sportfirst=bplus-sport-premium-diorama');
  const {key,languageHref,...candidate}=careerVariant('?sportfirst=bplus-sport-canonical-home&room=large');
  expect(candidate).toEqual(control);expect(key).not.toBe(controlKey);
  expect(languageHref(true)).toContain('sportfirst=bplus-sport-canonical-home');
  expect(languageHref(true)).not.toContain('room=');
  expect(controlHref(true)).toContain('sportfirst=bplus-sport-premium-diorama');
  expect(spectacleMode('?sportfirst=bplus-sport-canonical-home&vfx=D')).toBe('H');
 });
 it('isolates premium equipment and preserves canonical Home flags and H',()=>{
  const {key:controlKey,languageHref:controlHref,...control}=careerVariant('?sportfirst=bplus-sport-canonical-home');
  const {key,languageHref,...candidate}=careerVariant('?sportfirst=bplus-sport-premium-equipment');
  expect(candidate).toEqual(control);expect(key).not.toBe(controlKey);
  expect(languageHref(true)).toContain('sportfirst=bplus-sport-premium-equipment');
  expect(controlHref(true)).toContain('sportfirst=bplus-sport-canonical-home');
  expect(spectacleMode('?sportfirst=bplus-sport-premium-equipment&vfx=D')).toBe('H');
 });
 it('isolates premium racket and preserves PR71 career flags and H',()=>{
  const {key:controlKey,languageHref:controlHref,...control}=careerVariant('?sportfirst=bplus-sport-premium-equipment');
  const {key,languageHref,...candidate}=careerVariant('?sportfirst=bplus-sport-premium-racket');
  expect(candidate).toEqual(control);expect(key).not.toBe(controlKey);
  expect(languageHref(true)).toContain('sportfirst=bplus-sport-premium-racket');
  expect(controlHref(true)).toContain('sportfirst=bplus-sport-premium-equipment');
  expect(spectacleMode('?sportfirst=bplus-sport-premium-racket&vfx=D')).toBe('H');
 });
 it('isolates collection identity and preserves recovered PR72 flags and H',()=>{
  const {key:controlKey,languageHref:controlHref,...control}=careerVariant('?sportfirst=bplus-sport-premium-racket');
  const {key,languageHref,...candidate}=careerVariant('?sportfirst=bplus-sport-collection-identity');
  expect(candidate).toEqual(control);expect(key).not.toBe(controlKey);
  expect(languageHref(true)).toContain('sportfirst=bplus-sport-collection-identity');
  expect(controlHref(true)).toContain('sportfirst=bplus-sport-premium-racket');
  expect(spectacleMode('?sportfirst=bplus-sport-collection-identity&vfx=D')).toBe('H');
 });
 it('isolates shoes art while preserving PR73 flags and H',()=>{
  const {key:controlKey,languageHref:controlHref,...control}=careerVariant('?sportfirst=bplus-sport-collection-identity');
  const {key,languageHref,...candidate}=careerVariant('?sportfirst=bplus-sport-shoes-art');
  expect(candidate).toEqual(control);expect(key).not.toBe(controlKey);
  expect(languageHref(true)).toContain('sportfirst=bplus-sport-shoes-art');
  expect(controlHref(true)).toContain('sportfirst=bplus-sport-collection-identity');
  expect(spectacleMode('?sportfirst=bplus-sport-shoes-art&vfx=D')).toBe('H');
 });
 it('isolates representative kit while preserving PR74 flags and H',()=>{
  const {key:controlKey,languageHref:controlHref,...control}=careerVariant('?sportfirst=bplus-sport-shoes-art');
  const {key,languageHref,...candidate}=careerVariant('?sportfirst=bplus-sport-representative-kit');
  expect(candidate).toEqual(control);expect(key).not.toBe(controlKey);
  expect(languageHref(true)).toContain('sportfirst=bplus-sport-representative-kit');
  expect(controlHref(true)).toContain('sportfirst=bplus-sport-shoes-art');
  expect(spectacleMode('?sportfirst=bplus-sport-representative-kit&vfx=D')).toBe('H');
 });
 it('isolates athlete identity while preserving PR75 flags and H',()=>{
  const {key:controlKey,languageHref:controlHref,...control}=careerVariant('?sportfirst=bplus-sport-representative-kit');
  const {key,languageHref,...candidate}=careerVariant('?sportfirst=bplus-sport-athlete-identity');
  expect(candidate).toEqual(control);expect(key).not.toBe(controlKey);
  expect(languageHref(true)).toContain('sportfirst=bplus-sport-athlete-identity');
  expect(controlHref(true)).toContain('sportfirst=bplus-sport-representative-kit');
  expect(spectacleMode('?sportfirst=bplus-sport-athlete-identity&vfx=D')).toBe('H');
 });
 it('keeps A and reduced motion visually off; B<C<D for smashes independent of winner',()=>{
  expect(spectacleSpec('A',shot).level).toBe(0);
  for(const mode of ['A','B','C','D','H'] as const)expect(spectacleSpec(mode,shot,undefined,true).level).toBe(0);
  expect(spectacleSpec('B',shot).width).toBeLessThan(spectacleSpec('C',shot).width);
  expect(spectacleSpec('C',shot).width).toBeLessThan(spectacleSpec('D',shot).width);
 });
 it('hybrid keeps high impact but makes routine contacts quiet',()=>{
  expect(spectacleSpec('H',shot)).toEqual(spectacleSpec('C',shot));
  expect(spectacleSpec('H',{...shot,shot:'serve'}).level).toBe(0);
  expect(spectacleSpec('H',volley)).toEqual(spectacleSpec('B',volley));
  expect(spectacleSpec('H',volley,activation)).toEqual(spectacleSpec('C',volley,activation));
 });
 it('only recognizes real matching pair-level talent records and never implies success',()=>{
  expect(spectacleEvent(volley,activation)).toEqual({kind:'talent',talent:{id:'perk_net_poach',pair:'player_pair',success:false}});
  for(const mode of ['A','B','C','D','H'] as const)expect(spectacleSpec(mode,volley,activation).aura).toBe(0);
  expect(spectacleEvent({...volley,pair:'opponent_pair'},activation).talent).toBeUndefined();
  expect(spectacleEvent(shot,activation).talent).toBeUndefined();
  expect(spectacleEvent(volley,{...activation,perk:{id:'perk_net_poach',bonus:0}}).talent).toBeUndefined();
 });
});
