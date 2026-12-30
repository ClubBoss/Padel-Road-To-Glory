import { describe, expect, it } from 'vitest';
import * as daily from './daily';
import type { DailyContext } from './daily';

const api = daily as unknown as {
  freshWeeklyReturn: () => unknown;
  recordWeeklyDay: (saved: unknown, day: number, seq: number) => unknown;
  weeklyDays: (saved: unknown, day: number) => number;
  validWeeklyReturn: (saved: unknown, seq: number) => boolean;
  tomorrowPreview: (board: daily.DailyBlock, ctx: DailyContext, day: number) => { newTasks: number; waiting: number; newWeek: boolean };
};
const MON = 20_003, ctx = { identity: 'new', seq: 7, cleared: 0, rivals: {} };

describe('weekly-return TEST', () => {
  it('counts one genuine day, does not fill absent days or credit backward dates or replayed seq', () => {
    expect(typeof api.freshWeeklyReturn).toBe('function');
    const fresh = api.freshWeeklyReturn(), first = api.recordWeeklyDay(fresh, MON, 1);
    expect(api.weeklyDays(first, MON)).toBe(1);
    const repeat = api.recordWeeklyDay(first, MON, 2);
    expect(api.weeklyDays(repeat, MON)).toBe(1);
    expect(api.recordWeeklyDay(repeat, MON + 2, 2)).toEqual(repeat);
    const withGap = api.recordWeeklyDay(repeat, MON + 3, 3);
    expect(api.weeklyDays(withGap, MON + 3)).toBe(2);
    expect(api.weeklyDays(api.recordWeeklyDay(withGap, MON + 1, 4), MON + 3)).toBe(2);
    expect(api.validWeeklyReturn(withGap, 3)).toBe(true);
    expect(api.validWeeklyReturn(withGap, 1)).toBe(false);
  });
  it('starts a new week without rewriting or losing the best count', () => {
    let s = api.recordWeeklyDay(api.freshWeeklyReturn(), MON + 4, 1);
    s = api.recordWeeklyDay(s, MON + 6, 2);
    expect(api.weeklyDays(s, MON + 7)).toBe(0);
    const next = api.recordWeeklyDay(s, MON + 7, 3);
    expect(api.weeklyDays(next, MON + 7)).toBe(1);
    expect(next).toMatchObject({best:2});
  });
  it('previews only the actual next deal including cap, empty board and Monday', () => {
    expect(typeof api.tomorrowPreview).toBe('function');
    const today = daily.rollDaily(undefined, ctx, MON);
    expect(api.tomorrowPreview({...today,open:[]},ctx,MON)).toMatchObject({newTasks:3,waiting:3,newWeek:false});
    const full = daily.rollDaily(today,ctx,MON+1);
    expect(api.tomorrowPreview(full,ctx,MON+1)).toMatchObject({newTasks:0,waiting:6,newWeek:false});
    const sunday = daily.rollDaily(full,ctx,MON+6);
    expect(api.tomorrowPreview(sunday,ctx,MON+6)).toMatchObject({newTasks:0,waiting:6,newWeek:true});
    expect(api.tomorrowPreview(full,ctx,MON-1)).toMatchObject({newTasks:0,waiting:6,newWeek:false});
  });
});
