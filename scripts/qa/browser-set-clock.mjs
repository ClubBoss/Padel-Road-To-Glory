import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';

// Only the already-resumed Auto continuation uses virtual time. It runs every
// animation frame and timer (not fastForward), yields between chunks for actual
// IndexedDB writes, and waits for the *real* result locator. No app/test hook.
export async function waitForLiveSetResult({page,result,mode='real',fixedDate,timeout=360_000}) {
  assert(['real','virtual'].includes(mode), 'Unknown browser clock mode');
  const started = performance.now();
  if (mode === 'real') {
    await result.waitFor({timeout});
    return {mode,wallMs:Math.round(performance.now()-started)};
  }

  let timer, expired = false, advanced = 0;
  const deadline = new Promise((_,reject) => {
    timer = setTimeout(() => {expired=true; reject(new Error('Live set wall-clock timeout'));}, timeout);
  });
  const checkWall = () => {
    assert(!expired && performance.now()-started<timeout, 'Live set wall-clock timeout');
  };
  const finish = async () => {
    assert.equal(await page.evaluate(() => Date.now()), fixedDate, 'Live set fixed Date before clock pause');
    checkWall();
    await page.clock.pauseAt(fixedDate);
    while (!(await result.isVisible()) && advanced < timeout) {
      checkWall();
      const chunk = Math.min(1000,timeout-advanced);
      await page.clock.runFor(chunk);
      advanced += chunk;
      checkWall();
      await delay(10);
    }
    checkWall();
    assert(await result.isVisible(), 'Live set virtual-clock timeout: no actual result');
    await page.clock.resume();
    assert.equal(await page.evaluate(() => Date.now()), fixedDate, 'Live set fixed Date after clock resume');
    checkWall();
    await result.waitFor({timeout:Math.max(1,Math.ceil(timeout-(performance.now()-started)))});
    return {mode,virtualAdvancedMs:advanced,wallMs:Math.round(performance.now()-started)};
  };
  try {
    // Preserve the original six-minute wall deadline even if a browser timer
    // stalls. A failure propagates; the caller's finally closes the context.
    return await Promise.race([finish(),deadline]);
  } finally {
    clearTimeout(timer);
  }
}
