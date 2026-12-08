import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {createArchiveCareer} from '../src/experimental/v10g/sportFirst';
import {advanceDelta,canPlayChampion,prepareDeltaMatch,lockDeltaTactic,settleDeltaMatch,improveDeltaAxis,startDeltaTour,deltaEliteUnlocked,deltaTourAllowedPlans,deltaFrontier,deltaRival,improveDeltaHome,buyHomeTrainingEquipment,collectDelta,toggleDeltaManager,startDeltaStudy,queueDeltaReviews,type DeltaState,type DeltaArenaEvent} from '../src/experimental/w19/deltaEngine';
import {startHomeProgram,startCoach} from '../src/experimental/v10c/development';
import {archiveTier,archiveModel,archivePurchaseAllowed,buyArchiveCase,equipArchiveModel,archivePrice,archiveBonus,ARCHIVE_SLOTS,type ArchiveLoadout,type ArchiveSlot,type ArchiveCase} from '../src/experimental/bplus/archive';
import {toggleMinor,rpgMatchInput} from '../src/experimental/v10i/rpg';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
import {simulatePracticeMatch} from '../src/core/match/practiceMatch';
import {Mulberry32Rng} from '../src/adapters/rng/prng';
import type {MatchPlan} from '../src/core/match/rallyTrace';
import type {PrimaryAxes} from '../src/core/types';
const axes=['power','agility','control'] as const,events=['glass','overhead','precision'] as const;
const sum=(x:PrimaryAxes)=>axes.reduce((a,k)=>a+x[k],0);
const sport={kind:'sport' as const},root='docs/evidence/bplus-stabilization';
const policies=['spend','selective','hoard','no-buy','earned-budget','no-equip','earned-three'] as const;
const seeds=Number(process.env.BPLUS_SEEDS??24),horizon=48;
const rows:any[]=[],budget:any[]=[],sinkRows:any[]=[];
const median=(xs:number[])=>{const a=[...xs].sort((a,b)=>a-b);return a.length?(a[Math.floor((a.length-1)/2)]!+a[Math.floor(a.length/2)]!)/2:null;};
const p95=(xs:number[])=>[...xs].sort((a,b)=>a-b)[Math.ceil(xs.length*.95)-1]??null;
function play(s:DeltaState){
 const champ=canPlayChampion(s);let ev:DeltaArenaEvent|undefined,elite=false,plan:MatchPlan='balanced';
 if(s.cleared===4&&champ){
  if(events.every(e=>s.arenaMedals?.includes(e))){if(!s.tour?.active)s=startDeltaTour(s,'styles',deltaEliteUnlocked(s));elite=Boolean(s.tour?.active?.elite);ev=events.find(e=>!s.tour?.active?.rounds.some(r=>r.event===e));if(ev&&s.tour)plan=deltaTourAllowedPlans(s.tour,ev)[0]??'balanced';}
  else ev=events.find(e=>!s.arenaMedals?.includes(e));
 }
 const d=prepareDeltaMatch(s,champ,plan,ev,elite);assert.ok(d.draft);
 return settleDeltaMatch(lockDeltaTactic(d,plan),plan);
}
function gear(s:DeltaState,allowed:readonly ArchiveSlot[]=ARCHIVE_SLOTS){
 let upgrades=0;
 for(const id of s.archive!.owned){
  const m=archiveModel(id),cur=s.archive!.equipped[m.slot];
  if(allowed.includes(m.slot)&&(!cur||sum(m.bonus)>sum(archiveModel(cur).bonus))){s=equipArchiveModel(s,id,s.archive!.revision);upgrades++;}
 }return {s,upgrades};
}
function maxGap(a:number[],end:number){let last=0,max=0;for(const n of a){max=Math.max(max,n-last);last=n;}return Math.max(max,end-last);}
const groups={racket:['racket','jersey'],shoes:['shoes','shorts'],overgrip:['overgrip','wristband']} as const;
const combine=(...v:PrimaryAxes[])=>Object.fromEntries(axes.map(a=>[a,v.reduce((t,b)=>t+b[a],0)])) as unknown as PrimaryAxes;
function natural(c:ArchiveCase,seed:number,index:number){
 const id=c.kind==='earned'?c.milestone:'purchase:'+(index+1),rng=new Mulberry32Rng(`${seed}:archive-v1:${c.tier}:${id}`);
 const roll=rng.nextInt(0,100),common=c.tier<3?80:79,grade=roll<common?'common':roll<common+19?'rare':roll<common+20?'epic':'legendary';
 return `${c.tier}:${ARCHIVE_SLOTS[rng.nextInt(0,6)]}:${grade}` as ArchiveCase['draws'][number]['id'];
}
function acquisitionProjection(s:DeltaState){
 // Fixed receipt sequence, natural first-draw counterfactual. Not a new native career.
 const owned=new Set<string>(),naturalOwned=new Set<string>(),six:ArchiveLoadout={},three:ArchiveLoadout={};
 let sixUp=0,threeUp=0,naturalUp=0;const naturalBest:ArchiveLoadout={};
 let protection=0,protectionUseful=0,threeVisual=0;
 for(const [i,c] of s.archive!.cases.entries()){
  const n=natural(c,s.athlete.createdAtMs,i);naturalOwned.add(n);const nm=archiveModel(n);
  if(!naturalBest[nm.slot]||sum(nm.bonus)>sum(archiveModel(naturalBest[nm.slot]!).bonus)){naturalBest[nm.slot]=n;naturalUp++;}
  for(const d of c.draws){
   const m=archiveModel(d.id);owned.add(d.id);if(d.protection)protection++;
   if(!six[m.slot]||sum(m.bonus)>sum(archiveModel(six[m.slot]!).bonus)){six[m.slot]=d.id;sixUp++;if(d.protection)protectionUseful++;}
   if(m.slot==='racket'||m.slot==='shoes'||m.slot==='overgrip'){
    if(!three[m.slot]||sum(m.bonus)>sum(archiveModel(three[m.slot]!).bonus)){three[m.slot]=d.id;threeUp++;}
   }else threeVisual++;
  }
 }
 // Three bundled functional slots have the same full-grade per-axis budget as six.
 // The fixed receipt projection keeps visual draws in the same pool.
 const threeAxes=combine(...Object.entries(three).map(([slot,id])=>combine(...groups[slot as keyof typeof groups].map(other=>archiveModel(id.replace(':'+slot+':',':'+other+':') as typeof id).bonus))));
 return {sixUp,threeUp,threeVisual,naturalUp,owned:owned.size,naturalOwned:naturalOwned.size,protection,protectionUseful,sixAxes:archiveBonus(six),threeAxes};
}
function equalBudget(s:DeltaState){
 // Both allocations use the same earned state, full eligible Common vector, and
 // exactly matched effective axes. Direct causal_v4 projections use native
 // encounter parameters and the same rpg competence; no save or runtime override.
 const t=archiveTier(s.cleared),models=Object.fromEntries(ARCHIVE_SLOTS.map(slot=>[slot,`${t}:${slot}:common`])) as ArchiveLoadout;
 const six=archiveBonus(models);
 const composite=Object.fromEntries(Object.entries(groups).map(([slot,parts])=>[slot,combine(...parts.map(p=>archiveModel(models[p]!).bonus))]));
 const three=combine(...Object.values(composite));
 for(const a of axes)assert.ok(Math.abs(six[a]-three[a])<1e-9);
 const effective=(v:PrimaryAxes)=>Object.fromEntries(axes.map(a=>[a,Math.round((s.athlete.axes[a]+v[a]+(s.preparedAxis===a?.8:0))*100)/100])) as unknown as PrimaryAxes;
 const rivals=[deltaRival(s,false,'club',undefined,false,deltaFrontier(s).ordinaryRivals[0].name),deltaRival(s,false,'club',undefined,false,deltaFrontier(s).ordinaryRivals[1].name),deltaRival(s,true)];
 for(const rival of rivals){let pts=0,total=0,wins=0;const actions:Record<string,number>={};
  for(let i=0;i<48;i++){
   const a={...s.athlete,axes:effective(six),readiness:{energy:80,nutrition:80,morale:80,fatigue:0},loadout:{...s.athlete.loadout,equippedPerkIds:[]}};
   const b={...a,axes:effective(three)};
   const seed=`equal-budget:${s.matchSeq}:${i}`;
   const x=simulatePracticeMatch(a,seed,rival,'balanced','balanced',true,undefined,false,'causal_v4',undefined,rpgMatchInput(s));
   const y=simulatePracticeMatch(b,seed,rival,'balanced','balanced',true,undefined,false,'causal_v4',undefined,rpgMatchInput(s));
   assert.deepEqual(x,y);
   const n=x.events.filter(e=>e.winningPair==='player_pair').length;pts+=n;total+=x.events.length;wins+=Number(x.winner==='player_pair');
   for(const e of x.events)if(e.causalExchange?.actor==='player_pair')actions[e.causalExchange.action]=(actions[e.causalExchange.action]??0)+1;
  }
  budget.push({tier:t,seq:s.matchSeq,rival:rival.name,permanent:s.athlete.axes,six,three,composite,effective:effective(six),sets:48,wins,points:pts,total,actions,identical:true});
 }
}
for(let n=0;n<seeds;n++)for(const policy of policies){
 let s=createArchiveCareer(1796700000800+n*7919,'sport-stable');
 const initialCash=s.athlete.economy.cashCents,initialXP=s.xp;
 let earned=0,renewable=0,spent=0,eligibleTierHalf=0,matchCash=0,dup=0,matchXP=0,trainingXP=0,spentXP=0,actions=0;
 const titles:number[]=[],acquisitions:number[]=[],upgrades:number[]=[],progress:number[]=[],trace:any[]=[];
 let earnedUp=0,purchasedUp=0,uniqueEarned=0,uniquePurchased=0,sidegrades=0;
 const allowed=policy==='no-equip'?[]:policy==='earned-three'?['racket','shoes','overgrip'] as const:ARCHIVE_SLOTS;
 for(let seq=1;seq<=horizon;seq++){
  const before=s,oldTier=archiveTier(s.cleared),a=[...axes].sort((a,b)=>s.athlete.axes[a]-s.athlete.axes[b])[0]!;
  let next=startHomeProgram(s,a,true);if(next!==s)actions++;
  s=advanceDelta(next,s.clockMs+300000);trainingXP+=s.xp-before.xp;
  const x=s.xp;next=improveDeltaAxis(s,a);if(next!==s)actions++;s=next;
  if(s.cleared>0&&seq%8===0){next=toggleMinor(s,a);if(next!==s)actions++;s=next;}
  spentXP+=x-s.xp;
  s=play(s);assert.equal(s.matchSeq,seq);actions+=4;
  matchCash+=s.last!.cashCents;matchXP+=s.last!.xp;
  if(s.last!.archiveReward==='career')eligibleTierHalf+=oldTier;
  if(s.cleared>before.cleared)titles.push(seq);
  const earnedCases=s.archive!.cases.slice(before.archive!.cases.length);
  for(const c of earnedCases){earned+=c.ppHalf/2;dup+=c.cashCents;uniqueEarned+=c.draws.filter(d=>!d.duplicate).length;acquisitions.push(seq);}
  renewable+=(s.archive!.ppHalf-before.archive!.ppHalf)/2-earnedCases.reduce((a,c)=>a+c.ppHalf/2,0);
  const eq1=gear(s,allowed);s=eq1.s;earnedUp+=eq1.upgrades;actions+=eq1.upgrades;
  const tier=archiveTier(s.cleared),price=archivePrice(tier,sport);
  const may=policy==='spend'||policy==='earned-budget'&&earned-spent>=price||policy==='selective'&&(seq%4===0||s.cleared>before.cleared)||policy==='hoard'&&s.cleared>=2;
  let bought=false,eq2=0;
  if(may&&archivePurchaseAllowed(s,tier,sport,s.archive!.revision)){
   const prior=s,rev=s.archive!.revision;s=buyArchiveCase(s,tier,sport,rev);assert.notEqual(s,prior);assert.equal(buyArchiveCase(s,tier,sport,rev),s);
   const c=s.archive!.cases.at(-1)!;assert.equal(c.ppHalf,-2*price);spent+=price;dup+=c.cashCents;uniquePurchased+=c.draws.filter(d=>!d.duplicate).length;acquisitions.push(seq);actions++;bought=true;
   const eq=gear(s,allowed);s=eq.s;eq2=eq.upgrades;purchasedUp+=eq2;actions+=eq2;
  }
  if(eq1.upgrades+eq2)upgrades.push(seq);
  if(s.cleared>before.cleared||axes.some(a=>s.athlete.axes[a]>before.athlete.axes[a])||s.archive!.owned.length>before.archive!.owned.length||eq1.upgrades+eq2)progress.push(seq);
  assert.equal(s.archive!.ppHalf/2,earned+renewable-spent);
  assert.equal(s.archive!.ppHalf+s.archive!.carryHalf,2*(earned-spent)+eligibleTierHalf);
  assert.equal(s.athlete.economy.cashCents,initialCash+matchCash+dup);
  assert.equal(s.xp,initialXP+trainingXP+matchXP-spentXP);
  assert.ok(deserializeDelta(serializeDelta(s)),policy+':'+n+':'+seq);
  trace.push({seq,cleared:s.cleared,eligible:s.archive!.eligibleSets,earned,renewable,spent,owned:s.archive!.owned.length,pp:s.archive!.ppHalf/2,up:earnedUp+purchasedUp,actions,bought,pointShare:s.last!.match.events.filter(e=>e.winningPair==='player_pair').length/s.last!.match.events.length});
  if(n===0&&policy==='spend'&&[1,3].includes(s.cleared)&&canPlayChampion(s)&&!budget.some(b=>b.tier===archiveTier(s.cleared)))equalBudget(s);
 }
 const crown=titles[3]??null,atCrown=crown?trace[crown-1]:null;
 rows.push({n,policy,titles,crown,atCrown,owned:s.archive!.owned.length,earned,renewable,spent,pp:s.archive!.ppHalf/2,matchCash,dup,matchXP,trainingXP,spentXP,cash:s.athlete.economy.cashCents,xp:s.xp,earnedUp,purchasedUp,uniqueEarned,uniquePurchased,sidegrades,opens:acquisitions.length,maxAcquisitionGap:maxGap(acquisitions,horizon),maxUpgradeGap:maxGap(upgrades,horizon),maxProgressGap:maxGap(progress,horizon),actions,projection:acquisitionProjection(s),trace});
 // Active candidate sinks only; do not invent disabled legacy workshop/coach costs.
 if(n===0&&policy==='spend'){
  const start=s;const transitions:[string,(s:DeltaState)=>DeltaState][]=[
   ['home1',improveDeltaHome],['home2',improveDeltaHome],['home3',improveDeltaHome],...axes.map(a=>['home-equipment-'+a,(q:DeltaState)=>buyHomeTrainingEquipment(q,a)] as [string,(s:DeltaState)=>DeltaState]),
   ['contract',collectDelta],['manager',toggleDeltaManager],['8h',q=>advanceDelta(q,q.clockMs+8*3600000)],
   ['review',startDeltaStudy],['review-complete',q=>advanceDelta(q,q.clockMs+180000)],['review-batch',queueDeltaReviews],['batch-complete',q=>advanceDelta(q,q.clockMs+540000)],
   ['coach',q=>startCoach(q,'power')],['coach-complete',q=>advanceDelta(q,q.clockMs+30000)],
   ['permanent-xp',q=>improveDeltaAxis(q,'power')],['talent',q=>toggleMinor(q,'control')]];
  for(const [action,fn] of transitions){const prior=s;s=fn(s);assert.ok(deserializeDelta(serializeDelta(s)),action);const de=s.athlete.economy.lifetimeEarnedCents-prior.athlete.economy.lifetimeEarnedCents,ds=s.athlete.economy.lifetimeSpentCents-prior.athlete.economy.lifetimeSpentCents;assert.equal(s.athlete.economy.cashCents-prior.athlete.economy.cashCents,de-ds);sinkRows.push({action,applied:prior!==s,cashEarned:de,cashSpent:ds,xpDelta:s.xp-prior.xp,axes:s.athlete.axes});}
  assert.equal(s.athlete.economy.cashCents,start.athlete.economy.cashCents+sinkRows.reduce((a,r)=>a+r.cashEarned-r.cashSpent,0));
 }
}
const summary=policies.map(policy=>{const r=rows.filter(x=>x.policy===policy),metric=(key:string)=>({median:median(r.map(x=>x[key]).filter(x=>typeof x==='number')),p95:p95(r.map(x=>x[key]).filter(x=>typeof x==='number'))});return {policy,n:r.length,crown:r.filter(x=>x.crown!==null).length,metrics:Object.fromEntries(['crown','owned','opens','earnedUp','purchasedUp','uniqueEarned','uniquePurchased','spent','renewable','maxAcquisitionGap','maxUpgradeGap','maxProgressGap','actions'].map(k=>[k,metric(k)])),atCrownOwned:median(r.flatMap(x=>x.atCrown?[x.atCrown.owned]:[])),atCrownActions:median(r.flatMap(x=>x.atCrown?[x.atCrown.actions]:[])),atCrownUp:median(r.flatMap(x=>x.atCrown?[x.atCrown.up]:[])),projection:Object.fromEntries(['sixUp','threeUp','naturalUp','owned','naturalOwned','protection','protectionUseful','threeVisual'].map(k=>[k,median(r.map(x=>x.projection[k]))]))};});
writeFileSync(root+'/spending.json',JSON.stringify({seeds,horizon,rows,summary,budget,sinkRows,notes:'Fixed 48 native settled sets, same seed per policy; modeled 5 min free training per set separate from active time. Actions: 4 per fast match plus actual prep, XP/talent, case/equip transitions; proxy, not observed player time. Natural and 3-slot acquisition projections hold actual receipt sequence fixed; no fabricated native career.'}));
console.log(JSON.stringify({summary,budget,sinkRows}));
