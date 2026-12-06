// Matched actual V6 and V7 browser views and a real V7 learn/set/reload/respec route.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {createDelta,playDeltaMatch,canPlayChampion} from '../src/experimental/w19/deltaEngine.ts';
import {serializeDelta} from '../src/experimental/w19/deltaStorage.ts';
const require=createRequire(resolve(process.env.PADEL_BROWSER_ROOT??'.','package.json'));
const {chromium}=require('playwright');
const out='artifacts/masterclass-v7';
const key='padel_road_to_glory_experiment_delta_v1';
const canonical='padel_road_to_glory_save_v1';
const t=1765100000000;
let fixture=createDelta(t);
fixture={...fixture,athlete:{...fixture.athlete,axes:{power:30,agility:30,control:30}}};
for(let i=0;i<60&&!fixture.cleared;i++)fixture=playDeltaMatch(fixture,canPlayChampion(fixture),'balanced');
assert.equal(fixture.cleared,1);
fixture={...fixture,xp:130,athlete:{...fixture.athlete,axes:{power:6,agility:6,control:6}}};
const raw=serializeDelta(fixture);
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader']});
const report={status:'RUNNING',fixture:'Accelerated legitimate first title; same save on both origins; actual learn and set afterward.',checks:[],screenshots:[],errors:[]};
async function open(base,width,ru){
  const ctx=await browser.newContext({viewport:{width,height:width===430?932:852},reducedMotion:'reduce',locale:ru?'ru-RU':'en-US'});
  const page=await ctx.newPage();
  page.on('pageerror',e=>report.errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400&&new URL(r.url()).origin===new URL(base).origin)report.errors.push(r.status()+' '+r.url());});
  await page.clock.setFixedTime(new Date(t));
  const probe=new URL('/__v7_fixture',base).href;
  await page.route(probe,route=>route.fulfill({body:'<!doctype html><title>Fixture</title>',contentType:'text/html'}));
  await page.goto(probe);
  await page.evaluate(({key,raw})=>localStorage.setItem(key,raw),{key,raw});
  await page.goto(new URL('/delta'+(ru?'?lang=ru':''),base).href,{waitUntil:'networkidle'});
  await page.getByTestId('w19-delta').waitFor();
  await page.getByRole('navigation').getByRole('button',{name:ru?'Спортсмен':'Athlete',exact:true}).click();
  return {ctx,page};
}
const shot=async(page,name)=>{await page.screenshot({path:out+'/'+name+'.png',fullPage:true,animations:'disabled'});report.screenshots.push(name+'.png');};
const read=page=>page.evaluate(key=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload),key);
const fit=async(page)=>{const size=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));assert.ok(size.scroll<=size.width+1,JSON.stringify(size));};
try{
  for(const width of [393,430]){
    const b=await open(process.env.BASELINE_URL,width,false);
    await fit(b.page);await shot(b.page,'v6-athlete-'+width);await b.ctx.close();
    const c=await open(process.env.SMOKE_URL,width,false);
    await c.page.getByTestId('v7-technique-development').waitFor();
    await c.page.getByTestId('v7-partner-partner_mateo').waitFor();
    await fit(c.page);await shot(c.page,'v7-athlete-'+width);await c.ctx.close();
  }
  for(const width of [320,375,393,430]){
    const c=await open(process.env.SMOKE_URL,width,true);
    await c.page.evaluate(()=>document.documentElement.style.fontSize='125%');
    await c.page.getByTestId('v7-technique-development').waitFor();
    await fit(c.page);await shot(c.page,'v7-ru-large-'+width);await c.ctx.close();
  }
  const {ctx,page}=await open(process.env.SMOKE_URL,393,false);
  await page.getByTestId('v7-equip-control').click();
  await page.waitForFunction(key=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload).equipped==='control',key);
  const learned=await read(page);
  assert.equal(learned.xp,100);
  assert.match(await page.getByTestId('v7-technique-control').innerText(),/Basic.*1\/3/s);
  await shot(page,'v7-learned-control');
  await page.getByRole('navigation').getByRole('button',{name:'Court',exact:true}).click();
  await page.getByTestId('delta-play').click();
  await page.getByTestId('practice-match').waitFor();
  await page.getByRole('button',{name:'See result',exact:true}).click();
  await page.getByTestId('delta-receipt').waitFor();
  await page.waitForFunction(({key,seq})=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload).matchSeq===seq,{key,seq:learned.matchSeq+1});
  const settled=await read(page);
  const credit=Math.min(3,settled.last.match.events.filter(e=>e.perkActivation?.perkId==='perk_precision_lob').length);
  assert.equal(settled.athlete.perkMastery.perk_precision_lob.xp,credit);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),canonical),null);
  await shot(page,'v7-real-result');
  await page.getByRole('button',{name:'Back to Court',exact:true}).click();
  await page.reload({waitUntil:'networkidle'});
  await page.getByTestId('w19-delta').waitFor();
  assert.equal((await read(page)).athlete.perkMastery.perk_precision_lob.xp,credit);
  await page.getByRole('navigation').getByRole('button',{name:'Athlete',exact:true}).click();
  await page.getByRole('button',{name:'Reset attributes and reclaim XP',exact:true}).click();
  await page.waitForFunction(key=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload).equipped===null,key);
  const reset=await read(page);
  await page.getByTestId('v7-equip-control').click();
  await page.waitForFunction(key=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload).equipped==='control',key);
  const back=await read(page);
  assert.equal(back.xp,reset.xp);
  assert.deepEqual(back.athlete.perkMastery.perk_precision_lob,settled.athlete.perkMastery.perk_precision_lob);
  await shot(page,'v7-after-free-respec');
  report.checks.push({learnCost:30,credit,seq:settled.matchSeq,canonicalIsolated:true,freeRespec:true,reload:true});
  await ctx.close();
  assert.deepEqual(report.errors,[]);
  report.status='PASS';
}catch(error){report.error=String(error);throw error;}finally{await writeFile(out+'/browser.json',JSON.stringify(report,null,2));await browser.close();}
