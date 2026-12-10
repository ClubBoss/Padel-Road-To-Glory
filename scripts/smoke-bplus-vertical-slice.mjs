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
const hybridPilot=process.env.SLICE_HYBRID==='1';
const athletePilot=hybridPilot||process.env.SLICE_ATHLETE==='1';
const kitPilot=athletePilot||process.env.SLICE_KIT==='1';
const shoesPilot=kitPilot||process.env.SLICE_SHOES==='1';
const identityPilot=shoesPilot||process.env.SLICE_IDENTITY==='1';
const racketPilot=identityPilot||process.env.SLICE_RACKET==='1';
const equipmentPilot=racketPilot||process.env.SLICE_EQUIPMENT==='1';
const canonical=equipmentPilot||process.env.SLICE_CANONICAL==='1';
const premium=canonical||process.env.SLICE_PREMIUM==='1';
const living=premium||process.env.SLICE_LIVING==='1';
const acceptance=living?'living':process.env.SLICE_ACCEPTANCE;
const base=hybridPilot?'?sportfirst=bplus-sport-athlete-identity':athletePilot?'?sportfirst=bplus-sport-representative-kit':kitPilot?'?sportfirst=bplus-sport-shoes-art':shoesPilot?'?sportfirst=bplus-sport-collection-identity':identityPilot?'?sportfirst=bplus-sport-premium-racket':racketPilot?'?sportfirst=bplus-sport-premium-equipment':equipmentPilot?'?sportfirst=bplus-sport-canonical-home':canonical?'?sportfirst=bplus-sport-premium-diorama':premium?'?sportfirst=bplus-sport-living-world':living?'?sportfirst=bplus-sport-art-acceptance':acceptance?'?sportfirst=bplus-sport-vertical-slice':'?sportfirst=bplus-sport-formative-vfx&vfx=H',slice=hybridPilot?'?sportfirst=bplus-sport-hybrid-art':athletePilot?'?sportfirst=bplus-sport-athlete-identity':kitPilot?'?sportfirst=bplus-sport-representative-kit':shoesPilot?'?sportfirst=bplus-sport-shoes-art':identityPilot?'?sportfirst=bplus-sport-collection-identity':racketPilot?'?sportfirst=bplus-sport-premium-racket':equipmentPilot?'?sportfirst=bplus-sport-premium-equipment':canonical?'?sportfirst=bplus-sport-canonical-home':premium?'?sportfirst=bplus-sport-premium-diorama':living?'?sportfirst=bplus-sport-living-world':acceptance==='candidate'?'?sportfirst=bplus-sport-art-acceptance':'?sportfirst=bplus-sport-vertical-slice',seed=1796800400000,fixture=createArchiveCareer(seed,'sport-stable');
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
let racketFixture;const hybridRacketFixtures={};
if(racketPilot){
 const request={kind:'sport'},axes=['power','agility','control'];let s=createArchiveCareer(seed+4,'sport-stable');
 for(let i=0;i<10;i++){
  const a=[...axes].sort((a,b)=>s.athlete.axes[a]-s.athlete.axes[b])[0];s=advanceDelta(startHomeProgram(s,a,true),s.clockMs+300000);s=improveDeltaAxis(s,a);
  const champion=canPlayChampion(s);s=settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(s,champion,'balanced',champion&&s.cleared===4?'glass':undefined),'balanced'),'balanced');
  if(archivePurchaseAllowed(s,1,request,s.archive.revision)){
   if(i===9){if(hybridPilot){const only=buyArchiveCase(s,1,request,s.archive.revision);assert.equal(only.archive.cases.at(-1).draws[0].id,'1:racket:common');assert.deepEqual(s.archive.equipped,{});hybridRacketFixtures['1:racket:common']={before:s,after:only,tier:1};}for(const id of ['1:shorts:common','1:overgrip:common'])s=equipArchiveModel(s,id,s.archive.revision);const n=buyArchiveCase(s,1,request,s.archive.revision);assert.equal(n.archive.cases.at(-1).draws[0].id,'1:racket:common');assert.equal(n.archive.cases.at(-1).draws[0].duplicate,false);assert.ok(!s.archive.owned.includes('1:racket:common'));racketFixture={before:s,after:n};}
   else s=buyArchiveCase(s,1,request,s.archive.revision);
  }
 }
 assert.ok(racketFixture);console.log('RACKET FIXTURE',JSON.stringify({seed:seed+4,seq:racketFixture.before.matchSeq,owned:racketFixture.before.archive.owned,equipped:racketFixture.before.archive.equipped,receipt:racketFixture.after.archive.cases.at(-1)}));
}
const identityFixtures={};
const identityAssets=identityPilot?JSON.parse(readFileSync('docs/evidence/bplus-collection-identity/asset-register.json')):{};
const shoesAssets=shoesPilot?JSON.parse(readFileSync('docs/evidence/bplus-shoes-art/asset-register.json')):null;
const kitAssets=kitPilot?JSON.parse(readFileSync('docs/evidence/bplus-representative-kit/asset-register.json')):{};
const slugs={'1:jersey:common':'backyard-rally-jersey','1:overgrip:common':'backyard-rally-overgrip','1:wristband:common':'backyard-rally-wristband','1:shoes:common':'backyard-rally-shoes','1:racket:common':'backyard-rally-racket','1:racket:epic':'backyard-pro-racket','2:racket:common':'northglass-rally-racket'};
if(identityPilot){
 for(const [id,offset,sets,target] of [['1:racket:epic',11,34,1],['2:racket:common',34,36,2],...(shoesPilot?[['1:shoes:common',5,18,1]]:[]),...(kitPilot?[['1:jersey:common',29,11,1],['1:overgrip:common',69,16,1],['1:wristband:common',17,12,1]]:[])]){
  const request={kind:'sport'},axes=['power','agility','control'];let s=createArchiveCareer(seed+offset,'sport-stable');
  for(let i=0;i<sets;i++){
   const a=[...axes].sort((a,b)=>s.athlete.axes[a]-s.athlete.axes[b])[0];s=advanceDelta(startHomeProgram(s,a,true),s.clockMs+300000);s=improveDeltaAxis(s,a);
   const champion=canPlayChampion(s);s=settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(s,champion,'balanced',champion&&s.cleared===4?'glass':undefined),'balanced'),'balanced');
   for(const tier of [1,2]){
    if(!archivePurchaseAllowed(s,tier,request,s.archive.revision))continue;
    if(i===sets-1&&tier===target){
     if(hybridPilot&&id==='2:racket:common'){const only=buyArchiveCase(s,tier,request,s.archive.revision);assert.equal(only.archive.cases.at(-1).draws[0].id,id);assert.deepEqual(s.archive.equipped,{});hybridRacketFixtures[id]={before:s,after:only,tier};}
     for(const equipped of (id in kitAssets?['racket','shorts','shoes','jersey','overgrip','wristband'].filter(slot=>!id.includes(':'+slot+':')).map(slot=>'1:'+slot+':common'):['1:shorts:common','1:overgrip:common','1:racket:common']))s=equipArchiveModel(s,equipped,s.archive.revision);
     const n=buyArchiveCase(s,tier,request,s.archive.revision);assert.equal(n.archive.cases.at(-1).draws[0].id,id);assert.equal(n.archive.cases.at(-1).draws[0].duplicate,false);assert.ok(!s.archive.owned.includes(id));identityFixtures[id]={before:s,after:n,tier};break;
    }
    s=buyArchiveCase(s,tier,request,s.archive.revision);
   }
  }
  assert.ok(identityFixtures[id]);console.log('IDENTITY FIXTURE',id,JSON.stringify({seed:seed+offset,seq:sets,receipt:identityFixtures[id].after.archive.cases.at(-1),equipped:identityFixtures[id].before.archive.equipped}));
 }
}
const b=await chromium.launch({executablePath:process.env.PADEL_CHROMIUM,headless:true});
const rows=[],errors=[];
const manifest=()=>writeFileSync(out+'/result.json',JSON.stringify({control:hybridPilot?'359a9f07536886abe011e40505194fefef6fdbe1':athletePilot?'1dc081ede5d5d38c40e5f9a29b869cbde33bbc88':kitPilot?'31e5a352f995e19364a7171a2c1afa0a9cd85c1d':shoesPilot?'f1931b45e9505589632f4a6487ec8262fe913b80':identityPilot?'c1dd3f730670165acf39556153068bdeefa2fd8c':racketPilot?'0a07bf6030af49263d05425872796dcc7282494c':equipmentPilot?'0c893b4435ce91d0ff9b239325cc472085f33d8b':canonical?'4732ebe68763a3b2bc7de7ffb2a3f66c4bbc1ca4':premium?'877aa83ee45f2a83dd53a18e340fa655bcdace5f':living?'03a7409da8ef5492c50a2755b43f07da05ff129f':acceptance?'5ed6b4b814c327a311894cbcb991ed7f0a568cf0':'6876c89d2414a2a4f06637a967dfb2d12bf1508e',acceptance,seed,lossSeed,rows,errors},null,2));
const projection=s=>({cash:s.athlete.economy.cashCents,xp:s.xp,axes:s.athlete.axes,archive:s.archive,wins:s.wins,localWins:s.localWins,matchSeq:s.matchSeq,last:s.last,draft:s.draft});
async function run(cfg){
 const route=cfg.hybridA?base:cfg.hybridC?slice+'&court=C':cfg.control?base:slice,key=careerVariant(route).key,other=careerVariant(cfg.control?slice:base).key,activeFixture=cfg.racketOnly?hybridRacketFixtures[cfg.identity]:cfg.identity?identityFixtures[cfg.identity]:racketFixture,initial=cfg.racket?activeFixture.before:cfg.duplicate?duplicate.before:createArchiveCareer(cfg.loss?lossSeed:seed,'sport-stable'),raw=serializeDelta(initial);
 const ctx=await b.newContext({viewport:{width:cfg.ru?320:393,height:852},deviceScaleFactor:equipmentPilot&&cfg.hidpi?3:1,isMobile:true,hasTouch:true,reducedMotion:cfg.ru?'reduce':'no-preference'});
 await ctx.addInitScript(({key,other,raw,ru,duplicate})=>{if(duplicate&&!localStorage.getItem(key))localStorage.setItem(key,raw);if(other!==key&&!localStorage.getItem(other))localStorage.setItem(other,raw);if(ru)document.addEventListener('DOMContentLoaded',()=>document.documentElement.style.fontSize='150%');},{key,other,raw,ru:cfg.ru??false,duplicate:cfg.duplicate||cfg.racket||false});
 const p=await ctx.newPage();const hybridRequests=[];if(hybridPilot)p.on('requestfinished',req=>{if(req.url().includes('/assets/hybrid-art/'))hybridRequests.push({path:new URL(req.url()).pathname,responseMs:req.timing().responseEnd});});const identityRequests=[];if(identityPilot)p.on('requestfinished',req=>{if(/\/assets\/premium-equipment\/(backyard-pro-racket|northglass-rally-racket|backyard-rally-racket-a30|backyard-rally-shoes|backyard-rally-jersey|backyard-rally-overgrip|backyard-rally-wristband)-/.test(req.url()))identityRequests.push(req.url());});const racketRequests=[];if(cfg.racket)p.on('requestfinished',req=>{if(req.url().includes('/assets/premium-equipment/'+(cfg.identity?slugs[cfg.identity]:'backyard-rally-racket')+'-')){const timing=req.timing();racketRequests.push({path:new URL(req.url()).pathname,responseMs:timing.responseEnd});}});p.setDefaultTimeout(12000);p.on('pageerror',e=>errors.push(cfg.id+': '+e.message));
 await p.clock.setFixedTime(new Date(initial.clockMs));
 const url='http://127.0.0.1:'+((cfg.control||cfg.hybridA)?controlServer:server).address().port+'/delta/'+route+(cfg.ru?'&lang=ru':'');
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
  assert.equal(measured.id,'1:shorts:common');assert.equal(measured.premium,cfg.control&&!racketPilot?null:'true');assert.ok(Math.abs(measured.width-measured.height)<.1);
  const expected=cfg.control&&!racketPilot?'/assets/living-world/backyard-rally-shorts.svg':'/assets/premium-equipment/backyard-rally-shorts-'+(cfg.hidpi?'512':'256')+'.png';
  assert.equal(measured.path,expected);
  const response=await ctx.request.get(new URL(expected,url).href);assert.equal(response.status(),200);const bytes=await response.body();measured.bytes=bytes.length;measured.sha256=createHash('sha256').update(bytes).digest('hex');
  if(!cfg.control||racketPilot)assert.equal(measured.sha256,cfg.hidpi?'226e18346f29c603eb82ae646e273b3022885195978d762d95acc41729f46100':'20195fda8e6145855803a28dac4438ab4dcf21e6a7370c9954be157a4dc4611b');
  assert.equal(await p.locator('[data-premium-item]:not([data-model-id="1:shorts:common"]):not([data-model-id="1:racket:common"])').count(),0);
  itemProbes.push({label,...measured});console.log('ITEM',cfg.id,label,JSON.stringify(measured));
  await item.screenshot({path:out+'/'+cfg.id+'-item-'+label+'.png',animations:'disabled'});
 };
 const click=async(loc,label)=>{await loc.click();actions.push({label,tMs:Math.round(performance.now()-start)});};
 const text=(en,ru)=>cfg.ru?ru:en;
 try{
  await p.goto(url);await p.getByTestId('v10e-home-play').waitFor();await snap('home');if(identityPilot)assert.equal(identityRequests.length,0,'no premium racket preloading at Home');
  if(living&&!cfg.duplicate&&!cfg.racket){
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

  if(cfg.racketOnly){
   const id=cfg.identity,expectedModel=cfg.keep?'starter:racket':id;
   assert.deepEqual(projection(await read()),projection(initial));assert.deepEqual(initial.archive.equipped,{});
   assert.equal(hybridRequests.length,0,'no hybrid art preloading on Home');
   await click(p.getByTestId('slice-shop'),'open shop');
   const first=p.getByTestId('archive-shop').locator('details').nth(activeFixture.tier-1);
   if(!(await first.evaluate(e=>e.open)))await first.locator('summary').click();
   await click(first.getByRole('button',{name:text('Buy & open Sport','Купить и открыть спортивный'),exact:true}),'native Sport Case');
   const bought=await wait(s=>s.archive.cases.length===initial.archive.cases.length+1);assert.deepEqual(projection(bought),projection(activeFixture.after));
   assert.equal(bought.archive.cases.at(-1).draws[0].id,id);assert.equal(bought.archive.cases.at(-1).draws[0].duplicate,false);
   const receipt=p.getByTestId('archive-receipt');await receipt.waitFor();assert.equal(await receipt.locator('[data-model-id="'+id+'"][data-premium-item]').count(),1);await receipt.scrollIntoViewIfNeeded();await snap('reward');
   const expected=cfg.keep?bought:equipArchiveModel(bought,id,bought.archive.revision);
   await click(cfg.keep?receipt.getByRole('button',{name:'Keep current',exact:true}):receipt.getByTestId('archive-direct-equip'),cfg.keep?'keep current':'equip exact model');
   await wait(s=>s.archive.equipped.racket===expected.archive.equipped.racket);assert.deepEqual(projection(await read()),projection(expected));await snap('decision');
   await p.reload();await p.getByTestId('v10e-home-play').waitFor();assert.deepEqual(projection(await read()),projection(expected));await snap('reload');
   await click(p.getByTestId('v10e-home-play'),'next native set');
   const court=p.getByTestId('rally-court');await court.waitFor();const draft=await wait(s=>!!s.draft);assert.deepEqual(draft.draft.archiveLoadout,expected.archive.equipped);
   const observe=async(label)=>{
    await p.waitForFunction(model=>[...document.querySelectorAll('[data-testid=rally-court] [data-player=true] [data-hybrid-racket]')].some(e=>e.getAttribute('data-hybrid-racket')===model&&Number(getComputedStyle(e).opacity)>.5),expectedModel,{timeout:30000});
    const layer=court.locator('[data-player=true] [data-hybrid-racket="'+expectedModel+'"]').first();
    const frames=await court.locator('[data-player=true] [data-hybrid-racket="'+expectedModel+'"]').evaluateAll(es=>es.map(e=>({id:e.getAttribute('data-hybrid-racket'),loadout:JSON.parse(e.getAttribute('data-art-loadout')),pose:e.getAttribute('data-hybrid-pose'),image:e.querySelector('[data-hybrid-grip] image')?.getAttribute('href')})));
    assert.ok(frames.length);for(const f of frames){assert.deepEqual(f.loadout,expected.archive.equipped);assert.equal(f.image,'/assets/hybrid-art/racket-'+(cfg.keep?'starter':id==='1:racket:common'?'backyard':'northglass')+'.png');}
    assert.equal(await layer.count(),1);await court.screenshot({path:out+'/'+cfg.id+'-'+label+'.png'});return frames;
   };
   const layers=await observe('court-equipped');
   await p.reload();await p.getByTestId('v10e-home-play').or(court).first().waitFor();assert.deepEqual(projection(await read()),projection(draft));if(!(await court.isVisible()))await click(p.getByTestId('v10e-home-play'),'resume saved draft');await court.waitFor();
   const restored=await observe('court-restored');
   const nativeResult=settleDeltaMatch(lockDeltaTactic(draft,'balanced'),'balanced');
   await click(p.getByRole('button',{name:'See result',exact:true}),'settle actual set');
   const change=p.getByTestId('tactical-changeover');if(await change.isVisible())await click(change.getByRole('button',{name:'See result',exact:true}),'keep balanced at changeover');
   const settled=await wait(s=>s.matchSeq===draft.draft.seq&&!s.draft);assert.deepEqual(projection(settled),projection(nativeResult));await snap('settled');
   await click(p.getByRole('button',{name:'Replay same set',exact:true}),'replay');await court.waitFor();await click(p.getByRole('button',{name:'See result',exact:true}),'historical result');await p.getByTestId('v9a-already-earned').waitFor();assert.deepEqual(projection(await read()),projection(settled));await snap('replay');
   if(other!==key)assert.equal(await p.evaluate(k=>localStorage.getItem(k),other),raw);
   rows.push({id:cfg.id,actions,shots,contrast,itemProbes,receipt:bought.archive.cases.at(-1),before:projection(initial),after:projection(expected),final:projection(settled),traceSha256:hash(draft.draft.choices.balanced.events),layers,restored,hybridRequests});
   manifest();console.log('PASS',cfg.id,expectedModel,JSON.stringify(layers));return;
  }
  if(cfg.racket){
   const id=cfg.identity??'1:racket:common',targetSlot=cfg.kit?cfg.identity.split(':')[1]:cfg.shoes?'shoes':'racket',sel='[data-model-id="'+id+'"]';
   const assertShorts=async()=>{const el=p.locator('[data-model-id="1:shorts:common"][data-premium-item]').first();assert.ok(await el.count());await el.evaluate(e=>e.decode());assert.ok((await el.getAttribute('src')).includes('backyard-rally-shorts-256'));};
   const inspectRacket=async(item,label)=>{
    await item.scrollIntoViewIfNeeded();const measured=await item.evaluate(async e=>{const r=e.getBoundingClientRect();let result={tag:e.tagName,width:r.width,height:r.height,dpr:devicePixelRatio,id:e.getAttribute('data-model-id'),path:null,cachedDecodeMs:null};if(e instanceof HTMLImageElement){await e.decode();const t=performance.now();await e.decode();result.cachedDecodeMs=performance.now()-t;result.path=new URL(e.currentSrc).pathname;}const times=[];let last=performance.now();for(let i=0;i<30;i++)await new Promise(resolve=>requestAnimationFrame(t=>{times.push(t-last);last=t;resolve()}));times.sort((a,b)=>a-b);return {...result,rafP95Ms:times[28]};});
    assert.equal(measured.id,id);assert.ok(Math.abs(measured.width-measured.height)<.1);
    if(cfg.control&&!athletePilot&&(cfg.kit||cfg.shoes&&!kitPilot||!shoesPilot&&(!identityPilot||id!=='1:racket:common')))assert.equal(measured.tag.toLowerCase(),'svg');else{
     const hd=cfg.hidpi,variant=cfg.kit?kitAssets[id].derivatives.find(v=>v.size[0]===(hd?512:256)):cfg.shoes?shoesAssets.derivatives.find(v=>v.size[0]===(hd?512:256)):identityPilot&&(!cfg.control||shoesPilot)?identityAssets[id].variants.find(v=>v.angle===30&&v.size===(hd?512:256)):null;
     const expectedPath=variant?(cfg.kit||cfg.shoes?'/assets/premium-equipment/'+variant.filename:'/'+variant.path.replace(/^public\//,'')):'/assets/premium-equipment/backyard-rally-racket-'+(hd?'512':'256')+'.png';
     assert.equal(measured.path,expectedPath);const resp=await ctx.request.get(new URL(measured.path,url).href);assert.equal(resp.status(),200);const bytes=await resp.body();measured.bytes=bytes.length;measured.sha256=createHash('sha256').update(bytes).digest('hex');assert.equal(measured.sha256,variant?variant.sha256:hd?'45390003a6ffc5d6e6faac4829a0fa825f084d38c54e27d610c9545bbb443af7':'3adfed2cdb1bd292e14d13522e98461a2ded8b4bd5dbb6647313c060e9f54020');
    }
    const premiumIds=await p.locator('[data-premium-item]').evaluateAll(es=>es.map(e=>e.getAttribute('data-model-id')));
    assert.ok(premiumIds.every(x=>['1:shorts:common','1:racket:common',...(identityPilot?['1:racket:epic','2:racket:common']:[]),...(shoesPilot&&(!cfg.control||kitPilot)?['1:shoes:common']:[]),...(kitPilot&&(!cfg.control||athletePilot)?Object.keys(kitAssets):[])].includes(x)));
    itemProbes.push({label,...measured});await item.screenshot({path:out+'/'+cfg.id+'-item-'+label+'.png'});console.log('RACKET ITEM',cfg.id,label,JSON.stringify(measured));
   };
   const optical=async(item,card,label)=>{
    if(!identityPilot||cfg.kit||cfg.shoes||cfg.control||!process.env.SLICE_OPTICAL)return;
    const original=await item.evaluate(e=>({src:e.getAttribute('src'),srcset:e.getAttribute('srcset')}));
    for(const angle of [0,30,45]){
     const v=identityAssets[id].variants.find(v=>v.angle===angle&&v.size===(cfg.hidpi?512:256));
     const data='data:image/png;base64,'+readFileSync(v.path).toString('base64');
     await item.evaluate(async(e,data)=>{e.removeAttribute('srcset');e.src=data;await e.decode();},data);
     await card.screenshot({path:out+'/'+cfg.id+'-'+label+'-a'+angle+'.png'});
    }
    await item.evaluate(async(e,o)=>{e.src=o.src;e.setAttribute('srcset',o.srcset);await e.decode();},original);
   };
   const portraits=[],identityLayout=[];
   const measureIdentity=async(loc,name)=>{if(!athletePilot)return;await loc.waitFor({state:'visible'});const data=await loc.evaluate(el=>{const r=el.getBoundingClientRect(),button=el.querySelector('[data-testid=archive-direct-equip]'),br=button?.getBoundingClientRect();return {width:r.width,height:r.height,buttonOffset:br?br.top-r.top:null,buttonHeight:br?.height??null};});identityLayout.push({name,...data});};
   const captureAthlete=async(loc,name,state)=>{
    await loc.waitFor({state:'visible'});
    const hero=loc.locator('[data-raster-athlete][data-art-loadout]').first();await hero.waitFor({state:'attached'});
    const actual=await hero.evaluate(e=>({loadout:JSON.parse(e.getAttribute('data-art-loadout')),pose:e.getAttribute('data-masterclass-pose'),layers:e.getAttribute('data-raster-layers'),width:e.ownerSVGElement.getBoundingClientRect().width,height:e.ownerSVGElement.getBoundingClientRect().height}));
    assert.deepEqual(actual.loadout,state.archive.equipped);
    assert.deepEqual(actual.layers.split(','),['jersey','shorts','shoes','racket','overgrip','wristband'].filter(slot=>Boolean(state.archive.equipped[slot])));
    await loc.screenshot({path:out+'/'+cfg.id+'-identity-'+name+'.png',animations:'disabled'});
    portraits.push({name,...actual});await measureIdentity(loc,name);
   };
   if(cfg.kit&&targetSlot==='jersey'){
    await captureAthlete(p.getByTestId('masterclass-location-athlete'),'home-before',initial);
    await click(p.getByTestId('slice-nav-athlete'),'inspect current Alex');
    await click(p.getByTestId('athlete-view-gear'),'gear before');
    await captureAthlete(p.getByTestId('athlete-overview'),'gear-before',initial);
    await click(p.getByTestId('slice-nav-home'),'return Home');
   }
   assert.deepEqual(projection(await read()),projection(initial));
   assert.equal(await p.locator(sel).count(),0);assert.equal(racketRequests.length,0);
   await click(p.getByTestId('slice-shop'),'open shop');
   const first=p.getByTestId('archive-shop').locator('details').nth((activeFixture.tier??1)-1);if(!(await first.evaluate(e=>e.open)))await first.locator('summary').click();
   await click(first.getByRole('button',{name:text('Buy & open Sport','Купить и открыть спортивный'),exact:true}),'native Sport Case');
   const bought=await wait(s=>s.archive.cases.length===initial.archive.cases.length+1);assert.deepEqual(projection(bought),projection(activeFixture.after));assert.ok(bought.archive.owned.includes(id));
   const receipt=p.getByTestId('archive-receipt');await receipt.waitFor();if(cfg.identity){const comparison=await receipt.getByTestId('archive-item-comparison').innerText();for(const value of (cfg.kit?({'jersey':['0 → 0 (0)','0 → 0.35 (+0.35)','0 → 0.15 (+0.15)'],'overgrip':['0 → 0.2 (+0.2)','0 → 0 (0)','0 → 0.65 (+0.65)'],'wristband':['0 → 0 (0)','0 → 0 (0)','0 → 0.35 (+0.35)']}[targetSlot]):cfg.shoes?['0 → 0 (0)','0 → 1 (+1)','0 → 0.25 (+0.25)']:['0.9 → 1.44 (+0.54)','0.25 → 0.4 (+0.15)','0.85 → 1.36 (+0.51)']))assert.ok(comparison.includes(value),comparison);}
   await inspectRacket(receipt.locator(sel),'reward');if(!cfg.control)assert.ok(racketRequests.length>0);await receipt.scrollIntoViewIfNeeded();await receipt.screenshot({path:out+'/'+cfg.id+'-reward-card.png'});await snap('reward');if(cfg.kit&&targetSlot==='jersey')await measureIdentity(receipt,'receipt-before');if(cfg.kit&&targetSlot==='jersey'&&(!cfg.control||athletePilot)){await captureAthlete(receipt.getByTestId('kit-identity-receipt'),'reward-before',bought);await checkContrast(receipt.getByTestId('archive-direct-equip'),'jersey-equip-control');await checkContrast(receipt.getByRole('button',{name:text('Keep current','Оставить текущую'),exact:true}),'jersey-keep-control');}await optical(receipt.locator(sel),receipt,'reward');
   const expected=cfg.keep?bought:equipArchiveModel(bought,id,bought.archive.revision);
   if(cfg.keep)await click(receipt.getByRole('button',{name:text('Keep current','Оставить текущую'),exact:true}),'keep current');else await click(receipt.getByTestId('archive-direct-equip'),'equip racket');
   await wait(s=>s.archive.equipped[targetSlot]===expected.archive.equipped[targetSlot]);assert.deepEqual(projection(await read()),projection(expected));await snap('decision');if(cfg.kit&&targetSlot==='jersey')await measureIdentity(receipt,'receipt-after');if(cfg.keep&&(cfg.kit||cfg.shoes))assert.match(await receipt.innerText(),cfg.ru?/Текущая экипировка сохранена/:/Current equipment kept/);if(cfg.kit&&targetSlot==='jersey'){await receipt.screenshot({path:out+'/'+cfg.id+'-decision-card.png'});if(!cfg.control||athletePilot)await captureAthlete(receipt.getByTestId('kit-identity-receipt'),'reward-after',expected);await click(p.getByTestId('slice-nav-home'),'see equipped Alex at Home');await captureAthlete(p.getByTestId('masterclass-location-athlete'),'home-after',expected);}
   await p.reload();await p.getByTestId('v10e-home-play').waitFor();assert.deepEqual(projection(await read()),projection(expected));await snap('reload');if(cfg.kit&&targetSlot==='jersey')await captureAthlete(p.getByTestId('masterclass-location-athlete'),'home-reload',expected);
   await click(p.getByTestId('slice-nav-athlete'),'athlete');await click(p.getByTestId('athlete-view-gear'),'gear');await assertShorts();if(cfg.kit&&targetSlot==='jersey'){await captureAthlete(p.getByTestId('athlete-overview'),'gear-after',expected);if(athletePilot&&!cfg.control){const overview=p.getByTestId('athlete-overview');assert.match(await overview.innerText(),new RegExp(Object.values(expected.archive.equipped).filter(Boolean).length+'/6'));assert.equal(await overview.getByTestId('identity-axis-summary').locator('div').count(),3);}const ids=await p.getByTestId('archive-slot-list').locator('[data-model-id]').evaluateAll(es=>es.map(e=>e.getAttribute('data-model-id')));assert.equal(ids.length,6);assert.equal(new Set(ids).size,6);assert.ok(ids.includes(cfg.keep?'starter:jersey':id));}
   const slot=p.getByTestId('archive-slot-list').getByRole('button',{name:cfg.kit?({jersey:cfg.ru?/Футболка/:/Jersey/,overgrip:cfg.ru?/Обмотка/:/Overgrip/,wristband:cfg.ru?/Напульсник/:/Wristband/}[targetSlot]):cfg.shoes?(cfg.ru?/Кроссовки/:/Shoes/):(cfg.ru?/Ракетка/:/Racket/)});await click(slot,'racket slot');if(cfg.identity&&!cfg.shoes&&!cfg.kit){const previous=p.getByTestId('archive-slot-models').locator('[data-model="1:racket:common"] [data-model-id="1:racket:common"]');await previous.evaluate(e=>e.decode());assert.ok((await previous.getAttribute('src')).includes(cfg.control&&!shoesPilot?'backyard-rally-racket-256':'backyard-rally-racket-a30-256'));}
   const model=p.getByTestId('archive-slot-models').locator('[data-model="'+id+'"]');if(cfg.shoes)assert.equal((await p.getByTestId('archive-slot-models').locator('[data-model="2:shoes:common"] [data-model-id="2:shoes:common"]').evaluate(e=>e.tagName)).toLowerCase(),'svg');await inspectRacket(model.locator(sel),'gear');await model.scrollIntoViewIfNeeded();await snap('gear');await model.screenshot({path:out+'/'+cfg.id+'-gear-card.png'});if(!cfg.keep)await inspectRacket(slot.locator(sel),'equipped-slot');await optical(model.locator(sel),model,'gear');
   await click(p.getByTestId('athlete-view-collection'),'collection');await p.getByLabel(text('Collection tier','Уровень предметов коллекции')).selectOption('0');await assertShorts();
   const row=p.locator('li').filter({hasText:cfg.kit?({jersey:cfg.ru?/Задний двор.*Ралли.*Футболка/:/Backyard.*Rally.*Jersey/,overgrip:cfg.ru?/Задний двор.*Ралли.*Обмотка/:/Backyard.*Rally.*Overgrip/,wristband:cfg.ru?/Задний двор.*Ралли.*Напульсник/:/Backyard.*Rally.*Wristband/}[targetSlot]):cfg.shoes?(cfg.ru?/Задний двор.*Ралли.*Кроссовки/:/Backyard.*Rally.*Shoes/):cfg.identity==='1:racket:epic'?(cfg.ru?/Задний двор.*Про.*Ракетка/:/Backyard.*Pro.*Racket/):cfg.identity==='2:racket:common'?(cfg.ru?/Северное стекло.*Ралли.*Ракетка/:/Northglass.*Rally.*Racket/):cfg.ru?/Задний двор.*Ралли.*Ракетка/:/Backyard.*Rally.*Racket/}).last();
   if(!cfg.control||identityPilot&&id==='1:racket:common'||shoesPilot&&!cfg.shoes&&!cfg.kit||kitPilot&&cfg.shoes||athletePilot){await inspectRacket(p.locator(sel).first(),'collection');await p.locator(sel).first().locator('..').screenshot({path:out+'/'+cfg.id+'-collection-card.png'});}else{assert.equal(await p.locator(sel).count(),0);await row.scrollIntoViewIfNeeded();await row.screenshot({path:out+'/'+cfg.id+'-collection-card.png'});}
   await snap('collection');
   await click(p.getByTestId('slice-nav-home'),'home');await click(p.getByTestId('v10e-home-play'),'next native set');await p.getByTestId('rally-court').waitFor();const next=await wait(s=>!!s.draft);assert.equal(next.draft.seq,initial.matchSeq+1);assert.deepEqual(next.draft.archiveLoadout,expected.archive.equipped);assert.equal(next.draft.archiveLoadout.overgrip,cfg.kit&&targetSlot==='overgrip'&&cfg.keep?undefined:'1:overgrip:common');assert.equal(next.draft.archiveLoadout.shorts,'1:shorts:common');assert.equal(next.draft.archiveLoadout[targetSlot],cfg.keep?initial.archive.equipped[targetSlot]:id);if(cfg.shoes||cfg.kit)assert.equal(next.draft.archiveLoadout.racket,'1:racket:common');assert.equal(await p.getByTestId('rally-court').getAttribute('data-spectacle-mode'),'H');assert.equal(await p.getByTestId('rally-court').locator('[data-actor]').count(),4);await snap('next-match');if(cfg.kit&&targetSlot==='jersey')await p.getByTestId('rally-court').screenshot({path:out+'/'+cfg.id+'-identity-court.png'});
   await p.reload();await p.getByTestId('v10e-home-play').or(p.getByTestId('rally-court')).first().waitFor();assert.deepEqual(projection(await read()),projection(next));if(!(await p.getByTestId('rally-court').isVisible()))await click(p.getByTestId('v10e-home-play'),'resume saved set');await p.getByTestId('rally-court').waitFor();assert.deepEqual(projection(await read()),projection(next));await snap('resume');
   // RasterAthlete's base row already contains starter equipment. data-raster-layers
   // describes only the independent archive recolor masks, not every visible object.
   const heroRaster=p.getByTestId('rally-court').locator('[data-player="true"] [data-raster-athlete][data-art-loadout]');
   await heroRaster.first().waitFor({state:'attached'});
   const athleteLayers=await heroRaster.evaluateAll(es=>es.map(e=>({
    loadout:JSON.parse(e.getAttribute('data-art-loadout')),
    layers:e.getAttribute('data-raster-layers'),
    base:[...e.querySelectorAll(':scope > svg')].filter(v=>!v.querySelector('image')?.hasAttribute('filter')).map(v=>({viewBox:v.getAttribute('viewBox'),href:v.querySelector('image')?.getAttribute('href')}))
   })));
   const expectedLayers=cfg.kit?['jersey','shorts','shoes','racket','overgrip','wristband'].filter(slot=>Boolean(expected.archive.equipped[slot])):['shorts',...(cfg.shoes&&!cfg.keep?['shoes']:[]),...(cfg.shoes||!cfg.keep||initial.archive.equipped.racket?['racket']:[]),'overgrip'];
   assert.ok(athleteLayers.length,'controlled raster athlete must be mounted');
   for(const entry of athleteLayers){
    assert.deepEqual(entry.loadout,expected.archive.equipped,'restored athlete loadout');
    assert.deepEqual(entry.layers.split(','),expectedLayers,'exact archive recolor layers: '+cfg.id);
    assert.equal(entry.base.length,1,'one unfiltered base pose with starter equipment');
    assert.match(entry.base[0].viewBox,/^\d+ 0 128 128$/);
    assert.ok(['/assets/art-quality/athlete-atlas.png','/assets/motion-rig/smash-atlas.png'].includes(entry.base[0].href),'registered base atlas');
   }
   console.log('RASTER CONTRACT',cfg.id,JSON.stringify({expectedLoadout:expected.archive.equipped,expectedLayers,actual:athleteLayers}));
   let replayProof;
   if(cfg.racketReplay){
    const nativeResult=settleDeltaMatch(lockDeltaTactic(next,'balanced'),'balanced');
    await click(p.getByRole('button',{name:text('See result','Показать итог'),exact:true}),'settle equipped racket match');
    const change=p.getByTestId('tactical-changeover');if(await change.isVisible())await click(change.getByRole('button',{name:text('See result','Показать итог'),exact:true}),'keep balanced at changeover');
    const settled=await wait(s=>s.matchSeq===next.draft.seq&&!s.draft);assert.deepEqual(projection(settled),projection(nativeResult));await p.getByTestId('delta-receipt').waitFor();await snap('settled');
    await click(p.getByRole('button',{name:text('Replay same set','Повторить сет'),exact:true}),'replay racket match');
    await p.getByTestId('rally-court').waitFor();await click(p.getByRole('button',{name:text('See result','Показать итог'),exact:true}),'review historical result');await p.getByTestId('v9a-already-earned').waitFor();assert.deepEqual(projection(await read()),projection(settled));await snap('replay-no-reward');
    replayProof={settled:projection(settled),noDuplicateReward:true};
   }
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),other),raw);
   rows.push({id:cfg.id,actions,shots,contrast,itemProbes,receipt:bought.archive.cases.at(-1),before:projection(initial),after:projection(expected),final:projection(next),athleteLayers,racketRequests,portraits,identityLayout,replayProof,traceSha256:hash(next.draft.choices.balanced.events)});manifest();console.log('PASS',cfg.id,'trace',rows.at(-1).traceSha256);return;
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
  if(cfg.hybridContact){
   const court=p.getByTestId('rally-court'),pause=p.getByTestId('match-play-pause');
   await p.getByTestId('speed-1x').click();
   const targets=[['backhand',1,1,.24,.68],['lob',1,2,.24,.68],['glass-rebound',1,4,.76,.96],['glass-return',1,5,.24,.68],['forehand',2,1,.24,.68],['overhead',3,5,.24,.68]],observations=[];
   for(const [label,point,step,lo,hi] of targets){
    const stroke=draft.draft.choices.balanced.events[point].rally.strokes[step];
    await p.waitForFunction(({point,step,lo})=>{const c=document.querySelector('[data-testid=rally-court]');return c&&Number(c.getAttribute('data-playback-point'))===point&&Number(c.getAttribute('data-playback-stroke'))===step&&Number(c.getAttribute('data-motion-phase'))>=lo;},{point,step,lo},{timeout:45000});
    await pause.click();
    const proof=await court.evaluate(c=>{const hitter=c.querySelector('[data-role=hitter]'),b=c.querySelector('[data-testid=rally-ball-core]');const active=[...hitter.querySelectorAll('[data-hybrid-identity]')].find(n=>Number(getComputedStyle(n).opacity)>.5);return {point:+c.getAttribute('data-playback-point'),step:+c.getAttribute('data-playback-stroke'),phase:+c.getAttribute('data-motion-phase'),shot:c.querySelector('[data-shot]')?.getAttribute('data-shot'),ball:[+b.getAttribute('cx'),+b.getAttribute('cy')],hitter:hitter.getAttribute('data-actor'),source:active?.getAttribute('data-hybrid-identity')??'PR76',registered:active?.getAttribute('data-hybrid-contact')??null};});
    assert.equal(proof.point,point);assert.equal(proof.step,step);assert.equal(proof.shot,stroke.shot);assert.ok(proof.phase>=lo&&proof.phase<=hi,label+': '+proof.phase);
    observations.push({label,...proof,stroke});await snap('contact-'+label);await pause.click();
   }
   writeFileSync(out+'/'+cfg.id+'-contact.json',JSON.stringify(observations,null,2));
   console.log('CONTACT',JSON.stringify(observations));
  }
  if(cfg.hybridReduced){
   const court=p.getByTestId('rally-court');await p.waitForFunction(()=>document.querySelector('[data-testid=rally-court]')?.getAttribute('data-motion-phase')==='0.6200');
   const proof=await court.evaluate(c=>{const ball=c.querySelector('[data-testid=rally-ball-core]');return {point:c.getAttribute('data-playback-point'),step:c.getAttribute('data-playback-stroke'),phase:c.getAttribute('data-motion-phase'),ball:[ball.getAttribute('cx'),ball.getAttribute('cy')],actors:[...c.querySelectorAll('[data-actor]')].map(a=>({id:a.getAttribute('data-actor'),feet:a.style.transform})),effects:c.querySelector('[data-testid=spectacle-layer]')?.getAttribute('data-active'),mode:c.getAttribute('data-hybrid-court'),plate:c.querySelector('[data-raster-court] image')?.getAttribute('href')};});
   assert.equal(proof.effects,'0');assert.equal(proof.mode,cfg.hybridA?null:cfg.hybridC?'C':'B');assert.equal(proof.actors.length,4);
   await snap('matched-reduced');writeFileSync(out+'/'+cfg.id+'-matched.json',JSON.stringify(proof));
  }
  let hybridPlayback;
  if(cfg.hybridEvidence){
   const court=p.getByTestId('rally-court');
   await p.getByTestId('speed-1x').click();
   await p.waitForFunction(()=>document.querySelector('[data-testid=rally-court]')?.getAttribute('data-playback-point')==='0');
   const frames=await court.evaluate(async c=>{
    const start=performance.now();let last=start;const frames=[],intervals=[];
    const read=()=>{const m=c.getScreenCTM(),core=c.querySelector('[data-testid=rally-ball-core]'),hitter=c.querySelector('[data-role=hitter]'),active=[...c.querySelectorAll('[data-actor]')].map(a=>{const f=[...a.querySelectorAll('[data-hybrid-identity]')].find(n=>Number(getComputedStyle(n).opacity)>.5);return {actor:a.getAttribute('data-actor'),source:f?.getAttribute('data-hybrid-identity')??'PR76',pose:f?.getAttribute('data-hybrid-pose'),contact:f?.getAttribute('data-hybrid-contact'),racket:f?.getAttribute('data-hybrid-racket'),feet:a.style.transform};});return {point:Number(c.getAttribute('data-playback-point')),step:Number(c.getAttribute('data-playback-stroke')),phase:Number(c.getAttribute('data-motion-phase')),shot:c.querySelector('[data-shot]')?.getAttribute('data-shot'),ball:core?[+core.getAttribute('cx'),+core.getAttribute('cy')]:null,hitter:hitter?.getAttribute('data-actor'),active,scale:m.a};};
    return await new Promise(resolve=>{const tick=t=>{intervals.push(t-last);last=t;frames.push(read());if(t-start>=9000||!c.isConnected)resolve({frames,rafP95Ms:intervals.sort((a,b)=>a-b)[Math.floor(intervals.length*.95)]});else requestAnimationFrame(tick);};requestAnimationFrame(tick);});
   });
   hybridPlayback=frames;
   const covered=[...new Set(frames.frames.filter(f=>f.shot).map(f=>f.point+':'+f.step+':'+f.shot))];
   console.log('HYBRID LIVE',cfg.id,'samples',frames.frames.length,'events',covered,'p95',frames.rafP95Ms);
   assert.ok(frames.frames.length>100);assert.ok(covered.length>=5);
   await snap('live-1x');
   // Capture the same existing trace at 4x to cover later native shots, with actual renderer.
   await p.getByTestId('speed-4x').click();
   const probes=[];
   for(let j=0;j<12;j++){
    await p.waitForTimeout(250);
    const state=await court.evaluate(c=>({point:Number(c.getAttribute('data-playback-point')),step:Number(c.getAttribute('data-playback-stroke')),phase:Number(c.getAttribute('data-motion-phase')),shot:c.querySelector('[data-shot]')?.getAttribute('data-shot')}));
    if(state.shot&&!probes.some(a=>a.shot===state.shot)){probes.push(state);await snap('shot-'+state.shot);}
   }
   hybridPlayback.probes=probes;
   hybridPlayback.resources=hybridRequests;
   assert.equal(await court.getAttribute('data-hybrid-court'),cfg.hybridA?null:cfg.hybridC?'C':'B');
   if(!cfg.hybridA)assert.ok(frames.frames.some(f=>f.active.filter(a=>a.source!=='PR76').length>=3),'coherent named cast expected');
   writeFileSync(out+'/'+cfg.id+'-playback.json',JSON.stringify(hybridPlayback));
  }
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
  rows.push({id:cfg.id,actions,shots,contrast,itemProbes,hybridEvidence:cfg.hybridEvidence??false,receipt:{cash:settled.last.cashCents,xp:settled.last.xp,score:settled.last.match.finalScore,points:settled.last.match.events.length,archive:settled.archive,localWins:settled.localWins},final:projection(await read())});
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
 for(const c of [{id:'hybrid-contact-B',hybridContact:true,direct:true},{id:'hybrid-A-ru',hybridA:true,hybridReduced:true,ru:true,hidpi:true,loss:true,direct:true},{id:'hybrid-B-ru',hybridReduced:true,ru:true,hidpi:true,loss:true,direct:true},{id:'hybrid-C-ru',hybridC:true,hybridReduced:true,ru:true,hidpi:true,loss:true,direct:true},{id:'hybrid-racket-backyard',racket:true,racketOnly:true,identity:'1:racket:common'},{id:'hybrid-racket-keep',racket:true,racketOnly:true,identity:'1:racket:common',keep:true},{id:'hybrid-racket-northglass',racket:true,racketOnly:true,identity:'2:racket:common'},{id:'hybrid-A',hybridA:true,hybridEvidence:true,direct:true,video:true},{id:'hybrid-B',hybridEvidence:true,direct:true,video:true},{id:'hybrid-C',hybridC:true,hybridEvidence:true,direct:true,video:true},{id:'athlete-ru-control',identity:'1:jersey:common',kit:true,racket:true,control:true,ru:true,hidpi:true,racketReplay:true},{id:'kit-jersey-equip-control',identity:'1:jersey:common',kit:true,racket:true,control:true,racketReplay:true},{id:'kit-jersey-equip',identity:'1:jersey:common',kit:true,racket:true,racketReplay:true},{id:'kit-jersey-keep-control',identity:'1:jersey:common',kit:true,racket:true,control:true,keep:true,racketReplay:true},{id:'kit-jersey-keep',identity:'1:jersey:common',kit:true,racket:true,keep:true,racketReplay:true},{id:'kit-jersey-ru',identity:'1:jersey:common',kit:true,racket:true,ru:true,hidpi:true,racketReplay:true},{id:'kit-overgrip-equip',identity:'1:overgrip:common',kit:true,racket:true},{id:'kit-overgrip-keep',identity:'1:overgrip:common',kit:true,racket:true,keep:true},{id:'kit-wristband-equip',identity:'1:wristband:common',kit:true,racket:true},{id:'kit-wristband-keep',identity:'1:wristband:common',kit:true,racket:true,keep:true},{id:'shoes-equip-control',identity:'1:shoes:common',shoes:true,racket:true,control:true,racketReplay:true},{id:'shoes-equip-en',identity:'1:shoes:common',shoes:true,racket:true,racketReplay:true},{id:'shoes-keep-control',identity:'1:shoes:common',shoes:true,racket:true,control:true,keep:true,ru:true,hidpi:true,racketReplay:true},{id:'shoes-keep-ru',identity:'1:shoes:common',shoes:true,racket:true,keep:true,ru:true,hidpi:true,racketReplay:true},{id:'identity-epic-control',identity:'1:racket:epic',racket:true,control:true,racketReplay:true},{id:'identity-epic-keep-control',identity:'1:racket:epic',racket:true,control:true,keep:true,hidpi:true},{id:'identity-epic-equip',identity:'1:racket:epic',racket:true,racketReplay:true},{id:'identity-epic-keep',identity:'1:racket:epic',racket:true,keep:true,hidpi:true},{id:'identity-north-control',identity:'2:racket:common',racket:true,control:true,ru:true,racketReplay:true},{id:'identity-north-keep-control',identity:'2:racket:common',racket:true,control:true,keep:true,hidpi:true},{id:'identity-north-equip',identity:'2:racket:common',racket:true,ru:true,racketReplay:true},{id:'identity-north-keep',identity:'2:racket:common',racket:true,keep:true,hidpi:true},{id:'racket-replay-control',racket:true,control:true,racketReplay:true},{id:'racket-replay-en',racket:true,racketReplay:true},{id:'racket-control-en',racket:true,control:true},{id:'racket-control-ru',racket:true,control:true,ru:true},{id:'racket-equip-en',racket:true},{id:'racket-equip-ru',racket:true,ru:true},{id:'racket-keep-hidpi',racket:true,keep:true,hidpi:true},{id:'racket-control-keep',racket:true,control:true,keep:true},{id:'control-en',control:true},{id:'control-ru',control:true,ru:true},{id:'control-equip-en',control:true,upgrade:true},{id:'control-equip-ru',control:true,upgrade:true,ru:true},{id:'slice-hidpi-en',direct:true,hidpi:true},{id:'slice-equip-en',upgrade:true,video:true},{id:'slice-keep-en',replay:true},{id:'slice-direct-en',direct:true},{id:'slice-scale-en',direct:true,scale:true},{id:'slice-loss-en',loss:true},{id:'slice-equip-ru',upgrade:true,ru:true,context:living},{id:'slice-keep-ru',ru:true},{id:'slice-loss-ru',loss:true,ru:true},{id:'slice-practice-en',loss:true,practice:true},{id:'slice-practice-ru',loss:true,practice:true,ru:true},{id:'slice-duplicate-en',duplicate:true},{id:'slice-duplicate-ru',duplicate:true,ru:true}].filter(c=>(hybridPilot||!c.hybridEvidence&&!c.racketOnly&&!c.hybridReduced&&!c.hybridContact)&&(athletePilot||c.id!=='athlete-ru-control')&&(kitPilot||!c.kit)&&(shoesPilot||!c.shoes)&&(identityPilot||!c.identity)&&(racketPilot||!c.racket)&&(equipmentPilot||!['control-equip-en','control-equip-ru','slice-hidpi-en'].includes(c.id))&&(living||!['control-ru','slice-keep-ru'].includes(c.id))&&((!c.scale&&!c.practice&&!c.duplicate)||process.env.SLICE_CASES)&&(!process.env.SLICE_CASES||process.env.SLICE_CASES.split(',').includes(c.id))))await run(c);
 assert.deepEqual(errors,[]);
}finally{manifest();await b.close();server.close();if(controlServer!==server)controlServer.close();}
