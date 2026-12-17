import { describe, expect, it } from 'vitest';
import { readyServiceMarker, serviceMarkerStrokes } from './readyServiceMarker';

describe('Clubhouse ready serve role', () => {
  it('recognizes scheduled servers for both ends, including second serve', () => {
    const first = {server:'mia',attempt:1} as const;
    const retry = {server:'mia',attempt:2} as const;
    const other = {server:'mateo',attempt:1} as const;
    for (const serve of [first,retry,other]) expect(readyServiceMarker(true,'ready',true,serve,serve)).toEqual(serve);
    expect(readyServiceMarker(true,'ready',true,first,retry)).toBeUndefined();
    expect(readyServiceMarker(true,'ready',true,first,other)).toBeUndefined();
  });

  it('makes no marker during a live ball, result, pause, old route or training feed', () => {
    const serve = {server:'alex',attempt:1} as const;
    for (const phase of ['loading','ended','live','paused'])
      expect(readyServiceMarker(true,phase,true,serve,serve)).toBeUndefined();
    expect(readyServiceMarker(true,'ready',false,serve,serve)).toBeUndefined();
    expect(readyServiceMarker(false,'ready',true,serve,serve)).toBeUndefined();
    expect(readyServiceMarker(true,'ready',true,undefined,serve)).toBeUndefined();
  });

  it('places one or two non-overlapping stitches outside the identity ring without relying on color', () => {
    const first = serviceMarkerStrokes(40,30,8,1);
    const second = serviceMarkerStrokes(40,30,8,2);
    expect(first).toEqual(second.slice(0,1));
    expect(second[0]!.x).toBeGreaterThan(40 + 8 * 1.4);
    expect(second[1]!.x).toBeGreaterThan(second[0]!.x + second[0]!.size);
    expect(second.map(mark=>mark.y)).toEqual([30,30]);
  });
});
