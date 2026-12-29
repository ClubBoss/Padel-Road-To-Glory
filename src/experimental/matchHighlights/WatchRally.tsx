import './recordedRally.css';
import { piece } from '../waveX2/piece';
import { Suspense, useEffect, useLayoutEffect, useId, useRef, useState } from 'react';
import type { LiveMatchRecord } from '../liveSettlement/record';

import { capturePlayback, isSamePlayback } from './playbackSelection';

const Player=piece(()=>import('./WatchRallyPlayer'));
export function WatchRally({record,locale,back,compact=false}:{record:LiveMatchRecord;locale:'en'|'ru';/** Where the close button returns, when it is not Result. */back?:string;/** Lean footer trigger on calm Result without duplicating the Details testid. */compact?:boolean}) {
  const [selected,setSelected]=useState<ReturnType<typeof capturePlayback>>();
  const open=Boolean(selected&&isSamePlayback(selected,record));
  useEffect(()=>{if(selected&&!open)setSelected(undefined)},[selected,open]);
  const anchor=useRef<HTMLButtonElement>(null), dialog=useRef<HTMLDialogElement>(null), title=useId(),ru=locale==='ru';
  useLayoutEffect(()=>{
    if(!open) return;
    const d=dialog.current!;
    d.showModal();
    return ()=>{ d.close(); anchor.current?.focus({preventScroll:true}); };
  },[open]);
  return <>
    <button ref={anchor} type="button" className="x2-btn is-quiet" style={{minHeight:44}} data-testid={compact?'watch-recorded-rally-compact':'watch-recorded-rally'}
      onClick={()=>setSelected(capturePlayback(record))}>{compact?'▶ Replay':(ru?'▶ Смотреть розыгрыш':'▶ Watch a rally')}</button>
    {open && selected && <dialog ref={dialog} data-testid="recorded-rally-dialog" data-match-moments={!ru||undefined} aria-labelledby={title} onCancel={e=>{e.preventDefault();setSelected(undefined)}}
      style={{width:'min(94vw, 30rem)', maxWidth:'94vw',maxHeight:'92dvh',overflowY:'auto',boxSizing:'border-box',margin:'auto',padding:12,background:'#0b1925',color:'#f1f4e8',border:'1px solid rgba(255,212,71,0.34)',borderRadius:18,boxShadow:'0 18px 48px rgba(0,0,0,0.65)'}}>
      <header style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,marginBottom:6}}>
        <strong id={title}>{ru?'Повтор розыгрыша':'Replay · match moments'}</strong>
        <button type="button" autoFocus className="x2-btn is-quiet" style={{minHeight:44}} onClick={()=>setSelected(undefined)}>{back??(ru?'К результату':'Back to Result')}</button>
      </header>
      <Suspense fallback={<p role="status">{ru?'Загрузка повтора…':'Loading replay…'}</p>}>
        <Player record={selected.record} locale={locale}/>
      </Suspense>
    </dialog>}
  </>;
}
