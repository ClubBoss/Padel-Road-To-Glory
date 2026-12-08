import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {careerVariant} from '../src/experimental/v8c/variant';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
import {advanceDelta,improveDeltaAxis,prepareDeltaMatch,lockDeltaTactic} from '../src/experimental/w19/deltaEngine';
import {startHomeProgram} from '../src/experimental/v10c/development';
const {chromium}=createRequire(resolve(process.env.PADEL_BROWSER_ROOT??'.','package.json'))('playwright');
const root=process.env.SMOKE_URL??'http://127.0.0.1:4698',out='docs/evidence/consolidation',key=careerVariant('?sportfirst=8').key;
const report=JSON.parse(await readFile(out+'/diagnostic.json','utf8'));
const fresh=deserializeDelta(await readFile(out+'/checkpoints/fresh.json','utf8'));
const trained=improveDeltaAxis(advanceDelta(startHomeProgram(fresh,'power',true),fresh.clockMs+300000),'power');
const state=lockDeltaTactic(prepareDeltaMatch(trained,false,'balanced'),'balanced'),match=state.draft.choices.balanced;
const raw=serializeDelta(state),b=await chromium.launch({executablePath:process.env.PADEL_CHROMIUM,headless:true}),results=[];
try{
 for(const kind of ['deep','short']){
  const r=report.replays[kind];assert.equal(match.seed,r.matchSeed);assert.deepEqual(match.events[r.point],r.event);
  const ctx=await b.newContext({viewport:{width:393,height:900},deviceScaleFactor:1,reducedMotion:'no-preference'});
  try{
   await ctx.addInitScript(({key,raw})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw);},{key,raw});
   const p=await ctx.newPage();await p.clock.install({time:new Date(state.clockMs)});await p.clock.setFixedTime(new Date(state.clockMs));
   await p.goto(root+'/delta/?sportfirst=8');const court=p.getByTestId('rally-court');await court.waitFor();
   await p.getByRole('button',{name:'Full set',exact:true}).click();
   await p.getByTestId('speed-1x').click();
   if(await p.getByTestId('match-play-pause').innerText()==='Pause')await p.getByTestId('match-play-pause').click();
   for(let i=0;i<r.point;i++)await p.getByRole('button',{name:'Next',exact:true}).click();
   assert.equal(Number(await court.getAttribute('data-playback-point')),r.point);
   await p.getByTestId('match-play-pause').click();
   // Advance via actual playback clock, not fabricated shot poses.
   for(let i=0;i<500;i++){if(await court.getAttribute('data-lob-depth')===kind&&Number(await court.getAttribute('data-playback-stroke'))===r.strokeIndex)break;await p.clock.runFor(25);}
   assert.equal(await court.getAttribute('data-lob-depth'),kind);
   const temp=await mkdir(process.env.TMPDIR??'/tmp',{recursive:true}).then(()=>process.env.TMPDIR??'/tmp');const frames=temp+'/padel-consolidation-'+kind;
   await rm(frames,{recursive:true,force:true});await mkdir(frames,{recursive:true});
   const positions=[],strokes=new Set();
   for(let i=0;i<40;i++){
    await p.clock.runFor(75);
    const step=Number(await court.getAttribute('data-playback-stroke')),point=Number(await court.getAttribute('data-playback-point'));
    if(point!==r.point||step>r.strokeIndex+1)break;
    strokes.add(step);
    const ball=court.getByTestId('rally-ball-core');
    positions.push([await ball.getAttribute('cx'),await ball.getAttribute('cy')]);
    assert.equal(await court.getByTestId('active-shot-badge').count(),0);
    await court.screenshot({path:frames+'/frame-'+String(i).padStart(3,'0')+'.png'});
   }
   assert.ok(strokes.has(r.strokeIndex)&&strokes.has(r.strokeIndex+1));assert.ok(new Set(positions.map(JSON.stringify)).size>8);
   execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-framerate','13.333333','-i',frames+'/frame-%03d.png','-vf','fps=13,scale=360:-1:flags=neighbor,split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse','-loop','0',out+'/'+kind+'-animated.gif']);
   results.push({kind,matchSeed:r.matchSeed,point:r.point,strokes:[...strokes],frames:positions.length,distinctBallPositions:new Set(positions.map(JSON.stringify)).size,actualRecord:true,captionFree:true});
  }finally{await ctx.close();}
 }
}finally{await b.close();await writeFile(out+'/animated.json',JSON.stringify(results,null,2));}
console.log(results);
