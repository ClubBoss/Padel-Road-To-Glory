import { claimedMasteryCopies,manualMergeProgress } from '../bplus/manualMerge';
import { archiveModel,archivePrice,archiveTier,racketRoleOf,type ArchiveSlot,type ArchiveTier,type ModelId } from '../bplus/archive';
import { kitItems,kitPoints } from '../bplus/kitPoints';
import type { MatchPlan } from '../../core/match/rallyTrace';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { canPlayChampion,deltaFrontier,deltaTourUnlocked,DELTA_ARENA_EVENTS,winPrize,type DeltaArenaEvent,type DeltaState } from '../w19/deltaEngine';

const total = (kit: Parameters<typeof kitPoints>[0]) => Object.values(kitPoints(kit)).reduce((a,b)=>a+b,0);
export type RewardRoute = { kind:'ordinary'; name:string; caseOnWin:boolean } | { kind:'medal'; event:DeltaArenaEvent } | { kind:'tour' };
export type GearGuidance =
  | {kind:'compare'; slot:ArchiveSlot; model:ModelId; gain:number; after:number}
  /** A new ordinary career upgrades by hand: the next level of a worn item is ready. */
  | {kind:'upgrade'; slot:ArchiveSlot; model:ModelId; gain:number; after:number}
  | {kind:'waiting'; count:number}
  | {kind:'case';tier:ArchiveTier;price:number;balance:number;route?:RewardRoute};

/** Recommend only an existing, eligible sporting opportunity. The ordinary authority still decides
 * the award after the set; a repeat with only a practice purse is not called a gear opportunity. */
export function earnedGearRoute(d:DeltaState,plan:MatchPlan):RewardRoute|undefined{
  if(d.draft || d.tour?.active || !d.world?.functional || d.cleared>=FRONTIERS.length && d.trialPartner)return;
  if(d.cleared===FRONTIERS.length && canPlayChampion(d)){
    const event=DELTA_ARENA_EVENTS.find(e=>!d.arenaMedals?.includes(e));
    if(event)return {kind:'medal',event};
  }
  const rivals=deltaFrontier(d).ordinaryRivals.flatMap(({name})=>{
    const prize=winPrize(d,{champion:false,rivalName:name},plan,'set');
    return prize && !prize.about ? [{kind:'ordinary' as const,name,caseOnWin:prize.gear}]:[];
  });
  if(rivals.length)return rivals.find(r=>r.caseOnWin)??rivals[0];
  if(canPlayChampion(d)&&deltaTourUnlocked(d))return {kind:'tour'};
}

/** Read-only fitting suggestion using the actual kit law including item levels and outfit bonuses.
 * Never writes equipment, spends PP or substitutes an alternate racket role. */
export function gearGuidance(d:DeltaState,needed:number,plan:MatchPlan,waitingCases=0):GearGuidance|undefined{
  const archive=d.archive;
  if(!d.livingV1||!archive||d.draft||d.tour?.active)return;
  const copies=claimedMasteryCopies(archive),worn=kitItems(archive,archive.equipped,copies),before=total(worn);
  if(Math.floor(before)>=needed)return;
  // Reveal earned prizes before comparing or shopping. The unopened receipt may
  // have a new item or a Merge step whose discovery the player has banked.
  if(waitingCases>0)return {kind:'waiting',count:waitingCases};
  const improvements=archive.owned.flatMap(model=>{
    const {slot}=archiveModel(model),current=archive.equipped[slot];
    if(current===model||current&&racketRoleOf(current)&&racketRoleOf(current)!==racketRoleOf(model))return [];
    const after=total(kitItems(archive,{...archive.equipped,[slot]:model},copies)),gain=Math.round((after-before)*100)/100;
    return gain>0?[{kind:'compare' as const,slot,model,gain,after:Math.floor(after)}]:[];
  }).sort((a,b)=>b.gain-a.gain||a.model.localeCompare(b.model));
  const upgrades=Object.values(archive.equipped).flatMap(model=>{
    if(!model||!archive.manualMergeV1)return [];
    const next=manualMergeProgress(archive,model);
    if(!next.ready)return [];
    const after=total(kitItems(archive,archive.equipped,new Map(copies).set(model,[0,1,3,6,10][next.level]!))),gain=Math.round((after-before)*100)/100;
    return gain>0?[{kind:'upgrade' as const,slot:archiveModel(model).slot,model,gain,after:Math.floor(after)}]:[];
  }).sort((a,b)=>b.gain-a.gain||a.model.localeCompare(b.model));
  if(upgrades[0]&&upgrades[0].gain>(improvements[0]?.gain??0))return upgrades[0];
  if(improvements[0])return improvements[0];
  const tier=archiveTier(d.cleared),price=archivePrice(tier,{kind:'sport'},archive),balance=archive.ppHalf/2;
  const route=balance<price?earnedGearRoute(d,plan):undefined;
  return {kind:'case',tier,price,balance,...(route?{route}:{})};
}
