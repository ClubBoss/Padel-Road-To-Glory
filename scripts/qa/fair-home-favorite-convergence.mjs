import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {chromium,serve} from './browser-helpers.mjs';
const out=process.env.OUT;mkdirSync(out,{recursive:true});
const carrier=JSON.parse(readFileSync(process.env.FAVORITE_CARRIER,'utf8'));
const {row,claim,target,born}=carrier;
assert.equal(claim.state,'applied');
const saveOf=r=>JSON.parse(JSON.parse(r.payload).payload);
const deltaOf=s=>JSON.parse(JSON.parse(s.delta).payload);
const initial=saveOf(row),delta=deltaOf(initial);
assert.equal(delta.archive.comparableEconomyV1.v,3);assert.equal(delta.matchSeq,1);
assert(delta.archive.cases.some(c=>c.kind==='earned'&&c.draws.some(d=>d.id===target)));
assert(Object.values(delta.archive.equipped).includes(target));assert.equal(delta.archive.rarityTargetV1.target,null);
assert.equal(initial.result.record.matchId,claim.matchId);
const {server,url}=await serve('dist-alpha-art-local'),browser=await chromium.launch({channel:'chromium'});
assert.equal(browser.version(),'134.0.6998.35');
const reports=[],route='/?unifiedAlphaTest=1&worldComparableRatingTest=4';
const protectedState=r=>{const s=saveOf(r),d=deltaOf(s);return{rating:s.ratingV1,record:s.result,award:d.archive.comparableEconomyV1,seq:d.matchSeq,cash:d.athlete.economy.cashCents,pp:d.archive.ppHalf,owned:d.archive.owned,equipped:d.archive.equipped,cases:d.archive.cases,merge:d.archive.manualMergeV1,rpg:s.rpg,road:d.roadV1}};
try{
for(const [width,height] of [[320,568],[390,844]]){
 const report={width,height,errors:[],target};reports.push(report);
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:'en-US',reducedMotion:'reduce',serviceWorkers:'block'});
 const page=await ctx.newPage(),id=n=>page.getByTestId(n).first();page.on('pageerror',e=>report.errors.push(String(e)));page.setDefaultTimeout(12000);await page.clock.setFixedTime(born);
 const shot=name=>page.screenshot({path:join(out,width+'-'+name+'.png')});
 try{
  await page.goto(url+route);await id('wx-tab-home').waitFor({timeout:25000});
  const homeWitness=async(label)=>{
    if(await id('hero-intro').isVisible())await id('hero-intro-go').tap();
    await page.waitForTimeout(350);
    for(let i=0;i<5;i++){if(await id('cw-scene-close').isVisible()){await id('cw-scene-close').tap();await page.waitForTimeout(180)}else break;}
    const home=page.getByRole('dialog').getByRole('button',{name:/^home$/i}).first();if(await home.isVisible())await home.tap();
    if(await id('wx-reward-home').isVisible())await id('wx-reward-home').tap();
    await id('wx-tab-home').tap();
    await page.locator('.rw-home [data-testid="rated-world-play"]').waitFor();
    await page.waitForTimeout(200);
    const measure=await page.evaluate(()=>{const btn=document.querySelector('.rw-home [data-testid="rated-world-play"]'),dock=document.querySelector('.x2-dock');const b=btn.getBoundingClientRect(),d=dock.getBoundingClientRect();return{top:b.top,bottom:b.bottom,height:b.height,dockTop:d.top,fit:document.documentElement.scrollWidth===innerWidth,hit:btn.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2))}});
    report[label]=measure;assert(measure.fit&&measure.hit&&measure.height>=44&&measure.bottom<=measure.dockTop,label+': button hidden or not tappable');
    const pair=await page.locator('.rw-home [data-testid="rated-world-pair"]').innerText();await shot(label);
    await page.locator('.rw-home [data-testid="rated-world-play"]').tap();
    await page.getByRole('button',{name:'Play set',exact:true}).waitFor();
    assert.equal(await id('rated-world-pair').innerText(),pair);
    await id('wx-tab-home').tap();
  };
  await homeWitness('freshHome');
  const db=await page.evaluate(async()=> (await indexedDB.databases()).find(x=>x.name?.endsWith('_world_comparable_rating_test_v4_unified_alpha_test_v2'))?.name);
  assert(db,'actual fair-v4 database');
  await page.route(url+'/__qa-empty',r=>r.fulfill({status:200,contentType:'text/html',body:'<title>QA empty</title>'}));
  await page.goto(url+'/__qa-empty');
  await page.evaluate(async({db,row,claim})=>{
    const done=r=>new Promise((ok,fail)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>fail(r.error);r.onblocked=()=>fail(Error('storage open'))});
    await done(indexedDB.deleteDatabase(db));localStorage.clear();
    const open=indexedDB.open(db,1);open.onupgradeneeded=()=>{open.result.createObjectStore('career',{keyPath:'careerId'});open.result.createObjectStore('claims',{keyPath:'slot'})};
    const h=await done(open),tx=h.transaction(['career','claims'],'readwrite');tx.objectStore('career').add(row);tx.objectStore('claims').add(claim);
    await new Promise((ok,fail)=>{tx.oncomplete=ok;tx.onerror=()=>fail(tx.error)});h.close();
  },{db,row,claim});
  const read=()=>page.evaluate(db=>new Promise((ok,fail)=>{const r=indexedDB.open(db);r.onerror=()=>fail(r.error);r.onsuccess=()=>{const h=r.result,tx=h.transaction(['career','claims'],'readonly'),rows=tx.objectStore('career').getAll(),claims=tx.objectStore('claims').getAll();tx.oncomplete=()=>{h.close();ok({rows:rows.result,claims:claims.result})};tx.onerror=()=>fail(tx.error)};}),db);
  const current=async()=>{const p=await read(),r=p.rows.find(x=>x.careerId===row.careerId);assert(r);return {r,claims:p.claims}};
  const openGear=async()=>{
    await id('wx-tab-home').waitFor();
    if(await id('hero-intro').isVisible()){await id('hero-intro-go').tap();}
    await page.waitForTimeout(400);
    for(let i=0;i<4;i++){if(await id('cw-scene-close').isVisible()){await id('cw-scene-close').tap();await page.waitForTimeout(200)}else break;}
    const home=page.getByRole('dialog').getByRole('button',{name:/^home$/i}).first();if(await home.isVisible())await home.tap();
    if(await id('wx-reward-home').isVisible())await id('wx-reward-home').tap();
    await id('wx-tab-athlete').tap();await id('wx-subtab-equipment').tap();
    await id('rarity-kit-room').waitFor();await id('rk-item-'+target).tap();
    await id('rk-detail-favorite').waitFor();await id('rk-detail-favorite').scrollIntoViewIfNeeded();
  };
  await page.goto(url+route);await homeWitness('afterWinHome');await openGear();
  const before=await current();assert.deepEqual(protectedState(before.r),protectedState(row),'seeded carrier retained actual signed fields');assert.deepEqual(before.claims,[claim]);report.before=await id('rk-detail-favorite').innerText();assert.match(report.before,/Make favorite/);assert.match(report.before,/0\/\d+ steps/);await shot('choose');
  await id('rk-target-from-detail').tap();await id('rk-detail-favorite').getByText('Your favorite',{exact:true}).waitFor();
  report.after=await id('rk-detail-favorite').innerText();assert(!report.after.includes('Make favorite'));await shot('selected');
  const after=await current(),a=deltaOf(saveOf(after.r)).archive,b=deltaOf(saveOf(before.r)).archive;
  assert.deepEqual(protectedState(after.r),protectedState(before.r));assert.deepEqual(after.claims,before.claims);assert.equal(a.revision,b.revision+1);assert.equal(a.rarityTargetV1.target,target);
  assert.equal(a.rarityTargetV1.changes.length,b.rarityTargetV1.changes.length+1);
  report.protected=true;
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  assert(await id('rk-detail-favorite').evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.width>0}));
  await page.getByRole('button',{name:'Close',exact:true}).last().tap();
  await id('wx-tab-home').tap();await id('wx-tab-matchday').tap();await shot('match-return');report.returned=true;
  await page.reload();await openGear();assert.match(await id('rk-detail-favorite').innerText(),/Your favorite/);await shot('reload');
  const reloaded=await current();assert.deepEqual(protectedState(reloaded.r),protectedState(after.r));assert.deepEqual(reloaded.claims,after.claims);assert.deepEqual(deltaOf(saveOf(reloaded.r)).archive.rarityTargetV1,a.rarityTargetV1);report.reload=true;
  report.fit=true;report.ok=report.errors.length===0;
 }catch(e){report.error=String(e);await shot('failure').catch(()=>{})}
 finally {await ctx.close();writeFileSync(join(out,'report.json'),JSON.stringify({runtime:process.env.CANDIDATE_SHA,tree:'4f99b166ed2eb843a1cf743343ce63c7fca942c0',browser:browser.version(),carrierSha256:createHash('sha256').update(readFileSync(process.env.FAVORITE_CARRIER)).digest('hex'),reports},null,2))}
}
}finally{await browser.close();server.close()}
console.log(JSON.stringify(reports,null,2));if(!reports.every(r=>r.ok))process.exitCode=1;
