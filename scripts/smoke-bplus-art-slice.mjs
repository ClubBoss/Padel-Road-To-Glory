import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {mkdirSync,writeFileSync} from 'node:fs';
import {careerVariant} from '../src/experimental/v8c/variant';
import {archiveModel,archivePurchaseAllowed,archiveTier,buyArchiveCase,equipArchiveModel} from '../src/experimental/bplus/archive';
import {createArchiveCareer} from '../src/experimental/v10g/sportFirst';
import {advanceDelta,canPlayChampion,prepareDeltaMatch,lockDeltaTactic,settleDeltaMatch,improveDeltaAxis,improveDeltaHome,startDeltaStudy,collectDelta} from '../src/experimental/w19/deltaEngine';
import {startHomeProgram} from '../src/experimental/v10c/development';
import {toggleMinor} from '../src/experimental/v10i/rpg';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
const {chromium}=createRequire(resolve(process.env.PADEL_BROWSER_ROOT??'.','package.json'))('playwright');
const root=process.env.SMOKE_URL??'http://127.0.0.1:4788',controlRoot=process.env.CONTROL_URL??root;
const quality=process.env.BPLUS_ART_QUALITY==='1';
const out=process.env.FINAL_UX_OUT??(quality?'docs/evidence/bplus-art-quality/browser':'docs/evidence/bplus-art-slice/browser');mkdirSync(out,{recursive:true});
const axes=['power','agility','control'],sport={kind:'sport'},seed=1796800400000;
const sum=x=>x.power+x.agility+x.control;
const settle=(s,ch,event,plan='balanced')=>settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(s,ch,plan,event),plan),plan);
const fresh=createArchiveCareer(seed,'sport-stable');
let s=fresh,large,crown,affordable;
for(let i=0;i<250;i++){
 const a=[...axes].sort((a,b)=>s.athlete.axes[a]-s.athlete.axes[b])[0];
 s=advanceDelta(startHomeProgram(s,a,true),s.clockMs+300000);s=improveDeltaAxis(s,a);
 if(s.cleared>0&&s.rpg.active.length<3)s=toggleMinor(s,a);
 const prev=s,ch=canPlayChampion(s);s=settle(s,ch,ch&&s.cleared===4?'glass':undefined);
 if(prev.cleared===3&&s.cleared===4&&!crown)crown={before:prev,after:s};
 if(!affordable&&s.cleared>=1&&s.archive.ppHalf>=56)affordable=s;
 const tier=s.cleared===4&&s.archive.owned.length<20?1:archiveTier(s.cleared);
 if(archivePurchaseAllowed(s,tier,sport,s.archive.revision))s=buyArchiveCase(s,tier,sport,s.archive.revision);
 for(const id of s.archive.owned){const m=archiveModel(id),p=s.archive.equipped[m.slot];if(!p||sum(m.bonus)>sum(archiveModel(p).bonus))s=equipArchiveModel(s,id,s.archive.revision);}
 if(s.cleared===4&&s.archive.owned.length>=20){large=s;break;}
}
assert.ok(large&&crown&&affordable,'native fixture missing');
for(let i=0;i<2;i++)large=improveDeltaHome(large);assert.ok(large.housing>=2);
const beforeRoute=quality?'?sportfirst=bplus-sport-art-slice':'?sportfirst=bplus-sport-final-ux',afterRoute=quality?'?sportfirst=bplus-sport-art-quality':'?sportfirst=bplus-sport-art-slice';
const beforeKey=careerVariant(beforeRoute).key,afterKey=careerVariant(afterRoute).key;
assert.notEqual(beforeKey,afterKey);
const b=await chromium.launch({executablePath:process.env.PADEL_CHROMIUM,headless:true});
const rows=[],errors=[],parity={},hashes={};
const manifest=()=>writeFileSync(out+'/result.json',JSON.stringify({controlRoot,root,fixture:{seed,largeSeq:large.matchSeq,owned:large.archive.owned.length,affordableSeq:affordable.matchSeq,crownSeq:crown.after.matchSeq},rows,errors,parity},null,2));
async function open(state,kind,ru,extraMs=0){
 const route=kind==='before'?beforeRoute:afterRoute+(kind==='sport'?'&art=sport':''),key=careerVariant(route).key,raw=serializeDelta(state);
 const ctx=await b.newContext({viewport:{width:ru?320:393,height:852},isMobile:true,hasTouch:true,reducedMotion:'reduce',deviceScaleFactor:1});
 await ctx.addInitScript(({key,raw,ru,beforeKey,afterKey})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw);const other=key===beforeKey?afterKey:beforeKey;if(!localStorage.getItem(other))localStorage.setItem(other,raw);if(ru)document.addEventListener('DOMContentLoaded',()=>document.documentElement.style.fontSize='150%');},{key,raw,ru,beforeKey,afterKey});
 const p=await ctx.newPage();p.setDefaultTimeout(10000);p.on('pageerror',e=>errors.push(e.message));await p.clock.setFixedTime(new Date(state.clockMs+extraMs));
 await p.goto((kind==='before'?controlRoot:root)+'/delta/'+route+(ru?'&lang=ru':''));await p.getByTestId('archive-pp').waitFor();
 const nav=async(en,russian)=>p.getByRole('button',{name:ru?russian:en,exact:true}).click();
 const get=async()=>deserializeDelta(await p.evaluate(k=>localStorage.getItem(k),key)??'');
 const wait=async(fn)=>{for(let i=0;i<100;i++){const s=await get();if(s&&fn(s))return s;await p.waitForTimeout(100);}throw Error('state wait '+p.url());};
 const snap=async(name,focus)=>{if(focus)await focus.scrollIntoViewIfNeeded();await p.waitForTimeout(100);const overflow=await p.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1);assert.equal(overflow,false,name+' horizontal overflow');const label=kind+'-'+(ru?'ru':'en')+'-'+name;await p.screenshot({path:out+'/'+label+'.png',animations:'disabled'});rows.push({label,overflow,viewport:ru?'320@150%':'393@100%'});manifest();};
 const isolated=async()=>assert.equal(await p.evaluate(k=>localStorage.getItem(k),key===beforeKey?afterKey:beforeKey),raw);
 return {p,ctx,nav,get,wait,snap,isolated};
}
function same(name,kind,state){const v=createHash('sha256').update(JSON.stringify(state)).digest('hex');if(kind==='before')hashes[name]=v;else{assert.equal(v,hashes[name],name+' exact state parity');parity[kind+'-'+name]='exact';}}
try{
 for(const ru of [false,true])for(const kind of quality?['before','after']:['before','after','sport']){
  const lang=ru?'ru':'en';
  {const x=await open(fresh,kind,ru);try{
   const {p,nav,snap,wait}=x;
   await snap('fresh-home');if(quality&&kind==='after'){const a=p.getByTestId('masterclass-location-athlete').locator('[data-raster-athlete]');assert.ok(await a.count());assert.equal(await a.first().getAttribute('data-raster-layers'),'');}if(kind!=='before'){assert.equal(await p.getByTestId('art-room-plate').getAttribute('data-housing'),'0');assert.equal(await p.getByTestId('masterclass-location-athlete').locator('[data-art-loadout]').first().getAttribute('data-art-loadout'),'{}');}await nav('Court','Корт');const plan=p.locator('#delta-plan');await plan.locator('..').locator('summary').click().catch(async()=>{await p.getByText(ru?'Тактика: Баланс':'Game plan: Balanced',{exact:true}).click();});await plan.waitFor({state:'visible'});
   if(kind!=='before'){assert.equal(await p.getByTestId('delta-scout-plan').count(),0);await p.getByTestId('final-ux-plan-context').waitFor();}
   await snap('scout',plan);await plan.selectOption('balanced');
   await p.getByTestId('delta-play').click();await p.getByTestId('rally-court').waitFor();await snap('live');if(quality&&kind==='after'){const court=p.getByTestId('rally-court');await court.locator('[data-raster-court]').waitFor({state:'attached'});for(const a of await court.locator('[data-actor]').all())assert.ok(await a.locator('[data-raster-athlete]').count());}
   if(kind!=='before'){await p.getByTestId('speed-2x').click();await p.getByTestId('match-play-pause').click();const cue=p.getByTestId('final-ux-live-position');await cue.waitFor({timeout:12000});await snap('live-position',cue);await p.getByTestId('rally-court').scrollIntoViewIfNeeded();await p.screenshot({path:out+'/'+kind+'-'+lang+'-motion-0.png'});await p.waitForTimeout(220);await p.screenshot({path:out+'/'+kind+'-'+lang+'-motion-1.png'});if(await p.getByTestId('match-play-pause').innerText()===(ru?'Пауза':'Pause'))await p.getByTestId('match-play-pause').click();}
   const change=p.getByTestId('tactical-changeover');for(let i=0;i<70&&!(await change.isVisible());i++){const next=p.getByRole('button',{name:ru?/^(Далее|Момент)$/:/^(Next|Next key)$/});await next.click();}
   await change.waitFor();if(kind!=='before'){await p.getByTestId('final-ux-prefix').waitFor();assert.doesNotMatch(await p.getByTestId('changeover-rival-hint').innerText(),/Suggested plan|Style-based option|Рекомендуемая тактика|Вариант против стиля/);}
   await snap('changeover',kind==='before'&&!quality?change:undefined);if(kind!=='before'&&ru){const preview=p.locator('.art-changeover-preview');await preview.locator('summary').click();await p.getByTestId('rally-court').waitFor({state:'visible'});assert.equal(await p.getByTestId('rally-court').locator('[data-actor]').count(),4);await snap('changeover-court',preview);await preview.locator('summary').click();}await p.getByTestId('changeover-choice-net_pressure').click();
   const locked=await wait(q=>q.draft?.selected==='net_pressure');same(lang+'-locked',kind,locked.draft);
   await p.getByRole('button',{name:ru?'Показать итог':'See result',exact:true}).click();const result=await wait(q=>q.matchSeq===1&&!q.draft);await p.getByTestId('archive-set-feedback').waitFor();await snap('first-result');same(lang+'-first-set',kind,{match:result.last.match,archive:result.archive,xp:result.xp,cash:result.athlete.economy.cashCents});await x.isolated();
  }finally{await x.ctx.close();}}
  {const x=await open(affordable,kind,ru);try{const {p,nav,snap,wait,get}=x;await nav('Shop','Магазин');await snap('shop');
   const old=await get(),first=p.getByTestId('archive-shop').locator('details').first();if(!(await first.evaluate(e=>e.open)))await first.locator('summary').click();const buy=first.getByRole('button',{name:ru?'Купить и открыть спортивный':'Buy & open Sport',exact:true});await buy.click();
   const bought=await wait(q=>q.archive.cases.length===old.archive.cases.length+1);assert.deepEqual(bought.archive,buyArchiveCase(old,1,sport,old.archive.revision).archive);await p.getByTestId('archive-item-reveal').waitFor();await snap('reward',p.getByTestId('archive-item-reveal'));const draw=bought.archive.cases.at(-1).draws[0];if(kind!=='before')assert.equal(await p.getByTestId('archive-item-reveal').getByTestId('art-item-portrait').getAttribute('data-model-id'),draw.id);
   if(!draw.duplicate){await p.getByTestId('archive-direct-equip').click();const equipped=await wait(q=>q.archive.equipped[archiveModel(draw.id).slot]===draw.id);same(lang+'-purchase',kind,equipped.archive);}else same(lang+'-purchase',kind,bought.archive);
   await nav('Home','Дом');await p.getByTestId('v10e-home-play').waitFor();await snap('next-objective');await x.isolated();
  }finally{await x.ctx.close();}}
  {const away=startDeltaStudy(collectDelta(large));const x=await open(away,kind,ru,3600000);try{const {p,nav,snap,get}=x;await snap('offline-return');if(kind!=='before'){assert.equal(await p.getByTestId('art-room-plate').getAttribute('data-housing'),String(large.housing));assert.deepEqual(JSON.parse(await p.getByTestId('masterclass-location-athlete').locator('[data-art-loadout]').first().getAttribute('data-art-loadout')),large.archive.equipped);}if(kind!=='before')await p.getByTestId('final-ux-return').waitFor();
   await nav('Athlete','Спортсмен');await p.getByTestId('athlete-panel-gear').waitFor();await snap('large-gear');if(quality&&kind==='after'){const a=p.getByTestId('athlete-overview').locator('[data-raster-athlete]');assert.deepEqual(new Set((await a.getAttribute('data-raster-layers')).split(',').filter(Boolean)),new Set(Object.keys(large.archive.equipped)));}if(kind!=='before')assert.deepEqual(JSON.parse(await p.getByTestId('athlete-overview').locator('[data-art-loadout]').getAttribute('data-art-loadout')),large.archive.equipped);if(kind!=='before'){const slots=p.getByTestId('archive-slot-list');await slots.waitFor();await slots.getByRole('button').first().click();await snap('slot-models',p.getByTestId('archive-slot-models'));}
   await p.getByTestId('athlete-view-collection').click();const series=p.getByTestId('archive-six-piece-series');await series.waitFor();await snap('collection',series);for(const view of ['talents','partner']){await p.getByTestId('athlete-view-'+view).click();await p.getByTestId('athlete-panel-'+view).waitFor();await snap(view);}
   const current=await get();same(lang+'-offline',kind,{archive:current.archive,xp:current.xp,cash:current.athlete.economy.cashCents});
   if(kind!=='before'){await p.getByTestId('athlete-view-gear').click();const choices=p.getByTestId('archive-slot-list').getByRole('button');for(let i=0;i<6;i++){await choices.nth(i).click();const row=p.getByTestId('final-ux-gear-model').filter({has:p.getByRole('button',{name:ru?'Экипировать':'Equip',exact:true})}).first();if(await row.count()){const id=await row.getAttribute('data-model');await row.getByRole('button',{name:ru?'Экипировать':'Equip',exact:true}).click();const equipped=await x.wait(q=>q.archive.equipped[archiveModel(id).slot]===id);assert.deepEqual(equipped.archive,equipArchiveModel(current,id,current.archive.revision).archive);await snap('gear-equipped',row);rows.push({label:kind+'-'+lang+'-gear-native-equip',exact:true});break;}}assert.ok(rows.some(r=>r.label===kind+'-'+lang+'-gear-native-equip'));}
   await x.isolated();
  }finally{await x.ctx.close();}}
  {const x=await open(crown.before,kind,ru);try{const {p,nav,snap,wait}=x;await nav('Court','Корт');await p.getByTestId('delta-champion').click();await p.getByRole('button',{name:ru?'Показать итог':'See result',exact:true}).click();const r=await wait(q=>q.matchSeq===crown.after.matchSeq&&!q.draft);assert.deepEqual(r.last.match,crown.after.last.match);assert.deepEqual(r.archive,crown.after.archive);await p.getByTestId('archive-set-feedback').waitFor();await snap('title-result');if(kind!=='before')assert.deepEqual(JSON.parse(await p.getByTestId('delta-result-scene').locator('[data-art-loadout]').getAttribute('data-art-loadout')),r.last.archiveLoadout);await x.isolated();}finally{await x.ctx.close();}}
 }
 for(const ru of [false,true]){
  const ctx=await b.newContext({viewport:{width:ru?320:393,height:852},isMobile:true,reducedMotion:'reduce'});
  const bad='unverifiable-candidate-save';
  await ctx.addInitScript(({key,bad,ru})=>{if(!localStorage.getItem(key))localStorage.setItem(key,bad);if(ru)document.addEventListener('DOMContentLoaded',()=>document.documentElement.style.fontSize='150%');},{key:afterKey,bad,ru});
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(root+'/delta/'+afterRoute+(ru?'&lang=ru':''));await p.getByRole('alert').waitFor();assert.equal(await p.evaluate(k=>localStorage.getItem(k),afterKey),bad);
  const button=p.getByRole('button',{name:ru?'Удалить сохранение и начать заново':'Discard save and restart',exact:true});await button.click();await p.getByRole('button',{name:ru?'Отмена':'Cancel',exact:true}).click();assert.equal(await p.evaluate(k=>localStorage.getItem(k),afterKey),bad);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));const label='after-'+(ru?'ru':'en')+'-invalid-save';await p.screenshot({path:out+'/'+label+'.png',animations:'disabled'});rows.push({label,preserved:true,discardCancelled:true});await ctx.close();
 }
 assert.deepEqual(errors,[]);assert.ok(Object.values(parity).every(x=>x==='exact'));console.log('PASS',JSON.stringify({fixture:{large:large.matchSeq,owned:large.archive.owned.length,crown:crown.after.matchSeq},screens:rows.length,parity}));
}finally{manifest();await b.close();}
