import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {chromium,serve} from './browser-helpers.mjs';
const out=process.env.OUT; mkdirSync(out,{recursive:true});
const manifest=JSON.parse(readFileSync('scripts/qa/fixtures/v7-signed-careers/manifest.json','utf8'));
const raw=gunzipSync(readFileSync('scripts/qa/fixtures/v7-signed-careers/0-1.json.gz'));
assert.equal(createHash('sha256').update(raw).digest('hex'),manifest.fixtures.find(x=>x.file==='0-1.json').sha256);
const old=JSON.parse(raw),oldSave=JSON.parse(JSON.parse(old.payload).payload),oldDelta=JSON.parse(JSON.parse(oldSave.delta).payload);
const {server,url}=await serve('dist-release');
const browser=await chromium.launch({channel:'chromium'});
assert.equal(browser.version(),'134.0.6998.35');
const reports=[];
const init=()=>{window.__drawn=[];window.__seen=[];const original=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(s,...rest){if(s==='CLEAN'||s==='STRETCHED'){if(!window.__drawn.includes(s))window.__drawn.push(s);}return original.call(this,s,...rest)};const watch=()=>{for(const el of document.querySelectorAll('[data-testid="mf-point-reason"],[data-testid="mf-point-reason-linger"],[data-testid="career-service-hint"],.live-practice-cue')){const t=el.innerText?.trim();if(t&&!window.__seen.includes(t))window.__seen.push(t);}};new MutationObserver(watch).observe(document,{childList:true,subtree:true,characterData:true});};
try{
for(const [width,height,fixture] of [[320,568,false],[390,844,true]]){
 const report={width,height,fixture:fixture?'0-1.json':'fresh',errors:[]};reports.push(report);
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:'en-US',reducedMotion:'reduce',serviceWorkers:'block'});
 await ctx.addInitScript(init);const page=await ctx.newPage(),id=n=>page.getByTestId(n).first();
 page.on('pageerror',e=>report.errors.push(String(e)));page.setDefaultTimeout(10000);
 const shot=async name=>page.screenshot({path:join(out,width+'-'+name+'.png')});
 try{
 if(fixture){
 await page.clock.setFixedTime(oldDelta.clockMs);
 // Blank local response, no application read or write before insertion of the unchanged disposable fixture.
 await page.route(url+'/__qa-empty',r=>r.fulfill({status:200,contentType:'text/html',body:'<title>QA empty</title>'}));
 await page.goto(url+'/__qa-empty');
 await page.evaluate(({db,row})=>new Promise((ok,fail)=>{const r=indexedDB.open(db,1);r.onupgradeneeded=()=>{r.result.createObjectStore('career',{keyPath:'careerId'});r.result.createObjectStore('claims',{keyPath:'slot'});};r.onerror=()=>fail(r.error);r.onsuccess=()=>{const handle=r.result,tx=handle.transaction('career','readwrite');tx.objectStore('career').add(row);tx.oncomplete=()=>{handle.close();ok()};tx.onerror=()=>fail(tx.error);};}),{db:manifest.database,row:old});
 }
 await page.goto(url+'/');await id('wx-tab-home').waitFor({timeout:20000});
 if(await id('hero-intro').isVisible()){await id('hl-hair-blond').tap();await id('hero-intro-go').tap();}
 await page.waitForTimeout(700);
 for(let i=0;i<4;i++){if(await id('cw-scene-close').isVisible()){await id('cw-scene-close').tap();await page.waitForTimeout(250);}else break;}
 const home=page.getByRole('dialog').getByRole('button',{name:/^home$/i}).first();if(await home.isVisible())await home.tap();
 await id('wx-tab-home').tap();await page.waitForTimeout(350);
 await id('wx-tab-matchday').tap();await page.waitForTimeout(350);
 const play=page.locator('[data-testid="wx-play-now"],[data-testid="wx-late-live"],[data-testid="wx-play-event"]').filter({visible:true}).first();
 if(await play.count())await play.tap();else await page.getByRole('button',{name:/^Play/i}).last().tap();
 const live=page.locator('main.live-practice'),court=id('live-practice-court');
 await court.waitFor({timeout:25000});await live.locator('[data-mode=auto]').waitFor({timeout:15000}).catch(()=>{});
 assert.equal(await id('mf-set-intro').count(),0,'Ordinary no Alpha intro');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
 assert.notEqual(await live.getAttribute('data-quick-match'),'true');
 const box=await court.boundingBox();assert(box);
 const cdp=await ctx.newCDPSession(page),x=Math.round(box.x+box.width*.74),y=Math.round(box.y+box.height*.68);
 const touch=async(type,dy=0)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y:y+dy}]});
 // First real available own service window; observe, then aim and hold. No asserted witness if never offered.
 const service=page.locator('.live-practice-serve');
 const deadline=Date.now()+20000;
 while(Date.now()<deadline&&!(await service.isVisible()&&(await service.innerText()).match(/Alex serves|Your serve|You serve|Alex · 2nd serve/i))){
   if(await page.locator('[data-testid="live-set-open-result"]').isVisible())break;
   await page.waitForTimeout(50);
 }
 report.serviceBefore=await service.isVisible()?await service.innerText():null;
 await touch('touchStart');await touch('touchMove',-38);
 await page.waitForTimeout(70);
 if(await id('career-service-hint').isVisible()){report.heldHint=await id('career-service-hint').innerText();await shot('serve-hold');}
 await page.waitForTimeout(600);await touch('touchEnd');
 const until=Date.now()+35000;
 while(Date.now()<until){
 const seen=await page.evaluate(()=>({drawn:window.__drawn,seen:window.__seen}));
 report.seen=seen;
 if(seen.drawn.length&&!report.contactCapture){await shot('contact-recent');report.contactCapture=true;}
 if(await id('mf-point-reason').isVisible()||await id('mf-point-reason-linger').isVisible()){
   report.reason=await page.locator('[data-testid="mf-point-reason"],[data-testid="mf-point-reason-linger"]').first().innerText();await shot('point-reason');
 }
 if(seen.drawn.length&&report.reason)break;
 if(await id('live-set-open-result').isVisible())break;
 await page.waitForTimeout(60);
 }
 report.seen=await page.evaluate(()=>({drawn:window.__drawn,seen:window.__seen}));
 report.noIntro=(await id('mf-set-intro').count())===0;
 report.fit=await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth);
 report.serveObserved=report.seen.seen.some(t=>t.includes('Hold until hit'));
 report.contactObserved=report.seen.drawn.length>0;
 report.reasonObserved=Boolean(report.reason);
 report.ok=report.fit&&report.noIntro&&report.errors.length===0&&report.serveObserved&&report.contactObserved&&report.reasonObserved;
 }catch(e){report.error=String(e);await shot('failure').catch(()=>{});}
 finally{await ctx.close();writeFileSync(join(out,'report.json'),JSON.stringify({runtime:process.env.CANDIDATE_SHA,browser:browser.version(),reports},null,2))}
}
}finally{await browser.close();server.close();}
console.log(JSON.stringify(reports,null,2)); if(!reports.every(r=>r.ok))process.exitCode=1;
