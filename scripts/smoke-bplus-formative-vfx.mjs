import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFileSync,existsSync,mkdirSync,writeFileSync,statSync,rmSync} from 'node:fs';
import {resolve,extname} from 'node:path';
import {execFileSync} from 'node:child_process';
import {deserializeDelta,serializeDelta} from '../src/experimental/w19/deltaStorage';
import {lockDeltaTactic} from '../src/experimental/w19/deltaEngine';
import {rallyFlight,sampleRallyBall,recordedLobDepth,strokeDurationMs} from '../src/ui/components/RallyCourt';
import {spectacleSpec} from '../src/experimental/bplus/spectacle';
const {chromium}=createRequire(resolve(process.env.PADEL_BROWSER_ROOT??'.','package.json'))('playwright');
const root=resolve('dist'),out=resolve(process.env.VFX_OUT??'docs/evidence/bplus-formative-vfx/runtime');mkdirSync(out,{recursive:true});
const fixtureSet=JSON.parse(readFileSync('docs/evidence/bplus-formative-vfx/source/fixtures.json','utf8'));
const modes=(process.env.VFX_MODES??'A,B,C,D').split(',');
const cases=[
 {id:'normal',fixture:0,start:1,end:4,targets:[['deep-lob',1,3,.34],['glass',1,5,.34],['ordinary',2,2,.34],['returned-smash',3,5,.34],['returned-tail',3,5,.64]]},
 {id:'normal-long',fixture:0,start:1,end:7,targets:[['long-ordinary',2,2,.34],['long-smash',3,5,.34]]},
 {id:'recovery-winner',fixture:0,start:34,end:35,targets:[['near-returned-smash',34,4,.34],['recovery',34,5,.34],['winning-smash',34,6,.34],['winning-tail',34,6,.64]]},
 {id:'talent',fixture:1,start:14,end:15,targets:[['failed-pair-talent',14,4,.31]]},
 {id:'reduced',fixture:0,start:3,end:4,width:320,reduce:true,targets:[['reduced-smash',3,5,.62]]},
 {id:'accelerated',fixture:0,start:34,end:35,speed:4,targets:[['fast-smash',34,6,.34]]}
].filter(c=>!process.env.VFX_CASES?(!c.reduce&&!c.speed&&c.id!=='normal-long'):process.env.VFX_CASES.split(',').includes(c.id));
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
const server=createServer((q,r)=>{let f=resolve(root,'.'+new URL(q.url,'http://localhost').pathname);if(!f.startsWith(root+'/')||!existsSync(f)||!statSync(f).isFile())f=resolve(root,'index.html');r.setHeader('content-type',mime[extname(f)]??'application/octet-stream');r.end(readFileSync(f));});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:process.env.PADEL_CHROMIUM,headless:true});
const rows=[],errors=[];
const key='padel_road_to_glory_experiment_bplus_formative_vfx_v1',oldKey='padel_road_to_glory_experiment_bplus_motion_rig_v1';
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
try{
for(const mode of modes)for(const cfg of cases){
 const fixture=fixtureSet.fixtures[cfg.fixture], original=deserializeDelta(fixture.raw);assert.ok(original?.draft);
 // Lock the already recorded same-plan continuation using native API. No new events.
 const gate=original.draft.choices[fixture.plan].events.findIndex(e=>e.scoreAfter.gamesPlayer+e.scoreAfter.gamesOpponent===2)+1;
 const state=gate>0&&cfg.start>=gate?lockDeltaTactic(original,fixture.plan):original,raw=serializeDelta(state);
 assert.deepEqual(state.draft.choices,original.draft.choices);
 const match=state.draft.choices[fixture.plan],hash=sha(match.events);assert.equal(hash,fixture.sha);
 const width=cfg.width??393,speed=cfg.speed??1,id=mode+'-'+cfg.id;
 const ctx=await browser.newContext({viewport:{width,height:852},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:cfg.reduce?'reduce':'no-preference'});
 await ctx.addInitScript(({key,oldKey,raw,control})=>{localStorage.setItem(key,raw);localStorage.setItem(oldKey,control);},{key,oldKey,raw,control:fixture.raw});
 const p=await ctx.newPage();p.on('pageerror',e=>errors.push(id+': '+e.message));p.setDefaultTimeout(18000);
 await p.clock.setFixedTime(new Date(state.clockMs));
 await p.goto('http://127.0.0.1:'+server.address().port+'/delta/?sportfirst=bplus-sport-formative-vfx&vfx='+mode);
 const court=p.getByTestId('rally-court');await court.waitFor();
 assert.equal(await court.getAttribute('data-motion-pilot'),'authentic-rig');assert.equal(await court.getAttribute('data-spectacle-mode'),mode);
 const btn=p.getByTestId('match-play-pause');
 if((await btn.innerText()).trim()==='Pause')await btn.click();
 await p.getByTestId('speed-'+speed+'x').click();
 for(let i=0;i<=cfg.start;i++){
  const current=Number(await court.getAttribute('data-playback-point'));if(current===cfg.start)break;
  await p.getByRole('button',{name:'Next',exact:true}).click();
 }
 assert.equal(Number(await court.getAttribute('data-playback-point')),cfg.start);assert.equal(await court.locator('[data-actor]').count(),4);
 await court.getByTestId('masterclass-court-backdrop').waitFor({state:'attached'});
 const backdrop=await court.getByTestId('masterclass-court-backdrop').getAttribute('data-raster-court')??await court.getByTestId('masterclass-court-backdrop').getAttribute('data-masterclass-tier');
 const cdp=await ctx.newCDPSession(p),frames=[];
 cdp.on('Page.screencastFrame',({data,metadata,sessionId})=>{frames.push({data,t:metadata.timestamp});void cdp.send('Page.screencastFrameAck',{sessionId}).catch(()=>{});});
 await cdp.send('Page.startScreencast',{format:'jpeg',quality:87,maxWidth:width,maxHeight:852,everyNthFrame:2});
 const wall0=Date.now()/1000;const browserClock=await p.evaluate(()=>performance.now()/1000);const wall1=Date.now()/1000;const epochOffset=(wall0+wall1)/2-browserClock;
 await p.evaluate(({start,end})=>{
  window.__vfxRows=[];const t0=performance.now();let prior=t0;
  const tick=t=>{
   const c=document.querySelector('[data-testid="rally-court"]'),b=c?.querySelector('[data-testid="rally-ball-core"]'),fx=c?.querySelector('[data-testid="spectacle-layer"]'),point=Number(c?.getAttribute('data-playback-point')),step=Number(c?.getAttribute('data-playback-stroke')),phase=Number(c?.getAttribute('data-motion-phase'));
   if(c&&b&&fx&&point>=start&&point<end&&c.getAttribute('data-motion-event-key')===point+':'+step){
    const talent=fx.querySelector('[data-vfx-talent]');
    window.__vfxRows.push({t:t-t0,perf:t/1000,dt:t-prior,point,step,phase,shot:c.querySelector('[data-shot]')?.getAttribute('data-shot'),x:Number(b.getAttribute('cx')),y:Number(b.getAttribute('cy')),r:Number(b.getAttribute('r')),actors:c.querySelectorAll('[data-actor]').length,hitter:c.querySelector('[data-role="hitter"]')?.getAttribute('data-actor'),
     level:Number(fx.getAttribute('data-level')),kind:fx.getAttribute('data-kind'),active:fx.getAttribute('data-active')==='1',burst:fx.getAttribute('data-burst')==='1',aura:fx.getAttribute('data-aura')==='1',talent:fx.getAttribute('data-talent')==='1',talentMeta:talent?{id:talent.getAttribute('data-talent-id'),pair:talent.getAttribute('data-talent-pair'),success:talent.getAttribute('data-talent-success')==='true'}:null,
     coreTop:Boolean(b.closest('[data-testid="rally-ball"]')?.previousElementSibling===fx),
     visible:[...fx.querySelectorAll('[opacity]')].filter(el=>Number(el.getAttribute('opacity'))>.01).length,
     rigs:[...c.querySelectorAll('[data-rig-frame]')].map(g=>({frame:Number(g.getAttribute('data-rig-frame')),actor:g.closest('[data-actor]')?.getAttribute('data-actor')}))
    });
   }
   prior=t;if(point<end&&t-t0<55000)requestAnimationFrame(tick);
  };requestAnimationFrame(tick);
 },{start:cfg.start,end:cfg.end});
 await btn.click();
 await p.waitForFunction(end=>Number(document.querySelector('[data-testid="rally-court"]')?.getAttribute('data-playback-point'))>=end,cfg.end,{timeout:60000});
 await cdp.send('Page.stopScreencast');await cdp.detach();
 const samples=await p.evaluate(()=>window.__vfxRows);assert.ok(samples.length>0,id+' empty');assert.ok(samples.every(s=>s.actors===4&&s.coreTop&&Number.isFinite(s.x)&&Number.isFinite(s.y)),id+' core/actor integrity');
 let ballError=0,seen=new Set(),talents=new Set();
 const tally={ordinary:0,smash:0,'deep-lob':0,recovery:0,glass:0,talent:0};
 for(const s of samples){
  const event=match.events[s.point],strokes=event.rally.strokes,stroke=strokes[s.step],net=event.causalExchange?.net;
  const trans=net&&[net.setup,...net.steps].find(x=>x.strokeIndex===s.step);
  assert.equal(s.shot,stroke.shot);assert.equal(s.hitter,stroke.pair+':'+stroke.from.split('_')[0]);
  const expected=sampleRallyBall(rallyFlight(stroke,strokes[s.step+1],recordedLobDepth(stroke,trans)),stroke,s.phase);
  ballError=Math.max(ballError,Math.hypot(expected.x-s.x,expected.y-s.y));
  const spec=spectacleSpec(mode,stroke,trans,!!cfg.reduce);
  assert.equal(s.level,spec.level);assert.equal(s.kind,spec.kind);
  assert.deepEqual(s.talentMeta,spec.talent??null);
  if(s.talent){assert.ok(spec.talent&&spec.level>=2);assert.equal(s.aura,false);talents.add(s.point+':'+s.step);}
  if(cfg.reduce||mode==='A')assert.equal(s.visible,0,id+' unexpected optional VFX');
  const eventKey=s.point+':'+s.step;if(!seen.has(eventKey)){seen.add(eventKey);tally[s.kind]++;}
 }
 assert.ok(ballError<.15,id+' ball error '+ballError);
 const expectedKeys=match.events.slice(cfg.start,cfg.end).flatMap((e,i)=>e.rally.strokes.map((_,j)=>(i+cfg.start)+':'+j));
 assert.deepEqual([...seen],expectedKeys,id+' event coverage');
 const saved=deserializeDelta(await p.evaluate(k=>localStorage.getItem(k),key));assert.deepEqual(saved.draft,state.draft);
 assert.equal(await p.evaluate(k=>localStorage.getItem(k),oldKey),fixture.raw);
 const folder=out+'/'+id+'-frames';mkdirSync(folder,{recursive:true});
 for(const [i,f] of frames.entries())writeFileSync(folder+'/f'+String(i).padStart(5,'0')+'.jpg',Buffer.from(f.data,'base64'));
 assert.ok(frames.length>1);
 writeFileSync(folder+'/concat.txt',frames.map((f,i)=>"file 'f"+String(i).padStart(5,'0')+".jpg'\nduration "+Math.max(.016,Math.min(1,(frames[i+1]?.t??f.t+.04)-f.t)).toFixed(4)).join('\n')+"\nfile 'f"+String(frames.length-1).padStart(5,'0')+".jpg'\n");
 execFileSync(process.env.PADEL_FFMPEG??'ffmpeg',['-hide_banner','-loglevel','error','-y','-f','concat','-safe','0','-i',folder+'/concat.txt','-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2','-c:v','libx264','-pix_fmt','yuv420p',out+'/'+id+'.mp4']);
 // Timestamp-aligned CDP frame nearest the selected normalized sporting phase.
 const images=[];
 for(const [name,point,step,phase] of cfg.targets){
  const s=samples.filter(s=>s.point===point&&s.step===step).sort((a,b)=>Math.abs(a.phase-phase)-Math.abs(b.phase-phase))[0];
  if(!s)continue;
  const f=frames.reduce((a,b)=>Math.abs(b.t-(epochOffset+s.perf))<Math.abs(a.t-(epochOffset+s.perf))?b:a);
  const distanceMs=Math.abs(f.t-(epochOffset+s.perf))*1000;
  writeFileSync(out+'/'+mode+'-'+name+'.jpg',Buffer.from(f.data,'base64'));
  images.push({name,phase:s.phase,targetPhase:phase,frameTimeOffsetMs:distanceMs,point,step});
 }
 rmSync(folder,{recursive:true,force:true});
 const dts=samples.map(s=>s.dt).sort((a,b)=>a-b);
 const effect=samples.filter(s=>s.visible>0);
 const row={mode,case:cfg.id,fixtureSha:hash,backdrop,pointRange:[cfg.start,cfg.end],width,speed,reduced:!!cfg.reduce,samples:samples.length,strokes:seen.size,tally,coverageHash:sha([...seen]),ballError,
   dtP50:dts[Math.floor(dts.length*.5)],dtP95:dts[Math.floor(dts.length*.95)],dtMax:dts.at(-1),durationMs:samples.at(-1).t-samples[0].t,
   effectFraction:effect.length/samples.length,burstFraction:samples.filter(s=>s.burst).length/samples.length,auraFraction:samples.filter(s=>s.aura).length/samples.length,maxVisible:Math.max(...samples.map(s=>s.visible)),talentEvents:[...talents],images,videoFrames:frames.length,overflow:await p.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1)};
 assert.equal(row.overflow,false);
 writeFileSync(out+'/'+id+'-samples.json',JSON.stringify(samples));rows.push(row);console.log(JSON.stringify(row));
 writeFileSync(out+'/result-'+modes.join('')+'.json',JSON.stringify({base:'6a569a8cc0203ca61145772da4f7f682a0f27dd5',modes,cases:cases.map(c=>c.id),rows,errors},null,2));
 await ctx.close();
}
assert.deepEqual(errors,[]);
}finally{await browser.close();server.close();}
