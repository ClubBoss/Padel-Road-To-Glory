// Actual matched browser fixtures and deliberate A1 actions. Never a human playtest.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {createDelta,playDeltaMatch,canPlayChampion} from '../src/experimental/w19/deltaEngine.ts';
import {serializeDelta,DELTA_SAVE_KEY} from '../src/experimental/w19/deltaStorage.ts';
import {V8A_SAVE_KEY} from '../src/experimental/v8a/progression.ts';
const {chromium}=createRequire(resolve(process.env.PADEL_BROWSER_ROOT??'.','package.json'))('playwright');
const out='artifacts/masterclass-v8a';
const canonical='padel_road_to_glory_save_v1';
const T=1765100000000;
let fixture=createDelta(T);
fixture={...fixture,athlete:{...fixture.athlete,axes:{power:30,agility:30,control:30}}};
for(let i=0;i<60&&!fixture.cleared;i++)fixture=playDeltaMatch(fixture,canPlayChampion(fixture),'balanced');
assert.equal(fixture.cleared,1);
fixture={...fixture,xp:130,athlete:{...fixture.athlete,axes:{power:6,agility:6,control:6}}};
const raw=serializeDelta(fixture);
const report={status:'RUNNING',fixture:'Accelerated first title; identical starting state in both isolated origins.',screenshots:[],checks:[],errors:[]};
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true, executablePath:process.env.PADEL_CHROMIUM,args:['--enable-unsafe-swiftshader']});
async function open(mode,width,ru=false,large=false){
  const base=mode==='A0'?process.env.BASELINE_URL:process.env.SMOKE_URL;
  assert.ok(base);
  const ctx=await browser.newContext({viewport:{width,height:width===430?932:852},reducedMotion:'reduce',locale:ru?'ru-RU':'en-US'});
  const page=await ctx.newPage();
  page.on('pageerror',e=>report.errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400&&new URL(r.url()).origin===new URL(base).origin)report.errors.push(r.status()+' '+r.url());});
  await page.clock.setFixedTime(new Date(T));
  const probe=new URL('/__v8a_fixture',base).href;
  await page.route(probe,route=>route.fulfill({body:'<!doctype html><title>Fixture</title>',contentType:'text/html'}));
  await page.goto(probe);
  await page.evaluate(({raw,a0,a1})=>{localStorage.setItem(a0,raw);localStorage.setItem(a1,raw);},{raw,a0:DELTA_SAVE_KEY,a1:V8A_SAVE_KEY});
  const params=new URLSearchParams();
  if(mode==='A1')params.set('v8a','1');
  if(ru)params.set('lang','ru');
  await page.goto(new URL('/delta?'+params,base).href,{waitUntil:'networkidle'});
  await page.getByTestId('w19-delta').waitFor();
  if(large)await page.evaluate(()=>document.documentElement.style.fontSize='125%');
  return {ctx,page};
}
const tab=(page,name)=>page.getByRole('navigation').getByRole('button',{name,exact:true}).click();
const shot=async(page,name)=>{await page.screenshot({path:out+'/'+name+'.png',fullPage:true,animations:'disabled'});report.screenshots.push(name+'.png');};
const read=page=>page.evaluate(key=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload),V8A_SAVE_KEY);
const fit=async page=>{const d=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));assert.ok(d.scroll<=d.width+1,JSON.stringify(d));};
try{
  for(const mode of ['A0','A1'])for(const width of [393,430]){
    const {ctx,page}=await open(mode,width);
    await fit(page);await shot(page,mode+'-home-'+width);
    await tab(page,'Athlete');await fit(page);await shot(page,mode+'-athlete-'+width);await ctx.close();
  }
  for(const width of [320,350,375,393,430,1440]){
    const {ctx,page}=await open('A1',width,true,true);
    await page.getByTestId('v8a-home').waitFor();await fit(page);await shot(page,'A1-ru-large-home-'+width);
    await tab(page,'Спортсмен');await page.getByTestId('v8a-guided').waitFor();await fit(page);await shot(page,'A1-ru-large-athlete-'+width);await ctx.close();
  }
  const {ctx,page}=await open('A1',393);
  await page.getByTestId('delta-start-study').click();
  await page.waitForFunction(key=>Boolean(JSON.parse(JSON.parse(localStorage.getItem(key)).payload).study),V8A_SAVE_KEY);
  const before=await read(page);
  await page.getByTestId('delta-improve-home').click();
  await page.waitForFunction(({key,tier})=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload).housing===tier,{key:V8A_SAVE_KEY,tier:before.housing+1});
  const installed=await read(page);
  assert.equal(installed.athlete.economy.cashCents,before.athlete.economy.cashCents-2500);
  assert.equal(installed.study.xp,before.study.xp);
  await shot(page,'A1-home-installed');
  await page.clock.setFixedTime(new Date(T+60000));
  await page.waitForFunction(key=>!JSON.parse(JSON.parse(localStorage.getItem(key)).payload).study,V8A_SAVE_KEY);
  const studied=await read(page);
  assert.equal(studied.xp,before.xp+before.study.xp);
  await tab(page,'Athlete');
  await page.getByTestId('v8a-focus-power').click();await page.getByTestId('v8a-apply').click();
  await page.waitForFunction(({key,level})=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload).athlete.axes.power===level,{key:V8A_SAVE_KEY,level:studied.athlete.axes.power+1});
  const grown=await read(page);assert.equal(grown.xp,studied.xp-(10+5*studied.athlete.axes.power));
  await page.getByTestId('v7-technique-development').locator('summary').click();
  await page.getByTestId('v7-equip-control').click();
  await page.waitForFunction(key=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload).equipped==='control',V8A_SAVE_KEY);
  await tab(page,'Court');await page.getByTestId('delta-play').click();
  await page.getByRole('button',{name:'See result',exact:true}).click();
  await page.getByTestId('delta-receipt').waitFor();
  await page.waitForFunction(({key,seq})=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload).matchSeq===seq,{key:V8A_SAVE_KEY,seq:grown.matchSeq+1});
  const settled=await read(page);await shot(page,'A1-real-set');
  await page.getByRole('button',{name:'Back to Court',exact:true}).click();await page.reload({waitUntil:'networkidle'});
  await page.getByTestId('w19-delta').waitFor();await tab(page,'Athlete');
  assert.equal(await page.getByTestId('v8a-focus-power').getAttribute('aria-pressed'),'true');
  await page.getByText('Manual attributes and free respec',{exact:true}).click();
  await page.getByRole('button',{name:'Reset attributes and reclaim XP',exact:true}).click();
  await page.waitForFunction(key=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload).equipped===null,V8A_SAVE_KEY);
  const reset=await read(page);assert.deepEqual(reset.athlete.perkMastery,settled.athlete.perkMastery);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),DELTA_SAVE_KEY),raw);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),canonical),null);
  await shot(page,'A1-respec');await ctx.close();
  assert.deepEqual(report.errors,[]);
  report.checks.push('Matched A0/A1 widths; actual installation, frozen review, XP allocation, match settlement, reload, preference, respec, isolated V7 and canonical saves');
  report.status='PASS';
}catch(e){report.status='FAIL';report.error=String(e);throw e;}finally{await writeFile(out+'/browser.json',JSON.stringify(report,null,2));await browser.close();}
