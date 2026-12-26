import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import manifest from '../../assets/integrated-match/prebaked/manifest.json';
import { isPreparedGrip, readyGrip } from './readyGrip';
import type { ProcessedSprite } from './spriteAtlas';

const ctx = new Proxy({}, { get: () => () => {} });
const canvas = (w: number, h: number) => ({ width: w, height: h, getContext: () => ctx });
const sprites = manifest.frames as Record<string, { width:number; height:number; tw:number; th:number; handX:number; handY:number; racketAngle:number }>;
const draw = (id: string) => { const f = sprites[id]!; return { ...f, canvas: canvas(f.tw, f.th) } as unknown as ProcessedSprite; };
beforeEach(() => vi.stubGlobal('document', { createElement: () => canvas(0, 0) }));
afterEach(() => vi.unstubAllGlobals());

describe('painted ready guard', () => {
  it('moves the hand socket into the same bent forearm, keeps pixels and footprint at native resolution, and caches the drawing', () => {
    for (const [name, ids] of Object.entries({mia:['s184','s185'], leo:['s191','s192'], nora:['s200'], sam:['s204']})) for (const id of ids) {
      const old=draw(id), g=readyGrip(old,name);
      expect(g).not.toBe(old);
      expect(g.canvas).not.toBe(old.canvas);
      expect([g.width,g.height,g.canvas.width,g.canvas.height]).toEqual([old.width,old.height,old.canvas.width,old.canvas.height]);
      expect(g.handY/g.height).toBeLessThan(.54);
      expect(g.handX/g.width).toBeGreaterThan(.29);
      expect(g.handX/g.width).toBeLessThan(.99);
      expect(Math.cos(g.racketAngle)).toBeGreaterThan(.5);
      expect(g.racketBehind).toBe(false);
      expect(readyGrip(old,name)).toBe(g);expect(isPreparedGrip(old)).toBe(false);expect(isPreparedGrip(g)).toBe(true);
    }
  });
  it('uses only the painted bent right arm for Mateo, with its actual wrist and no mirrored pixels', () => {
    const donor=draw('s172');
    for(const id of ['s170','s171']){
      const f=draw(id);
      expect(readyGrip(f,'mateo')).toBe(f);
      expect(readyGrip(f,'mateo',draw('s173'))).toBe(f);
      const revised=readyGrip(f,'mateo',donor);
      expect(isPreparedGrip(revised)).toBe(true);
      expect(revised.racketAngle).toBe(donor.racketAngle);
      expect(revised.handY/revised.height).toBeLessThan(.54);
      expect(revised.handX/revised.width).toBeGreaterThan(.74);
      expect(revised.handX/revised.width).toBeLessThan(1);
      expect(revised.racketBehind).toBe(false);
    }
    expect(readyGrip(donor,'mateo',donor)).toBe(donor);
    const sofia={...draw('s170'),width:102,height:173};
    expect(readyGrip(sofia,'sofia')).toBe(sofia);
  });
  it('preserves the approved upright hero, genuine stroke frames, and unrecognized bodies even at a matching size', () => {
    for(const [name,id] of [['alex','s1'],['alex','s2'],['mateo','s170'],['mateo','s171'],['mia','s189'],['nora','s203'],['regional','s184']] as const) {
      const f=draw(id); expect(readyGrip(f,name)).toBe(f);
    }
  });
});
