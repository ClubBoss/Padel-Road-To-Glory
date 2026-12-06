// Exact V7 versus V8B, accelerated legal fixture, actual UI settlement/reveal/equip.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { PNG } from 'pngjs';
import { createDelta, canPlayChampion, playDeltaMatch } from '../src/experimental/w19/deltaEngine.ts';
import { serializeDelta, DELTA_SAVE_KEY } from '../src/experimental/w19/deltaStorage.ts';
import { enableLoot, applyEarnedPrize, lootSaveKey, lootState } from '../src/experimental/v8b/earnedLoot.ts';
const require=createRequire(resolve(process.env.PADEL_BROWSER_ROOT??'.','package.json'));
const {chromium}=require('playwright');
const out='artifacts/masterclass-v8b';
const t=1765100000000;
const canonical='padel_road_to_glory_save_v1';
const candidate=process.env.SMOKE_URL??'http://127.0.0.1:4173';
const baseline=process.env.BASELINE_URL??'http://127.0.0.1:4174';
const report={status:'RUNNING',fixture:'Accelerated attributes; genuine first title and qualification; second title settled in actual UI.',screenshots:[],checks:[],errors:[]};
await mkdir(out,{recursive:true});
function fixture(mode){
  const fresh=createDelta(t);
  let s={...fresh,athlete:{...fresh.athlete,axes:{power:30,agility:30,control:30}}};
  if(mode)s=enableLoot(s,mode);
  for(let i=0;i<100&&(s.cleared<1||!canPlayChampion(s));i++)s=applyEarnedPrize(s,playDeltaMatch(s,canPlayChampion(s),'balanced'));
  assert.equal(s.cleared,1);assert.ok(canPlayChampion(s));
  return s;
}
const browser=await chromium.launch({headless:true, executablePath:process.env.PADEL_CHROMIUM,args:['--enable-unsafe-swiftshader']});
const shot=async(page,name)=>{await page.screenshot({path:out+'/'+name+'.png',fullPage:true,animations:'disabled'});report.screenshots.push(name+'.png');};
const fit=async(page)=>{const size=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));assert.ok(size.scroll<=size.width+1,JSON.stringify(size));};
async function open(base,mode,s,width=393,ru=false,large=false){
  const key=mode?lootSaveKey(mode):DELTA_SAVE_KEY;
  const ctx=await browser.newContext({viewport:{width,height:width>=1000?900:852},reducedMotion:'reduce',locale:ru?'ru-RU':'en-US'});
  const page=await ctx.newPage();
  page.on('pageerror',e=>report.errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400&&new URL(r.url()).origin===new URL(base).origin)report.errors.push(r.status()+' '+r.url());});
  await page.clock.setFixedTime(new Date(t));
  const probe=new URL('/__v8b_fixture',base).href;
  await page.route(probe,route=>route.fulfill({body:'<!doctype html><title>Fixture</title>',contentType:'text/html'}));
  await page.goto(probe);
  await page.evaluate(({key,raw,controlKey,control})=>{localStorage.setItem(controlKey,control);localStorage.setItem(key,raw);},{key,raw:serializeDelta(s),controlKey:DELTA_SAVE_KEY,control:serializeDelta(fixture())});
  const query=new URLSearchParams();if(mode)query.set('loot',mode);if(ru)query.set('lang','ru');
  await page.goto(new URL('/delta?'+query,base).href,{waitUntil:'networkidle'});
  await page.getByTestId('w19-delta').waitFor();
  if(large)await page.evaluate(()=>document.documentElement.style.fontSize='125%');
  const read=()=>page.evaluate(key=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload),key);
  const tab=name=>page.getByRole('navigation').getByRole('button',{name,exact:true}).click();
  return {ctx,page,key,read,tab};
}
async function settle(session){
  const {page,key,read,tab}=session;
  await tab('Court');const before=await read();
  await page.getByTestId('delta-champion').click();
  await page.getByTestId('practice-match').waitFor();
  await page.getByRole('button',{name:'See result',exact:true}).click();
  await page.getByTestId('delta-receipt').waitFor();
  await page.waitForFunction(({key,seq})=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload).matchSeq===seq,{key,seq:before.matchSeq+1});
  const after=await read();assert.equal(after.cleared,2);assert.equal(after.draft,null);
  return {before,after};
}
function palettePixels(buffer,hex){
  const p=PNG.sync.read(buffer),r=parseInt(hex.slice(0,2),16),g=parseInt(hex.slice(2,4),16),b=parseInt(hex.slice(4,6),16);
  let n=0;for(let i=0;i<p.data.length;i+=4)if(p.data[i]===r&&p.data[i+1]===g&&p.data[i+2]===b&&p.data[i+3]===255)n++;
  return n;
}
try {
  const v7=await open(baseline,undefined,fixture());
  await shot(v7.page,'v7-home-393');
  const b0=await settle(v7);await fit(v7.page);await shot(v7.page,'v7-title-2-result');await v7.ctx.close();
  let reference,bagSave;
  for(const mode of ['direct','bag']){
    const c=await open(candidate,mode,fixture(mode));
    const controlBefore=await c.page.evaluate(k=>localStorage.getItem(k),DELTA_SAVE_KEY);
    await shot(c.page,'v8b-'+mode+'-home-393');
    const {before,after}=await settle(c);
    const reward=lootState(after).prizes.at(-1);
    assert.equal(reward.id,'title-2');assert.equal(reward.spent,9000);
    assert.deepEqual(after.last.match,b0.after.last.match);
    assert.equal(after.athlete.economy.cashCents-before.athlete.economy.cashCents,after.last.cashCents-9000);
    assert.equal(after.athlete.economy.cashCents+9000,b0.after.athlete.economy.cashCents);
    await c.page.getByTestId('v8b-prize-title-2').waitFor();
    await fit(c.page);await shot(c.page,'v8b-'+mode+'-title-2-result');
    if(mode==='direct'){assert.equal(reward.opened,true);reference=after;}
    else{
      assert.equal(reward.opened,false);assert.deepEqual(after.athlete,reference.athlete);
      await c.page.getByTestId('v8b-prize-title-2').getByRole('button',{name:'Reveal without animation',exact:true}).click();
      await c.page.waitForFunction(k=>JSON.parse(JSON.parse(localStorage.getItem(k)).payload).v8b.prizes.at(-1).opened,c.key);
      await shot(c.page,'v8b-bag-revealed');
      assert.deepEqual((await c.read()).athlete,after.athlete);
    }
    await c.page.getByRole('button',{name:'Back to Court',exact:true}).click();
    await c.page.reload({waitUntil:'networkidle'});
    await c.page.getByTestId('w19-delta').waitFor();
    assert.equal((await c.read()).v8b.prizes.at(-1).opened,true);
    await c.tab('Athlete');
    const hero=c.page.getByTestId('v8b-equipped-athlete');
    const original=await hero.getAttribute('data-racket');
    const pre=await hero.screenshot({animations:'disabled'});
    await shot(c.page,'v8b-'+mode+'-original-kit');
    await c.page.getByTestId('v8b-owned-'+reward.item).getByRole('button',{name:'Equip',exact:true}).click();
    const expected=reward.item==='overhead'?'racket_heavy_power':'racket_light_control';
    await c.page.waitForFunction(({key,expected})=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload).athlete.equippedItems.racket===expected,{key:c.key,expected});
    assert.notEqual(original,expected);
    assert.equal(await hero.getAttribute('data-racket'),expected);
    const post=await hero.screenshot({animations:'disabled'});
    const pixels=palettePixels(post,reward.item==='overhead'?'d9534f':'48b5a3');
    assert.ok(pixels>0,'actual rendered racket palette pixels');
    assert.notDeepEqual(pre,post);
    await writeFile(out+'/v8b-'+mode+'-equipped-crop.png',post);report.screenshots.push('v8b-'+mode+'-equipped-crop.png');
    await shot(c.page,'v8b-'+mode+'-equipped-kit');
    await c.page.getByRole('button',{name:'Wear champion jersey',exact:true}).click();
    await c.page.waitForFunction(k=>JSON.parse(JSON.parse(localStorage.getItem(k)).payload).v8b.championShirt,c.key);
    const jersey=await hero.screenshot({animations:'disabled'});
    assert.ok(palettePixels(jersey,'9e5469')>0,'actual rendered jersey pixels');
    const scene=await c.page.getByTestId('masterclass-location-athlete').screenshot({animations:'disabled'});
    assert.ok(palettePixels(scene,reward.item==='overhead'?'d9534f':'48b5a3')>0,'equipped frame visible in actual location');
    assert.ok(palettePixels(scene,'9e5469')>0,'jersey visible in actual location');
    await shot(c.page,'v8b-'+mode+'-champion-jersey');
    assert.equal(await c.page.evaluate(k=>localStorage.getItem(k),DELTA_SAVE_KEY),controlBefore);
    assert.equal(await c.page.evaluate(k=>localStorage.getItem(k),canonical),null);
    report.checks.push({mode,seq:after.matchSeq,score:after.last.match.score,purse:after.last.cashCents,gearSpend:reward.spent,frame:reward.item,exactV7Trace:true,reload:true,canonicalIsolated:true,equippedPalettePixels:pixels});
    const languageBefore=await c.read();
    await c.page.getByRole('link',{name:'Русский',exact:true}).click();
    await c.page.getByTestId('w19-delta').waitFor();
    assert.equal(new URL(c.page.url()).searchParams.get('loot'),mode);
    assert.equal(new URL(c.page.url()).searchParams.get('lang'),'ru');
    assert.deepEqual((await c.read()).v8b,languageBefore.v8b);
    await c.tab('Спортсмен');
    await c.page.getByTestId('v8b-identity').waitFor();
    await shot(c.page,'v8b-'+mode+'-language-switch');
    if(mode==='bag')bagSave=await c.read();
    await c.ctx.close();
  }
  for(const width of [320,350,375,393,430,1280]){
    const c=await open(candidate,'bag',bagSave,width,true,true);
    await c.tab('Спортсмен');await c.page.getByTestId('v8b-identity').waitFor();await fit(c.page);
    await shot(c.page,'v8b-ru-large-kit-'+width);
    await c.tab('Дом');await c.page.getByText('Спортивные награды',{exact:false}).first().click();
    await fit(c.page);await shot(c.page,'v8b-ru-large-rewards-'+width);
    await c.ctx.close();
  }
  assert.deepEqual(report.errors,[]);report.status='PASS';
}catch(error){report.status='FAIL';report.error=String(error);throw error;}
finally{await writeFile(out+'/browser.json',JSON.stringify(report,null,2));await browser.close();}
