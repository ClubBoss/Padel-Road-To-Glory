import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {mkdirSync,writeFileSync} from 'node:fs';
import {careerVariant} from '../src/experimental/v8c/variant';
import {createArchiveCareer} from '../src/experimental/v10g/sportFirst';
import {prepareDeltaMatch} from '../src/experimental/w19/deltaEngine';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
const {chromium}=createRequire(resolve(process.env.PADEL_BROWSER_ROOT??'.','package.json'))('playwright');
const quality=process.env.BPLUS_ART_QUALITY==='1';
const out=quality?'docs/evidence/bplus-art-quality/motion':'docs/evidence/bplus-art-slice/motion';mkdirSync(out,{recursive:true});
const root=process.env.SMOKE_URL??'http://127.0.0.1:4789',control=process.env.CONTROL_URL??root;
const b=await chromium.launch({executablePath:process.env.PADEL_CHROMIUM,headless:true});
const rows=[],errors=[],seed=1796800400000;
const base=createArchiveCareer(seed,'sport-stable');
const route=(kind)=>'?sportfirst=bplus-sport-'+(quality?(kind==='before'?'art-slice':'art-quality'):(kind==='before'?'final-ux':'art-slice'));
const stat=(values)=>{const sorted=[...values].sort((a,b)=>a-b);return {count:sorted.length,p50:sorted[Math.floor(sorted.length*.5)]??0,p95:sorted[Math.floor(sorted.length*.95)]??0,max:sorted.at(-1)??0};};
try {
 for(const kind of ['before','after'])for(const plan of ['balanced','net_pressure','patient_defense']){
  const state=prepareDeltaMatch(base,false,plan),match=state.draft.choices[plan],raw=serializeDelta(state),key=careerVariant(route(kind)).key;
  const ctx=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
  await ctx.addInitScript(({key,raw})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw);},{key,raw});
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));await p.clock.setFixedTime(new Date(state.clockMs));await p.goto((kind==='before'?control:root)+'/delta/'+route(kind));await p.getByTestId('rally-court').waitFor();
  await p.getByTestId('speed-1x').click();
  if(quality&&kind==='after'){const court=p.getByTestId('rally-court');await court.locator('[data-raster-court]').waitFor({state:'attached'});for(const a of await court.locator('[data-actor]').all())assert.ok(await a.locator('[data-raster-athlete]').count());}
  const observations=await p.evaluate(async()=>{
   const start=performance.now(),result=[];let prior=start;
   while(performance.now()-start<3200){
    const now=await new Promise(requestAnimationFrame),court=document.querySelector('[data-testid="rally-court"]'),ball=court?.querySelector('[data-testid="rally-ball-core"]'),shot=court?.querySelector('[data-shot]')?.getAttribute('data-shot');
    if(court&&ball&&shot)result.push({dt:now-prior,point:Number(court.getAttribute('data-playback-point')),step:Number(court.getAttribute('data-playback-stroke')),shot,x:Number(ball.getAttribute('cx')),y:Number(ball.getAttribute('cy')),actors:[...court.querySelectorAll('[data-actor]')].map(e=>({actor:e.getAttribute('data-actor'),role:e.getAttribute('data-role'),pose:e.querySelector('[data-pose]')?.getAttribute('data-pose'),position:e.style.transform}))});
    prior=now;
   }
   return result;
  });
  assert.ok(observations.length>=8,'actual animation frames absent');
  for(const v of observations){assert.equal(v.actors.length,4);const trace=match.events[v.point]?.rally?.strokes[v.step];assert.equal(v.shot,trace?.shot);assert.ok(v.actors.some(a=>a.actor===trace.pair+':'+trace.from.split('_')[0]&&a.role==='hitter'));assert.ok(Number.isFinite(v.x)&&Number.isFinite(v.y));}
  const changed=observations.some((v,i)=>i>0&&v.point===observations[i-1].point&&v.step===observations[i-1].step&&(Math.abs(v.x-observations[i-1].x)+Math.abs(v.y-observations[i-1].y))>.1);
  assert.ok(changed,'no intra-stroke motion');
  const label=kind+'-'+plan;
  const frames=[];
  for(let i=0;i<6;i++){
   const shot=await p.getByTestId('rally-court').evaluate(e=>({point:e.getAttribute('data-playback-point'),step:e.getAttribute('data-playback-stroke'),shot:e.querySelector('[data-shot]')?.getAttribute('data-shot')??null}));
   frames.push(shot);await p.screenshot({path:out+'/'+label+'-'+i+'.png'});await p.waitForTimeout(120);
  }
  const saved=deserializeDelta(await p.evaluate(k=>localStorage.getItem(k),key));assert.deepEqual(saved.draft,state.draft);
  const prefix=match.events.slice(0,match.events.findIndex(e=>e.scoreAfter.gamesPlayer+e.scoreAfter.gamesOpponent===2)+1);
  const evaluated=prefix.flatMap(e=>e.causalExchange?.net?.steps??[]);
  const player=evaluated.filter(e=>e.actor==='player_pair');
  const counts={evaluatedPoints:prefix.filter(e=>e.causalExchange?.net).length,totalPoints:prefix.length,netGains:player.filter(e=>!e.terminal&&e.before.net!=='player_pair'&&e.after.net==='player_pair').length,glassReturns:player.filter(e=>e.action==='glass_return'&&e.roll.success).length};
  let representative;
  if(kind==='after'||quality){
   const targetShot=plan==='net_pressure'?'smash':plan==='patient_defense'?'glass_return':'lob';
   const target=prefix.flatMap((e,point)=>e.causalExchange?.net?.steps.filter(z=>z.actor==='player_pair'&&z.action===targetShot&&z.strokeIndex!==null&&e.rally?.strokes[z.strokeIndex]?.shot===targetShot).map(z=>({point,step:z.strokeIndex,action:z.action,netBefore:z.before.net,netAfter:z.after.net}))??[]).find(z=>z.point>=2);
   assert.ok(target,plan+' has no native representative action in prefix');
   await p.reload();await p.getByTestId('rally-court').waitFor();await p.getByTestId('speed-1x').click();
   if((await p.getByTestId('match-play-pause').innerText())==='Pause')await p.getByTestId('match-play-pause').click();
   let point=Number(await p.getByTestId('rally-court').getAttribute('data-playback-point'));
   while(point<target.point){await p.getByRole('button',{name:'Next',exact:true}).click();point=Number(await p.getByTestId('rally-court').getAttribute('data-playback-point'));}
   assert.equal(point,target.point);
   let recorder, captures=[];
   if(quality&&plan==='net_pressure'&&process.env.PADEL_ART_VIDEO==='1'){
    recorder=await ctx.newCDPSession(p);
    recorder.on('Page.screencastFrame',({data,metadata,sessionId})=>{
     captures.push({data,time:metadata.timestamp});void recorder.send('Page.screencastFrameAck',{sessionId}).catch(()=>{});
    });
    await recorder.send('Page.startScreencast',{format:'jpeg',quality:90,maxWidth:393,maxHeight:852,everyNthFrame:1});
   }
   await p.getByTestId('match-play-pause').click();
   await p.waitForFunction(({point,step,action})=>{const c=document.querySelector('[data-testid="rally-court"]');const contact=c?.querySelector('[data-role="hitter"] .rally-contact');return Number(c?.getAttribute('data-playback-point'))===point&&Number(c?.getAttribute('data-playback-stroke'))===step&&c?.querySelector('[data-shot]')?.getAttribute('data-shot')===action&&(!contact||Number(getComputedStyle(contact).opacity)>.5);},target,{timeout:20000});
   await p.screenshot({path:out+'/'+label+'-representative.png'});
   if(recorder){
    await p.waitForTimeout(650);await recorder.send('Page.stopScreencast');await recorder.detach();
    const folder=out+'/'+label+'-recording';mkdirSync(folder,{recursive:true});
    const manifest=captures.map((f,i)=>{
     const name='frame-'+String(i).padStart(5,'0')+'.jpg';writeFileSync(folder+'/'+name,Buffer.from(f.data,'base64'));
     return {name,t:f.time};
    });
    assert.ok(manifest.length>8,'actual screencast frames absent');
    writeFileSync(folder+'/timestamps.json',JSON.stringify(manifest,null,2));
    writeFileSync(folder+'/concat.txt',manifest.map((f,i)=>"file '"+f.name+"'\nduration "+Math.max(.016,Math.min(1,(manifest[i+1]?.t??f.t+.04)-f.t)).toFixed(4)).join('\n')+"\nfile '"+manifest.at(-1).name+"'\n");
   }
   representative=target;
  }
  const row={kind,plan,representative,actualFrames:observations.length,frameMs:stat(observations.map(x=>x.dt)),observedShots:[...new Set(observations.map(v=>v.shot))],intraStrokeMotion:changed,exactRecordedShotAndHitter:true,exactDraft:true,firstTwoGames:counts,frames,samples:observations.filter((_,i)=>i%8===0)};
  rows.push(row);await ctx.close();console.log(label,JSON.stringify({frames:row.actualFrames,frameMs:row.frameMs,shots:row.observedShots}));
 }
 assert.deepEqual(errors,[]);
}finally{writeFileSync(out+'/result.json',JSON.stringify({rows,errors},null,2));await b.close();}
