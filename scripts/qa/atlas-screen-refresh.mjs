/** Deterministic, disposable browser screenshot refresh. No AI scores, network,
 * game transactions, real player archives, Atlas writes or arbitrary clicks.
 * See atlas-screen-refresh.md for the CLI and evidence contract. */
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {recipes,changeImpact,reuseEligible,missingReason} from './atlas-screen-recipes.mjs';
import {parseGitChanges} from './affected-checks.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex'), hashFile=p=>sha(fs.readFileSync(p));
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const assert=(v,m)=>{if(!v)throw Error(m);};
const fullSha=v=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v);
const fullHash=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const unwrap=x=>{while(typeof x==='string'||x?.payload)x=typeof x==='string'?JSON.parse(x):x.payload;return x;};
const git=(root,...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:32*1024*1024});
const inside=(dir,p)=>{const x=path.resolve(dir,p);assert(x.startsWith(dir+path.sep),'Path must stay inside its approved manifest directory');return x;};
const clean=root=>assert(!git(root,'status','--porcelain','--untracked-files=normal').trim(),'Exact source checkout must be clean before capture/build');
const treeOf=root=>({commit:git(root,'rev-parse','HEAD').trim(),tree:git(root,'rev-parse','HEAD^{tree}').trim()});
function allFiles(dir) {
 const walk=(d)=>fs.readdirSync(d,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name)).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):e.isFile()?[path.join(d,e.name)]:[]);
 return walk(dir);
}
const packageHash=dir=>sha(JSON.stringify(allFiles(dir).map(p=>[path.relative(dir,p),hashFile(p)])));
const stable=x=>JSON.stringify(x);
const sortedClaims=c=>[...c].sort((a,b)=>String(a.slot).localeCompare(String(b.slot)));
function protect(raw) {
 const h=unwrap(raw.career[0].payload),d=unwrap(h.delta);
 return {seq:d.matchSeq,identity:d.athlete.createdAtMs,wins:d.wins,cleared:d.cleared,titles:d.titles,
  claims:sortedClaims(raw.claims),bank:d.bankCents,xp:d.xp,housing:d.housing,gear:d.equipment,kit:d.athleteKit,learned:d.learned,equipped:d.equipped,inc:h.inc,world:d.world,athlete:d.athlete,rpg:h.rpg,archive:d.archive,axes:d.athlete.axes,economy:d.athlete.economy,
  result:h.result,reservation:h.reservation,interrupted:h.interrupted,draft:d.draft,living:d.livingV1,tour:d.tour,rating:d.ratingTestV1,training:d.training,development:d.development};
}
function inputs(indexFile) {
 const index=read(indexFile),dir=path.dirname(indexFile);
 assert(index.version===1&&index.sample==='detached-disposable-qa','Require an explicitly detached disposable QA input index');
 assert(Array.isArray(index.register)&&index.register.every(r=>/^UX-(S\d{2}|U\d{2}|AG\d{2})$/.test(r.id)),'Register must supply screen IDs from Atlas (not journeys)');
 assert(new Set(index.register.map(r=>r.id)).size===index.register.length,'Duplicate register screen ID');
 const samples={fresh:{key:'fresh',kind:'fresh-browser',sha:null,seq:0},livingFresh:{key:'livingFresh',kind:'fresh-browser-living',sha:null,seq:0,clock:1796800400000}};
 for(const [key,ref] of Object.entries(index.samples??{})){
  assert(key!=='fresh'&&ref.sample==='detached-disposable-qa'&&fullSha(ref.producer?.commit)&&fullSha(ref.producer?.tree)&&fullHash(ref.sha256),'Pinned QA fixture provenance required');
  const file=inside(dir,ref.path);assert(hashFile(file)===ref.sha256,'Fixture bytes do not match pin');
  const raw=read(file),value=raw.career?raw:{...raw,career:raw.row?[raw.row]:[]};assert(Array.isArray(value.career)&&value.career.length===1&&Array.isArray(value.claims)&&Number.isSafeInteger(ref.seq),'Expected signed career and claims export');
  const protectedValue=protect(value), d=unwrap(unwrap(value.career[0].payload).delta);
  assert(protectedValue.seq===ref.seq,'Fixture sequence differs from pin');
  assert(value.claims.length===ref.claims,'Fixture claim count differs from pin');
  samples[key]={key,kind:'signed-qa-carrier',file,sha:ref.sha256,seq:ref.seq,producer:ref.producer,value,protected:protectedValue,clock:d.clockMs,identity:unwrap(value.career[0].payload).identity};
 }
 return {register:index.register,samples,indexHash:hashFile(indexFile)};
}
const sel=(page,id)=>page.getByTestId(id).filter({visible:true}).first();
async function dismiss(page) {
 // Only real intro/optional chapter/return presentation controls. No reward,
 // Play, training, purchase, equip, or player-data settings are touched.
 for(let i=0;i<8;i++){
  const target=page.locator('[data-testid=hero-intro-go]:visible,[data-testid=cw-scene-close]:visible,[data-testid=cw-morning-close]:visible,[data-testid=cw-return-close]:visible').first();
  if(!await target.isVisible().catch(()=>false)){if(i<2){await page.waitForTimeout(120);continue;}break;}
  await target.tap();
  await page.waitForTimeout(120);
 }
}
async function snapshot(page) {
 return page.evaluate(async()=>{const list=await indexedDB.databases(),name=list.find(x=>x.name?.includes('ledger'))?.name;
  if(!name)throw Error('ledger unavailable');
  return new Promise((ok,no)=>{const q=indexedDB.open(name);q.onsuccess=()=>{const db=q.result,t=db.transaction(['career','claims']),a=t.objectStore('career').getAll(),c=t.objectStore('claims').getAll();t.oncomplete=()=>{db.close();ok({career:a.result,claims:c.result});};t.onerror=()=>no(t.error);};q.onerror=()=>no(q.error);});
 });
}
async function init(page,url,sample,mode) {
 const caseMode=mode==='case-flow'||mode==='receipt-case-readback',livingMode=sample.kind==='fresh-browser-living';
 if(sample.kind==='signed-qa-carrier')await page.clock.setFixedTime(caseMode?Number(sample.identity):sample.clock);
 if(livingMode)await page.clock.setFixedTime(sample.clock);
 await page.goto(url+(livingMode?'/?career=living&lang=en':'/?lang=en'));
 await page.locator('[data-testid=hero-intro-go],[data-testid=wx-tab-home]').first().waitFor();
 await dismiss(page);await sel(page,'wx-tab-home').waitFor();
 if(sample.kind==='signed-qa-carrier'){
  await page.evaluate(async ({value,caseMode,identity})=>{
   const name=(await indexedDB.databases()).find(x=>x.name?.includes('ledger')).name;
   await new Promise((ok,no)=>{const q=indexedDB.open(name);q.onsuccess=()=>{const db=q.result,t=db.transaction(['career','claims'],'readwrite');for(const k of ['career','claims']){const st=t.objectStore(k);st.clear();for(const row of value[k])st.put(row);}t.oncomplete=()=>{db.close();ok();};t.onerror=()=>no(t.error);};q.onerror=()=>no(q.error);});
   const noteKey='padel_rtg_career_world_sealed_cases_v1';const originalNote=caseMode?localStorage.getItem(noteKey):null;
   if(caseMode){const n=JSON.parse(originalNote??'null');if(!n||n.id!==identity||n.from!==0||n.opened.length!==0)throw Error('Refuse case readback: no real app-generated empty-career reveal note');}
   localStorage.clear();sessionStorage.clear();if(originalNote)localStorage.setItem(noteKey,originalNote);
   for(const [k,v] of value.local??[])localStorage.setItem(k,v);
  },{value:sample.value,caseMode,identity:sample.identity});
  if(caseMode)await page.clock.setFixedTime(sample.clock);
  if(mode==='receipt-readback'||mode==='receipt-case-readback'){
   const h=unwrap(sample.value.career[0].payload),r=h.result?.receipt;
   assert(r&&r.seq===sample.seq&&r.identity===h.identity&&sample.value.claims.some(c=>c.state==='applied'&&c.matchId===r.matchId&&c.outcomeDigest===r.outcomeDigest),'Receipt must have exact matching applied claim');
   await page.evaluate(async ({id,r,matchId})=>{const db=(await indexedDB.databases()).find(x=>x.name?.includes('ledger'))?.name;sessionStorage.setItem(db+':pending-receipt',JSON.stringify([id,r,matchId]));},{id:h.identity,r:r.reservation,matchId:r.matchId});
   await page.reload();await sel(page,'unified-result').waitFor();
  }else{await page.reload();await sel(page,'wx-tab-home').waitFor();await dismiss(page);}
 }
 // Wait for real signed row decode/presentation, then verify exactly what the real app loaded.
 await page.waitForTimeout(200);
 const raw=await snapshot(page),p=protect(raw);
 if(livingMode){const dbs=await page.evaluate(()=>indexedDB.databases());assert(dbs.length===1&&dbs[0].name.endsWith('_living_home_test_v1')&&p.living?.v===1,'Refuse Living on non-isolated profile');return livingWitness(raw);}
 assert(p.seq===sample.seq,'App did not load pinned fixture sequence');
 assert(sample.kind==='signed-qa-carrier'?stable(p)===stable(sample.protected):p.claims.length===0&&!p.draft,'App authority did not preserve fixture / fresh conditions');
 return p;
}
async function closeSheets(page) {
 for(let i=0;i<4;i++){
  const d=page.locator('dialog[open]:visible,[role=dialog][aria-modal=true]:visible').last();
  if(!await d.isVisible().catch(()=>false))break;
  const button=d.locator('.cw-sheet-close,[aria-label="Close"],.cw-shop-close').first();
  if(await button.isVisible().catch(()=>false))await button.tap();
  else await page.keyboard.press('Escape');
  await page.waitForTimeout(100);
 }
 // A lingering modal must not produce a false anchor from the underlying view.
 assert(await page.locator('dialog[open]:visible,[role=dialog][aria-modal=true]:visible').count()===0,'Previous modal could not close');
}
// The actual case button pulses, so Playwright's stability requirement may
// reject a visibly tappable target. Use a real touchscreen tap only after
// checking the center hit, never invoke the DOM handler or force-click.
async function realTap(page,id) {
 const t=sel(page,id);await t.waitFor();
 const b=await t.evaluate(e=>{const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;return {x,y,hit:!e.disabled&&e.contains(document.elementFromPoint(x,y))};});
 assert(b.hit,'Real touch target not hit: '+id);await page.touchscreen.tap(b.x,b.y);
}
async function seekCase(page,target) {
 const dialog=sel(page,'cw-case');
 if(!await dialog.isVisible().catch(()=>false)){await realTap(page,'cw-case-open');await dialog.waitFor();}
 const order=['opening','item','cash','pp','summary'];
 for(let i=0;i<6;i++){
  const at=await dialog.getAttribute('data-page');if(at===target)return;
  assert(order.indexOf(at)<order.indexOf(target),'Case stage already passed: '+at);
  if(at==='opening'){try{await realTap(page,'cw-case-reveal');}catch{ /* genuine timer may finish concurrently; wait for item */ }await page.locator('[data-testid=cw-case][data-page=item]').waitFor();}
  else{await realTap(page,'cw-case-advance');await page.locator('[data-testid=cw-case]:not([data-page="'+at+'"])').waitFor();}
 }
 throw Error('Could not reach real case page '+target);
}

/** The only authorized lifecycle is a fresh disposable Living Home with real
 * push-ups UI start/stop and two bounded clock changes through app persistence.
 * Every field except the exact power exercise/clock/drill-counter fields stays
 * immutable, including Cash, PP, awards, archive, match and all other athletes. */
const LIVING_SEED=1796800400000,LIVING_BAR=7200000,LIVING_REST=30000;
function livingWitness(raw){
 const h=unwrap(raw.career[0].payload),d=unwrap(h.delta),life=d.livingV1;
 assert(life?.v===1&&d.matchSeq===0&&raw.claims.length===0&&!d.draft&&!h.result&&!h.reservation&&!h.interrupted,'Living capture is fresh isolated match-free only');
 const normal=structuredClone({h:{...h,delta:d},claims:sortedClaims(raw.claims)});
 const x=normal.h.delta,y=normal.h.inc;
 const facts={life,clock:d.clockMs,power:d.athlete.axes.power,effort:d.development.effort.power,exactPower:d.development.exact?.power??null,drillCount:h.inc.world.drills.power,drilled:h.inc.world.drilled,seq:d.matchSeq,claims:raw.claims.length};
 delete x.livingV1;delete x.clockMs;delete x.athlete.axes.power;delete x.development.effort.power;
 if(x.development.exact){delete x.development.exact.power;if(!Object.keys(x.development.exact).length)delete x.development.exact;}
 delete y.seen.clockMs;delete y.world.drills.power;delete y.world.drilled;
 return {facts,immutableHash:sha(stable(normal))};
}
function verifyLivingStage(w,stage,initial){
 assert(w.immutableHash===initial.immutableHash,'Non-authorized Living fields changed (including saved economy, claims, other stats or kit)');
 const f=w.facts,l=f.life;
 const fresh=stage==='fresh'||stage==='chooser',active=stage==='active',elapsed=stage==='stop-preview'||stage==='stopped',rest=stage==='rest-home'||stage==='rest-sheet',wake=stage==='wake-home'||stage==='wake-sheet';
 const same=(a,b)=>stable(a)===stable(b);
 assert(f.clock===LIVING_SEED+(elapsed?300000:rest?LIVING_BAR:wake?LIVING_BAR+LIVING_REST:0),'Living clock not exact authorized checkpoint');
 const expectedPower=rest||wake?8:4, expectedCount=elapsed||rest||wake?1:0;
 assert(f.power===expectedPower&&f.effort===(elapsed?6:0)&&f.drillCount===expectedCount&&same(f.drilled,expectedCount?['power']:[]),'Unexpected exercise or drill-count result');
 assert(same(f.exactPower,elapsed?{level:4,effort:6}:rest||wake?{level:8,effort:0}:null),'Unexpected exact Power effort/rank');
 assert(same(l.endurance,{level:5,effort:0}),'Unrelated Endurance changed');
 if(fresh)assert(l.energyMs===LIVING_BAR&&!l.now&&!l.last&&!l.tired,'Fresh Living must be ready');
 if(active||stage==='stop-preview')assert(l.energyMs===LIVING_BAR-(elapsed?300000:0)&&same(l.now,{drill:'pushups',ms:elapsed?300000:0,carry:[elapsed?250000:0],from:[4]})&&!l.last&&!l.tired,'Actual started push-ups not persisted');
 if(stage==='stopped')assert(l.energyMs===LIVING_BAR-300000&&!l.now&&!l.tired&&same(l.last,{drill:'pushups',ms:300000,from:[4],to:[4],end:'stopped'}),'Actual stop did not preserve effort without restart');
 if(rest||wake)assert(l.energyMs===(rest?0:LIVING_BAR)&&Boolean(l.tired)===rest&&!l.now&&same(l.last,{drill:'pushups',ms:LIVING_BAR,from:[4],to:[8],end:'tired'}),'Actual exhausted or woken state does not match law');
 return w;
}
async function livingHome(page){await closeSheets(page);await sel(page,'wx-tab-home').tap();}
async function livingSheet(page){
 if(await sel(page,'living-training').isVisible().catch(()=>false))return;
 await livingHome(page);await sel(page,'lh-hero').tap();await sel(page,'living-training').waitFor();
}
async function livingReload(page,clock){
 await page.clock.setFixedTime(clock);await page.reload();await sel(page,'wx-tab-home').waitFor();await dismiss(page);await livingHome(page);await page.waitForTimeout(200);
}
async function seekLiving(page,stage){
 const life=async()=>livingWitness(await snapshot(page)).facts.life;
 const start=async()=>{let l=await life();if(!l.now&&!l.last){await livingSheet(page);await sel(page,'lh-drill-pushups').tap();await realTap(page,'cn-lh-action');await sel(page,'living-training').waitFor({state:'hidden'});await page.waitForTimeout(200);}};
 const elapsed=async()=>{await start();const l=await life();if(l.now?.ms===0)await livingReload(page,LIVING_SEED+300000);};
 const rest=async()=>{await start();const l=await life();if(l.now?.ms===0)await livingReload(page,LIVING_SEED+LIVING_BAR);};
 if(stage==='fresh')await livingHome(page);
 else if(stage==='chooser'){await livingSheet(page);await sel(page,'lh-drill-pushups').tap();}
 else if(stage==='active'){await start();await livingHome(page);}
 else if(stage==='stop-preview'){await elapsed();await livingSheet(page);}
 else if(stage==='stopped'){await elapsed();await livingSheet(page);if((await life()).now){await realTap(page,'cn-lh-action');await page.waitForTimeout(250);}}
 else if(stage==='rest-home'||stage==='rest-sheet'){await rest();if(stage==='rest-sheet')await livingSheet(page);else await livingHome(page);}
 else if(stage==='wake-home'||stage==='wake-sheet'){await rest();if((await life()).tired)await livingReload(page,LIVING_SEED+LIVING_BAR+LIVING_REST);if(stage==='wake-sheet')await livingSheet(page);else await livingHome(page);}
 else throw Error('Unknown Living stage');
}

const practiceProgress=new WeakMap();
async function seekPractice(page,stage){
 let state=practiceProgress.get(page);
 if(!state){
  await closeSheets(page);await sel(page,'wx-tab-matchday').tap();await sel(page,'wx-selected-rival-name').waitFor();
  const rival=(await sel(page,'wx-selected-rival-name').innerText()).trim(),play=sel(page,'wx-play-now');
  assert(rival==='Camila & Diego'&&await play.isEnabled()&&/title/i.test(await play.innerText()),'Practice route is not the same eligible signed title setup');
  state={rival,phase:'opening'};practiceProgress.set(page,state);
  await sel(page,'cw-practice-open').tap();
  // Current Matchday opens a Practice hub; older layouts start Free rally directly.
  // Select only the actual General/Free rally action, not a skill or friendly set.
  const general=sel(page,'ph-general'),warmup=sel(page,'wx-own-warmup-dialog');
  await general.or(warmup).first().waitFor();
  if(await general.isVisible())await general.tap();
  await warmup.waitFor();await sel(page,'cw-practice-hint').waitFor();state.phase='active';
 }
 if(stage==='active')assert(state.phase==='active','Actual Practice already ended');
 else{
  if(state.phase==='active'){await sel(page,'cw-practice-end').waitFor({timeout:50000});assert(/No score or rewards/.test(await sel(page,'cw-practice-end').innerText()),'Practice completion must remain unrewarded');state.phase='complete';}
  if(stage==='returned'&&state.phase==='complete'){await sel(page,'cw-practice-back').tap();await sel(page,'wx-own-warmup-dialog').waitFor({state:'hidden'});await sel(page,'wx-selected-rival-name').waitFor();const rival=(await sel(page,'wx-selected-rival-name').innerText()).trim();const play=sel(page,'wx-play-now');assert(rival===state.rival&&await play.isEnabled()&&/title/i.test(await play.innerText())&&!await sel(page,'wx-play-live').isVisible().catch(()=>false),'Practice did not return to same unstarted title set');state.phase='returned';}
  assert(state.phase===stage,'Practice lifecycle did not reach declared stage');
 }
}
async function routeCapture(page,variant) {
 if(!['receipt-readback','receipt-case-readback','case-flow','court-readback','living-stop','living-rest','practice-return'].includes(variant.mode))await closeSheets(page);
 if(variant.practiceStage)await seekPractice(page,variant.practiceStage);
 else if(variant.livingStage)await seekLiving(page,variant.livingStage);
 else if(variant.mode==='court-readback'){
  if(!await sel(page,'live-practice-court').isVisible().catch(()=>false)){
   await sel(page,'wx-tab-home').tap();await sel(page,'wx-home-play').tap();await sel(page,'wx-play-live').tap();await sel(page,'live-practice-court').waitFor();
  }
  if(variant.courtStage!=='live'){
   const pause=page.getByRole('button',{name:'Pause',exact:true});if(await pause.isVisible().catch(()=>false))await pause.tap();
   await sel(page,'pause-matchup-cast').waitFor();
  }
  if(variant.courtStage==='menu')await sel(page,'court-settings-open').tap();
 }else if(variant.mode==='case-flow'){
  await seekCase(page,variant.casePage??'summary');
  if(variant.reload)await realTap(page,'cw-case-done');
 }else for(const id of variant.steps){
  const button=typeof id==='object'?page.locator(id.selector).filter({visible:true}).first():sel(page,id);await button.waitFor();
  if((await button.getAttribute('aria-selected'))!=='true'&&(await button.getAttribute('aria-current'))!=='page'){
   await button.tap();await page.waitForTimeout(130);
  }
 }
 if(variant.casePage)await page.locator('[data-testid=cw-case][data-page="'+variant.casePage+'"]').waitFor();
 if(variant.reload){await page.reload();await sel(page,'wx-tab-home').waitFor();await dismiss(page);assert(await page.locator('[data-testid=cw-case-open]:visible').count()===0,'Earned reveal note did not persist');}
 const anchor=sel(page,variant.anchor);await anchor.waitFor();
 await page.evaluate(()=>{const d=document.querySelector('dialog[open] .cw-sheet-body');if(d)d.scrollTop=0;const x=document.querySelector('.x2-main');if(x)x.scrollTop=0;document.scrollingElement.scrollTop=0;});
 if(variant.scroll)await anchor.evaluate(e=>e.scrollIntoView({block:'start',behavior:'instant'}));
 if(variant.mode!=='court-readback')await page.evaluate(async()=>{const bounded=p=>Promise.race([p,new Promise(resolve=>setTimeout(resolve,1200))]);await bounded(document.fonts.ready);const images=[...document.images].filter(e=>e.getBoundingClientRect().top<innerHeight&&e.getBoundingClientRect().bottom>0);await bounded(Promise.all(images.map(e=>e.complete?Promise.resolve():e.decode().catch(()=>{}))));});
 return anchor.evaluate((e,primary)=>{const r=e.getBoundingClientRect(),d=document.querySelector('.x2-dock')?.getBoundingClientRect(),m=document.querySelector('dialog[open]')??document.querySelector('[role=dialog][aria-modal=true]');const ui=m??document.querySelector('main')??document.body;const t=primary?[...ui.querySelectorAll('[data-testid]')].find(x=>x.dataset.testid===primary&&x.getClientRects().length):null;
 const measure=t=>{if(!t)return null;const b=t.getBoundingClientRect(),top=Math.max(0,b.top),bottom=Math.min(innerHeight,m?innerHeight:d?.top??innerHeight,b.bottom),left=Math.max(0,b.left),right=Math.min(innerWidth,b.right);const visibleWidth=Math.max(0,right-left),visibleHeight=Math.max(0,bottom-top);const hit=visibleWidth>0&&visibleHeight>0&&t.contains(document.elementFromPoint((left+right)/2,(top+bottom)/2));return {testId:primary,label:t.innerText.trim().slice(0,200),width:b.width,height:b.height,visibleWidth,visibleHeight,clipped:visibleHeight+0.5<b.height||visibleWidth+0.5<b.width,hit,disabled:Boolean(t.disabled),touch44:b.width>=44&&b.height>=44};};
 return {primary:measure(t),renderedScreenTextSample:ui.innerText.trim().replace(/\s+/g,' ').slice(0,240),top:r.top,bottom:r.bottom,width:r.width,height:r.height,dockTop:d?.top??innerHeight,visibleInViewport:r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth,
  dialog:m?.dataset.testid??null,anchorInActiveDialog:!m||m.contains(e),overflow:document.documentElement.scrollWidth>innerWidth};},variant.primary);
}
const write=(p,x)=>fs.writeFileSync(p,JSON.stringify(x,null,2)+'\n');
async function run(args) {
 if(args.includes('--help')||!args.length){console.log('node scripts/qa/atlas-screen-refresh.mjs --source <clean checkout> --index <QA index.json> --out <new directory> [--previous <manifest.json>] [--sizes 320x568,390x664] [--ids UX-S03,UX-S16]');return;}
 const flags={};for(let i=0;i<args.length;i+=2){assert(/^--(source|index|out|previous|sizes|ids)$/.test(args[i])&&args[i+1],'Unknown or incomplete option');flags[args[i].slice(2)]=args[i+1];}
 assert(flags.source&&flags.index&&flags.out,'source/index/out required');
 const root=path.resolve(flags.source), indexFile=path.resolve(flags.index), out=path.resolve(flags.out);
 clean(root);const candidate=treeOf(root), start=performance.now(),input=inputs(indexFile);
 for(const sample of Object.values(input.samples))if(sample.producer)assert(git(root,'rev-parse',sample.producer.commit+'^{tree}').trim()===sample.producer.tree,'Pinned carrier producer tree is absent or mismatched');
 assert(!out.startsWith(root+path.sep),'Output must be outside the served source checkout');
 assert(!fs.existsSync(out),'Output directory must be new; do not overwrite evidence');
 const sizes=(flags.sizes??'320x568,390x664').split(',');assert(sizes.every(s=>/^\d{3,4}x\d{3,4}$/.test(s)),'Invalid viewport');
 const requested=new Set(flags.ids?.split(',')??input.register.map(r=>r.id));assert([...requested].every(i=>input.register.some(r=>r.id===i)),'Requested ID absent from current Atlas register');
 const runnerSha=sha(hashFile(fileURLToPath(import.meta.url))+hashFile(fileURLToPath(new URL('./atlas-screen-recipes.mjs',import.meta.url))));
 let previous=null,previousDir=null,impact={all:true,families:[],unknown:[]},changes=[];
 if(flags.previous){
  previousDir=path.dirname(path.resolve(flags.previous));previous=read(flags.previous);
  assert(previous.version===1&&fullSha(previous.candidate?.commit)&&fullSha(previous.candidate?.tree),'Previous refresh manifest is not valid');
  assert(git(root,'rev-parse',previous.candidate.commit+'^{tree}').trim()===previous.candidate.tree,'Previous source tree not present/matching');
  changes=parseGitChanges(git(root,'diff','--no-ext-diff','--no-renames','--name-status','-z',previous.candidate.commit,candidate.commit,'--'));impact=changeImpact(changes);
 }
 fs.mkdirSync(out,{recursive:true});
 const manifest={version:1,candidate,registerHash:input.indexHash,runnerSha,scope:'Native emulated capture evidence only; FULL means all mapped variants of the stated screen scope, not UX grade, product maturity, human/physical acceptance or production adoption.',changes,impact,rows:[],timing:{},packageHash:null};
 const todo=[];const output=path.join(out,'manifest.json');const save=()=>write(output,manifest);
 for(const row of input.register){
  const recipe=recipes[row.id],r={id:row.id,name:row.name,family:recipe?.family??null,coverage:recipe?.coverage??null,status:'UNKNOWN',captures:[],reason:null};manifest.rows.push(r);
  if(!recipe){r.reason=missingReason(row.id);continue;}
  if(!requested.has(row.id)){r.reason='not requested; no current evidence claimed';continue;}
  for(const variant of recipe.variants)for(const viewport of sizes){
   const sample=input.samples[variant.sample],recipeSha=sha(stable({runnerSha,row:row.id,variant})),imagePath=row.id+'--'+variant.id+'--'+viewport+'.jpg';
   const c={route:variant.id,viewport,fixtureKey:variant.sample,fixtureKind:sample?.kind??null,captureMode:variant.mode??'ordinary',fixtureSha:sample?.sha??null,recipeSha,scope:variant.scope,authenticated:false,action:'capture',image:null,error:null};r.captures.push(c);
   if(!sample){c.error='pinned fixture unavailable';continue;}
   const prior=previous?.rows.find(x=>x.id===row.id)?.captures.find(x=>x.route===variant.id&&x.viewport===viewport);
   if(prior&&reuseEligible({prior,route:variant.id,viewport,fixtureSha:sample.sha,recipeSha,impact,family:recipe.family})){
    try{const old=inside(previousDir,prior.image.path);assert(hashFile(old)===prior.image.sha256,'Prior image hash changed');assert(fullSha(prior.capturedAtSource?.commit)&&fullSha(prior.capturedAtSource?.tree)&&git(root,'rev-parse',prior.capturedAtSource.commit+'^{tree}').trim()===prior.capturedAtSource.tree,'Prior capture provenance is invalid');assert(fullHash(prior.capturedPackageHash)&&fullHash(prior.capturedEntryHash),'Prior package provenance is missing');let nativeState=null;if(variant.livingStage){const ns=prior.nativeState;assert(ns&&ns.profile==='living_home_test_v1'&&fullHash(ns.sha256)&&fullHash(ns.immutableHash),'Prior Living state witness missing');const pathOld=inside(previousDir,ns.path);assert(hashFile(pathOld)===ns.sha256,'Prior Living raw witness changed');const dest=imagePath.replace(/\.jpg$/,'.state.json');fs.copyFileSync(pathOld,path.join(out,dest));nativeState={...ns,path:dest};}
     fs.copyFileSync(old,path.join(out,imagePath));
     Object.assign(c,{authenticated:true,action:'reuse',image:{path:imagePath,sha256:prior.image.sha256},capturedAtSource:prior.capturedAtSource,capturedPackageHash:prior.capturedPackageHash,capturedEntryHash:prior.capturedEntryHash,observed:prior.observed,nativeState,provenance:sample.producer??null,reuseEvidence:{priorCandidate:previous.candidate,unchangedDependencyScope:recipe.family,changes}});
     continue;
    }catch{ /* a missing or altered prior image is always recaptured */ }
   }
   todo.push({r,c,variant,sample,viewport,imagePath});
  }
 }
 save();
 if(todo.length){
  const buildStart=performance.now();
  // Rebuild once from exact clean source checkout; no trusting stale dist bytes.
  execFileSync('npm',['run','build:release'],{cwd:root,stdio:['ignore',fs.openSync(path.join(out,'build.log'),'w'),fs.openSync(path.join(out,'build.stderr.log'),'w')]});
  clean(root);assert(stable(treeOf(root))===stable(candidate),'Source moved during build');
  const dist=path.join(root,'dist-release');manifest.packageHash=packageHash(dist);manifest.entryHash=hashFile(path.join(dist,'index.html'));manifest.timing.buildMs=Math.round(performance.now()-buildStart);
  const {chromium,serve}=await import('./browser-helpers.mjs');const {server,url}=await serve(dist);const browser=await chromium.launch({headless:true,...(process.env.CHROME_EXECUTABLE?{executablePath:process.env.CHROME_EXECUTABLE}:{})});
  const groups=new Map();for(const t of todo){const key=t.sample.key+'|'+t.viewport+'|'+(t.variant.mode??'ordinary');groups.set(key,[...(groups.get(key)??[]),t]);}
  const captureStart=performance.now();
  try{
   for(const items of groups.values()){
    const {sample,viewport}=items[0],[width,height]=viewport.split('x').map(Number);
    items.sort((a,b)=>(a.variant.order??0)-(b.variant.order??0));
    const ctx=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,locale:'en-US',reducedMotion:items[0].variant.mode==='case-flow'?'no-preference':'reduce'}),page=await ctx.newPage();page.setDefaultTimeout(5000);
    const errors=[];page.on('pageerror',e=>errors.push(String(e)));
    try{
     const before=await init(page,url,sample,items[0].variant.mode);
     for(const {c,variant,imagePath} of items){
      const at=performance.now();
      try{
       const observed=await routeCapture(page,variant);assert(observed.visibleInViewport&&observed.anchorInActiveDialog,'Expected screen anchor is not on first viewport or is behind an active dialog');
       assert(!errors.length,'Browser error since starting batch');
       const raw=await snapshot(page);
       let nativeState=null;
       if(variant.livingStage){
        const witness=verifyLivingStage(livingWitness(raw),variant.livingStage,before);
        const statePath=imagePath.replace(/\.jpg$/,'.state.json');write(path.join(out,statePath),raw);
        nativeState={path:statePath,sha256:hashFile(path.join(out,statePath)),immutableHash:witness.immutableHash,facts:witness.facts,profile:'living_home_test_v1',clockTest:true};
       }else assert(stable(protect(raw))===stable(before),'Protected career/claims changed during navigation');
       await page.screenshot({path:path.join(out,imagePath),type:'jpeg',quality:88,animations:'disabled'});
       Object.assign(c,{authenticated:true,capturedAtSource:candidate,capturedPackageHash:manifest.packageHash,capturedEntryHash:manifest.entryHash,provenance:sample.producer??null,image:{path:imagePath,sha256:hashFile(path.join(out,imagePath))},observed:{...observed,scrollToAnchor:Boolean(variant.scroll)},nativeState,elapsedMs:Math.round(performance.now()-at)});
      }catch(e){c.error=String(e.message).slice(0,300);}
      save();
     }
    }catch(e){for(const {c} of items)if(!c.authenticated)c.error=String(e.message).slice(0,300);}
    finally{await ctx.close();}
   }
  }finally{await browser.close();server.close();}
  manifest.timing.captureMs=Math.round(performance.now()-captureStart);manifest.contexts=groups.size;
  assert(packageHash(dist)===manifest.packageHash,'Built asset bytes moved during capture');clean(root);assert(stable(treeOf(root))===stable(candidate),'Source moved during capture');
 }
 for(const r of manifest.rows){
  const observed=r.captures.filter(c=>c.authenticated);r.status=observed.length===0?'UNKNOWN':observed.length===r.captures.length&&observed.every(c=>c.scope==='FULL')?'FULL':'PARTIAL';
  if(observed.length&&!r.reason)r.reason=r.status==='FULL'?'all mapped native viewport captures reached with preserved career':'only a declared variant/viewport subset verified';
 }
 for(const s of Object.values(input.samples))if(s.file)assert(hashFile(s.file)===s.sha,'Source carrier changed during capture');
 manifest.timing.totalMs=Math.round(performance.now()-start);
 manifest.counts={FULL:0,PARTIAL:0,UNKNOWN:0,captured:0,reused:0};for(const r of manifest.rows){manifest.counts[r.status]++;for(const c of r.captures)if(c.authenticated)manifest.counts[c.action==='reuse'?'reused':'captured']++;}
 manifest.incomplete=manifest.rows.flatMap(r=>r.captures.filter(c=>!c.authenticated).map(c=>({id:r.id,route:c.route,viewport:c.viewport,error:c.error})));
 save();console.log(JSON.stringify({candidate,counts:manifest.counts,timing:manifest.timing,contexts:manifest.contexts??0,incomplete:manifest.incomplete}));
 if(manifest.incomplete.length)process.exitCode=1;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await run(process.argv.slice(2));
