import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFileSync,existsSync,mkdirSync,writeFileSync,statSync,rmSync} from 'node:fs';
import {resolve,extname} from 'node:path';
import {execFileSync} from 'node:child_process';
import {deserializeDelta} from '../src/experimental/w19/deltaStorage';
import {rallyFlight,sampleRallyBall,recordedLobDepth} from '../src/ui/components/RallyCourt';
const {chromium}=createRequire(resolve(process.env.PADEL_BROWSER_ROOT??'.','package.json'))('playwright');
const root=resolve('dist'),out=resolve(process.env.MOTION_OUT??'docs/evidence/bplus-motion-rig/runtime');mkdirSync(out,{recursive:true});
const far=process.env.MOTION_FAR==='1';
const fixture=JSON.parse(readFileSync(process.env.MOTION_FIXTURES??'docs/evidence/bplus-motion-rig/source/fixtures.json','utf8')).fixtures[far?0:1];
const blender=process.env.MOTION_BLENDER==='1',route=blender?'bplus-sport-blender-motion':'bplus-sport-motion-rig';
const raw=fixture.raw,key=blender?'padel_road_to_glory_experiment_bplus_blender_motion_v1':'padel_road_to_glory_experiment_bplus_motion_rig_v1',oldKey='padel_road_to_glory_experiment_bplus_art_quality_v1';
const state=deserializeDelta(raw);assert.ok(state?.draft);
const match=state.draft.choices[fixture.plan];
const hash=createHash('sha256').update(JSON.stringify(match.events)).digest('hex');assert.equal(hash,fixture.sha);
const target=far?3:10,smashStep=far?5:3,strokes=match.events[target].rally.strokes;assert.equal(strokes[smashStep].shot,'smash');assert.equal(strokes[smashStep+1].shot,far?'lob':'glass_return');assert.equal(match.events[target].winningPair,'opponent_pair');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
const server=createServer((q,r)=>{let f=resolve(root,'.'+new URL(q.url,'http://localhost').pathname);if(!f.startsWith(root+'/')||!existsSync(f)||!statSync(f).isFile())f=resolve(root,'index.html');r.setHeader('content-type',mime[extname(f)]??'application/octet-stream');r.end(readFileSync(f));});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:process.env.PADEL_CHROMIUM,headless:true});
const rows=[],errors=[];
try{
for(const cfg of [{id:'393-1x',width:393,speed:1},{id:'393-4x',width:393,speed:4},{id:'320-reduced',width:320,speed:1,reduce:true},{id:'393-pause',width:393,speed:1,pause:true}].filter(c=>!process.env.MOTION_CASE||c.id===process.env.MOTION_CASE)){
const ctx=await browser.newContext({viewport:{width:cfg.width,height:852},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:cfg.reduce?'reduce':'no-preference'});
await ctx.addInitScript(({key,oldKey,raw})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw);localStorage.setItem(oldKey,raw);},{key,oldKey,raw});
const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);
await p.clock.setFixedTime(new Date(state.clockMs));
await p.goto('http://127.0.0.1:'+server.address().port+'/delta/?sportfirst='+route);const court=p.getByTestId('rally-court');await court.waitFor();
assert.equal(await court.getAttribute('data-motion-pilot'),'authentic-rig');
await p.getByTestId('speed-'+cfg.speed+'x').click();
const btn=p.getByTestId('match-play-pause');
if((await btn.innerText()).trim()==='Pause')await btn.click();
while(Number(await court.getAttribute('data-playback-point'))<target){await p.getByRole('button',{name:'Next',exact:true}).click();}
assert.equal(Number(await court.getAttribute('data-playback-point')),target);
assert.equal(await court.locator('[data-actor]').count(),4);
await court.locator('[data-raster-court]').waitFor({state:'attached'});
const cdp=await ctx.newCDPSession(p),frames=[];
cdp.on('Page.screencastFrame',({data,metadata,sessionId})=>{frames.push({data,t:metadata.timestamp});void cdp.send('Page.screencastFrameAck',{sessionId}).catch(()=>{});});
await cdp.send('Page.startScreencast',{format:'jpeg',quality:87,maxWidth:cfg.width,maxHeight:852,everyNthFrame:1});
await p.evaluate(({target,smashStep,pause})=>{
 window.__pilotRows=[];window.__pilotPause=null;
 const start=performance.now();let prior=start;
 const tick=t=>{
 const c=document.querySelector('[data-testid="rally-court"]'),b=c?.querySelector('[data-testid="rally-ball-core"]'),point=Number(c?.getAttribute('data-playback-point')),step=Number(c?.getAttribute('data-playback-stroke')),phase=Number(c?.getAttribute('data-motion-phase'));
 if(c&&b&&point===target&&c.getAttribute('data-motion-event-key')===point+':'+step){
 const rigs=[...c.querySelectorAll('[data-rig-stage]')].map(a=>{const g=a.querySelector('[data-rig-frame]'),m=g?.getScreenCTM(),bm=b.getScreenCTM();return {stage:a.getAttribute('data-rig-stage'),source:g?.getAttribute('data-rig-source'),actor:a.getAttribute('data-actor'),frame:Number(g?.getAttribute('data-rig-frame')),transform:a.style.transform,screen:m?[m.a,m.b,m.c,m.d,m.e,m.f]:null,ballScreen:bm?[bm.a*Number(b.getAttribute('cx'))+bm.c*Number(b.getAttribute('cy'))+bm.e,bm.b*Number(b.getAttribute('cx'))+bm.d*Number(b.getAttribute('cy'))+bm.f]:null,rows:[...g?.querySelectorAll('[data-rig-row]')??[]].map(l=>l.getAttribute('viewBox'))};});
 window.__pilotRows.push({t:t-start,dt:t-prior,point,step,phase,shot:c.querySelector('[data-shot]')?.getAttribute('data-shot'),x:Number(b.getAttribute('cx')),y:Number(b.getAttribute('cy')),actors:c.querySelectorAll('[data-actor]').length,hitter:c.querySelector('[data-role="hitter"]')?.getAttribute('data-actor'),rigs});
 if(pause&&step===smashStep&&phase>.32&&phase<.65&&!window.__pilotPause){const button=document.querySelector('[data-testid="match-play-pause"]');button.click();window.__pilotPause={phase,frame:rigs[0]?.frame,x:Number(b.getAttribute('cx')),y:Number(b.getAttribute('cy'))};setTimeout(()=>{const q=document.querySelector('[data-testid="rally-court"]'),ball=q?.querySelector('[data-testid="rally-ball-core"]');window.__pilotPause.after={phase:Number(q?.getAttribute('data-motion-phase')),frame:Number(q?.querySelector('[data-rig-frame]')?.getAttribute('data-rig-frame')),x:Number(ball?.getAttribute('cx')),y:Number(ball?.getAttribute('cy'))};button.click();},600);}
 }
 prior=t;
 if(point<=target&&t-start<16000)requestAnimationFrame(tick);
 };requestAnimationFrame(tick);
},{target,smashStep,pause:cfg.pause??false});
await btn.click();
await p.waitForFunction(t=>Number(document.querySelector('[data-testid="rally-court"]')?.getAttribute('data-playback-point'))>t,target,{timeout:18000});
await cdp.send('Page.stopScreencast');await cdp.detach();
const samples=await p.evaluate(()=>window.__pilotRows),pause=await p.evaluate(()=>window.__pilotPause);
assert.ok(samples.length>0);assert.ok(samples.every(s=>s.actors===4&&Number.isFinite(s.x)&&Number.isFinite(s.y)));
let ballError=0,traceChecks=0;
for(const s of samples){
 const stroke=strokes[s.step];assert.equal(s.shot,stroke.shot);assert.equal(s.hitter,stroke.pair+':'+stroke.from.split('_')[0]);
 const net=match.events[target].causalExchange.net,transition=[net.setup,...net.steps].find(x=>x.strokeIndex===s.step);
 const path=rallyFlight(stroke,strokes[s.step+1],recordedLobDepth(stroke,transition));
 const expected=sampleRallyBall(path,stroke,s.phase);ballError=Math.max(ballError,Math.hypot(expected.x-s.x,expected.y-s.y));traceChecks++;
}
assert.ok(ballError<.15,'ball path mismatch '+ballError);
const strike=samples.filter(s=>s.step===smashStep&&s.rigs.some(r=>r.stage==='strike'));
if(!cfg.reduce)assert.ok(strike.every(s=>s.rigs.filter(r=>r.stage==='strike').every(r=>r.source===(blender?'blender':'cutout'))));
const framesUsed=[...new Set(strike.flatMap(s=>s.rigs.map(r=>r.frame)))];
if(!cfg.reduce){assert.ok(framesUsed.length>=3);if(cfg.speed===1)assert.ok(framesUsed.includes(6),'registered contact frame missing');}
else assert.equal(samples.flatMap(s=>s.rigs).length,0);
if(cfg.pause){console.log('PAUSE',JSON.stringify(pause));assert.ok(pause?.after);assert.ok(Math.abs(pause.phase-pause.after.phase)<.0002);assert.ok(Math.abs(pause.x-pause.after.x)<.02);assert.ok(Math.abs(pause.y-pause.after.y)<.02);assert.equal(pause.frame,pause.after.frame);}
assert.equal(await p.evaluate(k=>localStorage.getItem(k),oldKey),raw);
const saved=deserializeDelta(await p.evaluate(k=>localStorage.getItem(k),key));assert.deepEqual(saved.draft,state.draft);
const folder=out+'/'+cfg.id;mkdirSync(folder,{recursive:true});
for(const [i,f] of frames.entries())writeFileSync(folder+'/f'+String(i).padStart(5,'0')+'.jpg',Buffer.from(f.data,'base64'));
if(frames.length>1){
writeFileSync(folder+'/concat.txt',frames.map((f,i)=>"file 'f"+String(i).padStart(5,'0')+".jpg'\nduration "+Math.max(.016,Math.min(1,(frames[i+1]?.t??f.t+.04)-f.t)).toFixed(4)).join('\n')+"\nfile 'f"+String(frames.length-1).padStart(5,'0')+".jpg'\n");
execFileSync(process.env.PADEL_FFMPEG??'ffmpeg',['-hide_banner','-loglevel','error','-y','-f','concat','-safe','0','-i',folder+'/concat.txt','-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2','-c:v','libx264','-pix_fmt','yuv420p',out+'/'+cfg.id+'.mp4']);
}
if(process.env.MOTION_KEEP_FRAMES!=='1')rmSync(folder,{recursive:true,force:true});
const dts=samples.map(s=>s.dt).sort((a,b)=>a-b);
writeFileSync(out+'/'+cfg.id+'-samples.json',JSON.stringify(samples));
const row={id:cfg.id,far,samples:samples.length,dtP50:dts[Math.floor(dts.length*.5)],dtP95:dts[Math.floor(dts.length*.95)],dtMax:dts.at(-1),traceChecks,ballError,framesUsed,stages:[...new Set(samples.flatMap(s=>s.rigs.map(r=>r.stage)))],pause,screencastFrames:frames.length,overflow:await p.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1)};
rows.push(row);console.log(JSON.stringify(row));await ctx.close();
}
assert.deepEqual(errors,[]);
}finally{writeFileSync(out+'/result.json',JSON.stringify({control:'e47b7320ed54f182d7bbdb084e54309001afed7d',fixtureSha:hash,route,target,smashStep,strokes,rows,errors},null,2));await browser.close();server.close();}
