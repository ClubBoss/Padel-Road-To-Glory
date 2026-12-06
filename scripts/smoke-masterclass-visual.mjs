import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

// Independent Worker A evidence runner. Does not modify the shared Delta smoke.
const require = createRequire(resolve(process.env.PADEL_BROWSER_ROOT ?? '.', 'package.json'));
const { chromium } = require('playwright');
const candidate = process.env.SMOKE_URL ?? 'http://127.0.0.1:4173';
const baseline = process.env.BASELINE_URL;
const out = process.env.SMOKE_EVIDENCE_DIR ?? 'artifacts/masterclass-visual/matched';
const fixedTime = new Date(1765100000000);
const deltaKey = 'padel_road_to_glory_experiment_delta_v1';
const canonicalKey = 'padel_road_to_glory_save_v1';
const viewport = { width:393, height:852 };
const widths = [320,375,393,430,1440];
const browser = await chromium.launch({ headless:true, executablePath:process.env.PADEL_CHROMIUM, args:['--enable-unsafe-swiftshader'] });
const report = { status:'RUNNING', fixedTime:fixedTime.toISOString(), matched:{}, candidateChecks:[], screenshots:[], errors:[] };
await mkdir(out,{recursive:true});

function captureErrors(page, origin, label) {
  page.on('pageerror',e=>report.errors.push(label+': '+e.message));
  page.on('response',r=>{
    if(r.status()>=400 && new URL(r.url()).origin===origin) report.errors.push(label+': '+r.status()+' '+r.url());
  });
}
async function fresh(base,label,{russian=false,reducedMotion='reduce'}={}) {
  const context=await browser.newContext({viewport,reducedMotion,locale:russian?'ru-RU':'en-US'});
  const page=await context.newPage();
  captureErrors(page,new URL(base).origin,label);
  await page.clock.setFixedTime(fixedTime);
  await page.goto(new URL('/delta'+(russian?'?lang=ru':''),base).href,{waitUntil:'networkidle'});
  await page.getByTestId('w19-delta').waitFor();
  await page.getByTestId('delta-next-goal').waitFor();
  return { context,page };
}
async function screen(page,name,fullPage=false) {
  await page.evaluate(async()=>{await document.fonts.ready;});
  await page.screenshot({path:resolve(out,name+'.png'),fullPage,animations:'disabled'});
  report.screenshots.push(name+'.png');
}
async function noOverflow(page,label) {
  const size=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));
  assert.ok(size.scroll<=size.width+1,label+' horizontal overflow '+JSON.stringify(size));
  const broken=await page.evaluate(()=>Array.from(document.images).filter(i=>i.complete && i.naturalWidth===0).map(i=>i.src));
  assert.deepEqual(broken,[],label+' broken raster images');
}
async function navLabelBounds(page,label) {
  const violations=await page.evaluate(()=>{
    const buttons=Array.from(document.querySelectorAll('[data-testid="w19-delta"] > nav > button'));
    return buttons.flatMap(button=>{
      const box=button.getBoundingClientRect();
      const walker=document.createTreeWalker(button,NodeFilter.SHOW_TEXT);
      const bad=[];
      while(walker.nextNode()){
        const node=walker.currentNode;
        if(!node.textContent?.trim())continue;
        const range=document.createRange();range.selectNodeContents(node);
        for(const rect of range.getClientRects()){
          if(rect.left<box.left-1 || rect.right>box.right+1 || rect.top<box.top-1 || rect.bottom>box.bottom+1)bad.push(node.textContent.trim());
        }
      }
      return bad;
    });
  });
  assert.deepEqual(violations,[],label+' navigation text stays inside buttons');
}
async function read(page) {
  return page.evaluate(({deltaKey,canonicalKey})=>{
    const raw=localStorage.getItem(deltaKey);
    return { state:raw?JSON.parse(JSON.parse(raw).payload):null,canonical:localStorage.getItem(canonicalKey) };
  },{deltaKey,canonicalKey});
}
function progression(s) {
  return { matchSeq:s.matchSeq,wins:s.wins,cleared:s.cleared,titles:s.titles,gearLevel:s.gearLevel,
    xp:s.xp,cash:s.athlete.economy.cashCents,seed:s.last?.match.seed,score:s.last?.match.finalScore,
    winner:s.last?.match.winner,traceHash:createHash('sha256').update(JSON.stringify(s.last?.match.events??[])).digest('hex') };
}
async function assertCourt(page,isCandidate) {
  const court=page.getByTestId('rally-court');
  await court.waitFor();
  await court.getByTestId('rally-ball-core').waitFor();
  assert.equal(await court.locator('[data-actor]').count(),4,'Four players');
  assert.equal(await court.locator('[data-player="true"]').count(),1,'One human athlete');
  assert.equal(await court.locator('[data-role="hitter"]').count(),1,'One active hitter');
  assert.equal(await court.locator('[data-role="receiver"]').count(),1,'One receiving player');
  assert.equal(await court.locator('[data-role="support"]').count(),2,'Two support players');
  if(isCandidate) {
    assert.equal(await court.locator('[data-masterclass-tier="local"]').count(),1,'Masterclass municipal stage');
    assert.ok(await court.locator('[data-masterclass-athlete]').count()>=4,'Original character layers');
    assert.equal(await court.getByTestId('v6-court-lighting').count(),1,'New decorative lighting below active players');
  }
  const ball=await court.getByTestId('rally-ball-core').boundingBox();
  assert.ok(ball && ball.width>0 && ball.height>0,'Visible ball');
  return court;
}
async function matched(base,label,isCandidate) {
  const {context,page}=await fresh(base,label);
  try {
    await noOverflow(page,label+' home');
    await screen(page,label+'-home-opening',true);
    if(isCandidate){
      const direct=page.getByTestId('delta-opening-action').getByRole('button',{name:'Head to court',exact:true});
      const box=await direct.boundingBox();
      assert.ok(box && box.y+box.height<=viewport.height,'Direct sporting entry fits first 393px viewport');
      const story=await page.getByTestId('delta-story').boundingBox();
      const room=await page.getByTestId('delta-room-art').boundingBox();
      assert.ok(story && room && story.y<room.y,'Opening dialogue precedes room dashboard');
      report.candidateChecks.push('Opening scene first, optional direct court entry above fold');
    }
    await page.getByTestId('delta-story-read').click();
    await screen(page,label+'-home');
    await page.getByRole('button',{name:'Head to court',exact:true}).click();
    await screen(page,label+'-court');
    await page.getByTestId('delta-play').click();
    await assertCourt(page,isCandidate);
    await screen(page,label+'-first-serve');
    await page.getByRole('button',{name:'See result',exact:true}).click();
    const receipt=page.getByTestId('delta-receipt');
    await receipt.waitFor();
    const settled=await read(page);
    assert.ok(settled.state?.last?.match,'A real recorded set is settled');
    assert.equal(settled.canonical,null,'Independent Delta storage');
    if(isCandidate) {
      assert.ok(await receipt.getAttribute('data-reward-tone'),'Truthful reward component');
      const scene=page.getByTestId('delta-result-scene');
      await scene.waitFor();
      assert.equal(await scene.getAttribute('data-outcome'),settled.state.last.match.winner==='player_pair'?'win':'loss');
      assert.equal(await scene.getAttribute('data-celebration'),settled.state.last.match.winner==='player_pair'?'first':'defeat');
      report.candidateChecks.push('Saved first result drives pair reaction vignette');
    }
    const beforeReplay=progression(settled.state);
    await screen(page,label+'-first-result',true);
    await page.getByRole('button',{name:'Key points',exact:true}).click();
    await page.getByTestId('rally-court').waitFor();
    await page.getByRole('button',{name:'See result',exact:true}).click();
    await receipt.waitFor();
    assert.deepEqual(progression((await read(page)).state),beforeReplay,'Replay must not grant duplicate rewards');
    await page.getByRole('button',{name:'Back to Court',exact:true}).click();
    await page.getByRole('button',{name:'Workshop',exact:true}).click();
    await screen(page,label+'-workshop',true);
    await page.getByTestId('delta-upgrade-1').click();
    await page.getByTestId('delta-investment').filter({hasText:'1/15'}).waitFor();
    if(isCandidate){
      const cue=page.getByTestId('masterclass-location-earned');
      await cue.waitFor({state:'attached'});
      assert.equal(await cue.getAttribute('data-tone'),'routine','Actual tuning increase triggers a routine cue');
    }
    await screen(page,label+'-workshop-investment',true);
    await page.getByRole('button',{name:'Athlete',exact:true}).click();
    await screen(page,label+'-athlete',true);
    const after=await read(page);
    report.matched[label]={ firstSet:beforeReplay,afterInvestment:progression(after.state),receipt:await receipt.count() };
  } finally { await context.close(); }
}

async function responsive(russian) {
  const label=russian?'candidate-ru':'candidate-en';
  const {context,page}=await fresh(candidate,label,{russian});
  try {
    assert.equal(await page.locator('html').getAttribute('lang'),russian?'ru':'en');
    const names=russian?['Дом','Корт','Мастерская','Спортсмен']:['Home','Court','Workshop','Athlete'];
    for(const width of widths) {
      await page.setViewportSize({width,height:width===320?568:852});
      for(const [i,name] of names.entries()) {
        await page.getByRole('button',{name,exact:true}).click();
        await noOverflow(page,label+' '+name+' '+width);
        await navLabelBounds(page,label+' '+name+' '+width);
        if(width===320 || width===430) await screen(page,label+'-'+width+'-'+['home','court','workshop','athlete'][i],true);
      }
    }
    await page.setViewportSize({width:375,height:667});
    await page.evaluate(()=>document.documentElement.style.fontSize='125%');
    for(const name of names) {
      await page.getByRole('button',{name,exact:true}).click();
      await noOverflow(page,label+' large text '+name);
      await navLabelBounds(page,label+' large text '+name);
    }
    await page.getByRole('button',{name:names[0],exact:true}).click();
    await screen(page,label+'-375-large-text',true);
    await page.evaluate(()=>document.documentElement.style.fontSize='');
    await page.getByRole('button',{name:names[1],exact:true}).click();
    await page.getByTestId('delta-play').click();
    await assertCourt(page,true);
    for(const width of widths){
      await page.setViewportSize({width,height:width===320?568:852});
      await noOverflow(page,label+' match '+width);
      if(width===320 || width===430)await screen(page,label+'-'+width+'-match',true);
    }
    await page.setViewportSize({width:375,height:667});
    await page.evaluate(()=>document.documentElement.style.fontSize='125%');
    await noOverflow(page,label+' match 125%');
    await screen(page,label+'-375-match-large-text',true);
    report.candidateChecks.push(label+': five widths x four tabs, nav label bounds, match widths and 125% text');
  } finally { await context.close(); }
}

async function motion() {
  const {context,page}=await fresh(candidate,'motion',{reducedMotion:'no-preference'});
  try {
    await page.getByRole('button',{name:'Head to court',exact:true}).click();
    await page.getByTestId('delta-play').click();
    const court=await assertCourt(page,true);
    await page.getByRole('button',{name:'Pause',exact:true}).click();
    await page.getByRole('button',{name:'Play',exact:true}).waitFor();
    const position=()=>court.getByTestId('rally-ball-core').evaluate(el=>[el.getAttribute('cx'),el.getAttribute('cy')]);
    const paused=await position();
    await page.waitForTimeout(350);
    assert.deepEqual(await position(),paused,'Paused ball remains frozen');
    await screen(page,'candidate-paused-match');
    await page.getByRole('button',{name:'Play',exact:true}).click();
    await page.waitForFunction(([x,y])=>{
      const ball=document.querySelector('[data-testid="rally-ball-core"]');
      return !!ball && (ball.getAttribute('cx')!==x || ball.getAttribute('cy')!==y);
    },paused,{timeout:3000});
    await screen(page,'candidate-resumed-match');
    await page.getByRole('button',{name:'Mute match sound',exact:true}).click();
    await page.getByRole('button',{name:'Unmute match sound',exact:true}).waitFor();
    await page.getByRole('button',{name:'Unmute match sound',exact:true}).click();
    await page.getByRole('button',{name:'Mute match sound',exact:true}).waitFor();
    report.candidateChecks.push('Live motion, pause/resume, sound toggle');
  } finally { await context.close(); }
}

try {
  if(baseline) await matched(baseline,'baseline',false);
  await matched(candidate,'candidate',true);
  if(baseline) {
    assert.deepEqual(report.matched.candidate.firstSet,report.matched.baseline.firstSet,'Matched first set: outcome, trace and rewards identical');
    assert.deepEqual(report.matched.candidate.afterInvestment,report.matched.baseline.afterInvestment,'Matched equipment investment: same progression');
  }
  await responsive(false);
  await responsive(true);
  await motion();
  assert.deepEqual(report.errors,[],'No page errors or failed HTTP assets');
  report.status='PASS';
} catch(e) {
  report.status='FAIL';
  report.failure=String(e.stack??e);
  throw e;
} finally {
  await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report,null,2));
  await browser.close();
}
