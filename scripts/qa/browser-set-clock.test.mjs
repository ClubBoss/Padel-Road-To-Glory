import { it as test } from 'vitest';
import assert from 'node:assert/strict';
import { waitForLiveSetResult } from './browser-set-clock.mjs';

function harness(visibleAfter = Infinity) {
  const events = [];
  let advanced = 0;
  const page = {
    evaluate: async () => 1234,
    clock: {
      pauseAt: async t => events.push(['pause', t]),
      runFor: async ms => { events.push(['run', ms]); advanced += ms; },
      resume: async () => events.push(['resume']),
      fastForward: () => assert.fail('must run all timers, never fast-forward'),
    },
  };
  const result = {
    isVisible: async () => advanced >= visibleAfter,
    waitFor: async options => { events.push(['wait', options.timeout]); },
  };
  return { page, result, events };
}

test('default preserves the original real-time locator wait and timeout', async () => {
  const {page,result,events} = harness();
  const report = await waitForLiveSetResult({page,result,fixedDate:1234});
  assert.deepEqual(events,[['wait',360000]]);
  assert.equal(report.mode,'real');
});

test('virtual continuation advances each timer chunk until actual result and restores real time', async () => {
  const {page,result,events} = harness(2000);
  const report = await waitForLiveSetResult({page,result,mode:'virtual',fixedDate:1234,timeout:5000});
  assert.deepEqual(events.slice(0,4),[['pause',1234],['run',1000],['run',1000],['resume']]);
  assert.equal(events[4][0],'wait');
  assert(events[4][1]>0 && events[4][1]<=5000);
  assert.equal(report.virtualAdvancedMs,2000);
  assert.equal(report.mode,'virtual');
});

test('virtual budget never invents a result or skips any remainder', async () => {
  const {page,result,events} = harness();
  await assert.rejects(waitForLiveSetResult({page,result,mode:'virtual',fixedDate:1234,timeout:1500}),/virtual.*timeout/i);
  assert.deepEqual(events,[['pause',1234],['run',1000],['run',500]]);
});

test('wall deadline fails closed if a browser clock call stalls', async () => {
  const {page,result,events} = harness();
  page.clock.runFor = async ms => {events.push(['run',ms]); await new Promise(()=>{});};
  await assert.rejects(waitForLiveSetResult({page,result,mode:'virtual',fixedDate:1234,timeout:200}),/wall.*timeout/i);
  assert.deepEqual(events,[['pause',1234],['run',200]]);
});

test('unexpected clock mode or changed fixed Date fails without advancement', async () => {
  const {page,result,events} = harness();
  await assert.rejects(waitForLiveSetResult({page,result,mode:'unknown',fixedDate:1234}),/clock mode/i);
  page.evaluate = async () => 1235;
  await assert.rejects(waitForLiveSetResult({page,result,mode:'virtual',fixedDate:1234}),/fixed Date/i);
  assert.deepEqual(events,[]);
});
