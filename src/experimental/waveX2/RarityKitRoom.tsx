import { ART_TEST_BUILD, ALPHA_ART_LOCAL_BUILD, localAlphaArtRoute } from './alphaArtBuild';
import { gearPreviewLevels } from './gearPreviewLevels';
import { levelArtPath } from './gearLevelArtTest';
import { headwearTestActive } from '../heroLook/headwearTest';
import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { Zap, Footprints, Target, Hourglass, CircleHelp, Check, ChevronsUp } from 'lucide-react';
import { ARCHIVE_SLOTS, type ArchiveCase, type ArchiveProgress, type ArchiveRequest, type ArchiveSlot, type ModelId } from '../bplus/archive';
import { manualMergeProgress } from '../bplus/manualMerge';
import { itemPoints } from '../bplus/kitPoints';
import { integerPoolPoints } from '../bplus/integerRarityPool';
import { integerPoolPointsV7 } from '../bplus/integerRarityPoolV7';
import { integerPoolPointsV6 } from '../bplus/integerRarityPoolV6';
import { integerPoolPointsV5, type GearAxesV5 } from '../bplus/integerRarityPoolV5';
import { RARITY_POOL_ORDER, RARITY_POOL_PRICE, rarityPoolModel, rarityPoolModelsFor, rarityPoolOdds, rarityPoolMisses, nextRaritySeries, type PoolRarity } from '../bplus/rarityPool';
import { rarityTargetInfo } from '../bplus/rarityTarget';
import { rarityEntryImpact, type LivingGearRequirement } from '../careerWorld/gearCompareContext';
import type { DeltaState } from '../w19/deltaEngine';
import type { ClaimManualMerge } from './ManualMergePresentation';
import { RarityTargetReceipt, targetProgressHasGap } from './RarityTargetPresentation';
import { ordinaryAthlete, type CourtAthlete } from '../careerWorld/courtNumbers';
import { courtShifts } from './attributeReadout';
import { CourtShiftList } from './CourtShiftList';
import type { RpgState } from '../../lib/legacies/progression';
import './rarityKitRoom.css';
import './raritySurface.css';
import { rarityItemArt } from './rarityItemArt';
import { WaveX3AthleteHero } from '../waveX3/WaveX3AthleteHero';
import { literalCatalogArtTestEntry } from './catalogArtTest';
import type { AthleteKitColor } from './athleteDisplayName';
const GearCourtPreview=ALPHA_ART_LOCAL_BUILD?lazy(()=>import('./GearCourtPreview')):undefined;

const ROMAN=['','I','II','III','IV','V'];
const SLOTS: Record<ArchiveSlot,string>={racket:'Racket',shoes:'Shoes',jersey:'Jersey',shorts:'Shorts',overgrip:'Grip',wristband:'Band'};
const slotName=(slot:ArchiveSlot)=>slot==='wristband'&&headwearTestActive()?'Headwear':SLOTS[slot];
const AXES=['power','agility','control'] as const;
const V5_AXES=[...AXES,'endurance'] as const;
const STAT_VISUAL = {
 power:{Icon:Zap,meaning:'Faster shots'},
 agility:{Icon:Footprints,meaning:'Faster movement, longer reach'},
 control:{Icon:Target,meaning:'More precise placement'},
 endurance:{Icon:Hourglass,meaning:'Less stamina drain'},
} as const;
const capital=(s:string)=>s[0]!.toUpperCase()+s.slice(1);
const fmt=(n:number)=>Number(n.toFixed(2)).toString();
const name=(id:ModelId)=>{const m=rarityPoolModel(id);const pizza=ART_TEST_BUILD?literalCatalogArtTestEntry(id)?.displayName:undefined;if(pizza)return pizza;return m?capital(m.role)+' '+(m.slot==='overgrip'?'Overgrip':m.slot==='wristband'?(headwearTestActive()?'Headwear':'Wristband'):slotName(m.slot)):'Gear';};
/** A visible collection goal is the next existing six-slot series, not a new
 * reward or guarantee. Choose one missing model as an example, never a sealed draw. */
export function rarityCollectionGoal(archive:ArchiveProgress,visibleOwned:readonly ModelId[]){
  if(archive.rarityPoolV1!==7)return;
  const catalogue=rarityPoolModelsFor(archive), known=new Set(visibleOwned);
  const series=nextRaritySeries(catalogue.filter(m=>known.has(m.id)).map(m=>m.id));
  const missing=series?.missing[0];
  const model=series&&missing?catalogue.find(m=>m.rarity===series.rarity&&m.slot===missing&&!known.has(m.id)):undefined;
  return series&&model?{series,model}:undefined;
}
/** The natural rarity draw is not the probability of an exact model. */
export function rarityDiscoveryText(rarity:PoolRarity,chance:number){
 return {label:`${fmt(chance)}% ${capital(rarity)} chance`,
  note:chance===0?'Not available in the next case: the Legendary+ guarantee is active.':'Next-case rarity chance, not this exact model.'};
}
interface Props {
 archive:ArchiveProgress; visibleCases:readonly ArchiveCase[];
 disabled:boolean; canBuy:boolean; onBuyCase:(request:ArchiveRequest,revision?:number)=>Promise<boolean>|void;
 onEquip:(id:ModelId)=>void; onEquipConfirmed?:(id:ModelId)=>Promise<boolean>; onClaim?:ClaimManualMerge; onRarityTarget?:(id:ModelId|null)=>Promise<boolean>;
 earnedRow?:ReactNode; focusSlot?:ArchiveSlot; review?:{model:ModelId;rival:string;open:(keyboard:boolean)=>void};
 caseReturn?:{rival:string;open:(keyboard:boolean)=>void};
 titleGate?:{state:DeltaState;requirement:LivingGearRequirement};
 /** The athlete wearing the kit, to say what an item or an upgrade changes on court. */
 court?:{state:DeltaState;rpg?:RpgState};
 tourActive?:boolean;
 kitColor?:AthleteKitColor;
 /** Existing admitted Court Noir visual scope only; does not change the archive. */
 rentalPresentation?:boolean;
}
/** Marker-only render. Legacy careers use the unchanged wardrobe. Every action uses its existing native authority. */
export function RarityKitRoom({archive,visibleCases,disabled,canBuy,onBuyCase,onEquip,onEquipConfirmed,onClaim,onRarityTarget,earnedRow,focusSlot,review,caseReturn,titleGate,court,tourActive,kitColor,rentalPresentation=false}:Props){
 const [tab,setTab]=useState<'kit'|'owned'>(focusSlot?'owned':'kit');
 const [slot,setSlot]=useState<ArchiveSlot|'all'>(focusSlot??'all');
 const [browse,setBrowse]=useState(false);
 const [detail,setDetail]=useState<ModelId|undefined>(review?.model);
 const [guide,setGuide]=useState(false);
 const [previewModel,setPreviewModel]=useState<ModelId>();
 const [targetPicker,setTargetPicker]=useState(false);
 const [pending,setPending]=useState(false);
 const [error,setError]=useState('');
 const [message,setMessage]=useState('');
 const [upgradedFrom,setUpgradedFrom]=useState<CourtAthlete>();
 const [receipt,setReceipt]=useState<ArchiveCase>();
 const pendingRef=useRef(false),purchaseAt=useRef<number|undefined>(undefined);
 const modal=useRef<HTMLDialogElement>(null);
 const visibleIds=new Set(visibleCases.flatMap(c=>c.draws.map(d=>d.id)));
 // A sealed receipt's new model is not displayed as owned before reveal. Already fitted items stay visible.
 const owned=archive.owned.filter(id=>rarityPoolModel(id)&&(visibleIds.has(id)||Object.values(archive.equipped).includes(id)));
 const selected=detail&&rarityPoolModel(detail)&&(owned.includes(detail)||browse)?detail:undefined;
 const selectedModel=selected?rarityPoolModel(selected):undefined;
 const ownedSelected=Boolean(selected&&owned.includes(selected));
 const fourGear=(archive.rarityPoolV1===5||(archive.rarityPoolV1===6||archive.rarityPoolV1===7));
 const integerGear=archive.rarityPoolV1===4||fourGear;
 const axes=fourGear?V5_AXES:AXES;
 const targeting=archive.rarityPoolV1===3||integerGear;
 const target=targeting?rarityTargetInfo(archive,undefined,visibleCases):undefined;
 const targetGap=targeting&&targetProgressHasGap(archive.cases,visibleCases);
 const missingPP=RARITY_POOL_PRICE-archive.ppHalf/2;
 const shortage=archive.rarityPoolV1===7&&missingPP>0&&(disabled||!canBuy);
 const afterTour=archive.rarityPoolV1===7&&Boolean(tourActive)&&disabled;
 const caseLabel=shortage?(afterTour
   ? RARITY_POOL_PRICE+' PP · Need '+fmt(missingPP)+' more · after tour'
   : disabled?'Unavailable · Need '+fmt(missingPP)+' more PP':RARITY_POOL_PRICE+' PP · Need '+fmt(missingPP)+' more')
   : afterTour?'Open case · after tour':'Open case · '+RARITY_POOL_PRICE+' PP';
 const opened=guide||targetPicker||Boolean(selected);
 const ranks=rarityPoolOdds(archive),remaining=30-rarityPoolMisses(archive);
 useEffect(()=>{
  const node=modal.current;
  if(opened&&!node?.open)node?.showModal();
  else if(!opened&&node?.open)node.close();
 },[opened]);
 useEffect(()=>{
  const index=purchaseAt.current;
  if(index===undefined||archive.cases.length<=index)return;
  const paid=archive.cases.slice(index).find(c=>c.kind==='sport');
  if(!paid)return;
  purchaseAt.current=undefined;setReceipt(paid);setGuide(false);setTargetPicker(false);
  const draw=paid.draws[0];if(draw)setDetail(draw.id);
 },[archive.cases]);
 const close=()=>{setPreviewModel(undefined);setUpgradedFrom(undefined);setDetail(undefined);setGuide(false);setTargetPicker(false);setReceipt(undefined);setError('');setMessage('');};
 const isReady=(id:ModelId)=>manualMergeProgress(archive,id,visibleCases).ready;
 const show=(id:ModelId)=>{setPreviewModel(undefined);setUpgradedFrom(undefined);setError('');setMessage('');setReceipt(undefined);setGuide(false);setTargetPicker(false);setDetail(id);};
 const card=(s:ArchiveSlot,id?:ModelId)=>{
  const m=id&&rarityPoolModel(id),p=id&&manualMergeProgress(archive,id,visibleCases);
  // The five existing starter pieces are visual loan kit, not owned gear. No headwear is worn by default.
  const emptyHeadwear=rentalPresentation&&!id&&tab==='kit'&&s==='wristband';
  const rental=rentalPresentation&&!id&&tab==='kit'&&!emptyHeadwear;
  return <button type="button" className="rk-card" data-slot={s} data-rarity={m?.rarity} data-rental={rental||undefined} key={id??s} data-testid={id?'rk-item-'+id:'rk-slot-'+s} data-owned={id?owned.includes(id):undefined} aria-label={id?name(id)+' '+capital(m!.rarity)+' '+ROMAN[p?.level??1]+(owned.includes(id)?'':' · not owned'):(rental?'Rental '+slotName(s).toLowerCase()+' · ':'')+'Find '+slotName(s)} onClick={()=>id?show(id):(setTab('owned'),setSlot(s))}>
   <span className="rk-slot">{id&&tab==='owned'?capital(m!.role):slotName(s)}</span>{p&&<b className="rk-roman">{ROMAN[p.level]}</b>}
   {!emptyHeadwear&&<img src={ART_TEST_BUILD?levelArtPath(id,p?.level)??rarityItemArt(id,s):rarityItemArt(id,s)} alt="" decoding="async"/>}<small>{m?capital(m.rarity):rental?'Rental':'Not equipped'}{id&&tab==='owned'&&browse&&!owned.includes(id)&&<span className="rk-card-ownership">Not owned</span>}</small>
   {id&&owned.includes(id)&&isReady(id)&&<em aria-label="Upgrade ready">↑</em>}
  </button>;
 };
 async function buy(){
  if(disabled||!canBuy||pendingRef.current)return;
  pendingRef.current=true;setPending(true);setError('');purchaseAt.current=archive.cases.length;
  try{if(await onBuyCase({kind:'sport'},archive.revision)!==true){purchaseAt.current=undefined;setError('Case not opened. Try again.');}}
  catch{purchaseAt.current=undefined;setError('Case not opened. Try again.');}
  finally{pendingRef.current=false;setPending(false);}
 }
 async function fit(id:ModelId, afterSave?:()=>void){
  if(disabled||pendingRef.current)return;
  pendingRef.current=true;setPending(true);setError('');
  try{if(onEquipConfirmed){if(await onEquipConfirmed(id)!==true)setError('Equipment not saved. Try again.');else{setMessage('Equipped');afterSave?.();}}else onEquip(id);}
  catch{setError('Equipment not saved. Try again.');}finally{pendingRef.current=false;setPending(false);}
 }
 async function upgrade(id:ModelId){
  const p=manualMergeProgress(archive,id,visibleCases);
  if(disabled||pendingRef.current||!onClaim||!p.ready)return;
  pendingRef.current=true;setPending(true);setError('');setUpgradedFrom(court&&ordinaryAthlete(court.state,court.rpg));
  try{if(await onClaim(id,archive.revision,p.level)!==true)setError('Upgrade not saved. Try again.');else setMessage('Upgrade complete · '+ROMAN[p.level]+' → '+ROMAN[p.level+1]);}
  catch{setError('Upgrade not saved. Try again.');}finally{pendingRef.current=false;setPending(false);}
 }
 async function chooseTarget(id:ModelId|null){
  if(!targeting||disabled||pendingRef.current||!onRarityTarget)return;
  pendingRef.current=true;setPending(true);setError('');
  try{if(await onRarityTarget(id)!==true)setError('Favorite not saved. Try again.');else{setTargetPicker(false);setMessage(id?'Favorite selected':'Favorite cleared');}}
  catch{setError('Favorite not saved. Try again.');}finally{pendingRef.current=false;setPending(false);}
 }
 const showTargets=()=>{setDetail(undefined);setGuide(false);setReceipt(undefined);setError('');setMessage('');setTargetPicker(true);};
 const returnMatch=review??caseReturn;
 const totalOwned=owned.length,ready=owned.filter(isReady).length;
 const catalogue=rarityPoolModelsFor(archive);
 const premiumCollection=archive.rarityPoolV1===7;
 const seriesGoal=premiumCollection&&tab==='owned'?rarityCollectionGoal(archive,owned):undefined;
 const bonusPP=receipt?.masteryChest?.bonusPpHalf??Math.max(0,receipt?.ppHalf??0);
 const favoriteRow=targeting?<div className="rk-favorite-row">
   <button type="button" className="rk-favorite" data-testid="rk-target-open" onClick={showTargets}>
    <span className="rk-favorite-symbol" aria-hidden="true">{target&&!target.maxed?<img src={rarityItemArt(target.id)} alt=""/>:'◇'}</span>
    <span className="rk-favorite-title"><strong>{target&&!target.maxed?name(target.id):'Choose favorite'}</strong><small>{target&&!target.maxed?(targetGap?'Open waiting cases to see progress':premiumCollection?'Extra exact copy progress':'Next guaranteed copy'):premiumCollection?'Choose owned gear for extra copies':'Collect a guaranteed copy'}</small></span>
    {target&&!target.maxed&&!targetGap?<span className="rk-favorite-meter"><b>{target.progress}/{target.required}</b><progress max={target.required} value={target.progress} aria-label="Favorite copy progress"/></span>:<b className="rk-favorite-chevron" aria-hidden="true">›</b>}
   </button>
   {ready>0&&<button type="button" className="rk-ready-target" onClick={()=>{const id=owned.find(isReady);if(id)show(id);}} aria-label={ready+' upgrades ready'}>{ready} ↑</button>}
  </div>:<div className="rk-caption"><span>{Object.values(archive.equipped).length}/6 equipped</span>{ready>0&&<button type="button" onClick={()=>{const id=owned.find(isReady);if(id)show(id);}}>{ready} upgrade{ready===1?'':'s'} ready ↑</button>}</div>;
 const collectionTools=<><button type="button" className="rk-secondary" aria-pressed={browse} onClick={()=>{if(!browse&&slot==='all')setSlot('racket');setBrowse(v=>!v);}}>{browse?'Show owned gear':'Browse all models'}</button><label className="rk-filter"><span>Choose slot</span><select value={slot} onChange={e=>setSlot(e.currentTarget.value as ArchiveSlot|'all')}><option value="all">All gear</option>{ARCHIVE_SLOTS.map(s=><option key={s} value={s}>{slotName(s)}</option>)}</select></label></>;
 return <section className="rk-room" data-rental-presentation={rentalPresentation||undefined} data-targeting={targeting||undefined} data-v7-collection={premiumCollection&&tab==='owned'||undefined} data-testid="rarity-kit-room" aria-label="Kit room">
  <header className="rk-heading"><div><h2>Kit room</h2><small>{archive.ppHalf/2} PP{!premiumCollection&&` · ${totalOwned}/${catalogue.length} collected`}</small></div><button type="button" className="rk-guide" onClick={()=>{setGuide(true);setTargetPicker(false);setDetail(undefined);setError('');}}>Rarities ›</button></header>
  <div className="rk-tabs"><button type="button" aria-pressed={tab==='kit'} onClick={()=>setTab('kit')}>Equipped</button><button type="button" aria-pressed={tab==='owned'} onClick={()=>{setTab('owned');setSlot('all');}}>Collection{!premiumCollection&&` ${totalOwned}`}</button></div>
  {premiumCollection&&tab==='owned'&&<>
    {seriesGoal?<button type="button" className="rk-series-goal" data-testid="rk-next-series" data-rarity={seriesGoal.series.rarity}
      data-have={seriesGoal.series.have} data-model={seriesGoal.model.id}
      aria-label={`Browse ${name(seriesGoal.model.id)}. ${capital(seriesGoal.series.rarity)} series ${ROMAN[seriesGoal.series.complete+1]}, ${seriesGoal.series.have} of six slots.`}
      onClick={()=>{setBrowse(true);setSlot(seriesGoal.model.slot);show(seriesGoal.model.id);}}>
      <img src={rarityItemArt(seriesGoal.model.id)} alt=""/>
      <span><small>Next collection</small><strong>{capital(seriesGoal.series.rarity)} series {ROMAN[seriesGoal.series.complete+1]} <b>{seriesGoal.series.have}/6</b></strong>
      <progress value={seriesGoal.series.have} max={6} aria-label="Series slots collected"/>
      <small>Find {name(seriesGoal.model.id)}</small></span><b aria-hidden="true">›</b>
    </button>:<p className="rk-series-complete">All 18 series collected</p>}
    {favoriteRow}
  </>}
  {tab==='owned'&&(premiumCollection?<div className="rk-collection-tools">{collectionTools}</div>:collectionTools)}
  {/* The worn kit stands around the athlete who wears it; clothes on one side, playing gear on the other. */}
  <div className="rk-grid" data-doll={tab==='kit'||undefined} data-browse={tab==='owned'&&browse?true:undefined}>{tab==='kit'?<>{ARCHIVE_SLOTS.map(s=>card(s,archive.equipped[s]))}<div className="rk-figure" aria-hidden="true"><WaveX3AthleteHero equipped={archive.equipped} testId="rk-figure"/></div></>:(browse?catalogue.map(m=>m.id):owned).filter(id=>slot==='all'||rarityPoolModel(id)?.slot===slot).sort((a,b)=>RARITY_POOL_ORDER.indexOf(rarityPoolModel(b)!.rarity)-RARITY_POOL_ORDER.indexOf(rarityPoolModel(a)!.rarity)).map(id=>card(rarityPoolModel(id)!.slot,id))}</div>
  {tab==='owned'&&!browse&&!owned.some(id=>slot==='all'||rarityPoolModel(id)?.slot===slot)&&<p className="rk-note">Open a Sport case to start collecting gear.</p>}
  {!(premiumCollection&&tab==='owned')&&favoriteRow}
  {earnedRow}
  <div className="rk-case"><img src="/assets/career-art/cases/common-closed.webp" alt=""/><div><strong>Sport case</strong><small>{remaining===1?'Next case: Legendary+':'Legendary+ within '+remaining+' cases'}</small><progress max={30} value={30-remaining} aria-label="Legendary plus guarantee progress"/></div><b>{30-remaining}/30</b></div>
  <button type="button" className="rk-primary" data-testid="rk-buy-case" data-shortage={shortage||undefined} data-unavailable={afterTour||undefined} onClick={()=>void buy()} disabled={disabled||!canBuy||pending}>{pending?'Opening…':caseLabel}</button>

  {error&&!opened&&<small role="alert">{error}</small>}
  {returnMatch&&<button type="button" className="rk-secondary" data-testid="gear-return-matchday" disabled={pending} onClick={e=>returnMatch.open(e.detail===0)}>Return to {returnMatch.rival} setup</button>}
  <dialog ref={modal} className="rk-dialog" data-premium={archive.rarityPoolV1===7||undefined} onClose={close} onCancel={close} aria-label={guide?'Rarity guide':targetPicker?'Choose favorite gear':'Gear details'}>
   <div className="rk-sheet"><header className="rk-heading"><h2>{guide?'Six rarities':targetPicker?'Favorite gear':receipt?'Case opened':selectedModel?name(selected!):'Gear'}</h2><button className="rk-close" type="button" aria-label="Close" onClick={close}>×</button></header>
    {guide&&<>{premiumCollection&&<small className="rk-note">{archive.equipmentBalanceV1===1?'Sport case odds':'Next-case rarity odds'} · {totalOwned}/{catalogue.length} models collected</small>}<div className="rk-grid">{RARITY_POOL_ORDER.map(r=>{const m=catalogue.find(m=>m.slot==='racket'&&m.role==='drive'&&m.rarity===r)!;return <div className="rk-card rk-guide-card" key={r} data-rarity={r}><span className="rk-slot">{capital(r)}</span><img src={rarityItemArt(m.id)} alt=""/><small data-testid={premiumCollection?'rk-odds-'+r:undefined}>{fmt(ranks[r])+'%'}</small></div>;})}</div><p className="rk-note">{premiumCollection?'Rarity odds, not a specific model guarantee.':'Actual next-case odds.'} All awarded cases count, even unopened. After 15 misses, Legendary+ odds rise; the 30th guarantees Legendary+ if none dropped. Natural Ultra chance stays 0.05%.</p>{(archive.rarityPoolV1===6||archive.rarityPoolV1===7)&&<p className="rk-note">{archive.equipmentBalanceV1===1?'Upgraded lower-rarity gear stays competitive with the next rarity.':'Level V matches the next rarity’s level II in total gear points.'} Points combine across your whole kit; their court effect grows more gradually.</p>}{archive.equipmentBalanceV1===1&&<p className="rk-note">Earned bags: Club (1 item), Pro (2), Champion (3). Primary odds depend on bag class. Extra items are Common or Rare; one pity step per bag.</p>}<p className="rk-note">Some models share pictures while their own art is prepared. The card color and name show actual rarity.</p></>}
    {targetPicker&&<>
     <p className="rk-note">Fill the meter for an extra exact copy. New cases add 1 step (max-level duplicate: 2). Already banked cases are unchanged.</p>
     <details className="rk-target-rules"><summary>How favorites work</summary><p className="rk-note">Choose owned gear below level V. A natural exact copy resets its meter. Progress stays with each item. A sealed case keeps the favorite selected when it was awarded; progress is shown only after opening.</p></details>
     {targetGap&&<p className="rk-note">Open older waiting cases to see the full progress.</p>}
     <div className="rk-target-list">{owned.filter(id=>!rarityTargetInfo(archive,id,visibleCases)?.maxed).map(id=>{
      const info=rarityTargetInfo(archive,id,visibleCases);if(!info)return null;
      const m=rarityPoolModel(id)!;
      return <button key={id} type="button" className="rk-target-choice" data-testid={'rk-target-'+id} data-active={info.active||undefined} aria-pressed={info.active} disabled={disabled||pending||!onRarityTarget||info.active} onClick={()=>void chooseTarget(id)}>
       <img src={ART_TEST_BUILD?levelArtPath(id,manualMergeProgress(archive,id,visibleCases).level)??rarityItemArt(id):rarityItemArt(id)} alt=""/><span><strong>{name(id)}</strong><small>{capital(m.rarity)} · Level {ROMAN[manualMergeProgress(archive,id,visibleCases).level]}</small></span>{!targetGap&&<span className="rk-favorite-meter"><b>{info.progress}/{info.required}</b><progress max={info.required} value={info.progress} aria-label={name(id)+' favorite progress'}/></span>}
      </button>;
     })}</div>
     {!owned.some(id=>!rarityTargetInfo(archive,id,visibleCases)?.maxed)&&<p className="rk-note">Open gear first, then choose a favorite below level V.</p>}
     {target&&<button type="button" className="rk-secondary" data-testid="rk-target-clear" disabled={disabled||pending||!onRarityTarget} onClick={()=>void chooseTarget(null)}>Clear favorite</button>}
     {error&&<p role="alert">{error}</p>}
    </>}
    {selected&&selectedModel&&(()=>{
     const points=(id:ModelId,level:1|2|3|4|5):GearAxesV5=>fourGear?(archive.rarityPoolV1===7?(id:ModelId,level:number)=>integerPoolPointsV7(id,level,archive.equipmentBalanceV1===1):archive.rarityPoolV1===6?integerPoolPointsV6:integerPoolPointsV5)(id,level)!:{...(integerGear?(integerPoolPoints(id,level)??itemPoints({id,level})):itemPoints({id,level})),endurance:0};
     const p=manualMergeProgress(archive,selected,visibleCases),stats=points(selected,p.level),oldId=archive.equipped[selectedModel.slot],worn=oldId===selected,old=oldId&&!worn?points(oldId,manualMergeProgress(archive,oldId,visibleCases).level):undefined;
     const gain=!old||axes.some(a=>stats[a]>old[a]),loss=Boolean(old&&axes.some(a=>stats[a]<old[a]));
     const premium=archive.rarityPoolV1===7;
     // The result's already-verified setup must be returnable from its comparison,
     // not hidden behind the dialog. Browsing another model preserves ordinary behavior.
     const direct=premium&&ownedSelected&&returnMatch&&(review?.model===selected||Boolean(caseReturn&&receipt))?returnMatch:undefined;
     const returnSetup=(keyboard:boolean)=>{if(!direct||disabled)return;close();direct.open(keyboard);};
     const next=premium&&p.level<5?points(selected,(p.level+1) as 2|3|4|5):undefined;
     const nextGains=next?axes.filter(a=>next[a]!==stats[a]):[];
     // Fair comparable TEST only. The meter is a read-only view of the already
     // earned, visible exact-copy steps; no new receipt, timer or selection law.
     const detailFavorite=archive.comparableEconomyV1?.v===3&&targeting&&!receipt&&ownedSelected&&worn&&p.level<5
       ?rarityTargetInfo(archive,selected,visibleCases):undefined;

     const entry=premium&&ownedSelected&&titleGate?rarityEntryImpact(titleGate.state,selected,titleGate.requirement):undefined;
     // On the reference shot: what wearing it changes, what the worn one is giving, or what the upgrade just added.
     const onCourt=premium&&ownedSelected&&court?(()=>{
      const now=ordinaryAthlete(court.state,court.rpg),slotted=(id?:ModelId)=>{const kit={...archive.equipped};if(id)kit[selectedModel.slot]=id;else delete kit[selectedModel.slot];return ordinaryAthlete(court.state,court.rpg,kit);};
      if(upgradedFrom&&message.startsWith('Upgrade complete'))return {label:worn?'On court now':'Not worn yet: no change on court',shifts:worn?courtShifts('power',upgradedFrom,now):[]};
      return worn?{label:'This item adds on court',shifts:courtShifts('power',slotted(),now)}:{label:'On court if you wear it',shifts:courtShifts('power',now,slotted(selected))};
     })():undefined;
     const canPreview=Boolean(GearCourtPreview&&typeof location!=='undefined'&&localAlphaArtRoute(location.href));
     const preview=canPreview&&previewModel===selected;
     const pieces=ALPHA_ART_LOCAL_BUILD&&preview?gearPreviewLevels(archive,visibleCases,selected,ownedSelected):undefined;
     return <><div className="rk-hero" data-alpha-closeup={canPreview||undefined} data-masterwork={canPreview&&p.level===5||undefined} data-rarity={selectedModel.rarity}>
      {premium&&<strong className="rk-rarity-badge">{capital(selectedModel.rarity)}{canPreview&&p.level===5&&' · Masterwork'}</strong>}
      <b className="rk-roman">{ROMAN[p.level]}</b>{preview&&GearCourtPreview?<Suspense fallback={<div className="rk-court-pose"><small role="status">Loading court appearance…</small></div>}><GearCourtPreview current={archive.equipped} selected={selected} kitColor={kitColor} pieces={pieces}/></Suspense>:<img src={ART_TEST_BUILD?levelArtPath(selected,p.level)??rarityItemArt(selected):rarityItemArt(selected)} alt=""/>}
      {!premium&&<strong>{capital(selectedModel.rarity)} · {name(selected)}</strong>}
      <small className={premium?'rk-hero-status':undefined}>{premium&&worn&&<Check size={15} aria-hidden="true"/>}{preview?(worn?'Preview · equipped':'Preview · not equipped'):worn?'Equipped':!ownedSelected?(premium?'Not collected yet':'Not owned · available in any case'):capital(selectedModel.role)+' · '+slotName(selectedModel.slot)}</small>{canPreview&&<button className="rk-pose-toggle" type="button" data-testid="rk-see-on-court" aria-pressed={preview} onClick={()=>setPreviewModel(preview?undefined:selected)}>{preview?'Item close-up':'See on court'}</button>}</div>
      {premium&&!ownedSelected&&<div className="rk-discovery" data-testid="rk-discovery-odds">
        <strong>{rarityDiscoveryText(selectedModel.rarity,ranks[selectedModel.rarity]).label}</strong>
        <small>{rarityDiscoveryText(selectedModel.rarity,ranks[selectedModel.rarity]).note}</small>
      </div>}
      {receipt&&<p className="rk-note">{receipt.draws[0]?.duplicate?'Exact copy collected':'New gear added'}{bonusPP>0?' · +'+bonusPP/2+' PP bonus':''}{receipt.cashCents>0?' · +$'+fmt(receipt.cashCents/100):''}</p>}
      {receipt&&<RarityTargetReceipt receipt={receipt} hideTotal={targetGap}/>}
      <div className="rk-stats" data-gear-points={integerGear||undefined} data-four-gear={fourGear||undefined} aria-label={integerGear?'Gear points':undefined}>{integerGear&&<span className="rk-stat-unit">{old&&premium?'Compared with equipped gear':'Gear points'}{fourGear&&!premium?' · Endurance reduces fatigue':''}</span>}{axes.map(a=>{
       const diff=old?stats[a]-old[a]:0;
       const Icon=STAT_VISUAL[a].Icon;
       return <div key={a} data-stat={premium?a:undefined} data-active={premium&&(stats[a]!==0||diff!==0)?true:undefined}>
       {premium&&<Icon size={19} aria-hidden="true"/>}<span>{capital(a)}</span><b>{integerGear?stats[a]:fmt(stats[a])}</b>{old&&<small data-gain={Math.sign(diff)}>{diff>0?'+':''}{integerGear?diff:fmt(diff)}</small>}</div>;
      })}</div>
      {ownedSelected&&<div className="rk-copy" data-ready={p.ready||undefined}><span>{premium&&p.level<5&&<ChevronsUp size={18} aria-hidden="true"/>}{p.level===5?'Maximum level V':'Next level '+ROMAN[p.level+1]}</span><b>{p.level===5?p.copies+' extra copies':p.copies+'/'+p.next+' copies'}</b>{p.level<5&&<progress max={p.next} value={Math.min(p.copies,p.next)} aria-label="Exact copies toward upgrade"/>}{premium&&next&&nextGains.length>0&&<div className="rk-next-gains"><span>Next upgrade</span>{nextGains.map(a=>{const Icon=STAT_VISUAL[a].Icon;const change=next[a]-stats[a];return <strong key={a} data-gain={Math.sign(change)}><Icon size={15} aria-hidden="true"/>{change>0?'+':''}{change} {capital(a)}</strong>;})}</div>}{entry&&<div className="rk-entry-impact" data-testid="rk-entry-impact"><span>{entry.nextLevel?'Next level · ':''}{titleGate?.requirement.title.startsWith('Title of')?'Title gear':'Event gear'}</span><strong>{entry.before}/{entry.need} → {entry.after}/{entry.need}</strong>{entry.enduranceOnly&&<small>Endurance helps stamina, not entry.</small>}</div>}</div>}
      {message&&<p className="rk-success" role="status">{premium&&<Check size={19} aria-hidden="true"/>}{message}</p>}
      {onCourt&&(onCourt.shifts.length>0||message.startsWith('Upgrade complete'))&&<div className="rk-court" data-testid="rk-court-effect"><small>{onCourt.label}</small><CourtShiftList shifts={onCourt.shifts} testId="rk-court-shifts"/></div>}{error&&<p role="alert">{error}</p>}
      {ownedSelected&&p.ready&&<button className="rk-primary" data-testid="rk-upgrade" type="button" disabled={disabled||pending||!onClaim} onClick={()=>void upgrade(selected)}>Upgrade {ROMAN[p.level+1]}</button>}
      {ownedSelected&&!worn&&<>{(direct||loss&&!onCourt?.shifts.length)&&<p className="rk-note rk-setup-note">{direct
        ? <>{loss&&(gain?'Trade-off · ':'Current kit at least as strong · ')}Next: <strong>{direct.rival}</strong></>
        : gain?'A different play style, with gains and trade-offs.':'Your equipped item is at least as strong in every stat.'}</p>}<div className="rk-actions">
      {(!gain||loss||direct)&&<button type="button" className={!gain?'rk-primary':'rk-secondary'} data-testid={direct?'rk-keep-setup':undefined} disabled={direct&&(disabled||pending)||undefined}
        aria-label={direct?`Keep current kit and return to ${direct.rival} setup`:undefined} onClick={event=>direct?returnSetup(event.detail===0):close()}>{direct?'Keep & setup':'Keep current'}</button>}
      <button type="button" data-testid="rk-equip" className={gain&&!loss&&!p.ready?'rk-primary':'rk-secondary'} disabled={disabled||pending}
        aria-label={direct&&onEquipConfirmed?`${gain?'Equip':'Equip anyway'} and return to ${direct.rival} setup`:undefined}
        onClick={event=>{const keyboard=event.detail===0;void fit(selected,direct&&onEquipConfirmed?()=>returnSetup(keyboard):undefined);}}>{direct&&onEquipConfirmed?'Equip & setup':gain?'Equip':'Equip anyway'}</button>
      </div></>}
      {direct&&worn&&<button type="button" className="rk-secondary" data-testid="rk-worn-setup" disabled={disabled||pending} onClick={event=>returnSetup(event.detail===0)}>Match setup · {direct.rival}</button>}
      {detailFavorite?<section className="rk-detail-favorite" data-testid="rk-detail-favorite" aria-label="Favorite copy progress">
        <div><strong>{detailFavorite.active?'Your favorite':'Favorite copy progress'}</strong>
         <small>{targetGap?'Open older waiting cases to see progress':<>{detailFavorite.progress}/{detailFavorite.required} steps · One extra exact copy at {detailFavorite.required}</>}</small>
         {!targetGap&&<progress max={detailFavorite.required} value={detailFavorite.progress} aria-label="Favorite steps toward one exact copy"/>}
         {!detailFavorite.active&&<small>Future cases only. Natural copy resets progress.</small>}
        </div>
        {!detailFavorite.active&&<button type="button" className="rk-secondary" data-testid="rk-target-from-detail" disabled={disabled||pending||!onRarityTarget} onClick={()=>void chooseTarget(selected)}>{target&&!target.maxed?'Replace favorite':'Make favorite'}</button>}
       </section>:targeting&&!receipt&&ownedSelected&&p.level<5&&!rarityTargetInfo(archive,selected,visibleCases)?.active&&<button type="button" className="rk-secondary" data-testid="rk-target-from-detail" disabled={disabled||pending||!onRarityTarget} onClick={()=>void chooseTarget(selected)}>Make favorite</button>}
      {premium&&<details className="rk-target-rules rk-meaning"><summary><CircleHelp size={19} aria-hidden="true"/>What do these stats do?</summary><div className="rk-stat-help">{V5_AXES.map(a=>{const {Icon,meaning}=STAT_VISUAL[a];return <div key={a} data-stat={a}><Icon size={23} aria-hidden="true"/><span><strong>{capital(a)}</strong><small>{meaning}</small></span></div>;})}</div><p className="rk-note">Training and gear improve match stats. Only your base athlete stats unlock techniques.</p></details>}
     </>;
    })()}
   </div>
  </dialog>
 </section>;
}
