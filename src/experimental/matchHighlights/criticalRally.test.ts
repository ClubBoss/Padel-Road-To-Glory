import { describe,expect,it } from 'vitest';
import recorded from './earned-manual-break.fixture.json';
import auto from './earned-rally.fixture.json';
import { recordedHighlights } from './recordedHighlights';
import { criticalRally,criticalRallyCaption } from './criticalRally';
import { observeRecordedRally,reviewLiveRecord,type LiveMatchRecord } from '../liveSettlement/record';
import { liveSetStatus } from '../livePractice/goldenPoint';
import { LiveSet } from '../livePractice/liveSet';
import type { PracticeEvent } from '../livePractice/simulation';

describe('the points you played under pressure',()=>{
  // Original settled B80, captured by the QA Manual Glass Counter pilot. Only its archived
  // match record is included, with no save, claims, injected inventory or replacement input.
  const r=recorded as unknown as LiveMatchRecord;
  it('opens a third, distinct, scored point; pre-serve score, manual contact and point end reproduce from the frozen input',()=>{
    const before=JSON.stringify(r), legacy=recordedHighlights(r), clips=recordedHighlights(r,true);
    expect(legacy.map(c=>[c.kind,c.index,c.end])).toEqual([['decider',35,273],['exchange',17,2146]]);
    expect(legacy.every(c=>!c.critical)).toBe(true);
    expect(clips.map(c=>c.kind)).toEqual(['decider','exchange','critical']);
    for (const [i,old] of legacy.entries()) {
      expect(clips[i]!.input).toEqual(old.input);
      expect(clips[i]!.end).toBe(old.end);
    }
    const c=clips[2]!;
    expect(r.matchId).toBe('0499508014015e');
    expect(c).toMatchObject({index:28,hits:20,winner:'near',end:1189,critical:{stake:{kind:'break',side:'far'},
      games:[3,1],points:['0','40'],tick:653,serve:false,requested:'pressure',resolved:'pressure',technique:'glass_counter'}});
    // The first fixture also contains a qualifying contact on the longest rally. Do not offer it twice.
    expect(clips[1]!.critical?.tick).toBe(1513);
    expect(new Set(clips.map(x=>x.index)).size).toBe(clips.length);
    const result=observeRecordedRally(r.kernelVersion,c.input,()=>{});
    expect(result?.events).toContainEqual(expect.objectContaining({kind:'stroke',actor:'alex',tick:653,requested:'pressure',resolved:'pressure',technique:'glass_counter'}));
    expect(result?.result?.winner).toBe(c.winner);
    expect(result?.tick).toBe(c.end);
    expect(criticalRallyCaption(c.critical!,false)).toBe('Rival break point · 3:1 (0:40) · Glass Counter');
    expect(criticalRallyCaption(c.critical!,true)).toBe('Брейк-пойнт соперников · 3:1 (0:40) · Контратака от стекла');
    expect(JSON.stringify(r)).toBe(before);
  });
  it('offers no personal highlight for an untouched Auto record, or a damaged receipt',()=>{
    const independent=auto as unknown as LiveMatchRecord;
    expect(recordedHighlights(independent,true)).toEqual(recordedHighlights(independent));
    expect(recordedHighlights({...r,outcomeDigest:'mismatch'},true)).toEqual([]);
  });
  it('observes only a visible directed Alex contact on an already critical score',()=>{
    const review=reviewLiveRecord(r,true);if (!review.ok) throw Error('fixture rejected');
    const opening=review.opening(28)!,hit=review.points[28]!.events.find(e=>e.kind==='stroke' && e.tick===653);
    if (!hit||hit.kind!=='stroke') throw Error('missing contact');
    for (const e of [{...hit,actor:'mateo'}, {...hit,requested:undefined},{...hit,resolved:'auto'},
      {...hit,tick:100}, {...hit,tick:1190}] as PracticeEvent[]) expect(criticalRally(opening,[e],1189)).toBeUndefined();
    expect(criticalRally(liveSetStatus(new LiveSet()),[hit],1189)).toBeUndefined();
    // A break opportunity lost by the player is just as eligible as a winner. The
    // selector needs no post-point winner to explain the manual action.
    expect(criticalRally(opening,[hit],1189)?.stake).toEqual({kind:'break',side:'far'});
  });
});
