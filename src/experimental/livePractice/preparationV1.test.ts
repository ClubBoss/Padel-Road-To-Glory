import { describe, expect, it } from 'vitest';
import { PracticePoint, RACKET_HELD_V1, RACKET_PREP_B, RACKET_PREP_C, hemisphereAim, preparationMobility, replayPoint } from './simulation';
const make = (v = RACKET_PREP_C as typeof RACKET_PREP_C | typeof RACKET_PREP_B | typeof RACKET_HELD_V1) => new PracticePoint('glass', 16, undefined, undefined, 'near', undefined, v);
const advance = (p: PracticePoint, until: number) => { while (p.tick < until && !p.result) p.step(null); };
describe('Wave III preparation A/B/C', () => {
  it('keeps lateral aim, mirrors depth, and does not switch at the boundary', () => {
    const p = make();
    advance(p, 72);
    p.step(null, { x: .5, y: .9 }, { held: true });
    const deep = p.aimPreview()!;
    p.step(null, { x: .5, y: .02 }, { held: true });
    const short = p.aimPreview()!;
    expect(deep.gesture).toBe('finesse');
    expect(short.gesture).toBe('finesse');
    expect(short.x).toBe(deep.x);
    expect(Math.abs(short.z)).toBeLessThan(Math.abs(deep.z));
    p.step(null, { x: .5, y: -.04 }, { held: true });
    expect(p.aimPreview()?.gesture).toBe('finesse');
    p.step(null, { x: .5, y: -.8 }, { held: true });
    expect(p.aimPreview()?.gesture).not.toBe('finesse');
    expect(hemisphereAim({ x: -.5, y: -.01 }, { x: .5, y: .5 }).y).toBeGreaterThan(0);
    expect(replayPoint(JSON.parse(JSON.stringify(p.replayData()))).replayData()).toEqual(p.replayData());
  });
  it('B and C accumulate identical preparation but only C reduces mobility', () => {
    const b = make(RACKET_PREP_B), c = make();
    for (const p of [b,c]) {
      advance(p,72);
      for (let i=0;i<24;i++) p.step({ x: 1, z: 0 }, null, { held: true });
    }
    expect(b.athletes[0]!.preparation).toBeCloseTo(1);
    expect(c.athletes[0]!.preparation).toBeCloseTo(1);
    expect(b.athletes[0]!.preparationMobility).toBe(1);
    expect(c.athletes[0]!.preparationMobility).toBeCloseTo(.72);
    expect(c.athletes[0]!.x).toBeLessThan(b.athletes[0]!.x);
    expect(preparationMobility(.2)).toBe(1);
    c.step({ x: 1, z: 0 }, null, { held: false });
    expect(c.athletes[0]!.preparation).toBe(0);
    expect(c.athletes[0]!.preparationMobility).toBe(1);
    expect(c.athletes[0]!.stroke?.explicit).not.toBe(true);
  });
  it('a tap is compact, a premature tap whiffs, and drag release does not commit', () => {
    const p = make();
    advance(p,73);
    p.step(null, {x:.8,y:-.8}, {held:true});
    p.step(null,null,{held:false,swing:{x:.8,y:-.8}});
    expect(p.athletes[0]!.stroke?.explicit).not.toBe(true);
    p.step(null,null,{held:false,swing:null});
    expect(p.athletes[0]!.stroke?.preparation).toBe(0);
    advance(p,p.tick+5);
    expect(p.events.some(e=>e.kind==='whiff')).toBe(true);
    expect(replayPoint(p.replayData()).replayData()).toEqual(p.replayData());
  });
  it('each held gesture consumes once, all actors use finite preparation, replay is exact', () => {
    for(const v of [RACKET_PREP_B,RACKET_PREP_C]){
      const p=make(v);
      while(p.tick<350&&!p.result) p.step(null,{x:.3,y:.8},{held:true});
      const own=p.events.filter(e=>e.kind==='stroke'&&e.actor==='alex'&&e.requested);
      expect(own.length).toBeLessThanOrEqual(1);
      expect(p.events.some(e=>e.kind==='stroke'&&e.preparation!==undefined)).toBe(true);
      expect(replayPoint(JSON.parse(JSON.stringify(p.replayData()))).replayData()).toEqual(p.replayData());
    }
  });
});
