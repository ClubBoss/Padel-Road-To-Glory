/** Browser regression: an earned title dialog and a banked case with a just-completed drill.
 * The carriers are existing earned QA saves, never minted/mutated career progress. Use only
 * an isolated browser, not a player's live save. Set PADEL_BROWSER_ROOT, URL, LIVING_CARRIER,
 * CASE_STORAGE, CASE_SESSION, OUT (and CHROME if testing the system browser). */
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium, newPage } from './browser-helpers.mjs';
const origin = process.env.URL ?? 'http://127.0.0.1:51887';
const out = process.env.OUT;
if (!out || !process.env.LIVING_CARRIER || !process.env.CASE_STORAGE || !process.env.CASE_SESSION) throw Error('Supply OUT, LIVING_CARRIER, CASE_STORAGE and CASE_SESSION');
const report = [];
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const id = (p, name) => p.getByTestId(name).first();
const snap = (p, name) => p.screenshot({ path: resolve(out, name + '.jpg'), type: 'jpeg', quality: 85, animations: 'disabled' });
const bounds = async l => l.evaluate(e => {
  const r = e.getBoundingClientRect(), hit = document.elementFromPoint(r.x+r.width/2, r.y+r.height/2), style = getComputedStyle(e);
  return { text: e.innerText || e.getAttribute('aria-label') || '', top: r.top, bottom: r.bottom, left: r.left, right: r.right,
    width:r.width,height:r.height, hit:e.contains(hit), hitTarget:hit?.className?.baseVal ?? String(hit?.className ?? hit?.tagName), z:style.zIndex, position:style.position };
});
const ledger = p => p.evaluate(async () => {
  const [{name}] = await indexedDB.databases();
  return await new Promise((yes, no) => { const q = indexedDB.open(name); q.onerror = () => no(q.error); q.onsuccess = () => {
    const db = q.result, tx = db.transaction(['career', 'claims']), rq = tx.objectStore('career').getAll(), cq = tx.objectStore('claims').getAll();
    tx.oncomplete = () => { try {
      const home = JSON.parse(JSON.parse(rq.result[0].payload).payload), d = JSON.parse(JSON.parse(home.delta).payload);
      yes({ seq:d.matchSeq, wins:d.wins, titles:d.titles, cleared:d.cleared, cash:d.athlete.economy.cashCents, pp:d.archive.ppHalf,
        cases:d.archive.cases, owned:d.archive.owned, equipped:d.archive.equipped, axes:d.athlete.axes, life:d.livingV1, claims:cq.result.length });
    } catch (error) { no(error); } finally { db.close(); } };
  }; });
});
const tap = async (p, target) => { const r = await target.boundingBox(); await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2); };
try {
  // Same physical gesture on both Home widths, with a real, earned title.
  for (const [width,height] of process.env.ONLY320 ? [[320,568]] : [[320,568],[390,844]]) {
    const {ctx,page:p} = await newPage(browser,{width,height,dpr:1}); p.setDefaultTimeout(5000); const row = JSON.parse(readFileSync(process.env.LIVING_CARRIER));
    const timestamp = JSON.parse(JSON.parse(JSON.parse(JSON.parse(row.payload).payload).delta).payload).clockMs;
    const r = {name:`album-${width}`}; report.push(r);
    try {
      await p.clock.setFixedTime(timestamp);
      await p.goto(origin+'/?lang=en&career=living');
      await p.locator('[data-testid="hero-intro-go"],[data-testid="wx-tab-home"]').first().waitFor();
      await p.evaluate(async row => { const name=(await indexedDB.databases())[0].name;await new Promise((res,rej)=>{const q=indexedDB.open(name);q.onsuccess=()=>{const db=q.result,t=db.transaction(['career','claims'],'readwrite');t.objectStore('career').put(row);t.oncomplete=()=>{db.close();res()};t.onerror=()=>rej(t.error)}});localStorage.clear();sessionStorage.clear(); }, row);
      await p.reload(); await id(p,'wx-home-play').waitFor(); await p.waitForTimeout(250);
      const before = await ledger(p);
      const ledge=id(p,'cw-room-trophies');r.ledge=await bounds(ledge); await snap(p,r.name+'-start');
      const point=await ledge.evaluate(el=>{const rect=el.getBoundingClientRect();for(const dy of [.5,.75,.25,.9,.1])for(const dx of [.5,.75,.25,.9,.1]){const x=rect.left+rect.width*dx,y=rect.top+rect.height*dy;if(el.contains(document.elementFromPoint(x,y)))return {x,y};}return null;});r.ledgePoint=point;if(!point)throw Error('Trophy hotspot is not touchable');await p.touchscreen.tap(point.x,point.y);
      const title = p.locator('dialog[open] [data-testid="cw-titles"] .cw-moment-open').first();
      await title.waitFor(); const focused = await title.evaluate(el=>{ el.focus({preventScroll:true}); return document.activeElement===el; }); assert(focused);
      await tap(p,title); const album = id(p,'cw-album-page'); await album.waitFor(); await p.waitForTimeout(180);
      const closer = album.getByRole('button',{name:'Close',exact:true});
      r.dialog = await bounds(album); r.close = await bounds(closer); r.art = await bounds(album.locator('.cw-page-art'));
      r.initialFocus = await closer.evaluate(el=>document.activeElement===el);
      await snap(p,r.name+'-before-x');
      if(process.env.DIAGNOSE && !r.close.hit) {
        // One-variable probe: lift the absolute X above the later positioned art, without changing the source.
        await p.addStyleTag({content:'dialog.cw-page .cw-page-x { z-index: 2; }'});
        r.zProbe = await bounds(closer);
      }
      await tap(p,closer); await p.waitForTimeout(200); r.closed = !await album.isVisible();
      if(!r.closed) { await snap(p,r.name+'-x-failure'); await p.touchscreen.tap(width/2,65); await p.waitForTimeout(150); }
      r.focusReturned = await title.evaluate(el=>document.activeElement===el);r.focusAfter=await p.evaluate(()=>({tag:document.activeElement?.tagName,cls:document.activeElement?.className,label:document.activeElement?.getAttribute('aria-label'),text:document.activeElement?.innerText?.slice(0,75)}));
      const parent = p.locator('dialog[open]').last();
      if (!await album.isVisible()) {
        await tap(p,title); await album.waitFor(); await p.keyboard.press('Escape'); await p.waitForTimeout(180); r.escapeClosed = !await album.isVisible();
        r.escapeFocus = await title.evaluate(el=>document.activeElement===el);
        if (!await album.isVisible()) await tap(p,parent.getByRole('button',{name:'Close',exact:true}).first());
        r.homeRestored = !await p.locator('dialog[open]').count();
      }
      r.ledgerUnchanged = JSON.stringify(before)===JSON.stringify(await ledger(p));
      await snap(p,r.name+'-home');
    } catch(e) {r.error=String(e);} finally {await ctx.close();}
  }
  // Already earned case and ordinary drill receipt. Do not reveal/equip, or modify the save.
  for (const [width,height] of process.env.ALBUM_ONLY ? [] : [[320,568],[390,844]]) {
    const imported = JSON.parse(readFileSync(process.env.CASE_STORAGE));
    imported.origins=imported.origins.map(o=>({...o,origin}));
    const {ctx,page:p} = await newPage(browser,{width,height,dpr:1,storageState:imported});
    await ctx.addInitScript(value=>{if(!sessionStorage.getItem('regressionInit')){for(const [k,v] of Object.entries(value))sessionStorage.setItem(k,v);sessionStorage.setItem('regressionInit','1');}},JSON.parse(readFileSync(process.env.CASE_SESSION)));
    const r={name:`return-${width}`};report.push(r);
    try {
      if(process.env.CASE_CLOCK) await p.clock.setFixedTime(Number(process.env.CASE_CLOCK));
      // The existing snapshot sits on the earned result. Choose Home; no changes to rewards.
      await p.goto(origin+'/?lang=en'); await p.waitForTimeout(850);
      const home = p.getByRole('button',{name:'Home',exact:true}).last();
      if(await p.locator('dialog[open] .living-result, .living-result[data-calm]').count()) await tap(p,home);
      await id(p,'wx-home-play').waitFor(); await p.waitForTimeout(300);
      if(await p.locator('dialog[open]').count()){const d=p.locator('dialog[open]').last();const h=d.getByRole('button',{name:'Home',exact:true}).first(); if(await h.count())await tap(p,h);}
      await id(p,'cw-case-open').waitFor(); await id(p,'wx-training-receipt').waitFor();
      const before = await ledger(p), homeRoot=p.locator('#court-noir-home');
      r.dock = await bounds(p.locator('.x2-dock')); r.room = await bounds(homeRoot.locator('.premium-home-stage'));
      r.play=await bounds(id(p,'wx-home-play')); r.case=await bounds(id(p,'cw-case-open')); r.receipt=await bounds(id(p,'wx-training-receipt'));r.matchSetup=await bounds(id(p,'training-match-setup'));
      r.shortcuts=[]; for (const el of await homeRoot.locator('.cn-home-rail > button').all()) r.shortcuts.push(await bounds(el));
      r.full = [r.play,r.case,r.receipt,r.matchSetup,...r.shortcuts].every(b=>b.hit&&b.height>=44&&b.top>=0&&b.bottom<=r.dock.top+1);
      await snap(p,r.name+'-both');
      // A real tap should still expose the receipt details and review route.
      await tap(p,id(p,'wx-training-receipt'));await p.waitForTimeout(100);r.detailOpened=await id(p,'wx-training-receipt').evaluate(el=>el.parentElement.open);
      await tap(p,id(p,'wx-training-receipt'));await p.waitForTimeout(100);r.detailClosed=!(await id(p,'wx-training-receipt').evaluate(el=>el.parentElement.open));
      r.ledgerUnchanged = JSON.stringify(before)===JSON.stringify(await ledger(p));
    } catch(e) {r.error=String(e);} finally {await ctx.close();}
  }
} finally { await browser.close();writeFileSync(resolve(out,'report.json'),JSON.stringify(report,null,2));for (const r of report)console.log(r.name,JSON.stringify(r)); }
assert(report.every(r=>!r.error&&r.ledgerUnchanged));
assert(report.filter(r=>r.name.startsWith('album')).every(r=>r.ledge.hit&&r.close.hit&&r.closed&&r.initialFocus&&r.focusReturned&&r.escapeClosed&&r.escapeFocus&&r.homeRestored),'Title close must receive touch, close and restore focus');
assert(report.filter(r=>r.name.startsWith('return')).every(r=>r.full&&r.detailOpened&&r.detailClosed),'Play, earned case, receipt, Match setup and existing shortcuts must all be fully visible and hittable on the short portrait return');
