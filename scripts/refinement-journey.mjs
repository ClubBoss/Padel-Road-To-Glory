import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {readFile,writeFile} from 'node:fs/promises';
import {careerVariant} from '../src/experimental/v8c/variant';
import {deserializeDelta} from '../src/experimental/w19/deltaStorage';
import {canPlayChampion} from '../src/experimental/w19/deltaEngine';
const {chromium}=createRequire(resolve(process.env.PADEL_BROWSER_ROOT??'.','package.json'))('playwright');
const root=process.env.SMOKE_URL??'http://127.0.0.1:4699',out='docs/evidence/refinement';
const seed=1796700000800,key=careerVariant('?sportfirst=9').key;
const b=await chromium.launch({executablePath:process.env.PADEL_CHROMIUM,headless:true});
const read=async(p,k=key)=>deserializeDelta(await p.evaluate(k=>localStorage.getItem(k),k));
const wait=async(p,predicate)=>{for(let n=0;n<100;n++){const s=await read(p);if(s&&predicate(s))return s;await p.waitForTimeout(80);}throw Error('save predicate timed out');};
const result={policy:'single fixed-seed new browser profile; no save injection; train weakest axis, affordable permanent upgrade, first eligible title, collect and equip first earned racket; learn minor when eligible',journey:[],performance:[],errors:[]};
try{
 const ctx=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 try{
  const p=await ctx.newPage();p.on('pageerror',e=>result.errors.push(e.message));p.setDefaultTimeout(12000);await p.clock.setFixedTime(new Date(seed));
  await p.goto(root+'/delta/?sportfirst=9');await p.getByTestId('v10e-home-play').waitFor();
  await p.clock.setFixedTime(new Date(seed+1000));let s=await wait(p,x=>x.matchSeq===0);assert.equal(s.athlete.createdAtMs,seed);
  const axes=['power','agility','control'],names={power:'Power',agility:'Agility',control:'Control'};
  let equipped=false,talent=false;
  for(let n=0;n<35;n++){
   const axis=[...axes].sort((a,b)=>s.athlete.axes[a]-s.athlete.axes[b])[0];
   await p.getByRole('button',{name:'Home',exact:true}).tap();
   await p.getByTestId('v10c-train-anchor').tap();
   await p.getByTestId('v10c-development').getByRole('button',{name:new RegExp('^'+names[axis])}).tap();
   await p.getByTestId('v10c-start-extended').tap();
   const training=await wait(p,x=>!!x.development.home);await p.clock.setFixedTime(new Date(training.clockMs+300000));s=await wait(p,x=>!x.development.home);
   await p.getByRole('button',{name:'Athlete',exact:true}).tap();
   await p.getByTestId('v8a-focus-'+axis).tap();
   const up=p.getByTestId('v8a-apply');if(await up.isEnabled()){const before=s.athlete.axes[axis];await up.tap();s=await wait(p,x=>x.athlete.axes[axis]>before);await p.getByTestId('purchase-confirmation-guided').waitFor({state:'visible'});await p.screenshot({path:out+'/journey-development.png'});}
   if(s.cleared&&s.xp>=15){
    const tree=p.getByTestId('rpg-talents');await tree.locator('summary').tap();await p.getByTestId('rpg-branch-agility').tap();
    if(await p.getByTestId('rpg-minor').isEnabled()){await p.getByTestId('rpg-minor').tap();s=await wait(p,x=>x.rpg.active.includes('agility'));talent=true;await p.screenshot({path:out+'/journey-title-talent.png'});break;}
   }
   await p.getByRole('button',{name:'Home',exact:true}).tap();await p.getByTestId('v10e-home-play').tap();await p.getByTestId('rally-court').waitFor();
   const d=await read(p);assert.ok(d.draft);assert.equal(d.draft.champion,canPlayChampion(s));
   await p.getByRole('button',{name:'See result',exact:true}).tap();await p.getByTestId('delta-receipt').waitFor();
   const next=await wait(p,x=>x.matchSeq===s.matchSeq+1&&!x.draft);s=next;
   if(s.last.advanced){const title=p.getByTestId('refined-title-celebration');await title.waitFor();await title.scrollIntoViewIfNeeded();await p.screenshot({path:out+'/journey-first-title.png'});}
   result.journey.push({seq:s.matchSeq,axes:s.athlete.axes,champion:s.last.champion,rival:s.last.match.opponentName,winner:s.last.match.winner,score:s.last.match.finalScore,cleared:s.cleared,xp:s.xp});
   await p.getByRole('button',{name:'Back to Court',exact:true}).tap();
   await p.getByRole('button',{name:'Home',exact:true}).tap();
   const unopened=s.equipment.cases.filter(c=>!c.receipt);
   if(unopened.length){
    const inbox=p.locator('.v10b-inbox');const summary=inbox.locator(':scope > summary');if(!(await inbox.getAttribute('open')!==null))await summary.tap();
    for(const c of unopened){
     const card=p.locator('[data-case-id='+JSON.stringify(c.id)+']');await card.getByRole('button',{name:'Open case',exact:true}).tap();s=await wait(p,x=>x.equipment.cases.find(a=>a.id===c.id)?.receipt);
     const rec=s.equipment.cases.find(a=>a.id===c.id).receipt;
     if(!equipped&&!rec.duplicate){await card.getByRole('button',{name:'Equip now',exact:true}).tap();s=await wait(p,x=>x.equipment.equipped===rec.item);equipped=true;await p.screenshot({path:out+'/journey-first-equip.png'});}
    }
   }
   if(n===1){await p.reload();assert.equal((await read(p)).matchSeq,s.matchSeq);}
  }
  assert.ok(s.cleared>0&&talent&&equipped);
  await p.reload();const after=await read(p);assert.deepEqual(after.rpg,s.rpg);assert.equal(after.matchSeq,s.matchSeq);result.final={seq:s.matchSeq,cleared:s.cleared,axes:s.athlete.axes,equipped:s.equipment.equipped,active:s.rpg.active,actualTouch:true,cleanStart:true,continuedAfterReload:true};
 }finally{await ctx.close();}
 // Same earned state, actual requestAnimationFrame cadence in built desktop Chromium. Not physical phone data.
 const checkpoint=await readFile('docs/evidence/consolidation/checkpoints/fresh.json','utf8');
 for(const route of [8,9]){
  const k=careerVariant('?sportfirst='+route).key,ctx=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
  try{
   await ctx.addInitScript(({k,checkpoint})=>{if(!localStorage.getItem(k))localStorage.setItem(k,checkpoint);},{k,checkpoint});
   const p=await ctx.newPage();p.on('pageerror',e=>result.errors.push(e.message));await p.clock.setFixedTime(new Date(seed));await p.goto(root+'/delta/?sportfirst='+route);
   await p.getByTestId('v10e-home-play').tap();await p.getByTestId('rally-court').waitFor();await p.getByTestId('speed-1x').tap();
   await p.getByTestId('match-mute-toggle').tap();assert.ok((await p.getByTestId('match-mute-toggle').getAttribute('aria-label')).includes('Unmute'));
   const frame=await p.evaluate(()=>new Promise(resolve=>{const samples=[];let last=performance.now();const tick=t=>{samples.push(t-last);last=t;if(samples.length<120)requestAnimationFrame(tick);else{samples.shift();samples.sort((a,b)=>a-b);resolve({frames:samples.length,medianMs:samples[Math.floor(samples.length*.5)],p95Ms:samples[Math.floor(samples.length*.95)],over33ms:samples.filter(x=>x>33.4).length});}};requestAnimationFrame(tick);}));
   const raw=await p.evaluate(k=>localStorage.getItem(k),k);result.performance.push({route,...frame,frozenSaveBytes:Buffer.byteLength(raw),muteControl:true});
  }finally{await ctx.close();}
 }
 assert.deepEqual(result.errors,[]);
}finally{await b.close();await writeFile(out+'/journey.json',JSON.stringify(result,null,2));}
console.log(JSON.stringify(result));
