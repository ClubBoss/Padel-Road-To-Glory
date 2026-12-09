import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFileSync,writeFileSync,existsSync,statSync,mkdirSync,rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve,extname} from 'node:path';
import {createArchiveCareer} from '../src/experimental/v10g/sportFirst';
import {prepareDeltaMatch,lockDeltaTactic,settleDeltaMatch,improveDeltaAxis,effectiveAxes} from '../src/experimental/w19/deltaEngine';
import {equipArchiveModel} from '../src/experimental/bplus/archive';
import {careerVariant} from '../src/experimental/v8c/variant';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
const {chromium}=createRequire(resolve(process.env.PADEL_BROWSER_ROOT??'.','package.json'))('playwright');
const out=resolve(process.env.SLICE_OUT??'docs/evidence/bplus-vertical-slice/browser');mkdirSync(out,{recursive:true});
const serve=root=>createServer((q,r)=>{let f=resolve(root,'.'+new URL(q.url,'http://localhost').pathname);if(!f.startsWith(root+'/')||!existsSync(f)||!statSync(f).isFile())f=resolve(root,'index.html');r.setHeader('content-type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'})[extname(f)]??'application/octet-stream');r.end(readFileSync(f));});
const server=serve(resolve('dist')),controlServer=process.env.SLICE_CONTROL_DIST?serve(resolve(process.env.SLICE_CONTROL_DIST)):server;
await new Promise(r=>server.listen(0,'127.0.0.1',r));if(controlServer!==server)await new Promise(r=>controlServer.listen(0,'127.0.0.1',r));
const base='?sportfirst=bplus-sport-formative-vfx&vfx=H',slice='?sportfirst=bplus-sport-vertical-slice',seed=1796800400000,fixture=createArchiveCareer(seed,'sport-stable');
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const native=s=>settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(s,false,'balanced',undefined,false,'Mia & Leo'),'balanced'),'balanced');
const win=native(fixture);assert.equal(hash(win.last.match.events),'476fef4efb3cb8f2f03f518e321f8b758294109edfa2f77db292530470f44919');assert.equal(win.last.match.winner,'player_pair');
let lossSeed,loss;
for(let i=1;i<300;i++){const s=createArchiveCareer(seed+i,'sport-stable'),r=native(s);if(r.last.match.winner==='opponent_pair'&&r.last.match.finalScore.gamesPlayer>0&&r.last.archiveReward==='career'){lossSeed=seed+i;loss=r;break;}}
assert.ok(loss);console.log('NATIVE',JSON.stringify({win:{cash:win.last.cashCents,xp:win.last.xp,archive:win.archive},lossSeed,loss:{cash:loss.last.cashCents,xp:loss.last.xp,score:loss.last.match.finalScore}}));
const b=await chromium.launch({executablePath:process.env.PADEL_CHROMIUM,headless:true});
const rows=[],errors=[];
const manifest=()=>writeFileSync(out+'/result.json',JSON.stringify({control:'6876c89d2414a2a4f06637a967dfb2d12bf1508e',seed,lossSeed,rows,errors},null,2));
const projection=s=>({cash:s.athlete.economy.cashCents,xp:s.xp,axes:s.athlete.axes,archive:s.archive,wins:s.wins,localWins:s.localWins,matchSeq:s.matchSeq,last:s.last,draft:s.draft});
async function run(cfg){
 const route=cfg.control?base:slice,key=careerVariant(route).key,other=careerVariant(cfg.control?slice:base).key,initial=createArchiveCareer(cfg.loss?lossSeed:seed,'sport-stable'),raw=serializeDelta(initial);
 const ctx=await b.newContext({viewport:{width:cfg.ru?320:393,height:852},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:cfg.ru?'reduce':'no-preference'});
 await ctx.addInitScript(({key,other,raw,ru})=>{if(!localStorage.getItem(other))localStorage.setItem(other,raw);if(ru)document.addEventListener('DOMContentLoaded',()=>document.documentElement.style.fontSize='150%');},{key,other,raw,ru:cfg.ru??false});
 const p=await ctx.newPage();p.setDefaultTimeout(12000);p.on('pageerror',e=>errors.push(cfg.id+': '+e.message));
 await p.clock.setFixedTime(new Date(initial.clockMs));
 const url='http://127.0.0.1:'+(cfg.control?controlServer:server).address().port+'/delta/'+route+(cfg.ru?'&lang=ru':'');
 const read=async()=>deserializeDelta(await p.evaluate(k=>localStorage.getItem(k),key)??'');
 const wait=async(fn)=>{for(let i=0;i<100;i++){const s=await read();if(s&&fn(s))return s;await p.waitForTimeout(100);}throw Error(cfg.id+' state timeout '+(await p.locator('body').innerText()).slice(0,500));};
 const cdp=cfg.video&&!process.env.SLICE_NO_VIDEO?await ctx.newCDPSession(p):null,frames=[];
 if(cdp){cdp.on('Page.screencastFrame',({data,metadata,sessionId})=>{frames.push({data,t:metadata.timestamp});void cdp.send('Page.screencastFrameAck',{sessionId}).catch(()=>{});});await cdp.send('Page.startScreencast',{format:'jpeg',quality:85,maxWidth:393,maxHeight:852,everyNthFrame:2});}
 const shots=[],actions=[];let start=performance.now();
 const snap=async(name)=>{await p.waitForTimeout(150);const layout=await p.evaluate(()=>({overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth+1,width:document.documentElement.clientWidth,rootFont:getComputedStyle(document.documentElement).fontSize,scrollHeight:document.documentElement.scrollHeight}));await p.screenshot({path:out+'/'+cfg.id+'-'+name+'.png',animations:'disabled'});shots.push({name,...layout});assert.equal(layout.overflow,false,cfg.id+' '+name+' overflow');};
 const click=async(loc,label)=>{await loc.click();actions.push({label,tMs:Math.round(performance.now()-start)});};
 const text=(en,ru)=>cfg.ru?ru:en;
 try{
  await p.goto(url);await p.getByTestId('v10e-home-play').waitFor();await snap('home');
  await click(p.getByTestId('v10e-home-play'),'start first set');await p.getByTestId('rally-court').waitFor();
  const draft=await wait(s=>!!s.draft);assert.equal(hash(draft.draft.choices.balanced.events),hash((cfg.loss?loss:win).last.match.events));assert.equal(await p.getByTestId('rally-court').getAttribute('data-spectacle-mode'),'H');assert.equal(await p.getByTestId('rally-court').locator('[data-actor]').count(),4);
  await snap('match');
  if(cfg.scale){
   const court=p.getByTestId('rally-court'),pause=p.getByTestId('match-play-pause');
   if((await pause.innerText()).trim()==='Pause')await pause.click();
   await p.getByTestId('speed-1x').click();await pause.click();
   await p.waitForFunction(()=>{const c=document.querySelector('[data-testid="rally-court"]');return c?.querySelector('[data-role="hitter"][data-rig-stage="strike"]')&&Number(c.getAttribute('data-motion-phase'))>=.18&&Number(c.getAttribute('data-motion-phase'))<=.24;},null,{timeout:45000});
   await pause.click();
   const measure=()=>court.evaluate(c=>{const a=c.querySelector('[data-role="hitter"]'),b=c.querySelector('[data-testid="rally-ball-core"]'),pose=a.querySelector('[data-pose]');const pt=c.createSVGPoint();pt.x=0;pt.y=0;const f=pt.matrixTransform(c.getScreenCTM().inverse().multiply(a.getScreenCTM()));const ball={x:Number(b.getAttribute('cx')),y:Number(b.getAttribute('cy'))};return {point:Number(c.getAttribute('data-playback-point')),stroke:Number(c.getAttribute('data-playback-stroke')),phase:Number(c.getAttribute('data-motion-phase')),ball,feet:{x:f.x,y:f.y},pose:(()=>{const z=pose.getBoundingClientRect();return {width:z.width,height:z.height};})(),actor:a.getAttribute('data-actor')};});
   const normal=await measure();await snap('scale-100');
   await court.evaluate(c=>{for(const g of c.querySelectorAll('[data-actor] > [data-pose]'))g.setAttribute('transform','scale(1.18)');});
   const enlarged=await measure();await snap('scale-118');
   await court.evaluate(c=>{for(const g of c.querySelectorAll('[data-actor] > [data-pose]'))g.removeAttribute('transform');});
   assert.deepEqual(normal.ball,enlarged.ball);assert.equal(normal.point,enlarged.point);assert.equal(normal.stroke,enlarged.stroke);
   writeFileSync(out+'/scale-probe.json',JSON.stringify({normal,enlarged,nominalBallAnchorScaleOffset:.18*Math.hypot(normal.ball.x-normal.feet.x,normal.ball.y-normal.feet.y),decision:'keep registered scale; frozen post-contact geometry probe, not contact-error measurement'},null,2));
  }
  if(cdp)await p.waitForTimeout(6000);
  await click(p.getByRole('button',{name:text('See result','Показать итог'),exact:true}),'see result');
  const change=p.getByTestId('tactical-changeover');if(await change.isVisible())await click(change.getByRole('button',{name:text('See result','Показать итог'),exact:true}),'keep balanced at changeover');
  const settled=await wait(s=>s.matchSeq===1&&!s.draft);assert.deepEqual(projection(settled),projection(cfg.loss?loss:win));await p.getByTestId('delta-receipt').waitFor();await snap('result');if(cdp)await p.waitForTimeout(1000);
  if(cfg.upgrade){
   await click(p.getByTestId('archive-direct-equip'),'equip earned shorts');const equipped=await wait(s=>s.archive.equipped.shorts==='1:shorts:common');assert.deepEqual(projection(equipped),projection(equipArchiveModel(win,'1:shorts:common',win.archive.revision)));await snap('equipped');
   await click(p.getByTestId('slice-develop'),'optional development');await p.getByTestId('athlete-panel-stats').waitFor();await snap('stats-before');await click(p.getByTestId('slice-upgrade-power'),'power +1');const grown=await wait(s=>s.athlete.axes.power===5);assert.deepEqual(projection(grown),projection(improveDeltaAxis(equipped,'power')));assert.equal(grown.xp,14);await snap('stats-after');
   await p.reload();await p.getByTestId('v10e-home-play').waitFor();assert.deepEqual(projection(await read()),projection(grown));await snap('reload');
   for(const [id,name] of [['athlete','athlete'],['career','career']]){await click(p.getByTestId('slice-nav-'+id),'access '+name);await snap(name);}
   await click(p.getByTestId('slice-nav-athlete'),'athlete sections');
   for(const v of ['gear','collection','talents','partner']){await click(p.getByTestId('athlete-view-'+v),'access '+v);await snap(v);}
   await click(p.getByTestId('slice-shop'),'shop');await snap('shop');
   await click(p.getByTestId('slice-nav-home'),'home');await click(p.getByTestId('v10e-home-play'),'next set');
   const next=await wait(s=>!!s.draft);assert.equal(next.draft.seq,2);assert.deepEqual(next.draft.archiveLoadout,{shorts:'1:shorts:common'});assert.equal(next.athlete.axes.power,5);await snap('next-match');
  }else if(!cfg.control){
   if(!cfg.loss&&!cfg.direct)await click(p.getByRole('button',{name:text('Keep current','Оставить текущую'),exact:true}),'keep current');
   const before=await read();assert.deepEqual(projection(before),projection(settled));
   if(cfg.replay){await click(p.getByRole('button',{name:text('Replay same set','Повторить сет'),exact:true}),'replay settled set');await p.getByTestId('rally-court').waitFor();await click(p.getByRole('button',{name:text('See result','Показать итог'),exact:true}),'review replay result');await p.getByTestId('v9a-already-earned').waitFor();assert.deepEqual(projection(await read()),projection(before));await snap('replay-no-reward');}
   await click(p.getByTestId('post-match-next-step'),'next eligible set');await p.getByTestId('rally-court').waitFor();
   const next=await wait(s=>!!s.draft);assert.equal(next.draft.seq,2);assert.deepEqual(next.draft.archiveLoadout,{});assert.equal(next.xp,settled.xp);await snap('next-match');
  }
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),other),raw);
  rows.push({id:cfg.id,actions,shots,receipt:{cash:settled.last.cashCents,xp:settled.last.xp,score:settled.last.match.finalScore,points:settled.last.match.events.length,archive:settled.archive,localWins:settled.localWins},final:projection(await read())});
  console.log('PASS',cfg.id,shots.length,'screens',actions.length,'actions');manifest();
 }finally{
 if(cdp){await cdp.send('Page.stopScreencast');await cdp.detach();const folder=out+'/'+cfg.id+'-frames';mkdirSync(folder,{recursive:true});
 for(const [i,f] of frames.entries())writeFileSync(folder+'/f'+String(i).padStart(5,'0')+'.jpg',Buffer.from(f.data,'base64'));
 if(frames.length>1){writeFileSync(folder+'/concat.txt',frames.map((f,i)=>"file 'f"+String(i).padStart(5,'0')+".jpg'\nduration "+Math.max(.016,Math.min(4,(frames[i+1]?.t??f.t+.04)-f.t)).toFixed(4)).join('\n')+"\nfile 'f"+String(frames.length-1).padStart(5,'0')+".jpg'\n");
 execFileSync(process.env.PADEL_FFMPEG??'ffmpeg',['-hide_banner','-loglevel','error','-y','-f','concat','-safe','0','-i',folder+'/concat.txt','-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2','-c:v','libx264','-pix_fmt','yuv420p',out+'/'+cfg.id+'.mp4']);}
 rmSync(folder,{recursive:true,force:true});}
 await ctx.close();}
}
try{
 for(const c of [{id:'control-en',control:true},{id:'slice-equip-en',upgrade:true,video:true},{id:'slice-keep-en',replay:true},{id:'slice-direct-en',direct:true},{id:'slice-scale-en',direct:true,scale:true},{id:'slice-loss-en',loss:true},{id:'slice-equip-ru',upgrade:true,ru:true},{id:'slice-loss-ru',loss:true,ru:true}].filter(c=>(!c.scale||process.env.SLICE_CASES)&&(!process.env.SLICE_CASES||process.env.SLICE_CASES.split(',').includes(c.id))))await run(c);
 assert.deepEqual(errors,[]);
}finally{manifest();await b.close();server.close();if(controlServer!==server)controlServer.close();}
