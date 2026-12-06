// Scripted browser verification; not human experience evidence.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {createDelta,playDeltaMatch,canPlayChampion} from '../src/experimental/w19/deltaEngine.ts';
import {serializeDelta,DELTA_SAVE_KEY} from '../src/experimental/w19/deltaStorage.ts';
import {V8A_SAVE_KEY} from '../src/experimental/v8a/progression.ts';
import {applyEarnedPrize,enableLoot,lootSaveKey,lootState} from '../src/experimental/v8b/earnedLoot.ts';
import {careerVariant} from '../src/experimental/v8c/variant.ts';
const {chromium}=createRequire(resolve(process.env.PADEL_BROWSER_ROOT??'.','package.json'))('playwright');
const T=1765100000000,out='artifacts/masterclass-v8c',canonical='padel_road_to_glory_save_v1';
const variants=[
  {name:'v7',url:process.env.BASELINE_URL,query:''},
  {name:'v8a',url:process.env.A_URL,query:'?v8a=1'},
  {name:'v8b',url:process.env.B_URL,query:'?loot=bag',mode:'bag'},
  {name:'v8c',url:process.env.SMOKE_URL,query:'?v8c=1',mode:'choice'}
];
const report={status:'RUNNING',screenshots:[],checks:[],errors:[],fixture:'Accelerated attributes; identical seed and explicit real engine sets through first title and second-title qualification. Not a natural progression time claim.'};
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true, executablePath:process.env.PADEL_CHROMIUM,args:['--enable-unsafe-swiftshader']});
function fixture(mode){
  let s=createDelta(T);s={...s,athlete:{...s.athlete,axes:{power:30,agility:30,control:30}}};
  if(mode)s=enableLoot(s,mode);
  for(let i=0;i<100&&(s.cleared<1||!canPlayChampion(s));i++)s=applyEarnedPrize(s,playDeltaMatch(s,canPlayChampion(s),'balanced'));
  assert.equal(s.cleared,1);assert.ok(canPlayChampion(s));return s;
}
const shot=async(page,name,fullPage=true)=>{await page.screenshot({path:out+'/'+name+'.png',fullPage,animations:'disabled'});report.screenshots.push(name+'.png');};
const fit=async page=>{const d=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));assert.ok(d.scroll<=d.width+1,JSON.stringify(d));};
async function open(v,width=393,ru=false,large=false){
  assert.ok(v.url);const key=careerVariant(v.query).key;
  const ctx=await browser.newContext({viewport:{width,height:width===430?932:852},reducedMotion:'reduce',locale:ru?'ru-RU':'en-US'});
  const page=await ctx.newPage();page.on('pageerror',e=>report.errors.push(e.message));
  await page.clock.setFixedTime(new Date(T));
  const probe=new URL('/__v8c_fixture',v.url).href;
  await page.route(probe,r=>r.fulfill({body:'<!doctype html><title>Fixture</title>',contentType:'text/html'}));await page.goto(probe);
  const control=serializeDelta(fixture());
  await page.evaluate(({key,raw,control,keys})=>{for(const k of keys)localStorage.setItem(k,control);localStorage.setItem(key,raw);},{key,raw:serializeDelta(fixture(v.mode)),control,keys:[DELTA_SAVE_KEY,V8A_SAVE_KEY,lootSaveKey('direct'),lootSaveKey('bag')]});
  const q=new URLSearchParams(v.query);if(ru)q.set('lang','ru');
  await page.goto(new URL('/delta?'+q,v.url).href,{waitUntil:'networkidle'});
  await page.getByTestId('w19-delta').waitFor();if(large)await page.evaluate(()=>document.documentElement.style.fontSize='125%');
  const read=()=>page.evaluate(k=>JSON.parse(JSON.parse(localStorage.getItem(k)).payload),key);
  const tab=name=>page.getByRole('navigation').getByRole('button',{name,exact:true}).click();
  return {ctx,page,key,control,read,tab};
}
try{
  let trace;
  for(const v of variants){
    const c=await open(v);await fit(c.page);await shot(c.page,v.name+'-home-393');
    await c.tab('Athlete');await shot(c.page,v.name+'-athlete-393');
    await c.tab('Court');const before=await c.read();await c.page.getByTestId('delta-champion').click();
    await c.page.getByRole('button',{name:'See result',exact:true}).click();await c.page.getByTestId('delta-receipt').waitFor();
    await c.page.waitForFunction(({key,seq})=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload).matchSeq===seq,{key:c.key,seq:before.matchSeq+1});
    const after=await c.read();assert.equal(after.cleared,2);
    if(!trace)trace=after.last.match;else assert.deepEqual(after.last.match,trace);
    await fit(c.page);await shot(c.page,v.name+'-result-393');await shot(c.page,v.name+'-fold-393',false);
    if(v.name==='v8c'){
      assert.equal(after.athlete.economy.cashCents-before.athlete.economy.cashCents,after.last.cashCents);
      const summary=c.page.getByTestId('v8c-reward-summary');await summary.click();
      const reward=c.page.getByTestId('v8b-prize-title-2');await reward.getByRole('button',{name:'Get frame · $90',exact:true}).click();
      await c.page.waitForFunction(k=>JSON.parse(JSON.parse(localStorage.getItem(k)).payload).v8b.prizes.at(-1).choice==='gear',c.key);
      const bought=await c.read();assert.equal(bought.athlete.economy.cashCents,after.athlete.economy.cashCents-9000);
      await shot(c.page,'v8c-choice-gear');
      await c.page.getByRole('button',{name:'Back to Court',exact:true}).click();await c.page.reload({waitUntil:'networkidle'});
      assert.deepEqual(lootState(await c.read()),lootState(bought));
      for(const k of [DELTA_SAVE_KEY,V8A_SAVE_KEY,lootSaveKey('direct'),lootSaveKey('bag')])assert.equal(await c.page.evaluate(k=>localStorage.getItem(k),k),c.control);
      assert.equal(await c.page.evaluate(k=>localStorage.getItem(k),canonical),null);
      await c.page.getByRole('link',{name:'Русский',exact:true}).click();await c.page.getByTestId('w19-delta').waitFor();
      assert.equal(careerVariant(new URL(c.page.url()).search).key,c.key);assert.deepEqual(lootState(await c.read()),lootState(bought));
    }
    report.checks.push({variant:v.name,score:after.last.match.score,exactTrace:true,cash:after.athlete.economy.cashCents,purse:after.last.cashCents});
    await c.ctx.close();
  }
  for(const width of [320,350,375,393,430,1440]){
    const c=await open(variants[3],width,true,true);
    await fit(c.page);await c.page.getByTestId('v8a-home').waitFor();await shot(c.page,'v8c-ru-large-home-'+width);
    await c.tab('Спортсмен');await c.page.getByTestId('v8a-guided').waitFor();await fit(c.page);await shot(c.page,'v8c-ru-large-athlete-'+width);
    await c.ctx.close();
  }
  assert.deepEqual(report.errors,[]);report.status='PASS';
}catch(e){report.status='FAIL';report.error=String(e);throw e;}finally{await writeFile(out+'/browser.json',JSON.stringify(report,null,2));await browser.close();}
