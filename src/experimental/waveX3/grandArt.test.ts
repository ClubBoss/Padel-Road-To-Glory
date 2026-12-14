import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { ARCHIVE_MODELS } from '../bplus/archive';
import { catalogKitSource, kitSource } from '../waveX2/PlaytestKit';
import { resolveX3PairArt } from './waveX3Assets';

describe('Grand art presentation', () => {
  it('maps only exact approved shoes and shorts, without implying court art', () => {
    const hits = ARCHIVE_MODELS.flatMap(model => {
      const src = catalogKitSource(model, true);
      expect(catalogKitSource(model, false)).toBeUndefined();
      if (src) {
        expect(existsSync('public' + src)).toBe(true);
        expect(kitSource(model)).toBeUndefined();
      }
      return src ? [src] : [];
    });
    expect(new Set(hits).size).toBe(28);
    expect(catalogKitSource({slot:'shoes',id:'1:shorts:common'},true)).toBeUndefined();
  });
  it('binds only exact established champion names, preserving scoped historical renders', () => {
    for (const name of ['Inez & Dani','Camila & Diego','Valeria & Tomas','Helena & Marco']) {
      expect(resolveX3PairArt(name,true,false).kind).toBe('crest');
      expect(resolveX3PairArt(name,false,true).kind).toBe('crest');
      const art = resolveX3PairArt(name,true,true);
      expect(art.kind).toBe('busts');
      if(art.kind === 'busts') {
        expect(art.nameA + ' & ' + art.nameB).toBe(name);
        expect(existsSync('public' + art.a) && existsSync('public' + art.b)).toBe(true);
      }
    }
    expect(resolveX3PairArt('Other & Pair',true,true).kind).toBe('crest');
  });
});
