/** Actual scored short sets; paired seeds and fixed preselected signatures, no saves. */
import { comparisonCases, matchedBuilds } from '../../src/experimental/skillWeb/contextualComparison';
import { LiveSet } from '../../src/experimental/livePractice/liveSet';
import { PracticePoint, RACKET_SPORTING_CHOICE_CAREER_V1, type Build } from '../../src/experimental/livePractice/simulation';
import { fullStamina, staminaAfterAttempt } from '../../src/experimental/livePractice/unifiedStamina';
const N=Number(process.argv[2]??12);
const count=(m:Record<string,number>,k:string)=>{m[k]=(m[k]??0)+1;};
function run(hero:Build, seed:number, strength:number) {
  const set=new LiveSet(seed%2?'near':'far');
  const effects:Record<string,number>={}, uses:Record<string,number>={};
  const h=hero.skillTest!;
  const build:Build={...hero,skillTest:{...h,contact:c=>{const m=h.contact(c); for(const [k,v] of Object.entries(m)) if(k==='holdEnergy'?v:k==='arc'||k==='spread'||k==='energy'?v!==1:v!==0)count(effects,k);return m;}}};
  const other:Build={power:strength,agility:strength,control:strength,shotSkill:1,progression:{endurance:strength,angle:false}};
  let stamina=fullStamina(), attempts=0,contacts=0,totalEnd=0;
  while(!set.winner && attempts<300){
    const spec=set.next();
    const p=new PracticePoint('serve',seed*1000+attempts,{near:'balanced',far:'balanced'},{alex:build,mateo:other,mia:other,leo:other},spec.team==='near'?'far':'near',spec,RACKET_SPORTING_CHOICE_CAREER_V1,undefined,{version:1,far:['all_rounder','defensive_retriever']},stamina);
    while(!p.result && p.tick<12000)p.step(null);
    if(!p.result)throw new Error('Unfinished point');
    const scored=set.record(p.result,p.hits);
    for(const e of p.events)if(e.kind==='stroke'&&e.actor==='alex'){contacts++;if(e.technique)count(uses,e.technique);}
    totalEnd+=p.athletes.find(a=>a.id==='alex')!.staminaV1!;
    stamina=staminaAfterAttempt(p.athletes,Boolean(scored));attempts++;
  }
  if(!set.winner)throw new Error('Unfinished set');
  return {seed,won:set.winner==='near',games:set.games,points:set.history.length,nearPoints:set.history.filter(x=>x.winner==='near').length,attempts,contacts,uses,effects,meanEndStamina:totalEnd/attempts};
}
for(const c of comparisonCases){
  const b=matchedBuilds(c);
  console.log(JSON.stringify({name:c.name,level:c.level,own:c.own,spent:b.spent,ranks:b.plan.ranks,slots:b.plan.active,owned:b.owned}));
  if(b.owned.length<=3){console.log(JSON.stringify({name:c.name,control:'same candidate list, no redundant sets'}));continue;}
  for(let i=0;i<N;i++){const seed=700+i; console.log(JSON.stringify({name:c.name,seed,slots:run(b.slots,seed,c.own.power+3),contextual:run(b.contextual,seed,c.own.power+3)}));}
}
