import { describe, expect, it } from 'vitest';
import { completeStage, completedStages, nextLesson, nextStage } from './practiceLearningMap';

describe('session-only Practice learning map', () => {
  it('reads existing manual Tutorial star without awarding it again', () => {
    const old = {};
    expect(completedStages('glass',['glass'],old)).toEqual([1]);
    expect(nextStage('glass',['glass'],old)).toBe(2);
    expect(completeStage('glass',1,['glass'],old)).toBe(old);
    expect(nextLesson(['glass'],old,'glass')).toEqual({drill:'glass',level:2});
  });
  it('earns distinct sequential stage marks, never duplicate or skipped stages', () => {
    const initial={};
    expect(completeStage('lob',3,[],initial)).toBe(initial);
    const first=completeStage('lob',1,[],initial);
    expect(completeStage('lob',1,[],first)).toBe(first);
    expect(completeStage('lob',3,[],first)).toBe(first);
    const second=completeStage('lob',2,[],first);
    const third=completeStage('lob',3,[],second);
    expect(completedStages('lob',[],third)).toEqual([1,2,3]);
    expect(nextStage('lob',[],third)).toBeUndefined();
    expect(nextLesson([],third,'lob')).toEqual({drill:'glass',level:1});
  });
  it('keeps session marks separate from existing shot chronology and from other skills', () => {
    const known=['volley'] as const;
    const session=completeStage('volley',2,known,{});
    expect(known).toEqual(['volley']);
    expect(completedStages('volley',known,session)).toEqual([1,2]);
    expect(completedStages('glass',known,session)).toEqual([]);
    expect(nextStage('volley',known,{})).toBe(2);
  });
});
