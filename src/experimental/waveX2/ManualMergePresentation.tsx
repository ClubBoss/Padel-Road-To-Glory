import { useEffect, useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { type ArchiveCase, type ArchiveProgress, type ModelId, archiveModel } from '../bplus/archive';
import { archiveModelName } from '../bplus/archiveLabels';
import { manualMergeProgress } from '../bplus/manualMerge';
import { CollectionItemArt } from './CollectionItemIdentity';
import { gearValue } from './gearCompare';
import { kitItems, kitPoints } from '../bplus/kitPoints';
import './manualMergePresentation.css';

export type ClaimManualMerge = (id:ModelId,revision:number,level:number)=>Promise<boolean>;
const en=(s:string)=>s;
const axes=['power','agility','control'] as const;
type Bonuses=ReturnType<typeof kitPoints>;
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
    setReport({from:q.level,to:p.level,before:q.before,after:kitPoints(kitItems(archive,{...archive.equipped,[archiveModel(id).slot]:id}))});
    setPhase('reported');
  },[accepted,archive,id,p?.level]);
  useEffect(()=>{if(phase==='reported'){reportShell.current?.scrollIntoView({block:'nearest',behavior:'instant'});reportButton.current?.focus({preventScroll:true});}},[phase]);
  if(!p||!archive.owned.includes(id))return null;
  async function perform(){
    if(!claim||!p?.ready||disabled||pending.current)return;
    const q:Pending={id,level:p.level,revision:archive.revision,before:kitPoints(kitItems(archive,kit))};
    pending.current=q;setPhase('saving');
    try{
      if(await claim(id,q.revision,q.level)!==true){pending.current=undefined;setPhase('failed');return;}
      q.confirmed=true;setAccepted(v=>v+1);
    }catch{pending.current=undefined;setPhase('failed');}
  }
  return <section className="mm-claim" data-testid="mm-claim" data-phase={phase} data-compact={compact||undefined}>
    {report&&phase==='reported'? <div ref={reportShell} className="mm-celebrate" data-testid="mm-upgrade-receipt" role="status">
      <div className="mm-celebrate-art"><CollectionItemArt id={id}/><span className="mm-upgrade-earned" aria-hidden="true"><ArrowUp size={16} strokeWidth={3}/></span></div>
      <strong>Upgrade complete</strong><span className="mm-rank-change">Level {report.from} → {report.to}</span>
      <small>{archive.equipped[archiveModel(id).slot]===id?'Your kit now':'Your kit with it on'}</small>
      <div className="mm-gains">{axes.every(axis=>gearValue(report.before[axis])===gearValue(report.after[axis]))&&<small>A small step: the rounded numbers stay the same.</small>}{axes.filter(axis=>gearValue(report.before[axis])!==gearValue(report.after[axis])).map(axis=><div key={axis}><span>{axis}</span><b>{gearValue(report.before[axis])} → {gearValue(report.after[axis])}</b></div>)}</div>
      <small>{p.level===5?'Maximum level.':p.copies?`${p.copies} of ${p.next} copies to the next level`:`Next level: ${p.next} copies`}</small>
      <button ref={reportButton} className="x2-btn" type="button" data-testid="mm-upgrade-skip" onClick={()=>{setReport(undefined);setPhase('idle');requestAnimationFrame(()=>button.current?.focus({preventScroll:true}));}}>Continue</button>
    </div>:<>
      {hero&&<div className="mm-claim-head"><CollectionItemArt id={id} compact/><strong>{archiveModelName(en,id,true)}</strong></div>}
      <ManualMergeMeter archive={archive} id={id} visibleCases={visibleCases}/>
      {(!compact||p.ready&&p.surplus>0||p.level===5)&&<small>{p.level===5?'Maximum level. Extra copies give no power.':p.ready?p.surplus>0?`${p.surplus} ${p.surplus===1?'copy stays':'copies stay'} for the next level`:'Every copy is here.':`${p.next-p.copies} more ${p.next-p.copies===1?'copy':'copies'} of this item`}</small>}
      {p.level<5&&(!compact||p.ready||phase==='saving')&&<button ref={button} type="button" className={`${!disabled&&claim&&p.ready&&phase!=='saving'?'x2-cta':'x2-btn'} mm-upgrade`} data-testid="mm-upgrade" disabled={disabled||!claim||!p.ready||phase==='saving'} onClick={()=>void perform()}>{phase==='saving'?'Upgrading…':'Upgrade'}</button>}
      {p.ready&&!claim&&<small>Finish the set you have started first.</small>}
      {phase==='failed'&&<small role="alert">Upgrade not saved. Try again.</small>}
    </>}
  </section>;
}
