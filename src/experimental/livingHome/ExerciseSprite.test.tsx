import { expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ExerciseSprite, paintedExercise, recolorExercise } from './ExerciseSprite';
import { PAINTED } from '../heroLook/heroLook';
import { mapNativeArchiveToEquipmentLoadout } from '../integratedMatch/contract';

it('chooses only delivered poses, leaving the existing idle, rest and missing exercise paths', () => {
  expect(paintedExercise('pushups')).toBe('pushups');
  expect(paintedExercise('rope')).toBe('rope');
  expect(paintedExercise('footwork')).toBe('footwork');
  expect(paintedExercise('ladder')).toBe('footwork');
  expect(paintedExercise('wall')).toBe('wall');
  expect(paintedExercise('throws')).toBe('throws');
  expect(paintedExercise('overheads')).toBe('overheads');
  for (const pose of ['idle','rest',undefined] as const) expect(paintedExercise(pose)).toBeUndefined();
  const html=renderToStaticMarkup(<ExerciseSprite exercise="pushups" fallback={<b>Current athlete</b>} onReady={()=>{}} />);
  expect(html).toContain('Current athlete');
  expect(html).toContain('hidden=""');
  for (const exercise of ['throws','overheads'] as const) {
    const unloaded = renderToStaticMarkup(<ExerciseSprite exercise={exercise} fallback={<b>Current athlete</b>} onReady={()=>{}} />);
    expect(unloaded).toContain('data-exercise="'+exercise+'"');
    expect(unloaded).toContain('Current athlete');
    expect(unloaded).toContain('hidden=""');
  }
});
it('uses the actor and equipment palette only on the registered parts, never changes opacity', () => {
  const color = [70,90,115,255], parts = [0,1,2,3,4,5,6,7];
  const pixels = new Uint8ClampedArray(parts.flatMap(()=>color)), register=new Uint8ClampedArray(parts.flatMap(i=>[i,i,i,255]));
  const original = [...pixels], base=mapNativeArchiveToEquipmentLoadout(undefined);
  recolorExercise(pixels,register,PAINTED,base,{});
  expect([...pixels]).toEqual(original);
  recolorExercise(pixels,register,{ skin:'deep', hair:'silver' },{...base,wristband:'amber'},{jersey:'t2',shorts:'t3',shoes:'t4'});
  expect([...pixels.slice(0,4)]).toEqual(color);
  for(const i of parts.slice(1)) {
    expect([...pixels.slice(i*4,i*4+3)]).not.toEqual(color.slice(0,3));
    expect(pixels[i*4+3]).toBe(color[3]);
  }
});
