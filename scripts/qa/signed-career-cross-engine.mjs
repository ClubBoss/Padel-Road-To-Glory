// Optional, read-only browser QA for externally supplied signed career fixtures.
// Example: PLAYWRIGHT_BROWSERS_PATH=/tmp/browsers node scripts/qa/signed-career-cross-engine.mjs
//   --engine firefox --fixtures /path/to/A01 --dist /path/to/exact-built-release
//   --source <commit> --index-sha <sha256> --out /tmp/fresh-proof --playwright-root /path/with/node_modules
// No user profile, no restore UI, no match or claim; every fixture gets a new browser context.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFileSync,existsSync,statSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,extname} from 'node:path';
import {parseArgs} from 'node:util';

const {values:a}=parseArgs({options:{
  engine:{type:'string'},fixtures:{type:'string'},dist:{type:'string'},source:{type:'string'},
  'index-sha':{type:'string'},out:{type:'string'},'playwright-root':{type:'string',default:'.'},
  only:{type:'string',default:'0-1.json,0-8.json,1-20.json,1-90.json,2-60.json,2-130.json'},
}});
assert(['firefox','webkit','chromium'].includes(a.engine),'Specify a supported engine explicitly');
for(const k of ['fixtures','dist','out'])assert(a[k],`Missing --${k}`);
assert(/^[a-f0-9]{40}$/.test(a.source??''),'Supply exact source commit');
assert(/^[a-f0-9]{64}$/.test(a['index-sha']??''),'Supply exact release index SHA256');
const root=resolve(a.dist),fixtures=resolve(a.fixtures),out=resolve(a.out);
assert(!existsSync(out),'Evidence directory must be fresh');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const indexHash=()=>sha(readFileSync(resolve(root,'index.html')));
assert.equal(indexHash(),a['index-sha'],'Wrong release index');
const table=JSON.parse(readFileSync(resolve(fixtures,'fixture-table.json'),'utf8'));
assert(Array.isArray(table)&&table.length,'Missing/empty fixture table');
const original=JSON.parse(readFileSync(resolve(fixtures,'evidence/before-1b2fc060/results.json'),'utf8'));
const names=[...new Set(original.results.map(r=>r.database))];
assert.equal(names.length,1,'Original ledger database not unambiguous');
const db=names[0];
assert(typeof db==='string'&&db.startsWith('padel_')&&db.includes('_ledger_'),'Unexpected ledger name');
const selected=a.only.split(',');
assert(selected.length&&new Set(selected).size===selected.length,'Empty or repeated fixture');
const inputs=selected.map(file=>{
  assert(/^\d-\d+\.json$/.test(file),'Invalid fixture filename');
  const entry=table.find(e=>e.fixture===file);
  assert(entry&&['OPENED','NOT_OPENED'].includes(entry.expectedBefore),'Fixture absent from manifest');
  const raw=readFileSync(resolve(fixtures,'fixtures',file));
  assert.equal(sha(raw),entry.sha256,'Fixture digest mismatch');
  assert.equal(raw.length,entry.bytes,'Fixture size mismatch');
  const row=JSON.parse(raw),career=JSON.parse(JSON.parse(row.payload).payload);
  const delta=JSON.parse(JSON.parse(career.delta).payload);
  assert.equal(delta.matchSeq,entry.sets,'Wrong recorded set');
  assert.equal(career.result?.record?.matchId,entry.matchId,'Wrong original match ID');
  assert(Number.isFinite(delta.clockMs)&&typeof row.careerId==='string'&&typeof row.rev==='number','Invalid signed carrier row');
  return {entry,row,delta};
});
mkdirSync(out,{recursive:true});
const pw=createRequire(resolve(a['playwright-root'],'package.json'))('playwright');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json','.woff2':'font/woff2','.mp3':'audio/mpeg','.wav':'audio/wav'};
const server=createServer((q,r)=>{
  const p=new URL(q.url,'http://x').pathname;
  if(p==='/__blank'){r.setHeader('Content-Type','text/html');return r.end('<!doctype html>');}
  let f=resolve(root,'.'+decodeURIComponent(p));
  if(!f.startsWith(root+'/')||!existsSync(f)||!statSync(f).isFile())f=resolve(root,'index.html');
  r.setHeader('Content-Type',mime[extname(f)]??'application/octet-stream');r.setHeader('Cache-Control','no-store');
  r.end(readFileSync(f));
});
const results=[];let browser,launchError;
try{
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
  const url='http://127.0.0.1:'+server.address().port;
  browser=await pw[a.engine].launch({headless:true});
  const queue=[...inputs];
  async function one({entry,row,delta}){
    let ctx;
    const errors=[];const m={fixture:entry.fixture,sha256:entry.sha256,seq:delta.matchSeq,matchId:entry.matchId,
      careerId:row.careerId,expectedBefore:entry.expectedBefore,originalRevision:row.rev,errors};
    try{
      ctx=await browser.newContext({viewport:{width:390,height:664},deviceScaleFactor:1,
        isMobile:a.engine!=='firefox',hasTouch:a.engine!=='firefox',locale:'en-US',serviceWorkers:'block'});
      const page=await ctx.newPage();page.on('pageerror',e=>errors.push(String(e)));page.setDefaultTimeout(60000);
      // Freeze to recorded save clock: open the real release directly into a fresh origin with the original schema.
      await page.addInitScript(n=>{Date.now=()=>n;},delta.clockMs);
      await page.goto(url+'/__blank');
      await page.evaluate(({db,row})=>new Promise((ok,fail)=>{
        const q=indexedDB.open(db,1);q.onupgradeneeded=()=>{q.result.createObjectStore('career',{keyPath:'careerId'});q.result.createObjectStore('claims',{keyPath:'slot'});};
        q.onerror=()=>fail(q.error);q.onsuccess=()=>{const d=q.result,tx=d.transaction('career','readwrite');
          tx.objectStore('career').add(row);tx.oncomplete=()=>{d.close();ok();};tx.onerror=()=>fail(tx.error);};
      }),{db,row});
      await page.goto(url+'/?lang=en',{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>document.querySelector('[data-testid="wx-tab-home"]')||document.body.innerText.includes('Career not opened'),null,{timeout:60000});
      m.open=await page.getByTestId('wx-tab-home').count()>0;
      const stored=await page.evaluate(db=>new Promise((ok,fail)=>{
        const q=indexedDB.open(db);q.onerror=()=>fail(q.error);q.onsuccess=()=>{const d=q.result,tx=d.transaction(['career','claims'],'readonly');
          const rows=tx.objectStore('career').getAll(),claims=tx.objectStore('claims').count();
          tx.oncomplete=()=>{d.close();ok({rows:rows.result,claims:claims.result});};tx.onerror=()=>fail(tx.error);};
      }),db);
      m.storedRevision=stored.rows[0]?.rev;m.claims=stored.claims;
      m.rawUnchanged=stored.rows.length===1&&stored.rows[0].payload===row.payload;
      try{assert.deepEqual(stored.rows,[row]);m.fullRowUnchanged=true;}catch{m.fullRowUnchanged=false;}
      m.result=m.open&&m.fullRowUnchanged&&m.claims===0&&!errors.length?'PASS':'FAIL';
      if(entry.fixture===selected[0]||entry.fixture===selected[1]||m.result!=='PASS'){
        m.screenText=(await page.locator('body').innerText()).replace(/\s+/g,' ').slice(0,220);
        try{await page.screenshot({path:resolve(out,entry.fixture.replace('.json','.png')),timeout:15000});}catch(e){m.screenshotError=String(e);}
      }
    }catch(e){m.result='HARNESS_ERROR';m.error=String(e);}
    finally{if(ctx)await ctx.close();results.push(m);console.log(JSON.stringify(m));}
  }
  await Promise.all(Array.from({length:Math.min(2,queue.length)},async()=>{while(queue.length)await one(queue.shift());}));
}catch(e){launchError=String(e);console.error(launchError);}
finally{
  const browserVersion=browser?.version();
  await browser?.close();server.close();
  const finalIndexHash=indexHash(),pass=results.length===inputs.length&&results.every(r=>r.result==='PASS')&&!launchError&&finalIndexHash===a['index-sha'];
  results.sort((x,y)=>x.fixture.localeCompare(y.fixture,'en',{numeric:true}));
  writeFileSync(resolve(out,'results.json'),JSON.stringify({engine:a.engine,browserVersion,source:a.source,
    indexSha256:a['index-sha'],finalIndexHash,node:process.version,launchError,pass,results},null,2));
  process.exitCode=pass?0:1;
}
