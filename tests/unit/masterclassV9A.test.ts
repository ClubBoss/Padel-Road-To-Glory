import { expect, it } from 'vitest';
import { careerVariant } from '../../src/experimental/v8c/variant';
import { advanceDelta, cancelDeltaStudy, canPlayChampion, createDelta, effectiveAxes, prepareDeltaMatch, playDeltaMatch, DELTA_CAP_MS, pauseDeltaStudy, queueDeltaReviews, startDeltaStudy } from '../../src/experimental/w19/deltaEngine';
import { deserializeDelta, serializeDelta } from '../../src/experimental/w19/deltaStorage';

import { earnedFrames, enableEarnedFrames, equipClubFrame, frameForEvent, hasEarnedFrame, revealFrame, settleCareerAwards, validEarnedFrames } from '../../src/experimental/v9a/earnedFrames';
import { CLUB_FRAMES, isClubFrame } from '../../src/experimental/v9a/equipment';

const time = 1765100000000;
it('isolates all four cells, bag presentation, cash control and XP allocation from V8.D', () => {
  const options = ['', '&prep=auto', '&gear=earned', '&prep=auto&gear=earned',
    '&gear=earned&reveal=bag', '&gear=earned&reward=cash', '&prep=auto&guided=0'];
  const keys = options.map(option => {
    const variant = careerVariant('?v9a=1'+option);
    expect(careerVariant(new URL(variant.languageHref(false),'http://localhost').search).key).toBe(variant.key);
    return variant.key;
  });
  expect(new Set([...keys, careerVariant('?v8d=1').key, careerVariant('?v8c=1').key]).size).toBe(options.length+2);
});

it('queues the same review yield as three manual starts and stops at the batch boundary', () => {
  const start = createDelta(time);
  let manual = start;
  for (let i=0;i<3;i++) manual = advanceDelta(startDeltaStudy(manual),time + (i+1)*30000);
  const queued = queueDeltaReviews(start);
  expect(deserializeDelta(serializeDelta(queued))).toEqual(queued);
  expect(advanceDelta(queued,time+90000)).toStrictEqual(manual);
  expect(deserializeDelta(serializeDelta(manual))).toStrictEqual(manual);
  expect(deserializeDelta(serializeDelta(advanceDelta(queued,time+90000)))).toStrictEqual(manual);
  const returned = advanceDelta(queued,time+3*DELTA_CAP_MS);
  expect(returned.xp).toBe(start.xp + 36);
  expect(returned.study).toBeNull();
  expect(returned.matchSeq).toBe(start.matchSeq);
  expect(returned.athlete.axes).toEqual(start.athlete.axes);
  expect(advanceDelta(returned,time+3*DELTA_CAP_MS+10000).xp).toBe(returned.xp);
});

it('pauses and cancels the queue and snapshots yield when each review starts', () => {
  const start = createDelta(time);
  const partial = advanceDelta(queueDeltaReviews(start),time+10000);
  const paused = advanceDelta(pauseDeltaStudy(partial),time+60000);
  expect(paused.study?.remainingMs).toBe(20000);
  expect(paused.queuedReviews).toBe(2);
  const upgraded = {...pauseDeltaStudy(paused),housing:1};
  const next = advanceDelta(upgraded,time+80000);
  expect(next.xp).toBe(start.xp+12);
  expect(next.study?.xp).toBe(16);
  expect(next.queuedReviews).toBe(1);
  const cancelled = advanceDelta(cancelDeltaStudy(next),time+DELTA_CAP_MS);
  expect(cancelled.xp).toBe(next.xp);
  expect(cancelled.queuedReviews).toBeUndefined();
  expect(deserializeDelta(serializeDelta({...queuedState(),queuedReviews:3}))).toBeNull();
});
function queuedState() {
  return queueDeltaReviews(createDelta(time));
}


it('selects an earned club frame once with equal economics and ownership in direct and bag modes', () => {
  const firstWin = (reveal: 'direct' | 'bag') => {
    let s = enableEarnedFrames(createDelta(time),reveal);
    for (let i=0;i<20 && !s.wins;i++) {
      const played = playDeltaMatch(s,false,'balanced');
      const old = s;
      s = settleCareerAwards(s,played);
      if (s.wins) {
        expect(played.athlete.economy.cashCents - s.athlete.economy.cashCents).toBe(1000);
        expect(s.last).toEqual(played.last);
        expect(settleCareerAwards(s,s)).toBe(s);
        expect(earnedFrames(old)?.prizes).toHaveLength(0);
      }
    }
    expect(s.wins).toBe(1);
    return s;
  };
  const direct = firstWin('direct');
  const bag = firstWin('bag');
  const hidden = earnedFrames(bag)!.prizes[0]!;
  expect(hidden.opened).toBe(false);
  expect(earnedFrames(direct)!.prizes[0]).toEqual({...hidden,opened:true});
  expect(direct.athlete.economy).toEqual(bag.athlete.economy);
  const reloaded = deserializeDelta(serializeDelta(bag))!;
  expect(validEarnedFrames(reloaded,'bag')).toBe(true);
  expect(validEarnedFrames(reloaded,'direct')).toBe(false);
  const opened = revealFrame(reloaded,'first-win');
  expect(opened.athlete).toEqual(reloaded.athlete);
  expect(revealFrame(opened,'first-win')).toBe(opened);
  const item = hidden.item;
  expect(isClubFrame(item)).toBe(true);
  if (!isClubFrame(item)) throw new Error('First win must select a club frame');
  const equipped = equipClubFrame(reloaded,item);
  expect(equipped.clubFrame).toBe(item);
  expect(equipped.athlete.axes).toEqual(reloaded.athlete.axes);
  expect(effectiveAxes(equipped).control - effectiveAxes(reloaded).control).toBeCloseTo(CLUB_FRAMES[item].axes.control);
  expect(prepareDeltaMatch(equipped,false,'balanced').draft?.athleteAxes).toEqual(effectiveAxes(equipped));
  expect(validEarnedFrames(deserializeDelta(serializeDelta(equipped))!,'bag')).toBe(true);
});

it('retains the full existing purse for duplicates and limits Carbon to the regional title', () => {
  let seed = time;
  while (frameForEvent(seed,'first-win') !== frameForEvent(seed,'title-1')) seed++;
  const fresh = enableEarnedFrames(createDelta(seed),'direct');
  let s = {...fresh,athlete:{...fresh.athlete,axes:{power:30,agility:30,control:30}}};
  for (let i=0;i<60 && s.cleared<2;i++) {
    const raw = playDeltaMatch(s,canPlayChampion(s),'balanced');
    const next = settleCareerAwards(s,raw);
    if (next.cleared === 1 && !s.cleared) {
      expect(earnedFrames(next)?.prizes.at(-1)).toMatchObject({event:'title-1',duplicate:true,exchangedCents:0});
      expect(next.athlete.economy.cashCents).toBe(raw.athlete.economy.cashCents);
    }
    if (next.cleared < 2) expect(next.workshop).toBeUndefined();
    s = next;
  }
  expect(s.cleared).toBe(2);
  const carbon = earnedFrames(s)!.prizes.at(-1)!;
  expect(carbon).toMatchObject({ event:'title-2', duplicate:false, exchangedCents:9000 });
  expect(hasEarnedFrame(s,carbon.item)).toBe(true);
  expect(validEarnedFrames(deserializeDelta(serializeDelta(s))!,'direct')).toBe(true);
});
