import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFileSync,writeFileSync,existsSync,statSync,mkdirSync,rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve,extname} from 'node:path';
import {createArchiveCareer} from '../src/experimental/v10g/sportFirst';
import {prepareDeltaMatch,lockDeltaTactic,settleDeltaMatch,improveDeltaAxis,effectiveAxes,advanceDelta,canPlayChampion} from '../src/experimental/w19/deltaEngine';
import {startHomeProgram} from '../src/experimental/v10c/development';
import {archivePurchaseAllowed,buyArchiveCase,equipArchiveModel} from '../src/experimental/bplus/archive';
import {careerVariant} from '../src/experimental/v8c/variant';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
const {chromium}=createRequire(resolve(process.env.PADEL_BROWSER_ROOT??'.','package.json'))('playwright');
const out=resolve(process.env.SLICE_OUT??'docs/evidence/bplus-vertical-slice/browser');mkdirSync(out,{recursive:true});
const serve=root=>createServer((q,r)=>{let f=resolve(root,'.'+new URL(q.url,'http://localhost').pathname);if(!f.startsWith(root+'/')||!existsSync(f)||!statSync(f).isFile())f=resolve(root,'index.html');r.setHeader('content-type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'})[extname(f)]??'application/octet-stream');r.end(readFileSync(f));});
const server=serve(resolve('dist')),controlServer=process.env.SLICE_CONTROL_DIST?serve(resolve(process.env.SLICE_CONTROL_DIST)):server;
await new Promise(r=>server.listen(0,'127.0.0.1',r));if(controlServer!==server)await new Promise(r=>controlServer.listen(0,'127.0.0.1',r));
const equipmentPilot=process.env.SLICE_EQUIPMENT==='1';
const canonical=equipmentPilot||process.env.SLICE_CANONICAL==='1';
const premium=canonical||process.env.SLICE_PREMIUM==='1';
const living=premium||process.env.SLICE_LIVING==='1';
const acceptance=living?'living':process.env.SLICE_ACCEPTANCE;
const base=equipmentPilot?'?sportfirst=bplus-sport-canonical-home':canonical?'?sportfirst=bplus-sport-premium-diorama':premium?'?sportfirst=bplus-sport-living-world':living?'?sportfirst=bplus-sport-art-acceptance':acceptance?'?sportfirst=bplus-sport-vertical-slice':'?sportfirst=bplus-sport-formative-vfx&vfx=H',slice=equipmentPilot?'?sportfirst=bplus-sport-premium-equipment':canonical?'?sportfirst=bplus-sport-canonical-home':premium?'?sportfirst=bplus-sport-premium-diorama':living?'?sportfirst=bplus-sport-living-world':acceptance==='candidate'?'?sportfirst=bplus-sport-art-acceptance':'?sportfirst=bplus-sport-vertical-slice',seed=1796800400000,fixture=createArchiveCareer(seed,'sport-stable');
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const native=s=>settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(s,false,'balanced',undefined,false,'Mia & Leo'),'balanced'),'balanced');
const win=native(fixture);assert.equal(hash(win.last.match.events),'476fef4efb3cb8f2f03f518e321f8b758294109edfa2f77db292530470f44919');assert.equal(win.last.match.winner,'player_pair');
let lossSeed,loss;
for(let i=1;i<300;i++){const s=createArchiveCareer(seed+i,'sport-stable'),r=native(s);if(r.last.match.winner==='opponent_pair'&&r.last.match.finalScore.gamesPlayer>0&&r.last.archiveReward==='career'){lossSeed=seed+i;loss=r;break;}}
assert.ok(loss);console.log('NATIVE',JSON.stringify({win:{cash:win.last.cashCents,xp:win.last.xp,archive:win.archive},lossSeed,loss:{cash:loss.last.cashCents,xp:loss.last.xp,score:loss.last.match.finalScore}}));
let duplicate;
if(acceptance==='candidate'||equipmentPilot&&process.env.SLICE_CASES?.includes('duplicate')){
 const request={kind:'sport'},axes=['power','agility','control'];let s=fixture;
 for(let i=0;i<180&&!duplicate;i++){
  const a=[...axes].sort((a,b)=>s.athlete.axes[a]-s.athlete.axes[b])[0];s=advanceDelta(startHomeProgram(s,a,true),s.clockMs+300000);s=improveDeltaAxis(s,a);
  const champion=canPlayChampion(s);s=settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(s,champion,'balanced',champion&&s.cleared===4?'glass':undefined),'balanced'),'balanced');
  if(archivePurchaseAllowed(s,1,request,s.archive.revision)){const n=buyArchiveCase(s,1,request,s.archive.revision);if(n.archive.cases.at(-1).draws[0].duplicate&&(!equipmentPilot||n.archive.cases.at(-1).draws[0].id==='1:shorts:common'))duplicate={before:s,after:n};else s=n;}
 }
 assert.ok(duplicate,'native duplicate fixture missing');
}
const b=await chromium.launch({executablePath:process.env.PADEL_CHROMIUM,headless:true});
const rows=[],errors=[];
const manifest=()=>writeFileSync(out+'/result.json',JSON.stringify({control:equipmentPilot?'0c893b4435ce91d0ff9b239325cc472085f33d8b':canonical?'4732ebe68763a3b2bc7de7ffb2a3f66c4bbc1ca4':premium?'877aa83ee45f2a83dd53a18e340fa655bcdace5f':living?'03a7409da8ef5492c50a2755b43f07da05ff129f':acceptance?'5ed6b4b814c327a311894cbcb991ed7f0a568cf0':'6876c89d2414a2a4f06637a967dfb2d12bf1508e',acceptance,seed,lossSeed,rows,errors},null,2));
const projection=s=>({cash:s.athlete.economy.cashCents,xp:s.xp,axes:s.athlete.axes,archive:s.archive,wins:s.wins,localWins:s.localWins,matchSeq:s.matchSeq,last:s.last,draft:s.draft});
async function run(cfg){
 const route=cfg.control?base:slice,key=careerVariant(route).key,other=careerVariant(cfg.control?slice:base).key,initial=cfg.duplicate?duplicate.before:createArchiveCareer(cfg.loss?lossSeed:seed,'sport-stable'),raw=serializeDelta(initial);
 const ctx=await b.newContext({viewport:{width:cfg.ru?320:393,height:852},deviceScaleFactor:equipmentPilot&&cfg.hidpi?3:1,isMobile:true,hasTouch:true,reducedMotion:cfg.ru?'reduce':'no-preference'});
 await ctx.addInitScript(({key,other,raw,ru,duplicate})=>{if(duplicate&&!localStorage.getItem(key))localStorage.setItem(key,raw);if(other!==key&&!localStorage.getItem(other))localStorage.setItem(other,raw);if(ru)document.addEventListener('DOMContentLoaded',()=>document.documentElement.style.fontSize='150%');},{key,other,raw,ru:cfg.ru??false,duplicate:cfg.duplicate??false});
 const p=await ctx.newPage();p.setDefaultTimeout(12000);p.on('pageerror',e=>errors.push(cfg.id+': '+e.message));
 await p.clock.setFixedTime(new Date(initial.clockMs));
 const url='http://127.0.0.1:'+(cfg.control?controlServer:server).address().port+'/delta/'+route+(cfg.ru?'&lang=ru':'');
 const read=async()=>deserializeDelta(await p.evaluate(k=>localStorage.getItem(k),key)??'');
 const wait=async(fn)=>{for(let i=0;i<100;i++){const s=await read();if(s&&fn(s))return s;await p.waitForTimeout(100);}throw Error(cfg.id+' state timeout '+(await p.locator('body').innerText()).slice(0,500));};
 const cdp=cfg.video&&!process.env.SLICE_NO_VIDEO?await ctx.newCDPSession(p):null,frames=[];
 if(cdp){cdp.on('Page.screencastFrame',({data,metadata,sessionId})=>{frames.push({data,t:metadata.timestamp});void cdp.send('Page.screencastFrameAck',{sessionId}).catch(()=>{});});await cdp.send('Page.startScreencast',{format:'jpeg',quality:85,maxWidth:393,maxHeight:852,everyNthFrame:2});}
 const shots=[],actions=[],contrast=[],itemProbes=[];
 const checkContrast=async(loc,label)=>{await loc.scrollIntoViewIfNeeded();await p.waitForTimeout(250);const measured=await loc.evaluate(el=>{
  const lum=x=>x.slice(0,3).map(v=>{const a=v/255;return a<=.04045?a/12.92:((a+.055)/1.055)**2.4;}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
  const rgb=x=>(x.match(/[\d.]+/g)||[]).map(Number);
  const marker=el.querySelector('.living-world-marker');
  const surface=marker&&getComputedStyle(marker).backgroundColor!=='rgba(0, 0, 0, 0)'?marker:el;
  const bg=rgb(getComputedStyle(surface).backgroundColor);
  const colors=[el,...el.querySelectorAll('span')].filter(e=>[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())).map(e=>{const color=rgb(getComputedStyle(e).color),a=lum(bg),b=lum(color);return {text:e.textContent.trim(),color:getComputedStyle(e).color,ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};});
  if(!colors.length&&el.getAttribute('aria-label')){const color=rgb(getComputedStyle(el).color),a=lum(bg),b=lum(color);colors.push({text:el.getAttribute('aria-label'),color:getComputedStyle(el).color,ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)});}
  return {background:getComputedStyle(surface).backgroundColor,colors,width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height};
 });contrast.push({label,...measured});console.log('CONTRAST',cfg.id,label,JSON.stringify(measured));if(acceptance==='candidate'||living&&!cfg.control){assert.ok(measured.colors.length);assert.ok(measured.colors.every(c=>c.ratio>=4.5),label+' contrast');assert.ok(measured.height>=44,label+' touch height');}await snap(label);};
let start=performance.now();
 const snap=async(name)=>{await p.waitForTimeout(150);const layout=await p.evaluate(()=>({overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth+1,width:document.documentElement.clientWidth,rootFont:getComputedStyle(document.documentElement).fontSize,scrollHeight:document.documentElement.scrollHeight}));await p.screenshot({path:out+'/'+cfg.id+'-'+name+'.png',animations:'disabled'});shots.push({name,...layout});assert.equal(layout.overflow,false,cfg.id+' '+name+' overflow');};
 const inspectItem=async(item,label)=>{
  if(!equipmentPilot)return;
  await item.scrollIntoViewIfNeeded();await item.evaluate(e=>e.decode());
  const measured=await item.evaluate(async e=>{
   const r=e.getBoundingClientRect(),url=e.currentSrc;
   const start=performance.now();await e.decode();const cachedDecodeMs=performance.now()-start;
   const intervals=[];let last=performance.now();for(let i=0;i<30;i++)await new Promise(resolve=>requestAnimationFrame(t=>{intervals.push(t-last);last=t;resolve()}));intervals.sort((a,b)=>a-b);
   const resource=performance.getEntriesByName(url).at(-1);
   return {id:e.getAttribute('data-model-id'),premium:e.getAttribute('data-premium-item'),path:new URL(url).pathname,width:r.width,height:r.height,naturalWidth:e.naturalWidth,naturalHeight:e.naturalHeight,dpr:devicePixelRatio,cachedDecodeMs,rafP95Ms:intervals[28],resourceDurationMs:resource?.duration??null,transferSize:resource?.transferSize??null};
  });
  assert.equal(measured.id,'1:shorts:common');assert.equal(measured.premium,cfg.control?null:'true');assert.ok(Math.abs(measured.width-measured.height)<.1);
  const expected=cfg.control?'/assets/living-world/backyard-rally-shorts.svg':'/assets/premium-equipment/backyard-rally-shorts-'+(cfg.hidpi?'512':'256')+'.png';
  assert.equal(measured.path,expected);
  const response=await ctx.request.get(new URL(expected,url).href);assert.equal(response.status(),200);const bytes=await response.body();measured.bytes=bytes.length;measured.sha256=createHash('sha256').update(bytes).digest('hex');
  if(!cfg.control)assert.equal(measured.sha256,cfg.hidpi?'226e18346f29c603eb82ae646e273b3022885195978d762d95acc41729f46100':'20195fda8e6145855803a28dac4438ab4dcf21e6a7370c9954be157a4dc4611b');
  assert.equal(await p.locator('[data-premium-item]:not([data-model-id="1:shorts:common"])').count(),0);
  itemProbes.push({label,...measured});console.log('ITEM',cfg.id,label,JSON.stringify(measured));
  await item.screenshot({path:out+'/'+cfg.id+'-item-'+label+'.png',animations:'disabled'});
 };
 const click=async(loc,label)=>{await loc.click();actions.push({label,tMs:Math.round(performance.now()-start)});};
 const text=(en,ru)=>cfg.ru?ru:en;
 try{
  await p.goto(url);await p.getByTestId('v10e-home-play').waitFor();await snap('home');
  if(living&&!cfg.duplicate){
   const initialState=(await read())??initial;assert.deepEqual(projection(initialState),projection(initial));
   const room=p.getByTestId('living-world-room');assert.equal(await room.count(),cfg.control&&!premium?0:1);
   if(!cfg.control){
    const img=room.getByTestId('living-world-room-art');assert.ok(await img.evaluate(e=>e.complete&&e.naturalWidth>0));
    if(cfg.context){
     for(const [id,label] of [['living-home-kit-anchor','room racket'],['living-home-desk-anchor','room review'],['v10c-train-anchor','room training']]){
      const btn=p.getByTestId(id);await checkContrast(btn,id);await click(btn,label);
      if(id==='living-home-kit-anchor'){await p.getByTestId('athlete-panel-gear').waitFor();await click(p.getByTestId('slice-nav-home'),'return Home');}
      else if(id==='living-home-desk-anchor'){await p.locator('#sunny-preparation').waitFor({state:'visible'});await snap('desk-access');}
      else{assert.ok(await p.locator('#v10c-home-training').evaluate(e=>e.open));await snap('train-access');}
      assert.deepEqual(projection((await read())??initial),projection(initialState));
      await p.evaluate(()=>scrollTo(0,0));
     }
    }
   }
  }

  if(cfg.duplicate){
   await click(p.getByTestId('slice-shop'),'open shop');const first=p.getByTestId('archive-shop').locator('details').first();if(!(await first.evaluate(e=>e.open)))await first.locator('summary').click();
   const old=await read(),buy=first.getByRole('button',{name:text('Buy & open Sport','Купить и открыть спортивный'),exact:true});await click(buy,'buy actual sport case');
   const bought=await wait(s=>s.archive.cases.length===old.archive.cases.length+1);assert.deepEqual(projection(bought),projection(duplicate.after));const receipt=p.getByTestId('archive-receipt');await receipt.waitFor();assert.match(await receipt.innerText(),cfg.ru?/Дубликат/:/Duplicate/);assert.equal(await receipt.getByTestId('archive-direct-equip').count(),0);assert.deepEqual(bought.archive.owned,old.archive.owned);await receipt.scrollIntoViewIfNeeded();await snap('duplicate');if(equipmentPilot){assert.equal(bought.archive.cases.at(-1).draws[0].id,'1:shorts:common');await inspectItem(receipt.locator('[data-model-id="1:shorts:common"]'),'duplicate');await receipt.screenshot({path:out+'/'+cfg.id+'-reward-card.png'});}
   await p.reload();await p.getByTestId('v10e-home-play').waitFor();assert.deepEqual(projection(await read()),projection(bought));
   if(other!==key)assert.equal(await p.evaluate(k=>localStorage.getItem(k),other),raw);
   rows.push({id:cfg.id,actions,shots,contrast,itemProbes,receipt:bought.archive.cases.at(-1),before:{ppHalf:old.archive.ppHalf,cash:old.athlete.economy.cashCents,owned:old.archive.owned.length},after:{ppHalf:bought.archive.ppHalf,cash:bought.athlete.economy.cashCents,owned:bought.archive.owned.length},seq:bought.matchSeq});console.log('PASS',cfg.id,JSON.stringify(rows.at(-1).receipt));manifest();return;
  }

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
  const settled=await wait(s=>s.matchSeq===1&&!s.draft);assert.deepEqual(projection(settled),projection(cfg.loss?loss:win));await p.getByTestId('delta-receipt').waitFor();await snap('result');
  if(living&&!cfg.loss){
   const reveal=p.getByTestId('archive-item-reveal'),item=reveal.locator('[data-model-id="1:shorts:common"]');assert.equal(await item.count(),1);
   assert.equal(await item.getAttribute('data-living-world-item'),cfg.control&&!premium?null:'true');
   if(!cfg.control)assert.ok(await item.evaluate(e=>e.complete&&e.naturalWidth>0));
   await inspectItem(item,'reward');
   const receipt=p.getByTestId('archive-receipt');await receipt.scrollIntoViewIfNeeded();await snap('reward-visible');
   await receipt.screenshot({path:out+'/'+cfg.id+'-reward-card.png',animations:'disabled'});
   if(!cfg.control){await checkContrast(p.getByTestId('archive-direct-equip'),'equip-cta');}
  }
if(acceptance)await checkContrast(p.getByTestId('post-match-next-step'),'next-cta');if(cdp)await p.waitForTimeout(1000);
  if(cfg.upgrade){
   await click(p.getByTestId('archive-direct-equip'),'equip earned shorts');const equipped=await wait(s=>s.archive.equipped.shorts==='1:shorts:common');assert.deepEqual(projection(equipped),projection(equipArchiveModel(win,'1:shorts:common',win.archive.revision)));await snap('equipped');
   await click(p.getByTestId('slice-develop'),'optional development');await p.getByTestId('athlete-panel-stats').waitFor();await snap('stats-before');await click(p.getByTestId('slice-upgrade-power'),'power +1');const grown=await wait(s=>s.athlete.axes.power===5);assert.deepEqual(projection(grown),projection(improveDeltaAxis(equipped,'power')));assert.equal(grown.xp,14);await snap('stats-after');
   await p.reload();await p.getByTestId('v10e-home-play').waitFor();assert.deepEqual(projection(await read()),projection(grown));await snap('reload');if(living){assert.equal(await p.getByTestId('living-world-room').count(),1);await snap('progressed-home');if(premium){const actor=p.getByTestId('living-world-room').getByTestId('masterclass-location-athlete');const layers=await actor.locator('[data-art-loadout]').evaluateAll(es=>es.map(e=>JSON.parse(e.getAttribute('data-art-loadout'))));assert.ok(layers.length>=1&&layers.every(x=>x.shorts==='1:shorts:common'));}}
   for(const [id,name] of [['athlete','athlete'],['career','career']]){await click(p.getByTestId('slice-nav-'+id),'access '+name);await snap(name);}
   await click(p.getByTestId('slice-nav-athlete'),'athlete sections');
   for(const v of ['gear','collection','talents','partner']){await click(p.getByTestId('athlete-view-'+v),'access '+v);await snap(v);if(acceptance&&v==='gear')await checkContrast(p.getByTestId('athlete-view-gear'),'selected-gear');if(living&&v==='gear'){const shorts=p.getByTestId('archive-slot-list').getByRole('button',{name:cfg.ru?/Шорты/:/Shorts/});await click(shorts,'inspect equipped shorts');const item=p.getByTestId('archive-slot-models').locator('[data-model-id="1:shorts:common"][data-living-world-item]');assert.equal(await item.count(),1);await item.scrollIntoViewIfNeeded();await inspectItem(item,'gear');await snap('gear-shorts');if(equipmentPilot){const slot=p.getByTestId('archive-slot-list').locator('[data-model-id="1:shorts:common"]');assert.equal(await slot.count(),1);await inspectItem(slot,'equipped-slot');}}if(living&&v==='collection'){assert.ok(await p.locator('[data-model-id="1:shorts:common"][data-living-world-item]').count()>0);await inspectItem(p.locator('[data-model-id="1:shorts:common"][data-living-world-item]').first(),'collection');await snap('collection-shorts');}}
   await click(p.getByTestId('slice-shop'),'shop');await snap('shop');
   await click(p.getByTestId('slice-nav-home'),'home');await click(p.getByTestId('v10e-home-play'),'next set');
   const next=await wait(s=>!!s.draft);assert.equal(next.draft.seq,2);assert.deepEqual(next.draft.archiveLoadout,{shorts:'1:shorts:common'});assert.equal(next.athlete.axes.power,5);await snap('next-match');
  }else if(!cfg.control){
   if(!cfg.loss&&!cfg.direct)await click(p.getByRole('button',{name:text('Keep current','Оставить текущую'),exact:true}),'keep current');
   const before=await read();assert.deepEqual(projection(before),projection(settled));
   if(cfg.practice){const btn=p.getByTestId('slice-free-practice');assert.ok(await btn.isEnabled());await click(btn,'activate free targeted practice');const practiced=await wait(s=>!!s.development.home);assert.deepEqual(practiced.development.home,startHomeProgram(before,practiced.development.home.axis,true).development.home);assert.deepEqual(projection(practiced),projection(before));assert.ok(await btn.isDisabled());await snap('practice-started');}

   if(cfg.replay){await click(p.getByRole('button',{name:text('Replay same set','Повторить сет'),exact:true}),'replay settled set');await p.getByTestId('rally-court').waitFor();await click(p.getByRole('button',{name:text('See result','Показать итог'),exact:true}),'review replay result');await p.getByTestId('v9a-already-earned').waitFor();assert.deepEqual(projection(await read()),projection(before));await snap('replay-no-reward');}
   await click(p.getByTestId('post-match-next-step'),'next eligible set');await p.getByTestId('rally-court').waitFor();
   const next=await wait(s=>!!s.draft);assert.equal(next.draft.seq,2);assert.deepEqual(next.draft.archiveLoadout,{});assert.equal(next.xp,settled.xp);await snap('next-match');
  }
  if(other!==key)assert.equal(await p.evaluate(k=>localStorage.getItem(k),other),raw);
  rows.push({id:cfg.id,actions,shots,contrast,itemProbes,receipt:{cash:settled.last.cashCents,xp:settled.last.xp,score:settled.last.match.finalScore,points:settled.last.match.events.length,archive:settled.archive,localWins:settled.localWins},final:projection(await read())});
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
 for(const c of [{id:'control-en',control:true},{id:'control-ru',control:true,ru:true},{id:'control-equip-en',control:true,upgrade:true},{id:'control-equip-ru',control:true,upgrade:true,ru:true},{id:'slice-hidpi-en',direct:true,hidpi:true},{id:'slice-equip-en',upgrade:true,video:true},{id:'slice-keep-en',replay:true},{id:'slice-direct-en',direct:true},{id:'slice-scale-en',direct:true,scale:true},{id:'slice-loss-en',loss:true},{id:'slice-equip-ru',upgrade:true,ru:true,context:living},{id:'slice-keep-ru',ru:true},{id:'slice-loss-ru',loss:true,ru:true},{id:'slice-practice-en',loss:true,practice:true},{id:'slice-practice-ru',loss:true,practice:true,ru:true},{id:'slice-duplicate-en',duplicate:true},{id:'slice-duplicate-ru',duplicate:true,ru:true}].filter(c=>(equipmentPilot||!['control-equip-en','control-equip-ru','slice-hidpi-en'].includes(c.id))&&(living||!['control-ru','slice-keep-ru'].includes(c.id))&&((!c.scale&&!c.practice&&!c.duplicate)||process.env.SLICE_CASES)&&(!process.env.SLICE_CASES||process.env.SLICE_CASES.split(',').includes(c.id))))await run(c);
 assert.deepEqual(errors,[]);
}finally{manifest();await b.close();server.close();if(controlServer!==server)controlServer.close();}
