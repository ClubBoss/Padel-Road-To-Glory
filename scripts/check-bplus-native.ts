import assert from 'node:assert/strict';
import {writeFileSync,mkdirSync} from 'node:fs';
import {createSportFirst,createArchiveCareer} from '../src/experimental/v10g/sportFirst';
import {advanceDelta,canPlayChampion,prepareDeltaMatch,lockDeltaTactic,settleDeltaMatch,improveDeltaAxis,effectiveAxes} from '../src/experimental/w19/deltaEngine';
import {startHomeProgram} from '../src/experimental/v10c/development';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
import {archiveTier,archiveModel,archivePurchaseAllowed,buyArchiveCase,equipArchiveModel,ARCHIVE_SLOTS,archivePrice} from '../src/experimental/bplus/archive';
import {openEquipmentCase,equipFrame,buyKnownTarget,pointPurchaseEligibility} from '../src/experimental/v10b/rewards';
import {FRAMES,type FrameId} from '../src/experimental/v10b/catalog';
import {ownedAccessories,equipAccessory,accessory} from '../src/experimental/v10h/athleteKit';
import {toggleMinor} from '../src/experimental/v10i/rpg';
const axes=['power','agility','control'] as const;
const sum=(a:{power:number;agility:number;control:number})=>Object.values(a).reduce((x,y)=>x+y,0);
const quant=(xs:number[],p:number)=>{const s=[...xs].sort((a,b)=>a-b);return s.length?s[Math.ceil(p*s.length)-1]!:null};
const modes=['control','sport','focus'] as const;
const policies=['spend','selective','hoard','collector','no-buy'] as const;
const rows:any[]=[];
const seeds=Number(process.env.BPLUS_SEEDS??24);
for(let n=0;n<seeds;n++) for(const policy of policies) for(const mode of modes){
 let s=mode==='control'?createSportFirst(1796700000800+n*7919,true,true,'causal_v4'):createArchiveCareer(1796700000800+n*7919,mode);
 const titles:number[]=[],opens:number[]=[],upgrades:number[]=[],collection:number[]=[],progress:number[]=[],receipts:any[]=[],trace:any[]=[];
 let wins=0,earnedPP=0,spentPP=0,duplicateCash=0,matchCash=0,matchXP=0,trainingXP=0,spentXP=0,renewablePP=0,buySport=0,buyFocus=0,buyKnown=0;
 let seq=0;const initialCash=s.athlete.economy.cashCents,initialXP=s.xp;
 const pp=()=>s.archive?s.archive.ppHalf/2:s.equipment!.points;
 const own=()=>s.archive?s.archive.owned.length:s.equipment!.owned.length-1;
 const check=()=>assert.ok(deserializeDelta(serializeDelta(s)),[n,mode,policy,seq].join(':'));
 check();
 for(seq=1;seq<=96&&s.cleared<4;seq++){
  const beforeXP=s.xp, beforeCash=s.athlete.economy.cashCents, beforeTier=s.cleared, beforeOwn=own(), beforePP=pp(), beforeCases=s.archive?s.archive.cases.length:s.equipment!.cases.filter(c=>c.receipt).length;
  const a=[...axes].sort((a,b)=>s.athlete.axes[a]-s.athlete.axes[b])[0]!;
  s=advanceDelta(startHomeProgram(s,a,true),s.clockMs+300000);
  trainingXP+=s.xp-beforeXP; const x=s.xp;s=improveDeltaAxis(s,a);if(s.cleared>0&&seq%8===0)s=toggleMinor(s,a);spentXP+=x-s.xp;const improved=x!==s.xp;
  const d=lockDeltaTactic(prepareDeltaMatch(s,canPlayChampion(s),'balanced'),'balanced');assert.ok(d.draft);
  s=settleDeltaMatch(d,'balanced');assert.equal(s.matchSeq,seq);assert.equal(settleDeltaMatch(s,'balanced'),s);
  const last=s.last!;wins+=Number(last.match.winner==='player_pair');matchCash+=last.cashCents;matchXP+=last.xp;
  if(s.cleared>beforeTier)titles.push(seq);
  const prevAxes=sum(effectiveAxes(s));
  if(s.archive){
   const added=s.archive.cases.slice(beforeCases);for(const r of added){earnedPP+=r.ppHalf/2;duplicateCash+=r.cashCents;receipts.push(r);}
   renewablePP+=pp()-beforePP-added.reduce((p,c)=>p+c.ppHalf/2,0);
   if(policy!=='no-buy'){
    const tier=policy==='collector'?1:archiveTier(s.cleared);
    const available=ARCHIVE_SLOTS.filter(slot=>!s.archive!.owned.includes(`${tier}:${slot}:rare`));
    const target=available.sort((a,b)=>{const x=s.archive!.equipped[a],y=s.archive!.equipped[b];return (x?sum(archiveModel(x).bonus):0)-(y?sum(archiveModel(y).bonus):0)})[0];
    const focus=target?{kind:'focus' as const,slot:target}:undefined;
    const sport={kind:'sport' as const};
    const useFocus=mode==='focus'&&focus&&archivePurchaseAllowed(s,tier,focus,s.archive.revision);
    const req=useFocus?focus:mode==='focus'&&target&&policy==='selective'?undefined:sport;
    const may=policy==='spend'||policy==='collector'||(policy==='hoard'&&s.cleared>=2)||(policy==='selective'&&(seq%4===0||s.cleared>beforeTier));
    if(req&&may&&archivePurchaseAllowed(s,tier,req,s.archive.revision)){
     const old=s,rev=s.archive.revision,price=archivePrice(tier,req);s=buyArchiveCase(s,tier,req,rev);assert.notEqual(old,s);assert.equal(buyArchiveCase(s,tier,req,rev),s);spentPP+=price;
     const r=s.archive!.cases.at(-1)!;duplicateCash+=r.cashCents;receipts.push(r);if(req.kind==='focus')buyFocus++;else buySport++;
    }
   }
   for(const id of s.archive!.owned){const slot=archiveModel(id).slot,current=s.archive!.equipped[slot];if(!current||sum(archiveModel(id).bonus)>sum(archiveModel(current).bonus))s=equipArchiveModel(s,id,s.archive!.revision);}
  }else{
   for(const c of s.equipment!.cases.filter(c=>!c.receipt)){s=openEquipmentCase(s,c.id);const r=s.equipment!.cases.find(x=>x.id===c.id)!.receipt!;earnedPP+=r.points;duplicateCash+=r.cash??0;receipts.push({seq,kind:'earned',...r});}
   if(policy!=='no-buy'&&(policy==='spend'||policy==='collector'||(policy==='hoard'&&s.cleared>=2)||(policy==='selective'&&(seq%4===0||s.cleared>beforeTier)))){
    const eligible=(Object.keys(FRAMES) as FrameId[]).filter(id=>pointPurchaseEligibility(s,s.equipment!.revision,{item:id}).allowed).sort((a,b)=>sum(FRAMES[b].axes)-sum(FRAMES[a].axes));
    if(eligible.length){const id=eligible[0]!,prev=pp();s=buyKnownTarget(s,id,s.equipment!.revision);spentPP+=prev-pp();buyKnown++;receipts.push({seq,kind:'known',item:id,price:prev-pp()});}
   }
   let best=s;for(const id of s.equipment!.owned){const candidate=equipFrame(s,id);if(sum(effectiveAxes(candidate))>sum(effectiveAxes(best)))best=candidate;}s=best;
   for(const id of ownedAccessories(s)){const slot=accessory(id).slot;const prev=s.athleteKit!.active[slot];if(sum(accessory(id).bonus)>sum(accessory(prev).bonus))s=equipAccessory(s,id,s.athleteKit!.revision);}
  }
  const count=s.archive?s.archive.cases.length:s.equipment!.cases.filter(c=>c.receipt).length;
  for(let i=beforeCases;i<count;i++)opens.push(seq);
  const upgrade=sum(effectiveAxes(s))>prevAxes+1e-8;if(upgrade)upgrades.push(seq);
  if(own()>beforeOwn)collection.push(seq);
  if(improved||upgrade||own()>beforeOwn||s.cleared>beforeTier)progress.push(seq);
  assert.equal(pp(),earnedPP+renewablePP-spentPP);assert.equal(s.athlete.economy.cashCents,initialCash+matchCash+duplicateCash);assert.equal(s.xp,initialXP+trainingXP+matchXP-spentXP);
  check();trace.push({seq,tier:beforeTier+1,cash:s.athlete.economy.cashCents,cashDelta:s.athlete.economy.cashCents-beforeCash,xp:s.xp,pp:pp(),owned:own(),axes:s.athlete.axes,effective:effectiveAxes(s),partner:last.match.partnerName,talents:s.rpg?.active,winner:last.match.winner,rival:last.match.opponentName,points:last.match.events.length,upgrade,improved,opened:count-beforeCases});
 }
 const maxGap=(events:number[],end:number)=>{let last=0,max=0;for(const x of events.filter(x=>x<=end)){max=Math.max(max,x-last);last=x;}return Math.max(max,end-last)};
 rows.push({n,mode,policy,sets:s.matchSeq,cleared:s.cleared,titles,wins,opens,upgrades,collection,progress,maxUpgradeGap:maxGap(upgrades,s.matchSeq),maxProgressGap:maxGap(progress,s.matchSeq),owned:own(),pp:pp(),earnedPP,renewablePP,spentPP,duplicateCash,matchCash,matchXP,trainingXP,spentXP,cash:s.athlete.economy.cashCents,xp:s.xp,buySport,buyFocus,buyKnown,saveBytes:serializeDelta(s).length,trace,receipts});
}
const summary=[];for(const mode of modes)for(const policy of policies){const r=rows.filter(x=>x.mode===mode&&x.policy===policy);const metric=(f:(x:any)=>number|null)=>{const xs=r.map(f).filter((x):x is number=>x!==null);return {n:xs.length,p50:quant(xs,.5),p95:quant(xs,.95)}};summary.push({mode,policy,n:r.length,chapter2:r.filter(x=>x.cleared>=2).length,crown:r.filter(x=>x.cleared===4).length,chapter2Sets:metric(x=>x.titles[1]??null),crownSets:metric(x=>x.titles[3]??null),firstOpen:metric(x=>x.opens[0]??null),firstUpgrade:metric(x=>x.upgrades[0]??null),maxUpgradeGap:metric(x=>x.maxUpgradeGap),maxProgressGap:metric(x=>x.maxProgressGap),owned:metric(x=>x.owned),opens:metric(x=>x.opens.length),upgrades:metric(x=>x.upgrades.length),pp:metric(x=>x.pp),earnedPP:metric(x=>x.earnedPP),renewablePP:metric(x=>x.renewablePP),spentPP:metric(x=>x.spentPP),focusBuys:r.reduce((a,x)=>a+x.buyFocus,0),sportBuys:r.reduce((a,x)=>a+x.buySport,0),knownBuys:r.reduce((a,x)=>a+x.buyKnown,0),saveBytes:metric(x=>x.saveBytes)});}
mkdirSync('docs/evidence/bplus',{recursive:true});writeFileSync('docs/evidence/bplus/native-raw.json',JSON.stringify(rows));writeFileSync('docs/evidence/bplus/native-summary.json',JSON.stringify({seeds,policy:'5-minute free preparation and affordable lowest-axis XP improvement each set; balanced tactic; first eligible title; equip highest summed effective axes; spend every eligible set, selective every fourth or promotion, hoard until second title, collector old tier, no-buy never; minor toggle every 8th set after first title; control uses earned accessory and target purchases; fixed native seed; stop at crown or 96 sets',summary},null,2));console.log(JSON.stringify(summary));
