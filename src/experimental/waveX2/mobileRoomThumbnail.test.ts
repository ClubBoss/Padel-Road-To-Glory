import { describe, expect, it } from 'vitest';
import { statSync } from 'node:fs';
import { mobileRoomThumbnail } from './mobileRoomThumbnail';
import { resolveX2RoomPlate } from './waveX2Assets';

describe('small-room preview assets',()=>{
  it('uses small distinct derivatives of the four actual plates, including the late-loft fallback',()=>{
    const originals=[0,1,2,3].map(tier=>resolveX2RoomPlate(tier).src);
    const thumbs=originals.map(mobileRoomThumbnail);
    expect(new Set(thumbs).size).toBe(4);
    expect(thumbs.every((src,i)=>src!==originals[i])).toBe(true);
    expect(mobileRoomThumbnail(resolveX2RoomPlate(7).src)).toBe(thumbs[3]);
    expect(mobileRoomThumbnail('/assets/future-home.webp')).toBe('/assets/future-home.webp');
    for(const [i,src] of originals.entries()) {
      const full=statSync(new URL('../../../public'+src,import.meta.url)).size;
      const small=statSync(new URL('../../assets/mobile-art/room-'+i+'.webp',import.meta.url)).size;
      expect(small).toBeLessThan(full*.25);
    }
  });
});
