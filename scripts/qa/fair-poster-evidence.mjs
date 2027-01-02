/** Disposable exact-source QA only. No real user data, raw save or playable build is written to artifacts. */
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync,readFileSync,readdirSync,writeFileSync } from 'node:fs';
import { join,resolve,relative } from 'node:path';
import { pathToFileURL } from 'node:url';

const [sourceDir, outputDir] = process.argv.slice(2);
const source=resolve(sourceDir),out=resolve(outputDir),dist=join(source,'dist-alpha-art-local');
const expectedSha='37a6e51bf295d1850164f3322b15114b2e7f9b5e';
const expectedTree='ac4008b4e7ed274162593f0765cf641523ee7e91';
const born=1798444800000,cap=35,started=Date.now();
const dbSuffix='_world_comparable_rating_test_v4_unified_alpha_test_v2';
const route='/?unifiedAlphaTest=1&worldComparableRatingTest=4&lang=en';
const git=(cwd,...args)=>execFileSync('git',['-c','safe.directory='+cwd,...args],{cwd,encoding:'utf8'}).trim();
const hash=data=>createHash('sha256').update(data).digest('hex');
const hashFile=f=>hash(readFileSync(f));
const must=(condition,message)=>{if(!condition)throw new Error(message);};
const moduleAt=p=>import(pathToFileURL(join(source,p)).href);
const tidy=e=>String(e?.message??e).split('\n')[0].slice(0,250);
const report={kind:'detached-disposable-qa',profile:'fair-comparable-v4',source:{commit:expectedSha,tree:expectedTree},
  harness:{commit:process.env.GITHUB_SHA??null,tree:process.env.QA_TREE??null},viewport:'Chromium mobile emulation, not physical-device or human proof',
  limit:cap,states:[],captures:[],errors:[],missing:[],completedSets:0};
mkdirSync(out,{recursive:true});
const stages=[];
function walk(root,dir=root){
  return readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name)).flatMap(e=>{
    const p=join(dir,e.name);return e.isDirectory()?walk(root,p):e.isFile()?[[relative(root,p),hashFile(p)]]:[];
  });
}
let browser,server;
try{
  must(git(source,'rev-parse','HEAD')===expectedSha&&git(source,'rev-parse','HEAD^{tree}')===expectedTree,'Source commit/tree mismatch');
  must(!git(source,'diff','--name-only','HEAD','--'),'Tracked source changed after build');
  report.build={indexSha256:hashFile(join(dist,'index.html')),packageSha256:hash(JSON.stringify(walk(dist)))};
  const {newGame}=await moduleAt('scripts/economy-pilot/playable.ts');
  const {MemoryAuthority}=await moduleAt('src/experimental/liveSettlement/authority.ts');
  const {CANDIDATE_SLOT}=await moduleAt('src/experimental/liveSettlement/candidateSave.ts');
  const {preparedLiveSetup}=await moduleAt('src/experimental/liveSettlement/deltaAdapter.ts');
  const {LiveMatchRecorder}=await moduleAt('src/experimental/liveSettlement/record.ts');
  const {CONVERGENCE_SCALE}=await moduleAt('src/experimental/livePractice/sportingSetup.ts');
  const {earnedRatingPeak}=await moduleAt('src/experimental/liveSettlement/ratingLedger.ts');
  const {titleGates}=await moduleAt('src/experimental/liveSettlement/ratingLaws.ts');
  const {ratedWorldChoices}=await moduleAt('src/experimental/longTerm/ratedWorldChoices.ts');
  const {roadNext,roadEntryBlock}=await moduleAt('src/experimental/longTerm/preCrownRoad.ts');
  const {serve,chromium}=await moduleAt('scripts/qa/browser-helpers.mjs');
  const require=createRequire(join(process.env.PADEL_BROWSER_ROOT,'package.json'));
  must(require('playwright/package.json').version==='1.51.1','Wrong Playwright');
  const served=await serve(dist);server=served.server;const url=served.url;
  browser=await chromium.launch();
  must(browser.version()==='134.0.6998.35','Wrong Chromium');
  report.browser=browser.version();

  // Same exact legal profile and predeclared identity used in current v4 authority tests.
  const marks={sportMasteryFreshV1:1,arenaWinTourTestV1:1,ratingTestV1:1,preCrownTestV1:1,
    rarityPoolV1:7,equipmentBalanceV1:1,skillWeb:2,unifiedAlphaTestV1:1,
    ratingLaw:'world-comparable-elo',roadField:'ladder',comparableEconomy:3,taskRewardsFreshV1:1};
  const authority=new MemoryAuthority();
  const game=newGame(authority,'rpg3',false,false,2,true,true,true,true,false,true,false,false,false,true,marks);
  let snapshot=await game.open(born);
  const claims=[];
  const score=()=>snapshot.save.ratingV1.rating;
  const peak=()=>earnedRatingPeak(snapshot.save.ratingV1.log);
  const gate=()=>titleGates(snapshot.save.ratingV1.law)[0];
  const step=async action=>{
    const r=await game.writeSnapshot(snapshot,action,born);
    must(r.status==='applied','Existing action refused: '+action.type);
    snapshot=r.snapshot;
  };
  function stage(label,kind,expectedStep){
    const s=snapshot.save;
    must(s.delta.archive.comparableEconomyV1.v===3&&s.ratingV1.law==='world-comparable-elo','Wrong fresh profile');
    must(s.delta.cleared===0&&!s.delta.draft&&!s.ratingV1.open&&s.reservation===null&&!s.interrupted,'Not a waiting first-club state');
    must(s.delta.matchSeq===claims.length&&s.rpg.earnedSets.length===claims.length,'Claim count mismatch');
    must(claims.every((claim,i)=>claim.state==='applied'&&claim.matchId===s.rpg.earnedSets[i]),'Claim or career mismatch');
    const sample={label,kind,expectedStep,clock:s.delta.clockMs,seq:s.delta.matchSeq,rating:score(),peak:peak(),gate:gate(),
      row:structuredClone(snapshot.row),claims:structuredClone(claims)};
    sample.fixtureHash=hash(JSON.stringify({career:[sample.row],claims:sample.claims}));
    stages.push(sample);
    report.states.push({label,kind,expectedStep,seq:sample.seq,rating:sample.rating,peak:sample.peak,gate:sample.gate,
      claimCount:sample.claims.length,fixtureSha256:sample.fixtureHash});
  }
  async function play(action){
    must(snapshot.save.delta.matchSeq<cap&&Date.now()-started<240000,'Bounded set/time budget exhausted');
    const prior=snapshot.save.delta.matchSeq;
    await step(action);const ready=preparedLiveSetup(snapshot.save.delta,snapshot.save.rpg);
    must(ready&&ready.comparableEconomyV1===3,'No admitted v4 court setup');
    const reservation=snapshot.save.reservation;
    must(Number.isSafeInteger(reservation),'Missing reservation');
    await step({type:'rated-start',reservation});
    const rec=new LiveMatchRecorder(preparedLiveSetup(snapshot.save.delta,snapshot.save.rpg),CONVERGENCE_SCALE);
    while(!rec.finished){const p=rec.newPoint();while(!p.result&&rec.withinBudget(p))p.step(null,null);rec.complete(p);}
    const record=rec.build();
    must((await game.write(snapshot,{type:'checkpoint',checkpoint:rec.checkpoint(),finished:record}))==='applied','Signed checkpoint refused');
    must((await game.settle(record,reservation,born)).status==='applied','Actual settlement refused');
    snapshot=await game.open(born);
    const claim=await authority.claim(record.slot),s=snapshot.save;
    must(s.delta.matchSeq===prior+1&&s.result?.source==='live'&&s.result.receipt.matchId===record.matchId,'No exact settled result');
    must(claim?.state==='applied'&&claim.matchId===record.matchId&&claim.outcomeDigest===s.result.receipt.outcomeDigest,'No exact applied claim');
    claims.push(claim);report.completedSets=claims.length;
    return record.outcome.winner==='near';
  }

  // Fresh locked Championship, then a legal Open waiting round. No grant or fabricated gate.
  try{
  must(roadEntryBlock(snapshot.save.delta,'title',peak(),titleGates(snapshot.save.ratingV1.law))==='rating','Fresh gate should be locked');
  stage('championship-locked','locked');
  await step({type:'road-enter',event:'open'});
  must(snapshot.save.delta.roadV1.active?.kind==='open'&&roadNext(snapshot.save.delta)?.mark.round===0,'No lawful Open draw');
  stage('open-waiting-semifinal','round',0);
  const wonOpenSemi=await play({type:'prepare',road:true,args:[false,'balanced']});
  if(wonOpenSemi&&snapshot.save.delta.roadV1.active?.kind==='open'&&roadNext(snapshot.save.delta)?.mark.round===1){
    stage('open-waiting-final','round',1);
    await play({type:'prepare',road:true,args:[false,'balanced']});
  }else report.missing.push('Open final: one real semifinal was not won; no reroll');
  must(!snapshot.save.delta.roadV1.active,'Open is still in progress; no protected Championship start');
  while(peak()<gate()&&snapshot.save.delta.matchSeq<cap&&Date.now()-started<240000){
    const choices=ratedWorldChoices(snapshot.save);
    const id=choices?.recommendedId;
    if(!id){report.missing.push('No in-band recommended opponent');break;}
    await play({type:'prepare-rated-world',pairId:id,plan:'balanced'});
  }
  if(peak()>=gate()&&!roadEntryBlock(snapshot.save.delta,'title',peak(),titleGates(snapshot.save.ratingV1.law))){
    stage('championship-rating-open','unlocked');
  }else report.missing.push('Championship rating gate not reached within the single bounded trajectory');
  report.final={sets:snapshot.save.delta.matchSeq,rating:score(),peak:peak(),gate:gate(),claims:claims.length};
  }catch(e){report.errors.push('Genuine trajectory: '+tidy(e));}
  // Only the in-memory detached rows/claims are used; they are never persisted to the artifact output.
  const visible=(page,id)=>page.getByTestId(id).filter({visible:true}).first();
  async function dismiss(page){
    for(let i=0;i<8;i++){
      const b=page.locator('[data-testid=hero-intro-go]:visible,[data-testid=cw-scene-close]:visible,[data-testid=cw-morning-close]:visible,[data-testid=cw-return-close]:visible').first();
      if(!await b.isVisible().catch(()=>false)){if(i<2){await page.waitForTimeout(150);continue;}break;}
      await b.tap();await page.waitForTimeout(150);
    }
  }
  async function dbRead(page){
    return page.evaluate(async({suffix,slot})=>{
      const names=(await indexedDB.databases()).map(x=>x.name).filter(n=>n?.includes('ledger')&&n.endsWith(suffix));
      if(names.length!==1)throw Error('Expected only one fair TEST ledger');
      return new Promise((ok,no)=>{const q=indexedDB.open(names[0]);q.onsuccess=()=>{const db=q.result,t=db.transaction(['career','claims']),a=t.objectStore('career').get(slot),c=t.objectStore('claims').getAll();t.oncomplete=()=>{db.close();ok({row:a.result,claims:c.result});};t.onerror=()=>no(Error('Read failed'));};q.onerror=()=>no(Error('Open failed'));});
    },{suffix:dbSuffix,slot:CANDIDATE_SLOT});
  }
  const stableClaims=x=>JSON.stringify([...x].sort((a,b)=>String(a.slot).localeCompare(String(b.slot))));
  async function assertSame(page,sample){
    const actual=await dbRead(page);
    must(actual.row?.payload===sample.row.payload,'Restored signed career payload differs');
    must(stableClaims(actual.claims)===stableClaims(sample.claims),'Actual claim ledger differs');
  }
  for(const sample of stages)for(const [w,h] of [[320,568],[390,844]]){
    const context=await browser.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,deviceScaleFactor:2,locale:'en-US'});
    const page=await context.newPage();
    const faults=[];
    const entry={label:sample.label,width:w,height:h,candidateSha:expectedSha,fixtureSha256:sample.fixtureHash};
    try{
      page.on('pageerror',()=>faults.push('Uncaught page error'));
      await page.clock.setFixedTime(sample.clock);
      await page.goto(url+route);
      await page.locator('[data-testid=hero-intro-go],[data-testid=wx-tab-home]').first().waitFor({timeout:20000});
      await dismiss(page);await visible(page,'wx-tab-home').waitFor({timeout:20000});
      await page.evaluate(async({row,claims,suffix})=>{
        const names=(await indexedDB.databases()).map(x=>x.name).filter(n=>n?.includes('ledger')&&n.endsWith(suffix));
        if(names.length!==1)throw Error('Refuse non-fair database');
        await new Promise((ok,no)=>{const q=indexedDB.open(names[0]);q.onsuccess=()=>{const db=q.result,t=db.transaction(['career','claims'],'readwrite');
          for(const [name,rows] of [['career',[row]],['claims',claims]]){const store=t.objectStore(name);store.clear();for(const r of rows)store.put(r);}
          t.oncomplete=()=>{db.close();ok()};t.onerror=()=>no(Error('Write failed'));};q.onerror=()=>no(Error('Open failed'));});
        localStorage.clear();sessionStorage.clear();
      },{row:sample.row,claims:sample.claims,suffix:dbSuffix});
      await page.reload();await dismiss(page);await visible(page,'wx-tab-home').waitFor({timeout:20000});
      await assertSame(page,sample);
      await visible(page,'wx-tab-matchday').tap();
      const poster=visible(page,sample.kind==='round'?'alpha-round':'alpha-road-door');
      await poster.waitFor({timeout:15000});
      must(await poster.locator('.ep').count()===1,'Actual EventPoster not rendered');
      const targetId=sample.kind==='round'?'alpha-round-play':sample.kind==='locked'?'alpha-door-raise':'alpha-door-enter';
      const button=poster.getByTestId(targetId);
      await button.waitFor({timeout:10000});
      must(await button.isEnabled(),'Expected actual allowed primary action');
      if(sample.kind==='round'){
        const now=poster.getByTestId('alpha-round-progress').locator('li[aria-current=step]');
        must(await now.count()===1,'No actual current round');
        const states=await poster.getByTestId('alpha-round-progress').locator('li').evaluateAll(xs=>xs.map(x=>x.getAttribute('data-state')));
        must(states.indexOf('now')===sample.expectedStep,'Displayed round differs from signed draw');
        entry.roundStates=states;
      }else{
        const open=await poster.getByTestId('alpha-door-goal').getAttribute('data-open');
        must((sample.kind==='unlocked')===(open==='true'),'Displayed rating gate differs from signed state');
      }
      await poster.evaluate(async el=>{
        await document.fonts.ready;
        const art=el.querySelector('.ep-art'),pic=el.querySelector('.ep-pair');
        if(!art||!pic)throw Error('Poster art absent');
        const background=getComputedStyle(art).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];
        if(!background)throw Error('Court backdrop absent');
        const bg=new Image();bg.src=background;await bg.decode();
        if(!bg.naturalWidth)throw Error('Court backdrop not decoded');
        for(const im of pic.querySelectorAll('img')){await im.decode();if(!im.naturalWidth)throw Error('Rival portrait not decoded');}
      });
      entry.art=await poster.locator('.ep-pair').getAttribute('data-art');
      entry.posterTitle=await poster.locator('.ep-head h2').innerText();
      entry.primary=targetId;
      entry.buttonText=(await button.innerText()).trim();
      entry.overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
      must(entry.overflow<=0,'Horizontal overflow');
      const name=sample.label+'-'+w;
      const img=join(out,name+'.png');await page.screenshot({path:img});entry.image={file:name+'.png',sha256:hashFile(img)};
      const before=await page.evaluate(()=>window.scrollY);
      await button.scrollIntoViewIfNeeded();
      entry.hit=await button.evaluate(el=>{const b=el.getBoundingClientRect(),cx=b.left+b.width/2,cy=b.top+b.height/2,top=document.elementFromPoint(cx,cy);
        return {width:Math.round(b.width*100)/100,height:Math.round(b.height*100)/100,centerHits:Boolean(top&&(top===el||el.contains(top))),inViewport:cx>=0&&cx<innerWidth&&cy>=0&&cy<innerHeight};});
      const after=await page.evaluate(()=>window.scrollY);
      if(after!==before||!entry.hit.centerHits){const cta=join(out,name+'-cta.png');await page.screenshot({path:cta});entry.ctaImage={file:name+'-cta.png',sha256:hashFile(cta)};}
      must(entry.hit.width>=44&&entry.hit.height>=44,'Primary CTA below 44px');
      must(entry.hit.centerHits&&entry.hit.inViewport,'Primary CTA blocked or off screen');
      await assertSame(page,sample);
      must(faults.length===0,'Page error');
      entry.status='PASS';
    }catch(e){entry.status='FAIL';entry.error=tidy(e);report.errors.push(sample.label+' '+w+': '+entry.error);}
    finally{report.captures.push(entry);await context.close();}
  }
}catch(e){report.errors.push(tidy(e));}
finally{
  if(browser)await browser.close().catch(()=>{});
  if(server)await new Promise(done=>server.close(done));
  report.elapsedMs=Date.now()-started;
  report.verdict=report.errors.length?'FAIL':report.missing.length?'PARTIAL':'PASS';
  writeFileSync(join(out,'manifest.json'),JSON.stringify(report,null,2));
  const files=readdirSync(out).filter(f=>f==='manifest.json'||f.endsWith('.png')).sort();
  writeFileSync(join(out,'SHA256SUMS'),files.map(f=>hashFile(join(out,f))+'  '+f).join('\n')+'\n');
  console.log(JSON.stringify({verdict:report.verdict,completedSets:report.completedSets,states:report.states.map(x=>x.label),captures:report.captures.length,missing:report.missing,errors:report.errors}));
  if(report.errors.length)process.exitCode=1;
}
