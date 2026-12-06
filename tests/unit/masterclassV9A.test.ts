import { expect, it } from 'vitest';
import { careerVariant } from '../../src/experimental/v8c/variant';
import { advanceDelta, cancelDeltaStudy, createDelta, DELTA_CAP_MS, pauseDeltaStudy, queueDeltaReviews, startDeltaStudy } from '../../src/experimental/w19/deltaEngine';
import { deserializeDelta, serializeDelta } from '../../src/experimental/w19/deltaStorage';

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
  expect(advanceDelta(queued,time+90000)).toEqual(manual);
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
