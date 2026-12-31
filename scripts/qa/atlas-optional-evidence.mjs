/** Opt-in supplemental native evidence. Does not change Atlas register/runner,
 * build a package, collect Work income, or award any artificial drill stars.
 * Consume the exact runtime manifest from an existing native refresh. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DRILLS=['glass','volley','lob','smash'];
const FAMILIES={shots:{sample:'early13',relatedIds:['UX-U15','UX-S69'],stages:[...DRILLS.flatMap(d=>[d+'-active',d+'-auto',d+'-manual']),'hub-learned']},work:{sample:'later60',relatedIds:[],stages:['work-bank']}};
const sha=x=>createHash('sha256').update(x).digest('hex'),hash=p=>sha(fs.readFileSync(p)),read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const fullHash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const fullSha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const git=(root,...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim();
const clean=root=>assert(!git(root,'status','--porcelain','--untracked-files=normal'),'Source must be clean');
const sourceOf=root=>({commit:git(root,'rev-parse','HEAD'),tree:git(root,'rev-parse','HEAD^{tree}')});
function safeChild(root,relative){
 const p=path.resolve(root,relative);
 assert(p.startsWith(path.resolve(root)+path.sep)&&fs.realpathSync(p).startsWith(fs.realpathSync(root)+path.sep),'Evidence/carrier escapes package');
 return p;
}
function packageHash(dir){
 const walk=d=>fs.readdirSync(d,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name)).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):e.isFile()?[path.join(d,e.name)]:[]);
 return sha(JSON.stringify(walk(dir).map(p=>[path.relative(dir,p),hash(p)])));
}
export function reuseMatches(prior,pin,stages){
 return Boolean(prior?.verified===true&&prior.status==='PARTIAL'&&['candidate','packageHash','entryHash','fixtureSha','recipeSha','viewport','family'].every(k=>eq(prior[k],pin[k]))&&
  Array.isArray(prior.images)&&eq(prior.images.map(x=>x.stage),stages));
}
const unwrap=x=>{while(typeof x==='string'||x?.payload)x=typeof x==='string'?JSON.parse(x):x.payload;return x};
function protect(raw){
 assert(raw.career.length===1&&Array.isArray(raw.claims),'Expected exactly one disposable career and claims ledger');
 const h=unwrap(raw.career[0].payload),d=unwrap(h.delta);
 return {seq:d.matchSeq,identity:d.athlete.createdAtMs,wins:d.wins,cleared:d.cleared,titles:d.titles,claims:[...raw.claims].sort((a,b)=>String(a.slot).localeCompare(String(b.slot))),
  athlete:d.athlete,archive:d.archive,inc:h.inc,rpg:h.rpg,gear:d.equipment,kit:d.athleteKit,learned:d.learned,equipped:d.equipped,world:d.world,
  xp:d.xp,bank:d.bankCents,housing:d.housing,axes:d.athlete.axes,clock:d.clockMs,result:h.result,reservation:h.reservation,interrupted:h.interrupted,draft:d.draft,living:d.livingV1,tour:d.tour,rating:d.ratingTestV1,training:d.training,development:d.development};
}
const select=(page,id)=>page.getByTestId(id).filter({visible:true}).first();
const stars=page=>page.evaluate(()=>Object.entries(localStorage).filter(([k])=>k.includes('shot_stars')).map(([,v])=>JSON.parse(v)));
async function snapshot(page){
 return page.evaluate(async()=>{
  const dbs=await indexedDB.databases(),name=dbs.find(x=>x.name?.includes('ledger'))?.name;
  if(!name||dbs.some(x=>x.name?.includes('living_home_test')))throw Error('Expected disposable ordinary ledger only');
  return new Promise((ok,no)=>{const q=indexedDB.open(name);q.onsuccess=()=>{const db=q.result,t=db.transaction(['career','claims']),a=t.objectStore('career').getAll(),c=t.objectStore('claims').getAll();t.oncomplete=()=>{db.close();ok({career:a.result,claims:c.result});};t.onerror=()=>no(t.error);};q.onerror=()=>no(q.error);});
 });
}
async function dismiss(page){
 for(let i=0;i<8;i++){
  const e=page.locator('[data-testid=hero-intro-go]:visible,[data-testid=cw-scene-close]:visible,[data-testid=cw-morning-close]:visible,[data-testid=cw-return-close]:visible').first();
  if(await e.isVisible().catch(()=>false))await e.tap();
  await page.waitForTimeout(120);
 }
}
async function init(page,url,fixture){
 const clock=unwrap(unwrap(fixture.career[0].payload).delta).clockMs;
 await page.clock.setFixedTime(clock);await page.goto(url+'/?lang=en');
 await page.locator('[data-testid=hero-intro-go],[data-testid=wx-tab-home]').first().waitFor();await dismiss(page);await select(page,'wx-tab-home').waitFor();
 await page.evaluate(async value=>{
  const name=(await indexedDB.databases()).find(x=>x.name?.includes('ledger')).name;
  await new Promise((ok,no)=>{const q=indexedDB.open(name);q.onsuccess=()=>{const db=q.result,t=db.transaction(['career','claims'],'readwrite');for(const k of ['career','claims']){const st=t.objectStore(k);st.clear();for(const row of value[k])st.put(row);}t.oncomplete=()=>{db.close();ok()};t.onerror=()=>no(t.error);};q.onerror=()=>no(q.error);});
  localStorage.clear();sessionStorage.clear();for(const [k,v] of value.local??[])localStorage.setItem(k,v);
 },fixture);
 await page.reload();await select(page,'wx-tab-home').waitFor();await dismiss(page);await page.waitForTimeout(200);
 const before=protect(await snapshot(page));assert.deepEqual(before,protect(fixture),'Actual app did not preserve pinned authority');
 return before;
}
async function geometry(el){
 const g=await el.evaluate(e=>{const r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {width:r.width,height:r.height,centerHit:e===hit||e.contains(hit),clipped:r.x<0||r.y<0||r.right>innerWidth||r.bottom>innerHeight}});
 assert(g.width>=44&&g.height>=44&&g.centerHit&&!g.clipped,'Expected 44px unoccluded control');return g;
}
async function shots(page,before,photo){
 const id=n=>select(page,n);
 await id('wx-tab-matchday').tap();await id('wx-selected-rival-name').waitFor();
 const rival=(await id('wx-selected-rival-name').innerText()).trim(),play=await id('wx-play-now').innerText();
 assert(rival==='Camila & Diego'&&/title/i.test(play)&&await id('wx-play-now').isEnabled(),'Expected authentic eligible title setup');
 assert(!(await stars(page)).some(n=>n.shots?.length),'Carrier already contains stars; no artificial reset');
 const proof=[];
 for(const drill of DRILLS){
  await id('cw-practice-open').tap();await id('ph-shot-'+drill).tap();
  const stage=page.locator('main[data-shot-drill="'+drill+'"]'),active=page.locator('main[data-shot-drill="'+drill+'"][data-phase="ready"],main[data-shot-drill="'+drill+'"][data-phase="live"]'),ended=page.locator('main[data-shot-drill="'+drill+'"][data-phase="ended"]');
  await active.waitFor();await photo(drill+'-active');
  await ended.waitFor({timeout:40000});await id('academy-skill-repeat').waitFor();
  assert(!await id('shot-star-'+drill).isVisible(),'Auto did not remain unrewarded');
  assert.equal(await stage.locator('.shot-drill-actions').getAttribute('data-primary'),'again');
  const auto={contact:await id('rehearsal-contact').innerText(),again:await geometry(id('academy-skill-repeat')),back:await geometry(id('shot-drill-back'))};
  await photo(drill+'-auto');await id('academy-skill-repeat').tap();await active.waitFor();
  const box=await id('live-practice-court').boundingBox();assert(box);
  const cdp=await page.context().newCDPSession(page);
  // The normal gesture side is read from the app's existing preference, not an input/state injection.
  const left=await page.evaluate(()=>localStorage.getItem('padel_rtg_ordinary_premium_aim_on_left_v1')==='1');
  const origin={x:box.x+box.width*(left?.24:.76),y:box.y+box.height*.62,id:1},delta=drill==='glass'||drill==='lob'?{x:0,y:70}:{x:38,y:-68};
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[origin]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...origin,x:origin.x+delta.x,y:origin.y+delta.y}]});
  await ended.waitFor({timeout:40000});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
  await id('shot-star-'+drill).waitFor();assert.equal(await stage.locator('.shot-drill-actions').getAttribute('data-primary'),await id('shot-drill-play').isVisible()?'play':'back');if(await id('shot-drill-play').isVisible())await geometry(id('shot-drill-play'));
  const manual={contact:await id('rehearsal-contact').innerText(),point:await id('rehearsal-point-outcome').innerText(),star:await id('shot-star-'+drill).innerText(),again:await geometry(id('academy-skill-repeat')),back:await geometry(id('shot-drill-back')),gesture:delta,aimSide:left?'left':'right'};
  await photo(drill+'-manual');await id('shot-drill-back').tap();await id('wx-own-warmup-dialog').waitFor({state:'hidden'});await id('wx-selected-rival-name').waitFor();
  assert.equal((await id('wx-selected-rival-name').innerText()).trim(),rival);assert.equal(await id('wx-play-now').innerText(),play);assert(await id('wx-play-now').isEnabled());assert.deepEqual(protect(await snapshot(page)),before);
  proof.push({drill,auto,manual});
 }
 await page.reload();await id('wx-tab-home').waitFor();await dismiss(page);await id('wx-tab-matchday').tap();await id('wx-selected-rival-name').waitFor();
 assert.equal((await id('wx-selected-rival-name').innerText()).trim(),rival);assert.equal(await id('wx-play-now').innerText(),play);assert.deepEqual(protect(await snapshot(page)),before);
 await id('cw-practice-open').tap();assert.equal(await page.locator('.ph-shots button[data-star=true]').count(),4);assert((await stars(page)).some(n=>n.id===before.identity&&eq(n.shots,DRILLS)));
 await photo('hub-learned');return {rival,play,stars:DRILLS,drills:proof};
}
async function work(page,before,photo){
 const id=n=>select(page,n);await id('wx-tab-home').tap();await id('cn-home-actions').tap();await id('cn-home-work').tap();
 const sheet=id('cn-home-work-sheet'),bank=sheet.locator('.cn-work-bank');await bank.waitFor();
 // Sheet's native entry transition must finish before the screenshot; a
 // partially transparent sheet would be genuine state but not useful visual evidence.
 await page.waitForTimeout(300);
 const anchor=await bank.evaluate(e=>{const r=e.getBoundingClientRect();return {active:!!e.closest('dialog[open]'),visible:r.width>0&&r.height>0&&r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth};});
 assert(anchor.active&&anchor.visible,'Work bank is not on the active viewport');
 assert(before.inc?.bankCents>0,'Work requires authentic positive bank');const text=await bank.innerText();
 assert(text.includes('Home bank')&&text.includes('capacity'),'Expected actual bank/capacity readout');
 const collect=id('cw-room-bank'),expected=(before.inc.bankCents/100).toFixed(2);
 assert(text.includes(expected),'Work bank differs from genuine signed state');
 let collectText=null,target=null;
 // The genuine later60 carrier has a sub-dollar bank. The current player-facing
 // rule hides Collect below $1. Record that state, not a pretend ready button.
 if(before.inc.bankCents>=100){await collect.waitFor();assert(await collect.isEnabled(),'Expected actual collect affordance');collectText=await collect.innerText();assert(collectText.includes(expected),'Collect amount differs from signed bank');target=await geometry(collect);}
 else assert(!await collect.isVisible(),'Sub-dollar bank must not present Collect');
 await photo('work-bank',{animations:'disabled'});assert.deepEqual(protect(await snapshot(page)),before);
 return {bankCents:before.inc.bankCents,bankText:text,collectText,target,collectVisible:target!==null,collected:false};
}
async function run(args){
 if(!args.length||args.includes('--help')){console.log('node scripts/qa/atlas-optional-evidence.mjs --source CLEAN --index QA_INDEX --runtime-manifest NATIVE_MANIFEST --out NEW_DIR --families shots,work [--previous OPTIONAL_MANIFEST] [--sizes 320x568,390x664]');return;}
 const f={};for(let i=0;i<args.length;i+=2){assert(/^--(source|index|runtime-manifest|out|families|previous|sizes)$/.test(args[i])&&args[i+1],'Unknown or incomplete option');f[args[i].slice(2)]=args[i+1];}
 assert(f.source&&f.index&&f['runtime-manifest']&&f.out&&f.families,'Explicit source/index/runtime-manifest/out/families required');
 const root=path.resolve(f.source),out=path.resolve(f.out),index=read(f.index),runtime=read(f['runtime-manifest']),candidate=sourceOf(root);clean(root);
 assert(!out.startsWith(root+path.sep)&&!fs.existsSync(out),'New output must be outside served source');
 assert(index.version===1&&index.sample==='detached-disposable-qa'&&runtime.version===1&&eq(runtime.candidate,candidate)&&runtime.registerHash===hash(f.index)&&fullHash(runtime.packageHash)&&fullHash(runtime.entryHash),'Require exact-source runtime and disposable QA index pins');
 const families=f.families.split(','),sizes=(f.sizes??'320x568,390x664').split(',');
 assert(new Set(families).size===families.length&&families.every(k=>Object.hasOwn(FAMILIES,k))&&new Set(sizes).size===sizes.length&&sizes.every(s=>['320x568','390x664'].includes(s)),'Choose known families and supported viewports');
 const previous=f.previous?read(f.previous):null,runnerSha=sha(hash(fileURLToPath(import.meta.url))+hash(fileURLToPath(new URL('./browser-helpers.mjs',import.meta.url))));
 const manifest={version:1,kind:'optional-native-evidence',candidate,packageHash:runtime.packageHash,entryHash:runtime.entryHash,indexSha:hash(f.index),runtimeManifestSha:hash(f['runtime-manifest']),runnerSha,entries:[],scope:'Supplemental PARTIAL native states only, no Atlas register/count changes, no human/device grade'};
 const started=performance.now(),todo=[];fs.mkdirSync(out,{recursive:true});
 for(const family of families){
  const recipe=FAMILIES[family],ref=index.samples?.[recipe.sample];
  assert(ref?.sample==='detached-disposable-qa'&&fullHash(ref.sha256)&&fullSha(ref.producer?.commit)&&fullSha(ref.producer?.tree)&&git(root,'rev-parse',ref.producer.commit+'^{tree}')===ref.producer.tree,'Fixture producer missing or invalid');
  const file=safeChild(path.dirname(path.resolve(f.index)),ref.path);assert.equal(hash(file),ref.sha256,'Carrier hash differs');
  const original=read(file),fixture=original.career?original:{...original,career:[original.row]};const held=protect(fixture);assert.equal(held.seq,ref.seq);assert.equal(held.claims.length,ref.claims);
  for(const viewport of sizes){
   const pin={candidate,packageHash:runtime.packageHash,entryHash:runtime.entryHash,fixtureSha:ref.sha256,recipeSha:sha(JSON.stringify({runnerSha,family,recipe})),viewport,family};
   const entry={...pin,fixtureProducer:ref.producer,relatedIds:recipe.relatedIds,status:'UNKNOWN',verified:false,images:[],action:'capture',error:null};manifest.entries.push(entry);
   const prior=previous?.kind==='optional-native-evidence'&&previous.entries?.find(x=>x.family===family&&x.viewport===viewport);
   if(prior&&reuseMatches(prior,pin,recipe.stages)){
    try{for(const image of prior.images){const src=safeChild(path.dirname(path.resolve(f.previous)),image.path);assert(fullHash(image.sha256)&&hash(src)===image.sha256,'Image hash differs');const dest=family+'--'+viewport+'--'+image.stage+'.jpg';fs.copyFileSync(src,path.join(out,dest));entry.images.push({...image,path:dest});}assert(prior.proof&&prior.protectedHash===sha(JSON.stringify(held)),'Missing immutable ledger witness');Object.assign(entry,{status:'PARTIAL',verified:true,action:'reuse',proof:prior.proof,protectedHash:prior.protectedHash});continue;}catch{entry.images=[];}
   }
   todo.push({entry,recipe,fixture,held,file});
  }
 }
 if(todo.length){
  const dist=path.join(root,'dist-release');
  assert.equal(packageHash(dist),runtime.packageHash,'Built release bytes differ');assert.equal(hash(path.join(dist,'index.html')),runtime.entryHash);
  const {chromium,serve}=await import('./browser-helpers.mjs');const {server,url}=await serve(dist),browser=await chromium.launch({headless:true,...(process.env.CHROME_EXECUTABLE?{executablePath:process.env.CHROME_EXECUTABLE}:{})});
  try{for(const {entry,recipe,fixture,held,file} of todo){
   const [width,height]=entry.viewport.split('x').map(Number),ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true,locale:'en-US'}),page=await ctx.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(String(e)));page.setDefaultTimeout(10000);
   try{
    const before=await init(page,url,fixture);assert.deepEqual(before,held);
    const photo=async (stage,options={})=>{assert(!errors.length,'Browser error: '+errors[0]);assert.deepEqual(protect(await snapshot(page)),before);const rel=entry.family+'--'+entry.viewport+'--'+stage+'.jpg';await page.screenshot({path:path.join(out,rel),type:'jpeg',quality:86,...options});entry.images.push({stage,path:rel,sha256:hash(path.join(out,rel))});};
    entry.proof=await (entry.family==='shots'?shots(page,before,photo):work(page,before,photo));assert(eq(entry.images.map(x=>x.stage),recipe.stages)&&!errors.length);assert.equal(hash(file),entry.fixtureSha);
    Object.assign(entry,{status:'PARTIAL',verified:true,protectedHash:sha(JSON.stringify(held))});
   }catch(e){entry.error=String(e.message).slice(0,300);}finally{await ctx.close();}
  }}finally{await browser.close();server.close();}
  assert.equal(packageHash(dist),runtime.packageHash,'Release bytes changed during capture');
 }
 clean(root);assert.deepEqual(sourceOf(root),candidate);manifest.elapsedMs=Math.round(performance.now()-started);
 fs.writeFileSync(path.join(out,'optional-manifest.json'),JSON.stringify(manifest,null,2));
 console.log(JSON.stringify({candidate,captured:manifest.entries.filter(e=>e.verified&&e.action==='capture').length,reused:manifest.entries.filter(e=>e.action==='reuse').length,failed:manifest.entries.filter(e=>!e.verified).map(e=>({family:e.family,viewport:e.viewport,error:e.error})),elapsedMs:manifest.elapsedMs}));
 if(manifest.entries.some(e=>!e.verified))process.exitCode=1;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await run(process.argv.slice(2));
