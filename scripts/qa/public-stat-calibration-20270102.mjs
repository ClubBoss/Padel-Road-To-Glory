import fs from 'node:fs';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
registerHooks({resolve(s,c,next){try{return next(s,c)}catch(e){if(s.startsWith('.')&&c.parentURL?.startsWith('file:'))for(const ext of ['.ts','.tsx','.js','/index.ts']){const url=new URL(s+ext,c.parentURL);if(fs.existsSync(fileURLToPath(url)))return next(url.href,c);}throw e;}}});
const [root,out]=process.argv.slice(2);assert(root&&out&&!fs.existsSync(out),'fresh explicit output required');
const source='37a6e51bf295d1850164f3322b15114b2e7f9b5e',tree='ac4008b4e7ed274162593f0765cf641523ee7e91';
const git=(...a)=>execFileSync('git',a,{cwd:root,encoding:'utf8'}).trim();
assert.equal(git('rev-parse','HEAD'),source);assert.equal(git('rev-parse','HEAD^{tree}'),tree);assert.equal(git('status','--porcelain','--untracked-files=no'),'');
assert.equal(process.version,'v24.24.0');
const imp=p=>import(pathToFileURL(root+'/src/experimental/'+p).href);
const {PracticePoint,RACKET_SPORTING_CHOICE_CAREER_V1:version}=await imp('livePractice/simulation.ts');
const {LiveSet}=await imp('livePractice/liveSet.ts');
const {fullStamina,staminaAfterAttempt}=await imp('livePractice/unifiedStamina.ts');
const {liveSeed}=await imp('liveSettlement/digest.ts');
const {rarityPoolModel}=await imp('bplus/rarityPool.ts');
const {rawKitPointsBalance,integerPoolPointsV7}=await imp('bplus/integerRarityPoolV7.ts');
const {kitPoints}=await imp('bplus/kitPoints.ts');
const {dressedCourt,validKitLaw}=await imp('livePractice/kitLaw.ts');
const {strengthOfCourt,paidFor,TYPES,ratingOf}=await imp('livePractice/playerFormula.ts');
const {rivalRead,readTogether}=await imp('livePractice/depthLaw.ts');
const {comparableCatalog}=await imp('longTerm/comparableRating.ts');
const {worldCourtPolicy}=await imp('longTerm/worldCourtProfile.ts');
const {typeOfPair}=await imp('livePractice/playerTypes.ts');
const {LIVING_CAP}=await imp('livingHome/rules.ts');
const cap=LIVING_CAP;assert.equal(cap,30);
const digest=p=>createHash('sha256').update(fs.readFileSync(root+'/'+p)).digest('hex');
const paths=['src/experimental/livePractice/simulation.ts','src/experimental/livePractice/liveSet.ts','src/experimental/livePractice/unifiedStamina.ts','src/experimental/livePractice/kitLaw.ts','src/experimental/livePractice/playerFormula.ts','src/experimental/livePractice/playerTypes.ts','src/experimental/livePractice/depthLaw.ts','src/experimental/bplus/kitPoints.ts','src/experimental/bplus/integerRarityPoolV7.ts','src/experimental/longTerm/comparableRating.ts','src/experimental/longTerm/worldCourtProfile.ts','src/experimental/livingHome/rules.ts'];
const hashes=Object.fromEntries(paths.map(p=>[p,digest(p)])),axes=['power','agility','control','endurance'],core=axes.slice(0,3);
const slots={racket:'allround',shoes:'tempo',jersey:'versatile',shorts:'stride',overgrip:'hybrid',wristband:'flex'};
const spec=[{label:'mid',level:14,rarity:'rare'},{label:'late',level:24,rarity:'epic'}];
const sum=(a)=>axes.reduce((s,k)=>s+(a[k]??0),0),diff=(a,b)=>Object.fromEntries(axes.map(k=>[k,a[k]-b[k]]));
const marked=kit=>kit.map(x=>({...x,integerV7:1,balanceV1:1}));
function stage(x){
 const kit=Object.entries(slots).map(([slot,role])=>({id:'r:'+slot+':'+x.rarity+':'+role,level:1}));
 assert.equal(new Set(kit.map(i=>rarityPoolModel(i.id)?.slot)).size,6);assert(kit.every(i=>integerPoolPointsV7(i.id,i.level,true)));
 const upgraded=kit.map(i=>i.id.includes(':overgrip:')?{...i,level:3}:i);
 const a=rawKitPointsBalance(kit),b=rawKitPointsBalance(upgraded),d=diff(b,a);
 assert(d.power>=0&&d.control>=0&&d.agility===0&&d.endurance===0&&sum(d)===3);
 const own={power:x.level,agility:x.level,control:x.level,endurance:x.level};
 const improved=Object.fromEntries(axes.map(k=>[k,own[k]+d[k]]));assert(axes.every(k=>Number.isInteger(improved[k])&&improved[k]<=cap));
 function arm(personal,gear){
  const raw=rawKitPointsBalance(gear),points=kitPoints(marked(gear)),bare=Object.fromEntries(core.map(k=>[k,personal[k]]));
  assert(validKitLaw({v:1,bare,points,mate:0}));
  const court=dressedCourt(bare,points);
  return {personal,gear,raw,points,court,rawTotal:sum(personal)+sum(raw),bodyRank:4,gearEndurance:raw.endurance};
 }
 const base=arm(own,kit),personal=arm(improved,kit),equipped=arm(own,upgraded);
 assert.equal(personal.rawTotal-base.rawTotal,3);assert.equal(equipped.rawTotal-base.rawTotal,3);
 return {...x,delta:d,arms:{base,personal,equipped}};
}
const stages=spec.map(stage);
const identity='qa-npc-stat-v1';
const population=comparableCatalog(identity),role='control',targets=[3300,3900,4500],pool=population.filter(p=>p.style===role);
const selected=targets.map(t=>[...pool].sort((a,b)=>Math.abs(a.reference-t)-Math.abs(b.reference-t)||a.reference-b.reference)[0]);
assert(selected.every(Boolean)&&new Set(selected.map(p=>p.id)).size===3&&selected[0].reference<selected[1].reference&&selected[1].reference<selected[2].reference,'canonical fixed same-role anchors unavailable');
const anchors=selected.map(p=>{const type=typeOfPair(p.name,'balanced'),raw=paidFor(type,p.court),read=readTogether(TYPES[type].read,rivalRead(ratingOf(strengthOfCourt(p.court))));return {id:p.id,reference:p.reference,physicalTarget:p.physicalTarget,role:p.style,type,raw,perk:TYPES[type].perk,read,policy:worldCourtPolicy(p)};});
const seeds=[4103,4211,4337,4513,4621,4759],train=[5101,5227,5333,5441],hold=[6101,6221,6337,6449],neutral={version:1,far:['all_rounder','all_rounder']};
const prereg={source,tree,node:process.version,hashes,identity,stages,anchors,seeds,train,hold,stageArms:['base','personal','equipped'],anchorEdges:[[0,1],[1,2],[0,2]],notes:'Synthetic legally shaped fixtures only. No saved claims. Mid/late focal name-free athlete; raw same +3 budget exact P/A/C/E vector; fixed body rank/teammate/role/plan and gear endurance held. All four common min20 legacy, actual highAxes physical. Anchor uses exact canonical raw NPC role-cost/highAxes, no separate NPC gear/endurance exists; neutral rank/gear; D23 far only, paired side mirror. No mastered techniques. First-serving focal side alternates by seed, same in mirror. First 4 seeds screen, last 2 heldout for core. No acquisition or enjoyment claims.'};
fs.mkdirSync(out);fs.writeFileSync(out+'/preregistration.json',JSON.stringify(prereg,null,2));
function build(raw,gear,rank,actor,perk={},read=0,clamp=true){return {...Object.fromEntries(core.map(k=>[k,clamp?Math.min(20,raw[k]):raw[k]])),highAxesV1:raw,shotSkill:1,fine:1,perk,read,progression:{endurance:rank,angle:false},gearEnduranceV2:gear,...(actor==='alex'?{techniqueLoadoutV1:{profile:'ordinary-techniques-v2',active:[]}}:{})};}
const all=['alex','mateo','mia','leo'];const rows=[];
function run({group,label,arm,seed,index,mirror,builds,policy,meta}){
 const firstA=index%2===0,first=(firstA!==mirror)?'near':'far';const set=new LiveSet(first,'set');let st=fullStamina(),attempts=0,ticks=0,hits=0;
 while(!set.winner&&attempts<400){
  const spec=set.next(),point=new PracticePoint('serve',liveSeed('public-stat-qa-v1:'+seed,attempts),{near:'balanced',far:'balanced'},builds,'near',spec,version,undefined,policy,st);
  while(!point.result&&point.tick<54000&&ticks+point.tick<400*7200)point.step(null);
  attempts++;ticks+=point.tick;hits+=point.hits;assert(point.result,'resource limit');
  const scored=set.record(point.result,point.hits);st=staminaAfterAttempt(point.athletes,Boolean(scored),{alex:1000});
 }
 assert(set.winner&&set.games[set.winner]>=4&&set.games[set.winner]<=5,'legal completed short set');
 const points=set.history.length,nearPoints=set.history.filter(p=>p.winner==='near').length,aPoints=mirror?points-nearPoints:nearPoints;
 const row={group,label,arm,seed,index,mirror,first,won:set.winner===(mirror?'far':'near'),games:set.games,points,aPoints,ticks,attempts,hits,stamina:st,...meta};rows.push(row);fs.appendFileSync(out+'/sets.jsonl',JSON.stringify(row)+'\n');
}
for(const s of stages)for(const [index,seed]of seeds.entries())for(const arm of ['base','personal','equipped'])for(const mirror of [false,true]){
 const focal=mirror?'mia':'alex',b=s.arms.base,other=s.arms[arm],builds=Object.fromEntries(all.map(id=>{const z=id===focal?other:b;return [id,build(z.court,z.gearEndurance,z.bodyRank,id)]}));
 run({group:'stat',label:s.label,arm,seed,index,mirror,builds,policy:neutral,meta:{focal,delta:s.delta,rawTotal:other.rawTotal,court:other.court}});
}
for(const [i,j]of [[0,1],[1,2],[0,2]])for(const [index,seed]of (i===0&&j===2?hold:train).entries())for(const mirror of [false,true]){
 const A=anchors[i],B=anchors[j],near=mirror?B:A,far=mirror?A:B,builds=Object.fromEntries(all.map(id=>{const z=id==='alex'||id==='mateo'?near:far;return [id,build(z.raw,0,0,id,z.perk,z.read,false)]}));
 run({group:i===0&&j===2?'anchor-holdout':'anchor-train',label:i+'-'+j,arm:'fixed',seed,index,mirror,builds,policy:far.policy,meta:{i,j,a:A.id,b:B.id}});
}
assert.equal(rows.length,96);const mean=x=>x.reduce((s,v)=>s+v,0)/x.length,summary={count:rows.length,stat:[],anchors:[]};
const subset=(group,label,arm)=>rows.filter(r=>r.group===group&&r.label===label&&r.arm===arm);
for(const s of stages)for(const arm of ['personal','equipped']){
 const a=subset('stat',s.label,arm),b=subset('stat',s.label,'base');assert.equal(a.length,12);
 const deltas=seeds.map(seed=>mean(a.filter(r=>r.seed===seed).map(r=>r.aPoints/r.points))-mean(b.filter(r=>r.seed===seed).map(r=>r.aPoints/r.points)));
 summary.stat.push({stage:s.label,arm,baseWins:b.filter(r=>r.won).length,wins:a.filter(r=>r.won).length,total:12,basePointShare:mean(b.map(r=>r.aPoints/r.points)),pointShare:mean(a.map(r=>r.aPoints/r.points)),pairedDeltas:deltas,screenMean:mean(deltas.slice(0,4)),holdoutMean:mean(deltas.slice(4)),overallMean:mean(deltas)});
}
const edge=(i,j,group)=>rows.filter(r=>r.group===group&&r.i===i&&r.j===j);
for(const [i,j]of [[0,1],[1,2],[0,2]]){const g=i===0&&j===2?'anchor-holdout':'anchor-train',r=edge(i,j,g);assert.equal(r.length,8);summary.anchors.push({i,j,lowerWins:r.filter(x=>x.won).length,total:8,lowerPointShare:mean(r.map(x=>x.aPoints/x.points))});}
const logit=p=>Math.log(p/(1-p)),logistic=x=>1/(1+Math.exp(-x)),fit=logistic(logit((summary.anchors[0].lowerWins+.5)/9)+logit((summary.anchors[1].lowerWins+.5)/9));
const h=edge(0,2,'anchor-holdout'),ref=1/(1+10**((anchors[2].reference-anchors[0].reference)/400));
summary.heldout={trainSmoothedChainP:fit,refP:ref,actual:h.filter(r=>r.won).length/8,brierFit:mean(h.map(r=>(fit-Number(r.won))**2)),brierRef:mean(h.map(r=>(ref-Number(r.won))**2))};
summary.conclusion='SCREEN_ONLY: small paired samples, no acceptance claim; require independent holdout and directionally positive effects, no credible P(win) calibration solely from fixture.';
fs.writeFileSync(out+'/summary.json',JSON.stringify(summary,null,2));console.log(JSON.stringify(summary,null,2));
