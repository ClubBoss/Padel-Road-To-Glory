import { expect, it } from 'vitest';
import { compareEntries } from './local-media-delta.mjs';

it('does not confuse unchanged assets, modified media/notices, and replaced code bundles', () => {
  const previous = new Map([
    ['assets/court.png','court'], ['fonts/face.woff2','face'], ['licenses.txt','old'],
    ['asset-manifest.json','data'], ['assets/old.js','code'], ['assets/old.wav','sound'],
  ]);
  const current = new Map([
    ['assets/court.png','court'], ['fonts/face.woff2','face'], ['licenses.txt','new'],
    ['asset-manifest.json','data'], ['assets/new.js','code'], ['assets/build.bin','unknown'],
  ]);
  expect(compareEntries(previous,current)).toEqual({
    manifest:{unchanged:1,added:[],modified:[],removed:[]},
    unclassified:{unchanged:0,added:['assets/build.bin'],modified:[],removed:[]},
    media:{unchanged:1,added:[],modified:[],removed:['assets/old.wav']},
    bundle:{unchanged:0,added:['assets/new.js'],modified:[],removed:['assets/old.js']},
    font:{unchanged:1,added:[],modified:[],removed:[]},
    notice:{unchanged:0,added:[],modified:['licenses.txt'],removed:[]},
  });
});
