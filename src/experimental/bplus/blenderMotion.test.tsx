import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {careerVariant} from '../v8c/variant';
import {artKit} from './ArtSlice';
import {MasterclassAthlete} from '../w19/visual/MasterclassAthlete';
describe('isolated Blender motion export',()=>{
 it('preserves motion pilot flags with independent save and language route',()=>{
  const {key:oldKey,languageHref:oldLang,...old}=careerVariant('?sportfirst=bplus-sport-motion-rig');
  const {key,languageHref,...pilot}=careerVariant('?sportfirst=bplus-sport-blender-motion');
  expect(pilot).toEqual(old);expect(key).not.toBe(oldKey);
  expect(languageHref(false)).toContain('sportfirst=bplus-sport-blender-motion');expect(oldLang(false)).toContain('sportfirst=bplus-sport-motion-rig');
 });
 it('uses the same frame/gear contract with the alternate Blender asset',()=>{
  const draw=renderToStaticMarkup(<svg><MasterclassAthlete athlete="hero" pose="overhead" artDirection="raster" motionRig motionFrame={6} motionSource="blender" {...artKit({jersey:'2:jersey:rare',racket:'3:racket:epic'})}/></svg>);
  expect(draw).toContain('data-rig-source="blender"');expect(draw).toContain('data-rig-frame="6"');expect(draw).toContain('data-raster-layers="jersey,racket"');expect(draw).toContain('viewBox="768 512 128 128"');expect(draw).toContain('/assets/motion-rig/blender-smash-atlas.png');
 });
});
