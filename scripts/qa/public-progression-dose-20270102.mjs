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
const {LIVING_CAP}=await imp('livingHome/rules.ts');
const cap=LIVING_CAP;assert.equal(cap,30);
const digest=p=>createHash('sha256').update(fs.readFileSync(root+'/'+p)).digest('hex');
const paths=['src/experimental/livePractice/simulation.ts','src/experimental/livePractice/liveSet.ts','src/experimental/livePractice/unifiedStamina.ts','src/experimental/livePractice/kitLaw.ts','src/experimental/livePractice/playerFormula.ts','src/experimental/livePractice/playerTypes.ts','src/experimental/livePractice/depthLaw.ts','src/experimental/bplus/kitPoints.ts','src/experimental/bplus/integerRarityPoolV7.ts','src/experimental/longTerm/comparableRating.ts','src/experimental/longTerm/worldCourtProfile.ts','src/experimental/livingHome/rules.ts'];
const hashes=Object.fromEntries(paths.map(p=>[p,digest(p)])),axes=['power','agility','control','endurance'],core=axes.slice(0,3);
const slots={racket:'allround',shoes:'tempo',jersey:'versatile',shorts:'stride',overgrip:'hybrid',wristband:'flex'};
const spec=[{label:'core-low',level:6,rarity:'rare',itemLevel:3},{label:'midpoint',level:15,rarity:'rare',itemLevel:3},{label:'core-high',level:24,rarity:'rare',itemLevel:3},{label:'kit-low',level:15,rarity:'common',itemLevel:1},{label:'kit-high',level:15,rarity:'epic',itemLevel:3}];
const rivalspec=[{label:'rival-mid',level:12,rarity:'rare',itemLevel:3},{label:'rival-elite',level:24,rarity:'epic',itemLevel:3}];
const sum=a=>axes.reduce((s,k)=>s+(a[k]??0),0);
const marked=kit=>kit.map(x=>({...x,integerV7:1,balanceV1:1}));
function make(x){
 const gear=Object.entries(slots).map(([slot,role])=>({id:'r:'+slot+':'+x.rarity+':'+role,level:x.itemLevel}));
 assert.equal(new Set(gear.map(i=>rarityPoolModel(i.id)?.slot)).size,6);
 assert(gear.every(i=>integerPoolPointsV7(i.id,i.level,true)));
 const personal={power:x.level,agility:x.level,control:x.level,endurance:18};
 assert(axes.every(k=>Number.isInteger(personal[k])&&personal[k]>=5&&personal[k]<=cap));
 const raw=rawKitPointsBalance(gear),points=kitPoints(marked(gear)),bare=Object.fromEntries(core.map(k=>[k,personal[k]]));
 assert(validKitLaw({v:1,bare,points,mate:0}));
 const court=dressedCourt(bare,points);
 return {...x,personal,gear,raw,points,court,rawTotal:sum(personal)+sum(raw),bodyRank:4,gearEndurance:raw.endurance};
}
const arms=spec.map(make),rivals=rivalspec.map(make),mate=arms[1];
const order=[['core-low','midpoint','core-high'],['kit-low','midpoint','kit-high']];
for(const [a,b,c] of order){const x=arms.find(z=>z.label===a),y=arms.find(z=>z.label===b),z=arms.find(z=>z.label===c);assert(x.rawTotal<y.rawTotal&&y.rawTotal<z.rawTotal);assert(core.every(k=>x.court[k]<y.court[k]&&y.court[k]<z.court[k]));}
const seeds=[8101,8237,8353,8461,8573,8681,8791,8923],neutral={version:1,far:['all_rounder','all_rounder']};
const prereg={source,tree,node:process.version,hashes,arms,rivals,mate,seeds,order,notes:'SYNTHETIC controlled generic fixtures, exact catalog roles and item levels, lawful shape not actual owned/acquired. All actors P/A/C legacy clamp20 and actual highAxesV1, same role/plan, no active techniques, fixed focal endurance18/bodyRank4; actual gear endurance varies only in kit arm. Fixed teammate midpoint and fixed rival team within each block. Two opponent strengths, paired mirrored focal sides and first serve. First six seed clusters screen, last two disjoint holdout. Shared midpoint avoids duplicates: 5 arms x2 rivals x8 seeds x2 focal sides=160 sets. No issued claims; no actual career, reference NPC rating, enjoyment or population proof. Endpoints positive all blocks and consistent screen/holdout are necessary but not sufficient; flat upper step is a substantive constraint. More wins is not assumed from stat sum.'};
fs.mkdirSync(out);fs.writeFileSync(out+'/preregistration.json',JSON.stringify(prereg,null,2));
function build(raw,gear,rank,actor,perk={},read=0,clamp=true){return {...Object.fromEntries(core.map(k=>[k,clamp?Math.min(20,raw[k]):raw[k]])),highAxesV1:raw,shotSkill:1,fine:1,perk,read,progression:{endurance:rank,angle:false},gearEnduranceV2:gear,...(actor==='alex'?{techniqueLoadoutV1:{profile:'ordinary-techniques-v2',active:[]}}:{})};}
const all=['alex','mateo','mia','leo'];const rows=[];
function run({group,label,arm,seed,index,mirror,builds,policy,meta}){
 const firstA=index%2===0,first=(firstA!==mirror)?'near':'far';const set=new LiveSet(first,'set');let st=fullStamina(),attempts=0,ticks=0,hits=0;
 while(!set.winner&&attempts<400){
  const spec=set.next(),point=new PracticePoint('serve',liveSeed('public-progression-dose-qa-v1:'+seed,attempts),{near:'balanced',far:'balanced'},builds,'near',spec,version,undefined,policy,st);
  while(!point.result&&point.tick<54000&&ticks+point.tick<400*7200)point.step(null);
  attempts++;ticks+=point.tick;hits+=point.hits;assert(point.result,'resource limit');
  const scored=set.record(point.result,point.hits);st=staminaAfterAttempt(point.athletes,Boolean(scored),{alex:1000});
 }
 assert(set.winner&&set.games[set.winner]>=4&&set.games[set.winner]<=5,'legal completed short set');
 const points=set.history.length,nearPoints=set.history.filter(p=>p.winner==='near').length,aPoints=mirror?points-nearPoints:nearPoints;
 const row={group,label,arm,seed,index,mirror,first,won:set.winner===(mirror?'far':'near'),games:set.games,points,aPoints,ticks,attempts,hits,stamina:st,...meta};rows.push(row);fs.appendFileSync(out+'/sets.jsonl',JSON.stringify(row)+'\n');
}
for(const rival of rivals)for(const [index,seed] of seeds.entries())for(const a of arms)for(const mirror of [false,true]){
 const focal=mirror?'mia':'alex',partner=mirror?'leo':'mateo',builds=Object.fromEntries(all.map(id=>{const z=id===focal?a:id===partner?mate:rival;return [id,build(z.court,z.gearEndurance,z.bodyRank,id)];}));
 run({group:'dose',label:rival.label,arm:a.label,seed,index,mirror,builds,policy:neutral,meta:{focal,rawTotal:a.rawTotal,court:a.court,gearEndurance:a.gearEndurance}});
}
assert.equal(rows.length,160);
const mean=x=>x.reduce((s,v)=>s+v,0)/x.length,point=r=>r.aPoints/r.points;
const summary={count:rows.length,arms:[],contrasts:[],notes:'Screen only; seed-cluster uncertainty and holdout separate. Legal generic fixture, not hero calibration.'};
const subset=(r,a)=>rows.filter(x=>x.label===r&&x.arm===a);
const win=x=>mean(x.map(r=>Number(r.won)));
function ci(xs){const n=xs.length,m=mean(xs),sd=Math.sqrt(xs.reduce((s,v)=>s+(v-m)**2,0)/(n-1)),t=2.364624;return [m-t*sd/Math.sqrt(n),m+t*sd/Math.sqrt(n)];}
for(const rival of rivals){
 const r=rival.label;
 for(const a of arms){const x=subset(r,a.label);assert.equal(x.length,16);summary.arms.push({rival:r,arm:a.label,wins:x.filter(z=>z.won).length,total:x.length,pointShare:mean(x.map(point)),screenWin:win(x.filter(z=>z.index<6)),holdWin:win(x.filter(z=>z.index>=6)),screenPoint:mean(x.filter(z=>z.index<6).map(point)),holdPoint:mean(x.filter(z=>z.index>=6).map(point))});}
 for(const [l,m,h] of order)for(const [before,after] of [[l,m],[m,h],[l,h]]){
 const a=subset(r,before),b=subset(r,after),ds=seeds.map(seed=>mean(b.filter(z=>z.seed===seed).map(point))-mean(a.filter(z=>z.seed===seed).map(point))),dw=seeds.map(seed=>win(b.filter(z=>z.seed===seed))-win(a.filter(z=>z.seed===seed)));
 summary.contrasts.push({rival:r,before,after,pointDelta:mean(ds),pointCI95:ci(ds),winDelta:mean(dw),winCI95:ci(dw),screenPointDelta:mean(ds.slice(0,6)),holdPointDelta:mean(ds.slice(6)),screenWinDelta:mean(dw.slice(0,6)),holdWinDelta:mean(dw.slice(6)),pairedPoints:ds,pairedWins:dw,nearDelta:mean(seeds.map(seed=>point(b.find(z=>z.seed===seed&&!z.mirror))-point(a.find(z=>z.seed===seed&&!z.mirror)))),farDelta:mean(seeds.map(seed=>point(b.find(z=>z.seed===seed&&z.mirror))-point(a.find(z=>z.seed===seed&&z.mirror))))});
 }
}
fs.writeFileSync(out+'/summary.json',JSON.stringify(summary,null,2));console.log(JSON.stringify(summary,null,2));
