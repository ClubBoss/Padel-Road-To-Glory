import {describe,it,expect} from 'vitest';
import {createSportFirst} from './sportFirst';
import {careerVariant,SPORT_REWARDS_KEY,SPORT_FIRST_KEY} from '../v8c/variant';
import {canPlayChampion,createDelta,deltaRival,prepareDeltaMatch,settleDeltaMatch,advanceDelta,collectDelta,improveDeltaAxis,startDeltaStudy,deltaEliteUnlocked,deltaTourAllowedPlans,startDeltaTour,type DeltaState} from '../w19/deltaEngine';
import {startHomeProgram} from '../v10c/development';
import {serializeDelta,deserializeDelta} from '../w19/deltaStorage';
import {availablePool,pointPurchaseEligibility,buyPointCase,buyKnownTarget,tradeFrame,tradeValue,equipFrame,openEquipmentCase,validEquipment,enablePackedLedgerResearch,enableRareArchiveResearch,type EquipmentCase} from '../v10b/rewards';
import {bonusPoints,duplicateCash,permanentDraw,permanentProgress,tierPurse,permanentPool,earningTier} from '../v10b/permanentRewards';
import {FRAMES,CASE_POOLS,frameIds,isTourFrame,type FrameId} from '../v10b/catalog';
import {getRivalProfile} from '../../core/match/rivalProfiles';
const axes=['power','agility','control'] as const;
const cups=['glass','overhead','precision'] as const;
const roundtrip=(s:DeltaState)=>deserializeDelta(serializeDelta(s))!;
function step(s:DeltaState,i:number,open=true){
 const a=axes.reduce((x,y)=>s.athlete.axes[x]<=s.athlete.axes[y]?x:y);
 if(i%4===0)s=collectDelta(advanceDelta(startDeltaStudy(startHomeProgram(s,a,true)),s.clockMs+300000));
 if(s.cleared===4&&s.arenaMedals?.length===3&&!s.tour?.active)s=startDeltaTour(s,'styles',deltaEliteUnlocked(s));
 const champ=canPlayChampion(s),event=champ&&s.cleared===4?(s.tour?.active?cups.find(e=>!s.tour!.active!.rounds.some(r=>r.event===e)):cups.find(e=>!s.arenaMedals?.includes(e))??cups[i%3]):undefined;
 const elite=Boolean(event&&s.tour?.active?.elite);
 const r=deltaRival(s,champ,'club',event,elite),plan=getRivalProfile(r.name,r.axes).recommendedPlan;
 s=settleDeltaMatch(prepareDeltaMatch(s,champ,plan,event,elite),event&&s.tour?.active?deltaTourAllowedPlans(s.tour,event)[0]??plan:plan);
 if(open)for(const c of s.equipment!.cases.filter(c=>!c.receipt))s=openEquipmentCase(s,c.id);
 s=improveDeltaAxis(s,a);
 if(open)s=equipFrame(s,[...s.equipment!.owned].sort((x,y)=>FRAMES[y].axes[a]-FRAMES[x].axes[a])[0]!);
 return s;
}
describe('permanent sport reward policy',()=>{
 it('isolates new route, save key and language; legacy catalog stays at eight',()=>{
  const v=careerVariant('?sportfirst=2&import=pr44');
  expect(v.key).toBe(SPORT_REWARDS_KEY);expect(v.importPR44).toBe(false);
  expect(careerVariant(v.languageHref(false).split('?')[1]!).key).toBe(v.key);
  expect(careerVariant('?sportfirst=1').key).toBe(SPORT_FIRST_KEY);
  expect(frameIds(false)).toHaveLength(8);expect(frameIds(true)).toHaveLength(10);
  expect(createSportFirst(1).equipment!.rewardPolicy).toBeUndefined();
  const s=createSportFirst(1,true);
  expect(roundtrip(s)).toEqual(s);expect(enablePackedLedgerResearch(s)).toBe(s);expect(enableRareArchiveResearch(s)).toBe(s);
  expect(buyPointCase(s,s.equipment!.revision,availablePool(s))).toBe(s);
 });
 it('uses independent PP and tier-scaled cash exactly once across actual earned rewards',()=>{
  let s=createSportFirst(1796600000800,true);
  let cash=0,points=0,duplicates=0,ppNew=0,ppDuplicate=0,guarantees=0;
  for(let i=0;i<144;i++){
   s=step(s,i,false);
   for(const c of s.equipment!.cases.filter(c=>!c.receipt)){
    const b=s;s=openEquipmentCase(s,c.id);const r=s.equipment!.cases.find(x=>x.id===c.id)!.receipt!;
    expect(r.duplicate).toBe(b.equipment!.owned.includes(r.item));
    expect(r.points).toBe(bonusPoints(s.athlete.createdAtMs,c.id));points+=r.points;
    expect(r.cash).toBe(r.duplicate?duplicateCash(c.earnedTier!,r.item):0);
    expect(s.athlete.economy.cashCents-b.athlete.economy.cashCents).toBe(r.cash);
    cash+=r.cash!;duplicates+=Number(r.duplicate);ppNew+=Number(!r.duplicate&&r.points>0);ppDuplicate+=Number(r.duplicate&&r.points>0);
    if(r.guaranteed){guarantees++;expect(r.duplicate).toBe(false);}
    expect(openEquipmentCase(s,c.id)).toBe(s);expect(roundtrip(s)).toEqual(s);
   }
  }
  expect(s.equipment!.points).toBe(points);expect(cash).toBeGreaterThan(0);expect(duplicates).toBeGreaterThan(0);
  expect(ppNew).toBeGreaterThan(0);expect(ppDuplicate).toBeGreaterThan(0);expect(guarantees).toBeGreaterThan(0);
  expect(s.equipment!.owned).toEqual(s.equipment!.discovered);
  for(const item of s.equipment!.owned){expect(tradeValue(s,item)).toBe(0);expect(tradeFrame(s,item,s.equipment!.revision)).toBe(s);}
  expect(s.equipment!.cases.length).toBeLessThanOrEqual(24);
  const c=s.equipment!.cases.find(x=>x.receipt!.duplicate)!;
  const broken={...s,equipment:{...s.equipment!,cases:s.equipment!.cases.map(x=>x.id===c.id?{...x,receipt:{...x.receipt!,cash:x.receipt!.cash!+1}}:x)}};
  expect(deserializeDelta(serializeDelta(broken))).toBeNull();
 });
 it('freezes tier on earned unopened cases and validates opening order across late opening',()=>{
  let s=createSportFirst(1796600000801,true);
  for(let i=0;i<100&&s.cleared<3;i++)s=step(s,i,false);
  expect(s.cleared).toBeGreaterThanOrEqual(3);
  const entries=s.equipment!.cases;
  expect(entries[0]!.earnedTier).toBe(0);expect(tierPurse(0)).toBe(2000);
  for(const c of [...entries].reverse()){
   const old=s;s=openEquipmentCase(s,c.id);
   const r=s.equipment!.cases.find(x=>x.id===c.id)!.receipt!;
   expect(r.cash).toBe(r.duplicate?duplicateCash(c.earnedTier!,r.item):0);
   expect(s.athlete.economy.cashCents-old.athlete.economy.cashCents).toBe(r.cash);
   expect(roundtrip(s)).toEqual(s);
  }
  expect(permanentProgress(s.equipment!.cases).opened[0]!.id).toBe(entries.at(-1)!.id);
  expect(duplicateCash(0,'club-touch')).toBe(400);expect(duplicateCash(3,'tour-touch')).toBe(2720);
 });
 it('guarantees a missing Tour model rather than any rare duplicate',()=>{
  const owned=new Set<FrameId>(['borrowed','placement','overhead','kingfisher','tour-touch']);
  const c:EquipmentCase={id:'milestone:title:3',pool:'tour-1',seq:25,earnedTier:2};
  const r=permanentDraw(1,c,{owned,rareMisses:0,tourMisses:1});
  expect(r.item).toBe('tour-drive');expect(r.duplicate).toBe(false);
  const r2=permanentDraw(1,{...c,pool:'circuit-1'},{owned:new Set(['borrowed','placement','overhead']),rareMisses:2,tourMisses:0});
  expect(r2.item).toBe('kingfisher');expect(r2.duplicate).toBe(false);
  expect(CASE_POOLS['title-1']).toEqual([['placement',34],['overhead',34],['kingfisher',32]]);
 });
 it('completes all eight sporting models at the full 24-entitlement ceiling, even in reverse opening order',()=>{
  // Explicit synthetic entitlement schedule; this is a bound on the reward policy, not an earned career.
  const ids=['milestone:first-win','win:0:2','milestone:title:1','win:1:1','win:1:2','milestone:title:2','win:2:1','win:2:2','milestone:title:3','win:3:1','win:3:2','milestone:title:4','milestone:cup:glass','milestone:cup:overhead','milestone:cup:precision',...Array.from({length:9},(_,i)=>'milestone:elite:styles:'+(i+1))];
  expect(ids).toHaveLength(24);
  const entries:EquipmentCase[]=ids.map((id,i)=>({id,seq:i+1,earnedTier:earningTier(id),pool:permanentPool(id==='milestone:first-win'||id.startsWith('win:0')||id.startsWith('win:1')?'club-1':id==='milestone:title:1'||id.startsWith('win:2')||id.startsWith('win:3')?'circuit-1':'title-1',id)}));
  for(let seed=0;seed<256;seed++)for(const order of [entries,[...entries].reverse()]){
   const owned=new Set<FrameId>(['borrowed']);let rareMisses=0,tourMisses=0;
   for(const c of order){
    const r=permanentDraw(seed,c,{owned,rareMisses,tourMisses});
    if(r.guaranteed)expect(owned.has(r.item)).toBe(false);
    owned.add(r.item);rareMisses=r.rareMisses;tourMisses=r.tourMisses;
   }
   expect(frameIds(true).filter(id=>id!=='sparrow').every(id=>owned.has(id))).toBe(true);
  }
 });
 it('matches actual target quotes, rejects stale and repeat transactions, and conserves Cash/PP',()=>{
  let fixture:DeltaState|undefined,item:FrameId|undefined;
  for(let seed=0;seed<12&&!fixture;seed++){
   let s=createSportFirst(1796600000800+seed,true);
   for(let i=0;i<144;i++){
    s=step(s,i);
    const id=frameIds(true).find(id=>pointPurchaseEligibility(s,s.equipment!.revision,{item:id}).allowed);
    if(id){fixture=s;item=id;break;}
   }
  }
  expect(fixture&&item).toBeTruthy();
  const s=fixture!,id=item!,rev=s.equipment!.revision,q=pointPurchaseEligibility(s,rev,{item:id});
  expect(q.allowed).toBe(true);expect(q.price).toBe(isTourFrame(id)?48:36);
  const n=buyKnownTarget(s,id,rev);
  expect(n.equipment!.points).toBe(s.equipment!.points-q.price);
  expect(n.athlete.economy).toEqual(s.athlete.economy);
  expect(n.equipment!.owned).toContain(id);
  expect(n.equipment!.cases.at(-1)!.receipt).toMatchObject({item:id,points:0,cash:0,duplicate:false,guaranteed:false});
  expect(buyKnownTarget(n,id,rev)).toBe(n);expect(buyKnownTarget(n,id,n.equipment!.revision)).toBe(n);
  expect(roundtrip(n)).toEqual(n);expect(validEquipment(n)).toBe(true);
  expect(pointPurchaseEligibility(n,n.equipment!.revision,{pool:availablePool(n)}).reason).toBe('random-disabled');
 });
 it('synthetic capacity boundary reserves all future sporting slots for random and target quotes',()=>{
  // Explicit synthetic quote fixture only: not claimed as earned or a valid serialized career.
  const b=createSportFirst(1);
  const e=b.equipment!;
  const c:EquipmentCase={id:'pp:1',pool:'club-1',receipt:{item:'club-touch',points:0}};
  const cases=Array.from({length:40},(_,i)=>({...c,id:'pp:'+(i+1)}));
  const s={...b,cleared:2,equipment:{...e,points:1000,cases}};
  expect(pointPurchaseEligibility(s,e.revision,{pool:availablePool(s)}).reason).toBe('capacity');
  expect(pointPurchaseEligibility(s,e.revision,{item:'overhead'}).reason).toBe('capacity');
  expect(buyKnownTarget(s,'overhead',e.revision)).toBe(s);
  expect(buyPointCase(s,e.revision,availablePool(s))).toBe(s);
  const room={...s,equipment:{...s.equipment,cases:cases.slice(0,39)}};
  expect(pointPurchaseEligibility(room,e.revision,{pool:availablePool(room)}).allowed).toBe(true);
  expect(pointPurchaseEligibility(room,e.revision,{item:'overhead'}).allowed).toBe(true);
  expect(pointPurchaseEligibility(room,e.revision-1,{item:'overhead'}).reason).toBe('stale');
  expect(deserializeDelta(serializeDelta(s))).toBeNull();
  // Accepted non-research route also reserves future entitlements.
  const plain={...s,equipment:{...s.equipment,research:undefined,architecture:undefined},eliteCalibration:undefined};
  expect(pointPurchaseEligibility(plain,e.revision,{pool:availablePool(plain)}).reason).toBe('capacity');
  expect(createDelta(1).equipment).toBeUndefined();
 });
});
