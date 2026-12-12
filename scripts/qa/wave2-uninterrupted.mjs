import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { build } from 'esbuild';

const { LAN_URL, CANDIDATE_SHA, PADEL_BROWSER_ROOT, OUT } = process.env;
assert(LAN_URL && CANDIDATE_SHA && PADEL_BROWSER_ROOT && OUT);
const base = new URL(LAN_URL);
const { chromium } = createRequire(join(PADEL_BROWSER_ROOT, 'package.json'))('playwright');
const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    import { CandidateCareer } from './src/experimental/liveSettlement/candidateCareer';
    import { CANDIDATE_DB } from './src/experimental/liveSettlement/candidateSave';
    import { IdbAuthority } from './src/experimental/liveSettlement/authority';
    import { preparedLiveSetup } from './src/experimental/liveSettlement/deltaAdapter';
    import { playLiveSet } from './src/experimental/liveSettlement/driver';
    import { verifyLiveRecord } from './src/experimental/liveSettlement/record';
    import { archivePurchaseAllowed, archiveTier } from './src/experimental/bplus/archive';
    const authority = new IdbAuthority(CANDIDATE_DB);
    const career = new CandidateCareer(authority);
    window.probe = { career, authority, verifyLiveRecord, archivePurchaseAllowed, archiveTier, expected: async () => {
      const {save} = await career.open();
      return { reservation: save.reservation, record: playLiveSet(preparedLiveSetup(save.delta), undefined, 'idle') };
    }};
  ` }, bundle: true, write: false, format: 'iife', target: 'es2022',
});
const browser = await chromium.launch();
const errors = [];
const report = {sha:CANDIDATE_SHA, browser:browser.version(), acceleration:'test-only timer-driven rAF, +100ms per callback; fixed step and cap unchanged', noSeededCheckpoint:true};
let page;
try {
  const stamp = await (await fetch(new URL('/candidate.txt', base))).text();
  assert(stamp.includes('sha=' + CANDIDATE_SHA));
  const entry = stamp.match(/entry=(assets\/index-[A-Za-z0-9_-]+\.js)/)?.[1];
  assert(entry && (await (await fetch(base)).text()).includes(entry));
  report.entry = entry;
  const context = await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  context.on('page', p => p.on('pageerror', e => errors.push(e.message)));
  await context.addInitScript(() => {
    let time = performance.now();
    window.requestAnimationFrame = cb => window.setTimeout(() => cb(time += 100), 0);
    window.cancelAnimationFrame = id => window.clearTimeout(id);
  });
  const url = new URL('/?liveCareer=1', base).href;
  page = await context.newPage();
  await page.clock.setFixedTime(1796800400000);
  await page.goto(url);
  await page.getByRole('button',{name:'Prepare club set'}).click();
  await page.getByRole('button',{name:'Play this set live'}).waitFor();
  await page.addScriptTag({content:outputFiles[0].text});
  const expected = await page.evaluate(() => window.probe.expected());
  const initial = await page.evaluate(async () => {
    const {row,save} = await window.probe.career.open();
    return {rev:row.rev,seq:save.delta.matchSeq,checkpoint:save.interrupted};
  });
  assert.equal(initial.seq,0); assert.equal(initial.checkpoint,null);
  console.log('Starting full court, expected attempts:',expected.record.attempts.length);
  const started = Date.now();
  await page.getByRole('button',{name:'Play this set live'}).click();
  await page.getByTestId('live-practice-court').waitFor();
  const deadline = Date.now() + 900_000;
  while (!await page.getByTestId('live-set-result').isVisible()) {
    if (Date.now() >= deadline) throw new Error('Full set deadline exceeded');
    console.log('Court progress', await page.evaluate(async () => {
      const {save} = await window.probe.career.open();
      return {attempts:save.interrupted?.checkpoint.attempts.length ?? 0, court:document.querySelector('.live-practice')?.innerText.slice(0,180)};
    }));
    await page.waitForTimeout(5000);
  }
  await page.getByText('Result saved. Return to the test career.').waitFor({timeout:30_000});
  await page.screenshot({path:join(OUT,'uninterrupted-court.png')});
  await page.getByRole('link',{name:'Back to club'}).click();
  await page.getByTestId('candidate-result').waitFor();
  const read = async () => page.evaluate(async () => {
    const {row,save} = await window.probe.career.open();
    const result=save.result;
    return {rev:row.rev,seq:save.delta.matchSeq,identity:save.identity,record:result.record,receipt:result.receipt,
      source:result.source,claim:(await window.probe.authority.claim(result.record.slot)).state,
      verified:window.probe.verifyLiveRecord(result.record).ok,checkpoint:save.interrupted};
  });
  const settled = await read();
  assert.equal(settled.seq,1); assert.equal(settled.source,'live'); assert.equal(settled.claim,'applied');
  assert.equal(settled.verified,true); assert.equal(settled.checkpoint,null);
  assert.equal(settled.record.matchId,expected.record.matchId);
  assert.deepEqual(settled.record.attempts,expected.record.attempts);
  await page.reload();
  await page.getByTestId('candidate-result').waitFor();
  await page.addScriptTag({content:outputFiles[0].text});
  assert.deepEqual(await read(),settled);
  const duplicate=await page.evaluate(({record,reservation})=>window.probe.career.settle(record,reservation),expected);
  assert.equal(duplicate.status,'duplicate'); assert.equal(duplicate.applied,true);
  assert.deepEqual(await read(),settled);
  assert.equal(await page.evaluate(()=>localStorage.getItem('padel_road_to_glory_experiment_bplus_hybrid_art_v1')),null);
  Object.assign(report,{fullSet:'PASS',elapsedMs:Date.now()-started,initial,matchId:settled.record.matchId,
    attempts:settled.record.attempts.length,score:settled.record.outcome.finalScore,receipt:settled.receipt,
    reload:'PASS',duplicate:'PASS',canonicalSaveUntouched:true});
  await writeFile(join(OUT,'uninterrupted-browser.json'),JSON.stringify(report,null,2));
  console.log('Uninterrupted full set, reload, duplicate PASS',report.matchId);

  const second=await context.newPage();
  await second.goto(url); await second.getByTestId('candidate-seq').waitFor();
  await second.addScriptTag({content:outputFiles[0].text});
  await second.evaluate(async()=>{window.stale=await window.probe.career.open()});
  await page.getByText('Training and equipment',{exact:true}).click();
  await page.getByRole('button',{name:'Power',exact:true}).click();
  await page.waitForFunction(async rev=> (await window.probe.career.open()).row.rev > rev, settled.rev);
  assert.equal(await second.evaluate(()=>window.probe.career.write(window.stale,{type:'train',axis:'control'})),'stale');
  await page.getByRole('button',{name:/Prepare (club|champion) set/}).click();
  await page.getByRole('button',{name:'See canonical result'}).click();
  await page.waitForFunction(()=>document.querySelector('[data-testid=candidate-seq]')?.textContent==='2');
  const canonical=await page.evaluate(async()=>{const {row,save}=await window.probe.career.open();return {rev:row.rev,seq:save.delta.matchSeq,source:save.result.source}});
  assert.equal(canonical.source,'canonical');
  // Earn the purchase normally in the same career, without importing a fixture.
  let extra=0;
  while(extra<40 && !await page.evaluate(async()=>{const {save}=await window.probe.career.open();return window.probe.archivePurchaseAllowed(save.delta,window.probe.archiveTier(save.delta.cleared),{kind:'sport'},save.delta.archive.revision)})){
    const seq=Number(await page.getByTestId('candidate-seq').textContent());
    await page.getByRole('button',{name:/Prepare (club|champion) set/}).click();
    await page.getByRole('button',{name:'See canonical result'}).click();
    await page.waitForFunction(n=>document.querySelector('[data-testid=candidate-seq]')?.textContent===String(n),seq+1);
    extra++;
  }
  if(!await page.getByRole('button',{name:'Buy Sport Case'}).isVisible()) await page.getByText('Training and equipment',{exact:true}).click();
  const purchaseBefore=await page.evaluate(async()=>{const {row,save}=await window.probe.career.open();return {rev:row.rev,pp:save.delta.archive.ppHalf,cases:save.delta.archive.cases.length,development:save.delta.development}});
  await page.getByRole('button',{name:'Buy Sport Case'}).click({timeout:10_000});
  await page.waitForFunction(async rev=>(await window.probe.career.open()).row.rev>rev,purchaseBefore.rev);
  const purchaseAfter=await page.evaluate(async()=>{const {save}=await window.probe.career.open();return {pp:save.delta.archive.ppHalf,cases:save.delta.archive.cases.length,development:save.delta.development}});
  assert(purchaseAfter.pp<purchaseBefore.pp); assert.equal(purchaseAfter.cases,purchaseBefore.cases+1);
  assert.deepEqual(purchaseAfter.development,purchaseBefore.development);
  await page.getByRole('button',{name:'Reset test career'}).click();
  await page.getByRole('button',{name:'Confirm disposable reset'}).click();
  await page.waitForFunction(()=>document.querySelector('[data-testid=candidate-seq]')?.textContent==='0');
  assert.equal((await second.evaluate(({record,reservation})=>window.probe.career.settle(record,reservation),expected)).status,'orphaned');
  assert.deepEqual(errors,[]);
  Object.assign(report,{authority:'PASS',canonical,extraCanonicalSets:extra,purchaseBefore,purchaseAfter,staleTab:'PASS',resetFence:'PASS',errors});
  await writeFile(join(OUT,'uninterrupted-browser.json'),JSON.stringify(report,null,2));
  console.log('Shared browser authority PASS');
} catch(e) {
  report.error=String(e); report.errors=errors;
  await writeFile(join(OUT,'uninterrupted-browser.json'),JSON.stringify(report,null,2));
  if(page) await page.screenshot({path:join(OUT,'uninterrupted-failure.png')}).catch(()=>{});
  throw e;
} finally { await browser.close(); }
