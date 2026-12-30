import {expect,it} from 'vitest';
import {freshReturnStreak, recordReturnDay, visibleReturnStreak, nextDayLoss, validReturnStreak} from './returnStreak';
import {weekOf} from './daily';
const mon=20_003; // a Monday (week changes on day 4 mod 7)
const start=mon+(4-mon%7+7)%7;
const lost={rival:'Mia & Leo',won:false}, won={rival:'Nora & Sam',won:true};
it('credits only distinct verified actual days, forgives one day per week and retains best',()=>{
 let s=freshReturnStreak();
 s=recordReturnDay(s,start,1,lost);
 expect(s.streak).toBe(1);expect(nextDayLoss(s,start+1)?.rival).toBe(lost.rival);
 s=recordReturnDay(s,start,2,won);expect(s.streak).toBe(1);expect(nextDayLoss(s,start+1)).toBeUndefined();
 s=recordReturnDay(s,start+2,3,lost);expect(s.streak).toBe(2);expect(s.forgivenWeek).toBe(weekOf(start+1));
 expect(visibleReturnStreak(s,start+4)).toBe(0); // second missed day this week
 s=recordReturnDay(s,start+4,4,won);expect(s.streak).toBe(1);expect(s.best).toBe(2);
 s=recordReturnDay(s,start+7,5,lost);expect(s.streak).toBe(1);expect(s.best).toBe(2); // two consecutive misses
 s=recordReturnDay(s,start+9,6,won);expect(s.streak).toBe(2);expect(s.best).toBe(2);
 expect(validReturnStreak(s,6)).toBe(true);
 expect(recordReturnDay(s,start+10,6,lost)).toBe(s); // repeat claim
 expect(nextDayLoss(s,start+11)).toBeUndefined();
});
it('never backfills a miss, and day rollover alone cannot create another credited day',()=>{
 const s=recordReturnDay(freshReturnStreak(),start,1,lost);
 expect(visibleReturnStreak(s,start+1)).toBe(1);
 expect(visibleReturnStreak(s,start+2)).toBe(1);
 expect(visibleReturnStreak(s,start+3)).toBe(0);
 expect(nextDayLoss(s,start)).toBeUndefined();expect(nextDayLoss(s,start+2)).toBeUndefined();
 const backwards=recordReturnDay(s,start-1,2,lost);
 expect(backwards.streak).toBe(1);expect(backwards.lastDay).toBe(start);expect(nextDayLoss(backwards,start+1)).toBeUndefined();
 expect(validReturnStreak({...s,best:0},1)).toBe(false);
 expect(validReturnStreak({...s,lastSeq:3},1)).toBe(false);
});
