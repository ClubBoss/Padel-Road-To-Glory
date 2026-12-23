import { describe,expect,it } from 'vitest';
import fixture from './earned-rally.fixture.json';
import type { LiveMatchRecord } from '../liveSettlement/record';
import { capturePlayback, isSamePlayback } from './playbackSelection';

describe('one viewing of a settled record',()=>{
  it('retains the selected isolated recording across identical deserialized clock revisions',()=>{
    const current=structuredClone(fixture) as unknown as LiveMatchRecord;
    const playing=capturePlayback(current);
    expect(playing.record).not.toBe(current);
    expect(playing.record.setup).not.toBe(current.setup);
    for(let i=0;i<3;i++) expect(isSamePlayback(playing,structuredClone(current))).toBe(true);
  });
  it('does not trust an unchanged match ID when input, setup, or outcome bytes change',()=>{
    const record=structuredClone(fixture) as unknown as LiveMatchRecord;
    const playing=capturePlayback(record);
    for(const other of [{...record,attempts:record.attempts.slice(1)},{...record,setup:{...record.setup,seed:'changed-record-seed'}},
      {...record,outcome:{...record.outcome,scoredPoints:record.outcome.scoredPoints+1}}, {...record,kernelVersion:'other'}]){
      expect(other.matchId).toBe(record.matchId);
      expect(isSamePlayback(playing,other)).toBe(false);
    }
    expect(playing.record).toEqual(record);
  });
});
