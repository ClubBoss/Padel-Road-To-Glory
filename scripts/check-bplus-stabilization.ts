import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
import {createArchiveCareer} from '../src/experimental/v10g/sportFirst';
import {advanceDelta,canPlayChampion,prepareDeltaMatch,lockDeltaTactic,settleDeltaMatch,improveDeltaAxis,deltaFrontier,startDeltaTour,deltaEliteUnlocked,deltaTourAllowedPlans,effectiveAxes,type DeltaState,type DeltaArenaEvent} from '../src/experimental/w19/deltaEngine';
import {startHomeProgram} from '../src/experimental/v10c/development';
import {archiveModel,buyArchiveCase,archivePurchaseAllowed,archiveTier,equipArchiveModel,ARCHIVE_MODELS,ARCHIVE_SLOTS,type ArchiveLoadout,type ArchiveMode} from '../src/experimental/bplus/archive';
import {deserializeDelta,serializeDelta} from '../src/experimental/w19/deltaStorage';
import {getPartnerGrowth} from '../src/core/progression/partnerGrowth';
import {toggleMinor} from '../src/experimental/v10i/rpg';
import {strokeDurationMs} from '../src/ui/components/RallyCourt';
import type {MatchPlan} from '../src/core/match/rallyTrace';
import type {PracticeMatch} from '../src/core/match/practiceMatch';
const axes=['power','agility','control'] as const, events=['glass','overhead','precision'] as const;
const sport={kind:'sport' as const};
const sum=(x:{power:number;agility:number;control:number})=>x.power+x.agility+x.control;
const base=1796800400000;
const mode=(process.env.BPLUS_MODE??'sport') as ArchiveMode;
const out='docs/evidence/bplus-stabilization';
mkdirSync(out,{recursive:true});
function prep(s:DeltaState){const a=[...axes].sort((a,b)=>s.athlete.axes[a]-s.athlete.axes[b])[0]!;s=advanceDelta(startHomeProgram(s,a,true),s.clockMs+300000);s=improveDeltaAxis(s,a);if(s.cleared>0&&s.matchSeq%8===0)s=toggleMinor(s,a);return s;}
function optimize(s:DeltaState){for(const id of s.archive!.owned){const m=archiveModel(id),prev=s.archive!.equipped[m.slot];if(!prev||sum(m.bonus)>sum(archiveModel(prev).bonus))s=equipArchiveModel(s,id,s.archive!.revision);}return s;}
function buy(s:DeltaState,tier=archiveTier(s.cleared)){return archivePurchaseAllowed(s,tier,sport,s.archive!.revision)?buyArchiveCase(s,tier,sport,s.archive!.revision):s;}
function goal(s:DeltaState):[DeltaState,boolean,MatchPlan,DeltaArenaEvent|undefined,boolean]{
 let champion=canPlayChampion(s),ev:DeltaArenaEvent|undefined,elite=false,plan:MatchPlan='balanced';
 if(s.cleared===4&&champion){
 if(events.every(e=>s.arenaMedals?.includes(e))){if(!s.tour?.active)s=startDeltaTour(s,'styles',deltaEliteUnlocked(s));elite=Boolean(s.tour?.active?.elite);ev=events.find(e=>!s.tour?.active?.rounds.some(r=>r.event===e));if(ev&&s.tour)plan=deltaTourAllowedPlans(s.tour,ev)[0]??'balanced';}
 else ev=events.find(e=>!s.arenaMedals?.includes(e));
 }return [s,champion,plan,ev,elite];
}
function play(s:DeltaState,champion:boolean,plan:MatchPlan,ev?:DeltaArenaEvent,elite=false,rival?:string,oracle=false){
 const d=prepareDeltaMatch(s,champion,plan,ev,elite,rival);assert.ok(d.draft);
 if(oracle){plan=(['balanced','net_pressure','patient_defense'] as const).reduce((a,b)=>d.draft!.choices[b].events.filter(x=>x.winningPair==='player_pair').length/d.draft!.choices[b].events.length<d.draft!.choices[a].events.filter(x=>x.winningPair==='player_pair').length/d.draft!.choices[a].events.length?b:a,'balanced');}
 const q=settleDeltaMatch(lockDeltaTactic(d,plan),plan);assert.equal(q.matchSeq,s.matchSeq+1);assert.equal(settleDeltaMatch(q,plan),q);return q;
}
function runGoal(s:DeltaState){const [q,ch,plan,ev,elite]=goal(s);return play(q,ch,plan,ev,elite);}
function valid(s:DeltaState){assert.ok(deserializeDelta(serializeDelta(s)),mode+':'+s.matchSeq);}
function anim(m:PracticeMatch,speed:number){return m.events.reduce((ms,e,i)=>{const st=e.rally?.strokes??[];const prev=m.events[i-1]?.scoreAfter;const key=e.scoreAfter.gamesPlayer!==(prev?.gamesPlayer??0)||e.scoreAfter.gamesOpponent!==(prev?.gamesOpponent??0)||prev?.isTieBreak||prev?.pointDisplayPlayer==='40'&&prev?.pointDisplayOpponent==='40'||e.perkActivation||e.causalExchange?.net?.steps.some(z=>z.action==='lob'&&z.actor==='player_pair'&&!z.terminal&&z.before.net!=='player_pair'&&z.after.net==='player_pair');return ms+(st.length?st.reduce((a,z,j)=>a+strokeDurationMs(z,st[j+1],speed),0):Math.max(260,Math.round(860/speed)))+Math.max(260,Math.round((key?1050:640)/speed));},0);}
const farming:any[]=[],fixed:any[]=[],career:any[]=[],durability:any[]=[],currentTierStress:any[]=[];
const profile=(s:DeltaState,grade:'common'|'rare'|'epic'|'legendary',tier=archiveTier(s.cleared)):ArchiveLoadout=>Object.fromEntries(ARCHIVE_SLOTS.map(slot=>{const m=ARCHIVE_MODELS.find(m=>m.tier===tier&&m.slot===slot&&m.grade===grade);return [slot,m?.id];}).filter(x=>x[1]));
function compare(s:DeltaState,seed:number){
 const tier=archiveTier(s.cleared),best=s.archive!.equipped;
 const mixed:ArchiveLoadout={...best};
 const lucky:ArchiveLoadout={racket:profile(s,tier>=3?'legendary':'epic').racket};
 const variants:[string,ArchiveLoadout][]=[['starter',{}],['common',profile(s,'common')],['earned-mixed',mixed],['rare',profile(s,'rare')],['epic',profile(s,'epic')],['lucky',lucky]];
 if(tier>=3)variants.push(['legendary',profile(s,'legendary')]);
 for(const [champion,name] of [[false,deltaFrontier(s).ordinaryRivals[0].name],[false,deltaFrontier(s).ordinaryRivals[1].name],[true,deltaFrontier(s).champion.name]] as const){
  const rows=[];
  for(const [label,equipped] of variants){
   const samples=[];const actions:Record<string,{attempt:number;success:number;won:number}>={};let points=0,total=0,wins=0;
   for(let i=0;i<48;i++){
    const q={...s,athlete:{...s.athlete,createdAtMs:base+seed*7919+i*104729},archive:{...s.archive!,equipped}};
    const d=prepareDeltaMatch(q,champion,'balanced',undefined,false,champion?undefined:name).draft;assert.ok(d);assert.equal(d.rivalName,name);
    const m=d.choices.balanced;const w=m.events.filter(e=>e.winningPair==='player_pair').length,n=m.events.length,win=Number(m.winner==='player_pair');points+=w;total+=n;wins+=win;
    for(const e of m.events){const x=e.causalExchange;if(x?.actor!=='player_pair')continue;const a=actions[x.action]??={attempt:0,success:0,won:0};a.attempt++;a.success+=Number(x.execution.success);a.won+=Number(e.winningPair==='player_pair');}
    samples.push({win,w,n});
   }
   rows.push({label,equipped,effective:effectiveAxes({...s,archive:{...s.archive!,equipped}}),wins,points,total,actions,samples});
  }
  fixed.push({tier,seed,name,champion,seq:s.matchSeq,permanent:s.athlete.axes,partner:getPartnerGrowth(s.athlete,s.athlete.selectedPartnerId),talent:s.rpg,rows});
 }
}
function farm(start:DeltaState,phase:string,policy:string,count=24){
 let s=start;const t=performance.now(),initial=s,raw=[];let simPrep=0,ms1=0,ms4=0,paid=0,earned=0,dup=0,cash=0,xp=0,wins=0,points=0;
 for(let i=0;i<count;i++){
  const prev=s;
  if(policy==='goal'){s=prep(s);simPrep+=300000;s=runGoal(s);}
  else if(policy==='weak'||policy==='short'){const r=deltaFrontier(s).ordinaryRivals[0];s=play(s,false,policy==='short'?'net_pressure':'balanced',undefined,false,r.name);}
  else if(policy==='lose'){s={...s,archive:{...s.archive!,equipped:{}}};s=play(s,canPlayChampion(s),'patient_defense',s.cleared===4&&canPlayChampion(s)?'overhead':undefined,false,undefined,true);}
  else if(policy==='repeat-cup'){s=play(s,canPlayChampion(s),'balanced',s.cleared===4&&canPlayChampion(s)?'glass':undefined);}
  else throw Error(policy);
  const m=s.last!.match,rc=s.archive!.cases.slice(prev.archive!.cases.length);
  cash+=s.last!.cashCents;xp+=s.last!.xp;wins+=Number(m.winner==='player_pair');points+=m.events.length;ms1+=anim(m,1);ms4+=anim(m,4);
  earned+=rc.reduce((a,c)=>a+c.ppHalf/2,0);dup+=rc.reduce((a,c)=>a+c.cashCents,0);
  if(policy==='goal'){const before=s;s=buy(s);paid+=(before.archive!.ppHalf-s.archive!.ppHalf)/2;dup+=s.archive!.cases.slice(before.archive!.cases.length).reduce((a,c)=>a+c.cashCents,0);s=optimize(s);}
  raw.push({seq:s.matchSeq,cleared:s.cleared,name:m.opponentName,win:m.winner==='player_pair',games:m.finalScore.gamesPlayer+':'+m.finalScore.gamesOpponent,points:m.events.length,pp:s.archive!.ppHalf/2,cash:s.last!.cashCents,xp:s.last!.xp});
  valid(s);
 }
 farming.push({phase,policy,sets:count,wins,points,from:initial.matchSeq,to:s.matchSeq,fromCleared:initial.cleared,toCleared:s.cleared,earned,renewable:(s.archive!.ppHalf-initial.archive!.ppHalf)/2-earned+paid,paid,cash,dup,xp,owned:s.archive!.owned.length-initial.archive!.owned.length,permanent:s.athlete.axes,simPrepMs:simPrep,animation1xMs:ms1,animation4xMs:ms4,computeAndValidateMs:performance.now()-t,raw});
}
for(let seed=0;seed<2;seed++){
 let s=createArchiveCareer(base+seed*7919,mode);const seen=new Set<number>();let crown=0;
 for(let i=0;i<160;i++){
  s=prep(s);
  if(s.cleared<4&&canPlayChampion(s)&&!seen.has(s.cleared)){seen.add(s.cleared);compare(s,seed);if(seed===0&&s.cleared===0){for(const p of ['goal','weak','short','lose'])farm(s,'first-invitation',p);}}
  s=runGoal(s);s=optimize(buy(s));valid(s);
  if(s.cleared===4&&!crown){crown=s.matchSeq;if(seed===0)for(const p of ['goal','weak','short','lose','repeat-cup'])farm(s,'crown',p);}
 }
 if(seed===0){for(const p of ['goal','weak','short','lose','repeat-cup'])farm(s,'late-entitlements',p,48);}
 career.push({seed,crown,cleared:s.cleared,cases:s.archive!.cases.length,elite:s.tour?.eliteCompleted});
 if(seed===0&&process.env.BPLUS_LONG==='1'){
  const before=s;
  for(let i=0;i<2000;i++){
   s=runGoal(s);s=optimize(buy(s,1));
   if([199,599,1199,1999].includes(i)){
    const a=performance.now(),serialized=serializeDelta(s),b=performance.now();valid(s);const c=performance.now();
    durability.push({sets:s.matchSeq,cases:s.archive!.cases.length,owned:s.archive!.owned.length,bytes:Buffer.byteLength(serialized),serializeMs:b-a,loadValidationMs:c-b,pp:s.archive!.ppHalf/2,from:before.matchSeq});
   }
  }
  if(mode==='sport-stable'){
   const initial=s.archive!.owned.length;
   for(let i=0;i<2000;i++){
    const before=s;s=runGoal(s);
    const p=s.archive!,eligible=archivePurchaseAllowed(s,4,sport,p.revision);
    if(eligible){s=buy(s,4);assert.equal(s.archive!.ppHalf,p.ppHalf-96);assert.equal(buyArchiveCase(s,4,sport,p.revision),s);}
    assert.ok(before.archive!.owned.every(id=>s.archive!.owned.includes(id)));
    s=optimize(s);
    if([199,999,1999].includes(i)){
     const a=performance.now(),serialized=serializeDelta(s),b=performance.now();valid(s);const c=performance.now();
     currentTierStress.push({sets:s.matchSeq,receipts:s.archive!.cases.length,owned:s.archive!.owned.length,newOwned:s.archive!.owned.length-initial,tier4Owned:s.archive!.owned.filter(id=>archiveModel(id).tier===4).length,bytes:Buffer.byteLength(serialized),serializeMs:b-a,loadValidationMs:c-b,pp:s.archive!.ppHalf/2});
    }
   }
  }
 }
}
writeFileSync(out+'/'+mode+'-diagnostics.json',JSON.stringify({mode,farming,fixed,career,durability,currentTierStress},null,2));
console.log(JSON.stringify({mode,farming:farming.map(({raw,...r})=>r),fixed:fixed.map(x=>({tier:x.tier,seed:x.seed,name:x.name,seq:x.seq,rows:x.rows.map((r:any)=>({label:r.label,wins:r.wins,share:Math.round(1000*r.points/r.total)/10}))})),career,durability,currentTierStress}));
