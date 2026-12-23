import { lazy, Suspense, useEffect, useId, useRef, useState } from 'react';
import type { LiveMatchRecord } from '../liveSettlement/record';

const Player=lazy(()=>import('./WatchRallyPlayer'));
export function WatchRally({record,locale}:{record:LiveMatchRecord;locale:'en'|'ru'}) {
  const [open,setOpen]=useState(false);
  const anchor=useRef<HTMLButtonElement>(null), dialog=useRef<HTMLDialogElement>(null), title=useId(),ru=locale==='ru';
  useEffect(()=>{
    if(!open) return;
    const d=dialog.current!;
    d.showModal();
    return ()=>{ d.close(); anchor.current?.focus({preventScroll:true}); };
  },[open]);
  return <>
    <button ref={anchor} type="button" className="x2-btn is-quiet" style={{minHeight:44}} data-testid="watch-recorded-rally"
      onClick={()=>setOpen(true)}>{ru?'▶ Смотреть розыгрыш':'▶ Watch a rally'}</button>
    {open && <dialog ref={dialog} data-testid="recorded-rally-dialog" aria-labelledby={title} onCancel={e=>{e.preventDefault();setOpen(false)}}
      style={{width:'min(94vw, 30rem)', maxWidth:'94vw',maxHeight:'92dvh',overflowY:'auto',boxSizing:'border-box',margin:'auto',padding:12,background:'#112726',color:'#f1f4e8',border:'1px solid #6a8978',borderRadius:12}}>
      <header style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8}}>
        <strong id={title}>{ru?'Повтор розыгрыша':'Rally replay'}</strong>
        <button type="button" autoFocus className="x2-btn is-quiet" style={{minHeight:44}} onClick={()=>setOpen(false)}>{ru?'К результату':'Back to Result'}</button>
      </header>
      <Suspense fallback={<p role="status">{ru?'Загрузка повтора…':'Loading replay…'}</p>}>
        <Player record={record} locale={locale}/>
      </Suspense>
    </dialog>}
  </>;
}
