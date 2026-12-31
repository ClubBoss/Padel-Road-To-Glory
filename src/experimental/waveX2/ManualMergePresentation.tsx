import { useEffect, useRef, useState } from 'react';
import { ArrowUp, ArrowRight, Zap, Footprints, Target, Mountain } from 'lucide-react';
import { type ArchiveCase, type ArchiveProgress, type ModelId, archiveModel } from '../bplus/archive';
import { archiveModelName } from '../bplus/archiveLabels';
import { manualMergeProgress } from '../bplus/manualMerge';
import { CollectionItemArt } from './CollectionItemIdentity';
import { displayGearPoints } from './statPointsDisplay';
import { kitItems, displayKitPoints } from '../bplus/kitPoints';
import { integerPoolEndurancePoints } from '../bplus/integerRarityPoolV5';
import './manualMergePresentation.css';

export type ClaimManualMerge = (id:ModelId,revision:number,level:number)=>Promise<boolean>;
const en=(s:string)=>s;
const baseAxes=['power','agility','control'] as const;
const fullAxes=[...baseAxes,'endurance'] as const;
type Bonuses=ReturnType<typeof displayKitPoints>&{endurance?:number};
const bonusIcons={power:Zap,agility:Footprints,control:Target,endurance:Mountain} as const;
const totals=(archive:ArchiveProgress,items:ReturnType<typeof kitItems>):Bonuses=>({...displayKitPoints(items),...((archive.rarityPoolV1===5||(archive.rarityPoolV1===6||archive.rarityPoolV1===7))?{endurance:integerPoolEndurancePoints(items)}:{})});
/** Only a hypothetical kit, using the authoritative item level and points. Never creates a claim or reveals a sealed duplicate. */
export function manualUpgradePreview(archive:ArchiveProgress,id:ModelId,visibleCases:readonly ArchiveCase[]) {
  const p=manualMergeProgress(archive,id,visibleCases);
  if(!p.ready || p.level===5)return undefined;
  const worn=kitItems(archive,{...archive.equipped,[archiveModel(id).slot]:id});
  const before=totals(archive,worn),after=totals(archive,worn.map(item=>item.id===id?{...item,level:(p.level+1) as 2|3|4|5}:item));
  return {from:p.level,to:p.level+1,before,after};
}
export function ManualMergeMeter({archive,id,visibleCases}:{archive:ArchiveProgress;id:ModelId;visibleCases:readonly ArchiveCase[]}) {
  if(!archive.owned.includes(id))return null;
  const p=manualMergeProgress(archive,id,visibleCases);
  if(!p)return null;
  return <span className="mm-meter" data-testid={`mm-meter-${id}`} data-level={p.level} data-ready={p.ready||undefined}>
    <span className="mm-meter-line"><b>Level {p.level}</b><strong>{p.level===5?`MAX${p.copies>0?' · '+p.copies+' excess':''}`:`${p.copies}/${p.next}`}</strong></span>
    {p.level!==5 && <progress aria-label={`${p.copies} unclaimed exact copies of ${p.next}`} value={Math.min(p.copies,p.next)} max={p.next}/>}
    {p.ready&&<small>Upgrade ready</small>}
  </span>;
}

type Pending={id:ModelId;level:number;revision:number;before:Bonuses;confirmed?:boolean};
export function ManualMergeClaimPanel({archive,id,visibleCases,disabled,claim,hero=false,compact=false}:{archive:ArchiveProgress;id:ModelId;visibleCases:readonly ArchiveCase[];disabled:boolean;claim?:ClaimManualMerge;hero?:boolean;compact?:boolean}) {
  const gearValue=(axis:typeof fullAxes[number],value:number)=>axis==='endurance'?value:displayGearPoints(value,archive);
  const axes=(archive.rarityPoolV1===5||(archive.rarityPoolV1===6||archive.rarityPoolV1===7))?fullAxes:baseAxes;
  const p=manualMergeProgress(archive,id,visibleCases), pending=useRef<Pending | undefined>(undefined);
  const [phase,setPhase]=useState<'idle'|'saving'|'reported'|'failed'>('idle');
  const [report,setReport]=useState<{from:number;to:number;before:Bonuses;after:Bonuses}>();
  const [accepted,setAccepted]=useState(0);
  const kit={...archive.equipped,[archiveModel(id).slot]:id};
  const button=useRef<HTMLButtonElement>(null);
  const reportButton=useRef<HTMLButtonElement>(null);
  const reportShell=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const q=pending.current;
    if(!q?.confirmed || q.id!==id || !p || p.level!==q.level+1 || archive.revision<=q.revision)return;
    pending.current=undefined;
    setReport({from:q.level,to:p.level,before:q.before,after:totals(archive,kitItems(archive,{...archive.equipped,[archiveModel(id).slot]:id}))});
    setPhase('reported');
  },[accepted,archive,id,p?.level]);
  useEffect(()=>{if(phase==='reported'){reportShell.current?.scrollIntoView({block:'nearest',behavior:'instant'});reportButton.current?.focus({preventScroll:true});}},[phase]);
  if(!p||!archive.owned.includes(id))return null;
  const preview=manualUpgradePreview(archive,id,visibleCases);
  async function perform(){
    if(!claim||!p?.ready||disabled||pending.current)return;
    const q:Pending={id,level:p.level,revision:archive.revision,before:totals(archive,kitItems(archive,kit))};
    pending.current=q;setPhase('saving');
    try{
      if(await claim(id,q.revision,q.level)!==true){pending.current=undefined;setPhase('failed');return;}
      q.confirmed=true;setAccepted(v=>v+1);
    }catch{pending.current=undefined;setPhase('failed');}
  }
  return <section className="mm-claim" data-testid="mm-claim" data-phase={phase} data-compact={compact||undefined} data-preview={Boolean(preview)||undefined}>
    {report&&phase==='reported'? <div ref={reportShell} className="mm-celebrate" data-testid="mm-upgrade-receipt" role="status">
      <div className="mm-celebrate-art"><CollectionItemArt id={id}/><span className="mm-upgrade-earned" aria-hidden="true"><ArrowUp size={16} strokeWidth={3}/></span></div>
      <strong>Upgrade complete</strong><span className="mm-rank-change">Level {report.from} → {report.to}</span>
      <small>{archive.equipped[archiveModel(id).slot]===id?'Your kit now':'Your kit with it on'}{(archive.rarityPoolV1===4||(archive.rarityPoolV1===5||(archive.rarityPoolV1===6||archive.rarityPoolV1===7)))?' · gear points':''}</small>
      <div className="mm-gains">{axes.every(axis=>gearValue(axis,report.before[axis]??0)===gearValue(axis,report.after[axis]??0))&&<small>A small step: the rounded numbers stay the same.</small>}{axes.filter(axis=>gearValue(axis,report.before[axis]??0)!==gearValue(axis,report.after[axis]??0)).map(axis=><div key={axis}><span>{axis}</span><b>{gearValue(axis,report.before[axis]??0)} → {gearValue(axis,report.after[axis]??0)}</b></div>)}</div>
      <small>{p.level===5?'Maximum level.':p.copies?`${p.copies} of ${p.next} copies to the next level`:`Next level: ${p.next} copies`}</small>
      <button ref={reportButton} className="x2-btn" type="button" data-testid="mm-upgrade-skip" onClick={()=>{setReport(undefined);setPhase('idle');requestAnimationFrame(()=>button.current?.focus({preventScroll:true}));}}>Continue</button>
    </div>:<>
      {hero&&<div className="mm-claim-head"><CollectionItemArt id={id} compact/><strong>{archiveModelName(en,id,true)}</strong></div>}
      <ManualMergeMeter archive={archive} id={id} visibleCases={visibleCases}/>
      {preview&&<div className="mm-preview" data-testid="mm-upgrade-preview">
        <strong>Level {preview.from} <ArrowRight size={14} aria-hidden="true"/> {preview.to}</strong>
        <span>{archive.equipped[archiveModel(id).slot]===id?'Kit gain':'Gain if worn'}{(archive.rarityPoolV1===4||(archive.rarityPoolV1===5||(archive.rarityPoolV1===6||archive.rarityPoolV1===7)))?' · gear pts':''}</span>
        <div className="mm-preview-gains">{axes.filter(axis=>preview.after[axis]!==preview.before[axis]).map(axis=>{
          const Icon=bonusIcons[axis];const delta=(preview.after[axis]??0)-(preview.before[axis]??0);
          return <span key={axis} data-axis={axis} aria-label={`${axis} ${delta>0?'+':''}${gearValue(axis,delta)}`}><Icon size={14} aria-hidden="true"/><b>{delta>0?'+':''}{gearValue(axis,delta)}</b></span>;
        })}{axes.every(axis=>preview.after[axis]===preview.before[axis])&&<small>Rounded kit stats unchanged</small>}</div>
      </div>}
      {(!compact||p.ready&&p.surplus>0||p.level===5)&&(!preview||p.surplus>0)&&<small>{p.level===5?'Maximum level. Extra copies give no power.':p.ready?p.surplus>0?`${p.surplus} ${p.surplus===1?'copy stays':'copies stay'} for the next level`:'Every copy is here.':`${p.next-p.copies} more ${p.next-p.copies===1?'copy':'copies'} of this item`}</small>}
      {p.level<5&&(!compact||p.ready||phase==='saving')&&<button ref={button} type="button" className={`${!disabled&&claim&&p.ready&&phase!=='saving'?'x2-cta':'x2-btn'} mm-upgrade`} data-testid="mm-upgrade" disabled={disabled||!claim||!p.ready||phase==='saving'} onClick={()=>void perform()}>{phase==='saving'?'Upgrading…':'Upgrade'}</button>}
      {p.ready&&!claim&&<small>Finish the set you have started first.</small>}
      {phase==='failed'&&<small role="alert">Upgrade not saved. Try again.</small>}
    </>}
  </section>;
}
