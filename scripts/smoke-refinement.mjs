import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {performance} from 'node:perf_hooks';
import {careerVariant} from '../src/experimental/v8c/variant';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
import {prepareDeltaMatch,lockDeltaTactic,settleDeltaMatch} from '../src/experimental/w19/deltaEngine';
import {openEquipmentCase,equipFrame} from '../src/experimental/v10b/rewards';
import {rpgDefeatObservation} from '../src/experimental/v10i/RpgPanel';
const {chromium}=createRequire(resolve(process.env.PADEL_BROWSER_ROOT??'.','package.json'))('playwright');
const root=process.env.SMOKE_URL??'http://127.0.0.1:4698',out='docs/evidence/refinement',key=careerVariant('?sportfirst=9').key,oldKey=careerVariant('?sportfirst=8').key;
const raw=async name=>await readFile('docs/evidence/consolidation/checkpoints/'+name+'.json','utf8');
const fresh=await raw('fresh'),old=fresh,b=await chromium.launch({executablePath:process.env.PADEL_CHROMIUM,headless:true});
const results=[],errors=[];
const label=(ru,en,other)=>ru?other:en;
const read=async p=>deserializeDelta(await p.evaluate(k=>localStorage.getItem(k),key));
const wait=async(p,test)=>{for(let n=0;n<80;n++){const s=await read(p);if(s&&test(s))return s;await p.waitForTimeout(100);}throw Error('save predicate timed out');};
const screenshot=async(p,name)=>p.screenshot({path:out+'/'+name+'.png',animations:'disabled'});
async function setup(name,width,ru=false,large=false,motion='reduce'){
 const data=await raw(name),s=deserializeDelta(data);
 const ctx=await b.newContext({viewport:{width,height:852},isMobile:width<600,hasTouch:width<600,reducedMotion:motion,deviceScaleFactor:1});
 await ctx.addInitScript(({data,key,oldKey,old,large})=>{if(!localStorage.getItem(key))localStorage.setItem(key,data);if(!localStorage.getItem(oldKey))localStorage.setItem(oldKey,old);if(large)document.addEventListener('DOMContentLoaded',()=>document.documentElement.style.fontSize='150%');},{data,key,oldKey,old,large});
 const p=await ctx.newPage();p.setDefaultTimeout(10000);p.on('pageerror',e=>errors.push(e.message));await p.clock.setFixedTime(new Date(s.clockMs));await p.goto(root+'/delta/?sportfirst=9'+(ru?'&lang=ru':''));
 return {ctx,p,s};
}
const noOverflow=async p=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),'horizontal overflow at '+p.url());
const nav=async(p,ru,en,other)=>{await p.getByRole('button',{name:label(ru,en,other),exact:true}).click();};
const skip=async(p,ru,seq)=>{await p.getByRole('button',{name:label(ru,'See result','Показать итог'),exact:true}).click();await p.getByTestId('delta-receipt').waitFor();return wait(p,s=>s.matchSeq===seq&&!s.draft);};
try{
 for(const [width,ru,large] of [[320,true,true],[375,false,false],[393,false,false],[430,true,false],[1024,false,false]]){
  const {ctx,p,s}=await setup('fresh',width,ru,large);
  try{
   await p.getByTestId('v10e-home-play').waitFor();await noOverflow(p);
   assert.ok(await p.evaluate(()=>{const caption=document.querySelector('.journey-home-stage .masterclass-location-caption')?.getBoundingClientRect();return !!caption&&Array.from(document.querySelectorAll('[data-testid="living-home-anchors"] button')).every(b=>{const r=b.getBoundingClientRect();return r.right<=caption.left||r.left>=caption.right||r.bottom<=caption.top||r.top>=caption.bottom;});}),'home caption overlaps an interaction');
   await screenshot(p,'final-'+width+'-home');
   await nav(p,ru,'Athlete','Спортсмен');await noOverflow(p);
   await p.getByTestId('kit-slot-racket').click();const trigger=p.getByTestId('kit-item-borrowed');await trigger.focus();await p.keyboard.press('Enter');
   const dialog=p.getByRole('dialog');await dialog.waitFor();await noOverflow(p);
   const focusInside=await p.evaluate(()=>!!document.activeElement?.closest('dialog'));assert.ok(focusInside);
   await p.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});assert.ok(await trigger.evaluate(el=>document.activeElement===el));
   await screenshot(p,'final-'+width+'-athlete');
   await nav(p,ru,'Home','Дом');await p.getByTestId('v10e-home-play').click();await p.getByTestId('rally-court').waitFor();await noOverflow(p);
   assert.ok(await p.evaluate(()=>Array.from(document.querySelectorAll('.sunny-match-shell>div:first-child button')).every(b=>{const r=b.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1;})),'header control clipped');
   const d=await read(p);assert.ok(d.draft);await screenshot(p,'final-'+width+'-match');
   assert.equal(await p.getByTestId('refined-hero-marker').count(),1);
   const rules=p.getByRole('button',{name:label(ru,'Match rules','Правила матча'),exact:true});
   await rules.click();const panel=p.locator('#refined-match-rules');await panel.waitFor();
   const bounds=await panel.boundingBox();assert.ok(bounds.x>=0&&bounds.x+bounds.width<=width+1);
   if(width===393)await screenshot(p,'after-rules');
   await p.getByRole('button',{name:label(ru,'Formation','Расстановка'),exact:true}).click();await panel.waitFor({state:'detached'});
   if(width===393)await screenshot(p,'after-formation');
   await rules.click();await panel.waitFor();await p.keyboard.press('Escape');await panel.waitFor({state:'detached'});
   assert.ok(await rules.evaluate(el=>document.activeElement===el));

   const actual=await skip(p,ru,1);assert.equal(actual.last.match.seed,d.draft.choices.balanced.seed);
   assert.deepEqual(actual.last.match,d.draft.choices.balanced);await p.reload();assert.equal((await read(p)).matchSeq,1);
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),oldKey),old);
   results.push({width,ru,large,freshMatch:true,keyboardFocus:true,noOverflow:true,reload:true,baseline:true});
  }finally{await ctx.close();}
 }
 // Earned reward, store by default, then equip from inventory; no fabricated item.
 for(const ru of [false,true]){
  const {ctx,p,s}=await setup('first-reward',ru?320:393,ru,ru);
  try{
   const c=s.equipment.cases.find(x=>!x.receipt);assert.ok(c);
   const expected=openEquipmentCase(s,c.id);const item=expected.equipment.cases.find(x=>x.id===c.id).receipt.item;
   const inbox=p.locator('.v10b-inbox');await inbox.locator(':scope > summary').click();
   const card=p.locator('[data-case-id='+JSON.stringify(c.id)+']');
   await card.getByRole('button',{name:label(ru,'Open case','Открыть кейс'),exact:true}).click();
   await card.getByTestId('v10b-case-result').waitFor();
   const opened=await wait(p,x=>x.equipment.cases.find(c2=>c2.id===c.id)?.receipt);
   assert.equal(opened.equipment.equipped,s.equipment.equipped);assert.deepEqual(opened.equipment,expected.equipment);await screenshot(p,'final-'+(ru?'ru':'en')+'-reward');
   await nav(p,ru,'Athlete','Спортсмен');await p.getByTestId('kit-slot-racket').click();await p.getByTestId('kit-item-'+item).click();await p.getByRole('dialog').waitFor();await noOverflow(p);
   await p.getByTestId('refined-kit-role').waitFor();await screenshot(p,'final-'+(ru?'ru':'en')+'-compare');
   await p.getByTestId('kit-equip').click();await p.getByRole('dialog').waitFor({state:'hidden'});
   const equipped=await wait(p,x=>x.equipment.equipped===item);assert.deepEqual(equipped.equipment,equipFrame(expected,item).equipment);
   await p.reload();assert.equal((await read(p)).equipment.equipped,item);
   results.push({locale:ru?'ru':'en',reward:c.id,item,stored:true,equipped:true,exactLedger:true,reload:true});
  }finally{await ctx.close();}
 }
 // Two actual earned defeats: free training, same-rival direct rematch and unchanged prior receipt.
 for(const name of ['near','gap','intermediate']){
  const ru=name==='gap',{ctx,p,s}=await setup(name,ru?320:393,ru,ru);
  try{
   const axis=rpgDefeatObservation(s).focus;await nav(p,ru,'Athlete','Спортсмен');
   await p.getByTestId('rpg-defeat-evidence').waitFor();await p.getByTestId('refined-defeat-context').waitFor();await screenshot(p,'final-'+name+'-prep');
   await p.getByTestId('v10f-comeback-train').click();const training=await wait(p,x=>!!x.development.home);await p.getByTestId('refined-training-active').waitFor();
   await p.clock.setFixedTime(new Date(training.clockMs+300000));let trained=await wait(p,x=>!x.development.home);
   if(name==='gap'){for(let i=1;i<5;i++){await p.getByTestId('v10f-comeback-train').click();const next=await wait(p,x=>!!x.development.home);await p.clock.setFixedTime(new Date(next.clockMs+300000));trained=await wait(p,x=>!x.development.home);}}
   assert.deepEqual(trained.last,s.last);assert.equal(trained.athlete.economy.cashCents,s.athlete.economy.cashCents);
   if(name==='near'){
    await p.locator('details').filter({has:p.getByTestId('delta-axis-'+axis)}).first().locator('summary').click();
    const button=p.getByTestId('delta-axis-'+axis);if(await button.isEnabled()){await button.click();await wait(p,x=>x.athlete.axes[axis]>trained.athlete.axes[axis]);}
   }
   if(name==='intermediate'){
    const tree=p.getByTestId('rpg-talents');await tree.locator('summary').click();await p.getByTestId('rpg-branch-agility').click();
    await p.getByTestId('rpg-minor').click();await wait(p,x=>x.rpg.active.includes('agility'));await p.getByTestId('rpg-signature').click();
    const learned=await wait(p,x=>x.equipped==='agility');assert.equal(learned.xp,trained.xp-45);
    await screenshot(p,'final-talents');await p.getByTestId('rpg-minor').click();await wait(p,x=>x.rpg.active.length===0);
    await p.getByTestId('rpg-minor').click();await wait(p,x=>x.rpg.active.includes('agility'));assert.equal((await read(p)).xp,learned.xp);
   }
   await p.getByTestId('consolidation-rematch').click();await p.getByTestId('rally-court').waitFor();const draft=await read(p);assert.deepEqual(draft.draft.rivalAxes,s.last.rivalAxes);assert.equal(draft.draft.rivalName,s.last.match.opponentName);
   if(name==='intermediate'){assert.equal(draft.draft.choices.balanced.rpg.signature,'agility');assert.equal(draft.draft.choices.balanced.rpg.activeMask,2);}
   await p.reload();assert.deepEqual((await read(p)).draft,draft.draft);
   const resumed=await skip(p,ru,s.matchSeq+1);
   results.push({name,axis,before:s.athlete.axes,after:trained.athlete.axes,sameRival:true,frozenReload:true,seq:resumed.matchSeq,score:resumed.last.match.finalScore,talent:name==='intermediate'});
  }finally{await ctx.close();}
 }
 // Full watch, accelerated, and skip use identical preselected frozen match, not a forced win.
 const start=deserializeDelta(await raw('active-talent')),draft=lockDeltaTactic(prepareDeltaMatch(start,true,'balanced'),'balanced'),frozen=serializeDelta(draft),expected=settleDeltaMatch(draft,'balanced');
 for(const speed of [1,4,0]){
  const ctx=await b.newContext({viewport:{width:393,height:852},hasTouch:true,reducedMotion:'reduce'});
  try{
   await ctx.addInitScript(({key,frozen})=>{if(!localStorage.getItem(key))localStorage.setItem(key,frozen);},{key,frozen});
   const p=await ctx.newPage();p.setDefaultTimeout(10000);p.on('pageerror',e=>errors.push(e.message));await p.clock.install({time:new Date(start.clockMs)});await p.clock.setFixedTime(new Date(start.clockMs));await p.goto(root+'/delta/?sportfirst=9');
   await p.getByTestId('rally-court').waitFor();
   if(speed===0)await skip(p,false,start.matchSeq+1);
   else{await p.getByRole('button',{name:'Full set',exact:true}).click();assert.equal(Number(await p.getByTestId('rally-court').getAttribute('data-playback-point')),0);await p.getByTestId('speed-'+speed+'x').click();await p.getByTestId('match-play-pause').click();for(let n=0;n<100;n++){await p.clock.runFor(5000);if((await read(p))?.matchSeq===start.matchSeq+1)break;}await p.getByTestId('delta-receipt').waitFor();}
   const settled=await read(p);assert.equal(settled.matchSeq,start.matchSeq+1);assert.deepEqual(settled.last,expected.last);assert.equal(settled.xp,expected.xp);assert.deepEqual(settled.equipment,expected.equipment);
   results.push({speed,identicalReceipt:true,identicalXp:true,identicalEquipment:true});
  }finally{await ctx.close();}
 }
 const ctx=await b.newContext({viewport:{width:393,height:852},hasTouch:true,reducedMotion:'reduce'});
 try{
  await ctx.addInitScript(({key,frozen,oldKey,old})=>{if(!localStorage.getItem(key))localStorage.setItem(key,frozen);if(!localStorage.getItem(oldKey))localStorage.setItem(oldKey,old);},{key,frozen,oldKey,old});
  const p=await ctx.newPage(),q=await ctx.newPage();
  for(const page of [p,q]){page.on('pageerror',e=>errors.push(e.message));await page.clock.setFixedTime(new Date(start.clockMs));}
  await Promise.all([p.goto(root+'/delta/?sportfirst=9'),q.goto(root+'/delta/?sportfirst=9')]);await Promise.all([p.getByTestId('rally-court').waitFor(),q.getByTestId('rally-court').waitFor()]);
  await Promise.all([p.getByRole('button',{name:'See result',exact:true}).click(),q.getByRole('button',{name:'See result',exact:true}).click()]);
  const actual=await wait(p,s=>s.matchSeq===start.matchSeq+1);assert.deepEqual(actual,deserializeDelta(serializeDelta(expected)));
  await Promise.all([p.reload(),q.reload()]);assert.deepEqual(await read(p),actual);assert.deepEqual(await read(q),actual);assert.equal(await p.evaluate(k=>localStorage.getItem(k),oldKey),old);
  results.push({race:true,exactSettlement:true,seq:actual.matchSeq,cash:actual.athlete.economy.cashCents,xp:actual.xp,pp:actual.equipment.points,cases:actual.equipment.cases.length});
 }finally{await ctx.close();}
 const {ctx:ac,p:ap,s:advanced}=await setup('advanced',430,false,false);
 try{await ap.getByTestId('v10e-home-play').waitFor();await nav(ap,false,'Athlete','Спортсмен');await noOverflow(ap);await screenshot(ap,'final-advanced');assert.equal((await read(ap)).cleared,4);const data=await raw('advanced'),times=[];for(let i=0;i<30;i++){const t=performance.now();assert.ok(deserializeDelta(data));times.push(performance.now()-t);}times.sort((a,b)=>a-b);results.push({advanced:advanced.matchSeq,cleared:4,bytes:Buffer.byteLength(data),validationMedianMs:times[15],validationP95Ms:times[28]});}finally{await ac.close();}
 assert.deepEqual(errors,[]);
}finally{await b.close();await writeFile(out+'/final-browser.json',JSON.stringify({results,errors},null,2));}
console.log(JSON.stringify(results));
