import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {careerVariant} from '../v8c/variant';
import {artKit} from './ArtSlice';
import {MasterclassAthlete} from '../w19/visual/MasterclassAthlete';
import {MasterclassCourtBackdrop} from '../w19/visual/MasterclassCourt';
import {rasterPose,rasterIdentity} from '../w19/visual/RasterAthlete';
import type {ArchiveLoadout} from './archive';
describe('bounded raster athlete and court pilot',()=>{
 it('preserves PR61 behavioral flags while separating route and save',()=>{
  const {key:controlKey,languageHref:controlLang,artDirection:controlArt,...control}=careerVariant('?sportfirst=bplus-sport-art-slice');
  const {key,languageHref,artDirection,...candidate}=careerVariant('?sportfirst=bplus-sport-art-quality');
  expect(candidate).toEqual(control);expect(controlArt).toBe('cinematic');expect(artDirection).toBe('raster');expect(key).not.toBe(controlKey);
  expect(languageHref(false)).toContain('sportfirst=bplus-sport-art-quality');expect(languageHref(false)).toContain('lang=ru');expect(controlLang(false)).toContain('sportfirst=bplus-sport-art-slice');
 });
 it('renders starter and only actual owned equipment layers',()=>{
  const draw=(loadout:ArchiveLoadout)=>renderToStaticMarkup(<svg><MasterclassAthlete athlete="hero" pose="ready" artDirection="raster" {...artKit(loadout)}/></svg>);
  expect(draw({})).toContain('data-raster-layers=""');
  const actual:ArchiveLoadout={racket:'2:racket:rare',jersey:'1:jersey:common',shorts:'2:shorts:rare',shoes:'3:shoes:epic',overgrip:'3:overgrip:rare',wristband:'4:wristband:legendary'};
  expect(draw(actual)).toContain('data-raster-layers="jersey,shorts,shoes,racket,overgrip,wristband"');
  expect(draw({wristband:actual.wristband})).toContain('data-raster-layers="wristband"');
  expect(draw(actual)).toContain('/assets/art-quality/athlete-atlas.png');
 });
 it('supports all recorded shot poses but retains truthful fallback for other activities',()=>{
  for(const pose of ['serve','volley','lob','overhead','glass','swing','ready','rear','step','reset','idle','celebrate'] as const)expect(rasterPose(pose)).toBe(pose);
  expect(rasterPose('study')).toBeUndefined();expect(rasterPose('lift')).toBeUndefined();expect(rasterIdentity('hero')).toBe(true);expect(rasterIdentity('mateo')).toBe(true);expect(rasterIdentity('sofia')).toBe(false);
 });
 it('uses precisely one raster court without replacing other venues or the PR61 comparator',()=>{
  const render=(tier:'local'|'regional',artDirection:'raster'|'cinematic')=>renderToStaticMarkup(<svg><MasterclassCourtBackdrop tier={tier} artDirection={artDirection}/></svg>);
  expect(render('local','raster')).toContain('data-raster-court="w07-registered"');expect(render('regional','raster')).not.toContain('data-raster-court');expect(render('local','cinematic')).not.toContain('data-raster-court');
 });
});
