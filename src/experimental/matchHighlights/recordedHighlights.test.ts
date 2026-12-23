import { describe,expect,it } from 'vitest';
import carrier from './earned-rally.fixture.json';
import { observeRecordedRally, type LiveMatchRecord } from '../liveSettlement/record';
import { recordedHighlights } from './recordedHighlights';

describe('optional recorded rally highlights',()=>{
  it('selects only authentic, scored points with exact terminal ticks and independent frozen input',()=>{
    const r=carrier as unknown as LiveMatchRecord,before=JSON.stringify(r),clips=recordedHighlights(r);
    expect(clips.length).toBe(2);
    expect(clips[0]!.index).toBe(r.outcome.scoredPoints-1);
    expect(clips[0]!.winner).toBe(r.outcome.winner);
    expect(clips[1]!.index).not.toBe(clips[0]!.index);
    expect(clips[1]!.hits).toBeGreaterThanOrEqual(3);
    for(const clip of clips){
      const ticks:number[]=[];
      const played=observeRecordedRally(r.kernelVersion,clip.input,p=>{ticks.push(p.tick)});
      expect(ticks.at(-1)).toBe(clip.end);expect(played?.result?.winner).toBe(clip.winner);
      expect(played?.events.filter(e=>e.kind==='stroke').length).toBe(clip.hits);
    }
    expect(JSON.stringify(r)).toBe(before);
  });
  it('has no substitute for absent, invalid or unsupported records',()=>{
    const r=carrier as unknown as LiveMatchRecord;
    for(const bad of [undefined,{...r,outcomeDigest:'not a receipt'},{...r,kernelVersion:'unknown'}]){
      expect(recordedHighlights(bad as LiveMatchRecord)).toEqual([]);
    }
  });
});
