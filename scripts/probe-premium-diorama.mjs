import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFileSync,writeFileSync,existsSync,statSync,mkdirSync} from 'node:fs';
import {resolve,extname} from 'node:path';
import {createArchiveCareer} from '../src/experimental/v10g/sportFirst';
import {careerVariant} from '../src/experimental/v8c/variant';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
const {chromium}=createRequire(resolve(process.env.PADEL_BROWSER_ROOT??'.','package.json'))('playwright');
const out=resolve(process.env.DIORAMA_OUT??'docs/evidence/bplus-premium-diorama/browser');mkdirSync(out,{recursive:true});
const serve=root=>createServer((q,r)=>{let f=resolve(root,'.'+new URL(q.url,'http://localhost').pathname);if(!f.startsWith(root+'/')||!existsSync(f)||!statSync(f).isFile())f=resolve(root,'index.html');r.setHeader('content-type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'})[extname(f)]??'application/octet-stream');r.end(readFileSync(f));});
const server=serve(resolve('dist')),control=process.env.DIORAMA_CONTROL_DIST?serve(resolve(process.env.DIORAMA_CONTROL_DIST)):server;
await new Promise(r=>server.listen(0,'127.0.0.1',r));if(control!==server)await new Promise(r=>control.listen(0,'127.0.0.1',r));
const b=await chromium.launch({executablePath:process.env.PADEL_CHROMIUM,headless:true});
const seed=1796800400000,state=createArchiveCareer(seed,'sport-stable'),raw=serializeDelta(state),rows=[],errors=[];
const canonical=process.env.DIORAMA_CANONICAL==='1';
const variants=canonical?['pr69-b1','canonical']:control!==server?['exact-pr68','control','small','large']:['control','small','large'];
try{
 for(const [w,ru] of [[393,false],[320,true]])for(const v of variants){
  const route=v==='canonical'?'?sportfirst=bplus-sport-canonical-home':v==='pr69-b1'?'?sportfirst=bplus-sport-premium-diorama&room=small':v==='exact-pr68'?'?sportfirst=bplus-sport-living-world':'?sportfirst=bplus-sport-premium-diorama&room='+v;
  const key=careerVariant(route).key,oldKey=careerVariant(canonical?'?sportfirst=bplus-sport-premium-diorama':'?sportfirst=bplus-sport-living-world').key;
  const ctx=await b.newContext({viewport:{width:w,height:852},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:ru?'reduce':'no-preference'});
  await ctx.addInitScript(({raw,key,oldKey,ru})=>{localStorage.setItem(key,raw);if(key!==oldKey)localStorage.setItem(oldKey,raw);if(ru)document.addEventListener('DOMContentLoaded',()=>document.documentElement.style.fontSize='150%');},{raw,key,oldKey,ru});
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push(v+':'+e.message));await p.clock.setFixedTime(new Date(seed));
  const url='http://127.0.0.1:'+(v==='exact-pr68'||v==='pr69-b1'?control:server).address().port+'/delta/'+route+(ru?'&lang=ru':'');
  await p.goto(url);await p.getByTestId('v10e-home-play').waitFor();
  await p.getByTestId('living-world-room-art').evaluate(e=>e.decode());
  await p.waitForTimeout(250);
  const metrics=await p.evaluate(async()=>{
   const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,bottom:r.bottom}};
   const by=t=>document.querySelector('[data-testid="'+t+'"]');
   const room=by('living-world-room'),img=by('living-world-room-art'),actor=by('masterclass-location-athlete'),play=by('v10e-home-play'),nav=document.querySelector('.sunny-nav'),canvas=room.querySelector('.living-world-canvas');
   const controls=[...room.querySelectorAll('button')].map(e=>({label:e.getAttribute('aria-label')||e.textContent,rect:rect(e),marker:e.querySelector('.living-world-marker')?rect(e.querySelector('.living-world-marker')):null}));
   const shortcuts=[...document.querySelectorAll('.slice-shortcuts button')].map(e=>({text:e.textContent,rect:rect(e),wordBreak:getComputedStyle(e).wordBreak,overflowWrap:getComputedStyle(e).overflowWrap,scrollWidth:e.scrollWidth,clientWidth:e.clientWidth}));
   const times=[];let last=performance.now();for(let i=0;i<45;i++)await new Promise(resolve=>requestAnimationFrame(t=>{times.push(t-last);last=t;resolve()}));times.sort((a,b)=>a-b);
   const res=performance.getEntriesByName(img.src)[0];
   return {rootFont:getComputedStyle(document.documentElement).fontSize,overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth+1,canvas:rect(canvas),image:{...rect(img),naturalWidth:img.naturalWidth,naturalHeight:img.naturalHeight,transferSize:res?.transferSize??null},actor:rect(actor),actorLoadout:[...actor.querySelectorAll('[data-art-loadout]')].map(e=>e.getAttribute('data-art-loadout')),play:rect(play),nav:rect(nav),controls,shortcuts,rafMedianMs:times[22],rafP95Ms:times[42],rafMaxMs:times[44],roomDisclaimer:by('room-art-disclaimer')?.textContent??null};
  });
  assert.equal(metrics.overflow,false);assert.ok(metrics.controls.every(c=>c.rect.w>=44&&c.rect.h>=44));
  if(v==='canonical'){assert.equal(metrics.image.naturalWidth,1254);assert.equal(metrics.image.naturalHeight,1254);assert.ok(Math.abs(metrics.image.w/metrics.image.h-1)<.01);assert.equal(metrics.roomDisclaimer,null);assert.ok(metrics.controls.every(c=>c.marker?.w===24&&c.marker?.h===24));assert.ok(Math.abs(metrics.actor.h/metrics.canvas.h-.35)<.002);const response=await ctx.request.get(new URL('/assets/canonical-home/Padel_Canonical_Home_PR69_Master_1254.png',url).href);assert.equal(response.status(),200);assert.equal(createHash('sha256').update(await response.body()).digest('hex'),'d676cf3e6e2ed16e0b4fe65fabec8d84f9d77cbfc6c9ac095e2481c524fcc1f7');assert.ok(metrics.controls.every(c=>c.rect.x>=metrics.canvas.x&&c.rect.bottom<=metrics.canvas.bottom));}
  if(v==='small'||v==='large'||v==='pr69-b1'){assert.equal(metrics.image.naturalWidth,1200);assert.equal(metrics.image.naturalHeight,630);assert.ok(Math.abs(metrics.image.w/metrics.image.h-1200/630)<.01);assert.ok(metrics.roomDisclaimer);}
  if(v!=='exact-pr68'){assert.ok(metrics.shortcuts.every(x=>x.scrollWidth<=x.clientWidth+1&&x.wordBreak==='normal'&&x.overflowWrap==='normal'));assert.ok(metrics.play.bottom<=metrics.nav.y,'direct Play must be above nav');}
  await p.screenshot({path:out+'/'+w+'-'+v+'.png',animations:'disabled'});
  // State projection unchanged by viewing and old namespace is byte-for-byte intact.
  const actual=deserializeDelta(await p.evaluate(k=>localStorage.getItem(k),key));assert.ok(actual);assert.deepEqual(actual.archive,state.archive);assert.equal(actual.xp,state.xp);assert.equal(actual.housing,state.housing);assert.deepEqual(actual.athlete.axes,state.athlete.axes);
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),oldKey),raw);
  rows.push({w,ru,v,...metrics});console.log('PASS',w,v,JSON.stringify(metrics));await ctx.close();
 }
 if(!canonical)for(const w of [393,320]){const a=rows.find(r=>r.w===w&&r.v==='small'),z=rows.find(r=>r.w===w&&r.v==='large');assert.ok(z.actor.h>a.actor.h*1.2);assert.ok(Math.abs(z.actor.bottom-a.actor.bottom)<.1);assert.deepEqual(z.canvas,a.canvas);}
 assert.deepEqual(errors,[]);
}finally{writeFileSync(out+'/home-probe.json',JSON.stringify({seed,sourceSha256:createHash('sha256').update(readFileSync(canonical?'public/assets/canonical-home/Padel_Canonical_Home_PR69_Master_1254.png':'public/assets/premium-diorama/room-shared.jpg')).digest('hex'),rows,errors},null,2));await b.close();server.close();if(control!==server)control.close();}
