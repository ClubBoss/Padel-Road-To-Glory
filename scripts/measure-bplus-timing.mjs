import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {performance} from 'node:perf_hooks';
import {writeFileSync} from 'node:fs';
import {careerVariant} from '../src/experimental/v8c/variant';
import {createArchiveCareer} from '../src/experimental/v10g/sportFirst';
import {canPlayChampion,prepareDeltaMatch,lockDeltaTactic,settleDeltaMatch,deltaFrontier} from '../src/experimental/w19/deltaEngine';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
const {chromium}=createRequire(resolve(process.env.PADEL_BROWSER_ROOT??'.','package.json'))('playwright');
const mode=process.env.BPLUS_MODE??'sport',route='?sportfirst=bplus-'+mode,key=careerVariant(route).key;
const root=process.env.SMOKE_URL??'http://127.0.0.1:4791';
let state=createArchiveCareer(1796800400000,mode);
while(!canPlayChampion(state)){const d=prepareDeltaMatch(state,false,'balanced');state=settleDeltaMatch(lockDeltaTactic(d,'balanced'),'balanced');assert.ok(state.matchSeq<40);}
const b=await chromium.launch({headless:true,executablePath:process.env.PADEL_CHROMIUM});
const results=[],errors=[];
const raw=serializeDelta(state);
try{
 for(const policy of ['goal','weak']){
 const ctx=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 await ctx.addInitScript(({key,raw})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw);},{key,raw});
 const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);
 await p.goto(root+'/delta/'+route);
 await p.getByTestId('archive-pp').waitFor();
 const read=async()=>deserializeDelta(await p.evaluate(k=>localStorage.getItem(k),key)??'');
 for(let i=0;i<8;i++){
  const before=await read();assert.ok(before);
  const t=performance.now();
  if(policy==='goal'){
    const home=p.getByRole('button',{name:'Home',exact:true});await home.click();
    await p.getByTestId('v10e-home-play').click();
  }else{
    const court=p.getByRole('button',{name:'Court',exact:true});await court.click();
    const rival=deltaFrontier(before).ordinaryRivals[0].name;
    // Named-rival control already present in native functional Court.
    const choices=p.getByTestId('v10f-rival-'+rival);
    if(!(await choices.isVisible()))await p.getByTestId('v10f-rivals').locator('summary').click();
    await choices.click();
    await p.getByTestId('delta-play').click();
  }
  await p.getByTestId('rally-court').waitFor();
  const loaded=performance.now();
  await p.getByRole('button',{name:'See result',exact:true}).click();
  let after;for(let j=0;j<150;j++){after=await read();if(after?.matchSeq===before.matchSeq+1&&!after.draft)break;await p.waitForTimeout(20);}
  assert.equal(after?.matchSeq,before.matchSeq+1);
  const elapsed=performance.now()-t;
  results.push({policy,seq:after.matchSeq,rival:after.last.match.opponentName,champion:after.last.champion,won:after.last.match.winner==='player_pair',points:after.last.match.events.length,ppDelta:(after.archive.ppHalf-before.archive.ppHalf)/2,cash:after.last.cashCents,xp:after.last.xp,wallMs:elapsed,openingMs:loaded-t});
  // Close the actual result; no reload or clock manipulation during timing.
  const close=p.getByRole('button',{name:/^(Close|Back to court|Return to court)$/i});
  if(await close.count())await close.first().click();
  else {const nav=p.getByRole('button',{name:'Court',exact:true});if(await nav.count())await nav.click();else throw Error('Missing result exit: '+(await p.locator('body').innerText()).slice(-1800));}
  results.at(-1).cycleMs=performance.now()-t;results.at(-1).deliberateActions=policy==='goal'?4:6;
 }
 await ctx.close();
 }
}finally{writeFileSync('docs/evidence/bplus-stabilization/'+mode+'-timing.json',JSON.stringify({mode,results,errors,definition:'Automated click-to-settlement and click-to-return wall time, no reading pauses; reduced motion and native See result. Not human activity time.'},null,2));await b.close();}
assert.deepEqual(errors,[]);console.log(JSON.stringify(results));
