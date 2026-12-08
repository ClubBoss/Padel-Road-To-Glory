import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {careerVariant} from '../v8c/variant';
import {ARCHIVE_MODELS,type ArchiveLoadout} from './archive';
import {artKit,ItemPortrait,RoomPlate} from './ArtSlice';
import {MasterclassAthlete} from '../w19/visual/MasterclassAthlete';
describe('representative art slice',()=>{
 it('changes only presentation route and save namespace from PR60',()=>{
  const {key:oldKey,languageHref:oldLang,artDirection:oldArt,...base}=careerVariant('?sportfirst=bplus-sport-final-ux');
  for(const dir of ['cinematic','sport'] as const){
   const {key,languageHref,artDirection,...next}=careerVariant('?sportfirst=bplus-sport-art-slice&art='+dir);
   expect(next).toEqual(base);expect(key).not.toBe(oldKey);expect(oldArt).toBeUndefined();expect(artDirection).toBe(dir);
   expect(languageHref(false)).toContain('sportfirst=bplus-sport-art-slice');expect(languageHref(false)).toContain('lang=ru');
  }
  expect(oldLang(false)).toContain('sportfirst=bplus-sport-final-ux');
 });
 it('never assigns a phantom wristband or archive ID to starter',()=>{
  const k=artKit({});expect(k.artLoadout).toEqual({});expect(k.kitColors.wrist).toBeUndefined();
  const markup=renderToStaticMarkup(<svg><MasterclassAthlete athlete="hero" pose="ready" artDirection="cinematic" {...k}/></svg>);
  expect(markup).toContain('data-art-loadout="{}"');
 });
 it('projects every legal model without creating ownership or extra catalogue entries',()=>{
  expect(ARCHIVE_MODELS).toHaveLength(84);
  for(const model of ARCHIVE_MODELS){
   const loadout:ArchiveLoadout={[model.slot]:model.id};
   const k=artKit(loadout);expect(k.artLoadout).toEqual(loadout);
   expect(renderToStaticMarkup(<ItemPortrait slot={model.slot} id={model.id}/>)).toContain('data-model-id="'+model.id+'"');
  }
 });
 it('renders housing and title state exactly, not a universal luxury room',()=>{
  const starter=renderToStaticMarkup(<RoomPlate tier={0} titles={0} direction="cinematic"/>);
  const progressed=renderToStaticMarkup(<RoomPlate tier={2} titles={4} direction="cinematic"/>);
  expect(starter).toContain('data-housing="0"');expect(starter).toContain('data-titles="0"');
  expect(progressed).toContain('data-housing="2"');expect(progressed).toContain('data-titles="4"');expect(starter).not.toEqual(progressed);
 });
});
