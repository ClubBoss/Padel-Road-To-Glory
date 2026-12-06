// Exact baseline checkout versus candidate, common random seeds. Research, not product acceptance.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import * as candidate from '../src/experimental/w19/deltaEngine';
import { simulatePracticeMatch } from '../src/core/match/practiceMatch';
import { PARTNERS_CATALOG } from '../src/content/catalogs/gameCatalog';
import type { PrimaryAxisId } from '../src/core/types';
const root=process.env.BASELINE_ROOT;
if(!root) throw Error('BASELINE_ROOT must be the exact immutable V6 checkout');
const baseline: typeof candidate=await import(resolve(root,'src/experimental/w19/deltaEngine.ts'));
const baselineMatch: typeof simulatePracticeMatch=(await import(resolve(root,'src/core/match/practiceMatch.ts'))).simulatePracticeMatch;
const T=1765100000000;
const seeds=Array.from({length:8},(_,i)=>'v7:matched:'+i);
const axes=['power','agility','control'] as const;
const builds=[
  {name:'attack',axis:'power',plan:'net_pressure'},
  {name:'defense',axis:'agility',plan:'patient_defense'},
  {name:'control',axis:'control',plan:'balanced'},
  {name:'hybrid',axis:null,plan:'balanced'},
] as const;
const rivals=[
  {name:'Overhead',axes:{power:12,agility:7,control:8}},
  {name:'Glass',axes:{power:7,agility:12,control:8}},
  {name:'Placement',axes:{power:8,agility:7,control:12}},
];
let fixture=candidate.createDelta(T);
fixture={...fixture,athlete:{...fixture.athlete,axes:{power:30,agility:30,control:30}}};
for(let i=0;i<60&&!fixture.cleared;i++)fixture=candidate.playDeltaMatch(fixture,candidate.canPlayChampion(fixture),'balanced');
assert.equal(fixture.cleared,1);
const initial=candidate.createDelta(T);
const budget=360;
const stats=(matches:ReturnType<typeof simulatePracticeMatch>[])=>{
  const events=matches.flatMap(m=>[...m.events]);
  const contexts:Record<string,{points:number;won:number}>={};
  for(const e of events){const key=e.learningContext??'error';const c=contexts[key]??{points:0,won:0};c.points++;c.won+=Number(e.winningPair==='player_pair');contexts[key]=c;}
  return {matches:matches.length,wins:matches.filter(m=>m.winner==='player_pair').length,points:events.length,pointsWon:events.filter(e=>e.winningPair==='player_pair').length,activations:events.filter(e=>e.perkActivation).length,coordination:events.filter(e=>e.perkActivation?.effectNote.includes('Coordinated mastery')).length,signature:events.filter(e=>e.perkActivation?.effectNote.includes('Signature response')).length,synergy:events.filter(e=>e.perkActivation?.synergyId).length,agilityRecovery:events.filter(e=>e.developmentEffect?.kind==='agility_recovery').length,controlSetup:events.filter(e=>e.developmentEffect?.kind==='control_setup').length,contexts};
};
const matrix=[];
const roleMatrix=[];
const closeRivals=[{name:'Close Overhead',axes:{power:9,agility:6,control:7}},{name:'Close Glass',axes:{power:6,agility:9,control:7}},{name:'Close Placement',axes:{power:7,agility:6,control:9}}];
for(const build of builds){
  let s={...fixture,xp:budget,athlete:{...fixture.athlete,axes:{...initial.athlete.axes}}};
  const axis:PrimaryAxisId=build.axis??'control';
  // Reserve the same 30-XP learning budget. Spend the rest on a chosen axis,
  // or cheapest balanced improvement; leftover XP is recorded rather than hidden.
  s={...s,xp:budget-30};
  for(let i=0;i<40;i++){
    const a=build.axis??[...axes].sort((a,b)=>candidate.axisCost(s,a)-candidate.axisCost(s,b))[0]!;
    const next=candidate.improveDeltaAxis(s,a);
    if(next===s)break;s=next;
  }
  s=candidate.chooseDeltaPerk({...s,xp:s.xp+30},axis);
  assert.equal(s.equipped,axis);
  const perk=candidate.DELTA_PERKS[axis];
  const baseAthlete={...s.athlete,axes:candidate.effectiveAxes(s),readiness:{energy:80,nutrition:80,morale:80,fatigue:0},loadout:{...s.athlete.loadout,equippedPerkIds:[perk]}};
  for(const rival of rivals){
    const variants=[];
    for(const rank of [1,3,5]){
      const athlete={...baseAthlete,perkMastery:{...baseAthlete.perkMastery,[perk]:{level:rank,xp:0}}};
      const matches=seeds.map(seed=>simulatePracticeMatch(athlete,seed,rival,build.plan,undefined,true));
      if(rank===1){
        const v6=seeds.map(seed=>baselineMatch(athlete,seed,rival,build.plan));
        if(!matches.some(m=>m.events.some(e=>e.developmentEffect)))assert.deepEqual(matches,v6,'Without a qualifying specialty, basic rank preserves V6 trace');
        variants.push({variant:'V6',...stats(v6)});
      }
      variants.push({variant:'V7-rank-'+rank,...stats(matches)});
    }
    matrix.push({build:build.name,axis,plan:build.plan,rival:rival.name,axes:s.athlete.axes,paidXp:budget-s.xp,remainingXp:s.xp,variants});
  }
}
// Second controlled matrix: role-matched partner/side and full use of affordable XP.
for(const build of builds){
  let st={...fixture,xp:budget-30,athlete:{...initial.athlete}};
  const axis:PrimaryAxisId=build.axis??'control';
  for(let i=0;i<40;i++){
    const ordered=[...axes].sort((a,b)=>candidate.axisCost(st,a)-candidate.axisCost(st,b));
    const a=build.axis && candidate.axisCost(st,build.axis)<=st.xp ? build.axis : ordered[0]!;
    const next=candidate.improveDeltaAxis(st,a);
    if(next===st)break;st=next;
  }
  st=candidate.chooseDeltaPerk({...st,xp:st.xp+30},axis);
  assert.equal(st.equipped,axis);
  const perk=candidate.DELTA_PERKS[axis];
  const partner=build.name==='attack'?'partner_sofia':build.name==='hybrid'?'partner_lucas':'partner_mateo';
  const partnerDef=PARTNERS_CATALOG[partner]!;
  const baseAthlete={...st.athlete,selectedPartnerId:partner,preferredSide:partnerDef.preferredSide==='left'?'right' as const:'left' as const,partnerChemistry:{...st.athlete.partnerChemistry,[partner]:45},axes:candidate.effectiveAxes(st),readiness:{energy:80,nutrition:80,morale:80,fatigue:0},loadout:{...st.athlete.loadout,equippedPerkIds:[perk]}};
  for(const rival of [...rivals,...closeRivals]){
    const variants=[];
    for(const rank of [1,3,5]){
      const athlete={...baseAthlete,perkMastery:{...baseAthlete.perkMastery,[perk]:{level:rank,xp:0}}};
      const matches=seeds.map(seed=>simulatePracticeMatch(athlete,seed,rival,build.plan,undefined,true));
      if(rank===1){
        const v6=seeds.map(seed=>baselineMatch(athlete,seed,rival,build.plan));
        if(!matches.some(m=>m.events.some(e=>e.developmentEffect)))assert.deepEqual(matches,v6);
        variants.push({variant:'V6',...stats(v6)});
      }
      variants.push({variant:'V7-rank-'+rank,...stats(matches)});
    }
    roleMatrix.push({build:build.name,axis,plan:build.plan,partner,side:baseAthlete.preferredSide,rival:rival.name,axes:st.athlete.axes,paidXp:budget-st.xp,remainingXp:st.xp,variants});
  }
}
// One vs two existing slots, normalized same earned-rank fixtures. Two slots cost
// another 30 XP in a career: this is a mechanism ceiling test, not equal-cost superiority.
const perkIds=['perk_glass_retriever','perk_precision_lob'];
const pairBase={...fixture.athlete,axes:{power:8,agility:8,control:8},perkMastery:{...fixture.athlete.perkMastery,perk_glass_retriever:{level:3,xp:0},perk_precision_lob:{level:3,xp:0}}};
const pairMatrix=rivals.map(rival=>({rival:rival.name,variants:[['perk_precision_lob'],['perk_glass_retriever'],perkIds].map(ids=>({ids,...stats(seeds.map(seed=>simulatePracticeMatch({...pairBase,loadout:{...pairBase.loadout,equippedPerkIds:ids}},seed,rival,'patient_defense',undefined,true)))}))}));
const material=[];
const partners=Object.keys(PARTNERS_CATALOG);
for(const rival of rivals){
  const variants=[];
  for(const partner of partners.slice(0,3)){
    for(const racket of ['racket_starter','racket_balanced_hybrid'] as const){
      const athlete={...pairBase,selectedPartnerId:partner,equippedItems:{...pairBase.equippedItems,racket}};
      variants.push({partner,racket,...stats(seeds.map(seed=>simulatePracticeMatch(athlete,seed,rival,'balanced',undefined,true)))});
    }
  }
  material.push({rival:rival.name,variants});
}
// Natural deterministic journeys from the real initial state. No boosted funds,
// axes, or free advancement. Set counts are proxies, not human session times.
const journeys=[];
for(const policy of ['gear-first','home-first'] as const){
  for(const [version,engine] of [['V6',baseline],['V7',candidate]] as const){
    let s=engine.createDelta(T);
    const checkpoints=[];
    for(let i=1;i<=24;i++){
      s=engine.playDeltaMatch(s,engine.canPlayChampion(s),'balanced');
      const learn=s.cleared&&!s.learned.includes('control')&&s.athlete.axes.control>=6&&s.xp>=30;
      if(learn)s=engine.chooseDeltaPerk(s,'control');
      s=engine.improveDeltaAxis(s,'control');
      if(policy==='home-first' && s.housing<1)s=engine.improveDeltaHome(s);
      else s=engine.buyDeltaGear(s,1);
      if(!s.study)s=engine.startDeltaStudy(s);
      s=engine.collectDelta(engine.advanceDelta(s,s.clockMs+120000));
      assert.equal(s.athlete.economy.cashCents,s.athlete.economy.lifetimeEarnedCents-s.athlete.economy.lifetimeSpentCents);
      if([2,6,12,24].includes(i))checkpoints.push({sets:i,wins:s.wins,cleared:s.cleared,cash:s.athlete.economy.cashCents,xp:s.xp,gear:s.gearLevel,housing:s.housing,axes:s.athlete.axes,learned:s.learned,rank:s.athlete.perkMastery.perk_precision_lob??null,elapsedModelMs:s.clockMs-T});
    }
    const before=s.matchSeq;
    s=engine.advanceDelta(s,s.clockMs+48*3600000);
    assert.equal(s.matchSeq,before);
    assert.ok(s.bankCents<=engine.incomeCapacity(s));
    journeys.push({version,policy,checkpoints,awayBank:s.bankCents});
  }
}
const zero=candidate.createDelta(T);
const empty={...zero,athlete:{...zero.athlete,economy:{...zero.athlete.economy,cashCents:0,lifetimeSpentCents:zero.athlete.economy.lifetimeEarnedCents}}};
const recovery=candidate.playDeltaMatch(empty,false,'balanced');
assert.ok(recovery.athlete.economy.cashCents>0);
assert.equal(recovery.matchSeq,1);
await mkdir('artifacts/masterclass-v7',{recursive:true});
const result={status:'PASS',baseline:'2b1baf872acbb1c0703ffe69f56a7037dc203b4b',seeds,budget,fixture:'Actual title unlocked with accelerated attributes; rank fixtures compare the mechanism, not equal earned time. Natural journeys separately use actual initial budgets.',matrix,roleMatrix,pairMatrix,material,journeys,zeroCash:{cash:recovery.athlete.economy.cashCents,xp:recovery.xp,winner:recovery.last?.match.winner}};
await writeFile('artifacts/masterclass-v7/balance.json',JSON.stringify(result,null,2));
console.log(JSON.stringify({status:result.status,archetypes:builds.length,seedCount:seeds.length,matrixCells:matrix.length,journeys:journeys.map(j=>({version:j.version,policy:j.policy,last:j.checkpoints.at(-1)})),zeroCash:result.zeroCash}));
