import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {careerVariant} from '../v8c/variant';
import {artKit} from './ArtSlice';
import {MasterclassAthlete} from '../w19/visual/MasterclassAthlete';
describe('isolated articulated motion pilot',()=>{
 it('keeps the PR62 flags and changes only the save and language route',()=>{
  const {key:oldKey,languageHref:oldLang,...old}=careerVariant('?sportfirst=bplus-sport-art-quality');
  const {key,languageHref,...pilot}=careerVariant('?sportfirst=bplus-sport-motion-rig');
  expect(pilot).toEqual(old);expect(key).not.toBe(oldKey);
  expect(languageHref(false)).toContain('sportfirst=bplus-sport-motion-rig');expect(languageHref(false)).toContain('lang=ru');
  expect(oldLang(false)).toContain('sportfirst=bplus-sport-art-quality');
 });
 it('selects the same animated column for base and actual catalog gear masks',()=>{
  const draw=renderToStaticMarkup(<svg><MasterclassAthlete athlete="hero" pose="overhead" artDirection="raster" motionRig motionFrame={6} {...artKit({jersey:'2:jersey:rare',racket:'3:racket:epic'})}/></svg>);
  expect(draw).toContain('data-rig-frame="6"');
  expect(draw).toContain('data-raster-layers="jersey,racket"');
  expect(draw).toContain('viewBox="768 0 128 128"');expect(draw).toContain('viewBox="768 128 128 128"');expect(draw).toContain('viewBox="768 512 128 128"');
  expect(draw).toContain('/assets/motion-rig/smash-atlas.png');
  const original=renderToStaticMarkup(<svg><MasterclassAthlete athlete="hero" pose="overhead" artDirection="raster"/></svg>);
  expect(original).not.toContain('data-rig-frame');expect(original).toContain('/assets/art-quality/athlete-atlas.png');
 });
});
