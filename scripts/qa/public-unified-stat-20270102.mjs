import fs from 'node:fs';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
registerHooks({resolve(s,c,next){try{return next(s,c)}catch(e){if(s.startsWith('.')&&c.parentURL?.startsWith('file:'))for(const ext of ['.ts','.tsx','.js','/index.ts']){const url=new URL(s+ext,c.parentURL);if(fs.existsSync(fileURLToPath(url)))return next(url.href,c);}throw e;}}});
const [root,out]=process.argv.slice(2);assert(root&&out&&!fs.existsSync(out),'fresh explicit output required');
const source='6f1e96a2a5b25c6fda3df1168f6f5b364961c25c',tree='2a43f3e31d199424549d43789f17622606a30006';
const git=(...a)=>execFileSync('git',a,{cwd:root,encoding:'utf8'}).trim();
assert.equal(git('rev-parse','HEAD'),source);assert.equal(git('rev-parse','HEAD^{tree}'),tree);assert.equal(git('status','--porcelain','--untracked-files=no'),'');
assert.equal(process.version,'v24.24.0');
const imp=p=>import(pathToFileURL(root+'/src/experimental/'+p).href);
const {PracticePoint,RACKET_SPORTING_CHOICE_CAREER_V1:version}=await imp('livePractice/simulation.ts');
const {LiveSet}=await imp('livePractice/liveSet.ts');
const {fullStamina,staminaAfterAttempt}=await imp('livePractice/unifiedStamina.ts');
const {liveSeed}=await imp('liveSettlement/digest.ts');
const {rarityPoolModel,rarityPoolModels,RARITY_POOL_ORDER}=await imp('bplus/rarityPool.ts');
const {rawKitPointsBalance,integerPoolPointsV7}=await imp('bplus/integerRarityPoolV7.ts');
const {kitPoints}=await imp('bplus/kitPoints.ts');
const {dressedCourt,validKitLaw}=await imp('livePractice/kitLaw.ts');
const {strengthOfCourt,paidFor,TYPES,ratingOf}=await imp('livePractice/playerFormula.ts');
const {rivalRead,readTogether}=await imp('livePractice/depthLaw.ts');
const {LIVING_CAP}=await imp('livingHome/rules.ts');
const cap=LIVING_CAP;assert.equal(cap,30);
const digest=p=>createHash('sha256').update(fs.readFileSync(root+'/'+p)).digest('hex');
const paths=['src/experimental/livePractice/simulation.ts','src/experimental/livePractice/liveSet.ts','src/experimental/livePractice/unifiedStamina.ts','src/experimental/livePractice/kitLaw.ts','src/experimental/livePractice/playerFormula.ts','src/experimental/livePractice/playerTypes.ts','src/experimental/livePractice/depthLaw.ts','src/experimental/bplus/kitPoints.ts','src/experimental/bplus/integerRarityPoolV7.ts','src/experimental/longTerm/comparableRating.ts','src/experimental/longTerm/worldCourtProfile.ts','src/experimental/livingHome/rules.ts'];
const hashes=Object.fromEntries(paths.map(p=>[p,digest(p)])),axes=['power','agility','control','endurance'],core=axes.slice(0,3);
const slots={racket:'allround',shoes:'tempo',jersey:'versatile',shorts:'stride',overgrip:'hybrid',wristband:'flex'};
const laws=[{label:'current',g:0,d:0},{label:'unified60',g:2,d:1.7},{label:'unified70',g:4,d:2.5}];
const spec=[{label:'low-low',level:6,rarity:'common',itemLevel:1},{label:'high-low',level:24,rarity:'common',itemLevel:1},{label:'low-high',level:6,rarity:'epic',itemLevel:3},{label:'high-high',level:24,rarity:'epic',itemLevel:3}];
const sum=a=>axes.reduce((s,k)=>s+(a[k]??0),0),marked=kit=>kit.map(x=>({...x,integerV7:1,balanceV1:1}));
const make=(x)=>{const gear=Object.entries(slots).map(([slot,role])=>({id:'r:'+slot+':'+x.rarity+':'+role,level:x.itemLevel}));return projection(x,gear,{power:x.level,agility:x.level,control:x.level,endurance:18});};
function projection(x,gear,personal){
 assert.equal(new Set(gear.map(i=>rarityPoolModel(i.id)?.slot)).size,6);assert(gear.every(i=>integerPoolPointsV7(i.id,i.level,true)));
 assert(axes.every(k=>Number.isInteger(personal[k])&&personal[k]>=5&&personal[k]<=cap));
 const raw=rawKitPointsBalance(gear),points=kitPoints(marked(gear)),bare=Object.fromEntries(core.map(k=>[k,personal[k]]));
 assert(validKitLaw({v:1,bare,points,mate:0}));
 return {...x,personal,gear,raw,points,bare,bodyRank:4,gearEndurance:raw.endurance};
}
const f=t=>-4+28*(1-Math.exp(-t/(336/23)));
function arm(z,law){
 if(law.label==='current')return {...z,displayGear:null,displayTotal:null,court:dressedCourt(z.bare,z.points)};
 const displayGear=Object.fromEntries(core.map(k=>[k,law.g*z.raw[k]])),displayTotal=Object.fromEntries(core.map(k=>[k,z.personal[k]+displayGear[k]]));
 assert(core.every(k=>Number.isSafeInteger(displayGear[k])&&Number.isSafeInteger(displayTotal[k])));
 const court=Object.fromEntries(core.map(k=>[k,f(displayTotal[k]/law.d)]));
 return {...z,displayGear,displayTotal,court};
}
const fixtures=spec.map(make),mate=make({label:'fixed-mid',level:15,rarity:'rare',itemLevel:3});
const setups=laws.map(law=>({...law,fixtures:fixtures.map(z=>arm(z,law)),mate:arm(mate,law)}));
const catalogue=[];
assert.equal(rarityPoolModels.length,108);
for(const model of rarityPoolModels)for(let level=1;level<=5;level++){const raw=integerPoolPointsV7(model.id,level,true);assert(raw&&axes.every(k=>Number.isSafeInteger(raw[k])&&raw[k]>=0));catalogue.push({id:model.id,slot:model.slot,rarity:model.rarity,role:model.role,level,raw});}
assert.equal(catalogue.length,540);
for(const slot of Object.keys(slots))for(const rarity of RARITY_POOL_ORDER)for(let level=1;level<=5;level++){const c=catalogue.filter(r=>r.slot===slot&&r.rarity===rarity&&r.level===level);assert.equal(c.length,3);assert.equal(new Set(c.map(r=>sum(r.raw))).size,1);assert.equal(new Set(c.map(r=>JSON.stringify(r.raw))).size,3);}
const seeds=[9103,9211,9337,9451,9557,9677],neutral={version:1,far:['all_rounder','all_rounder']};
const swaps=setups.filter(l=>l.g>0).map(law=>{
 const from=fixtures.find(x=>x.label==='high-low');
 const gear=from.gear.map(i=>i.id==='r:racket:common:allround'?{...i,level:4}:i);
 const raw=rawKitPointsBalance(gear);
 const personal={...from.personal,power:from.personal.power-law.g*(raw.power-from.raw.power),control:from.personal.control-law.g*(raw.control-from.raw.control)};
 const a=arm(from,law),b=arm(projection({...from,label:'same-total-swap'},gear,personal),law);
 assert.deepEqual(a.displayTotal,b.displayTotal);assert.deepEqual(a.court,b.court);assert.equal(a.gearEndurance,b.gearEndurance);assert(raw.power>from.raw.power&&raw.control>from.raw.control);
 return {law:law.label,a,b};
});
const prereg={source,tree,node:process.version,hashes,setups,catalogue,swaps,seeds,notes:'PUBLIC SYNTHETIC only, no saved claims/actual gear acquisition. Core P/A/C6 or24, E18 rank4 fixed. Gear Common I or Epic III actual legal six-slot IDs; raw gear E stays current mechanics. Fixed other three athletes P/A/C15 Rare III within each law, all same law, no adaptive opponent/partner, no techniques, allround neutral. Unified displayed base rank unchanged; item P/A/C bonus raw*2 or*4; literal sum, only one common transform after sum. No old kit addition or hidden source weight; physically capped common curve at24, existing execution and legacy cap unchanged. 3 laws x4 corners x6 paired clusters x2 mirrored focal sides=144 actual sets; first4 screen, last2 holdout; plus 4 deterministic same-total source swaps (2 per unified law). Catalog unchanged runtime; analytical role budgets distinct/equal, not measured role wins. No rating/external acceptance. Four-corner attribution on point share only descriptive; require stronger gear and positive core, no lower gear impossible wall, robust holdout. No outcome-dependent extra run.'};
fs.mkdirSync(out);fs.writeFileSync(out+'/preregistration.json',JSON.stringify(prereg,null,2));
function build(raw,gear,rank,actor,perk={},read=0,clamp=true){return {...Object.fromEntries(core.map(k=>[k,clamp?Math.min(20,raw[k]):raw[k]])),highAxesV1:raw,shotSkill:1,fine:1,perk,read,progression:{endurance:rank,angle:false},gearEnduranceV2:gear,...(actor==='alex'?{techniqueLoadoutV1:{profile:'ordinary-techniques-v2',active:[]}}:{})};}
const all=['alex','mateo','mia','leo'];const rows=[];
function run({group,label,arm,seed,index,mirror,builds,policy,meta}){
 const firstA=index%2===0,first=(firstA!==mirror)?'near':'far';const set=new LiveSet(first,'set');let st=fullStamina(),attempts=0,ticks=0,hits=0;
 while(!set.winner&&attempts<400){
  const spec=set.next(),point=new PracticePoint('serve',liveSeed('public-unified-stat-qa-v1:'+seed,attempts),{near:'balanced',far:'balanced'},builds,'near',spec,version,undefined,policy,st);
  while(!point.result&&point.tick<54000&&ticks+point.tick<400*7200)point.step(null);
  attempts++;ticks+=point.tick;hits+=point.hits;assert(point.result,'resource limit');
  const scored=set.record(point.result,point.hits);st=staminaAfterAttempt(point.athletes,Boolean(scored),{alex:1000});
 }
 assert(set.winner&&set.games[set.winner]>=4&&set.games[set.winner]<=5,'legal completed short set');
 const points=set.history.length,nearPoints=set.history.filter(p=>p.winner==='near').length,aPoints=mirror?points-nearPoints:nearPoints;
 const row={group,label,arm,seed,index,mirror,first,won:set.winner===(mirror?'far':'near'),games:set.games,points,aPoints,ticks,attempts,hits,stamina:st,...meta};rows.push(row);fs.appendFileSync(out+'/sets.jsonl',JSON.stringify(row)+'\n');return row;
}
for(const law of setups)for(const [index,seed] of seeds.entries())for(const a of law.fixtures)for(const mirror of [false,true]){
 const focal=mirror?'mia':'alex',builds=Object.fromEntries(all.map(id=>{const z=id===focal?a:law.mate;return [id,build(z.court,z.gearEndurance,z.bodyRank,id)];}));
 run({group:'law',label:law.label,arm:a.label,seed,index,mirror,builds,policy:neutral,meta:{focal,displayTotal:a.displayTotal,court:a.court,gearEndurance:a.gearEndurance}});
}
assert.equal(rows.length,144);
for(const sw of swaps){
 const law=setups.find(l=>l.label===sw.law),actor='alex';
 const inputs=[sw.a,sw.b].map(a=>Object.fromEntries(all.map(id=>{const z=id===actor?a:law.mate;return [id,build(z.court,z.gearEndurance,z.bodyRank,id)];})));
 assert.deepEqual(inputs[0],inputs[1]);
 const pair=inputs.map((builds,i)=>run({group:'same-total',label:sw.law,arm:i===0?'personal':'gear',seed:9803,index:0,mirror:false,builds,policy:neutral,meta:{focal:actor,displayTotal:sw.a.displayTotal,court:sw.a.court,gearEndurance:sw.a.gearEndurance}}));
 const result=z=>Object.fromEntries(Object.entries(z).filter(([k])=>k!=='arm'));
 assert.deepEqual(result(pair[0]),result(pair[1]));
}
assert.equal(rows.length,148);
const mean=x=>x.reduce((s,v)=>s+v,0)/x.length,point=r=>r.aPoints/r.points,win=x=>mean(x.map(r=>Number(r.won)));
const subset=(law,a)=>rows.filter(r=>r.group==='law'&&r.label===law&&r.arm===a);
function ci(xs){const n=xs.length,m=mean(xs),sd=Math.sqrt(xs.reduce((s,v)=>s+(v-m)**2,0)/(n-1));return [m-2.570582*sd/Math.sqrt(n),m+2.570582*sd/Math.sqrt(n)];}
const summary={count:rows.length,sameTotal:swaps.map(s=>s.law),arms:[],contrasts:[],attribution:[]};
for(const law of setups){
 for(const a of law.fixtures){const x=subset(law.label,a.label);assert.equal(x.length,12);summary.arms.push({law:law.label,arm:a.label,wins:x.filter(z=>z.won).length,total:x.length,point:mean(x.map(point)),screenPoint:mean(x.filter(z=>z.index<4).map(point)),holdoutPoint:mean(x.filter(z=>z.index>=4).map(point)),screenWin:win(x.filter(z=>z.index<4)),holdoutWin:win(x.filter(z=>z.index>=4))});}
 const contrast=(a,b)=>{const A=subset(law.label,a),B=subset(law.label,b),ds=seeds.map(seed=>mean(B.filter(z=>z.seed===seed).map(point))-mean(A.filter(z=>z.seed===seed).map(point))),dw=seeds.map(seed=>win(B.filter(z=>z.seed===seed))-win(A.filter(z=>z.seed===seed)));const z={law:law.label,a,b,pointDelta:mean(ds),pointCI95:ci(ds),screenPointDelta:mean(ds.slice(0,4)),holdPointDelta:mean(ds.slice(4)),winDelta:mean(dw),winCI95:ci(dw),screenWinDelta:mean(dw.slice(0,4)),holdWinDelta:mean(dw.slice(4)),pairDeltas:ds};summary.contrasts.push(z);return ds;};
 const p0=contrast('low-low','high-low'),p1=contrast('low-high','high-high'),g0=contrast('low-low','low-high'),g1=contrast('high-low','high-high');contrast('low-low','high-high');
 const p=p0.map((x,i)=>(x+p1[i])/2),g=g0.map((x,i)=>(x+g1[i])/2);summary.attribution.push({law:law.label,personal:mean(p),personalCI95:ci(p),gear:mean(g),gearCI95:ci(g),gearMinusPersonal:mean(g.map((x,i)=>x-p[i])),gearMinusPersonalCI95:ci(g.map((x,i)=>x-p[i])),screenPersonal:mean(p.slice(0,4)),holdPersonal:mean(p.slice(4)),screenGear:mean(g.slice(0,4)),holdGear:mean(g.slice(4))});
}
const a=summary.attribution[0];
for(const x of summary.attribution.slice(1)){const z={law:x.law,currentGear:a.gear,deltaGear:x.gear-a.gear};summary.attributionComparison??=[];summary.attributionComparison.push(z);}
fs.writeFileSync(out+'/summary.json',JSON.stringify(summary,null,2));console.log(JSON.stringify(summary,null,2));
